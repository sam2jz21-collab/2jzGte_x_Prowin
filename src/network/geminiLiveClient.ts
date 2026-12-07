import { DEFAULT_MODEL } from '../data/configRepository';

type OnLog = (sender: string, message: string) => void;
type OnStatus = (status: string, connected: boolean) => void;
type OnMicState = (listening: boolean) => void;

interface GeminiPart {
  text?: string;
  inlineData?: {
    mimeType?: string;
    data?: string;
  };
}

interface GeminiLiveMessage {
  setupComplete?: unknown;
  error?: {
    message?: string;
  };
  serverContent?: {
    modelTurn?: {
      parts?: GeminiPart[];
    };
    outputTranscription?: {
      text?: string;
    };
  };
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function downsampleTo16kPcm16(input: Float32Array, inputSampleRate: number): Uint8Array {
  const targetRate = 16000;
  if (inputSampleRate === targetRate) {
    const out = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return new Uint8Array(out.buffer);
  }

  const ratio = inputSampleRate / targetRate;
  const outputLength = Math.max(1, Math.floor(input.length / ratio));
  const out = new Int16Array(outputLength);
  for (let i = 0; i < outputLength; i++) {
    const srcIdx = i * ratio;
    const idx0 = Math.floor(srcIdx);
    const idx1 = Math.min(idx0 + 1, input.length - 1);
    const frac = srcIdx - idx0;
    const sample = input[idx0] * (1 - frac) + input[idx1] * frac;
    const clamped = Math.max(-1, Math.min(1, sample));
    out[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return new Uint8Array(out.buffer);
}

export class GeminiLiveClient {
  private readonly onLog: OnLog;
  private readonly onStatus: OnStatus;
  private readonly onMicState: OnMicState;

  private socket: WebSocket | null = null;
  private currentModel: string = DEFAULT_MODEL;
  private currentSystemPrompt = '';
  private voiceEnabled = true;
  private manualDisconnect = false;

  private playbackCtx: AudioContext | null = null;
  private nextPlayTime = 0;

  private micStream: MediaStream | null = null;
  private micCtx: AudioContext | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private micProcessor: ScriptProcessorNode | null = null;
  private isRecording = false;

  constructor(onLog: OnLog, onStatus: OnStatus, onMicState: OnMicState) {
    this.onLog = onLog;
    this.onStatus = onStatus;
    this.onMicState = onMicState;
  }

  connect(apiKey: string, model: string, systemPrompt: string, enableVoice: boolean): void {
    this.disconnect();
    const trimmedKey = apiKey.trim();
    if (!trimmedKey) {
      this.onStatus('NO KEY', false);
      this.onLog('ERR', 'Enter your Gemini API key in Settings first.');
      return;
    }

    this.currentModel = model.trim() || DEFAULT_MODEL;
    this.currentSystemPrompt = systemPrompt;
    this.voiceEnabled = enableVoice;
    this.manualDisconnect = false;

    const url = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(trimmedKey)}`;

    this.onStatus('CONNECTING', false);
    this.onLog(
      'SYS',
      `Opening WebSocket -> ${this.currentModel} (voice=${this.voiceEnabled ? 'ON' : 'OFF'})`
    );

    const ws = new WebSocket(url);
    this.socket = ws;

    ws.onopen = () => {
      if (this.socket !== ws) return;
      this.onStatus('LIVE', true);
      this.onLog('SYS', 'Socket open. Sending session setup...');
      this.sendSetup(ws);
    };

    ws.onmessage = async (event: MessageEvent) => {
      if (this.socket !== ws) return;
      try {
        let rawText: string;
        if (typeof event.data === 'string') {
          rawText = event.data;
        } else if (event.data instanceof Blob) {
          rawText = await event.data.text();
        } else if (event.data instanceof ArrayBuffer) {
          rawText = new TextDecoder().decode(event.data);
        } else {
          rawText = String(event.data);
        }

        const json = JSON.parse(rawText) as GeminiLiveMessage;

        if (json.setupComplete !== undefined) {
          this.onLog('SYS', `Session setup complete (${this.currentModel}).`);
          return;
        }

        if (json.error) {
          const msg = json.error.message || rawText;
          this.onLog('ERR', `API error: ${msg}`);
          return;
        }

        const serverContent = json.serverContent;
        const parts = serverContent?.modelTurn?.parts;

        if (Array.isArray(parts)) {
          let textOut = '';
          for (const part of parts) {
            if (part.text) {
              textOut += part.text;
            }
            if (part.inlineData && this.voiceEnabled) {
              const mime = part.inlineData.mimeType ?? '';
              const b64 = part.inlineData.data ?? '';
              if (mime.startsWith('audio/pcm') && b64) {
                this.playPcm24k(b64);
              }
            }
          }
          if (textOut.length > 0) {
            this.onLog('AGENT', textOut);
          }
        }

        const transcript = serverContent?.outputTranscription?.text ?? '';
        if (transcript.trim().length > 0) {
          this.onLog('VOICE', transcript.trim());
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.onLog('SYS', `Parse note: ${msg}`);
      }
    };

    ws.onerror = () => {
      if (this.socket !== ws) return;
      this.stopMic();
      this.onStatus('ERR WS', false);
      this.onLog('ERR', '[WS] WebSocket connection error');
    };

    ws.onclose = (event: CloseEvent) => {
      if (this.socket !== ws) return;
      this.socket = null;
      this.stopMic();
      if (this.manualDisconnect) {
        return;
      }
      const code = event.code || 1000;
      const reason = event.reason?.trim() || 'normal';
      this.onStatus('OFFLINE', false);
      this.onLog('SYS', `Socket closed (${code}): ${reason}`);
    };
  }

  private sendSetup(ws: WebSocket): void {
    const modalities = this.voiceEnabled ? ['AUDIO'] : ['TEXT'];
    const genConfig: Record<string, unknown> = {
      responseModalities: modalities,
    };

    const setup: Record<string, unknown> = {
      model: `models/${this.currentModel}`,
      generationConfig: genConfig,
    };

    if (this.currentSystemPrompt.trim().length > 0) {
      setup.systemInstruction = {
        parts: [{ text: this.currentSystemPrompt }],
      };
    }

    ws.send(JSON.stringify({ setup }));
  }

  private ensurePlaybackContext(): AudioContext {
    if (!this.playbackCtx || this.playbackCtx.state === 'closed') {
      this.playbackCtx = new AudioContext({ sampleRate: 24000 });
      this.nextPlayTime = this.playbackCtx.currentTime;
    }
    if (this.playbackCtx.state === 'suspended') {
      void this.playbackCtx.resume();
    }
    return this.playbackCtx;
  }

  private playPcm24k(base64Pcm: string): void {
    try {
      const ctx = this.ensurePlaybackContext();
      const bytes = base64ToUint8Array(base64Pcm);
      const sampleCount = Math.floor(bytes.byteLength / 2);
      if (sampleCount === 0) return;

      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const floatSamples = new Float32Array(sampleCount);
      for (let i = 0; i < sampleCount; i++) {
        floatSamples[i] = view.getInt16(i * 2, true) / 32768;
      }

      const audioBuffer = ctx.createBuffer(1, sampleCount, 24000);
      audioBuffer.copyToChannel(floatSamples, 0);

      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);

      const startAt = Math.max(ctx.currentTime, this.nextPlayTime);
      source.start(startAt);
      this.nextPlayTime = startAt + audioBuffer.duration;
    } catch {
      // Ignore transient audio playback decode issues
    }
  }

  sendPrompt(prompt: string): void {
    const ws = this.socket;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      this.onLog('ERR', 'Not connected. Tap CONNECT first.');
      return;
    }
    const clean = prompt.trim();
    if (!clean) return;

    this.onLog('YOU', clean);
    const payload = {
      clientContent: {
        turns: [
          {
            role: 'user',
            parts: [{ text: clean }],
          },
        ],
        turnComplete: true,
      },
    };
    ws.send(JSON.stringify(payload));
  }

  async toggleMic(): Promise<void> {
    if (this.isRecording) {
      this.stopMic();
      this.onLog('SYS', 'Mic stopped.');
      return;
    }

    const ws = this.socket;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      this.onLog('ERR', 'Tap CONNECT first, then tap VOICE.');
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      this.onLog('ERR', 'Mic unavailable in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });

      const ctx = new AudioContext();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(2048, 1, 1);

      processor.onaudioprocess = (event: AudioProcessingEvent) => {
        if (!this.isRecording || !this.socket || this.socket.readyState !== WebSocket.OPEN) {
          return;
        }
        const input = event.inputBuffer.getChannelData(0);
        const pcmBytes = downsampleTo16kPcm16(input, ctx.sampleRate);
        const b64 = uint8ArrayToBase64(pcmBytes);
        const chunk = {
          realtimeInput: {
            mediaChunks: [
              {
                mimeType: 'audio/pcm;rate=16000',
                data: b64,
              },
            ],
          },
        };
        this.socket.send(JSON.stringify(chunk));
      };

      // Route through muted gain node so ScriptProcessor fires without mic feedback
      const silentGain = ctx.createGain();
      silentGain.gain.value = 0;
      source.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(ctx.destination);

      this.micStream = stream;
      this.micCtx = ctx;
      this.micSource = source;
      this.micProcessor = processor;
      this.isRecording = true;
      this.onMicState(true);
      this.onLog('SYS', 'MIC ACTIVE — speak now.');
    } catch (err) {
      this.stopMic();
      if (
        err instanceof DOMException &&
        (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
      ) {
        this.onLog('ERR', 'Microphone permission denied.');
      } else {
        const msg = err instanceof Error ? err.message : String(err);
        this.onLog('ERR', `Mic error: ${msg}`);
      }
    }
  }

  stopMic(): void {
    this.isRecording = false;
    this.onMicState(false);

    try {
      this.micProcessor?.disconnect();
    } catch {
      // ignore
    }
    try {
      this.micSource?.disconnect();
    } catch {
      // ignore
    }
    if (this.micStream) {
      for (const track of this.micStream.getTracks()) {
        track.stop();
      }
    }
    if (this.micCtx && this.micCtx.state !== 'closed') {
      void this.micCtx.close();
    }

    this.micProcessor = null;
    this.micSource = null;
    this.micStream = null;
    this.micCtx = null;
  }

  disconnect(): void {
    this.manualDisconnect = true;
    this.stopMic();
    if (this.socket) {
      try {
        this.socket.close(1000, 'Client disconnect');
      } catch {
        // ignore
      }
      this.socket = null;
    }
    if (this.playbackCtx && this.playbackCtx.state !== 'closed') {
      void this.playbackCtx.close();
    }
    this.playbackCtx = null;
    this.nextPlayTime = 0;
    this.onStatus('IDLE', false);
  }
}
