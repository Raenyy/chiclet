import React, { useState, useEffect } from 'react';
import LoginScreen from './components/LoginScreen.jsx';
import ChatWindow from './components/ChatWindow.jsx';
import HudEmblemWidget from './components/HudEmblemWidget.jsx';
import ThemeStudioModal from './components/ThemeStudioModal.jsx';
import { resolveTheme, getActiveThemeId, setActiveThemeId, broadcastThemeChange, subscribeToThemeChanges } from './services/ThemeService';

let ipcRenderer = null;
try { ipcRenderer = window.require('electron').ipcRenderer; } catch (_) {}

function initMousePassthrough() {
  if (!ipcRenderer) return;

  // Başlangıçta pencere tamamen click-through.
  // { forward: true } ile Electron mouse olaylarını yine pencereye gönderir
  // ama DWM'e "bu pencere tıklanamaz" der. Böylece arka plan uygulamaları etkilenmez.
  let isIgnoring = true;
  ipcRenderer.send('set-ignore-mouse', true);

  // Son bilinen durum — yalnızca değiştiğinde IPC gönderilir
  let pendingState = null;   // null = güncelleme yok, true/false = gönderilecek değer
  let rafId = null;

  const flushState = () => {
    rafId = null;
    if (pendingState === null) return;
    const wantIgnore = pendingState;
    pendingState = null;
    if (wantIgnore === isIgnoring) return;  // zaten bu durumdayız — IPC yok
    isIgnoring = wantIgnore;
    ipcRenderer.send('set-ignore-mouse', wantIgnore);
  };

  const scheduleFlush = (newIgnore) => {
    pendingState = newIgnore;
    if (rafId === null) {
      rafId = requestAnimationFrame(flushState);
    }
  };

  const checkMouse = (x, y) => {
    if (window.__isDragging) return;
    const el = document.elementFromPoint(x, y);
    const overChiclet = !!(el && el.closest('[data-chiclet]'));
    scheduleFlush(!overChiclet);
  };

  window.__startDrag = () => {
    window.__isDragging = true;
    scheduleFlush(false);  // sürükleme sırasında tıklanabilir
  };

  window.__endDrag = () => {
    window.__isDragging = false;
    setTimeout(() => {
      checkMouse(window.__lastX ?? -1, window.__lastY ?? -1);
    }, 30);
  };

  // Throttle: 150ms — DWM compositor'a nefes aldırır
  let lastCall = 0;
  const THROTTLE_MS = 150;

  window.addEventListener('mousemove', (e) => {
    const now = Date.now();
    if (now - lastCall < THROTTLE_MS) return;
    lastCall = now;
    window.__lastX = e.clientX;
    window.__lastY = e.clientY;
    checkMouse(e.clientX, e.clientY);
  }, { passive: true });
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [currentTheme, setCurrentTheme] = useState(() => resolveTheme(getActiveThemeId()));
  const [isThemeStudioOpen, setIsThemeStudioOpen] = useState(false);
  const [themeStudioInitialView, setThemeStudioInitialView] = useState('quick');
  const [isLoginMinimized, setIsLoginMinimized] = useState(false);
  const [loginEmblemPos, setLoginEmblemPos] = useState(null);

  useEffect(() => {
    initMousePassthrough();
    const handleGlobalMouseDown = (e) => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      // Sadece bir metin alanına (input/textarea) tıklandığında işletim sistemi odağını al
      // Bu sayede butonlara tıklarken veya pencereyi taşırken arka plandaki oyunlar alta atılmaz
      if (el && el.closest('input, textarea, [contenteditable="true"]')) {
        if (ipcRenderer) ipcRenderer.send('focus-window');
      }
    };
    window.addEventListener('mousedown', handleGlobalMouseDown);
    return () => window.removeEventListener('mousedown', handleGlobalMouseDown);
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToThemeChanges((newTheme) => {
      if (newTheme) {
        setCurrentTheme(newTheme);
      }
    });
    return unsubscribe;
  }, []);

  const handleSelectTheme = (theme) => {
    setCurrentTheme(theme);
    setActiveThemeId(theme.id);
    broadcastThemeChange(theme, currentUser || 'Sen');
  };

  const handleOpenThemeStudio = (view = 'quick') => {
    setThemeStudioInitialView(view);
    setIsThemeStudioOpen(true);
  };

  const handleMinimizeLogin = (pos) => {
    setLoginEmblemPos(pos);
    setIsLoginMinimized(true);
  };

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'transparent',
      pointerEvents: 'none',
      zIndex: 0
    }}>
      {currentUser ? (
        <ChatWindow
          user={currentUser}
          currentTheme={currentTheme}
          onLogout={() => setCurrentUser(null)}
          onOpenThemeStudio={() => handleOpenThemeStudio('quick')}
        />
      ) : (
        isLoginMinimized ? (
          <HudEmblemWidget
            onExpand={() => setIsLoginMinimized(false)}
            spawnPos={loginEmblemPos}
            currentTheme={currentTheme}
          />
        ) : (
          <LoginScreen
            currentTheme={currentTheme}
            onLogin={(username) => setCurrentUser(username)}
            onOpenThemeStudio={() => handleOpenThemeStudio('draw')}
            onMinimize={handleMinimizeLogin}
          />
        )
      )}

      {isThemeStudioOpen && (
        <ThemeStudioModal
          currentTheme={currentTheme}
          initialView={themeStudioInitialView}
          onSelectTheme={handleSelectTheme}
          onClose={() => setIsThemeStudioOpen(false)}
        />
      )}
    </div>
  );
}
