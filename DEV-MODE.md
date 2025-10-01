# Development Mode Configuration

## Running the Packaged App with localhost:3000

The packaged app normally connects to production (`https://lemonch.at`), but you can run it in development mode to connect to your local LemonChat instance.

### Method 1: Use the Launch Script (Recommended)

```bash
./run-dev-mode.sh
```

This script:
- Sets `LEMONCHAT_DEV_MODE=true`
- Launches the packaged app from `release/`
- Connects to `http://localhost:3000`

### Method 2: Manual Launch with Environment Variable

```bash
# macOS
LEMONCHAT_DEV_MODE=true open "release/mac-arm64/LemonChat Capture Helper.app"

# Or set it in your shell first
export LEMONCHAT_DEV_MODE=true
open "release/mac-arm64/LemonChat Capture Helper.app"
```

### Method 3: Override the Auth URL

You can also explicitly set the auth URL:

```bash
LEMONCHAT_API_URL=http://localhost:3000 open "release/mac-arm64/LemonChat Capture Helper.app"
```

## How It Works

The app checks these conditions in order:

1. **`LEMONCHAT_DEV_MODE=true`** - Explicitly enables dev mode
2. **`LEMONCHAT_API_URL`** - Direct override of the auth URL
3. **`NODE_ENV=development`** - Standard Node.js dev mode
4. **`!app.isPackaged`** - Running from `npm start` (unpackaged)

If any of these are true, it connects to `http://localhost:3000`, otherwise it uses `https://lemonch.at`.

## Viewing Logs

To see the connection logs and verify which URL the app is using:

```bash
# macOS - View Console.app
# Filter by "LemonChat Capture Helper"

# Or check system logs
log stream --predicate 'process == "LemonChat Capture Helper"' --level debug
```

Look for the initialization log:
```
LemonChat Capture Helper initialization: {
  isPackaged: true,
  devMode: true,
  authUrl: 'http://localhost:3000'
}
```

## Testing the OAuth Flow

1. Start your local LemonChat backend:
   ```bash
   cd /Users/jakerains/Projects/PJ-Vercel-LemonChat
   pnpm dev
   ```

2. Launch the app in dev mode:
   ```bash
   cd /Users/jakerains/Projects/lemonchat-helper
   ./run-dev-mode.sh
   ```

3. Click "Sign in with LemonChat"
4. Browser opens to `http://localhost:3000/api/oauth/authorize`
5. Complete authorization
6. App receives callback via `lemonchat://oauth/callback`

## Switching Back to Production

Just launch the app normally (double-click) without setting environment variables:

```bash
open "release/mac-arm64/LemonChat Capture Helper.app"
```

Or from the Applications folder after installation.


