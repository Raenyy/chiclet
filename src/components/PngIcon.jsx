import React from 'react';

/*
 * Projedeki PNG simgelerin etrafında geniş boşluk var (çizim görselin ~%55'i).
 * Küçük boyutta kaybolmasınlar diye görsel büyütülüp boşluk negatif kenar
 * boşluğuyla telafi ediliyor: düzende `size` kadar yer kaplar, çizim net görünür.
 */
export default function PngIcon({ src, size = 14, dim = false, style }) {
  const render = Math.round(size * 1.6);
  const pull = (render - size) / 2;
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      draggable={false}
      style={{
        width: render, height: render, margin: -pull, objectFit: 'contain',
        flexShrink: 0, display: 'block', opacity: dim ? 0.45 : 1, pointerEvents: 'none', ...style
      }}
    />
  );
}
