import ChicletIcon from './ChicletIcon.jsx';
import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { p2pService, newId } from '../services/P2PService';
import FloatingVideoTile from './FloatingVideoTile.jsx';

export default function VideoCallOverlay({
  user,
  call,
  onClose,
  onMinimize,
  currentTheme,
  onSendVideoInviteToChat,
  isDetached = false,
  onToggleDetached,
}) {
  const [isSelfVisible] = useState(true);
  const [inviteSent, setInviteSent] = useState(false);

  // Katılımcılar doğrudan servis durumundan türetilir → panel ayrılıp birleşse de akışlar kaybolmaz
  const participants = [
    { id: 'self', name: user || 'Sen', isSelf: true, isCamOn: call.camOn, isMicMuted: call.micMuted, avatarBg: '#6366f1', stream: call.localStream, initialPos: { x: 50, y: 60 } },
    ...call.remotes.map((r, i) => ({
      id: r.peerId, name: r.username || 'Arkadaş', isSelf: false, isCamOn: r.camOn, isMicMuted: r.micMuted,
      avatarBg: '#22c55e', stream: r.stream, initialPos: { x: Math.max(20, window.innerWidth - 300), y: 60 + i * 200 }
    }))
  ];
  const isMicMuted = call.micMuted;
  const isCamOn = call.camOn;

  const [pillPos, setPillPos] = useState({ x: window.innerWidth / 2 - 150, y: window.innerHeight - 80 });
  const pillDragging = useRef(false);

  const onPillDragStart = (e) => {
    if (e.target.closest('button')) return;
    e.preventDefault();
    pillDragging.current = true;
    window.__startDrag?.();
    const offsetX = e.clientX - pillPos.x;
    const offsetY = e.clientY - pillPos.y;
    
    const onMove = (ev) => {
      if (!pillDragging.current) return;
      setPillPos({
        x: Math.max(0, Math.min(window.innerWidth - 300, ev.clientX - offsetX)),
        y: Math.max(0, Math.min(window.innerHeight - 50, ev.clientY - offsetY))
      });
    };
    const onUp = () => {
      pillDragging.current = false;
      window.__endDrag?.();
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const [speechBubblesMap, setSpeechBubblesMap] = useState({});
  const [floatingStickersMap, setFloatingStickersMap] = useState({});


  const handleInviteToChat = () => {
    onSendVideoInviteToChat?.();
    setInviteSent(true);
    setTimeout(() => setInviteSent(false), 3000);
  };

  // Balon her zaman yazanın karosunda çıkar; çıkartma hangi karoya atıldıysa orada.
  // İkisi de aramadaki herkese gönderilir.
  const handleSendSpeech = (_participantId, text) => {
    showSpeech('self', text, user || 'Sen');
    call.remotes.forEach(r => p2pService.sendTo(r.peerId, { type: 'VIDEO_SPEECH', text }));
  };

  const handleSendSticker = (participantId, emoji) => {
    showSticker(participantId, emoji);
    const target = participantId === 'self' ? p2pService.peerId : participantId;
    call.remotes.forEach(r => p2pService.sendTo(r.peerId, { type: 'VIDEO_STICKER', emoji, target }));
  };

  useEffect(() => p2pService.onMessage((data, fromPeerId) => {
    if (data?.type === 'VIDEO_SPEECH' && data.text) {
      const name = p2pService.peersInfo.get(fromPeerId)?.username || 'Arkadaş';
      showSpeech(fromPeerId, String(data.text).slice(0, 200), name);
    }
    if (data?.type === 'VIDEO_STICKER' && data.emoji) {
      showSticker(data.target === p2pService.peerId ? 'self' : data.target, String(data.emoji).slice(0, 8));
    }
  }), []);

  const showSpeech = (participantId, text, sender) => {
    const newBubble = { id: newId(), text, sender };
    setSpeechBubblesMap(prev => ({ ...prev, [participantId]: [...(prev[participantId] || []).slice(-2), newBubble] }));
    setTimeout(() => setSpeechBubblesMap(prev => ({ ...prev, [participantId]: (prev[participantId] || []).filter(b => b.id !== newBubble.id) })), 6000);
  };

  const showSticker = (participantId, emoji) => {
    const newStk = { id: newId(), emoji };
    setFloatingStickersMap(prev => ({ ...prev, [participantId]: [...(prev[participantId] || []).slice(-3), newStk] }));
    setTimeout(() => setFloatingStickersMap(prev => ({ ...prev, [participantId]: (prev[participantId] || []).filter(s => s.id !== newStk.id) })), 2400);
  };

  // ─── AYRILMIŞ MOD ───────────────────────────────────────────────────────────
  if (isDetached) {
    return createPortal(
      <>
        <div data-chiclet="true" onMouseDown={onPillDragStart} title='Sürükleyerek taşı' style={{ position: 'fixed', top: pillPos.y, left: pillPos.x, cursor: 'grab', background: '#fce8ef', border: '1.5px solid rgba(220,160,180,0.5)', borderRadius: '20px', padding: '6px 14px', display: 'flex', alignItems: 'center', gap: '10px', boxShadow: '0 8px 32px rgba(180,100,120,0.18)', zIndex: 99999, pointerEvents: 'auto', userSelect: 'none' }}>
          <span style={{ fontSize: '13px', color: 'rgba(0,0,0,0.45)', letterSpacing: '-2px', flexShrink: 0 }}>⠿⠿</span>
          <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#4ab0e0', flexShrink: 0 }} />
          <span style={{ fontSize: '11px', fontWeight: '700', color: '#1a1a1a', letterSpacing: '0.4px', whiteSpace: 'nowrap' }}>Ayrılmış Pencereler</span>
          <button className="ck-btn ck-blue" onClick={() => onToggleDetached?.(false)} style={{ height: 26, padding: '0 10px 2px', fontSize: 11, fontWeight: 700 }}>
            <ChicletIcon name="birlestir" size={16} />
            <span>Birleştir</span>
          </button>
          <button className="ck-btn ck-red" onClick={onClose} style={{ height: 26, padding: '0 10px 2px', fontSize: 11, fontWeight: 700 }}>
            <ChicletIcon name="kapat" size={16} />
            <span>Bitir</span>
          </button>
        </div>
        {participants.map(p => {
          if (p.isSelf && !isSelfVisible) return null;
          return (
            <FloatingVideoTile key={p.id}
              participant={p}
              isSelf={p.isSelf} isDetached={true}
              speechBubbles={speechBubblesMap[p.id] || []}
              floatingStickers={floatingStickersMap[p.id] || []}
              onSendSpeech={handleSendSpeech} onSendSticker={handleSendSticker}
              currentTheme={currentTheme} onDockBack={() => onToggleDetached?.(false)}
            />
          );
        })}
      </>,
      document.body
    );
  }

  // ─── NORMAL MOD: 272px kamera paneli ───────────────────────────────────────
  return (
    <div data-chiclet="true" style={{ width: 272, minWidth: 272, maxWidth: 272, height: '100%', background: 'linear-gradient(133deg, rgba(242,174,188,0.80) 0%, rgba(108,8,32,0.80) 100%)', display: 'flex', flexDirection: 'column', overflow: 'hidden', pointerEvents: 'auto', borderRadius: 14, animation: 'slideInFromRight 0.28s cubic-bezier(0.16,1,0.3,1)' }}>

      {/* Kamera titlebar */}
      <div style={{ margin: '12px 7px 0 7px', height: 39, position: 'relative', background: '#F3A6BA', boxShadow: '2px 4px 4px 1px rgba(0,0,0,0.40)', overflow: 'visible', borderRadius: 8, outline: '1px black solid', flexShrink: 0 }}>
        <div style={{ left: 9, top: 12, position: 'absolute', color: 'black', fontSize: 12, fontFamily: 'Poppins', fontWeight: '700' }}>Kamera</div>
        <button className="ck-btn ck-sq ck-yellow" onClick={() => onMinimize?.()} title="Küçült" style={{ left: 185, top: 6, position: 'absolute' }}><ChicletIcon name="kucult" size={18} /></button>
        <button className="ck-btn ck-sq ck-red" onClick={onClose} title="Kapat" style={{ left: 219, top: 6, position: 'absolute' }}><ChicletIcon name="cik" size={17} /></button>
      </div>

      {/* Kamera görüntü alanı */}
      <div style={{ flex: 1, margin: '8px 7px', background: 'rgba(255,255,255,0.30)', borderRadius: 8, outline: '1px black solid', outlineOffset: '-1px', overflowX: 'hidden', overflowY: 'auto', position: 'relative', minHeight: 80, display: 'flex', flexDirection: 'column', gap: 6 }} className="custom-scrollbar">
        {participants.map(p => {
          if (p.isSelf && !isSelfVisible) return null;
          return (
            <FloatingVideoTile key={p.id}
              participant={p}
              isSelf={p.isSelf} isDetached={false}
              speechBubbles={speechBubblesMap[p.id] || []}
              floatingStickers={floatingStickersMap[p.id] || []}
              onSendSpeech={handleSendSpeech} onSendSticker={handleSendSticker}
              currentTheme={currentTheme}
            />
          );
        })}
      </div>

      {/* Alt kontrol barı */}
      <div style={{ background: 'rgba(217,217,217,0.60)', padding: '6px 8px 8px 8px', display: 'flex', flexDirection: 'column', gap: 5, flexShrink: 0 }}>
        <div style={{ display: 'flex', gap: 5 }}>
          <button className={'ck-btn' + (isMicMuted ? ' ck-off' : '')} onClick={() => p2pService.setMicMuted(!isMicMuted)} title={isMicMuted ? 'Mikrofonu Aç' : 'Mikrofonu Kapat'} style={{ flex: 1, minWidth: 0, height: 27, fontSize: 10, gap: 3 }}>
            <ChicletIcon name={isMicMuted ? 'sessiz' : 'mikrofon'} size={17} />
            <span>{isMicMuted ? 'Sessiz' : 'Mikrofon'}</span>
          </button>
          <button className={'ck-btn' + (isCamOn ? '' : ' ck-off')} onClick={() => p2pService.setCamOn(!isCamOn)} title={isCamOn ? 'Kamerayı Kapat' : 'Kamerayı Aç'} style={{ flex: 1, minWidth: 0, height: 27, fontSize: 10, gap: 3 }}>
            <ChicletIcon name={isCamOn ? 'kamera' : 'kamerasiz'} size={17} />
            <span>{isCamOn ? 'Kamera' : 'Kapalı'}</span>
          </button>
          <button className="ck-btn" onClick={handleInviteToChat} title="Davet" style={{ flex: 1, minWidth: 0, height: 27, fontSize: 10, gap: 3 }}>
            <ChicletIcon name="davet" size={17} />
            <span>{inviteSent ? 'Gönderildi' : 'Davet Et'}</span>
          </button>
        </div>
        <div style={{ display: 'flex', gap: 5 }}>
          <button className="ck-btn" onClick={() => onToggleDetached?.(true)} title="Ayır" style={{ flex: 1, minWidth: 0, height: 27, fontSize: 10, gap: 3 }}><ChicletIcon name="ayir" size={17} /><span>Ayır</span></button>
          <button className="ck-btn ck-red" onClick={onClose} title="Bitir" style={{ flex: 1, minWidth: 0, height: 27, fontSize: 10, gap: 3 }}><ChicletIcon name="kapat" size={17} /><span>Bitir</span></button>
        </div>
      </div>

      <style>{`
        @keyframes slideInFromRight {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </div>
  );
}