/**
 * Transcription Web Worker
 * 
 * Runs Transformers.js Whisper model in a Web Worker to avoid blocking the main thread.
 * Supports both real-time chunked transcription and full-file transcription.
 */

import {
  pipeline,
  AutomaticSpeechRecognitionPipeline,
  env
} from '@huggingface/transformers';

// Enable remote model downloads (required until transformers-js 3.9+ defaults to true)
env.allowRemoteModels = true;

let transcriber: AutomaticSpeechRecognitionPipeline | null = null;
let isInitialized = false;
let currentModel = 'onnx-community/whisper-tiny';

interface TranscriptionMessage {
  type: 'init' | 'transcribe' | 'transcribe-chunk' | 'unload';
  model?: string;
  audio?: Float32Array | ArrayBuffer;
  sampleRate?: number;
  language?: string;
  task?: 'transcribe' | 'translate';
}

/**
 * Initialize the transcription model
 */
async function initializeModel(modelName: string) {
  try {
    self.postMessage({ type: 'status', message: 'Loading model...' });
    
    // Load the ASR pipeline with the specified model
    transcriber = await pipeline('automatic-speech-recognition', modelName, {
      // Use quantized model for better performance
      quantized: true,
      // Progress callback
      progress_callback: (progress: any) => {
        if (progress.status === 'downloading') {
          const percent = Math.round((progress.loaded / progress.total) * 100);
          self.postMessage({ 
            type: 'progress', 
            progress: percent,
            message: `Downloading model: ${percent}%`
          });
        }
      },
    });
    
    isInitialized = true;
    currentModel = modelName;
    
    self.postMessage({ 
      type: 'initialized', 
      model: modelName,
      message: 'Model loaded successfully' 
    });
  } catch (error) {
    self.postMessage({ 
      type: 'error', 
      error: `Failed to initialize model: ${(error as Error).message}` 
    });
  }
}

/**
 * Transcribe audio data
 */
async function transcribeAudio(
  audio: Float32Array | ArrayBuffer, 
  sampleRate: number = 16000,
  language?: string,
  task: 'transcribe' | 'translate' = 'transcribe'
) {
  if (!transcriber || !isInitialized) {
    self.postMessage({ 
      type: 'error', 
      error: 'Model not initialized. Call init first.' 
    });
    return;
  }

  try {
    self.postMessage({ type: 'status', message: 'Transcribing...' });
    
    // Convert ArrayBuffer to Float32Array if needed
    let audioData: Float32Array;
    if (audio instanceof ArrayBuffer) {
      audioData = new Float32Array(audio);
    } else {
      audioData = audio;
    }

    // Transcribe with the model
    const result = await transcriber(audioData, {
      language: language || null,
      task,
      return_timestamps: true,
      chunk_length_s: 30, // Process in 30-second chunks
    });

    self.postMessage({ 
      type: 'result', 
      text: result.text,
      chunks: result.chunks || [],
    });
  } catch (error) {
    self.postMessage({ 
      type: 'error', 
      error: `Transcription failed: ${(error as Error).message}` 
    });
  }
}

/**
 * Transcribe a small audio chunk (for streaming/real-time)
 */
async function transcribeChunk(
  audio: Float32Array,
  sampleRate: number = 16000
) {
  if (!transcriber || !isInitialized) {
    return;
  }

  try {
    const result = await transcriber(audio, {
      return_timestamps: false, // Faster without timestamps
      chunk_length_s: 10, // Shorter chunks for real-time
    });

    self.postMessage({ 
      type: 'chunk-result', 
      text: result.text,
    });
  } catch (error) {
    console.error('Chunk transcription failed:', error);
    // Don't send error for chunks - they're non-critical
  }
}

/**
 * Unload the model to free memory
 */
function unloadModel() {
  transcriber = null;
  isInitialized = false;
  self.postMessage({ type: 'unloaded' });
}

// Message handler
self.onmessage = async (event: MessageEvent<TranscriptionMessage>) => {
  const { type, model, audio, sampleRate, language, task } = event.data;

  switch (type) {
    case 'init':
      await initializeModel(model || currentModel);
      break;

    case 'transcribe':
      if (audio) {
        await transcribeAudio(audio, sampleRate, language, task);
      }
      break;

    case 'transcribe-chunk':
      if (audio && audio instanceof Float32Array) {
        await transcribeChunk(audio, sampleRate);
      }
      break;

    case 'unload':
      unloadModel();
      break;

    default:
      self.postMessage({ 
        type: 'error', 
        error: `Unknown message type: ${type}` 
      });
  }
};

// Notify that worker is ready
self.postMessage({ type: 'ready' });

