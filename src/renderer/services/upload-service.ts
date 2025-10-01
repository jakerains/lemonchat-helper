/**
 * Upload Service
 * 
 * Handles uploading meeting transcripts to LemonChat with offline queue.
 * Uses IndexedDB for browser-based persistence.
 */

export interface MeetingUpload {
  id: string;
  meetingId: string;
  title?: string;
  startedAt: string;
  endedAt?: string;
  participants?: string[];
  source: {
    mic: boolean;
    system: boolean;
    os: string;
  };
  engine: {
    type: 'cloud' | 'whisper' | 'vosk';
    model?: string;
  };
  transcript: {
    language: string;
    segments: Array<{
      t0: number;
      t1: number;
      speaker?: string;
      text: string;
      confidence?: number;
    }>;
    fullText: string;
  };
  diagnostics?: {
    avgLatencyMs?: number;
    wordErrorRateEst?: number;
  };
  status: 'pending' | 'uploading' | 'completed' | 'failed';
  retries: number;
  lastError?: string;
  createdAt: number;
}

export class UploadService {
  private db?: IDBDatabase;
  private apiBaseUrl: string;
  private isProcessing = false;

  constructor(apiBaseUrl: string) {
    this.apiBaseUrl = apiBaseUrl;
  }

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('LemonChatCaptureHelper', 1);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        if (!db.objectStoreNames.contains('uploads')) {
          const store = db.createObjectStore('uploads', { keyPath: 'id' });
          store.createIndex('status', 'status', { unique: false });
          store.createIndex('createdAt', 'createdAt', { unique: false });
        }
      };
    });
  }

  async queueUpload(meeting: Omit<MeetingUpload, 'id' | 'status' | 'retries' | 'createdAt'>): Promise<string> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const upload: MeetingUpload = {
      ...meeting,
      id: crypto.randomUUID(),
      status: 'pending',
      retries: 0,
      createdAt: Date.now(),
    };

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['uploads'], 'readwrite');
      const store = transaction.objectStore('uploads');
      const request = store.add(upload);

      request.onsuccess = () => {
        console.log('Upload queued:', upload.id);
        resolve(upload.id);
        // Start processing queue
        this.processQueue();
      };
      request.onerror = () => reject(request.error);
    });
  }

  async processQueue(): Promise<void> {
    if (this.isProcessing || !this.db) return;

    this.isProcessing = true;

    try {
      const pending = await this.getPendingUploads();

      for (const upload of pending) {
        try {
          await this.uploadMeeting(upload);
        } catch (error) {
          console.error('Upload failed:', upload.id, error);
          await this.handleUploadFailure(upload, error as Error);
        }
      }
    } finally {
      this.isProcessing = false;
    }
  }

  private async getPendingUploads(): Promise<MeetingUpload[]> {
    if (!this.db) return [];

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['uploads'], 'readonly');
      const store = transaction.objectStore('uploads');
      const index = store.index('status');
      const request = index.getAll('pending');

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  private async uploadMeeting(upload: MeetingUpload): Promise<void> {
    console.log('Uploading meeting:', upload.meetingId);

    // Update status to uploading
    await this.updateUploadStatus(upload.id, 'uploading');

    const token = await this.getAccessToken();
    if (!token) {
      throw new Error('No access token available');
    }

    // Generate idempotency key from meeting ID
    const idempotencyKey = `meeting-${upload.meetingId}`;

    const response = await fetch(`${this.apiBaseUrl}/api/meetings/ingest`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({
        meetingId: upload.meetingId,
        title: upload.title,
        startedAt: upload.startedAt,
        endedAt: upload.endedAt,
        participants: upload.participants,
        source: upload.source,
        engine: upload.engine,
        transcript: upload.transcript,
        diagnostics: upload.diagnostics,
        deviceId: await this.getDeviceId(),
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `Upload failed: ${response.status}`);
    }

    const result = await response.json();
    console.log('Upload successful:', result);

    // Mark as completed
    await this.updateUploadStatus(upload.id, 'completed');
  }

  private async handleUploadFailure(upload: MeetingUpload, error: Error): Promise<void> {
    const maxRetries = 5;
    const retries = upload.retries + 1;

    if (retries >= maxRetries) {
      console.error('Max retries reached for upload:', upload.id);
      await this.updateUpload({
        ...upload,
        status: 'failed',
        retries,
        lastError: error.message,
      });
    } else {
      console.log(`Retry ${retries}/${maxRetries} for upload:`, upload.id);
      await this.updateUpload({
        ...upload,
        status: 'pending',
        retries,
        lastError: error.message,
      });

      // Retry with exponential backoff
      const delay = Math.pow(2, retries) * 1000;
      setTimeout(() => this.processQueue(), delay);
    }
  }

  private async updateUploadStatus(id: string, status: MeetingUpload['status']): Promise<void> {
    if (!this.db) return;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['uploads'], 'readwrite');
      const store = transaction.objectStore('uploads');
      const getRequest = store.get(id);

      getRequest.onsuccess = () => {
        const upload = getRequest.result;
        if (upload) {
          upload.status = status;
          const updateRequest = store.put(upload);
          updateRequest.onsuccess = () => resolve();
          updateRequest.onerror = () => reject(updateRequest.error);
        } else {
          resolve();
        }
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  private async updateUpload(upload: MeetingUpload): Promise<void> {
    if (!this.db) return;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['uploads'], 'readwrite');
      const store = transaction.objectStore('uploads');
      const request = store.put(upload);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getQueueStatus(): Promise<{
    pending: number;
    uploading: number;
    completed: number;
    failed: number;
  }> {
    if (!this.db) {
      return { pending: 0, uploading: 0, completed: 0, failed: 0 };
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['uploads'], 'readonly');
      const store = transaction.objectStore('uploads');
      const request = store.getAll();

      request.onsuccess = () => {
        const uploads = request.result;
        const status = {
          pending: uploads.filter((u) => u.status === 'pending').length,
          uploading: uploads.filter((u) => u.status === 'uploading').length,
          completed: uploads.filter((u) => u.status === 'completed').length,
          failed: uploads.filter((u) => u.status === 'failed').length,
        };
        resolve(status);
      };
      request.onerror = () => reject(request.error);
    });
  }

  private async getAccessToken(): Promise<string | null> {
    // Get token from main process via IPC
    return window.electron.invoke('get-access-token');
  }

  private async getDeviceId(): Promise<string> {
    // Get device ID from main process
    return window.electron.invoke('get-device-id');
  }
}

