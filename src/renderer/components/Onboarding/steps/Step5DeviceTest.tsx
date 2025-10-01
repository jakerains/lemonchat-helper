import React, { useState, useEffect, useRef } from 'react';
import { Button } from '../../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card';
import { Alert, AlertDescription, AlertTitle } from '../../ui/alert';
import { AudioCaptureService } from '../../../services/audio-capture';

interface Step5DeviceTestProps {
  state: any;
  onNext: () => void;
  onBack: () => void;
  onUpdateState: (update: any) => void;
}

export function Step5DeviceTest({
  state,
  onNext,
  onBack,
  onUpdateState,
}: Step5DeviceTestProps) {
  const [micDevices, setMicDevices] = useState<MediaDeviceInfo[]>([]);
  const [systemDevices, setSystemDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedMic, setSelectedMic] = useState<string>('');
  const [selectedSystem, setSelectedSystem] = useState<string>('');
  const [isTesting, setIsTesting] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [systemLevel, setSystemLevel] = useState(0);

  const audioServiceRef = useRef(new AudioCaptureService());
  const animationFrameRef = useRef<number>();
  const analyserRef = useRef<AnalyserNode | null>(null);

  useEffect(() => {
    loadDevices();

    return () => {
      stopTesting();
    };
  }, []);

  async function loadDevices() {
    try {
      const audioService = audioServiceRef.current;
      const mics = await audioService.getAudioDevices();
      const systems = await audioService.getSystemAudioDevices();

      setMicDevices(mics);
      setSystemDevices(systems);

      // Pre-select devices if already chosen
      if (state.devicesSelected?.mic) {
        setSelectedMic(state.devicesSelected.mic);
      } else if (mics.length > 0) {
        setSelectedMic(mics[0].deviceId);
      }

      if (state.devicesSelected?.systemAudio) {
        setSelectedSystem(state.devicesSelected.systemAudio);
      } else if (systems.length > 0) {
        setSelectedSystem(systems[0].deviceId);
      }
    } catch (error) {
      console.error('Failed to load devices:', error);
    }
  }

  async function startTesting() {
    if (!selectedMic) return;

    setIsTesting(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: selectedMic ? { exact: selectedMic } : undefined,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateLevel = () => {
        if (!analyserRef.current) return;

        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        setMicLevel(Math.min(100, (average / 255) * 100));

        animationFrameRef.current = requestAnimationFrame(updateLevel);
      };

      updateLevel();
    } catch (error) {
      console.error('Failed to start audio test:', error);
      setIsTesting(false);
    }
  }

  function stopTesting() {
    setIsTesting(false);
    setMicLevel(0);
    setSystemLevel(0);

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    analyserRef.current = null;
  }

  function handleContinue() {
    stopTesting();
    onUpdateState({
      devicesSelected: {
        mic: selectedMic,
        systemAudio: selectedSystem,
      },
    });
    onNext();
  }

  return (
    <div className="onboarding-step">
      <CardHeader>
        <CardTitle>Test Audio Devices</CardTitle>
        <CardDescription>
          Select and test your microphone and system audio to ensure they're working correctly.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="space-y-3">
          <label className="text-sm font-medium">Microphone</label>
          <select
            className="form-control w-full"
            value={selectedMic}
            onChange={(e) => {
              setSelectedMic(e.target.value);
              if (isTesting) {
                stopTesting();
                setTimeout(() => startTesting(), 100);
              }
            }}
          >
            <option value="">Select microphone...</option>
            {micDevices.map((device) => (
              <option key={device.deviceId} value={device.deviceId}>
                {device.label || `Microphone ${device.deviceId.substring(0, 6)}`}
              </option>
            ))}
          </select>

          {selectedMic && (
            <Card className="border-primary/20">
              <CardContent className="pt-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Input level</span>
                    <span className="font-mono text-xs">{Math.round(micLevel)}%</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-primary transition-all duration-100"
                      style={{ width: `${micLevel}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {isTesting
                      ? 'Speak into your microphone to see the level move'
                      : 'Click "Start Test" to check your microphone'}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-3">
          <label className="text-sm font-medium">System Audio (Optional)</label>
          <select
            className="form-control w-full"
            value={selectedSystem}
            onChange={(e) => setSelectedSystem(e.target.value)}
          >
            <option value="">No system audio capture</option>
            {systemDevices.map((device) => (
              <option key={device.deviceId} value={device.deviceId}>
                {device.label || `System Audio ${device.deviceId.substring(0, 6)}`}
              </option>
            ))}
          </select>

          {systemDevices.length === 0 && (
            <Alert variant="default">
              <AlertTitle>💡 No virtual driver detected</AlertTitle>
              <AlertDescription>
                Install BlackHole or another virtual audio driver to capture system audio from Zoom,
                Teams, etc.
              </AlertDescription>
            </Alert>
          )}
        </div>

        <div className="flex gap-2">
          {!isTesting ? (
            <Button onClick={startTesting} disabled={!selectedMic} variant="default">
              🎤 Start Test
            </Button>
          ) : (
            <Button onClick={stopTesting} variant="secondary">
              ⏹️ Stop Test
            </Button>
          )}
        </div>
      </CardContent>

      <div className="onboarding-actions">
        <Button variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button onClick={handleContinue} disabled={!selectedMic}>
          Continue
        </Button>
      </div>
    </div>
  );
}
