import { ProwinUiState } from '../types';

const MODEL_PRESETS = [
  'gemini-2.0-flash-exp',
  'gemini-3.8-live',
  'gemini-4-live',
];

interface SettingsScreenProps {
  state: ProwinUiState;
  onApiKeyChange: (value: string) => void;
  onModelTextChange: (value: string) => void;
  onSelectModel: (model: string) => void;
  onVoiceEnabledChange: (enabled: boolean) => void;
  onSaveConfig: () => void;
}

export function SettingsScreen({
  state,
  onApiKeyChange,
  onModelTextChange,
  onSelectModel,
  onVoiceEnabledChange,
  onSaveConfig,
}: SettingsScreenProps) {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto">
      <h1 className="font-mono text-[20px] font-bold text-[#FF1A1A]">
        2jzGte_x_Prowin
      </h1>
      <p className="mt-1 mb-3.5 font-mono text-[12px] text-[#FF1A1A]">
        STATUS: {state.status}
      </p>

      <div className="relative">
        <label
          htmlFor="gemini-api-key-input"
          className="absolute -top-2 left-2.5 bg-black px-1 font-mono text-[11px] text-[#FF1A1A]"
        >
          Gemini API Key
        </label>
        <input
          id="gemini-api-key-input"
          type="password"
          value={state.apiKey}
          onChange={(e) => onApiKeyChange(e.target.value)}
          autoComplete="off"
          className="w-full rounded-[4px] border border-[#990000] bg-[#090000] px-3 py-2.5 font-mono text-[14px] text-[#FF1A1A] caret-[#FF1A1A] outline-none focus:border-[#FF1A1A]"
        />
      </div>

      <div className="relative mt-3">
        <label
          htmlFor="model-id-input"
          className="absolute -top-2 left-2.5 bg-black px-1 font-mono text-[11px] text-[#FF1A1A]"
        >
          Model ID
        </label>
        <input
          id="model-id-input"
          type="text"
          value={state.selectedModel}
          onChange={(e) => onModelTextChange(e.target.value)}
          className="w-full rounded-[4px] border border-[#990000] bg-[#090000] px-3 py-2.5 font-mono text-[14px] text-[#FF1A1A] caret-[#FF1A1A] outline-none focus:border-[#FF1A1A]"
        />
      </div>

      <div className="mt-3 flex w-full items-center justify-between py-1">
        <span className="font-mono text-[12px] font-bold text-[#FF1A1A]">
          VOICE AUDIO (MIC + SPEAKER)
        </span>

        <button
          type="button"
          role="switch"
          aria-checked={state.voiceEnabled}
          aria-label="Voice audio (mic and speaker)"
          onClick={() => onVoiceEnabledChange(!state.voiceEnabled)}
          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
            state.voiceEnabled
              ? 'border-[#FF1A1A] bg-[#FF1A1A]'
              : 'border-[#FF1A1A] bg-[#090000]'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full transition-transform ${
              state.voiceEnabled
                ? 'translate-x-6 bg-black'
                : 'translate-x-1 bg-[#FF1A1A]'
            }`}
          />
        </button>
      </div>

      <p className="mt-2.5 mb-1.5 font-mono text-[12px] text-[#FF1A1A]">
        MODEL TABS:
      </p>

      <div className="flex w-full gap-1.5">
        {MODEL_PRESETS.map((id) => {
          const active = state.selectedModel === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectModel(id)}
              className={`flex-1 cursor-pointer truncate rounded-[4px] border border-[#FF1A1A] px-1.5 py-2 font-mono text-[10px] font-bold transition-colors ${
                active
                  ? 'bg-[#FF1A1A] text-black'
                  : 'bg-[#090000] text-[#FF1A1A] hover:bg-[#FF1A1A]/10'
              }`}
              title={id}
            >
              {id}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onSaveConfig}
        className="mt-3.5 h-12 w-full cursor-pointer rounded-[4px] bg-[#FF1A1A] font-mono text-[14px] font-bold text-black transition-opacity hover:opacity-90 active:opacity-80"
      >
        Save Configuration
      </button>

      {state.notice.trim().length > 0 && (
        <div className="mt-3 rounded-[4px] border border-[#FF1A1A] bg-[#090000] p-2.5 text-center font-mono text-[13px] font-bold text-[#FF1A1A]">
          {state.notice}
        </div>
      )}
    </div>
  );
}
