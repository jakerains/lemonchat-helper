/**
 * Recording Player
 * 
 * Audio playback control for saved recordings.
 */

import React, { useState, useRef, useEffect } from 'react';

interface RecordingPlayerProps {
  recording: {
    id: string;
    startTime: string;
    duration: number;
    audioPath?: string;
    deviceMic?: string;
    deviceSystem?: string;
    fileSize: number;
  };
}

export function RecordingPlayer({ recording }: RecordingPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioError, setAudioError] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    // Reset state when recording changes
    setIsPlaying(false);
    setCurrentTime(0);
    setAudioError(false);
  }, [recording.id]);

  function handlePlayPause() {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch((error) => {
        console.error('Playback failed:', error);
        setAudioError(true);
      });
      setIsPlaying(true);
    }
  }

  function handleTimeUpdate() {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  }

  function handleEnded() {
    setIsPlaying(false);
    setCurrentTime(0);
  }

  function handleSeek(event: React.ChangeEvent<HTMLInputElement>) {
    const time = Number.parseFloat(event.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  }

  function formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }

  function formatDate(isoString: string): string {
    const date = new Date(isoString);
    return date.toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  function formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }

  return (
    <div className="recording-player">
      <div className="player-header">
        <h3>📼 Now Playing</h3>
        <p className="player-date">{formatDate(recording.startTime)}</p>
      </div>

      {recording.audioPath ? (
        <>
          <audio
            ref={audioRef}
            src={`file://${recording.audioPath}`}
            onTimeUpdate={handleTimeUpdate}
            onEnded={handleEnded}
            onError={() => setAudioError(true)}
          />

          {audioError && (
            <div className="player-error">
              <p>⚠️ Unable to load audio file</p>
              <p className="error-detail">File may have been moved or deleted</p>
            </div>
          )}

          <div className="player-controls">
            <button
              className="play-button"
              onClick={handlePlayPause}
              disabled={audioError}
            >
              {isPlaying ? '⏸️' : '▶️'}
            </button>

            <div className="player-timeline">
              <span className="time-label">{formatTime(currentTime)}</span>
              <input
                type="range"
                min="0"
                max={recording.duration}
                value={currentTime}
                onChange={handleSeek}
                className="timeline-slider"
                disabled={audioError}
              />
              <span className="time-label">{formatTime(recording.duration)}</span>
            </div>
          </div>

          <div className="player-metadata">
            <div className="metadata-item">
              <span className="metadata-label">Duration:</span>
              <span className="metadata-value">{formatTime(recording.duration)}</span>
            </div>
            <div className="metadata-item">
              <span className="metadata-label">File size:</span>
              <span className="metadata-value">{formatBytes(recording.fileSize)}</span>
            </div>
            {recording.deviceMic && (
              <div className="metadata-item">
                <span className="metadata-label">Microphone:</span>
                <span className="metadata-value">{recording.deviceMic}</span>
              </div>
            )}
            {recording.deviceSystem && (
              <div className="metadata-item">
                <span className="metadata-label">System audio:</span>
                <span className="metadata-value">{recording.deviceSystem}</span>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="player-error">
          <p>⚠️ Audio file path not found</p>
        </div>
      )}
    </div>
  );
}

