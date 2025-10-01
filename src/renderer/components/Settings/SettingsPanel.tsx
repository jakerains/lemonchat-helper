import React, { useEffect, useState } from 'react';
import { AudioCaptureService } from '../../services/audio-capture';

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
  onRerunOnboarding: () => void;
}

interface StoredPreferences {
  storageLocation?: string;
  offlineModel?: string;
  autoLaunch?: boolean;
  defaultMic?: string;
  sttProvider?: 'cloud' | 'local' | 'hybrid';
}

const audioCaptureService = new AudioCaptureService();

export function SettingsPanel({ open, onClose, onRerunOnboarding }: SettingsPanelProps) {
  const [activeTab, setActiveTab] = useState<'general' | 'audio' | 'onboarding'>('general');
  const [preferences, setPreferences] = useState<StoredPreferences>({});
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [deviceList, setDeviceList] = useState<MediaDeviceInfo[]>([]);

  useEffect(() => {
    if (!open) return;

    async function loadPreferences() {
      const stored = await window.electronAPI.settings.getPreferences();
      setPreferences(stored || {});
    }

    async function loadAudioDevices() {
      try {
        const lists = await audioCaptureService.getAudioDevices();
        const inputs = Array.isArray(lists?.inputs) ? lists.inputs : [];
        setDeviceList(inputs);
      } catch (error) {
        console.error('Failed to fetch audio devices:', error);
        setDeviceList([]);
      }
    }

    async function loadModels() {
      try {
        const models = await window.electronAPI.settings.getOfflineModels();
        setAvailableModels(Array.isArray(models) ? models : []);
      } catch (error) {
        console.error('Failed to fetch offline models:', error);
        setAvailableModels([]);
      }
    }

    loadPreferences();
    loadAudioDevices();
    loadModels();
  }, [open]);

  async function updatePreference(update: Partial<StoredPreferences>) {
    const next = { ...preferences, ...update };
    setPreferences(next);
    await window.electronAPI.settings.savePreferences(next);
  }

  function renderGeneralTab() {
    return (
      <div className="settings-section">
        <div className="settings-callout">
          <p className="text-sm text-muted-foreground">
            These settings apply every time LemonChat Capture Helper starts. You can always rerun onboarding if you want to review permissions or reinstall audio drivers.
          </p>
        </div>

        <div className="settings-item">
          <div>
            <h3>Storage location</h3>
            <p>Select where recordings are stored locally.</p>
          </div>
          <div className="flex items-center gap-2">
            <code className="truncate text-xs text-muted-foreground">
              {preferences.storageLocation || 'Default LemonChat directory'}
            </code>
            <button
              className="btn-secondary"
              onClick={async () => {
                const next = await window.electronAPI.storage.selectLocation();
                if (next) {
                  updatePreference({ storageLocation: next });
                }
              }}
            >
              Choose…
            </button>
          </div>
        </div>

        <div className="settings-item">
          <div>
            <h3>Launch at startup</h3>
            <p>Automatically open LemonChat Capture Helper when you sign in.</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={preferences.autoLaunch ?? false}
              onChange={(event) => updatePreference({ autoLaunch: event.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>
      </div>
    );
  }

  function renderAudioTab() {
    return (
      <div className="settings-section">
        <div className="settings-item column">
          <div>
            <h3>Default microphone</h3>
            <p>Choose the input device LemonChat should use by default.</p>
          </div>
          <select
            className="form-control"
            value={preferences.defaultMic || ''}
            onChange={(event) => updatePreference({ defaultMic: event.target.value })}
          >
            <option value="">Ask me every time</option>
            {deviceList.map((device) => (
              <option key={device.deviceId} value={device.deviceId}>
                {device.label || `Microphone ${device.deviceId.substring(0, 6)}`}
              </option>
            ))}
          </select>
        </div>

        <div className="settings-item column">
          <div>
            <h3>Transcription provider</h3>
            <p>Choose between cloud-based or local offline transcription.</p>
          </div>
          <select
            className="form-control"
            value={preferences.sttProvider || 'cloud'}
            onChange={(event) => {
              const value = event.target.value as StoredPreferences['sttProvider'];
              updatePreference({ sttProvider: value });
            }}
          >
            <option value="cloud">Cloud (LemonChat backend)</option>
            <option value="local">Local (Offline - Whisper/Parakeet)</option>
            <option value="hybrid">Hybrid (Cloud with local fallback)</option>
          </select>
        </div>

        {(preferences.sttProvider === 'local' || preferences.sttProvider === 'hybrid') && (
          <div className="settings-item column">
            <div>
              <h3>Offline transcription model</h3>
              <p>Select the local model used for offline transcription.</p>
            </div>
            <select
              className="form-control"
              value={preferences.offlineModel || ''}
              onChange={(event) => updatePreference({ offlineModel: event.target.value })}
            >
              <option value="">Follow onboarding selection</option>
              {availableModels.map((model) => (
                <option key={model} value={model}>
                  {model}
                </option>
              ))}
            </select>
          </div>
        )}

        {preferences.sttProvider === 'cloud' && (
          <div className="settings-callout info">
            <p className="text-sm">
              <strong>Cloud transcription</strong> uses your LemonChat account's configured STT service 
              (OpenAI Whisper, Deepgram, etc.) for high-accuracy, real-time transcription. 
              Requires internet connection.
            </p>
          </div>
        )}

        {preferences.sttProvider === 'local' && (
          <div className="settings-callout info">
            <p className="text-sm">
              <strong>Local transcription</strong> runs entirely on your device using Whisper or Parakeet models. 
              Works offline but may be slower. Download models in onboarding.
            </p>
          </div>
        )}

        {preferences.sttProvider === 'hybrid' && (
          <div className="settings-callout info">
            <p className="text-sm">
              <strong>Hybrid mode</strong> uses cloud transcription when online, automatically falling back 
              to local models when offline. Best of both worlds.
            </p>
          </div>
        )}
      </div>
    );
  }

  function renderOnboardingTab() {
    return (
      <div className="settings-section">
        <div className="settings-item column">
          <div>
            <h3>Rerun onboarding</h3>
            <p>
              Launches the full onboarding wizard so you can set up audio capture, install drivers,
              and download offline models again.
            </p>
          </div>
          <button className="btn-secondary" onClick={onRerunOnboarding}>
            Start onboarding wizard
          </button>
        </div>
        <div className="settings-item column">
          <div>
            <h3>Driver & permission checklist</h3>
            <p>Verify microphone, screen recording, and system audio permissions.</p>
          </div>
          <button
            className="btn-secondary"
            onClick={() => window.electronAPI.settings.openPermissionSupport()}
          >
            Open checklist
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`settings-panel ${open ? 'open' : ''}`}>
      <div className="settings-overlay" onClick={onClose} />
      <aside className="settings-drawer">
        <header className="settings-header">
          <div>
            <div className="flex items-center gap-3">
              <h2>Settings</h2>
              <span className="text-xs text-muted-foreground px-2 py-0.5 rounded-full bg-muted border border-border">
                v0.2.0
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Configure storage, transcription, and capture preferences.
            </p>
          </div>
          <button className="btn-text" onClick={onClose}>
            Close
          </button>
        </header>

        <nav className="settings-tabs">
          <button
            className={activeTab === 'general' ? 'active' : ''}
            onClick={() => setActiveTab('general')}
          >
            General
          </button>
          <button
            className={activeTab === 'audio' ? 'active' : ''}
            onClick={() => setActiveTab('audio')}
          >
            Audio & transcription
          </button>
          <button
            className={activeTab === 'onboarding' ? 'active' : ''}
            onClick={() => setActiveTab('onboarding')}
          >
            Setup & onboarding
          </button>
        </nav>

        <section className="settings-content">
          {activeTab === 'general' && renderGeneralTab()}
          {activeTab === 'audio' && renderAudioTab()}
          {activeTab === 'onboarding' && renderOnboardingTab()}
        </section>
      </aside>
    </div>
  );
}
