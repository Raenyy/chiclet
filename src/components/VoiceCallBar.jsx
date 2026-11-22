import React, { useState, useEffect } from 'react';
import { p2pService } from '../services/P2PService';
import { useSpeaking } from '../services/useSpeaking';
import MikrofonIcon from '../assets/MikrofonIcon.png';
import KulaklikIcon from '../assets/KulaklikIcon.png';
import KameraIcon from '../assets/KameraIcon.png';

function SpeakerChip({ name, stream, muted, isSelf }) {
  const speaking = useSpeaking(stream, !muted);
  return (
    <span
      title={muted ? `${name} (mikrofon kapalı)` : speaking ? `${name} konuşuyor` : name}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 4, maxWidth: 130,
        padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 700,
        background: speaking ? '#bbf7d0' : '#f3f4f6',
        border: `1.5px solid ${speaking ? '#16a34a' : 'rgba(0,0,0,0.25)'}`,
        boxShadow: speaking ? '0 0 0 2px rgba(34,197,94,0.35)' : 'none',
        transition: 'all 0.12s ease', color: '#111'
      }}
    >
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>@{name}{isSelf ? ' (sen)' : ''}</span>
      {muted && <span style={{ fontSize: 10 }}>🔇</span>}
    </span>
  );
}

export default function VoiceCallBar({ user, call, compact = false, onEndCall, onSwitchToVideo, onMinimizePanel, onSendVoiceInviteToChat }) {
  const [callDuration, setCallDuration] = useState(0);
  const [inviteSent, setInviteSent] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setCallDuration(prev => prev + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (sec) => `${Math.floor(sec / 60).toString().padStart(2, '0')}:${(sec % 60).toString().padStart(2, '0')}`;

  const handleInviteToChat = () => {
    onSendVoiceInviteToChat?.();
    setInviteSent(true);
    setTimeout(() => setInviteSent(false), 3000);
  };

  const noMic = !call.localStream && !call.acquiring;

  const pillBtn = (active, extra = {}) => ({
    background: active ? '#fecaca' : '#D9D9D9',
    border: '1px solid rgba(0,0,0,0.15)',
    borderRadius: 8,
    cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    gap: 4,
    padding: '4px 4px',
    fontFamily: 'Poppins', fontSize: 10, fontWeight: '600',
    color: active ? '#991b1b' : '#000',
    flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden',
    ...extra
  });

  const Label = ({ children }) => compact ? null : <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{children}</span>;

  return (
    <div style={{
      width: '100%', background: 'white',
      borderBottom: '1px solid rgba(0,0,0,0.10)',
      padding: '6px 10px 8px 10px',
      display: 'flex', flexDirection: 'column', gap: 5,
      flexShrink: 0, boxSizing: 'border-box'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <span style={{ fontSize: 11, fontFamily: 'Poppins', fontWeight: '600', color: '#555', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          🎙️ Sesli Bağlantı ({formatTime(callDuration)})
        </span>
        <button onClick={onMinimizePanel} title="Paneli gizle (ses devam eder)"
          style={{ background: '#D9D9D9', border: 'none', borderRadius: 8, cursor: 'pointer', padding: '2px 8px', fontSize: 11, fontFamily: 'Poppins', fontWeight: '600', color: '#000', flexShrink: 0 }}>
          Gizle ↑
        </button>
      </div>

      {/* Katılımcılar — konuşan kişinin çerçevesi yeşil yanar (mikrofon test göstergesi) */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        <SpeakerChip name={user || 'sen'} stream={call.localStream} muted={call.micMuted} isSelf />
        {call.remotes.map(r => (
          <SpeakerChip key={r.peerId} name={r.username} stream={r.stream} muted={r.micMuted} />
        ))}
        {call.remotes.length === 0 && (
          <span style={{ fontSize: 10, color: '#777', alignSelf: 'center' }}>Diğerlerinin katılması bekleniyor…</span>
        )}
      </div>
      {noMic && (
        <div style={{ fontSize: 10, color: '#b91c1c', fontWeight: 600 }}>⚠️ Mikrofona erişilemedi — Windows gizlilik ayarlarından izin ver.</div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 4, width: '100%', flexWrap: 'nowrap' }}>
        <button onClick={() => p2pService.setMicMuted(!call.micMuted)} title={call.micMuted ? 'Mikrofonu Aç' : 'Mikrofonu Kapat'} style={pillBtn(call.micMuted)}>
          <img src={MikrofonIcon} alt="" style={{ width: 12, height: 12, objectFit: 'contain', opacity: call.micMuted ? 0.5 : 1 }} />
          <Label>{call.micMuted ? 'Kapalı' : 'Mikrofon'}</Label>
        </button>
        <button onClick={() => p2pService.setDeafened(!call.deafened)} title={call.deafened ? 'Sesi Aç' : 'Herkesi Sustur'} style={pillBtn(call.deafened)}>
          <img src={KulaklikIcon} alt="" style={{ width: 12, height: 12, objectFit: 'contain', opacity: call.deafened ? 0.5 : 1 }} />
          <Label>{call.deafened ? 'Sessiz' : 'Kulaklık'}</Label>
        </button>
        <button onClick={onSwitchToVideo} title="Görüntülüye Geç (sesli arama kapanır)" style={pillBtn(false)}>
          <img src={KameraIcon} alt="" style={{ width: 12, height: 12, objectFit: 'contain' }} />
          <Label>Kamera</Label>
        </button>
        <button onClick={handleInviteToChat} title="Odaya sesli sohbet daveti gönder" style={pillBtn(false, { background: '#e6d3d9' })}>
          <span>👋</span>
          <Label>{inviteSent ? 'Gönderildi' : 'Davet Et'}</Label>
        </button>
        <button onClick={onEndCall} title="Aramadan Ayrıl" style={pillBtn(false, { background: '#fde8e8', color: '#b91c1c' })}>
          <span>📵</span>
          <Label>Ayrıl</Label>
        </button>
      </div>
    </div>
  );
}
