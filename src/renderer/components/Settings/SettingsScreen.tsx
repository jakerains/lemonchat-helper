/**
 * Settings Screen Component
 * 
 * Allows users to configure STT providers, API keys, and app preferences.
 */

import React, { useState, useEffect } from 'react';
import { STTServiceFactory, type STTProvider } from '../../services/stt-factory';

interface SettingsScreenProps {
  onClose: () => void;
}

interface Settings {
  sttProvider: STTProvider;
  deepgramApiKey: string;
  assemblyaiApiKey: string;
  openaiApiKey: string;
  captionPosition: 'top' | 'bottom';
  autoStart: boolean;
  systemAudioEnabled: boolean;
}

export function SettingsScreen({ onClose }: SettingsScreenProps) {
  const [settings, setSettings] = useState<Settings>({
    sttProvider: 'deepgram',
    deepgramApiKey: '',
    assemblyaiApiKey: '',
    openaiApiKey: '',
    captionPosition: 'bottom',
    autoStart: false,
    systemAudioEnabled: true,
  });

  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const providers = STTServiceFactory.getAvailableProviders();

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    try {
      const stored = await window.electron.invoke('get-settings');
      if (stored) {
        setSettings({ ...settings, ...stored });
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }

  async function handleSave() {
    setIsSaving(true);
    setSaveMessage(null);

    try {
      await window.electron.invoke('save-settings', settings);
      setSaveMessage('Settings saved successfully!');
      
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (error) {
      console.error('Failed to save settings:', error);
      setSaveMessage('Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  }

  function updateSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings({ ...settings, [key]: value });
  }

  const selectedProvider = providers.find((p) => p.id === settings.sttProvider);
  const needsApiKey = selectedProvider?.requiresApiKey;
  const apiKeyField = settings.sttProvider === 'deepgram' ? 'deepgramApiKey' : 
                      settings.sttProvider === 'assemblyai' ? 'assemblyaiApiKey' :
                      settings.sttProvider === 'openai-realtime' ? 'openaiApiKey' : null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Settings
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* STT Provider Selection */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
              Speech-to-Text Provider
            </h3>
            <div className="space-y-3">
              {providers.map((provider) => (
                <label
                  key={provider.id}
                  className={`flex items-start p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                    settings.sttProvider === provider.id
                      ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <input
                    type="radio"
                    name="sttProvider"
                    value={provider.id}
                    checked={settings.sttProvider === provider.id}
                    onChange={(e) => updateSetting('sttProvider', e.target.value as STTProvider)}
                    className="mt-1 mr-3"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900 dark:text-gray-100">
                        {provider.name}
                      </span>
                      {provider.online && (
                        <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 rounded-full">
                          Online
                        </span>
                      )}
                      {!provider.online && (
                        <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400 rounded-full">
                          Offline
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      {provider.description}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* API Key Configuration */}
          {needsApiKey && apiKeyField && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
                API Configuration
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {selectedProvider?.name} API Key
                  </label>
                  <input
                    type="password"
                    value={settings[apiKeyField]}
                    onChange={(e) => updateSetting(apiKeyField, e.target.value)}
                    placeholder="sk-..."
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Get your API key from the {selectedProvider?.name} dashboard
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Caption Settings */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
              Caption Settings
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Caption Position
                </label>
                <select
                  value={settings.captionPosition}
                  onChange={(e) => updateSetting('captionPosition', e.target.value as 'top' | 'bottom')}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  <option value="bottom">Bottom of Screen</option>
                  <option value="top">Top of Screen</option>
                </select>
              </div>
            </div>
          </div>

          {/* Audio Settings */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
              Audio Settings
            </h3>
            <div className="space-y-3">
              <label className="flex items-center gap-3 p-3 border border-gray-200 dark:border-gray-700 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <input
                  type="checkbox"
                  checked={settings.systemAudioEnabled}
                  onChange={(e) => updateSetting('systemAudioEnabled', e.target.checked)}
                  className="w-5 h-5 text-green-600 rounded focus:ring-2 focus:ring-green-500"
                />
                <div>
                  <div className="font-medium text-gray-900 dark:text-gray-100">
                    Enable System Audio Capture
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Capture system audio in addition to microphone
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* App Settings */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
              App Settings
            </h3>
            <div className="space-y-3">
              <label className="flex items-center gap-3 p-3 border border-gray-200 dark:border-gray-700 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <input
                  type="checkbox"
                  checked={settings.autoStart}
                  onChange={(e) => updateSetting('autoStart', e.target.checked)}
                  className="w-5 h-5 text-green-600 rounded focus:ring-2 focus:ring-green-500"
                />
                <div>
                  <div className="font-medium text-gray-900 dark:text-gray-100">
                    Start Automatically on Login
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Launch app when you log into your computer
                  </div>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 dark:border-gray-700">
          {saveMessage && (
            <div className={`mb-4 p-3 rounded-lg text-sm ${
              saveMessage.includes('success')
                ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
            }`}>
              {saveMessage}
            </div>
          )}
          <div className="flex justify-end gap-3">
            <button
              onClick={onClose}
              disabled={isSaving}
              className="px-6 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving || (needsApiKey && !settings[apiKeyField!])}
              className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

