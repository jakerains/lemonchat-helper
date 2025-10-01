import React, { useEffect, useState } from 'react';
import { Button } from '../../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card';
import { Alert, AlertDescription, AlertTitle } from '../../ui/alert';
import { Badge } from '../../ui/badge';

interface Step3VirtualDriverProps {
  state: any;
  platform: string;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
  onUpdateState: (update: any) => void;
}

interface VirtualDriver {
  name: string;
  description: string;
  installMethod: 'homebrew' | 'manual' | 'unavailable';
  homebrewPackage?: string;
  downloadUrl?: string;
  detected?: boolean;
}

const VIRTUAL_DRIVERS: Record<string, VirtualDriver[]> = {
  darwin: [
    {
      name: 'BlackHole 2ch',
      description: 'Recommended - Lightweight, open-source audio loopback (2-channel)',
      installMethod: 'homebrew',
      homebrewPackage: 'blackhole-2ch',
      downloadUrl: 'https://existential.audio/blackhole/',
    },
    {
      name: 'BlackHole 16ch',
      description: 'High-channel audio loopback (16-channel)',
      installMethod: 'homebrew',
      homebrewPackage: 'blackhole-16ch',
      downloadUrl: 'https://existential.audio/blackhole/',
    },
    {
      name: 'Soundflower',
      description: 'Legacy virtual audio driver',
      installMethod: 'manual',
      downloadUrl: 'https://github.com/mattingalls/Soundflower/releases',
    },
    {
      name: 'Loopback',
      description: 'Premium virtual audio routing (paid)',
      installMethod: 'manual',
      downloadUrl: 'https://rogueamoeba.com/loopback/',
    },
  ],
  win32: [
    {
      name: 'VB-Audio Cable',
      description: 'Virtual audio device for Windows',
      installMethod: 'manual',
      downloadUrl: 'https://vb-audio.com/Cable/',
    },
    {
      name: 'Stereo Mix',
      description: 'Built-in Windows audio loopback (may need to be enabled)',
      installMethod: 'unavailable',
    },
  ],
  linux: [
    {
      name: 'PulseAudio Monitor',
      description: 'Built-in PulseAudio loopback (already available)',
      installMethod: 'unavailable',
    },
  ],
};

export function Step3VirtualDriver({
  state,
  platform,
  onNext,
  onBack,
  onSkip,
  onUpdateState,
}: Step3VirtualDriverProps) {
  const [drivers, setDrivers] = useState<VirtualDriver[]>([]);
  const [detecting, setDetecting] = useState(true);
  const [hasHomebrew, setHasHomebrew] = useState(false);
  const [installing, setInstalling] = useState<string | null>(null);
  const [installResult, setInstallResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const [nativeAudioAvailable, setNativeAudioAvailable] = useState(false);
  const [checkingNative, setCheckingNative] = useState(true);

  useEffect(() => {
    detectDrivers();
    checkHomebrew();
    checkNativeAudio();
  }, [platform]);

  async function detectDrivers() {
    setDetecting(true);
    try {
      const result = await window.electronAPI.onboarding.detectVirtualDriver();
      const platformDrivers = VIRTUAL_DRIVERS[platform] || [];

      // Mark detected drivers
      const updatedDrivers = platformDrivers.map((driver) => ({
        ...driver,
        detected: result.drivers.includes(driver.name),
      }));

      setDrivers(updatedDrivers);

      // Update state with detection result
      onUpdateState({
        virtualDriver: {
          detected: result.detected,
          drivers: result.drivers,
        },
      });
    } catch (error) {
      console.error('Driver detection failed:', error);
      setDrivers(VIRTUAL_DRIVERS[platform] || []);
    } finally {
      setDetecting(false);
    }
  }

  async function checkHomebrew() {
    if (platform !== 'darwin') return;

    try {
      const result = await window.electronAPI.onboarding.checkCommand('brew');
      setHasHomebrew(result.available);
    } catch (error) {
      setHasHomebrew(false);
    }
  }

  async function checkNativeAudio() {
    if (platform !== 'darwin') {
      setCheckingNative(false);
      return;
    }

    try {
      const result = await window.electronAPI.nativeAudio.isAvailable();
      setNativeAudioAvailable(result.available);
      
      if (result.available) {
        onUpdateState({
          nativeAudioTap: {
            available: true,
            method: 'native',
          },
        });
      }
    } catch (error) {
      console.error('Failed to check native audio:', error);
      setNativeAudioAvailable(false);
    } finally {
      setCheckingNative(false);
    }
  }

  async function installDriver(driver: VirtualDriver) {
    if (driver.installMethod === 'homebrew' && !driver.homebrewPackage) return;

    setInstalling(driver.name);
    setInstallResult(null);

    try {
      if (driver.installMethod === 'homebrew' && hasHomebrew) {
        const result = await window.electronAPI.onboarding.installHomebrewDriver(
          driver.homebrewPackage!,
        );

        if (result.success) {
          setInstallResult({
            success: true,
            message: `${driver.name} installed successfully! Detecting drivers...`,
          });

          // Re-detect drivers after installation
          setTimeout(() => detectDrivers(), 2000);
        } else {
          setInstallResult({
            success: false,
            message: result.error || 'Installation failed. Please try manual installation.',
          });
        }
      } else if (driver.installMethod === 'homebrew' && !hasHomebrew && driver.downloadUrl) {
        // If Homebrew missing, open manual installer instead
        await window.electronAPI.onboarding.openDriverInstaller(driver.downloadUrl);
        setInstallResult({
          success: true,
          message: 'Opening downloaded installer... Follow the prompts to install BlackHole.',
        });
      } else if (driver.installMethod === 'manual' && driver.downloadUrl) {
        await window.electronAPI.onboarding.openDriverInstaller(driver.downloadUrl);
        setInstallResult({
          success: true,
          message: 'Opening installer... Please follow the installation instructions.',
        });
      }
    } catch (error) {
      setInstallResult({
        success: false,
        message: `Installation failed: ${(error as Error).message}`,
      });
    } finally {
      setInstalling(null);
    }
  }

  const hasDetectedDriver = drivers.some((d) => d.detected);
  const canAutoInstall = platform === 'darwin' && hasHomebrew;

  return (
    <div className="onboarding-step">
      <CardHeader>
        <CardTitle>System Audio Capture</CardTitle>
        <CardDescription>
          {platform === 'darwin'
            ? 'Choose how to capture system audio from Zoom, Teams, and other apps.'
            : platform === 'win32'
              ? 'Set up a virtual audio cable to route system audio into LemonChat.'
              : 'PulseAudio provides built-in audio monitoring for system audio capture.'}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Native Audio Tap (macOS 14.2+) */}
        {platform === 'darwin' && checkingNative ? (
          <div className="flex items-center gap-3 rounded-lg border border-border bg-muted p-4">
            <span className="inline-flex h-2.5 w-2.5 animate-ping rounded-full bg-primary" />
            <p className="text-sm text-muted-foreground">Checking for native audio capture...</p>
          </div>
        ) : platform === 'darwin' && nativeAudioAvailable ? (
          <Alert>
            <AlertTitle>✅ Native Audio Capture Available</AlertTitle>
            <AlertDescription>
              Your system supports native audio capture (macOS 14.2+).
              <br />
              <strong>No third-party software required!</strong> LemonHelper can capture system audio directly using Apple's Core Audio API.
            </AlertDescription>
          </Alert>
        ) : null}

        {/* Virtual Driver Detection */}
        {detecting ? (
          <div className="flex items-center gap-3 rounded-lg border border-border bg-muted p-4">
            <span className="inline-flex h-2.5 w-2.5 animate-ping rounded-full bg-primary" />
            <p className="text-sm text-muted-foreground">Detecting installed drivers...</p>
          </div>
        ) : hasDetectedDriver ? (
          <Alert>
            <AlertTitle>✅ Virtual driver detected</AlertTitle>
            <AlertDescription>
              Found: {drivers.filter((d) => d.detected).map((d) => d.name).join(', ')}
              <br />
              You're all set to capture system audio!
            </AlertDescription>
          </Alert>
        ) : !nativeAudioAvailable && platform === 'darwin' ? (
          <Alert variant="destructive">
            <AlertTitle>⚠️ No virtual driver detected</AlertTitle>
            <AlertDescription>
              Install one of the options below to capture system audio during meetings.
            </AlertDescription>
          </Alert>
        ) : null}

        {installResult && (
          <Alert variant={installResult.success ? 'default' : 'destructive'}>
            <AlertTitle>{installResult.success ? '✅ Success' : '❌ Error'}</AlertTitle>
            <AlertDescription>{installResult.message}</AlertDescription>
          </Alert>
        )}

        {/* Only show virtual drivers if native audio is NOT available or already has a driver */}
        {(!nativeAudioAvailable || hasDetectedDriver) && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold">
              {nativeAudioAvailable ? 'Alternative: Virtual Audio Drivers' : `Available drivers for ${platform}`}
            </h3>

          {drivers.map((driver) => (
            <Card key={driver.name} className={driver.detected ? 'border-primary' : ''}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-base">{driver.name}</CardTitle>
                    <CardDescription className="text-sm">{driver.description}</CardDescription>
                  </div>
                  {driver.detected && <Badge variant="default">Installed</Badge>}
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                {driver.installMethod === 'homebrew' && (
                  <div className="flex flex-col gap-2">
                    <Button
                      onClick={() => installDriver(driver)}
                      disabled={driver.detected || installing === driver.name}
                      variant="secondary"
                      size="sm"
                    >
                      {installing === driver.name
                        ? 'Installing...'
                        : driver.detected
                          ? 'Already installed'
                          : hasHomebrew
                            ? 'Install via Homebrew'
                            : 'Install manually'}
                    </Button>
                    {!hasHomebrew && (
                      <p className="text-xs text-muted-foreground">
                        We couldn’t detect Homebrew. Click the button above to open the BlackHole installer, or install Homebrew from{' '}
                        <a
                          href="https://brew.sh"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary underline"
                        >
                          brew.sh
                        </a>
                        .
                      </p>
                    )}
                  </div>
                )}
                {driver.installMethod === 'manual' && (
                  <Button
                    onClick={() => installDriver(driver)}
                    disabled={driver.detected || installing === driver.name}
                    variant="secondary"
                    size="sm"
                  >
                    {installing === driver.name
                      ? 'Opening installer...'
                      : driver.detected
                        ? 'Already installed'
                        : 'Download & install'}
                  </Button>
                )}
                {driver.installMethod === 'unavailable' && (
                  <p className="text-xs text-muted-foreground">
                    {platform === 'win32'
                      ? 'Enable in Sound settings → Recording → Show Disabled Devices'
                      : 'Already available on your system'}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
          </div>
        )}

        {platform === 'darwin' && !hasHomebrew && !nativeAudioAvailable && (
          <Alert>
            <AlertTitle>💡 Install Homebrew for easy setup</AlertTitle>
            <AlertDescription>
              Homebrew makes installing virtual drivers much easier. Install it from{' '}
              <a
                href="https://brew.sh"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                brew.sh
              </a>
              , then refresh this page.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>

      <div className="onboarding-actions">
        <Button variant="outline" onClick={onBack}>
          Back
        </Button>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onSkip}>
            Skip for now
          </Button>
          <Button onClick={onNext} disabled={detecting || checkingNative}>
            {nativeAudioAvailable || hasDetectedDriver ? 'Continue' : 'Skip & continue'}
          </Button>
        </div>
      </div>
    </div>
  );
}
