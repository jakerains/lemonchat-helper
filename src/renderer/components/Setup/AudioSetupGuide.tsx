/**
 * Audio Setup Guide Component
 * 
 * Displays platform-specific instructions for audio capture setup.
 */

import React, { useState, useEffect } from 'react';

interface AudioSetupGuideProps {
  onClose: () => void;
}

export function AudioSetupGuide({ onClose }: AudioSetupGuideProps) {
  const [platform, setPlatform] = useState<string>('');
  const [instructions, setInstructions] = useState<string>('');
  const [steps, setSteps] = useState<string[]>([]);

  useEffect(() => {
    loadSetupGuide();
  }, []);

  async function loadSetupGuide() {
    try {
      const result = await window.electronAPI.system.getPlatform();
      if (result.success) {
        setPlatform(result.platform);
        
        // Get platform-specific instructions from main process
        const guide = await window.electronAPI.capture.getSetupGuide();
        if (guide.success) {
          setInstructions(guide.instructions);
          setSteps(guide.verificationSteps || []);
        }
      }
    } catch (error) {
      console.error('Failed to load setup guide:', error);
    }
  }

  const platformNames: Record<string, string> = {
    darwin: 'macOS',
    win32: 'Windows',
    linux: 'Linux',
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl max-w-3xl w-full max-h-[80vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            System Audio Setup - {platformNames[platform] || platform}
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
        <div className="flex-1 overflow-y-auto p-6">
          {/* Instructions */}
          <div className="prose dark:prose-invert max-w-none">
            <pre className="whitespace-pre-wrap bg-gray-50 dark:bg-gray-900 p-4 rounded-lg text-sm">
              {instructions}
            </pre>
          </div>

          {/* Verification Steps */}
          {steps.length > 0 && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
                Verification Steps
              </h3>
              <ul className="space-y-2">
                {steps.map((step, index) => (
                  <li key={index} className="flex gap-3 text-gray-700 dark:text-gray-300">
                    <span className="flex-shrink-0 w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-sm font-semibold">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Platform-Specific Notes */}
          <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
              💡 Important Notes
            </h4>
            <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
              {platform === 'darwin' && (
                <>
                  <li>• BlackHole is free and open source</li>
                  <li>• Multi-Output Device lets you hear audio while capturing</li>
                  <li>• You'll need to grant microphone permissions in System Preferences</li>
                </>
              )}
              {platform === 'win32' && (
                <>
                  <li>• Stereo Mix is built-in but may be disabled by default</li>
                  <li>• VB-Audio Cable provides better quality but requires installation</li>
                  <li>• Some audio drivers don't support Stereo Mix</li>
                </>
              )}
              {platform === 'linux' && (
                <>
                  <li>• PulseAudio is standard on most distributions</li>
                  <li>• PipeWire is the newer alternative on modern systems</li>
                  <li>• Use pavucontrol for visual audio routing</li>
                </>
              )}
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors"
          >
            Got It!
          </button>
        </div>
      </div>
    </div>
  );
}

