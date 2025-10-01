/**
 * Speech-to-Text Service
 * 
 * Handles real-time transcription via WebSocket connection to LemonChat.
 * Supports partial and final transcripts.
 */

export interface STTConfig {
  onPartial?: (text: string, speaker?: string) => void;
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

export class CloudSTTService {
  private ws?: WebSocket;
  private config: STTConfig;
  private startTime = 0;
  private isConnected = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 3;
  private audioBuffer: Float32Array[] = [];

  constructor(config: STTConfig) {
    this.config = config;
  }

  async start(token: string): Promise<void> {
    this.startTime = Date.now();
    this.reconnectAttempts = 0;

    await this.connect(token);
  }

  private async connect(token: string): Promise<void> {
    try {
      // Connect to LemonChat STT WebSocket proxy
      const wsUrl = `${this.getWebSocketUrl()}/api/stt/stream?token=${token}`;
      
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('STT WebSocket connected');
        this.isConnected = true;
        this.reconnectAttempts = 0;

        // Send any buffered audio
        if (this.audioBuffer.length > 0) {
          console.log(`Sending ${this.audioBuffer.length} buffered audio chunks`);
          this.audioBuffer.forEach((data) => this.sendAudioData(data, 'mic'));
          this.audioBuffer = [];
        }
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleSTTMessage(data);
        } catch (error) {
          console.error('Failed to parse STT message:', error);
        }
      };

      this.ws.onerror = (error) => {
        console.error('STT WebSocket error:', error);
        this.config.onError?.(new Error('WebSocket connection error'));
      };

      this.ws.onclose = () => {
        console.log('STT WebSocket closed');
        this.isConnected = false;
        this.handleReconnect(token);
      };
    } catch (error) {
      console.error('Failed to connect to STT service:', error);
      this.config.onError?.(error as Error);
      throw error;
    }
  }

  private handleSTTMessage(data: any): void {
    switch (data.type) {
      case 'partial':
        this.config.onPartial?.(data.text, data.speaker);
        break;

      case 'final':
        this.config.onFinal?.({
          t0: data.start || 0,
          t1: data.end || 0,
          speaker: data.speaker,
          text: data.text,
          confidence: data.confidence,
        });
        break;

      case 'error':
        console.error('STT error:', data.message);
        this.config.onError?.(new Error(data.message));
        break;

      default:
        console.log('Unknown STT message type:', data.type);
    }
  }

  private async handleReconnect(token: string): Promise<void> {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnect attempts reached');
      this.config.onError?.(new Error('Failed to reconnect to STT service'));
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.pow(2, this.reconnectAttempts) * 1000;

    console.log(
      `Reconnecting to STT in ${delay}ms (attempt ${this.reconnectAttempts})`,
    );

    setTimeout(() => {
      this.connect(token);
    }, delay);
  }

  processAudio(data: Float32Array, channel: 'mic' | 'system'): void {
    if (!this.isConnected) {
      // Buffer audio until connected
      if (this.audioBuffer.length < 100) {
        // Limit buffer size
        this.audioBuffer.push(data);
      }
      return;
    }

    this.sendAudioData(data, channel);
  }

  private sendAudioData(data: Float32Array, channel: 'mic' | 'system'): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }

    // Convert Float32 to Int16 PCM
    const pcm16 = new Int16Array(data.length);
    for (let i = 0; i < data.length; i++) {
      const s = Math.max(-1, Math.min(1, data[i]));
      pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }

    // Send to WebSocket
    try {
      this.ws.send(
        JSON.stringify({
          type: 'audio',
          channel,
          data: Array.from(pcm16),
          timestamp: Date.now() - this.startTime,
        }),
      );
    } catch (error) {
      console.error('Failed to send audio data:', error);
    }
  }

  async stop(): Promise<TranscriptSegment[]> {
    if (this.ws) {
      this.ws.close();
      this.ws = undefined;
    }

    this.isConnected = false;
    this.audioBuffer = [];

    return []; // In a real implementation, return collected segments
  }

  private getWebSocketUrl(): string {
    // In development, use localhost. In production, use app.lemonchat.com
    const isDev = process.env.NODE_ENV === 'development';
    return isDev
      ? 'ws://localhost:3000'
      : 'wss://app.lemonchat.com';
  }
}

