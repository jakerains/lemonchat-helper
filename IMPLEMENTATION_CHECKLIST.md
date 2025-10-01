# ✅ Implementation Checklist

**Quick reference for tracking progress on both sides**

---

## 🔐 LemonChat Backend - OAuth & Auth

**Location:** `/Users/jakerains/Projects/PJ-Vercel-LemonChat`

### Database Schema
- [ ] Create `oauth_clients` table
- [ ] Create `oauth_authorization_codes` table
- [ ] Create `oauth_tokens` table
- [ ] Run migration with Neon MCP

### API Endpoints
- [ ] `GET /oauth/authorize` - Authorization page
- [ ] `POST /oauth/token` - Token exchange
- [ ] `POST /oauth/revoke` - Token revocation
- [ ] Create `lib/auth/oauth-middleware.ts` - Token verification

### Initial Setup
- [ ] Register capture-helper OAuth client in database
- [ ] Set client ID & secret in environment
- [ ] Test OAuth flow in browser

---

## 📱 LemonChat Backend - Device Management

### Database Schema
- [ ] Create `capture_devices` table
- [ ] Run migration

### API Endpoints
- [ ] `POST /api/devices/register` - Register device
- [ ] `GET /api/devices` - List devices
- [ ] `DELETE /api/devices/{id}` - Revoke device

---

## 🎙️ LemonChat Backend - Meeting Ingestion

### Database Schema
- [ ] Create `captured_meetings` table
- [ ] Run migration

### API Endpoints
- [ ] `POST /api/meetings/ingest` - Upload transcript
- [ ] `POST /api/meetings/get-upload-url` - Signed upload URL
- [ ] `GET /api/meetings/{id}` - Get meeting notes

### Processing
- [ ] Create `lib/services/brevity-pipeline.ts`
- [ ] Integrate GPT-5-mini for notes generation
- [ ] Background processing queue

---

## 🖥️ LemonChat Frontend - UI

### Meeting Notes Page
- [ ] Create `app/(dashboard)/meetings/page.tsx`
- [ ] Create `components/meetings/meetings-list.tsx`
- [ ] Add navigation link to meetings
- [ ] Style meeting cards

### Device Management
- [ ] Create devices management page
- [ ] Show active devices
- [ ] Revoke device functionality

---

## 🎙️ Electron App - Audio Capture

**Location:** `/Users/jakerains/Projects/lemonchat-helper`

### Core Services
- [ ] Create `src/renderer/services/audio-capture.ts`
- [ ] Implement Web Audio API capture
- [ ] Handle mic + system audio separately
- [ ] VU meter calculation

### UI Updates
- [ ] Update `CaptureScreen.tsx` with audio service
- [ ] Real audio device enumeration
- [ ] Working VU meter display
- [ ] Live audio level feedback

---

## 🗣️ Electron App - Transcription

### STT Service
- [ ] Create `src/renderer/services/stt-service.ts`
- [ ] Cloud STT integration (via LemonChat proxy)
- [ ] WebSocket streaming
- [ ] Handle partial & final transcripts

### LemonChat STT Proxy
- [ ] Create `app/api/stt/stream/route.ts`
- [ ] WebSocket upgrade
- [ ] Proxy to Deepgram/AssemblyAI
- [ ] Handle audio streaming

### UI Updates
- [ ] Live captions component
- [ ] Display partial transcripts
- [ ] Show final segments
- [ ] Transcript history

---

## 📤 Electron App - Upload & Sync

### Upload Service
- [ ] Create `src/renderer/services/upload-service.ts`
- [ ] SQLite queue database
- [ ] Retry logic (max 5 attempts)
- [ ] Idempotency handling
- [ ] Background queue processing

### Integration
- [ ] Connect upload service to capture flow
- [ ] Upload on capture stop
- [ ] Show upload status in UI
- [ ] Handle errors gracefully

---

## 🔗 Integration Points

### OAuth Flow Test
- [ ] Electron app → Start OAuth
- [ ] Browser → LemonChat authorize
- [ ] Callback → Electron app
- [ ] Token exchange successful
- [ ] Token stored in keychain

### Device Registration Test
- [ ] App registers device on first run
- [ ] Device appears in LemonChat UI
- [ ] Device info updates correctly

### Capture → Upload → Notes Flow
- [ ] Start capture in Electron
- [ ] Audio captured (verify VU meter)
- [ ] Transcription works (verify captions)
- [ ] Stop capture
- [ ] Upload to LemonChat (verify in logs)
- [ ] Notes generated (verify in UI)
- [ ] Notes appear in meetings page

### Offline Mode Test
- [ ] Disconnect network
- [ ] Capture meeting
- [ ] Verify queued in SQLite
- [ ] Reconnect network
- [ ] Verify auto-upload
- [ ] Verify notes appear

---

## 🧪 Testing Checkpoints

### Week 1 Checkpoint
- [ ] OAuth flow works end-to-end
- [ ] Device registration works
- [ ] Transcript can be uploaded manually (curl/Postman)

### Week 2 Checkpoint
- [ ] Audio capture works in Electron
- [ ] VU meter shows live levels
- [ ] STT proxy receives audio
- [ ] Upload service can queue & retry

### Week 3 Checkpoint
- [ ] End-to-end capture → notes works
- [ ] Brevity pipeline generates good notes
- [ ] UI displays notes correctly
- [ ] Offline mode works

### Week 4 Checkpoint
- [ ] All platforms tested (Mac, Windows)
- [ ] Error scenarios handled
- [ ] Documentation complete
- [ ] Ready for beta release

---

## 📦 Deployment Checklist

### LemonChat
- [ ] Database migrations run in production
- [ ] Environment variables configured
- [ ] OAuth client registered
- [ ] API endpoints live
- [ ] Monitoring/logging set up

### Electron App
- [ ] macOS build signed
- [ ] Windows build signed
- [ ] Auto-update configured
- [ ] Release notes written
- [ ] Download page created

---

## 🎯 MVP Complete When...

- [ ] User downloads Electron app
- [ ] User signs in with LemonChat account
- [ ] User starts capture
- [ ] User sees live captions
- [ ] User stops capture
- [ ] User opens LemonChat
- [ ] User sees meeting notes with:
  - ✅ Summary
  - ✅ Decisions
  - ✅ Action items
  - ✅ Next steps

---

## 🚀 Next Steps After MVP

- [ ] Local STT (Whisper integration)
- [ ] Better diarization
- [ ] Global hotkeys
- [ ] Settings panel
- [ ] Analytics dashboard
- [ ] Mobile companion app
- [ ] Browser extension

---

**Progress:** 0% → 100% 🎉

Track your progress by checking off items as you complete them!

