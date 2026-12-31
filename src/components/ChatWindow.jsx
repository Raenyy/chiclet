import ChicletIcon from './ChicletIcon.jsx';
import React, { useState, useRef, useCallback, useEffect } from 'react';
import HeaderBar from './HeaderBar.jsx';
import ChatView from './ChatView.jsx';
import HudEmblemWidget from './HudEmblemWidget.jsx';
import VoiceCallBar from './VoiceCallBar.jsx';
import VideoCallOverlay from './VideoCallOverlay.jsx';
import { p2pService } from '../services/P2PService';

let ipcRenderer = null;
try { ipcRenderer = window.require('electron').ipcRenderer; } catch (_) {}

const MIN_W = 220;
const MIN_H = 220;
const MAX_W = 760;
const MAX_H = 900;

// Bu genişliğin altında başlık ince bir sürükleme şeridine dönüşür (butonlar taşmasın diye)
const MINI_W = 300;
const MINI_H = 230;
const VIDEO_PANEL_W = 272;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// Görev çubuğu simgesi için okunmamış sayısı rozeti (PNG dataURL)
function drawBadge(count) {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#e11d48';
  g.beginPath(); g.arc(16, 16, 15, 0, Math.PI * 2); g.fill();
  g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
  g.fillStyle = '#fff';
  g.font = `bold ${count > 9 ? 15 : 19}px Segoe UI, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(count > 99 ? '99+' : String(count), 16, 17);
  return c.toDataURL('image/png');
}

/**
 * Tek bir boyutlandırma fonksiyonu: dir = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'
 */
function startResize(e, dir, start, setGeom, extraW = 0) {
  e.preventDefault();
  e.stopPropagation();
  window.__startDrag?.(`${dir}-resize`);
  const sx = e.clientX, sy = e.clientY;
  const { x, y, w, h } = start;

  const onMove = (ev) => {
    const dx = ev.clientX - sx, dy = ev.clientY - sy;
    let nx = x, ny = y, nw = w, nh = h;
    if (dir.includes('e')) nw = clamp(w + dx, MIN_W, Math.min(MAX_W, window.innerWidth - x - extraW));
    if (dir.includes('s')) nh = clamp(h + dy, MIN_H, Math.min(MAX_H, window.innerHeight - y));
    if (dir.includes('w')) { nw = clamp(w - dx, MIN_W, Math.min(MAX_W, x + w)); nx = x + (w - nw); }
    if (dir.includes('n')) { nh = clamp(h - dy, MIN_H, Math.min(MAX_H, y + h)); ny = y + (h - nh); }
    setGeom({ x: nx, y: ny, w: nw, h: nh });
  };
  const onUp = () => {
    window.__endDrag?.();
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
  };
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
}

const EDGE = 7;   // kenar tutamak kalınlığı
const CORNER = 16;
const RESIZE_HANDLES = [
  { dir: 'n', style: { top: 0, left: CORNER, right: CORNER, height: EDGE } },
  { dir: 's', style: { bottom: 0, left: CORNER, right: CORNER, height: EDGE } },
  { dir: 'e', style: { right: 0, top: CORNER, bottom: CORNER, width: EDGE } },
  { dir: 'w', style: { left: 0, top: CORNER, bottom: CORNER, width: EDGE } },
  { dir: 'ne', style: { top: 0, right: 0, width: CORNER, height: CORNER } },
  { dir: 'nw', style: { top: 0, left: 0, width: CORNER, height: CORNER } },
  { dir: 'se', style: { bottom: 0, right: 0, width: CORNER, height: CORNER } },
  { dir: 'sw', style: { bottom: 0, left: 0, width: CORNER, height: CORNER } },
];

function RemoteAudio({ stream, muted }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && ref.current.srcObject !== stream) {
      ref.current.srcObject = stream;
      ref.current.play().catch(() => {});
    }
  }, [stream]);
  return <audio ref={ref} autoPlay muted={muted} style={{ display: 'none' }} />;
}

export default function ChatWindow({ user, onLogout, currentTheme, onOpenThemeStudio }) {
  const [opacity, setOpacity] = useState(0.88);
  const [isPinned, setIsPinned] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const [call, setCall] = useState(p2pService.callSnapshot);
  const [isVoicePanelVisible, setIsVoicePanelVisible] = useState(true);
  const [isVideoMinimized, setIsVideoMinimized] = useState(false);
  const [isVideoDetached, setIsVideoDetached] = useState(false);

  const [geom, setGeom] = useState(() => ({
    x: Math.round(window.innerWidth / 2 - 210),
    y: Math.round(window.innerHeight / 2 - 250),
    w: 420, h: 500
  }));
  const [emblemSpawnPos, setEmblemSpawnPos] = useState(null);

  const minimizeBtnRef = useRef(null);
  const exportChatRef = useRef(null);
  const isMinimizedRef = useRef(isMinimized);
  isMinimizedRef.current = isMinimized;

  const isVoiceConnected = call.mode === 'voice';
  const isVideoCallOpen = call.mode === 'video';
  const pendingIncomingCall = call.pending[0] || null;

  const isDockedVideo = isVideoCallOpen && !isVideoMinimized && !isVideoDetached;
  const totalW = isDockedVideo ? geom.w + VIDEO_PANEL_W : geom.w;
  const isMiniMode = geom.w < MINI_W || geom.h < MINI_H;
  const isCompact = geom.w < 380;

  useEffect(() => p2pService.onCallState(setCall), []);

  useEffect(() => {
    if (ipcRenderer) ipcRenderer.send('set-always-on-top', isPinned);
  }, [isPinned]);

  // Görev çubuğu rozeti
  useEffect(() => {
    if (!ipcRenderer) return;
    ipcRenderer.send('set-unread-badge', unreadCount > 0 ? { count: unreadCount, dataUrl: drawBadge(unreadCount) } : null);
  }, [unreadCount]);

  // Pencere odak alınca okunmamışları sıfırla (simge modunda değilsek)
  useEffect(() => {
    const onFocus = () => { if (!isMinimizedRef.current) setUnreadCount(0); };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  // Aramaya girince ilgili paneli göster
  useEffect(() => {
    if (call.mode === 'voice') setIsVoicePanelVisible(true);
    if (call.mode === 'video') setIsVideoMinimized(false);
    if (!call.mode) { setIsVideoDetached(false); setIsVideoMinimized(false); }
  }, [call.mode]);

  // Gelen arama: simge modunda ya da arka plandayken de fark edilsin
  const pendingPeerId = pendingIncomingCall?.peerId;
  useEffect(() => { if (pendingPeerId) handleIncomingMessage(); }, [pendingPeerId]);

  // Pencere her zaman ekranın içinde kalsın: görüntülü panel açılınca sağdan taşmasın,
  // oyun ekran çözünürlüğünü değiştirince pencere dışarıda kaybolmasın.
  useEffect(() => {
    const fit = () => setGeom(g => {
      const extra = isDockedVideo ? VIDEO_PANEL_W : 0;
      const w = clamp(g.w, MIN_W, Math.max(MIN_W, window.innerWidth - extra));
      const h = clamp(g.h, MIN_H, Math.max(MIN_H, window.innerHeight));
      const x = clamp(g.x, 0, Math.max(0, window.innerWidth - w - extra));
      const y = clamp(g.y, 0, Math.max(0, window.innerHeight - Math.min(h, 60)));
      return x === g.x && y === g.y && w === g.w && h === g.h ? g : { x, y, w, h };
    });
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [isDockedVideo]);

  // ——— Arama kontrolleri (sesli ve görüntülü asla aynı anda açık olmaz) ———
  const handleToggleVoiceCall = () => {
    if (!isVoiceConnected) p2pService.startCall('voice');
    else setIsVoicePanelVisible(v => !v);
  };
  const handleEndCall = () => p2pService.endCall();

  const handleToggleVideoCall = () => {
    if (!isVideoCallOpen) p2pService.startCall('video');
    else if (isVideoMinimized) setIsVideoMinimized(false);
    else p2pService.endCall();
  };

  const handleJoinCall = (mode, inviterPeerId) => p2pService.joinCall(mode, inviterPeerId);
  const handleAcceptIncomingCall = () => pendingIncomingCall && p2pService.acceptCall(pendingIncomingCall.peerId);
  const handleDeclineIncomingCall = () => pendingIncomingCall && p2pService.declineCall(pendingIncomingCall.peerId);

  const handleMinimize = useCallback(() => {
    if (minimizeBtnRef.current) {
      const rect = minimizeBtnRef.current.getBoundingClientRect();
      setEmblemSpawnPos({ x: rect.left + rect.width / 2 - 22, y: rect.top + rect.height / 2 - 22 });
    }
    setIsMinimized(true);
  }, []);

  const handleExpand = useCallback((emblemPos) => {
    if (emblemPos) {
      setGeom(g => ({
        ...g,
        x: clamp(emblemPos.x - g.w + 60, 0, window.innerWidth - g.w),
        y: clamp(emblemPos.y - 10, 0, window.innerHeight - g.h)
      }));
    }
    setIsMinimized(false);
    setUnreadCount(0);
  }, []);

  // Sadece başkalarından gelen mesajlar için çağrılır
  const handleIncomingMessage = useCallback(() => {
    if (isMinimizedRef.current || !document.hasFocus()) setUnreadCount(prev => prev + 1);
    if (ipcRenderer) ipcRenderer.send('flash-frame');
  }, []);

  const onHeaderMouseDown = useCallback((e) => {
    if (e.button !== 0 || e.target.closest('button, input, textarea, [data-no-drag]')) return;
    e.preventDefault();
    window.__startDrag?.('grabbing');
    const offset = { x: e.clientX - geom.x, y: e.clientY - geom.y };
    const onMove = (ev) => {
      setGeom(g => ({
        ...g,
        x: clamp(ev.clientX - offset.x, 0, window.innerWidth - totalW),
        y: clamp(ev.clientY - offset.y, 0, window.innerHeight - 60)
      }));
    };
    const onUp = () => {
      window.__endDrag?.();
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [geom.x, geom.y, totalW]);

  const videoOverlayProps = {
    user,
    call,
    onToggleDetached: setIsVideoDetached,
    onClose: handleEndCall,
    onMinimize: () => setIsVideoMinimized(true),
    currentTheme,
    onSendVideoInviteToChat: () => window.dispatchEvent(new CustomEvent('chiclet-send-call-invite', { detail: 'video' })),
  };

  return (
    <>
      {/* Tüm uzak sesler tek yerden çalınır (panel gizlense de ses kesilmez, çift ses olmaz) */}
      {call.remotes.map(r => (
        <RemoteAudio key={r.peerId} stream={r.stream} muted={call.deafened} />
      ))}

      {isMinimized && (
        <HudEmblemWidget
          onExpand={handleExpand}
          unreadCount={unreadCount}
          spawnPos={emblemSpawnPos}
          ringing={pendingIncomingCall}
          currentTheme={currentTheme}
        />
      )}

      {/* Ana pencere — display:none ile gizlenir, unmount edilmez → mesajlar korunur */}
      <div
        data-chiclet="true"
        className="chiclet-window"
        onMouseDown={() => { if (unreadCount) setUnreadCount(0); }}
        style={{
          display: isMinimized ? 'none' : 'flex',
          position: 'fixed',
          left: `${geom.x}px`,
          top: `${geom.y}px`,
          width: `${totalW}px`,
          height: `${geom.h}px`,
          background: `rgba(254, 205, 214, ${opacity})`,
          // Şeffaflık 0'a inince gölge de kaybolur, sadece ince çerçeve kalır (pencerenin yeri belli olsun)
          border: `2px solid rgba(0,0,0,${Math.max(0.35, opacity)})`,
          boxShadow: [
            opacity > 0.05 ? `0 12px 36px rgba(0,0,0,${(0.18 * opacity).toFixed(3)})` : null,
            isPinned ? '0 0 0 2px #5bc8f5' : null
          ].filter(Boolean).join(', ') || 'none',
          borderRadius: '18px',
          flexDirection: 'row',
          overflow: 'hidden',
          zIndex: 100,
          pointerEvents: 'auto',
          transition: 'width 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
          userSelect: 'none',
          boxSizing: 'border-box',
        }}
      >
        {/* SOL: Sohbet alanı */}
        <div style={{
          width: `${geom.w - 4}px`, height: '100%',
          display: 'flex', flexDirection: 'column',
          position: 'relative', flexShrink: 0, minWidth: 0
        }}>

          {isMiniMode ? (
            <div
              onMouseDown={onHeaderMouseDown}
              style={{
                height: '22px', cursor: 'grab', flexShrink: 0,
                background: '#F3A6BA',
                borderBottom: '1px solid #000',
                position: 'relative', zIndex: 2,
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
            >
              <div style={{ width: '32px', height: '3px', borderRadius: '2px', background: 'rgba(0,0,0,0.35)' }} />
              <button className="ck-btn ck-yellow" ref={minimizeBtnRef} onClick={handleMinimize} title="Simge Moduna Küçült" style={{ position: 'absolute', right: 6, top: 2, width: 18, height: 18, borderRadius: 6 }}><ChicletIcon name="kucult" size={12} /></button>
            </div>
          ) : (
            <div onMouseDown={onHeaderMouseDown} style={{ cursor: 'grab', position: 'relative', zIndex: 2, flexShrink: 0 }}>
              <HeaderBar
                opacity={opacity} setOpacity={setOpacity}
                isPinned={isPinned} setIsPinned={setIsPinned}
                minimizeBtnRef={minimizeBtnRef}
                onMinimizeToEmblem={handleMinimize}
                user={user} onLogout={onLogout}
                onExportChat={() => exportChatRef.current?.()}
                currentTheme={currentTheme}
                onOpenThemeStudio={onOpenThemeStudio}
                onToggleVoiceCall={handleToggleVoiceCall}
                isVoiceConnected={isVoiceConnected}
                isVoicePanelVisible={isVoicePanelVisible}
                onToggleVideoCall={handleToggleVideoCall}
                isVideoCallOpen={isVideoCallOpen}
                compact={isCompact}
                windowPos={geom}
                windowSize={geom}
              />
            </div>
          )}

          {isVoiceConnected && isVoicePanelVisible && (
            <div style={{ position: 'relative', zIndex: 1, flexShrink: 0 }}>
              <VoiceCallBar
                user={user}
                call={call}
                compact={isCompact}
                onEndCall={handleEndCall}
                onMinimizePanel={() => setIsVoicePanelVisible(false)}
                onSendVoiceInviteToChat={() => window.dispatchEvent(new CustomEvent('chiclet-send-call-invite', { detail: 'voice' }))}
                onSwitchToVideo={() => p2pService.startCall('video')}
              />
            </div>
          )}

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', zIndex: 1, minHeight: 0 }}>
            <ChatView
              user={user} currentTheme={currentTheme} isMiniMode={isMiniMode}
              opacity={opacity}
              callMode={call.mode}
              isVoicePanelVisible={isVoicePanelVisible}
              onShowVoicePanel={() => setIsVoicePanelVisible(true)}
              onJoinCall={handleJoinCall}
              onIncomingMessage={handleIncomingMessage}
              onRegisterExport={(fn) => { exportChatRef.current = fn; }}
              pendingIncomingCall={pendingIncomingCall}
              onAcceptIncomingCall={handleAcceptIncomingCall}
              onDeclineIncomingCall={handleDeclineIncomingCall}
            />
          </div>

          {/* Küçültülmüş görüntülü arama sekmesi */}
          {isVideoCallOpen && isVideoMinimized && (
            <div
              onClick={() => setIsVideoMinimized(false)}
              title="Kamerayı Aç"
              style={{
                position: 'absolute', right: 0, top: '50%', transform: 'translateY(-50%)',
                width: '18px', height: '56px',
                background: 'rgba(34,197,94,0.35)',
                borderLeft: '1px solid rgba(34,197,94,0.5)',
                borderRadius: '6px 0 0 6px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', zIndex: 25,
              }}
            >
              <ChicletIcon name="kamera" size={16} />
            </div>
          )}
        </div>

        {/* SAĞ: Görüntülü panel (yapışık) */}
        {isDockedVideo && <VideoCallOverlay {...videoOverlayProps} isDetached={false} />}

        {/* Boyutlandırma tutamakları — üzerine gelince kenar belirginleşir */}
        {RESIZE_HANDLES.map(hd => (
          <div
            key={hd.dir}
            className={`chiclet-resize chiclet-resize-${hd.dir}`}
            onMouseDown={(e) => startResize(e, hd.dir, geom, setGeom, isDockedVideo ? VIDEO_PANEL_W : 0)}
            style={{ position: 'absolute', zIndex: 40, cursor: `${hd.dir}-resize`, ...hd.style }}
          />
        ))}
        {/* Sağ alt köşe tutamak simgesi */}
        <svg width="12" height="12" viewBox="0 0 10 10" style={{ position: 'absolute', bottom: 4, right: 4, pointerEvents: 'none', zIndex: 39 }}>
          <line x1="2" y1="9" x2="9" y2="2" stroke="rgba(0,0,0,0.45)" strokeWidth="1.3" strokeLinecap="round" />
          <line x1="5.5" y1="9" x2="9" y2="5.5" stroke="rgba(0,0,0,0.45)" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      </div>

      {/* AYRILMIŞ mod */}
      {isVideoCallOpen && !isVideoMinimized && isVideoDetached && (
        <VideoCallOverlay {...videoOverlayProps} isDetached={true} />
      )}
    </>
  );
}
