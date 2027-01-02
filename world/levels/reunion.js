// The family reunion: all seventeen against the potato salad that was left in the sun.
import * as THREE from 'three';
import { Mold, Person, bake, matWorld, makeVolleyball } from '../art.js';
import { G, $, clamp, damp, rand, pick, wrap, drawFace, TAU } from '../engine.js';
import { Plumber, Crew, KEYS, addMonster } from '../plumbing.js';
import { Save } from '../save.js';
import { FAMILY, COLORS, nameOf } from '../cast.js';

const HALF = Math.PI / 2, RIM = 25, CORE = 5.4, HP = 6200, REST = 15;
const NEED = { smash: ['JELL-O SHIELD!', 'Smash it', '#ff9a3c'], cool: ['GREASE FIRE!', 'Cool it down', '#4adbe8'], sweep: ['ANT INVASION!', 'Sweep them up', '#6ae86a'], zap: ['EGG CLOUD!', 'Zap it', '#c98aff'] };
// [type, name, effect, what flies]
const POWER = {
  todd: ['smash', 'TODDFATHER SLAM', 'nova'], levi: ['smash', 'CAMARO CRASH', 'dash', 'car'], samantha: ['smash', 'GIANT CHICKEN', 'volley', 'chicken'], jacob: ['smash', 'MEGA PLUNGE', 'volley', 'plunger'],
  tim: ['cool', 'FIRE HOSE', 'beam'], addi: ['cool', 'BLIZZARD', 'volley', 'ice'], jerod: ['cool', 'POWER GULP', 'nova'], isla: ['cool', 'MILK BLAST', 'beam'],
  brooks: ['sweep', 'TORNADO', 'dash', 'wind'], myah: ['sweep', 'LAUNDRY ROLL', 'dash', 'laundry'], dayne: ['sweep', 'BAD TIMING DIVE', 'dash', 'ball'], cassandra: ['sweep', 'SANDWICH STORM', 'volley', 'sub'], ronathon: ['sweep', 'I SAID NO!', 'nova'],
  hayes: ['zap', 'LASER EYES', 'beam'], jordan: ['zap', 'BIG FLASH', 'nova'], sonya: ['zap', 'LATE FEES', 'volley', 'book'], erika: ['zap', 'THE UNSPEAKABLE', 'nova'],
};
const SHOT = {
  chicken: () => new Mold().ball(0, 0, 0, 0.5, '#fffaf0', { s: [0.9, 0.9, 1.2] }).ball(0, 0.45, 0.4, 0.28, '#fffaf0').cone(0, 0.42, 0.75, 0.1, 0.3, '#ff9a2a', { rx: HALF }).ball(0, 0.75, 0.35, 0.13, '#e8322a'),
  plunger: () => new Mold().rod(0, 0, -0.5, 0.07, 0.07, 1.6, '#c98d48', { rx: HALF }).add(new THREE.CylinderGeometry(0.2, 0.55, 0.5, 14), '#c8402f', 0, 0, 0.5, { rx: -HALF }),
  ice: () => new Mold().add(new THREE.OctahedronGeometry(0.4), '#bfeaff', 0, 0, 0, { s: [0.6, 0.6, 1.9] }),
  sub: () => new Mold().pill(0, 0.14, 0, 0.24, 0.8, '#d89a4a', { rx: HALF }).pill(0, -0.14, 0, 0.24, 0.8, '#d89a4a', { rx: HALF }).box(0, 0, 0, 0.6, 0.1, 1.1, '#6fc04a'),
  book: () => new Mold().box(0, 0, 0, 0.7, 0.2, 0.9, '#e84a92').box(0.04, 0, 0, 0.68, 0.13, 0.84, '#fff7e2'),
};
const makeBoss = () => {
  const b = new THREE.Group(), m = new Mold();
  m.rod(0, 0.7, 0, 5.2, 4.4, 1.4, '#c9ccd8').rod(0, 1.45, 0, 5.4, 5.4, 0.25, '#e8ecf4').ball(0, 3.6, 0, 4.4, '#f4e8a8', { s: [1.05, 0.95, 1] }).ball(0, 6.8, 0, 3, '#f8efb8');
  for (let i = 0; i < 46; i++) { const a = i * 2.4, y = 2 + (i * 0.618 % 1) * 5.8, r = 4.5 - Math.max(0, y - 4) * 0.42; if (Math.sin(a) > 0.5 && y > 4.6) continue; m.ball(Math.cos(a) * r, y, Math.sin(a) * r * 0.95, 0.5 + (i % 4) * 0.16, ['#fff6cc', '#f0dc8a', '#9ac85a', '#e8c04a'][i % 4]); }
  for (let i = 0; i < 16; i++) m.add(new THREE.TorusGeometry(1.2 + (i % 4) * 0.3, 0.11, 5, 12, 3.6), i % 3 ? '#ffd07a' : '#e8402f', Math.cos(i * 1.9) * 1.5, 9, Math.sin(i * 1.9) * 1.5 - 0.6, { rx: i, ry: i * 2 });
  // deviled-egg eyes, a hot dog brow, and a jello hat
  for (const s of [-1, 1]) m.ball(s * 1.25, 7.5, 2.4, 0.95, '#fff', { s: [0.85, 1.15, 0.7] }).ball(s * 1.2, 7.4, 2.95, 0.5, '#ffc93a').ball(s * 1.14, 7.35, 3.35, 0.24, '#14101a').pill(s * 1.35, 8.7, 2.6, 0.28, 1.3, '#c8502f', { rz: HALF + s * 0.42 });
  m.rod(0, 10.1, -0.3, 1.5, 2.1, 1.5, '#4ae86a').rod(0, 11.3, -0.3, 1, 1.5, 1, '#7af09a').ball(0, 12, -0.3, 0.5, '#e8322a'); for (let i = 0; i < 8; i++) m.ball(Math.cos(i * 0.785) * 2, 9.5, Math.sin(i * 0.785) * 2 - 0.3, 0.42, '#fff');
  m.box(-3.4, 5.2, 3, 1.6, 0.25, 1.1, '#d89a4a', { rz: 0.3, ry: -0.7 }).box(3.6, 4.4, 2.6, 0.3, 2, 0.3, '#fff', { rz: -0.4 }).ball(3.9, 5.5, 2.5, 0.5, '#c9ccd8'); b.add(m.mesh(matWorld));
  const jaw = new THREE.Group(), j = new Mold().box(0, 0, 0, 2.8, 1.2, 0.7, '#5a1a1a'); for (let i = 0; i < 6; i++) j.cone(-1.1 + i * 0.44, 0.45, 0.4, 0.22, 0.5, '#fffaf0', { rx: Math.PI }).cone(-1 + i * 0.4, -0.4, 0.4, 0.2, 0.45, '#fffaf0'); jaw.add(j.mesh(matWorld)); jaw.position.set(0, 5.6, 3); b.add(jaw);
  const arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 4, 5, 0.5); const q = new Mold(); for (let i = 0; i < 4; i++) q.pill(s * (0.9 + i * 1.3), -i * 0.25, 0, 0.55, 1, i % 2 ? '#e0683a' : '#c8502f', { rz: HALF + s * 0.2 }); q.ball(s * 5.8, -0.9, 0, 1.1, '#8a4a2a').ball(s * 6.3, -0.4, 0.5, 0.5, '#8a4a2a').ball(s * 6.3, -1.3, 0.5, 0.5, '#8a4a2a'); a.add(q.mesh(matWorld)); b.add(a); return a; });
  return { b, jaw, arms };
};

export default {
  id: 'sonya', key: 'reunion', title: 'The Family Reunion', kind: 'All 17 against one boss', music: 'boss-final', expr: 'rage',
  line: '"Who left the potato salad in the sun?"',
  goal: 'Defeat the Potluck. Tap a face to tag somebody in, then use their power. He cannot be finished until all 17 have landed a hit.',
  tip: 'When he shields up, the faces that can break it glow. Tag one in and use the orange Power button.',
  keysTip: 'WASD to move, J to whack, Space to jump, K for the power. Q and E tag the next person in. Glowing faces can break his shield.',
  controls: { stick: true, look: true, a: 'Whack', b: 'Jump', c: 'Power', keys: KEYS, tabs: true },
  build() {
    G.sky({ top: '#4a9ad8', hor: '#ffe0b0', fog: [60, 190], clouds: 50, shadow: 34 });
    addMonster('ant', { hp: 26, size: 1, r: 0.55, tall: 0.9, speed: 4.6, dmg: 8, wind: 0.4 }, () => { const m = new Mold().ball(0, 0.4, -0.6, 0.38, '#3a1a14', { s: [1, 0.9, 1.3] }).ball(0, 0.42, 0, 0.26, '#4a241a').ball(0, 0.5, 0.5, 0.3, '#4a241a'); for (const s of [-1, 1]) { m.ball(s * 0.14, 0.6, 0.72, 0.1, '#fff').ball(s * 0.14, 0.6, 0.8, 0.05, '#14101a').rod(s * 0.15, 0.9, 0.65, 0.02, 0.02, 0.5, '#3a1a14', { rx: 0.5, rz: -s * 0.3 }); for (let i = -1; i < 2; i++) m.rod(s * 0.4, 0.2, i * 0.28, 0.035, 0.035, 0.6, '#3a1a14', { rz: s * 0.9 }); } return m.box(0, 1.05, -0.2, 0.7, 0.14, 0.7, '#fff').box(0, 1.16, -0.2, 0.6, 0.1, 0.6, '#ffb0c8'); });
    const g = new Mold(); g.rod(0, -0.3, 0, 90, 90, 0.6, '#7cb850').rod(0, 0, 0, RIM + 1, RIM + 1, 0.06, '#8fcf60'); for (let i = -6; i < 7; i++) for (let j = -6; j < 7; j++) if (Math.hypot(i, j) < 6.3) g.box(i * 3.4, 0.05, j * 3.4, 3.4, 0.04, 3.4, (i + j) & 1 ? '#fffaf0' : '#e8524a');
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, x = Math.cos(a) * (RIM + 1.3), z = Math.sin(a) * (RIM + 1.3); g.box(x, 0.55, z, 7.9, 0.16, 0.35, '#b8803f', { ry: -a + HALF }).rod(x, 0.4, z, 0.16, 0.16, 0.8, '#7a5233'); }
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + 0.1, r = 40 + (i % 4) * 6, k = 1.4 + (i % 3) * 0.4; g.rod(Math.cos(a) * r, 1.5 * k, Math.sin(a) * r, 0.3 * k, 0.45 * k, 3 * k, '#7a5233').add(new THREE.IcosahedronGeometry(2.3 * k, 1), i % 2 ? '#5da53c' : '#6fb548', Math.cos(a) * r, 4.2 * k, Math.sin(a) * r); } G.add(g);
    for (const s of [-1, 1]) G.add(new Mold().rod(s * 9, 5, 33, 0.25, 0.3, 10, '#c98d48')); const ban = G.sign('HORSCH FAMILY REUNION', 18, 2.4, '#e8322a', '#fff', 0.72); ban.position.set(0, 9, 33); ban.rotation.y = Math.PI; G.scene.add(ban);

    const P = new Plumber({ who: 'jacob', dist: 12, pitch: 0.2 }), crew = new Crew(P, keep); P.keep = keep; P.solids.push({ x: 0, y: 0, z: 0, w: 120, d: 120, h: 1 }); P.place(0, 0, -17, 0);
    function keep(b, r) { const d = Math.hypot(b.x, b.z) || 1, lo = CORE + r, hi = RIM - r; if (d < lo) { b.x *= lo / d; b.z *= lo / d; } else if (d > hi) { b.x *= hi / d; b.z *= hi / d; } }
    // the team: one of them fights, the rest cheer from the fence
    const team = FAMILY.map((id, i) => { const u = Save.power(id), q = new Person(id, Save.look(id)), max = 100 + u.a * 10; q.pose(9, 0, { speed: 0, spikeT: -1, set: { ar: -2.7, al: -2.7, arz: -0.3, alz: 0.3 } }); const fan = bake(q), a = (i + 0.5) / 17 * TAU; fan.position.set(Math.cos(a) * (RIM + 3), 0, Math.sin(a) * (RIM + 3)); fan.rotation.y = -a - HALF; G.scene.add(fan); return { id, i, q, u, fan, max, hp: max, cool: 0, out: 0, lit: false, a }; });
    let cur = null, koCount = 0;
    const strip = $('team'); strip.replaceChildren(...team.map(m => { const b = document.createElement('button'), c = document.createElement('canvas'), i = document.createElement('i'); c.width = c.height = 80; drawFace(c, m.id, 'determined', 1); b.append(c, i); b.setAttribute('aria-label', nameOf(m.id)); b.addEventListener('pointerdown', e => { e.preventDefault(); tag(m); }); m.b = b; m.shade = i; return b; })); strip.classList.remove('off');
    function tag(m, quiet) {
      if (G.mode !== 'play' && !quiet) return; if (m === cur) return; if (m.out > 0) { Sfx.denied(); return; }
      if (cur) { cur.hp = P.hp; G.scene.remove(cur.q.root); cur.fan.visible = true; }
      cur = m; Voices.cast(m.id); P.p = m.q; m.q.rig.rotation.set(0, 0, 0); G.scene.add(m.q.root); m.fan.visible = false; P.U = m.u; P.max = m.max; P.hp = m.hp; P.h = 1.75 * m.q.size; P.swing = 0; P.safe = Math.max(P.safe, 0.5); P.calm = 0;
      if (!quiet) { Sfx.jump(); G.burst(P.x, 1, P.z, 18, [COLORS[m.id], '#fff'], 5, 0.18); G.pop(nameOf(m.id) + '!', P.x, 3, P.z, 32, COLORS[m.id]); }
    }
    const { b: boss, jaw, arms } = makeBoss(); G.scene.add(boss);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(8, 24, 14, 0, TAU, 0, HALF), new THREE.MeshLambertMaterial({ color: '#4ae86a', transparent: true, opacity: 0.45, emissive: '#1a8a3a', depthWrite: false })); dome.scale.y = 1.6; G.scene.add(dome);
    const eggs = new THREE.Group(); { const m = new Mold(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, y = 3 + (i % 3) * 2.2; m.ball(Math.cos(a) * 7.4, y, Math.sin(a) * 7.4, 0.9, '#fff', { s: [0.8, 1.1, 0.8] }).ball(Math.cos(a) * 7.9, y, Math.sin(a) * 7.9, 0.5, '#c98aff'); } eggs.add(m.mesh(matWorld)); } G.scene.add(eggs);
    let hp = HP, need = null, needT = 0, st = 'rest', tt = -1, step = 0, yaw = Math.PI, squash = 0, dazed = 0, ended = 0, lastNeed = '', photo = 0, gap = 0;
    const litCount = () => team.filter(m => m.lit).length, type = m => POWER[m.id][0];
    const body = { x: 0, z: 0, y: 0, r: CORE, tall: 9, hurt(dmg, fx, fz, heavy) { wound(dmg * (need ? 0 : dazed > 0 ? 0.9 : 0.45), heavy); if (need) { G.pop('Boing!', P.x - fx * -1.4, 3, P.z + fz * 1.4, 26); } } }; P.foes.push(body);
    function wound(n, heavy) { if (ended || n <= 0) return; hp = Math.max(litCount() < 17 ? HP * 0.06 : 0, hp - n); squash = heavy ? 0.5 : 0.25; G.burst(Math.sin(yaw) * 4 + rand(-2, 2), rand(3, 7), Math.cos(yaw) * 4 + rand(-2, 2), heavy ? 14 : 6, ['#f4e8a8', '#9ac85a', '#fff'], 7, 0.35); if (hp <= HP * 0.06 && litCount() === 17) finale(); }
    function callNeed(k) { need = k; needT = 20; lastNeed = k; Sfx.screech(); G.banner(NEED[k][0]); G.shake(0.5); if (k === 'sweep') for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; crew.spawn('ant', Math.cos(a) * 8, Math.sin(a) * 8, { vx: Math.cos(a) * 5, vz: Math.sin(a) * 5, vy: 6 }); } }
    function breakNeed(m) { const k = need; need = null; dazed = 4.5; st = 'rest'; tt = -4; G.slow(0.35, 0.2); G.shake(0.9); Sfx.heavy(); Sfx.buy(); G.burst(0, 5, 0, 70, [NEED[k][2], '#fff', '#ffd24a'], 14, 0.5); G.banner('Broken! Get him!'); wound(170, true); if (k === 'sweep') for (const e of [...crew.list]) crew.kill(e); }
    // everybody's power
    const shots = [], fxs = [];
    P.power = () => {
      const m = cur; if (m.cool > 0 || gap > 0 || ended) { Sfx.denied(); return; }
      const [ty, name, how, what] = POWER[m.id], dmg = 72 * (1 + m.u.s * 0.12 + m.u.r * 0.05), match = need === ty; m.cool = REST * (1 - m.u.s * 0.04); gap = 1.8; Sfx.special(); G.pop(name + '!', P.x, P.y + 3.2, P.z, 38, NEED[ty][2], 1.3); P.yaw = Math.atan2(-P.x, -P.z); P.safe = Math.max(P.safe, 0.7);
      let landed = false; const land = () => { if (landed) return; landed = true; if (!m.lit) { m.lit = true; G.pop(`${litCount()} of 17`, 0, 12, 0, 40, '#ffd24a', 1.3); Sfx.coin(); } if (match && need === ty) breakNeed(m); wound(dmg * (need ? 0.2 : dazed > 0 ? 1.5 : 1), true); if (ty === 'cool') dazed = Math.max(dazed, 1); G.shake(0.4); };
      const near = (x, z, r, d) => { for (const e of [...crew.list]) { const q = Math.hypot(e.x - x, e.z - z) || 1; if (q < r) e.hurt(d, (e.x - x) / q, (e.z - z) / q, true, 12); } }, C = COLORS[m.id];
      if (how === 'nova') { const r = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshBasicMaterial({ color: { jordan: '#ffffff', erika: '#a8903a', jerod: '#fffaf0' }[m.id] || C, transparent: true, opacity: 0.5, depthWrite: false })); r.position.set(P.x, 1, P.z); G.scene.add(r); if (m.id === 'jordan') G.flash('#fff', 0.9); if (m.id === 'erika') Sfx.fart(); if (m.id === 'todd') Sfx.stomp(); near(P.x, P.z, 12, 60); P.pose.set = null; fxs.push({ t: 0, max: 0.6, step(u) { r.scale.setScalar(1 + u * 15); r.material.opacity = 0.5 * (1 - u); if (u > 0.45) land(); }, end() { G.scene.remove(r); } }); }
      if (how === 'beam') { const col = { tim: '#8fe0ff', isla: '#fffaf0', hayes: '#ff4a3a' }[m.id], o = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1, 10).rotateX(HALF).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color: col })); G.scene.add(o); fxs.push({ t: 0, max: 1, step(u) { const h = P.y + 1.5 * m.q.size; o.position.set(P.x, h, P.z); o.lookAt(0, 5, 0); o.scale.set(1 + Math.sin(u * 60) * 0.25, 1 + Math.sin(u * 60) * 0.25, Math.hypot(P.x, P.z, 5 - h) - 3.6); G.burst(-Math.sin(P.yaw) * 4, 5, -Math.cos(P.yaw) * 4, 2, [col, '#fff'], 7, 0.3); if (u > 0.3) land(); const k = rand(0.1, 0.9); near(P.x * k, P.z * k, 2.5, 9); }, end() { G.scene.remove(o); } }); }
      if (how === 'volley') for (let i = 0; i < 6; i++) { const o = G.add(SHOT[what]()), a = P.yaw + (i - 2.5) * 0.28; if (what === 'chicken' && i === 0) o.scale.setScalar(2.4); shots.push({ o, x: P.x, y: 1.6, z: P.z, vx: Math.sin(a) * 15, vy: 5 + (i % 3) * 2, vz: Math.cos(a) * 15, t: -i * 0.07, land, near }); }
      if (how === 'dash') { const sx = P.x, sz = P.z, d0 = Math.hypot(sx, sz), sh = what === 'car' ? G.add(new Mold().box(0, 0.7, 0, 2, 0.7, 4.2, '#8a4ae8').box(0, 1.3, -0.3, 1.7, 0.6, 1.8, '#2a2c36').box(0.4, 1.07, 1.2, 0.3, 0.05, 1.8, '#fff').rod(-0.95, 0.4, 1.3, 0.45, 0.45, 0.4, '#1c1c22', { rz: HALF }).rod(0.95, 0.4, 1.3, 0.45, 0.45, 0.4, '#1c1c22', { rz: HALF }).rod(-0.95, 0.4, -1.3, 0.45, 0.45, 0.4, '#1c1c22', { rz: HALF }).rod(0.95, 0.4, -1.3, 0.45, 0.45, 0.4, '#1c1c22', { rz: HALF })) : what === 'laundry' ? G.add((() => { const q = new Mold().ball(0, 1.6, 0, 1.6, '#e84ad0'); for (let i = 0; i < 22; i++) { const y = 1 - i / 11, r = Math.sqrt(1 - y * y); q.ball(Math.cos(i * 2.4) * r * 1.3, 1.6 + y * 1.3, Math.sin(i * 2.4) * r * 1.3, 0.55, ['#fff', '#4adbe8', '#ffd24a', '#e8524a'][i % 4]); } return q; })()) : what === 'ball' ? G.add(makeVolleyball()) : null; P.safe = 1.4; P.busy = 1; fxs.push({ t: 0, max: 1, step(u) { const a = Math.atan2(sx, sz) + (u > 0.4 ? (u - 0.4) * 5.2 : 0), R = u < 0.4 ? d0 + (CORE + 1.4 - d0) * u / 0.4 : CORE + 1.4 + (u - 0.4) * 9; P.x = Math.sin(a) * R; P.z = Math.cos(a) * R; P.vx = P.vz = 0; P.yaw = u < 0.4 ? a + Math.PI : a + HALF; near(P.x, P.z, 4, 60); if (sh) { const f = what === 'ball' ? 2 : 1.2; sh.position.set(P.x + Math.sin(P.yaw) * f, what === 'ball' ? 1.5 : 0, P.z + Math.cos(P.yaw) * f); sh.rotation.y = P.yaw; if (what === 'laundry') { sh.rotation.y += u * 20; } } m.q.root.rotation.y = what === 'wind' ? u * 60 : P.yaw; G.burst(P.x, rand(0.2, 2.5), P.z, 3, [C, '#fff'], 5, 0.3); if (u > 0.38) land(); }, end() { if (sh) G.scene.remove(sh); P.busy = 0; } }); }
    };
    P.onKo = () => { koCount++; cur.hp = 0; cur.out = 22; G.pop('Tag!', P.x, 3, P.z, 40, '#ff8a7a'); const n = team.filter(m => m.out <= 0 && m !== cur).sort((a, b) => (b.cool <= 0) - (a.cool <= 0) || b.hp - a.hp)[0]; if (koCount >= 9 || !n) { G.lose(`The Potluck won this year, with ${litCount()} of 17 hits landed. Tag people out before they run low, and jump the gold rings.`); return; } const o = cur; tag(n); o.hp = o.max * 0.6; P.safe = 2; };
    function finale() {
      if (ended) return; ended = 0.01; crew.clear(); for (const q of fxs.splice(0)) q.end(); for (const q of shots.splice(0)) G.scene.remove(q.o); dome.visible = eggs.visible = false; $('tip').textContent = ''; need = null; Sfx.ascend(); G.banner('FAMILY PHOTO!'); G.slow(0.5, 0.3); G.scene.remove(cur.q.root); cur.fan.visible = true; P.away = true; strip.classList.add('off'); $('pad').style.visibility = 'hidden';
      team.forEach((m, i) => { const per = innerWidth < innerHeight ? 6 : 9, row = Math.floor(i / per), n = Math.min(per, 17 - row * per), k = i - row * per - (n - 1) / 2; m.to = [-k * 1.3, row * 0.9, -13 + row * 1.3]; });
      G.later(3.4, () => { G.flash('#fff', 1); Sfx.hit(); G.after(c => { try { const im = new Image(); const q = document.createElement('canvas'), h = Math.min(c.height, c.width * 0.9); q.width = c.width; q.height = h; q.getContext('2d').drawImage(c, 0, (c.height - h) * 0.5, c.width, h, 0, 0, c.width, h); im.alt = 'The whole family in front of the Potluck'; im.src = q.toDataURL('image/jpeg', 0.85); im.style.width = '100%'; photo = im; } catch (e) { /* no picture, still a win */ } }); });
      G.later(3.8, () => { hp = 0; boss.visible = false; Sfx.die(); Sfx.stomp(); G.shake(1); for (let i = 0; i < 5; i++) G.burst(rand(-3, 3), rand(2, 9), rand(-3, 3), 80, ['#f4e8a8', '#4ae86a', '#e8322a', '#ffd24a', '#fff'], 16, 0.7); });
      G.later(5.6, () => { $('pad').style.visibility = ''; G.win(koCount <= 2 ? 3 : koCount <= 5 ? 2 : 1, `All seventeen of you beat the Potluck${koCount ? `, with ${koCount} tag-out${koCount > 1 ? 's' : ''}` : ' and nobody went down'}. Next year, it goes in the cooler.`, photo || undefined); });
    }
    G.scene.remove(P.p.root); tag(team.find(m => m.id === 'jacob'), true);
    return {
      state: { P, team, crew, tag, body, type, get hp() { return hp; }, get need() { return need; }, get cur() { return cur; }, get kos() { return koCount; }, get st() { return st; }, litCount, set hp(v) { hp = v; } },
      start() { $('hudName').textContent = ''; },
      update(dt, t) {
        const I = G.in; tt += dt; dazed -= dt; gap -= dt; squash = Math.max(0, squash - dt);
        if (ended) {
          ended += dt; $('tip').textContent = ''; for (const m of team) { m.fan.position.x = damp(m.fan.position.x, m.to[0], 4, dt); m.fan.position.y = damp(m.fan.position.y, m.to[1] + Math.abs(Math.sin(t * 6 + m.i)) * (ended > 3.3 ? 0.3 : 0), 6, dt); m.fan.position.z = damp(m.fan.position.z, m.to[2], 4, dt); m.fan.rotation.y += wrap(Math.PI - m.fan.rotation.y) * Math.min(1, dt * 5); }
          const tall = innerWidth < innerHeight; G.camera.position.set(0, 4.5, tall ? -33 : -25); G.camera.lookAt(0, tall ? 3.6 : 4.4, 0); G.focus.set(0, 0, -8); boss.rotation.y = damp(boss.rotation.y, boss.rotation.y + wrap(Math.PI + 0.2 - boss.rotation.y), 3, dt); boss.scale.setScalar(1 + Math.sin(t * 30) * 0.02); G.stat(ended < 3.4 ? 'Say cheese!' : ''); return;
        }
        if (I.tab) { for (let k = 1; k < 17; k++) { const m = team[(cur.i + I.tab * k + 17) % 17]; if (m.out <= 0 && (!need || type(m) === need || team.every(q => type(q) !== need || q.out > 0)) && (m.cool <= 0 || !team.some(q => q.cool <= 0 && q.out <= 0))) { tag(m); break; } } }
        // keep him in the picture unless somebody is looking around
        if (!I.lookX && (this.still = (this.still || 0) + dt) > 1.2) P.camYaw += wrap(Math.atan2(-P.x, -P.z) - P.camYaw) * (1 - Math.exp(-dt * 2.2)); else if (I.lookX) this.still = 0;
        if (P.busy) { P.draw(dt, {}); } else P.update(dt); for (const m of team) { m.cool = Math.max(0, m.cool - dt); if (m.out > 0) { m.out -= dt; } else if (m !== cur) m.hp = Math.min(m.max, m.hp + dt * 4); }
        crew.update(dt);
        for (let i = fxs.length - 1; i >= 0; i--) { const q = fxs[i]; q.t += dt; q.step(Math.min(1, q.t / q.max)); if (q.t >= q.max) { q.end(); fxs.splice(i, 1); } }
        for (let i = shots.length - 1; i >= 0; i--) { const q = shots[i]; q.t += dt; q.o.visible = q.t > 0; if (q.t < 0) continue; const d = Math.hypot(q.x, q.z, q.y - 4.5) || 1, k = 1 - Math.exp(-dt * 5); q.vx += (-q.x / d * 27 - q.vx) * k; q.vy += ((4.5 - q.y) / d * 27 - q.vy) * k; q.vz += (-q.z / d * 27 - q.vz) * k; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.o.position.set(q.x, q.y, q.z); q.o.rotation.set(0, Math.atan2(q.vx, q.vz), q.t * 7); q.near(q.x, q.z, 2.6, 30); if (d < 4.6 || q.t > 2.5) { q.land(); Sfx.hit(); G.burst(q.x, q.y, q.z, 10, ['#fff', '#ffd24a'], 7, 0.25); G.scene.remove(q.o); shots.splice(i, 1); } }
        // the Potluck
        const want = Math.atan2(P.x, P.z), rage = 1 - hp / HP; if (dazed <= 0) yaw += wrap(want - yaw) * (1 - Math.exp(-dt * 2.4));
        if (need) { needT -= dt; if (need === 'cool') { if (Math.random() < 0.9) { const a = rand(0, TAU); G.burst(Math.cos(a) * 5.5, rand(0.3, 6), Math.sin(a) * 5.5, 2, ['#ff5a1c', '#ffb02c', '#ffe08a'], 2.5, 0.55, -9); } if (Math.hypot(P.x, P.z) < CORE + 2.2 && !P.busy) P.take(9, P.x / 7, P.z / 7); } if (need === 'sweep' && !crew.left) { need = null; G.banner('Ants all gone!'); } if (needT <= 0) need = null; }
        if (dazed <= 0 && st === 'rest' && tt > 1.7 - rage * 0.7) {
          const order = ['globs', 'slam', 'need', 'slam', 'globs', 'need']; st = order[step++ % order.length]; tt = 0;
          if (st === 'need') { if (need) { st = 'rest'; } else { // ask for whoever still has to land a hit
            const ks = Object.keys(NEED).filter(k => k !== lastNeed && team.some(m => type(m) === k && m.out <= 0 && m.cool <= 4)), todo = ks.filter(k => team.some(m => type(m) === k && !m.lit)); const k = pick(todo.length ? todo : ks.length ? ks : ['smash']); callNeed(k); st = 'rest'; tt = 0; } }
          if (st === 'globs') { Sfx.creak(); for (let i = 0; i < 4 + Math.round(rage * 3); i++) G.later(0.3 + i * 0.25, () => { if (!ended && dazed <= 0) crew.glob(Math.sin(yaw) * 3, 9, Math.cos(yaw) * 3, P.x + P.vx * 0.5 + rand(-2, 2), P.z + P.vz * 0.5 + rand(-2, 2), 1.25, { size: 0.7, color: '#a84a2a', rad: 1.7, dmg: 13, spawn: crew.left < 4 && i === 0 ? 'ant' : null }); }); }
          if (st === 'slam') { Sfx.creak(); G.pop('JUMP!', P.x, 3.2, P.z, 34, '#ffd24a'); }
        }
        if (st === 'globs' && tt > 2.3) { st = 'rest'; tt = 0; }
        if (st === 'slam') { if (tt > 1 && !this.hit) { this.hit = true; G.shake(0.8); Sfx.stomp(); for (let i = 0; i < 1 + (rage > 0.5 ? 1 : 0); i++) G.later(i * 0.55, () => { if (!ended) { crew.ring(0, 0, RIM, 14, 11); } }); G.burst(0, 0.5, 0, 40, ['#e8524a', '#fffaf0'], 14, 0.4); } if (tt > 1.9) { st = 'rest'; tt = 0; this.hit = false; } }
        const lift = st === 'slam' ? (tt < 1 ? -2 * Math.min(1, tt * 1.6) : 0.5) : st === 'globs' ? Math.sin(t * 14) * 0.5 : Math.sin(t * 2) * 0.15; arms.forEach((a, i) => { a.rotation.z = damp(a.rotation.z, (i ? -1 : 1) * lift, st === 'slam' && tt > 1 ? 30 : 9, dt); });
        boss.rotation.y = yaw; const puff = 1 + Math.sin(t * 2) * 0.02; boss.scale.set(puff + squash * 0.2, (2 - puff) * (1 - squash * 0.3) * (dazed > 0 ? 0.88 : 1), puff + squash * 0.2); boss.rotation.z = dazed > 0 ? Math.sin(t * 7) * 0.05 : 0; jaw.scale.y = 0.4 + Math.max(0, Math.sin(t * (st === 'globs' ? 13 : 2.6))) * 0.9;
        dome.visible = need === 'smash'; dome.scale.set(1 + Math.sin(t * 9) * 0.02, 1.6 - Math.sin(t * 9) * 0.05, 1 + Math.cos(t * 9) * 0.02); eggs.visible = need === 'zap'; eggs.rotation.y = t * 1.4;
        for (const m of team) { if (m !== cur) m.fan.position.y = Math.abs(Math.sin(t * 5 + m.i * 1.7)) * (m.lit ? 0.45 : 0.15); const b = m.b, c = `${m === cur ? 'on ' : ''}${m.lit ? 'lit ' : ''}${m.out > 0 ? 'ko ' : ''}${m.cool <= 0 && m.out <= 0 && (need ? type(m) === need : !m.lit && litCount() > 8) ? 'hint' : ''}`; if (b.className !== c) b.className = c; const k = Math.round((m.out > 0 ? m.out / 22 : m.cool / REST) * 20) * 5; if (m.k !== k) { m.k = k; m.shade.style.height = k + '%'; } }
        G.dim('c', cur.cool > 0 || gap > 0); G.label('c', 'Power');
        $('tip').textContent = need ? `${NEED[need][1]}: tag in a glowing face` : hp <= HP * 0.06 + 1 && litCount() < 17 ? `Almost! ${17 - litCount()} of you still need to land a power` : dazed > 0 ? 'He is dazed. Hit him!' : ''; $('tip').style.color = need ? NEED[need][2] : '#fff';
        G.stat(`Potluck ${Math.ceil(hp / HP * 100)}%\n${litCount()} of 17 landed`); G.bar(P.hp / P.max, nameOf(cur.id), P.hp < 35 ? '#ff5a3c' : COLORS[cur.id]);
      },
    };
  },
};
