import { ProwinUiState } from '../types';

interface RulesScreenProps {
  state: ProwinUiState;
  onSystemPromptChange: (value: string) => void;
  onSaveConfig: () => void;
}

export function RulesScreen({
  state,
  onSystemPromptChange,
  onSaveConfig,
}: RulesScreenProps) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <h2 className="font-mono text-[16px] font-bold text-[#FF1A1A]">
        SYSTEM INSTRUCTIONS
      </h2>

      <div className="relative mt-2.5 flex-1 min-h-0">
        <label
          htmlFor="system-prompt-textarea"
          className="absolute -top-2 left-2.5 bg-black px-1 font-mono text-[11px] text-[#FF1A1A]"
        >
          System Prompt
        </label>
        <textarea
          id="system-prompt-textarea"
          value={state.systemPrompt}
          onChange={(e) => onSystemPromptChange(e.target.value)}
          className="h-full w-full resize-none rounded-[4px] border border-[#990000] bg-[#090000] p-3 font-mono text-[14px] text-[#FF1A1A] caret-[#FF1A1A] outline-none focus:border-[#FF1A1A]"
        />
      </div>

      <button
        type="button"
        onClick={onSaveConfig}
        className="mt-2.5 w-full cursor-pointer rounded-[4px] bg-[#FF1A1A] py-2.5 font-mono text-[13px] font-bold text-black transition-opacity hover:opacity-90 active:opacity-80"
      >
        SAVE RULES
      </button>

      {state.notice.trim().length > 0 && (
        <div className="mt-3 rounded-[4px] border border-[#FF1A1A] bg-[#090000] p-2.5 text-center font-mono text-[13px] font-bold text-[#FF1A1A]">
          {state.notice}
        </div>
      )}
    </div>
  );
}
