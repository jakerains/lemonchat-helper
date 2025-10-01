# LemonChat Capture Helper - Technical Architecture

**Last Updated:** September 30, 2025

## 🎨 System Design

### High-Level Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    LemonChat Capture Helper                      │
│                         (Electron App)                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐    │
│  │   Main       │────▶│   Preload    │────▶│  Renderer    │    │
│  │   Process    │     │   Script     │     │  (React UI)  │    │
│  └──────────────┘     └──────────────┘     └──────────────┘    │
│        │                                            │            │
│        │                                            │            │
│        ▼                                            ▼            │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              Audio Capture System                         │  │
│  │  ┌─────────────┐              ┌─────────────┐           │  │
│  │  │ Mic Stream  │              │ System Audio│           │  │
│  │  │ (getUserMedia)              │ (loopback)  │           │  │
│  │  └─────────────┘              └─────────────┘           │  │
│  │         │                              │                 │  │
│  │         └──────────────┬───────────────┘                 │  │
│  │                        │                                 │  │
│  │                  ┌─────▼─────┐                          │  │
│  │                  │ Mixer/    │                          │  │
│  │                  │ Router    │                          │  │
│  │                  └─────┬─────┘                          │  │
│  └────────────────────────┼──────────────────────────────┘  │
│                            │                                  │
│         ┌──────────────────┴──────────────────┐              │
│         │                                      │              │
│    ┌────▼────┐                        ┌───────▼────┐         │
│    │ Cloud   │                        │   Local    │         │
│    │ STT     │                        │   STT      │         │
│    │(Deepgram)                        │ (Whisper)  │         │
│    └────┬────┘                        └───────┬────┘         │
│         │                                      │              │
│         └──────────────┬───────────────────────┘              │
│                        │                                       │
│                  ┌─────▼─────┐                               │
│                  │ Transcript│                               │
│                  │ Processor │                               │
│                  └─────┬─────┘                               │
│                        │                                       │
│                  ┌─────▼─────┐                               │
│                  │  Offline  │                               │
│                  │   Queue   │                               │
│                  │ (SQLite)  │                               │
│                  └─────┬─────┘                               │
└────────────────────────┼─────────────────────────────────────┘
                         │
                         │ HTTPS/WSS
                         │
                         ▼
              ┌──────────────────────┐
              │   LemonChat API      │
              │   (Next.js)          │
              ├──────────────────────┤
              │ /api/devices/register│
              │ /api/meetings/ingest │
              │ /api/auth/callback   │
              └──────────┬───────────┘
                         │
                         ▼
              ┌──────────────────────┐
              │  Brevity Pipeline    │
              │  (AI Processing)     │
              └──────────┬───────────┘
                         │
                         ▼
              ┌──────────────────────┐
              │   Notes Storage      │
              │   (Neon DB)          │
              └──────────────────────┘
```

## 🧩 Component Architecture

### Electron Main Process

**Responsibilities:**
- Window lifecycle management
- System-level operations
- OAuth flow coordination
- Secure token storage (keytar)
- IPC handler registration
- Auto-update coordination

**Key Modules:**
```typescript
src/main/
├── main.ts              // Entry point, window creation
├── auth/
│   ├── oauth.ts        // OAuth/PKCE flow
│   └── token-manager.ts // Token storage/refresh
├── capture/
│   ├── audio-manager.ts // Audio device management
│   └── system-audio.ts  // OS-specific loopback
├── ipc/
│   └── handlers.ts     // IPC event handlers
└── storage/
    └── keychain.ts     // Keytar wrapper
```

### Preload Script

**Responsibilities:**
- Secure IPC bridge
- Expose safe APIs to renderer
- Context isolation enforcement

**Exposed APIs:**
```typescript
window.electronAPI = {
  // Auth
  startOAuth: () => Promise<void>,
  saveToken: (tokens) => Promise<void>,
  getToken: () => Promise<string>,
  
  // Capture
  startCapture: (options) => Promise<void>,
  stopCapture: () => Promise<void>,
  getAudioDevices: () => Promise<Device[]>,
  
  // Upload
  uploadTranscript: (data) => Promise<void>,
  queueTranscript: (data) => Promise<void>,
}
```

### Renderer Process (React)

**Responsibilities:**
- User interface
- Audio visualization
- Live caption display
- Settings management

**Component Structure:**
```typescript
src/renderer/
├── App.tsx
├── components/
│   ├── Auth/
│   │   ├── LoginScreen.tsx
│   │   └── DeviceSetup.tsx
│   ├── Capture/
│   │   ├── CaptureControls.tsx
│   │   ├── VUMeter.tsx
│   │   └── LiveCaptions.tsx
│   ├── Settings/
│   │   ├── AudioSettings.tsx
│   │   ├── STTSettings.tsx
│   │   └── PrivacySettings.tsx
│   └── shared/
│       ├── Button.tsx
│       └── Toggle.tsx
├── hooks/
│   ├── useAudioCapture.ts
│   ├── useTranscription.ts
│   └── useAuth.ts
└── styles/
    └── globals.css
```

## 🎙️ Audio Capture System

### Platform-Specific Strategies

#### macOS
```typescript
// Mic: Standard getUserMedia
const micStream = await navigator.mediaDevices.getUserMedia({
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  }
});

// System: Requires Screen Recording permission + loopback
// Option 1: BlackHole/Loopback virtual device (user-installed)
// Option 2: desktopCapturer (with screen recording permission)
const systemStream = await navigator.mediaDevices.getDisplayMedia({
  video: false,
  audio: {
    echoCancellation: false,
    noiseSuppression: false,
  }
});
```

#### Windows
```typescript
// Mic: Standard getUserMedia
const micStream = await navigator.mediaDevices.getUserMedia({
  audio: true
});

// System: WASAPI loopback (built-in, works great)
const systemStream = await navigator.mediaDevices.getDisplayMedia({
  audio: {
    mandatory: {
      chromeMediaSource: 'desktop',
      chromeMediaSourceId: 'loopback'
    }
  }
});
```

#### Linux
```typescript
// Mic: Standard getUserMedia
const micStream = await navigator.mediaDevices.getUserMedia({
  audio: true
});

// System: PipeWire/PulseAudio loopback
// Requires PulseAudio module-loopback or PipeWire configuration
// Provide setup guide in UI
```

### Audio Processing Pipeline

```typescript
// 1. Capture separate streams
const micStream = await captureMic();
const systemStream = await captureSystem();

// 2. Create audio context
const audioContext = new AudioContext({ sampleRate: 16000 });

// 3. Create separate tracks for diarization
const micSource = audioContext.createMediaStreamSource(micStream);
const systemSource = audioContext.createMediaStreamSource(systemStream);

// 4. Optional: Mix for single-track mode
const mixer = audioContext.createChannelMerger(2);
micSource.connect(mixer, 0, 0);      // Left channel = user
systemSource.connect(mixer, 0, 1);   // Right channel = others

// 5. Route to destination
const destination = audioContext.createMediaStreamDestination();
mixer.connect(destination);

// 6. Process for STT
const processor = audioContext.createScriptProcessor(4096, 2, 1);
processor.onaudioprocess = (e) => {
  const pcmData = e.inputBuffer.getChannelData(0);
  sendToSTT(pcmData);
};
destination.stream.connect(processor);
```

## 🗣️ Transcription System

### Dual STT Architecture

```typescript
interface STTEngine {
  initialize(): Promise<void>;
  start(): void;
  process(audioData: Float32Array): Promise<void>;
  stop(): Promise<Transcript>;
}

class CloudSTTEngine implements STTEngine {
  private ws: WebSocket;
  
  async initialize() {
    this.ws = new WebSocket('wss://api.lemonchat.com/stt/stream');
  }
  
  async process(audioData: Float32Array) {
    const pcm16 = convertToPCM16(audioData);
    this.ws.send(pcm16);
  }
}

class LocalSTTEngine implements STTEngine {
  private whisper: WhisperWorker;
  
  async initialize() {
    this.whisper = new Worker('whisper-worker.js');
    await this.whisper.loadModel('whisper-tiny');
  }
  
  async process(audioData: Float32Array) {
    this.whisper.postMessage({ type: 'audio', data: audioData });
  }
}
```

### Auto-Selection Logic

```typescript
async function selectSTTEngine(): Promise<STTEngine> {
  // Check user preference
  const preference = await getSettings('stt.preference');
  if (preference === 'cloud') return new CloudSTTEngine();
  if (preference === 'local') return new LocalSTTEngine();
  
  // Auto-detect based on capabilities
  const benchmark = await runSTTBenchmark();
  
  if (benchmark.realtimeFactor < 1.2 && benchmark.hasGPU) {
    console.log('Using local STT (hardware capable)');
    return new LocalSTTEngine();
  }
  
  console.log('Using cloud STT (hardware limited)');
  return new CloudSTTEngine();
}

async function runSTTBenchmark(): Promise<BenchmarkResult> {
  const testAudio = generateTestAudio(10); // 10 seconds
  const start = performance.now();
  
  const whisper = new LocalSTTEngine();
  await whisper.initialize();
  await whisper.process(testAudio);
  
  const duration = performance.now() - start;
  const realtimeFactor = duration / 10000;
  
  return {
    realtimeFactor,
    hasGPU: await detectGPU(),
  };
}
```

## 📤 Upload & Sync System

### Transcript Data Model

```typescript
interface TranscriptUpload {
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
    segments: TranscriptSegment[];
    fullText: string;
  };
  diagnostics?: {
    avgLatencyMs?: number;
    wordErrorRateEst?: number;
  };
}

interface TranscriptSegment {
  t0: number;
  t1: number;
  speaker?: 'user' | 'other' | 'unknown';
  text: string;
  confidence?: number;
}
```

### Offline Queue System

```typescript
// SQLite-based queue
import Database from 'better-sqlite3';

class OfflineQueue {
  private db: Database.Database;
  
  constructor() {
    this.db = new Database('queue.db');
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS queue (
        id TEXT PRIMARY KEY,
        data JSON NOT NULL,
        createdAt INTEGER NOT NULL,
        attempts INTEGER DEFAULT 0,
        lastError TEXT
      )
    `);
  }
  
  async enqueue(transcript: TranscriptUpload): Promise<void> {
    const id = crypto.randomUUID();
    this.db.prepare(`
      INSERT INTO queue (id, data, createdAt)
      VALUES (?, ?, ?)
    `).run(id, JSON.stringify(transcript), Date.now());
    
    // Try immediate upload
    await this.processQueue();
  }
  
  async processQueue(): Promise<void> {
    const pending = this.db.prepare(`
      SELECT * FROM queue
      WHERE attempts < 5
      ORDER BY createdAt ASC
      LIMIT 10
    `).all();
    
    for (const item of pending) {
      try {
        await uploadToLemonChat(JSON.parse(item.data));
        this.db.prepare('DELETE FROM queue WHERE id = ?').run(item.id);
      } catch (error) {
        this.db.prepare(`
          UPDATE queue
          SET attempts = attempts + 1,
              lastError = ?
          WHERE id = ?
        `).run(error.message, item.id);
      }
    }
  }
}
```

### Idempotency Handling

```typescript
async function uploadToLemonChat(transcript: TranscriptUpload) {
  const idempotencyKey = `meeting-${transcript.meetingId}-${transcript.startedAt}`;
  
  const response = await fetch('https://api.lemonchat.com/api/meetings/ingest', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${await getAccessToken()}`,
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify(transcript),
  });
  
  if (!response.ok) {
    throw new Error(`Upload failed: ${response.statusText}`);
  }
  
  return response.json();
}
```

## 🔐 Authentication & Security

### OAuth/PKCE Flow

```typescript
import pkceChallenge from 'pkce-challenge';

async function startOAuthFlow() {
  // Generate PKCE challenge
  const { code_verifier, code_challenge } = await pkceChallenge();
  
  // Save verifier for later
  await storage.set('pkce_verifier', code_verifier);
  
  // Build auth URL
  const params = new URLSearchParams({
    client_id: 'lemonchat-capture-helper',
    response_type: 'code',
    redirect_uri: 'lemonchat://oauth/callback',
    scope: 'meetings:write device:register',
    code_challenge,
    code_challenge_method: 'S256',
  });
  
  // Open browser
  shell.openExternal(`https://app.lemonchat.com/oauth/authorize?${params}`);
  
  // Listen for callback
  const code = await waitForCallback();
  
  // Exchange code for tokens
  const tokens = await exchangeCodeForTokens(code, code_verifier);
  
  // Store securely
  await saveTokens(tokens);
}

async function saveTokens(tokens: TokenResponse) {
  // Store refresh token in OS keychain
  await keytar.setPassword('LemonChat', 'refreshToken', tokens.refresh_token);
  
  // Store access token in memory (short-lived)
  tokenCache.set('access_token', tokens.access_token);
  tokenCache.set('expires_at', Date.now() + tokens.expires_in * 1000);
}
```

## 📊 Performance Considerations

### Audio Buffer Management
- Use 4096-sample buffers for processing (256ms at 16kHz)
- Maintain 2-second ring buffer for late-joining STT
- Limit memory to 50MB for audio buffers

### STT Latency Targets
- Cloud streaming: <300ms P50, <500ms P95
- Local Whisper: <1s for 10s segments
- Live captions: Update every 200ms

### CPU/Memory Targets
- Idle: <2% CPU, <100MB RAM
- Active capture: <10% CPU, <300MB RAM
- Local STT: <30% CPU, <500MB RAM

## 🚀 Deployment & Updates

### Auto-Update Flow
```typescript
import { autoUpdater } from 'electron-updater';

autoUpdater.setFeedURL({
  provider: 'github',
  owner: 'jakerains',
  repo: 'lemonchat-capture-helper',
});

autoUpdater.on('update-available', () => {
  // Notify user in UI
  sendToRenderer('update-available');
});

autoUpdater.on('update-downloaded', () => {
  // Prompt user to restart
  sendToRenderer('update-ready');
});

// Check on startup and every 4 hours
autoUpdater.checkForUpdatesAndNotify();
setInterval(() => autoUpdater.checkForUpdates(), 4 * 60 * 60 * 1000);
```

### Build & Distribution
- Code signing for macOS (Developer ID)
- Windows: Authenticode signing
- Auto-update via GitHub Releases
- Staged rollout (10% → 50% → 100%)

## 🔍 Monitoring & Diagnostics

### Telemetry Data
```typescript
interface DiagnosticEvent {
  type: 'capture.started' | 'capture.stopped' | 'stt.error' | 'upload.success';
  timestamp: number;
  deviceId: string;
  metadata: Record<string, any>;
}

// Send to LemonChat analytics
async function sendDiagnostic(event: DiagnosticEvent) {
  await fetch('https://api.lemonchat.com/api/diagnostics', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` },
    body: JSON.stringify(event),
  });
}
```

### Error Tracking
- Sentry integration for crash reporting
- Local error logs (last 7 days)
- User-initiated diagnostic export

---

This architecture balances simplicity for MVP with extensibility for future features. The dual STT approach ensures we can ship cloud-first but support privacy-conscious users with local processing.

