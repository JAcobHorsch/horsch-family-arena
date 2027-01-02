// Playing with other phones outside the fire run: everybody drives around the same Horschville, and when the host
// opens a level everybody goes in. Most are played side by side (side.js); the big shared fights run on the host's
// phone, are mirrored to the others (mirror.js), and everybody fights in them.
import * as THREE from 'three';
import { Mold, Person, matWorld } from './art.js';
import { G, $, clamp, damp, rand, shift, openLevel, startPlay, padKit, setTap, setHome, resume, freeze, relabel, Walker } from './engine.js';
import { Truck, Plumber } from './plumbing.js';
import { Save } from './save.js';
import { COLORS, nameOf, FAMILY } from './cast.js';
import { LEVELS, REUNION, COLISEUM } from './levels/index.js';
import { Sender, Receiver } from './mirror.js';
import HOUSE from './levels/house-team.js';
import { HELP, SIDE } from './help.js';
import { Side } from './side.js';
import { openTown } from './town.js';

const HALF = Math.PI / 2, RATE = 1 / 15, DOWN = 7, FOOT = 0, WHEELS = 1, AWAY = -1;
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, keyOf = L => L.key || L.id;
const ALLOWED = ['burst', 'pop', 'banner', 'stat', 'bar', 'flash', 'skyTint', 'music'];
let T = null;        // { room, me, host, players, quit(), station() }
let mates = new Map(), game = null, turn = 0, lend = null, since = 0;

export const Team = { get room() { return T && T.room; }, get on() { return !!T && !T.lone; }, get host() { return !!T && !T.lone && T.host; }, get me() { return T ? T.me : ''; }, get mates() { return mates; }, get game() { return game; }, say: a => act(a), leave: () => T && T.quit() };
const others = () => Object.keys(T.players).filter(id => id !== T.me);

/* ------------------------------ what everybody else looks like ------------------------------ */

const local = o => { o.userData.local = true; return o; };

class Mate {
  constructor(p) {
    this.who = p.who; this.form = p.form; this.mode = AWAY; this.q = null; this.seen = -9; this.pos = new THREE.Vector3(); this.to = new THREE.Vector3(); this.yaw = this.tyaw = 0; this.sp = 0; this.swing = 0; this.swingT = 1;
  }
  make() {
    this.scene = G.scene; this.q = new Person(this.who, this.form); local(this.q.root); G.scene.add(this.q.root); this.truck = null;
    const t = this.tag = local(G.sign(nameOf(this.who), 1.9, 0.42, COLORS[this.who], '#14101a', 0.78)); t.material = new THREE.MeshBasicMaterial({ map: t.material.map, fog: false }); G.scene.add(t); this.mode = AWAY; this.fresh = true; this.a = null;
  }
  hear(a) { this.a = a; this.seen = performance.now(); if (a[0] !== this.mode) this.fresh = true; }
  step(dt, t, rule) {
    if (this.scene !== G.scene) this.make(); const a = this.a, q = this.q, on = !!a && a[0] !== AWAY && performance.now() - this.seen < 4000; q.root.visible = this.tag.visible = on; if (this.truck) this.truck.g.visible = on && a[0] === WHEELS; if (!on) return;
    if (a[0] !== this.mode) {
      if (this.mode === WHEELS) this.truck.seat(q, false); this.mode = a[0]; q.root.rotation.set(0, 0, 0); q.root.scale.setScalar(1);
      if (this.mode === WHEELS) { if (!this.truck || this.truck.scene !== G.scene) { this.truck = new Truck(a[1], a[3], a[4]); this.truck.scene = G.scene; local(this.truck.g); } this.truck.seat(q, true); this.truck.g.visible = true; } local(q.root);
    }
    const k = this.fresh ? 1 : 1 - Math.exp(-dt * 13); this.to.set(a[1], a[2], a[3]); if (this.to.distanceTo(this.pos) > 14) this.pos.copy(this.to); this.pos.lerp(this.to, k); this.fresh = false; this.yaw += Math.atan2(Math.sin(a[4] - this.yaw), Math.cos(a[4] - this.yaw)) * k; this.sp = a[5];
    let head = 2.25;
    if (this.mode === WHEELS) { const R = this.truck; Object.assign(R, { x: this.pos.x, y: this.pos.y, z: this.pos.z, yaw: this.yaw, sp: this.sp, steer: a[6], jet: a[7] }); R.pose(dt, true); if (a[7]) G.scene && spark(this.pos.x - Math.sin(this.yaw) * 3.2, this.pos.y + 0.7, this.pos.z - Math.cos(this.yaw) * 3.2); this.at = R; head = 4.3; }
    else {
      const down = a[8]; if (a[7] !== this.swing) { this.swing = a[7]; this.swingT = 0; } this.swingT = Math.min(1, this.swingT + dt / 0.36); q.root.position.copy(this.pos); q.root.rotation.y = this.yaw; q.root.rotation.x = damp(q.root.rotation.x, down ? -1.45 : 0, 9, dt);
      q.pose(dt, t, { speed: down ? 0 : this.sp, air: !!a[6], vy: 1, spikeT: -1, swing: this.swingT < 1 && this.swing ? (this.swing - 1) % 3 + 1 : 0, swingT: this.swingT, set: a[9] ? { ar: -1.35 - a[10] * 0.9, al: -1.35 - a[10] * 0.9, arz: 0.28, alz: -0.28 } : undefined });
      if (a[9]) quiet(() => { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), v = 25; for (let i = 0; i < 5; i++) { const u = rand(0.02, 0.75), h = Math.cos(a[10]) * v * u; G.burst(this.pos.x + s * h, 1.2 + Math.sin(a[10]) * v * u - 5.5 * u * u, this.pos.z + c * h, 1, ['#8fe0ff', '#ffffff'], 0.8, 0.22, 2); } });
    }
    this.tag.position.set(this.pos.x, this.pos.y + head * (this.mode === FOOT ? Math.max(0.75, q.size) : 1), this.pos.z);
    this.tag.quaternion.copy(G.camera.quaternion);
  }
}
const spark = (x, y, z) => quiet(() => G.burst(x, y, z, 1, ['#7ad8ff', '#ffffff'], 3, 0.3, 3));
// sparks each phone makes for itself
let hush = false; const quiet = f => { hush = true; f(); hush = false; };
function stepMates(dt, t, rule) { for (const m of mates.values()) m.step(dt, t, rule); }

/* ------------------------------ getting together ------------------------------ */

const say = (m, id) => T.room.send(m, id);
function meet() { const ids = others(); for (const id of [...mates.keys()]) if (!ids.includes(id)) bye(id); for (const id of ids) { const p = T.players[id], m = mates.get(id); if (!m || m.who !== p.who || m.form !== p.form) { if (m) bye(id); mates.set(id, new Mate(p)); } } }
function bye(id) { const m = mates.get(id); if (!m) return; mates.delete(id); if (m.q) { m.q.root.removeFromParent(); m.tag.removeFromParent(); } if (m.truck) m.truck.g.removeFromParent(); }

// The station hands over the room. first: 'town' or a level key. The host decides; guests call this when told to.
export function begin(ctx, first) { T = ctx; mates = new Map(); game = null; lend = T.host ? null : lend; meet(); if (T.host) { if (first === 'town') home(); else play(find(first)); } }
// Playing alone runs on the same rails, with nobody on the other end, so a friend can drop in at any moment.
const NOBODY = { send() {}, stream() {}, clear: true, quiet: () => 0 };
export function solo(L) { T = { lone: true, room: NOBODY, me: 'host', host: true, players: { host: { who: Save.who, form: Save.tiers(Save.who).form } } }; mates = new Map(); play(L); }
export const rest = () => { if (T && T.lone) stop(); };
// The first friend is here while I am in the middle of something: share it as it is.
export function adopt(ctx) {
  if (Team.on) return; const on = T && game && G.mode !== 'hub'; T = ctx; mates = new Map(); meet(); const L = window.WORLD.level;
  if (on) Object.assign(L, { room: 'Town', quit: L.teamQuit, src: undefined }); else { game = null; if (L && L.plaza) Object.assign(L, townPlan()); } if (L) relabel();
}
// who the host is being right now
export const starring = () => (T && game ? game.who : Save.who);
// the host's menu stops the level for everybody
export function pause(on) { if (Team.on && T.host && game) say({ k: 't.pause', on, who: T.players[T.me].who }); }
export function stop() { if (!T) return; T = null; game = null; G.pals = []; setTap(null); mates = new Map(); }
const find = key => [HOUSE, ...LEVELS, REUNION, COLISEUM].find(L => keyOf(L) === key);

// host: everybody back to town
export function home(from) { if (!T.host) return; say({ k: 't.town', from: from || null, lend: Save.lend(), players: T.players }); toTown(from); }
function toTown(from) { game = null; G.pals = []; setTap(null); setHome(null); openTown(from); }
// what openTown adds when other phones are along
export const townPlan = () => (rest(), T ? { room: T.host ? 'Station' : 'Leave', quit: () => (T.host ? T.station() : T.quit()), lend: T.host ? undefined : lend && { ...lend, up: { ...lend.up, [Save.who]: Save.tiers(Save.who) } } } : {});

export function join(id) {
  if (!T) return; meet(); say({ k: 't.team', players: T.players }); quiet(() => G.banner(`${nameOf(T.players[id].who)} is here!`)); Sfx.door();
  if (game && G.mode !== 'over') { game.ticket.players = T.players; game.stat = game.bar = undefined; if (!game.side) addPal(id); say(game.ticket, id); } else say({ k: 't.town', from: null, lend: Save.lend(), players: T.players }, id);
}
export function drop(id) { if (!T) return; const p = mates.get(id); meet(); G.pals = G.pals.filter(q => q.id !== id); say({ k: 't.team', players: T.players }); if (p) quiet(() => G.banner(`${nameOf(p.who)} left`)); }
// picked a different person in town
export function swap(who) { if (!T) return; const p = { who, form: Save.tiers(who).form }; if (T.host) { T.players[T.me] = p; say({ k: 't.team', players: T.players }); } else say({ k: 't.who', ...p }); }

// town: each phone moves itself and tells the others. a = [mode, x, y, z, yaw, speed, steer or air, jet or swing]
export function inTown(dt, t, a) { if (!T) return; tell(dt, a); stepMates(dt, t); }
function tell(dt, a) { if ((since += dt) < 1 / 12 || !T.room.clear) return; since = 0; T.room.stream({ k: 't.p', id: T.me, a: a.map(v => (typeof v === 'number' ? r3(v) : v ? 1 : 0)) }); }
// a guest is at a door: only the host can open levels
export function ask(what) { Sfx.coin(); if (!T.host) { say({ k: 't.ask', what }); G.pop('Asked the host', G.focus.x, 4, G.focus.z, 30, '#ffd24a'); } }

const people = m => { const o = {}; for (const [id, p] of Object.entries(m || {}).slice(0, 4)) if (p && FAMILY.includes(p.who)) o[id] = { who: p.who, form: p.form === true }; return o; };
export function hear(id, m) {
  if (!T || typeof m.k !== 'string') return; const S = game && game.side;
  if (S && m.n === game.n && (m.k.startsWith('t.s') || m.k === 't.end')) { S.hear(id, m); return; }
  if (S && T.host && m.k === 't.ready') { if (m.n === game.n) S.welcome(id); return; }
  if (m.k === 't.p') {
    if (!Array.isArray(m.a)) return; const from = T.host ? id : m.id, q = mates.get(from); if (!q) return; const a = m.a.slice(0, 11).map(v => (Number.isFinite(v) ? v : 0)); q.hear(a);
    if (T.host) { const p = G.pals.find(p => p.id === id); if (p) p.hear(a); for (const o of others()) if (o !== id && T.room.clear) say({ k: 't.p', id, a }, o); } return;
  }
  if (T.host) {
    if (m.k === 't.who') { const p = people({ p: m }).p; if (p && T.players[id]) { T.players[id] = p; meet(); say({ k: 't.team', players: T.players }); } }
    else if (m.k === 't.ask') { const p = T.players[id]; G.banner(`${nameOf(p.who)} wants ${String(m.what).slice(0, 30)}`); Sfx.coin(); }
    else if (m.k === 't.ready' && game && m.n === game.n) { if (m.sign === game.send.sign) { game.send.resync(); game.allSolids = true; } else { console.warn('mirror mismatch', m.sign, game.send.sign); G.banner('Could not match levels'); } const p = G.pals.find(p => p.id === id); if (p) p.away = true; }
    else if (m.k === 't.a' && game && m.n === game.n) { const p = G.pals.find(p => p.id === id); if (p) p.does(m); }
    return;
  }
  if (m.k === 't.pause') { if (game) freeze(m.on === true && FAMILY.includes(m.who) ? nameOf(m.who) : ''); return; }
  if (m.k === 't.team') { T.players = people(m.players); meet(); }
  else if (m.k === 't.town') { lend = m.lend || lend; if (m.players) T.players = people(m.players); meet(); toTown(m.from); }
  else if (m.k === 't.level') { if (m.players) T.players = people(m.players); meet(); follow(m); }
  else if (game && m.n === game.n) {
    if (m.k === 't.w') { game.got = true; game.recv.put(m); for (const e of m.fx || []) fx(e); if (m.q) for (const s of m.q) putSolid(s); if (m.l) game.lead = m.l; if (m.f !== undefined) game.flag = m.f; if (m.o && game.run.state && !game.run.state.open) game.run.state.open = true; }
    else if (m.k === 't.note' && game.run.note && Array.isArray(m.a)) game.run.note(...m.a);
    else if (m.k === 't.hurt' && game.me.take) game.me.take(+m.d || 0, +m.x || 0, +m.z || 0, true);
    else if (m.k === 't.heal' && game.me.max) { game.me.hp = Math.min(game.me.max, game.me.hp + 45); G.flash('#4ae86a', 0.3); }
    else if (m.k === 't.end') { if (G.mode === 'menu') resume(); for (const e of m.fx || []) fx(e); const n = clamp(m.w | 0, 0, 3), text = String(m.text).slice(0, 400); if (n) G.win(n, text); else G.lose(text); }
  }
}
// a guest on foot has health of their own, so the bar shows that and not the host's
function fx([k, a]) { if (k === 'bar') return; if (k === 'sfx') { if (typeof Sfx[a[0]] === 'function') Sfx[a[0]](); } else if (k === 'shake') G.shake(a[0]); else if (ALLOWED.includes(k)) G[k](...a); }

/* ------------------------------ host: running a level for everybody ------------------------------ */

export function play(L) { if (!T || !T.host) return; if (L.page) L = find(keyOf(L)); const seed = 1 + Math.floor(Math.random() * 2e9); start(L, seed); }
function addPal(id) {
  if (G.pals.some(p => p.id === id)) return;
  G.pals.push({
    id, who: T.players[id].who, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, r: 0.34, hp: 100, away: true, safe: 0, cheer: 0, wait: 0, k: 1, mode: AWAY, on: null,
    hear(a) { const now = performance.now(), dt = Math.max(0.03, (now - (this.t0 || now - 80)) / 1000); this.t0 = now; if (a[0] === this.mode) { this.vx = clamp((a[1] - this.x) / dt, -40, 40); this.vz = clamp((a[3] - this.z) / dt, -40, 40); } this.mode = a[0]; this.x = a[1]; this.y = a[2]; this.z = a[3]; this.yaw = a[4]; this.r = a[0] === WHEELS ? 1.7 : 0.34; this.away = a[0] !== FOOT || !!a[8]; },
    take(d, x, z) { if (this.safe > 0 || this.away) return false; this.safe = 1.1; say({ k: 't.hurt', n: game.n, d: r2(d), x: r2(x), z: r2(z) }, id); return true; },
    heal() { say({ k: 't.heal', n: game.n }, id); },
    does(m) {
      const g = game, s = g.run.state, R = g.rule; if (m.a === 'ready') { if (g.run.ready) g.run.ready(this); return; } if (G.mode !== 'play') return; if (Number.isFinite(m.p)) this.k = clamp(m.p, 1, 8);
      if (m.a === 'cheer') G.pop(['Woo!', 'Let\'s go!', 'Yeah!', 'Nice!'][Math.floor(rand(0, 4))], this.x, this.y + 2.6, this.z, 28, COLORS[this.who]);
      else if (m.a === 'hit' || m.a === 'spike') { if (this.wait > 0 || this.mode !== FOOT) return; this.wait = m.a === 'hit' ? 0.2 : 0.5; if (m.a === 'hit') { if (R.act) R.act(s, this, m.h === 1); } else if (R.spike) R.spike(s, this); }
      else if (R.use) R.use(s, this, m);
    },
  });
}
// how a level I host ends: alone it is an ordinary level
const ways = (L, from) => { const teamQuit = () => home(from); return { teamQuit, ...(T.lone ? { src: L } : { room: 'Town', quit: teamQuit }), again: () => (Team.on ? play(L) : solo(L)) }; };
function start(L, seed) {
  if (SIDE[keyOf(L)]) { beside(L, { n: ++turn, seed, who: L.id, lend: Save.lend() }); return; }
  const n = ++turn, who = L === COLISEUM || L.any ? Save.who : L.id, rule = HELP[keyOf(L)], g = game = { n, rule, q: [], t: 0, solids: [], run: null, L, who };
  g.ticket = { k: 't.level', n, key: keyOf(L), seed, who, lend: Save.lend(), players: T.players }; setTap(null); G.pals = []; for (const id of others()) addPal(id);
  say(g.ticket);
  const plan = { ...L, id: who, seed, ...ways(L, L === COLISEUM ? 'coliseum' : L === REUNION ? 'reunion' : L.id) };
  plan.build = G2 => { const r = L.build.call(plan, G2), up = r.update; r.update = (dt, t) => { up.call(r, dt, t); if (g.send && G.mode === 'play') hostStep(g, dt, t); }; return r; };
  openLevel(plan); if (game !== g) return; g.run = window.WORLD.run; g.send = new Sender(G.scene);
  g.list = rule.drive ? null : (G.walkers[0] || {}).solids;
  setTap((k, a) => {
    if (hush || !others().length) return; if (k === 'note') { say({ k: 't.note', n, a }); return; } if (k === 'end') { flush(g, { k: 't.end', n, w: a[0], text: a[1], fx: g.q.splice(0) }); return; }
    if (k === 'stat' || k === 'bar') { const s = JSON.stringify(a); if (g[k] === s) return; g[k] = s; } if (k === 'skyTint') a = [a[0].isColor ? '#' + a[0].getHexString() : a[0]]; if (g.q.length < 70) g.q.push([k, a.map(v => (typeof v === 'number' ? r2(v) : v === undefined ? null : v)).map((v, i) => (v === null ? a[i] : v)).filter(v => v !== undefined)]);
  });
}
const flush = (g, m) => say(m);
function hostStep(g, dt, t) {
  if (!others().length) { stepMates(dt, t, g.rule); g.q.length = 0; return; }
  // somebody gone quiet can't be hit, and doesn't keep the team standing
  for (const p of G.pals) { if (performance.now() - (p.t0 || 0) > 3000) p.away = true; p.safe -= dt; p.wait -= dt; p.cheer -= dt; if (g.rule.near && (p.mode === WHEELS ? true : p.mode === FOOT && !p.away)) g.rule.near(g.run.state, p, dt); if (p.mode === FOOT && g.list) p.on = g.list.find(s => !s.off && Math.abs(s.y - p.y) < 0.3 && (s.r !== undefined ? Math.hypot(s.x - p.x, s.z - p.z) < s.r : Math.abs(s.x - p.x) < s.w / 2 && Math.abs(s.z - p.z) < s.d / 2)) || null; }
  stepMates(dt, t, g.rule); g.t += dt; if (G.mode !== 'play' || g.t < RATE || !T.room.clear) return; g.t = 0;
  const m = { k: 't.w', n: g.n, ...g.send.take() }; if (g.q.length) m.fx = g.q.splice(0); const s = g.run.state || {};
  if (g.list) { const out = []; g.list.forEach((q, i) => { let l = g.solids[i]; const fresh = !l || g.allSolids; if (!l) l = g.solids[i] = {}; if (fresh || q.x !== l.x || q.y !== l.y || q.z !== l.z || !!q.off !== l.off || q.r !== l.r) { Object.assign(l, { x: q.x, y: q.y, z: q.z, off: !!q.off, r: q.r }); const e = [i, r3(q.x), r3(q.y), r3(q.z), q.off ? 1 : 0]; if (fresh || q.r !== undefined) e.push(q.r === undefined ? -1 : q.r, q.h || 0, q.w || 0, q.d || 0, q.bounce || 0, q.slick || 0, q.ghost ? 1 : 0); out.push(e); } }); g.allSolids = false; if (out.length) m.q = out; }
  const C = s.road ? (s.foot ? s.P : s.T || s.C) : G.walkers[0]; if (C) m.l = [r2(C.x), r2(C.y), r2(C.z), C.on || C.sp !== undefined || C.floor > -1e8 ? 1 : 0, r2(C.yaw)];
  if (g.rule.flag) m.f = g.rule.flag(s); if (s.open) m.o = 1;
  T.room.stream(m);
}

/* ------------------------------ side by side: every phone runs the level ------------------------------ */

function beside(L, m) {
  const host = T.host, key = keyOf(L), me = Save.who, g = game = { n: m.n, L, run: null, who: m.who };
  // on everybody's screen the host is whoever this level is about
  const star = { who: m.who, form: !!(((m.lend || {}).up || {})[m.who] || {}).form }, cast = () => (T.players.host ? { ...T.players, host: star } : T.players);
  const S = g.side = new Side({ n: m.n, host, me: T.me, tip: SIDE[key], players: cast, say: (q, id) => say(q, id), stream: q => T.room.stream(q), clear: () => T.room.clear });
  // my own upgrades and looks, everything else as the host has it
  if (host) { g.ticket = { k: 't.level', n: m.n, key, seed: m.seed, who: m.who, lend: m.lend, players: T.players }; say(g.ticket); } const save = host ? m.lend : { ...m.lend, up: { ...(m.lend || {}).up, [me]: Save.tiers(me) } };
  const plan = { ...L, id: host ? L.id : me, key, seed: m.seed, lend: save, side: S, ...(host ? ways(L, L.id) : { room: 'Leave', quit: () => { if (G.mode === 'over') toTown(); else T.quit(); }, again: undefined }) };
  setTap(null); G.pals = []; plan.build = G2 => { const r = L.build.call(plan, G2); S.attach(r); return r; };
  openLevel(plan); if (game !== g) return; g.run = window.WORLD.run; if (host) return;
  startPlay(); Voices.cast(me); G.banner(L.title); say({ k: 't.ready', n: m.n });
}

/* ------------------------------ everybody else: in the shared fights ------------------------------ */

function follow(m) {
  const L = find(m.key); if (!L || L.page) return; if (SIDE[m.key]) { beside(L, m); return; } if (!HELP[m.key]) return; setTap(null); G.pals = []; const rule = HELP[m.key], g = game = { n: m.n, rule, L, run: null, lead: null, flag: 0 };
  const plan = { ...L, id: FAMILY.includes(m.who) ? m.who : L.id, key: keyOf(L), seed: m.seed, lend: m.lend, room: 'Leave', quit: () => { if (G.mode === 'over') toTown(); else T.quit(); } };
  plan.build = G2 => { const r = L.build.call(plan, G2), up = r.update; let first = true; r.update = (dt, t) => { if (first) { first = false; up.call(r, dt, t); } else guestStep(g, dt, t); }; r.start = null; r.over = (dt, t) => { g.recv.step(dt); stepMates(dt, t, rule); }; return r; };
  openLevel(plan); if (game !== g) return; g.run = window.WORLD.run; g.recv = new Receiver(G.scene); const W = G.walkers[0]; g.solids = W ? W.solids : []; for (const q of g.solids) { q.dx = q.dy = q.dz = 0; }
  g.me = new Helper(g, W); for (const e of document.querySelectorAll('#team')) e.classList.add('off'); startPlay(); Voices.cast(Save.who); G.banner(L.title); $('hudName').textContent = nameOf(Save.who); g.hint = 9; say({ k: 't.ready', n: m.n, sign: g.recv.sign });
}
function putSolid(e) {
  const [i, x, y, z, off, r, h, w, d, bounce, slick, ghost] = e, L = game.solids; if (!Number.isInteger(i) || i < 0 || i > 2000) return; let q = L[i];
  if (!q) { if (r === undefined) return; while (L.length < i) L.push({ x: 0, y: -999, z: 0, w: 0, d: 0, h: 1, off: true }); q = L[i] = { x, y, z }; }
  if (r !== undefined) { if (r >= 0) q.r = r; q.h = h; if (r < 0) { q.w = w; q.d = d; } q.bounce = bounce || undefined; q.slick = slick || undefined; q.ghost = !!ghost; } q.off = !!off; q.to = [x, y, z];
}
function guestStep(g, dt, t) {
  g.recv.step(dt); const k = 1 - Math.exp(-dt * 17);
  for (const q of g.solids) if (q.to) { const [x, y, z] = q.to; if (Math.abs(x - q.x) + Math.abs(y - q.y) + Math.abs(z - q.z) > 12) { q.x = x; q.y = y; q.z = z; q.dx = q.dy = q.dz = 0; } else shift(q, q.x + (x - q.x) * k, q.y + (y - q.y) * k, q.z + (z - q.z) * k); }
  g.me.step(dt, t); if (g.run.local && g.me.P) g.run.local(dt, t, g.me.P, act, g.me.P.U); stepMates(dt, t, g.rule); tell(dt, g.me.pack()); g.hint -= dt;
  const tip = !g.got ? 'Waiting for the host to start' : g.me.out > 0 ? `Back up in ${Math.ceil(g.me.out)}` : g.hint > 0 ? g.rule.tip : ''; if ($('tip').textContent !== tip) $('tip').textContent = tip;
}
export const act = (a, o) => say({ k: 't.a', n: game.n, a, ...o });

// Runs (and sometimes drives) through the host's level.
class Helper {
  constructor(g, W) {
    this.g = g; const who = Save.who, p = new Person(who, Save.tiers(who).form), R = g.rule, s = g.run.state; local(p.root); G.scene.add(p.root); this.road = s && s.road; this.placed = false; this.out = 0; this.n = 0;
    const P = this.P = new Plumber({ who, person: p, mate: true, max: 120 + Save.power(who).a * 8, hp: 120 + Save.power(who).a * 8, U: Save.power(who), solids: this.road ? [{ x: 0, y: 0, z: 0, w: 500, d: 500, h: 1 }] : g.solids, floor: W ? W.floor : 0 });
    if (W && !this.road) for (const k of ['jump', 'grav', 'glide', 'air', 'auto', 'minPitch', 'camFloor', 'clip']) if (W[k] !== undefined) P[k] = W[k]; if (W) { P.dist = clamp(W.dist, 7, 11); P.pitch = Math.max(0.25, W.pitch); P.speed = Math.max(7, W.speed); P.jump = Math.max(9, P.jump); } if (P.minPitch < -0.1) P.minPitch = -0.1;
    P.keep = this.road ? this.road.foot : W && W.keep; if (R.box) P.keep = b => { b.x = clamp(b.x, R.box[0], R.box[1]); b.z = clamp(b.z, R.box[2], R.box[3]); };
    if (R.hose && W) { P.dist = W.dist; P.pitch = W.pitch; P.minPitch = W.minPitch; P.place(0, 0, 4, Math.PI); }
    if (g.run.fit) g.run.fit(P); const hard = k => r2((1 + k * 0.12) * (P.might || 1)); P.onSwing = heavy => { this.n++; act('hit', { h: heavy ? 1 : 0, p: hard(P.U.w) }); }; P.throwBall = () => { act('spike', { p: hard(P.U.r) }); }; P.onKo = () => { this.out = DOWN; G.pop('Down!', P.x, P.y + 2.4, P.z, 36, '#ff8a7a'); };
    if (R.drive) { this.T = new Truck(0, 0, 0); local(this.T.g); this.T.seat(p, true); this.mode = WHEELS; } else this.mode = FOOT; this.kit();
  }
  get max() { return this.P.max; } get hp() { return this.P.hp; } set hp(v) { this.P.hp = v; }
  take(d, x, z) { if (this.out > 0 || this.mode !== FOOT) return; this.P.safe = 0; this.P.take(d, x, z); }
  kit() { const R = this.g.rule, t = this.road && this.road.foot; padKit(this.mode === WHEELS ? { a: 'Jet', b: t ? 'Hop out' : '', c: 'Honk' } : R.hose ? { a: 'Spray', b: 'Blast' } : R.shout ? { a: 'Jump', b: 'SHOUT' } : { a: R.act ? 'Whack' : '', b: 'Jump', c: R.spike ? 'Spike' : 'Cheer' }); }
  place() { const l = this.g.lead, a = rand(0, 6.28), P = this.P; if (this.mode === WHEELS) { Object.assign(this.T, { x: l[0] + Math.cos(l[4]) * (this.g.n + others().indexOf('host') + 5), z: l[2] - Math.sin(l[4]) * 5, yaw: l[4], y: l[1] + 0.2, vx: 0, vz: 0, kx: undefined }); } else { P.place(l[0] + Math.cos(a) * 0.5, l[1] + 0.9, l[2] + Math.sin(a) * 0.5, l[4]); P.vy = 5; } this.placed = true; P.safe = 1.5; }
  step(dt, t) {
    const I = G.in, P = this.P, l = this.g.lead; if (!this.placed) { if (l && (l[3] || this.mode === WHEELS)) this.place(); else { if (l) G.camera.position.set(l[0] + 7, l[1] + 6, l[2] + 7), G.camera.lookAt(l[0], l[1] + 1, l[2]); P.p.root.visible = false; return; } } P.p.root.visible = true;
    if (this.out > 0) { this.out -= dt; P.p.root.rotation.x = damp(P.p.root.rotation.x, -1.45, 8, dt); I.x = I.y = 0; P.pose = {}; P.vx = P.vz = 0; P.draw(dt); if (this.out <= 0) { P.p.root.rotation.x = 0; P.hp = P.max; if (l) this.place(); Sfx.ascend(); } return; }
    const R0 = this.g.rule; if (R0.truckAt && this.g.flag >= R0.truckAt && this.mode === FOOT) this.board();
    if (this.mode === WHEELS) {
      const R = this.road; this.T.drive(dt, I.x, I.y, I.a, { ground: R.ground, keep: R.keep, max: R.max }); I.lookX = I.lookY = 0; this.T.camera(dt, { solids: R.solids }); G.dim('a', this.T.pressure < 2); if (I.cHit) { Sfx.coin(); act('cheer'); }
      if (I.bHit && R.foot) { if (Math.abs(this.T.sp) < 15) { this.mode = FOOT; this.T.seat(P.p, false); local(P.p.root); this.T.vx = this.T.vz = this.T.sp = 0; P.place(this.T.x + Math.cos(this.T.yaw) * 2.7, this.T.y, this.T.z - Math.sin(this.T.yaw) * 2.7, this.T.yaw); this.kit(); Sfx.jump(); } else Sfx.denied(); } return;
    }
    if (R0.hose) { P.update = Walker.prototype.update; const el = clamp(-P.pitch + 0.2, -0.35, 1.15); P.pose = { set: { ar: -1.35 - el * 0.9, al: -1.35 - el * 0.9, arz: 0.28, alz: -0.28 } }; I.aHit = false; P.update(dt, { noJump: true, speed: I.a ? 0.65 : 1 }); P.yaw = P.camYaw; this.wet = I.a ? 1 : 0; this.el = el; this.calm(dt); return; }
    if (R0.shout) { this.yell(dt); I.bHit = I.aHit; I.b = I.a; I.aHit = I.cHit = I.a = false; }
    if (this.T) { const by = Math.hypot(P.x - this.T.x, P.z - this.T.z) < 4.6; G.label('b', by ? 'Drive' : 'Jump'); this.T.pose(dt); G.zoom = damp(G.zoom, 1, 5, dt); if (by && I.bHit) { this.mode = WHEELS; P.pose = {}; P.p.root.rotation.set(0, 0, 0); this.T.seat(P.p, true); this.T.kx = undefined; this.kit(); Sfx.stomp(); return; } }
    if (R0.shout) { /* jump is on the first button here */ } else if (!this.g.rule.act) { I.aHit = I.bHit = I.aHit || I.bHit; I.aHit = false; } else if (I.a && !P.swing && P.want <= 0) I.aHit = true;
    if (I.cHit && !this.g.rule.spike) { act('cheer'); I.cHit = false; Sfx.coin(); } P.en = Math.min(100, P.en + dt * 12); P.update(dt);
    this.calm(dt);
    if (l && l[3] && (P.y < l[1] - 14 || (P.y < -7 && P.floor < -1e8) || Math.hypot(P.x - l[0], P.z - l[2]) > (this.g.rule.leash || 50))) { this.place(); G.banner('Back to the group'); }
  }
  calm() { const P = this.P; G.bar(P.hp / P.max, `${nameOf(Save.who)}${this.g.run.purse ? `: ${this.g.run.purse()}` : ' (you)'}`, P.hp < P.max * 0.4 ? '#ff5a3c' : '#4ae86a'); }
  // the level brought trucks for everybody
  board() {
    const P = this.P, s = this.g.run.state, a = Math.atan2(P.x, P.z) + 0.5 + others().length * 0.3, R = Math.max(14, Math.hypot(P.x, P.z)), T = this.T = new Truck(Math.sin(a) * R, Math.cos(a) * R, a + Math.PI / 2); local(T.g); let cool = 0;
    this.road = { solids: [], max: 20, keep: (b, r) => s.keepTruck(b, r, (x, z, v) => { const now = performance.now(); if (now < cool) return; cool = now + 1200; b.vx = x * 21; b.vz = z * 21; T.pressure = 100; act('ram', { x: r2(x), z: r2(z) }); }) };
    P.pose = {}; P.p.root.rotation.set(0, 0, 0); T.seat(P.p, true); this.mode = WHEELS; this.kit(); Sfx.stomp(); G.banner('You have a truck too!');
  }
  yell(dt) {
    const I = G.in, P = this.P, U = P.U; this.cool = (this.cool || 0) - dt; this.ring = Math.min(1, (this.ring === undefined ? 1 : this.ring) + dt * 2.6); G.dim('b', this.cool > 0);
    if (!this.shock) { this.shock = local(new THREE.Mesh(new THREE.TorusGeometry(1, 0.13, 8, 40).rotateX(HALF), new THREE.MeshBasicMaterial({ color: COLORS[Save.who], transparent: true }))); G.scene.add(this.shock); }
    if (I.bHit && this.cool <= 0) { this.cool = 0.85 * (1 - U.s * 0.07); this.ring = 0; this.n++; Sfx.screech(); G.shake(0.3); act('shout', { r: U.r, w: U.w }); }
    this.shock.position.set(P.x, P.y + 0.7, P.z); this.shock.scale.setScalar(0.5 + this.ring * 6); this.shock.material.opacity = 1 - this.ring;
  }
  // the Coliseum: new gear on, back on your feet
  again() { const P = this.P; if (this.g.run.fit) this.g.run.fit(P); this.out = 0; P.hp = P.max; P.safe = 2.5; P.p.root.rotation.x = 0; if (this.g.lead) this.place(); }
  pack() { const P = this.P, T = this.T; if (!this.placed) return [AWAY, 0, 0, 0, 0]; return this.mode === WHEELS ? [WHEELS, T.x, T.y, T.z, T.yaw, T.sp, T.steer, T.jet ? 1 : 0] : [FOOT, P.x, P.y, P.z, P.yaw, Math.hypot(P.vx, P.vz), P.on ? 0 : 1, this.n, this.out > 0 ? 1 : 0, this.wet || 0, r2(this.el || 0)]; }
}
