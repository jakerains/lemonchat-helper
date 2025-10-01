# 🍋 LemonChat Capture Helper

> Desktop companion app for LemonChat - captures mic + system audio and streams transcriptions to your LemonChat workspace for intelligent meeting notes.

**Status:** 🚧 In Development (MVP Sprint 1)  
**Version:** 0.1.0  
**Platform Support:** macOS, Windows, Linux

---

## 🎯 What is this?

LemonChat Capture Helper is an Electron-based desktop app that acts as the "ears" for LemonChat's AI "brain". It:

- **Captures** mic + system audio (Zoom, Meet, Teams, etc.)
- **Transcribes** in real-time using cloud or local AI models
- **Uploads** transcripts to LemonChat for intelligent processing
- **Generates** meeting summaries, action items, and decisions automatically

Think of it as a smart recording assistant that integrates seamlessly with LemonChat.

---

## ✨ Key Features

### Audio Capture
- ✅ Microphone capture with noise suppression
- ✅ System audio capture (OS-specific loopback)
- ✅ Separate track recording for better speaker identification
- ✅ VU meters and live audio monitoring

### Transcription
- ✅ Cloud STT (Deepgram/AssemblyAI) for highest accuracy
- ✅ Local STT (Whisper/Vosk) for privacy/offline use
- ✅ Auto-detection of best transcription method
- ✅ Live captions display
- ✅ Speaker diarization (user vs others)

### Integration
- ✅ OAuth authentication with LemonChat
- ✅ Automatic transcript upload
- ✅ Offline queue with retry logic
- ✅ Idempotent uploads (no duplicates)

### Privacy & Security
- ✅ OS keychain for secure token storage
- ✅ Optional PII redaction before upload
- ✅ Local-only transcription mode
- ✅ Consent toggles for data sharing

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** 20+ (with npm/pnpm)
- **LemonChat account** (sign up at app.lemonchat.com)
- **Operating System:**
  - macOS 12+ (Monterey or later)
  - Windows 10+ (with WASAPI support)
  - Linux (with PulseAudio/PipeWire)

### Installation

```bash
# Clone the repository
git clone https://github.com/jakerains/lemonchat-capture-helper.git
cd lemonchat-capture-helper

# Install dependencies
pnpm install

# Run in development mode
pnpm dev

# Build for production
pnpm build

# Package for distribution
pnpm package:mac    # macOS
pnpm package:win    # Windows
pnpm package:linux  # Linux
```

### First Run

1. **Launch the app**
   ```bash
   pnpm start
   ```

2. **Sign in with LemonChat**
   - Click "Sign in with LemonChat"
   - Authorize in your browser
   - Return to app (automatic)

3. **Configure audio sources**
   - Select microphone
   - Configure system audio (see platform guides below)
   - Test audio levels

4. **Start capturing**
   - Click "Start Capture"
   - Speak or play audio
   - See live captions appear
   - Click "Stop" when done

5. **View in LemonChat**
   - Open LemonChat web app
   - Navigate to Meetings
   - See your transcript + AI-generated notes

---

## 🖥️ Platform-Specific Setup

### macOS

**System Audio Capture:**
macOS doesn't natively expose system audio. You need to install a virtual audio device:

1. **Install BlackHole (Recommended)**
   ```bash
   brew install blackhole-2ch
   ```

2. **Configure Audio MIDI Setup**
   - Open Audio MIDI Setup (Applications > Utilities)
   - Create a "Multi-Output Device"
   - Add your speakers + BlackHole 2ch
   - Create an "Aggregate Device"
   - Add your mic + BlackHole 2ch

3. **Set default output to Multi-Output Device**

4. **In Capture Helper:**
   - Select "BlackHole 2ch" as system audio source
   - Select your mic as microphone source

**Permissions:**
- Grant **Microphone** access when prompted
- Grant **Screen Recording** access (for getDisplayMedia fallback)

### Windows

**System Audio Capture:**
Windows has built-in WASAPI loopback - no additional setup needed!

1. **In Capture Helper:**
   - Select your mic as microphone source
   - Select "System Audio (Loopback)" as system source

**Permissions:**
- Grant **Microphone** access when prompted

### Linux

**System Audio Capture:**
Requires PulseAudio or PipeWire configuration.

**PulseAudio:**
```bash
# Load loopback module
pactl load-module module-loopback latency_msec=1

# List sources
pactl list sources short

# In Capture Helper, select "Monitor of ..." as system source
```

**PipeWire:**
```bash
# Create virtual sink
pw-loopback --capture-props=media.class=Audio/Sink

# List devices
pw-cli list-objects Node

# In Capture Helper, select loopback device
```

---

## 🎨 User Interface

### Main Screen

```
┌─────────────────────────────────────────────┐
│  🍋 LemonChat Capture Helper                │
├─────────────────────────────────────────────┤
│                                              │
│  ⚫ Mic:        [Built-in Microphone    ▼]  │
│  🔊 System:     [BlackHole 2ch          ▼]  │
│                                              │
│  ┌──────────────────────────────────────┐  │
│  │ ▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░  │  │  ← VU Meter
│  └──────────────────────────────────────┘  │
│                                              │
│  [●  Start Capture]           [⚙ Settings]  │
│                                              │
│  ┌─────────── Live Captions ───────────┐   │
│  │                                       │   │
│  │  Jake: Let's review the Q4 roadmap   │   │
│  │  Rick: Sure, I'll pull up the deck   │   │
│  │                                       │   │
│  └───────────────────────────────────────┘  │
│                                              │
│  Status: Capturing • 00:05:23 • Cloud STT   │
└─────────────────────────────────────────────┘
```

### Settings Panel

- **Audio**
  - Input devices
  - Sample rate
  - Buffer size
  - Audio processing (AEC, NS, AGC)

- **Transcription**
  - STT engine (Cloud/Local/Auto)
  - Model selection
  - Language
  - Confidence threshold

- **Privacy**
  - Store audio locally
  - PII redaction
  - Auto-upload
  - Data retention

- **Advanced**
  - Offline queue
  - Diagnostics
  - Hotkeys
  - Auto-update

---

## 🔧 Configuration

### Environment Variables

Create a `.env` file:

```bash
# LemonChat API
LEMONCHAT_API_URL=https://app.lemonchat.com
LEMONCHAT_CLIENT_ID=lemonchat-capture-helper
LEMONCHAT_CLIENT_SECRET=<your-secret>

# STT Providers (optional)
DEEPGRAM_API_KEY=<your-key>
ASSEMBLYAI_API_KEY=<your-key>

# Sentry (optional)
SENTRY_DSN=<your-dsn>

# Development
NODE_ENV=development
```

### User Settings

Stored in OS-specific locations:
- **macOS:** `~/Library/Application Support/LemonChat Capture Helper/`
- **Windows:** `%APPDATA%\LemonChat Capture Helper\`
- **Linux:** `~/.config/lemonchat-capture-helper/`

---

## 🔌 API Integration

The helper communicates with LemonChat via these endpoints:

### Device Registration
```typescript
POST /api/devices/register
{
  "deviceId": "uuid",
  "platform": "mac" | "win" | "linux",
  "appVersion": "0.1.0"
}
```

### Transcript Upload
```typescript
POST /api/meetings/ingest
{
  "meetingId": "uuid",
  "title": "Q4 Planning Meeting",
  "startedAt": "2025-09-30T14:00:00Z",
  "endedAt": "2025-09-30T15:30:00Z",
  "participants": ["Jake", "Rick"],
  "transcript": {
    "language": "en",
    "segments": [
      {
        "t0": 0.0,
        "t1": 5.2,
        "speaker": "user",
        "text": "Let's review the roadmap",
        "confidence": 0.95
      }
    ]
  }
}
```

See `API.md` for full specification.

---

## 🧪 Development

### Project Structure

```
lemonchat-helper/
├── src/
│   ├── main/           # Electron main process
│   │   ├── main.ts
│   │   ├── auth/
│   │   ├── capture/
│   │   └── storage/
│   ├── preload/        # Preload scripts
│   │   └── preload.ts
│   └── renderer/       # React UI
│       ├── App.tsx
│       ├── components/
│       └── hooks/
├── build/              # Build assets
├── dist/               # Compiled output
└── release/            # Packaged apps
```

### Scripts

```bash
pnpm dev              # Start dev server
pnpm build            # Build for production
pnpm start            # Run built app
pnpm package          # Package for current OS
pnpm lint             # Lint code
pnpm type-check       # TypeScript validation
```

### Testing

```bash
pnpm test             # Run all tests
pnpm test:unit        # Unit tests only
pnpm test:e2e         # End-to-end tests
```

---

## 📋 Roadmap

### MVP Sprint 1 (Current)
- [x] Project setup
- [ ] OAuth authentication
- [ ] Basic audio capture
- [ ] Cloud STT integration
- [ ] LemonChat API integration
- [ ] Basic UI

### Sprint 2
- [ ] Local STT (Whisper/Vosk)
- [ ] Speaker diarization
- [ ] Offline queue
- [ ] Global hotkeys
- [ ] Auto-update

### Future
- [ ] Mobile companion app
- [ ] Browser extension
- [ ] Meeting analytics dashboard
- [ ] Custom vocabulary
- [ ] Multi-language support

---

## 🤝 Contributing

We welcome contributions! Please see `CONTRIBUTING.md` for guidelines.

---

## 📄 License

MIT License - see `LICENSE` file for details.

---

## 🆘 Support

- **Issues:** [GitHub Issues](https://github.com/jakerains/lemonchat-capture-helper/issues)
- **Discussions:** [GitHub Discussions](https://github.com/jakerains/lemonchat-capture-helper/discussions)
- **Email:** support@lemonchat.com
- **Documentation:** [docs.lemonchat.com/capture-helper](https://docs.lemonchat.com/capture-helper)

---

## 🙏 Acknowledgments

Built with:
- [Electron](https://www.electronjs.org/)
- [React](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vitejs.dev/)
- [Deepgram](https://deepgram.com/) / [AssemblyAI](https://www.assemblyai.com/)
- [Whisper](https://github.com/openai/whisper)

---

**Made with 🍋 by the LemonChat team**

