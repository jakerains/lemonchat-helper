/**
 * Recording Storage Manager
 * 
 * Manages local storage of meeting recordings with Opus compression.
 * Organizes files by year/month for easy browsing and backup.
 */

import { app, dialog } from 'electron';
import fs from 'fs/promises';
import path from 'path';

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
  audioPath?: string;
}

export interface SaveRecordingParams {
  id: string;
  blob: ArrayBuffer;
  metadata: RecordingMetadata;
}

export class RecordingStorage {
  private storagePath: string;

  constructor(customPath?: string) {
    this.storagePath = customPath || path.join(
      app.getPath('documents'),
      'LemonHelper',
      'Recordings'
    );
  }

  /**
   * Ensure storage directory exists
   */
  async ensureStorageDirectory(): Promise<void> {
    await fs.mkdir(this.storagePath, { recursive: true });
  }

  /**
   * Get current storage path
   */
  getStoragePath(): string {
    return this.storagePath;
  }

  /**
   * Set storage path
   */
  setStoragePath(newPath: string): void {
    this.storagePath = newPath;
  }

  /**
   * Save a recording to disk
   */
  async saveRecording(params: SaveRecordingParams): Promise<{ audioPath: string; metaPath: string }> {
    const { id, blob, metadata } = params;
    
    const date = new Date(metadata.startTime);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    
    // Create year/month directory structure
    const dirPath = path.join(this.storagePath, String(year), month);
    await fs.mkdir(dirPath, { recursive: true });

    // Generate filename
    const dateStr = date.toISOString().split('T')[0];
    const timeStr = date.toTimeString().split(' ')[0].replace(/:/g, '');
    const ext = metadata.format.includes('opus') ? 'opus' : 'webm';
    const filename = `meeting-${dateStr}-${timeStr}-${id}`;
    
    const audioPath = path.join(dirPath, `${filename}.${ext}`);
    const metaPath = path.join(dirPath, `${filename}.json`);

    // Save audio file
    await fs.writeFile(audioPath, Buffer.from(blob));
    
    // Save metadata with audio path reference
    const metadataWithPath = { ...metadata, audioPath };
    await fs.writeFile(metaPath, JSON.stringify(metadataWithPath, null, 2));

    return { audioPath, metaPath };
  }

  /**
   * Open folder selection dialog
   */
  async selectStorageLocation(): Promise<string | null> {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory', 'createDirectory'],
      title: 'Select Recording Storage Location',
      defaultPath: this.storagePath,
      buttonLabel: 'Select Folder',
    });

    if (!result.canceled && result.filePaths.length > 0) {
      this.storagePath = result.filePaths[0];
      await this.ensureStorageDirectory();
      return this.storagePath;
    }

    return null;
  }

  /**
   * Get list of recordings with metadata
   */
  async getRecordings(limit = 50): Promise<RecordingMetadata[]> {
    const recordings: RecordingMetadata[] = [];
    
    try {
      // Scan year directories
      const yearEntries = await fs.readdir(this.storagePath, { withFileTypes: true });
      
      for (const yearEntry of yearEntries) {
        if (!yearEntry.isDirectory() || !/^\d{4}$/.test(yearEntry.name)) continue;
        
        const yearPath = path.join(this.storagePath, yearEntry.name);
        const monthEntries = await fs.readdir(yearPath, { withFileTypes: true });
        
        for (const monthEntry of monthEntries) {
          if (!monthEntry.isDirectory()) continue;
          
          const monthPath = path.join(yearPath, monthEntry.name);
          const files = await fs.readdir(monthPath);
          
          // Find all metadata files
          for (const file of files) {
            if (file.endsWith('.json')) {
              try {
                const metaPath = path.join(monthPath, file);
                const content = await fs.readFile(metaPath, 'utf-8');
                const metadata = JSON.parse(content) as RecordingMetadata;
                recordings.push(metadata);
              } catch (error) {
                console.error(`Failed to read metadata file ${file}:`, error);
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('Failed to scan recordings:', error);
    }

    // Sort by start time (newest first) and limit results
    return recordings
      .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime())
      .slice(0, limit);
  }

  /**
   * Get recording by ID
   */
  async getRecording(id: string): Promise<RecordingMetadata | null> {
    const recordings = await this.getRecordings(1000); // Search all
    return recordings.find(r => r.id === id) || null;
  }

  /**
   * Delete a recording
   */
  async deleteRecording(id: string): Promise<boolean> {
    const recording = await this.getRecording(id);
    if (!recording || !recording.audioPath) {
      return false;
    }

    try {
      const audioPath = recording.audioPath;
      const metaPath = audioPath.replace(/\.(opus|webm)$/, '.json');
      
      // Delete both files
      await fs.unlink(audioPath);
      await fs.unlink(metaPath);
      
      return true;
    } catch (error) {
      console.error('Failed to delete recording:', error);
      return false;
    }
  }

  /**
   * Get storage statistics
   */
  async getStorageStats(): Promise<{ totalSize: number; recordingCount: number }> {
    const recordings = await this.getRecordings(10000);
    const totalSize = recordings.reduce((sum, r) => sum + (r.fileSize || 0), 0);
    
    return {
      totalSize,
      recordingCount: recordings.length,
    };
  }
}

