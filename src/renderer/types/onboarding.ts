export interface OnboardingState {
  completed: boolean;
  currentStep: number;
  storageLocation?: string;
  offlineModel?: string;
  permissions: {
    microphone: 'not_requested' | 'granted' | 'denied';
    screenRecording: 'not_requested' | 'granted' | 'denied';
  };
  virtualDriver: {
    detected: boolean;
    driverName?: string;
    installMethod?: 'homebrew' | 'manual' | 'bundled';
  };
  multiOutputConfigured: boolean;
  devicesSelected: {
    microphone?: string;
    systemAudio?: string;
  };
  authenticated: boolean;
}

export interface DriverInfo {
  detected: boolean;
  driverName?: string;
}

export interface InstallResult {
  success: boolean;
  output?: string;
  error?: string;
}

export interface TestResult {
  success: boolean;
  micLevel: number;
  systemLevel: number;
  error?: string;
}

export interface PermissionStatus {
  microphone: 'not_requested' | 'granted' | 'denied';
  screenRecording: 'not_requested' | 'granted' | 'denied';
}

