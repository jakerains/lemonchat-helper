/**
 * Capture Screen Component
 * 
 * Main interface for audio capture and transcription.
 */

import React, { useState, useEffect, useRef } from 'react';
import { SettingsPanel } from '../Settings/SettingsPanel';
import { AudioCaptureService, type AudioDeviceLists } from '../../services/audio-capture';
import { NativeAudioCaptureService } from '../../services/native-audio-capture';
import { CloudSTTService, type TranscriptSegment } from '../../services/stt-service';
import { UploadService, type MeetingUpload } from '../../services/upload-service';
import { LiveCaptions } from './LiveCaptions';

interface CaptureScreenProps {
  onSignOut: () => void;
  onShowOnboarding: () => void;
}

interface Caption {
  id: string;
  text: string;
  speaker?: string;
  isFinal: boolean;
  timestamp: number;
}

export function CaptureScreen({ onSignOut, onShowOnboarding }: CaptureScreenProps) {
  const [isCapturing, setIsCapturing] = useState(false);
  const [platform, setPlatform] = useState<string>('');
  const [volumeLevel, setVolumeLevel] = useState(0);
  const [duration, setDuration] = useState(0);
  const [captions, setCaptions] = useState<Caption[]>([]);
  const [showCaptions, setShowCaptions] = useState(true);
  const [captionPosition, setCaptionPosition] = useState<'top' | 'bottom'>('bottom');
  const [devices, setDevices] = useState<AudioDeviceLists>({ inputs: [], outputs: [] });
  const [selectedDevice, setSelectedDevice] = useState<string>('');
  const [selectedSystemDevice, setSelectedSystemDevice] = useState<string>('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [nativeAudioAvailable, setNativeAudioAvailable] = useState(false);
  const [useNativeAudio, setUseNativeAudio] = useState(false);

  const audioServiceRef = useRef<AudioCaptureService>();
  const nativeAudioServiceRef = useRef<NativeAudioCaptureService>();
  const sttServiceRef = useRef<CloudSTTService>();
  const uploadServiceRef = useRef<UploadService>();
  const meetingIdRef = useRef<string>('');
  const startTimeRef = useRef<number>(0);
  const segmentsRef = useRef<TranscriptSegment[]>([]);
  const durationIntervalRef = useRef<number>();
  const deviceChangeCleanupRef = useRef<() => void>();

  useEffect(() => {
    loadPlatformInfo();
    initializeServices();
    refreshAudioDevices();
    checkNativeAudio();

    return () => {
      cleanup();
      deviceChangeCleanupRef.current?.();
    };
  }, []);

  async function checkNativeAudio() {
    if (platform !== 'darwin') return;
    
    try {
      const result = await window.electronAPI.nativeAudio.isAvailable();
      if (result.available) {
        setNativeAudioAvailable(true);
        setUseNativeAudio(true); // Enable by default if available
      }
    } catch (error) {
      console.error('Failed to check native audio:', error);
    }
  }

  async function loadPlatformInfo() {
    const result = await window.electronAPI.system.getPlatform();
    if (result.success) {
      setPlatform(result.platform);
    }
  }

  async function initializeServices() {
    const apiUrl = process.env.NODE_ENV === 'development'
      ? 'http://localhost:3000'
      : 'https://app.lemonchat.com';

    uploadServiceRef.current = new UploadService(apiUrl);
    await uploadServiceRef.current.init();

    audioServiceRef.current = new AudioCaptureService();
    nativeAudioServiceRef.current = new NativeAudioCaptureService();
    
    deviceChangeCleanupRef.current = audioServiceRef.current.onDeviceChange(() => {
      refreshAudioDevices();
    });
  }

  async function refreshAudioDevices() {
    if (!audioServiceRef.current) return;

    try {
      const deviceList = await audioServiceRef.current.getAudioDevices();
      setDevices(deviceList);
      if (deviceList.inputs.length > 0) {
        setSelectedDevice(deviceList.inputs[0].deviceId);
      }
      if (platform === 'darwin' && deviceList.outputs.length > 0) {
        const virtual = deviceList.outputs.find((device) =>
          /blackhole|soundflower|loopback|vb-audio/i.test(device.label),
        );
        setSelectedSystemDevice(virtual?.deviceId || deviceList.outputs[0].deviceId);
      }
    } catch (error) {
      console.error('Failed to load audio devices:', error);
    }
  }

  async function handleStartCapture() {
    try {
      if (!audioServiceRef.current) {
        throw new Error('Audio service not initialized');
      }

      // Generate meeting ID
      meetingIdRef.current = crypto.randomUUID();
      startTimeRef.current = Date.now();
      segmentsRef.current = [];
      setCaptions([]);

      // Get access token
      const token = await window.electron.invoke('get-access-token');
      if (!token) {
        alert('Failed to get access token. Please sign in again.');
        onSignOut();
        return;
      }

      // Initialize STT service
      sttServiceRef.current = new CloudSTTService({
        onPartial: (text, speaker) => {
          // Update partial caption
          setCaptions(prev => {
            const filtered = prev.filter(c => c.isFinal);
            return [
              ...filtered,
              {
                id: 'partial',
                text,
                speaker,
                isFinal: false,
                timestamp: Date.now(),
              },
            ];
          });
        },
        onFinal: (segment) => {
          // Add final caption
          segmentsRef.current.push(segment);
          setCaptions(prev => {
            const filtered = prev.filter(c => c.id !== 'partial');
            return [
              ...filtered,
              {
                id: crypto.randomUUID(),
                text: segment.text,
                speaker: segment.speaker,
                isFinal: true,
                timestamp: Date.now(),
              },
            ];
          });
        },
        onError: (error) => {
          console.error('STT error:', error);
          alert(`Transcription error: ${error.message}`);
        },
      });

      await sttServiceRef.current.start(token);

      // Start audio capture (native or traditional)
      if (useNativeAudio && nativeAudioServiceRef.current) {
        // Use native macOS audio tap
        await nativeAudioServiceRef.current.startCapture({
          mode: 'system',
          onAudioData: (data) => {
            sttServiceRef.current?.processAudio(data, 'system');
          },
          onVolumeLevel: (level) => {
            setVolumeLevel(level);
          },
        });
      } else {
        // Use traditional Web Audio API capture
        await audioServiceRef.current.start({
          micDeviceId: selectedDevice,
          systemAudio: true,
          systemDeviceId: selectedSystemDevice,
          sampleRate: 16000,
          onAudioData: (data, channel) => {
            sttServiceRef.current?.processAudio(data, channel);
          },
          onVolumeLevel: (level) => {
            setVolumeLevel(level);
          },
        });
      }

      setIsCapturing(true);

      // Start duration timer
      durationIntervalRef.current = window.setInterval(() => {
        setDuration(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }, 1000);

    } catch (error) {
      console.error('Start capture error:', error);
      alert(`Failed to start capture: ${(error as Error).message}`);
      await cleanup();
    }
  }

  async function handleStopCapture() {
    try {
      const endTime = Date.now();
      
      // Stop services
      const segments = await sttServiceRef.current?.stop() || segmentsRef.current;
      
      if (useNativeAudio && nativeAudioServiceRef.current) {
        await nativeAudioServiceRef.current.stopCapture();
      } else {
        await audioServiceRef.current?.stop();
      }

      // Clear duration timer
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
        durationIntervalRef.current = undefined;
      }

      // Prepare meeting data
      const fullText = segments.map(s => s.text).join(' ');
      const participants = [...new Set(segments.map(s => s.speaker).filter(Boolean))];

      const meeting: Omit<MeetingUpload, 'id' | 'status' | 'retries' | 'createdAt'> = {
        meetingId: meetingIdRef.current,
        startedAt: new Date(startTimeRef.current).toISOString(),
        endedAt: new Date(endTime).toISOString(),
        participants,
        source: {
          mic: true,
          system: true,
          os: platform || 'unknown',
        },
        engine: {
          type: 'cloud',
          model: 'deepgram-nova-2',
        },
        transcript: {
          language: 'en',
          segments,
          fullText,
        },
        diagnostics: {
          avgLatencyMs: 0, // TODO: Calculate actual latency
        },
      };

      // Queue upload
      if (uploadServiceRef.current) {
        await uploadServiceRef.current.queueUpload(meeting);
        console.log('Meeting queued for upload');
      }

      setIsCapturing(false);
      setDuration(0);
      
      alert('Meeting saved! It will be uploaded to LemonChat automatically.');

    } catch (error) {
      console.error('Stop capture error:', error);
      alert(`Failed to stop capture: ${(error as Error).message}`);
    }
  }

  async function cleanup() {
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
    }
    if (useNativeAudio && nativeAudioServiceRef.current) {
      await nativeAudioServiceRef.current.stopCapture();
    } else {
      await audioServiceRef.current?.stop();
    }
    await sttServiceRef.current?.stop();
  }

  function formatDuration(seconds: number): string {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  return (
    <div className="capture-screen">
      <header className="app-header">
        <div className="header-left">
          <div className="flex items-center gap-3">
            <h1>🍋 Capture Helper</h1>
            <span className="text-xs text-muted-foreground px-2 py-1 rounded-full bg-muted border border-border">
              v0.2.0
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            Connect your microphone and system audio to stream meetings into LemonChat.
          </p>
        </div>
        <div className="header-right">
          <button
            className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm text-muted-foreground shadow-sm transition hover:border-primary hover:text-primary"
            onClick={() => setIsSettingsOpen(true)}
          >
            ⚙️ Settings
          </button>
          {isCapturing && (
            <div className="header-controls">
              <button
                className="btn-secondary btn-small"
                onClick={() => setShowCaptions(!showCaptions)}
              >
                {showCaptions ? '🙈 Hide Captions' : '👁️ Show Captions'}
              </button>
              <button
                className="btn-secondary btn-small"
                onClick={() => setCaptionPosition(captionPosition === 'top' ? 'bottom' : 'top')}
              >
                {captionPosition === 'top' ? '⬇️ Bottom' : '⬆️ Top'}
              </button>
            </div>
          )}
          <button className="btn-secondary btn-small" onClick={onSignOut}>
            Sign Out
          </button>
        </div>
      </header>

      <main className="capture-main">
        <div className="capture-card">
          <h2>Audio Capture</h2>
          
          {/* Native Audio Toggle */}
          {nativeAudioAvailable && (
            <div className="form-group">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={useNativeAudio}
                  onChange={(e) => setUseNativeAudio(e.target.checked)}
                  disabled={isCapturing}
                  className="form-checkbox"
                />
                <span>Use Native Audio Capture (macOS 14.2+)</span>
                <span className="text-xs text-muted-foreground">
                  ✅ No third-party drivers needed
                </span>
              </label>
            </div>
          )}

          <div className="device-selection">
            {!useNativeAudio && (
              <div className="form-group">
                <label htmlFor="mic-device">Microphone</label>
                <select
                  id="mic-device"
                  className="form-control"
                  value={selectedDevice}
                  onChange={(e) => setSelectedDevice(e.target.value)}
                  disabled={isCapturing}
                >
                  {devices.inputs.map(device => (
                    <option key={device.deviceId} value={device.deviceId}>
                      {device.label || `Microphone ${device.deviceId.substring(0, 8)}`}
                    </option>
                  ))}
                  {devices.inputs.length === 0 && <option>Default Microphone</option>}
                </select>
              </div>
            )}

            {!useNativeAudio && (
              <div className="form-group">
                <label htmlFor="system-device">System Audio</label>
                {platform === 'darwin' ? (
                  <select
                  id="system-device"
                  className="form-control"
                  value={selectedSystemDevice}
                  onChange={(e) => setSelectedSystemDevice(e.target.value)}
                  disabled={isCapturing}
                >
                  {devices.outputs
                    .filter(device => /blackhole|soundflower|loopback|vb-audio/i.test(device.label))
                    .map(device => (
                      <option key={device.deviceId} value={device.deviceId}>
                        {device.label}
                      </option>
                    ))}
                  {devices.outputs.length === 0 && (
                    <option>BlackHole 2ch (install if not available)</option>
                  )}
                </select>
              ) : (
                <select id="system-device" className="form-control" disabled>
                  <option>
                    {platform === 'win32'
                      ? 'Stereo Mix / VB-Audio Cable'
                      : 'PulseAudio Monitor'}
                  </option>
                </select>
              )}
              </div>
            )}
          </div>

          <div className="vu-meter">
            <div className="vu-bar">
              <div 
                className="vu-fill" 
                style={{ 
                  width: `${volumeLevel * 100}%`,
                  backgroundColor: volumeLevel > 0.8 ? '#ef4444' : volumeLevel > 0.5 ? '#f59e0b' : '#10b981'
                }} 
              />
            </div>
            <div className="vu-label">
              {Math.round(volumeLevel * 100)}%
            </div>
          </div>

          <div className="capture-controls">
            {isCapturing ? (
              <button
                className="btn-danger btn-large"
                onClick={handleStopCapture}
              >
                <span>⏹</span>
                Stop Capture
              </button>
            ) : (
              <button
                className="btn-primary btn-large"
                onClick={handleStartCapture}
              >
                <span>●</span>
                Start Capture
              </button>
            )}
          </div>

          {isCapturing && (
            <div className="capture-status">
              <span className="status-indicator pulse" />
              <span>Capturing • {formatDuration(duration)} • Cloud STT • {captions.filter(c => c.isFinal).length} segments</span>
            </div>
          )}

          {!isCapturing && captions.length > 0 && (
            <div className="capture-status">
              <span className="status-indicator" style={{ backgroundColor: '#10b981' }} />
              <span>Last session: {captions.filter(c => c.isFinal).length} segments captured</span>
            </div>
          )}
        </div>

        {!isCapturing && captions.length > 0 && (
          <div className="info-card">
            <h3>✅ Meeting Saved</h3>
            <p>
              Your meeting has been captured and will be uploaded to LemonChat automatically.
              View it in the LemonChat web app under "Captured Meetings".
            </p>
          </div>
        )}
      </main>

      {/* Live Captions Overlay */}
      <LiveCaptions 
        captions={captions}
        isVisible={showCaptions && isCapturing}
        position={captionPosition}
      />

      <SettingsPanel
        open={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onRerunOnboarding={() => {
          setIsSettingsOpen(false);
          onShowOnboarding();
        }}
      />
    </div>
  );
}

