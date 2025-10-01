/**
 * Storage IPC Handlers
 * 
 * Handles communication between renderer and main process for recording storage.
 */

import { ipcMain } from 'electron';
import { RecordingStorage } from '../storage/recording-storage';
import type { SaveRecordingParams } from '../storage/recording-storage';

let storage: RecordingStorage;

export function setupStorageHandlers() {
  // Initialize storage with optional custom path
  ipcMain.handle('storage:init', async (_event, customPath?: string) => {
    try {
      storage = new RecordingStorage(customPath);
      await storage.ensureStorageDirectory();
      return { success: true, path: storage.getStoragePath() };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });

  // Get current storage path
  ipcMain.handle('storage:getPath', async () => {
    if (!storage) {
      storage = new RecordingStorage();
      await storage.ensureStorageDirectory();
    }
    return storage.getStoragePath();
  });

  // Select new storage location
  ipcMain.handle('storage:selectLocation', async () => {
    if (!storage) {
      storage = new RecordingStorage();
    }
    const newPath = await storage.selectStorageLocation();
    return newPath;
  });

  // Save a recording
  ipcMain.handle('storage:saveRecording', async (_event, params: SaveRecordingParams) => {
    try {
      if (!storage) {
        storage = new RecordingStorage();
        await storage.ensureStorageDirectory();
      }
      
      const result = await storage.saveRecording(params);
      return { success: true, ...result };
    } catch (error) {
      console.error('Failed to save recording:', error);
      return { success: false, error: (error as Error).message };
    }
  });

  // Get list of recordings
  ipcMain.handle('storage:getRecordings', async (_event, limit?: number) => {
    try {
      if (!storage) {
        storage = new RecordingStorage();
        await storage.ensureStorageDirectory();
      }
      
      const recordings = await storage.getRecordings(limit);
      return { success: true, recordings };
    } catch (error) {
      console.error('Failed to get recordings:', error);
      return { success: false, error: (error as Error).message, recordings: [] };
    }
  });

  // Get a specific recording
  ipcMain.handle('storage:getRecording', async (_event, id: string) => {
    try {
      if (!storage) {
        storage = new RecordingStorage();
      }
      
      const recording = await storage.getRecording(id);
      return { success: true, recording };
    } catch (error) {
      return { success: false, error: (error as Error).message, recording: null };
    }
  });

  // Delete a recording
  ipcMain.handle('storage:deleteRecording', async (_event, id: string) => {
    try {
      if (!storage) {
        storage = new RecordingStorage();
      }
      
      const deleted = await storage.deleteRecording(id);
      return { success: deleted };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });

  // Get storage statistics
  ipcMain.handle('storage:getStats', async () => {
    try {
      if (!storage) {
        storage = new RecordingStorage();
      }
      
      const stats = await storage.getStorageStats();
      return { success: true, ...stats };
    } catch (error) {
      return { success: false, error: (error as Error).message, totalSize: 0, recordingCount: 0 };
    }
  });
}

