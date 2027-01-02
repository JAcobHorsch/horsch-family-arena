// Myah does laundry. The laundry does everything else. Roll up the whole house.
import * as THREE from 'three';
import { Mold, matWorld } from '../art.js';
import { G, clamp, damp, seeded, rand, wrap, TAU } from '../engine.js';

export default {
  id: 'myah', title: 'Laundry Day', kind: 'Roll-up-everything', music: 'dusk-comedy', expr: 'rage',
  line: '"Who leaves a sock HERE? Fine. It is ALL going in the wash."',
  goal: 'Roll the laundry ball into anything smaller than it. Grow big enough to swallow the minivan.',
  tip: 'Left thumb rolls, right thumb turns the camera. Dash breaks through crowds.',
  keysTip: 'WASD to roll, drag to look, Space to dash.',
  controls: { stick: true, look: true, a: 'Dash' },
  build() {
    const U = G.up;
    G.sky({ top: '#7ac8f0', hor: '#ffeed8', fog: [60, 190], clouds: 55, shadow: 22 });
    const R = seeded(81), W = 24, g = new Mold();
    g.box(0, -0.3, 0, 260, 0.5, 260, '#8cc152');
    for (let i = -12; i < 12; i++) for (let j = -3; j < 3; j++) g.box(i * 2 + 1, -0.02, j * 8 + 4 + (i % 2) * 2, 1.96, 0.05, 7.9, ['#d8a870', '#cf9c62', '#e0b27c'][(i + j + 40) % 3]);
    g.box(-12, 0.02, 12, 20, 0.05, 20, '#dfe8ee'); for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) if ((i + j) % 2) g.box(-21 + i * 2, 0.05, 3 + j * 2, 2, 0.02, 2, '#a8c8d8');
    g.rod(11, 0.02, 10, 8, 8, 0.06, '#c94f6a').rod(11, 0.05, 10, 6.6, 6.6, 0.04, '#f0d0a8').rod(11, 0.07, 10, 4, 4, 0.03, '#c94f6a').box(11, 0.02, -12, 18, 0.06, 15, '#7a6ab0').box(60, -0.02, 0, 70, 0.06, 13, '#8a8e9c');
    const wall = (x, z, w, d, c = '#f4dcc0') => g.box(x, 4, z, w, 8, d, c).box(x, 0.5, z, w + 0.15, 1, d + 0.15, '#fff').box(x, 8, z, w + 0.2, 0.3, d + 0.2, '#fff');
    wall(0, -W - 0.3, 49, 0.6); wall(-W - 0.3, 0, 0.6, 48, '#cfe0d0'); wall(0, W + 0.3, 49, 0.6, '#e8d4e4'); wall(W + 0.3, -15.5, 0.6, 17); wall(W + 0.3, 15.5, 0.6, 17);
    for (const [x, z, a] of [[-12, -W + 0.08, 0], [10, -W + 0.08, 0], [-12, W - 0.08, Math.PI], [12, W - 0.08, Math.PI]]) { const s = Math.cos(a); g.box(x, 4.6, z, 5, 3, 0.1, '#fff').box(x, 4.6, z + 0.06 * s, 4.5, 2.5, 0.1, '#a8e0f8').box(x, 4.6, z + 0.12 * s, 0.15, 2.5, 0.1, '#fff').box(x, 4.6, z + 0.12 * s, 4.5, 0.15, 0.1, '#fff'); }
    for (let i = 0; i < 40; i++) { const a = R() * TAU, r = 90 + R() * 40; g.ball(Math.cos(a) * r, 5, Math.sin(a) * r, 7 + R() * 6, i % 2 ? '#5da53c' : '#77b84c', { s: [1, 1.2, 1] }); }
    G.add(g);

    const C = ['#e8524a', '#4a86e8', '#ffd24a', '#4ae8b2', '#e84ad0', '#ff9a4a', '#ffffff'];
    const sock = new Mold().pill(0, 0.1, 0, 0.1, 0.25, '#fff', { rx: Math.PI / 2 }).pill(0, 0.22, -0.14, 0.1, 0.2, '#fff').rod(0, 0.34, -0.14, 0.12, 0.12, 0.07, '#dcd4e4');
    const KIND = {   // model, radius needed to pick up, bulk, name
      sock: [sock, 0.16, 'Sock'], lego: [new Mold().box(0, 0.08, 0, 0.3, 0.16, 0.2, '#fff').rod(-0.07, 0.18, 0, 0.05, 0.05, 0.05, '#fff').rod(0.07, 0.18, 0, 0.05, 0.05, 0.05, '#fff'), 0.13, 'Ow! A brick'], duck: [new Mold().ball(0, 0.13, 0, 0.16, '#ffd24a', { s: [0.9, 0.8, 1.2] }).ball(0, 0.32, 0.09, 0.1, '#ffd24a').cone(0, 0.31, 0.21, 0.05, 0.1, '#ff8a2a', { rx: 1.57 }), 0.2, 'Duck'],
      shirt: [new Mold().box(0, 0.06, 0, 0.5, 0.1, 0.6, '#fff').box(-0.34, 0.06, 0.18, 0.28, 0.09, 0.22, '#fff', { ry: 0.5 }).box(0.34, 0.06, 0.18, 0.28, 0.09, 0.22, '#fff', { ry: -0.5 }), 0.3, 'Shirt'], ball: [new Mold().ball(0, 0.3, 0, 0.3, '#fff').add(new THREE.TorusGeometry(0.3, 0.02, 4, 20), '#4a86e8', 0, 0.3, 0).add(new THREE.TorusGeometry(0.3, 0.02, 4, 20), '#ffd24a', 0, 0.3, 0, { ry: 1.57 }), 0.34, 'Volleyball'],
      shoe: [new Mold().box(0, 0.07, 0.05, 0.22, 0.12, 0.55, '#fff').pill(0, 0.17, 0.06, 0.13, 0.25, '#e8524a', { rx: 1.57 }).rod(0, 0.26, -0.12, 0.13, 0.13, 0.2, '#e8524a'), 0.3, 'Shoe'], plunger: [new Mold().cone(0, 0.14, 0, 0.3, 0.3, '#e8524a').rod(0, 0.65, 0, 0.05, 0.05, 0.9, '#c98d48'), 0.42, "Jacob's plunger"], book: [new Mold().box(0, 0.1, 0, 0.5, 0.2, 0.7, '#fff').box(0.03, 0.1, 0, 0.48, 0.14, 0.66, '#fff7e2'), 0.36, 'Library book'],
      basket: [new Mold().rod(0, 0.4, 0, 0.6, 0.45, 0.8, '#fff').ball(0, 0.8, 0, 0.5, '#e84ad0', { s: [1, 0.5, 1] }), 0.68, 'Basket'], chicken: [new Mold().ball(0, 0.5, 0, 0.4, '#fff', { s: [0.85, 0.85, 1.15] }).ball(0, 0.95, 0.35, 0.22, '#fff').cone(0, 0.93, 0.62, 0.08, 0.2, '#ffa42a', { rx: 1.57 }).ball(0, 1.17, 0.35, 0.1, '#e8322a'), 0.62, "Samantha's chicken"], stool: [new Mold().rod(0, 0.9, 0, 0.45, 0.45, 0.12, '#c98d48').rod(-0.25, 0.45, 0.2, 0.05, 0.05, 0.9, '#9a6a34').rod(0.25, 0.45, 0.2, 0.05, 0.05, 0.9, '#9a6a34').rod(0, 0.45, -0.3, 0.05, 0.05, 0.9, '#9a6a34'), 0.8, 'Stool'],
      plant: [new Mold().rod(0, 0.35, 0, 0.45, 0.32, 0.7, '#c8683a').ball(0, 1.2, 0, 0.65, '#4a9a42').ball(0.35, 1.5, 0.1, 0.4, '#5ab04e').ball(-0.3, 1.55, -0.1, 0.4, '#5ab04e'), 1, 'Plant'], chair: [new Mold().box(0, 0.6, 0, 1.3, 0.5, 1.2, '#fff').box(0, 1.3, -0.55, 1.3, 1.2, 0.3, '#fff').box(-0.65, 0.95, 0, 0.25, 0.5, 1.2, '#eee').box(0.65, 0.95, 0, 0.25, 0.5, 1.2, '#eee').box(0, 0.2, 0, 1.2, 0.3, 1.1, '#6a4a34'), 1.25, 'Armchair'], tv: [new Mold().box(0, 0.5, 0, 2.2, 1, 0.7, '#8a5a34').box(0, 1.85, 0, 2, 1.5, 0.25, '#1c1c28').box(0, 1.85, 0.14, 1.8, 1.3, 0.03, '#4adbe8'), 1.5, 'The TV'],
      washer: [new Mold().box(0, 1, 0, 1.7, 2, 1.6, '#fff').rod(0, 0.9, 0.82, 0.6, 0.6, 0.1, '#8a94a8', { rx: 1.57 }).rod(0, 0.9, 0.86, 0.45, 0.45, 0.1, '#8fd8f8', { rx: 1.57 }).box(0, 1.75, 0.82, 1.5, 0.3, 0.06, '#4a86e8'), 1.7, 'Washing machine'], sofa: [new Mold().box(0, 0.65, 0, 3.8, 0.7, 1.6, '#fff').box(0, 1.5, -0.7, 3.8, 1.3, 0.4, '#fff').box(-1.9, 1.05, 0, 0.4, 0.9, 1.6, '#eee').box(1.9, 1.05, 0, 0.4, 0.9, 1.6, '#eee'), 2.05, 'The sofa'], fridge: [new Mold().box(0, 2, 0, 1.9, 4, 1.7, '#e8ecf4').box(0, 2.6, 0.87, 1.8, 0.06, 0.05, '#8a94a8').box(-0.75, 3.1, 0.92, 0.1, 0.8, 0.1, '#8a94a8').box(-0.75, 1.9, 0.92, 0.1, 0.9, 0.1, '#8a94a8').box(0.3, 3.2, 0.88, 0.5, 0.6, 0.03, '#ffd24a'), 2.15, 'The fridge'], bed: [new Mold().box(0, 0.7, 0, 3.6, 0.9, 4.8, '#fff').box(0, 1.2, 0.6, 3.7, 0.3, 3.6, '#e84ad0').box(0, 1.3, -1.8, 2.8, 0.4, 0.9, '#fff').box(0, 1.5, -2.4, 3.8, 2.4, 0.3, '#8a5a34'), 2.5, 'The bed'],
      van: [new Mold().box(0, 1.3, 0, 3, 1.4, 6, '#7ab0e8').box(0, 2.5, -0.4, 2.8, 1.2, 4.5, '#2a3446').box(0, 3.15, -0.5, 2.7, 0.2, 4.3, '#7ab0e8').rod(-1.4, 0.6, 1.8, 0.6, 0.6, 0.4, '#1c1c22', { rz: 1.57 }).rod(1.4, 0.6, 1.8, 0.6, 0.6, 0.4, '#1c1c22', { rz: 1.57 }).rod(-1.4, 0.6, -1.9, 0.6, 0.6, 0.4, '#1c1c22', { rz: 1.57 }).rod(1.4, 0.6, -1.9, 0.6, 0.6, 0.4, '#1c1c22', { rz: 1.57 }).ball(-0.9, 1.5, 3, 0.35, '#fff6c0').ball(0.9, 1.5, 3, 0.35, '#fff6c0'), 3, 'THE MINIVAN'],
    };
    const items = [], put = (k, x, z, n = 1, spread = 0) => { for (let i = 0; i < n; i++) items.push({ k, x: x + (R() - 0.5) * spread, z: z + (R() - 0.5) * spread, yaw: n > 1 || spread ? R() * TAU : Math.abs(z) > Math.abs(x) ? (z < 0 ? 0 : Math.PI) : (x < 0 ? Math.PI / 2 : -Math.PI / 2), r: KIND[k][1], c: C[Math.floor(R() * 7)], on: true }); };
    put('sock', 0, 0, 34, 15); put('lego', 2, 2, 16, 13); put('duck', -12, 12, 12, 15); put('sock', -10, -10, 16, 22); put('sock', 12, 10, 16, 20); put('shirt', 0, -6, 20, 30); put('shirt', 10, -12, 14, 18); put('shoe', 0, 0, 18, 42); put('ball', 0, 0, 10, 40); put('plunger', -12, 14, 6, 15); put('book', 10, 9, 14, 20); put('basket', 0, 0, 11, 42); put('chicken', 0, 0, 10, 42); put('stool', -12, 10, 7, 16); put('plant', 0, 0, 9, 43);
    for (const q of [['chair', 6, 5], ['chair', 17, 6], ['chair', 5, 15], ['chair', -4, -19], ['chair', 19, 16], ['tv', 12, 22], ['tv', -12, -22], ['washer', -22, 6], ['washer', -22, 9], ['washer', -22, 12], ['fridge', -18, 22], ['fridge', -14, 22], ['sofa', 11, 16], ['sofa', -18, -10], ['sofa', -8, -12], ['bed', 11, -19], ['bed', 18, -19], ['van', 40, 0], ['van', 52, 4], ['van', 62, -3]]) put(q[0], q[1], q[2]);
    for (let i = items.length - 1; i >= 0; i--) if (Math.hypot(items[i].x, items[i].z) < 1.1) items[i].x += 2.2;
    const by = {}; for (const q of items) (by[q.k] = by[q.k] || []).push(q); const inst = {};
    const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
    for (const k in by) { const m = inst[k] = G.inst(KIND[k][0], by[k].length, { tint: true, cast: !['sock', 'lego'].includes(k) }); by[k].forEach((q, i) => { q.i = i; q.m = m; m.set(i, q.x, 0, q.z, 0, q.yaw, 0); m.tint(i, ['duck', 'plant', 'tv', 'washer', 'fridge', 'van', 'stool', 'plunger'].includes(k) ? '#fff' : q.c); }); }
    const mkCore = () => { const core = G.add(new Mold().ball(0, 0, 0, 1, '#c9b8e8')); const m = new Mold(); for (let i = 0; i < 26; i++) { const y = 1 - (i + 0.5) / 13, r = Math.sqrt(1 - y * y), a = i * 2.4; m.ball(Math.cos(a) * r * 0.82, y * 0.82, Math.sin(a) * r * 0.82, 0.34, C[i % 7]); } const o = m.mesh(matWorld); core.add(o); return core; }, core = mkCore();
    const P = G.person(this.id), b = { x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, r: 0.34, q: new THREE.Quaternion() };
    let camYaw = 0.3, pitch = 0.38, time = 150 + U.a * 5, dash = 0, n = 0, yaw = 0, vanN = 0, pr = 0.34, bump = 0, step = 0;
    const TIER = [[0.7, 'Sock monster'], [1.3, 'Furniture, beware'], [2.1, 'House eater'], [3, 'Van ready!']];
    // glue a thing to whoever's ball rolled over it
    function stickTo(q, o) {
      q.on = false; q.by = o; const dx = o.x - q.x, dz = o.z - q.z, d = Math.hypot(dx, dz), pull = Math.max(0, d - o.r * 0.9) / (d || 1); M.compose(v3.set(o.x, o.r + o.y, o.z), o.q, one).invert();
      M2.compose(v3.set(q.x + dx * pull, Math.max(0, o.r * 0.35 - q.r * 0.5), q.z + dz * pull), q4.setFromAxisAngle(Y, q.yaw), one); q.local = new THREE.Matrix4().multiplyMatrices(M, M2);
    }
    const shove = (p, dt, t, b, yaw, v) => { const pd = b.r + 0.35; p.root.position.set(b.x - Math.sin(yaw) * pd, 0, b.z - Math.cos(yaw) * pd); p.root.rotation.y = yaw; p.pose(dt, t, { speed: v, spikeT: -1, set: { ar: -1.6, al: -1.6, tx: 0.22 } }); };
    return {
      side: {
        body: P.root, timed: true, angle: [4], me: () => [b.x, b.y, b.z, b.r, yaw, Math.hypot(b.vx, b.vz)], clock: v => (v === undefined ? time : (time = v)),
        craft(m) { m.ball = { x: 0, y: 0, z: 0, r: 0.34, q: new THREE.Quaternion(), off: false }; m.core = mkCore(); m.core.userData.local = true; const kill = m.remove.bind(m); m.remove = () => { m.ball.off = true; m.core.removeFromParent(); kill(); }; return m.q.root; },
        show(m, a, dt, t) {
          const o = m.ball, dx = a[0] - o.x, dz = a[2] - o.z, d = Math.hypot(dx, dz); if (d > 1e-4 && d < 5) { q4.setFromAxisAngle(v3.set(dz / d, 0, -dx / d), d / o.r); o.q.premultiply(q4); } o.x = a[0]; o.y = a[1]; o.z = a[2]; o.r = Math.max(0.3, a[3]);
          m.core.position.set(o.x, o.r + o.y, o.z); m.core.quaternion.copy(o.q); m.core.scale.setScalar(o.r * 0.97); shove(m.q, dt, t, o, a[4], a[5]);
          // laundry balls bounce off each other
          const ex = b.x - o.x, ez = b.z - o.z, e = Math.hypot(ex, ez) || 1, R = b.r + o.r; if (e < R && Math.abs(b.y - o.y) < R) { b.x += ex / e * (R - e); b.z += ez / e * (R - e); const k = 3 + o.r * 2; b.vx += ex / e * k; b.vz += ez / e * k; if (bump <= 0) { bump = 0.5; Sfx.hit(); G.pop('Boing!', (b.x + o.x) / 2, R, (b.z + o.z) / 2, 26); } }
        },
        // what a friend rolls up helps your ball along too
        on([k, i], m) { const q = items[i]; if (k !== 'i' || !q || !q.on) return; if (m) stickTo(q, m.ball); else { q.on = false; q.by = { off: true }; q.local = new THREE.Matrix4(); } n++; b.r = Math.cbrt(b.r ** 3 + q.r ** 3 * 0.24); if (q.k === 'van') { vanN++; G.banner('SPIN CYCLE!'); } },
        rise(a) { b.r = Math.max(b.r, a[3] * 0.9); b.x = a[0]; b.z = a[2] - a[3] - b.r - 0.5; b.vx = b.vz = 0; },
      },
      state: { b, items, get n() { return n; }, get time() { return time; } },
      update(dt, t) {
        const I = G.in; time -= dt; dash -= dt; bump -= dt; camYaw -= I.lookX; pitch = clamp(pitch + I.lookY * 0.8, 0.12, 1.1);
        let ix = I.x, iy = I.y; const mag = Math.min(1, Math.hypot(ix, iy)), s = Math.sin(camYaw), c = Math.cos(camYaw), top = (5.5 + b.r * 3.3) * (1 + U.r * 0.03);
        b.vx += ((iy * s - ix * c) * top - b.vx) * (1 - Math.exp(-dt * 2.6)) * (mag > 0.1 ? 1 : 0.6); b.vz += ((iy * c + ix * s) * top - b.vz) * (1 - Math.exp(-dt * 2.6)) * (mag > 0.1 ? 1 : 0.6);
        if (I.aHit && dash <= 0) { dash = 1.3 * (1 - U.s * 0.08); const v = Math.hypot(b.vx, b.vz) || 1, k = (8 + b.r * 4); b.vx += (v > 1 ? b.vx / v : s) * k; b.vz += (v > 1 ? b.vz / v : c) * k; b.vy = 3 + b.r; Sfx.special(); } G.dim('a', dash > 0);
        b.vy -= 18 * dt; b.y = Math.max(0, b.y + b.vy * dt); if (!b.y) b.vy = Math.max(0, b.vy);
        const v = Math.hypot(b.vx, b.vz); b.x += b.vx * dt; b.z += b.vz * dt;
        // walls, with a doorway out to the driveway
        const door = Math.abs(b.z) < 7 - b.r * 0.6, out = b.x > W; if (!out) { b.x = Math.max(b.x, -W + b.r); if (!door && b.x > W - b.r) b.x = W - b.r; b.z = clamp(b.z, -W + b.r, W - b.r); } else { if (b.x < W + 0.6 + b.r && !door) { if (Math.abs(b.z) > 7) b.x = W + 0.6 + b.r; else b.z = clamp(b.z, -7 + b.r * 0.6, 7 - b.r * 0.6); } b.x = Math.min(b.x, 84); b.z = clamp(b.z, -30, 30); }
        if (v > 0.01) { q4.setFromAxisAngle(v3.set(b.vz / v, 0, -b.vx / v), v * dt / b.r); b.q.premultiply(q4); }
        for (const q of items) {
          if (!q.on) { const o = q.by || b; if (o.off) { q.m.hide(q.i); continue; } M.compose(v3.set(o.x, o.r + o.y, o.z), o.q, one); q.m.setMatrixAt(q.i, M2.multiplyMatrices(M, q.local)); q.m.instanceMatrix.needsUpdate = true; continue; }
          const dx = b.x - q.x, dz = b.z - q.z, d = Math.hypot(dx, dz), reach = b.r + q.r * 0.75; if (d > reach && !(q.toss && b.r >= q.r * 1.02)) { if (q.sh > 0) { q.sh -= dt; q.m.set(q.i, q.x + Math.sin(t * 50) * 0.05, 0, q.z, 0, q.yaw, 0); } continue; }
          if (b.r >= q.r * 1.02) {
            n++; const k = KIND[q.k]; G.share('i', items.indexOf(q)); stickTo(q, b);
            b.r = Math.cbrt(b.r ** 3 + q.r ** 3 * (0.27 + U.w * 0.012)); Sfx[q.r > 1.2 ? 'heavy' : 'step'](); if (q.r > Math.max(0.25, b.r * 0.32)) G.pop(k[2] + (q.r > 1 ? '!' : ''), q.x, b.r * 2 + 0.3, q.z, 20 + Math.min(26, q.r * 11), q.r > 1 ? '#ffd24a' : '#fff'); if (q.r > 1) { G.shake(0.25); G.burst(q.x, 1, q.z, 14, ['#fff', '#ffd24a', '#e84ad0'], 6, 0.2); Sfx.coin(); }
            if (q.k === 'van') { vanN++; G.banner('SPIN CYCLE!'); G.slow(0.4, 0.25); }
            while (step < 4 && b.r >= TIER[step][0]) { G.banner(TIER[step][1]); Sfx.buy(); step++; }
          } else { const l = d || 1, k = reach - d; b.x += dx / l * k; b.z += dz / l * k; const vn = (b.vx * dx + b.vz * dz) / l; if (vn < 0) { b.vx -= dx / l * vn * 1.5; b.vz -= dz / l * vn * 1.5; if (vn < -3 && bump <= 0) { bump = 0.5; q.sh = 0.3; Sfx.hit(); G.pop('Too big!', q.x, q.r * 2 + 0.6, q.z, 24, '#c9c0d8'); } } }
        }
        pr = damp(pr, b.r, 4, dt); core.position.set(b.x, b.r + b.y, b.z); core.quaternion.copy(b.q); core.scale.setScalar(b.r * 0.97);
        if (v > 0.5) yaw += wrap(Math.atan2(b.vx, b.vz) - yaw) * Math.min(1, dt * 7); shove(P, dt, t, b, yaw, v);
        if (mag > 0.3 && v > 1) camYaw += clamp(wrap(Math.atan2(b.vx, b.vz) - camYaw), -1.2, 1.2) * dt * 0.75;
        const D = (2.6 + pr * 4.6) * (innerWidth < innerHeight ? 1.2 : 1); G.camera.position.set(b.x - Math.sin(camYaw) * Math.cos(pitch) * D, pr + Math.sin(pitch) * D + 0.3, b.z - Math.cos(camYaw) * Math.cos(pitch) * D); if (b.x < W) { G.camera.position.x = clamp(G.camera.position.x, -W + 0.5, W + 20); G.camera.position.z = clamp(G.camera.position.z, -W + 0.5, W - 0.5); } G.camera.lookAt(b.x, pr * 1.1, b.z); G.focus.set(b.x, 0, b.z);
        G.stat(`${(b.r * 2).toFixed(1)} m wide\n${Math.max(0, Math.ceil(time))}s`); G.bar(b.r / 3.05, step < 4 ? 'Van ready' : 'GET THE VANS', '#e84ad0');
        if (vanN >= 3) G.win(3, `The entire house and three minivans, with ${Math.ceil(time)} seconds left. One load. Cold wash.`);
        else if (time <= 0) { const k = vanN ? (vanN > 1 ? 3 : 2) : b.r > 1.7 ? 1 : 0, m = `${(b.r * 2).toFixed(1)} meters of laundry and ${n} things rolled up.`; if (k) G.win(k, m + (k < 3 ? ' The minivans are out the big doorway.' : '')); else G.lose(m + ' Start with socks and bricks, then work up to baskets and chairs.'); }
      },
    };
  },
};
