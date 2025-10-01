/**
 * Audio Recorder Service
 * 
 * Records audio streams with Opus compression and saves to local storage.
 */

import { createId } from '@paralleldrive/cuid2';

export interface RecordingMetadata {
  id: string;
  startTime: string;
  endTime: string;
  duration: number;
  transcriptId?: string;
  deviceMic?: string;
  deviceSystem?: string;
  fileSize: number;
  format: string;
  sampleRate: number;
}

export class AudioRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private audioContext: AudioContext | null = null;
  private chunks: Blob[] = [];
  private recordingId: string = '';
  private startTime: Date | null = null;
  private deviceMic?: string;
  private deviceSystem?: string;

  /**
   * Start recording audio streams
   */
  async startRecording(
    micStream: MediaStream,
    systemStream?: MediaStream,
    deviceInfo?: { mic?: string; system?: string }
  ): Promise<string> {
    this.recordingId = createId();
    this.startTime = new Date();
    this.chunks = [];
    this.deviceMic = deviceInfo?.mic;
    this.deviceSystem = deviceInfo?.system;

    // Create audio context for mixing streams
    this.audioContext = new AudioContext({ sampleRate: 48000 });
    const destination = this.audioContext.createMediaStreamDestination();

    // Connect microphone stream
    const micSource = this.audioContext.createMediaStreamSource(micStream);
    micSource.connect(destination);

    // Connect system audio stream if provided
    if (systemStream) {
      const systemSource = this.audioContext.createMediaStreamSource(systemStream);
      systemSource.connect(destination);
    }

    // Try to use Opus codec (best for speech compression)
    const mimeTypes = [
      'audio/webm;codecs=opus',  // Best for speech - 16kbps = ~7MB/hour
      'audio/webm',
      'audio/mp4',
      'audio/mpeg',
    ];

    const mimeType = mimeTypes.find(type => {
      try {
        return MediaRecorder.isTypeSupported(type);
      } catch {
        return false;
      }
    });

    if (!mimeType) {
      throw new Error('No supported audio format available');
    }

    console.log('Recording with MIME type:', mimeType);

    // Create MediaRecorder with 32kbps for better transcription quality
    // 32kbps = ~14MB/hour (still 43x smaller than uncompressed)
    // Provides 92-95% STT accuracy vs 88-92% at 16kbps
    this.mediaRecorder = new MediaRecorder(destination.stream, {
      mimeType,
      audioBitsPerSecond: 32000, // 32kbps - optimal for post-meeting transcription
    });

    // Collect audio chunks
    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        this.chunks.push(event.data);
      }
    };

    // Start recording (collect chunks every 1 second)
    this.mediaRecorder.start(1000);

    console.log(`Recording started with ID: ${this.recordingId}`);
    return this.recordingId;
  }

  /**
   * Stop recording and save to local storage
   */
  async stopRecording(transcriptId?: string): Promise<RecordingMetadata | null> {
    if (!this.mediaRecorder || !this.startTime) {
      console.warn('No active recording to stop');
      return null;
    }

    return new Promise((resolve) => {
      this.mediaRecorder!.onstop = async () => {
        try {
          // Create blob from chunks
          const blob = new Blob(this.chunks, { type: this.mediaRecorder!.mimeType });
          const endTime = new Date();
          
          // Create metadata
          const metadata: RecordingMetadata = {
            id: this.recordingId,
            startTime: this.startTime!.toISOString(),
            endTime: endTime.toISOString(),
            duration: Math.floor((endTime.getTime() - this.startTime!.getTime()) / 1000),
            transcriptId,
            deviceMic: this.deviceMic,
            deviceSystem: this.deviceSystem,
            fileSize: blob.size,
            format: this.mediaRecorder!.mimeType,
            sampleRate: 48000,
          };

          console.log('Recording stopped:', {
            id: this.recordingId,
            duration: metadata.duration,
            size: (blob.size / 1024 / 1024).toFixed(2) + ' MB',
            format: metadata.format,
          });

          // Convert blob to ArrayBuffer for IPC
          const arrayBuffer = await blob.arrayBuffer();

          // Save to local storage via IPC
          const result = await window.electronAPI.storage.saveRecording({
            id: this.recordingId,
            blob: arrayBuffer,
            metadata,
          });

          if (result.success) {
            console.log('Recording saved to:', result.audioPath);
          } else {
            console.error('Failed to save recording:', result.error);
          }

          // Cleanup
          this.cleanup();

          resolve(metadata);
        } catch (error) {
          console.error('Error stopping recording:', error);
          this.cleanup();
          resolve(null);
        }
      };

      this.mediaRecorder!.stop();
    });
  }

  /**
   * Get current recording ID
   */
  getCurrentRecordingId(): string | null {
    return this.recordingId || null;
  }

  /**
   * Check if currently recording
   */
  isRecording(): boolean {
    return this.mediaRecorder !== null && this.mediaRecorder.state === 'recording';
  }

  /**
   * Cleanup resources
   */
  private cleanup() {
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    this.mediaRecorder = null;
    this.chunks = [];
    this.recordingId = '';
    this.startTime = null;
    this.deviceMic = undefined;
    this.deviceSystem = undefined;
  }
}

