const STORAGE_PREFIX = 'prowin_config_v5:';
export const DEFAULT_MODEL = 'gemini-2.0-flash-exp';
export const DEFAULT_SYSTEM_PROMPT =
  'You are 2jzGte_x_Prowin, a fast and direct engineering assistant.';

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(`${STORAGE_PREFIX}${key}`);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, value);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export const configRepository = {
  getApiKey(): string {
    return readStorage('api_key') ?? '';
  },

  saveApiKey(key: string): void {
    writeStorage('api_key', key.trim());
  },

  getModel(): string {
    const saved = readStorage('model') ?? DEFAULT_MODEL;
    return saved.trim() || DEFAULT_MODEL;
  },

  saveModel(model: string): void {
    const clean = model.trim() || DEFAULT_MODEL;
    writeStorage('model', clean);
  },

  getSystemPrompt(): string {
    return readStorage('system_prompt') ?? DEFAULT_SYSTEM_PROMPT;
  },

  saveSystemPrompt(prompt: string): void {
    writeStorage('system_prompt', prompt);
  },

  getVoiceEnabled(): boolean {
    const raw = readStorage('voice_enabled');
    if (raw === null) return true;
    return raw === 'true';
  },

  saveVoiceEnabled(enabled: boolean): void {
    writeStorage('voice_enabled', String(enabled));
  },
};
