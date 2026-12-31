import Peer from 'peerjs';

const CHUNK_SIZE = 14000;
const MAX_CHUNK_TOTAL = 600; // ~8 MB üstü parçalı veri reddedilir
const CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:global.stun.twilio.com:3478' }
];

function randomCode(len = 8) {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < len; i++) out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return `chic-${out.slice(0, 4)}-${out.slice(4)}`;
}

export function newId() {
  return (crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`);
}

/*
 * P2PService
 *  - Oda: her kullanıcı bir peer; odaya katılan herkes birbirine bağlanır (mesh).
 *  - Katılma/ayrılma olayları her kişi için TEK kez yayınlanır.
 *      onPeerJoin(peerId, username, { inbound })   inbound=false → bağlantıyı ben başlattım
 *      onPeerLeave(peerId, username, { self })     self=true → odadan ben ayrıldım
 *  - Arama (sesli/görüntülü) durumu burada tutulur; bileşenler sadece abone olur.
 *    Böylece paneller kapanıp açılsa / pencere ayrılsa bile akışlar kaybolmaz.
 */
class P2PService {
  constructor() {
    this.peer = null;
    this.peerId = null;
    this.username = null;
    this.isInitialized = false;
    this.initPromise = null;

    this.connections = new Map(); // peerId -> DataConnection
    this.peersInfo = new Map();   // peerId -> { username }  (sadece el sıkışması tamamlananlar)
    this.leftPeers = new Set();   // ayrılma bildirimi yapılmış peer'lar
    this.incomingChunks = new Map();

    this.listeners = { message: [], join: [], leave: [], ready: [], call: [], status: [] };
    this.status = 'offline';           // 'offline' | 'connecting' | 'online'  (eşleştirme sunucusu)
    this.pendingConnects = new Map();  // hedef kod -> sonucu bildiren fonksiyon
    this.retryTimer = null;
    this.retryCount = 0;

    // ——— Arama durumu ———
    this.callMode = null;          // null | 'voice' | 'video'
    this.localStream = null;
    this.micMuted = false;
    this.camOn = true;
    this.deafened = false;
    this.noMic = false;            // mikrofon yok → sadece dinleyici
    this.callStartedAt = null;
    this.peerMediaStates = new Map(); // akıştan önce gelen mikrofon/kamera durumları
    this.mediaCalls = new Map();   // peerId -> MediaConnection
    this.remotes = new Map();      // peerId -> { stream, username, camOn, micMuted }
    this.pendingCalls = new Map(); // peerId -> { mc, mode, username }
    this.peerCallModes = new Map();// peerId -> 'voice' | 'video' | null
    this.callSnapshot = this.buildCallSnapshot();

    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => {
        try { this.broadcast({ type: 'LEAVE_CHAT', username: this.username }); } catch (_) {}
      });
    }
  }

  // ——— Olay yardımcıları ———
  on(event, cb) {
    this.listeners[event].push(cb);
    return () => { this.listeners[event] = this.listeners[event].filter(c => c !== cb); };
  }
  emit(event, ...args) {
    this.listeners[event].slice().forEach(cb => { try { cb(...args); } catch (e) { console.error(e); } });
  }
  onMessage(cb) { return this.on('message', cb); }
  onPeerJoin(cb) { return this.on('join', cb); }
  onPeerLeave(cb) { return this.on('leave', cb); }
  onReady(cb) {
    if (this.isInitialized) { cb(this.peerId); return () => {}; }
    return this.on('ready', cb);
  }
  onCallState(cb) {
    cb(this.callSnapshot);
    return this.on('call', cb);
  }

  onStatus(cb) {
    cb(this.status);
    return this.on('status', cb);
  }
  setStatus(status) {
    if (this.status === status) return;
    this.status = status;
    this.emit('status', status);
  }

  // ——— Oturum ———
  init(username) {
    if (username) this.username = username;
    if (this.initPromise) return this.initPromise;

    this.username = username || this.username || 'Misafir';
    this.initPromise = new Promise((resolve) => this.openPeer(resolve));
    return this.initPromise;
  }

  openPeer(resolve) {
    const peer = new Peer(randomCode(), { debug: 0, config: { iceServers: ICE_SERVERS } });
    this.peer = peer;
    this.setStatus('connecting');
    const isCurrent = () => this.peer === peer; // yenilenen/kapatılan eski oturumun olayları yok sayılır

    peer.on('open', (openId) => {
      if (!isCurrent()) return;
      this.peerId = openId;
      this.isInitialized = true;
      this.retryCount = 0;
      this.setStatus('online');
      this.emit('ready', openId);
      resolve(openId);
    });
    peer.on('connection', (conn) => {
      if (isCurrent()) this.setupDataConnection(conn, true);
      else conn.close();
    });
    peer.on('call', (mc) => { if (isCurrent()) this.handleIncomingMediaCall(mc); else mc.close(); });

    // Sunucu bağlantısı koptu: aynı kodla, giderek seyrekleşen aralıklarla yeniden dene
    const retry = () => {
      if (!isCurrent()) return;
      this.setStatus('connecting');
      clearTimeout(this.retryTimer);
      const delay = Math.min(15000, 1000 * 2 ** this.retryCount++);
      this.retryTimer = setTimeout(() => {
        if (!isCurrent()) return;
        if (peer.destroyed) this.openPeer(resolve); // hiç açılamamıştı → baştan
        else if (peer.disconnected) { try { peer.reconnect(); } catch (_) {} }
      }, delay);
    };
    peer.on('disconnected', retry);
    peer.on('close', retry);
    peer.on('error', (err) => {
      if (err?.type === 'peer-unavailable') {
        const target = String(err.message || '').split(' ').pop();
        this.pendingConnects.get(target)?.({ success: false, error: 'Bu kodla açık bir oda bulunamadı. Kodu ve arkadaşının çevrimiçi olduğunu kontrol et.' });
        return;
      }
      console.warn('[P2P]', err?.type || err);
      // Çok düşük ihtimal: kod çakıştı → yeni kodla yeniden dene
      if (err?.type === 'unavailable-id' && !this.isInitialized && isCurrent()) {
        this.peer = null;
        try { peer.destroy(); } catch (_) {}
        this.openPeer(resolve);
      }
    });
  }

  /** Yeni oda kodu üretir (mevcut odadan çıkar). */
  async regenerateCode() {
    this.destroy();
    return this.init(this.username);
  }

  connectToPeerAsync(targetPeerId) {
    if (!this.peer || !this.isInitialized) return Promise.resolve({ success: false, error: 'Henüz sunucuya bağlanılamadı, birkaç saniye sonra tekrar dene.' });
    const target = (targetPeerId || '').trim().toLowerCase();
    if (!target) return Promise.resolve({ success: false, error: 'Önce arkadaşının kodunu yaz.' });
    if (target === this.peerId) return Promise.resolve({ success: false, error: 'Bu senin kendi kodun. Arkadaşının kodunu yazmalısın.' });

    const existing = this.connections.get(target);
    if (existing && existing.open) return Promise.resolve({ success: true, already: true });
    if (this.pendingConnects.has(target)) return Promise.resolve({ success: false, error: 'Bu odaya zaten bağlanılıyor…' });

    return new Promise((resolve) => {
      let done = false;
      const finish = (res) => { if (!done) { done = true; clearTimeout(timer); this.pendingConnects.delete(target); resolve(res); } };
      const timer = setTimeout(() => finish({ success: false, error: 'Arkadaşına ulaşılamadı (zaman aşımı). İnternet ya da güvenlik duvarı engelliyor olabilir.' }), 10000);
      this.pendingConnects.set(target, finish);
      try {
        const conn = this.peer.connect(target, { reliable: true, metadata: { username: this.username } });
        this.setupDataConnection(conn, false, () => finish({ success: true }));
        conn.on('error', () => finish({ success: false, error: 'Bağlantı kurulamadı, tekrar dene.' }));
      } catch (e) {
        finish({ success: false, error: e.message });
      }
    });
  }

  setupDataConnection(conn, inbound, onOpen) {
    conn.__inbound = inbound;

    const handleOpen = () => {
      this.leftPeers.delete(conn.peer);
      const prev = this.connections.get(conn.peer);
      if (prev && prev !== conn) { try { prev.close(); } catch (_) {} }
      this.connections.set(conn.peer, conn);
      try {
        conn.send({
          type: 'HANDSHAKE',
          username: this.username,
          peerId: this.peerId,
          peers: Array.from(this.peersInfo.keys()).filter(p => p !== conn.peer),
          callMode: this.callMode
        });
      } catch (_) {}
      onOpen?.();
    };

    if (conn.open) handleOpen(); else conn.on('open', handleOpen);

    conn.on('data', (raw) => {
      if (raw && raw.__chiclet_chunk__) {
        const { chunkId, index, total, data } = raw;
        if (typeof total !== 'number' || total > MAX_CHUNK_TOTAL || index >= total) return;
        if (!this.incomingChunks.has(chunkId)) {
          if (this.incomingChunks.size > 20) return;
          this.incomingChunks.set(chunkId, { from: conn.peer, total, received: 0, parts: new Array(total) });
        }
        const tracker = this.incomingChunks.get(chunkId);
        if (tracker.parts[index] === undefined) tracker.received++;
        tracker.parts[index] = data;
        if (tracker.received === tracker.total) {
          this.incomingChunks.delete(chunkId);
          try { this.handleParsedData(JSON.parse(tracker.parts.join('')), conn); } catch (_) {}
        }
        return;
      }
      this.handleParsedData(raw, conn);
    });

    conn.on('close', () => this.handlePeerGone(conn));
    conn.on('error', () => this.handlePeerGone(conn));
    this.watchConnection(conn);
  }

  /** Uygulaması çöken / interneti giden kişi "kapandı" diyemez: bağlantı 10 sn geri gelmezse odadan düşür. */
  watchConnection(conn) {
    const pc = conn.peerConnection;
    if (!pc) return;
    let timer = null;
    pc.addEventListener('iceconnectionstatechange', () => {
      clearTimeout(timer);
      if (pc.iceConnectionState !== 'disconnected') return;
      timer = setTimeout(() => {
        this.handlePeerGone(conn);
        try { conn.close(); } catch (_) {}
      }, 10000);
    });
  }

  handlePeerGone(conn) {
    if (this.connections.get(conn.peer) !== conn) return;
    this.connections.delete(conn.peer);
    this.peerCallModes.delete(conn.peer);
    this.peerMediaStates.delete(conn.peer);
    // Yarım kalan parçalı veriler birikip yeni gelenleri engellemesin
    this.incomingChunks.forEach((t, id) => { if (t.from === conn.peer) this.incomingChunks.delete(id); });
    this.dropPeerMedia(conn.peer);
    this.announceLeave(conn.peer);
  }

  announceLeave(peerId) {
    const info = this.peersInfo.get(peerId);
    this.peersInfo.delete(peerId);
    if (!info || this.leftPeers.has(peerId)) return;
    this.leftPeers.add(peerId);
    this.emit('leave', peerId, info.username || 'Arkadaş', { self: false });
  }

  handleParsedData(data, conn) {
    if (!data || typeof data !== 'object') return;

    switch (data.type) {
      case 'HANDSHAKE': {
        const isNew = !this.peersInfo.has(conn.peer);
        this.peersInfo.set(conn.peer, { username: String(data.username || 'Arkadaş').slice(0, 32) });
        this.peerCallModes.set(conn.peer, data.callMode || null);
        if (isNew) this.emit('join', conn.peer, this.peersInfo.get(conn.peer).username, { inbound: !!conn.__inbound });
        // Mesh: odadaki diğer kişilere de sessizce bağlan
        if (Array.isArray(data.peers)) {
          data.peers.slice(0, 16).forEach(pid => {
            if (typeof pid === 'string' && pid !== this.peerId && !this.connections.has(pid)) {
              this.connectToPeerAsync(pid);
            }
          });
        }
        return;
      }
      case 'LEAVE_CHAT':
        this.dropPeerMedia(conn.peer);
        this.announceLeave(conn.peer);
        setTimeout(() => { try { conn.close(); } catch (_) {} }, 200);
        return;
      case 'CALL_STATE':
        this.peerCallModes.set(conn.peer, data.mode || null);
        this.peerMediaStates.delete(conn.peer); // yeni arama: eski mikrofon/kamera durumu geçersiz
        this.handlePeerCallState(conn.peer, data.mode || null);
        return;
      case 'CALL_DECLINED':
        // Reddedilen aramayı kapat; yoksa aynı kişi sonradan katılamıyor
        if (!this.remotes.has(conn.peer)) this.closeMediaCall(conn.peer);
        this.emit('message', data, conn.peer);
        return;
      case 'MEDIA_STATE': {
        // Akıştan önce gelebilir → sakla, akış gelince uygulanır
        this.peerMediaStates.set(conn.peer, { camOn: !!data.camOn, micMuted: !!data.micMuted });
        const r = this.remotes.get(conn.peer);
        if (r) {
          this.remotes.set(conn.peer, { ...r, camOn: !!data.camOn, micMuted: !!data.micMuted });
          this.emitCall();
        }
        return;
      }
      default:
        this.emit('message', data, conn.peer);
    }
  }

  sendToConn(conn, payload) {
    if (!conn || !conn.open) return;
    try {
      const json = JSON.stringify(payload);
      if (json.length <= CHUNK_SIZE) { conn.send(payload); return; }
      const total = Math.ceil(json.length / CHUNK_SIZE);
      const chunkId = newId();
      for (let i = 0; i < total; i++) {
        conn.send({ __chiclet_chunk__: true, chunkId, index: i, total, data: json.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE) });
      }
    } catch (_) {}
  }

  sendTo(peerId, payload) { this.sendToConn(this.connections.get(peerId), payload); }

  broadcast(payload) {
    this.connections.forEach(conn => this.sendToConn(conn, payload));
  }

  broadcastTyping(isTyping) {
    this.broadcast({ type: 'TYPING_STATUS', username: this.username, isTyping });
  }

  getConnectedPeers() {
    return Array.from(this.peersInfo.entries()).map(([peerId, info]) => ({ peerId, username: info.username }));
  }

  /** Odadan ayrıl: herkese tek bir ayrılma mesajı gider, bende "ayrıldı" bildirimi oluşmaz. */
  leaveRoom() {
    this.endCall();
    const hadPeers = this.peersInfo.size > 0;
    this.broadcast({ type: 'LEAVE_CHAT', username: this.username });
    const conns = Array.from(this.connections.values());
    this.connections.clear();
    this.peersInfo.forEach((info, pid) => this.leftPeers.add(pid));
    this.peersInfo.clear();
    this.peerCallModes.clear();
    setTimeout(() => conns.forEach(c => { try { c.close(); } catch (_) {} }), 300);
    if (hadPeers) this.emit('leave', null, this.username, { self: true });
  }

  disconnectAll() { this.leaveRoom(); }

  destroy() {
    this.leaveRoom();
    const peer = this.peer;
    this.peer = null; // önce bırak: eski oturumun olayları artık yok sayılır
    clearTimeout(this.retryTimer);
    this.retryCount = 0;
    // Yeni bağlantı kabul etmeyi hemen kes, ayrılma mesajı gittikten sonra tamamen kapat
    try { peer?.disconnect(); } catch (_) {}
    setTimeout(() => { try { peer?.destroy(); } catch (_) {} }, 350);
    this.setStatus('offline');
    this.peerId = null;
    this.isInitialized = false;
    this.initPromise = null;
  }

  // ════════════════════════ ARAMALAR ════════════════════════

  buildCallSnapshot() {
    return {
      mode: this.callMode,
      localStream: this.localStream,
      micMuted: this.micMuted,
      camOn: this.camOn,
      deafened: this.deafened,
      acquiring: !!this.acquiring,
      noMic: this.noMic,
      startedAt: this.callStartedAt,
      remotes: Array.from(this.remotes.entries()).map(([peerId, r]) => ({ peerId, ...r })),
      pending: Array.from(this.pendingCalls.entries()).map(([peerId, p]) => ({ peerId, mode: p.mode, username: p.username }))
    };
  }

  emitCall() {
    this.callSnapshot = this.buildCallSnapshot();
    this.emit('call', this.callSnapshot);
  }

  async acquireMedia(mode) {
    const md = navigator.mediaDevices;
    this.noMic = false;
    if (md?.getUserMedia) {
      if (mode === 'video') {
        try { return await md.getUserMedia({ video: true, audio: true }); } catch (_) {}
      }
      try { return await md.getUserMedia({ audio: true, video: false }); } catch (_) {}
    }
    // Mikrofon yok / izin verilmedi: sessiz bir kanalla yine de katıl, en azından dinleyebilsin
    this.noMic = true;
    const silent = this.createSilentStream();
    if (mode === 'video' && md?.getUserMedia) {
      try { (await md.getUserMedia({ video: true })).getVideoTracks().forEach(t => silent.addTrack(t)); } catch (_) {}
    }
    return silent;
  }

  createSilentStream() {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const dest = ctx.createMediaStreamDestination();
    this.silentCtx = ctx;
    return dest.stream;
  }

  /** Yerel medyayı hazırlar; farklı moddaki aramayı kapatır (sesli ve görüntülü aynı anda açık olamaz). */
  async enterMode(mode) {
    if (this.callMode === mode && this.localStream) return true;
    if (this.callMode === mode && this.acquiring) return false;
    // Mod değiştirirken "aramadan çıktım" (null) yayınlanmaz: karşı taraf bunu
    // yeni çalan aramayı da iptal etmek olarak anlıyordu ve görüntü hiç bağlanmıyordu.
    if (this.callMode) this.endCall({ switching: true });
    this.callMode = mode;
    this.micMuted = false;
    this.acquiring = true;
    this.emitCall();
    const stream = await this.acquireMedia(mode);
    this.acquiring = false;
    if (this.callMode !== mode) { stream?.getTracks().forEach(t => t.stop()); return false; }
    this.localStream = stream;
    this.camOn = !!stream && stream.getVideoTracks().length > 0;
    this.callStartedAt = Date.now();
    this.broadcast({ type: 'CALL_STATE', mode });
    this.emitCall();
    return true;
  }

  /** Yeni arama başlatır: odadaki herkesi çaldırır (karşı taraf kabul etmeden katılmaz). */
  async startCall(mode) {
    if (!(await this.enterMode(mode))) return;
    this.answerPending(mode); // aynı anda o da beni aradıysa doğrudan bağlan
    this.connections.forEach((_, peerId) => this.placeCall(peerId));
  }

  /** Davet kartından katılma: sadece o modda aramada olanlara bağlanır. */
  async joinCall(mode, inviterPeerId) {
    if (!(await this.enterMode(mode))) return;
    this.answerPending(mode); // zaten çalan arama varsa ikinci bir arama açma, onu cevapla
    const targets = new Set();
    this.peerCallModes.forEach((m, pid) => { if (m === mode) targets.add(pid); });
    if (inviterPeerId && this.connections.has(inviterPeerId)) targets.add(inviterPeerId);
    targets.forEach(pid => this.placeCall(pid));
  }

  placeCall(peerId) {
    if (!this.peer || !this.localStream || this.mediaCalls.has(peerId)) return;
    const username = this.peersInfo.get(peerId)?.username || 'Arkadaş';
    try {
      const mc = this.peer.call(peerId, this.localStream, { metadata: { mode: this.callMode, username: this.username } });
      if (mc) this.wireMediaCall(mc, peerId, username);
    } catch (_) {}
  }

  wireMediaCall(mc, peerId, username) {
    const old = this.mediaCalls.get(peerId);
    if (old && old !== mc) { try { old.close(); } catch (_) {} }
    this.mediaCalls.set(peerId, mc);
    mc.on('stream', (stream) => {
      if (this.mediaCalls.get(peerId) !== mc) return;
      const known = this.peerMediaStates.get(peerId);
      const hasVideo = stream.getVideoTracks().length > 0;
      this.remotes.set(peerId, { stream, username, camOn: hasVideo && (known ? known.camOn : true), micMuted: !!known?.micMuted });
      this.emitCall();
      // Karşı tarafa mevcut mikrofon/kamera durumumu bildir
      this.sendTo(peerId, { type: 'MEDIA_STATE', micMuted: this.micMuted, camOn: this.camOn });
    });
    const cleanup = () => {
      if (this.mediaCalls.get(peerId) !== mc) return;
      this.mediaCalls.delete(peerId);
      this.remotes.delete(peerId);
      this.emitCall();
    };
    mc.on('close', cleanup);
    mc.on('error', cleanup);
  }

  handleIncomingMediaCall(mc) {
    const mode = mc.metadata?.mode === 'voice' ? 'voice' : 'video';
    const username = String(mc.metadata?.username || this.peersInfo.get(mc.peer)?.username || 'Arkadaş').slice(0, 32);
    this.peerCallModes.set(mc.peer, mode);

    // Zaten aynı aramadayız → kişi aramaya katılıyor, otomatik bağla
    if (this.callMode === mode && this.localStream) {
      const existing = this.mediaCalls.get(mc.peer);
      // Aynı anda iki taraf da aradıysa (glare) tek bağlantıda kal: küçük id'li arayan kazanır
      if (existing && mc.peer > this.peerId) { try { mc.close(); } catch (_) {} return; }
      mc.answer(this.localStream);
      this.wireMediaCall(mc, mc.peer, username);
      return;
    }

    // Aksi halde kullanıcıya sor
    const prev = this.pendingCalls.get(mc.peer);
    if (prev) { try { prev.mc.close(); } catch (_) {} }
    this.pendingCalls.set(mc.peer, { mc, mode, username });
    const drop = () => {
      if (this.pendingCalls.get(mc.peer)?.mc === mc) { this.pendingCalls.delete(mc.peer); this.emitCall(); }
    };
    mc.on('close', drop);
    mc.on('error', drop);
    this.emitCall();
  }

  async acceptCall(peerId) {
    const first = peerId ? this.pendingCalls.get(peerId) : this.pendingCalls.values().next().value;
    if (!first) return;
    const mode = first.mode;
    if (!(await this.enterMode(mode))) return;
    this.answerPending(mode);
    // Aramadaki diğer kişilere de bağlan (grup araması)
    this.peerCallModes.forEach((m, pid) => { if (m === mode) this.placeCall(pid); });
    this.emitCall();
  }

  /** Bu moddaki bekleyen (çalan) tüm aramaları cevaplar. */
  answerPending(mode) {
    Array.from(this.pendingCalls.entries()).forEach(([pid, p]) => {
      if (p.mode !== mode) return;
      this.pendingCalls.delete(pid);
      try { p.mc.answer(this.localStream || undefined); } catch (_) {}
      this.wireMediaCall(p.mc, pid, p.username);
    });
    this.emitCall();
  }

  declineCall(peerId) {
    const ids = peerId ? [peerId] : Array.from(this.pendingCalls.keys());
    ids.forEach(pid => {
      const p = this.pendingCalls.get(pid);
      if (!p) return;
      this.pendingCalls.delete(pid);
      try { p.mc.close(); } catch (_) {}
      this.sendTo(pid, { type: 'CALL_DECLINED', username: this.username, mode: p.mode });
    });
    this.emitCall();
  }

  endCall({ switching = false } = {}) {
    if (!this.callMode && !this.localStream && this.mediaCalls.size === 0) return;
    this.mediaCalls.forEach(mc => { try { mc.close(); } catch (_) {} });
    this.mediaCalls.clear();
    this.remotes.clear();
    if (this.localStream) this.localStream.getTracks().forEach(t => t.stop());
    this.localStream = null;
    try { this.silentCtx?.close(); } catch (_) {}
    this.silentCtx = null;
    this.noMic = false;
    this.callStartedAt = null;
    if (!switching) this.deafened = false;
    const wasInCall = !!this.callMode;
    this.callMode = null;
    if (wasInCall && !switching) this.broadcast({ type: 'CALL_STATE', mode: null });
    this.emitCall();
  }

  /**
   * Karşı taraf arama modunu değiştirdi. Sadece artık geçersiz olanlar kapatılır:
   *  - ondan gelen ve hâlâ çalan arama, modu artık farklıysa
   *  - kurulmuş bağlantı, artık benimle aynı aramada değilse
   * Benim onu çaldırdığım ama henüz açmadığı arama bundan etkilenmez.
   */
  handlePeerCallState(peerId, mode) {
    const pending = this.pendingCalls.get(peerId);
    if (pending && pending.mode !== mode) {
      this.pendingCalls.delete(peerId);
      try { pending.mc.close(); } catch (_) {}
      this.emitCall();
    }
    if (this.remotes.has(peerId) && mode !== this.callMode) this.closeMediaCall(peerId);
  }

  closeMediaCall(peerId) {
    const mc = this.mediaCalls.get(peerId);
    this.mediaCalls.delete(peerId);
    this.remotes.delete(peerId);
    try { mc?.close(); } catch (_) {}
    this.emitCall();
  }

  dropPeerMedia(peerId) {
    let changed = false;
    const mc = this.mediaCalls.get(peerId);
    if (mc) { this.mediaCalls.delete(peerId); try { mc.close(); } catch (_) {} changed = true; }
    if (this.remotes.delete(peerId)) changed = true;
    const p = this.pendingCalls.get(peerId);
    if (p) { this.pendingCalls.delete(peerId); try { p.mc.close(); } catch (_) {} changed = true; }
    if (changed) this.emitCall();
  }

  setMicMuted(muted) {
    this.micMuted = !!muted;
    this.localStream?.getAudioTracks().forEach(t => { t.enabled = !this.micMuted; });
    this.broadcast({ type: 'MEDIA_STATE', micMuted: this.micMuted, camOn: this.camOn });
    this.emitCall();
  }

  setCamOn(on) {
    const hasVideo = !!this.localStream?.getVideoTracks().length;
    this.camOn = !!on && hasVideo;
    this.localStream?.getVideoTracks().forEach(t => { t.enabled = this.camOn; });
    this.broadcast({ type: 'MEDIA_STATE', micMuted: this.micMuted, camOn: this.camOn });
    this.emitCall();
  }

  setDeafened(deafened) {
    this.deafened = !!deafened;
    this.emitCall();
  }

  /** Aramadayken odaya davet mesajı gönderir. */
  sendCallInvite(mode) {
    const payload = { type: 'CALL_INVITE', id: newId(), mode, sender: this.username, senderPeerId: this.peerId };
    this.broadcast(payload);
    return payload;
  }
}

export const p2pService = new P2PService();
export default p2pService;
