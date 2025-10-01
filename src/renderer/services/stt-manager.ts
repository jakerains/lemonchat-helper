/**
 * STT Manager
 * 
 * Coordinates between cloud (Deepgram, AssemblyAI) and local (Transformers.js) transcription.
 * Handles fallback, offline queueing, and re-transcription.
 */

import { localTranscription, TranscriptionModel } from './local-transcription';

export type STTProvider = 'cloud' | 'local' | 'hybrid';
export type CloudSTTService = 'deepgram' | 'assemblyai' | 'openai-realtime';

export interface STTConfig {
  provider: STTProvider;
  cloudService?: CloudSTTService; // Which cloud service to use when provider is 'cloud' or 'hybrid'
  localModel?: TranscriptionModel;
  apiKey?: string;
}

export interface TranscriptSegment {
  text: string;
  timestamp?: number;
  isFinal?: boolean;
  speaker?: string;
}

export interface TranscriptionJob {
  id: string;
  recordingId: string;
  provider: STTProvider;
  cloudService?: CloudSTTService;
  localModel?: TranscriptionModel;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  result?: string;
  error?: string;
  createdAt: Date;
  completedAt?: Date;
}

export class STTManager {
  private config: STTConfig;
  private offlineQueue: TranscriptionJob[] = [];
  private isOnline = navigator.onLine;

  constructor(config: STTConfig) {
    this.config = config;
    this.setupOnlineListener();
  }

  /**
   * Start live transcription (cloud streaming or local)
   */
  async startLiveTranscription(
    audioStream: MediaStream,
    onTranscript: (segment: TranscriptSegment) => void,
    onError?: (error: Error) => void
  ): Promise<() => void> {
    // Determine which provider to use based on config and online status
    const shouldUseCloud = 
      (this.config.provider === 'cloud' && this.isOnline) ||
      (this.config.provider === 'hybrid' && this.isOnline);
    
    const shouldUseLocal = 
      this.config.provider === 'local' ||
      (this.config.provider === 'hybrid' && !this.isOnline);

    if (shouldUseLocal) {
      console.log('Using local transcription (offline or local-only mode)');
      // For local, we can't do true streaming, but we can chunk the audio
      // Just return a no-op cleanup for now
      return () => {};
    }

    if (shouldUseCloud && !this.isOnline) {
      throw new Error('Cloud transcription requires internet connection');
    }

    try {
      // Start cloud STT streaming based on configured service
      const service = this.config.cloudService || 'deepgram';
      
      switch (service) {
        case 'deepgram':
          return await this.startDeepgramStream(audioStream, onTranscript, onError);
        
        case 'assemblyai':
          return await this.startAssemblyAIStream(audioStream, onTranscript, onError);
        
        case 'openai-realtime':
          return await this.startOpenAIStream(audioStream, onTranscript, onError);
        
        default:
          throw new Error(`Unsupported provider: ${this.config.provider}`);
      }
    } catch (error) {
      // If cloud fails and fallback enabled, just log and continue
      if (this.config.fallbackToLocal) {
        console.error('Cloud STT failed, will transcribe from recording:', error);
        onError?.(error as Error);
        return () => {};
      }
      throw error;
    }
  }

  /**
   * Transcribe from a saved recording (post-meeting)
   */
  async transcribeRecording(
    recordingId: string,
    options?: {
      provider?: STTProvider;
      forceReTranscribe?: boolean;
      onProgress?: (progress: number, message: string) => void;
    }
  ): Promise<string> {
    const provider = options?.provider || this.config.provider;

    // If offline, must use local
    if (!this.isOnline && provider !== 'local') {
      if (this.config.fallbackToLocal) {
        return this.transcribeWithLocal(recordingId, options?.onProgress);
      }
      throw new Error('Cannot transcribe online while offline');
    }

    // Use selected provider
    if (provider === 'local') {
      return this.transcribeWithLocal(recordingId, options?.onProgress);
    }

    // Cloud transcription
    try {
      return await this.transcribeWithCloud(recordingId, provider, options?.onProgress);
    } catch (error) {
      // Fallback to local if enabled
      if (this.config.fallbackToLocal) {
        console.warn('Cloud transcription failed, falling back to local:', error);
        return this.transcribeWithLocal(recordingId, options?.onProgress);
      }
      throw error;
    }
  }

  /**
   * Get offline queue
   */
  getOfflineQueue(): TranscriptionJob[] {
    return [...this.offlineQueue];
  }

  /**
   * Process offline queue (call when back online)
   */
  async processOfflineQueue(
    onProgress?: (completed: number, total: number) => void
  ): Promise<void> {
    if (!this.isOnline) {
      throw new Error('Cannot process offline queue while offline');
    }

    const total = this.offlineQueue.length;
    let completed = 0;

    for (const job of this.offlineQueue) {
      if (job.status !== 'pending') continue;

      try {
        job.status = 'processing';
        const result = await this.transcribeRecording(job.recordingId, {
          provider: job.provider,
        });
        
        job.result = result;
        job.status = 'completed';
        job.completedAt = new Date();
        completed++;
        
        onProgress?.(completed, total);
      } catch (error) {
        job.status = 'failed';
        job.error = (error as Error).message;
        job.completedAt = new Date();
      }
    }

    // Remove completed/failed jobs
    this.offlineQueue = this.offlineQueue.filter(
      job => job.status === 'pending'
    );
  }

  /**
   * Add job to offline queue
   */
  queueForTranscription(recordingId: string, provider?: STTProvider): string {
    const job: TranscriptionJob = {
      id: `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      recordingId,
      provider: provider || this.config.provider,
      status: 'pending',
      createdAt: new Date(),
    };

    this.offlineQueue.push(job);
    return job.id;
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<STTConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get current configuration
   */
  getConfig(): STTConfig {
    return { ...this.config };
  }

  /**
   * Check if online
   */
  checkOnlineStatus(): boolean {
    return this.isOnline;
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /**
   * Transcribe with local Transformers.js
   */
  private async transcribeWithLocal(
    recordingId: string,
    onProgress?: (progress: number, message: string) => void
  ): Promise<string> {
    // Initialize if not already
    if (!localTranscription.isAvailable()) {
      await localTranscription.initialize(
        this.config.localModel || 'whisper-tiny'
      );
    }

    const result = await localTranscription.transcribeRecording(
      recordingId,
      (prog) => onProgress?.(prog.progress, prog.message)
    );

    return result.text;
  }

  /**
   * Transcribe with cloud STT (upload file)
   */
  private async transcribeWithCloud(
    recordingId: string,
    provider: STTProvider,
    onProgress?: (progress: number, message: string) => void
  ): Promise<string> {
    onProgress?.(10, 'Uploading audio file...');

    // Get recording
    const result = await window.electronAPI.storage.getRecording(recordingId);
    if (!result.success || !result.recording?.audioPath) {
      throw new Error('Recording not found');
    }

    // Load audio file
    const response = await fetch(`file://${result.recording.audioPath}`);
    const audioBlob = await response.blob();

    onProgress?.(30, 'Transcribing...');

    // Upload and transcribe based on provider
    switch (provider) {
      case 'deepgram':
        return await this.uploadToDeepgram(audioBlob, onProgress);
      
      case 'assemblyai':
        return await this.uploadToAssemblyAI(audioBlob, onProgress);
      
      default:
        throw new Error(`Upload not supported for provider: ${provider}`);
    }
  }

  /**
   * Start Deepgram WebSocket stream
   */
  private async startDeepgramStream(
    audioStream: MediaStream,
    onTranscript: (segment: TranscriptSegment) => void,
    onError?: (error: Error) => void
  ): Promise<() => void> {
    // TODO: Implement Deepgram WebSocket streaming
    // This would connect to existing STT infrastructure
    console.warn('Deepgram streaming not yet implemented in STT manager');
    return () => {};
  }

  /**
   * Start AssemblyAI WebSocket stream  
   */
  private async startAssemblyAIStream(
    audioStream: MediaStream,
    onTranscript: (segment: TranscriptSegment) => void,
    onError?: (error: Error) => void
  ): Promise<() => void> {
    // TODO: Implement AssemblyAI streaming
    console.warn('AssemblyAI streaming not yet implemented in STT manager');
    return () => {};
  }

  /**
   * Start OpenAI Realtime stream
   */
  private async startOpenAIStream(
    audioStream: MediaStream,
    onTranscript: (segment: TranscriptSegment) => void,
    onError?: (error: Error) => void
  ): Promise<() => void> {
    // TODO: Implement OpenAI Realtime streaming
    console.warn('OpenAI Realtime streaming not yet implemented in STT manager');
    return () => {};
  }

  /**
   * Upload to Deepgram for transcription
   */
  private async uploadToDeepgram(
    audioBlob: Blob,
    onProgress?: (progress: number, message: string) => void
  ): Promise<string> {
    // TODO: Implement Deepgram file upload API
    onProgress?.(100, 'Complete');
    return 'Deepgram transcription result (not implemented)';
  }

  /**
   * Upload to AssemblyAI for transcription
   */
  private async uploadToAssemblyAI(
    audioBlob: Blob,
    onProgress?: (progress: number, message: string) => void
  ): Promise<string> {
    // TODO: Implement AssemblyAI file upload API
    onProgress?.(100, 'Complete');
    return 'AssemblyAI transcription result (not implemented)';
  }

  /**
   * Setup online/offline listener
   */
  private setupOnlineListener(): void {
    window.addEventListener('online', () => {
      this.isOnline = true;
      console.log('Back online - processing offline queue');
      this.processOfflineQueue();
    });

    window.addEventListener('offline', () => {
      this.isOnline = false;
      console.log('Gone offline - will queue transcriptions');
    });
  }
}

// Export singleton instance
export const sttManager = new STTManager({
  provider: 'deepgram',
  localModel: 'whisper-tiny',
  fallbackToLocal: true,
});

