import { useState } from 'react';
import { Brain, Settings, Terminal } from 'lucide-react';
import { ConsoleScreen } from './components/ConsoleScreen';
import { RulesScreen } from './components/RulesScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { useAgentController } from './hooks/useAgentController';
import { TabKey } from './types';

export function App() {
  const [currentTab, setCurrentTab] = useState<TabKey>('console');
  const {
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
  } = useAgentController();

  return (
    <div className="flex h-dvh w-full flex-col bg-black text-[#FF1A1A]">
      <div className="mx-auto flex h-full w-full max-w-2xl flex-col">
        <main className="flex-1 min-h-0 p-[14px]">
          {currentTab === 'console' && (
            <ConsoleScreen
              state={uiState}
              onToggleConnection={toggleConnection}
              onToggleMic={toggleMic}
              onClearConsole={clearConsole}
              onSendMessage={sendMessage}
            />
          )}
          {currentTab === 'rules' && (
            <RulesScreen
              state={uiState}
              onSystemPromptChange={onSystemPromptChange}
              onSaveConfig={saveConfig}
            />
          )}
          {currentTab === 'settings' && (
            <SettingsScreen
              state={uiState}
              onApiKeyChange={onApiKeyChange}
              onModelTextChange={onModelTextChange}
              onSelectModel={onSelectModel}
              onVoiceEnabledChange={onVoiceEnabledChange}
              onSaveConfig={saveConfig}
            />
          )}
        </main>

        <nav
          aria-label="Primary Navigation"
          className="grid grid-cols-3 border-t border-[#990000]/40 bg-black py-2"
        >
          <button
            type="button"
            onClick={() => setCurrentTab('console')}
            className="flex cursor-pointer flex-col items-center justify-center gap-1"
          >
            <span
              className={`flex h-8 w-16 items-center justify-center rounded-full transition-colors ${
                currentTab === 'console'
                  ? 'bg-[#FF1A1A] text-black'
                  : 'bg-transparent text-[#FF1A1A]'
              }`}
            >
              <Terminal className="h-5 w-5" />
            </span>
            <span className="font-mono text-[11px] text-[#FF1A1A]">Console</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentTab('rules')}
            className="flex cursor-pointer flex-col items-center justify-center gap-1"
          >
            <span
              className={`flex h-8 w-16 items-center justify-center rounded-full transition-colors ${
                currentTab === 'rules'
                  ? 'bg-[#FF1A1A] text-black'
                  : 'bg-transparent text-[#FF1A1A]'
              }`}
            >
              <Brain className="h-5 w-5" />
            </span>
            <span className="font-mono text-[11px] text-[#FF1A1A]">Rules</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentTab('settings')}
            className="flex cursor-pointer flex-col items-center justify-center gap-1"
          >
            <span
              className={`flex h-8 w-16 items-center justify-center rounded-full transition-colors ${
                currentTab === 'settings'
                  ? 'bg-[#FF1A1A] text-black'
                  : 'bg-transparent text-[#FF1A1A]'
              }`}
            >
              <Settings className="h-5 w-5" />
            </span>
            <span className="font-mono text-[11px] text-[#FF1A1A]">Settings</span>
          </button>
        </nav>
      </div>
    </div>
  );
}

export default App;
