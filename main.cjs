const { app, BrowserWindow, ipcMain, screen, nativeImage, safeStorage } = require('electron');
const fs = require('fs');
const path = require('path');

let mainWindow;

/*
 * ——— Overlay mimarisi ———
 * Pencere tüm ekranı kaplar ama Windows'a sadece Chiclet öğelerinin olduğu
 * dikdörtgenler "pencere" olarak bildirilir (setShape → SetWindowRgn).
 *
 *  - Şekil dışındaki her piksel işletim sistemi seviyesinde arkadaki uygulamaya
 *    aittir: tıklamalar doğrudan arkaya gider, imleç takibi / IPC / polling yok.
 *  - Tarayıcılar ve oyunlar pencereyi tam ekran bir örtü olarak görmez, bu yüzden
 *    arkadaki video / oyun "kapatıldı" sanılıp durdurulmaz (donma sorunu).
 *
 * Odak: Pencere varsayılan olarak etkinleşmez (WS_EX_NOACTIVATE). Butonlara
 * tıklamak oyunu/arka pencereyi öne/arkaya atmaz. Sadece bir yazı alanına
 * tıklanınca klavye odağı alınır; başka bir uygulamaya tıklanınca bırakılır.
 */

const DEV_URL = process.argv.includes('--dev') ? 'http://localhost:3000' : null;

let isPassive = null;
let taskbarTimer = null;
function setPassiveFocus(passive) {
  if (!mainWindow || mainWindow.isDestroyed() || isPassive === passive) return;
  isPassive = passive;
  mainWindow.setFocusable(!passive);
  // Windows'ta setFocusable(false) görev çubuğu simgesini de gizler — geri getir.
  // (Aynı anda çağrılınca kabuk yok sayıyor; kısa bir gecikme gerekiyor.)
  clearTimeout(taskbarTimer);
  taskbarTimer = setTimeout(() => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.setSkipTaskbar(false);
  }, 150);
}

function createWindow() {
  const display = screen.getPrimaryDisplay();
  let { x, y, width, height } = display.bounds;

  mainWindow = new BrowserWindow({
    x, y, width, height,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,
    movable: false,
    alwaysOnTop: false,
    skipTaskbar: false,
    show: false,
    icon: path.join(__dirname, 'public', 'icon.png'),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      backgroundThrottling: false
    }
  });

  // Başlangıçta görünmez/tıklanamaz küçük bir bölge; renderer ilk ölçümü gönderince güncellenir.
  mainWindow.setShape([{ x: 0, y: 0, width: 1, height: 1 }]);

  if (DEV_URL) mainWindow.loadURL(DEV_URL);
  else mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.showInactive();
    setPassiveFocus(true);
  });

  // ——— Etkileşim bölgesi ———
  let lastShapeKey = '';
  ipcMain.on('set-shape', (_, rects) => {
    if (!mainWindow || mainWindow.isDestroyed() || !Array.isArray(rects)) return;
    let shape = rects
      .map(r => ({
        x: Math.max(0, Math.floor(r.x)),
        y: Math.max(0, Math.floor(r.y)),
        width: Math.max(1, Math.ceil(r.w)),
        height: Math.max(1, Math.ceil(r.h))
      }))
      .filter(r => r.x < width && r.y < height);
    // Boş liste Electron'da "tam dikdörtgen" demek — onun yerine 1px'lik bölge kullan.
    if (shape.length === 0) shape = [{ x: 0, y: 0, width: 1, height: 1 }];
    const key = JSON.stringify(shape);
    if (key === lastShapeKey) return;
    lastShapeKey = key;
    mainWindow.setShape(shape);
  });

  // Oyun tam ekrana geçerken çözünürlüğü değiştirebilir → pencereyi yeni ekrana uydur
  const onDisplayChange = () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    ({ x, y, width, height } = screen.getPrimaryDisplay().bounds);
    mainWindow.setBounds({ x, y, width, height });
  };
  screen.on('display-metrics-changed', onDisplayChange);
  screen.on('display-removed', onDisplayChange);
  mainWindow.once('closed', () => {
    screen.off('display-metrics-changed', onDisplayChange);
    screen.off('display-removed', onDisplayChange);
  });

  // ——— Odak yönetimi ———
  ipcMain.on('request-focus', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    setPassiveFocus(false);
    mainWindow.focus();
  });
  // Not: blur() Windows'ta pencereyi z-sırasının en altına atar, bu yüzden odak
  // bilinçli olarak bırakılmaz; kullanıcı başka bir uygulamaya tıklayınca kendiliğinden gider.
  mainWindow.on('blur', () => setPassiveFocus(true));
  mainWindow.on('focus', () => { if (mainWindow) mainWindow.flashFrame(false); });

  // ——— Diğer IPC handler'ları ———
  ipcMain.on('set-always-on-top', (_, pin) => {
    if (!mainWindow) return;
    if (pin) mainWindow.setAlwaysOnTop(true, 'screen-saver');
    else mainWindow.setAlwaysOnTop(false);
  });

  ipcMain.on('close-app', () => { if (mainWindow) mainWindow.close(); });
  ipcMain.on('minimize-to-taskbar', () => { if (mainWindow) mainWindow.minimize(); });

  ipcMain.on('flash-frame', () => {
    if (mainWindow && !mainWindow.isFocused()) mainWindow.flashFrame(true);
  });

  // Görev çubuğu simgesinde okunmamış mesaj rozeti (renderer'da çizilen PNG dataURL)
  ipcMain.on('set-unread-badge', (_, payload) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (!payload || !payload.count) {
      mainWindow.setOverlayIcon(null, '');
      return;
    }
    const img = nativeImage.createFromDataURL(payload.dataUrl);
    mainWindow.setOverlayIcon(img, `${payload.count} okunmamış mesaj`);
  });

  mainWindow.on('closed', () => {
    ipcMain.removeAllListeners();
    mainWindow = null;
  });
}

// Windows'ta şeffaf pencerenin arkasındaki uygulamaların etkilenmemesi için
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('wm-window-animations-disabled');
// NOT: 'disable-gpu-vsync' kaldırıldı — vsync kapalıyken Chiclet sınırsız FPS'te
// çizim yapıp GPU'yu oyun/video ile paylaşırken takılmalara yol açıyordu.

// ——— @ai anahtarı ———
// Kişinin kendi Groq anahtarı, Windows hesabına bağlı şifrelemeyle bu bilgisayarda durur.
const aiKeyFile = () => path.join(app.getPath('userData'), 'ai-key.bin');
ipcMain.handle('ai-key-load', () => {
  try { return safeStorage.decryptString(fs.readFileSync(aiKeyFile())); } catch (_) {}
  if (app.isPackaged) return '';
  // Geliştirirken .env'deki anahtar da olur; dağıtılan sürüme girmez
  try { return fs.readFileSync(path.join(__dirname, '.env'), 'utf8').match(/GROQ_API_KEY=["']?(gsk_\w+)/)?.[1] || ''; } catch (_) { return ''; }
});
ipcMain.handle('ai-key-save', (_, key) => {
  if (!key) { fs.rmSync(aiKeyFile(), { force: true }); return true; }
  if (!safeStorage.isEncryptionAvailable()) return false; // şifrelenemiyorsa diske yazma, bu oturumluk kalsın
  fs.writeFileSync(aiKeyFile(), safeStorage.encryptString(String(key)));
  return true;
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
