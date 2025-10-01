import React from 'react';
import { Button } from '../../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card';
import { Badge } from '../../ui/badge';

interface Step7CompleteProps {
  onComplete: () => void;
}

export function Step7Complete({ onComplete }: Step7CompleteProps) {
  return (
    <div className="onboarding-step">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <span className="text-4xl">🎉</span>
        </div>
        <CardTitle className="text-2xl">You're all set!</CardTitle>
        <CardDescription>
          LemonChat Capture Helper is ready to start capturing and transcribing your meetings.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="border-primary/20">
            <CardHeader>
              <CardTitle className="text-base">🎤 Capture meetings</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p>
                Record your microphone and system audio from Zoom, Teams, or any other app. All
                recordings are stored locally on your machine.
              </p>
            </CardContent>
          </Card>

          <Card className="border-primary/20">
            <CardHeader>
              <CardTitle className="text-base">📝 Auto-transcribe</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p>
                Real-time transcription streams to LemonChat, with offline fallback using
                Whisper or Parakeet models for privacy.
              </p>
            </CardContent>
          </Card>

          <Card className="border-primary/20">
            <CardHeader>
              <CardTitle className="text-base">🔍 Search & insights</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p>
                Access AI-powered summaries, action items, and search across all your captured
                meetings in the LemonChat dashboard.
              </p>
            </CardContent>
          </Card>

          <Card className="border-primary/20">
            <CardHeader>
              <CardTitle className="text-base">🔐 Private & secure</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p>
                Your audio files stay on your device. Only transcripts are synced to LemonChat
                via secure OAuth connection.
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="border-emerald-500/20 bg-emerald-500/5">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-base">Quick Tips</CardTitle>
                <CardDescription>Get the most out of LemonChat Capture Helper</CardDescription>
              </div>
              <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600">
                Pro
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <ul className="ml-4 list-disc space-y-1">
              <li>
                <strong>Settings:</strong> Access settings anytime to change audio devices, storage
                location, or offline models.
              </li>
              <li>
                <strong>Recordings Library:</strong> Playback and re-transcribe any saved recording
                from the main screen.
              </li>
              <li>
                <strong>Offline Mode:</strong> Transcription works even without internet using your
                downloaded offline model.
              </li>
              <li>
                <strong>System Tray:</strong> The app runs in the background - look for the icon in
                your menu bar.
              </li>
            </ul>
          </CardContent>
        </Card>

        <div className="flex flex-col items-center gap-3">
          <Button onClick={onComplete} variant="default" size="lg" className="w-full md:w-auto">
            Start Capturing 🚀
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            Need help?{' '}
            <a
              href="https://lemonch.at/help"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline"
            >
              Visit our help center
            </a>
          </p>
        </div>
      </CardContent>
    </div>
  );
}
