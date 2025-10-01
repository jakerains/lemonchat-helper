/**
 * Electron API Type Definitions
 * 
 * Provides TypeScript types for window.electronAPI and window.electron.
 */

export interface ElectronAPI {
  // System APIs
  system: {
    getPlatform(): Promise<{ success: boolean; platform: string }>;
  };

  // Capture APIs
  capture: {
    checkMicPermission(): Promise<{ hasPermission: boolean }>;
    requestMicPermission(): Promise<{ granted: boolean }>;
    start(options: { systemAudio: boolean; sampleRate: number }): Promise<{ success: boolean; error?: string }>;
    stop(): Promise<{ success: boolean }>;
    getSetupGuide(): Promise<{ success: boolean; instructions: string; verificationSteps: string[] }>;
  };
  storage: {
    init: (customPath?: string) => Promise<{ success: boolean; path?: string; error?: string }>;
    getPath: () => Promise<string>;
    selectLocation: () => Promise<string | null>;
    saveRecording: (params: any) => Promise<any>;
    getRecordings: (limit?: number) => Promise<any>;
    getRecording: (id: string) => Promise<any>;
    deleteRecording: (id: string) => Promise<any>;
    getStats: () => Promise<any>;
  };
  settings: {
    getPreferences: () => Promise<any>;
    savePreferences: (preferences: any) => Promise<any>;
    getOfflineModels: () => Promise<string[]>;
    openPermissionSupport: () => Promise<void>;
  };
}

export interface ElectronInvoke {
  invoke(channel: 'get-access-token'): Promise<string | null>;
  invoke(channel: 'get-device-id'): Promise<string>;
  invoke(channel: string, ...args: any[]): Promise<any>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
    electron: ElectronInvoke;
  }
}

export {};

