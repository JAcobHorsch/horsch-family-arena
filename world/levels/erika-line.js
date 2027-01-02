// Erika has to cross an entire festival. Every lane of it is moving, and the porta-potty has its own ideas.
import * as THREE from 'three';
import { Mold, matWorld } from '../art.js';
import { G, clamp, damp, rand, seeded, wrap, TAU } from '../engine.js';

// s checkpoint, g grass, c crowd, h ice-cream trucks, w inner tubes, f parade, t trains, x where the potty was meant to be
const PLAN = 'sgccgcccshhghhhswwwwwsffgffsthgtthhxgcwwchhwwtthhhsgp', C = 1.9, XM = 11.4;
// Draw only the copies near the camera: every G.inst keeps its own list, this hands the nearby ones to a twin.
const lean = (a, b) => { const L = G.scene.children.filter(m => m.isInstancedMesh && m.set && m.geometry.attributes.position.count > 40).map(m => { const d = new THREE.InstancedMesh(m.geometry, m.material, m.count); if (m.instanceColor) d.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.count * 3), 3); Object.assign(d, { frustumCulled: false, castShadow: m.castShadow, receiveShadow: m.receiveShadow, renderOrder: m.renderOrder }); m.visible = false; G.scene.add(d); return [m, d]; });
  G.scene.onBeforeRender = () => { const z = G.camera.position.z; for (const [m, d] of L) { const s = m.instanceMatrix.array, t = d.instanceMatrix.array; let k = 0; for (let i = 0; i < m.count; i++) { const o = i * 16, q = s[o + 14] - z; if (s[o + 13] < -900 || q < a || q > b) continue; for (let j = 0; j < 16; j++) t[k * 16 + j] = s[o + j]; if (m.instanceColor) for (let j = 0; j < 3; j++) d.instanceColor.array[k * 3 + j] = m.instanceColor.array[i * 3 + j]; k++; } d.count = k; d.visible = k > 0; d.instanceMatrix.needsUpdate = true; if (m.instanceColor) d.instanceColor.needsUpdate = true; } }; };
export default {
  id: 'erika', key: 'erika-line', title: 'The Longest Line', kind: 'Crossing game', music: 'title', expr: 'scared',
  line: '"Excuse me. Medical emergency. Kind of."',
  goal: 'Hop across the whole festival to the golden porta-potty before the meter fills.',
  tip: 'Flick your left thumb to hop any way, or tap Hop to go forward. Excuse Me! sends a crowd flying. Ride the inner tubes.',
  keysTip: 'WASD or arrows to hop, Space to hop forward, K to shout Excuse Me! Ride the inner tubes.',
  coop: 'Race to the potty. Paper rolls calm everybody',
  controls: { stick: true, a: 'Hop', b: 'Excuse Me!' },
  build() {
    const U = G.up, R = seeded(41), N = PLAN.length, END = (N - 1) * C, pick = a => a[Math.floor(R() * a.length)];
    G.sky({ top: '#4a5ad0', hor: '#ffc890', hemiTop: '#ffe4d0', hemiBot: '#8a7a9a', fog: [44, 88], shadow: 26, dir: [18, 30, -12], sunColor: '#ffd9a0', clouds: 50, cloudTint: '#ffc2b0' });
    const g = new Mold(), deco = new Mold(), STRIPE = ['#e8524a', '#4a86e8', '#ffd24a', '#4ae8b2', '#e84ad0'];
    g.box(0, -1.6, END / 2, 240, 1, END + 160, '#6aa84e');
    const lanes = [...PLAN].map((k, i) => ({ k, i, z: i * C, v: 0, gap: 1, n: 0, half: 0, off: R() * 60, dir: i % 2 ? 1 : -1, m: [] }));
    const tent = (x, z, c) => { deco.rod(x, 1.5, z, 2.3, 2.3, 3, '#fffaf0').add(new THREE.ConeGeometry(3, 2.4, 9), c, x, 4.2, z).ball(x, 5.5, z, 0.22, '#ffd24a').box(x, 1, z - 2.1, 2.6, 0.5, 0.7, c); for (let j = -1; j < 2; j++) deco.box(x + j * 1.1, 2.5, z - 2.25, 0.55, 0.5, 0.12, j ? '#fff' : c); };
    const tree = (x, z, k) => { deco.rod(x, 0.9 * k, z, 0.16 * k, 0.26 * k, 1.8 * k, '#7a5236'); for (let j = 0; j < 3; j++) deco.add(new THREE.IcosahedronGeometry((1.2 - j * 0.2) * k, 1), ['#3f8a4a', '#57a552', '#6cbb5c'][j], x + Math.sin(j * 2) * 0.5 * k, (2.1 + j * 0.75) * k, z + Math.cos(j * 2) * 0.4 * k); };
    for (const l of lanes) {
      const z = l.z, k = l.k, green = k === 's' || k === 'g' || k === 'x' || k === 'p';
      if (green) { g.box(0, -0.25, z, 240, 0.5, C, k === 'g' ? (l.i % 2 ? '#7cc05c' : '#86ca64') : '#f0d9a0'); for (const s of [-1, 1]) for (let x = 15; x < 46; x += 7 + R() * 5) { if (k !== 'g' || R() < 0.5) tent(s * (x + 1), z, pick(STRIPE)); else tree(s * x, z, 1 + R() * 0.5); } }
      if (k === 's') { for (let j = -6; j < 6; j++) g.box(j * 2 + 1, 0.01, z, 1, 0.03, C * 0.9, j % 2 ? '#fff' : '#ffb84a'); for (const s of [-1, 1]) deco.rod(s * 12.6, 2.6, z, 0.11, 0.11, 5.2, '#fff').ball(s * 12.6, 5.3, z, 0.25, '#ffd24a'); for (let j = 0; j < 17; j++) { const u = j / 16 * 2 - 1; deco.add(new THREE.ConeGeometry(0.34, 0.75, 3), STRIPE[j % 5], u * 12.4, 4.55 + u * u * 0.6, z, { rx: Math.PI, s: [1, 1, 0.15] }); } }
      if (k === 'g' && R() < 0.8) { const x = (Math.floor(R() * 9) - 4) * C; deco.ball(x * 1.9, 0.3, z, 0.5, '#57a552', { s: [1.5, 0.9, 0.8] }); for (let j = 0; j < 5; j++) deco.ball(rand(-11, 11), 0.08, z + rand(-0.7, 0.7), 0.1, pick(STRIPE)); }
      if (k === 'c') { g.box(0, -0.25, z, 240, 0.5, C, '#e2b878'); Object.assign(l, { v: 1.5 + R() * 0.9, gap: 2.15, n: 34, half: 0.5 }); for (let j = 0; j < l.n; j++) l.m.push(R() < 0.62 ? { up: 0, c: pick(['#e8524a', '#4a86e8', '#ffd24a', '#4ae86a', '#e84ad0', '#ffffff', '#ff8a3a']), s: 0.85 + R() * 0.3, ph: R() * 6, hue: pick([0, 1, 2]) } : null); for (let j = 1; j < l.n; j++) if (l.m[j] && l.m[j - 1] && j % 5 === 0) l.m[j] = null; }
      if (k === 'h') { g.box(0, -0.3, z, 240, 0.5, C, '#4a4e60'); if (lanes[l.i - 1].k === 'h') for (let x = -60; x < 60; x += 4) g.box(x, -0.04, z - C / 2, 1.8, 0.03, 0.14, '#fff6d8'); Object.assign(l, { v: 6.5 + R() * 2 + l.i * 0.07, gap: 13 + R() * 4, n: 6, half: 1.75 }); }
      if (k === 'f') { g.box(0, -0.3, z, 240, 0.5, C, '#c86a8a'); for (let x = -40; x < 40; x += 1.3) g.box(x + R(), -0.04, z + R() - 0.5, 0.18, 0.03, 0.18, pick(STRIPE)); Object.assign(l, { v: 2 + R() * 0.8, gap: 10.5, n: 8, half: 3 }); }
      if (k === 'w') { g.box(0, -0.75, z, 240, 0.5, C, '#3fa8d8'); Object.assign(l, { v: 1.3 + R() * 1, gap: 5.1, n: 15, half: 1.15 }); for (let j = 0; j < l.n; j++) l.m.push(j % 4 === 2 ? null : pick(STRIPE)); }
      if (k === 't') { g.box(0, -0.3, z, 240, 0.5, C, '#8a7a6a'); for (let x = -60; x < 60; x += 1.1) g.box(x, -0.04, z, 0.35, 0.06, 1.6, '#6a4a34'); for (const s of [-1, 1]) g.box(0, 0.03, z + s * 0.5, 240, 0.1, 0.1, '#c9ccd8'); Object.assign(l, { half: 24, P: 6.5 + R() * 2 }); }
    }
    G.add(g, matWorld, false); G.add(deco);
    // the far end of the festival
    { const m = new Mold(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; m.add(new THREE.ConeGeometry(7 + R() * 5, 8 + R() * 9, 9), pick(STRIPE), Math.sin(a) * 78, 5, END / 2 + Math.cos(a) * (END / 2 + 42)); } for (let i = 0; i < 40; i++) m.add(new THREE.IcosahedronGeometry(5 + R() * 4, 1), i % 2 ? '#3f8a4a' : '#4f9a52', Math.cos(i) * 110, 2, END / 2 + Math.sin(i) * (END / 2 + 70)); G.add(m, matWorld, false); }
    // every other potty is taken, of course
    { const m = new Mold(); for (let i = -7; i < 8; i++) { const x = i * 2.6 + 1.3, z = END + 4.4 + (i % 2) * 0.3; m.box(x, 1.5, z, 1.9, 3, 1.8, i % 2 ? '#3f7ad0' : '#4a9ae0').box(x, 3.1, z, 2.1, 0.25, 2, '#fff').box(x, 1.4, z - 0.93, 1.3, 2.3, 0.06, '#dff0ff').box(x + 0.35, 1.5, z - 0.98, 0.28, 0.14, 0.05, '#e8322a').rod(x - 0.7, 3.6, z + 0.5, 0.09, 0.09, 1, '#fff'); } for (let i = 0; i < 60; i++) m.ball((R() - 0.5) * 50, 0.12, END + 6.5 + R() * 16, 0.28 + R() * 0.3, pick(STRIPE)); G.add(m); const s = G.sign('OCCUPIED. ALL OF THEM.', 11, 1.5, '#e8322a', '#fff', 0.7); s.position.set(0, 4.6, END + 4.4); s.rotation.y = Math.PI; G.scene.add(s); }
    const wheel = G.add(new Mold().add(new THREE.TorusGeometry(13, 0.35, 6, 40), '#fff').add(new THREE.TorusGeometry(11.6, 0.2, 5, 40), '#ffd24a')); { const m = new Mold(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; m.box(Math.cos(a) * 6.5, Math.sin(a) * 6.5, 0, 13, 0.18, 0.18, '#fff', { rz: a }).ball(Math.cos(a) * 13, Math.sin(a) * 13, 0, 1.35, STRIPE[i % 5]); } wheel.add(m.mesh(matWorld)); wheel.position.set(-19, 15, END + 26); G.add(new Mold().box(-23, 7, END + 26.5, 0.8, 16, 0.8, '#8a94a8', { rz: -0.5 }).box(-15, 7, END + 26.5, 0.8, 16, 0.8, '#8a94a8', { rz: 0.5 })); }

    // movers, all in a handful of instanced meshes; where they are depends only on the clock, so every phone agrees
    const low = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h), list = (k, f) => lanes.filter(l => l.k === k).forEach(f);
    let nc = 0, nh = 0, nf = 0, nw = 0; list('c', l => l.m.forEach(p => { if (p) p.i = nc++; })); list('h', l => { l.at = nh; nh += l.n; }); list('f', l => { l.at = nf; nf += l.n; }); list('w', l => { l.at = nw; nw += l.n; });
    const shirt = G.inst(new Mold().add(new THREE.CapsuleGeometry(0.27, 0.34, 3, 8), '#fff', 0, 0.98, 0).add(new THREE.CapsuleGeometry(0.09, 0.3, 2, 6), '#fff', -0.36, 1, 0, { rz: -0.35 }).add(new THREE.CapsuleGeometry(0.09, 0.3, 2, 6), '#fff', 0.36, 1, 0, { rz: 0.35 }), nc, { tint: 1 });
    const body = G.inst(new Mold().add(low(0.24), '#f0c09a', 0, 1.62, 0).add(low(0.26), '#4a2f22', 0, 1.7, -0.05, { s: [1, 0.85, 1] }).add(low(0.05), '#14101a', -0.09, 1.64, 0.22).add(low(0.05), '#14101a', 0.09, 1.64, 0.22).box(-0.13, 0.3, 0.05, 0.17, 0.62, 0.2, '#3a4a6a').box(0.13, 0.3, -0.05, 0.17, 0.62, 0.2, '#3a4a6a').add(low(0.1), '#f0c09a', -0.42, 0.78, 0.1).add(low(0.1), '#f0c09a', 0.42, 0.78, 0.1).add(new THREE.ConeGeometry(0.12, 0.3, 6), '#ffd24a', 0.45, 1, 0.2), nc, { cast: false });
    list('c', l => l.m.forEach(p => { if (p) shirt.tint(p.i, p.c); }));
    const truck = new Mold().box(-0.25, 1.05, 0, 2.7, 1.5, 1.45, '#fffaf0').box(1.4, 0.8, 0, 0.9, 1, 1.4, '#ff9ac2').box(1.45, 1.35, 0, 0.55, 0.5, 1.3, '#2a3446').box(-0.25, 0.5, 0, 2.75, 0.35, 1.5, '#ff9ac2').box(-0.3, 1.25, -0.74, 1.5, 0.6, 0.06, '#4adbe8').box(-0.3, 1.62, -0.9, 1.7, 0.1, 0.5, '#e8524a').add(new THREE.ConeGeometry(0.34, 0.9, 8), '#e0a860', -0.5, 2.25, 0, { rx: Math.PI }).add(low(0.46, 10, 8), '#ffd0e4', -0.5, 2.85, 0).add(low(0.34, 10, 8), '#fff', -0.5, 3.25, 0).add(low(0.12), '#e8322a', -0.5, 3.62, 0).add(low(0.14), '#fff6c0', 1.88, 0.75, 0.45).add(low(0.14), '#fff6c0', 1.88, 0.75, -0.45); for (const [x, z] of [[-1, 0.7], [-1, -0.7], [1.1, 0.7], [1.1, -0.7]]) truck.add(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 10), '#1c1c22', x, 0.34, z, { rx: Math.PI / 2 }); const TI = G.inst(truck, nh);
    const tube = G.inst(new Mold().add(new THREE.TorusGeometry(0.82, 0.36, 6, 14), '#fff', 0, -0.2, 0, { rx: Math.PI / 2 }).add(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 14), '#d8d8e8', 0, -0.2, 0), nw, { tint: 1 }); list('w', l => l.m.forEach((c, j) => { if (c) tube.tint(l.at + j, c); }));
    const fl = (m, c) => { m.box(0, 0.5, 0, 6, 0.8, 1.55, c); for (let i = -5; i < 6; i++) m.add(low(0.2, 6, 5), i % 2 ? '#fff' : '#ffd24a', i * 0.55, 0.92, -0.72); return m; };
    const FL = [fl(new Mold(), '#4a86e8').add(low(1.2), '#ffd24a', 0, 2.1, 0, { s: [1.3, 0.9, 0.8] }).add(low(0.75), '#ffd24a', 1.1, 3.4, 0).cone(2, 3.35, 0, 0.3, 0.8, '#ff8a2a', { rz: -1.57 }).add(low(0.13), '#14101a', 1.5, 3.65, -0.5).add(low(0.13), '#14101a', 1.5, 3.65, 0.5),
      fl(new Mold(), '#8a4ae8').rod(0, 1.5, 0, 1.3, 1.3, 1.2, '#ffc2dc', { s: [1.5, 1, 0.6] }).rod(0, 2.5, 0, 0.9, 0.9, 1, '#fff', { s: [1.5, 1, 0.6] }).rod(0, 3.3, 0, 0.5, 0.5, 0.8, '#ffc2dc', { s: [1.5, 1, 0.8] }).cone(0, 4.1, 0, 0.14, 0.6, '#ffd24a'),
      fl(new Mold(), '#37b34a').add(new THREE.TorusGeometry(1.1, 0.5, 8, 18), '#e0a860', 0, 2.1, 0).add(new THREE.TorusGeometry(1.1, 0.44, 8, 18), '#ff7ab0', 0, 2.15, -0.16).box(0, 3.4, -0.4, 0.3, 0.1, 0.5, '#4adbe8')].map(m => G.inst(m, nf));
    const mkTrain = () => { const m = new Mold(); for (let i = 0; i < 6; i++) { const x = i * 8 - 20, c = i === 5 ? '#e8322a' : STRIPE[i]; m.box(x, 1.3, 0, 7.4, 1.9, 1.5, c).box(x, 1.75, 0, 7, 0.6, 1.56, '#2a3446').box(x, 2.35, 0, 7.2, 0.22, 1.3, '#fff').box(x + 4, 0.7, 0, 0.8, 0.25, 0.3, '#3a3a44'); for (const w of [-2.4, 2.4]) m.rod(x + w, 0.38, 0, 0.38, 0.38, 1.5, '#1c1c22', { rx: Math.PI / 2 }); } m.add(low(0.5), '#fff6c0', 23.6, 1.1, 0).cone(24, 0.5, 0, 0.7, 1.2, '#ffd24a', { rz: -1.57 }); return G.add(m); };
    const lampM = []; list('t', l => { l.o = mkTrain(); const post = new Mold(); for (const s of [-1, 1]) post.rod(s * 9, 1.1, l.z - 0.9, 0.08, 0.08, 2.2, '#fff').box(s * 9, 1.9, l.z - 0.9, 1.5, 0.28, 0.08, '#fff', { rz: 0.5 }).box(s * 9, 1.9, l.z - 0.9, 1.5, 0.28, 0.08, '#e8322a', { rz: -0.5 }); G.add(post); l.lamp = new THREE.MeshBasicMaterial({ color: '#5a2020' }); lampM.push(l.lamp); for (const s of [-1, 1]) { const b = new THREE.Mesh(low(0.3, 10, 8), l.lamp); b.position.set(s * 9, 2.6, l.z - 0.9); G.scene.add(b); } });
    const xOf = (l, j, t) => { const W = l.n * l.gap, u = (((j * l.gap + l.off + l.dir * l.v * t) % W) + W) % W; return u - W / 2; };
    const trainX = (l, t) => l.dir * ((((t + l.off) % l.P) - 2.4) * 46 - 60), warn = (l, t) => { const p = (t + l.off) % l.P; return p > 0.9 && p < 4.1; };
    // what is at x in lane l at time t: -1 nothing, otherwise an index
    const at = (l, x, t, pad = 0.34) => { if (l.k === 't') return Math.abs(trainX(l, t) - x) < l.half + pad ? 0 : -1; for (let j = 0; j < l.n; j++) { if ((l.k === 'c' || l.k === 'w') && !l.m[j]) continue; if (l.k === 'c' && l.m[j].up > 0) continue; if (Math.abs(xOf(l, j, t) - x) < l.half + pad) return j; } return -1; };

    const rolls = []; { const rr = seeded(9); lanes.forEach(l => { if ('gs'.includes(l.k) && l.i > 2 && l.i < N - 3) rolls.push({ x: (Math.floor(rr() * 7) - 3) * C, z: l.z, on: true }); else if (l.k === 'h' && rr() < 0.4) rolls.push({ x: (Math.floor(rr() * 7) - 3) * C, z: l.z, on: true }); }); }
    const RI = G.inst(new Mold().rod(0, 0, 0, 0.36, 0.36, 0.55, '#fff').rod(0, 0, 0, 0.15, 0.15, 0.57, '#b08a5a').box(0.34, -0.3, 0.1, 0.03, 0.6, 0.5, '#fff'), rolls.length);
    // the golden potty, which has legs
    const gd = '#ffd24a', pot = new THREE.Group(), potL = [-1, 1].map(s => { const o = new THREE.Group(); o.position.set(s * 0.5, 0.9, 0); o.add(new Mold().rod(0, -0.45, 0, 0.1, 0.1, 0.9, '#f0c09a').add(low(0.2), '#e8524a', 0, -0.85, 0.12, { s: [1, 0.7, 1.6] }).mesh(matWorld)); pot.add(o); return o; }), box = G.mold().box(0, 1.7, 0, 1.7, 3, 1.6, gd).box(0, 3.3, 0, 1.9, 0.25, 1.8, '#e8a820').box(0, 1.6, -0.83, 1.2, 2.4, 0.08, '#fff0b0').add(low(0.09), '#14101a', 0.4, 1.6, -0.9).add(low(0.17), '#fff', -0.28, 2.45, -0.88).add(low(0.17), '#fff', 0.28, 2.45, -0.88).add(low(0.08), '#14101a', -0.28, 2.43, -1.02).add(low(0.08), '#14101a', 0.28, 2.43, -1.02).mesh(matWorld); pot.add(box); const X = lanes.find(l => l.k === 'x').z; pot.position.set(0, 0, X + 0.2); G.scene.add(pot); const sg = G.sign('NO LINE!', 3.4, 0.9, '#e8322a', '#fff', 0.7); sg.position.set(0, 4.2, 0); sg.rotation.y = Math.PI; pot.add(sg); let run = 0;

    const E = G.person(this.id), e = { x: 0, z: 0, y: 0, yaw: 0, t: 1, fx: 0, fz: 0, tx: 0, tz: 0, flat: 0, stun: 0, wait: 0, held: false }; let last = 0, urge = 0, cool = 0, falls = 0, time = 0, shout = 0, camX = 0, camZ = 0, done = 0;
    const HOP = 0.17, lane = z => lanes[clamp(Math.round(z / C), 0, N - 1)];
    const look = (q, dt, t, x, y, z, yaw, air, flat, yell, f) => { q.root.position.set(x, y, z); q.root.rotation.y = yaw; q.root.scale.set(flat ? 1.5 : 1, flat ? 0.12 : 1, flat ? 1.5 : 1); q.pose(dt, t, { speed: 0, air, vy: 1, spikeT: -1, set: yell ? { ar: -2.7, al: -2.7, arz: -0.5, alz: 0.5, hx: -0.4 } : air ? undefined : { lr: 0.14, ll: -0.14, arz: 0.25, alz: -0.25, ar: -0.4, al: -0.4, fr: -0.9, fl: -0.9, tx: 0.2 + Math.sin(t * 9) * 0.03, tz: Math.sin(t * 7) * 0.05, hipY: 0.79 + Math.abs(Math.sin(t * 7)) * 0.03 } }); };
    const jump = (dx, dz) => { if (e.t < 1 || e.stun > 0 || e.flat > 0) return; const nx = clamp(e.x + dx * C, -XM, XM), nz = clamp(e.z + dz * C, 0, END); if (lane(nz).k !== 'w') Object.assign(e, { tx: Math.round(nx / C) * C }); else e.tx = nx; Object.assign(e, { fx: e.x, fz: e.z, tz: nz, t: 0, yaw: dz < 0 ? Math.PI : dx ? dx * 1.57 : 0 }); Sfx.jump(); };
    const splat = (text, flat) => { if (e.flat > 0) return; falls++; urge += 0.02; e.flat = 1.05; e.wet = !flat; e.t = 1; Sfx.hurt(); Sfx.heavy(); G.shake(0.5); G.flash(flat ? '#e8322a' : '#4adbe8'); G.pop(text, e.x, 2.6, e.z, 36, '#ff9a8a', 1.1); if (!flat) G.burst(e.x, 0, e.z, 30, ['#fff', '#9fe4ff', '#3fa8d8'], 7, 0.25); };
    const yell = (x, z, far) => { for (const l of lanes) if (l.k === 'c' && Math.abs(l.z - z - 1.6) < 6.2) l.m.forEach((p, j) => { if (!p) return; const d = Math.abs(xOf(l, j, G.time) - x); if (d < 4.6 + U.r * 0.25) p.up = 1.9 + d * 0.05; }); if (!far) { G.share('x', x, z); } for (let i = 0; i < 18; i++) G.burst(x + Math.sin(i / 18 * TAU) * 2, 1.2, z + Math.cos(i / 18 * TAU) * 2, 1, ['#fff', '#ffd24a'], 4, 0.2, 2); G.pop('EXCUSE ME!', x, 3, z, 44, '#ffd24a', 1); Sfx.screech(); };
    const take = (i, far) => { const q = rolls[i]; q.on = false; RI.hide(i); urge = Math.max(0, urge - 0.035); if (far) return; G.share('r', i); Sfx.coin(); G.pop('Phew', q.x, 2, q.z, 26, '#9fffc0'); };
    lean(-6, 46);
    return {
      side: {
        body: E.root, race: 45, angle: [3], flat: [4, 5, 6], me: () => [e.x, e.y, e.z, e.yaw, e.t < 1, e.flat > 0, shout > 0],
        show(m, a, dt, t) { look(m.q, dt, t, a[0], a[1], a[2], a[3], !!a[4], !!a[5], !!a[6]); },
        on([k, a, b]) { if (k === 'x') yell(a, b, true); else if (k === 'r' && rolls[a] && rolls[a].on) take(a, true); },
        rise(a, fresh) { urge = Math.min(urge, 0.55); for (const l of lanes) if ('sx'.includes(l.k) && l.z <= a[2] + 0.5) last = Math.max(last, l.z); Object.assign(e, { x: 0, z: last, t: 1, flat: 0, stun: 0, y: 0 }); E.root.scale.set(1, 1, 1); },
      },
      state: { e, lanes, at, warn, rolls, C, END, lane, XM, get urge() { return urge; }, get cool() { return cool; }, get falls() { return falls; } },
      over(dt, t) { wheel.rotation.z = t * 0.15; for (const s of potL) s.rotation.x = 0; },
      update(dt, t) {
        const I = G.in; time += dt; cool -= dt; shout -= dt; e.stun -= dt; e.wait -= dt; urge += dt * 0.0048 * (1 - U.a * 0.04); wheel.rotation.z = t * 0.15;
        // hopping
        const ax = Math.abs(I.x), ay = Math.abs(I.y), big = Math.max(ax, ay) > 0.5; if (!big) { e.held = false; e.wait = 0; }
        if (e.t >= 1 && !done) { if (I.aHit) jump(0, 1); else if (big && e.wait <= 0) { if (ay >= ax) jump(0, Math.sign(I.y)); else jump(-Math.sign(I.x), 0); e.wait = e.held ? HOP + 0.03 : 0.34; e.held = true; } }
        if (I.bHit && cool <= 0 && e.flat <= 0) { cool = 5 * (1 - U.s * 0.06); shout = 0.55; yell(e.x, e.z); } G.dim('b', cool > 0);
        let L = lane(e.z);
        if (e.t < 1) { e.t = Math.min(1, e.t + dt / HOP); const k = e.t; e.x = e.fx + (e.tx - e.fx) * k; e.z = e.fz + (e.tz - e.fz) * k; e.y = Math.sin(k * Math.PI) * 0.85; L = lane(e.z); if (k === 1) { e.y = 0; Sfx.step(); G.burst(e.x, 0.05, e.z, 3, ['#e6dcc0', '#fff'], 1.6, 0.09); if ('sx'.includes(L.k) && L.z > last) { last = L.z; Sfx.buy(); if (L.k === 's') G.banner('Checkpoint'); urge = Math.max(0, urge - 0.03); if (L.k === 'x') { run = 0.01; G.banner('It has LEGS?!'); Sfx.screech(); } } } }
        if (e.flat > 0) { e.flat -= dt; if (e.wet) e.y = -3; if (e.flat <= 0) { Object.assign(e, { x: 0, z: last, t: 1, y: 0, yaw: 0 }); camX = 0; } }
        else if (L.k === 'w') { const j = e.t >= 0.999 ? at(L, e.x, t, 0.12) : 0; if (e.t >= 1) { if (j < 0) splat('Splash!', false); else { e.x += L.dir * L.v * dt + clamp(xOf(L, j, t) - e.x, -1, 1) * dt * 1.6; e.y = -0.02 + Math.sin(t * 3 + j) * 0.05; if (Math.abs(e.x) > XM + 2.5) splat('Swept away!', false); } } }
        else if ('chft'.includes(L.k)) { const j = at(L, e.x, t, L.k === 'c' ? 0.22 : 0.3); if (j >= 0) { if (L.k === 'c') { if (e.stun <= 0) { urge += 0.008; G.pop(['Hey!', 'Back of the line!', 'Rude!', 'No cutting!'][(j + L.i) % 4], e.x, 2.7, e.z, 26, '#ffb09a'); Sfx.hit(); G.shake(0.2); } const back = Math.max(0, L.i - 1) * C; Object.assign(e, { fx: e.x, fz: e.z, tx: e.x, tz: back, t: 0.2, yaw: 0, stun: 0.3 }); } else splat(L.k === 'h' ? ['Sprinkled!', 'Soft served!', 'Scooped!'][falls % 3] : L.k === 't' ? 'CHOO!' : 'Paraded!', true); } }
        rolls.forEach((q, i) => { if (q.on) { RI.set(i, q.x, 0.75 + Math.sin(t * 3 + i) * 0.12, q.z, 0.3, t * 2 + i, 0.3); if (Math.hypot(q.x - e.x, q.z - e.z) < 1) take(i); } });
        // the festival
        const a0 = Math.max(0, L.i - 7), a1 = Math.min(N, L.i + 26);
        for (let i = a0; i < a1; i++) {
          const l = lanes[i], ry = l.dir > 0 ? 0 : Math.PI;
          if (l.k === 'c') l.m.forEach((p, j) => { if (!p) return; const x = xOf(l, j, t); let y = Math.abs(Math.sin(t * 6 + p.ph)) * 0.1, rz = Math.sin(t * 6 + p.ph) * 0.09; if (p.up > 0) { p.up -= dt; const k = clamp(1 - p.up / 1.9, 0, 1); y = Math.sin(Math.PI * k) * 4.4; rz = k * TAU; } shirt.set(p.i, x, y, l.z, 0, l.dir * 1.57, rz, p.s); body.set(p.i, x, y, l.z, 0, l.dir * 1.57, rz, p.s); });
          else if (l.k === 'h') for (let j = 0; j < l.n; j++) TI.set(l.at + j, xOf(l, j, t), Math.abs(Math.sin(t * 11 + j)) * 0.05, l.z, 0, ry, 0);
          else if (l.k === 'f') for (let j = 0; j < l.n; j++) FL[(j + i) % 3].set(l.at + j, xOf(l, j, t), 0, l.z, 0, ry, Math.sin(t * 2 + j) * 0.02);
          else if (l.k === 'w') for (let j = 0; j < l.n; j++) { if (l.m[j]) tube.set(l.at + j, xOf(l, j, t), Math.sin(t * 3 + j) * 0.05 - 0.05, l.z, 0, t * 0.4 + j, 0); }
          else if (l.k === 't') { const w = warn(l, t), x = trainX(l, t); l.o.position.set(x, 0, l.z); l.o.rotation.y = ry; l.o.visible = Math.abs(x) < 95; l.lamp.color.set(w && Math.sin(t * 16) > 0 ? '#ff3a2a' : '#5a2020'); if (w && !l.w && Math.abs(l.i - L.i) < 9) Sfx.buy(); l.w = w; if (Math.abs(x) < 24 && Math.abs(l.i - L.i) < 7) G.shake(0.09); }
        }
        // away it runs
        if (run > 0) { run += dt; if (run > 0.9) pot.position.z = Math.min(END + 1.2, pot.position.z + dt * 15); const go = run > 0.5 && pot.position.z < END + 1.1, k = go ? Math.sin(t * 24) : 0; box.position.y = go ? 0.45 + Math.abs(k) * 0.25 : damp(box.position.y, 0, 8, dt); potL[0].rotation.x = k; potL[1].rotation.x = -k; potL[0].visible = potL[1].visible = run < 30 && box.position.y > 0.1; box.rotation.z = k * 0.06; } else { potL[0].visible = potL[1].visible = false; box.rotation.z = Math.sin(t * 2) * 0.02; }
        if (done) { done += dt; E.root.visible = done < 0.5; } look(E, dt, t, e.x, e.y, e.z, e.yaw = done ? wrap(Math.atan2(-e.x, 1)) : e.yaw, e.t < 1, e.flat > 0 && !e.wet, shout > 0);
        const tall = innerWidth < innerHeight; camX = damp(camX, e.x * (tall ? 1 : 0.7), 5, dt); camZ = damp(camZ, e.z, 6, dt); G.camera.position.set(camX, tall ? 13.2 : 10.2, camZ - (tall ? 8.8 : 8.2)); G.camera.lookAt(camX, 0, camZ + (tall ? 5.4 : 4.6)); G.focus.set(camX, 0, camZ + 6);
        G.bar(urge, urge > 0.7 ? 'URGENT' : 'Bladder', urge > 0.7 ? '#ff5a3c' : urge > 0.45 ? '#ffb84a' : '#ffe14a'); G.stat(`${Math.max(0, N - 1 - L.i)} lanes to go`);
        if (L.k === 'p' && e.t >= 1 && !done) { done = 0.01; e.fx = e.x; Object.assign(e, { tx: 0, tz: END, t: 0.1 }); Sfx.door(); G.burst(0, 2.5, END + 1, 60, ['#ffd24a', '#fff', '#fff0b0'], 9, 0.22); G.win(urge < 0.45 ? 3 : urge < 0.75 ? 2 : 1, `Front of the line in ${Math.round(time)} seconds at ${Math.round(urge * 100)}% bladder${falls ? `, flattened ${falls} time${falls > 1 ? 's' : ''}` : ' without a scratch'}.`); }
        else if (urge >= 1 && !done) { done = 0.01; G.banner('Too late'); G.lose(`${N - 1 - L.i} lanes short. Nobody saw anything. Grab the paper rolls and keep hopping.`); }
      },
    };
  },
};
