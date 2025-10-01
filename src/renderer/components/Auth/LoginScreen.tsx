/**
 * Login Screen Component
 * 
 * Handles OAuth authentication flow.
 */

import React, { useState } from 'react';
import logo from '../../assets/lemonlogo_trans.png';

interface LoginScreenProps {
  onAuthSuccess: () => void;
}

export function LoginScreen({ onAuthSuccess }: LoginScreenProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignIn() {
    setIsLoading(true);
    setError(null);

    try {
      const result = await window.electronAPI.auth.startOAuth();
      if (!result.success) {
        setError(result.error || 'Failed to start authentication');
      }
      // Success will be handled by OAuth callback
    } catch (err) {
      setError('Failed to start authentication');
      console.error('Sign in error:', err);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-header">
          <img src={logo} alt="LemonChat" className="logo logo-small" />
          <h1>LemonChat Capture Helper</h1>
          <p className="subtitle">
            Sign in to connect with your LemonChat workspace
          </p>
        </div>

        <div className="login-body">
          <section className="login-hero">
            <h2>Record smarter meetings.</h2>
            <p>
              Capture high-quality transcripts locally, stream live to LemonChat, and stay in sync with your team automatically.
            </p>
            <ul>
              <li>Local audio storage with privacy controls</li>
              <li>Real-time streaming to LemonChat</li>
              <li>Offline transcription with Whisper &amp; Parakeet</li>
            </ul>
          </section>

          <section className="login-actions">
            {error && (
              <div className="error-message">
                <span className="error-icon">⚠️</span>
                <span>{error}</span>
              </div>
            )}

            <button
              className="btn-primary btn-large login-button"
              onClick={handleSignIn}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span className="spinner-small" />
                  Waiting for authorization...
                </>
              ) : (
                <>
                  <span role="img" aria-hidden="true">
                    🔐
                  </span>
                  Sign in with LemonChat
                </>
              )}
            </button>

            <p className="login-note">Works with your LemonChat workspace</p>

            <div className="login-footer">
              <p>
                Don't have an account?{' '}
                <a
                  href="https://app.lemonchat.com/signup"
                  onClick={(e) => {
                    e.preventDefault();
                    window.open('https://app.lemonchat.com/signup');
                  }}
                >
                  Sign up
                </a>
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

