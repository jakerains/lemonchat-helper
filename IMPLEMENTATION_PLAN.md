# LemonChat Capture Helper - Implementation Plan

**Created:** September 30, 2025  
**Status:** Planning Phase  
**Target:** MVP Sprint 1 (2 weeks)

## 🎯 Project Overview

Build an Electron-based desktop capture helper that acts as the "ears" for LemonChat's "brain". Captures mic + system audio, performs local/streaming transcription, and POSTs results back to LemonChat for brevity processing.

## 🏗️ Architecture Overview

### Components

1. **Electron Capture Helper (Desktop)**
   - OAuth/PKCE authentication against LemonChat
   - Dual-track audio capture (mic + system)
   - Dual STT pipeline (cloud streaming + local Whisper/Vosk)
   - Offline queue with retry logic
   - OS keychain integration for secure token storage

2. **LemonChat API Extensions (Next.js)**
   - Device registration endpoint
   - Transcript ingestion endpoint
   - Optional signed upload URLs for raw audio
   - Brevity pipeline integration

### Data Flow

```
User → Capture Helper → Audio Capture (Mic + System)
                     ↓
                STT Engine (Cloud/Local)
                     ↓
                Transcript JSON
                     ↓
              LemonChat API (/api/meetings/ingest)
                     ↓
              Brevity Pipeline
                     ↓
              Notes UI
```

## 📋 Sprint 1 - MVP (2 Weeks)

### Week 1: Core Infrastructure

**Day 1-2: Project Setup**
- [x] Initialize Electron + TypeScript + React project
- [x] Configure build system (Vite + electron-builder)
- [ ] Set up development environment
- [ ] Create basic window and navigation

**Day 3-4: Authentication**
- [ ] Implement OAuth/PKCE flow against LemonChat
- [ ] Integrate keytar for token storage
- [ ] Build device registration flow
- [ ] Create login UI

**Day 5: Audio Capture Foundation**
- [ ] Implement mic capture via getUserMedia
- [ ] Add system audio capture (Windows WASAPI)
- [ ] Create macOS loopback setup guide
- [ ] Build audio mixing/routing logic

### Week 2: Transcription & Integration

**Day 6-7: Cloud STT Integration**
- [ ] Build WebSocket streaming to LemonChat proxy
- [ ] Integrate with STT provider (Deepgram/AssemblyAI)
- [ ] Implement partial/final transcript handling
- [ ] Add error handling and retry logic

**Day 8-9: LemonChat API Integration**
- [ ] Create `/api/devices/register` endpoint
- [ ] Build `/api/meetings/ingest` endpoint
- [ ] Implement idempotency handling
- [ ] Add basic brevity pipeline hook

**Day 10: UI & Polish**
- [ ] Build capture UI (start/stop, VU meters)
- [ ] Add live captions display
- [ ] Implement consent toggles
- [ ] Create settings panel

## 📋 Sprint 2 - Enhanced Features (2 Weeks)

### Local STT & Diarization
- [ ] Integrate Whisper (tiny/base) via WASM/WebGPU
- [ ] Add Vosk for low-spec machines
- [ ] Implement auto-detection for cloud vs local
- [ ] Add simple diarization (mic vs system channel tagging)

### Reliability & UX
- [ ] Build offline queue (SQLite/LevelDB)
- [ ] Add global hotkeys (start/stop)
- [ ] Implement auto-update (electron-updater)
- [ ] Add analytics and diagnostics

### Platform Optimization
- [ ] Improve macOS loopback experience
- [ ] Optimize Windows system audio capture
- [ ] Add Linux PipeWire/PulseAudio support
- [ ] Test cross-platform builds

## 🔑 Key Design Decisions

### Audio Capture Strategy
- **Separate tracks preferred:** Mic vs System for better diarization
- **Fallback to mix:** Single mono track for simplest MVP
- **Quality settings:** 16kHz PCM for STT, Opus for storage

### STT Strategy
- **Cloud default:** Highest accuracy, lowest friction
- **Local fallback:** Privacy/offline support
- **Auto-selection:** Benchmark on startup, choose best path

### Security & Privacy
- **Token storage:** OS keychain via keytar
- **Transport:** TLS only
- **Device registry:** Unique device_id + optional public_key
- **PII redaction:** Optional local pass before upload

## 📊 Success Metrics

### MVP Goals
- [ ] Successfully capture mic + system audio on Windows/macOS
- [ ] Authenticate with LemonChat via OAuth
- [ ] Stream transcription to cloud STT
- [ ] Upload transcript to LemonChat
- [ ] Generate basic meeting notes via brevity pipeline

### Quality Targets
- Transcription accuracy: >85% WER
- Latency: <500ms for live captions
- Reliability: 99%+ upload success (with retry)
- Performance: <5% CPU during idle capture

## 🚧 Known Challenges

1. **macOS System Audio:** Requires Screen Recording permission or loopback device
2. **Cross-platform Audio:** Different APIs per OS (WASAPI, PulseAudio, etc.)
3. **STT Quality:** Balance accuracy vs latency vs cost
4. **Offline Sync:** Handle extended offline periods gracefully
5. **Battery Impact:** Minimize power consumption during capture

## 📝 Next Steps

1. Complete project setup and dependencies
2. Build authentication flow
3. Implement basic audio capture
4. Integrate cloud STT streaming
5. Create LemonChat API endpoints
6. Build MVP UI
7. Test end-to-end flow
8. Polish and optimize

## 🔗 Related Documentation

- `ARCHITECTURE.md` - Detailed technical architecture
- `README.md` - Setup and usage guide
- `API.md` - LemonChat API specification
- `AUDIO_CAPTURE.md` - Platform-specific audio capture details
- `STT_INTEGRATION.md` - Transcription provider integration guide

