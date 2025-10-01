import React, { useState } from 'react';
import { Button } from '../../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card';
import { Alert, AlertDescription, AlertTitle } from '../../ui/alert';

interface Step4AudioSetupProps {
  state: any;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
  onUpdateState: (update: any) => void;
}

export function Step4AudioSetup({
  state,
  onNext,
  onBack,
  onSkip,
  onUpdateState,
}: Step4AudioSetupProps) {
  const [openingAudioMidi, setOpeningAudioMidi] = useState(false);

  async function openAudioMidiSetup() {
    setOpeningAudioMidi(true);
    try {
      await window.electronAPI.onboarding.openAudioMidiSetup();
      onUpdateState({ multiOutputConfigured: true });
    } catch (error) {
      console.error('Failed to open Audio MIDI Setup:', error);
    } finally {
      setOpeningAudioMidi(false);
    }
  }

  return (
    <div className="onboarding-step">
      <CardHeader>
        <CardTitle>Configure Multi-Output Device (macOS)</CardTitle>
        <CardDescription>
          Create a virtual audio device to capture system audio and send it to both your speakers
          and LemonChat.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <Alert>
          <AlertTitle>📋 Setup Instructions</AlertTitle>
          <AlertDescription className="space-y-2">
            <ol className="ml-4 list-decimal space-y-2 text-sm">
              <li>Click "Open Audio MIDI Setup" below</li>
              <li>Click the "+" button in the bottom-left corner</li>
              <li>Select "Create Multi-Output Device"</li>
              <li>
                Check the boxes for:
                <ul className="ml-6 mt-1 list-disc space-y-1">
                  <li>
                    <strong>Your speakers/headphones</strong> (so you can hear audio)
                  </li>
                  <li>
                    <strong>BlackHole 2ch</strong> (or your virtual driver)
                  </li>
                </ul>
              </li>
              <li>Rename it to "LemonChat Multi-Output" (optional)</li>
              <li>In System Settings → Sound → Output, select "Multi-Output Device"</li>
            </ol>
          </AlertDescription>
        </Alert>

        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-base">Why is this needed?</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            <p>
              Virtual audio drivers like BlackHole capture system audio, but they don't play it
              through your speakers. A Multi-Output Device sends audio to <strong>both</strong>{' '}
              your speakers (so you can hear) and BlackHole (so LemonChat can capture).
            </p>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-3">
          <Button
            onClick={openAudioMidiSetup}
            disabled={openingAudioMidi}
            variant="default"
            size="lg"
          >
            {openingAudioMidi ? 'Opening...' : '🔊 Open Audio MIDI Setup'}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            Once you've created the Multi-Output Device, click Continue below.
          </p>
        </div>

        <Alert variant="default">
          <AlertTitle>💡 Pro Tip</AlertTitle>
          <AlertDescription>
            You can skip this step and configure it later if you prefer. LemonChat will still
            capture your microphone audio.
          </AlertDescription>
        </Alert>
      </CardContent>

      <div className="onboarding-actions">
        <Button variant="outline" onClick={onBack}>
          Back
        </Button>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onSkip}>
            Skip for now
          </Button>
          <Button onClick={onNext}>Continue</Button>
        </div>
      </div>
    </div>
  );
}
