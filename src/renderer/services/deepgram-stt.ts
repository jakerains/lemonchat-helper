/**
 * Deepgram STT Service
 * 
 * Real-time speech-to-text using Deepgram Nova-2 model.
 * Handles WebSocket connection, audio streaming, and transcript events.
 */

export interface DeepgramConfig {
  apiKey: string;
  onPartial?: (text: string, speaker?: number) => void;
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

interface DeepgramMessage {
  type: 'Results' | 'UtteranceEnd' | 'SpeechStarted' | 'Metadata' | 'Error';
  channel?: {
    alternatives: Array<{
      transcript: string;
      confidence: number;
      words: Array<{
        word: string;
        start: number;
        end: number;
        confidence: number;
        speaker?: number;
      }>;
    }>;
  };
  is_final?: boolean;
  speech_final?: boolean;
  duration?: number;
  start?: number;
  error?: string;
  message?: string;
}

export class DeepgramSTTService {
  private ws?: WebSocket;
  private config: DeepgramConfig;
  private startTime = 0;
  private isConnected = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 3;
  private audioBuffer: ArrayBuffer[] = [];
  private keepAliveInterval?: number;

  constructor(config: DeepgramConfig) {
    this.config = config;
  }

  async start(): Promise<void> {
    this.startTime = Date.now();
    this.reconnectAttempts = 0;

    await this.connect();
  }

  private async connect(): Promise<void> {
    try {
      // Construct Deepgram WebSocket URL with parameters
      const url = new URL('wss://api.deepgram.com/v1/listen');
      url.searchParams.set('model', 'nova-2');
      url.searchParams.set('language', 'en');
      url.searchParams.set('smart_format', 'true');
      url.searchParams.set('punctuate', 'true');
      url.searchParams.set('diarize', 'true');
      url.searchParams.set('interim_results', 'true');
      url.searchParams.set('encoding', 'linear16');
      url.searchParams.set('sample_rate', '16000');
      url.searchParams.set('channels', '1');

      this.ws = new WebSocket(url.toString(), [], {
        headers: {
          'Authorization': `Token ${this.config.apiKey}`,
        },
      } as any);

      this.ws.onopen = () => {
        console.log('Deepgram WebSocket connected');
        this.isConnected = true;
        this.reconnectAttempts = 0;

        // Send any buffered audio
        if (this.audioBuffer.length > 0) {
          console.log(`Sending ${this.audioBuffer.length} buffered audio chunks`);
          this.audioBuffer.forEach((data) => this.sendAudioData(data));
          this.audioBuffer = [];
        }

        // Start keep-alive (send data every 5 seconds to prevent timeout)
        this.keepAliveInterval = window.setInterval(() => {
          if (this.ws?.readyState === WebSocket.OPEN) {
            // Deepgram requires actual audio data for keep-alive
            // Send a small silent buffer
            const silence = new ArrayBuffer(3200); // 0.1 second of silence at 16kHz
            this.sendAudioData(silence);
          }
        }, 5000);
      };

      this.ws.onmessage = (event) => {
        try {
          const data: DeepgramMessage = JSON.parse(event.data);
          this.handleDeepgramMessage(data);
        } catch (error) {
          console.error('Failed to parse Deepgram message:', error);
        }
      };

      this.ws.onerror = (error) => {
        console.error('Deepgram WebSocket error:', error);
        this.config.onError?.(new Error('WebSocket connection error'));
      };

      this.ws.onclose = (event) => {
        console.log('Deepgram WebSocket closed:', event.code, event.reason);
        this.isConnected = false;

        if (this.keepAliveInterval) {
          clearInterval(this.keepAliveInterval);
          this.keepAliveInterval = undefined;
        }

        // Attempt reconnection if not a normal closure
        if (event.code !== 1000) {
          this.handleReconnect();
        }
      };
    } catch (error) {
      console.error('Failed to connect to Deepgram:', error);
      this.config.onError?.(error as Error);
      throw error;
    }
  }

  private handleDeepgramMessage(data: DeepgramMessage): void {
    switch (data.type) {
      case 'Results':
        if (data.channel?.alternatives && data.channel.alternatives.length > 0) {
          const alternative = data.channel.alternatives[0];
          const transcript = alternative.transcript;

          if (!transcript) return;

          if (data.is_final) {
            // Final transcript with word-level timing
            const words = alternative.words || [];
            const speaker = words.length > 0 ? words[0].speaker : undefined;
            const start = words.length > 0 ? words[0].start : (data.start || 0);
            const end = words.length > 0 ? words[words.length - 1].end : (start + (data.duration || 0));

            this.config.onFinal?.({
              t0: start,
              t1: end,
              speaker: speaker !== undefined ? `Speaker ${speaker}` : undefined,
              text: transcript,
              confidence: alternative.confidence,
            });
          } else {
            // Interim result
            this.config.onPartial?.(transcript);
          }
        }
        break;

      case 'UtteranceEnd':
        console.log('Utterance ended');
        break;

      case 'SpeechStarted':
        console.log('Speech detected');
        break;

      case 'Metadata':
        console.log('Deepgram metadata:', data);
        break;

      case 'Error':
        console.error('Deepgram error:', data.error || data.message);
        this.config.onError?.(new Error(data.error || data.message || 'Unknown Deepgram error'));
        break;

      default:
        console.log('Unknown Deepgram message type:', data.type);
    }
  }

  private async handleReconnect(): Promise<void> {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnect attempts reached');
      this.config.onError?.(new Error('Failed to reconnect to Deepgram'));
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.pow(2, this.reconnectAttempts) * 1000;

    console.log(
      `Reconnecting to Deepgram in ${delay}ms (attempt ${this.reconnectAttempts})`,
    );

    setTimeout(() => {
      this.connect();
    }, delay);
  }

  processAudio(data: Float32Array, channel: 'mic' | 'system'): void {
    // Convert Float32Array to Int16Array (PCM16)
    const pcm16 = new Int16Array(data.length);
    for (let i = 0; i < data.length; i++) {
      const s = Math.max(-1, Math.min(1, data[i]));
      pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }

    const audioData = pcm16.buffer;

    if (!this.isConnected) {
      // Buffer audio until connected (limit to prevent memory issues)
      if (this.audioBuffer.length < 100) {
        this.audioBuffer.push(audioData);
      }
      return;
    }

    this.sendAudioData(audioData);
  }

  private sendAudioData(data: ArrayBuffer): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }

    try {
      this.ws.send(data);
    } catch (error) {
      console.error('Failed to send audio data:', error);
    }
  }

  async stop(): Promise<TranscriptSegment[]> {
    // Send close frame to signal end of audio
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      // Send empty buffer to signal end
      this.ws.send(new ArrayBuffer(0));

      // Close connection gracefully
      setTimeout(() => {
        this.ws?.close(1000, 'Normal closure');
      }, 500);
    }

    if (this.keepAliveInterval) {
      clearInterval(this.keepAliveInterval);
      this.keepAliveInterval = undefined;
    }

    this.isConnected = false;
    this.audioBuffer = [];
    this.ws = undefined;

    return []; // Segments are collected via callbacks
  }
}

