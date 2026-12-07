import { useCallback, useEffect, useRef, useState } from 'react';
import { configRepository } from '../data/configRepository';
import { GeminiLiveClient } from '../network/geminiLiveClient';
import { ConsoleLine, ProwinUiState } from '../types';

export function useAgentController() {
  const nextLineId = useRef(1);

  const [uiState, setUiState] = useState<ProwinUiState>(() => {
    const model = configRepository.getModel();
    return {
      apiKey: configRepository.getApiKey(),
      selectedModel: model,
      systemPrompt: configRepository.getSystemPrompt(),
      voiceEnabled: configRepository.getVoiceEnabled(),
      micListening: false,
      status: 'IDLE',
      connected: false,
      lines: [
        { id: nextLineId.current++, sender: 'SYS', text: '2jzGte_x_Prowin v5 ready.' },
        { id: nextLineId.current++, sender: 'SYS', text: `Active model: ${model}` },
      ],
      notice: '',
    };
  });

  const appendLine = useCallback((sender: string, text: string) => {
    const id = nextLineId.current++;
    setUiState((prev) => ({
      ...prev,
      lines: [...prev.lines, { id, sender, text }],
    }));
  }, []);

  const clientRef = useRef<GeminiLiveClient | null>(null);
  if (!clientRef.current) {
    clientRef.current = new GeminiLiveClient(
      (sender, message) => appendLine(sender, message),
      (status, connected) =>
        setUiState((prev) => ({
          ...prev,
          status,
          connected,
        })),
      (listening) =>
        setUiState((prev) => ({
          ...prev,
          micListening: listening,
        }))
    );
  }

  useEffect(() => {
    return () => {
      clientRef.current?.disconnect();
    };
  }, []);

  const onApiKeyChange = useCallback((value: string) => {
    setUiState((prev) => ({ ...prev, apiKey: value, notice: '' }));
  }, []);

  const onSelectModel = useCallback((model: string) => {
    configRepository.saveModel(model);
    setUiState((prev) => ({
      ...prev,
      selectedModel: model,
      notice: `MODEL: ${model}`,
    }));
  }, []);

  const onModelTextChange = useCallback((value: string) => {
    setUiState((prev) => ({ ...prev, selectedModel: value, notice: '' }));
  }, []);

  const onSystemPromptChange = useCallback((value: string) => {
    setUiState((prev) => ({ ...prev, systemPrompt: value, notice: '' }));
  }, []);

  const onVoiceEnabledChange = useCallback((enabled: boolean) => {
    configRepository.saveVoiceEnabled(enabled);
    setUiState((prev) => ({
      ...prev,
      voiceEnabled: enabled,
      notice: enabled ? 'VOICE: ENABLED' : 'VOICE: MUTED',
    }));
  }, []);

  const saveConfig = useCallback(() => {
    setUiState((prev) => {
      configRepository.saveApiKey(prev.apiKey);
      configRepository.saveModel(prev.selectedModel);
      configRepository.saveSystemPrompt(prev.systemPrompt);
      configRepository.saveVoiceEnabled(prev.voiceEnabled);
      const id = nextLineId.current++;
      return {
        ...prev,
        notice: `SAVED [${prev.selectedModel}]`,
        lines: [
          ...prev.lines,
          { id, sender: 'SYS', text: `Config saved -> ${prev.selectedModel}` },
        ],
      };
    });
  }, []);

  const toggleConnection = useCallback(() => {
    setUiState((prev) => {
      if (prev.connected) {
        clientRef.current?.disconnect();
      } else {
        configRepository.saveApiKey(prev.apiKey);
        configRepository.saveModel(prev.selectedModel);
        configRepository.saveSystemPrompt(prev.systemPrompt);
        configRepository.saveVoiceEnabled(prev.voiceEnabled);
        clientRef.current?.connect(
          prev.apiKey,
          prev.selectedModel,
          prev.systemPrompt,
          prev.voiceEnabled
        );
      }
      return prev;
    });
  }, []);

  const toggleMic = useCallback(() => {
    void clientRef.current?.toggleMic();
  }, []);

  const sendMessage = useCallback((text: string) => {
    clientRef.current?.sendPrompt(text);
  }, []);

  const clearConsole = useCallback(() => {
    const id = nextLineId.current++;
    const clearedLine: ConsoleLine = { id, sender: 'SYS', text: 'Console cleared.' };
    setUiState((prev) => ({
      ...prev,
      lines: [clearedLine],
    }));
  }, []);

  return {
    uiState,
    onApiKeyChange,
    onSelectModel,
    onModelTextChange,
    onSystemPromptChange,
    onVoiceEnabledChange,
    saveConfig,
    toggleConnection,
    toggleMic,
    sendMessage,
    clearConsole,
  };
}
