import { collection, addDoc, query, where, orderBy, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';

export interface RecordingMetadata {
  id?: string;
  userId: string;
  audioData: string; // base64 encoded audio data
  duration: number;
  frequency: number;
  channelCount: number;
  bitDepth: number;
  fileSize: number;
  createdAt: Timestamp;
  tags?: string[];
  title?: string;
  description?: string;
}

export interface UploadProgress {
  bytesTransferred: number;
  totalBytes: number;
  percentage: number;
}

export class RecordingService {
  private static COLLECTION_NAME = 'recordings';

  // Convert blob to base64
  private static blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          // Remove the data URL prefix to get just the base64 data
          const base64 = reader.result.split(',')[1];
          resolve(base64);
        } else {
          reject(new Error('Failed to convert blob to base64'));
        }
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  // Convert base64 back to blob
  private static base64ToBlob(base64: string, mimeType: string = 'audio/wav'): Blob {
    const byteCharacters = atob(base64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: mimeType });
  }

  static async uploadRecording(
    userId: string,
    audioBlob: Blob,
    metadata: Omit<RecordingMetadata, 'id' | 'userId' | 'audioData' | 'createdAt' | 'fileSize'>,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<RecordingMetadata> {
    try {
      // Simulate progress for user feedback
      if (onProgress) {
        onProgress({ bytesTransferred: 0, totalBytes: audioBlob.size, percentage: 0 });
      }

      // Convert audio blob to base64
      const audioData = await this.blobToBase64(audioBlob);
      
      if (onProgress) {
        onProgress({ bytesTransferred: audioBlob.size * 0.5, totalBytes: audioBlob.size, percentage: 50 });
      }

      // Prepare metadata for Firestore
      const recordingMetadata: RecordingMetadata = {
        userId,
        audioData,
        fileSize: audioBlob.size,
        createdAt: Timestamp.now(),
        ...metadata
      };

      if (onProgress) {
        onProgress({ bytesTransferred: audioBlob.size * 0.8, totalBytes: audioBlob.size, percentage: 80 });
      }

      // Save to Firestore
      const docRef = await addDoc(collection(db, this.COLLECTION_NAME), recordingMetadata);
      
      if (onProgress) {
        onProgress({ bytesTransferred: audioBlob.size, totalBytes: audioBlob.size, percentage: 100 });
      }

      return {
        ...recordingMetadata,
        id: docRef.id
      };

    } catch (error) {
      console.error('Error uploading recording:', error);
      throw new Error(`Failed to upload recording: ${error}`);
    }
  }

  static async getUserRecordings(userId: string): Promise<RecordingMetadata[]> {
    try {
      console.log('Fetching recordings for userId:', userId);
      
      const q = query(
        collection(db, this.COLLECTION_NAME),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );

      console.log('Executing Firestore query...');
      const querySnapshot = await getDocs(q);
      const recordings: RecordingMetadata[] = [];

      querySnapshot.forEach((doc) => {
        recordings.push({
          id: doc.id,
          ...doc.data()
        } as RecordingMetadata);
      });

      console.log('Successfully fetched', recordings.length, 'recordings');
      return recordings;
    } catch (error) {
      console.error('Error fetching user recordings:', error);
      throw new Error(`Failed to fetch recordings: ${error}`);
    }
  }

  static async getRecordingsByTag(userId: string, tag: string): Promise<RecordingMetadata[]> {
    try {
      const q = query(
        collection(db, this.COLLECTION_NAME),
        where('userId', '==', userId),
        where('tags', 'array-contains', tag),
        orderBy('createdAt', 'desc')
      );

      const querySnapshot = await getDocs(q);
      const recordings: RecordingMetadata[] = [];

      querySnapshot.forEach((doc) => {
        recordings.push({
          id: doc.id,
          ...doc.data()
        } as RecordingMetadata);
      });

      return recordings;
    } catch (error) {
      console.error('Error fetching recordings by tag:', error);
      throw new Error(`Failed to fetch recordings by tag: ${error}`);
    }
  }

  static formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  static formatFileSize(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }

    return `${size.toFixed(1)} ${units[unitIndex]}`;
  }

  static async downloadRecording(recording: RecordingMetadata, filename?: string): Promise<void> {
    try {
      // Convert base64 back to blob
      const blob = this.base64ToBlob(recording.audioData);
      const downloadFilename = filename || `${recording.title || 'recording'}_${recording.id}.wav`;
      
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = downloadFilename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading recording:', error);
      throw new Error(`Failed to download recording: ${error}`);
    }
  }

  static getAudioUrl(recording: RecordingMetadata): string {
    // Convert base64 to blob URL for playback
    const blob = this.base64ToBlob(recording.audioData);
    return URL.createObjectURL(blob);
  }

  static revokeAudioUrl(url: string): void {
    URL.revokeObjectURL(url);
  }
}
