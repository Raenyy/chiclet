/*
 * Chiclet çıkartmaları. Hepsi 200x200'lük alanda elle çizilmiş SVG'dir; fotoğraf ya da emoji yok.
 * Çizim dili logodan: kalın siyah çizgi, sol alttan kayan mavi baskı, krem parlama, beyaz kesim kenarı.
 * Hareketler index.css'teki .cs-* sınıflarında. Hareket kapalıyken de çizim tek başına bitmiş durur.
 */
let uid = 0, HALO = false, LW = 5;
const INK = '#000', BLUE = '#7FD0F0', CREAM = '#FFF6E6', PINK = '#F8A5BE', RED = '#F0566B', YEL = '#FFD76A', ORA = '#FFA95E', MINT = '#9FE3C8', LILAC = '#CDB8F3';
const f = n => +n.toFixed(1);

// ——— Çizim yardımcıları. HALO geçişinde aynı şekiller beyaz kenar olarak çizilir ———
const P = (d, c, inside = '', shade = BLUE) => {
  if (HALO) return `<path d="${d}" fill="#fff" stroke="#fff" stroke-width="${f(LW * 3)}"/>`;
  const id = 'cs' + (++uid), k = LW / 5;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="${shade}"/><path d="${d}" fill="${c}" stroke="${c}" transform="translate(${f(5 * k)} ${f(-4.5 * k)})"/>${inside}</g><path d="${d}" fill="none" stroke="${INK}" stroke-width="${f(LW)}"/>`;
};
const L = (d, w = LW, c = INK) => `<path d="${d}" fill="none" stroke="${HALO ? '#fff' : c}" stroke-width="${f(HALO ? w + LW * 2 : w)}"/>`;
const F = (d, c, o = 1) => HALO ? '' : `<path d="${d}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const S = (d, w, c, o = 1) => HALO ? '' : `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f(w)}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
// Kol, kuyruk gibi kalın uzuvlar
const FAT = (d, w, c) => HALO ? L(d, w) : `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${f(w)}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${f(w - 2 * LW)}"/>`;
const E = (x, y, a, b = a) => `M${f(x - a)} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`;
const G = (cls, x, y, inner, st = '') => `<g class="${cls}" style="transform-origin:${f(x)}px ${f(y)}px;${st}">${inner}</g>`;
const T = (x, y, r, s, fn, lw = 1) => { const o = LW; LW = 5 / s * lw; const i = fn(); LW = o; return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${i}</g>`; };
const TXT = (x, y, size, str, c, r = 0) => `<text x="${x}" y="${y}" transform="rotate(${r} ${x} ${y})" text-anchor="middle" font-family="Poppins, 'Arial Black', sans-serif" font-weight="800" font-size="${size}" letter-spacing="-1" fill="${HALO ? '#fff' : c}" stroke="${HALO ? '#fff' : INK}" stroke-width="${HALO ? 22 : 10}" paint-order="stroke">${str}</text>`;
const star = (R, r, k = 5, rot = 0) => { // köşeleri yuvarlatılmış yıldız
  const p = Array.from({ length: k * 2 }, (_, i) => { const a = rot + Math.PI * i / k - Math.PI / 2, q = i % 2 ? r : R; return [q * Math.cos(a), q * Math.sin(a)]; });
  const mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], n = p.length;
  return p.map((c, i) => { const t = i % 2 ? .25 : .22, a = mid(c, p[(i + n - 1) % n], t), b = mid(c, p[(i + 1) % n], t); return `${i ? 'L' : 'M'}${f(a[0])} ${f(a[1])}Q${f(c[0])} ${f(c[1])} ${f(b[0])} ${f(b[1])}`; }).join('') + 'Z';
};
const HEART = 'M0 17C-31-2-24-23-11-22-5-22-1-18 0-14 1-18 5-22 11-22 24-23 31-2 0 17Z';
const heart = (x, y, r, s, c) => T(x, y, r, s, () => P(HEART, c) + S('M-14-12c1-3 3-4 5-4', 3.4 / s, CREAM));
const spark4 = (x, y, s, c) => T(x, y, 0, s, () => P('M0-20C2-6 6-2 20 0 6 2 2 6 0 20-2 6-6 2-20 0-6-2-2-6 0-20Z', c), .8);
const note = (x, y, r, s, c, two) => T(x, y, r, s, () => {
  const st = two ? 'M-10 9V-15L14-20V4' : 'M5 9V-18C7-10 16-10 15 0', hs = two ? [E(-15, 10, 6, 4.500), E(9, 5, 6, 4.500)] : [E(-.5, 10, 6.500, 5)];
  if (HALO) return L(st, 13) + hs.map(h => L(h, 13)).join('');
  return `<g fill="none" stroke="${INK}">${`<path d="${st}" stroke-width="14"/>` + hs.map(h => `<path d="${h}" stroke-width="10"/>`).join('')}</g><path d="${st}" fill="none" stroke="${c}" stroke-width="5"/>` + hs.map(h => `<path d="${h}" fill="${c}"/>`).join('');
});

// ——— Kedi ———
const HEAD = 'M-46-6C-49-22-48-38-44-51-43-56-38-57-34-54-26-48-19-43-13-38-5-40 5-40 13-38 19-43 26-48 34-54 38-57 43-56 44-51 48-38 49-22 46-6 53 22 35 40 0 40-35 40-53 22-46-6Z';
const EYES = {
  dot: () => F(E(-19, 5, 6, 7), INK) + F(E(19, 5, 6, 7), INK) + F(E(-17, 2, 2.200), CREAM) + F(E(21, 2, 2.200), CREAM),
  big: (dx = 0, dy = 0) => [-20, 20].map(x => F(E(x, 3, 12, 13), INK) + F(E(x + 4 + dx, -2 + dy, 4.500), CREAM) + F(E(x - 4 + dx, 8 + dy, 2.200), CREAM)).join(''),
  ela: () => ELA(),
  closed: () => S('M-28 4q9 8 18 0M10 4q9 8 18 0', 5, INK),
  happy: () => S('M-28 8q9-11 18 0M10 8q9-11 18 0', 5, INK),
  squint: () => S('M-29-1Q-19 1-11 7M29-1Q19 1 11 7', 5.500, INK) + S('M-27 6q6 3 11 3M27 6q-6 3-11 3', 3, INK),
  grumpy: () => F('M-30 0L-9 6C-9 15-28 16-30 0Z', INK) + F('M30 0L9 6C9 15 28 16 30 0Z', INK) + S('M-33-5L-8 4M33-5L8 4', 5, INK) + F(E(-19, 8, 2), CREAM) + F(E(19, 8, 2), CREAM),
  gtlt: () => S('M-29-3L-13 5-28 12M29-3L13 5 28 12', 5.500, INK),
  wink: () => F(E(-19, 5, 6, 7), INK) + F(E(-17, 2, 2.200), CREAM) + S('M10 7q9-10 18 0', 5, INK),
  shade: () => P('M-41-6H41C42 10 34 16 22 16 11 16 5 10 3 3H-3C-5 10-11 16-22 16-34 16-42 10-41-6Z', '#4A4385') + S('M-33 1l7-3M12 1l7-3', 4, CREAM),
};
const MOUTH = {
  w: () => S('M-10 20C-8 26-1 26 0 19 1 26 8 26 10 20', 4, INK),
  smile: () => S('M-9 20C-5 27 5 27 9 20', 4, INK),
  flat: () => S('M-8 23C-4 20 4 20 8 23', 4, INK),
  frown: () => S('M-10 27C-6 19 6 19 10 27', 4, INK),
  o: () => P(E(0, 26, 7, 8), RED, '', '#7A2238'),
  open: () => P('M-19 18C-8 22 8 22 19 18 20 34 11 40 0 40-11 40-20 34-19 18Z', '#8E2A44', HALO ? '' : `<path d="${E(1, 39, 11, 8)}" fill="${PINK}"/><path d="M-13 18l3 6 4-5zM13 18l-3 6-4-5z" fill="#fff"/>`, '#8E2A44'),
  blep: () => (HALO ? '' : `<path d="M-5 25C-6 34 6 34 5 25Z" fill="#FF8FA3" stroke="${INK}" stroke-width="3"/>`) + S('M-10 20C-8 26-1 26 0 19 1 26 8 26 10 20', 4, INK),
  none: () => '',
};
const head = ({ fur, dark, eye = 'dot', mouth = 'w', cream = true, blink = true, over = '', eyeArgs = [], ear = PINK }) =>
  P(HEAD, fur, (cream ? F(E(0, 27, 24, 17), CREAM) : '') + (dark ? S('M0-42V-23M-12-41l3 15M12-41l-3 15M-50 4l13 2M-49 14l11 0M50 4l-13 2M49 14l-11 0', 5.500, dark) : ''))
  + F('M-38-44C-41-36-41-30-40-23L-24-35C-29-39-33-42-38-44ZM38-44C41-36 41-30 40-23L24-35C29-39 33-42 38-44Z', ear)
  + F(E(-33, 17, 7, 4.500), RED, .45) + F(E(33, 17, 7, 4.500), RED, .45)
  + (blink ? G('cs-blink', 0, 5, EYES[eye](...eyeArgs)) : EYES[eye](...eyeArgs))
  + F('M-5.500 12H5.500C6 16 2 19 0 19-2 19-6 16-5.500 12Z', eye === 'big' ? RED : '#E26B86') + MOUTH[mouth]() + over;
const TABBY = { fur: '#E2A974', dark: '#A9683B' }, GREY = { fur: '#C9B2AE', dark: '#87696E' }, ORANGE = { fur: '#FFB26B', dark: '#EE8136' }, WHITE = { fur: '#FFF9F1', cream: false };
const BODY = 'M74 116C65 142 63 170 71 185 82 193 118 193 129 185 137 170 135 142 126 116 116 106 84 106 74 116Z';
const body = (c, d) => P(BODY, c, F(E(102, 156, 18, 30), CREAM) + (d ? S('M60 138l18 3M60 154l17 2M60 170l16 1M142 138l-18 3M142 154l-17 2M142 170l-16 1', 6, d) : '')) + S('M100 164V189M84 190v-7M116 190v-7', 4.500, INK);
const flameP = 'M-17 0C-28-18-15-30-13-47-5-39-1-34 1-26 4-36 4-50-1-64 20-50 32-22 17 0Z';
const flame = (x, y, s, d, sw = 0) => G('cs-flame', x, y, T(x, y, sw, s, () => P(flameP, '#FF7A45', F('M-9 0C-15-12-7-18-6-28-1-22 1-18 2-12 5-20 5-26 4-32 14-22 17-10 9 0Z', YEL), RED)), `animation-delay:-${d}s`);

// Dört yeni sahnenin ortak parçaları
const KART = 'M52 14H148C176 14 190 28 190 56V146C190 174 176 188 148 188H52C24 188 10 174 10 146V56C10 28 24 14 52 14Z';
const kart = (ic, ust = '') => { if (HALO) return P(KART, '#fff') + ust; const id = 'cs' + (++uid); return `<clipPath id="${id}"><path d="${KART}"/></clipPath><g clip-path="url(#${id})">${ic}</g><path d="${KART}" fill="none" stroke="${INK}" stroke-width="5"/>` + ust; };
const pirilti = (x, y, s, gec) => G('cs-tw' + (gec ? ' cs-late' : ''), x, y, F(`M${x} ${y - 14 * s}Q${x + s} ${y - s} ${x + 14 * s} ${y}Q${x + s} ${y + s} ${x} ${y + 14 * s}Q${x - s} ${y + s} ${x - 14 * s} ${y}Q${x - s} ${y - s} ${x} ${y - 14 * s}Z`, '#fff'));
const TAC = 'M0-3C-13-6-14-20-4-24L0-20 4-24C14-20 13-6 0-3Z';
const cicek = (x, y, r, s, c = '#FFC4DF', gec) => G('cs-tw' + (gec ? ' cs-late' : ''), x, y, T(x, y, r, s, () => HALO ? P(E(0, 0, 22), '#fff') : [0, 1, 2, 3, 4].map(i => `<g transform="rotate(${i * 72})"><path d="${TAC}" fill="${c}" stroke="#D94A8C" stroke-width="${f(LW * .8)}"/><path d="M0-9V-15" stroke="#F58CBB" stroke-width="${f(LW * .7)}"/></g>`).join('') + `<path d="${E(0, 0, 5.500)}" fill="${YEL}" stroke="#D94A8C" stroke-width="${f(LW * .7)}"/>`, .72));
const ELA = (dx = 0) => [-20, 20].map(x => F(E(x, 3, 13, 13.500), INK) + F(E(x, 3.500, 10, 10.500), '#C3DB6A') + F(E(x + dx, 3, 5.500, 8), INK) + F(E(x + 3.500, -1.500, 3.600), CREAM) + F(E(x - 4, 8, 1.800), CREAM)).join('');
// kutuptan bakılan dünya: disk dönünce küre dönüyor gibi görünür
const KARA = [[-168,66,-156,71,-128,70,-110,68,-95,69,-85,66,-93,59,-82,55,-79,52,-78,60,-70,60,-64,58,-56,52,-65,48,-61,46,-70,43,-75,38,-81,31,-80,25,-83,29,-90,30,-97,26,-95,18,-88,21,-88,16,-83,10,-79,9,-85,11,-95,16,-105,20,-110,24,-113,30,-117,33,-124,40,-124,48,-135,58,-150,60,-160,56,-165,60],[-79,9,-72,12,-60,9,-50,0,-35,-6,-35,-15,-80,-15,-81,-4],[-70,77,-30,83,-18,76,-25,70,-42,60,-52,66,-58,75],[-9,43,-9,37,-5,36,3,42,10,44,16,39,18,42,23,37,28,41,36,37,35,31,43,13,56,18,60,22,50,30,57,26,67,25,73,18,77,8,80,15,90,22,95,16,98,8,103,1,105,10,109,12,107,20,118,25,122,31,118,38,126,39,129,35,130,43,141,52,137,55,155,59,156,51,163,60,180,66,170,70,140,73,110,77,80,73,68,69,45,67,40,65,28,71,14,67,5,61,8,57,12,56,18,60,22,65,24,60,20,55,10,54,2,50,-4,48,-1,44],[-17,15,-17,21,-9,31,-5,36,10,37,20,32,32,31,37,21,43,12,51,11,42,-2,40,-15,12,-15,9,0,9,4,-5,5,-12,8],[-5,50,1,52,-2,56,-5,58,-6,55],[131,33,140,35,142,40,145,44,140,41,136,36],[-24,65,-14,65,-19,63],[-80,73,-62,66,-72,62,-88,72],[-90,80,-65,82,-78,76]];
const karaYolu = KARA.map(k => { let d = ''; for (let i = 0; i < k.length; i += 2) { const q = 104 * (90 - k[i + 1]) / 106, a = k[i] * Math.PI / 180; d += (i ? 'L' : 'M') + f(q * Math.cos(a)) + ' ' + f(q * Math.sin(a)); } return d + 'Z'; }).join('');
// disko topu: 10 kare, bir karo boyu dönüp başa sarar
const diskoSerit = () => { const R = 24, renk = ['#CDB8F3', '#fff', '#F8A5BE', '#7FD0F0', '#8E7CC9'], yol = renk.map(() => '');
  for (let k = 0; k < 10; k++) for (let i = 0; i < 7; i++) for (let j = -4; j < 5; j++) { const p0 = -Math.PI / 2 + Math.PI * i / 7 + .05, p1 = p0 + Math.PI / 7 - .1, l0 = (j + k / 10) * Math.PI / 8 + .05, l1 = l0 + Math.PI / 8 - .1; if (l1 < -1.57 || l0 > 1.57) continue;
    const n = (l, p) => f(R * Math.cos(p) * Math.sin(Math.max(-1.57, Math.min(1.57, l)))) + ' ' + f(R * Math.sin(p) + k * 48.800); yol[Math.abs(i * 3 + Math.round(l0 * 2) * 2 + k * (i % 2 ? 1 : 3)) % 5] += 'M' + n(l0, p0) + 'L' + n(l1, p0) + 'L' + n(l1, p1) + 'L' + n(l0, p1) + 'Z'; }
  return F(`M-25-25H25V${10 * 48.800}H-25Z`, '#4A4385') + yol.map((d, i) => F(d, renk[i])).join(''); };

const ART = {
  // Papyonlu kedi: yattığı taraftaki kalpler büyür
  dans: () => [[27, 58, -10, .62, PINK, 0], [30, 150, -14, .82, RED, 0], [168, 40, 12, .74, MINT, 1], [174, 98, 10, .84, ORA, 1], [164, 160, 14, .76, BLUE, 1]].map(([x, y, r, s, c, k]) => G('cs-beat' + (k ? ' cs-late' : ''), x, y, heart(x, y, r, s, c))).join('')
    + G('cs-wig', 36, 22, note(36, 24, -8, .72, RED)) + G('cs-wig cs-late', 24, 104, note(26, 104, -8, .8, YEL, 1)) + G('cs-wig cs-late', 134, 26, note(140, 20, 10, .66, LILAC, 1))
    + G('cs-sway', 100, 188, G('cs-tail', 126, 176, FAT('M124 178C148 180 156 162 148 146', 17, TABBY.fur)) + body(TABBY.fur, TABBY.dark)
      + G('cs-swayh', 100, 108, T(100, 78, 0, .86, () => head({ ...TABBY, eye: 'dot', mouth: 'smile' }))
        + P('M100 118C90 103 76 100 72 107 69 114 69 124 72 131 76 138 90 133 100 118Z', CREAM, [[78, 112, PINK], [84, 124, BLUE], [90, 114, YEL], [75, 126, MINT]].map(([x, y, c]) => F(E(x, y, 4), c)).join(''))
        + P('M100 118C110 103 124 100 128 107 131 114 131 124 128 131 124 138 110 133 100 118Z', CREAM, [[112, 113, RED], [120, 124, YEL], [122, 111, BLUE], [111, 124, PINK]].map(([x, y, c]) => F(E(x, y, 4), c)).join(''))
        + P(E(100, 118, 7.500), RED))),

  // Suratsız doğum günü: konfeti patlar, kedinin umurunda değil
  konfeti: () => {
    const C = [RED, YEL, '#5CC6F2', PINK, MINT, ORA], bits = [[18, 26], [44, 14], [70, 30], [28, 54], [58, 52], [10, 82], [84, 14], [12, 118], [30, 92], [16, 152], [40, 168], [66, 178], [92, 40], [24, 180], [8, 50], [74, 66], [156, 22], [178, 60], [184, 104], [170, 150], [104, 18], [48, 78], [180, 30], [56, 154], [188, 134]];
    return G('cs-flash', 46, 108, T(46, 108, 0, 1, () => P(star(40, 20, 9), YEL, '', ORA)))
      + G('cs-recoil', 138, 188, T(24, 6, 6, 1, () => body(TABBY.fur, TABBY.dark)) + T(130, 96, 8, .86, () => head({ ...TABBY, eye: 'grumpy', mouth: 'frown', blink: false, over: P('M-17-33L3-80 21-33C10-27-6-27-17-33Z', PINK, S('M-22-46L14-60M-24-32L22-48', 7, CREAM)) + P(E(3, -82, 8), YEL) }))
        + G('cs-pop', 90, 142, P('M100 146C97 151 92 151 88 149L38 128C38 116 47 100 60 96L99 137C102 140 102 143 100 146Z', YEL, S('M52 88L62 146M72 100L80 152', 8, RED)) + T(48, 112, 32, 1, () => P(E(0, 0, 10, 19), '#8E2A44', '', '#8E2A44')))
        + FAT('M130 142C118 152 106 152 96 144', 21, TABBY.fur) + S('M92 141l5 4M97 137l5 4', 3.500, INK))
      + bits.map(([x, y], i) => G('cs-bit', x, y, HALO ? '' : `<path d="${i % 4 === 3 ? E(x, y, 4) : i % 4 === 1 ? `M${x - 8} ${y}q4-7 8 0t8 0` : `M${x - 6} ${y - 3.500}h12v7h-12Z`}" transform="rotate(${i * 47 % 180} ${x} ${y})" ${i % 4 === 1 ? `fill="none" stroke="${C[i % 6]}" stroke-width="4"` : `fill="${C[i % 6]}"`}/>`, `--dx:${46 - x}px;--dy:${108 - y}px;--r:${(i % 2 ? 1 : -1) * (200 + i * 21)}deg`)).join('');
  },

  // Minik kedi, koca taht: arkada alevler
  taht: () => T(14, 28, 0, .86, () => flame(26, 190, 1.700, .1, -8) + flame(174, 190, 1.700, .5, 8) + flame(64, 120, 1.500, .8, -6) + flame(136, 120, 1.500, .3, 6)
    + P('M54 184L48 92C30 88 14 66 18 26 28 48 42 58 57 58 57 44 63 34 69 20 74 32 79 40 86 45 90 32 95 22 100 6 105 22 110 32 114 45 121 40 126 32 131 20 137 34 143 44 143 58 158 58 172 48 182 26 186 66 170 88 152 92L146 184Z', '#7C2F52', F('M66 104C74 76 126 76 134 104L132 170H68Z', '#54193A') + S('M34 60C38 70 46 76 54 78M166 60C162 70 154 76 146 78', 4, '#B45A86'), '#4B3F86')
    + G('cs-glow', 100, 66, F('M74 60L94 70C90 78 76 76 74 60ZM126 60L106 70C110 78 124 76 126 60Z', YEL) + F(E(86, 69, 2.500), INK) + F(E(114, 69, 2.500), INK) + S('M86 86l5 5 5-5 4 5 4-5 5 5 5-5', 3.500, YEL))
    + G('cs-bob', 100, 160, P('M80 146C75 158 77 166 82 168H118C123 166 125 158 120 146Z', '#FFF3E4') + T(100, 128, 0, .5, () => head({ fur: '#FFF3E4', cream: false, eye: 'dot', mouth: 'flat', over: T(-30, -40, -12, 1.500, () => P('M0 0C-11-14-25-12-25 0-25 12-11 13 0 0Z', '#FF6FA8') + P('M0 0C11-14 25-12 25 0 25 12 11 13 0 0Z', '#FF6FA8') + P(E(0, 0, 5.500), RED), 1.250) }), .85) + S('M100 158v9', 3.500, INK))
    + P('M56 164H144C151 164 151 182 144 182H56C49 182 49 164 56 164Z', RED, S('M60 169H128', 3.500, CREAM, .8)) 
    + [0, 1].map(k => T(k ? 158 : 42, 190, 0, 1, () => P('M-20 0V-58L-17-76-6-66H6L17-76 20-58V0Z', '#7C2F52', '', '#4B3F86') + G('cs-glow', 0, -50, F(E(-7, -50, 3.500), YEL) + F(E(7, -50, 3.500), YEL)) + S('M-4-40q4 4 8 0', 3, YEL) + S('M-10-22H10M-10-12H10', 3.500, '#B45A86'))).join('')
    + flame(12, 194, .7, .4) + flame(188, 194, .7, .9) + flame(100, 197, .5, .6) + flame(74, 197, .4, .2) + flame(128, 197, .42, 1)
    + [[30, 40, 0], [168, 34, .7], [150, 14, 1.100], [50, 12, .4]].map(([x, y, d]) => G('cs-ember', x, y, F(E(x, y, 3.500), ORA), `animation-delay:-${d}s`)).join('')),

  // Kulaklıklı kedi ritme kafa sallar
  muzik: () => P(E(100, 100, 86), LILAC, Array.from({ length: 34 }, (_, i) => F(E(20 + (i % 9) * 20 + (Math.floor(i / 9) % 2) * 10, 116 + Math.floor(i / 9) * 17, 2 + Math.floor(i / 9) * 1.300), '#B195E8')).join('') + F('M0 0H200V52C140 74 70 70 0 40Z', '#FFE9A8', .75))
    + spark4(42, 34, 1.200, CREAM) + G('cs-tw', 72, 18, spark4(72, 18, .7, CREAM))
    + G('cs-tw', 22, 104, T(24, 106, -12, .5, () => P(star(44, 21), ORA))) + G('cs-tw cs-late', 34, 146, T(36, 148, 14, .34, () => P(star(44, 21), ORA)))
    + G('cs-rise', 156, 40, note(158, 40, 10, .78, PINK, 1)) + G('cs-rise cs-late', 182, 74, note(180, 78, 8, .66, '#5CC6F2'))
    + G('cs-bob', 100, 190, P('M58 188C54 160 68 140 100 140 132 140 146 160 142 188 122 196 78 196 58 188Z', GREY.fur, F(E(100, 176, 20, 26), CREAM) + S('M52 166l18 2M54 180l16 0M148 166l-18 2M146 180l-16 0', 6, GREY.dark)))
    + G('cs-nod', 100, 142, T(100, 100, 0, .98, () => head({ ...GREY, eye: 'closed', mouth: 'w', blink: false, over: FAT('M-50 6C-54-62 54-62 50 6', 16, MINT) + P('M-50-10C-62-10-66 0-66 9-66 19-62 29-50 29-44 29-42 26-42 20V-2C-42-7-44-10-50-10Z', MINT) + P('M50-10C62-10 66 0 66 9 66 19 62 29 50 29 44 29 42 26 42 20V-2C42-7 44-10 50-10Z', MINT) })))
    + G('cs-strum', 140, 172, T(144, 172, 24, .95, () => FAT('M4-10L4-54', 13, '#D9925A') + P('M-3-66H11L13-52H-5Z', CREAM) + P('M-6-18C-20-26-28-16-22-6-18 0-20 4-24 10-28 24-12 30 4 28 20 30 34 22 28 8 24 2 26-2 30-8 32-20 22-24 14-16 8-10 0-12-6-18Z', RED, F(E(4, 6, 9, 11), CREAM)) + S('M4-50V14M-4 14H12', 2.500, INK))),

  // Çayırda yatan kedi: bulutlar kayar, çimenler sallanır
  cayir: () => {
    const card = 'M52 20H148C174 20 188 34 188 60V142C188 168 174 182 148 182H52C26 182 12 168 12 142V60C12 34 26 20 52 20Z';
    if (HALO) return P(card, '#fff');
    const id = 'cs' + (++uid), cloud = (x, y, s) => T(x, y, 0, s, () => F('M-30 10C-44 10-44-8-30-8-28-24-6-26 0-14 10-22 28-14 26-2 40-2 40 10 28 10Z', '#fff') + S('M-22 5H16', 3, '#CBE9F8'));
    const tuft = (x, y, s, d, c = '#3FA06A') => G('cs-grass', x, y, S(`M${x} ${y}q${-3 * s} ${-9 * s} ${-9 * s} ${-13 * s}M${x} ${y}q0 ${-12 * s} ${1 * s} ${-19 * s}M${x} ${y}q${3 * s} ${-9 * s} ${10 * s} ${-12 * s}`, 4 * s, c), `animation-delay:-${d}s`);
    return `<clipPath id="${id}"><path d="${card}"/></clipPath><g clip-path="url(#${id})">` + F(card, '#A9E1FA') + F('M12 20H188V46H12Z', '#CDEFFD')
      + G('cs-cloud', 0, 0, cloud(54, 46, .8) + cloud(-146, 46, .8)) + G('cs-cloud cs-slow', 0, 0, cloud(142, 36, .6) + cloud(-58, 36, .6))
      + P('M-4 124L46 56 70 84 88 70 124 110 104 130H-4Z', '#A79BDD', F('M46 50L64 78 54 74 46 84 38 74 28 82Z', '#fff'), '#8478C4') + P('M84 124L142 50 206 116V134H84Z', '#B9ADEA', F('M142 44L166 76 154 74 144 86 134 74 120 80Z', '#fff'), '#8478C4')
      + P('M-6 120C30 92 62 98 90 116V150H-6Z', '#6FC79A', '', '#4BA584')
      + [[30, 116, 1], [44, 120, .8], [17, 120, .8]].map(([x, y, s], i) => G('cs-grass', x, y, T(x, y, 0, s, () => P('M0-44L12-22H7L15 0H-15L-7-22H-12Z', '#3FA06A', '', '#2B7C66'), .8), `animation-delay:-${i * .5}s`)).join('')
      + P('M-6 134C50 112 130 106 206 118V200H-6Z', '#A5E48B', '', '#79CE7A') + [[24, 146, .8, .2], [70, 126, .7, .7], [160, 124, .7, .4], [178, 142, .8, 1], [118, 118, .6, .9]].map(a => tuft(...a)).join('')
      + G('cs-tail', 52, 156, FAT('M56 156C34 164 26 156 22 146', 14, ORANGE.fur))
      + G('cs-breath', 96, 162, P('M48 150C44 126 74 114 104 120 126 124 130 150 118 160 96 168 58 168 48 150Z', ORANGE.fur, F(E(86, 128, 32, 12), CREAM) + S('M62 166l-2-14M78 170l-1-14M94 170v-13', 6, ORANGE.dark)) + P(E(50, 134, 9, 11), CREAM) + P(E(44, 148, 10, 9), CREAM) + FAT('M112 124C104 114 96 114 92 122', 15, ORANGE.fur))
      + G('cs-doze', 138, 150, T(142, 136, 78, .62, () => head({ ...ORANGE, eye: 'closed', mouth: 'w', blink: false })))
      + [[20, 178, 1.300, .1], [44, 184, 1.200, .5], [72, 180, 1.200, .9], [100, 186, 1.300, .3], [130, 182, 1.200, .7], [158, 180, 1.300, 1.100], [182, 178, 1.200, .2]].map(([x, y, s, d]) => tuft(x, y, s, d, '#2F8F60')).join('')
      + [[60, 173, PINK], [146, 170, YEL], [112, 177, '#fff']].map(([x, y, c]) => [0, 1, 2, 3, 4].map(i => F(E(f(x + 4.200 * Math.cos(i * 1.257 - 1.57)), f(y + 4.200 * Math.sin(i * 1.257 - 1.57)), 3.400), c)).join('') + F(E(x, y, 2.300), c === YEL ? RED : ORA)).join('')
      + [[40, 98, 0], [110, 84, 1.200], [168, 100, 2]].map(([x, y, d]) => G('cs-drift', x, y, F(E(x, y, 3), '#fff'), `animation-delay:-${d}s`)).join('')
      + `</g><path d="${card}" fill="none" stroke="${INK}" stroke-width="5"/>`;
  },

  // Yıldız kedi: üst iki kolu kulak, döner
  yildiz: () => P(E(100, 100, 88), '#4A4385', [[40, 52], [60, 28], [146, 34], [168, 78], [30, 104], [52, 162], [148, 168], [172, 128], [100, 22], [112, 178], [24, 78], [134, 18]].map(([x, y], i) => G('cs-tw' + (i % 2 ? ' cs-late' : ''), x, y, i % 3 ? F(E(x, y, 2.200), CREAM) : F(`M${x} ${y - 7}Q${x} ${y} ${x + 7} ${y}Q${x} ${y} ${x} ${y + 7}Q${x} ${y} ${x - 7} ${y}Q${x} ${y} ${x} ${y - 7}Z`, CREAM))).join(''), '#6FB7EE')
    + G('cs-spin', 100, 100, G('cs-glow2', 100, 100, T(100, 100, 0, 1.180, () => F(star(74, 46, 5, Math.PI / 5), RED) + F(star(68, 42, 5, Math.PI / 5), YEL)))
      + T(100, 100, 0, 1, () => P(star(74, 46, 5, Math.PI / 5), ORANGE.fur, [0, 1, 2, 3, 4].map(i => `<g transform="rotate(${i * 72 + 36})">${F('M0-80L16-50Q0-42-16-50Z', YEL)}</g>`).join('') + F(E(0, 22, 22, 14), CREAM) + S('M0-42V-26M-11-40l3 12M11-40l-3 12M-46 6l12 1M46 6l-12 1', 5, ORANGE.dark), RED)
        + F('M-39-51L-41-34-27-39ZM39-51L41-34 27-39Z', PINK) + T(0, -2, 0, .92, () => G('cs-blink', 0, 5, EYES.big()) + F(E(-36, 16, 6, 4), RED, .5) + F(E(36, 16, 6, 4), RED, .5) + F('M-5 13H5C5 17 2 19 0 19-2 19-5 17-5 13Z', '#E26B86') + MOUTH.w())))
    + G('cs-orbit', 100, 100, T(178, 48, 15, .36, () => P(star(44, 21), YEL)) + T(20, 146, -10, .28, () => P(star(44, 21), PINK))),

  // Atkılı beyaz kedi, elinde yanan maytap
  maytap: () => {
    const rays = (n, a0, r1, r2, c, w) => S(Array.from({ length: n }, (_, i) => { const a = a0 + i * 2 * Math.PI / n, q = r2 * (i % 2 ? .72 : 1); return `M${f(42 + r1 * Math.cos(a))} ${f(92 + r1 * Math.sin(a))}L${f(42 + q * Math.cos(a))} ${f(92 + q * Math.sin(a))}`; }).join(''), w, c);
    const boom = (x, y, r, c, d) => G('cs-boom', x, y, S(Array.from({ length: 14 }, (_, i) => { const a = i * Math.PI / 7; return `M${f(x + r * .45 * Math.cos(a))} ${f(y + r * .45 * Math.sin(a))}L${f(x + r * Math.cos(a))} ${f(y + r * Math.sin(a))}`; }).join(''), 4, c) + Array.from({ length: 14 }, (_, i) => F(E(f(x + r * 1.180 * Math.cos(i * Math.PI / 7)), f(y + r * 1.180 * Math.sin(i * Math.PI / 7)), 2), CREAM)).join(''), `animation-delay:-${d}s`);
    return P(E(100, 100, 88), '#5A3D7C', F('M0 150C60 138 140 142 200 154V200H0Z', '#46306B') + S('M30 164h22M46 174h26M120 160h20', 3.500, YEL, .7), '#6FB7EE') + boom(74, 42, 24, PINK, 0) + boom(142, 34, 18, '#7FD0F0', .9) + boom(32, 52, 13, YEL, 1.500)
      + G('cs-bob', 130, 196, P('M88 190C84 160 104 144 132 144 162 144 180 160 176 190 150 200 112 200 88 190Z', WHITE.fur)
        + G('cs-laugh', 132, 150, T(130, 102, -8, .92, () => head({ ...WHITE, eye: 'squint', mouth: 'open', blink: false })))
        + P('M90 136C106 152 154 152 170 134 180 144 178 160 168 164 146 176 112 174 96 166 84 160 82 146 90 136Z', '#FF8FB6', S('M96 150C118 162 150 162 172 148M112 170C130 172 150 168 164 160', 3.500, '#D9588A')))
      + G('cs-wave', 92, 186, L('M52 158L43 98', 6) + S('M52 158L43 98', 2.500, '#D8D8D8') + FAT('M98 184C80 186 64 178 55 164', 25, WHITE.fur) + S('M47 160l5 5M53 154l5 5', 3.500, INK)
        + G('cs-hot', 42, 92, F(E(42, 92, 30), YEL, .35)) + G('cs-fa', 42, 92, rays(14, 0, 12, 36, YEL, 4)) + G('cs-fb', 42, 92, rays(14, .22, 10, 30, CREAM, 3.500)) + F(star(17, 8, 8).replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${f(+x + 42)} ${f(+y + 92)}`), CREAM)
        + [[26, 112, 0], [58, 116, .3], [38, 122, .6], [66, 104, .8]].map(([x, y, d]) => G('cs-fall', x, y, F(E(x, y, 2.800), YEL), `animation-delay:-${d}s`)).join(''));
  },

  // Kedi beynini fırlatır
  beyin: () => G('cs-swish', 80, 74, L('M82 52C94 58 104 70 108 84', 5) + L('M74 70C84 74 90 82 93 91', 5))
    + G('cs-lean', 138, 190, G('cs-tail', 166, 176, FAT('M164 178C186 180 192 162 184 148', 16, GREY.fur)) + T(38, 0, 0, 1, () => body(GREY.fur, GREY.dark))
      + T(140, 86, -5, .9, () => head({ ...GREY, eye: 'big', eyeArgs: [-6, -3], mouth: 'smile' })) + FAT('M156 138C150 148 142 150 134 146', 19, GREY.fur)
      + G('cs-throw', 118, 138, FAT('M120 140C106 136 94 126 86 112', 23, GREY.fur) + S('M78 112l5 4M84 106l4 5M91 104l2 6', 3.500, INK)))
    + G('cs-brain', 48, 50, T(48, 50, -10, 1, () => P('M-32 14C-44 8-42-8-32-12-32-26-14-32-6-26 2-34 20-32 24-22 36-22 42-8 36 2 42 14 30 24 18 20 10 28-6 28-12 20-20 26-32 22-32 14Z', PINK, '', '#D9668C') + S('M-6-26C-10-18-2-14-4-6-6 0-16-2-18 4M24-22C16-20 12-14 16-8 20-2 12 2 6 0M-32-12C-26-12-24-8-26-4M36 2C28 0 24 6 26 12M-12 20C-12 12-4 10 2 12 8 14 8 8 14 8', 4, '#C04E78') + S('M-24-14c2-4 5-6 9-7', 3.500, CREAM))),

  // Bizim kedi: sakızı şişirir, suratında patlar
  balon: () => G('cs-bob', 100, 190, T(0, 0, 0, 1, () => body('#C7D6F5', '')) + T(100, 82, 0, 1, () => head({ fur: '#C7D6F5', dark: '#8FA6DC', eye: 'dot', mouth: 'none' })))
    + G('cs-gum', 100, 108, T(0, 0, 0, 1, () => P('M72 100C76 90 88 96 96 95 106 90 118 90 126 98 134 104 128 112 131 120 130 129 121 126 118 122 114 132 106 128 102 124 97 134 88 132 86 122 78 126 70 122 73 113 69 108 69 104 72 100Z', PINK, S('M82 102c3-3 7-3 10-2', 4, CREAM)), .7))
    + G('cs-splat', 100, 112, T(100, 112, 0, 1, () => P(star(54, 32, 9), '#fff', '', YEL) + P(star(32, 20, 8), PINK)))
    + G('cs-bubble', 100, 104, P(E(100, 131, 33), PINK) + S('M112 107c8 3 13 8 15 15', 6, CREAM) + S('M129 130v3', 6, CREAM)),

  // Gökkuşağı: arkası parlar, ışınlar döner, bulutlar kayar
  gokkusagi: () => {
    const isin = (n, w, o) => F(Array.from({ length: n }, (_, i) => { const a = i * 2 * Math.PI / n; return `M100 84L${f(100 + 170 * Math.cos(a - w))} ${f(84 + 170 * Math.sin(a - w))} ${f(100 + 170 * Math.cos(a + w))} ${f(84 + 170 * Math.sin(a + w))}Z`; }).join(''), '#fff', o);
    const yigin = () => P('M-14 104C-6 92 16 92 22 106 38 102 48 116 42 128 58 128 66 142 58 154 74 154 82 170 74 180L70 204H-14Z', '#fff', '', '#D8C6F4') + S('M4 122c5-5 12-5 16 0M22 148c5-5 12-5 16 0M38 172c5-5 12-5 16 0M2 164c4-4 10-4 14 0', 4, '#D8C6F4');
    const ust = (x, y, s) => T(x, y, 0, s, () => P('M-24 12C-40 12-40-6-26-7-24-24-2-26 4-14 14-22 30-14 28-2 40-2 40 12 28 12Z', '#fff', '', '#D8C6F4'));
    return kart(F(KART, '#FFA9CE') + G('cs-ray', 100, 84, isin(12, .13, .45)) + G('cs-parla', 100, 84, F(E(100, 84, 62), '#fff', .35) + F(E(100, 84, 44), '#fff', .45))
      + ['#F0566B', '#FFA95E', '#FFD76A', '#7FDC9B', '#63CDF5', '#B49BEF'].map((c, i) => `<g transform="translate(100 88) scale(${f((1 - i * .062) * 100) / 100})">${S('M-76 40C-92-32-44-86 0-34 44-86 92-32 76 40', i ? 6.500 : 6.500, c)}</g>`).join('')
      + S('M24 128C8 56 56 2 100 54 144 2 192 56 176 128', 0, INK)
      + G('cs-suz', 0, 0, ust(34, 36, .56)) + G('cs-suz cs-late', 0, 0, ust(166, 32, .62))
      + G('cs-yuz', 0, 0, yigin()) + G('cs-yuz cs-ters', 0, 0, `<g transform="translate(200 0) scale(-1 1)">${yigin()}</g>`)
      + G('cs-nefes', 100, 180, T(28, 48, 0, .72, () => P(BODY, TABBY.fur, F(E(100, 152, 21, 48), '#FFF9F1') + S('M60 138l14 3M60 154l13 2M60 170l12 1M142 138l-14 3M142 154l-13 2M142 170l-12 1', 6, TABBY.dark)) + S('M100 164V189', 4.500, INK), .9)
        + T(100, 104, 0, .68, () => head({ ...TABBY, eye: 'big', mouth: 'w' }).replace('</g><path', F('M0-30C7-16 9-2 9 12H-9C-9-2-7-16 0-30Z', '#FFF9F1') + '</g><path'), .9))
      + G('cs-yuz cs-ters', 0, 0, P('M-14 184C-4 170 14 172 20 180 30 168 50 168 58 180 68 170 86 172 92 182 104 170 122 172 128 182 138 168 158 170 164 180 174 168 196 172 210 184V210H-14Z', '#fff', '', '#D8C6F4'))
      + [[58, 58, .6, 0], [146, 66, .7, 1], [122, 30, .5, 0], [50, 92, .5, 1]].map(a => pirilti(...a)).join(''));
  },

  // Kolaj kedi: disko topu döner, yıldızlar ve harfler oynar
  meow: () => {
    const harf = (x, y, r, h, c, k) => G('cs-wig' + (k ? ' cs-late' : ''), x, y, T(x, y, r, 1, () => P('M-13-15H13C15-15 16-14 16-12V12C16 14 15 15 13 15H-13C-15 15-16 14-16 12V-12C-16-14-15-15-13-15Z', c), .8) + (HALO ? '' : `<text x="${x}" y="${y + 8}" transform="rotate(${r} ${x} ${y})" text-anchor="middle" font-family="Poppins, 'Arial Black', sans-serif" font-weight="800" font-size="23" fill="${INK}">${h}</text>`));
    const yil = (x, y, r, s, c, k) => G('cs-tw' + (k ? ' cs-late' : ''), x, y, T(x, y, r, s, () => P(star(44, 23), c) + S('M-14-10c2-5 5-8 10-10', 4 / s, CREAM)));
    const id = 'cs' + (++uid), disko = HALO ? P(E(170, 52, 24), '#fff') : `<clipPath id="${id}"><path d="${E(0, 0, 24)}"/></clipPath><g transform="translate(170 52)"><g clip-path="url(#${id})"><g class="cs-disko">${diskoSerit()}</g></g><path d="${E(0, 0, 24)}" fill="none" stroke="${INK}" stroke-width="5"/></g>`;
    const c = GREY.fur, pati = d => S(d, 3.500, INK);
    return cicek(22, 74, 0, .82) + cicek(166, 96, 20, .72, '#FFD9A8', 1) + yil(94, 12, -8, .3, LILAC, 1)
      + G('cs-bob', 100, 190, G('cs-pat', 84, 122, FAT('M86 126C66 124 46 114 32 104', 24, c) + pati('M27 97l5 4M24 104l6 2M26 111l6-1'))
        + G('cs-pat cs-late', 130, 118, FAT('M126 120C146 118 164 122 182 132', 24, c) + pati('M188 124l-5 4M191 131l-6 1M188 138l-6-2'))
        + P('M72 104C64 124 72 146 92 154 116 162 142 148 146 126 148 108 132 98 110 96 92 94 78 96 72 104Z', c, S('M70 132l16 3M76 146l15 0M142 128l-15 5M134 142l-14 3', 6, GREY.dark) + F(E(104, 136, 16, 16), CREAM))
        + G('cs-pat', 92, 146, FAT('M96 146C108 160 124 166 142 162', 26, c) + pati('M147 155l-5 3M150 162l-6 0M147 169l-5-3'))
        + G('cs-merak', 98, 112, T(97, 74, -8, .92, () => head({ ...GREY, eye: 'ela', mouth: 'smile' })))
        + P('M69 106C82 122 116 122 129 104L133 113C119 134 80 136 66 116Z', '#5BD0C4', S('M82 120l3-6M96 124l1-6M111 122l-2-6', 3, CREAM)) + G('cs-tail', 104, 124, T(105, 134, 0, .62, () => P('M-12-8L-9-17-3-12H3L9-17 12-8C15 6 8 12 0 12-8 12-15 6-12-8Z', YEL, '', ORA))))
      + disko + [[146, 26, .6, 0], [196, 80, .6, 1]].map(a => pirilti(...a)).join('')
      + yil(24, 154, -10, .5, LILAC) + yil(180, 160, 14, .42, YEL, 1) + harf(20, 32, -8, 'M', '#FFF6E6') + harf(52, 18, 6, 'E', PINK, 1) + harf(92, 182, -7, 'O', BLUE, 1) + harf(128, 184, 7, 'W', '#FFF6E6');
  },

  // Önce gözü kapalı büyük yüz belirir, sonra kendisi
  hayal: () => kart(F(KART, '#FF9FCB') + F(E(80, 78, 74), '#FFB9D9') + F(E(80, 78, 52), '#FFD0E5') + [[150, 40, 9], [172, 120, 12], [40, 170, 10], [104, 168, 6]].map(([x, y, q]) => F(E(x, y, q), '#fff', .3)).join('')
    + cicek(168, 38, 0, .62) + cicek(148, 66, 24, .42, '#fff', 1) + cicek(24, 124, 10, .5, '#fff', 1) + cicek(46, 160, 40, .66) + cicek(180, 84, 15, .44, '#FFD9A8') + cicek(84, 176, 5, .4, '#fff', 1)
    + G('cs-hayal', 78, 78, T(78, 84, -7, 1.180, () => head({ ...ORANGE, eye: 'happy', mouth: 'blep', blink: false })))
    + G('cs-kendi', 140, 184, T(68, 52, 0, .7, () => G('cs-tail', 126, 176, FAT('M124 178C148 180 156 162 148 146', 17, ORANGE.fur)) + body(ORANGE.fur, ORANGE.dark), .9) + T(138, 108, 0, .64, () => head({ ...ORANGE, eye: 'ela', mouth: 'smile' }), .9))
    + [[30, 34, 1, 0], [124, 30, .6, 1], [22, 82, .6, 1], [104, 152, .8, 0], [182, 142, .7, 0]].map(a => pirilti(...a)).join('')),

  // Dönen dünyayı yalayan kedi
  dunya: () => {
    const kedi = G('cs-yalar', 100, 116, T(100, 74, 0, .98, () => head({ ...GREY, eye: 'happy', mouth: 'none', blink: false })));
    if (HALO) return P(KART, '#fff') + kedi;
    const id = 'cs' + (++uid), patiler = FAT('M46 108C42 118 44 126 52 132', 27, GREY.fur) + S('M48 140l3-6M56 142l1-7M63 139l-2-6', 3.500, INK);
    const dil = P('M89 97H111C112 108 113 116 110 121 106 128 94 128 90 121 87 116 88 108 89 97Z', '#FF8FA3', '', '#D9587A') + S('M100 100V114', 3.500, '#D9587A');
    return `<clipPath id="${id}"><path d="${KART}"/></clipPath><g clip-path="url(#${id})">` + F(KART, '#5A4FA0') + F('M10 14H190V60C140 84 70 78 10 48Z', '#6C60B8') + [[26, 36, 2.500], [44, 66, 1.800], [22, 88, 2.200], [168, 30, 2.200], [178, 62, 2.600], [160, 86, 1.800], [34, 108, 1.800], [180, 104, 2]].map(([x, y, q], i) => G('cs-tw' + (i % 2 ? ' cs-late' : ''), x, y, F(E(x, y, q), CREAM))).join('') + pirilti(40, 42, .8) + pirilti(166, 52, .6, 1) + F(E(100, 214, 114), '#BDEBFF', .5) + '</g>' + kedi
      + `<g clip-path="url(#${id})">` + F(E(100, 214, 104), '#5DBDF0')
      + G('cs-don', 100, 214, `<g transform="translate(100 214)"><path d="${karaYolu}" fill="#8FDC8B" stroke="#3FA06A" stroke-width="3.500"/>` + F(E(0, 0, 9), '#fff') + S(Array.from({ length: 13 }, (_, i) => { const a = i * .4833, q = 62 + (i * 17) % 34; return `M${f(q * Math.cos(a))} ${f(q * Math.sin(a))}A${q} ${q} 0 0 1 ${f(q * Math.cos(a + .2))} ${f(q * Math.sin(a + .2))}`; }).join(''), 6, '#fff', .92) + '</g>')
      + S('M26 150A98 98 0 0 1 60 122', 5, CREAM, .8) + S(E(100, 214, 104), 5, INK) + patiler + `<g transform="translate(200 0) scale(-1 1)">${patiler}</g></g>`
      + G('cs-yalar', 100, 116, G('cs-dil', 100, 98, dil) + S('M84 97C89 102 96 101 100 95 104 101 111 102 116 97', 4, INK))
      + `<path d="M10 100V146C10 174 24 188 52 188H148C176 188 190 174 190 146V56C190 28 176 14 148 14H146M54 14H52C24 14 10 28 10 56V100" fill="none" stroke="${INK}" stroke-width="5"/>`;
  },

  // ——— Sabitler ———
  gg: () => T(100, 150, 0, 1, () => P(star(62, 44, 11), YEL, '', ORA)) + T(100, 78, -4, 1.050, () => head({ ...ORANGE, eye: 'shade', mouth: 'smile', blink: false })) + TXT(100, 176, 66, 'GG', PINK, -5),
  hadi: () => T(100, 92, 0, 1, () => P(star(92, 66, 12), RED, F(star(74, 54, 12), '#FF7F8E'), '#9B2748')) + T(100, 86, 0, .98, () => head({ ...TABBY, eye: 'gtlt', mouth: 'open', blink: false })) + TXT(100, 180, 48, 'HADİ!', YEL, -6),
  afk: () => T(94, 118, -6, .98, () => head({ ...WHITE, eye: 'closed', mouth: 'w', blink: false })) + P('M22 146H178C184 146 187 150 186 156L182 178C181 184 178 186 172 186H28C22 186 19 184 18 178L14 156C13 150 16 146 22 146Z', '#F6D9E2', '', BLUE) + T(0, 0, 0, 1, () => [0, 1, 2, 3, 4, 5, 6].map(i => P(`M${27 + i * 21} 152h15v11h-15Z`, i === 2 ? RED : i === 5 ? YEL : '#fff')).join('') + P('M62 168h76v11h-76Z', '#fff'), .6) + TXT(146, 62, 34, 'z', '#7FD0F0', 10) + TXT(168, 40, 46, 'Z', '#7FD0F0', 12) + TXT(52, 58, 30, 'AFK', PINK, -12),
  kalp: () => T(100, 72, 0, 1, () => head({ fur: PINK, dark: '#E4708F', eye: 'happy', mouth: 'w', blink: false, ear: CREAM })) + T(100, 142, 0, 2.100, () => P(HEART, RED) + S('M-15-10c1-4 3-5 6-5', 2.600, CREAM)) + FAT('M46 116C52 130 60 136 70 136', 23, PINK) + FAT('M154 116C148 130 140 136 130 136', 23, PINK) + S('M66 130v7M73 131v6M134 130v7M127 131v6', 3.500, INK),
  agla: () => P('M20 178C30 162 170 162 180 178 186 192 14 192 20 178Z', '#8FD6F7', '', '#5AB6E6') + T(100, 98, 0, 1.180, () => head({ ...GREY, eye: 'big', mouth: 'frown', blink: false })) + ['M64 112C54 128 52 152 58 172 68 178 78 174 80 166 80 146 76 128 74 114Z', 'M136 112C146 128 148 152 142 172 132 178 122 174 120 166 120 146 124 128 126 114Z'].map(d => P(d, '#BDEBFF', '', '#5AB6E6')).join(''),
  sinir: () => [[30, 40, -30], [170, 40, 30]].map(([x, y, r]) => T(x, y, r, .9, () => P('M-14 14C-28 10-24-6-12-6-12-22 12-22 14-8 28-6 26 12 12 14Z', '#fff'))).join('') + T(100, 106, 0, 1.220, () => head({ fur: '#FF7F86', dark: '#C93A55', cream: false, eye: 'grumpy', mouth: 'frown', blink: false, ear: '#FFC2C8' })) + T(150, 72, 8, 1, () => S('M-10-4C-4-4-4-4-4-10M10-4C4-4 4-4 4-10M-10 4C-4 4-4 4-4 10M10 4C4 4 4 4 4 10', 5.500, '#8E1F3C')),
  sok: () => T(92, 112, 0, 1.160, () => head({ ...ORANGE, eye: 'big', mouth: 'o', blink: false })) + L('M40 38L30 20M64 28L60 8', 6) + TXT(128, 50, 54, 'NE?!', '#7FD0F0', 8),
  tamam: () => T(88, 96, -4, 1.120, () => head({ fur: '#C7D6F5', dark: '#8FA6DC', eye: 'wink', mouth: 'smile', blink: false })) + FAT('M152 182C156 164 154 150 152 138', 38, '#C7D6F5') + S('M143 124v11M153 121v11M163 125v10', 4, INK) + T(152, 92, 0, 1, () => S('M-14-2l0 0', 0, INK)) + TXT(84, 184, 38, 'TAMAM', MINT, -4),
};

const META = [
  // emoji: bu çıkartmayı tanımayan eski sürümde ve düz yazıda (yanıt, yedek) görünen karşılık
  ['dans', 'Dans', 1, '💃'], ['konfeti', 'Konfeti', 1, '🎉'], ['taht', 'Tahtın sahibi', 1, '👑'], ['muzik', 'Müzik', 1, '🎧'], ['cayir', 'Çayır', 1, '🌿'], ['yildiz', 'Yıldız kedi', 1, '⭐'], ['maytap', 'Maytap', 1, '🎇'], ['beyin', 'Beynim gitti', 1, '🧠'], ['balon', 'Sakız', 1, '🫧'],
  ['gokkusagi', 'Gökkuşağı', 1, '🌈'], ['meow', 'Meow', 1, '🐱'], ['hayal', 'Hayal', 1, '🌸'], ['dunya', 'Dünya benim', 1, '🌍'],
  ['gg', 'GG', 0, '🏆'], ['hadi', 'Hadi!', 0, '🔥'], ['afk', 'AFK', 0, '💤'], ['tamam', 'Tamam', 0, '👍'], ['kalp', 'Kalp', 0, '❤️'], ['agla', 'Ağlıyorum', 0, '😭'], ['sinir', 'Sinir', 0, '😡'], ['sok', 'Ne?!', 0, '😱'],
];
export const STICKERS = META.map(([id, label, moves, emoji]) => ({ id, label, moves: !!moves, emoji }));
const BY_ID = Object.fromEntries(STICKERS.map(s => [s.id, s]));
export const getSticker = id => (Object.hasOwn(BY_ID, id) ? BY_ID[id] : null);

export const stickerText = d => { const s = getSticker(d?.id); return s ? `${s.emoji} ${s.label}` : String(d?.emoji || '').slice(0, 8); };

const cache = {};
export const stickerSvg = id => {
  if (!cache[id]) { HALO = true; const h = ART[id](); HALO = false; cache[id] = `<g>${h}</g><g>${ART[id]()}</g>`; }
  const u = '-' + (++uid); // kırpma kimlikleri her örnekte benzersiz
  return cache[id].replace(/id="(cs\d+)"/g, `id="$1${u}"`).replace(/url\(#(cs\d+)\)/g, `url(#$1${u})`);
};
