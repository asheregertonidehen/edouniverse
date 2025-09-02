import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { RecordingService } from '../utils/recordingService';
import type { RecordingMetadata } from '../utils/recordingService';
import { useAuth } from '../contexts/useAuth';

const MyRecordings: React.FC = () => {
  const { currentUser } = useAuth();
  const [recordings, setRecordings] = useState<RecordingMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTag, setSearchTag] = useState<string>('');
  const [playingId, setPlayingId] = useState<string | null>(null);

  const loadRecordings = useCallback(async () => {
    if (!currentUser) {
      console.log('No current user found');
      return;
    }

    console.log('Loading recordings for user:', currentUser.uid);

    try {
      setLoading(true);
      setError(null);
      
      const userRecordings = await RecordingService.getUserRecordings(currentUser.uid);
      console.log('Successfully loaded recordings:', userRecordings.length);
      setRecordings(userRecordings);
    } catch (err) {
      console.error('Error loading recordings:', err);
      setError(err instanceof Error ? err.message : 'Failed to load recordings');
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      loadRecordings();
    }
  }, [currentUser, loadRecordings]);

  const handleSearch = async () => {
    if (!currentUser || !searchTag.trim()) {
      loadRecordings();
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const tagRecordings = await RecordingService.getRecordingsByTag(
        currentUser.uid, 
        searchTag.trim()
      );
      setRecordings(tagRecordings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to search recordings');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (recording: RecordingMetadata) => {
    try {
      const filename = `${recording.title || 'recording'}_${recording.id}.wav`;
      await RecordingService.downloadRecording(recording, filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to download recording');
    }
  };

  const handlePlay = (recordingId: string, recording: RecordingMetadata) => {
    if (playingId === recordingId) {
      setPlayingId(null);
      return;
    }

    setPlayingId(recordingId);
    
    // Get audio URL from base64 data
    const audioUrl = RecordingService.getAudioUrl(recording);
    const audio = new Audio(audioUrl);
    
    audio.onended = () => {
      setPlayingId(null);
      RecordingService.revokeAudioUrl(audioUrl);
    };
    
    audio.onerror = () => {
      setPlayingId(null);
      RecordingService.revokeAudioUrl(audioUrl);
      setError('Failed to play audio');
    };
    
    audio.play().catch(() => {
      setPlayingId(null);
      RecordingService.revokeAudioUrl(audioUrl);
      setError('Failed to play audio');
    });
  };

  if (!currentUser) {
    return (
      <div className="page-content">
        <h1>My Recordings</h1>
        <p>Please sign in to view your recordings.</p>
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
      <h1>My Recordings</h1>
      <p>Manage and listen to your audio recordings.</p>

      {/* Navigation */}
      <div className="recordings-nav">
        <Link to="/record" className="nav-link">
          🎤 Record New Audio
        </Link>
      </div>

      {/* Search */}
      <div className="search-section">
        <div className="search-controls">
          <input
            type="text"
            value={searchTag}
            onChange={(e) => setSearchTag(e.target.value)}
            placeholder="Search by tag..."
            className="search-input"
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
          />
          <button onClick={handleSearch} className="search-button">
            🔍 Search
          </button>
          <button onClick={() => {
            setSearchTag('');
            loadRecordings();
          }} className="clear-button">
            Clear
          </button>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="error-message">
          ❌ {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="loading-message">
          ⏳ Loading recordings...
        </div>
      )}

      {/* Recordings List */}
      {!loading && recordings.length === 0 && (
        <div className="empty-state">
          <p>No recordings found.</p>
          <Link to="/record" className="cta-link">
            🎤 Create your first recording
          </Link>
        </div>
      )}

      {!loading && recordings.length > 0 && (
        <div className="recordings-grid">
          {recordings.map((recording) => (
            <div key={recording.id} className="recording-card">
              <div className="recording-header">
                <h3 className="recording-title">
                  {recording.title || `Recording ${recording.id?.slice(-6)}`}
                </h3>
                <div className="recording-date">
                  {recording.createdAt.toDate().toLocaleDateString()}
                </div>
              </div>

              <div className="recording-details">
                <div className="detail-row">
                  <span className="detail-label">Duration:</span>
                  <span className="detail-value">
                    {RecordingService.formatDuration(recording.duration)}
                  </span>
                </div>
                
                <div className="detail-row">
                  <span className="detail-label">Quality:</span>
                  <span className="detail-value">
                    {recording.frequency / 1000}kHz • {recording.channelCount}ch • {recording.bitDepth}bit
                  </span>
                </div>
                
                <div className="detail-row">
                  <span className="detail-label">Size:</span>
                  <span className="detail-value">
                    {RecordingService.formatFileSize(recording.fileSize)}
                  </span>
                </div>

                {recording.tags && recording.tags.length > 0 && (
                  <div className="detail-row">
                    <span className="detail-label">Tags:</span>
                    <div className="tags-container">
                      {recording.tags.map((tag, index) => (
                        <span key={index} className="tag">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="recording-actions">
                <button
                  onClick={() => handlePlay(recording.id!, recording)}
                  className="action-button play-button"
                  disabled={!recording.audioData}
                >
                  {playingId === recording.id ? '⏸️ Playing...' : '▶️ Play'}
                </button>
                
                <button
                  onClick={() => handleDownload(recording)}
                  className="action-button download-button"
                  disabled={!recording.audioData}
                >
                  💾 Download
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Statistics */}
      {!loading && recordings.length > 0 && (
        <div className="recordings-stats">
          <h3>Statistics</h3>
          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-value">{recordings.length}</span>
              <span className="stat-label">Total Recordings</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">
                {RecordingService.formatDuration(
                  recordings.reduce((total, r) => total + r.duration, 0)
                )}
              </span>
              <span className="stat-label">Total Duration</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">
                {RecordingService.formatFileSize(
                  recordings.reduce((total, r) => total + r.fileSize, 0)
                )}
              </span>
              <span className="stat-label">Total Size</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyRecordings;
