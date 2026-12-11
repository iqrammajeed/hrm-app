const { app, BrowserWindow, ipcMain, powerMonitor, safeStorage, Tray, Menu, nativeImage } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');
const fs = require('fs');
const { z } = require('zod');

const TOKEN_FILE = path.join(app.getPath('userData'), 'auth-token.enc');

let mainWindow = null;
let tray = null;
let isQuitting = false;

// Single instance lock
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function createTray() {
  const icon = nativeImage.createEmpty();
  tray = new Tray(icon);
  tray.setToolTip('Voctrum WorkHub');
  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: 'Show WorkHub',
        click: () => {
          if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
          }
        },
      },
      {
        label: 'Quit',
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ])
  );
  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

// IPC Handlers
ipcMain.handle('system:get-idle-time', () => {
  return powerMonitor.getSystemIdleTime();
});

const tokenSchema = z.string().min(1);

ipcMain.handle('auth:save-token', (_event, rawToken) => {
  const token = tokenSchema.parse(rawToken);
  if (safeStorage.isEncryptionAvailable()) {
    const encrypted = safeStorage.encryptString(token);
    fs.writeFileSync(TOKEN_FILE, encrypted);
  }
  return true;
});

ipcMain.handle('auth:get-token', () => {
  if (!fs.existsSync(TOKEN_FILE) || !safeStorage.isEncryptionAvailable()) {
    return null;
  }
  const encrypted = fs.readFileSync(TOKEN_FILE);
  return safeStorage.decryptString(encrypted);
});

ipcMain.handle('auth:clear-token', () => {
  if (fs.existsSync(TOKEN_FILE)) {
    fs.unlinkSync(TOKEN_FILE);
  }
  return true;
});

app.whenReady().then(() => {
  createWindow();
  createTray();
  if (app.isPackaged) {
    autoUpdater.checkForUpdatesAndNotify();
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
