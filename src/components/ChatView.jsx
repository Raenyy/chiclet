import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, UserPlus, Sticker, Mic, PhoneCall, Video, Search, LogOut } from 'lucide-react';
import { askRealAi } from '../services/AiBotService';
import { subscribeToThemeChanges } from '../services/ThemeService';
import { p2pService, newId } from '../services/P2PService';
import InviteModal from './InviteModal.jsx';
import PngIcon from './PngIcon.jsx';
import EmojiIcon from '../assets/EmojiIcon.png';

const EMOJI_CATEGORIES = [
  { id: 'smileys', name: '😀 Duygular', icon: '😀', emojis: ['😀','😃','😄','😁','😆','😅','😂','🤣','😊','😇','🙂','🙃','😉','😌','😍','🥰','😘','😗','😙','😚','😋','😛','😜','🤪','😝','🤑','🤗','🤭','🤫','🤔','🤐','🤨','😐','😑','😶','😏','😒','🙄','😬','🤥','😔','😪','🤤','😴','😷','🤒','🤕','🤢','🤮','🤧','🥵','🥶','🥴','😵','🤯','🤠','🥳','🥸','😎','🤓','🧐','😕','😟','🙁','😮','😯','😲','😳','🥺','😦','😧','😨','😰','😥','😢','😭','😱','😖','😣','😞','😓','😩','😫','🥱','😤','😡','😠','🤬','😈','👿','💀','💩','🤡','👹','👺','👻','👽','👾','🤖'] },
  { id: 'gestures', name: '👍 El & Beden', icon: '👍', emojis: ['👋','🤚','✋','🖖','👌','🤌','🤏','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','👇','☝️','👍','👎','✊','👊','🤛','🤜','👏','🙌','👐','🤲','🤝','🙏','✍️','💅','🤳','💪','🦾','🦿','🦵','🦶','👂','🦻','👃','🧠','👀','👁️','👅','👄'] },
  { id: 'animals', name: '🐶 Hayvanlar', icon: '🐶', emojis: ['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🐓','🐧','🐦','🐤','🦆','🦅','🦉','🦇','🐺','🐗','🐴','🦄','🐍','🦎','🐙','🐟','🐬','🐳','🐋','🐒','🐑','🐏','🦌','🐕','🐈','🌴','🌳','🌸','🌺','🌹','🌷','🌻','⭐','🌟','✨','⚡','🔥','🌈','☀️','❄️','🌊'] },
  { id: 'food', name: '🍕 Yiyecek', icon: '🍕', emojis: ['🍏','🍎','🍐','🍊','🍋','🍌','🍉','🍇','🍓','🫐','🍈','🍒','🍑','🥭','🍍','🥥','🥝','🍅','🍆','🥑','🥦','🥬','🥒','🌽','🥕','🧄','🧅','🥔','🍠','🥐','🥖','🍞','🥨','🥯','🧀','🥚','🍳','🧈','🥞','🧇','🥓','🥩','🍗','🍖','🌭','🍔','🍟','🍕','🫓','🥪','🥙','🧆','🌮','🌯','🫔','🥗','🥘','🫕','🥫','🍝','🍜','🍲','🍛','🍣','🍱','🥟','🍤','🍙','🍚','🍘','🍥','🥠','🥮','🍢','🍡','🍧','🍨','🍦','🥧','🧁','🍰','🎂','🍮','🍭','🍬','🍫','🍿','🍩','🍪','🌰','🥜','🍯','🥛','🍼','☕','🫖','🍵','🧃','🥤','🧋','🫙','🍶','🍺','🍻','🥂','🍷','🥃','🍸','🍹','🧊'] },
  { id: 'gaming', name: '🎮 Oyun', icon: '🎮', emojis: ['⚽','🏀','🏈','⚾','🥎','🎾','🏐','🏉','🥏','🎱','🨀','🏓','🏸','🏒','🏑','🥍','🏏','🨃','🥅','⛳','🨁','🏹','🎣','🤿','🥊','🥋','🎽','🛹','🛼','🛷','⛸️','🥌','🏆','🥇','🥈','🥉','🏅','🎫','🎪','🤹','🎭','🎨','🎬','🎤','🎧','🎼','🎹','🥁','🎷','🎺','🎸','🪕','🎻','🎲','♟️','🎯','🎳','🎮','🕹️','🎰','🧩'] },
  { id: 'hearts', name: '❤️ Kalpler', icon: '❤️', emojis: ['❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❣️','💕','💞','💓','💗','💖','💘','💝','💟','✔️','❌','⭕','🛑','⛔','📛','🚫','💯','💢','♨️','⚠️','🚸','🔔','♻️','✅','❎','🌐','💠','🌀','💤','🏧','♿','🅿️','🛂','🛃','🛄','🛅','🚹','🚺','🚼','⚧️','🚻','🚮','🎦','📶','🔴','🟠','🟡','🟢','🔵','🟣','🟤','⚫','⚪','🟥','🟧','🟨','🟩','🟦','🟪','🟫','⬛','⬜','◼️','◻️','◾','◽','▪️','▫️','🔶','🔷','🔸','🔹','🔺','🔻','🔘','🔳','🔲'] }
];

const DEFAULT_STICKERS = [
  { id: 's1', emoji: '🐸', label: 'Pepe' },
  { id: 's2', emoji: '🦆', label: 'Duck' },
  { id: 's3', emoji: '🐱', label: 'Kedi' },
  { id: 's4', emoji: '🌚', label: 'Moon' },
  { id: 's5', emoji: '💅', label: 'Sassy' },
  { id: 's6', emoji: '🧠', label: 'Big Brain' },
  { id: 's7', emoji: '🤡', label: 'Clown' },
  { id: 's8', emoji: '👺', label: 'Goblin' },
];

const nowTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const TYPING_SEND_INTERVAL = 1500; // "yazıyor" sinyali en fazla bu sıklıkta gönderilir
const TYPING_TTL = 3500;            // sinyal gelmezse bu süre sonra gösterge kaybolur

export default function ChatView({
  user, isMiniMode, currentTheme, opacity = 0.88,
  callMode, isVoicePanelVisible = false, onShowVoicePanel,
  onJoinCall,
  onIncomingMessage,
  onRegisterExport,
  pendingIncomingCall,
  onAcceptIncomingCall,
  onDeclineIncomingCall
}) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isAiTyping, setIsAiTyping] = useState(false);
  const [showEmojiPanel, setShowEmojiPanel] = useState(false);
  const [activeEmojiTab, setActiveEmojiTab] = useState('smileys');
  const [emojiSearch, setEmojiSearch] = useState('');
  const [showStickerPanel, setShowStickerPanel] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [typingPeers, setTypingPeers] = useState({}); // username -> expiresAt
  const [replyingTo, setReplyingTo] = useState(null);
  const lastTypingSentRef = useRef(0);
  const typingStopTimerRef = useRef(null);
  const inputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const listRef = useRef(null);
  const emojiPanelRef = useRef(null);
  const stickerPanelRef = useRef(null);
  const emojiBtnRef = useRef(null);
  const stickerBtnRef = useRef(null);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const notifyRef = useRef(onIncomingMessage);
  notifyRef.current = onIncomingMessage;

  const isVoiceConnected = callMode === 'voice';
  const activeTypers = Object.keys(typingPeers);

  const addMessage = (msg, fromOthers = false) => {
    setMessages(prev => [...prev, { id: newId(), time: nowTime(), ...msg }]);
    if (fromOthers) notifyRef.current?.();
  };
  const addSystem = (text, { sender = null, icon = '📌', fromOthers = false } = {}) =>
    addMessage({ type: 'system', sender, text, icon }, fromOthers);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, isAiTyping, activeTypers.length]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (showEmojiPanel && emojiPanelRef.current && !emojiPanelRef.current.contains(e.target) && !emojiBtnRef.current?.contains(e.target)) setShowEmojiPanel(false);
      if (showStickerPanel && stickerPanelRef.current && !stickerPanelRef.current.contains(e.target) && !stickerBtnRef.current?.contains(e.target)) setShowStickerPanel(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showEmojiPanel, showStickerPanel]);

  const [connectedPeerCount, setConnectedPeerCount] = useState(() => p2pService.getConnectedPeers().length);

  // Odaya ben katıldım → sadece bende "Odaya katıldınız"
  useEffect(() => {
    const handleJoined = () => {
      setConnectedPeerCount(p2pService.getConnectedPeers().length);
      addSystem('Odaya katıldınız!', { icon: '✅' });
    };
    window.addEventListener('chiclet-joined-room', handleJoined);
    return () => window.removeEventListener('chiclet-joined-room', handleJoined);
  }, []);

  const handleLeaveChatRoom = () => p2pService.leaveRoom();

  // Arama daveti gönder (sesli/görüntülü paneldeki "Davet Et" butonları)
  useEffect(() => {
    const onSendInvite = (e) => {
      const mode = e.detail === 'voice' ? 'voice' : 'video';
      const label = mode === 'voice' ? 'sesli' : 'görüntülü';
      if (p2pService.getConnectedPeers().length === 0) {
        addSystem('Davet edilecek kimse yok — önce "Davet Et" ile birini odaya çağır.', { icon: 'ℹ️' });
        return;
      }
      p2pService.sendCallInvite(mode);
      addSystem(`Odaya ${label} sohbet daveti gönderdin.`, { icon: '👋' });
    };
    window.addEventListener('chiclet-send-call-invite', onSendInvite);
    return () => window.removeEventListener('chiclet-send-call-invite', onSendInvite);
  }, []);

  useEffect(() => {
    p2pService.init(user);
    const unsubMsg = p2pService.onMessage((data, fromPeerId) => {
      const replyData = { replyToId: data.replyToId, replyToSender: data.replyToSender, replyToText: data.replyToText };
      switch (data?.type) {
        case 'CHAT_MESSAGE':
          setTypingPeers(prev => { if (!(data.sender in prev)) return prev; const n = { ...prev }; delete n[data.sender]; return n; });
          addMessage({ id: data.id || newId(), sender: data.sender || 'Arkadaş', text: String(data.text ?? '').slice(0, 4000), type: 'text', time: data.time || nowTime(), isUser: false, isAi: !!data.isAi, ...replyData }, true);
          break;
        case 'STICKER_MESSAGE':
          addMessage({ id: data.id || newId(), sender: data.sender || 'Arkadaş', type: 'sticker', stickerData: data.stickerData, time: data.time || nowTime(), isUser: false, ...replyData }, true);
          break;
        case 'CALL_INVITE':
          addMessage({ id: data.id || newId(), sender: data.sender || 'Arkadaş', type: 'call_invite', mode: data.mode === 'voice' ? 'voice' : 'video', senderPeerId: fromPeerId }, true);
          break;
        case 'CALL_DECLINED':
          addSystem('aramanı reddetti.', { sender: data.username || 'Arkadaş', icon: '📵', fromOthers: true });
          break;
        case 'TYPING_STATUS': {
          const name = data.username;
          if (!name) break;
          setTypingPeers(prev => {
            const n = { ...prev };
            if (data.isTyping) n[name] = Date.now() + TYPING_TTL; else delete n[name];
            return n;
          });
          break;
        }
        default: break;
      }
    });
    // Katılma: sadece odadakilere (karşı tarafa) "X odaya katıldı" — katılan kişide tekrar etmez
    const unsubJoin = p2pService.onPeerJoin((peerId, remoteUser, meta) => {
      setConnectedPeerCount(p2pService.getConnectedPeers().length);
      if (meta?.inbound) addSystem('odaya katıldı 🎉', { sender: remoteUser || 'Arkadaş', icon: '👋', fromOthers: true });
    });
    // Ayrılma: ayrılan kişide "Odadan ayrıldınız", diğerlerinde "X odadan ayrıldı" — her biri tek sefer
    const unsubLeave = p2pService.onPeerLeave((peerId, remoteUser, meta) => {
      setConnectedPeerCount(p2pService.getConnectedPeers().length);
      if (meta?.self) addSystem('Odadan ayrıldınız.', { icon: '🚪' });
      else addSystem('odadan ayrıldı.', { sender: remoteUser || 'Arkadaş', icon: '🚪', fromOthers: true });
    });
    return () => { unsubMsg(); unsubJoin(); unsubLeave(); };
  }, [user]);

  // Süresi dolan "yazıyor" göstergelerini temizle
  useEffect(() => {
    if (activeTypers.length === 0) return;
    const t = setInterval(() => {
      const now = Date.now();
      setTypingPeers(prev => {
        const n = {};
        Object.entries(prev).forEach(([k, exp]) => { if (exp > now) n[k] = exp; });
        return Object.keys(n).length === Object.keys(prev).length ? prev : n;
      });
    }, 500);
    return () => clearInterval(t);
  }, [activeTypers.length]);

  // Sohbet yedekleme (.txt olarak kaydet)
  useEffect(() => {
    onRegisterExport?.(() => {
      const lines = messagesRef.current.map(m => {
        if (m.type === 'system') return `[${m.time}] * ${m.sender ? '@' + m.sender + ' ' : ''}${m.text}`;
        if (m.type === 'call_invite') return `[${m.time}] * @${m.sender} ${m.mode === 'voice' ? 'sesli' : 'görüntülü'} sohbete davet etti`;
        const body = m.type === 'sticker' ? `[çıkartma ${m.stickerData?.emoji || ''}]` : m.text;
        const reply = m.replyToSender ? ` (↩ @${m.replyToSender}: ${m.replyToText || ''})` : '';
        return `[${m.time}] ${m.isAi ? '@ai' : m.sender}${reply}: ${body}`;
      });
      const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
      const header = `Chiclet sohbet yedeği — ${new Date().toLocaleString()}\nKullanıcı: @${user}\n${'—'.repeat(40)}\n`;
      const blob = new Blob([header + lines.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `chiclet-sohbet-${stamp}.txt`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      return messagesRef.current.length;
    });
  }, [user, onRegisterExport]);

  const prevThemeIdRef = useRef(currentTheme?.id);
  useEffect(() => {
    if (prevThemeIdRef.current && prevThemeIdRef.current !== currentTheme?.id) {
      addSystem('duvar kağıdını değiştirdi', { sender: user || 'Sen', icon: '🎨' });
    }
    prevThemeIdRef.current = currentTheme?.id;
  }, [currentTheme?.id, user]);

  useEffect(() => {
    const unsubscribe = subscribeToThemeChanges((newTheme, byUser) => {
      if (byUser && byUser !== user) addSystem('duvar kağıdını değiştirdi', { sender: byUser, icon: '🎨', fromOthers: true });
    });
    return unsubscribe;
  }, [user]);

  // Kısayollar: "/" mesaj kutusuna odaklar, Alt+E emoji, Alt+S çıkartma (bir yazı alanındayken çalışmaz)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.closest?.('input, textarea, [contenteditable="true"]')) return;
      if (e.key === '/') { e.preventDefault(); inputRef.current?.focus(); }
      if (e.altKey && (e.key === 'e' || e.key === 'E')) { e.preventDefault(); setShowEmojiPanel(prev => !prev); setShowStickerPanel(false); }
      if (e.altKey && (e.key === 's' || e.key === 'S')) { e.preventDefault(); setShowStickerPanel(prev => !prev); setShowEmojiPanel(false); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleEmojiClick = (emoji) => { setInputText(prev => prev + emoji); inputRef.current?.focus(); };

  const handleTyping = (value) => {
    setInputText(value);
    const now = Date.now();
    if (value.trim() && now - lastTypingSentRef.current > TYPING_SEND_INTERVAL) {
      lastTypingSentRef.current = now;
      p2pService.broadcastTyping(true);
    }
    clearTimeout(typingStopTimerRef.current);
    typingStopTimerRef.current = setTimeout(() => {
      lastTypingSentRef.current = 0;
      p2pService.broadcastTyping(false);
    }, value.trim() ? 2500 : 0);
  };

  const scrollToMessage = (id) => {
    const el = listRef.current?.querySelector(`[data-msg-id="${CSS.escape(String(id))}"]`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.remove('chiclet-msg-flash'); void el.offsetWidth; el.classList.add('chiclet-msg-flash');
  };

  const sendMessage = async (text, type = 'text', stickerData = null) => {
    if (!text.trim() && !stickerData) return;
    const msgId = newId();
    const msgTime = nowTime();
    const replyData = replyingTo ? { replyToId: replyingTo.id, replyToSender: replyingTo.sender, replyToText: replyingTo.text?.slice(0, 80) } : {};
    const newMsg = { id: msgId, sender: user || 'Sen', text, type, stickerData, time: msgTime, isUser: true, ...replyData };
    setMessages(prev => [...prev, newMsg]);
    setInputText(''); setShowEmojiPanel(false); setShowStickerPanel(false); setReplyingTo(null);
    clearTimeout(typingStopTimerRef.current);
    lastTypingSentRef.current = 0;
    p2pService.broadcastTyping(false);
    if (type === 'sticker') { p2pService.broadcast({ type: 'STICKER_MESSAGE', id: msgId, sender: user || 'Sen', stickerData, time: msgTime, ...replyData }); }
    else { p2pService.broadcast({ type: 'CHAT_MESSAGE', id: msgId, sender: user || 'Sen', text, time: msgTime, ...replyData }); }
    if (text.toLowerCase().includes('@ai')) {
      setIsAiTyping(true);
      const prompt = text.replace(/@ai/gi, '').trim() || text;
      const aiResponse = await askRealAi(prompt);
      const aiMsg = { id: newId(), sender: '@ai', text: aiResponse, type: 'text', time: nowTime(), isAi: true };
      setMessages(prev => [...prev, aiMsg]);
      p2pService.broadcast({ type: 'CHAT_MESSAGE', ...aiMsg });
      setIsAiTyping(false);
    }
  };

    const currentCategory = EMOJI_CATEGORIES.find(c => c.id === activeEmojiTab) || EMOJI_CATEGORIES[0];
  const displayedEmojis = emojiSearch.trim() ? EMOJI_CATEGORIES.flatMap(c => c.emojis) : currentCategory.emojis;

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative', minHeight: 0 }}>
      {/* Üst Kullanıcı Adı ve Davet Barı (Her zaman duvar kağıdının üstünde ve temiz) */}
      {!isMiniMode && !(isVoiceConnected && isVoicePanelVisible) && (
        <div style={{ padding: '8px 14px 4px 14px', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexShrink: 0, position: 'relative', zIndex: 10, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, flex: 1 }}>
            <span style={{ fontSize: '13px', fontWeight: '700', color: '#333333', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>@{user || 'Kullaniciadin'}</span>
            {isVoiceConnected && !isVoicePanelVisible && (
              <button onClick={onShowVoicePanel} title="Ses panelini göster" style={{ fontSize: '10px', background: '#9de3fe', color: '#000', padding: '2px 7px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '3px', border: '1px solid #000', cursor: 'pointer', flexShrink: 0, fontFamily: 'inherit', fontWeight: 700 }}>
                <Mic size={10} /> Seste
              </button>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            <button
              onClick={() => setIsInviteModalOpen(true)}
              style={{
                background: '#e6d3d9',
                border: 'none',
                color: '#444444',
                borderRadius: '12px',
                padding: '4px 10px',
                whiteSpace: 'nowrap',
                fontSize: '11px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                fontFamily: 'inherit'
              }}
            >
              <UserPlus size={11} />
              {connectedPeerCount > 0 ? 'Oda (' + (connectedPeerCount + 1) + ')' : 'Davet Et'}
            </button>
            {connectedPeerCount > 0 && (
              <button
                onClick={handleLeaveChatRoom}
                title="Odadan Ayrıl"
                style={{
                  background: '#fca5a5',
                  border: '1px solid #000',
                  color: '#000',
                  padding: '3px 10px',
                  borderRadius: '12px',
                  fontSize: '11px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontFamily: 'inherit'
                }}
              >
                <LogOut size={11} color="#000" /> Ayrıl
              </button>
            )}
          </div>
        </div>
      )}

      <style>{`
        @keyframes chicletRing { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
      `}</style>
      {/* ORTA: Yalnızca Mesaj Alanını Kapsayan Duvar Kağıdı ve Kaydırma Alanı */}
      <div style={{ flex: 1, position: 'relative', minHeight: 0, overflow: 'hidden' }}>
        {/* Sabit Arka Plan: Yalnızca mesaj alanını kaplar, üst ve alt barlara ASLA taşmaz ve kaymaz! */}
        <div style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: currentTheme?.customWallpaper ? 'transparent' : 'rgba(252, 237, 241, 0.95)',
          backgroundImage: currentTheme?.customWallpaper ? `url(${currentTheme.customWallpaper})` : 'none',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          opacity: opacity,
          pointerEvents: 'none',
          zIndex: 0
        }} />

        {/* Scrollable Mesaj Listesi */}
        <div ref={listRef} className="custom-scrollbar" style={{
          position: 'absolute',
          inset: 0,
          padding: isMiniMode ? '6px 8px' : '10px 12px',
          overflowY: 'auto',
          overflowX: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          gap: '7px',
          backgroundColor: 'transparent',
          zIndex: 1
        }}>
          <div style={{ marginTop: 'auto', position: 'relative', zIndex: 1 }} />

          {messages.map((msg) => {
            if (msg.type === 'system') {
              return (
                <div key={msg.id} data-msg-id={msg.id} style={{ alignSelf: 'center', maxWidth: '95%', margin: '2px 0', padding: '4px 12px', borderRadius: '14px', background: '#fff0f3', border: '1px solid #000', color: '#000', fontSize: '11px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap', justifyContent: 'center', textAlign: 'center', position: 'relative', zIndex: 1 }}>
                  <span style={{ fontSize: '11px' }}>{msg.icon || '📌'}</span>
                  {msg.sender && <span style={{ color: '#000', fontWeight: '800' }}>@{msg.sender}</span>}
                  <span>{msg.text}</span>
                </div>
              );
            }

            if (msg.type === 'call_invite') {
              const isVoice = msg.mode === 'voice';
              const joined = callMode === msg.mode;
              return (
                <div key={msg.id} data-msg-id={msg.id} style={{ alignSelf: 'center', width: '95%', position: 'relative', zIndex: 1 }}>
                  <div style={{ background: joined ? '#9de3fe' : '#ffffff', border: '2px solid #000', borderRadius: '12px', padding: '9px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', boxShadow: '0 3px 0 #000', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                      <div style={{ width: '30px', height: '30px', flexShrink: 0, borderRadius: '8px', border: '1.5px solid #000', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {isVoice ? <PhoneCall size={15} color="#000" /> : <Video size={15} color="#000" />}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '12px', fontWeight: '800', color: '#000' }}>@{msg.sender} seni {isVoice ? 'sesli' : 'görüntülü'} sohbete davet ediyor</div>
                        <div style={{ fontSize: '10px', color: '#333' }}>{msg.time}</div>
                      </div>
                    </div>
                    {joined ? (
                      <span style={{ background: '#bbf7d0', border: '1.5px solid #000', borderRadius: '8px', color: '#000', padding: '4px 8px', fontSize: '10px', fontWeight: '700' }}>Katıldın ✓</span>
                    ) : (
                      <button onClick={() => onJoinCall?.(msg.mode, msg.senderPeerId)} className="chiclet-btn-primary" style={{ padding: '5px 12px', fontSize: '11px', fontWeight: '700', flexShrink: 0 }}>
                        {isVoice ? 'Sese Katıl' : 'Görüntülüye Katıl'}
                      </button>
                    )}
                  </div>
                </div>
              );
            }

            const replyText = msg.text || (msg.type === 'sticker' ? msg.stickerData?.emoji : '');
            return (
              <div
                key={msg.id}
                data-msg-id={msg.id}
                className="chiclet-msg"
                onClick={(e) => {
                  if (window.getSelection()?.toString()) return; // metin seçiliyorsa yanıtlama
                  if (e.target.closest('[data-reply-quote]')) return;
                  setReplyingTo({ id: msg.id, sender: msg.isAi ? '@ai' : msg.sender, text: replyText });
                  inputRef.current?.focus();
                }}
                title="Yanıtlamak için tıkla"
                style={{ display: 'flex', flexDirection: 'column', alignSelf: msg.isUser ? 'flex-end' : 'flex-start', maxWidth: '85%', position: 'relative', zIndex: 1, cursor: 'pointer' }}
              >
                {!isMiniMode && (
                  <span style={{ fontSize: '10px', fontWeight: '700', marginBottom: '3px', color: msg.isAi ? '#2563eb' : '#444', textAlign: msg.isUser ? 'right' : 'left', paddingLeft: msg.isUser ? 0 : '4px', paddingRight: msg.isUser ? '4px' : 0 }}>
                    {msg.isAi ? '🤖 @ai' : msg.sender} · {msg.time} <span className="chiclet-reply-hint" style={{ color: '#2563eb' }}>↩ yanıtla</span>
                  </span>
                )}
                {msg.replyToId && (
                  <div
                    data-reply-quote
                    onClick={() => scrollToMessage(msg.replyToId)}
                    title="Yanıtlanan mesaja git"
                    style={{ fontSize: '10px', padding: '3px 8px', marginBottom: '3px', background: 'rgba(255,255,255,0.75)', borderLeft: '3px solid #5bc8f5', borderRadius: '4px', color: '#333', maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', alignSelf: msg.isUser ? 'flex-end' : 'flex-start' }}>
                    <span style={{ color: '#0284c7', fontWeight: 700 }}>@{msg.replyToSender}</span> {msg.replyToText}
                  </div>
                )}
                {msg.type === 'sticker' ? (
                  <div style={{ fontSize: '40px', lineHeight: 1, textAlign: msg.isUser ? 'right' : 'left' }}>{msg.stickerData?.emoji}</div>
                ) : (
                  <div style={{
                    background: msg.isUser ? (currentTheme?.userBubbleBg || '#9de3fe') : (currentTheme?.aiBubbleBg || '#ffffff'),
                    // Tema balon rengi verdiyse yazı rengi de temadan gelsin (koyu balonda siyah yazı okunmuyordu)
                    color: (msg.isUser ? currentTheme?.userBubbleBg : currentTheme?.aiBubbleBg) ? (currentTheme?.textColor || '#000000') : '#000000',
                    fontWeight: '600',
                    border: '2px solid #000000',
                    borderRadius: '12px',
                    padding: isMiniMode ? '5px 8px' : '7px 12px',
                    fontSize: '13px',
                    lineHeight: '1.4',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    userSelect: 'text',
                    boxShadow: '0 2px 0 rgba(0,0,0,0.1)'
                  }}>
                    {msg.text}
                  </div>
                )}
              </div>
            );
          })}

          {/* Karşı taraf yazıyor... (üç nokta balonu) */}
          {activeTypers.length > 0 && (
            <div style={{ alignSelf: 'flex-start', display: 'flex', flexDirection: 'column', gap: '3px', position: 'relative', zIndex: 1 }}>
              {!isMiniMode && (
                <span style={{ fontSize: '10px', fontWeight: '700', color: '#444', paddingLeft: '4px' }}>
                  {activeTypers.length === 1 ? `${activeTypers[0]} yazıyor` : `${activeTypers.slice(0, 2).join(', ')}${activeTypers.length > 2 ? ' ve diğerleri' : ''} yazıyor`}
                </span>
              )}
              <div style={{ background: currentTheme?.aiBubbleBg || '#ffffff', border: '2px solid #000', borderRadius: '12px', padding: '8px 12px', display: 'flex', gap: '4px', alignItems: 'center', width: 'fit-content' }}>
                <span className="chiclet-typing-dot" style={{ animationDelay: '0s' }} />
                <span className="chiclet-typing-dot" style={{ animationDelay: '0.18s' }} />
                <span className="chiclet-typing-dot" style={{ animationDelay: '0.36s' }} />
              </div>
            </div>
          )}

          {isAiTyping && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#2563eb', fontSize: '11px', fontWeight: 700, position: 'relative', zIndex: 1 }}>
              <Bot size={12} /><span>@ai yazıyor...</span>
            </div>
          )}
        <div ref={messagesEndRef} />
        </div>
      </div>

      {showEmojiPanel && (
        <div ref={emojiPanelRef} style={{ position: 'absolute', bottom: isMiniMode ? '48px' : '60px', left: '8px', right: isMiniMode ? '8px' : 'auto', width: isMiniMode ? 'auto' : '280px', maxHeight: isMiniMode ? '145px' : 'min(310px,calc(100% - 75px))', background: '#fff0f3', border: '2px solid #000', borderRadius: '14px', padding: isMiniMode ? '6px 8px' : '10px', zIndex: 60, boxShadow: '0 8px 24px rgba(0,0,0,0.15)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#ffffff', padding: isMiniMode ? '3px 6px' : '5px 8px', borderRadius: '8px', border: '1.5px solid #000' }}>
            <Search size={isMiniMode ? 10 : 12} color="#000" />
            <input type="text" value={emojiSearch} onChange={(e) => setEmojiSearch(e.target.value)} placeholder="Emoji ara..." style={{ background: 'transparent', border: 'none', color: '#000', fontSize: isMiniMode ? '10px' : '11px', fontWeight: '600', outline: 'none', width: '100%', fontFamily: 'inherit' }} />
          </div>
          {!emojiSearch && (
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1.5px solid #000', paddingBottom: isMiniMode ? '3px' : '6px' }}>
              {EMOJI_CATEGORIES.map(cat => (
                <button key={cat.id} onClick={() => setActiveEmojiTab(cat.id)} title={cat.name} style={{ background: activeEmojiTab === cat.id ? '#fecdd6' : 'transparent', border: activeEmojiTab === cat.id ? '1px solid #000' : 'none', borderRadius: '6px', padding: isMiniMode ? '2px 4px' : '3px 5px', fontSize: isMiniMode ? '13px' : '15px', cursor: 'pointer' }}>
                  {cat.icon}
                </button>
              ))}
            </div>
          )}
          <div style={{ flex: 1, overflowY: 'auto', display: 'grid', gridTemplateColumns: isMiniMode ? 'repeat(6,1fr)' : 'repeat(7,1fr)', gap: '3px', maxHeight: isMiniMode ? '85px' : '190px' }}>
            {displayedEmojis.map((emoji, idx) => (
              <button key={idx} onClick={() => handleEmojiClick(emoji)} style={{ background: 'transparent', border: 'none', fontSize: isMiniMode ? '16px' : '19px', cursor: 'pointer', padding: isMiniMode ? '2px' : '3px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                onMouseEnter={(e) => e.currentTarget.style.background = '#fecdd6'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >{emoji}</button>
            ))}
          </div>
        </div>
      )}

      {showStickerPanel && (
        <div ref={stickerPanelRef} style={{ position: 'absolute', bottom: isMiniMode ? '48px' : '60px', left: isMiniMode ? '8px' : '40px', right: isMiniMode ? '8px' : 'auto', width: isMiniMode ? 'auto' : '200px', maxHeight: isMiniMode ? '135px' : '220px', background: '#fff0f3', border: '2px solid #000', borderRadius: '14px', padding: isMiniMode ? '6px 8px' : '10px', zIndex: 50, boxShadow: '0 8px 24px rgba(0,0,0,0.15)', overflowY: 'auto' }}>
          <div style={{ fontSize: '10px', color: '#000', marginBottom: '6px', fontWeight: '800', textTransform: 'uppercase' }}>Çıkartmalar</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
            {DEFAULT_STICKERS.map(s => (
              <button key={s.id} onClick={() => sendMessage(s.emoji, 'sticker', { emoji: s.emoji, label: s.label })} title={s.label} style={{ background: '#ffffff', border: '1.5px solid #000', borderRadius: '8px', padding: isMiniMode ? '3px' : '5px', cursor: 'pointer', fontSize: isMiniMode ? '18px' : '22px' }}
                onMouseEnter={e => { e.currentTarget.style.background = '#fecdd6'; }}
                onMouseLeave={e => { e.currentTarget.style.background = '#ffffff'; }}
              >{s.emoji}</button>
            ))}
          </div>
        </div>
      )}

      {replyingTo && (
        <div style={{ padding: '6px 12px', margin: '0 10px 4px 10px', background: 'rgba(255,255,255,0.08)', borderLeft: '3px solid #5bc8f5', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', borderRadius: '6px' }}>
          <div>
            <span style={{ color: '#5bc8f5', fontWeight: 600 }}>↩ @{replyingTo.sender}</span>
            <span style={{ color: '#333', marginLeft: '6px' }}>{replyingTo.text?.slice(0, 50)}{replyingTo.text?.length > 50 ? '...' : ''}</span>
          </div>
          <button onClick={() => setReplyingTo(null)} style={{ background: 'none', border: 'none', color: '#666', cursor: 'pointer', fontSize: '14px' }}>✕</button>
        </div>
      )}
      {pendingIncomingCall && (
        <div style={{ margin: isMiniMode ? '0 4px 4px 4px' : '0 10px 6px 10px', padding: '8px 10px', background: '#ffffff', border: '2px solid #000', borderRadius: '12px', boxShadow: '0 3px 0 #000', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', flexShrink: 0, position: 'relative', zIndex: 20, animation: 'chicletRing 1.2s ease-in-out infinite' }}>
          <div style={{ fontSize: '12px', color: '#000', fontWeight: 600, minWidth: 0 }}>
            {pendingIncomingCall.mode === 'video' ? '📹' : '🎙️'} <b>@{pendingIncomingCall.username}</b> seni {pendingIncomingCall.mode === 'video' ? 'görüntülü' : 'sesli'} arıyor
            {callMode && callMode !== pendingIncomingCall.mode && <div style={{ fontSize: '10px', color: '#666' }}>Kabul edersen mevcut aramadan çıkılır</div>}
          </div>
          <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
            <button onClick={onAcceptIncomingCall} style={{ padding: '4px 12px', background: '#22c55e', color: 'white', border: '1.5px solid #000', borderRadius: '8px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>Kabul Et</button>
            <button onClick={onDeclineIncomingCall} style={{ padding: '4px 12px', background: '#fde8e8', color: '#b91c1c', border: '1.5px solid #000', borderRadius: '8px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>Reddet</button>
          </div>
        </div>
      )}
      <div style={{
        margin: isMiniMode ? '2px 4px 4px 4px' : '0 10px 8px 10px',
        padding: '5px 7px',
        background: '#FFD2D3',
        border: '1px solid #000',
        boxShadow: '2px 4px 4px 1px rgba(0,0,0,0.40)',
        borderRadius: 10,
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        flexShrink: 0,
        position: 'relative',
        zIndex: 10
      }}>
        <button
          ref={emojiBtnRef}
          onClick={() => { setShowEmojiPanel(!showEmojiPanel); setShowStickerPanel(false); }}
          title="Emojiler"
          style={{ width: 26, height: 26, background: '#FCEDF1', border: '1px black solid', boxShadow: '1px 1px 4px rgba(0,0,0,0.25)', borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, padding: 0, transition: 'transform 0.1s ease, box-shadow 0.1s ease' }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '1px 3px 6px rgba(0,0,0,0.20)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '1px 1px 4px rgba(0,0,0,0.25)'; }}
          onMouseDown={e => { e.currentTarget.style.transform = 'translateY(1px) scale(0.96)'; e.currentTarget.style.boxShadow = '0px 0px 2px rgba(0,0,0,0.15)'; }}
          onMouseUp={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '1px 3px 6px rgba(0,0,0,0.20)'; }}
        >
          <PngIcon src={EmojiIcon} size={15} />
        </button>
        <button
          ref={stickerBtnRef}
          onClick={() => { setShowStickerPanel(!showStickerPanel); setShowEmojiPanel(false); }}
          title="Çıkartma"
          style={{ width: 26, height: 26, background: '#FCEDF1', border: '1px black solid', boxShadow: '1px 1px 4px rgba(0,0,0,0.25)', borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, transition: 'transform 0.1s ease, box-shadow 0.1s ease' }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '1px 3px 6px rgba(0,0,0,0.20)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '1px 1px 4px rgba(0,0,0,0.25)'; }}
          onMouseDown={e => { e.currentTarget.style.transform = 'translateY(1px) scale(0.96)'; e.currentTarget.style.boxShadow = '0px 0px 2px rgba(0,0,0,0.15)'; }}
          onMouseUp={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '1px 3px 6px rgba(0,0,0,0.20)'; }}
        >
          <Sticker size={14} color="#000" />
        </button>
        <input
          ref={inputRef}
          type="text"
          value={inputText}
          onChange={(e) => handleTyping(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') sendMessage(inputText); if (e.key === 'Escape') setReplyingTo(null); }}
          placeholder="Mesaj yaz veya / bas"
          style={{
            flex: 1, height: 29, padding: '0 10px',
            background: '#FCEDF1', border: 'none', borderRadius: 8,
            color: 'rgba(0,0,0,0.70)', fontSize: 12, fontFamily: 'Poppins', fontWeight: '500',
            outline: 'none', minWidth: 0
          }}
        />
        <button
          onClick={() => sendMessage(inputText)}
          title="Gönder"
          style={{ width: 26, height: 26, background: '#A2E5FF', border: '1px black solid', boxShadow: '1px 1px 4px rgba(0,0,0,0.25)', borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, transition: 'transform 0.1s ease, box-shadow 0.1s ease' }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '1px 3px 6px rgba(0,0,0,0.20)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '1px 1px 4px rgba(0,0,0,0.25)'; }}
          onMouseDown={e => { e.currentTarget.style.transform = 'translateY(1px) scale(0.96)'; e.currentTarget.style.boxShadow = '0px 0px 2px rgba(0,0,0,0.15)'; }}
          onMouseUp={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '1px 3px 6px rgba(0,0,0,0.20)'; }}
        >
          <Send size={14} color="#000" />
        </button>
      </div>

      {isInviteModalOpen && (<InviteModal user={user} onClose={() => setIsInviteModalOpen(false)} />)}
    </div>
  );
}
