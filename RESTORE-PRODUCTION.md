# 🚧 RESTORE TO PRODUCTION BUILD

## ⚠️ IMPORTANT: This is a TEMPORARY localhost:3000 build

The current build is **hardcoded to localhost:3000** for local testing.

## To Restore Production Build

Open `src/main/main.ts` and replace the `initializeManagers()` function with:

```typescript
async function initializeManagers(): Promise<void> {
  // Use localhost for development, production URL otherwise
  // Check for explicit dev mode environment variable first
  const isDevMode = process.env.LEMONCHAT_DEV_MODE === 'true' || 
                    process.env.NODE_ENV === 'development' || 
                    !app.isPackaged;
  const defaultAuthUrl = isDevMode ? 'http://localhost:3000' : 'https://lemonch.at';
  
  console.log('LemonChat Capture Helper initialization:', {
    isPackaged: app.isPackaged,
    devMode: isDevMode,
    authUrl: process.env.LEMONCHAT_API_URL || defaultAuthUrl,
  });
  
  oAuthManager = new OAuthManager({
    clientId: process.env.LEMONCHAT_CLIENT_ID || 'lemonchat-capture-helper',
    authUrl: process.env.LEMONCHAT_API_URL || defaultAuthUrl,
    redirectUri: 'lemonchat://oauth/callback',
```

Then rebuild:
```bash
npm run build && npm run package:mac
```

## Quick Restore Command

```bash
# Save this for later - restores production code
git diff src/main/main.ts
git checkout src/main/main.ts
npm run build && npm run package:mac
```

## Current State

- **Current URL**: `http://localhost:3000` (hardcoded)
- **Build Type**: Development/Testing
- **Console Log**: Shows "🚧 DEV BUILD" message
- **Ready for**: Local testing with LemonChat running on port 3000

## Testing

1. Make sure LemonChat backend is running:
   ```bash
   cd /Users/jakerains/Projects/PJ-Vercel-LemonChat
   pnpm dev
   ```

2. Open the app:
   ```bash
   open "release/mac-arm64/LemonChat Capture Helper.app"
   ```

3. Check Console.app for the log:
   ```
   🚧 DEV BUILD - LemonChat Capture Helper initialization
   ```


