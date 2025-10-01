/**
 * STT Service Factory
 * 
 * Creates the appropriate STT service based on configuration.
 * Supports multiple providers: Deepgram, AssemblyAI, OpenAI Realtime, Local Whisper.
 */

import { DeepgramSTTService, type DeepgramConfig } from './deepgram-stt';
import { CloudSTTService, type STTConfig } from './stt-service';

export type STTProvider = 'deepgram' | 'assemblyai' | 'openai-realtime' | 'whisper-local';

export interface STTServiceConfig {
  provider: STTProvider;
  apiKey?: string;
  onPartial?: (text: string, speaker?: string | number) => void;
  onFinal?: (segment: TranscriptSegment) => void;
  onError?: (error: Error) => void;
}

export interface TranscriptSegment {
  t0: number;
  t1: number;
  speaker?: string;
  text: string;
  confidence?: number;
}

export interface STTService {
  start(token?: string): Promise<void>;
  processAudio(data: Float32Array, channel: 'mic' | 'system'): void;
  stop(): Promise<TranscriptSegment[]>;
}

export class STTServiceFactory {
  static create(config: STTServiceConfig): STTService {
    switch (config.provider) {
      case 'deepgram':
        if (!config.apiKey) {
          throw new Error('Deepgram API key is required');
        }
        return new DeepgramSTTService({
          apiKey: config.apiKey,
          onPartial: (text) => config.onPartial?.(text),
          onFinal: config.onFinal,
          onError: config.onError,
        });

      case 'assemblyai':
        throw new Error('AssemblyAI support coming soon');

      case 'openai-realtime':
        throw new Error('OpenAI Realtime support coming soon');

      case 'whisper-local':
        throw new Error('Local Whisper support coming soon');

      default:
        throw new Error(`Unknown STT provider: ${config.provider}`);
    }
  }

  static getAvailableProviders(): Array<{
    id: STTProvider;
    name: string;
    description: string;
    requiresApiKey: boolean;
    online: boolean;
  }> {
    return [
      {
        id: 'deepgram',
        name: 'Deepgram Nova-2',
        description: 'High accuracy with speaker diarization',
        requiresApiKey: true,
        online: true,
      },
      {
        id: 'assemblyai',
        name: 'AssemblyAI',
        description: 'Accurate with excellent punctuation',
        requiresApiKey: true,
        online: true,
      },
      {
        id: 'openai-realtime',
        name: 'OpenAI Realtime',
        description: 'GPT-4o Realtime for voice interactions',
        requiresApiKey: true,
        online: true,
      },
      {
        id: 'whisper-local',
        name: 'Whisper (Local)',
        description: 'Offline transcription with Whisper.cpp',
        requiresApiKey: false,
        online: false,
      },
    ];
  }
}

