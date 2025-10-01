/**
 * Native Audio Bridge
 * 
 * Bridges the Swift helper's PCM audio output with the Electron audio pipeline.
 * Converts raw PCM chunks into a format compatible with the Web Audio API.
 */

import { EventEmitter } from 'events';
import { nativeAudioTap, AudioProcess } from './native-audio-tap';

export interface NativeAudioBridgeOptions {
  /** Target mode: 'system' for all audio, or specific PID */
  mode: 'system' | { pid: number };
  /** Sample rate (default: 48000) */
  sampleRate?: number;
  /** Channels (default: 2 for stereo) */
  channels?: number;
}

export interface AudioChunk {
  /** Raw PCM float32 audio data */
  data: Float32Array;
  /** Number of samples per channel */
  frameCount: number;
  /** Timestamp in milliseconds */
  timestamp: number;
}

/**
 * Bridges native audio tap to Electron's audio pipeline
 */
export class NativeAudioBridge extends EventEmitter {
  private isRunning = false;
  private startTime = 0;
  private sampleRate: number;
  private channels: number;
  private bytesPerSample = 4; // Float32 = 4 bytes

  constructor() {
    super();
    this.sampleRate = 48000;
    this.channels = 2;
  }

  /**
   * Check if native audio is available
   */
  async isAvailable(): Promise<boolean> {
    return await nativeAudioTap.isAvailable();
  }

  /**
   * List available audio processes
   */
  async listProcesses(): Promise<AudioProcess[]> {
    return await nativeAudioTap.listProcesses();
  }

  /**
   * Start capturing audio
   */
  async start(options: NativeAudioBridgeOptions): Promise<void> {
    if (this.isRunning) {
      throw new Error('Native audio bridge is already running');
    }

    this.sampleRate = options.sampleRate || 48000;
    this.channels = options.channels || 2;
    this.startTime = Date.now();

    console.log(`Starting native audio bridge: ${this.sampleRate}Hz, ${this.channels}ch`);

    await nativeAudioTap.start({
      mode: options.mode,
      onData: (chunk: Buffer) => this.handlePCMChunk(chunk),
      onError: (error: Error) => this.handleError(error),
      onEnd: () => this.handleEnd(),
    });

    this.isRunning = true;
    this.emit('started');
  }

  /**
   * Stop capturing audio
   */
  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    console.log('Stopping native audio bridge');
    await nativeAudioTap.stop();
    this.isRunning = false;
    this.emit('stopped');
  }

  /**
   * Handle raw PCM chunks from the Swift helper
   */
  private handlePCMChunk(chunk: Buffer): void {
    try {
      // Convert Buffer to Float32Array
      // The Swift helper outputs raw PCM as Float32 (4 bytes per sample)
      const float32Data = new Float32Array(
        chunk.buffer,
        chunk.byteOffset,
        chunk.byteLength / this.bytesPerSample
      );

      // Calculate frame count (samples per channel)
      const frameCount = float32Data.length / this.channels;

      const audioChunk: AudioChunk = {
        data: float32Data,
        frameCount,
        timestamp: Date.now() - this.startTime,
      };

      // Emit the audio chunk for consumption
      this.emit('audioData', audioChunk);
    } catch (error) {
      console.error('Failed to process PCM chunk:', error);
      this.emit('error', error);
    }
  }

  /**
   * Handle errors from the native tap
   */
  private handleError(error: Error): void {
    console.error('Native audio tap error:', error);
    this.isRunning = false;
    this.emit('error', error);
  }

  /**
   * Handle tap ending
   */
  private handleEnd(): void {
    console.log('Native audio tap ended');
    this.isRunning = false;
    this.emit('ended');
  }

  /**
   * Get current status
   */
  getStatus(): { running: boolean; sampleRate: number; channels: number } {
    return {
      running: this.isRunning,
      sampleRate: this.sampleRate,
      channels: this.channels,
    };
  }
}

// Singleton instance
export const nativeAudioBridge = new NativeAudioBridge();

