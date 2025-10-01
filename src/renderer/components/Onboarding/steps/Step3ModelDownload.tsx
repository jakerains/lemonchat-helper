import React, { useState, useEffect } from 'react';
import { modelManager, ModelInfo } from '../../../services/model-manager';
import { TranscriptionModel } from '../../../services/local-transcription';
import type { OnboardingState } from '../../../types/onboarding';

interface Step3ModelDownloadProps {
  state: OnboardingState;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
  onUpdateState: (updates: Partial<OnboardingState>) => void;
}

export function Step3ModelDownload({ 
  onNext, 
  onBack, 
  onSkip,
  onUpdateState 
}: Step3ModelDownloadProps) {
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [selectedModel, setSelectedModel] = useState<TranscriptionModel | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadMessage, setDownloadMessage] = useState('');
  const [recommendedModel, setRecommendedModel] = useState<TranscriptionModel>('whisper-tiny');

  useEffect(() => {
    loadModels();
  }, []);

  async function loadModels() {
    const availableModels = modelManager.getAvailableModels();
    const recommended = modelManager.getRecommendedModel();
    
    // Check which models are downloaded
    const modelsWithStatus = await Promise.all(
      availableModels.map(async (model) => ({
        ...model,
        downloaded: await modelManager.isModelDownloaded(model.id),
      }))
    );

    setModels(modelsWithStatus);
    setRecommendedModel(recommended);
    
    // Auto-select first downloaded model or recommended
    const firstDownloaded = modelsWithStatus.find(m => m.downloaded);
    setSelectedModel(firstDownloaded?.id || recommended);
  }

  async function handleDownload() {
    if (!selectedModel) return;

    setIsDownloading(true);
    setDownloadProgress(0);
    setDownloadMessage('Starting download...');

    try {
      await modelManager.downloadModel(selectedModel, (progress) => {
        setDownloadProgress(progress.progress);
        setDownloadMessage(progress.message);
      });

      // Refresh models list
      await loadModels();
      
      onUpdateState({ offlineModel: selectedModel });
    } catch (error) {
      console.error('Download failed:', error);
      alert('Download failed: ' + (error as Error).message);
    } finally {
      setIsDownloading(false);
    }
  }

  async function handleContinue() {
    if (selectedModel) {
      onUpdateState({ offlineModel: selectedModel });
    }
    onNext();
  }

  function formatSize(mb: number): string {
    if (mb < 1024) {
      return `${mb} MB`;
    }
    return `${(mb / 1024).toFixed(1)} GB`;
  }

  const selectedModelInfo = models.find(m => m.id === selectedModel);
  const canContinue = selectedModelInfo?.downloaded || false;

  return (
    <div className="step-container">
      <div className="step-header">
        <div className="step-icon">🤖</div>
        <h2>Download Offline Model (Optional)</h2>
        <p>Enable offline transcription by downloading a speech recognition model</p>
      </div>

      <div className="step-body">
        <div className="info-box info">
          <span className="info-icon">💡</span>
          <div className="info-content">
            <p><strong>Why download a model?</strong></p>
            <p>• Transcribe meetings without internet connection</p>
            <p>• 100% private - no data sent to cloud</p>
            <p>• Free - no API costs</p>
            <p>• Works on flights, in secure environments, etc.</p>
          </div>
        </div>

        <div style={{ marginTop: '1.5rem' }}>
          <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem', color: '#374151' }}>
            Choose a Model
          </label>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {models.map((model) => {
              const isSelected = model.id === selectedModel;
              const isRecommended = model.id === recommendedModel;

              return (
                <div
                  key={model.id}
                  onClick={() => !isDownloading && setSelectedModel(model.id)}
                  style={{
                    padding: '1rem',
                    border: `2px solid ${isSelected ? '#667eea' : '#e5e7eb'}`,
                    borderRadius: '0.75rem',
                    cursor: isDownloading ? 'not-allowed' : 'pointer',
                    background: isSelected ? 'rgba(102, 126, 234, 0.05)' : '#fff',
                    opacity: isDownloading ? 0.7 : 1,
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <h3 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 600, color: '#111827' }}>
                          {model.name}
                        </h3>
                        {isRecommended && (
                          <span style={{
                            padding: '0.125rem 0.5rem',
                            background: '#10b981',
                            color: '#fff',
                            fontSize: '0.625rem',
                            fontWeight: 600,
                            borderRadius: '9999px',
                            textTransform: 'uppercase',
                          }}>
                            Recommended
                          </span>
                        )}
                        {model.downloaded && (
                          <span style={{
                            padding: '0.125rem 0.5rem',
                            background: '#d1fae5',
                            color: '#065f46',
                            fontSize: '0.625rem',
                            fontWeight: 600,
                            borderRadius: '9999px',
                            textTransform: 'uppercase',
                          }}>
                            Downloaded ✓
                          </span>
                        )}
                      </div>
                      <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.75rem', color: '#6b7280' }}>
                        {model.description}
                      </p>
                      <div style={{ display: 'flex', gap: '1rem', fontSize: '0.75rem', color: '#9ca3af' }}>
                        <span>📦 {formatSize(model.size)}</span>
                        <span>🎯 {model.accuracy}</span>
                        <span>🌍 {model.languages[0]}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {selectedModelInfo && !selectedModelInfo.downloaded && (
          <div style={{ marginTop: '1.5rem' }}>
            <button
              className="btn-primary"
              onClick={handleDownload}
              disabled={isDownloading}
              style={{ width: '100%' }}
            >
              {isDownloading ? (
                <>
                  <span className="spinner" />
                  Downloading {selectedModelInfo.name}... {downloadProgress}%
                </>
              ) : (
                <>
                  📥 Download {selectedModelInfo.name} ({formatSize(selectedModelInfo.size)})
                </>
              )}
            </button>

            {isDownloading && (
              <div style={{ marginTop: '1rem' }}>
                <div style={{
                  height: '8px',
                  background: '#e5e7eb',
                  borderRadius: '4px',
                  overflow: 'hidden',
                }}>
                  <div style={{
                    height: '100%',
                    width: `${downloadProgress}%`,
                    background: 'linear-gradient(90deg, #4ade80 0%, #22c55e 100%)',
                    transition: 'width 0.3s ease',
                  }} />
                </div>
                <p style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#6b7280', textAlign: 'center' }}>
                  {downloadMessage}
                </p>
              </div>
            )}

            <p style={{ marginTop: '1rem', fontSize: '0.75rem', color: '#6b7280', textAlign: 'center' }}>
              Estimated time: {modelManager.estimateDownloadTime(selectedModelInfo.id)}
            </p>
          </div>
        )}

        {selectedModelInfo?.downloaded && (
          <div className="info-box success" style={{ marginTop: '1.5rem' }}>
            <span className="info-icon">✅</span>
            <div className="info-content">
              <p><strong>{selectedModelInfo.name} is ready!</strong></p>
              <p>You can now transcribe meetings offline.</p>
            </div>
          </div>
        )}
      </div>

      <div className="step-footer">
        <button className="btn-secondary" onClick={onBack} disabled={isDownloading}>
          ← Back
        </button>
        <button className="btn-text" onClick={onSkip} disabled={isDownloading}>
          Skip (use cloud only)
        </button>
        <button 
          className="btn-primary" 
          onClick={handleContinue}
          disabled={isDownloading}
        >
          {canContinue ? 'Continue →' : 'Skip for now →'}
        </button>
      </div>
    </div>
  );
}

