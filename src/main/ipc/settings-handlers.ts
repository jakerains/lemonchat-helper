/**
 * Settings IPC Handlers
 * 
 * Handles communication between renderer and main process for user preferences.
 */

import { ipcMain, shell } from 'electron';
import { app } from 'electron';
import path from 'path';
import fs from 'fs/promises';

const SETTINGS_FILE = path.join(app.getPath('userData'), 'settings.json');

interface UserPreferences {
  storageLocation?: string;
  offlineModel?: string;
  autoLaunch?: boolean;
  defaultMic?: string;
  sttProvider?: 'cloud' | 'local' | 'hybrid';
}

/**
 * Load user preferences from disk
 */
async function loadPreferences(): Promise<UserPreferences> {
  try {
    const data = await fs.readFile(SETTINGS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return {}; // No settings file yet
    }
    console.error('Failed to load preferences:', error);
    return {};
  }
}

/**
 * Save user preferences to disk
 */
async function savePreferences(preferences: UserPreferences): Promise<void> {
  try {
    await fs.writeFile(SETTINGS_FILE, JSON.stringify(preferences, null, 2), 'utf-8');
  } catch (error) {
    console.error('Failed to save preferences:', error);
    throw new Error(`Failed to save settings: ${(error as Error).message}`);
  }
}

/**
 * Get list of available offline models
 */
async function getOfflineModels(): Promise<string[]> {
  // Return list of supported models
  return [
    'whisper-tiny',
    'whisper-base',
    'whisper-small',
    'whisper-medium',
    'moonshine-tiny',
    'parakeet-tdt-0.6b',
  ];
}

/**
 * Open system permission support URL
 */
async function openPermissionSupport(): Promise<void> {
  const platform = process.platform;
  let url = 'https://lemonch.at/help/permissions';

  if (platform === 'darwin') {
    url += '#macos';
  } else if (platform === 'win32') {
    url += '#windows';
  } else {
    url += '#linux';
  }

  await shell.openExternal(url);
}

/**
 * Set up settings IPC handlers
 */
export function setupSettingsHandlers() {
  // Get preferences
  ipcMain.handle('settings:getPreferences', async () => {
    try {
      const preferences = await loadPreferences();
      return preferences;
    } catch (error) {
      console.error('Failed to get preferences:', error);
      return {};
    }
  });

  // Save preferences
  ipcMain.handle('settings:savePreferences', async (_event, preferences: UserPreferences) => {
    try {
      await savePreferences(preferences);
      return { success: true };
    } catch (error) {
      console.error('Failed to save preferences:', error);
      return { success: false, error: (error as Error).message };
    }
  });

  // Get available offline models
  ipcMain.handle('settings:getOfflineModels', async () => {
    try {
      return await getOfflineModels();
    } catch (error) {
      console.error('Failed to get offline models:', error);
      return [];
    }
  });

  // Open permission support page
  ipcMain.handle('settings:openPermissionSupport', async () => {
    try {
      await openPermissionSupport();
      return { success: true };
    } catch (error) {
      console.error('Failed to open permission support:', error);
      return { success: false, error: (error as Error).message };
    }
  });
}


