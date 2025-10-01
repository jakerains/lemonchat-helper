import React, { useState, useEffect } from 'react';
import type { OnboardingState } from '../../../types/onboarding';

interface Step2StorageLocationProps {
  state: OnboardingState;
  onNext: () => void;
  onBack: () => void;
  onUpdateState: (updates: Partial<OnboardingState>) => void;
}

export function Step2StorageLocation({ 
  state,
  onNext, 
  onBack,
  onUpdateState 
}: Step2StorageLocationProps) {
  const [storagePath, setStoragePath] = useState('');
  const [stats, setStats] = useState({ totalSize: 0, recordingCount: 0 });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStoragePath();
  }, []);

  async function loadStoragePath() {
    try {
      const pathResult = await window.electronAPI.storage.getPath();
      setStoragePath(pathResult);
      
      // Get storage stats
      const statsResult = await window.electronAPI.storage.getStats();
      if (statsResult.success) {
        setStats({
          totalSize: statsResult.totalSize,
          recordingCount: statsResult.recordingCount,
        });
      }
    } catch (error) {
      console.error('Failed to load storage path:', error);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSelectFolder() {
    try {
      const newPath = await window.electronAPI.storage.selectLocation();
      if (newPath) {
        setStoragePath(newPath);
        onUpdateState({ 
          storageLocation: newPath 
        });
      }
    } catch (error) {
      console.error('Failed to select storage location:', error);
    }
  }

  function formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }

  return (
    <div className="step-container">
      <div className="step-header">
        <div className="step-icon">📁</div>
        <h2>Choose Storage Location</h2>
        <p>Select where to save your meeting recordings</p>
      </div>

      <div className="step-body">
        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <div className="spinner spinner-dark" />
            <p style={{ marginTop: '1rem', color: '#6b7280' }}>Loading...</p>
          </div>
        ) : (
          <>
            <div className="info-box info">
              <span className="info-icon">💡</span>
              <div className="info-content">
                <p><strong>Why save locally?</strong></p>
                <p>• You own your data - recordings stay on your computer</p>
                <p>• Privacy - only transcripts sync to the cloud</p>
                <p>• Replay meetings anytime from the Recordings library</p>
              </div>
            </div>

            <div style={{ marginTop: '1.5rem' }}>
              <label 
                htmlFor="storage-path" 
                style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: '#374151' }}
              >
                Storage Location
              </label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  id="storage-path"
                  type="text"
                  value={storagePath}
                  readOnly
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.5rem',
                    fontSize: '0.875rem',
                    backgroundColor: '#f9fafb',
                    cursor: 'default',
                  }}
                />
                <button className="btn-secondary" onClick={handleSelectFolder}>
                  Browse...
                </button>
              </div>
            </div>

            <div style={{ marginTop: '1.5rem', padding: '1.25rem', background: '#f9fafb', borderRadius: '0.75rem', border: '1px solid #e5e7eb' }}>
              <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem', color: '#111827' }}>
                📊 Storage Estimates
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.875rem' }}>
                <div>
                  <p style={{ color: '#6b7280', margin: '0 0 0.25rem 0' }}>Per hour:</p>
                  <p style={{ fontWeight: 600, color: '#111827', margin: 0 }}>~7-8 MB</p>
                </div>
                <div>
                  <p style={{ color: '#6b7280', margin: '0 0 0.25rem 0' }}>Per month (10h/week):</p>
                  <p style={{ fontWeight: 600, color: '#111827', margin: 0 }}>~320 MB</p>
                </div>
                <div>
                  <p style={{ color: '#6b7280', margin: '0 0 0.25rem 0' }}>Audio format:</p>
                  <p style={{ fontWeight: 600, color: '#111827', margin: 0 }}>Opus (compressed)</p>
                </div>
                <div>
                  <p style={{ color: '#6b7280', margin: '0 0 0.25rem 0' }}>Quality:</p>
                  <p style={{ fontWeight: 600, color: '#111827', margin: 0 }}>16 kbps (speech optimized)</p>
                </div>
              </div>
            </div>

            {stats.recordingCount > 0 && (
              <div style={{ marginTop: '1rem', padding: '1rem', background: '#dbeafe', borderRadius: '0.5rem', border: '1px solid #93c5fd' }}>
                <p style={{ fontSize: '0.875rem', color: '#1e40af', margin: 0 }}>
                  📦 Current storage: <strong>{formatBytes(stats.totalSize)}</strong> ({stats.recordingCount} recordings)
                </p>
              </div>
            )}

            <div style={{ marginTop: '1.5rem', fontSize: '0.75rem', color: '#6b7280' }}>
              <p style={{ margin: 0 }}>
                💾 <strong>Tip:</strong> Choose a location that's included in your regular backups (like Documents or Dropbox).
              </p>
            </div>
          </>
        )}
      </div>

      <div className="step-footer">
        <button className="btn-secondary" onClick={onBack}>
          ← Back
        </button>
        <button className="btn-primary" onClick={onNext} disabled={isLoading}>
          Continue →
        </button>
      </div>
    </div>
  );
}

