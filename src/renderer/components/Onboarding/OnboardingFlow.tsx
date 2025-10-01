/**
 * Onboarding Flow Component
 * 
 * Guides new users through initial setup:
 * 1. Welcome & permissions
 * 2. Audio device setup
 * 3. STT provider configuration
 * 4. Test capture
 */

import React, { useState } from 'react';

interface OnboardingFlowProps {
  onComplete: () => void;
}

type OnboardingStep = 'welcome' | 'permissions' | 'audio-setup' | 'stt-setup' | 'test' | 'complete';

export function OnboardingFlow({ onComplete }: OnboardingFlowProps) {
  const [currentStep, setCurrentStep] = useState<OnboardingStep>('welcome');
  const [micPermission, setMicPermission] = useState(false);
  const [platform, setPlatform] = useState<string>('');

  async function handleNext() {
    switch (currentStep) {
      case 'welcome':
        setCurrentStep('permissions');
        loadPlatform();
        break;
      case 'permissions':
        if (await requestMicPermission()) {
          setCurrentStep('audio-setup');
        }
        break;
      case 'audio-setup':
        setCurrentStep('stt-setup');
        break;
      case 'stt-setup':
        setCurrentStep('test');
        break;
      case 'test':
        setCurrentStep('complete');
        setTimeout(onComplete, 1500);
        break;
    }
  }

  async function loadPlatform() {
    const result = await window.electronAPI.system.getPlatform();
    if (result.success) {
      setPlatform(result.platform);
    }
  }

  async function requestMicPermission(): Promise<boolean> {
    try {
      const result = await window.electronAPI.capture.requestMicPermission();
      setMicPermission(result.granted);
      return result.granted;
    } catch (error) {
      console.error('Permission request failed:', error);
      return false;
    }
  }

  function renderStep() {
    switch (currentStep) {
      case 'welcome':
        return (
          <div className="text-center">
            <div className="text-6xl mb-6">🍋</div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              Welcome to LemonChat Capture Helper!
            </h1>
            <p className="text-lg text-gray-600 dark:text-gray-400 mb-8 max-w-md mx-auto">
              Let's get you set up to capture and transcribe your meetings in just a few steps.
            </p>
            <button
              onClick={handleNext}
              className="px-8 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors text-lg"
            >
              Get Started
            </button>
          </div>
        );

      case 'permissions':
        return (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              Microphone Permission
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              To capture audio, we need permission to access your microphone. Your audio is processed locally and only sent to LemonChat when you choose to save a meeting.
            </p>
            
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-6">
              <div className="flex items-start gap-3">
                <svg className="w-6 h-6 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="text-sm text-blue-900 dark:text-blue-100">
                  <strong>Privacy First:</strong> Your audio never leaves your device unless you explicitly save and upload a meeting to LemonChat. All processing happens locally.
                </div>
              </div>
            </div>

            {micPermission ? (
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 mb-6 flex items-center gap-3">
                <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-green-900 dark:text-green-100 font-medium">
                  Permission granted!
                </span>
              </div>
            ) : null}

            <button
              onClick={handleNext}
              className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors"
            >
              {micPermission ? 'Continue' : 'Grant Permission'}
            </button>
          </div>
        );

      case 'audio-setup':
        return (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              System Audio Setup
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              To capture system audio (like Zoom calls or browser audio), you'll need to install a virtual audio device.
            </p>

            <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 mb-6">
              {platform === 'darwin' && (
                <>
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">macOS: BlackHole 2ch</h3>
                  <ol className="list-decimal list-inside space-y-2 text-sm text-gray-600 dark:text-gray-400">
                    <li>Install via Homebrew: <code className="bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded">brew install blackhole-2ch</code></li>
                    <li>Or download from <a href="https://existential.audio/blackhole/" className="text-green-600 hover:underline">existential.audio</a></li>
                    <li>Open Audio MIDI Setup and create a Multi-Output Device</li>
                    <li>Check both your speakers and BlackHole 2ch</li>
                  </ol>
                </>
              )}
              
              {platform === 'win32' && (
                <>
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">Windows: Stereo Mix</h3>
                  <ol className="list-decimal list-inside space-y-2 text-sm text-gray-600 dark:text-gray-400">
                    <li>Right-click speaker icon → Sounds</li>
                    <li>Recording tab → Show Disabled Devices</li>
                    <li>Right-click Stereo Mix → Enable</li>
                  </ol>
                </>
              )}

              {platform === 'linux' && (
                <>
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">Linux: PulseAudio Monitor</h3>
                  <ol className="list-decimal list-inside space-y-2 text-sm text-gray-600 dark:text-gray-400">
                    <li>Install pavucontrol: <code className="bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded">sudo apt-get install pavucontrol</code></li>
                    <li>Run: <code className="bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded">pactl load-module module-loopback</code></li>
                    <li>Use pavucontrol to route audio</li>
                  </ol>
                </>
              )}
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleNext}
                className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors"
              >
                Continue
              </button>
              <button
                onClick={() => setCurrentStep('permissions')}
                className="px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 font-semibold rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              >
                Back
              </button>
            </div>
          </div>
        );

      case 'stt-setup':
        return (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              Transcription Setup
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Choose how you want to transcribe your audio. You can change this later in Settings.
            </p>

            <div className="space-y-3 mb-6">
              <div className="border-2 border-green-500 bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <input type="radio" name="stt" checked readOnly className="mt-1" />
                  <div className="flex-1">
                    <div className="font-semibold text-gray-900 dark:text-gray-100 mb-1">
                      Deepgram Nova-2 (Recommended)
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      High accuracy with speaker diarization. Requires API key.
                    </p>
                    <p className="text-xs text-green-700 dark:text-green-300">
                      You can configure this in Settings after onboarding.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleNext}
                className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors"
              >
                Continue
              </button>
              <button
                onClick={() => setCurrentStep('audio-setup')}
                className="px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 font-semibold rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              >
                Back
              </button>
            </div>
          </div>
        );

      case 'test':
        return (
          <div className="text-center">
            <div className="text-6xl mb-6">🎤</div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              Ready to Go!
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-8 max-w-md mx-auto">
              You're all set! You can now start capturing and transcribing your meetings.
            </p>

            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-8 max-w-md mx-auto">
              <p className="text-sm text-blue-900 dark:text-blue-100">
                <strong>Pro Tip:</strong> Click the system tray icon to quickly start/stop capture without opening the full app!
              </p>
            </div>

            <button
              onClick={handleNext}
              className="px-8 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors text-lg"
            >
              Start Using LemonChat
            </button>
          </div>
        );

      case 'complete':
        return (
          <div className="text-center">
            <div className="text-6xl mb-6">✅</div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              Setup Complete!
            </h2>
          </div>
        );
    }
  }

  const steps = ['welcome', 'permissions', 'audio-setup', 'stt-setup', 'test'];
  const currentStepIndex = steps.indexOf(currentStep);
  const progress = ((currentStepIndex + 1) / steps.length) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-6">
      <div className="max-w-2xl w-full">
        {/* Progress Bar */}
        {currentStep !== 'complete' && (
          <div className="mb-8">
            <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-600 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 text-center">
              Step {currentStepIndex + 1} of {steps.length}
            </p>
          </div>
        )}

        {/* Step Content */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8">
          {renderStep()}
        </div>
      </div>
    </div>
  );
}

