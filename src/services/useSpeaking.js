import { useEffect, useState } from 'react';

let sharedCtx = null;
let users = 0; // ses motorunu kullanan gösterge sayısı; sıfırlanınca motor uyutulur
function getCtx() {
  if (!sharedCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    sharedCtx = new Ctx();
  }
  if (sharedCtx.state === 'suspended') sharedCtx.resume().catch(() => {});
  return sharedCtx;
}

/**
 * Bir MediaStream'de konuşma olup olmadığını döndürür (mikrofon seviye göstergesi).
 * Ses çalmaz, sadece analiz eder; 10 kez/sn ölçer.
 */
export function useSpeaking(stream, enabled = true) {
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    if (!enabled || !stream || stream.getAudioTracks().length === 0) { setSpeaking(false); return; }
    const ctx = getCtx();
    if (!ctx) return;
    let source;
    try { source = ctx.createMediaStreamSource(stream); } catch (_) { return; }
    users++;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    const buf = new Uint8Array(analyser.fftSize);
    let last = false;
    const timer = setInterval(() => {
      const track = stream.getAudioTracks()[0];
      if (!track || !track.enabled || track.readyState !== 'live') {
        if (last) { last = false; setSpeaking(false); }
        return;
      }
      analyser.getByteTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
      const rms = Math.sqrt(sum / buf.length);
      const now = rms > 0.035;
      if (now !== last) { last = now; setSpeaking(now); }
    }, 100);
    return () => {
      clearInterval(timer);
      try { source.disconnect(); } catch (_) {}
      try { analyser.disconnect(); } catch (_) {}
      // Arama bitince ses çıkışı açık kalmasın (bazı kulaklıklarda cızırtı yapıyor)
      if (--users === 0) ctx.suspend().catch(() => {});
    };
  }, [stream, enabled]);

  return speaking;
}
