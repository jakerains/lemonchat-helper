#!/bin/bash

# LemonChat Capture Helper - Development Mode Launcher
# This script launches the packaged app in development mode
# to connect to localhost:3000 instead of production

echo "🍋 Launching LemonChat Capture Helper in Development Mode"
echo "   Connecting to: http://localhost:3000"
echo ""

# Set development mode environment variable
export LEMONCHAT_DEV_MODE=true

# Launch the app from the release folder
if [ -d "release/mac-arm64/LemonChat Capture Helper.app" ]; then
    open -a "release/mac-arm64/LemonChat Capture Helper.app"
    echo "✅ App launched in development mode"
    echo "   Check the app logs for connection details"
elif [ -d "release/mac/LemonChat Capture Helper.app" ]; then
    open -a "release/mac/LemonChat Capture Helper.app"
    echo "✅ App launched in development mode"
    echo "   Check the app logs for connection details"
else
    echo "❌ Packaged app not found!"
    echo "   Run 'npm run package:mac' first"
    exit 1
fi


