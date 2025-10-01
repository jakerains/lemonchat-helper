/**
 * Model Manager
 * 
 * Manages offline transcription model downloads, caching, and storage.
 */

import { TranscriptionModel } from './local-transcription';

export interface ModelInfo {
  id: TranscriptionModel;
  name: string;
  description: string;
  size: number; // in MB
  accuracy: string;
  languages: string[];
  downloaded: boolean;
  downloadProgress?: number;
}

export interface ModelDownloadProgress {
  model: TranscriptionModel;
  progress: number; // 0-100
  loaded: number; // bytes
  total: number; // bytes
  message: string;
}

export class ModelManager {
  private downloadCallbacks: Map<TranscriptionModel, (progress: ModelDownloadProgress) => void> = new Map();
  
  /**
   * Get all available models
   */
  getAvailableModels(): ModelInfo[] {
    return [
      {
        id: 'whisper-tiny',
        name: 'Whisper Tiny',
        description: 'Fastest, best for quick transcription',
        size: 40,
        accuracy: '87-90%',
        languages: ['100+ languages'],
        downloaded: false,
      },
      {
        id: 'whisper-base',
        name: 'Whisper Base',
        description: 'Balanced speed and accuracy',
        size: 75,
        accuracy: '90-93%',
        languages: ['100+ languages'],
        downloaded: false,
      },
      {
        id: 'whisper-small',
        name: 'Whisper Small',
        description: 'Good accuracy, moderate speed',
        size: 240,
        accuracy: '93-95%',
        languages: ['100+ languages'],
        downloaded: false,
      },
      {
        id: 'whisper-medium',
        name: 'Whisper Medium',
        description: 'Very high accuracy, slower',
        size: 760,
        accuracy: '95-97%',
        languages: ['100+ languages'],
        downloaded: false,
      },
      {
        id: 'moonshine-tiny',
        name: 'Moonshine Tiny',
        description: 'Browser-optimized, fast',
        size: 100,
        accuracy: '88-92%',
        languages: ['English'],
        downloaded: false,
      },
      {
        id: 'parakeet-tdt-0.6b',
        name: 'NVIDIA Parakeet TDT 0.6B V3',
        description: 'Multilingual, high accuracy, NVIDIA optimized',
        size: 600,
        accuracy: '93-96%',
        languages: ['25 languages (multilingual)'],
        downloaded: false,
      },
    ];
  }

  /**
   * Check if a model is downloaded
   */
  async isModelDownloaded(model: TranscriptionModel): Promise<boolean> {
    const matches = await this.getModelCacheEntries(model);
    return matches.length > 0;
  }

  async getModelCacheEntries(model: TranscriptionModel): Promise<Request[]> {
    try {
      const cache = await caches.open('transformers-cache');
      const requests = await cache.keys();
      const cacheKey = this.getModelCacheKey(model);

      return requests.filter((request) => request.url.includes(cacheKey));
    } catch (error) {
      console.warn('Failed to inspect model cache:', error);
      return [];
    }
  }

  /**
   * Download a model
   */
  async downloadModel(
    model: TranscriptionModel,
    onProgress?: (progress: ModelDownloadProgress) => void
  ): Promise<void> {
    if (onProgress) {
      this.downloadCallbacks.set(model, onProgress);
    }

    // Trigger model download by initializing it
    const { localTranscription } = await import('./local-transcription');
    
    try {
      await localTranscription.initialize(model);
      
      if (onProgress) {
        onProgress({
          model,
          progress: 100,
          loaded: 0,
          total: 0,
          message: 'Download complete',
        });
      }
    } finally {
      this.downloadCallbacks.delete(model);
    }
  }

  /**
   * Delete a downloaded model
   */
  async deleteModel(model: TranscriptionModel): Promise<void> {
    try {
      const cache = await caches.open('transformers-cache');
      const modelPath = this.getModelCacheKey(model);
      await cache.delete(modelPath);
    } catch (error) {
      console.error('Failed to delete model:', error);
      throw new Error(`Failed to delete model: ${(error as Error).message}`);
    }
  }

  /**
   * Get total storage used by models
   */
  async getStorageUsage(): Promise<number> {
    if (!navigator.storage || !navigator.storage.estimate) {
      return 0;
    }

    try {
      const estimate = await navigator.storage.estimate();
      return estimate.usage || 0;
    } catch {
      return 0;
    }
  }

  /**
   * Clear all model cache
   */
  async clearAllModels(): Promise<void> {
    try {
      await caches.delete('transformers-cache');
    } catch (error) {
      console.error('Failed to clear model cache:', error);
      throw new Error(`Failed to clear cache: ${(error as Error).message}`);
    }
  }

  /**
   * Get recommended model based on system capabilities
   */
  getRecommendedModel(): TranscriptionModel {
    // Check available memory
    const memory = (navigator as any).deviceMemory || 4; // GB
    
    // Check if mobile
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

    if (isMobile || memory < 4) {
      return 'whisper-tiny'; // Smallest for mobile/low memory
    } else if (memory < 8) {
      return 'whisper-base'; // Balanced for medium systems
    } else {
      return 'whisper-small'; // Good quality for desktop
    }
  }

  /**
   * Get model cache key
   */
  private getModelCacheKey(model: TranscriptionModel): string {
    const modelPaths: Record<TranscriptionModel, string> = {
      'whisper-tiny': 'onnx-community/whisper-tiny',
      'whisper-base': 'onnx-community/whisper-base',
      'whisper-small': 'onnx-community/whisper-small',
      'whisper-medium': 'onnx-community/whisper-medium',
      'moonshine-tiny': 'onnx-community/moonshine-tiny-ONNX',
      'parakeet-tdt-0.6b': 'istupakov/parakeet-tdt-0.6b-v3-onnx',
    };

    return modelPaths[model];
  }

  /**
   * Estimate download time
   */
  estimateDownloadTime(model: TranscriptionModel, bandwidthMbps: number = 10): string {
    const models = this.getAvailableModels();
    const modelInfo = models.find(m => m.id === model);
    
    if (!modelInfo) return 'Unknown';

    const sizeMB = modelInfo.size;
    const timeSeconds = (sizeMB * 8) / bandwidthMbps;
    
    if (timeSeconds < 60) {
      return `~${Math.round(timeSeconds)} seconds`;
    } else {
      return `~${Math.round(timeSeconds / 60)} minutes`;
    }
  }
}

// Export singleton
export const modelManager = new ModelManager();

