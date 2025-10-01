/**
 * Auto-Updater Service
 * 
 * Handles automatic app updates using electron-updater.
 * Checks for updates on startup and periodically.
 */

import { autoUpdater } from 'electron-updater';
import { app, BrowserWindow, dialog } from 'electron';
import log from 'electron-log';

// Configure logging
autoUpdater.logger = log;
(autoUpdater.logger as typeof log).transports.file.level = 'info';

// Update server configuration
autoUpdater.autoDownload = false; // Ask user before downloading
autoUpdater.autoInstallOnAppQuit = true;

export function initializeUpdater(mainWindow: BrowserWindow): void {
  // Skip updates in development
  if (process.env.NODE_ENV === 'development') {
    log.info('Auto-updater disabled in development');
    return;
  }

  // Check for updates on app startup (after 10 seconds)
  setTimeout(() => {
    checkForUpdates(mainWindow);
  }, 10000);

  // Check for updates every 4 hours
  setInterval(() => {
    checkForUpdates(mainWindow);
  }, 4 * 60 * 60 * 1000);

  // Update event handlers
  autoUpdater.on('checking-for-update', () => {
    log.info('Checking for updates...');
  });

  autoUpdater.on('update-available', (info) => {
    log.info('Update available:', info.version);
    
    const response = dialog.showMessageBoxSync(mainWindow, {
      type: 'info',
      title: 'Update Available',
      message: `A new version (${info.version}) is available!`,
      detail: 'Would you like to download it now? The update will be installed when you quit the app.',
      buttons: ['Download', 'Later'],
      defaultId: 0,
      cancelId: 1,
    });

    if (response === 0) {
      autoUpdater.downloadUpdate();
      
      // Show download progress
      mainWindow.webContents.send('update-downloading');
    }
  });

  autoUpdater.on('update-not-available', () => {
    log.info('App is up to date');
  });

  autoUpdater.on('error', (error) => {
    log.error('Update error:', error);
  });

  autoUpdater.on('download-progress', (progress) => {
    log.info(`Download progress: ${progress.percent.toFixed(2)}%`);
    mainWindow.webContents.send('update-progress', progress.percent);
  });

  autoUpdater.on('update-downloaded', (info) => {
    log.info('Update downloaded:', info.version);
    
    const response = dialog.showMessageBoxSync(mainWindow, {
      type: 'info',
      title: 'Update Ready',
      message: 'Update downloaded successfully!',
      detail: `Version ${info.version} has been downloaded. The app will update when you quit and restart it.`,
      buttons: ['Restart Now', 'Later'],
      defaultId: 0,
      cancelId: 1,
    });

    if (response === 0) {
      autoUpdater.quitAndInstall();
    }
  });
}

export async function checkForUpdates(mainWindow: BrowserWindow): Promise<void> {
  try {
    const result = await autoUpdater.checkForUpdates();
    log.info('Update check result:', result?.updateInfo?.version);
  } catch (error) {
    log.error('Failed to check for updates:', error);
  }
}

export function checkForUpdatesManually(mainWindow: BrowserWindow): void {
  autoUpdater.checkForUpdates();
}

