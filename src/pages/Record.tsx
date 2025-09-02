import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import { useAuth } from '../contexts/useAuth';

const Record: React.FC = () => {
  const { currentUser } = useAuth();
  const [sampleRate, setSampleRate] = useState<number>(44100);
  const [title, setTitle] = useState<string>('');
  const [tags, setTags] = useState<string>('');

  const {
    isInitialized,
    isRecording,
    isPlaying,
    isUploading,
    error,
    duration,
    uploadProgress,
    recordedBlob,
    startRecording,
    stopRecording,
    playRecording,
    pausePlayback,
    uploadRecording,
    reset,
    initialize,
    config
  } = useAudioRecorder({
    sampleRate,
    channelCount: 1,
    bitDepth: 16,
    autoUpload: false
  });

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleUpload = async () => {
    if (!recordedBlob) return;

    const metadata = {
      title: title || `Recording ${new Date().toLocaleDateString()}`,
      tags: tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0)
    };

    await uploadRecording(recordedBlob, duration, metadata);
    setTitle('');
    setTags('');
  };

  if (!currentUser) {
    return (
      <div className="page-content">
        <h1>Record</h1>
        <p>Please sign in to record and save audio.</p>
        <div className="auth-prompt">
          <Link to="/signin" className="auth-link">Sign In</Link>
          <span> or </span>
          <Link to="/signup" className="auth-link">Sign Up</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content">
      <h1>Record Audio</h1>
      <p>Record high-quality audio and save it to your collection.</p>

      <div className="recording-container">
        {/* Recording Configuration */}
        <div className="recording-config">
          <h3>Recording Settings</h3>
          <div className="config-group">
            <label htmlFor="sampleRate">Sample Rate:</label>
            <select
              id="sampleRate"
              value={sampleRate}
              onChange={(e) => setSampleRate(Number(e.target.value))}
              disabled={isRecording}
              className="config-select"
            >
              <option value={16000}>16 kHz</option>
              <option value={44100}>44.1 kHz</option>
              <option value={48000}>48 kHz</option>
            </select>
          </div>
          <div className="config-info">
            <p>Format: WAV • Channels: {config.channelCount} • Bit Depth: {config.bitDepth}</p>
          </div>
        </div>

        {/* Recording Controls */}
        <div className="recording-controls">
          <h3>Recording</h3>
          
          {!isInitialized && (
            <button 
              onClick={initialize}
              className="control-button init-button"
              disabled={isRecording || isUploading}
            >
              🎤 Initialize Microphone
            </button>
          )}

          {isInitialized && (
            <div className="control-buttons">
              {!isRecording && !recordedBlob && (
                <button 
                  onClick={startRecording}
                  className="control-button record-button"
                  disabled={isUploading}
                >
                  🔴 Start Recording
                </button>
              )}

              {isRecording && (
                <button 
                  onClick={stopRecording}
                  className="control-button stop-button"
                >
                  ⏹️ Stop Recording
                </button>
              )}

              {recordedBlob && !isRecording && (
                <>
                  <button 
                    onClick={isPlaying ? pausePlayback : playRecording}
                    className="control-button play-button"
                    disabled={isUploading}
                  >
                    {isPlaying ? '⏸️ Pause' : '▶️ Play'}
                  </button>
                  
                  <button 
                    onClick={reset}
                    className="control-button reset-button"
                    disabled={isUploading}
                  >
                    � New Recording
                  </button>
                </>
              )}
            </div>
          )}

          {/* Duration Display */}
          {(isRecording || recordedBlob) && (
            <div className="duration-display">
              <span className="duration-label">Duration:</span>
              <span className="duration-time">{formatDuration(duration)}</span>
              {isRecording && <span className="recording-indicator">●</span>}
            </div>
          )}

          {/* Error Display */}
          {error && (
            <div className="error-display">
              <p>❌ {error}</p>
            </div>
          )}
        </div>

        {/* Recording Metadata */}
        {recordedBlob && !isRecording && (
          <div className="recording-metadata">
            <h3>Recording Details</h3>
            <div className="metadata-form">
              <div className="form-group">
                <label htmlFor="title">Title (optional):</label>
                <input
                  type="text"
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter a title for this recording"
                  className="metadata-input"
                  disabled={isUploading}
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="tags">Tags (optional, comma-separated):</label>
                <input
                  type="text"
                  id="tags"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="e.g., lesson, practice, pronunciation"
                  className="metadata-input"
                  disabled={isUploading}
                />
              </div>

              <button 
                onClick={handleUpload}
                disabled={isUploading}
                className="upload-button"
              >
                {isUploading ? '⏳ Uploading...' : '☁️ Save Recording'}
              </button>

              {uploadProgress && (
                <div className="upload-progress">
                  <div className="progress-bar">
                    <div 
                      className="progress-fill" 
                      style={{ width: `${uploadProgress.percentage}%` }}
                    ></div>
                  </div>
                  <span className="progress-text">
                    {Math.round(uploadProgress.percentage)}% 
                    ({Math.round(uploadProgress.bytesTransferred / 1024)} KB / {Math.round(uploadProgress.totalBytes / 1024)} KB)
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Navigation to Recordings */}
        <div className="navigation-section">
          <Link to="/my-recordings" className="recordings-link">
            📁 View My Recordings
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Record;
