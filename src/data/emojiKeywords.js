// Emoji araması için Türkçe anahtar kelimeler (ilk kelimeler en yaygın aranan karşılıklar)
const KEYWORDS = {
  '😀 😃 😄 😁 😆 😊 🙂': 'gülen gülme mutlu sevinç',
  '😂 🤣 😅': 'gülmek kahkaha komik lol random',
  '😍 🥰 😘 😗 😙 😚': 'aşk sevgi öpücük seviyorum kalp',
  '😎 🤓 🧐': 'havalı gözlük cool',
  '🤔 🤨 😐 😑 😶': 'düşünme şüphe hmm sessiz',
  '😢 😭 🥺 😞 😔 😿 😥 😓': 'ağlama üzgün üzülmek gözyaşı',
  '😡 😠 🤬 😤 👿 😈': 'kızgın sinirli öfke küfür şeytan',
  '😱 😨 😰 😳 😲 😮 😯': 'korku şok şaşkın şaşırma',
  '😴 😪 🥱 🤤': 'uyku uyuma yorgun esneme',
  '🤢 🤮 🤧 😷 🤒 🤕': 'hasta mide kusma maske',
  '🤯 🥴 😵': 'beyin patlama sersem',
  '🥳 🎉 🎊': 'parti kutlama doğum günü tebrik',
  '💀 ☠️ 👻 🎃': 'ölüm kafatası iskelet hayalet öldüm',
  '💩 🤡 👽 👾 🤖 👹 👺': 'kaka palyaço uzaylı robot canavar',
  '👍 👌 ✌️ 🤞 🤟 🤘 🤙': 'tamam beğen onay iyi süper',
  '👎 ✋ 🤚': 'kötü beğenme dur',
  '👋 🙌 👏 🤝 🙏': 'selam merhaba alkış teşekkür dua anlaşma',
  '💪 👊 ✊ 🤛 🤜 🦾': 'güç kas yumruk',
  '👀 👁️ 👂 👃 👄 👅 🧠': 'göz kulak burun ağız dil beyin',
  '🐱 🐈 😺 😸 😹 😻': 'kedi',
  '🐶 🐕 🐺 🦊': 'köpek kurt tilki',
  '🐸': 'kurbağa pepe', '🦆 🐤 🐦 🐧 🐓 🦅 🦉': 'ördek kuş penguen tavuk kartal baykuş',
  '🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐵 🐒 🐰 🐭 🐹': 'ayı panda koala kaplan aslan inek domuz maymun tavşan fare hayvan',
  '🐍 🦎 🐙 🐟 🐬 🐳 🐋 🦄 🐴 🐑': 'yılan ahtapot balık yunus balina at tekboynuz koyun',
  '🔥 💥 ⚡': 'ateş alev patlama yandı şimşek hızlı',
  '⭐ 🌟 ✨ 🌙 ☀️ 🌈 ❄️ 🌊': 'yıldız ay güneş gökkuşağı kar deniz dalga parıltı',
  '🌸 🌺 🌹 🌷 🌻 🌴 🌳': 'çiçek gül lale ağaç palmiye',
  '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💔 💕 💖 💗 💘 💝 💞 💓': 'kalp sevgi aşk kırık',
  '🍕 🍔 🍟 🌭 🌮 🥙 🍗 🍖': 'pizza hamburger patates yemek döner tavuk et aç',
  '🍎 🍓 🍉 🍌 🍇 🍑 🍒 🍍 🥝': 'meyve elma çilek karpuz muz üzüm şeftali kiraz',
  '🍰 🧁 🍦 🍩 🍪 🍫 🍭 🍬': 'tatlı pasta dondurma kurabiye çikolata şeker',
  '☕ 🍵 🥤 🍺 🍻 🍷 🧃': 'kahve çay kola içecek bira',
  '🎮 🕹️ 👾 🎯 🎲 🏆 🥇': 'oyun gamer konsol hedef zar kupa kazanma birinci',
  '⚽ 🏀 🏈 🎾 🏐': 'top futbol basketbol tenis spor maç',
  '🎧 🎵 🎶 🎤 🎸 🎹': 'müzik kulaklık şarkı mikrofon gitar',
  '🚀 🚗 🏎️ ✈️ 🚁': 'roket araba uçak hızlı',
  '👑 💎 💰 💸': 'kral taç elmas para zengin',
  '⚔️ 🗡️ 🛡️ 🔫 💣 🏹': 'kılıç silah savaş kalkan bomba ok',
};

const fold = (s) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');

const INDEX = Object.entries(KEYWORDS).map(([emojis, words]) => ({
  emojis: emojis.split(' '),
  words: fold(words).split(' '),
}));

/** Önce kelimesi aramayla başlayanlar, sonra kategori adı eşleşenler. Emojinin kendisi de aranabilir. */
export function searchEmojis(query, categories) {
  const q = fold(query.trim());
  if (!q) return [];
  const found = new Set();
  INDEX.forEach(e => { if (e.words.some(w => w.startsWith(q))) e.emojis.forEach(x => found.add(x)); });
  categories.forEach(c => {
    if (q.length > 2 && fold(c.name).includes(q)) c.emojis.forEach(x => found.add(x));
    c.emojis.forEach(x => { if (query.includes(x)) found.add(x); });
  });
  return [...found];
}
