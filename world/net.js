// Phone-to-phone rooms for up to four players. The phones find each other through PeerJS's free public
// server, then talk directly. One phone hosts; everybody else sends to the host and hears from the host.
export const SEATS = 4;
const PREFIX = 'horsch-family-world-', LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ', SILENT = 9000;
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
const loaded = {};
const need = src => (loaded[src] = loaded[src] || script(src).catch(e => { delete loaded[src]; throw e; }));
const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(5)), n => LETTERS[n % LETTERS.length]).join('');
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
export const joinLink = code => `${location.origin}${location.pathname.replace(/index\.html$/, '')}?join=${code}`;

export async function drawQr(canvas, text) {
  await need('vendor/qrcode.js');
  const q = window.qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), k = 8, pad = 4; canvas.width = canvas.height = (n + pad * 2) * k;
  const g = canvas.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height); g.fillStyle = '#000';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + pad) * k, (y + pad) * k, k, k);
}

// on: { open(code), join(id), drop(id), data(id, msg), fail(reason) }. Reasons: service, gone, blocked, full, lost.
export class Room {
  constructor(on, code) { this.on = on; this.host = !code; this.code = code || newCode(); this.links = new Map(); this.dead = false; this.start(); }
  async start() {
    try { await need('vendor/peerjs.min.js'); } catch { return this.fail('service'); }
    if (this.dead) return;
    const opts = window.PEER_OPTS || {}, peer = this.peer = this.host ? new window.Peer(PREFIX + this.code, opts) : new window.Peer(opts);
    this.wait = setTimeout(() => this.fail(this.ready ? 'blocked' : 'service'), 18000);
    peer.on('open', () => {
      if (this.dead || this.ready) return;
      this.ready = true;
      if (this.host) { clearTimeout(this.wait); this.on.open(this.code); } else this.link(peer.connect(PREFIX + this.code, { serialization: 'binary', reliable: true }));
    });
    peer.on('connection', c => { if (this.host) this.link(c); else c.close(); });
    // losing the matchmaking server does not hurt phones that are already connected
    peer.on('disconnected', () => { if (!this.dead) setTimeout(() => { if (!this.dead && peer.disconnected && !peer.destroyed) peer.reconnect(); }, 2000); });
    peer.on('error', e => {
      if (this.dead) return;
      if (e.type === 'unavailable-id' && !this.ready) { clearTimeout(this.wait); peer.destroy(); this.code = newCode(); this.start(); }
      else if (e.type === 'peer-unavailable') this.fail('gone');
      else if (!this.ready) this.fail('service');
    });
    this.beat = this.beat || setInterval(() => this.check(), 1000);
  }
  link(c) {
    const id = c.peer;
    c.on('open', () => {
      if (this.dead) return c.close();
      if (this.host && this.links.size >= SEATS - 1) { c.send({ k: 'full' }); setTimeout(() => c.close(), 500); return; }
      clearTimeout(this.wait); this.links.set(id, { c, heard: performance.now() }); this.on.join(id);
    });
    c.on('data', m => { const l = this.links.get(id); if (!l || l.c !== c || !m || typeof m !== 'object') return; l.heard = performance.now(); if (m.k === 'full') return this.fail('full'); if (m.k !== 'beat') this.on.data(id, m); });
    c.on('close', () => this.cut(id, c)); c.on('error', () => this.cut(id, c));
  }
  cut(id, c) { const l = this.links.get(id); if (this.dead || !l || l.c !== c) return; this.links.delete(id); c.close(); if (this.host) this.on.drop(id); else this.fail('lost'); }
  // a phone that goes to sleep just goes quiet, so silence counts as leaving
  check() { const now = performance.now(), gap = now - (this.looked || now); this.looked = now; for (const [id, l] of this.links) { if (gap > 3000) l.heard = now; else if (now - l.heard > SILENT) this.cut(id, l.c); else if (l.c.open) l.c.send({ k: 'beat' }); } }
  quiet() { let q = 0; for (const l of this.links.values()) q = Math.max(q, performance.now() - l.heard); return q; }
  send(msg, id) { for (const [k, l] of this.links) if ((!id || k === id) && l.c.open) l.c.send(msg); }
  // positions: check `clear` first and skip one rather than let them pile up on a slow connection
  stream(msg) { if (!this.clear) return; for (const l of this.links.values()) if (l.c.open) l.c.send(msg); }
  // true when every phone is keeping up
  get clear() { for (const l of this.links.values()) if (l.c.open && ((l.c.dataChannel && l.c.dataChannel.bufferedAmount > 40000) || l.c.bufferSize > 1)) return false; return true; }
  fail(why) { if (this.dead) return; this.close(); this.on.fail(why); }
  close() { this.dead = true; clearTimeout(this.wait); clearInterval(this.beat); for (const l of this.links.values()) l.c.close(); this.links.clear(); const p = this.peer; if (p) setTimeout(() => p.destroy(), 200); }
}

let lock = null, wanted = false;
const grab = async () => { try { lock = await navigator.wakeLock.request('screen'); } catch { lock = null; } };
export function stayAwake(on) { wanted = on; if (on) grab(); else if (lock) { lock.release().catch(() => {}); lock = null; } }
document.addEventListener('visibilitychange', () => { if (wanted && !document.hidden) grab(); });
