// Playing a level side by side. Every phone runs the real level with its own player, built from the same random
// numbers, so a friend skis, surfs or flies the mech exactly like the host does. Phones tell each other where their
// player is and what they changed (a clog plunged, a crystal taken), and the host decides when it is over.
//
// A level joins in by returning `side`:
//   body            the Object3D that is the player here
//   me()            where I am, as a list of numbers; angle / flat list the entries that are turns or switches
//   craft(m)        builds what a friend rides (m.q is their Person); show(m, a, dt, t) puts them at a
//   on(e, m)        a friend did something I should copy: whatever they passed to G.share(...)
//   rise(a)         put me back in the game next to the friend at a
//   race            seconds the others get once somebody finishes; timed: the clock ends it for everybody at once
//   clock / sync / put / down   see below
import * as THREE from 'three';
import { Person } from './art.js';
import { G, $, clamp, wrap, setJudge } from './engine.js';
import { COLORS, nameOf } from './cast.js';

const RATE = 1 / 13, OUT = 5, SAVES = 3, V = new THREE.Vector3(), W = new THREE.Vector3();
const r3 = v => (typeof v === 'string' ? v : Number.isFinite(v) ? Math.round(v * 1000) / 1000 : v ? 1 : 0);
const nums = (a, n = 400) => (Array.isArray(a) ? a.slice(0, n).map(v => (Number.isFinite(v) ? v : 0)) : []);
const local = o => { o.userData.local = true; return o; };

// For levels where everybody is on foot.
export const walk = (S, o = {}) => ({
  body: S.p.root, angle: [3], flat: [5, 6, 7],
  me: () => [S.x, S.y, S.z, S.yaw, Math.hypot(S.vx, S.vz), S.on ? 0 : 1, (S.pose && S.pose.swing) | 0, o.extra ? o.extra() : 0],
  show(m, a, dt, t) {
    const q = m.q; if (a[6] && a[6] !== m.was) m.swingT = 0; m.was = a[6]; m.swingT = Math.min(1, (m.swingT === undefined ? 1 : m.swingT) + dt / 0.36); if (m.swingT < 1 && a[6]) m.sw = a[6];
    q.root.position.set(a[0], a[1], a[2]); q.root.rotation.y = a[3]; q.pose(dt, t, { speed: a[4] / q.size, air: !!a[5], vy: 1, spikeT: -1, swing: m.swingT < 1 ? m.sw : 0, swingT: m.swingT, set: o.pose ? o.pose(a, t) : undefined });
  },
});

export class Side {
  // o: { n, host, me, tip, players(), say(msg, id), stream(msg), clear() }
  constructor(o) { Object.assign(this, { q: [], log: [], ghosts: new Map(), done: new Map(), since: 0, beat: 0, out: 0, saves: SAVES, held: false, got: o.host, left: -1, hint: 9, extra: null, turn: 0 }, o); }
  get ids() { return Object.keys(this.players()).filter(id => id !== this.me); }
  get team() { return this.ids.length + 1; }
  get seat() { return Math.max(0, Object.keys(this.players()).indexOf(this.me)); }
  get up() { return [...this.ghosts.values()].filter(m => m.ok); }
  // how far along the friend out front is
  lead(i) { return this.up.reduce((b, m) => Math.max(b, m.at[i]), -1e9); }
  share(e) { this.q.push(e.map(r3)); }

  attach(run) {
    this.run = run; const up = run.update, over = run.over, S = this.s = run.side; let first = true; setJudge((n, text, extra, spent) => this.judge(n, text, extra, spent));
    run.update = (dt, t) => { if (first) { first = false; up.call(run, dt, t); } else this.step(dt, t, () => up.call(run, dt, G.time)); };
    run.over = (dt, t) => { if (over && !this.out) over.call(run, dt, t); this.friends(dt, t); };
    return S;
  }
  // the level says somebody won, lost or ran dry
  judge(n, text, extra, spent) {
    if (this.held || this.out > 0) return true; if (!this.ids.length) { this.over = true; return false; } if (extra) this.extra = extra; const S = this.s;
    if (S.timed || (n && !spent && !S.race)) { this.held = true; this.look(); this.tell({ k: 't.sd', n: this.n, w: n, text, all: true }); return true; }
    if (n && !spent) { this.held = true; G.banner('You made it!'); } else { this.out = OUT; G.banner('Hold on!'); }
    this.look(); this.tell({ k: 't.sd', n: this.n, w: n, text, fin: this.held }); return true;
  }
  // somebody is here: what already happened, and whether they jump in halfway
  welcome(id) { this.say({ k: 't.sl', n: this.n, log: this.log.slice(-1500), late: G.mode === 'play' && G.time > 3 }, id); }
  tell(m) { if (this.host) this.hear(this.me, m); else this.say(m); }
  look() { this.s.body.getWorldPosition(V); this.from = G.camera.position.clone().sub(V); if (this.from.length() > 40) this.from.setLength(20); this.eye = V.clone(); }

  hear(id, m) {
    if (m.k === 't.sp') {
      const from = this.host ? id : String(m.id), g = this.ghosts.get(from); if (!Array.isArray(m.a)) return; if (g) g.hear(nums(m.a, 24), m.o);
      if (this.host) { for (const o of this.ids) if (o !== id && this.clear()) this.say({ k: 't.sp', n: this.n, id, a: nums(m.a, 24), o: m.o }, o); return; }
      if (from !== 'host') return; if (!this.got) { this.got = true; G.time = +m.t || 0; }
      const gap = (+m.t || 0) - G.time; G.time += Math.abs(gap) > 0.5 ? gap : gap * 0.1;
      if (Number.isFinite(m.c) && this.s.clock && Math.abs(this.s.clock() - m.c) > 0.4) this.s.clock(m.c); if (m.y && this.s.put) this.s.put(nums(m.y));
      this.left = Number.isFinite(m.l) ? m.l : -1;
    } else if (m.k === 't.se') {
      const from = this.host ? id : String(m.id), list = (Array.isArray(m.e) ? m.e : []).slice(0, 200).filter(Array.isArray); for (const e of list) this.copy(e, from);
      if (this.host) { for (const e of list) this.log.push([id, e]); for (const o of this.ids) if (o !== id) this.say({ k: 't.se', n: this.n, id, e: list }, o); }
    } else if (m.k === 't.sl') {         // joined halfway: everything that already happened
      this.friends(0, 0); G.hush = true; try { for (const [who, e] of m.log || []) if (Array.isArray(e)) this.copy(e, String(who)); } finally { G.hush = false; } this.late = !!m.late;
    } else if (m.k === 't.sd' && this.host) {
      if (m.w === -1) { this.done.delete(id); return; } const n = clamp(m.w | 0, 0, 3), text = String(m.text).slice(0, 400);
      if (m.all) return this.finish(n, text); this.done.set(id, { n, text, fin: !!m.fin }); if (m.fin && this.left < 0) this.left = this.s.race; 
      if (id !== this.me) G.banner(`${nameOf(this.players()[id].who)} ${m.fin ? 'made it!' : 'is down!'}`);
    } else if (m.k === 't.end' && !this.host) this.close(clamp(m.w | 0, 0, 3), String(m.text).slice(0, 400));
  }
  copy(e, from) { const w = e[0], g = this.ghosts.get(from) || null; if (typeof w === 'string') this.s.on([w, ...nums(e.slice(1), 12)], g); }
  finish(n, text) { if (this.over) return; this.flush(); this.say({ k: 't.end', n: this.n, w: n, text }); this.close(n, text); }
  close(n, text) { if (this.over) return; this.over = true; setJudge(null); if (G.mode !== 'play') return; if (n) G.win(n, text, this.extra); else G.lose(text, this.extra); }

  step(dt, t, play) {
    const S = this.s, tip = $('tip'); let say = '';
    // nobody else here (yet): the level as it always was, but remember what happens for whoever drops in
    if (!this.ids.length && !this.held && this.out <= 0) { play(); this.friends(dt, t); this.flush(); this.hint = 9; return; }
    if (!this.got) { if (tip.textContent !== 'Waiting for the host to start') tip.textContent = 'Waiting for the host to start'; return; }
    if (this.late !== undefined) { const m = this.up[0]; if (this.late && m) { S.rise([...m.at], true); this.late = undefined; } else if (!this.late) this.late = undefined; }
    if (this.held || this.out > 0) {
      if (S.down) { G.in.x = G.in.y = 0; S.down(dt, t); } S.body.visible = false;
      const m = this.up[0]; if (m && m.q) { m.body.getWorldPosition(V); this.eye.lerp(V, 1 - Math.exp(-dt * 4)); G.camera.position.lerp(W.copy(this.eye).add(this.from), 1 - Math.exp(-dt * 5)); G.camera.lookAt(this.eye); G.focus.copy(this.eye); }
      if (this.held) say = S.race ? `You made it! ${this.left > 0 ? Math.ceil(this.left) + 's for everybody else' : ''}` : '';
      else { this.out = Math.max(0.01, this.out - dt); say = !this.saves ? 'Out of comebacks. Cheer them on!' : `Back in ${Math.ceil(this.out)}`; if (this.out <= 0.01 && this.saves && m) { this.saves--; this.out = 0; S.body.visible = true; G.camera.up.set(0, 1, 0); S.rise([...m.at]); Sfx.ascend(); G.banner(this.saves ? `${this.saves} comeback${this.saves > 1 ? 's' : ''} left` : 'Last chance!'); this.tell({ k: 't.sd', n: this.n, w: -1 }); } }
    } else play();
    if (G.mode !== 'play') return;
    this.friends(dt, t); this.hint -= dt; if (!say && this.left > 0) say = `${Math.ceil(this.left)}s left`; if (!say && this.hint > 0) say = this.tip; if (tip.textContent !== say) tip.textContent = say;
    this.flush(); this.since += dt;
    if (this.since > RATE && this.clear()) {
      this.since = 0; const m = { k: 't.sp', n: this.n, id: this.me, a: S.me().map(r3), o: this.held ? 2 : this.out > 0 ? 1 : 0 };
      if (this.host) { m.t = r3(G.time); if (S.clock) m.c = r3(S.clock()); if (S.sync && ++this.beat % 3 === 0) m.y = S.sync().map(r3); if (this.left >= 0) m.l = r3(this.left); } this.stream(m);
    }
    if (this.host) this.ref(dt);
  }
  flush() { if (!this.q.length) return; const e = this.q.splice(0); if (this.host) for (const x of e) this.log.push([this.me, x]); this.say({ k: 't.se', n: this.n, id: this.me, e }); }
  // host: is everybody finished, down or gone?
  ref(dt) {
    for (const id of [...this.done.keys()]) if (id !== this.me && !this.players()[id]) this.done.delete(id);
    if (this.left >= 0) this.left -= dt; const late = this.left < 0 && [...this.done.values()].some(d => d.fin);
    const all = this.done.has(this.me) && this.ids.every(id => this.done.has(id) || (this.ghosts.get(id) && !this.ghosts.get(id).live));
    if (!all && !late) return; const list = [...this.done.values()].sort((a, b) => b.fin - a.fin || b.n - a.n); if (list[0]) this.finish(list[0].n, list[0].text);
  }
  friends(dt, t) {
    const P = this.players(); for (const [id, m] of this.ghosts) if (!P[id] || P[id].who !== m.who) { m.remove(); this.ghosts.delete(id); }
    for (const id of this.ids) { if (!this.ghosts.has(id)) this.ghosts.set(id, new Ghost(P[id], this.s, this.ids.indexOf(id))); this.ghosts.get(id).step(dt, t); }
  }
}

class Ghost {
  constructor(p, S, i) { this.who = p.who; this.S = S; this.i = i; this.seen = -1e9; this.a = null; this.at = []; this.v = []; this.age = 0; const q = this.q = new Person(p.who, p.form); local(q.root); G.scene.add(q.root); this.body = (S.craft && S.craft(this)) || q.root; local(this.body); if (!this.body.parent) G.scene.add(this.body); this.body.visible = false; const t = this.tag = local(G.sign(nameOf(p.who), 1.9, 0.42, COLORS[p.who], '#14101a', 0.78)); t.material = new THREE.MeshBasicMaterial({ map: t.material.map, fog: false }); t.visible = false; G.scene.add(t); }
  get live() { return performance.now() - this.seen < 4000; }
  get ok() { return !!this.a && this.live && !this.o; }
  hear(a, o) {
    const now = performance.now(), gap = (now - this.seen) / 1000; if (this.a && gap < 0.6) this.v = a.map((x, i) => { const d = (this.S.angle || []).includes(i) ? wrap(x - this.a[i]) : x - this.a[i]; return (this.v[i] || 0) * 0.4 + d / Math.max(0.05, gap) * 0.6; }); else this.v = a.map(() => 0);
    if (!this.at.length) this.at = [...a]; this.a = a; this.o = o | 0; this.seen = now; this.age = 0;
  }
  step(dt, t) {
    const S = this.S, on = this.ok; for (const o of this.parts) o.visible = on; if (!on) { this.fresh = true; return; } this.age += dt;
    const k = this.fresh ? 1 : 1 - Math.exp(-dt * 12), h = Math.min(0.2, this.age), A = S.angle || [], F = S.flat || [];
    this.a.forEach((x, i) => { if (F.includes(i)) { this.at[i] = x; return; } const to = x + (this.v[i] || 0) * h, d = A.includes(i) ? wrap(to - this.at[i]) : to - this.at[i]; this.at[i] = k === 1 || !Number.isFinite(d) ? x : Math.abs(d) > (S.jump || 25) ? x : this.at[i] + d * k; });
    this.fresh = false; S.show(this, this.at, dt, t);
    this.body.getWorldPosition(this.tag.position); W.set(0, 1, 0).applyQuaternion(G.camera.quaternion); this.tag.position.addScaledVector(W, (S.tag || 2.3) * (S.craft ? 1 : Math.max(0.75, this.q.size))); this.tag.scale.setScalar(S.tagSize || 1); this.tag.quaternion.copy(G.camera.quaternion);
  }
  // whatever craft() hung on here comes and goes with them
  get parts() { return Object.values(this).filter(o => o && o.isObject3D); }
  remove() { this.q.root.removeFromParent(); for (const o of this.parts) o.removeFromParent(); }
}
