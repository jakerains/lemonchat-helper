/**
 * LemonChat Capture Helper - Main App Component
 */

import React, { useEffect, useState } from 'react';
import { LoginScreen } from './components/Auth/LoginScreen';
import { CaptureScreen } from './components/Capture/CaptureScreen';
import { OnboardingWizard } from './components/Onboarding/OnboardingWizard';
import { ErrorBoundary } from './components/ErrorBoundary';
import './styles/app.css';
import { localTranscription } from './services/local-transcription';

export function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    // Prefetch Whisper Base model so it's ready for offline transcription
    localTranscription
      .initialize('whisper-base')
      .catch((error) => console.warn('Prefetch whisper-base failed:', error));

    // Check onboarding and authentication status on mount
    checkOnboardingAndAuth();

    // Listen for OAuth callbacks
    window.electronAPI.auth.onCallback(handleOAuthCallback);
  }, []);

  async function checkOnboardingAndAuth() {
    try {
      // Check if onboarding is completed
      const onboardingState = await window.electronAPI.onboarding.getState();
      
      if (!onboardingState.completed) {
        setShowOnboarding(true);
        setIsLoading(false);
        return;
      }

      // If onboarding is done, check auth
      const result = await window.electronAPI.auth.isAuthenticated();
      setIsAuthenticated(result.isAuthenticated);
    } catch (error) {
      console.error('Initialization check failed:', error);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleOAuthCallback(data: { code: string; state: string }) {
    try {
      const result = await window.electronAPI.auth.handleCallback(
        data.code,
        data.state
      );
      if (result.success) {
        setIsAuthenticated(true);
      }
    } catch (error) {
      console.error('OAuth callback failed:', error);
    }
  }

  async function handleSignOut() {
    try {
      await window.electronAPI.auth.signOut();
      setIsAuthenticated(false);
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  }

  if (isLoading) {
    return (
      <div className="app-loading">
        <div className="spinner" />
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="app">
        {showOnboarding ? (
          <OnboardingWizard 
            onComplete={() => {
              setShowOnboarding(false);
              checkOnboardingAndAuth();
            }}
          />
        ) : isAuthenticated ? (
          <CaptureScreen onSignOut={handleSignOut} onShowOnboarding={() => setShowOnboarding(true)} />
        ) : (
          <LoginScreen onAuthSuccess={() => setIsAuthenticated(true)} />
        )}
      </div>
    </ErrorBoundary>
  );
}

