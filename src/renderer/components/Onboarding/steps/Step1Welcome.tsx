import React from 'react';

interface Step1WelcomeProps {
  onNext: () => void;
}

export function Step1Welcome({ onNext }: Step1WelcomeProps) {
  return (
    <div className="step-container">
      <div className="step-header">
        <div className="step-icon">🎉</div>
        <h2>Welcome to LemonHelper</h2>
        <p>Your intelligent meeting companion for capturing audio and transcribing conversations</p>
      </div>

      <div className="step-body">
        <div className="info-box info">
          <span className="info-icon">💡</span>
          <div className="info-content">
            <p><strong>What LemonHelper does:</strong></p>
            <p>• Captures your microphone and system audio (Zoom, Meet, etc.)</p>
            <p>• Transcribes meetings in real-time</p>
            <p>• Syncs transcripts to your LemonChat workspace</p>
            <p>• Generates summaries, action items, and insights</p>
          </div>
        </div>

        <div style={{ marginTop: '1.5rem' }}>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.75rem', color: '#374151' }}>
            What we'll set up:
          </h3>
          <ul style={{ fontSize: '0.875rem', color: '#6b7280', margin: 0, paddingLeft: '1.25rem' }}>
            <li>Microphone and screen recording permissions</li>
            <li>Virtual audio driver for system audio capture</li>
            <li>Audio device configuration</li>
            <li>Connection to your LemonChat account</li>
          </ul>
        </div>

        <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#f9fafb', borderRadius: '0.5rem', border: '1px solid #e5e7eb' }}>
          <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0 }}>
            ⏱️ This setup takes about 3-5 minutes. You can skip steps and complete them later if needed.
          </p>
        </div>
      </div>

      <div className="step-footer">
        <button className="btn-primary" onClick={onNext}>
          Get Started →
        </button>
      </div>
    </div>
  );
}

