// Erika. Hard mode. The bathroom is at the far end of everything.
import * as THREE from 'three';
import { Mold, matWorld } from '../art.js';
import { G, Walker, shift, rand, damp, TAU } from '../engine.js';
import { walk } from '../side.js';

export default {
  id: 'erika', title: 'Hard Mode', kind: 'Obstacle course emergency', music: 'dusk-comedy', expr: 'scared',
  line: '"I should not have had the gas station sushi."',
  goal: 'Reach the golden porta-potty before the Urgency meter fills.',
  tip: 'When the screen says GURGLE, stop and hold Clench until it passes. Running through it is a mistake.',
  keysTip: 'WASD to move, drag to look, Space to jump. When you see GURGLE, hold K to clench.',
  controls: { stick: true, look: true, a: 'Jump', b: 'Clench' },
  build() {
    const U = G.up;
    G.sky({ top: '#7ab8f0', hor: '#ffe4f0', bot: '#9ad8f0', fog: [45, 150], clouds: -30, cloudTint: '#dff4ff', shadow: 22 });
    const E = new Walker(this.id, { speed: 5.3 * (1 + U.r * 0.025), jump: 8.6, dist: 7.2, pitch: 0.42, auto: 0.7 });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 1, 1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#7fd0ee' })); water.position.y = -9; G.scene.add(water);
    const sud = new Mold(); for (let i = 0; i < 260; i++) sud.ball(rand(-45, 45), -9, rand(-20, 190), rand(0.6, 2.6), i % 3 ? '#ffffff' : '#e8f6ff', { s: [1, 0.6, 1] }); G.add(sud, matWorld, false);
    const ducks = [0, 1, 2, 3, 4, 5].map(i => { const d = G.add(new Mold().ball(0, 0.6, 0, 1.5, '#ffd24a', { s: [1, 0.7, 1.3] }).ball(0, 2, 0.9, 0.95, '#ffd24a').cone(0, 1.9, 2, 0.4, 0.8, '#ff8a2a', { rx: Math.PI / 2 }).ball(-0.4, 2.3, 1.6, 0.14, '#14101a').ball(0.4, 2.3, 1.6, 0.14, '#14101a')); d.position.set(i % 2 ? 16 : -17, -8.6, 12 + i * 27); return d; });
    const P = ['#9fd8ff', '#ffc2dc', '#fff0a8', '#c4f0c0', '#d8c8ff'];
    const tile = (x, y, z, w, d, c, o = {}) => { const s = { x, y, z, w, d, h: o.h || 0.8, ...o }, m = new Mold().box(0, -s.h / 2, 0, w, s.h, d, c); if (!o.plain) { m.box(0, 0.005, 0, w * 0.97, 0.02, d * 0.97, '#ffffff'); for (let a = -w / 2 + 0.5; a < w / 2; a += 1) for (let b = -d / 2 + 0.5; b < d / 2; b += 1) m.box(a, 0.012, b, 0.92, 0.02, 0.92, (Math.round(a + b + 40) % 2) ? c : '#ffffff'); } s.m = m.mesh(matWorld); s.m.position.set(x, y, z); G.scene.add(s.m); E.solids.push(s); return s; };
    const checks = [], check = (z, name) => { const m = new Mold(); for (const s of [-1, 1]) m.rod(s * 2.8, 3.3, 0, 0.12, 0.12, 6.6, '#fff'); m.box(0, 6.7, 0, 6, 0.8, 0.2, '#4a86e8'); const o = G.add(m); o.position.set(0, 0, z); const s = G.sign(name, 5.6, 0.7, '#4a86e8', '#fff', 0.8); s.position.set(0, 6.7, z - 0.12); s.rotation.y = Math.PI; G.scene.add(s); checks.push(z); };
    const knock = (fx, fz, text) => { if (E.stun > 0) return; E.stun = 0.75; E.vx = fx; E.vz = fz; E.vy = 5; E.on = null; urge += 0.02; Sfx.heavy(); G.shake(0.35); G.pop(text, E.x, E.y + 2, E.z, 32); };
    let rolls; const tickers = [];
    tile(0, 0, 0, 7, 9, P[0]);
    // 1: sweeping mop handles
    for (let i = 0; i < 2; i++) { const cz = 9.5 + i * 9; const c = { x: 0, y: 0, z: cz, r: 4, h: 0.8 }; E.solids.push(c); const o = G.add(new Mold().add(new THREE.CylinderGeometry(4, 4, 0.8, 32), P[1 + i], 0, -0.4, 0).rod(0, 0.3, 0, 0.16, 0.3, 0.6, '#8a94a8')); o.position.set(0, 0, cz); const bar = new THREE.Group(); bar.add(new Mold().rod(0, 0, 0, 0.13, 0.13, 7.8, '#e8a04a', { rz: Math.PI / 2 }).ball(3.8, 0, 0, 0.42, '#fff').ball(-3.8, 0, 0, 0.42, '#fff').mesh(matWorld)); bar.position.set(0, 0.55, cz); G.scene.add(bar); tickers.push((dt, t) => { const a = t * (i ? -1.55 : 1.25); bar.rotation.y = a; const dx = E.x, dz = E.z - cz, d = Math.hypot(dx, dz); if (d < 4.3 && d > 0.6 && E.y < 0.5 && E.y > -0.6) { const off = Math.abs(dx * Math.sin(a) + dz * Math.cos(a)); if (off < 0.42) { const s = i ? -1 : 1; knock(dz / d * 7 * s, -dx / d * 7 * s, 'Mopped!'); } } }); }
    tile(0, 0, 25.5, 7, 5, P[3]); check(25, 'Made it this far');
    // 2: wet floor with swinging mops
    const wet = tile(0, 0, 37, 5, 18, '#8fe0f8', { slick: 0.94 }); { const g = new Mold(); for (let i = 0; i < 9; i++) g.ball(rand(-2, 2), 0.01, 29 + i * 1.9, rand(0.5, 1), '#d8f8ff', { s: [1, 0.03, 1.2] }); G.add(g, matWorld, false); const s = G.sign('WET\nFLOOR', 1, 1.2, '#ffd24a', '#14101a', 0.7); s.position.set(-2.9, 0.9, 27.6); s.rotation.y = Math.PI; G.scene.add(s); }
    const swing = (cz, ph, sp, span, hh = 5) => { const piv = new THREE.Group(); piv.position.set(0, hh, cz); piv.add(new Mold().rod(0, -hh / 2 + 0.3, 0, 0.1, 0.1, hh - 0.5, '#c98d48').rod(0, -hh + 0.75, 0, 0.28, 0.75, 0.9, '#e8524a').rod(0, -hh + 0.28, 0, 0.77, 0.77, 0.13, '#b03a36').mesh(matWorld)); G.scene.add(piv); const fr = new Mold(); for (const s of [-1, 1]) fr.rod(s * 4.6, hh / 2 - 1, cz, 0.12, 0.12, hh + 2, '#8a94a8'); fr.rod(0, hh, cz, 0.1, 0.1, 9.3, '#8a94a8', { rz: Math.PI / 2 }); G.add(fr); tickers.push((dt, t) => { const a = Math.sin(t * sp + ph) * span; piv.rotation.z = a; const x = Math.sin(a) * (hh - 0.6), y = hh - Math.cos(a) * (hh - 0.6); if (Math.hypot(E.x - x, E.z - cz) < 0.98 && Math.abs(E.y + 0.6 - y) < 1.4) knock(Math.cos(t * sp + ph) * 8, -2, 'Plunged!'); }); };
    swing(33, 0, 1.9, 0.75); swing(38, 1.4, 2.1, 0.75); swing(43, 2.8, 2.3, 0.75);
    tile(0, 0, 49, 7, 5, P[4]); check(48.5, 'Why is this so long');
    // 3: crumbling tiles
    for (let i = 0; i < 6; i++) for (let j = -1; j <= 1; j++) { if ((i * 2 + j + 3) % 4 === 0) continue; const s = tile(j * 2.3, 0, 53.6 + i * 2.5, 2, 2, P[(i + j + 5) % 5], { h: 0.35, plain: true }); s.t = 0; tickers.push(dt => { if (E.on === s && !s.t) { s.t = 0.01; Sfx.creak(); } if (s.t) { s.t += dt; s.m.position.x = s.x + (s.t < 0.75 ? rand(-0.05, 0.05) : 0); if (s.t > 0.75) { s.off = true; s.m.position.y -= dt * 11; } if (s.t > 4) { s.t = 0; s.off = false; s.m.position.set(s.x, 0, s.z); } } }); }
    tile(0, 0, 71, 7, 5, P[0]); check(70.5, 'Do not stop');
    // 4: uphill treadmill with runaway toilet rolls
    { const s = tile(0, 0, 82.5, 6, 18, '#5a6480', { belt: [0, -2.3], plain: true }); const st = []; for (let i = 0; i < 12; i++) { const m = new Mold().box(0, 0, 0, 5.6, 0.03, 0.35, '#8a96b8').mesh(matWorld, false); G.scene.add(m); st.push(m); } tickers.push((dt, t) => st.forEach((m, i) => m.position.set(0, 0.02, 73.6 + (((i * 1.5 - t * 2.3) % 18) + 18) % 18)));
      rolls = [0, 1, 2].map(i => { const m = new Mold().add(new THREE.CylinderGeometry(0.75, 0.75, 1.6, 20), '#fff', 0, 0, 0, { rz: Math.PI / 2 }).add(new THREE.CylinderGeometry(0.28, 0.28, 1.64, 14), '#b08a5a', 0, 0, 0, { rz: Math.PI / 2 }).box(0, 0.5, -0.56, 1.5, 0.9, 0.03, '#f4f4fa').mesh(matWorld); G.scene.add(m); return { m, z: 91 + i * 7, x: [-1.9, 1.7, 0][i] }; });
      tickers.push(dt => rolls.forEach((r, i) => { r.z -= dt * 5.4; r.m.rotation.x -= dt * 7; if (r.z < 73) { r.z += 21; r.x = [-2, 0, 2][Math.floor(rand(0, 3))]; } r.m.position.set(r.x, 0.75, r.z); r.m.visible = r.z < 92; if (r.m.visible && Math.abs(E.x - r.x) < 1.1 && Math.abs(E.z - r.z) < 0.9 && E.y < 1.15) knock((E.x - r.x) * 3, -8, 'Two-ply!'); })); }
    tile(0, 0, 94.5, 7, 6, P[2]); check(93.5, 'Almost? No.');
    // 5: pick a door
    for (let k = 0; k < 2; k++) { const dz = 101 + k * 8, good = Math.floor(Math.random() * 3); tile(0, 0, dz, 9, 7, P[(k + 1) % 5]); for (let j = -1; j <= 1; j++) { const d = { x: j * 3, y: 3, z: dz + 1, w: 2.6, h: 3, d: 0.25 }, m = G.add(new Mold().box(0, 1.5, 0, 2.6, 3, 0.2, ['#e8524a', '#4a86e8', '#ffd24a'][j + 1]).box(0, 1.5, -0.12, 2, 2.4, 0.06, '#fff').box(0, 1.9, -0.17, 0.5, 0.9, 0.03, '#4a86e8').ball(0, 2.5, -0.17, 0.26, '#4a86e8', { s: [1, 1, 0.1] }).ball(0.95, 1.4, -0.18, 0.1, '#14101a')); m.position.set(d.x, 0, d.z); d.touch = () => { if (d.off || E.stun > 0) return; if (j + 1 === good) { d.off = true; Sfx.door(); G.pop('OPEN!', d.x, 2.6, d.z, 34, '#4ae86a'); G.burst(d.x, 1.5, d.z, 16, ['#fff', '#ffd24a'], 6, 0.2); m.rotation.x = 1.45; m.position.y = 0.1; } else { G.pop('OCCUPIED!', d.x, 2.6, d.z, 32, '#ff5a3c'); knock(0, -6, 'Sorry!'); } }; E.solids.push(d); } for (const s of [-1, 1]) { G.add(new Mold().box(s * 1.5, 1.6, dz + 1, 0.4, 3.2, 0.4, '#8a94a8')); E.solids.push({ x: s * 1.5, y: 3.2, z: dz + 1, w: 0.4, h: 3.2, d: 0.4 }); } }
    check(112.5, 'PLEASE'); tile(0, 0, 114.5, 6, 4.4, P[3]);
    // 6: moving soap dishes, then a beam with hammers
    for (let i = 0; i < 4; i++) { const s = tile(0, 0, 119 + i * 3.7, 2.5, 2.3, P[i], { h: 0.5, plain: true }); tickers.push((dt, t) => { shift(s, Math.sin(t * 1.15 + i * 1.7) * 2.5, 0, s.z); s.m.position.x = s.x; }); }
    tile(0, 0, 141, 1.9, 17, '#fff0a8'); check(133.6, 'So close'); swing(137, 0.5, 2, 0.85); swing(141.5, 2.2, 2.3, 0.85); swing(146, 4, 2.6, 0.85);
    // the throne
    tile(0, 0, 155, 9, 11, '#ffe9a0'); const T = new Mold(), gd = '#ffd24a'; T.box(0, 0.15, 0, 3.2, 0.3, 3.2, '#e8a820').box(0, 2.1, 1.2, 2.6, 3.8, 0.2, gd).box(-1.2, 2.1, 0, 0.2, 3.8, 2.5, gd).box(1.2, 2.1, 0, 0.2, 3.8, 2.5, gd).box(0, 4.15, 0, 3, 0.3, 3, '#e8a820').ball(0, 4.3, 0, 1.2, gd, { s: [1, 0.4, 1] }).box(1.9, 2.1, -1.35, 1.3, 3.5, 0.14, '#fff0b0', { ry: -0.5 }).box(0, 0.75, 0.5, 1.2, 0.9, 1.1, '#fff').rod(0, 1.22, 0.4, 0.5, 0.5, 0.08, '#e8e4f0'); const th = G.add(T); th.position.set(0, 0, 157); const rays = new THREE.Group(); for (let i = 0; i < 10; i++) { const r = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 16).translate(0, 9, 0), new THREE.MeshBasicMaterial({ color: '#fff2b0', transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })); r.rotation.z = i / 10 * TAU; rays.add(r); } rays.position.set(0, 2.4, 159.5); G.scene.add(rays);
    E.place(0, 0, -2, 0);
    let urge = 0, last = 0, gur = 7, warn = 0, falls = 0, time = 0;
    return {
      side: {
        ...walk(E, { extra: () => G.in.b && !!E.on, pose: a => (a[7] ? { lr: -0.25, ll: -0.25, sr: 0.5, sl: 0.5, hipY: 0.75, ar: -0.5, al: -0.5, arz: 0.5, alz: -0.5, fr: -1, fl: -1, tx: 0.35 } : undefined) }), race: 45, on() {},
        rise(a, fresh) { urge = Math.min(urge, 0.55); warn = 0; gur = 7; if (fresh) for (const c of checks) if (a[2] > c) last = c; E.pose = {}; E.place(0, 0.5, last || -2, 0); },
      },
      state: { E, get urge() { return urge; }, get warn() { return warn; }, checks, rolls, calm(n) { urge = Math.max(0, urge - n); } },
      update(dt, t) {
        time += dt; for (const f of tickers) f(dt, t); rays.rotation.z = t * 0.2; ducks.forEach((d, i) => { d.position.y = -8.6 + Math.sin(t * 1.3 + i) * 0.35; d.rotation.y = Math.sin(t * 0.3 + i) + (i % 2 ? -1.5 : 1.5); });
        const cl = G.in.b && E.on, v = Math.hypot(E.vx, E.vz);
        urge += dt * 0.003 * (1 - U.a * 0.1); gur -= dt;
        if (gur <= 0 && warn <= 0 && E.stun <= 0) { warn = 2.3; gur = rand(9, 14) * (1 + U.s * 0.07); G.banner('GURGLE'); Sfx.fart(); G.flash('#8a6a2a', 0.35); }
        if (warn > 0) { warn -= dt; if (warn < 1.7) { if (cl) urge = Math.max(0, urge - dt * (0.02 + U.w * 0.006)); else urge += dt * (0.035 + v * 0.012) * (1 - U.a * 0.06); } G.shake(0.04); if (warn <= 0) G.pop(cl ? 'Nice clench' : 'Oh no', E.x, E.y + 2, E.z, 28, cl ? '#4ae86a' : '#ff5a3c'); }
        E.pose = { set: cl ? { lr: -0.25, ll: -0.25, sr: 0.5, sl: 0.5, hipY: 0.75, ar: -0.5, al: -0.5, arz: 0.5, alz: -0.5, fr: -1, fl: -1, tx: 0.35, tz: Math.sin(t * 30) * 0.03 } : E.stun > 0 ? { ar: -2.6, al: -2.6, arz: -0.8, alz: 0.8, lr: -0.8, ll: 0.6, tx: -0.5 } : undefined };
        E.update(dt, { freeze: cl });
        for (const c of checks) if (E.z > c - 0.5 && E.on && c > last) { last = c; urge = Math.max(0, urge - 0.1); Sfx.buy(); G.banner('Checkpoint'); }
        if (E.y < -8) { falls++; urge += 0.03; Sfx.denied(); G.burst(E.x, -8, E.z, 20, ['#fff', '#bfeaff'], 8, 0.4); E.place(0, 0.3, last || -2, 0); G.banner('Splash!'); }
        G.bar(urge, warn > 0 ? 'HOLD CLENCH!' : 'Urgency', urge > 0.7 || warn > 0 ? '#ff5a3c' : '#e8a04a'); G.stat(`${Math.max(0, Math.round(155 - E.z))} m to go`);
        if (E.z > 155.3 && Math.abs(E.x) < 1.6) { E.p.root.visible = false; Sfx.door(); G.burst(0, 2, 156, 50, ['#ffd24a', '#fff'], 8, 0.2); G.win(urge < 0.5 ? 3 : urge < 0.78 ? 2 : 1, `Made it in ${Math.round(time)} seconds at ${Math.round(urge * 100)}% urgency${falls ? `, after ${falls} swim${falls > 1 ? 's' : ''}` : ''}. Please knock.`); }
        else if (urge >= 1) { E.pose = { set: { tx: 0.7, hx: 0.5, ar: -1.5, al: -1.5, fr: -2, fl: -2 } }; G.banner('Too late'); G.lose(`${Math.round(155 - E.z)} meters short. Nobody saw anything. Clench the moment you see GURGLE.`); }
      },
    };
  },
};
