/**
 * System Tray Integration
 * 
 * Creates a system tray icon with quick actions menu.
 * Allows app to continue running in background.
 */

import { app, Tray, Menu, BrowserWindow, nativeImage } from 'electron';
import path from 'path';

let tray: Tray | null = null;

export function createSystemTray(mainWindow: BrowserWindow): Tray {
  // Create tray icon (we'll use a simple emoji for now)
  // In production, use a proper icon file
  const icon = nativeImage.createFromDataURL(
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAGmSURBVFhH7ZaxSsNQFIb/m4s4+AAO7qKDm4Ogo4OLc3kHRxcdBEEHFwcfwMVFnARBRwdxcnJwEgQHQR0E30BcXJydXVy++5/0kKS5TdIULPSDQ3pJ7knOl5NTWgAAAP8MhUIhZrPZU7lcfkqn03P8X6hWq9N8Ph/lcrlZMplcYD3FYnGG/RQKBU8mk0nC/RKJxBz6fr/fZxiGAY/HM8V+CoWCq1Ao3Ot0Oo9erxeCIAjw+/0T6GcYhr1er3sUCoUbvV7vqNVqbX0+H4RCoRH0MwzDXq/XPXK53C1BEE6r1Wr3+XyQyWRG0M8wDHu9XveIx+OX0Wj0tl6v/263QzAYHEE/wzDs9XrdIxaL3ZSKxeJtPp//7XY7BIPB'
  );
  
  tray = new Tray(icon.resize({ width: 16, height: 16 }));
  
  updateTrayMenu(mainWindow, false);
  
  // Click to show/hide window
  tray.on('click', () => {
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  return tray;
}

export function updateTrayMenu(mainWindow: BrowserWindow, isCapturing: boolean): void {
  if (!tray) return;

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '🍋 LemonChat Capture Helper',
      enabled: false,
    },
    {
      type: 'separator',
    },
    {
      label: isCapturing ? '⏹ Stop Capture' : '● Start Capture',
      click: () => {
        mainWindow.webContents.send('tray-toggle-capture');
      },
    },
    {
      label: '⚙️ Settings',
      click: () => {
        mainWindow.show();
        mainWindow.focus();
        mainWindow.webContents.send('open-settings');
      },
    },
    {
      type: 'separator',
    },
    {
      label: 'Show App',
      click: () => {
        mainWindow.show();
        mainWindow.focus();
      },
    },
    {
      label: 'Hide App',
      click: () => {
        mainWindow.hide();
      },
    },
    {
      type: 'separator',
    },
    {
      label: 'Check for Updates',
      click: () => {
        mainWindow.webContents.send('check-updates');
      },
    },
    {
      label: 'View Logs',
      click: () => {
        const logPath = app.getPath('logs');
        require('electron').shell.openPath(logPath);
      },
    },
    {
      type: 'separator',
    },
    {
      label: 'Quit',
      click: () => {
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
  tray.setToolTip(isCapturing ? 'LemonChat - Capturing' : 'LemonChat Capture Helper');
}

export function getTray(): Tray | null {
  return tray;
}

export function destroyTray(): void {
  if (tray) {
    tray.destroy();
    tray = null;
  }
}

