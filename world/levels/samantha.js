// Samantha rides a giant chicken and herds a real flock (boids) back into the coop.
import * as THREE from 'three';
import { Mold, matWorld, matFacet } from '../art.js';
import { G, Walker, rand, clamp, seeded, damp, wrap, TAU } from '../engine.js';
import { walk } from '../side.js';

export default {
  id: 'samantha', title: 'The Great Coop Escape', kind: 'Giant chicken herding', music: 'suburb-day',
  line: '"Who left the coop open? WHO LEFT THE COOP OPEN?"',
  goal: 'Ride Big Bertha and chase all 40 chickens into the pen before time runs out.',
  tip: 'Chickens run away from you, so get behind them. Cluck scares a whole crowd forward.',
  keysTip: 'WASD to ride, drag to look, Space to flap, K to cluck. Get behind the flock and push.',
  controls: { stick: true, look: true, a: 'Flap', b: 'CLUCK!' },
  build() {
    const U = G.up;
    G.sky({ top: '#58b0e8', hor: '#fff0c8', fog: [60, 170], clouds: 50, shadow: 30 });
    const R = seeded(41), E = 34, PEN = { x: 0, z: -17, r: 8 }, g = new Mold(), f = new Mold();
    g.box(0, -0.25, 0, 260, 0.5, 260, '#8cc152');
    for (let i = 0; i < 70; i++) g.rod((R() - 0.5) * 66, 0.005, (R() - 0.5) * 66, 1 + R() * 2.5, 1 + R() * 2.5, 0.02, i % 3 ? '#7fb548' : '#9ccc62');
    g.rod(PEN.x, 0.02, PEN.z, PEN.r, PEN.r, 0.04, '#e0c078'); g.rod(6, 0.03, 12, 5, 5, 0.05, '#5ab4d8').rod(6, 0.02, 12, 5.6, 5.6, 0.05, '#c9b080');
    const post = (x, z, h = 1.2) => g.box(x, h / 2, z, 0.2, h, 0.2, '#fffaf0'), rail = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0); for (const y of [0.45, 0.95]) g.box((x0 + x1) / 2, y, (z0 + z1) / 2, 0.08, 0.13, l, '#fffaf0', { ry: a }); post(x0, z0); };
    for (let i = -8; i < 8; i++) { const k = E / 8; rail(i * k, -E, (i + 1) * k, -E); rail(i * k, E, (i + 1) * k, E); rail(-E, i * k, -E, (i + 1) * k); rail(E, i * k, E, (i + 1) * k); }
    const gate = 0.52; for (let i = 0; i < 22; i++) { const a0 = gate + (TAU - gate * 2) * i / 22, a1 = gate + (TAU - gate * 2) * (i + 1) / 22; rail(PEN.x + Math.sin(a0) * PEN.r, PEN.z + Math.cos(a0) * PEN.r, PEN.x + Math.sin(a1) * PEN.r, PEN.z + Math.cos(a1) * PEN.r); }
    for (const s of [-1, 1]) g.box(PEN.x + s * 4.1, 1.6, PEN.z + 7, 0.35, 3.2, 0.35, '#c8402f');
    // barn, coop, hay, tractor
    g.box(-20, 4, -44, 16, 8, 10, '#c8402f').box(-20, 2.5, -38.9, 5, 5, 0.3, '#fffaf0').box(-20, 2.4, -38.7, 4.4, 4.6, 0.3, '#9c3028').box(-20, 8.8, -46.4, 17.4, 0.4, 6.4, '#5a4a44', { rx: -0.5 }).box(-20, 8.8, -41.6, 17.4, 0.4, 6.4, '#5a4a44', { rx: 0.5 });
    g.box(0, 1.5, -22.5, 4.5, 2, 2.6, '#ffd24a').box(0, 2.8, -23.2, 5.2, 0.2, 2, '#c8402f', { rx: -0.45 }).box(0, 2.8, -21.8, 5.2, 0.2, 2, '#c8402f', { rx: 0.45 }).box(0, 1.2, -21.15, 1, 1, 0.1, '#3a2a24');
    const solids = [{ x: 0, y: 3, z: -22.5, w: 4.5, h: 3, d: 2.6 }];
    for (let i = 0; i < 11; i++) { const x = (R() - 0.5) * 56, z = 2 + R() * 28; if (Math.hypot(x - 6, z - 12) < 8 || Math.hypot(x, z - 20) < 5) continue; g.rod(x, 0.95, z, 0.95, 0.95, 1.6, '#e8c860', { rz: Math.PI / 2, ry: 0 }).rod(x, 0.95, z, 0.6, 0.6, 1.64, '#d0ac48', { rz: Math.PI / 2 }); solids.push({ x, y: 1.9, z, r: 1.1, h: 1.9 }); }
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, r = 52 + R() * 26, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x + 20, z + 44) < 13) continue; const k = 1 + R(); f.add(new THREE.CylinderGeometry(0.2 * k, 0.35 * k, 2.4 * k, 6), '#7a5233', x, 1.2 * k, z).add(new THREE.IcosahedronGeometry(1.7 * k, 1), i % 2 ? '#5da53c' : '#6fb548', x, 3.2 * k, z); }
    G.add(g); G.add(f, matFacet);

    const S = new Walker(this.id, { z: 22, yaw: Math.PI, camYaw: Math.PI, floor: 0, speed: 9.5, jump: 11, grav: 22, glide: 3, dist: 10.5, pitch: 0.42, r: 0.9, h: 2.4, solids });
    // Big Bertha
    const mkBird = () => { const B = new THREE.Group(); G.scene.add(B);
    const part = (m, x, y, z, parent = B) => { const o = new THREE.Group(); o.position.set(x, y, z); o.add(m.mesh(matWorld)); parent.add(o); return o; };
    const body = part(new Mold().ball(0, 0, 0, 1, '#fffaf0', { s: [0.85, 0.85, 1.15] }).ball(0, 0.35, -1, 0.5, '#fffaf0', { s: [0.7, 1.1, 0.7] }).cone(-0.2, 0.9, -1.15, 0.2, 0.8, '#f0e4d0', { rx: -0.5, rz: 0.3 }).cone(0.2, 0.9, -1.15, 0.2, 0.8, '#f0e4d0', { rx: -0.5, rz: -0.3 }).cone(0, 1, -1.2, 0.2, 0.9, '#fffaf0', { rx: -0.5 }).box(0, 0.83, 0, 0.9, 0.12, 0.7, '#8a4a2c').box(0, 0.5, 0, 1.72, 0.5, 0.2, '#8a4a2c'), 0, 1.35, 0);
    const neck = part(new Mold().pill(0, 0.35, 0.1, 0.38, 0.7, '#fffaf0', { rx: 0.2 }).ball(0, 0.95, 0.2, 0.44, '#fffaf0').cone(0, 0.92, 0.72, 0.17, 0.5, '#ffa42a', { rx: Math.PI / 2 }).ball(-0.17, 1.05, 0.57, 0.08, '#14101a').ball(0.17, 1.05, 0.57, 0.08, '#14101a').ball(0, 1.42, 0.3, 0.17, '#e8322a').ball(0, 1.45, 0.08, 0.2, '#e8322a').ball(0, 1.38, -0.14, 0.16, '#e8322a').ball(0, 0.64, 0.6, 0.13, '#e8322a', { s: [0.8, 1.4, 0.8] }), 0, 0.45, 0.75, body);
    const wings = [-1, 1].map(s => part(new Mold().ball(s * 0.2, -0.15, -0.1, 0.6, '#f0e4d0', { s: [0.35, 0.75, 1.15] }).cone(s * 0.22, -0.2, -0.8, 0.2, 0.6, '#f0e4d0', { rx: -1.7 }), s * 0.75, 0.25, 0, body));
    const legs = [-1, 1].map(s => part(new Mold().rod(0, -0.35, 0, 0.1, 0.09, 0.8, '#ffa42a').box(0, -0.72, 0.2, 0.12, 0.08, 0.6, '#ffa42a').box(-0.15, -0.72, 0.15, 0.1, 0.08, 0.45, '#ffa42a', { ry: -0.5 }).box(0.15, -0.72, 0.15, 0.1, 0.08, 0.45, '#ffa42a', { ry: 0.5 }), s * 0.4, 0.76, 0)); return { B, body, neck, wings, legs }; }, bird = mkBird(), { B } = bird;

    const N = 40, hen = new Mold().ball(0, 0.34, 0, 0.27, '#fff', { s: [0.85, 0.85, 1.15] }).ball(0, 0.62, 0.24, 0.15, '#fff').cone(0, 0.5, -0.33, 0.13, 0.36, '#e8dcc8', { rx: -0.9 }).cone(0, 0.61, 0.43, 0.055, 0.15, '#ffa42a', { rx: Math.PI / 2 }).ball(0, 0.78, 0.24, 0.07, '#e8322a', { s: [0.6, 1, 1.3] }).box(-0.07, 0.66, 0.36, 0.035, 0.035, 0.03, '#14101a').box(0.07, 0.66, 0.36, 0.035, 0.035, 0.03, '#14101a').rod(-0.08, 0.08, 0, 0.02, 0.02, 0.2, '#ffa42a').rod(0.08, 0.08, 0, 0.02, 0.02, 0.2, '#ffa42a').ball(-0.24, 0.36, 0, 0.16, '#f0e6d4', { s: [0.3, 0.7, 1.2] }).ball(0.24, 0.36, 0, 0.16, '#f0e6d4', { s: [0.3, 0.7, 1.2] });
    const flock = G.inst(hen, N, { tint: true }), C = [];
    for (let i = 0; i < N; i++) { const k = i % 5, cx = [-18, 20, -8, 14, -22][k], cz = [8, 2, 26, 24, -12][k]; C.push({ x: cx + rand(-4, 4), z: cz + rand(-4, 4), vx: 0, vz: 0, y: 0, vy: 0, yaw: rand(0, 6), in: false, ph: rand(0, 6), panic: 0, gold: i === 0 }); flock.tint(i, i === 0 ? '#ffc21a' : ['#ffffff', '#ffffff', '#e0a868', '#b87848'][i % 4]); }
    let time = 120 + U.a * 4, home = 0, cool = 0;
    const cluck = (x, z, w, r) => { G.pop('BA-GAWK!', x, 4.3, z, 44, '#ffd24a'); for (const c of C) { const d = Math.hypot(c.x - x, c.z - z) || 1; if (!c.in && d < 13 + r) { const k = 15 * (1 + w * 0.06) * (1 - d / (15 + r)); c.vx += (c.x - x) / d * k; c.vz += (c.z - z) / d * k; c.vy = 4; c.panic = 1.2; } } };
    const trot = ({ B, body, neck, wings, legs }, p, dt, t, x, y, z, yaw, v, air, loud) => {
      const run = Math.min(1, v / 8), ph = t * (4 + v * 1.1); B.position.set(x, y, z); B.rotation.y = yaw; body.position.y = 1.35 + Math.abs(Math.sin(ph)) * 0.16 * run; body.rotation.x = damp(body.rotation.x, air ? -0.25 : 0.08 * run, 8, dt);
      legs.forEach((l, i) => { l.rotation.x = air ? 0.7 : Math.sin(ph + i * Math.PI) * 0.9 * run; }); wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (air ? 0.9 + Math.sin(t * 26) * 0.7 : loud ? 1.2 : 0.05); }); neck.rotation.x = Math.sin(ph * 2) * 0.13 * run + (loud ? 0.5 : 0);
      p.root.position.set(x, y + body.position.y + 0.06, z); p.root.rotation.y = yaw; p.pose(dt, t, { speed: 0, spikeT: -1, set: { lr: -1.3, ll: -1.3, sr: 1.1, sl: 1.1, hipY: 0.84, ar: loud ? -2.9 : -1, al: loud ? -2.9 : -1, tx: 0.1 } });
    };
    return {
      side: {
        ...walk(S, { extra: () => cool > 1.1 }), timed: true, flat: [5, 6, 7], clock: v => (v === undefined ? time : (time = v)), tag: 4.6, tagSize: 1.3,
        craft(m) { m.bird = mkBird(); m.coop = m.bird.B; return m.q.root; }, show(m, a, dt, t) { trot(m.bird, m.q, dt, t, a[0], a[1], a[2], a[3], a[4], !!a[5], !!a[7]); },
        on([k, x, z, w, r]) { if (k === 'q') { cluck(x, z, clamp(w, 0, 9), clamp(r, 0, 9)); Sfx.screech(); } },
        // the flock follows the host's
        sync: () => C.flatMap(c => [c.x, c.z, c.in ? 1 : 0]), put(a) { C.forEach((c, i) => { const x = a[i * 3], z = a[i * 3 + 1], far = Math.hypot(x - c.x, z - c.z) > 4, k = far ? 1 : 0.3; c.x += (x - c.x) * k; c.z += (z - c.z) * k; c.in = !!a[i * 3 + 2]; }); },
        rise(a) { S.place(clamp(a[0] + 3, -30, 30), 0, clamp(a[2] + 3, -30, 30), a[3]); },
      },
      state: { S, C, PEN, get home() { return home; }, get time() { return time; } },
      update(dt, t) {
        time -= dt; cool -= dt;
        if (G.in.bHit && cool <= 0) { cool = 1.6 * (1 - U.s * 0.09); Sfx.screech(); G.shake(0.2); cluck(S.x, S.z, U.w, U.r); G.share('q', S.x, S.z, U.w, U.r); }
        G.dim('b', cool > 0);
        S.update(dt); S.x = clamp(S.x, -E + 1, E - 1); S.z = clamp(S.z, -E + 1, E - 1);
        trot(bird, S.p, dt, t, S.x, S.y, S.z, S.yaw, Math.hypot(S.vx, S.vz), !S.on, cool > 1.1); const herd = [S, ...(G.side ? G.side.up.map(m => ({ x: m.at[0], z: m.at[2] })) : [])];
        home = 0;
        for (let i = 0; i < N; i++) {
          const c = C[i]; let ax = 0, az = 0, n = 0, mx = 0, mz = 0;
          for (let j = 0; j < N; j++) if (j !== i) { const o = C[j], dx = o.x - c.x, dz = o.z - c.z, d2 = dx * dx + dz * dz; if (d2 > 20 || o.in !== c.in) continue; const d = Math.sqrt(d2) || 0.01; if (d < 0.8) { ax -= dx / d * (0.8 - d) * 26; az -= dz / d * (0.8 - d) * 26; } n++; mx += dx; mz += dz; ax += (o.vx - c.vx) * 0.12; az += (o.vz - c.vz) * 0.12; }
          if (n && !c.in) { ax += mx / n * 1.1; az += mz / n * 1.1; }
          const s0 = herd.length > 1 ? herd.reduce((a, b) => (Math.hypot(c.x - a.x, c.z - a.z) < Math.hypot(c.x - b.x, c.z - b.z) ? a : b)) : S, px = c.x - s0.x, pz = c.z - s0.z, pd = Math.hypot(px, pz) || 1, scare = c.gold ? 9 : 7.5;
          if (!c.in && pd < scare) { const k = (1 - pd / scare) * 46; ax += px / pd * k; az += pz / pd * k; c.panic = Math.max(c.panic, 0.9); }
          // once near the gate they funnel in on their own
          const gx = PEN.x - c.x, gz = PEN.z - c.z, gd = Math.hypot(gx, gz);
          if (!c.in && gd < 17 && c.z > PEN.z + 5 && Math.abs(gx) < 9) { ax += gx * 2.6; az += gz * 1.5; }
          else if (!c.in && c.panic > 0) { ax += gx / gd * 10; az += (gz + 9) / gd * 10; }     // running hens lean toward home
          c.panic -= dt; if (c.panic <= 0) { const w = Math.sin(t * 0.7 + c.ph * 9); ax += Math.cos(c.ph + w * 2) * 1.6; az += Math.sin(c.ph + w * 2) * 1.6; }
          c.vx += ax * dt; c.vz += az * dt; const drag = Math.exp(-dt * 2.6); c.vx *= drag; c.vz *= drag;
          const s = Math.hypot(c.vx, c.vz), top = c.panic > 0.5 ? 12 : c.gold ? 9 : 7.2; if (s > top) { c.vx *= top / s; c.vz *= top / s; }
          const ox = c.x - PEN.x, oz = c.z - PEN.z, was = Math.hypot(ox, oz) < PEN.r;
          c.x += c.vx * dt; c.z += c.vz * dt;
          const nx = c.x - PEN.x, nz = c.z - PEN.z, r = Math.hypot(nx, nz), gateway = Math.abs(Math.atan2(nx, nz)) < gate;
          if (was && r > PEN.r - 0.5 && (c.in || !gateway)) { c.x = PEN.x + nx / r * (PEN.r - 0.5); c.z = PEN.z + nz / r * (PEN.r - 0.5); c.vx *= -0.3; c.vz *= -0.3; }
          if (!was && r < PEN.r + 0.4 && !gateway) { c.x = PEN.x + nx / r * (PEN.r + 0.4); c.z = PEN.z + nz / r * (PEN.r + 0.4); }
          if (!c.in && r < PEN.r - 1.3) { c.in = true; c.vx *= 0.3; c.vz *= 0.3; Sfx.coin(); G.pop(c.gold ? 'GOLDEN HEN!' : '+1', c.x, 1.4, c.z, c.gold ? 38 : 24, '#ffd24a'); if (c.gold) time += 10; }
          for (const q of solids) if (q.r) { const qx = c.x - q.x, qz = c.z - q.z, d = Math.hypot(qx, qz); if (d < q.r + 0.3) { c.x = q.x + qx / d * (q.r + 0.3); c.z = q.z + qz / d * (q.r + 0.3); } }
          if (Math.abs(c.x) > E - 0.6) { c.x = Math.sign(c.x) * (E - 0.6); c.vx *= -0.8; c.vz += -Math.sign(c.z) * 6 * dt * 10; } if (Math.abs(c.z) > E - 0.6) { c.z = Math.sign(c.z) * (E - 0.6); c.vz *= -0.8; c.vx += -Math.sign(c.x) * 6 * dt * 10; }
          c.vy -= 16 * dt; c.y = Math.max(0, c.y + c.vy * dt); if (c.y === 0) c.vy = c.panic > 0 && Math.random() < 0.08 ? 2.5 : 0;
          if (s > 0.3) c.yaw += wrap(Math.atan2(c.vx, c.vz) - c.yaw) * Math.min(1, dt * 10);
          const bob = Math.sin(t * (6 + s * 3) + c.ph); flock.set(i, c.x, c.y + Math.abs(bob) * 0.05 * Math.min(1, s), c.z, s < 0.8 ? Math.max(0, Math.sin(t * 3 + c.ph * 3)) * 0.55 : bob * 0.12, c.yaw, bob * 0.1 * Math.min(1, s), c.gold ? 1.35 : 1);
          if (c.in) home++; else if (c.panic > 0.6 && Math.random() < 0.05) G.burst(c.x, 0.6, c.z, 1, ['#fff'], 2, 0.1, 2);
        }
        G.stat(`${home} of ${N} home\n${Math.max(0, Math.ceil(time))}s`); G.bar(home / N, 'Coop', '#ffd24a');
        if (home === N) G.win(3, `Every chicken home with ${Math.ceil(time)} seconds to spare. Big Bertha is so proud.`);
        else if (time <= 0) { const n = home >= 32 ? 3 : home >= 20 ? 2 : home >= 8 ? 1 : 0, m = `${home} of ${N} chickens made it home.`; if (n) G.win(n, m + (n < 3 ? ' Gather a big group first, then push them through the gate together.' : '')); else G.lose(m + ' Get on the far side of them and push toward the red gate posts.'); }
      },
    };
  },
};
