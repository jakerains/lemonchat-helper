# 🚀 Complete Implementation Plan - Electron + LemonChat Integration

**Created:** September 30, 2025  
**Target:** 2-Sprint MVP (4 weeks total)  
**Goal:** End-to-end audio capture → transcription → meeting notes

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Sprint 1: Core Foundation (Week 1-2)](#sprint-1-core-foundation)
3. [Sprint 2: Polish & Production (Week 3-4)](#sprint-2-polish--production)
4. [Testing Strategy](#testing-strategy)
5. [Deployment Plan](#deployment-plan)

---

## 🎯 Overview

### What We're Building

```
┌─────────────────────────────────────────────────────────────┐
│                  ELECTRON CAPTURE HELPER                     │
│                                                              │
│  User → Mic Capture ──┐                                     │
│                        ├─→ Audio Mixer → STT Engine → JSON  │
│  App → System Audio ──┘                                     │
│                                                              │
│  Features:                                                   │
│  • OAuth login with LemonChat                               │
│  • Dual audio capture (mic + system)                        │
│  • Real-time transcription (cloud or local)                 │
│  • Live captions display                                    │
│  • Offline queue with retry                                 │
│  • Device registration                                      │
└─────────────────────────────────────────────────────────────┘
                            ↓ HTTPS/WSS
┌─────────────────────────────────────────────────────────────┐
│                    LEMONCHAT (Next.js)                       │
│                                                              │
│  API Endpoints:                                              │
│  • OAuth authorization & token exchange                      │
│  • Device registration & management                          │
│  • Transcript ingestion                                      │
│  • Signed upload URLs for audio files                        │
│                                                              │
│  Processing:                                                 │
│  • Store raw transcript in Neon DB                          │
│  • Run brevity pipeline (GPT-5-mini)                        │
│  • Generate summary, decisions, action items                 │
│  • Store meeting notes                                       │
│  • Display in UI                                             │
└─────────────────────────────────────────────────────────────┘
```

### Success Criteria

**MVP Complete When:**
- ✅ User can authenticate from Electron app
- ✅ User can capture mic + system audio
- ✅ Real-time transcription appears in app
- ✅ Transcript uploads to LemonChat
- ✅ Meeting notes appear in LemonChat UI
- ✅ Offline mode works (queue + retry)
- ✅ Works on macOS and Windows

---

## 🏃 Sprint 1: Core Foundation (Week 1-2)

### Week 1: LemonChat Backend Setup

#### Day 1-2: OAuth Infrastructure

**Location:** `/Users/jakerains/Projects/PJ-Vercel-LemonChat`

##### Task 1.1: Create OAuth Client Registration
**File:** `lib/db/schema/oauth-clients.ts`

```typescript
import { pgTable, text, timestamp, boolean } from 'drizzle-orm/pg-core';

export const oauthClients = pgTable('oauth_clients', {
  id: text('id').primaryKey(),
  clientId: text('client_id').notNull().unique(),
  clientSecret: text('client_secret').notNull(), // Hashed
  name: text('name').notNull(),
  redirectUris: text('redirect_uris').array().notNull(),
  scope: text('scope').array().notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const oauthAuthorizationCodes = pgTable('oauth_authorization_codes', {
  code: text('code').primaryKey(),
  clientId: text('client_id').notNull(),
  userId: text('user_id').notNull(),
  redirectUri: text('redirect_uri').notNull(),
  scope: text('scope').array().notNull(),
  codeChallenge: text('code_challenge').notNull(),
  codeChallengeMethod: text('code_challenge_method').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const oauthTokens = pgTable('oauth_tokens', {
  id: text('id').primaryKey(),
  accessToken: text('access_token').notNull().unique(),
  refreshToken: text('refresh_token').notNull().unique(),
  clientId: text('client_id').notNull(),
  userId: text('user_id').notNull(),
  scope: text('scope').array().notNull(),
  accessTokenExpiresAt: timestamp('access_token_expires_at').notNull(),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});
```

**Migration:**
```bash
# In LemonChat project
cd /Users/jakerains/Projects/PJ-Vercel-LemonChat

# Create migration with Neon MCP
# Use: mcp_Neon_prepare_database_migration
```

##### Task 1.2: Implement OAuth Endpoints
**File:** `app/api/oauth/authorize/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { stackServerApp } from '@/stack';
import { db } from '@/lib/db';
import { oauthAuthorizationCodes } from '@/lib/db/schema';
import crypto from 'crypto';

export async function GET(request: NextRequest) {
  // Get current user (must be logged in)
  const user = await stackServerApp.getUser();
  if (!user) {
    // Redirect to Stack Auth login with return URL
    const returnTo = request.url;
    return NextResponse.redirect(
      new URL(`/handler/sign-in?returnTo=${encodeURIComponent(returnTo)}`, request.url)
    );
  }

  // Parse query params
  const params = request.nextUrl.searchParams;
  const clientId = params.get('client_id');
  const responseType = params.get('response_type');
  const redirectUri = params.get('redirect_uri');
  const scope = params.get('scope');
  const codeChallenge = params.get('code_challenge');
  const codeChallengeMethod = params.get('code_challenge_method');
  const state = params.get('state');

  // Validate required params
  if (!clientId || !responseType || !redirectUri || !codeChallenge) {
    return NextResponse.json(
      { error: 'invalid_request', error_description: 'Missing required parameters' },
      { status: 400 }
    );
  }

  // Only support authorization_code flow
  if (responseType !== 'code') {
    return NextResponse.json(
      { error: 'unsupported_response_type' },
      { status: 400 }
    );
  }

  // Verify client exists and redirect URI is valid
  const client = await db.query.oauthClients.findFirst({
    where: (clients, { eq }) => eq(clients.clientId, clientId),
  });

  if (!client) {
    return NextResponse.json(
      { error: 'invalid_client' },
      { status: 401 }
    );
  }

  if (!client.redirectUris.includes(redirectUri)) {
    return NextResponse.json(
      { error: 'invalid_redirect_uri' },
      { status: 400 }
    );
  }

  // Generate authorization code
  const code = crypto.randomBytes(32).toString('hex');
  
  // Store authorization code (expires in 10 minutes)
  await db.insert(oauthAuthorizationCodes).values({
    code,
    clientId,
    userId: user.id,
    redirectUri,
    scope: scope ? scope.split(' ') : [],
    codeChallenge: codeChallenge,
    codeChallengeMethod: codeChallengeMethod || 'S256',
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });

  // Redirect back to client with code
  const redirectUrl = new URL(redirectUri);
  redirectUrl.searchParams.set('code', code);
  if (state) {
    redirectUrl.searchParams.set('state', state);
  }

  return NextResponse.redirect(redirectUrl);
}
```

**File:** `app/api/oauth/token/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { oauthAuthorizationCodes, oauthTokens } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { grant_type, code, code_verifier, redirect_uri, client_id, refresh_token } = body;

  // Handle authorization code flow
  if (grant_type === 'authorization_code') {
    // Verify authorization code
    const authCode = await db.query.oauthAuthorizationCodes.findFirst({
      where: (codes, { eq }) => eq(codes.code, code),
    });

    if (!authCode || authCode.expiresAt < new Date()) {
      return NextResponse.json(
        { error: 'invalid_grant', error_description: 'Invalid or expired authorization code' },
        { status: 400 }
      );
    }

    // Verify PKCE challenge
    const hash = crypto.createHash('sha256');
    hash.update(code_verifier);
    const computedChallenge = hash.digest('base64url');

    if (computedChallenge !== authCode.codeChallenge) {
      return NextResponse.json(
        { error: 'invalid_grant', error_description: 'Invalid code verifier' },
        { status: 400 }
      );
    }

    // Generate tokens
    const accessToken = crypto.randomBytes(32).toString('hex');
    const newRefreshToken = crypto.randomBytes(32).toString('hex');

    // Store tokens
    await db.insert(oauthTokens).values({
      id: crypto.randomUUID(),
      accessToken,
      refreshToken: newRefreshToken,
      clientId: authCode.clientId,
      userId: authCode.userId,
      scope: authCode.scope,
      accessTokenExpiresAt: new Date(Date.now() + 1 * 60 * 60 * 1000), // 1 hour
      refreshTokenExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    });

    // Delete used authorization code
    await db.delete(oauthAuthorizationCodes).where(eq(oauthAuthorizationCodes.code, code));

    return NextResponse.json({
      access_token: accessToken,
      refresh_token: newRefreshToken,
      token_type: 'Bearer',
      expires_in: 3600,
    });
  }

  // Handle refresh token flow
  if (grant_type === 'refresh_token') {
    const tokenRecord = await db.query.oauthTokens.findFirst({
      where: (tokens, { eq }) => eq(tokens.refreshToken, refresh_token),
    });

    if (!tokenRecord || tokenRecord.refreshTokenExpiresAt < new Date()) {
      return NextResponse.json(
        { error: 'invalid_grant', error_description: 'Invalid or expired refresh token' },
        { status: 400 }
      );
    }

    // Generate new access token (optionally rotate refresh token)
    const newAccessToken = crypto.randomBytes(32).toString('hex');
    const newRefreshToken = crypto.randomBytes(32).toString('hex');

    // Update tokens
    await db
      .update(oauthTokens)
      .set({
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        accessTokenExpiresAt: new Date(Date.now() + 1 * 60 * 60 * 1000),
        refreshTokenExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      })
      .where(eq(oauthTokens.id, tokenRecord.id));

    return NextResponse.json({
      access_token: newAccessToken,
      refresh_token: newRefreshToken,
      token_type: 'Bearer',
      expires_in: 3600,
    });
  }

  return NextResponse.json(
    { error: 'unsupported_grant_type' },
    { status: 400 }
  );
}
```

**File:** `app/api/oauth/revoke/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { oauthTokens } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { token } = body;

  // Delete token (works for both access and refresh tokens)
  await db.delete(oauthTokens).where(
    eq(oauthTokens.refreshToken, token)
  );

  return NextResponse.json({ success: true });
}
```

##### Task 1.3: Create OAuth Middleware
**File:** `lib/auth/oauth-middleware.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function requireOAuthToken(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return NextResponse.json(
      { error: 'unauthorized', message: 'Missing or invalid authorization header' },
      { status: 401 }
    );
  }

  const token = authHeader.substring(7);

  // Verify token
  const tokenRecord = await db.query.oauthTokens.findFirst({
    where: (tokens, { eq }) => eq(tokens.accessToken, token),
  });

  if (!tokenRecord || tokenRecord.accessTokenExpiresAt < new Date()) {
    return NextResponse.json(
      { error: 'unauthorized', message: 'Invalid or expired access token' },
      { status: 401 }
    );
  }

  return {
    userId: tokenRecord.userId,
    clientId: tokenRecord.clientId,
    scope: tokenRecord.scope,
  };
}
```

---

#### Day 3-4: Device Management

##### Task 1.4: Create Devices Schema
**File:** `lib/db/schema/devices.ts`

```typescript
import { pgTable, text, timestamp } from 'drizzle-orm/pg-core';

export const captureDevices = pgTable('capture_devices', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  deviceId: text('device_id').notNull().unique(), // UUID from client
  platform: text('platform').notNull(), // 'mac' | 'win' | 'linux'
  appVersion: text('app_version').notNull(),
  deviceName: text('device_name'),
  publicKey: text('public_key'), // For future E2E encryption
  lastSeenAt: timestamp('last_seen_at').notNull().defaultNow(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
```

##### Task 1.5: Device Registration Endpoint
**File:** `app/api/devices/register/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { requireOAuthToken } from '@/lib/auth/oauth-middleware';
import { db } from '@/lib/db';
import { captureDevices } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  // Verify OAuth token
  const auth = await requireOAuthToken(request);
  if (auth instanceof NextResponse) return auth;

  const body = await request.json();
  const { deviceId, platform, appVersion, deviceName, publicKey } = body;

  // Validate required fields
  if (!deviceId || !platform || !appVersion) {
    return NextResponse.json(
      { error: 'invalid_request', message: 'Missing required fields' },
      { status: 400 }
    );
  }

  // Check if device already registered
  const existing = await db.query.captureDevices.findFirst({
    where: (devices, { eq }) => eq(devices.deviceId, deviceId),
  });

  if (existing) {
    // Update existing device
    await db
      .update(captureDevices)
      .set({
        platform,
        appVersion,
        deviceName,
        publicKey,
        lastSeenAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(captureDevices.deviceId, deviceId));

    return NextResponse.json({
      success: true,
      device: existing,
      message: 'Device updated',
    });
  }

  // Create new device
  const device = {
    id: crypto.randomUUID(),
    userId: auth.userId,
    deviceId,
    platform,
    appVersion,
    deviceName: deviceName || `${platform} device`,
    publicKey,
    lastSeenAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  await db.insert(captureDevices).values(device);

  return NextResponse.json({
    success: true,
    device,
  });
}
```

**File:** `app/api/devices/route.ts` (List devices)

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { requireOAuthToken } from '@/lib/auth/oauth-middleware';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  const auth = await requireOAuthToken(request);
  if (auth instanceof NextResponse) return auth;

  const devices = await db.query.captureDevices.findMany({
    where: (devices, { eq }) => eq(devices.userId, auth.userId),
    orderBy: (devices, { desc }) => [desc(devices.lastSeenAt)],
  });

  return NextResponse.json({ devices });
}
```

---

#### Day 5: Meeting Ingestion Schema

##### Task 1.6: Create Meetings Schema
**File:** `lib/db/schema/meetings.ts`

```typescript
import { pgTable, text, timestamp, jsonb, integer } from 'drizzle-orm/pg-core';

export const capturedMeetings = pgTable('captured_meetings', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  deviceId: text('device_id').notNull(),
  meetingId: text('meeting_id').notNull().unique(), // From client
  title: text('title'),
  startedAt: timestamp('started_at').notNull(),
  endedAt: timestamp('ended_at'),
  duration: integer('duration'), // Seconds
  participants: text('participants').array(),
  
  // Source info
  source: jsonb('source').$type<{
    mic: boolean;
    system: boolean;
    os: string;
  }>().notNull(),
  
  // Engine info
  engine: jsonb('engine').$type<{
    type: 'cloud' | 'whisper' | 'vosk';
    model?: string;
  }>().notNull(),
  
  // Transcript data
  transcript: jsonb('transcript').$type<{
    language: string;
    segments: Array<{
      t0: number;
      t1: number;
      speaker?: string;
      text: string;
      confidence?: number;
    }>;
    fullText: string;
  }>().notNull(),
  
  // Diagnostics
  diagnostics: jsonb('diagnostics').$type<{
    avgLatencyMs?: number;
    wordErrorRateEst?: number;
    captureQuality?: string;
  }>(),
  
  // Audio storage (optional)
  audioUrl: text('audio_url'),
  
  // Processing status
  processingStatus: text('processing_status').notNull().default('pending'), // 'pending' | 'processing' | 'completed' | 'failed'
  
  // Generated notes (brevity output)
  notes: jsonb('notes').$type<{
    summary: string;
    decisions: string[];
    actionItems: Array<{
      task: string;
      owner?: string;
      deadline?: string;
    }>;
    nextSteps: string[];
  }>(),
  
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
```

##### Task 1.7: Meeting Ingestion Endpoint
**File:** `app/api/meetings/ingest/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { requireOAuthToken } from '@/lib/auth/oauth-middleware';
import { db } from '@/lib/db';
import { capturedMeetings } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  const auth = await requireOAuthToken(request);
  if (auth instanceof NextResponse) return auth;

  const body = await request.json();
  const {
    meetingId,
    title,
    startedAt,
    endedAt,
    participants,
    source,
    engine,
    transcript,
    diagnostics,
    audio,
  } = body;

  // Check for idempotency
  const idempotencyKey = request.headers.get('idempotency-key');
  if (idempotencyKey) {
    const existing = await db.query.capturedMeetings.findFirst({
      where: (meetings, { eq }) => eq(meetings.meetingId, meetingId),
    });

    if (existing) {
      return NextResponse.json({
        ok: true,
        noteId: existing.id,
        meeting: existing,
        message: 'Already processed (idempotent)',
      });
    }
  }

  // Calculate duration
  const duration = endedAt
    ? Math.floor((new Date(endedAt).getTime() - new Date(startedAt).getTime()) / 1000)
    : null;

  // Create meeting record
  const meeting = {
    id: crypto.randomUUID(),
    userId: auth.userId,
    deviceId: body.deviceId || 'unknown',
    meetingId,
    title: title || `Meeting ${new Date(startedAt).toLocaleString()}`,
    startedAt: new Date(startedAt),
    endedAt: endedAt ? new Date(endedAt) : null,
    duration,
    participants: participants || [],
    source,
    engine,
    transcript,
    diagnostics,
    audioUrl: audio?.uploadUrl,
    processingStatus: 'pending',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  await db.insert(capturedMeetings).values(meeting);

  // Trigger brevity processing (async)
  processMeetingNotes(meeting.id).catch(console.error);

  return NextResponse.json({
    ok: true,
    noteId: meeting.id,
    meeting: {
      id: meeting.id,
      title: meeting.title,
      startedAt: meeting.startedAt,
      endedAt: meeting.endedAt,
      duration: meeting.duration,
    },
    message: 'Processing in background',
  });
}

// Background processing function
async function processMeetingNotes(meetingId: string) {
  const meeting = await db.query.capturedMeetings.findFirst({
    where: (meetings, { eq }) => eq(meetings.id, meetingId),
  });

  if (!meeting) return;

  try {
    // Update status
    await db
      .update(capturedMeetings)
      .set({ processingStatus: 'processing' })
      .where(eq(capturedMeetings.id, meetingId));

    // TODO: Call brevity pipeline (GPT-5-mini)
    // For now, generate placeholder notes
    const notes = {
      summary: `Meeting summary for: ${meeting.title}`,
      decisions: ['Decision 1', 'Decision 2'],
      actionItems: [
        { task: 'Follow up on discussion', owner: 'TBD' },
      ],
      nextSteps: ['Review transcript', 'Schedule follow-up'],
    };

    // Update with notes
    await db
      .update(capturedMeetings)
      .set({
        notes,
        processingStatus: 'completed',
        updatedAt: new Date(),
      })
      .where(eq(capturedMeetings.id, meetingId));
  } catch (error) {
    console.error('Failed to process meeting notes:', error);
    await db
      .update(capturedMeetings)
      .set({ processingStatus: 'failed' })
      .where(eq(capturedMeetings.id, meetingId));
  }
}
```

---

### Week 2: Electron App Implementation

**Location:** `/Users/jakerains/Projects/lemonchat-helper`

#### Day 6-7: Web Audio API Implementation

##### Task 2.1: Audio Capture Service
**File:** `src/renderer/services/audio-capture.ts`

```typescript
export interface AudioCaptureOptions {
  micDeviceId?: string;
  systemAudio: boolean;
  sampleRate: number;
  onAudioData: (data: Float32Array, channel: 'mic' | 'system') => void;
  onVolumeLevel: (level: number) => void;
}

export class AudioCaptureService {
  private audioContext?: AudioContext;
  private micStream?: MediaStream;
  private systemStream?: MediaStream;
  private micAnalyser?: AnalyserNode;
  private systemAnalyser?: AnalyserNode;
  private micProcessor?: ScriptProcessorNode;
  private systemProcessor?: ScriptProcessorNode;
  private isCapturing = false;

  async start(options: AudioCaptureOptions): Promise<void> {
    if (this.isCapturing) {
      throw new Error('Already capturing');
    }

    // Create audio context
    this.audioContext = new AudioContext({
      sampleRate: options.sampleRate,
    });

    // Capture microphone
    this.micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        deviceId: options.micDeviceId ? { exact: options.micDeviceId } : undefined,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        sampleRate: options.sampleRate,
      },
    });

    // Capture system audio (if enabled)
    if (options.systemAudio) {
      this.systemStream = await navigator.mediaDevices.getDisplayMedia({
        video: false,
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        } as any,
      });
    }

    // Set up audio processing
    this.setupAudioProcessing(options);
    this.isCapturing = true;
  }

  private setupAudioProcessing(options: AudioCaptureOptions): void {
    if (!this.audioContext || !this.micStream) return;

    // Create mic source
    const micSource = this.audioContext.createMediaStreamSource(this.micStream);
    
    // Create analyser for VU meter
    this.micAnalyser = this.audioContext.createAnalyser();
    this.micAnalyser.fftSize = 2048;
    micSource.connect(this.micAnalyser);

    // Create processor for audio data
    this.micProcessor = this.audioContext.createScriptProcessor(4096, 1, 1);
    this.micAnalyser.connect(this.micProcessor);
    this.micProcessor.connect(this.audioContext.destination);

    this.micProcessor.onaudioprocess = (event) => {
      const inputData = event.inputBuffer.getChannelData(0);
      options.onAudioData(inputData, 'mic');

      // Calculate volume level for VU meter
      const sum = inputData.reduce((acc, val) => acc + Math.abs(val), 0);
      const level = sum / inputData.length;
      options.onVolumeLevel(level);
    };

    // Set up system audio (if present)
    if (this.systemStream) {
      const systemSource = this.audioContext.createMediaStreamSource(this.systemStream);
      
      this.systemAnalyser = this.audioContext.createAnalyser();
      systemSource.connect(this.systemAnalyser);

      this.systemProcessor = this.audioContext.createScriptProcessor(4096, 1, 1);
      this.systemAnalyser.connect(this.systemProcessor);
      this.systemProcessor.connect(this.audioContext.destination);

      this.systemProcessor.onaudioprocess = (event) => {
        const inputData = event.inputBuffer.getChannelData(0);
        options.onAudioData(inputData, 'system');
      };
    }
  }

  async stop(): Promise<void> {
    if (!this.isCapturing) return;

    // Stop all streams
    this.micStream?.getTracks().forEach(track => track.stop());
    this.systemStream?.getTracks().forEach(track => track.stop());

    // Disconnect processors
    this.micProcessor?.disconnect();
    this.systemProcessor?.disconnect();

    // Close audio context
    await this.audioContext?.close();

    this.isCapturing = false;
  }

  async getAudioDevices(): Promise<MediaDeviceInfo[]> {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter(device => device.kind === 'audioinput');
  }
}
```

##### Task 2.2: Update Capture Screen
**File:** `src/renderer/components/Capture/CaptureScreen.tsx`

```typescript
// Add audio capture logic
import { AudioCaptureService } from '@/renderer/services/audio-capture';
import { useState, useEffect, useRef } from 'react';

// ... in CaptureScreen component:

const audioService = useRef(new AudioCaptureService());
const [volumeLevel, setVolumeLevel] = useState(0);
const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
const [selectedMicId, setSelectedMicId] = useState<string>();

useEffect(() => {
  // Load audio devices
  loadAudioDevices();
}, []);

async function loadAudioDevices() {
  const devices = await audioService.current.getAudioDevices();
  setAudioDevices(devices);
  if (devices.length > 0) {
    setSelectedMicId(devices[0].deviceId);
  }
}

async function handleStartCapture() {
  try {
    await audioService.current.start({
      micDeviceId: selectedMicId,
      systemAudio: true,
      sampleRate: 16000,
      onAudioData: handleAudioData,
      onVolumeLevel: setVolumeLevel,
    });
    setIsCapturing(true);
  } catch (error) {
    console.error('Capture failed:', error);
    alert(`Failed to start capture: ${error.message}`);
  }
}

async function handleStopCapture() {
  await audioService.current.stop();
  setIsCapturing(false);
}

function handleAudioData(data: Float32Array, channel: 'mic' | 'system') {
  // Send to STT service
  console.log(`Audio data from ${channel}:`, data.length, 'samples');
}
```

---

#### Day 8-9: Cloud STT Integration

##### Task 2.3: STT Service
**File:** `src/renderer/services/stt-service.ts`

```typescript
export interface STTConfig {
  type: 'cloud' | 'local';
  apiKey?: string;
  onPartial?: (text: string, speaker?: string) => void;
  onFinal?: (segment: TranscriptSegment) => void;
}

export interface TranscriptSegment {
  t0: number;
  t1: number;
  speaker?: string;
  text: string;
  confidence?: number;
}

export class CloudSTTService {
  private ws?: WebSocket;
  private config: STTConfig;
  private startTime = 0;
  private buffer: Float32Array[] = [];

  constructor(config: STTConfig) {
    this.config = config;
  }

  async start(): Promise<void> {
    this.startTime = Date.now();
    
    // Connect to LemonChat STT proxy
    const token = await window.electronAPI.auth.getToken();
    this.ws = new WebSocket(
      `wss://app.lemonchat.com/api/stt/stream?token=${token.token}`
    );

    this.ws.onopen = () => {
      console.log('STT WebSocket connected');
    };

    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'partial') {
        this.config.onPartial?.(data.text, data.speaker);
      } else if (data.type === 'final') {
        this.config.onFinal?.({
          t0: data.start,
          t1: data.end,
          speaker: data.speaker,
          text: data.text,
          confidence: data.confidence,
        });
      }
    };

    this.ws.onerror = (error) => {
      console.error('STT WebSocket error:', error);
    };
  }

  processAudio(data: Float32Array, channel: 'mic' | 'system'): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }

    // Convert Float32 to Int16 PCM
    const pcm16 = new Int16Array(data.length);
    for (let i = 0; i < data.length; i++) {
      const s = Math.max(-1, Math.min(1, data[i]));
      pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }

    // Send to WebSocket
    this.ws.send(JSON.stringify({
      type: 'audio',
      channel,
      data: Array.from(pcm16),
      timestamp: Date.now() - this.startTime,
    }));
  }

  async stop(): Promise<TranscriptSegment[]> {
    if (this.ws) {
      this.ws.close();
    }
    return [];
  }
}
```

##### Task 2.4: LemonChat STT Proxy Endpoint
**File (LemonChat):** `app/api/stt/stream/route.ts`

```typescript
import { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token');
  
  // Verify token
  // ... OAuth verification

  // Upgrade to WebSocket
  const upgrade = request.headers.get('upgrade');
  if (upgrade !== 'websocket') {
    return new Response('Expected WebSocket', { status: 426 });
  }

  // TODO: Implement WebSocket upgrade and proxy to Deepgram/AssemblyAI
  // For now, return placeholder
  return new Response('WebSocket endpoint - implementation pending', {
    status: 501,
  });
}
```

---

#### Day 10: Upload & Offline Queue

##### Task 2.5: Upload Service
**File:** `src/renderer/services/upload-service.ts`

```typescript
import Database from 'better-sqlite3';

interface QueuedUpload {
  id: string;
  meetingId: string;
  data: any;
  attempts: number;
  createdAt: number;
  lastError?: string;
}

export class UploadService {
  private db: Database.Database;

  constructor() {
    this.db = new Database('queue.db');
    this.initializeDatabase();
  }

  private initializeDatabase(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS queue (
        id TEXT PRIMARY KEY,
        meetingId TEXT NOT NULL,
        data TEXT NOT NULL,
        attempts INTEGER DEFAULT 0,
        createdAt INTEGER NOT NULL,
        lastError TEXT
      )
    `);
  }

  async uploadTranscript(data: any): Promise<void> {
    const id = crypto.randomUUID();
    
    try {
      await this.doUpload(data);
    } catch (error) {
      // Queue for retry
      this.enqueue({
        id,
        meetingId: data.meetingId,
        data,
        attempts: 0,
        createdAt: Date.now(),
      });
      throw error;
    }
  }

  private async doUpload(data: any): Promise<void> {
    const token = await window.electronAPI.auth.getToken();
    
    const response = await fetch('https://app.lemonchat.com/api/meetings/ingest', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token.token}`,
        'Idempotency-Key': `meeting-${data.meetingId}-${data.startedAt}`,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`Upload failed: ${response.statusText}`);
    }
  }

  private enqueue(item: QueuedUpload): void {
    this.db.prepare(`
      INSERT INTO queue (id, meetingId, data, attempts, createdAt)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      item.id,
      item.meetingId,
      JSON.stringify(item.data),
      item.attempts,
      item.createdAt
    );
  }

  async processQueue(): Promise<void> {
    const pending = this.db.prepare(`
      SELECT * FROM queue
      WHERE attempts < 5
      ORDER BY createdAt ASC
      LIMIT 10
    `).all() as QueuedUpload[];

    for (const item of pending) {
      try {
        await this.doUpload(JSON.parse(item.data as any));
        
        // Success - remove from queue
        this.db.prepare('DELETE FROM queue WHERE id = ?').run(item.id);
      } catch (error) {
        // Failure - increment attempts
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

---

## 🏃 Sprint 2: Polish & Production (Week 3-4)

### Week 3: Integration & Testing

#### Day 11-12: Brevity Pipeline Integration

##### Task 3.1: Implement Brevity Processing
**File (LemonChat):** `lib/services/brevity-pipeline.ts`

```typescript
import { openai } from '@/lib/ai/openai';

export interface BrevityOutput {
  summary: string;
  decisions: string[];
  actionItems: Array<{
    task: string;
    owner?: string;
    deadline?: string;
  }>;
  nextSteps: string[];
}

export async function processMeetingTranscript(
  transcript: string,
  participants?: string[]
): Promise<BrevityOutput> {
  const prompt = `You are analyzing a meeting transcript. Extract the following:

1. A brief summary (2-3 sentences)
2. Key decisions made
3. Action items with owners (if mentioned)
4. Next steps

Transcript:
${transcript}

${participants ? `Participants: ${participants.join(', ')}` : ''}

Provide the output in JSON format.`;

  const response = await openai.chat.completions.create({
    model: 'gpt-5-mini',
    messages: [
      {
        role: 'system',
        content: 'You are a meeting notes assistant. Extract key information from transcripts.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
    response_format: { type: 'json_object' },
  });

  const content = response.choices[0].message.content;
  return JSON.parse(content || '{}');
}
```

Update the `processMeetingNotes` function to use this.

---

#### Day 13-14: UI for Meeting Notes

##### Task 3.2: Create Meetings Page
**File (LemonChat):** `app/(dashboard)/meetings/page.tsx`

```typescript
import { stackServerApp } from '@/stack';
import { db } from '@/lib/db';
import { MeetingsList } from '@/components/meetings/meetings-list';

export default async function MeetingsPage() {
  const user = await stackServerApp.getUser({ or: 'redirect' });

  const meetings = await db.query.capturedMeetings.findMany({
    where: (meetings, { eq }) => eq(meetings.userId, user.id),
    orderBy: (meetings, { desc }) => [desc(meetings.startedAt)],
    limit: 50,
  });

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Meeting Notes</h1>
      <MeetingsList meetings={meetings} />
    </div>
  );
}
```

**File:** `components/meetings/meetings-list.tsx`

```typescript
'use client';

import { formatDistanceToNow } from 'date-fns';

export function MeetingsList({ meetings }) {
  return (
    <div className="space-y-4">
      {meetings.map((meeting) => (
        <div
          key={meeting.id}
          className="bg-white rounded-lg shadow p-6 hover:shadow-md transition"
        >
          <div className="flex justify-between items-start mb-2">
            <h2 className="text-lg font-semibold">{meeting.title}</h2>
            <span className="text-sm text-gray-500">
              {formatDistanceToNow(meeting.startedAt, { addSuffix: true })}
            </span>
          </div>

          {meeting.notes && (
            <div className="mt-4 space-y-3">
              <div>
                <h3 className="font-medium text-sm text-gray-700">Summary</h3>
                <p className="text-sm text-gray-600">{meeting.notes.summary}</p>
              </div>

              {meeting.notes.decisions?.length > 0 && (
                <div>
                  <h3 className="font-medium text-sm text-gray-700">Decisions</h3>
                  <ul className="list-disc list-inside text-sm text-gray-600">
                    {meeting.notes.decisions.map((decision, i) => (
                      <li key={i}>{decision}</li>
                    ))}
                  </ul>
                </div>
              )}

              {meeting.notes.actionItems?.length > 0 && (
                <div>
                  <h3 className="font-medium text-sm text-gray-700">Action Items</h3>
                  <ul className="space-y-1">
                    {meeting.notes.actionItems.map((item, i) => (
                      <li key={i} className="text-sm text-gray-600">
                        • {item.task}
                        {item.owner && ` (${item.owner})`}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="mt-4 flex gap-2 text-xs text-gray-500">
            <span>Duration: {Math.floor((meeting.duration || 0) / 60)}m</span>
            <span>•</span>
            <span>Source: {meeting.source.mic && meeting.source.system ? 'Mic + System' : meeting.source.mic ? 'Mic' : 'System'}</span>
            <span>•</span>
            <span>Engine: {meeting.engine.type}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
```

---

### Week 4: Testing & Deployment

#### Day 15-16: End-to-End Testing

##### Task 4.1: Create Test Script
**File (Helper):** `tests/e2e/capture-flow.test.ts`

```typescript
// Test full flow:
// 1. OAuth login
// 2. Device registration
// 3. Audio capture
// 4. Transcription
// 5. Upload
// 6. Verify notes in LemonChat
```

##### Task 4.2: Platform Testing
- Test on macOS (with BlackHole)
- Test on Windows (WASAPI)
- Test offline queue
- Test error scenarios

---

#### Day 17-18: Documentation & Deployment

##### Task 4.3: Update Documentation
- Add screenshots to README
- Update API docs with real endpoints
- Create video demo
- Write troubleshooting guide

##### Task 4.4: Package & Release
```bash
# Build Electron app
cd /Users/jakerains/Projects/lemonchat-helper
pnpm build
pnpm package:mac
pnpm package:win

# Deploy LemonChat changes
cd /Users/jakerains/Projects/PJ-Vercel-LemonChat
git add .
git commit -m "feat: add capture helper OAuth and ingestion endpoints"
git push origin main
```

---

## 🧪 Testing Strategy

### Unit Tests
- OAuth flow logic
- Token management
- Audio processing
- Upload queue

### Integration Tests
- OAuth end-to-end
- Device registration
- Transcript upload
- Brevity pipeline

### E2E Tests
- Full capture → notes flow
- Offline mode
- Error recovery
- Cross-platform

---

## 🚀 Deployment Checklist

### LemonChat (Next.js)
- [ ] Database migrations run
- [ ] OAuth client registered
- [ ] Environment variables set
- [ ] API endpoints tested
- [ ] Brevity pipeline functional
- [ ] Meeting notes UI deployed

### Electron App
- [ ] Code signed (macOS)
- [ ] Auto-update configured
- [ ] Build tested on all platforms
- [ ] Documentation complete
- [ ] Support channels ready

---

## 📊 Progress Tracking

| Phase | Task | LemonChat | Electron | Status |
|-------|------|-----------|----------|--------|
| Sprint 1 Week 1 | OAuth | ✅ | ⏳ | Pending |
| Sprint 1 Week 1 | Devices | ✅ | ⏳ | Pending |
| Sprint 1 Week 1 | Ingestion | ✅ | ⏳ | Pending |
| Sprint 1 Week 2 | Audio Capture | N/A | ✅ | Pending |
| Sprint 1 Week 2 | STT | ✅ | ✅ | Pending |
| Sprint 1 Week 2 | Upload | ✅ | ✅ | Pending |
| Sprint 2 Week 3 | Brevity | ✅ | N/A | Pending |
| Sprint 2 Week 3 | UI | ✅ | N/A | Pending |
| Sprint 2 Week 4 | Testing | ✅ | ✅ | Pending |
| Sprint 2 Week 4 | Deploy | ✅ | ✅ | Pending |

---

**This is your complete roadmap. Let's ship it! 🍋🚀**

