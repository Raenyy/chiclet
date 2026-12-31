import React, { useState } from 'react';
import ChicletIcon from './ChicletIcon.jsx';
import { hasAiKey, saveAiKey, deleteAiKey } from '../services/AiBotService';

const KEY_PAGE = 'https://console.groq.com/keys';
const card = { background: '#fff0f3', border: '1.5px solid rgba(0,0,0,0.1)', borderRadius: 14, padding: 12, display: 'flex', flexDirection: 'column', gap: 8 };
const label = { fontSize: 11, fontWeight: 800 };

/** @ai için kişinin kendi Groq anahtarı. Anahtar yalnızca bu bilgisayarda, şifreli saklanır. */
export default function AiKeyModal({ reason = '', initialKey = '', onSaved, onClose }) {
  const [key, setKey] = useState(initialKey);
  const [error, setError] = useState(reason);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSave = async () => {
    if (busy) return;
    setBusy(true); setError('');
    const res = await saveAiKey(key);
    setBusy(false);
    if (res.success) onSaved(res.persisted);
    else setError(res.error);
  };
  const handleDelete = async () => { await deleteAiKey(); onClose(); };
  const handleCopy = () => { navigator.clipboard.writeText(KEY_PAGE); setCopied(true); setTimeout(() => setCopied(false), 2500); };

  return (
    <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 8, borderRadius: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: 380, maxWidth: '100%', maxHeight: '100%', overflowX: 'hidden', overflowY: 'auto', background: '#fecdd6', border: '2px solid #000', borderRadius: 18, boxShadow: '0 16px 40px rgba(0,0,0,0.22)', color: '#000' }}>
        <div className="chiclet-titlebar" style={{ margin: '8px 8px 0', height: 40, padding: '0 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <ChicletIcon name="robot" size={21} />
            <span style={{ fontSize: 13, fontWeight: 800 }}>@ai anahtarı</span>
          </div>
          <button className="ck-btn ck-sq ck-red" onClick={onClose} title="Kapat"><ChicletIcon name="cik" size={17} /></button>
        </div>

        <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={card}>
            <span style={label}>1. GROQ'TAN ÜCRETSİZ ANAHTAR AL</span>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, fontWeight: 600, fontFamily: 'monospace', userSelect: 'text' }}>console.groq.com/keys</span>
              <button className="ck-btn ck-blue" onClick={handleCopy} style={{ height: 28, padding: '0 9px 2px', fontSize: 11, fontWeight: 700 }}>
                <ChicletIcon name={copied ? 'tamam' : 'kopyala'} size={16} />{copied ? 'Kopyalandı' : 'Adresi kopyala'}
              </button>
            </div>
          </div>

          <div style={card}>
            <label htmlFor="ai-key" style={label}>2. BURAYA YAPIŞTIR</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input id="ai-key" type="password" autoComplete="off" spellCheck={false} value={key} placeholder="gsk_..."
                onChange={(e) => { setKey(e.target.value); setError(''); }} onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                style={{ flex: 1, minWidth: 0, padding: '7px 10px', background: '#fff', border: '2px solid #000', borderRadius: 10, color: '#000', fontSize: 12, fontWeight: 600, fontFamily: 'monospace', outline: 'none' }} />
              <button className="ck-btn" onClick={handleSave} disabled={busy || !key.trim()} style={{ height: 36, padding: '0 12px 2px', borderRadius: 10, fontSize: 12, fontWeight: 700 }}>
                <ChicletIcon name="tamam" size={18} />{busy ? 'Deneniyor...' : 'Kaydet'}
              </button>
            </div>
            {error && <div role="alert" style={{ fontSize: 11, fontWeight: 700, color: '#b91c1c' }}>{error}</div>}
          </div>

          <div style={{ fontSize: 11, lineHeight: 1.45 }}>
            Anahtar yalnızca bu bilgisayarda, şifreli saklanır; arkadaşlarına gitmez. Bu pencereyi sonra açmak için sohbete <b>@ai anahtar</b> yaz.
          </div>
          {hasAiKey() && (
            <button className="ck-btn ck-red" onClick={handleDelete} style={{ height: 30, padding: '0 10px 2px', fontSize: 11, fontWeight: 700, alignSelf: 'flex-start' }}>
              <ChicletIcon name="cop" size={16} />Kayıtlı anahtarı sil
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
