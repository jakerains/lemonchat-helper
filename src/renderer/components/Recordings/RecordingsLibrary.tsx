/**
 * Recordings Library
 * 
 * Browse and playback saved meeting recordings.
 */

import React, { useState, useEffect } from 'react';
import { RecordingPlayer } from './RecordingPlayer';
import { sttManager, STTProvider } from '../../services/stt-manager';
import './recordings.css';

export interface Recording {
  id: string;
  startTime: string;
  endTime: string;
  duration: number;
  transcriptId?: string;
  deviceMic?: string;
  deviceSystem?: string;
  fileSize: number;
  format: string;
  sampleRate: number;
  audioPath?: string;
}

export function RecordingsLibrary() {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [selectedRecording, setSelectedRecording] = useState<Recording | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState({ totalSize: 0, recordingCount: 0 });
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcriptionProgress, setTranscriptionProgress] = useState({ progress: 0, message: '' });

  useEffect(() => {
    loadRecordings();
  }, []);

  async function loadRecordings() {
    setIsLoading(true);
    try {
      const result = await window.electronAPI.storage.getRecordings(100);
      if (result.success) {
        setRecordings(result.recordings);
      }

      const statsResult = await window.electronAPI.storage.getStats();
      if (statsResult.success) {
        setStats({
          totalSize: statsResult.totalSize,
          recordingCount: statsResult.recordingCount,
        });
      }
    } catch (error) {
      console.error('Failed to load recordings:', error);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this recording? This cannot be undone.')) {
      return;
    }

    try {
      const result = await window.electronAPI.storage.deleteRecording(id);
      if (result.success) {
        setRecordings(recordings.filter(r => r.id !== id));
        if (selectedRecording?.id === id) {
          setSelectedRecording(null);
        }
        await loadRecordings(); // Refresh stats
      }
    } catch (error) {
      console.error('Failed to delete recording:', error);
    }
  }

  async function handleReTranscribe(id: string, provider: STTProvider) {
    setIsTranscribing(true);
    setTranscriptionProgress({ progress: 0, message: 'Starting transcription...' });

    try {
      const transcript = await sttManager.transcribeRecording(id, {
        provider,
        forceReTranscribe: true,
        onProgress: (progress, message) => {
          setTranscriptionProgress({ progress, message });
        },
      });

      console.log('Transcription complete:', transcript);
      alert('Transcription complete!\n\nPreview:\n' + transcript.substring(0, 200) + '...');
      
      // TODO: Save transcript to database with recording ID
    } catch (error) {
      console.error('Transcription failed:', error);
      alert('Transcription failed: ' + (error as Error).message);
    } finally {
      setIsTranscribing(false);
      setTranscriptionProgress({ progress: 0, message: '' });
    }
  }

  function formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }

  function formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${minutes}:${String(secs).padStart(2, '0')}`;
  }

  function formatDate(isoString: string): string {
    const date = new Date(isoString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  if (isLoading) {
    return (
      <div className="recordings-library">
        <div className="recordings-loading">
          <div className="spinner spinner-dark" />
          <p>Loading recordings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="recordings-library">
      <div className="recordings-header">
        <div>
          <h2>📼 Recordings Library</h2>
          <p className="recordings-stats">
            {stats.recordingCount} recordings • {formatBytes(stats.totalSize)} used
          </p>
        </div>
        <button className="btn-secondary" onClick={loadRecordings}>
          🔄 Refresh
        </button>
      </div>

      {recordings.length === 0 ? (
        <div className="recordings-empty">
          <div className="empty-icon">🎤</div>
          <h3>No recordings yet</h3>
          <p>Your recorded meetings will appear here</p>
        </div>
      ) : (
        <div className="recordings-grid">
          <div className="recordings-list">
            {recordings.map((recording) => (
              <div
                key={recording.id}
                className={`recording-item ${selectedRecording?.id === recording.id ? 'active' : ''}`}
                onClick={() => setSelectedRecording(recording)}
              >
                <div className="recording-icon">🎵</div>
                <div className="recording-info">
                  <h3>{formatDate(recording.startTime)}</h3>
                  <p className="recording-meta">
                    {formatDuration(recording.duration)} • {formatBytes(recording.fileSize)}
                  </p>
                  {recording.deviceMic && (
                    <p className="recording-devices">
                      🎤 {recording.deviceMic}
                      {recording.deviceSystem && ` + 🔊 ${recording.deviceSystem}`}
                    </p>
                  )}
                </div>
                <div className="recording-actions">
                  <button
                    className="btn-icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(recording.id);
                    }}
                    title="Delete recording"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="recording-player-panel">
            {selectedRecording ? (
              <RecordingPlayer recording={selectedRecording} />
            ) : (
              <div className="player-empty">
                <p>← Select a recording to play</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

