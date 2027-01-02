// The co-op fire station: scan the code on the wall, take a seat, and roll out together.
import * as THREE from 'three';
import { Mold, Person } from './art.js';
import { G, $, rand, drawFace, openLevel, openScene, openSheet, startPlay, setHome } from './engine.js';
import { Truck } from './plumbing.js';
import { Save } from './save.js';
import { BUILD } from './version.js';
import { FAMILY, COLORS, nameOf } from './cast.js';
import { COOP } from './levels/index.js';
import { setCrew } from './levels/coop.js';
import { Team, begin, adopt, starring, stop, hear as teamHear, join as teamJoin, drop as teamDrop } from './together.js';
import { openTown } from './town.js';
import { Room, SEATS, drawQr, joinLink, cleanCode, stayAwake } from './net.js';

const ROLE = ['Truck 1 driver', 'Truck 1 hose', 'Truck 2 driver', 'Truck 2 hose'], SPOT = [[-3.9, 3.4], [-1.5, 3.4], [1.5, 3.4], [3.9, 3.4]];
const WHY = {
  service: 'The phones could not reach the connection service. Check the internet connection, or play on this device.',
  gone: 'That station is not open anymore. Ask for a new code.',
  blocked: 'These phones could not reach each other. Put them on the same Wi-Fi and try again.',
  full: 'That station is full. Four is the most it holds.',
  lost: 'Lost the connection to the host phone.',
  ended: 'The host stopped playing together.',
};
// two phones with different versions can't agree on anything
const old = v => `One phone has an older version of the game (this one is build ${BUILD}, the other is ${Number.isInteger(v) ? v : 'older'}). Refresh the page on both and try again.`;
function warn(v) { note = old(v); draw(); if (G.mode === 'play') G.banner('A friend needs to refresh'); }
let room = null, exit = null, note = '', me = 'host', playing = false, crew = null, shown = '', taken = null, watch = () => {};
let players = {}, seats = Array(SEATS).fill(null);
const form = id => !!Save.tiers(id).form;

/* ------------------------------ the garage ------------------------------ */

const SET = {
  town: true, id: 'tim', music: 'suburb-day', controls: {}, close() { quit(); },
  build() {
    G.sky({ top: '#2a2440', hor: '#5a3a4a', bot: '#2a2440', hemi: 2.1, hemiTop: '#fff0e0', hemiBot: '#6a4a4a', sun: 2, sunColor: '#ffe6c0', dir: [-7, 20, 22], fog: [40, 110] });
    const m = new Mold(); m.box(0, -0.3, 2, 40, 0.6, 30, '#8a8f9c').box(0, 6, -9, 40, 13, 0.5, '#b8433a'); for (let y = 0; y < 9; y++) m.box(0, 0.7 + y * 1.3, -8.72, 40, 0.07, 0.05, '#8e2f28');
    for (const s of [-1, 1]) { m.box(s * 4, 3.1, -8.6, 6.2, 6.2, 0.3, '#e8ecf4'); for (let y = 0; y < 5; y++) m.box(s * 4, 0.9 + y * 1.2, -8.4, 6, 0.08, 0.1, '#9aa4b4'); m.box(s * 4, 0.02, 0, 0.25, 0.04, 14, '#ffd24a').box(s * 7.4, 0.02, 0, 0.25, 0.04, 14, '#ffd24a').box(s * 0.7, 0.02, 0, 0.25, 0.04, 14, '#ffd24a'); for (let i = 0; i < 5; i++) m.box(s * 9.2, 1.9, -6 + i * 1.5, 0.3, 1.1, 0.9, '#d8a83a').ball(s * 9.2, 2.75, -6 + i * 1.5, 0.36, '#e8322a').box(s * 9.35, 1.6, -6 + i * 1.5, 0.3, 3.2, 1.3, '#5a6080'); }
    m.rod(0, 5, -5, 0.14, 0.14, 11, '#ffd24a').rod(0, 0.05, -5, 1.1, 1.1, 0.1, '#e8322a'); SPOT.forEach(([x, z], i) => m.rod(x, 0.04, z, 0.95, 0.95, 0.08, i < 2 ? '#e8322a' : '#4a86e8').rod(x, 0.06, z, 0.75, 0.75, 0.08, '#fffaf0')); G.add(m);
    const sg = G.sign('FIRE STATION', 12, 2, '#e8322a', '#fff', 0.76); sg.position.set(0, 7.8, -8.6); G.scene.add(sg);
    const rigs = [-1, 1].map(s => new Truck(s * 3.9, -2.6, 0)), folk = Array(SEATS).fill(null);
    return { idle(dt, t) {
      rigs.forEach(r => r.pose(dt));
      for (let i = 0; i < SEATS; i++) {
        const p = players[seats[i]], key = p ? `${seats[i]} ${p.who} ${p.form}` : ''; let f = folk[i];
        if ((f ? f.key : '') !== key) { if (f) G.scene.remove(f.q.root); f = folk[i] = null; if (p) { const q = new Person(p.who, p.form); G.scene.add(q.root); f = folk[i] = { q, key, t: 0 }; G.burst(SPOT[i][0], 1.2, SPOT[i][1], 24, [COLORS[p.who], '#fff', '#ffd24a'], 5, 0.2); } }
        if (f) { f.t += dt; f.q.root.position.set(SPOT[i][0], 0.08 + Math.max(0, 7 - f.t * 13), SPOT[i][1]); f.q.pose(dt, t + i, { speed: 0, spikeT: -1, set: f.t < 2 ? { ar: -2.7 + Math.sin(t * 9) * 0.3, arz: -0.3 } : null }); }
      }
      const tall = innerWidth < innerHeight; const side = innerWidth >= 1000 ? 4.6 : 0; G.camera.position.set(side + Math.sin(t * 0.25) * 0.5, 3.6, tall ? 22 : 15); G.camera.lookAt(side, tall ? -6.6 : side ? 1.4 : -0.6, 0); G.focus.set(0, 0, 0);
    } };
  },
};

/* ------------------------------ the board on the wall ------------------------------ */

function draw() {
  watch(); const host = !room || room.host, n = Object.keys(players).length, ready = room && (room.host ? room.ready : n > 0);
  $('stTitle').textContent = host ? 'Fire Station' : 'You are in!'; if (!ready && !host) $('stTitle').textContent = taken ? 'Who are you?' : 'Joining...';
  $('stNote').textContent = note || (taken ? 'Tap a face to jump in.' : !ready ? (host ? 'Opening the station...' : 'Finding the other phone...') : !host ? (playing ? 'They are out on a call. You roll next round.' : 'Pick who you are. The host chooses where you all go.') : n < 2 ? 'Scan with a phone camera to join. Up to 4 players.' : 'Pick who you are, then choose where to go together.');
  $('stCode').textContent = ready ? room.code : ''; $('stQr').classList.toggle('off', !ready); $('stCodeBox').classList.toggle('off', !ready);
  if (ready && shown !== room.code) { shown = room.code; drawQr($('stQr'), joinLink(room.code)).catch(() => { $('stQr').classList.add('off'); }); }
  const mine = players[me];
  $('stSeats').replaceChildren(...seats.map((id, i) => { const p = players[id], b = document.createElement('button'), c = document.createElement('canvas'), t = document.createElement('span'), s = document.createElement('small'); c.width = c.height = 80; if (p) drawFace(c, p.who, 'smug', 1); t.textContent = p ? nameOf(p.who) + (id === me ? ' (you)' : '') : 'Open seat'; s.textContent = ROLE[i]; t.append(s); b.append(c, t); b.className = `seat ${i < 2 ? 'one' : 'two'}${id === me ? ' on' : ''}${p ? '' : ' open'}`; b.disabled = id === me || !ready || playing; b.addEventListener('click', () => { Sfx.step(); if (room.host) sit(me, i); else room.send({ k: 'seat', n: i }); }); return b; }));
  $('stSeats').classList.toggle('off', !!taken); $('stFaces').classList.toggle('off', !mine && !taken); $('stFaces').classList.toggle('big', !!taken);
  [...$('stFaces').children].forEach((b, i) => { b.classList.toggle('on', !!mine && mine.who === FAMILY[i]); b.disabled = !!taken && taken.includes(FAMILY[i]); });
  $('stGo').classList.toggle('off', !host && !note); $('stGo').textContent = note ? 'Try again' : 'Fire Run'; $('stGo').disabled = !note && (n < 2 || playing); for (const k of ['stCol', 'stRoam']) { $(k).classList.toggle('off', !host || !!note); $(k).disabled = n < 2 || playing; }
  $('stLocal').classList.toggle('off', !host && !note); $('stJoin').classList.toggle('off', !(host && n < 2));
}
for (const id of FAMILY) { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 104; drawFace(c, id, 'neutral', 1); const nm = document.createElement('span'); nm.textContent = nameOf(id).replace('Super ', ''); b.append(c, nm); b.setAttribute('aria-label', `Play as ${nameOf(id)}`); b.addEventListener('click', () => { if (taken && room) { Sfx.step(); Voices.react(id, 'pick'); Save.who = id; taken = null; greet(); draw(); return; } if (!room || !players[me]) return; Sfx.step(); Voices.react(id, 'pick'); Save.who = id; if (room.host) { players[me] = { who: id, form: form(id) }; share(); } else room.send({ k: 'who', who: id, form: form(id) }); }); $('stFaces').append(b); }
function lobby() { stop(); crew = null; setCrew(null); openScene(SET); openSheet('station'); draw(); }

/* ------------------------------ host ------------------------------ */

// out in town or in a level rather than standing in here
const away = () => $('station').classList.contains('off');
const used = () => [...Object.values(players).map(q => q.who), ...(away() ? [starring()] : [])];
const person = m => ({ who: FAMILY.includes(m.who) ? m.who : 'jacob', form: m.form === true });
function share() { for (const id of Object.keys(players)) if (id !== me) room.send({ k: 'lobby', you: id, players, seats, playing, v: BUILD }, id); draw(); }
function sit(id, n) { if (playing || !Number.isInteger(n) || n < 0 || n >= SEATS || seats[n] === id || !players[id]) return; seats[seats.indexOf(id)] = seats[n]; seats[n] = id; share(); }
const HOST = {
  open() { players = { host: { who: Save.who, form: form(Save.who) } }; seats = ['host', null, null, null]; draw(); },
  // somebody scanned the code: they pick a face before they are in
  join(id) { room.send({ k: 'taken', v: BUILD, who: used() }, id); },
  drop(id) {
    delete players[id]; if (Team.on) teamDrop(id); seats = seats.map(s => (s === id ? null : s));
    if (crew) { crew.seats.forEach((s, i) => { if (s === id) crew.seats[i] = null; }); promote(crew.seats); tellCrew(); G.banner('Somebody dropped out'); }
    share();
  },
  data(id, m) {
    if (m.k === 'hi') {
      if (players[id]) return; if (m.v !== BUILD) { room.send({ k: 'old', v: BUILD }, id); warn(m.v); return; } const p = person(m), gone = used(); if (gone.includes(p.who)) { p.who = FAMILY.find(f => !gone.includes(f)); p.form = false; }
      const n = seats.indexOf(null); if (n < 0) return; players[id] = p; seats[n] = id; Sfx.door();
      // the host is out playing, not at the station: share whatever is going on right there
      if (!Team.on && !crew && away()) { players.host = { who: Save.who, form: form(Save.who) }; adopt(party()); }
      // an empty hose on a truck that is already out gets a pair of hands right away
      const k = crew && playing ? [1, 3].find(i => crew.seats[i - 1] && !crew.seats[i]) : 0; if (k) { crew.seats[k] = id; crew.players[id] = p; tellCrew(); }
      share(); if (Team.on) teamJoin(id); if (k) room.send({ k: 'go', players: crew.players, seats: crew.seats }, id);
    } else if (!players[id]) return;
    else if (String(m.k).startsWith('t.')) teamHear(id, m);
    else if (m.k === 'who') { if (!playing) { players[id] = person(m); share(); } }
    else if (m.k === 'seat') sit(id, m.n);
    else if (m.k === 'i' && crew && playing) hear(id, m);
  },
  fail(why) { note = WHY[why]; draw(); },
};
const tellCrew = () => room.send({ k: 'crew', players: crew.players, seats: crew.seats });
// a hose with no driver takes the wheel
function promote(s) { for (const k of [0, 2]) if (!s[k] && s[k + 1]) { s[k] = s[k + 1]; s[k + 1] = null; } }
function start() {
  if (!room || !room.host || playing || Object.keys(players).length < 2) return;
  const s = [...seats]; promote(s); if (!s[0]) s.push(...s.splice(0, 2)); playing = true;
  const all = JSON.parse(JSON.stringify(players)); room.send({ k: 'go', players: all, seats: s }); roll(all, s);
}

/* ------------------------------ guest ------------------------------ */

const greet = () => room.send({ k: 'hi', who: Save.who, form: form(Save.who), v: BUILD });

const checked = m => { const ps = {}; for (const [id, p] of Object.entries(m.players || {}).slice(0, SEATS)) if (p && typeof p === 'object') ps[id] = person(p); const ss = Array.from({ length: SEATS }, (_, i) => (Array.isArray(m.seats) && Object.hasOwn(ps, m.seats[i]) ? m.seats[i] : null)); return [ps, ss]; };
const GUEST = {
  open() {}, drop() {},
  // an older host never says who is taken, but it will answer a hello
  join() { const r = room; setTimeout(() => { if (room === r && !taken && !players[me] && !me) greet(); }, 4000); },
  data(_, m) {
    if (String(m.k).startsWith('t.')) { if (!Team.on && (m.k === 't.town' || m.k === 't.level')) begin(party()); teamHear('host', m); return; }
    if (m.k === 'taken' && m.v === BUILD) { taken = (Array.isArray(m.who) ? m.who : []).filter(w => FAMILY.includes(w)); draw(); return; }
    if (m.k === 'ended') { const r = room; room = null; if (r) r.close(); GUEST.fail('ended'); return; }
    if (m.k === 'old' || m.k === 'taken' || (m.k === 'lobby' && m.v !== BUILD)) { const r = room; room = null; taken = null; if (r) r.close(); players = {}; seats = Array(SEATS).fill(null); note = old(m.v); draw(); return; }
    if (m.k === 'lobby') { [players, seats] = checked(m); me = String(m.you); playing = !!m.playing; draw(); }
    else if (m.k === 'go') { const [p, s] = checked(m); if (!s.includes(me)) return; playing = true; roll(p, s); }
    else if (m.k === 'crew' && crew) { const [p, s] = checked(m); Object.assign(crew.players, p); s.forEach((v, i) => { crew.seats[i] = v; }); }
    else if (m.k === 's' && crew) hear('host', m);
    else if (m.k === 'end' && crew) { playing = false; const n = Math.max(0, Math.min(3, m.n | 0)), text = String(m.text).slice(0, 300); if (n) G.win(n, text); else G.lose(text); }
    else if (m.k === 'back') { playing = false; if (crew || Team.on) lobby(); }
  },
  fail(why) { note = WHY[why]; taken = null; players = {}; seats = Array(SEATS).fill(null); playing = false; if (crew || Team.on) lobby(); else draw(); },
};

/* ------------------------------ rolling out ------------------------------ */

const hear = (id, m) => { const r = window.WORLD.run; if (G.mode === 'play' && r && r.hear) r.hear(id, m); };
function roll(ps, ss) {
  crew = { me, host: room.host, players: ps, seats: ss, stream: m => room && room.stream(m), quiet: () => (room ? room.quiet() : 0), ended(n, text) { playing = false; room.send({ k: 'end', n, text }); share(); } };
  setCrew(crew); setHome(home); Sfx.special(); openLevel({ ...COOP, room: true, controls: { stick: true, a: 'Jet' } }); startPlay();
}
// where "Leave" and the results lead
function home() { if (playing) { if (!room.host) return quit(); playing = false; room.send({ k: 'back' }); share(); } lobby(); }
// The host stops sharing. Friends hear why before the line goes dead.
export function endRoom() { const r = room; room = null; taken = null; if (!r || r.dead) return; if (r.host) { r.send({ k: 'ended' }); setTimeout(() => r.close(), 300); } else r.close(); stayAwake(false); }
function quit() { stop(); endRoom(); setCrew(null); crew = null; playing = false; stayAwake(false); if (/[?&]join=/.test(location.search)) history.replaceState(null, '', location.pathname); setHome(null); exit(); }
// the same room, for driving around town and playing levels together
const party = () => ({ room, me, host: room.host, get players() { return players; }, set players(p) { players = p; }, quit, station() { room.send({ k: 'back' }); playing = false; share(); lobby(); } });
const together = first => { if (!room || !room.host || playing || Object.keys(players).length < 2) return; Sfx.special(); begin(party(), first); };
function connect(code) {
  if (room) room.close(); note = ''; taken = null; players = {}; seats = Array(SEATS).fill(null); playing = false; shown = ''; me = code ? '' : 'host';
  const on = {}, mine = {}; for (const k of ['open', 'join', 'drop', 'data', 'fail']) on[k] = (...a) => { if (room === mine.r) (code ? GUEST : HOST)[k](...a); };
  room = mine.r = new Room(on, code); draw();
}
let last = '';
// back: where to go afterwards. code: join somebody else's station instead of opening one.
export function openStation(back, code) { exit = back; if (!code && room && room.host && !room.dead) { if (Team.on) party().station(); else lobby(); return; } last = cleanCode(code); stayAwake(true); lobby(); connect(last); }
$('stGo').addEventListener('click', () => { if (note) connect(last); else start(); });
$('stRoam').addEventListener('click', () => together('town'));
$('stCol').addEventListener('click', () => together('coliseum'));
$('stBack').addEventListener('click', quit);
$('stLocal').addEventListener('click', () => { const back = exit; exit = () => {}; quit(); setHome(back); openLevel(COOP); });
$('stJoin').addEventListener('submit', e => { e.preventDefault(); const c = cleanCode($('stInput').value); $('stInput').value = ''; $('stInput').blur(); if (c.length === 5) { last = c; connect(c); } else { Sfx.denied(); $('stNote').textContent = 'A code is five letters.'; } });

/* ------------------------------ from the pause menu ------------------------------ */

// The same room, opened from wherever the host happens to be.
export const Invite = {
  open() { if (room && !room.dead) return; exit = () => openTown(); stayAwake(true); last = ''; connect(''); },
  get on() { return !!room && !room.dead; },
  get code() { return room && (room.host ? room.ready && !room.dead : Object.keys(players).length) ? room.code : ''; },
  get crew() { return !!crew; }, get note() { return note; }, get players() { return room ? players : {}; }, get me() { return me; }, get host() { return !room || room.host; },
  end() { quit(); }, watch(f) { watch = f; },
};
