/**
 * Native macOS Audio Tap Integration
 * 
 * Uses the Swift helper (mac-audio-tap) to capture system audio
 * via Core Audio Process Tap API (macOS 14.2+).
 * 
 * Benefits over virtual drivers:
 * - No third-party software installation required
 * - Per-app audio isolation
 * - System-wide audio capture
 * - Native Apple APIs (more reliable)
 */

import { spawn, ChildProcess } from 'child_process';
import { app } from 'electron';
import path from 'path';
import fs from 'fs/promises';

export interface AudioProcess {
  id: number;
  kind: 'process' | 'app';
  name: string;
  audioActive: boolean;
  bundleID?: string;
  bundleURL?: string;
  objectID: number;
}

export interface NativeAudioTapOptions {
  /** Target mode: 'system' for all audio, or specific PID */
  mode: 'system' | { pid: number };
  /** Callback for raw PCM data */
  onData: (chunk: Buffer) => void;
  /** Callback for errors */
  onError: (error: Error) => void;
  /** Callback when tap ends */
  onEnd: () => void;
}

export class NativeAudioTap {
  private helperProcess: ChildProcess | null = null;
  private helperPath: string;
  private isRunning = false;

  constructor() {
    // Path to the bundled Swift helper binary
    this.helperPath = this.getHelperPath();
  }

  /**
   * Get the path to the Swift helper binary
   */
  private getHelperPath(): string {
    const isDev = process.env.NODE_ENV === 'development' || process.env.LEMONCHAT_DEV_MODE === 'true';
    
    if (isDev) {
      // Development: use the binary from native/bin
      return path.join(__dirname, '../../../native/bin/mac-audio-tap');
    } else {
      // Production: bundled in app.asar or app.asar.unpacked
      return path.join(process.resourcesPath, 'app.asar.unpacked/native/bin/mac-audio-tap');
    }
  }

  /**
   * Check if the native audio tap is available on this system
   */
  async isAvailable(): Promise<boolean> {
    try {
      // Check macOS version (14.2+)
      const release = await this.getMacOSVersion();
      const [major, minor] = release.split('.').map(Number);
      
      if (major < 14 || (major === 14 && minor < 2)) {
        console.log(`Native audio tap requires macOS 14.2+, found ${release}`);
        return false;
      }

      // Check if helper binary exists
      await fs.access(this.helperPath);
      return true;
    } catch (error) {
      console.error('Native audio tap not available:', error);
      return false;
    }
  }

  /**
   * Get macOS version
   */
  private async getMacOSVersion(): Promise<string> {
    const os = await import('os');
    return os.release(); // e.g., "23.2.0" for macOS 14.2
  }

  /**
   * List all audio-capable processes
   */
  async listProcesses(): Promise<AudioProcess[]> {
    return new Promise((resolve, reject) => {
      const helper = spawn(this.helperPath, ['--list']);
      let stdout = '';
      let stderr = '';

      helper.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      helper.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      helper.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`Helper exited with code ${code}: ${stderr}`));
          return;
        }

        try {
          const processes = JSON.parse(stdout) as AudioProcess[];
          resolve(processes);
        } catch (error) {
          reject(new Error(`Failed to parse process list: ${(error as Error).message}`));
        }
      });

      helper.on('error', (error) => {
        reject(error);
      });
    });
  }

  /**
   * Start capturing audio with the native tap
   */
  async start(options: NativeAudioTapOptions): Promise<void> {
    if (this.isRunning) {
      throw new Error('Native audio tap is already running');
    }

    const available = await this.isAvailable();
    if (!available) {
      throw new Error('Native audio tap is not available on this system');
    }

    // Build command args
    const args = ['--tap'];
    if (options.mode === 'system') {
      args.push('system');
    } else {
      args.push(`pid:${options.mode.pid}`);
    }

    console.log(`Starting native audio tap: ${this.helperPath} ${args.join(' ')}`);

    // Spawn the helper process
    this.helperProcess = spawn(this.helperPath, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    this.isRunning = true;

    // Handle stdout (raw PCM data)
    this.helperProcess.stdout!.on('data', (chunk: Buffer) => {
      options.onData(chunk);
    });

    // Handle stderr (logs/errors)
    this.helperProcess.stderr!.on('data', (data: Buffer) => {
      const message = data.toString().trim();
      console.warn(`Native audio tap stderr: ${message}`);
    });

    // Handle process exit
    this.helperProcess.on('close', (code) => {
      this.isRunning = false;
      console.log(`Native audio tap exited with code ${code}`);
      options.onEnd();
    });

    // Handle process errors
    this.helperProcess.on('error', (error) => {
      this.isRunning = false;
      console.error('Native audio tap error:', error);
      options.onError(error);
    });
  }

  /**
   * Stop capturing audio
   */
  async stop(): Promise<void> {
    if (!this.helperProcess || !this.isRunning) {
      return;
    }

    console.log('Stopping native audio tap');
    
    // Send SIGTERM to gracefully shut down
    this.helperProcess.kill('SIGTERM');
    
    // Wait for process to exit
    await new Promise<void>((resolve) => {
      const timeout = setTimeout(() => {
        // Force kill if not exited after 2 seconds
        if (this.helperProcess) {
          console.warn('Force killing native audio tap');
          this.helperProcess.kill('SIGKILL');
        }
        resolve();
      }, 2000);

      this.helperProcess?.once('close', () => {
        clearTimeout(timeout);
        resolve();
      });
    });

    this.helperProcess = null;
    this.isRunning = false;
  }

  /**
   * Get current tap status
   */
  getStatus(): { running: boolean; mode?: string } {
    return {
      running: this.isRunning,
    };
  }
}

// Singleton instance
export const nativeAudioTap = new NativeAudioTap();

