import { FormEvent, useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { ProwinUiState } from '../types';

interface ConsoleScreenProps {
  state: ProwinUiState;
  onToggleConnection: () => void;
  onToggleMic: () => void;
  onClearConsole: () => void;
  onSendMessage: (text: string) => void;
}

export function ConsoleScreen({
  state,
  onToggleConnection,
  onToggleMic,
  onClearConsole,
  onSendMessage,
}: ConsoleScreenProps) {
  const [inputText, setInputText] = useState('');
  const logEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [state.lines]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText);
    setInputText('');
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <h1 className="font-mono text-[18px] font-bold text-[#FF1A1A]">
        2jzGte_x_Prowin
      </h1>
      <p className="mt-1 mb-2.5 font-mono text-[12px] text-[#FF1A1A]">
        STATUS: {state.status} | MODEL: {state.selectedModel}
      </p>

      <div className="flex w-full items-center gap-2">
        <button
          type="button"
          onClick={onToggleConnection}
          className="flex-1 cursor-pointer rounded-[4px] bg-[#FF1A1A] px-3 py-2.5 font-mono text-[13px] font-bold text-black transition-opacity hover:opacity-90 active:opacity-80"
        >
          {state.connected ? 'DISCONNECT' : 'CONNECT'}
        </button>

        <button
          type="button"
          onClick={onToggleMic}
          className="flex cursor-pointer items-center justify-center gap-1.5 rounded-[4px] bg-[#FF1A1A] px-3 py-2.5 font-mono text-[13px] font-bold text-black transition-opacity hover:opacity-90 active:opacity-80"
        >
          {state.micListening ? (
            <MicOff className="h-4 w-4 text-black" />
          ) : (
            <Mic className="h-4 w-4 text-black" />
          )}
          <span>{state.micListening ? 'STOP MIC' : 'VOICE'}</span>
        </button>

        <button
          type="button"
          onClick={onClearConsole}
          className="cursor-pointer rounded-[4px] border border-[#FF1A1A] bg-transparent px-3 py-2.5 font-mono text-[13px] text-[#FF1A1A] transition-colors hover:bg-[#FF1A1A]/10"
        >
          CLEAR
        </button>
      </div>

      <div className="my-2.5 flex-1 min-h-0 overflow-y-auto rounded-[4px] border border-[#990000] bg-[#090000] p-2.5">
        <div className="flex flex-col gap-1.5">
          {state.lines.map((item) => (
            <div
              key={item.id}
              className="break-words whitespace-pre-wrap font-mono text-[12px] leading-relaxed text-[#FF1A1A]"
            >
              [{item.sender}] {item.text}
            </div>
          ))}
          <div ref={logEndRef} />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex w-full items-center gap-2">
        <div className="relative flex-1">
          <label
            htmlFor="console-prompt-input"
            className="absolute -top-2 left-2.5 bg-black px-1 font-mono text-[11px] text-[#FF1A1A]"
          >
            Prompt
          </label>
          <input
            id="console-prompt-input"
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Enter prompt..."
            className="w-full rounded-[4px] border border-[#990000] bg-[#090000] px-3 py-2.5 font-mono text-[14px] text-[#FF1A1A] placeholder-[#990000]/70 caret-[#FF1A1A] outline-none focus:border-[#FF1A1A]"
          />
        </div>

        <button
          type="submit"
          className="cursor-pointer rounded-[4px] bg-[#FF1A1A] px-4 py-2.5 font-mono text-[13px] font-bold text-black transition-opacity hover:opacity-90 active:opacity-80"
        >
          SEND
        </button>
      </form>
    </div>
  );
}
