/**
 * LemonChat Capture Helper - Main Process
 * 
 * Handles window lifecycle, system operations, and IPC coordination.
 */

import { app, BrowserWindow, ipcMain, shell } from 'electron';
import path from 'path';
import { OAuthManager } from './auth/oauth';
import { TokenManager } from './auth/token-manager';
import { AudioManager } from './capture/audio-manager';
import { setupIPCHandlers } from './ipc/handlers';
import { setupOnboardingHandlers } from './ipc/onboarding-handlers';
import { setupStorageHandlers } from './ipc/storage-handlers';
import { setupSettingsHandlers } from './ipc/settings-handlers';
import { setupNativeAudioHandlers } from './ipc/native-audio-handlers';

// Keep a global reference to prevent garbage collection
let mainWindow: BrowserWindow | null = null;
let oAuthManager: OAuthManager;
let tokenManager: TokenManager;
let audioManager: AudioManager;
let lastPendingAuthUrl: string | null = null;

app.setName('LemonHelper');
if (process.platform === 'win32') {
  app.setAppUserModelId('LemonHelper');
}

const isDevelopment = process.env.NODE_ENV === 'development';

/**
 * Create the main application window
 */
function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 700,
    minWidth: 600,
    minHeight: 500,
    title: 'LemonChat Capture Helper',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, '../preload/preload.js'),
      sandbox: false, // Required for keytar native module
    },
    show: false, // Show when ready-to-show fires
  });

  // Load the app
  if (isDevelopment) {
    mainWindow.loadURL('http://localhost:3001');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Cleanup on close
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

/**
 * Initialize application managers
 */
async function initializeManagers(): Promise<void> {
  // TEMPORARY: Hardcoded to localhost:3000 for local testing
  // TODO: Switch back to production URL after testing
  const defaultAuthUrl = 'http://localhost:3000';
  
  console.log('🚧 DEV BUILD - LemonChat Capture Helper initialization:', {
    isPackaged: app.isPackaged,
    authUrl: process.env.LEMONCHAT_API_URL || defaultAuthUrl,
    note: 'TEMPORARY BUILD - Using localhost:3000',
  });
  
  oAuthManager = new OAuthManager({
    clientId: process.env.LEMONCHAT_CLIENT_ID || 'lemonchat-capture-helper',
    authUrl: process.env.LEMONCHAT_API_URL || defaultAuthUrl,
    redirectUri: 'lemonchat://oauth/callback',
    onOpenAuthorizePage: (url) => {
      lastPendingAuthUrl = url;
      mainWindow?.webContents.send('oauth:auth-page-opened', { url });
    },
    onComplete: () => {
      lastPendingAuthUrl = null;
      mainWindow?.webContents.send('oauth:auth-complete');
    },
  });

  tokenManager = new TokenManager();
  audioManager = new AudioManager();

  // Set up IPC handlers with managers
  setupIPCHandlers({
    oAuthManager,
    tokenManager,
    audioManager,
  });

  // Set up onboarding handlers
  await setupOnboardingHandlers();

  // Set up storage handlers
  setupStorageHandlers();

  // Set up settings handlers
  setupSettingsHandlers();

  // Set up native audio handlers
  setupNativeAudioHandlers();
}

/**
 * Register custom protocol for OAuth callback
 */
if (process.defaultApp) {
  if (process.argv.length >= 2) {
    app.setAsDefaultProtocolClient('lemonchat', process.execPath, [
      path.resolve(process.argv[1]),
    ]);
  }
} else {
  app.setAsDefaultProtocolClient('lemonchat');
}

/**
 * Handle OAuth callback URLs
 */
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', (_event, commandLine) => {
    // Handle lemonchat:// URLs when app is already running
    const url = commandLine.find((arg) => arg.startsWith('lemonchat://'));
    if (url) {
      handleOAuthCallback(url);
    }

    // Focus the window
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  // macOS: Handle lemonchat:// URLs
  app.on('open-url', (_event, url) => {
    _event.preventDefault();
    handleOAuthCallback(url);
  });
}

/**
 * Process OAuth callback URL
 */
function handleOAuthCallback(url: string): void {
  console.log('OAuth callback received:', url);
  
  try {
    const parsed = new URL(url);
    const code = parsed.searchParams.get('code');
    const state = parsed.searchParams.get('state');

    if (code && state) {
      mainWindow?.webContents.send('oauth:callback', { code, state });
    }
  } catch (error) {
    console.error('Failed to parse OAuth callback:', error);
  }
}

/**
 * App lifecycle: Ready
 */
app.whenReady().then(async () => {
  await initializeManagers();
  createWindow();

  if (lastPendingAuthUrl) {
    mainWindow?.webContents.once('did-finish-load', () => {
      mainWindow?.webContents.send('oauth:auth-page-opened', {
        url: lastPendingAuthUrl,
        alreadyOpen: true,
      });
    });
  }

  // macOS: Re-create window when dock icon is clicked
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

/**
 * App lifecycle: All windows closed
 */
app.on('window-all-closed', () => {
  // macOS: Keep app running in dock
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

/**
 * App lifecycle: Before quit
 */
app.on('before-quit', async () => {
  // Cleanup: Stop any active captures
  await audioManager?.stopCapture();
});


/**
 * Handle uncaught exceptions
 */
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
  // TODO: Send to error tracking (Sentry)
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled rejection at:', promise, 'reason:', reason);
  // TODO: Send to error tracking (Sentry)
});

