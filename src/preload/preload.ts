/**
 * Preload Script
 * 
 * Exposes safe IPC APIs to the renderer process.
 * This runs in a secure context with access to both Node.js and DOM APIs.
 */

import { contextBridge, ipcRenderer } from 'electron';

// Define the API surface exposed to renderer
const electronAPI = {
  // ============================================================================
  // Authentication API
  // ============================================================================
  auth: {
    startOAuth: () => ipcRenderer.invoke('auth:start'),
    handleCallback: (code: string, state: string) =>
      ipcRenderer.invoke('auth:callback', { code, state }),
    getToken: () => ipcRenderer.invoke('auth:getToken'),
    isAuthenticated: () => ipcRenderer.invoke('auth:isAuthenticated'),
    signOut: () => ipcRenderer.invoke('auth:signOut'),
    onCallback: (callback: (data: { code: string; state: string }) => void) => {
      ipcRenderer.on('oauth:callback', (_event, data) => callback(data));
    },
    onAuthPageOpened: (
      callback: (data: { url: string; alreadyOpen?: boolean }) => void,
    ) => {
      ipcRenderer.on('oauth:auth-page-opened', (_event, data) =>
        callback(data),
      );
    },
    onAuthComplete: (callback: () => void) => {
      ipcRenderer.on('oauth:auth-complete', callback);
    },
  },

  // ============================================================================
  // Capture API
  // ============================================================================
  capture: {
    start: (options: {
      micDeviceId?: string;
      systemAudio: boolean;
      sampleRate: number;
    }) => ipcRenderer.invoke('capture:start', options),
    stop: () => ipcRenderer.invoke('capture:stop'),
    isCapturing: () => ipcRenderer.invoke('capture:isCapturing'),
    getDesktopSources: () => ipcRenderer.invoke('capture:getDesktopSources'),
    checkMicPermission: () => ipcRenderer.invoke('capture:checkMicPermission'),
    requestMicPermission: () => ipcRenderer.invoke('capture:requestMicPermission'),
  },

  // ============================================================================
  // System API
  // ============================================================================
  system: {
    getPlatform: () => ipcRenderer.invoke('system:getPlatform'),
  },

  // ============================================================================
  // Onboarding API
  // ============================================================================
  onboarding: {
    getState: () => ipcRenderer.invoke('onboarding:getState'),
    saveState: (state: any) => ipcRenderer.invoke('onboarding:saveState', state),
    resetOnboarding: () => ipcRenderer.invoke('onboarding:resetOnboarding'),
    checkPermissions: () => ipcRenderer.invoke('onboarding:checkPermissions'),
    requestMicPermission: () => ipcRenderer.invoke('onboarding:requestMicPermission'),
    checkScreenRecording: () => ipcRenderer.invoke('onboarding:checkScreenRecording'),
    detectVirtualDriver: () => ipcRenderer.invoke('onboarding:detectVirtualDriver'),
    checkCommand: (command: string) => ipcRenderer.invoke('onboarding:checkCommand', command),
    installHomebrewDriver: (driver: string) => ipcRenderer.invoke('onboarding:installHomebrewDriver', driver),
    openAudioMidiSetup: () => ipcRenderer.invoke('onboarding:openAudioMidiSetup'),
    openDriverInstaller: (url: string) => ipcRenderer.invoke('onboarding:openDriverInstaller', url),
    testAudioDevices: (devices: any) => ipcRenderer.invoke('onboarding:testAudioDevices', devices),
  },

  // ============================================================================
  // Storage API
  // ============================================================================
  storage: {
    init: (customPath?: string) => ipcRenderer.invoke('storage:init', customPath),
    getPath: () => ipcRenderer.invoke('storage:getPath'),
    selectLocation: () => ipcRenderer.invoke('storage:selectLocation'),
    saveRecording: (params: any) => ipcRenderer.invoke('storage:saveRecording', params),
    getRecordings: (limit?: number) => ipcRenderer.invoke('storage:getRecordings', limit),
    getRecording: (id: string) => ipcRenderer.invoke('storage:getRecording', id),
    deleteRecording: (id: string) => ipcRenderer.invoke('storage:deleteRecording', id),
    getStats: () => ipcRenderer.invoke('storage:getStats'),
  },

  // ============================================================================
  // Settings API
  // ============================================================================
  settings: {
    getPreferences: () => ipcRenderer.invoke('settings:getPreferences'),
    savePreferences: (preferences: any) => ipcRenderer.invoke('settings:savePreferences', preferences),
    getOfflineModels: () => ipcRenderer.invoke('settings:getOfflineModels'),
    openPermissionSupport: () => ipcRenderer.invoke('settings:openPermissionSupport'),
  },

  // ============================================================================
  // Native Audio API
  // ============================================================================
  nativeAudio: {
    isAvailable: () => ipcRenderer.invoke('native-audio:isAvailable'),
    listProcesses: () => ipcRenderer.invoke('native-audio:listProcesses'),
    getStatus: () => ipcRenderer.invoke('native-audio:getStatus'),
    start: (options: { mode: 'system' | { pid: number } }) => ipcRenderer.invoke('native-audio:start', options),
    stop: () => ipcRenderer.invoke('native-audio:stop'),
    onData: (callback: (data: { data: number[]; frameCount: number; timestamp: number }) => void) => {
      const listener = (_event: any, data: any) => callback(data);
      ipcRenderer.on('native-audio:data', listener);
      return () => ipcRenderer.removeListener('native-audio:data', listener);
    },
    onError: (callback: (error: { error: string }) => void) => {
      const listener = (_event: any, error: any) => callback(error);
      ipcRenderer.on('native-audio:error', listener);
      return () => ipcRenderer.removeListener('native-audio:error', listener);
    },
    onEnded: (callback: () => void) => {
      const listener = () => callback();
      ipcRenderer.on('native-audio:ended', listener);
      return () => ipcRenderer.removeListener('native-audio:ended', listener);
    },
  },
};

// Expose the API to the renderer process
contextBridge.exposeInMainWorld('electronAPI', electronAPI);

// Type definitions for TypeScript
export type ElectronAPI = typeof electronAPI;

// Augment the window interface
declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

