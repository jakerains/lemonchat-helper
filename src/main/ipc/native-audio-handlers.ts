/**
 * IPC Handlers for Native Audio Tap
 * 
 * Exposes native audio tap functionality to the renderer process
 */

import { ipcMain, BrowserWindow } from 'electron';
import { nativeAudioBridge } from '../capture/native-audio-bridge';

export function setupNativeAudioHandlers() {
  /**
   * Check if native audio tap is available
   */
  ipcMain.handle('native-audio:isAvailable', async () => {
    try {
      const available = await nativeAudioBridge.isAvailable();
      return { available };
    } catch (error) {
      console.error('Failed to check native audio availability:', error);
      return { available: false, error: (error as Error).message };
    }
  });

  /**
   * List audio-capable processes
   */
  ipcMain.handle('native-audio:listProcesses', async () => {
    try {
      const processes = await nativeAudioBridge.listProcesses();
      return { success: true, processes };
    } catch (error) {
      console.error('Failed to list audio processes:', error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Get native audio tap status
   */
  ipcMain.handle('native-audio:getStatus', async () => {
    try {
      const status = nativeAudioBridge.getStatus();
      return { success: true, status };
    } catch (error) {
      console.error('Failed to get native audio status:', error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Start native audio capture
   */
  ipcMain.handle('native-audio:start', async (_event, options: { mode: 'system' | { pid: number } }) => {
    try {
      const mainWindow = BrowserWindow.getFocusedWindow();
      if (!mainWindow) {
        throw new Error('No focused window');
      }

      // Start the native audio bridge
      await nativeAudioBridge.start(options);

      // Forward audio chunks to renderer
      const audioDataHandler = (chunk: any) => {
        mainWindow.webContents.send('native-audio:data', {
          data: Array.from(chunk.data), // Convert Float32Array to regular array for IPC
          frameCount: chunk.frameCount,
          timestamp: chunk.timestamp,
        });
      };

      const errorHandler = (error: Error) => {
        mainWindow.webContents.send('native-audio:error', { error: error.message });
      };

      const endedHandler = () => {
        mainWindow.webContents.send('native-audio:ended');
        // Clean up listeners
        nativeAudioBridge.off('audioData', audioDataHandler);
        nativeAudioBridge.off('error', errorHandler);
        nativeAudioBridge.off('ended', endedHandler);
      };

      nativeAudioBridge.on('audioData', audioDataHandler);
      nativeAudioBridge.on('error', errorHandler);
      nativeAudioBridge.on('ended', endedHandler);

      return { success: true };
    } catch (error) {
      console.error('Failed to start native audio:', error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Stop native audio capture
   */
  ipcMain.handle('native-audio:stop', async () => {
    try {
      await nativeAudioBridge.stop();
      return { success: true };
    } catch (error) {
      console.error('Failed to stop native audio:', error);
      return { success: false, error: (error as Error).message };
    }
  });

  console.log('Native audio IPC handlers registered');
}

