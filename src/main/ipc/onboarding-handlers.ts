import { ipcMain, systemPreferences, shell, app } from 'electron';
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs/promises';
import type { OnboardingState, InstallResult, PermissionStatus } from '../../renderer/types/onboarding';

const execAsync = promisify(exec);

const STORE_FILENAME = 'onboarding-state.json';
const defaultState: OnboardingState = {
  completed: false,
  currentStep: 1,
  storageLocation: undefined,
  offlineModel: undefined,
  permissions: {
    microphone: 'not_requested',
    screenRecording: 'not_requested',
  },
  virtualDriver: {
    detected: false,
  },
  multiOutputConfigured: false,
  devicesSelected: {},
  authenticated: false,
};

let cachedState: OnboardingState | null = null;
let storeFilePath: string;

function mergeState(partial: Partial<OnboardingState> | undefined): OnboardingState {
  if (!partial) return { ...defaultState };

  return {
    ...defaultState,
    ...partial,
    permissions: {
      ...defaultState.permissions,
      ...partial.permissions,
    },
    virtualDriver: {
      ...defaultState.virtualDriver,
      ...partial.virtualDriver,
    },
    devicesSelected: {
      ...defaultState.devicesSelected,
      ...partial.devicesSelected,
    },
  };
}

async function ensureStorePath(): Promise<void> {
  if (storeFilePath) return;
  const userDataPath = app.getPath('userData');
  storeFilePath = path.join(userDataPath, STORE_FILENAME);
}

async function loadState(): Promise<OnboardingState> {
  if (cachedState) return cachedState;

  await ensureStorePath();

  try {
    const data = await fs.readFile(storeFilePath, 'utf-8');
    const parsed = JSON.parse(data) as Partial<OnboardingState>;
    cachedState = mergeState(parsed);
  } catch (error) {
    cachedState = { ...defaultState };
  }

  return cachedState!;
}

async function saveState(state: OnboardingState): Promise<void> {
  await ensureStorePath();
  cachedState = state;

  try {
    await fs.writeFile(storeFilePath, JSON.stringify(state, null, 2), 'utf-8');
  } catch (error) {
    console.error('Failed to write onboarding state:', error);
  }
}

async function resetState(): Promise<void> {
  cachedState = { ...defaultState };
  await saveState(cachedState);
}

export async function setupOnboardingHandlers(): Promise<void> {
  await ensureStorePath();
  await loadState();

  // Get onboarding state
  ipcMain.handle('onboarding:getState', async () => {
    return loadState();
  });

  // Save onboarding state
  ipcMain.handle('onboarding:saveState', async (_event, state: OnboardingState) => {
    await saveState(state);
    return { success: true };
  });

  // Reset onboarding
  ipcMain.handle('onboarding:resetOnboarding', async () => {
    await resetState();
    return { success: true };
  });

  // Check permissions
  ipcMain.handle('onboarding:checkPermissions', async (): Promise<PermissionStatus> => {
    const permissions: PermissionStatus = {
      microphone: 'not_requested',
      screenRecording: 'not_requested',
    };

    if (process.platform === 'darwin') {
      const micStatus = systemPreferences.getMediaAccessStatus('microphone');
      permissions.microphone = micStatus === 'granted' ? 'granted' : 
                               micStatus === 'denied' ? 'denied' : 'not_requested';

      const screenStatus = systemPreferences.getMediaAccessStatus('screen');
      permissions.screenRecording = screenStatus === 'granted' ? 'granted' : 
                                   screenStatus === 'denied' ? 'denied' : 'not_requested';
    } else {
      // On non-macOS, assume granted (or handle differently)
      permissions.microphone = 'granted';
      permissions.screenRecording = 'granted';
    }

    return permissions;
  });

  // Request microphone permission
  ipcMain.handle('onboarding:requestMicPermission', async (): Promise<boolean> => {
    if (process.platform === 'darwin') {
      try {
        const granted = await systemPreferences.askForMediaAccess('microphone');
        return granted;
      } catch (error) {
        console.error('Failed to request microphone permission:', error);
        return false;
      }
    }
    return true; // Non-macOS
  });

  // Check screen recording permission
  ipcMain.handle('onboarding:checkScreenRecording', async (): Promise<boolean> => {
    if (process.platform === 'darwin') {
      const status = systemPreferences.getMediaAccessStatus('screen');
      return status === 'granted';
    }
    return true; // Non-macOS
  });

  // Detect virtual audio driver
  ipcMain.handle('onboarding:detectVirtualDriver', async () => {
    // This will be called from renderer after enumerating devices
    // Main process can't directly enumerate audio devices
    return { detected: false };
  });

  // Check if a command exists
  ipcMain.handle('onboarding:checkCommand', async (_event, command: string): Promise<boolean> => {
    try {
      await execAsync(command);
      return true;
    } catch {
      return false;
    }
  });

  // Install Homebrew driver (macOS)
  ipcMain.handle('onboarding:installHomebrewDriver', async (_event, driver: string): Promise<InstallResult> => {
    if (process.platform !== 'darwin') {
      return { success: false, error: 'Homebrew installation is only available on macOS' };
    }

    try {
      // Check if Homebrew is installed
      await execAsync('which brew');

      // Install the driver
      console.log(`Installing ${driver} via Homebrew...`);
      const { stdout, stderr } = await execAsync(`brew install ${driver}`, {
        timeout: 120000, // 2 minute timeout
      });

      if (stderr && !stderr.includes('Warning') && !stderr.includes('already installed')) {
        return { success: false, error: stderr };
      }

      return { 
        success: true, 
        output: stdout || 'Driver installed successfully' 
      };
    } catch (error) {
      const err = error as Error & { stderr?: string };
      return {
        success: false,
        error: err.stderr || err.message || 'Failed to install driver via Homebrew',
      };
    }
  });

  // Open Audio MIDI Setup (macOS)
  ipcMain.handle('onboarding:openAudioMidiSetup', async () => {
    if (process.platform === 'darwin') {
      exec('open -a "Audio MIDI Setup"');
    }
    return { success: true };
  });

  // Open driver installer/download page
  ipcMain.handle('onboarding:openDriverInstaller', async (_event, url: string) => {
    await shell.openExternal(url);
    return { success: true };
  });

  // Test audio devices (placeholder - actual testing happens in renderer)
  ipcMain.handle('onboarding:testAudioDevices', async (_event, _devices) => {
    // Audio device testing is handled in renderer with WebRTC
    return { success: true, micLevel: 0, systemLevel: 0 };
  });
}

