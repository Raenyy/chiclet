import React, { useState } from 'react';
import chicletLogo from '../assets/ChicletLogoNew.jpg';
import KameraIcon from '../assets/KameraIcon.png';
import SabitlemeIcon from '../assets/SabitlemeIcon.png';
import AramaIcon from '../assets/AramaIcon.png';

const hoverBtn = {
  transition: 'transform 0.1s ease, box-shadow 0.1s ease',
};

function IconBtn({ onClick, title, bg, active, children, style = {}, ...rest }) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        width: 26, height: 26, flexShrink: 0,
        background: bg,
        boxShadow: active ? '0 0 0 2px #A2E5FF, 1px 1px 4px rgba(0,0,0,0.25)' : '1px 1px 4px rgba(0,0,0,0.25)',
        borderRadius: 8, border: '1px black solid', cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 0, ...hoverBtn, ...style
      }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = active ? '0 0 0 2px #A2E5FF, 1px 3px 6px rgba(0,0,0,0.20)' : '1px 3px 6px rgba(0,0,0,0.20)'; }}
      onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = active ? '0 0 0 2px #A2E5FF, 1px 1px 4px rgba(0,0,0,0.25)' : '1px 1px 4px rgba(0,0,0,0.25)'; }}
      onMouseDown={e => { e.currentTarget.style.transform = 'translateY(1px) scale(0.96)'; }}
      onMouseUp={e => { e.currentTarget.style.transform = 'translateY(-2px)'; }}
      {...rest}
    >
      {children}
    </button>
  );
}

export default function HeaderBar({
  opacity, setOpacity, isPinned, setIsPinned,
  onMinimizeToEmblem, minimizeBtnRef,
  user, onLogout, onToggleVoiceCall, isVoiceConnected, isVoicePanelVisible,
  onToggleVideoCall, isVideoCallOpen,
  currentTheme, onOpenThemeStudio, onExportChat, compact,
  windowPos, windowSize
}) {
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  return (
    <>
    <div style={{
      width: 'calc(100% - 20px)',
      height: 39,
      background: '#F3A6BA',
      boxShadow: '2px 4px 4px 1px rgba(0,0,0,0.40)',
      overflow: 'hidden',
      borderRadius: 8,
      outline: '1px black solid',
      flexShrink: 0,
      margin: '12px 10px 0 10px',
      boxSizing: 'border-box',
      display: 'flex',
      alignItems: 'center',
      padding: '0 6px',
      gap: '6px'
    }}>

      {/* Logo kutusu */}
      <div style={{ width: 27, height: 27, background: 'white', overflow: 'hidden', borderRadius: 6, outline: '1px black solid', outlineOffset: '-1px', flexShrink: 0, position: 'relative' }}>
        <img style={{ width: 31, height: 31, left: -2, top: -2, position: 'absolute' }} src={chicletLogo} alt="Logo" draggable={false} />
      </div>

      {/* Opacity slider — Esnek ve uyumlu, asla butonların altına girmez */}
      <div
        title={`Şeffaflık: %${Math.round(opacity * 100)}`}
        style={{
          flex: 1,
          minWidth: 24,
          maxWidth: 95,
          height: 11,
          background: '#D9D9D9',
          borderRadius: 4,
          border: '0.20px black solid',
          cursor: 'pointer',
          position: 'relative',
          flexShrink: 1
        }}
      >
        <div style={{ width: `${Math.round(opacity * 100)}%`, height: '100%', background: '#7FA5E2', boxShadow: '0px 2px 2px rgba(0,0,0,0.25) inset', border: '0.50px black solid', borderRadius: 4 }} />
        <div style={{ width: 17, height: 17, left: `calc(${Math.round(opacity * 100)}% - 8px)`, top: -3, position: 'absolute', background: '#7FA5E2', boxShadow: '0px 2px 2px rgba(0,0,0,0.25) inset', borderRadius: 9999, border: '0.50px black solid', pointerEvents: 'none' }} />
        <input type="range" min="0" max="1" step="0.05" value={opacity} onChange={e => setOpacity(parseFloat(e.target.value))} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer', zIndex: 1 }} />
      </div>

      {/* Button Container — Sağa yaslı, tek sıra */}
      <div style={{ display: 'flex', gap: '4px', alignItems: 'center', flexShrink: 0, marginLeft: 'auto' }}>
        {/* Ses butonu */}
        <IconBtn onClick={onToggleVoiceCall} title={isVoiceConnected ? 'Ses Paneli' : 'Sesli Arama'} bg={isVoiceConnected ? '#A2E5FF' : 'rgba(252,237,241,0.99)'} active={isVoiceConnected}>
          <img src={AramaIcon} alt="Ses" style={{ width: 16, height: 16, objectFit: 'contain' }} />
        </IconBtn>

        {/* Kamera butonu */}
        <IconBtn onClick={onToggleVideoCall} title={isVideoCallOpen ? 'Kamerayı Kapat' : 'Kamera Aç'} bg={isVideoCallOpen ? '#A2E5FF' : '#FCEDF1'} active={isVideoCallOpen}>
          <img src={KameraIcon} alt="Kamera" style={{ width: 16, height: 16, objectFit: 'contain' }} />
        </IconBtn>

        {/* Sabitle butonu */}
        <IconBtn onClick={() => setIsPinned(!isPinned)} title={isPinned ? 'Sabitlemeyi Kaldır' : 'Sabitle'} bg={isPinned ? '#A2E5FF' : '#FCEDF1'} active={isPinned}>
          <img src={SabitlemeIcon} alt="Sabitle" style={{ width: 16, height: 16, objectFit: 'contain' }} />
        </IconBtn>

        {/* Tema butonu */}
        <IconBtn onClick={onOpenThemeStudio} title="Tema & Duvar Kağıdı" bg='#FCEDF1' style={{ boxShadow: '1px 1px 4px rgba(0,0,0,0.30)', fontSize: 14 }}>
          🎨
        </IconBtn>

        {/* Sarı minimize */}
        <button
          ref={minimizeBtnRef}
          onClick={onMinimizeToEmblem}
          title="Simge Moduna Küçült"
          style={{ width: 26, height: 26, flexShrink: 0, background: '#F7D797', boxShadow: '1px 1px 4px rgba(0,0,0,0.30), 0px 2px 2px rgba(0,0,0,0.25) inset', borderRadius: 8, border: '1px black solid', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, fontSize: 15, fontWeight: '900', color: '#1E1E1E', lineHeight: 1, ...hoverBtn }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '1px 3px 6px rgba(0,0,0,0.20)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '1px 1px 4px rgba(0,0,0,0.30), 0px 2px 2px rgba(0,0,0,0.25) inset'; }}
          onMouseDown={e => { e.currentTarget.style.transform = 'translateY(1px) scale(0.96)'; }}
          onMouseUp={e => { e.currentTarget.style.transform = 'translateY(-2px)'; }}
        >
          &#8722;
        </button>

        {/* Kırmızı kapat — Onay dialogu tetikler */}
        <button
          onClick={() => setShowLogoutConfirm(true)}
          title="Çıkış Yap"
          style={{ width: 26, height: 26, flexShrink: 0, background: '#F19191', boxShadow: '1px 1px 4px rgba(0,0,0,0.30), 0px 1px 3px rgba(0,0,0,0.25) inset', borderRadius: 8, border: '1px black solid', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, fontSize: 13, fontWeight: '700', color: '#1E1E1E', lineHeight: 1, ...hoverBtn }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '1px 3px 6px rgba(0,0,0,0.20)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '1px 1px 4px rgba(0,0,0,0.30), 0px 2px 2px rgba(0,0,0,0.25) inset'; }}
          onMouseDown={e => { e.currentTarget.style.transform = 'translateY(1px) scale(0.96)'; }}
          onMouseUp={e => { e.currentTarget.style.transform = 'translateY(-2px)'; }}
        >
          &#10005;
        </button>
      </div>
    </div>

    {/* Çıkış onay dialogu */}
    {showLogoutConfirm && (
      <div
        data-no-drag
        onClick={() => setShowLogoutConfirm(false)}
        style={{
          position: 'fixed',
          left: windowPos?.x ?? 0,
          top: windowPos?.y ?? 0,
          width: windowSize?.w ?? 400,
          height: windowSize?.h ?? 500,
          zIndex: 9999,
          background: 'rgba(0,0,0,0.35)',
          borderRadius: '18px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          pointerEvents: 'auto'
        }}
      >
        <div
          onClick={e => e.stopPropagation()}
          style={{
            background: '#fff0f3',
            border: '2px solid #000',
            borderRadius: '16px',
            padding: compact ? '16px 14px' : '22px 28px',
            width: Math.min(320, (windowSize?.w ?? 400) - 24),
            boxSizing: 'border-box',
            maxWidth: '90%',
            boxShadow: '0 12px 40px rgba(0,0,0,0.25), 0 4px 0 #000',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '14px',
            fontFamily: 'Poppins, sans-serif'
          }}
        >
          <div style={{ fontSize: '14px', fontWeight: '700', color: '#1E1E1E', textAlign: 'center' }}>
            Sohbetten ayrılmak istediğine emin misin?
          </div>
          <div style={{ fontSize: '11px', color: '#666', textAlign: 'center', lineHeight: '1.5' }}>
            Çıkarsan mesajlar silinecek ve odadan ayrılacaksın. İstersen önce sohbeti bir dosyaya yedekleyebilirsin.
          </div>
          <button
            onClick={() => { onExportChat?.(); }}
            title='Sohbeti .txt dosyası olarak kaydet'
            style={{ width: '100%', padding: '7px 0', background: '#A2E5FF', border: '2px solid #000', borderRadius: '10px', fontSize: '12px', fontWeight: '700', color: '#1E1E1E', cursor: 'pointer', fontFamily: 'Poppins, sans-serif', boxShadow: '0 2px 0 #000' }}
          >
            💾 Sohbeti Yedekle
          </button>
          <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
            <button
              onClick={() => setShowLogoutConfirm(false)}
              style={{
                flex: 1, padding: '8px 0',
                background: '#ffffff',
                border: '2px solid #000',
                borderRadius: '10px',
                fontSize: '12px',
                fontWeight: '700',
                color: '#333',
                cursor: 'pointer',
                fontFamily: 'Poppins, sans-serif',
                boxShadow: '0 2px 0 #000',
                transition: 'transform 0.1s ease'
              }}
              onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
              onMouseLeave={e => e.currentTarget.style.transform = ''}
            >
              Vazgeç
            </button>
            <button
              onClick={() => { setShowLogoutConfirm(false); onLogout(); }}
              style={{
                flex: 1, padding: '8px 0',
                background: '#F19191',
                border: '2px solid #000',
                borderRadius: '10px',
                fontSize: '12px',
                fontWeight: '700',
                color: '#1E1E1E',
                cursor: 'pointer',
                fontFamily: 'Poppins, sans-serif',
                boxShadow: '0 2px 0 #000',
                transition: 'transform 0.1s ease'
              }}
              onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
              onMouseLeave={e => e.currentTarget.style.transform = ''}
            >
              Evet, Ayrıl
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}