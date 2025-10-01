/**
 * Audio Capture Service
 * 
 * Handles microphone and system audio capture using Web Audio API.
 * Supports separate tracks for better diarization.
 */

export interface AudioCaptureOptions {
  micDeviceId?: string;
  systemAudio: boolean;
  systemDeviceId?: string;
  sampleRate: number;
  onAudioData: (data: Float32Array, channel: 'mic' | 'system') => void;
  onVolumeLevel: (level: number) => void;
}

export interface AudioDeviceLists {
  inputs: MediaDeviceInfo[];
  outputs: MediaDeviceInfo[];
}

export class AudioCaptureService {
  private audioContext?: AudioContext;
  private micStream?: MediaStream;
  private systemStream?: MediaStream;
  private micAnalyser?: AnalyserNode;
  private systemAnalyser?: AnalyserNode;
  private micProcessor?: ScriptProcessorNode;
  private systemProcessor?: ScriptProcessorNode;
  private isCapturing = false;
  private volumeCheckInterval?: number;

  async start(options: AudioCaptureOptions): Promise<void> {
    if (this.isCapturing) {
      throw new Error('Already capturing');
    }

    try {
      this.audioContext = new AudioContext({
        sampleRate: options.sampleRate,
      });

      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: options.micDeviceId
            ? { exact: options.micDeviceId }
            : undefined,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: options.sampleRate,
        },
      });

      console.log('Microphone captured successfully');

      if (options.systemAudio) {
        try {
          if (options.systemDeviceId) {
            this.systemStream = await navigator.mediaDevices.getUserMedia({
              audio: {
                deviceId: { exact: options.systemDeviceId },
                echoCancellation: false,
                noiseSuppression: false,
                autoGainControl: false,
                sampleRate: options.sampleRate,
              },
            });
            console.log('System audio captured via virtual device');
          } else {
            this.systemStream = await navigator.mediaDevices.getDisplayMedia({
              video: false,
              audio: {
                echoCancellation: false,
                noiseSuppression: false,
                autoGainControl: false,
              } as any,
            });
            console.log('System audio captured via display media');
          }
        } catch (error) {
          console.warn('System audio capture failed:', error);
        }
      }

      this.setupAudioProcessing(options);
      this.isCapturing = true;

      console.log('Audio capture started');
    } catch (error) {
      console.error('Failed to start audio capture:', error);
      await this.stop();
      throw error;
    }
  }

  private setupAudioProcessing(options: AudioCaptureOptions): void {
    if (!this.audioContext || !this.micStream) return;

    // Create mic source
    const micSource = this.audioContext.createMediaStreamSource(this.micStream);

    // Create analyser for VU meter
    this.micAnalyser = this.audioContext.createAnalyser();
    this.micAnalyser.fftSize = 2048;
    micSource.connect(this.micAnalyser);

    // Create processor for audio data
    this.micProcessor = this.audioContext.createScriptProcessor(4096, 1, 1);
    this.micAnalyser.connect(this.micProcessor);
    this.micProcessor.connect(this.audioContext.destination);

    this.micProcessor.onaudioprocess = (event) => {
      const inputData = event.inputBuffer.getChannelData(0);
      options.onAudioData(inputData, 'mic');
    };

    // Set up system audio (if present)
    if (this.systemStream && this.audioContext) {
      const systemSource = this.audioContext.createMediaStreamSource(
        this.systemStream,
      );

      this.systemAnalyser = this.audioContext.createAnalyser();
      this.systemAnalyser.fftSize = 2048;
      systemSource.connect(this.systemAnalyser);

      this.systemProcessor = this.audioContext.createScriptProcessor(4096, 1, 1);
      this.systemAnalyser.connect(this.systemProcessor);
      this.systemProcessor.connect(this.audioContext.destination);

      this.systemProcessor.onaudioprocess = (event) => {
        const inputData = event.inputBuffer.getChannelData(0);
        options.onAudioData(inputData, 'system');
      };
    }

    // Start volume level monitoring
    this.startVolumeMonitoring(options.onVolumeLevel);
  }

  private startVolumeMonitoring(callback: (level: number) => void): void {
    if (!this.micAnalyser) return;

    const dataArray = new Uint8Array(this.micAnalyser.frequencyBinCount);

    const checkVolume = () => {
      if (!this.micAnalyser || !this.isCapturing) return;

      this.micAnalyser.getByteTimeDomainData(dataArray);

      // Calculate RMS level
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const normalized = (dataArray[i] - 128) / 128;
        sum += normalized * normalized;
      }
      const rms = Math.sqrt(sum / dataArray.length);
      const level = Math.min(1, rms * 3); // Scale up a bit for visibility

      callback(level);
    };

    // Check volume 10 times per second
    this.volumeCheckInterval = window.setInterval(checkVolume, 100);
  }

  async stop(): Promise<void> {
    if (!this.isCapturing) return;

    // Clear volume monitoring
    if (this.volumeCheckInterval) {
      clearInterval(this.volumeCheckInterval);
      this.volumeCheckInterval = undefined;
    }

    this.micStream?.getTracks().forEach((track) => track.stop());
    this.systemStream?.getTracks().forEach((track) => track.stop());

    // Disconnect processors
    this.micProcessor?.disconnect();
    this.systemProcessor?.disconnect();

    // Close audio context
    await this.audioContext?.close();

    // Clean up
    this.micStream = undefined;
    this.systemStream = undefined;
    this.micAnalyser = undefined;
    this.systemAnalyser = undefined;
    this.micProcessor = undefined;
    this.systemProcessor = undefined;
    this.audioContext = undefined;
    this.isCapturing = false;

    console.log('Audio capture stopped');
  }

  async getAudioDevices(): Promise<AudioDeviceLists> {
    await navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
      stream.getTracks().forEach((track) => track.stop());
    });

    const devices = await navigator.mediaDevices.enumerateDevices();
    return {
      inputs: devices.filter((device) => device.kind === 'audioinput'),
      outputs: devices.filter((device) => device.kind === 'audiooutput'),
    };
  }

  onDeviceChange(callback: () => void): () => void {
    const handler = () => callback();
    navigator.mediaDevices.addEventListener('devicechange', handler);
    return () => navigator.mediaDevices.removeEventListener('devicechange', handler);
  }

  getCurrentState(): boolean {
    return this.isCapturing;
  }
}

