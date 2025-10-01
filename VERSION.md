# LemonChat Capture Helper - Version History

## Version 0.2.0 (Current)
**Release Date:** October 1, 2025

### Features
- ✅ Complete onboarding wizard (9 steps)
  - Welcome screen
  - Permissions (microphone + screen recording)
  - Local storage location selector
  - Offline model download (Whisper, Parakeet)
  - Virtual audio driver detection/installation
  - Multi-Output device setup (macOS)
  - Audio device testing with VU meters
  - OAuth authentication
  - Completion screen

- ✅ Settings panel with tabs
  - General: Storage location, auto-launch
  - Audio & Transcription: Default mic, offline model
  - Setup & Onboarding: Rerun wizard, permission checklist

- ✅ Local audio storage
  - Opus compression at 32kbps
  - Configurable storage location
  - Recordings library with playback
  - Re-transcription support

- ✅ Offline transcription
  - Whisper models (tiny, base, small, medium)
  - NVIDIA Parakeet TDT 0.6B V3
  - Moonshine Tiny
  - Model download and management

- ✅ Branding & UI
  - LemonChat color palette and theme
  - Shadcn UI components
  - Dark mode support
  - Consistent styling across all screens

- ✅ Platform support
  - macOS: Homebrew driver installation, Multi-Output setup
  - Windows: VB-Audio Cable support
  - Linux: PulseAudio monitor

### Technical
- OAuth with PKCE for LemonChat authentication
- IPC handlers for onboarding, storage, and settings
- State persistence across sessions
- Platform-specific audio capture strategies

---

## Version 0.1.0
**Release Date:** Initial development

### Features
- Basic Electron app structure
- Audio capture foundation
- OAuth authentication skeleton
- Initial UI components

---

## How to Update Version

Use the npm version scripts (same as LemonChat main project):

```bash
# Show current version info
npm run version

# Bump patch version (0.2.0 → 0.2.1)
npm run version:patch

# Bump minor version (0.2.0 → 0.3.0)
npm run version:minor

# Bump major version (0.2.0 → 1.0.0)
npm run version:major
```

This will automatically:
- Update `package.json`
- Update all UI components showing version numbers
- Stage changes in git
- Create a version commit
- Create a git tag
- Provide next steps for building and pushing

### Version Numbering

We follow semantic versioning (MAJOR.MINOR.PATCH):

- **MAJOR** (1.0.0): Breaking changes or complete rewrites
- **MINOR** (0.2.0): New features, non-breaking changes
- **PATCH** (0.2.1): Bug fixes, minor improvements

### When to Bump

- **PATCH**: Bug fixes, typos, small UI tweaks
- **MINOR**: New features, new onboarding steps, new settings
- **MAJOR**: Complete redesigns, architecture changes, breaking API changes

