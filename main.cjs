const { app, BrowserWindow, ipcMain, screen } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().bounds;

  mainWindow = new BrowserWindow({
    width,
    height,
    x: 0,
    y: 0,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    alwaysOnTop: false,
    skipTaskbar: false,
    focusable: true,
    icon: path.join(__dirname, 'public', 'icon.png'),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));

  let lastIgnoreState = true;
  let ignoreDebounceTimer = null;

  ipcMain.on('set-ignore-mouse', (_, ignore) => {
    if (!mainWindow || ignore === lastIgnoreState) return;
    // Debounce: aynı çerçeve içinde birden fazla çağrı gelirse sadece sonuncusu uygulanır
    clearTimeout(ignoreDebounceTimer);
    ignoreDebounceTimer = setTimeout(() => {
      if (!mainWindow) return;
      lastIgnoreState = ignore;
      if (ignore) {
        mainWindow.setIgnoreMouseEvents(true, { forward: true });
      } else {
        mainWindow.setIgnoreMouseEvents(false);
      }
    }, 16);  // ~1 frame (16ms) bekle, DWM'in önceki composit'i bitirmesine izin ver
  });

  ipcMain.on('focus-window', () => {
    if (mainWindow) mainWindow.focus();
  });

  ipcMain.on('set-always-on-top', (_, pin) => {
    if (!mainWindow) return;
    if (pin) {
      mainWindow.setAlwaysOnTop(true, 'screen-saver');
    } else {
      mainWindow.setAlwaysOnTop(false);
    }
  });

  ipcMain.on('close-app', () => {
    if (!mainWindow) return;
    mainWindow.close();
  });

  ipcMain.on('minimize-to-taskbar', () => {
    if (!mainWindow) return;
    mainWindow.minimize();
  });

  ipcMain.on('flash-frame', () => {
    if (mainWindow && !mainWindow.isFocused()) mainWindow.flashFrame(true);
  });

  mainWindow.on('focus', () => {
    if (mainWindow) mainWindow.flashFrame(false);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Windows'ta şeffaf pencerenin arkasındaki video ve oyunların donmasını engelleyen Chromium optimizasyonları
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
// GPU vsync'i devre dışı bırak — Chromium'un frame buffer'ını DWM swap chain'ine bağlamasını engeller
app.commandLine.appendSwitch('disable-gpu-vsync');
// Pencere animasyonlarını kapat — DWM recomposition tetiklemesini azaltır
app.commandLine.appendSwitch('wm-window-animations-disabled');
// Sıfır-kopya GPU yolunu etkinleştir — CPU↔GPU transferlerini minimize eder
app.commandLine.appendSwitch('enable-zero-copy');
// Şeffaf pencere için donanım overlay'ini etkinleştir
app.commandLine.appendSwitch('enable-features', 'DirectComposition');

app.whenReady().then(() => {
  setTimeout(createWindow, 80);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
