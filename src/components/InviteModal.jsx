import ChicletIcon from './ChicletIcon.jsx';
import React, { useState, useEffect } from 'react';
import { p2pService } from '../services/P2PService';

export default function InviteModal({ user, onClose }) {
  const [copied, setCopied] = useState(false);
  const [myRoomCode, setMyRoomCode] = useState(p2pService.peerId || 'Bağlanıyor...');
  const [targetRoomCode, setTargetRoomCode] = useState('');
  const [joinStatus, setJoinStatus] = useState(null); // null | 'connecting' | 'connected' | 'error'
  const [joinError, setJoinError] = useState('');
  const [status, setStatus] = useState(p2pService.status);
  const [connectedPeers, setConnectedPeers] = useState(p2pService.getConnectedPeers());

  useEffect(() => {
    const unsubReady = p2pService.onReady((id) => setMyRoomCode(id));
    const unsubStatus = p2pService.onStatus(setStatus);

    const unsubJoin = p2pService.onPeerJoin(() => {
      setConnectedPeers(p2pService.getConnectedPeers());
    });

    const unsubLeave = p2pService.onPeerLeave(() => {
      setConnectedPeers(p2pService.getConnectedPeers());
    });

    return () => {
      unsubReady();
      unsubStatus();
      unsubJoin();
      unsubLeave();
    };
  }, []);

  const handleCopy = () => {
    if (!p2pService.peerId) return;
    navigator.clipboard.writeText(p2pService.peerId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleConnect = async () => {
    if (joinStatus === 'connecting') return;
    const cleanCode = targetRoomCode.trim();
    setJoinError('');
    setJoinStatus('connecting');

    try {
      const res = await p2pService.connectToPeerAsync(cleanCode);
      if (res && res.success) {
        setJoinStatus('connected');
        setConnectedPeers(p2pService.getConnectedPeers());
        if (!res.already) window.dispatchEvent(new CustomEvent('chiclet-joined-room'));
        setTimeout(() => onClose(), 1200);
      } else {
        setJoinStatus('error');
        setJoinError(res?.error || 'Bağlantı kurulamadı, tekrar dene.');
      }
    } catch (_) {
      setJoinStatus('error');
      setJoinError('Bağlantı kurulamadı, tekrar dene.');
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'absolute',
        inset: 0,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 200,
        padding: '8px',
        borderRadius: '16px'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '380px',
          maxWidth: '100%',
          maxHeight: '100%',
          overflowY: 'auto',
          background: '#fecdd6',
          border: '2px solid #000000',
          borderRadius: '18px',
          boxShadow: '0 16px 40px rgba(0,0,0,0.22)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          color: '#000000'
        }}
      >
        {/* Başlık Barı */}
        <div
          className="chiclet-titlebar"
          style={{
            margin: '8px 8px 0 8px',
            height: '40px',
            padding: '0 10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <ChicletIcon name="davet" size={21} />
            <span style={{ fontSize: '13px', fontWeight: '800', color: '#000' }}>
              Arkadaş Bağlantısı (P2P Oda)
            </span>
          </div>

          <button className="ck-btn ck-sq ck-red" onClick={onClose} title="Kapat"><ChicletIcon name="cik" size={17} /></button>
        </div>

        {/* İçerik */}
        <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>

          {/* Kod Paylaşım Kartı */}
          <div style={{
            background: '#fff0f3',
            border: '1.5px solid rgba(0,0,0,0.1)',
            borderRadius: '14px',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '11px', color: '#000', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px' }}>
                SENİN ODA KODUN:
                {connectedPeers.length === 0 && <button className="ck-btn" title='Yeni bir oda kodu oluştur (eski kod geçersiz olur)' onClick={() => {
                    setMyRoomCode('Yenileniyor...');
                    p2pService.regenerateCode().then(id => setMyRoomCode(id));
                  }} style={{ height: 23, padding: '0 7px 2px', borderRadius: 7, fontSize: 10, fontWeight: 700, gap: 3 }}><ChicletIcon name="zar" size={15} /> Yeni Kod</button>}
              </span>
              <span style={{ fontSize: '10px', color: status === 'online' ? '#16a34a' : '#b45309', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '3px' }}>
                <ChicletIcon name="sinyal" size={15} style={{ '--r': status === 'online' ? '#22c55e' : '#f59e0b', '--b': 'var(--r)' }} /> {status === 'online' ? 'Çevrimiçi' : 'Bağlanıyor…'}
              </span>
            </div>

            <div style={{
              display: 'flex',
              background: '#ffffff',
              border: '2px solid #000000',
              borderRadius: '10px',
              overflow: 'hidden'
            }}>
              <input
                type="text"
                readOnly
                value={myRoomCode}
                style={{
                  flex: 1,
                  padding: '7px 10px',
                  background: 'transparent',
                  border: 'none',
                  color: '#000000',
                  fontSize: '12px',
                  fontWeight: '700',
                  outline: 'none',
                  fontFamily: 'monospace'
                }}
              />
              <button
                className="ck-btn" onClick={handleCopy}
                style={{ '--bg': copied ? '#bbf7d0' : '#A2E5FF', '--edge': copied ? '#7FDC9B' : '#63C4EC', padding: '0 12px 2px', borderWidth: '0 0 0 2px', borderRadius: 0, boxShadow: 'inset 0 -3px 0 var(--edge)', transform: 'none', fontSize: 12, fontWeight: 700 }}
              >
                <ChicletIcon name={copied ? 'tamam' : 'kopyala'} size={18} />
                <span>{copied ? 'Kopyalandı' : 'Kopyala'}</span>
              </button>
            </div>
          </div>

          {/* Odaya Katıl Kartı */}
          <div style={{
            background: '#fff0f3',
            border: '1.5px solid rgba(0,0,0,0.1)',
            borderRadius: '14px',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}>
            <span style={{ fontSize: '11px', color: '#000', fontWeight: '800' }}>
              ARKADAŞININ KODUYLA ODAYA KATIL:
            </span>

            <div style={{ display: 'flex', gap: '6px' }}>
              <input
                type="text"
                value={targetRoomCode}
                onChange={(e) => { setTargetRoomCode(e.target.value); setJoinError(''); }}
                onKeyDown={(e) => e.key === 'Enter' && handleConnect()}
                placeholder="Örn: chic-ab12-cd34"
                style={{
                  flex: 1,
                  padding: '7px 10px',
                  background: '#ffffff',
                  border: '2px solid #000000',
                  borderRadius: '10px',
                  color: '#000000',
                  fontSize: '12px',
                  fontWeight: '600',
                  fontFamily: 'monospace',
                  outline: 'none'
                }}
              />
              <button className="ck-btn ck-blue" onClick={handleConnect} disabled={joinStatus === 'connecting'} style={{ padding: '0 12px 2px', height: 36, borderRadius: 10, fontSize: 12, fontWeight: 700 }}>
                <ChicletIcon name={joinStatus === 'connected' ? 'tamam' : 'giris'} size={18} />
                <span>
                  {joinStatus === 'connecting' ? 'Bağlanıyor...' : joinStatus === 'connected' ? 'Bağlandı' : 'Bağlan'}
                </span>
              </button>
            </div>
          </div>

          {joinError && (
            <div role="alert" style={{ fontSize: '11px', fontWeight: '700', color: '#b91c1c', marginTop: '-4px' }}>{joinError}</div>
          )}

          {/* Odadaki Kişiler */}
          {connectedPeers.length > 0 && (
            <div style={{
              background: '#bbf7d0',
              border: '1.5px solid #000',
              borderRadius: '12px',
              padding: '8px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px'
            }}>
              <div style={{ fontSize: '11px', fontWeight: '800', color: '#000', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <ChicletIcon name="kisiler" size={17} /> Odadaki Kişiler ({connectedPeers.length + 1}):
              </div>
              <div style={{ fontSize: '11px', color: '#000', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                <span style={{ fontWeight: '800' }}>@{user || 'Sen'} (Sen)</span>
                {connectedPeers.map(p => (
                  <span key={p.peerId} style={{ fontWeight: '700' }}>
                    · @{p.username}
                  </span>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}