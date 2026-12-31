import ChicletIcon from './ChicletIcon.jsx';
import React, { useState, useEffect } from 'react';
import { p2pService } from '../services/P2PService';
import { useSpeaking } from '../services/useSpeaking';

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
      {muted && <ChicletIcon name="sessiz" size={14} />}
    </span>
  );
}

export default function VoiceCallBar({ user, call, compact = false, onEndCall, onSwitchToVideo, onMinimizePanel, onSendVoiceInviteToChat }) {
  const [now, setNow] = useState(Date.now());
  const [inviteSent, setInviteSent] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  // Süre servisteki başlangıç anından hesaplanır; panel gizlenince sıfırlanmaz
  const callDuration = call.startedAt ? Math.max(0, Math.floor((now - call.startedAt) / 1000)) : 0;

  const formatTime = (sec) => `${Math.floor(sec / 60).toString().padStart(2, '0')}:${(sec % 60).toString().padStart(2, '0')}`;

  const handleInviteToChat = () => {
    onSendVoiceInviteToChat?.();
    setInviteSent(true);
    setTimeout(() => setInviteSent(false), 3000);
  };

  const noMic = call.noMic;

  const pill = { flex: 1, minWidth: 0, height: 28, fontSize: 10, gap: 3, overflow: 'hidden' };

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
        <span style={{ fontSize: 11, fontFamily: 'Poppins', fontWeight: '600', color: '#555', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'flex', alignItems: 'center', gap: 4 }}>
          <ChicletIcon name="ses" size={17} /> Sesli Bağlantı ({formatTime(callDuration)})
        </span>
        <button className="ck-btn" onClick={onMinimizePanel} title="Paneli gizle (ses devam eder)" style={{ padding: '1px 8px 3px', fontSize: 11 }}>Gizle <ChicletIcon name="yukari" size={13} /></button>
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
        <div style={{ fontSize: 10, color: '#b91c1c', fontWeight: 600 }}><span style={{ display: 'inline-block', verticalAlign: '-3px', marginRight: 3 }}><ChicletIcon name="uyari" size={14} /></span>Mikrofon bulunamadı, sadece dinliyorsun. Windows gizlilik ayarlarından izin verip tekrar katıl.</div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 4, width: '100%', flexWrap: 'nowrap' }}>
        <button className={'ck-btn' + (call.micMuted ? ' ck-off' : '')} onClick={() => p2pService.setMicMuted(!call.micMuted)} title={call.micMuted ? 'Mikrofonu Aç' : 'Mikrofonu Kapat'} style={{ ...pill }}>
          <ChicletIcon name={call.micMuted ? 'sessiz' : 'mikrofon'} size={17} />
          <Label>{call.micMuted ? 'Kapalı' : 'Mikrofon'}</Label>
        </button>
        <button className={'ck-btn' + (call.deafened ? ' ck-off' : '')} onClick={() => p2pService.setDeafened(!call.deafened)} title={call.deafened ? 'Sesi Aç' : 'Herkesi Sustur'} style={{ ...pill }}>
          <ChicletIcon name={call.deafened ? 'sagir' : 'kulaklik'} size={17} />
          <Label>{call.deafened ? 'Sessiz' : 'Kulaklık'}</Label>
        </button>
        <button className="ck-btn" onClick={onSwitchToVideo} title="Görüntülüye Geç (sesli arama kapanır)" style={{ ...pill }}>
          <ChicletIcon name="kamera" size={17} />
          <Label>Kamera</Label>
        </button>
        <button className="ck-btn" onClick={handleInviteToChat} title="Odaya sesli sohbet daveti gönder" style={{ ...pill }}>
          <ChicletIcon name="davet" size={17} />
          <Label>{inviteSent ? 'Gönderildi' : 'Davet Et'}</Label>
        </button>
        <button className="ck-btn ck-red" onClick={onEndCall} title="Aramadan Ayrıl" style={{ ...pill }}>
          <ChicletIcon name="kapat" size={17} />
          <Label>Ayrıl</Label>
        </button>
      </div>
    </div>
  );
}
