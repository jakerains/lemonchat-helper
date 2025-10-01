/**
 * Native Audio Capture Service
 * 
 * Handles audio capture using the native macOS process tap.
 * Provides a similar interface to AudioCaptureService for consistency.
 */

export interface NativeAudioOptions {
  mode: 'system' | { pid: number };
  onAudioData?: (audioData: Float32Array) => void;
  onVolumeLevel?: (level: number) => void;
}

export class NativeAudioCaptureService {
  private isRecording = false;
  private cleanupCallbacks: (() => void)[] = [];
  private audioContext: AudioContext | null = null;

  /**
   * Check if native audio capture is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      const result = await window.electronAPI.nativeAudio.isAvailable();
      return result.available;
    } catch (error) {
      console.error('Failed to check native audio availability:', error);
      return false;
    }
  }

  /**
   * Start native audio capture
   */
  async startCapture(options: NativeAudioOptions): Promise<void> {
    if (this.isRecording) {
      throw new Error('Already capturing audio');
    }

    // Create audio context for processing
    this.audioContext = new AudioContext({ sampleRate: 48000 });

    // Set up data listener
    const dataCleanup = window.electronAPI.nativeAudio.onData((data) => {
      // Convert array back to Float32Array
      const float32Data = new Float32Array(data.data);
      
      // Calculate volume level
      if (options.onVolumeLevel) {
        const sum = float32Data.reduce((acc, val) => acc + Math.abs(val), 0);
        const level = sum / float32Data.length;
        options.onVolumeLevel(level);
      }

      // Forward audio data
      if (options.onAudioData) {
        options.onAudioData(float32Data);
      }
    });

    // Set up error listener
    const errorCleanup = window.electronAPI.nativeAudio.onError((error) => {
      console.error('Native audio error:', error.error);
      this.stopCapture();
    });

    // Set up ended listener
    const endedCleanup = window.electronAPI.nativeAudio.onEnded(() => {
      console.log('Native audio ended');
      this.stopCapture();
    });

    this.cleanupCallbacks.push(dataCleanup, errorCleanup, endedCleanup);

    // Start the native audio capture
    const result = await window.electronAPI.nativeAudio.start(options);
    if (!result.success) {
      throw new Error(result.error || 'Failed to start native audio');
    }

    this.isRecording = true;
  }

  /**
   * Stop audio capture
   */
  async stopCapture(): Promise<void> {
    if (!this.isRecording) {
      return;
    }

    try {
      await window.electronAPI.nativeAudio.stop();
    } catch (error) {
      console.error('Failed to stop native audio:', error);
    }

    // Clean up listeners
    this.cleanupCallbacks.forEach(cleanup => cleanup());
    this.cleanupCallbacks = [];

    // Close audio context
    if (this.audioContext) {
      await this.audioContext.close();
      this.audioContext = null;
    }

    this.isRecording = false;
  }

  /**
   * Get recording status
   */
  isActive(): boolean {
    return this.isRecording;
  }
}

