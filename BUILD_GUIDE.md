# LemonChat Capture Helper - Build & Test Guide

## 🚀 Quick Start (Local Testing)

For local testing, you don't need to create a full package. Just build and run:

```bash
# 1. Install dependencies
npm install

# 2. Build main and renderer processes
npm run build

# 3. Run the app
npm start
```

The app will launch in development mode with full functionality.

---

## 📦 Production Builds

### macOS

```bash
# Build for macOS (creates .dmg and .app in release/ folder)
npm run package:mac

# If you encounter network timeouts, try:
export ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/
npm run package:mac
```

Output: `release/LemonChat Capture Helper-0.1.0-arm64.dmg`

### Windows

```bash
# From macOS (requires Wine)
brew install wine
npm run package:win
```

Output: `release/LemonChat Capture Helper Setup 0.1.0.exe`

### Linux

```bash
npm run package:linux
```

Output: `release/LemonChat Capture Helper-0.1.0.AppImage`

---

## 🛠️ Development Workflow

### Development Mode (Recommended for Testing)

```bash
# Terminal 1: Watch and rebuild main process
npm run dev:main

# Terminal 2: Watch and rebuild renderer process  
npm run dev:renderer

# Terminal 3: Run Electron (restart after main process changes)
npm start
```

### Hot Reload Setup

For the best developer experience, use `electron-reloader`:

```bash
npm install --save-dev electron-reloader
```

Then modify `src/main/main.ts` to include:

```typescript
if (process.env.NODE_ENV === 'development') {
  require('electron-reloader')(module);
}
```

---

## ✅ Pre-Build Checklist

Before creating production builds:

- [ ] Update version in `package.json`
- [ ] Test OAuth flow with LemonChat backend
- [ ] Test audio capture on target platform
- [ ] Configure Deepgram API key in Settings
- [ ] Test meeting upload and AI processing
- [ ] Verify auto-updater configuration
- [ ] Test system tray functionality
- [ ] Complete onboarding flow
- [ ] Check all error states
- [ ] Review console for warnings

---

## 🧪 Testing the Build

### Functional Tests

1. **Authentication**
   - Sign in with LemonChat
   - Verify token storage in keychain
   - Test sign out and re-authentication

2. **Audio Capture**
   - Select microphone device
   - Start/stop capture
   - Verify volume meter works
   - Test system audio capture (with virtual device)

3. **Transcription**
   - Configure Deepgram API key
   - Start capture and speak
   - Verify live captions appear
   - Check speaker diarization (with multiple people)

4. **Upload & Processing**
   - Complete a meeting capture
   - Verify upload to LemonChat
   - Check AI-generated notes (summary, decisions, action items)
   - View in LemonChat web UI

5. **Settings**
   - Change STT provider
   - Update API keys
   - Toggle caption position
   - Enable/disable system audio
   - Test auto-start option

6. **System Tray**
   - Minimize to tray
   - Use tray menu to start/stop
   - Open settings from tray
   - Quit from tray

7. **Onboarding**
   - Delete app data and restart
   - Complete onboarding flow
   - Verify first-run experience

### Platform-Specific Tests

**macOS:**
- Test with BlackHole 2ch for system audio
- Verify microphone permissions
- Check Gatekeeper signing (if notarized)

**Windows:**
- Test with Stereo Mix or VB-Audio Cable
- Verify installer works correctly
- Test auto-updater

**Linux:**
- Test with PulseAudio loopback
- Verify AppImage permissions
- Test on different distros (Ubuntu, Fedora)

---

## 🔧 Troubleshooting

### Build Fails with Network Timeout

```bash
# Use a mirror for Electron downloads
export ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/
npm run package:mac
```

### Native Dependencies Fail to Build

```bash
# Rebuild native modules for Electron
npm install --save-dev @electron/rebuild
npx electron-rebuild
```

### Code Signing Issues (macOS)

For local testing, signing isn't required. For distribution:

```bash
# Sign the app
export CSC_LINK=/path/to/certificate.p12
export CSC_KEY_PASSWORD=your_password
npm run package:mac
```

### Keytar/Keychain Access Denied

On macOS, grant Keychain Access in System Preferences > Security & Privacy.

---

## 📝 Build Configuration

The build is configured in `package.json`:

```json
{
  "build": {
    "appId": "com.lemonchat.capture-helper",
    "productName": "LemonChat Capture Helper",
    "directories": {
      "output": "release"
    },
    "files": [
      "dist/**/*",
      "package.json"
    ],
    "mac": {
      "category": "public.app-category.productivity",
      "hardenedRuntime": true,
      "gatekeeperAssess": false,
      "entitlements": "build/entitlements.mac.plist",
      "entitlementsInherit": "build/entitlements.mac.plist"
    }
  }
}
```

---

## 🚀 Distribution

### Auto-Updater Setup

1. Create GitHub releases with built artifacts
2. Configure `publish` in `package.json`:

```json
{
  "build": {
    "publish": {
      "provider": "github",
      "owner": "jakerains",
      "repo": "lemonchat-capture-helper"
    }
  }
}
```

3. Set `GH_TOKEN` environment variable for uploads

### Notarization (macOS)

Required for macOS 10.15+ distribution:

```bash
export APPLEID=your@email.com
export APPLEIDPASS=app-specific-password
npm run package:mac
```

---

## 📊 Build Artifacts

After successful build:

```
release/
├── LemonChat Capture Helper-0.1.0-arm64.dmg      # macOS installer
├── LemonChat Capture Helper-0.1.0-arm64-mac.zip  # macOS zip
├── LemonChat Capture Helper.app/                 # macOS app bundle
├── latest-mac.yml                                 # Update metadata
└── builder-debug.yml                              # Build logs
```

---

## 🎯 Next Steps

1. **For Local Testing**: Run `npm run build && npm start`
2. **For Production**: Fix network and run `npm run package:mac`
3. **For Distribution**: Set up code signing and notarization
4. **For Updates**: Configure GitHub releases integration

---

**Happy Building!** 🍋

