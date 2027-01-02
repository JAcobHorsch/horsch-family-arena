// Addi skis down one long, unbroken mountain. Nothing to fall into and no way to lose: get down, and grab every coin.
import * as THREE from 'three';
import { Mold, matFacet } from '../art.js';
import { G, clamp, damp, lerp, rand, seeded, TAU } from '../engine.js';

const END = 2200, TOP = -80, LAST = END + 170, STAR = 75;
const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
// 0 to 1 to 0 between a and b, with soft ends
const zone = (s, a, b, soft = 40) => ease((s - a) / soft) * ease((b - s) / soft);
// how steep each part is; adding it up gives the height, so the hill never has a step in it
const H = (() => { const h = [0]; for (let s = TOP; s < LAST + 40; s++) { const k = -0.27 - 0.17 * zone(s, 1080, 1340, 60) + 0.21 * zone(s, 830, 1030, 50) + Math.cos(s * 0.021) * 0.06 + 0.25 * ease((s - END + 10) / 70); h.push(h[h.length - 1] + Math.min(0.02, k)); } return h; })();
const base = s => { const u = clamp(s - TOP, 0, H.length - 2), i = Math.floor(u); return lerp(H[i], H[i + 1], u - i); };
const cx = s => Math.sin(s * 0.0058) * 46 + Math.sin(s * 0.0143 + 1) * 15 - Math.sin(1) * 15;
const half = s => 21 + Math.sin(s * 0.0091 + 2) * 6 - 8 * zone(s, 1370, 1560) + 6 * zone(s, 830, 1030);
// snow kickers: [s, x, how wide, how high]. They rise gently and roll over, and you can always ski round them.
const KICK = [[150, 0, 6, 2.4], [285, -9, 5, 2.6], [440, 7, 5, 2.4], [590, 0, 7, 3], [735, -13, 5, 2.6], [735, 13, 5, 2.6], [1120, 0, 8, 3.4], [1235, 8, 6, 3.4], [1235, -10, 6, 3.4], [1330, 0, 9, 4.2], [1600, -7, 5, 2.8], [1700, 8, 5, 2.8], [1800, 0, 8, 3.2], [1930, -8, 6, 3], [1990, 9, 6, 3], [2090, 0, 11, 4.4]];
const kick = (x, s) => { let h = 0; for (const [k, kx, w, t] of KICK) { const d = s - k; if (d < -18 || d > 10) continue; const a = Math.abs(x - kx); if (a > w + 3) continue; h = Math.max(h, t * (d < 0 ? Math.pow((d + 18) / 18, 1.9) : 1 - ease(d / 10)) * ease((w + 3 - a) / 3)); } return h; };
const LAKE = s => zone(s, 850, 1020, 25);
const ground = (x, s) => {
  const a = Math.abs(x), w = half(s), flat = 1 - LAKE(s), out = Math.max(0, a - w);
  return base(s) + kick(x, s) + flat * (a * a * 0.0045 + (Math.sin(x * 0.19 + s * 0.05) * 0.55 + Math.sin(x * 0.1 - s * 0.033) * 0.8)) + Math.pow(out, 1.45) * 0.42 + 7.5 * zone(s, 630, 830, 60) * Math.exp(-x * x / 42);
};

export default {
  id: 'addi', title: 'Avalanche', kind: 'Downhill coin run', music: 'boss',
  line: '"The cold never bothered me. The avalanche, a little."',
  goal: `Ski to the ice castle and grab all the coins you can. Every ${STAR} coins is an extra star to spend on upgrades.`,
  tip: 'Steer with your left thumb: push up to go faster, pull down to slow down. Blizzard pulls in coins.',
  keysTip: 'A and D to steer, W faster, S slower, Space to jump, K for a coin blizzard.',
  controls: { stick: true, a: 'Jump', b: 'Blizzard' },
  build() {
    const U = G.up, R = seeded(17);
    G.sky({ top: '#3a78d8', hor: '#ffe0e4', hemiTop: '#e8f4ff', hemiBot: '#a8b8e8', fog: [90, 300], clouds: 60, shadow: 26, dir: [-20, 30, 6] });
    // the snow: one continuous surface, cut into stretches only so the far ones can be skipped
    const XS = [-120, -90, -68, -54, -45, -38, -33, -29, -25.5, -22, -19, -16, -13.5, -11, -8.8, -6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6, 8.8, 11, 13.5, 16, 19, 22, 25.5, 29, 33, 38, 45, 54, 68, 90, 120], N = XS.length, cA = new THREE.Color(), cB = new THREE.Color(), snowMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const P = (x, s) => { const a = Math.abs(x), far = Math.max(0, a - 44); return ground(Math.sign(x) * Math.min(a, 44), s) + far * 0.5 + (a > 34 ? Math.sin(s * 0.13 + x) * 1.2 * Math.min(1, (a - 34) / 10) : 0); };
    for (let c = TOP; c < LAST; c += 100) {
      const pos = [], col = [], nor = [], idx = []; let row = 0;
      for (let s = c; s <= c + 100; s += 2, row++) for (let i = 0; i < N; i++) {
        const x = XS[i], y = P(x, s), gx = (P(x + 0.6, s) - P(x - 0.6, s)) / 1.2, gs = (P(x, s + 0.6) - P(x, s - 0.6)) / 1.2, t = (cx(s + 0.6) - cx(s - 0.6)) / 1.2, nz = -(gs - gx * t), l = Math.hypot(gx, 1, nz);
        pos.push(cx(s) + x, y, s); nor.push(-gx / l, 1 / l, nz / l); const k = kick(x, s);
        cA.set('#f6faff'); cA.lerp(cB.set('#cfe0fa'), clamp(0.35 + gx * 0.5 + Math.sin(s * 0.11 + x * 0.3) * 0.18, 0, 1)); if (k > 0.15) cA.lerp(cB.set('#8fd4ff'), Math.min(0.75, k * 0.4)); const L = LAKE(s) * (Math.abs(x) < half(s) ? 1 : 0); if (L) cA.lerp(cB.set((Math.floor(s / 7) + i) % 3 ? '#8fd8f8' : '#a8e6ff'), L * 0.9); col.push(cA.r, cA.g, cA.b);
        if (row && i < N - 1) { const a = (row - 1) * N + i, b = row * N + i; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, snowMat); m.receiveShadow = true; G.scene.add(m);
    }

    // things to ski round. Hitting one only slows you down.
    const hits = [], clear = (x, s, r) => !KICK.some(k => s > k[0] - 30 && s < k[0] + 42 && Math.abs(x - k[1]) < k[2] + r) && Math.abs(x - line(s)) > r + 2;
    // the easy way down: a winding line that is always open, and where most of the coins are
    const line = s => Math.sin(s * 0.017) * 9 * (1 - 0.5 * zone(s, 1370, 1560)) + 13 * zone(s, 640, 820, 50);
    const tree = (m, x, s, k) => { const y = P(x, s) - 0.4, X = cx(s) + x; m.rod(X, y + 0.9 * k, s, 0.22 * k, 0.32 * k, 1.9 * k, '#6a4a3a'); for (let j = 0; j < 3; j++) m.add(new THREE.ConeGeometry((1.7 - j * 0.42) * k, 1.9 * k, 7), j === 1 ? '#eef6ff' : '#2f7a68', X, y + (2.2 + j * 1.15) * k, s); };
    const man = (m, x, s) => { const y = ground(x, s), X = cx(s) + x; m.ball(X, y + 0.6, s, 0.75, '#fff').ball(X, y + 1.6, s, 0.52, '#fff').ball(X, y + 2.3, s, 0.37, '#fff').cone(X, y + 2.3, s - 0.5, 0.09, 0.5, '#ff8a2a', { rx: -1.57 }).rod(X, y + 2.72, s, 0.25, 0.25, 0.4, '#14101a').rod(X, y + 2.55, s, 0.42, 0.42, 0.06, '#14101a').box(X, y + 1.98, s, 0.8, 0.14, 0.8, '#e8524a'); hits.push({ x, s, soft: true }); };
    for (let c = TOP; c < LAST; c += 100) {
      const m = new Mold();
      for (let s = c; s < c + 100; s += 6) {
        const w = half(s), cave = zone(s, 1375, 1555, 5) > 0, town = s > 1590 && s < 1860, wood = s > 320 && s < 620;
        if (!cave) for (const q of [-1, 1]) { if (!town) tree(m, q * (w + 5 + R() * 9), s + R() * 3, 1 + R() * 0.9); if (R() < 0.7) tree(m, q * (w + 17 + R() * 16), s + R() * 4, 1.4 + R() * 1.3); }
        if (s < 50 || s > END - 60 || cave || LAKE(s) > 0) continue;
        if (wood && R() < 0.75) { const x = (R() - 0.5) * 2 * (w - 2); if (clear(x, s, 2.6)) { tree(m, x, s, 1 + R() * 0.5); hits.push({ x, s, tree: true }); } }
        else if (R() < 0.3) { const x = (R() - 0.5) * 2 * (w - 3); if (!clear(x, s, 2)) continue; if (R() < 0.6) man(m, x, s); else { const y = ground(x, s), X = cx(s) + x; m.add(new THREE.DodecahedronGeometry(1.1, 0), '#7a86a8', X, y + 0.4, s).add(new THREE.DodecahedronGeometry(0.95, 0), '#fff', X, y + 0.9, s, { s: [1, 0.5, 1] }); hits.push({ x, s }); } }
      }
      G.add(m, matFacet);
    }
    // the top hut, the village, the ice tunnel and the castle
    const hut = (m, x, s, c, k = 1) => { const X = cx(s) + x, y = P(x, s) - 1.5; m.box(X, y + 3 * k, s, 7 * k, 6 * k, 7 * k, c); for (const q of [-1, 1]) { m.box(X + q * 2.2 * k, y + 7.3 * k, s, 6.3 * k, 0.5, 8.6 * k, '#6a4230', { rz: -q * 0.72 }).box(X + q * 2.2 * k, y + 7.75 * k, s, 6.3 * k, 0.55, 8.7 * k, '#fff', { rz: -q * 0.72 }).box(X + q * 1.8 * k, y + 3.6 * k, s - 3.55 * k, 1.5 * k, 1.5 * k, 0.12, '#ffdf7a'); } m.box(X - Math.sign(x) * 3.55 * k, y + 3.6 * k, s, 0.12, 1.6 * k, 2.4 * k, '#ffdf7a').box(X + 1.8 * k, y + 8.6 * k, s + 1.5, 0.9, 3, 0.9, '#8a5a4a'); };
    { const m = new Mold(); hut(m, -17, -6, '#b8764a'); hut(m, 18, 2, '#8a5a4a', 0.8); const C = ['#c9764a', '#e8a04a', '#a85a4a', '#4a8aa8', '#8a6ab8']; for (let i = 0; i < 10; i++) for (const q of [-1, 1]) { const s = 1605 + i * 26 + (q > 0 ? 9 : 0); hut(m, q * (half(s) + 9 + (i % 3)), s, C[(i * 2 + (q > 0 ? 1 : 0)) % 5], 0.9 + (i % 3) * 0.15); } G.add(m); }
    { const m = new Mold(), C = ['#ffd24a', '#ff6ab0', '#5ae0ff', '#9aff8a']; for (let s = 1610; s < 1860; s += 50) { const w = half(s) + 4, y = base(s) + 11; for (let i = 0; i <= 14; i++) { const u = i / 14 * 2 - 1; m.ball(cx(s) + u * w, y - (1 - u * u) * 3, s, 0.24, C[i % 4]); } for (const q of [-1, 1]) m.rod(cx(s) + q * w, y - 5, s, 0.15, 0.2, 12, '#5a3a2a'); } G.add(m); }
    { const ice = new Mold(), I = ['#8ad8ff', '#b8ecff', '#6ab8f0']; for (let s = 1385; s <= 1550; s += 5.5) { const w = half(s) + 7, k = Math.round(s / 5.5); for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI, X = cx(s) + Math.cos(a) * w, Y = base(s) + Math.sin(a) * 15; ice.add(new THREE.DodecahedronGeometry(3.3, 0), I[(i + k) % 3], X, Y, s, { ry: i + k, s: [1.15, 1, 1.1] }); } if (k % 2) for (const u of [-0.5, 0.1, 0.55]) ice.cone(cx(s) + u * w, base(s) + 15 * Math.sqrt(1 - u * u) - 3.6, s, 0.7, 4, '#d8f6ff', { rx: Math.PI }); } G.add(ice, matFacet); const gl = new Mold(); for (let s = 1392; s < 1550; s += 13) for (const q of [-1, 1]) for (let j = 0; j < 3; j++) { const x = q * (half(s) + 1 + j), z = s + j * 1.3; gl.add(new THREE.OctahedronGeometry(0.8), ['#ff8ae8', '#8affea', '#ffe88a'][(j + Math.round(s)) % 3], cx(z) + x, P(x, z) + 0.9, z, { s: [0.6, 2 - j * 0.4, 0.6], rz: q * -0.25 }); } const q = gl.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })); G.scene.add(q); }
    { const m = new Mold(), s = END + 118, X = cx(s), Y = base(s) - 2, Z = s, ic = ['#a8e4ff', '#d8f4ff', '#7ac8f4']; m.box(X, Y + 8, Z, 30, 18, 10, ic[0]).box(X, Y + 5.5, Z - 5.2, 7, 11, 0.5, '#3a6ac8'); for (const [x, z, r, h] of [[-16, -2, 4, 27], [16, -2, 4, 27], [-8, 4, 3, 36], [8, 4, 3, 36], [0, 6, 4, 48]]) m.rod(X + x, Y + h / 2, Z + z, r, r * 1.1, h, ic[1]).cone(X + x, Y + h + 5, Z + z, r * 1.4, 10, ic[2]); for (let i = 0; i < 10; i++) m.box(X - 13.5 + i * 3, Y + 17.7, Z - 4.6, 1.5, 1.6, 1, ic[1]); G.add(m, matFacet); }
    { const m = new Mold(), w = half(END) + 2; for (const q of [-1, 1]) m.rod(cx(END) + q * w, base(END) + 6, END, 0.4, 0.45, 15, '#e84ad0'); G.add(m); const f = G.sign('FINISH', w * 2, 3.6, '#3a6ac8', '#fff', 0.8); f.position.set(cx(END), base(END) + 12, END); f.rotation.y = Math.PI; G.scene.add(f); }
    // slalom flags down the last stretch, and a crowd of penguins at the bottom
    { const m = new Mold(); for (let s = 1890, i = 0; s < END - 20; s += 26, i++) for (const q of [-4, 4]) { const x = line(s) + q; m.rod(cx(s) + x, ground(x, s) + 1.2, s, 0.06, 0.06, 2.6, '#14101a').box(cx(s) + x + 0.5, ground(x, s) + 2.1, s, 1, 0.7, 0.05, i % 2 ? '#e8524a' : '#4a7ae8'); } G.add(m); }
    const pen = new Mold().ball(0, 0.62, 0, 0.5, '#20242e', { s: [0.9, 1.2, 0.85] }).ball(0, 0.56, -0.16, 0.4, '#fff', { s: [0.8, 1.15, 0.8] }).ball(0, 1.3, 0, 0.32, '#20242e').cone(0, 1.26, -0.36, 0.1, 0.26, '#ff9a2a', { rx: -1.57 }).box(-0.16, 0.05, -0.16, 0.24, 0.08, 0.36, '#ff9a2a').box(0.16, 0.05, -0.16, 0.24, 0.08, 0.36, '#ff9a2a'), fans = Array.from({ length: 54 }, (_, i) => { const q = i % 2 ? 1 : -1, s = END + 8 + Math.floor(i / 6) * 9 + R() * 3, x = q * (half(s) - 3 + (i % 3) * 3.2 + R()); return [cx(s) + x, P(x, s), s, q * 1.3, R() * 6]; }), crowd = G.inst(pen, fans.length);
    fans.forEach((q, i) => crowd.set(i, q[0], q[1], q[2], 0, q[3], 0));

    // coins: most along the easy line, more up on the walls, over every kicker and round the lake; gems are worth ten
    const gems = [], coin = (x, s, up = 0.95, v = 1) => gems.push({ x, s, y: ground(x, s) + up, v, on: true });
    for (let s = 45; s < END - 10; s += 8) { if (KICK.some(k => s > k[0] - 20 && s < k[0] + 26) || LAKE(s) > 0.5) continue; coin(line(s), s); }
    for (const [k, x, , t] of KICK) { for (let i = 0; i < 6; i++) { const s = k + 1 + i * 4.2, u = (i + 0.5) / 6; coin(x, s, 0, 1); const q = gems[gems.length - 1]; q.y = Math.max(ground(x, s) + 1, lerp(ground(x, k), ground(x, k + 26), u) + 1.2 + Math.sin(u * Math.PI) * t * 0.35); } coin(x, k - 12); coin(x, k - 7); if (t >= 3) { coin(x, k + 14, 4.6 + (t - 3), 10); } }
    for (const [s0, q] of [[220, 1], [500, -1], [1050, 1], [1160, -1], [1470, 1], [1480, -1], [1750, -1], [1880, 1], [2030, -1]]) for (let i = 0; i < 9; i++) { const u = i / 8, s = s0 + i * 5, x = q * (half(s) - 2 + Math.sin(u * Math.PI) * 5); coin(x, s, 1, i === 4 ? 10 : 1); }
    for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, s = 895 + r * 72 + Math.cos(a) * 24; coin(Math.sin(a) * (r ? 9 : 14), s); } coin(0, 895, 1.2, 10); coin(0, 967, 1.2, 10);
    for (let i = 0; i < 7; i++) coin(0, 690 + i * 9, 1, i === 3 ? 10 : 1);
    const total = gems.reduce((n, q) => n + q.v, 0), gold = new THREE.MeshLambertMaterial({ color: '#ffc72a', emissive: '#a86a00' }), cg = new THREE.CylinderGeometry(0.62, 0.62, 0.16, 14); cg.rotateX(Math.PI / 2);
    const cm = G.inst(cg, 90, { mat: gold, cast: false }), dm = G.inst(new THREE.OctahedronGeometry(0.85), 12, { mat: new THREE.MeshLambertMaterial({ color: '#5ae0ff', emissive: '#2a80c0' }), cast: false });
    // golden penguins: catch up with one for a bag of fifteen
    const KEV = [[250, 8], [760, -12], [1260, 4], [1640, -6], [1900, 8]].map(([s, x]) => ({ s0: s, s, x, x0: x, on: true, go: false })), km = G.inst(new Mold().ball(0, 0.4, 0, 0.5, '#ffc72a', { s: [0.85, 0.7, 1.4] }).ball(0, 0.62, 0.75, 0.32, '#ffb01a').cone(0, 0.6, 1.1, 0.1, 0.28, '#ff7a1a', { rx: 1.57 }).ball(0, 0.95, -0.3, 0.42, '#8a5a2a').rod(0, 1.32, -0.3, 0.14, 0.2, 0.2, '#6a3a1a'), KEV.length);
    // the avalanche: all noise and no teeth
    const AV = 80, av = G.inst(new THREE.IcosahedronGeometry(1, 1), AV, { mat: new THREE.MeshLambertMaterial({ color: '#f4f8ff', flatShading: true }), cast: false }), avp = Array.from({ length: AV }, (_, i) => ({ x: i < 26 ? (i % 2 ? 1 : -1) * rand(17, 27) : rand(-26, 26), d: i < 26 ? rand(-6, 46) : rand(-26, -11), r: i < 26 ? rand(0.9, 2.2) : rand(2.5, 6), h: rand(0, 7), sp: rand(2, 5) }));
    const mkSki = () => G.add(new Mold().box(-0.17, 0.04, 0.1, 0.13, 0.05, 1.5, '#e84ad0').box(0.17, 0.04, 0.1, 0.13, 0.05, 1.5, '#e84ad0').box(-0.17, 0.12, 0.86, 0.13, 0.05, 0.25, '#e84ad0', { rx: -0.7 }).box(0.17, 0.12, 0.86, 0.13, 0.05, 0.25, '#e84ad0', { rx: -0.7 })), A = G.person(this.id), ski = mkSki();
    const glide = (A, ski, dt, t, X, y, s, yaw, vx, mode, tuck, pit) => {
      A.root.position.set(X, y + 0.05, s); A.root.rotation.set(0, yaw, 0); A.root.rotateZ(vx * 0.02); A.pose(dt, t, { speed: 0, spikeT: -1, set: mode === 2 ? { ar: -2.7, al: -2.7, arz: -0.4, alz: 0.4 } : mode === 1 ? { ar: 0, al: 0, arz: -1.7, alz: 1.7, lr: -0.9, ll: -0.9, sr: 1.1, sl: 1.1 } : { lr: -0.75, ll: -0.75, sr: 1.15, sl: 1.15, hipY: tuck ? 0.55 : 0.68, tx: tuck ? 0.9 : 0.45, hx: tuck ? -0.7 : -0.3, ar: tuck ? 0.7 : -0.5, al: tuck ? 0.7 : -0.5, arz: -0.4, alz: 0.4 } }); ski.position.copy(A.root.position); ski.rotation.set(pit, A.root.rotation.y, 0, 'YXZ');
    };
    let yawNow = 0, modeNow = 0, tuckNow = false, got = 0, stun = 0, spin = 0, tricks = 0, time = 0, camY = ground(0, 0), look = 0, storm = 0, rest = 0, combo = 0, comboT = 0, slide = -1, done = 0, next = 1, cheer = 0, air0 = 0;
    const a = { x: 0, s: 0, y: ground(0, 0), vy: 0, vx: 0, v: 12, air: 0 };
    const earn = (n, far) => { got += n; while (got >= next * STAR) { next++; if (!G.hush && !far) Sfx.buy(); G.pop('+1 star!', cx(a.s) + a.x, a.y + 3.4, a.s + 3, 40, '#ffd24a'); } };
    const take = (i, far) => { const q = gems[i]; if (!q || !q.on) return; q.on = false; if (!far) { G.share('g', i); combo++; comboT = 1.2; Sfx.coin(); if (q.v > 1) { G.pop('+10', cx(q.s) + q.x, q.y + 1.5, q.s, 34, '#8aeaff'); Sfx.special(); } if (combo % 25 === 0) G.pop(`${combo} in a row!`, cx(a.s) + a.x, a.y + 3, a.s + 4, 30, '#fff'); G.burst(cx(q.s) + q.x, q.y, q.s, 4, ['#ffe88a', '#fff'], 4, 0.14); } earn(q.v, far); };
    const catchKev = (i, far) => { const k = KEV[i]; if (!k || !k.on) return; k.on = false; km.hide(i); if (!far) { G.share('k', i); Sfx.special(); G.pop('Golden Kevin! +15', cx(k.s) + k.x, ground(k.x, k.s) + 2.5, k.s, 36, '#ffd24a'); G.burst(cx(k.s) + k.x, ground(k.x, k.s) + 1, k.s, 30, ['#ffd24a', '#fff'], 8, 0.25); } earn(15, far); };
    let shown = 90;
    const ride = (dt, t, I) => {
      const gy = ground(a.x, a.s), lake = LAKE(a.s), air = a.air > 0, tuck = Math.max(0, I.y), brake = Math.max(0, -I.y), steep = clamp((base(a.s) - base(a.s + 4)) / 4, 0, 0.6);
      a.v = damp(a.v, done ? Math.max(0, (END + 62 - a.s) * 0.55) : stun > 0 ? 11 : 17 + steep * 22 + tuck * 7 - brake * 11 + (slide >= 0 ? 3 : 0), stun > 0 ? 4 : 1.3, dt);
      a.vx = damp(a.vx, done ? 0 : I.x * -(15 + a.v * 0.16), air ? 2.2 : lerp(5.5, 2.2, lake), dt); if (!air) a.vx -= clamp((ground(a.x + 0.5, a.s) - ground(a.x - 0.5, a.s)) * 11, -24, 24) * dt * (1 - lake);
      const lim = half(a.s) + 9; a.x += a.vx * dt; if (Math.abs(a.x) > lim) { a.x = Math.sign(a.x) * lim; a.vx *= -0.2; } a.s += a.v * dt;
      if (!air) {
        const g1 = ground(a.x, a.s), vy = clamp((g1 - gy) / Math.max(dt, 1e-3), -30, 16); a.y = g1;
        const T = 0.35, fly = g1 + vy * T - 12 * T * T - ground(clamp(a.x + a.vx * T, -lim, lim), a.s + a.v * T);
        if (I.aHit && !done) { a.vy = Math.max(vy, -3) + 10.5; a.air = 0.01; a.y += 0.1; spin = 0; air0 = a.s; Sfx.jump(); } else if (fly > 0.45 && a.v > 9) { a.vy = Math.max(vy, -4) + 2.2; a.air = 0.01; spin = 0; air0 = a.s; if (kick(a.x, a.s - 2) > 1) { Sfx.jump(); G.pop('Wheee!', cx(a.s) + a.x, a.y + 2.5, a.s, 28, '#dff6ff'); } } else a.vy = vy;
      } else {
        a.vy -= 21 * dt; a.y += a.vy * dt; a.air += dt; spin += I.x * dt * 5.6; const g1 = ground(a.x, a.s);
        if (a.y <= g1) { a.y = g1; const n = Math.floor((Math.abs(spin) + 0.9) / TAU); if (a.air > 0.5) { if (n) { const w = n * (10 + U.w); tricks += n; G.share('t', w); earn(w); G.pop(`${n * 360}! +${w}`, cx(a.s) + a.x, a.y + 2.8, a.s, 38, '#ffd24a'); Sfx.buy(); } G.burst(cx(a.s) + a.x, g1, a.s, 16, ['#fff', '#dff0ff'], 6, 0.25); G.shake(0.12); Sfx.stomp(); } a.air = 0; spin -= Math.round(spin / TAU) * TAU; }
      }
      if (a.air <= 0) spin = damp(spin, 0, 9, dt);
      const X = cx(a.s) + a.x; if (a.air <= 0 && (Math.abs(a.vx) > 6 || brake > 0.4) && a.v > 5 && Math.random() < 0.7) G.burst(X, a.y + 0.1, a.s, 2, lake > 0.5 ? ['#bff0ff', '#fff'] : ['#fff'], 4, 0.18);
      yawNow = Math.atan2(cx(a.s + 1) - cx(a.s) + a.vx / Math.max(8, a.v), 1) + spin + (done && a.v < 5 ? (Math.PI - 0.3) * ease((5 - a.v) / 4) : 0) + (a.air <= 0 ? brake * 0.7 * (a.vx < 0 ? -1 : 1) : 0); modeNow = storm > 0 || (done && a.v < 5) ? 2 : a.air > 0.12 ? 1 : 0; tuckNow = tuck > 0.5 && a.air <= 0;
      glide(A, ski, dt, t, X, a.y, a.s, yawNow, a.vx, modeNow, tuckNow, a.air > 0 ? -0.12 : clamp(-(ground(a.x, a.s + 1) - ground(a.x, a.s - 1)) / 2, -0.6, 0.7) * (done && a.v < 5 ? -1 : 1)); ski.visible = true;
    };
    const scene = (dt, t, at) => {
      let c = 0, d = 0; const spinA = t * 3.2;
      for (const q of gems) { if (!q.on || q.s < at - 12 || q.s > at + 190) continue; if (q.v > 1) { if (d < 12) dm.set(d++, cx(q.s) + q.x, q.y + 0.2 + Math.sin(t * 3 + q.s) * 0.15, q.s, 0, spinA, 0); } else if (c < 90) cm.set(c++, cx(q.s) + q.x, q.y, q.s, 0, spinA + q.s * 0.1, 0); } const n = c; for (; c < shown; c++) cm.hide(c); shown = n; for (; d < 12; d++) dm.hide(d);
      KEV.forEach((k, i) => { if (!k.on) return; if (!k.go && at > k.s0 - 34) k.go = true; if (k.go) { k.s += dt * (k.s - at > 45 ? 9 : k.s - at < -8 ? 30 : 17.5); k.x = k.x0 + Math.sin(k.s * 0.07) * 6; } if (k.s - at < 200 && k.s - at > -5) km.set(i, cx(k.s) + k.x, ground(k.x, k.s), k.s, clamp(-(ground(k.x, k.s + 1) - ground(k.x, k.s - 1)) / 2, -0.6, 0.6), Math.cos(k.s * 0.07) * 0.4, Math.sin(t * 9) * 0.12); else km.hide(i); });
      if (at > 1650 && slide < 0) { slide = 0; G.banner('Avalanche!'); Sfx.stomp(); G.shake(0.5); }
      if (slide >= 0) { slide = Math.min(1, slide + dt * 0.5); const end = clamp((END + 10 - at) / 60, 0, 1); avp.forEach((q, i) => { q.h += dt * q.sp; const s = at + q.d - (1 - slide) * 60 - (1 - end) * 60, x = Math.sign(q.x) * (i < 26 ? half(s) - 22 + Math.abs(q.x) + 1 : Math.abs(q.x)), y = P(x, s) + q.r * 0.5 + Math.abs(Math.sin(q.h * 1.3)) * (i < 26 ? 1.6 : 4); if (end <= 0 || s > END + 4) av.hide(i); else av.set(i, cx(s) + x, y, s, q.h * 2, q.h * 0.7, 0, q.r * slide); }); if (end > 0) G.shake(0.035); }
      if (at > END - 160) fans.forEach((q, i) => crowd.set(i, q[0], q[1] + Math.abs(Math.sin(t * 6 + q[4])) * (at > END ? 0.9 : 0.35), q[2], 0, q[3], 0));
    };
    const view = dt => {
      const up = innerWidth < innerHeight, D = up ? 11 : 9, X = cx(a.s) + a.x; camY = damp(camY, a.y, a.air > 0 ? 5 : 9, dt); look = damp(look, a.x, 7, dt); const s = a.s - D, x = look * 0.92, cave = zone(a.s, 1375, 1565, 20);
      G.camera.position.set(cx(s) + x, Math.max(camY + lerp(5, 3.9, cave) + (base(s) - base(a.s)) * 0.45, ground(x, s) + 2.2), s); G.camera.lookAt(lerp(cx(a.s + 9), X, 0.25) + look * 0.66, camY + 0.3 + (base(a.s + 9) - base(a.s)) * 0.75, a.s + 9); G.camera.rotateZ(a.vx * 0.005); G.focus.set(X, a.y, a.s + 7);
    };
    return {
      extra: () => Math.floor(got / STAR), // stars to spend, on top of the level's own
      side: {
        body: A.root, race: 20, angle: [3], flat: [5, 6], me: () => [a.x, a.s, a.y, yawNow, a.vx, modeNow, tuckNow],
        craft(m) { m.ski = mkSki(); m.ski.userData.local = true; return m.q.root; },
        show(m, q, dt, t) { const X = cx(q[1]) + q[0]; glide(m.q, m.ski, dt, t, X, q[2], q[1], q[3], q[4], q[5], q[6], q[5] === 1 ? -0.1 : 0.25); m.ski.visible = true; if (Math.random() < 0.3) G.burst(X, q[2] + 0.1, q[1], 1, ['#fff'], 3, 0.16); },
        on([k, i]) { if (k === 'g') take(i, true); else if (k === 'k') catchKev(i, true); else if (k === 't') earn(clamp(i, 0, 90), true); else if (k === 'h' && hits[i] && !hits[i].off) { hits[i].off = true; earn(5, true); } },
        rise(q) { a.s = clamp(q[1] - 5, 0, END - 5); a.x = clamp(q[0] + 3, -14, 14); a.vx = a.vy = a.air = 0; a.y = camY = ground(a.x, a.s); look = a.x; a.v = 20; stun = 0; },
        down(dt, t) { const m = G.side.up[0]; scene(dt, t, m ? m.at[1] : a.s); },
      },
      state: { a, hits, gems, KICK, KEV, line, half, ground, cx, END, total, get got() { return got; }, get rest() { return rest; } },
      update(dt, t) {
        const I = G.in; time += dt; stun -= dt; storm -= dt; rest -= dt; comboT -= dt; if (comboT <= 0) combo = 0;
        if (I.bHit && rest <= 0) { storm = 4 + U.s * 0.4; rest = storm + 5; Sfx.special(); G.pop('Blizzard!', cx(a.s) + a.x, a.y + 3, a.s, 40, '#bff0ff'); }
        ride(dt, t, I); const X = cx(a.s) + a.x, reach = 1.9 + U.r * 0.25;
        if (storm > 0) for (let i = 0; i < 3; i++) { const q = t * 7 + i * 2.1; G.burst(X + Math.cos(q) * 3, a.y + 0.5 + i * 0.8, a.s + Math.sin(q) * 3, 1, ['#dff6ff', '#8ae0ff', '#fff'], 2, 0.2, 2); }
        gems.forEach((q, i) => { if (!q.on || q.s < a.s - 6 || q.s > a.s + 24) return; const dx = a.x - q.x, ds = a.s - q.s, dy = a.y + 0.9 - q.y; if (Math.abs(ds) < 1.9 && Math.abs(dx) < reach && Math.abs(dy) < 2.3) { take(i); return; } if (storm > 0 && Math.hypot(dx, ds) < 20) { const k = Math.min(1, dt * 6); q.x += dx * k; q.y += dy * k; if (ds > 0) q.s += ds * Math.min(1, dt * 14); } });
        KEV.forEach((k, i) => { if (k.on && Math.abs(k.s - a.s) < 2.2 && Math.abs(k.x - a.x) < reach + 0.5 && a.y - ground(k.x, k.s) < 3) catchKev(i); });
        hits.forEach((h, i) => { if (h.off || Math.abs(h.s - a.s) > 1.3 || Math.abs(h.x - a.x) > (h.tree ? 1.1 : 1.35) || a.y > ground(h.x, h.s) + (h.tree ? 5 : 2)) return; h.off = true; if (h.soft) { G.share('h', i); earn(5); Sfx.hit(); G.pop('Poof! +5', X, a.y + 2.6, a.s, 30, '#ffd24a'); G.burst(X, a.y + 1, a.s, 30, ['#fff', '#dff0ff', '#ffd24a'], 8, 0.35); } else { stun = 0.55 - U.a * 0.05; a.v *= 0.6; a.vx = (a.x >= h.x ? 1 : -1) * 9; G.shake(0.3); Sfx.hit(); G.pop(h.tree ? 'Excuse me, tree!' : 'Bonk!', X, a.y + 2.6, a.s, 28); G.burst(X, a.y + 2, a.s, 18, ['#fff', h.tree ? '#3a8a70' : '#8a96b8'], 6, 0.3); } });
        scene(dt, t, a.s); view(dt);
        G.stat(`${got} coins\n${Math.max(0, Math.round(END - a.s))} m to go`); G.bar((got % STAR) / STAR, `${Math.floor(got / STAR)} extra star${Math.floor(got / STAR) === 1 ? '' : 's'}`, '#ffd24a'); G.dim('b', rest > 0);
        if (a.s >= END && !done) { done = 1; const share = got / total; G.win(share >= 0.5 ? 3 : share >= 0.25 ? 2 : 1, `Down the mountain in ${Math.round(time)} seconds with ${got} coins${tricks ? ` and ${tricks} full spin${tricks > 1 ? 's' : ''}` : ''}.`); }
      },
      over(dt, t) { if (!done) return; ride(dt, t, { x: 0, y: 0 }); scene(dt, t, a.s); view(dt); if ((cheer -= dt) < 0) { cheer = 0.3; G.burst(cx(a.s) + rand(-9, 9), a.y + 7, a.s + rand(4, 14), 24, ['#ffd24a', '#ff6ab0', '#5ae0ff', '#fff'], 8, 0.25); } },
    };
  },
};
