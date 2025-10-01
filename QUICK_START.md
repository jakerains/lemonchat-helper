# ⚡ Quick Start - 5 Minutes to Running

**Get the LemonChat Capture Helper up and running in 5 minutes.**

---

## 📦 1. Install (2 minutes)

```bash
# Navigate to the project
cd /Users/jakerains/Projects/lemonchat-helper

# Install dependencies
pnpm install

# Create environment file
cp .env.example .env
```

---

## ⚙️ 2. Configure (1 minute)

Edit `.env`:
```bash
LEMONCHAT_API_URL=https://app.lemonchat.com
LEMONCHAT_CLIENT_ID=lemonchat-capture-helper
LEMONCHAT_CLIENT_SECRET=ask-jake-for-this
```

---

## 🚀 3. Run (1 minute)

```bash
pnpm dev
```

**Expected:** Electron window opens with login screen.

---

## 🎙️ 4. Setup Audio (1 minute)

### macOS
```bash
brew install blackhole-2ch
```
Then create Multi-Output device (see `SETUP_GUIDE.md`)

### Windows
No setup needed - WASAPI built in! ✅

### Linux
```bash
pactl load-module module-loopback latency_msec=1
```

---

## ✅ Done!

You should now see:
- 🍋 Electron window with LemonChat Capture Helper
- 🔐 Login screen ready for OAuth
- 🎙️ Audio devices detected (after login)

---

## 🆘 Issues?

**Port already in use?**
```bash
lsof -ti:3001 | xargs kill -9
pnpm dev
```

**Native module errors?**
```bash
pnpm rebuild
pnpm dev
```

**Need more help?**
→ See `SETUP_GUIDE.md` for detailed instructions
→ See `TROUBLESHOOTING.md` for common issues

---

**Next:** Read `IMPLEMENTATION_PLAN.md` to start building features!

