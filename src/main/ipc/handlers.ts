/**
 * IPC Handlers
 * 
 * Sets up all IPC handlers for communication between main and renderer processes.
 */

import { ipcMain } from 'electron';
import type { OAuthManager } from '../auth/oauth';
import type { TokenManager } from '../auth/token-manager';
import type { AudioManager } from '../capture/audio-manager';

interface Managers {
  oAuthManager: OAuthManager;
  tokenManager: TokenManager;
  audioManager: AudioManager;
}

/**
 * Set up all IPC handlers
 */
export function setupIPCHandlers(managers: Managers): void {
  const { oAuthManager, tokenManager, audioManager } = managers;

  // ============================================================================
  // Authentication Handlers
  // ============================================================================

  /**
   * Start OAuth flow
   */
  ipcMain.handle('auth:start', async () => {
    try {
      await oAuthManager.startAuthFlow();
      return { success: true };
    } catch (error) {
      console.error('OAuth start failed:', error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Handle OAuth callback
   */
  ipcMain.handle('auth:callback', async (_event, { code, state }) => {
    try {
      const tokens = await oAuthManager.handleCallback(code, state);
      await tokenManager.saveTokens(tokens);
      return { success: true };
    } catch (error) {
      console.error('OAuth callback failed:', error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Get access token
   */
  ipcMain.handle('auth:getToken', async () => {
    try {
      let accessToken = await tokenManager.getAccessToken();

      // If expired, try to refresh
      if (!accessToken) {
        const refreshToken = await tokenManager.getRefreshToken();
        if (refreshToken) {
          const tokens = await oAuthManager.refreshAccessToken(refreshToken);
          await tokenManager.saveTokens(tokens);
          accessToken = tokens.access_token;
        }
      }

      return { success: true, token: accessToken };
    } catch (error) {
      console.error('Get token failed:', error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Check if authenticated
   */
  ipcMain.handle('auth:isAuthenticated', async () => {
    const isAuthenticated = await tokenManager.isAuthenticated();
    return { success: true, isAuthenticated };
  });

  /**
   * Sign out
   */
  ipcMain.handle('auth:signOut', async () => {
    try {
      const refreshToken = await tokenManager.getRefreshToken();
      if (refreshToken) {
        await oAuthManager.revokeTokens(refreshToken);
      }
      await tokenManager.clearTokens();
      return { success: true };
    } catch (error) {
      console.error('Sign out failed:', error);
      return { success: false, error: (error as Error).message };
    }
  });

  // ============================================================================
  // Audio Capture Handlers
  // ============================================================================

  /**
   * Start capture
   */
  ipcMain.handle('capture:start', async (_event, options) => {
    try {
      await audioManager.startCapture(options);
      return { success: true };
    } catch (error) {
      console.error('Start capture failed:', error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Stop capture
   */
  ipcMain.handle('capture:stop', async () => {
    try {
      await audioManager.stopCapture();
      return { success: true };
    } catch (error) {
      console.error('Stop capture failed:', error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Check if capturing
   */
  ipcMain.handle('capture:isCapturing', async () => {
    const isCapturing = audioManager.isCurrentlyCapturing();
    return { success: true, isCapturing };
  });

  /**
   * Get desktop sources (for system audio)
   */
  ipcMain.handle('capture:getDesktopSources', async () => {
    try {
      const sources = await audioManager.getDesktopSources();
      return {
        success: true,
        sources: sources.map(s => ({
          id: s.id,
          name: s.name,
          thumbnail: s.thumbnail.toDataURL(),
        })),
      };
    } catch (error) {
      console.error('Get desktop sources failed:', error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Check microphone permission
   */
  ipcMain.handle('capture:checkMicPermission', async () => {
    const hasPermission = await audioManager.checkMicrophonePermission();
    return { success: true, hasPermission };
  });

  /**
   * Request microphone permission
   */
  ipcMain.handle('capture:requestMicPermission', async () => {
    try {
      const granted = await audioManager.requestMicrophonePermission();
      return { success: true, granted };
    } catch (error) {
      console.error('Request mic permission failed:', error);
      return { success: false, error: (error as Error).message };
    }
  });

  // ============================================================================
  // System Info Handlers
  // ============================================================================

  /**
   * Get platform info
   */
  ipcMain.handle('system:getPlatform', async () => {
    return {
      success: true,
      platform: process.platform,
      arch: process.arch,
      version: process.version,
    };
  });
}

