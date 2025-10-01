import React, { useState, useEffect } from 'react';
import { Button } from '../../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card';
import { Alert, AlertDescription, AlertTitle } from '../../ui/alert';

interface Step6AuthenticationProps {
  state: any;
  onNext: () => void;
  onBack: () => void;
  onUpdateState: (update: any) => void;
}

export function Step6Authentication({
  state,
  onNext,
  onBack,
  onUpdateState,
}: Step6AuthenticationProps) {
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authPageOpened, setAuthPageOpened] = useState(false);

  useEffect(() => {
    checkAuthStatus();

    // Listen for auth events
    const handleAuthPageOpened = () => {
      setAuthPageOpened(true);
      setIsAuthenticating(true);
    };

    const handleAuthComplete = () => {
      setAuthPageOpened(false);
      setIsAuthenticating(false);
      setIsAuthenticated(true);
      onUpdateState({ authenticated: true });
    };

    window.electronAPI.auth.onAuthPageOpened(handleAuthPageOpened);
    window.electronAPI.auth.onAuthComplete(handleAuthComplete);
  }, []);

  async function checkAuthStatus() {
    try {
      const result = await window.electronAPI.auth.isAuthenticated();
      setIsAuthenticated(result.isAuthenticated);

      if (result.isAuthenticated) {
        onUpdateState({ authenticated: true });
      }
    } catch (error) {
      console.error('Auth check failed:', error);
    }
  }

  async function handleSignIn() {
    setIsAuthenticating(true);
    setAuthError(null);

    try {
      await window.electronAPI.auth.startOAuth();
    } catch (error) {
      console.error('OAuth failed:', error);
      setAuthError((error as Error).message);
      setIsAuthenticating(false);
      setAuthPageOpened(false);
    }
  }

  return (
    <div className="onboarding-step">
      <CardHeader>
        <CardTitle>Connect to LemonChat</CardTitle>
        <CardDescription>
          Sign in with your LemonChat account to sync meetings and transcripts.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {isAuthenticated ? (
          <Alert>
            <AlertTitle>✅ Already connected</AlertTitle>
            <AlertDescription>
              You're signed in to LemonChat. Your captures will sync automatically.
            </AlertDescription>
          </Alert>
        ) : (
          <>
            {authError && (
              <Alert variant="destructive">
                <AlertTitle>Authentication Error</AlertTitle>
                <AlertDescription>{authError}</AlertDescription>
              </Alert>
            )}

            {authPageOpened && (
              <Alert>
                <AlertTitle>Authorization in Progress</AlertTitle>
                <AlertDescription>
                  Please complete the login in your browser. You can close that tab once done.
                </AlertDescription>
              </Alert>
            )}

            <Card className="border-primary/20 bg-primary/5">
              <CardHeader>
                <CardTitle className="text-base">Why connect?</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted-foreground">
                <ul className="ml-4 list-disc space-y-1">
                  <li>Automatically sync meeting transcripts to your LemonChat workspace</li>
                  <li>Access AI-powered summaries and action items</li>
                  <li>Search across all your captured meetings</li>
                  <li>Secure OAuth connection - we never store your password</li>
                </ul>
              </CardContent>
            </Card>

            <div className="flex flex-col gap-3">
              <Button
                onClick={handleSignIn}
                disabled={isAuthenticating}
                variant="default"
                size="lg"
                className="w-full"
              >
                {isAuthenticating ? (
                  <>
                    <span className="spinner-small mr-2" />
                    Waiting for authorization...
                  </>
                ) : (
                  <>🔐 Sign in with LemonChat</>
                )}
              </Button>

              <p className="text-center text-xs text-muted-foreground">
                Don't have an account?{' '}
                <a
                  href="https://lemonch.at/signup"
                  onClick={(e) => {
                    e.preventDefault();
                    window.open('https://lemonch.at/signup');
                  }}
                  className="text-primary underline"
                >
                  Sign up
                </a>
              </p>
            </div>
          </>
        )}
      </CardContent>

      <div className="onboarding-actions">
        <Button variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button onClick={onNext} disabled={!isAuthenticated}>
          {isAuthenticated ? 'Continue' : 'Skip for now'}
        </Button>
      </div>
    </div>
  );
}
