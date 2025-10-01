import React from 'react';

interface ProgressIndicatorProps {
  currentStep: number;
  totalSteps: number;
  platform: string;
}

const STEP_LABELS = [
  'Welcome',
  'Permissions',
  'Storage',
  'Model Download',
  'Virtual Driver',
  'Audio Setup',
  'Device Test',
  'Sign In',
  'Complete',
];

export function ProgressIndicator({ currentStep, totalSteps, platform }: ProgressIndicatorProps) {
  // Filter out Audio Setup step for non-macOS platforms
  const steps = STEP_LABELS.filter((label, index) => {
    if (label === 'Audio Setup' && platform !== 'darwin') {
      return false;
    }
    return true;
  });

  const progressPercentage = (currentStep / totalSteps) * 100;

  return (
    <div className="progress-indicator">
      <div className="progress-bar">
        <div 
          className="progress-fill" 
          style={{ width: `${progressPercentage}%` }}
        />
      </div>
      
      <div className="progress-steps">
        {steps.map((label, index) => {
          const stepNumber = index + 1;
          const isActive = stepNumber === currentStep;
          const isCompleted = stepNumber < currentStep;
          
          return (
            <div 
              key={label}
              className={`progress-step ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}
            >
              <div className="step-dot">
                {isCompleted ? '✓' : stepNumber}
              </div>
              <div className="step-label">{label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

