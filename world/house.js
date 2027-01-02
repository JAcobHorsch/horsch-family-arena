// World mode: a small third-person open-world slice of Horsch Family Arena.
// One fighter (Todd), one place (his childhood home), one enemy (My Pet Monster).
import * as THREE from 'three';
import { Person, PetMonster, Mold, matWorld } from './art.js';
import { Save } from './save.js';
import { buildPlace, solids, COINS, HOUSE, BOUNDS, TRAMPOLINE, PORCH, FLOOR } from './place.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const rand = (a, b) => a + Math.random() * (b - a);

/* ------------------------------ scene ------------------------------ */

const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#e4ecd0', 60, 190);
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 500);
scene.add(new THREE.HemisphereLight('#dcefff', '#a89a64', 1.75));
const sun = new THREE.DirectionalLight('#ffe6b8', 2.5);
const SUN = new THREE.Vector3(-22, 34, 24);
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 100 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
scene.add(sun, sun.target);
const place = buildPlace(scene);

let dpr = Math.min(window.devicePixelRatio || 1, 2);
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = w < h ? 68 : 56; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

/* ------------------------------ physics ------------------------------ */

const STEP = 0.37, GRAV = 24;
const indoors = p => p.x > HOUSE.x0 && p.x < HOUSE.x1 && p.z > HOUSE.z0 && p.z < HOUSE.z1 && p.y < 3.4;

// Moves a body {x,y,z,vx,vy,vz,r,h} and resolves it against the solids.
function moveBody(b, dt) {
  b.x += b.vx * dt; b.z += b.vz * dt;
  const feet = b.y;
  b.vy -= GRAV * dt;
  b.y += b.vy * dt;
  let floor = 0, pad = null;
  for (const s of solids) {
    if (s.lid) continue;
    const box = s.r === undefined;
    if (box) {
      const nx = clamp(b.x, s.x0, s.x1), nz = clamp(b.z, s.z0, s.z1), dx = b.x - nx, dz = b.z - nz, d2 = dx * dx + dz * dz;
      if (d2 >= b.r * b.r) continue;
      const top = s.ramp ? s.ramp[0] + (s.ramp[1] - s.ramp[0]) * (nx - s.x0) / (s.x1 - s.x0) : s.y1;
      if (top <= feet + STEP) {                                     // something to stand on
        if (top > floor && d2 < b.r * b.r * 0.6) { floor = top; pad = s; }
        continue;
      }
      if (s.y0 >= feet + b.h) continue;
      if (s.y0 > feet + b.h * 0.6 && b.vy > 0) { b.vy = 0; b.y = Math.min(b.y, s.y0 - b.h); continue; }   // bumped a ceiling
      if (d2 > 1e-8) { const d = Math.sqrt(d2), p = (b.r - d) / d; b.x += dx * p; b.z += dz * p; }
      else {
        const e = [b.x - s.x0, s.x1 - b.x, b.z - s.z0, s.z1 - b.z], m = Math.min(...e);
        if (m === e[0]) b.x = s.x0 - b.r; else if (m === e[1]) b.x = s.x1 + b.r;
        else if (m === e[2]) b.z = s.z0 - b.r; else b.z = s.z1 + b.r;
      }
    } else {
      const dx = b.x - s.x, dz = b.z - s.z, d = Math.hypot(dx, dz), R = s.r + b.r;
      if (d >= R) continue;
      if (s.y1 <= feet + STEP) { if (s.y1 > floor && d < s.r + b.r * 0.5) { floor = s.y1; pad = s; } continue; }
      if (d > 1e-4) { b.x = s.x + dx / d * R; b.z = s.z + dz / d * R; }
    }
  }
  b.x = clamp(b.x, BOUNDS.x0, BOUNDS.x1); b.z = clamp(b.z, BOUNDS.z0, BOUNDS.z1);
  b.ground = false;
  // stick to small steps down so stairs do not feel like falling
  if (b.y <= floor || (b.vy <= 0 && b.wasGround && b.y - floor < STEP)) {
    b.landed = b.wasGround ? 0 : -b.vy;
    b.y = floor; b.vy = 0; b.ground = true; b.pad = pad;
  }
  b.wasGround = b.ground;
}

// How far a camera ray gets before it meets a wall.
function rayFree(o, d, max, inside) {
  let best = max;
  for (const s of solids) {
    if (!s.cam || (s.lid && inside)) continue;
    let t0 = 0, t1 = best;
    for (const [p, v, a, b] of [[o.x, d.x, s.x0, s.x1], [o.y, d.y, s.y0, s.y1], [o.z, d.z, s.z0, s.z1]]) {
      if (Math.abs(v) < 1e-6) { if (p < a || p > b) { t1 = -1; break; } continue; }
      const u = (a - p) / v, w = (b - p) / v;
      t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w));
    }
    if (t1 >= t0 && t0 > 0) best = Math.min(best, t0);
  }
  return best;
}

/* ------------------------------ effects ------------------------------ */

const FX = 260;
const bits = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), FX);
bits.frustumCulled = false;
const bit = Array.from({ length: FX }, () => ({ life: 0 }));
const M4 = new THREE.Matrix4(), COL = new THREE.Color();
for (let i = 0; i < FX; i++) { bits.setMatrixAt(i, M4.makeScale(0, 0, 0)); bits.setColorAt(i, COL.set('#fff')); }
scene.add(bits);
let bitAt = 0;
function burst(x, y, z, n, colors, speed, size, grav = 9) {
  for (let i = 0; i < n; i++) {
    const p = bit[bitAt], a = rand(0, 6.28), u = rand(0.2, 1);
    Object.assign(p, { x, y, z, vx: Math.cos(a) * speed * u, vz: Math.sin(a) * speed * u, vy: speed * rand(0.2, 1), life: rand(0.45, 0.95), size: size * rand(0.5, 1.2), grav });
    p.max = p.life;
    bits.setColorAt(bitAt, COL.set(colors[i % colors.length]));
    bitAt = (bitAt + 1) % FX;
  }
  bits.instanceColor.needsUpdate = true;
}
function stepBits(dt) {
  for (let i = 0; i < FX; i++) {
    const p = bit[i];
    if (p.life <= 0) continue;
    p.life -= dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y = Math.max(0.05, p.y + p.vy * dt); p.z += p.vz * dt;
    const s = Math.max(0, p.life / p.max) * p.size;
    bits.setMatrixAt(i, M4.makeScale(s, s, s).setPosition(p.x, p.y, p.z));
  }
  bits.instanceMatrix.needsUpdate = true;
}

const V = new THREE.Vector3();
const pops = [];
function pop(text, x, y, z, size = 26, color) {
  const el = document.createElement('b');
  el.textContent = text; el.style.fontSize = size + 'px';
  if (color) el.style.color = color;
  $('pops').append(el);
  pops.push({ el, x, y, z, t: 0, tilt: rand(-12, 12) });
}
function stepPops(dt) {
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i];
    p.t += dt;
    if (p.t > 0.75) { p.el.remove(); pops.splice(i, 1); continue; }
    V.set(p.x, p.y + p.t * 1.3, p.z).project(camera);
    p.el.style.opacity = V.z > 1 ? 0 : Math.min(1, (0.75 - p.t) * 5);
    p.el.style.transform = `translate(${(V.x + 1) / 2 * innerWidth}px, ${(1 - V.y) / 2 * innerHeight}px) translate(-50%, -50%) rotate(${p.tilt}deg) scale(${Math.min(1, 0.5 + p.t * 7)})`;
  }
}

/* ------------------------------ actors ------------------------------ */

const U = Save.power('todd');
const hero = new Person('todd', Save.look('todd')), sonya = new Person('sonya', Save.look('sonya'));
scene.add(hero.root, sonya.root);
sonya.root.position.set(PORCH.x, FLOOR, PORCH.z);

const START = { x: 0, z: 21 };
const P = { x: START.x, y: 0, z: START.z, vx: 0, vy: 0, vz: 0, r: 0.36, h: 1.75, yaw: Math.PI, hp: 150 + U.a * 15, maxHp: 150 + U.a * 15, en: 100,
  swing: 0, swingT: 0, queued: false, hit: false, combo: 0, comboT: 0, spikeT: -1, spiked: false, hurt: 0, safe: 0, coyote: 0, jumpBuf: 0, calm: 9 };

const pets = [];
function spawnPet(x, z, big, zone) {
  const size = big ? 1.75 : rand(0.95, 1.1), m = new PetMonster(size);
  const bg = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#14101a', depthTest: false }));
  const fg = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#ff5a3c', depthTest: false }));
  bg.scale.set(1.06, 0.15, 1); fg.center.set(0, 0.5); bg.renderOrder = 5; fg.renderOrder = 6; bg.visible = fg.visible = false;
  m.root.add(bg, fg);
  const e = { m, bg, fg, x, z, y: zone === 'house' ? FLOOR : 0, vx: 0, vy: 0, vz: 0, r: 0.4 * size, h: 1.2 * size, yaw: rand(0, 6), home: { x, z }, zone, big,
    hp: big ? 340 : 60, maxHp: big ? 340 : 60, state: 'rise', t: 0, hurt: 0, cool: rand(0.4, 1.4), goal: { x, z } };
  scene.add(m.root); pets.push(e);
  burst(x, e.y + 0.3, z, 14, ['#6552a4', '#8a76c6', '#ffffff'], 3, 0.13);
  return e;
}

const balls = [];
const coinMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.27, 0.27, 0.07, 18).rotateX(Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: '#ffd24a', emissive: '#c98a10', emissiveIntensity: 0.55, roughness: 0.35 }), 140);
coinMesh.frustumCulled = false; coinMesh.castShadow = true;
scene.add(coinMesh);
const coins = COINS.map(([x, y, z]) => ({ x, y: y + 0.65, z, on: true }));
const loose = [];
let purse = 0;

const beacon = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.5, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffd24a' }));
scene.add(beacon);

/* ------------------------------ story ------------------------------ */

const TALKS = {
  intro: [
    ['sonya', 'surprised', "Todd! Your old toys are standing up again."],
    ['todd', 'neutral', 'My Pet Monsters? I packed those away in 1986.'],
    ['sonya', 'determined', 'Well, they unpacked. They are all over the yard.'],
    ['todd', 'neutral', "Where's Jacob? His van is right there."],
    ['sonya', 'neutral', 'Under the street with a plunger. You are on your own.'],
    ['todd', 'smug', 'Good. I have had two bags of candy.'],
  ],
  house: [
    ['sonya', 'surprised', "Yard's clear? Great. The big one is on the couch."],
    ['todd', 'determined', 'Nobody sits in my spot.'],
  ],
  end: [
    ['todd', 'neutral', 'House is clear. There is stuffing in everything.'],
    ['todd', 'smug', "Forty years and this place still smells the same."],
    ['sonya', 'neutral', 'Look around all you want. I heard more of them out by the woods.'],
  ],
  idle: [['sonya', 'neutral', 'Nothing fixes a bad day like that trampoline out back.']],
};
const YARD = [[-7, 12], [6, 19], [-13, -9], [3, -18], [11, -15], [-6, -24]];
const ROOMS = [[4.6, 3.6], [0.2, -2.6], [-5, 1.4]];
const Q = { stage: 0, total: 0 };

function setQuest(title, text) { $('qTitle').textContent = title; $('qText').textContent = text; }
function refreshQuest() {
  const left = pets.filter(e => e.quest).length, done = Q.total - left;
  if (Q.stage === 0) setQuest('House call', 'Talk to Sonya on the porch');
  if (Q.stage === 1) setQuest('Clear the yard', `Pet Monsters beaten: ${done} of ${Q.total}`);
  if (Q.stage === 2) setQuest('Clear the house', `Go inside. Beaten: ${done} of ${Q.total}`);
  if (Q.stage === 3) setQuest('Job done', 'Tell Sonya the house is clear');
  if (Q.stage === 4) setQuest('Free roam', `Coins found: ${coins.filter(c => !c.on).length} of ${coins.length}`);
}
function startWave(stage, list, zone, big) {
  Q.stage = stage;
  for (const [x, z] of list) spawnPet(x, z, false, zone).quest = true;
  if (big) spawnPet(big[0], big[1], true, zone).quest = true;
  Q.total = list.length + (big ? 1 : 0);
  MUSIC.play('boss'); refreshQuest();
}
function talkToSonya() {
  P.vx = P.vz = 0;
  if (Q.stage === 0) say(TALKS.intro, () => { banner('Clear the yard'); startWave(1, YARD, 'yard'); });
  else if (Q.stage === 3) say(TALKS.end, () => { Q.stage = 4; banner('Free roam'); MUSIC.sting('triumph'); refreshQuest(); });
  else say(TALKS.idle);
}
function waveCheck() {
  refreshQuest();
  if (pets.some(e => e.quest)) return;
  if (Q.stage === 1) setTimeout(() => say(TALKS.house, () => { banner('The living room'); startWave(2, ROOMS, 'house', [5.6, -1.6]); }), 900);
  if (Q.stage === 2) {
    const pay = Save.finish('todd-house', 3); setTimeout(() => banner(`+${pay} stars to spend`), 2200);
    Q.stage = 3; banner('House cleared'); Sfx.victory(); MUSIC.play('suburb-day'); refreshQuest(); }
}

let bannerT;
function banner(text) { const b = $('banner'); b.textContent = text; b.classList.add('on'); clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('on'), 1700); }

let talk = null;
function drawFace(canvas, id, expr, t) {
  const g = canvas.getContext('2d'), k = canvas.width / 180;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
  g.setTransform(k, 0, 0, k, canvas.width / 2, canvas.height * 0.53);
  FACES.draw(g, { id, expr, t, facing: 1 });
}
function say(lines, then) { talk = { lines, i: 0, n: 0, t: 0, then }; $('talk').classList.remove('off'); $('pad').classList.add('off'); releaseAll(); showLine(); }
function showLine() { const [who] = talk.lines[talk.i]; $('who').textContent = who === 'todd' ? 'Todd' : 'Sonya'; $('line').textContent = ''; talk.n = 0; Voices.say(who, talk.lines[talk.i][2]); }
function advance() {
  if (!talk || talk.t < 0.25) return;
  const text = talk.lines[talk.i][2];
  if (talk.n < text.length) { talk.n = text.length; $('line').textContent = text; return; }
  if (++talk.i < talk.lines.length) return showLine();
  const then = talk.then;
  talk = null; Voices.stop(); $('talk').classList.add('off'); $('pad').classList.remove('off');
  if (then) then();
}
function stepTalk(dt) {
  talk.t += dt;
  const [who, expr, text] = talk.lines[talk.i];
  const n = Math.min(text.length, talk.n + dt * 42);
  if (Math.floor(n) !== Math.floor(talk.n) || n === text.length) {
    if (Math.floor(n / 3) !== Math.floor(talk.n / 3) && !Voices.busy) Sfx.voice(who === 'todd' ? 130 : 230);
    $('line').textContent = text.slice(0, Math.floor(n));
  }
  talk.n = n;
  drawFace($('face'), who, expr, talk.t);
}

/* ------------------------------ input ------------------------------ */

const keys = {}, stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, look = { id: null, x: 0, y: 0, moved: 0 };
const cam = { yaw: Math.PI, pitch: 0.3, dist: 6, idle: 9, x: 0, y: 1.5, z: START.z };
let mode = 'title', shake = 0, stop = 0;

function act(name) {
  if (mode !== 'play' || talk) return;
  if (name === 'hit') P.queued = true;
  if (name === 'jump') P.jumpBuf = 0.14;
  if (name === 'spike') startSpike();
  if (name === 'talk' && canTalk()) talkToSonya();
}
const canTalk = () => near(P, PORCH) < 2.6 && Math.abs(P.y - FLOOR) < 0.8;
for (const [id, name] of [['bHit', 'hit'], ['bJump', 'jump'], ['bSpike', 'spike'], ['bTalk', 'talk']]) {
  const b = $(id);
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('down'); act(name); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => b.classList.remove('down'));
}
$('talk').addEventListener('pointerdown', advance);

const view = $('view');
view.addEventListener('pointerdown', e => {
  if (talk) return advance();
  if (mode !== 'play') return;
  view.setPointerCapture(e.pointerId);
  if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.48 && stick.id === null) {
    Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 });
    const s = $('stick'); s.style.display = 'block'; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px';
  } else if (look.id === null) Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 });
});
view.addEventListener('pointermove', e => {
  if (e.pointerId === stick.id) {
    let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy;
    const d = Math.hypot(dx, dy), k = d > 54 ? 54 / d : 1;
    dx *= k; dy *= k; stick.x = dx / 54; stick.y = dy / 54;
    $('stick').firstElementChild.style.transform = `translate(${dx}px, ${dy}px)`;
  } else if (e.pointerId === look.id) {
    const dx = e.clientX - look.x, dy = e.clientY - look.y, k = e.pointerType === 'mouse' ? 0.0045 : 0.0075;
    look.x = e.clientX; look.y = e.clientY; look.moved += Math.abs(dx) + Math.abs(dy);
    cam.yaw -= dx * k; cam.pitch = clamp(cam.pitch + dy * k * 0.8, -0.12, 1.25); cam.idle = 0;
  }
});
function lift(e) {
  if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('stick').style.display = 'none'; $('stick').firstElementChild.style.transform = ''; }
  if (e.pointerId === look.id) { if (e.type === 'pointerup' && e.pointerType === 'mouse' && look.moved < 6) act('hit'); look.id = null; }
}
view.addEventListener('pointerup', lift); view.addEventListener('pointercancel', lift);
function releaseAll() { for (const k in keys) keys[k] = false; if (stick.id !== null) lift({ pointerId: stick.id }); look.id = null; }
addEventListener('blur', releaseAll);
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'Escape' && mode !== 'title') return pause(!paused);
  if (paused) return;
  if (mode === 'title') { if (e.code === 'Enter' && document.activeElement === document.body) begin(); return; }
  if (talk) { if (/Space|Enter|KeyE|KeyJ/.test(e.code)) advance(); return; }
  keys[e.code] = true;
  const a = { Space: 'jump', KeyJ: 'hit', KeyK: 'spike', KeyI: 'spike', KeyE: 'talk', Enter: 'talk' }[e.code];
  if (a) act(a);
});
addEventListener('keyup', e => { keys[e.code] = false; });

/* ------------------------------ combat ------------------------------ */

const SWINGS = [null, { dur: 0.36, dmg: 18, kb: 5 }, { dur: 0.36, dmg: 18, kb: 5 }, { dur: 0.52, dmg: 34, kb: 11 }];
const WORDS = ['Pow!', 'Wham!', 'Thwop!', 'Bonk!', 'Biff!'];

function nearestPet(range, arc = 9) {
  let best = null, bd = range;
  for (const e of pets) {
    const d = near(P, e) - e.r;
    if (d < bd && Math.abs(e.y - P.y) < 1.8 && Math.abs(wrap(Math.atan2(e.x - P.x, e.z - P.z) - P.yaw)) < arc) { bd = d; best = e; }
  }
  return best;
}
function startSwing() {
  P.combo = P.comboT > 0 ? P.combo % 3 + 1 : 1;
  P.swing = P.combo; P.swingT = 0; P.hit = false; P.queued = false;
  const t = nearestPet(3.2);
  if (t) P.yaw = Math.atan2(t.x - P.x, t.z - P.z);
  const push = P.swing === 3 ? 7 : 4.5;
  const gap = t ? clamp((near(P, t) - t.r - 0.8) * 5, 0, push) : push * 0.6;
  P.vx = Math.sin(P.yaw) * gap; P.vz = Math.cos(P.yaw) * gap;
  Sfx.step();
}
function startSpike() {
  if (P.spikeT >= 0 || P.hurt > 0) return;
  if (P.en < 35) { Sfx.denied(); return; }
  P.en -= 35; P.spikeT = 0; P.spiked = false; P.swing = 0;
  const t = nearestPet(18, 1.3) || nearestPet(9);
  if (t) P.yaw = Math.atan2(t.x - P.x, t.z - P.z);
  P.target = t;
}
// Todd's special: the sugar kicks in and insulin needles fly out in every direction
const needleGeo = new Mold().rod(0, 0, 0, 0.07, 0.07, 0.42, '#bfefff', { rx: Math.PI / 2 }).rod(0, 0, 0.34, 0.018, 0.018, 0.34, '#e8ecf4', { rx: Math.PI / 2 }).rod(0, 0, -0.26, 0.1, 0.1, 0.06, '#ff7a2c', { rx: Math.PI / 2 }).geometry();
function launchNeedles() {
  const n = 14 + U.r * 2, t = P.target && pets.includes(P.target) ? Math.atan2(P.target.x - P.x, P.target.z - P.z) : P.yaw;
  for (let i = 0; i < n; i++) {
    const a = t + i / n * Math.PI * 2, mesh = new THREE.Mesh(needleGeo, matWorld);
    mesh.rotation.y = a; scene.add(mesh);
    balls.push({ mesh, x: P.x, y: P.y + 0.95, z: P.z, vx: Math.sin(a) * 19, vz: Math.cos(a) * 19, life: 0.6, hit: new Set() });
  }
  burst(P.x, P.y + 1, P.z, 16, ['#ff3b1e', '#ffffff', '#bfefff'], 6, 0.13); pop('SUGAR!', P.x, P.y + 2.4, P.z, 36, '#ff8a6a'); shake = Math.max(shake, 0.25); Sfx.special();
}
function hurtPet(e, dmg, kb, fx, fz, heavy) {
  e.hp -= dmg; e.hurt = heavy ? 0.45 : 0.22;
  // light hits can't stop a slam that is already coming: dodge it or finish the combo
  if (heavy || (!e.big && e.state !== 'windup' && e.state !== 'strike')) { e.state = 'chase'; e.t = 0; e.cool = Math.max(e.cool, 0.3); }
  const k = e.big ? 0.35 : 1;
  e.vx = fx * kb * k; e.vz = fz * kb * k; if (heavy && !e.big) e.vy = 5;
  const y = e.y + 0.8 * e.m.size;
  burst(e.x - fx * 0.3, y, e.z - fz * 0.3, heavy ? 12 : 7, ['#ffffff', '#fff2c0', '#8a76c6'], heavy ? 6 : 4, 0.11);
  pop(heavy ? 'TODDFATHER!' : WORDS[Math.floor(rand(0, WORDS.length))], e.x + rand(-0.3, 0.3), y + 0.5, e.z, heavy ? 38 : 25, heavy ? '#ffd24a' : '#ffffff');
  heavy ? Sfx.heavy() : Sfx.hit();
  shake = Math.max(shake, heavy ? 0.3 : 0.12); stop = heavy ? 0.085 : 0.045;
  P.en = Math.min(100, P.en + 6);
  if (e.hp <= 0) killPet(e);
}
function killPet(e) {
  pets.splice(pets.indexOf(e), 1);
  scene.remove(e.m.root); e.bg.material.dispose(); e.fg.material.dispose();
  burst(e.x, e.y + 0.6 * e.m.size, e.z, e.big ? 70 : 32, ['#ffffff', '#fffaf0', '#f2ead8', '#6552a4'], e.big ? 7 : 4.5, e.big ? 0.26 : 0.19, 4);   // stuffing!
  Sfx.die();
  const n = e.big ? 12 : 3;
  for (let i = 0; i < n; i++) { const a = rand(0, 6.28), s = rand(1, 3); loose.push({ x: e.x, y: e.y + 0.8, z: e.z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: rand(4, 7), t: 0, base: e.y + 0.4 }); }
  if (e.quest) { e.quest = false; waveCheck(); }
}
function hurtPlayer(dmg, e) {
  if (P.safe > 0 || P.hp <= 0) return;
  P.hp -= dmg; P.hurt = 0.3; P.safe = 0.9; P.swing = 0; P.spikeT = -1; P.calm = 0;
  const a = Math.atan2(P.x - e.x, P.z - e.z), k = e.big ? 9 : 5;
  P.vx = Math.sin(a) * k; P.vz = Math.cos(a) * k; P.vy = 3;
  shake = 0.35; Sfx.hurt();
  $('flash').animate([{ opacity: 0.75 }, { opacity: 0 }], 380);
  if (P.hp <= 0) {
    mode = 'down'; banner('Knocked out'); Sfx.defeat(); releaseAll();
    setTimeout(() => {
      Object.assign(P, { x: START.x, y: 0, z: 13, vx: 0, vy: 0, vz: 0, hp: P.maxHp, en: 100, hurt: 0, safe: 2.5, yaw: Math.PI });
      cam.yaw = Math.PI; mode = 'play';
      for (const e of pets) { e.x = e.home.x; e.z = e.home.z; e.state = 'idle'; e.t = 0; }
      banner('Back to work');
    }, 1900);
  }
}

/* ------------------------------ updates ------------------------------ */

function stepPlayer(dt, time) {
  let ix = 0, iy = 0;
  if (mode === 'play' && !talk) {
    ix = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + stick.x; iy = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0) + stick.y;
    cam.yaw += ((keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0)) * dt * 2.4;
    cam.pitch = clamp(cam.pitch + ((keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0)) * dt * 1.4, -0.12, 1.25);
    if (keys.ArrowLeft || keys.ArrowRight || keys.ArrowUp || keys.ArrowDown) cam.idle = 0;
  }
  let mag = Math.hypot(ix, iy);
  if (mag < 0.12) mag = 0; else { ix /= mag; iy /= mag; mag = Math.min(1, mag); }
  // stick space to world space: up on the stick is away from the camera
  const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw);
  const wx = -iy * s - ix * c, wz = -iy * c + ix * s;

  P.hurt -= dt; P.safe -= dt; P.comboT -= dt; P.jumpBuf -= dt; P.calm += dt;
  P.coyote = P.ground ? 0.1 : P.coyote - dt;
  P.en = Math.min(100, P.en + dt * (9 + U.s * 2));
  if (P.calm > 5 && mode === 'play') P.hp = Math.min(P.maxHp, P.hp + dt * 9);
  const busy = P.swing || P.hurt > 0 || P.spikeT >= 0;
  const speed = 6.6 * mag, grip = busy ? 7 : P.ground ? 13 : 5;
  const f = 1 - Math.exp(-dt * grip);
  P.vx += ((busy ? wx * speed * 0.25 : wx * speed) - P.vx) * f; P.vz += ((busy ? wz * speed * 0.25 : wz * speed) - P.vz) * f;
  if (mag && !busy) P.yaw += wrap(Math.atan2(wx, wz) - P.yaw) * (1 - Math.exp(-dt * 14));

  if (P.jumpBuf > 0 && P.coyote > 0 && P.hurt <= 0) { P.vy = 9.2; P.wasGround = false; P.coyote = P.jumpBuf = 0; Sfx.jump(); }
  if (P.queued && !P.swing && P.hurt <= 0 && P.spikeT < 0) startSwing();
  if (P.swing) {
    const S = SWINGS[P.swing];
    P.swingT += dt / S.dur;
    if (!P.hit && P.swingT > 0.36) {
      P.hit = true;
      for (const e of [...pets]) {
        const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz);
        if (d - e.r < 1.75 && Math.abs(e.y - P.y) < 1.7 && (d < 0.9 || Math.abs(wrap(Math.atan2(dx, dz) - P.yaw)) < 1.15))
          hurtPet(e, S.dmg * (1 + U.w * 0.12), S.kb, dx / (d || 1), dz / (d || 1), P.swing === 3);
      }
    }
    if (P.swingT >= 1) { P.swing = 0; P.comboT = 0.4; }
  }
  if (P.spikeT >= 0) {
    P.spikeT += dt / 0.5;
    if (P.spikeT > 0.48 && !P.spiked) { P.spiked = true; launchNeedles(); }
    if (P.spikeT >= 1) P.spikeT = -1;
  }

  moveBody(P, dt);
  if (P.ground && P.pad && P.pad.bounce) { P.vy = P.jumpBuf > 0 || keys.Space ? 14.5 : 11; P.wasGround = P.ground = false; P.jumpBuf = 0; Sfx.jump(); burst(P.x, P.y, P.z, 5, ['#ffffff'], 2, 0.08); }
  else if (P.landed > 7) { burst(P.x, P.y + 0.05, P.z, 7, ['#e6dcc0', '#cbbf9c'], 2.4, 0.11); Sfx.step(); P.landed = 0; }
  const v = Math.hypot(P.vx, P.vz);
  if (P.ground && v > 2.5 && !busy) { P.stepD = (P.stepD || 0) + v * dt; if (P.stepD > 2.1) { P.stepD = 0; Sfx.step(); } }

  hero.root.position.set(P.x, P.y, P.z); hero.root.rotation.y = P.yaw;
  hero.root.rotation.x += ((mode === 'down' ? -1.5 : 0) - hero.root.rotation.x) * (1 - Math.exp(-dt * 9));
  hero.root.visible = P.safe <= 0 || P.hurt > 0 || Math.floor(time * 14) % 2 === 0 || !!talk;
  hero.pose(dt, time, { speed: v, air: !P.ground, vy: P.vy, swing: P.swing, swingT: P.swingT, spikeT: P.spikeT, hurt: P.hurt, talk: talk && talk.lines[talk.i][0] === 'todd' });
}

const DOORWAY = { x: -2.5, z: 1.6 };
function canSee(e, d) {
  O.set(e.x, e.y + 0.8, e.z); D.set(P.x - e.x, 0, P.z - e.z).divideScalar(d);
  return rayFree(O, D, d, true) >= d - 0.01;
}
function stepPets(dt, time) {
  const inside = indoors(P);
  for (const e of [...pets]) {
    e.t += dt; e.hurt -= dt; e.cool -= dt;
    const dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz) || 1, gap = d - e.r - P.r;
    // yard toys stay in the yard, house toys stay in the house
    const reach = mode === 'play' && !talk && (e.zone === 'house' ? inside : !inside) && Math.abs(P.y - e.y) < 2.1;
    let gx = 0, gz = 0, sp = 0;
    if (e.state === 'rise') { if (e.t > 0.6) { e.state = 'idle'; e.t = 0; } }
    else if (e.state === 'idle') {
      if (reach && d < (e.big ? 7 : 9.5) && canSee(e, d)) { e.state = 'chase'; e.t = 0; pop('!', e.x, e.y + 1.6 * e.m.size, e.z, 40); }
      else {
        if (e.t > 2.4) { e.t = rand(0, 1.2); const r = e.zone === 'house' ? 0.8 : 3; e.goal = { x: e.home.x + rand(-r, r), z: e.home.z + rand(-r, r) }; }
        gx = e.goal.x - e.x; gz = e.goal.z - e.z; const g = Math.hypot(gx, gz); sp = g > 0.4 ? 1.3 : 0; gx /= g || 1; gz /= g || 1;
      }
    } else if (e.state === 'chase') {
      if (!reach || d > 17) { e.state = 'idle'; e.t = 0; }
      else if (gap < (e.big ? 0.9 : 0.55) && e.cool <= 0) { e.state = 'windup'; e.t = 0; Sfx.creak(); }
      else {
        // house toys use the bedroom doorway instead of walking into the wall
        const hall = e.zone === 'house' && (e.x < DOORWAY.x) !== (P.x < DOORWAY.x), tx = hall ? DOORWAY.x + (e.x < DOORWAY.x ? 0.6 : -0.6) - e.x : dx, tz = hall ? DOORWAY.z - e.z : dz, td = Math.hypot(tx, tz) || 1;
        gx = tx / td; gz = tz / td; sp = gap > 0.4 ? (e.big ? 2.7 : 3.7) : 0; }
    } else if (e.state === 'windup') {
      gx = dx / d; gz = dz / d;
      if (e.t > (e.big ? 0.75 : 0.52)) { e.state = 'strike'; e.t = 0; e.done = false; e.vx = gx * (e.big ? 5 : 6); e.vz = gz * (e.big ? 5 : 6); }
    } else if (e.state === 'strike') {
      if (!e.done && e.t > 0.07) {
        e.done = true;
        if (e.big) { shake = Math.max(shake, 0.25); Sfx.stomp(); burst(e.x + Math.sin(e.yaw), e.y + 0.1, e.z + Math.cos(e.yaw), 12, ['#e6dcc0', '#cbbf9c'], 4, 0.14); }
        if (gap < (e.big ? 1.3 : 0.9) && Math.abs(P.y - e.y) < 1.1 && Math.abs(wrap(Math.atan2(dx, dz) - e.yaw)) < 1.2) hurtPlayer(e.big ? 24 : 11, e);
      }
      if (e.t > 0.4) { e.state = 'chase'; e.t = 0; e.cool = rand(0.7, 1.5); }
    }
    // keep the pack from stacking up on one spot
    for (const o of pets) if (o !== e) { const ox = e.x - o.x, oz = e.z - o.z, od = Math.hypot(ox, oz), R = e.r + o.r + 0.15; if (od < R && od > 0.01) { e.x += ox / od * (R - od) * 0.3; e.z += oz / od * (R - od) * 0.3; } }
    const f = 1 - Math.exp(-dt * (e.hurt > 0 || e.state === 'strike' ? 4 : 9));
    e.vx += ((e.hurt > 0 ? 0 : gx * sp) - e.vx) * f; e.vz += ((e.hurt > 0 ? 0 : gz * sp) - e.vz) * f;
    if ((gx || gz) && e.hurt <= 0) e.yaw += wrap(Math.atan2(gx, gz) - e.yaw) * (1 - Math.exp(-dt * 8));
    moveBody(e, dt);
    if (e.pad && e.pad.bounce && e.ground) { e.vy = 7; e.wasGround = false; }
    e.m.root.position.set(e.x, e.y, e.z); e.m.squash.rotation.y = e.yaw;
    const grow = e.state === 'rise' ? Math.min(1, e.t / 0.5) : 1;
    e.m.root.scale.setScalar(Math.max(0.05, grow * (1 + Math.sin(grow * Math.PI) * 0.25)));
    e.m.pose(dt, time, { speed: Math.hypot(e.vx, e.vz), state: e.state, hurt: e.hurt });
    if (e.hp < e.maxHp) {
      const w = e.big ? 1.8 : 1, y = 1.5 * e.m.size + 0.15;
      e.bg.visible = e.fg.visible = true; e.bg.position.y = e.fg.position.y = y; e.bg.scale.x = w + 0.06; e.fg.scale.set(w * Math.max(0.001, e.hp / e.maxHp), 0.09, 1);
      e.fg.center.x = 0.5 * w / Math.max(0.001, w * e.hp / e.maxHp);   // left edge stays put while it drains
    }
  }
}

function stepBalls(dt) {
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    b.life -= dt; b.x += b.vx * dt; b.z += b.vz * dt;
    for (const e of [...pets]) {
      if (b.hit.has(e) || Math.hypot(b.x - e.x, b.z - e.z) > e.r + 0.35 || b.y < e.y || b.y > e.y + e.h + 0.3) continue;
      b.hit.add(e); hurtPet(e, 26 * (1 + U.r * 0.1), 7, b.vx / 19, b.vz / 19, false);
    }
    b.mesh.position.set(b.x, b.y, b.z);
    if (b.life <= 0) { scene.remove(b.mesh); balls.splice(i, 1); }
  }
}

function stepCoins(dt, time) {
  let n = 0;
  const grab = c => Math.hypot(P.x - c.x, P.z - c.z) < 0.9 && c.y > P.y - 0.4 && c.y < P.y + 2.3;
  const draw = (x, y, z, k) => { if (n < 140 && Math.hypot(x - camera.position.x, y - camera.position.y, z - camera.position.z) > 2.4) coinMesh.setMatrixAt(n++, M4.makeRotationY(time * 3 + k).setPosition(x, y, z)); };
  const got = c => { purse++; $('coins').textContent = purse; Sfx.coin(); burst(c.x, c.y, c.z, 5, ['#ffd24a', '#fff2c0'], 2.4, 0.07); };
  for (const c of coins) {
    if (!c.on) continue;
    if (mode === 'play' && grab(c)) { c.on = false; got(c); refreshQuest(); continue; }
    draw(c.x, c.y + Math.sin(time * 2.5 + c.x) * 0.08, c.z, c.x + c.z);
  }
  for (let i = loose.length - 1; i >= 0; i--) {
    const c = loose[i];
    c.t += dt;
    if (c.t > 0.7) {                                  // fly to the player once they have popped out
      const dx = P.x - c.x, dy = P.y + 0.9 - c.y, dz = P.z - c.z, d = Math.hypot(dx, dy, dz) || 1, s = Math.min(d, (4 + c.t * 9) * dt);
      c.x += dx / d * s; c.y += dy / d * s; c.z += dz / d * s;
      if (d < 0.6) { got(c); loose.splice(i, 1); continue; }
    } else { c.vy -= 18 * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y = Math.max(c.base, c.y + c.vy * dt); }
    draw(c.x, c.y, c.z, i);
  }
  coinMesh.count = n; coinMesh.instanceMatrix.needsUpdate = true;
}

const O = new THREE.Vector3(), D = new THREE.Vector3();
function stepCamera(dt, time) {
  if (mode === 'title') {
    const a = 0.55 + Math.sin(time * 0.12) * 0.5, w = innerWidth < innerHeight ? 1.3 : 1;
    camera.position.set(Math.sin(a) * 23 * w, 7.5 * w, 6 + Math.cos(a) * 21 * w); camera.lookAt(0, 4.4, 2);
    place.roof.visible = true; hero.root.visible = true;
    return;
  }
  const inside = indoors(P);
  place.roof.visible = !inside;
  cam.idle += dt;
  const v = Math.hypot(P.vx, P.vz);
  // drift round behind the player unless they are steering the camera or running at it
  if (cam.idle > 1.2 && v > 2 && !talk) {
    const off = wrap(Math.atan2(P.vx, P.vz) - cam.yaw);
    if (Math.abs(off) < 2.5) cam.yaw += off * dt * 0.9;
  }
  let pitch = cam.pitch, want = innerWidth < innerHeight ? 7.2 : 6;
  if (inside) { pitch = Math.max(pitch, 0.78); want += 0.8; }
  if (talk) { want = 4.4; pitch = Math.max(0.12, Math.min(pitch, 0.3)); }
  cam.p = cam.p === undefined ? pitch : cam.p + (pitch - cam.p) * (1 - Math.exp(-dt * 7));
  const f = 1 - Math.exp(-dt * 14), fy = 1 - Math.exp(-dt * 8);
  cam.x += (P.x - cam.x) * f; cam.z += (P.z - cam.z) * f; cam.y += (P.y + 1.45 - cam.y) * fy;
  O.set(cam.x, cam.y, cam.z);
  D.set(-Math.sin(cam.yaw) * Math.cos(cam.p), Math.sin(cam.p), -Math.cos(cam.yaw) * Math.cos(cam.p));
  let free = Math.max(1.3, rayFree(O, D, want + 0.3, inside) - 0.3);
  if (D.y < 0) free = Math.min(free, Math.max(1.3, (O.y - 0.25) / -D.y));
  cam.dist += (free - cam.dist) * (1 - Math.exp(-dt * (free < cam.dist ? 22 : 5)));
  camera.position.copy(O).addScaledVector(D, cam.dist);
  shake = Math.max(0, shake - dt * 1.1);
  if (shake) camera.position.add(V.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(shake * 0.35));
  camera.lookAt(O.x, O.y + 0.15, O.z);
}

function questTarget() {
  if (Q.stage === 0 || Q.stage === 3) return { x: PORCH.x, y: 2.75, z: PORCH.z };
  if (Q.stage === 4) return null;
  if (Q.stage === 2 && !indoors(P)) return { x: 0, y: 3, z: 6 };
  const e = pets.filter(p => p.quest).sort((a, b) => near(a, P) - near(b, P))[0];
  return e ? { x: e.x, y: e.y + 1.9 * e.m.size, z: e.z } : null;
}
function stepHud(time) {
  $('hp').style.width = clamp(P.hp / P.maxHp * 100, 0, 100) + '%'; $('hp').parentElement.classList.toggle('low', P.hp < 45);
  $('en').style.width = P.en + '%'; $('bSpike').classList.toggle('empty', P.en < 35);
  $('bTalk').classList.toggle('off', !canTalk());
  const t = mode === 'play' && !talk ? questTarget() : null, ar = $('arrow');
  beacon.visible = !!t;
  let show = false;
  if (t) {
    beacon.position.set(t.x, t.y + Math.sin(time * 4) * 0.12, t.z); beacon.rotation.y = time * 2;
    V.set(t.x, t.y, t.z).applyMatrix4(camera.matrixWorldInverse);
    const behind = V.z > 0, vx = V.x, vy = V.y;
    V.set(t.x, t.y, t.z).project(camera);
    if (behind || Math.abs(V.x) > 0.95 || Math.abs(V.y) > 0.95) {
      show = true;
      const a = behind ? Math.atan2(-Math.abs(vy) - 1, vx) : Math.atan2(V.y, V.x * camera.aspect);
      const x = innerWidth / 2 + Math.cos(a) * (innerWidth / 2 - 40), y = innerHeight / 2 - Math.sin(a) * innerHeight * 0.26;
      ar.style.transform = `translate(${x - 11}px, ${y - 13}px) rotate(${-a}rad)`;
    }
  }
  ar.style.display = show ? 'block' : 'none';
}

let roamT = 0;
function stepRoam(dt) {                // after the job is done, the woods keep a few toys on patrol
  if (Q.stage !== 4 || (roamT -= dt) > 0 || pets.length >= 4) return;
  roamT = 7;
  const [x, z] = [[-6, -41], [6, -43], [-20, -22], [16, -18], [-30, 32], [28, 33]][Math.floor(rand(0, 6))];
  if (near(P, { x, z }) > 12) spawnPet(x, z, Math.random() < 0.2, 'yard');
}

/* ------------------------------ loop ------------------------------ */

let paused = false, last = 0, clock = 0, slow = 0, frames = 0, span = 0;
function tick(dt) {
  clock += dt;
  let d = dt;
  if (stop > 0) { stop -= dt; d = dt * 0.08; }        // hit-stop
  stepPlayer(d, clock); stepPets(d, clock); stepBalls(d); stepRoam(d); stepCoins(d, clock); stepBits(d);
  const look2 = Math.atan2(P.x - PORCH.x, P.z - PORCH.z);
  sonya.root.rotation.y += wrap((near(P, PORCH) < 9 ? look2 : 0) - sonya.root.rotation.y) * (1 - Math.exp(-dt * 4));
  sonya.pose(dt, clock, { speed: 0, spikeT: -1, talk: talk && talk.lines[talk.i][0] === 'sonya' });
  place.clouds.rotation.y = clock * 0.004;
  if (talk) stepTalk(dt);
  stepCamera(dt, clock);
  camera.updateMatrixWorld();
  stepPops(dt);
  if (mode !== 'title') stepHud(clock);
  const fx = mode === 'title' ? 0 : P.x, fz = mode === 'title' ? 4 : P.z;
  sun.target.position.set(Math.round(fx), 0, Math.round(fz)); sun.position.copy(sun.target.position).add(SUN);
}
function frame(ms) {
  requestAnimationFrame(frame);
  const raw = (ms - last) / 1000;
  last = ms;
  if (raw > 0 && raw < 0.5) {
    // drop resolution when a device cannot hold about 40 frames a second
    span += raw;
    if (++frames === 50) { slow = span / 50 > 0.025 ? slow + 1 : 0; frames = span = 0; if (slow >= 2 && dpr > 1) { dpr = Math.max(1, dpr - 0.35); slow = 0; resize(); } }
  }
  if (!paused) tick(clamp(raw, 0.001, 0.04));
  renderer.render(scene, camera);
}

function begin() {
  if (mode !== 'title') return;
  Sfx.unlock(); MUSIC.unlock(); MUSIC.play('suburb-day');
  $('title').classList.add('off'); $('hud').classList.remove('off');
  mode = 'play'; refreshQuest(); drawFace($('myFace'), 'todd', 'determined', 1);
  banner("Todd's house");
}
$('play').addEventListener('click', () => { begin(); Voices.cast('todd'); Voices.react('todd', 'pick'); });
function pause(on) { paused = on; releaseAll(); $('pause').classList.toggle('off', !on); }
$('menu').addEventListener('click', () => pause(true)); $('pzGo').addEventListener('click', () => pause(false));
$('pzLeave').addEventListener('click', () => { location.href = 'index.html#levels'; });
// friends play the version of this level that phones can share
$('pzAdd').addEventListener('click', () => { location.href = 'index.html?add=todd-house'; });
let muted = false;
for (const k in Sfx) { const play = Sfx[k]; Sfx[k] = v => { if (!muted) play(v); }; }
$('mute').addEventListener('click', () => {
  muted = !muted; $('mute').textContent = muted ? 'Sound off' : 'Sound on'; Voices.mute(muted);
  muted ? MUSIC.stop(0.2) : MUSIC.play(pets.some(e => e.quest) ? 'boss' : 'suburb-day');
});
const playMood = MUSIC.play;
MUSIC.play = m => { if (!muted) playMood(m); };
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { releaseAll(); MUSIC.stop(0.1); } else if (mode !== 'title') MUSIC.play(pets.some(e => e.quest) ? 'boss' : 'suburb-day');
});

window.WORLD = { P, Q, pets, cam, coins, solids, tick, act, keys, info: () => renderer.info.render, get mode() { return mode; }, get talk() { return talk; }, advance };
$('play').textContent = 'Play'; $('play').disabled = false;
requestAnimationFrame(frame);
