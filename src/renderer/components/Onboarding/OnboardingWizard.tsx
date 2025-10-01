import React, { useState, useEffect } from 'react';
import { Step1Welcome } from './steps/Step1Welcome';
import { Step2Permissions } from './steps/Step2Permissions';
import { Step2StorageLocation } from './steps/Step2StorageLocation';
import { Step3ModelDownload } from './steps/Step3ModelDownload';
import { Step3VirtualDriver } from './steps/Step3VirtualDriver';
import { Step4AudioSetup } from './steps/Step4AudioSetup';
import { Step5DeviceTest } from './steps/Step5DeviceTest';
import { Step6Authentication } from './steps/Step6Authentication';
import { Step7Complete } from './steps/Step7Complete';
import { ProgressIndicator } from './components/ProgressIndicator';
import type { OnboardingState } from '../../types/onboarding';
import './onboarding.css';

interface OnboardingWizardProps {
  onComplete: () => void;
}

const TOTAL_STEPS = 9; // Includes all onboarding steps

export function OnboardingWizard({ onComplete }: OnboardingWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [state, setState] = useState<OnboardingState>({
    completed: false,
    currentStep: 1,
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
  });
  const [platform, setPlatform] = useState<string>('');

  useEffect(() => {
    loadOnboardingState();
    detectPlatform();
  }, []);

  async function loadOnboardingState() {
    try {
      const savedState = await window.electronAPI.onboarding.getState();
      if (savedState) {
        setState(savedState);
        setCurrentStep(savedState.currentStep);
      }
    } catch (error) {
      console.error('Failed to load onboarding state:', error);
    }
  }

  async function detectPlatform() {
    const platformInfo = await window.electronAPI.system.getPlatform();
    setPlatform(platformInfo.platform);
  }

  async function saveState(updates: Partial<OnboardingState>) {
    const newState = { ...state, ...updates };
    setState(newState);
    
    try {
      await window.electronAPI.onboarding.saveState(newState);
    } catch (error) {
      console.error('Failed to save onboarding state:', error);
    }
  }

  function nextStep() {
    const next = currentStep + 1;
    setCurrentStep(next);
    saveState({ currentStep: next });
  }

  function prevStep() {
    if (currentStep > 1) {
      const prev = currentStep - 1;
      setCurrentStep(prev);
      saveState({ currentStep: prev });
    }
  }

  function skipToEnd() {
    saveState({ completed: true });
    onComplete();
  }

  function renderStep() {
    switch (currentStep) {
      case 1:
        return <Step1Welcome onNext={nextStep} />;
      
      case 2:
        return (
          <Step2Permissions
            state={state}
            platform={platform}
            onNext={nextStep}
            onBack={prevStep}
            onSkip={skipToEnd}
            onUpdateState={saveState}
          />
        );
      
      case 3:
        return (
          <Step2StorageLocation
            state={state}
            onNext={nextStep}
            onBack={prevStep}
            onUpdateState={saveState}
          />
        );
      
      case 4:
        return (
          <Step3ModelDownload
            state={state}
            onNext={nextStep}
            onBack={prevStep}
            onSkip={nextStep}
            onUpdateState={saveState}
          />
        );
      
      case 5:
        return (
          <Step3VirtualDriver
            state={state}
            platform={platform}
            onNext={nextStep}
            onBack={prevStep}
            onSkip={nextStep}
            onUpdateState={saveState}
          />
        );
      
      case 6:
        // Skip Multi-Output setup on non-macOS
        if (platform !== 'darwin') {
          nextStep();
          return null;
        }
        return (
          <Step4AudioSetup
            state={state}
            onNext={nextStep}
            onBack={prevStep}
            onSkip={nextStep}
            onUpdateState={saveState}
          />
        );
      
      case 7:
        return (
          <Step5DeviceTest
            state={state}
            onNext={nextStep}
            onBack={prevStep}
            onUpdateState={saveState}
          />
        );
      
      case 8:
        return (
          <Step6Authentication
            state={state}
            onNext={nextStep}
            onBack={prevStep}
            onUpdateState={saveState}
          />
        );
      
      case 9:
        return (
          <Step7Complete
            onComplete={() => {
              saveState({ completed: true });
              onComplete();
            }}
          />
        );
      
      default:
        return null;
    }
  }

  return (
    <div className="onboarding-wizard">
      <div className="onboarding-header">
        <div className="onboarding-logo">🍋</div>
        <div className="flex items-center justify-center gap-3">
          <h1>LemonHelper Setup</h1>
          <span className="text-xs text-muted-foreground px-2 py-1 rounded-full bg-muted border border-border">
            v0.2.0
          </span>
        </div>
        <ProgressIndicator 
          currentStep={currentStep} 
          totalSteps={TOTAL_STEPS}
          platform={platform}
        />
      </div>
      
      <div className="onboarding-content">
        {renderStep()}
      </div>
      
      {currentStep > 1 && currentStep < 9 && (
        <div className="onboarding-footer">
          <button 
            className="btn-text"
            onClick={skipToEnd}
          >
            Exit Setup (Continue Later)
          </button>
        </div>
      )}
    </div>
  );
}

