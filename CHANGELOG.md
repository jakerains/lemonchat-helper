# Changelog

All notable changes to the LemonChat Capture Helper will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### 🎯 Planned for v0.1.0 (MVP)
- OAuth/PKCE authentication with LemonChat
- Microphone audio capture
- System audio capture (platform-specific)
- Cloud STT integration (Deepgram/AssemblyAI)
- Basic UI (login, capture controls, live captions)
- Transcript upload to LemonChat
- Device registration
- Offline queue with retry logic

### 🔮 Planned for v0.2.0
- Local STT (Whisper tiny/base)
- Auto-detection (cloud vs local)
- Speaker diarization
- Global hotkeys
- Auto-update system
- Settings panel
- VU meters and audio visualization

### 🚀 Future Features
- Vosk integration for low-spec machines
- PII redaction
- Custom vocabulary
- Multi-language support
- Browser extension integration
- Mobile companion app

---

## [0.0.1] - 2025-09-30

### Added
- Initial project structure
- Electron + TypeScript + React setup
- Development build system
- Documentation:
  - README.md
  - ARCHITECTURE.md
  - IMPLEMENTATION_PLAN.md
  - API.md
- Core modules (auth, capture, IPC)
- Basic UI components (login, capture screens)

### Notes
This is the initial setup commit. The application is not yet functional.

---

## Release Notes Format

Each release will include:

### Added
- New features and capabilities

### Changed
- Changes to existing functionality

### Deprecated
- Features planned for removal

### Removed
- Removed features

### Fixed
- Bug fixes

### Security
- Security patches and improvements

---

[Unreleased]: https://github.com/jakerains/lemonchat-capture-helper/compare/v0.0.1...HEAD
[0.0.1]: https://github.com/jakerains/lemonchat-capture-helper/releases/tag/v0.0.1

