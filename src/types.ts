export interface ConsoleLine {
  id: number;
  sender: string;
  text: string;
}

export interface ProwinUiState {
  apiKey: string;
  selectedModel: string;
  systemPrompt: string;
  voiceEnabled: boolean;
  micListening: boolean;
  status: string;
  connected: boolean;
  lines: ConsoleLine[];
  notice: string;
}

export type TabKey = 'console' | 'rules' | 'settings';
