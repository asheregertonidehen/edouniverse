import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { AudioRecorder } from '../utils/audioRecorder';
import type { AudioRecorderConfig } from '../utils/audioRecorder';
import { RecordingService } from '../utils/recordingService';
import type { RecordingMetadata, UploadProgress } from '../utils/recordingService';
import { useAuth } from '../contexts/useAuth';

export interface UseAudioRecorderOptions {
  sampleRate?: number;
  channelCount?: number;
  bitDepth?: number;
  autoUpload?: boolean;
}

export interface RecordingState {
  isInitialized: boolean;
  isRecording: boolean;
  isPlaying: boolean;
  isPaused: boolean;
  isUploading: boolean;
  error: string | null;
  duration: number;
  uploadProgress: UploadProgress | null;
  recordedBlob: Blob | null;
  audioUrl: string | null;
}

export const useAudioRecorder = (options: UseAudioRecorderOptions = {}) => {
  const { currentUser } = useAuth();
  const [state, setState] = useState<RecordingState>({
    isInitialized: false,
    isRecording: false,
    isPlaying: false,
    isPaused: false,
    isUploading: false,
    error: null,
    duration: 0,
    uploadProgress: null,
    recordedBlob: null,
    audioUrl: null,
  });

  const recorderRef = useRef<AudioRecorder | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const durationIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);

  const config: AudioRecorderConfig = useMemo(() => ({
    sampleRate: options.sampleRate || 44100,
    channelCount: options.channelCount || 1,
    bitDepth: options.bitDepth || 16,
  }), [options.sampleRate, options.channelCount, options.bitDepth]);

  // Initialize the audio recorder
  const initialize = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, error: null }));
      
      if (!recorderRef.current) {
        recorderRef.current = new AudioRecorder(config);
      }
      
      await recorderRef.current.initialize();
      
      setState(prev => ({ ...prev, isInitialized: true }));
    } catch (error) {
      setState(prev => ({ 
        ...prev, 
        error: error instanceof Error ? error.message : 'Failed to initialize recorder',
        isInitialized: false 
      }));
    }
  }, [config]);

  // Start recording
  const startRecording = useCallback(async () => {
    if (!recorderRef.current || !state.isInitialized) {
      await initialize();
    }

    try {
      await recorderRef.current?.startRecording();
      startTimeRef.current = Date.now();
      
      setState(prev => ({ 
        ...prev, 
        isRecording: true, 
        error: null,
        duration: 0,
        recordedBlob: null,
        audioUrl: null 
      }));

      // Start duration counter
      durationIntervalRef.current = setInterval(() => {
        const elapsed = (Date.now() - startTimeRef.current) / 1000;
        setState(prev => ({ ...prev, duration: elapsed }));
      }, 100);

    } catch (error) {
      setState(prev => ({ 
        ...prev, 
        error: error instanceof Error ? error.message : 'Failed to start recording' 
      }));
    }
  }, [state.isInitialized, initialize]);

  // Stop recording
  const stopRecording = useCallback(async () => {
    if (!recorderRef.current) return;

    try {
      const blob = await recorderRef.current.stopRecording();
      const finalDuration = (Date.now() - startTimeRef.current) / 1000;
      
      // Clear duration interval
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
        durationIntervalRef.current = null;
      }

      // Create audio URL for playback
      const audioUrl = URL.createObjectURL(blob);

      setState(prev => ({ 
        ...prev, 
        isRecording: false,
        recordedBlob: blob,
        audioUrl,
        duration: finalDuration
      }));

      // Auto-upload if enabled
      if (options.autoUpload && currentUser) {
        uploadRecording(blob, finalDuration).catch(console.error);
      }

    } catch (error) {
      setState(prev => ({ 
        ...prev, 
        isRecording: false,
        error: error instanceof Error ? error.message : 'Failed to stop recording' 
      }));
    }
  }, [options.autoUpload, currentUser]);

  // Play recorded audio
  const playRecording = useCallback(() => {
    if (!state.audioUrl) return;

    if (!audioRef.current) {
      audioRef.current = new Audio(state.audioUrl);
      audioRef.current.onended = () => {
        setState(prev => ({ ...prev, isPlaying: false, isPaused: false }));
      };
    }

    audioRef.current.play();
    setState(prev => ({ ...prev, isPlaying: true, isPaused: false }));
  }, [state.audioUrl]);

  // Pause playback
  const pausePlayback = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      setState(prev => ({ ...prev, isPlaying: false, isPaused: true }));
    }
  }, []);

  // Upload recording
  const uploadRecording = useCallback(async (
    blob?: Blob, 
    duration?: number,
    metadata: Partial<RecordingMetadata> = {}
  ) => {
    if (!currentUser) {
      setState(prev => ({ ...prev, error: 'User must be authenticated to upload recordings' }));
      return null;
    }

    const recordingBlob = blob || state.recordedBlob;
    const recordingDuration = duration || state.duration;

    if (!recordingBlob) {
      setState(prev => ({ ...prev, error: 'No recording to upload' }));
      return null;
    }

    try {
      setState(prev => ({ ...prev, isUploading: true, error: null, uploadProgress: null }));

      const uploadMetadata = {
        duration: recordingDuration,
        frequency: config.sampleRate,
        channelCount: config.channelCount,
        bitDepth: config.bitDepth,
        ...metadata
      };

      const result = await RecordingService.uploadRecording(
        currentUser.uid,
        recordingBlob,
        uploadMetadata,
        (progress) => {
          setState(prev => ({ ...prev, uploadProgress: progress }));
        }
      );

      setState(prev => ({ 
        ...prev, 
        isUploading: false, 
        uploadProgress: null 
      }));

      return result;

    } catch (error) {
      setState(prev => ({ 
        ...prev, 
        isUploading: false, 
        uploadProgress: null,
        error: error instanceof Error ? error.message : 'Failed to upload recording' 
      }));
      return null;
    }
  }, [currentUser, state.recordedBlob, state.duration, config]);

  // Reset recorder
  const reset = useCallback(() => {
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    if (state.audioUrl) {
      URL.revokeObjectURL(state.audioUrl);
    }

    setState({
      isInitialized: state.isInitialized,
      isRecording: false,
      isPlaying: false,
      isPaused: false,
      isUploading: false,
      error: null,
      duration: 0,
      uploadProgress: null,
      recordedBlob: null,
      audioUrl: null,
    });
  }, [state.isInitialized, state.audioUrl]);

  // Cleanup
  useEffect(() => {
    const currentAudioUrl = state.audioUrl;
    
    return () => {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (currentAudioUrl) {
        URL.revokeObjectURL(currentAudioUrl);
      }
      if (recorderRef.current) {
        recorderRef.current.cleanup();
      }
    };
  }, [state.audioUrl]);

  return {
    ...state,
    startRecording,
    stopRecording,
    playRecording,
    pausePlayback,
    uploadRecording,
    reset,
    initialize,
    config,
  };
};
