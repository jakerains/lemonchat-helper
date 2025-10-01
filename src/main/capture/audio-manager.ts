/**
 * Audio Capture Manager
 * 
 * Handles audio device enumeration and capture coordination.
 * Actual capture happens in the renderer process for Web Audio API access.
 */

import { desktopCapturer, systemPreferences } from 'electron';

export interface AudioDevice {
  id: string;
  label: string;
  kind: 'audioinput' | 'audiooutput';
}

export interface CaptureOptions {
  micDeviceId?: string;
  systemAudio: boolean;
  sampleRate: number;
}

export interface EnumeratedDevice {
  id: string;
  label: string;
  kind: 'audioinput' | 'audiooutput';
  isVirtual?: boolean;
}

export interface DeviceLists {
  inputs: EnumeratedDevice[];
  outputs: EnumeratedDevice[];
  virtualSystem?: EnumeratedDevice[];
}

/**
 * Manages audio capture operations
 */
export class AudioManager {
  private isCapturing = false;

  /**
   * Check microphone permissions
   */
  async checkMicrophonePermission(): Promise<boolean> {
    if (process.platform === 'darwin') {
      const status = systemPreferences.getMediaAccessStatus('microphone');
      return status === 'granted';
    }
    // Windows/Linux: Assume granted (browser will prompt)
    return true;
  }

  /**
   * Request microphone permissions
   */
  async requestMicrophonePermission(): Promise<boolean> {
    if (process.platform === 'darwin') {
      const status = await systemPreferences.askForMediaAccess('microphone');
      return status;
    }
    return true;
  }

  /**
   * Check screen recording permission (needed for system audio on macOS)
   */
  async checkScreenRecordingPermission(): Promise<boolean> {
    if (process.platform === 'darwin') {
      const status = systemPreferences.getMediaAccessStatus('screen');
      return status === 'granted';
    }
    return true;
  }

  /**
   * Get available desktop capture sources (for system audio)
   */
  async getDesktopSources(): Promise<Electron.DesktopCapturerSource[]> {
    const sources = await desktopCapturer.getSources({
      types: ['screen', 'window'],
      thumbnailSize: { width: 150, height: 150 },
    });
    return sources;
  }

  /**
   * Start audio capture
   * Note: Actual capture happens in renderer process
   */
  async startCapture(options: CaptureOptions): Promise<void> {
    if (this.isCapturing) {
      throw new Error('Capture already in progress');
    }

    // Check permissions
    const hasMicPermission = await this.checkMicrophonePermission();
    if (!hasMicPermission) {
      const granted = await this.requestMicrophonePermission();
      if (!granted) {
        throw new Error('Microphone permission denied');
      }
    }

    if (options.systemAudio && process.platform === 'darwin') {
      const hasScreenPermission = await this.checkScreenRecordingPermission();
      if (!hasScreenPermission) {
        throw new Error('Screen recording permission required for system audio on macOS');
      }
    }

    this.isCapturing = true;
  }

  /**
   * Stop audio capture
   */
  async stopCapture(): Promise<void> {
    if (!this.isCapturing) {
      return;
    }

    this.isCapturing = false;
  }

  /**
   * Get capture status
   */
  isCurrentlyCapturing(): boolean {
    return this.isCapturing;
  }

  async enumerateDevices(): Promise<DeviceLists> {
    // Device enumeration is handled in renderer process via navigator.mediaDevices
    // This method is deprecated and will be removed
    return {
      inputs: [],
      outputs: [],
      virtualSystem: [],
    };

    /* OLD CODE - systemPreferences.getMediaSources() doesn't exist
    const result = await systemPreferences.getMediaSources();
    const inputs: EnumeratedDevice[] = [];
    const outputs: EnumeratedDevice[] = [];
    const virtualSystem: EnumeratedDevice[] = [];

    const knownVirtualDrivers = ['BlackHole', 'Soundflower', 'Loopback', 'VB-Audio'];

    for (const source of result) {
      const device: EnumeratedDevice = {
        id: source.id,
        label: source.name,
        kind: source.kind as 'audioinput' | 'audiooutput',
      };

      if (knownVirtualDrivers.some((driver) => source.name.includes(driver))) {
        device.isVirtual = true;
        virtualSystem.push(device);
      }

      if (source.kind === 'audioinput') {
        inputs.push(device);
      } else if (source.kind === 'audiooutput') {
        outputs.push(device);
      }
    }

    return { inputs, outputs, virtualSystem };
    */
  }
}

