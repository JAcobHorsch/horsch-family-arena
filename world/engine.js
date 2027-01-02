// World mode level engine: one renderer, one loop, and the `G` object every level is built from.
// A level module exports { id, title, kind, goal, tip, line, controls, build(G) }.
// build() fills G.scene and returns { update(dt, t) }; it finishes by calling G.win(stars, text) or G.lose(text).
import * as THREE from 'three';
import { Person, Mold, matWorld } from './art.js';
import { Save, NO_POWER } from './save.js';

export const $ = id => document.getElementById(id);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const TAU = Math.PI * 2;
// repeatable randomness, so a level is laid out the same way every time
export function seeded(n) { return () => (n = (n * 16807) % 2147483647) / 2147483647; }

export const matPlain = new THREE.MeshLambertMaterial();
const canvas = $('view');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
export const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 900);

let dpr = Math.min(window.devicePixelRatio || 1, 2);
function resize() {
  renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = (innerWidth < innerHeight ? 72 : 57) * (G.zoom || 1);
  camera.updateProjectionMatrix();
}

/* ------------------------------ saves ------------------------------ */

export const stars = Save.best;

/* ------------------------------ sound ------------------------------ */

let muted = false, chatter = 0;
for (const k in Sfx) { const play = Sfx[k]; Sfx[k] = v => { if (G.hush) return; if (tap && v === undefined) tap('sfx', [k]); if (!muted) play(v); }; }
let mood = null;
export function music(m) { mood = m; if (muted) return; if (m) MUSIC.play(m); else MUSIC.stop(0.4); }
$('mute').addEventListener('click', () => {
  muted = !muted; $('mute').textContent = muted ? 'Sound off' : 'Sound on'; Voices.mute(muted);
  if (muted) MUSIC.stop(0.2); else if (mood) MUSIC.play(mood);
});

/* ------------------------------ input ------------------------------ */

const keys = {}, stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, look = { id: null, x: 0, y: 0, moved: 0 }, sides = new Map();
// x2, y2 and a2 belong to the second player, in levels with controls.two
const input = { x: 0, y: 0, lookX: 0, lookY: 0, a: false, b: false, c: false, aHit: false, bHit: false, cHit: false, x2: 0, y2: 0, a2: false, tab: 0 };
const stick2 = { id: null, x: 0, y: 0, ox: 0, oy: 0 };
const held = { a: false, b: false, c: false };
const press = n => { if (!held[n]) input[n + 'Hit'] = true; held[n] = true; };
const AKEYS = ['Space', 'Enter'], BKEYS = ['KeyJ', 'KeyK', 'KeyE', 'ShiftLeft', 'ShiftRight'];
const keyFor = code => {
  const c = level && level.controls.keys;
  if (c) return c.a.includes(code) ? 'a' : c.b.includes(code) ? 'b' : c.c && c.c.includes(code) ? 'c' : null;
  return AKEYS.includes(code) ? 'a' : BKEYS.includes(code) ? 'b' : null;
};
function releaseAll() {
  for (const k in keys) keys[k] = false;
  held.a = held.b = held.c = false; stick2.id = null; stick2.x = stick2.y = 0; $('stick2').style.display = 'none'; stick.id = look.id = null; stick.x = stick.y = 0; sides.clear(); $('stick').style.display = 'none';
  for (const b of ['bA', 'bB', 'bC']) $(b).classList.remove('down');
}
for (const [id, n] of [['bA', 'a'], ['bB', 'b'], ['bC', 'c']]) {
  $(id).addEventListener('pointerdown', e => { e.preventDefault(); $(id).setPointerCapture(e.pointerId); $(id).classList.add('down'); press(n); });
  for (const ev of ['pointerup', 'pointercancel']) $(id).addEventListener(ev, () => { $(id).classList.remove('down'); held[n] = false; });
}
canvas.addEventListener('pointerdown', e => {
  if (G.mode !== 'play') return;
  canvas.setPointerCapture(e.pointerId);
  const c = level.controls;
  if (c.taps === 'sides') { const n = e.clientX < innerWidth / 2 ? 'a' : 'b'; sides.set(e.pointerId, n); press(n); return; }
  if (c.taps === 'a') { press('a'); held.a = false; return; }
  if (c.two && e.clientX > innerWidth / 2 && stick2.id === null) { Object.assign(stick2, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); const s = $('stick2'); s.style.display = 'block'; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstElementChild.style.transform = ''; return; }
  const mouseLook = c.look && e.pointerType === 'mouse';
  if (c.stick && !mouseLook && stick.id === null && (!c.look || e.clientX < innerWidth * 0.48)) {
    Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 });
    const s = $('stick'); s.style.display = 'block'; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstElementChild.style.transform = '';
  } else if (c.look && look.id === null) Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 });
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerId === stick2.id) {
    let dx = e.clientX - stick2.ox, dy = e.clientY - stick2.oy; const k = Math.min(1, 54 / (Math.hypot(dx, dy) || 1));
    dx *= k; dy *= k; stick2.x = dx / 54; stick2.y = -dy / 54; $('stick2').firstElementChild.style.transform = `translate(${dx}px, ${dy}px)`;
  } else if (e.pointerId === stick.id) {
    let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy;
    const k = Math.min(1, 54 / (Math.hypot(dx, dy) || 1));
    dx *= k; dy *= k; stick.x = dx / 54; stick.y = -dy / 54;
    $('stick').firstElementChild.style.transform = `translate(${dx}px, ${dy}px)`;
  } else if (e.pointerId === look.id) {
    const dx = e.clientX - look.x, dy = e.clientY - look.y, k = e.pointerType === 'mouse' ? 0.0045 : 0.0075;
    look.x = e.clientX; look.y = e.clientY; look.moved += Math.abs(dx) + Math.abs(dy);
    input.lookX += dx * k; input.lookY += dy * k;
  }
});
function lift(e) {
  if (sides.has(e.pointerId)) { const n = sides.get(e.pointerId); sides.delete(e.pointerId); if (![...sides.values()].includes(n)) held[n] = false; }
  if (e.pointerId === stick2.id) { stick2.id = null; stick2.x = stick2.y = 0; $('stick2').style.display = 'none'; }
  if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('stick').style.display = 'none'; }
  if (e.pointerId === look.id) { if (e.type === 'pointerup' && e.pointerType === 'mouse' && look.moved < 6) { press(level.controls.click || 'a'); held.a = held.b = false; } look.id = null; }
}
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
addEventListener('blur', releaseAll);
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (/^(Arrow|Space)/.test(e.code) && G.mode !== 'hub') e.preventDefault();
  if (e.repeat || !level) return;
  if (e.code === 'Escape') return back();
  if (G.mode === 'play' && (e.code === 'KeyQ' || e.code === 'KeyE') && level.controls.tabs) input.tab = e.code === 'KeyQ' ? -1 : 1;
  if (G.mode === 'intro' && /Space|Enter/.test(e.code)) { e.preventDefault(); return startPlay(); }
  if (G.mode !== 'play') return;
  keys[e.code] = true;
  const n = keyFor(e.code);
  if (n) press(n);
});
addEventListener('keyup', e => { keys[e.code] = false; const n = level && keyFor(e.code); if (n) held[n] = false; });
function readInput(dt) {
  const k = c => (keys[c] ? 1 : 0), two = level.controls.two, L = level.controls.look || two;
  input.x = clamp(stick.x + k('KeyD') - k('KeyA') + (L ? 0 : k('ArrowRight') - k('ArrowLeft')), -1, 1);
  input.y = clamp(stick.y + k('KeyW') - k('KeyS') + (L ? 0 : k('ArrowUp') - k('ArrowDown')), -1, 1);
  if (two) {
    // Second player: the other half of the screen, the arrow keys, pad two, or pad one's right stick.
    const q = pads[1] || {}, p = pads[0] || {};
    input.x2 = clamp(stick2.x + k('ArrowRight') - k('ArrowLeft') + (q.x || 0) + (q.rx || 0) + (pads[1] ? 0 : p.rx || 0), -1, 1);
    input.y2 = clamp(stick2.y + k('ArrowUp') - k('ArrowDown') + (q.y || 0) - (q.ry || 0) - (pads[1] ? 0 : p.ry || 0), -1, 1);
    input.a2 = Math.hypot(input.x2, input.y2) > 0.25 || !!q.any;
  } else if (L) { input.lookX += (k('ArrowRight') - k('ArrowLeft')) * dt * 2.2; input.lookY += (k('ArrowDown') - k('ArrowUp')) * dt * 1.3; }
  input.a = held.a; input.b = held.b; input.c = held.c;
  const p = pads[0];
  if (p) {
    input.x = clamp(input.x + p.x, -1, 1); input.y = clamp(input.y + p.y, -1, 1);
    if (!two) { input.lookX += p.rx * dt * 3; input.lookY += p.ry * dt * 1.8; }
    for (const n of ['a', 'b', 'c']) { input[n] = input[n] || p[n]; if (p[n] && !p.was[n]) input[n + 'Hit'] = true; }
    if (p.tab && !p.was.tab) input.tab = p.tab;
  }
}

/* ------------------------------ gamepads ------------------------------ */

// Standard layout. A, B and X are a, b and c; the triggers double as gas and brake or the two flippers.
const pads = [null, null];
const DEAD = v => (Math.abs(v) < 0.16 ? 0 : v);
let menuCool = 0;
function readPads(dt) {
  const list = navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected && p.buttons.length > 9) : [];
  for (let i = 0; i < 2; i++) {
    const g = list[i], was = pads[i] || {};
    if (!g) { pads[i] = null; continue; }
    const b = n => !!(g.buttons[n] && g.buttons[n].pressed), sides = level && level.controls.taps === 'sides';
    const q = { x: clamp(DEAD(g.axes[0]) + b(15) - b(14), -1, 1), y: clamp(-DEAD(g.axes[1]) + b(12) - b(13), -1, 1), rx: DEAD(g.axes[2] || 0), ry: DEAD(g.axes[3] || 0), start: b(9), any: b(0) || b(7),
      a: sides ? b(4) || b(6) || b(14) : b(0) || b(7), b: sides ? b(5) || b(7) || b(1) : b(1) || b(6), c: !sides && (b(2) || b(3)), tab: sides ? 0 : b(5) - b(4) };
    q.was = { a: was.a, b: was.b, c: was.c, start: was.start, tab: was.tab, x: was.x || 0, y: was.y || 0 }; pads[i] = q;
  }
  const p = pads[0] || pads[1];
  menuCool -= dt;
  if (!p) return;
  if (p.start && !p.was.start && level) { back(); return; }
  if (G.mode === 'play' && !document.querySelector('.sheet:not(.off)')) return;
  // in menus the stick walks between buttons
  const open = [...document.querySelectorAll('.sheet')].filter(s => !s.classList.contains('off')).pop() || (G.mode === 'hub' ? $('hub') : null);
  if (!open) return;
  const all = [...open.querySelectorAll('button, a')].filter(e => e.offsetParent && !e.disabled), cur = all.indexOf(document.activeElement);
  const d = Math.abs(p.x) > 0.5 ? Math.sign(p.x) : Math.abs(p.y) > 0.5 ? -Math.sign(p.y) : 0;
  if (d && menuCool <= 0) { menuCool = 0.2; (all[(cur + d + all.length) % all.length] || all[0]).focus(); } else if (!d) menuCool = 0;
  if (p.a && !p.was.a) (cur >= 0 ? all[cur] : open.querySelector('.go') || all[0])?.click();
}

/* ------------------------------ effects ------------------------------ */

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), COL = new THREE.Color();
const FX = 420, bitGeo = new THREE.IcosahedronGeometry(1, 0);
let bits, bit, bitAt;
function makeBits(scene) {
  bits = new THREE.InstancedMesh(bitGeo, new THREE.MeshLambertMaterial({ flatShading: true }), FX);
  bits.frustumCulled = false; bits.userData.local = true; bit = Array.from({ length: FX }, () => ({ life: 0 })); bitAt = 0;
  for (let i = 0; i < FX; i++) { bits.setMatrixAt(i, M4.makeScale(0, 0, 0)); bits.setColorAt(i, COL.set('#fff')); }
  scene.add(bits);
}
function stepBits(dt) {
  for (let i = 0; i < FX; i++) {
    const p = bit[i];
    if (p.life <= 0) continue;
    p.life -= dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    const s = Math.max(0, p.life / p.max) * p.size;
    bits.setMatrixAt(i, M4.makeScale(s, s, s).setPosition(p.x, p.y, p.z));
  }
  bits.instanceMatrix.needsUpdate = true;
}
const pops = [];
function stepPops(dt) {
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i];
    p.t += dt;
    if (p.t > p.life) { p.el.remove(); pops.splice(i, 1); continue; }
    V1.set(p.x, p.y + p.t * p.rise, p.z).project(camera);
    p.el.style.opacity = V1.z > 1 ? 0 : Math.min(1, (p.life - p.t) * 5);
    p.el.style.transform = `translate(${(V1.x + 1) / 2 * innerWidth}px, ${(1 - V1.y) / 2 * innerHeight}px) translate(-50%, -50%) rotate(${p.tilt}deg) scale(${Math.min(1, 0.5 + p.t * 7)})`;
  }
}

/* ------------------------------ G ------------------------------ */

// Playing with other phones: the host's effects, scores and sounds are also passed to tap(name, args).
let tap = null;
export function setTap(f) { tap = f; }
// Playing side by side: results go to judge(stars, text, extra, spent) first, which can hold on to them.
let judge = null;
export function setJudge(f) { judge = f; }
let level = null, run = null, sun, skyDome, shakeAmt = 0, slowT = 0, slowK = 1, timers = [], afterRender = null, bannerT = 0;

export const G = {
  THREE, camera, renderer, in: input, mode: 'hub', scene: null, time: 0, zoom: 1, focus: new THREE.Vector3(),

  // Sky, fog and sunlight. Shadows follow G.focus.
  sky(o = {}) {
    const s = G.scene, hor = o.hor || '#fdeccb', top = o.top || '#4fa8dc';
    s.fog = new THREE.Fog(o.fogColor || hor, (o.fog || [60, 220])[0], (o.fog || [60, 220])[1]);
    s.add(new THREE.HemisphereLight(o.hemiTop || '#dcefff', o.hemiBot || '#a89a64', o.hemi === undefined ? 1.75 : o.hemi));
    sun = new THREE.DirectionalLight(o.sunColor || '#ffe6b8', o.sun === undefined ? 2.5 : o.sun);
    sun.off = new THREE.Vector3(...(o.dir || [-22, 34, 24]));
    const r = o.shadow === undefined ? 26 : o.shadow;
    sun.castShadow = r > 0; sun.shadow.mapSize.set(1536, 1536);
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 160 });
    sun.off.setLength(Math.max(45, r * 1.8)); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
    s.add(sun, sun.target);
    const g = new THREE.SphereGeometry(700, 24, 18), p = g.attributes.position, c = [], a = new THREE.Color(hor), b = new THREE.Color(top), d = o.bot ? new THREE.Color(o.bot) : a;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 700; COL.copy(a).lerp(y > 0 ? b : d, Math.pow(Math.abs(y), 0.55)); c.push(COL.r, COL.g, COL.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    skyDome = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    skyDome.renderOrder = -2; skyDome.userData.local = true; s.add(skyDome);
    if (o.stars) {
      const sp = [];
      for (let i = 0; i < o.stars; i++) { V1.set(rand(-1, 1), rand(-0.9, 1), rand(-1, 1)).setLength(650); sp.push(V1.x, V1.y, V1.z); }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
      skyDome.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff', size: 2.6, sizeAttenuation: false, fog: false, depthWrite: false })));
    }
    if (o.clouds) {
      const m = new Mold(), R = seeded(5);
      for (let i = 0; i < 14; i++) { const an = i / 14 * TAU + R(), rr = 210 + R() * 120, y = o.clouds + R() * 60; for (let j = 0; j < 4; j++) m.add(new THREE.IcosahedronGeometry(10 + R() * 10, 2), j % 2 ? '#ffffff' : (o.cloudTint || '#fff6e6'), Math.cos(an) * rr + (j - 1.5) * 14, y + R() * 5, Math.sin(an) * rr, { s: [1.3, 0.55, 1] }); }
      G.clouds = m.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), false, false); skyDome.add(G.clouds);
    }
  },
  // Darken or tint the whole sky (and the fog with it); white is unchanged.
  skyTint(c) { if (!skyDome.fog0) skyDome.fog0 = G.scene.fog.color.clone(); skyDome.material.color.set(c); G.scene.fog.color.copy(skyDome.fog0).multiply(skyDome.material.color); },
  mold: () => new Mold(),
  add(moldOrObj, mat, cast, receive) { const o = moldOrObj.isObject3D ? moldOrObj : moldOrObj.mesh(mat || matWorld, cast, receive); G.scene.add(o); return o; },
  tex(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  },
  sign(text, w, h, bg = '#fffaf0', fg = '#14101a', size = 0.6) {
    const t = G.tex(512, Math.round(512 * h / w), (g, W, H) => {
      g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      const lines = text.split('\n'); let px = H / lines.length * size; g.font = `900 ${px}px system-ui, sans-serif`;
      const widest = Math.max(...lines.map(l => g.measureText(l).width)); if (widest > W * 0.92) { px *= W * 0.92 / widest; g.font = `900 ${px}px system-ui, sans-serif`; }
      lines.forEach((l, i) => g.fillText(l, W / 2, H * (i + 0.53) / lines.length));
    });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }));
  },
  // Instanced mesh with easy setters. geo may be a Mold.
  inst(geo, n, o = {}) {
    const q = geo.geometry ? geo.geometry() : geo, m = new THREE.InstancedMesh(q, o.mat || (q.attributes.color ? matWorld : matPlain), n);
    m.frustumCulled = false; m.castShadow = o.cast !== false; m.receiveShadow = o.receive !== false;
    m.set = (i, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { m.setMatrixAt(i, M4.compose(V1.set(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz)), V2.set(sx, sy, sz))); m.instanceMatrix.needsUpdate = true; };
    m.hide = i => m.set(i, 0, -999, 0, 0, 0, 0, 0);
    m.tint = (i, c) => { m.setColorAt(i, COL.set(c)); m.instanceColor.needsUpdate = true; };
    for (let i = 0; i < n; i++) { m.hide(i); if (o.tint) m.tint(i, '#ffffff'); }
    G.scene.add(m);
    return m;
  },
  burst(x, y, z, n, colors, speed = 4, size = 0.12, grav = 9) {
    for (let i = 0; i < n; i++) {
      const p = bit[bitAt], a = rand(0, TAU), u = rand(0.2, 1);
      Object.assign(p, { x, y, z, vx: Math.cos(a) * speed * u, vz: Math.sin(a) * speed * u, vy: speed * rand(0.1, 1), life: rand(0.45, 1), size: size * rand(0.5, 1.2), grav });
      p.max = p.life; bits.setColorAt(bitAt, COL.set(colors[i % colors.length])); bitAt = (bitAt + 1) % FX;
    }
    bits.instanceColor.needsUpdate = true;
  },
  pop(text, x, y, z, size = 26, color = '#ffffff', life = 0.8, rise = 1.3) {
    if (pops.length > 14) { pops[0].el.remove(); pops.shift(); }
    const el = document.createElement('b'); el.textContent = text; el.style.fontSize = size + 'px'; el.style.color = color;
    $('pops').append(el); pops.push({ el, x, y, z, t: 0, tilt: rand(-9, 9), life, rise });
  },
  banner(text) { const b = $('banner'); b.textContent = text; b.classList.add('on'); bannerT = 1.5; },
  stat(text) { if ($('stat').textContent !== text) $('stat').textContent = text; },
  bar(v, label, color) { const b = $('meter'); b.classList.remove('off'); $('meterFill').style.width = clamp(v, 0, 1) * 100 + '%'; if (color) $('meterFill').style.background = color; if (label && $('meterName').textContent !== label) $('meterName').textContent = label; },
  // an empty label hides the button
  label(n, text) { const b = $('b' + n.toUpperCase()), s = b.firstElementChild; if (s.textContent !== text) { s.textContent = text; b.style.visibility = text ? '' : 'hidden'; } },
  dim(n, on) { $('b' + n.toUpperCase()).classList.toggle('empty', on); },
  flash(color = '#e8322a', o = 0.45) { const f = $('flash'); f.style.background = color; f.animate([{ opacity: o }, { opacity: 0 }], 420); },
  shake(v) { shakeAmt = Math.max(shakeAmt, v); },
  slow(t, k = 0.1) { slowT = t; slowK = k; },
  later(t, fn) { timers.push({ t, fn }); },
  after(fn) { afterRender = fn; },
  // the host telling friends' phones something only the level understands: their run.note(...) gets it
  note(...a) { if (tap) tap('note', a); },
  music, rand, pick,
  // plain: true leaves off everything they have bought
  person(id, plain) { const p = new Person(id, !plain && !referee && Save.look(id)); G.scene.add(p.root); return p; },
  // friends on other phones: what the host's level needs to know about each of them
  pals: [], walkers: [],
  up: NO_POWER, save: Save,
  win(n, text, extra) { if (!judge || !judge(clamp(n, 1, 3), text, extra, false)) finish(clamp(n, 1, 3), text, extra); },
  lose(text, extra) { if (!judge || !judge(0, text, extra, true)) finish(0, text, extra); },
  // ran dry: alone that is the result (0 stars loses), but with friends they can get you back up
  out(n, text, extra) { if (!judge || !judge(n, text, extra, true)) finish(n, text, extra); },
  // side by side with other phones: who else is here, and telling them what changed
  side: null, hush: false, get team() { return G.side ? G.side.team : 1; }, share(...e) { if (G.side) G.side.share(e); },
};
for (const k of ['burst', 'pop', 'banner', 'stat', 'bar', 'flash', 'skyTint', 'music']) { const f = G[k]; G[k] = (...a) => { if (G.hush) return undefined; if (tap) tap(k, a); return f(...a); }; }
addEventListener('resize', resize); resize();
G.resize = resize;

/* ------------------------------ walker ------------------------------ */

// Third-person character on moving, slippery or bouncy blocks.
// Solids: { x, y (top), z, w, h, d } boxes or { x, y (top), z, r, h } cylinders, plus optional
// slick (0-1), bounce (speed), belt [vx, vz], off, touch(walker). Move one with shift(s, x, y, z).
export function shift(s, x, y, z) { s.dx = x - s.x; s.dy = y - s.y; s.dz = z - s.z; s.x = x; s.y = y; s.z = z; }
export class Walker {
  constructor(id, o = {}) {
    this.p = o.person || G.person(id); G.walkers.push(this);
    this.id = id;
    Object.assign(this, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, r: 0.34, speed: 6.4, jump: 9, grav: 24, dist: 6.4, camYaw: 0, pitch: 0.32, solids: [], floor: -1e9, coyote: 0, buf: 0, idle: 9, fall: -0, stun: 0, pose: {}, h: 1.75 * this.p.size }, o);
    this.cx = this.x; this.cy = this.y + this.h; this.cz = this.z;
  }
  place(x, y, z, yaw) { Object.assign(this, { x, y, z, vx: 0, vy: 0, vz: 0, on: null, stun: 0 }); if (yaw !== undefined) this.yaw = this.camYaw = yaw; this.cx = x; this.cy = y + this.h; this.cz = z; }
  update(dt, o = {}) {
    const I = G.in;
    this.camYaw -= I.lookX; this.pitch = clamp(this.pitch + I.lookY * 0.8, this.minPitch === undefined ? -0.1 : this.minPitch, 1.3);
    if (I.lookX || I.lookY) this.idle = 0;
    I.lookX = I.lookY = 0;
    this.stun -= dt;
    let ix = I.x, iy = I.y, mag = Math.hypot(ix, iy);
    if (mag < 0.12 || this.stun > 0 || o.freeze) mag = 0; else { ix /= mag; iy /= mag; mag = Math.min(1, mag); }
    const s = Math.sin(this.camYaw), c = Math.cos(this.camYaw), wx = iy * s - ix * c, wz = iy * c + ix * s;
    const on = this.on, sp = this.speed * (o.speed || 1) * mag;
    const k = this.stun > 0 ? 1.2 : on ? lerp(13, 1.1, on.slick || 0) : this.air || 5;
    this.vx = damp(this.vx, wx * sp, k, dt); this.vz = damp(this.vz, wz * sp, k, dt);
    if (mag) this.yaw += wrap(Math.atan2(wx, wz) - this.yaw) * (1 - Math.exp(-dt * 13));
    // carried along by whatever we stand on
    if (on) { this.x += (on.dx || 0) + (on.belt ? on.belt[0] * dt : 0); this.z += (on.dz || 0) + (on.belt ? on.belt[1] * dt : 0); this.y += on.dy || 0; }
    this.buf = I.aHit && !o.noJump ? 0.14 : this.buf - dt; this.coyote = on ? 0.12 : this.coyote - dt;
    if (this.buf > 0 && this.coyote > 0 && this.stun <= 0) { this.vy = this.jump; if (on) { this.vx += (on.dx || 0) / dt * 0.6; this.vz += (on.dz || 0) / dt * 0.6; } this.on = null; this.coyote = this.buf = 0; this.hop = true; Sfx.jump(); }
    if (this.hop && !I.a && this.vy > 3) { this.vy *= 0.6; this.hop = false; }       // short hop on a quick tap
    const was = this.y, gliding = this.glide && I.a && !this.on && this.vy < 0;
    this.gliding = gliding;
    this.vy -= this.grav * dt; if (gliding) this.vy = Math.max(this.vy, -this.glide);
    this.vy = Math.max(this.vy, -28);
    this.x += this.vx * dt; this.z += this.vz * dt; this.y += this.vy * dt;
    let top = this.floor, hit = null;
    const stick2 = on && this.vy <= 0 ? 0.35 : 0;
    for (const q of this.solids) {
      if (q.off) continue;
      let ox, oz, d;
      if (q.r !== undefined) { ox = this.x - q.x; oz = this.z - q.z; d = Math.hypot(ox, oz) - q.r; if (d > this.r) continue; }
      else { const nx = clamp(this.x, q.x - q.w / 2, q.x + q.w / 2), nz = clamp(this.z, q.z - q.d / 2, q.z + q.d / 2); ox = this.x - nx; oz = this.z - nz; d = Math.hypot(ox, oz); if (d > this.r) continue; }
      if (q.y <= was + 0.38 + Math.max(0, q.dy || 0)) { if (q.y >= top && d < this.r * 0.75 && this.y <= q.y + stick2) { top = q.y; hit = q; } continue; }
      if (q.y - q.h >= was + this.h * 0.95) { if (this.y + this.h > q.y - q.h && this.vy > 0) { this.vy = 0; this.y = q.y - q.h - this.h; } continue; }
      if (q.touch && !this.mate) q.touch(this);
      if (q.ghost) continue;
      if (q.r !== undefined) { const l = Math.hypot(ox, oz) || 1, R = q.r + this.r; this.x = q.x + ox / l * R; this.z = q.z + oz / l * R; }
      else if (d > 1e-5) { this.x += ox / d * (this.r - d); this.z += oz / d * (this.r - d); }
      else { const e = [this.x - q.x + q.w / 2, q.x + q.w / 2 - this.x, this.z - q.z + q.d / 2, q.z + q.d / 2 - this.z], m = Math.min(...e); if (m === e[0]) this.x = q.x - q.w / 2 - this.r; else if (m === e[1]) this.x = q.x + q.w / 2 + this.r; else if (m === e[2]) this.z = q.z - q.d / 2 - this.r; else this.z = q.z + q.d / 2 + this.r; }
    }
    this.on = null;
    if (this.vy <= 0 && top > -1e8 && this.y <= top + stick2) {
      if (!on && this.vy < -9) { G.burst(this.x, top + 0.05, this.z, 6, ['#e6dcc0', '#cbbf9c'], 2.2, 0.1); Sfx.step(); }
      this.y = top; this.vy = 0; this.on = hit || {}; this.hop = false;
      if (this.on.touch && hit && !this.mate) this.on.touch(this);
      if (this.on.bounce) { this.vy = this.on.bounce; this.on = null; Sfx.jump(); }
    }
    this.draw(dt, o);
  }
  draw(dt, o = {}) {
    const v = Math.hypot(this.vx, this.vz);
    this.p.root.position.set(this.x, this.y, this.z); this.p.root.rotation.y = this.yaw;
    if (this.on && v > 2) { this.stepD = (this.stepD || 0) + v * dt; if (this.stepD > 2.1) { this.stepD = 0; Sfx.step(); } }
    this.p.pose(dt, G.time, { speed: v / this.p.size, air: !this.on, vy: this.vy, swing: 0, spikeT: -1, hurt: this.stun, ...this.pose, set: this.gliding ? { ar: -0.2, al: -0.2, arz: -1.5, alz: 1.5, lr: 0.35, ll: 0.15, sr: 0.5, sl: 0.3 } : this.pose.set });
    if (o.noCam) return;
    this.idle += dt;
    if (this.idle > 1 && v > 1.5 && this.auto !== 0) { const off = wrap(Math.atan2(this.vx, this.vz) - this.camYaw); if (Math.abs(off) < 2.4) this.camYaw += off * dt * (this.auto || 0.9); }
    const f = 1 - Math.exp(-dt * 14); let d = this.dist * (innerWidth < innerHeight ? 1.2 : 1);
    this.cx += (this.x - this.cx) * f; this.cz += (this.z - this.cz) * f; this.cy += (this.y + this.h * 0.85 - this.cy) * (1 - Math.exp(-dt * 8));
    if (this.clip) { const k = this.clear(d); this.pull = k < (this.pull || d) ? k : damp(this.pull || d, k, 4, dt); d = Math.min(d, this.pull); }
    camera.position.set(this.cx - Math.sin(this.camYaw) * Math.cos(this.pitch) * d, Math.max(this.cy + Math.sin(this.pitch) * d, this.camFloor === undefined ? -1e9 : this.camFloor), this.cz - Math.cos(this.camYaw) * Math.cos(this.pitch) * d);
    camera.lookAt(this.cx, this.cy + 0.1, this.cz);
    G.focus.set(this.x, this.y, this.z);
  }
  // how far back the camera can go before a tall wall gets in the way
  clear(d) {
    const c = Math.cos(this.pitch), X = -Math.sin(this.camYaw) * c, Y = Math.sin(this.pitch), Z = -Math.cos(this.camYaw) * c; let best = d;
    for (const q of this.solids) {
      if (q.off || q.ghost || q.r !== undefined || q.h < 2.2 || q.y < this.cy) continue; let a = 0, b = best;
      for (const [o, v, lo, hi] of [[this.cx, X, q.x - q.w / 2, q.x + q.w / 2], [this.cy, Y, q.y - q.h, q.y], [this.cz, Z, q.z - q.d / 2, q.z + q.d / 2]]) { if (Math.abs(v) < 1e-6) { if (o < lo || o > hi) b = -1; continue; } const m = (lo - o) / v, n = (hi - o) / v; a = Math.max(a, Math.min(m, n)); b = Math.min(b, Math.max(m, n)); }
      if (b >= a && a > 0) best = a;
    }
    return Math.max(2.2, best - 0.35);
  }
}

/* ------------------------------ flow ------------------------------ */

export function drawFace(cv, id, expr, t) {
  const g = cv.getContext('2d'), k = cv.width / 180;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, cv.width / 2, cv.height * 0.53);
  FACES.draw(g, { id, expr, t, facing: 1 });
}
function clearScene() {
  if (!G.scene) return;
  G.scene.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry) o.geometry.dispose(); const m = o.material; if (m && m.map) m.map.dispose(); });
  for (const p of pops) p.el.remove();
  pops.length = 0; timers = []; afterRender = null; G.scene = null;
}
function newScene() {
  clearScene();
  G.scene = new THREE.Scene(); G.walkers = []; G.time = 0; G.zoom = 1; G.focus.set(0, 0, 0); shakeAmt = slowT = 0; sun = skyDome = null; G.clouds = null;
  camera.up.set(0, 1, 0); camera.near = 0.1; makeBits(G.scene); resize();
}
const show = (id, on) => $(id).classList.toggle('off', !on);
let hub = null, referee = null, home = null, menu = null;
// The menu button, Escape and Start open the pause menu while something is being played. It says true if it took the tap.
export function setMenu(f) { menu = f; }
const back = () => { if (referee || !menu || !menu()) leave(); };
// idle: my menu is up but the game goes on around me. frozen: the host paused it for everybody.
let idle = false, frozen = '', still = false;
// stopped dead: not even the clock moves, so nothing jumps afterwards
export function hold(on) { still = on; }
export function setIdle(on) { idle = on; if (on) releaseAll(); }
export function freeze(who) { frozen = who || ''; releaseAll(); input.aHit = input.bHit = input.cHit = false; $('tip').textContent = frozen ? `${frozen} paused the game` : ''; }
// where leaving goes
export const exitName = () => (level.room ? (level.room === true ? 'Fire station' : level.room === 'Town' ? 'Back to town' : 'Leave the game') : level.town || !home ? 'All levels' : 'Back to town');
// What the buttons say. Called again when a friend joins halfway through.
export function relabel() {
  const L = level; $('quit').textContent = referee ? 'Quit' : 'Menu'; $('introBack').textContent = $('resHub').textContent = home || L.room ? 'Town' : 'Levels';
  // a level played with other phones goes back to their shared lobby, and only the host can start another
  show('resAgain', !L.room || !!L.again); show('resHub', !L.room); $('resNext').textContent = L.room ? 'Continue' : 'Next';
}
export function setHub(h) { hub = h; }
// Where "Levels" and Escape lead: the line-up, unless the level was entered from town.
export function setHome(f) { home = f; }
export function leave() { if (G.mode !== 'menu' && level && level.quit) level.quit(); else if (G.mode === 'menu' && level && level.close) level.close(); else if (referee) { const r = referee; referee = null; $('clock').textContent = ''; r.quit(); } else if (home && !(level && level.town)) home(); else openHub(); }
// A referee times the next level and takes its result instead of the star bank: { time, done({ n, left }), quit() }.
export function setReferee(r) { referee = r; if (!r) $('clock').textContent = ''; }
export function openHub() {
  releaseAll(); idle = still = false; frozen = ''; Voices.stop(); newScene(); bannerT = 0; $('banner').classList.remove('on'); level = null; home = null; judge = null; G.side = null; G.mode = 'hub'; run = hub.build(G);
  for (const e of document.querySelectorAll('.sheet, #hud, #team, #map')) e.classList.add('off');
  show('hub', true); music('campaign-map');
}
// Which buttons are on screen, for somebody whose controls are not the level's own.
export function padKit(c) { $('hud').classList.remove('two'); for (const n of ['a', 'b', 'c']) { show('b' + n.toUpperCase(), !!c[n]); if (c[n]) G.label(n, c[n]); G.dim(n, false); } }
export function openLevel(L) {
  releaseAll(); newScene(); bannerT = 0; idle = still = false; frozen = ''; $('banner').classList.remove('on'); level = L; G.mode = 'intro'; judge = null; G.side = L.side || null; G.hush = false; G.up = referee || L.town ? NO_POWER : Save.power(L.id);
  for (const e of document.querySelectorAll('.sheet, #team, #map')) e.classList.add('off');
  show('hub', false); show('hud', false); show('meter', false); G.stat('');
  // other phones build the same level from the same random numbers and the host's save
  const chance = Math.random; if (L.seed) Math.random = seeded(L.seed); if (L.lend) { Save.borrow(L.lend); G.up = L.town ? NO_POWER : Save.power(L.id); }
  try { run = L.build(G); input.lookX = input.lookY = 0; run.update(0.0001, 0); } finally { Math.random = chance; Save.borrow(null); }
  const c = L.controls;
  $('hud').classList.toggle('two', !!c.two);
  show('bA', !!c.a && !c.taps); show('bB', !!c.b && !c.taps); show('bC', !!c.c && !c.taps); if (c.c) G.label('c', c.c); G.dim('c', false); if (c.a) G.label('a', c.a); if (c.b) G.label('b', c.b); G.dim('a', false); G.dim('b', false);
  $('tip').textContent = ''; $('tip').style.color = ''; $('pad').style.visibility = ''; $('introTitle').textContent = L.title; $('introKind').textContent = L.kind; $('introLine').textContent = L.line; $('introGoal').textContent = L.goal;
  $('introTip').textContent = matchMedia('(hover:hover) and (pointer:fine)').matches ? L.keysTip : L.tip;
  drawFace($('introFace'), L.id, L.expr || 'determined', 1);
  $('hudName').textContent = L.title; relabel();
  Voices.stop(); Voices.cast(L.town ? null : L.id); chatter = 25;
  if (L.town || referee) startPlay(); else { show('intro', true); Voices.say(L.id, L.line.replace(/"/g, '')); }
}
// Puts a sheet over the running level (or a scene built just for it) and stops play until resume().
export function openSheet(id) { releaseAll(); idle = still = false; for (const e of document.querySelectorAll('.sheet')) e.classList.add('off'); show(id, true); G.mode = 'menu'; }
export function resume() { idle = still = false; for (const e of document.querySelectorAll('.sheet')) e.classList.add('off'); input.aHit = input.bHit = input.cHit = false; G.mode = 'play'; }
export function openScene(L) {
  releaseAll(); idle = still = false; frozen = ''; Voices.cast(null); newScene(); bannerT = 0; $('banner').classList.remove('on'); level = L; G.mode = 'menu'; G.up = NO_POWER; judge = null; G.side = null;
  for (const e of document.querySelectorAll('.sheet, #hud, #hub, #team, #map')) e.classList.add('off');
  run = L.build(G); music(L.music || 'campaign-map');
}
export function startPlay() { if (G.mode !== 'intro') return; releaseAll(); input.aHit = input.bHit = input.cHit = false; show('intro', false); show('hud', true); G.mode = 'play'; music(level.music || 'suburb-day'); if (run.start) run.start(); }
function finish(n, text, extra) {
  if (G.mode !== 'play') return;
  G.mode = 'over'; releaseAll(); if (idle) { idle = false; show('pause', false); } if (tap) tap('end', [n, text]);
  if (referee) { const r = referee; referee = null; $('clock').textContent = ''; if (n) Sfx.victory(); else Sfx.defeat(); setTimeout(() => r.done({ n, left: Math.max(0, r.time) }), 1100); return; }
  let pay = 0, more = 0; const paid = level.paid, mine = Voices.who; setTimeout(() => Voices.react(mine, n ? 'win' : 'lose'), 700);
  if (n) { if (!paid) { pay = Save.finish(level.key || level.id, n); more = run.extra ? run.extra() : 0; if (more) Save.give(more); } /* Avalanche also pays for coins */ Sfx.victory(); if (!muted) MUSIC.sting('triumph'); } else { Sfx.defeat(); }
  const done = level;
  setTimeout(() => {
    if (level !== done || G.mode !== 'over') return;
    $('resTitle').textContent = n ? (n === 3 ? 'Perfect!' : 'You did it!') : 'So close!';
    $('resText').textContent = text; $('resPay').textContent = !pay ? '' : more ? `+${pay} star${pay > 1 ? 's' : ''} for the run and +${more} for your coins. You have ${Save.bank} to spend.` : `+${pay} star${pay > 1 ? 's' : ''} to spend. You have ${Save.bank}.`;
    $('resStars').innerHTML = [1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('');
    $('resExtra').replaceChildren(...(extra ? [extra] : []));
    drawFace($('resFace'), done.id, n ? 'smug' : 'hurt', 1);
    show('hud', false); show('result', true);
  }, 1400);
}
$('introGo').addEventListener('click', startPlay);
$('introBack').addEventListener('click', leave);
$('quit').addEventListener('click', back);
$('resAgain').addEventListener('click', () => (level.again ? level.again() : openLevel(level)));
$('resHub').addEventListener('click', leave);
$('resNext').addEventListener('click', () => hub.next(level));
document.addEventListener('visibilitychange', () => { if (document.hidden) { releaseAll(); MUSIC.stop(0.1); } else if (mood && !muted && unlocked) MUSIC.play(mood); });
let unlocked = false;
// iPhones only start sound from a finished tap, sometimes not the first one, and treat it as muted by the ring switch unless told it is a game.
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older phone */ }
const wake = () => { Sfx.unlock(); MUSIC.unlock(); if (!unlocked) { unlocked = true; if (mood && !muted) { MUSIC.stop(0); MUSIC.play(mood); } } };
for (const k of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(k, wake, true);

/* ------------------------------ loop ------------------------------ */

export function tick(raw) {
  let dt = raw;
  if (slowT > 0) { slowT -= raw; dt *= slowK; }
  readPads(raw);
  if (!G.scene) return;
  if (!still && !(frozen && G.mode === 'play')) G.time += dt;
  if (G.mode === 'play' && !frozen) {
    readInput(raw); if (idle) { for (const k of ['x', 'y', 'lookX', 'lookY', 'x2', 'y2', 'tab']) input[k] = 0; for (const k of ['a', 'b', 'c', 'aHit', 'bHit', 'cHit', 'a2']) input[k] = false; }
    for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); }
    if (run && G.mode === 'play') run.update(dt, G.time);
    // not every level has hits or special moves, so now and then they just say something
    if ((chatter -= raw) < 0) { chatter = 30; Voices.grunt('power', 9); }
    if (referee && G.mode === 'play') { referee.time -= raw; $('clock').textContent = Math.max(0, Math.ceil(referee.time)); $('clock').classList.toggle('late', referee.time < 10); if (referee.time <= 0) { G.banner('Time!'); finish(0, ''); } }
    input.tab = 0; input.aHit = input.bHit = input.cHit = false; input.lookX = input.lookY = 0;
  } else if (G.mode === 'hub') run.update(dt, G.time);
  else if (G.mode === 'menu' && run && run.idle) run.idle(dt, G.time);
  else if (G.mode === 'over' && run.over) run.over(dt, G.time);
  else if (G.mode === 'intro' && run.intro) run.intro(dt, G.time);
  stepBits(dt);
  if (shakeAmt > 0) { shakeAmt = Math.max(0, shakeAmt - raw * 1.2); camera.position.x += rand(-1, 1) * shakeAmt * 0.35; camera.position.y += rand(-1, 1) * shakeAmt * 0.35; }
  camera.updateMatrixWorld();
  stepPops(raw);
  if (bannerT > 0 && (bannerT -= raw) <= 0) $('banner').classList.remove('on');
  if (sun) { sun.target.position.set(Math.round(G.focus.x), Math.round(G.focus.y), Math.round(G.focus.z)); sun.position.copy(sun.target.position).add(sun.off); }
  if (skyDome) skyDome.position.copy(camera.position);
}
let last = 0, frames = 0, span = 0, slowN = 0;
function frame(ms) {
  requestAnimationFrame(frame);
  const raw = (ms - last) / 1000;
  last = ms;
  if (!G.scene) return;
  if (raw > 0 && raw < 0.5) {      // ease resolution down when a phone cannot keep up
    span += raw;
    if (++frames === 50) { slowN = span / 50 > 0.025 ? slowN + 1 : 0; frames = span = 0; if (slowN >= 2 && dpr > 1) { dpr = Math.max(1, dpr - 0.35); slowN = 0; resize(); } }
  }
  if (!window.HOLD) tick(clamp(raw, 0.001, 0.04));
  renderer.render(G.scene, camera);
  if (afterRender) { const f = afterRender; afterRender = null; f(canvas); }
}
export function boot() { requestAnimationFrame(frame); }
window.WORLD = { G, tick, openLevel, openHub, startPlay, keys, press, held, stick, get run() { return run; }, get level() { return level; } };
