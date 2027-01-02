// The Coliseum: wave after wave of tougher monsters until nobody is left standing. Alone or with friends.
import * as THREE from 'three';
import { Mold, Person, bake, matWorld } from '../art.js';
import { G, TAU, clamp, damp, rand, pick, seeded } from '../engine.js';
import { Plumber, Crew, addMonster } from '../plumbing.js';
import { FAMILY, COLORS, nameOf } from '../cast.js';
import { Save } from '../save.js';
import { Gear, openGear, gearReady } from '../gear.js';
import { resume } from '../engine.js';

const HALF = Math.PI / 2, RIM = 23, GATES = [0.25, 0.75, 1.25, 1.75].map(k => k * Math.PI), FIELD = 13;
const look = (m, y, z, k = 1, w = 0.17) => { for (const s of [-1, 1]) m.ball(s * w * k, y, z, 0.12 * k, '#fff').ball(s * w * k, y - 0.01, z + 0.08 * k, 0.06 * k, '#14101a').box(s * w * k, y + 0.14 * k, z + 0.04 * k, 0.24 * k, 0.05 * k, 0.07 * k, '#14101a', { rz: s * 0.45 }); return m; };
const fang = (m, y, z, n, w) => { m.box(0, y, z, n * w + 0.06, 0.18, 0.06, '#4a1420'); for (let i = 0; i < n; i++) m.cone((i - (n - 1) / 2) * w, y + 0.03, z + 0.05, w * 0.4, 0.13, '#fff7d8', { rx: Math.PI }); return m; };
// From the gates: an attack goose in a helmet, a My Pet Monster, a minivan that was never sold, a grease cannon and the champions.
export const BEASTS = {
  goose: [{ hp: 30, size: 1, r: 0.5, tall: 1.4, speed: 6.6, dmg: 8, wind: 0.34, like: 'rat' }, () => { const m = new Mold(); m.ball(0, 0.6, -0.1, 0.42, '#fffaf0', { s: [0.9, 0.85, 1.35] }).pill(0, 1.05, 0.38, 0.11, 0.6, '#fffaf0', { rx: 0.25 }).ball(0, 1.45, 0.48, 0.2, '#fffaf0').cone(0, 1.42, 0.78, 0.1, 0.36, '#ff8a1c', { rx: HALF }).ball(0, 1.53, 0.44, 0.22, '#d8a83a', { s: [1, 0.8, 1.1] }).box(0, 1.78, 0.4, 0.07, 0.24, 0.42, '#e8322a'); for (const s of [-1, 1]) m.ball(s * 0.36, 0.68, -0.15, 0.3, '#e4dccc', { s: [0.3, 0.7, 1.3] }).rod(s * 0.16, 0.18, 0, 0.04, 0.04, 0.36, '#ff8a1c').box(s * 0.16, 0.03, 0.1, 0.2, 0.05, 0.3, '#ff8a1c').ball(s * 0.13, 1.47, 0.62, 0.05, '#c01828'); return m; }],
  pet: [{ hp: 78, size: 1, r: 0.72, tall: 1.9, speed: 3.9, dmg: 14, wind: 0.48, like: 'pet' }, () => { const m = new Mold(), F = '#4a7ae0', D = '#3458b0'; m.ball(0, 0.85, 0, 0.62, F, { s: [1, 1.15, 0.85] }).ball(0, 1.5, 0.08, 0.5, F, { s: [1.1, 0.85, 0.95] }).ball(0, 0.8, 0.3, 0.42, '#9ac0f8', { s: [0.9, 1.1, 0.6] }).ball(0, 1.5, 0.55, 0.11, '#e84a92'); for (let i = 0; i < 12; i++) m.cone(Math.cos(i * 2.1) * 0.5, 0.5 + (i % 5) * 0.3, Math.sin(i * 2.1) * 0.42 - 0.1, 0.12, 0.34, i % 2 ? F : D, { rz: -Math.cos(i * 2.1) * 1.5, rx: Math.sin(i * 2.1) * 1.5 }); for (const s of [-1, 1]) m.cone(s * 0.38, 2, 0, 0.13, 0.4, '#ffd24a', { rz: -s * 0.3 }).pill(s * 0.68, 0.95, 0.15, 0.17, 0.5, F, { rz: s * 0.5 }).rod(s * 0.8, 0.72, 0.2, 0.2, 0.2, 0.12, '#ff8a2a').ball(s * 0.26, 0.15, 0.12, 0.24, D, { s: [1, 0.7, 1.4] }); return fang(look(m, 1.66, 0.48, 1.1), 1.28, 0.5, 5, 0.12); }],
  van: [{ hp: 115, size: 1, r: 1, tall: 1.5, speed: 5, dmg: 18, wind: 0.75, like: 'rat' }, () => { const m = new Mold(), C = '#a8b4c4'; m.box(0, 0.68, 0, 1.3, 0.6, 2.2, C).box(0, 1.15, -0.2, 1.15, 0.5, 1.5, '#3a4450').box(0, 1.42, -0.2, 1.2, 0.08, 1.55, C); for (const s of [-1, 1]) for (const z of [0.7, -0.7]) m.rod(s * 0.62, 0.3, z, 0.3, 0.3, 0.2, '#1c1c22', { rz: HALF }); return fang(look(m, 0.92, 1.1, 1.6, 0.25), 0.55, 1.12, 7, 0.14); }],
  cannon: [{ hp: 60, size: 1, r: 0.6, tall: 1.7, speed: 2.3, dmg: 13, wind: 0.7, like: 'spit' }, () => { const m = new Mold(); m.ball(0, 0.7, 0, 0.6, '#c84a2a').rod(0, 1.25, 0.2, 0.25, 0.34, 0.5, '#8a2a1a', { rx: 0.5 }).rod(0, 1.48, 0.33, 0.33, 0.3, 0.12, '#ffb02c', { rx: 0.5 }).ball(0, 0.14, 0, 0.65, '#8a2a1a', { s: [1, 0.25, 1] }); for (let i = 0; i < 7; i++) m.ball(Math.cos(i * 0.9) * 0.56, 0.4 + (i % 3) * 0.25, Math.sin(i * 0.9) * 0.56, 0.1, '#ffb02c'); return look(m, 0.85, 0.55, 1.3); }],
  champ: [{ hp: 420, size: 1, r: 1.25, tall: 3.3, speed: 2.9, dmg: 24, wind: 0.85, like: 'golem' }, () => { const m = new Mold(), F = '#8a4ae8', G0 = '#d8a83a'; m.ball(0, 1.5, 0, 1.15, F, { s: [1.05, 1, 0.8] }).box(0, 1.7, 0.72, 1.5, 1, 0.3, G0).box(0, 1.7, 0.9, 0.9, 0.5, 0.06, '#ffe58a').ball(0, 2.75, 0.1, 0.62, F).ball(0, 2.95, 0.02, 0.66, G0, { s: [1, 0.75, 1] }).box(0, 3.55, -0.05, 0.14, 0.6, 1.1, '#e8322a'); for (const s of [-1, 1]) m.rod(s * 0.5, 0.4, 0, 0.32, 0.38, 0.85, F).box(s * 0.5, 0.1, 0.14, 0.62, 0.22, 0.9, G0).ball(s * 1.05, 2.25, 0, 0.45, G0); return fang(look(m, 2.72, 0.62, 1.7), 2.38, 0.62, 5, 0.17); }],
};
// what comes out, and from which wave
const ROSTER = [['goose', 1, 1], ['clog', 1, 1.4], ['rat', 2, 1.2], ['cannon', 3, 2], ['pet', 4, 2.4], ['van', 6, 3.4], ['golem', 9, 7]];
const WORTH = { goose: 3, clog: 3, mini: 1, rat: 4, cannon: 6, pet: 7, van: 10, golem: 20, champ: 40 };
const CALLS = { 1: 'Let them in!', 3: 'Grease cannons!', 4: 'My Pet Monsters!', 6: 'Attack minivans!', 7: 'Tomatoes!', 9: 'Rust Golems!' };

export default {
  id: 'jacob', key: 'coliseum', title: 'The Coliseum', kind: 'Endless monster waves',
  line: '"Are you not entertained?"', paid: true, goal: 'Every wave is bigger and meaner. Grab coins, buy gear when you go down, and take the wave on again. Waves 5, 10 and 15 earn stars.',
  tip: 'Whack to combo, jump the gold rings, and grab sandwiches to heal.', keysTip: 'J whacks, Space jumps, K throws. Jump the gold rings and grab sandwiches to heal.', music: 'boss',
  controls: { stick: true, look: true, a: 'Whack', b: 'Jump', c: 'Spike', keys: { a: ['KeyJ'], b: ['Space'], c: ['KeyK'] } },
  build() {
    const who = this.id, U = G.up; for (const [k, [stats, art]] of Object.entries(BEASTS)) addMonster(k, stats, art);
    G.sky({ top: '#3a7ac0', hor: '#ffcf90', fog: [70, 190], clouds: 60, shadow: 32, sunColor: '#ffdca0', dir: [-26, 30, 18] });
    const g = new Mold(), R = seeded(9); g.rod(0, -0.4, 0, 90, 90, 0.7, '#b88a50').rod(0, -0.02, 0, RIM + 1, RIM + 1, 0.1, '#e8c890').rod(0, 0.01, 0, 11, 11, 0.1, '#dcb878').rod(0, 0.02, 0, 10.2, 10.2, 0.1, '#e8c890').rod(0, 0.03, 0, 3, 3, 0.1, '#c8402f').rod(0, 0.04, 0, 2.5, 2.5, 0.1, '#ffd24a');
    // wall, stands and arches, with an opening at each gate
    const gate = a => GATES.some(q => Math.abs(Math.atan2(Math.sin(a - q), Math.cos(a - q))) < 0.13), N = 48;
    for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * TAU, s = Math.sin(a), c = Math.cos(a), w = TAU * (RIM + 1.5) / N + 0.1; if (!gate(a)) g.box(s * (RIM + 1.2), 1.5, c * (RIM + 1.2), w, 3, 0.9, i % 2 ? '#d8b484' : '#cfa874', { ry: a }); else g.box(s * (RIM + 1.2), 4.1, c * (RIM + 1.2), w, 1, 1, '#b08a5a', { ry: a });
      for (let r = 0; r < 5; r++) { const q = RIM + 2.8 + r * 2.1; if (r > 1 || !gate(a)) g.box(s * q, 1.5 + r * 0.75, c * q, TAU * q / N + 0.1, 3 + r * 1.5, 2.2, r % 2 ? '#dcbc90' : '#c8a070', { ry: a }); }
      const q = RIM + 14; g.box(s * q, 6.8, c * q, 1.2, 13.6, 1.4, '#c8a070', { ry: a }).box(s * q, 13.2, c * q, TAU * q / N + 0.2, 1.4, 1.8, '#dcbc90', { ry: a }); if (i % 2) g.box(s * (q - 0.4), 10.2, c * (q - 0.4), 2.4, 4, 0.12, COLORS[FAMILY[(i >> 1) % 17]], { ry: a }); }
    for (const a of GATES) { const s = Math.sin(a), c = Math.cos(a); g.box(s * (RIM + 4), 1.8, c * (RIM + 4), 3.2, 3.6, 0.3, '#1a1014', { ry: a }); for (const k of [-1, 1]) g.rod(s * (RIM + 0.7) + c * k * 2.1, 2.3, c * (RIM + 0.7) - s * k * 2.1, 0.4, 0.5, 4.6, '#f0dcb8').ball(s * (RIM + 0.7) + c * k * 2.1, 4.9, c * (RIM + 0.7) - s * k * 2.1, 0.55, '#e8322a'); }
    G.add(g); const bars = GATES.map(a => { const m = new Mold(); for (let i = -3; i < 4; i++) m.rod(i * 0.45, 1.7, 0, 0.07, 0.07, 3.4, '#4a4a54'); for (const y of [0.7, 1.9, 3.1]) m.box(0, y, 0, 3.2, 0.12, 0.12, '#4a4a54'); const o = m.mesh(matWorld); o.position.set(Math.sin(a) * (RIM + 1), 0, Math.cos(a) * (RIM + 1)); o.rotation.y = a; G.scene.add(o); return { o, t: 0, a }; });
    const sg = G.sign('THE COLISEUM', 15, 2.3, '#c8402f', '#ffd24a', 0.76); sg.position.set(0, 11, -(RIM + 12.8)); G.scene.add(sg);
    // a noisy crowd, with the family in the front row
    const fans = [], FN = 330, crowd = G.inst(new Mold().pill(0, 0.5, 0, 0.3, 0.5, '#fff').ball(0, 1.25, 0, 0.27, '#f2c89a').rod(0, 1.45, 0, 0.28, 0.2, 0.16, '#5a3a24'), FN, { tint: true, cast: false }); for (let i = 0; i < FN; i++) { const r = i % 5, a = R() * TAU, q = RIM + 2.8 + r * 2.1; if (r < 2 && gate(a)) continue; fans.push({ i, x: Math.sin(a) * q, y: 3 + r * 1.5, z: Math.cos(a) * q, a, ph: R() * 6 }); crowd.tint(i, Object.values(COLORS)[i % 17]); } const seat = f => crowd.set(f.i, f.x, f.y, f.z, 0, f.a + Math.PI, 0); fans.forEach(seat);
    const kin = FAMILY.filter(id => id !== who).map((id, i) => { const q = new Person(id, Save.tiers(id).form); q.pose(9, 0, { speed: 0, spikeT: -1, set: { ar: -2.7, al: -2.7, arz: -0.3, alz: 0.3 } }); const m = bake(q), a = Math.PI + (i - 7.5) * 0.052; m.position.set(Math.sin(a) * (RIM + 2.4), 3, Math.cos(a) * (RIM + 2.4)); m.rotation.y = a + Math.PI; G.scene.add(m); return m; });

    const keep = (b, r) => { const d = Math.hypot(b.x, b.z), hi = RIM - r; if (d > hi && !(b.fresh > 0)) { b.x *= hi / d; b.z *= hi / d; } };
    const P = new Plumber({ who, dist: 9.5, pitch: 0.42, solids: [{ x: 0, y: 0, z: 0, w: 200, d: 200, h: 1 }] }), crew = new Crew(P, keep); P.keep = keep; P.place(0, 0, 4, Math.PI);
    const best0 = Save.wave; let wave = 0, queue = [], gap = 0, rest = 2.5, tries = 0, passed = 0, down = 0, all = 0, kills = 0, ended = false, cheer = 0, toss = 6; const food = [], left = () => queue.length + crew.left;
    const sandwich = () => new Mold().box(0, 0, 0, 0.7, 0.16, 0.7, '#e8b870').box(0, 0.12, 0, 0.78, 0.08, 0.78, '#6fc04a').box(0, 0.2, 0, 0.72, 0.1, 0.72, '#e8402f').box(0, 0.29, 0, 0.74, 0.07, 0.74, '#ffd24a').box(0, 0.4, 0, 0.7, 0.16, 0.7, '#e8b870').rod(0, 0.7, 0, 0.025, 0.025, 0.5, '#fff').ball(0, 0.95, 0, 0.08, '#37b34a');
    const drop = (x, z) => { const m = G.add(sandwich()); food.push({ m, x, z, t: 0 }); };
    // coins fly to whoever is close, and everybody on the team gets them
    const coins = [], geo = new THREE.CylinderGeometry(0.3, 0.3, 0.09, 14).rotateX(HALF), gold = new THREE.MeshLambertMaterial({ color: '#ffd24a', emissive: '#a86a00', emissiveIntensity: 0.5 });
    const spill = (x, z, n) => { const k = Math.min(10, Math.ceil(n / 2)); for (let i = 0; i < k; i++) { if (coins.length > 70) { const q = coins.shift(); G.scene.remove(q.m); bank(q.v, x, z); } const m = new THREE.Mesh(geo, gold), a = rand(0, TAU), v = rand(1.5, 4.5); G.scene.add(m); coins.push({ m, x, y: 0.8, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: rand(5, 8), v: n / k, t: 0 }); } };
    // friends' phones get the same news through note(), and keep their own purse
    const tell = (k, ...a) => { G.note(k, ...a); hear(k, ...a); };
    const bank = (v, x, z) => tell('coin', Math.round(v * 100) / 100, Math.round(x * 10) / 10, Math.round(z * 10) / 10);
    const purse = () => `${Gear.coins} coin${Gear.coins === 1 ? '' : 's'}`;
    const ok = new Set();
    function hear(k, a, b) {
      if (k === 'coin') { Gear.earn(Math.max(0, Math.min(60, +a || 0))); Sfx.coin(); }
      else if (k === 'clear') { const n = Math.min(3, a / 5); Save.reached(a | 0); if (n >= 1 && Number.isInteger(a / 5)) { const pay = Save.finish('coliseum', n); G.later(1.2, () => { G.banner(`+${pay} stars!`); Sfx.ascend(); }); } }
    }
    function shop() {
      const n = wave; ok.clear(); G.note('gear', n); openGear({ who, wave: n, host: true, quit() { resume(); over(); }, retry() {
        tries++; resume(); crew.clear(); for (const q of [...food.splice(0), ...coins.splice(0)]) G.scene.remove(q.m); queue = []; rest = 0; Gear.fit(P); rise(); P.hp = P.max; P.en = 100; P.place(0, 0, 4, Math.PI); G.note('go'); open(n); } });
      gearReady(0, G.pals.length);
    }
    function open(n) {
      wave = n; const team = 1 + G.pals.length * 0.55, boss = n % 5 === 0; let pts = (3.5 + n * 1.9) * team * (boss ? 0.6 : 1); queue = []; const can = ROSTER.filter(r => r[1] <= n);
      if (boss) for (let i = 0; i < Math.ceil(n / 10); i++) queue.push('champ'); while (pts > 0.5) { const fit = can.filter(r => r[2] <= pts + 0.5); if (!fit.length) break; const r = Math.random() < 0.45 ? fit[fit.length - 1] : pick(fit); queue.push(r[0]); pts -= r[2]; }
      gap = 0.6; G.banner(boss ? 'CHAMPION!' : `Wave ${n}`); if (CALLS[n]) G.later(1.3, () => G.pop(CALLS[n], P.x, 4, P.z, 38, '#ffd24a', 1.4)); Sfx.screech(); cheer = 1.5; G.music(boss ? 'boss-final' : 'boss');
    }
    function enter(kind) {
      const b = pick(bars), x = Math.sin(b.a) * (RIM + 1.6), z = Math.cos(b.a) * (RIM + 1.6), e = crew.spawn(kind, x, z, { vx: -Math.sin(b.a) * 9, vz: -Math.cos(b.a) * 9, range: 99, fresh: 0.8 }); b.t = 1.3; const k = 1 + (wave - 1) * 0.055;
      e.hp *= k; e.K = { ...e.K, speed: e.K.speed * (1 + Math.min(0.5, wave * 0.018)), dmg: e.K.dmg * (1 + Math.min(1, wave * 0.035)) }; if (kind === 'champ') { const s = 1 + Math.min(0.6, wave * 0.02); e.K.size = s; e.r *= s; e.tall *= s; }
    }
    crew.onKill = e => { kills++; spill(e.x, e.z, WORTH[e.kind] || 1); cheer = Math.max(cheer, 0.5); if (e.kind === 'champ') { drop(e.x, e.z); drop(e.x + 1.5, e.z); G.banner('DOWN GOES THE CHAMPION'); G.slow(0.4, 0.2); } else if (Math.random() < 0.07) drop(e.x, e.z); };
    P.onKo = () => { down = 8; P.away = true; G.banner(G.pals.some(p => !p.away) ? 'Hold on for the team!' : 'Down!'); cheer = 0; };
    function rise() { down = 0; P.away = false; P.hp = P.max * 0.7; P.safe = 2.5; P.p.root.rotation.x = 0; Sfx.ascend(); G.burst(P.x, 1, P.z, 40, ['#ffd24a', '#fff', COLORS[who]], 10, 0.3); for (const e of [...crew.list]) { const d = Math.hypot(e.x - P.x, e.z - P.z) || 1; if (d < 7) e.hurt(20, (e.x - P.x) / d, (e.z - P.z) / d, true, 14); } }
    function over() { ended = true; const made = passed, record = made > best0, n = made >= 15 ? 3 : made >= 10 ? 2 : made >= 5 ? 1 : 0, msg = `${nameOf(who)}${G.pals.length ? ` and ${G.pals.length} friend${G.pals.length > 1 ? 's' : ''}` : ''} cleared ${made} wave${made === 1 ? '' : 's'} and beat ${kills} monsters${tries ? ` in ${tries + 1} tries` : ''}.${record && made ? ' That is a new record!' : ` Best so far: ${Math.max(best0, Save.wave)}.`}`; if (n) G.win(n, msg + (n < 3 ? ` Clear wave ${n * 5 + 5} for the next star.` : '')); else G.lose(msg + ' Clear wave 5 for your first star.'); }
    return {
      state: { P, crew, food, get wave() { return wave; }, get down() { return down; }, get tries() { return tries; }, get coins() { return coins; }, get left() { return left(); }, get kills() { return kills; } },
      start() { G.banner('The Coliseum'); Gear.fit(P); P.hp = P.max; },
      // what a friend's phone does with the host's news
      purse, fit(Q) { Gear.fit(Q); Q.hp = Q.max; },
      note(k, a) { if (k === 'gear') openGear({ who: Save.who, wave: a | 0, host: false, ready: () => window.WORLD.Team.say('ready'), quit: () => window.WORLD.Team.leave() }); else if (k === 'go') { if (G.mode === 'menu') resume(); window.WORLD.Team.game.me.again(); } else hear(k, a); },
      ready(f) { ok.add(f.id); gearReady(G.pals.filter(p => ok.has(p.id)).length, G.pals.length); },
      update(dt, t) {
        if (ended) return; cheer -= dt;
        if (down > 0) { down -= dt; P.safe = 1; P.vx = P.vz = 0; P.pose = {}; P.draw(dt); P.p.root.visible = true; P.p.root.rotation.x = damp(P.p.root.rotation.x, -1.45, 8, dt); const mates = G.pals.some(p => !p.away); all = mates ? 0 : all + dt; if (mates ? down <= 0 : all > 1.2) { all = 0; if (mates) rise(); else { shop(); return; } } } else { all = 0; P.update(dt); }
        for (const e of crew.list) if (e.fresh > 0) e.fresh -= dt; crew.update(dt);
        if (rest > 0) { rest -= dt; if (rest <= 0) open(wave + 1); }
        else { gap -= dt; if (queue.length && gap <= 0 && crew.left < FIELD + G.pals.length * 2) { enter(queue.shift()); gap = clamp(0.75 - wave * 0.03, 0.22, 0.75); } if (!left()) { rest = 4; cheer = 3; Sfx.victory(); G.banner(`Wave ${wave} cleared`); P.hp = Math.min(P.max, P.hp + P.max * 0.25); for (let i = 0; i < 1 + G.pals.length; i++) { const a = rand(0, TAU); drop(Math.sin(a) * 6, Math.cos(a) * 6); } passed = wave; spill(0, 0, 4 + wave * 2); tell('clear', wave); } }
        // from wave 7 the crowd joins in
        if (wave >= 7 && rest <= 0 && (toss -= dt) < 0) { toss = Math.max(1.6, 5 - wave * 0.15); const f = pick(fans), m = pick([P, ...G.pals]); if (!m.away) { crew.glob(f.x, f.y + 1.5, f.z, m.x + m.vx * 0.6 + rand(-2, 2), m.z + m.vz * 0.6 + rand(-2, 2), 1.5, { size: 0.36, color: '#e8322a', rad: 1.5, dmg: 9 }); } }
        for (const b of bars) { b.t -= dt; b.o.position.y = damp(b.o.position.y, b.t > 0 ? 3.3 : 0, 7, dt); }
        for (let i = food.length - 1; i >= 0; i--) { const q = food[i]; q.t += dt; q.m.position.set(q.x, 0.55 + Math.sin(t * 3 + i) * 0.12, q.z); q.m.rotation.y = t * 2; const near = m => !m.away && Math.hypot(m.x - q.x, m.z - q.z) < 1.3 && m.y < 1.6, pal = near(P) ? P : G.pals.find(near); if (pal || q.t > 22) { if (pal) { if (pal === P) P.hp = Math.min(P.max, P.hp + 45 + U.a * 3); else pal.heal(); Sfx.coin(); G.pop('Yum!', q.x, 2.2, q.z, 30, '#4ae86a'); G.burst(q.x, 0.8, q.z, 12, ['#6fc04a', '#ffd24a', '#e8402f'], 4, 0.15); } G.scene.remove(q.m); food.splice(i, 1); } }
        for (let i = coins.length - 1; i >= 0; i--) {
          const q = coins[i]; q.t += dt; let b = null, bd = 4.2; if (q.t > 0.5) for (const m of [P, ...G.pals]) if (!m.away) { const d = Math.hypot(m.x - q.x, m.z - q.z); if (d < bd) { bd = d; b = m; } }
          if (b) { const k = 16 * dt / Math.max(bd, 0.3); q.x += (b.x - q.x) * Math.min(1, k); q.z += (b.z - q.z) * Math.min(1, k); q.y += (b.y + 0.9 - q.y) * Math.min(1, dt * 10); } else { q.vy -= 20 * dt; q.x += q.vx * dt; q.z += q.vz * dt; q.y += q.vy * dt; if (q.y < 0.4) { q.y = 0.4; q.vy *= -0.4; q.vx *= 0.6; q.vz *= 0.6; } keep(q, 0.5); }
          q.m.position.set(q.x, q.y, q.z); q.m.rotation.y = t * 5 + i; if (b && bd < 0.8) { G.scene.remove(q.m); coins.splice(i, 1); bank(q.v, q.x, q.z); }
        }
        const wild = cheer > 0; if (wild || (this.beat = !this.beat)) for (const f of fans) if (wild || (f.i % 7) === Math.floor(t * 2) % 7) crowd.set(f.i, f.x, f.y + Math.max(0, Math.sin(t * (wild ? 11 : 6) + f.ph)) * (wild ? 0.6 : 0.2), f.z, 0, f.a + Math.PI, 0);
        kin.forEach((m, i) => { m.position.y = 3 + Math.max(0, Math.sin(t * (wild ? 10 : 4) + i)) * (wild ? 0.7 : 0.2); });
        G.stat(rest > 0 && wave ? `Wave ${wave + 1} in ${Math.ceil(rest)}` : wave ? `Wave ${wave}\n${left()} left` : 'Get ready'); G.bar(P.hp / P.max, `${down > 0 ? 'Down' : nameOf(who)}: ${purse()}`, P.hp < 50 ? '#ff5a3c' : '#4ae86a');
      },
    };
  },
};
