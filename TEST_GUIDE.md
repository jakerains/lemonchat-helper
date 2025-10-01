# LemonChat Capture Helper - Testing Guide

**Date:** October 1, 2025  
**Version:** 0.1.0  
**Status:** Ready for Testing

---

## 🧪 **Quick Test Checklist**

### **Pre-Test Setup**
- [ ] LemonChat backend running (`pnpm dev` in PJ-Vercel-LemonChat)
- [ ] Database migrations applied
- [ ] OAuth client registered in database
- [ ] Electron app dependencies installed (`npm install` in lemonchat-helper)

### **Test 1: OAuth Authentication** ⏱️ 5 min
- [ ] Launch Electron app (`npm run dev`)
- [ ] Click "Sign in with LemonChat"
- [ ] Browser opens to authorization page
- [ ] Grant permissions
- [ ] App receives auth code and exchanges for tokens
- [ ] Tokens stored in OS keychain
- [ ] App shows capture screen

### **Test 2: Audio Device Selection** ⏱️ 2 min
- [ ] Microphone dropdown shows available devices
- [ ] Select preferred microphone
- [ ] System audio setup guide displays correct platform instructions

### **Test 3: Audio Capture** ⏱️ 3 min
- [ ] Click "Start Capture"
- [ ] VU meter shows audio levels when speaking
- [ ] Volume level updates in real-time
- [ ] Duration timer increments

### **Test 4: Live Captions** ⏱️ 3 min
- [ ] Live captions overlay appears
- [ ] Speak and verify captions appear
- [ ] Test caption positioning (top/bottom toggle)
- [ ] Test show/hide captions
- [ ] Partial transcripts show in italics
- [ ] Final transcripts appear in normal text

### **Test 5: Stop & Upload** ⏱️ 2 min
- [ ] Click "Stop Capture"
- [ ] Meeting data prepared
- [ ] Upload queued in IndexedDB
- [ ] Success message displayed
- [ ] Transcript count shown

### **Test 6: LemonChat UI** ⏱️ 3 min
- [ ] Open `http://localhost:3000/meetings/captured`
- [ ] Verify meeting appears in list
- [ ] Click to expand meeting
- [ ] Verify AI-generated notes displayed
- [ ] Check summary, decisions, action items, next steps

---

## 🔧 **Detailed Test Procedures**

### **Setup: Start LemonChat Backend**
```bash
cd /Users/jakerains/Projects/PJ-Vercel-LemonChat

# Install dependencies (first time only)
pnpm install

# Start dev server
pnpm dev
```

**Expected Output:**
```
  ▲ Next.js 15.x.x
  - Local:        http://localhost:3000
  - Ready in X.Xs
```

### **Setup: Verify OAuth Client**
```bash
# Check if OAuth client exists
curl http://localhost:3000/api/oauth/clients \
  -H "Authorization: Bearer ADMIN_TOKEN"

# If not exists, it was inserted during migration
# ID: capture-helper-001
# Redirect URI: lemonchat://oauth/callback
```

### **Test 1: OAuth Flow (Detailed)**

1. **Start Electron App:**
   ```bash
   cd /Users/jakerains/Projects/lemonchat-helper
   npm install  # First time only
   npm run dev
   ```

2. **Verify Login Screen:**
   - Window opens with "🍋 LemonChat Capture Helper" title
   - "Sign in with LemonChat" button visible
   - Clean, centered UI

3. **Click Sign In:**
   - Browser opens to: `http://localhost:3000/api/oauth/authorize?...`
   - URL includes: client_id, response_type=code, redirect_uri, code_challenge

4. **Stack Auth Login (if not logged in):**
   - Redirected to `/handler/sign-in`
   - Enter credentials
   - Sign in

5. **Grant Permissions:**
   - Authorization page shows:
     - Client name: "LemonChat Capture Helper"
     - Requested scopes: device:register, meetings:write
   - Click "Authorize"

6. **Receive Callback:**
   - Browser redirects to: `lemonchat://oauth/callback?code=...&state=...`
   - Electron app catches deep link
   - Exchanges code for tokens
   - Stores tokens in keychain

7. **Verify Success:**
   - App shows capture screen
   - No errors in console
   - Check keychain: `LemonChat Capture Helper` entry exists

**Troubleshooting:**
- **Error: "Missing required parameters"**
  - Check OAuth client ID matches in database
  - Verify redirect_uri is exactly "lemonchat://oauth/callback"

- **Error: "Invalid client"**
  - Run database query to check client exists
  - Verify client_id in code matches database

- **Error: "Token exchange failed"**
  - Check code_verifier matches code_challenge
  - Ensure authorization code hasn't expired (10min TTL)

### **Test 2: Platform-Specific Audio Setup**

#### **macOS Testing**
1. **Microphone Setup:**
   - Should see actual microphone names in dropdown
   - Select your preferred mic

2. **System Audio (BlackHole):**
   - If not installed, guide shows installation instructions
   - Install: `brew install blackhole-2ch`
   - Verify in Audio MIDI Setup

3. **Verify Permissions:**
   - System Preferences > Security & Privacy > Microphone
   - LemonChat Capture Helper should be listed

#### **Windows Testing**
1. **Microphone Setup:**
   - Dropdown shows available mics
   - Select preferred device

2. **System Audio (Stereo Mix):**
   - Right-click speaker icon > Sounds
   - Recording tab > Show Disabled Devices
   - Enable "Stereo Mix"
   - Set as default if needed

3. **Alternative: VB-Audio Cable:**
   - Download from https://vb-audio.com/Cable/
   - Install as Administrator
   - Select "CABLE Output" in app

#### **Linux Testing**
1. **Microphone Setup:**
   - Should list ALSA/PulseAudio devices
   - Select from dropdown

2. **System Audio (PulseAudio):**
   - Install pavucontrol if not present
   - Run: `pactl list sources | grep -i monitor`
   - Verify monitor source exists

3. **Load Loopback Module:**
   ```bash
   pactl load-module module-loopback
   ```

### **Test 3: Audio Capture (In-Depth)**

1. **Start Capture:**
   ```
   Click "Start Capture" button
   ```

2. **Verify Audio Processing:**
   - Console shows: "Microphone captured successfully"
   - Console shows: "Audio capture started"
   - VU meter fills when speaking
   - Level percentage updates (0-100%)

3. **Test VU Meter Colors:**
   - Green: 0-50% volume
   - Orange: 50-80% volume
   - Red: 80-100% volume

4. **Test Duration Timer:**
   - Format: HH:MM:SS
   - Updates every second
   - Starts from 00:00:00

5. **Verify WebSocket Connection:**
   - Check browser console (F12 in Electron)
   - Should see: "STT WebSocket connected" (when implemented)
   - Currently: Will show connection attempt

6. **Monitor Audio Data:**
   - Open DevTools > Network > WS
   - Verify audio chunks being sent
   - Check for reconnection on error

### **Test 4: Live Captions (Comprehensive)**

1. **Verify Caption Overlay:**
   - Appears at bottom of screen by default
   - Semi-transparent black background
   - White text, clear and readable

2. **Test Partial Transcripts:**
   - Speak a sentence slowly
   - Partial caption appears in italics
   - Updates as you speak
   - Fades to final when complete

3. **Test Final Transcripts:**
   - Final segments appear in normal font
   - Stack vertically (newest at bottom)
   - Show speaker labels if available
   - Include confidence scores

4. **Test Position Control:**
   - Click "⬆️ Top" button
   - Caption moves to top of screen
   - Click "⬇️ Bottom" button
   - Caption moves back to bottom

5. **Test Show/Hide:**
   - Click "🙈 Hide Captions"
   - Overlay disappears
   - Click "👁️ Show Captions"
   - Overlay reappears

6. **Test Auto-Scroll:**
   - Let captions scroll past 10 segments
   - Should auto-scroll to newest
   - Manually scroll up
   - "↓ Jump to latest" button appears
   - Click to return to auto-scroll

### **Test 5: Meeting Upload (Detailed)**

1. **Stop Capture:**
   ```
   Click "Stop Capture" button
   ```

2. **Verify Transcript Preparation:**
   - Console shows: "Meeting queued for upload"
   - Segments array built
   - Full text concatenated
   - Participants extracted from speakers

3. **Check IndexedDB Queue:**
   - Open DevTools > Application > IndexedDB
   - Database: "LemonChatCaptureHelper"
   - Store: "uploads"
   - Verify meeting record exists
   - Status: "pending"

4. **Monitor Upload Process:**
   - Auto-upload should trigger
   - Console: "Uploading meeting: [meetingId]"
   - HTTP POST to `/api/meetings/ingest`
   - Authorization header with Bearer token
   - Idempotency-Key header

5. **Verify Upload Success:**
   - Console: "Upload successful"
   - IndexedDB status changes to "completed"
   - Success message shown in UI

6. **Test Offline Queue:**
   - Disconnect from internet
   - Stop capture
   - Meeting queued
   - Reconnect to internet
   - Auto-retry should begin
   - Upload completes

### **Test 6: LemonChat Web UI (Complete)**

1. **Navigate to Meetings:**
   ```
   Open: http://localhost:3000/meetings/captured
   ```

2. **Verify Meeting List:**
   - Meetings displayed newest first
   - Each card shows:
     - Title (auto-generated or custom)
     - Time (e.g., "5 minutes ago")
     - Duration (e.g., "3m")
     - Participant count
     - Processing status badge

3. **Test Meeting Expansion:**
   - Click meeting card
   - Expands to show full notes
   - Smooth animation

4. **Verify AI-Generated Notes:**
   - **Summary**: 2-3 sentence overview
   - **Decisions**: Bulleted list with purple icons
   - **Action Items**: Tasks with owner and deadline
   - **Next Steps**: Follow-up items with green arrows

5. **Check Processing States:**
   - **Pending**: ⏳ icon, "Waiting to process"
   - **Processing**: Spinning loader, "Generating notes..."
   - **Completed**: ✅ icon, full notes displayed
   - **Failed**: ⚠️ icon, error message

6. **Test Metadata Display:**
   - Source: "Mic + System" or just "Mic"
   - Engine: "cloud (deepgram-nova-2)" or similar
   - Segments: Count of transcript segments

---

## 🐛 **Known Issues & Workarounds**

### **Issue 1: WebSocket STT Not Implemented**
**Status:** Week 2 TODO  
**Workaround:** Transcript segments generated from simulated data  
**Fix ETA:** End of Week 2

### **Issue 2: System Audio Requires Manual Setup**
**Status:** By design (OS limitation)  
**Platforms:**
- macOS: Install BlackHole
- Windows: Enable Stereo Mix or install VB-Cable
- Linux: Configure PulseAudio monitor

**Workaround:** Detailed setup guides provided in app

### **Issue 3: Offline Upload Retry Limit**
**Status:** Max 5 retries, then fails  
**Workaround:** Manually retry failed uploads (future feature)  
**Fix ETA:** Week 3

---

## 📊 **Test Results Template**

```markdown
# Test Run: [Date]
**Tester:** [Name]
**Platform:** macOS 14 / Windows 11 / Linux (Ubuntu 22.04)
**Build:** commit [hash]

## Results

### OAuth Authentication
- [ ] PASS / [ ] FAIL
- Notes: _______________________

### Audio Capture
- [ ] PASS / [ ] FAIL
- Mic Device: _______________________
- System Audio: _______________________
- Notes: _______________________

### Live Captions
- [ ] PASS / [ ] FAIL
- Accuracy: _____% (subjective)
- Latency: _____ seconds
- Notes: _______________________

### Upload to LemonChat
- [ ] PASS / [ ] FAIL
- Upload Time: _____ seconds
- Notes: _______________________

### AI Notes Generation
- [ ] PASS / [ ] FAIL
- Summary Quality: Good / Fair / Poor
- Action Items Accuracy: Good / Fair / Poor
- Notes: _______________________

## Bugs Found
1. __________________________________________
2. __________________________________________

## Suggestions
1. __________________________________________
2. __________________________________________
```

---

## 🚀 **Performance Benchmarks**

### **Target Metrics**
- OAuth flow: < 10 seconds
- Audio capture start: < 2 seconds
- Caption latency: < 1 second (with real STT)
- Upload time: < 5 seconds for 10min meeting
- AI processing: < 30 seconds for brevity notes

### **Measurement Tools**
```javascript
// In browser console
performance.mark('start');
// ... operation ...
performance.mark('end');
performance.measure('operation', 'start', 'end');
console.log(performance.getEntriesByType('measure'));
```

---

## ✅ **Week 2 Test Goals**

- [ ] 100% OAuth authentication success rate
- [ ] All audio devices detected correctly
- [ ] VU meter shows accurate levels
- [ ] Captions render without lag (when STT implemented)
- [ ] Upload queue survives app restart
- [ ] AI notes quality > 80% accuracy
- [ ] Cross-platform testing complete (macOS, Windows, Linux)
- [ ] Zero critical bugs in core flow

---

**Happy Testing! 🎉**

Report bugs to: [GitHub Issues] or notify team in Slack

