import React, { useState, useEffect } from 'react';
import type { OnboardingState } from '../../../types/onboarding';

interface Step2PermissionsProps {
  state: OnboardingState;
  platform: string;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
  onUpdateState: (updates: Partial<OnboardingState>) => void;
}

export function Step2Permissions({ 
  state, 
  platform, 
  onNext, 
  onBack, 
  onSkip,
  onUpdateState 
}: Step2PermissionsProps) {
  const [micStatus, setMicStatus] = useState(state.permissions.microphone);
  const [screenStatus, setScreenStatus] = useState(state.permissions.screenRecording);
  const [isRequestingMic, setIsRequestingMic] = useState(false);
  const [isRequestingScreen, setIsRequestingScreen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isMacOS = platform === 'darwin';
  // Always allow proceeding - permissions can be granted later
  const canProceed = true;

  useEffect(() => {
    checkPermissions();
  }, []);

  async function checkPermissions() {
    try {
      const permissions = await window.electronAPI.onboarding.checkPermissions();
      setMicStatus(permissions.microphone);
      setScreenStatus(permissions.screenRecording);
      
      onUpdateState({
        permissions: {
          microphone: permissions.microphone,
          screenRecording: permissions.screenRecording,
        },
      });
    } catch (err) {
      console.error('Failed to check permissions:', err);
    }
  }

  async function handleRequestMicPermission() {
    setIsRequestingMic(true);
    setError(null);

    try {
      const granted = await window.electronAPI.onboarding.requestMicPermission();
      const newStatus = granted ? 'granted' : 'denied';
      setMicStatus(newStatus);
      
      onUpdateState({
        permissions: {
          ...state.permissions,
          microphone: newStatus,
        },
      });

      if (!granted) {
        setError('Microphone permission denied. Please enable it in System Settings > Privacy & Security > Microphone.');
      }
    } catch (err) {
      setError('Failed to request microphone permission');
      console.error('Mic permission error:', err);
    } finally {
      setIsRequestingMic(false);
    }
  }

  async function handleRequestScreenPermission() {
    setIsRequestingScreen(true);
    setError(null);

    try {
      const granted = await window.electronAPI.onboarding.checkScreenRecording();
      const newStatus = granted ? 'granted' : 'denied';
      setScreenStatus(newStatus);
      
      onUpdateState({
        permissions: {
          ...state.permissions,
          screenRecording: newStatus,
        },
      });

      if (!granted) {
        setError('Screen recording permission required for system audio capture. Please enable it in System Settings > Privacy & Security > Screen Recording, then restart LemonHelper.');
      }
    } catch (err) {
      setError('Failed to check screen recording permission');
      console.error('Screen permission error:', err);
    } finally {
      setIsRequestingScreen(false);
    }
  }

  function getStatusBadge(status: string) {
    const classes = {
      not_requested: 'status-badge not-requested',
      granted: 'status-badge granted',
      denied: 'status-badge denied',
    }[status] || 'status-badge not-requested';

    const labels = {
      not_requested: 'Not Requested',
      granted: 'Granted ✓',
      denied: 'Denied',
    }[status] || 'Unknown';

    return <span className={classes}>{labels}</span>;
  }

  return (
    <div className="step-container">
      <div className="step-header">
        <div className="step-icon">🔐</div>
        <h2>Grant Permissions</h2>
        <p>LemonHelper needs access to capture audio from your meetings</p>
      </div>

      <div className="step-body">
        {error && (
          <div className="info-box error">
            <span className="info-icon">⚠️</span>
            <div className="info-content">
              <p>{error}</p>
            </div>
          </div>
        )}

        {/* Microphone Permission */}
        <div className="permission-item">
          <div className="permission-info">
            <span className="permission-icon">🎤</span>
            <div className="permission-text">
              <h3>Microphone Access</h3>
              <p>Required to capture your voice during meetings</p>
            </div>
          </div>
          <div className="permission-status">
            {getStatusBadge(micStatus)}
            {micStatus === 'not_requested' && (
              <button
                className="btn-primary"
                onClick={handleRequestMicPermission}
                disabled={isRequestingMic}
              >
                {isRequestingMic ? (
                  <>
                    <span className="spinner" />
                    Requesting...
                  </>
                ) : (
                  'Grant Access'
                )}
              </button>
            )}
          </div>
        </div>

        {/* Screen Recording Permission (macOS only) */}
        {isMacOS && (
          <div className="permission-item">
            <div className="permission-info">
              <span className="permission-icon">📺</span>
              <div className="permission-text">
                <h3>Screen Recording Access</h3>
                <p>Optional: Required to capture system audio (Zoom, Meet, etc.)</p>
                <p style={{ fontSize: '0.7rem', opacity: 0.8, marginTop: '0.25rem' }}>
                  Note: Only works when app is installed in Applications folder
                </p>
              </div>
            </div>
            <div className="permission-status">
              {getStatusBadge(screenStatus)}
              {screenStatus === 'not_requested' && (
                <button
                  className="btn-primary"
                  onClick={handleRequestScreenPermission}
                  disabled={isRequestingScreen}
                >
                  {isRequestingScreen ? (
                    <>
                      <span className="spinner" />
                      Checking...
                    </>
                  ) : (
                    'Check Permission'
                  )}
                </button>
              )}
            </div>
          </div>
        )}

        {screenStatus === 'denied' && isMacOS && (
          <div className="info-box warning">
            <span className="info-icon">💡</span>
            <div className="info-content">
              <p><strong>Development Mode Detected:</strong></p>
              <p>Screen Recording permission requires the app to be installed in Applications.</p>
              <p><strong>Option 1 (Recommended):</strong> Skip this step for now. You can still capture microphone audio.</p>
              <p><strong>Option 2:</strong> Build and install the app properly:</p>
              <ol style={{ marginLeft: '1.5rem', marginTop: '0.5rem' }}>
                <li>Run <code>npm run package</code> to create a macOS app</li>
                <li>Move the app to your Applications folder</li>
                <li>Open the app from Applications</li>
                <li>Go to System Settings → Privacy & Security → Screen Recording</li>
                <li>Enable LemonHelper</li>
              </ol>
            </div>
          </div>
        )}

        {micStatus === 'denied' && (
          <div className="info-box warning">
            <span className="info-icon">💡</span>
            <div className="info-content">
              <p><strong>How to enable Microphone:</strong></p>
              <p>1. Open System Settings</p>
              <p>2. Go to Privacy & Security → Microphone</p>
              <p>3. Enable LemonHelper</p>
              <p>4. Click the button above to re-check</p>
            </div>
          </div>
        )}

        {micStatus === 'granted' && (
          <div className="info-box success">
            <span className="info-icon">✅</span>
            <div className="info-content">
              <p>Microphone permission granted! You're ready to proceed.</p>
              {isMacOS && screenStatus !== 'granted' && (
                <p style={{ marginTop: '0.5rem' }}>Screen Recording permission is optional - you can set it up later in Settings.</p>
              )}
            </div>
          </div>
        )}
        
        {micStatus !== 'granted' && (
          <div className="info-box warning">
            <span className="info-icon">💡</span>
            <div className="info-content">
              <p><strong>Note:</strong> You can skip this step, but microphone access is required for audio capture.</p>
              <p style={{ marginTop: '0.5rem' }}>You can grant permissions later from Settings → Setup & Onboarding.</p>
            </div>
          </div>
        )}
      </div>

      <div className="step-footer">
        <button className="btn-secondary" onClick={onBack}>
          ← Back
        </button>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {micStatus !== 'granted' && (
            <button className="btn-secondary" onClick={onNext}>
              Skip for Now
            </button>
          )}
          <button
            className="btn-primary"
            onClick={onNext}
          >
            Continue →
          </button>
        </div>
      </div>
    </div>
  );
}

