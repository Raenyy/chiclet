import React, { useEffect, useMemo, useRef, useState } from 'react';
import { stickerSvg, getSticker } from '../data/stickers.js';

const PLAY_MS = 12000; // sohbette bu kadar oynar, sonra durur: arkada oyun varken boşuna çizim yapılmasın

export default function ChicletSticker({ id, size = 132, loop = false, hoverOnly = false }) {
  const sticker = getSticker(id);
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [turn, setTurn] = useState(hoverOnly ? 0 : 1); // 0 = duruyor
  const html = useMemo(() => (sticker ? stickerSvg(id) : ''), [id, sticker]);

  useEffect(() => {
    if (!sticker?.moves || !ref.current) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(ref.current);
    return () => io.disconnect();
  }, [sticker]);

  useEffect(() => {
    if (loop || !visible || !turn) return;
    const t = setTimeout(() => setTurn(0), PLAY_MS);
    return () => clearTimeout(t);
  }, [loop, visible, turn]);

  if (!sticker) return null;
  const playing = sticker.moves && visible && (loop || turn > 0);
  return (
    <svg
      ref={ref} className={'cs' + (playing ? ' cs-play' : '')} data-sticker={id} width={size} height={size} viewBox="-6 -6 212 212"
      role="img" aria-label={`${sticker.label} çıkartması`} onMouseEnter={() => setTurn(n => n + 1)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
