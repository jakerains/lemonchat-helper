# 🚀 LemonChat Capture Helper - Setup Guide

**Quick start guide to get the Capture Helper running on your machine.**

---

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

### Required
- **Node.js 20+** (with npm)
  ```bash
  node --version  # Should be v20.x.x or higher
  ```

- **pnpm** (Package manager)
  ```bash
  npm install -g pnpm
  ```

- **Git**
  ```bash
  git --version
  ```

### Platform-Specific

#### macOS
- **Xcode Command Line Tools**
  ```bash
  xcode-select --install
  ```

- **BlackHole** (for system audio capture)
  ```bash
  brew install blackhole-2ch
  ```

#### Windows
- **Build Tools**
  ```bash
  npm install -g windows-build-tools
  ```

#### Linux
- **Build Essentials**
  ```bash
  sudo apt-get install build-essential
  ```

- **PulseAudio** or **PipeWire**
  ```bash
  # Ubuntu/Debian
  sudo apt-get install pulseaudio pavucontrol
  
  # Fedora
  sudo dnf install pulseaudio pavucontrol
  ```

---

## 🛠️ Installation

### 1. Clone the Repository

```bash
# Clone the repo
git clone https://github.com/jakerains/lemonchat-capture-helper.git
cd lemonchat-capture-helper
```

### 2. Install Dependencies

```bash
# Install all dependencies
pnpm install
```

**Expected output:**
```
 WARN  Issues with peer dependencies found
.
└─┬ electron 31.0.0
  └─┬ @electron/remote 2.1.2
    └── ✕ unmet peer electron@"^13.0.0 || ^14.0.0 || ^15.0.0 || ^16.0.0 || ^17.0.0 || ^18.0.0 || ^19.0.0 || ^20.0.0 || ^21.0.0 || ^22.0.0 || ^23.0.0 || ^24.0.0 || ^25.0.0": found 31.0.0

✓ 523 packages installed [12s]
```

> **Note:** The peer dependency warning is expected and can be ignored.

### 3. Configure Environment

```bash
# Copy the example environment file
cp .env.example .env

# Edit with your settings
nano .env  # or use your preferred editor
```

**Required settings:**
```bash
LEMONCHAT_API_URL=https://app.lemonchat.com
LEMONCHAT_CLIENT_ID=lemonchat-capture-helper
LEMONCHAT_CLIENT_SECRET=your-secret-here
```

> **Note:** Contact the LemonChat team for client credentials.

---

## ▶️ Running the Application

### Development Mode

```bash
# Start the development server (with hot reload)
pnpm dev
```

**What happens:**
1. Main process compiles (TypeScript → JavaScript)
2. Renderer dev server starts (Vite on port 3001)
3. Electron window opens automatically
4. Changes trigger automatic reload

**Expected terminal output:**
```
> lemonchat-capture-helper@0.1.0 dev
> concurrently "npm run dev:main" "npm run dev:renderer"

[0] Starting compilation in watch mode...
[1] VITE v5.3.3  ready in 234 ms
[1] ➜  Local:   http://localhost:3001/
[0] File change detected. Starting incremental compilation...
[0] Found 0 errors. Watching for file changes.
```

### Production Build

```bash
# Build the application
pnpm build

# Run the built version
pnpm start
```

### Package for Distribution

```bash
# Package for your current platform
pnpm package

# Or package for specific platforms
pnpm package:mac      # macOS
pnpm package:win      # Windows
pnpm package:linux    # Linux
```

**Output location:** `release/`

---

## 🎙️ Platform-Specific Audio Setup

### macOS

#### 1. Install BlackHole

```bash
brew install blackhole-2ch
```

#### 2. Configure Audio MIDI Setup

1. Open **Audio MIDI Setup** (Applications → Utilities)
2. Click **+** → Create **Multi-Output Device**
3. Check:
   - ✅ Your speakers/headphones
   - ✅ BlackHole 2ch
4. Click **+** → Create **Aggregate Device**
5. Check:
   - ✅ Your microphone
   - ✅ BlackHole 2ch

#### 3. Set System Output

1. Go to **System Settings** → **Sound**
2. Set **Output** to **Multi-Output Device**

#### 4. Grant Permissions

When you first run the app, macOS will prompt:
- ✅ Allow **Microphone** access
- ✅ Allow **Screen Recording** (needed for getDisplayMedia)

**If you miss the prompts:**
1. Go to **System Settings** → **Privacy & Security**
2. Navigate to **Microphone** and **Screen Recording**
3. Enable for **LemonChat Capture Helper**

---

### Windows

#### 1. Enable WASAPI Loopback (Built-in)

Windows has native system audio capture - no additional setup needed! 🎉

#### 2. Grant Microphone Permission

1. Open **Settings** → **Privacy & Security** → **Microphone**
2. Enable for **Desktop apps**

#### 3. Test Audio

1. Open **Sound Settings**
2. Test your **Microphone**
3. Play audio to test system capture

---

### Linux (Ubuntu/Debian)

#### 1. Install PulseAudio

```bash
sudo apt-get update
sudo apt-get install pulseaudio pavucontrol
```

#### 2. Load Loopback Module

```bash
# Temporary (until reboot)
pactl load-module module-loopback latency_msec=1

# Permanent (survives reboot)
echo "load-module module-loopback latency_msec=1" >> ~/.config/pulse/default.pa
```

#### 3. Configure Devices

```bash
# Open PulseAudio Volume Control
pavucontrol
```

1. Go to **Recording** tab
2. Select **Monitor of [Your Audio Device]** for system audio
3. Select your **Microphone** for mic input

#### 4. List Available Sources

```bash
pactl list sources short
```

Use the monitor device in the Capture Helper.

---

## 🧪 Testing the Setup

### 1. Verify Installation

```bash
# Check TypeScript compilation
pnpm type-check

# Lint code
pnpm lint
```

**Expected:** No errors

### 2. Test Development Build

```bash
pnpm dev
```

**Expected:** Electron window opens with login screen

### 3. Test OAuth Flow

1. Click **"Sign in with LemonChat"**
2. Browser opens to LemonChat authorization page
3. Approve the app
4. Returns to Capture Helper (logged in)

### 4. Test Audio Capture

1. Select **Microphone** device
2. Select **System Audio** device
3. Click **"Start Capture"**
4. Speak into mic or play audio
5. See VU meter move

---

## 🔧 Troubleshooting

### Issue: "Cannot find module 'keytar'"

**Solution:**
```bash
# Rebuild native modules
pnpm rebuild

# Or install keytar separately
pnpm add keytar
```

### Issue: macOS - "System audio not capturing"

**Checklist:**
- [ ] BlackHole installed?
- [ ] Multi-Output Device created?
- [ ] System output set to Multi-Output?
- [ ] Screen Recording permission granted?

**Solution:**
```bash
# Reinstall BlackHole
brew reinstall blackhole-2ch

# Restart audio services
sudo killall coreaudiod
```

### Issue: Windows - "Microphone permission denied"

**Solution:**
1. Open **Settings** → **Privacy** → **Microphone**
2. Enable **Let desktop apps access your microphone**
3. Restart the app

### Issue: Linux - "PulseAudio module not found"

**Solution:**
```bash
# Ensure PulseAudio is running
systemctl --user status pulseaudio

# Start if not running
systemctl --user start pulseaudio

# Load loopback module
pactl load-module module-loopback
```

### Issue: "OAuth callback not working"

**Checklist:**
- [ ] `.env` file configured?
- [ ] Correct `LEMONCHAT_API_URL`?
- [ ] Valid `LEMONCHAT_CLIENT_ID`?
- [ ] App registered with redirect URI `lemonchat://oauth/callback`?

**Solution:**
Check the browser console and Electron console for errors.

### Issue: "Vite dev server not starting"

**Solution:**
```bash
# Kill any processes using port 3001
lsof -ti:3001 | xargs kill -9

# Restart dev server
pnpm dev
```

---

## 📊 Verify Everything Works

### Checklist

- [ ] Dependencies installed (`pnpm install` succeeds)
- [ ] Environment configured (`.env` file created)
- [ ] Development mode runs (`pnpm dev` opens app)
- [ ] Login screen appears
- [ ] OAuth flow completes
- [ ] Capture screen loads
- [ ] Audio devices listed
- [ ] Microphone permission granted
- [ ] System audio configured (platform-specific)
- [ ] VU meter responds to audio
- [ ] No console errors

---

## 🎓 Next Steps

Once setup is complete:

1. **Read the architecture:**
   ```bash
   cat ARCHITECTURE.md
   ```

2. **Review the implementation plan:**
   ```bash
   cat IMPLEMENTATION_PLAN.md
   ```

3. **Check the API spec:**
   ```bash
   cat API.md
   ```

4. **Start contributing:**
   ```bash
   cat CONTRIBUTING.md
   ```

---

## 📞 Getting Help

### Resources
- **Documentation:** `README.md`, `ARCHITECTURE.md`
- **Issues:** [GitHub Issues](https://github.com/jakerains/lemonchat-capture-helper/issues)
- **Discussions:** [GitHub Discussions](https://github.com/jakerains/lemonchat-capture-helper/discussions)

### Community
- **Discord:** [LemonChat Community](https://discord.gg/lemonchat)
- **Email:** support@lemonchat.com

---

## ✅ You're All Set!

If you've completed all the steps above, you're ready to start developing! 🎉

**Quick reference:**
```bash
pnpm dev          # Start development
pnpm build        # Build for production
pnpm package      # Create distributable
pnpm lint         # Lint code
pnpm type-check   # Validate TypeScript
```

---

**Happy coding!** 🍋🚀

