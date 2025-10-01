/**
 * Local Transcription Service
 * 
 * Manages Transformers.js Web Worker for offline transcription.
 */

export type TranscriptionModel = 
  | 'whisper-tiny'      // ~40MB, fastest, 87-90% accuracy
  | 'whisper-base'      // ~75MB, balanced, 90-93% accuracy  
  | 'whisper-small'     // ~240MB, good, 93-95% accuracy
  | 'whisper-medium'    // ~760MB, very good, 95-97% accuracy
  | 'moonshine-tiny'    // ~100MB, optimized for browser, 88-92% accuracy
  | 'parakeet-tdt-0.6b';// ~600MB, NVIDIA, multilingual, 93-96% accuracy

export interface TranscriptionResult {
  text: string;
  chunks?: Array<{
    text: string;
    timestamp: [number, number];
  }>;
}

export interface TranscriptionProgress {
  progress: number;
  message: string;
}

export class LocalTranscriptionService {
  private worker: Worker | null = null;
  private isInitialized = false;
  private currentModel: TranscriptionModel = 'whisper-tiny';
  private initializePromise: Promise<void> | null = null;

  /**
   * Initialize the transcription worker and load model
   */
  async initialize(model: TranscriptionModel = 'whisper-tiny'): Promise<void> {
    // If already initializing, wait for it
    if (this.initializePromise) {
      return this.initializePromise;
    }

    // If already initialized with same model, skip
    if (this.isInitialized && this.currentModel === model) {
      return Promise.resolve();
    }

    this.initializePromise = new Promise((resolve, reject) => {
      try {
        // Create worker
        this.worker = new Worker(
          new URL('../workers/transcription.worker.ts', import.meta.url),
          { type: 'module' }
        );

        const initTimeout = setTimeout(() => {
          reject(new Error('Worker initialization timeout'));
        }, 60000); // 60 second timeout

        this.worker.onmessage = (event) => {
          const { type } = event.data;

          if (type === 'ready') {
            // Worker is ready, now load the model
            const modelPath = this.getModelPath(model);
            this.worker!.postMessage({ type: 'init', model: modelPath });
          } else if (type === 'initialized') {
            clearTimeout(initTimeout);
            this.isInitialized = true;
            this.currentModel = model;
            this.initializePromise = null;
            resolve();
          } else if (type === 'error') {
            clearTimeout(initTimeout);
            this.initializePromise = null;
            reject(new Error(event.data.error));
          }
        };

        this.worker.onerror = (error) => {
          clearTimeout(initTimeout);
          this.initializePromise = null;
          reject(error);
        };
      } catch (error) {
        this.initializePromise = null;
        reject(error);
      }
    });

    return this.initializePromise;
  }

  /**
   * Transcribe an audio file or blob
   */
  async transcribeFile(
    audioData: Float32Array | ArrayBuffer,
    options?: {
      sampleRate?: number;
      language?: string;
      onProgress?: (progress: TranscriptionProgress) => void;
    }
  ): Promise<TranscriptionResult> {
    if (!this.isInitialized || !this.worker) {
      throw new Error('Local transcription not initialized. Call initialize() first.');
    }

    return new Promise((resolve, reject) => {
      const messageHandler = (event: MessageEvent) => {
        const { type, text, chunks, progress, message, error } = event.data;

        switch (type) {
          case 'progress':
            options?.onProgress?.({ progress, message });
            break;

          case 'status':
            options?.onProgress?.({ progress: -1, message });
            break;

          case 'result':
            this.worker!.removeEventListener('message', messageHandler);
            resolve({ text, chunks });
            break;

          case 'error':
            this.worker!.removeEventListener('message', messageHandler);
            reject(new Error(error));
            break;
        }
      };

      this.worker.addEventListener('message', messageHandler);

      // Send transcription request
      this.worker.postMessage({
        type: 'transcribe',
        audio: audioData,
        sampleRate: options?.sampleRate || 16000,
        language: options?.language,
        task: 'transcribe',
      });
    });
  }

  /**
   * Transcribe a recording from storage
   */
  async transcribeRecording(
    recordingId: string,
    onProgress?: (progress: TranscriptionProgress) => void
  ): Promise<TranscriptionResult> {
    // Get the recording
    const result = await window.electronAPI.storage.getRecording(recordingId);
    if (!result.success || !result.recording?.audioPath) {
      throw new Error('Recording not found or missing audio file');
    }

    // Load audio file
    const audioBlob = await this.loadAudioFile(result.recording.audioPath);
    
    // Decode audio to Float32Array
    const audioData = await this.decodeAudioBlob(audioBlob);

    // Transcribe
    return this.transcribeFile(audioData, {
      sampleRate: 16000,
      onProgress,
    });
  }

  /**
   * Check if local transcription is available
   */
  isAvailable(): boolean {
    return this.isInitialized && this.worker !== null;
  }

  /**
   * Get current model info
   */
  getModelInfo(): { model: TranscriptionModel; initialized: boolean } {
    return {
      model: this.currentModel,
      initialized: this.isInitialized,
    };
  }

  /**
   * Unload model and free memory
   */
  async unload(): Promise<void> {
    if (!this.worker) return;

    return new Promise((resolve) => {
      this.worker!.onmessage = (event) => {
        if (event.data.type === 'unloaded') {
          this.worker!.terminate();
          this.worker = null;
          this.isInitialized = false;
          resolve();
        }
      };

      this.worker!.postMessage({ type: 'unload' });
    });
  }

  /**
   * Get model path for Transformers.js
   */
  private getModelPath(model: TranscriptionModel): string {
    const modelMap: Record<TranscriptionModel, string> = {
      'whisper-tiny': 'onnx-community/whisper-tiny',
      'whisper-base': 'onnx-community/whisper-base',
      'whisper-small': 'onnx-community/whisper-small',
      'whisper-medium': 'onnx-community/whisper-medium',
      'moonshine-tiny': 'onnx-community/moonshine-tiny-ONNX',
      'parakeet-tdt-0.6b': 'istupakov/parakeet-tdt-0.6b-v3-onnx', // NVIDIA Parakeet from HF
    };

    return modelMap[model];
  }

  /**
   * Load audio file from path
   */
  private async loadAudioFile(path: string): Promise<Blob> {
    const response = await fetch(`file://${path}`);
    if (!response.ok) {
      throw new Error(`Failed to load audio file: ${response.statusText}`);
    }
    return response.blob();
  }

  /**
   * Decode audio blob to Float32Array
   */
  private async decodeAudioBlob(blob: Blob): Promise<Float32Array> {
    const audioContext = new AudioContext({ sampleRate: 16000 });
    const arrayBuffer = await blob.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
    
    // Convert to mono if stereo
    let audioData: Float32Array;
    if (audioBuffer.numberOfChannels === 1) {
      audioData = audioBuffer.getChannelData(0);
    } else {
      // Mix to mono
      const left = audioBuffer.getChannelData(0);
      const right = audioBuffer.getChannelData(1);
      audioData = new Float32Array(left.length);
      for (let i = 0; i < left.length; i++) {
        audioData[i] = (left[i] + right[i]) / 2;
      }
    }

    return audioData;
  }
}

// Export singleton instance
export const localTranscription = new LocalTranscriptionService();

