// Levi takes the Camaro to the Cretaceous. Drift, jump, bowl, and run over a T. rex.
import * as THREE from 'three';
import { Mold, matWorld, matFacet } from '../art.js';
import { G, clamp, damp, rand, seeded, wrap, TAU } from '../engine.js';
import { COLORS } from '../cast.js';

export default {
  id: 'levi', title: 'Full Send', kind: 'Camaro stunt demolition', music: 'boss', expr: 'smug',
  line: '"Roads? Oonga. Ramp? BOONGA."',
  goal: 'Score as much as you can in 90 seconds: giant bowling pins, ramps, flaming hoops, and one T. rex.',
  tip: 'Push up to drive, sideways to steer. Hold Drift in corners. Hit Nitro before ramps.',
  keysTip: 'W to drive, S to brake, A and D to steer. Hold K to drift, Space for nitro.',
  controls: { stick: true, a: 'Nitro', b: 'Drift' },
  build() {
    const U = G.up;
    G.sky({ top: '#e8744a', hor: '#ffe0a0', hemiTop: '#ffe0c0', hemiBot: '#b0784a', fog: [80, 300], clouds: 60, cloudTint: '#ffc9a0', shadow: 34, sunColor: '#ffd9a0' });
    const R = seeded(61), g = new Mold(), f = new Mold(), EDGE = 92;
    g.box(0, -0.5, 0, 800, 1, 800, '#e0a860'); for (let i = 0; i < 120; i++) g.rod((R() - 0.5) * 190, 0.01, (R() - 0.5) * 190, 1 + R() * 5, 1 + R() * 5, 0.03, i % 2 ? '#d89c54' : '#e8b872');
    for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, r = 104 + R() * 26, h = 12 + R() * 30, w = 9 + R() * 12; for (let k = 0; k < 4; k++) f.add(new THREE.CylinderGeometry(w * (1 - k * 0.13), w * (1.04 - k * 0.13), h / 4, 7), ['#b8542e', '#d07038', '#a84a2a', '#e08848'][k], Math.cos(a) * r, h * (k + 0.5) / 4, Math.sin(a) * r, { ry: i }); }
    for (const [x, z] of [[-60, -66], [70, -50]]) { f.add(new THREE.CylinderGeometry(5, 20, 26, 9), '#6a3a30', x * 2, 13, z * 2).add(new THREE.CylinderGeometry(5, 5, 1, 9), '#ff7a2c', x * 2, 26, z * 2); }
    for (let i = 0; i < 46; i++) { const x = (R() - 0.5) * 176, z = (R() - 0.5) * 176; if (Math.hypot(x, z) < 20) continue; const k = 0.8 + R(); if (i % 3) { f.add(new THREE.CylinderGeometry(0.3 * k, 0.45 * k, 5 * k, 7), '#8a5a34', x, 2.5 * k, z); for (let j = 0; j < 7; j++) f.add(new THREE.ConeGeometry(0.4 * k, 3 * k, 4), '#5a9a42', x + Math.cos(j * 0.9) * 1.3 * k, 5 * k, z + Math.sin(j * 0.9) * 1.3 * k, { rz: -Math.cos(j * 0.9) * 1.9, rx: Math.sin(j * 0.9) * 1.9 }); } else g.pill(x, 1.1 * k, z, 0.22 * k, 1.6 * k, '#f4ead0', { rz: 1.2, ry: i }).pill(x + 1, 0.9 * k, z + 0.7, 0.16 * k, 2 * k, '#f4ead0', { rz: 0.4 }); }
    // ramps: u runs 0..len up the slope
    const ramps = [[0, 30, 0, 12, 9, 4], [-40, 0, -1.57, 13, 9, 4.6], [42, -8, 1.57, 12, 9, 4.4], [0, -46, Math.PI, 15, 10, 6], [-52, 52, 2.3, 11, 8, 3.4], [54, 50, -2.3, 11, 8, 3.4]].map(([x, z, a, len, w, h]) => ({ x, z, a, len, w, h, s: Math.sin(a), c: Math.cos(a) }));
    for (const r of ramps) { const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(r.len, 0), new THREE.Vector2(r.len, r.h)]), q = new THREE.ExtrudeGeometry(sh, { depth: r.w, bevelEnabled: false }).translate(0, 0, -r.w / 2).rotateY(-Math.PI / 2), m = new Mold().add(q, '#8a4ae8'); for (let i = 0; i < 4; i++) { const u = (i + 0.7) / 4 * r.len; m.box(0, u * r.h / r.len + 0.04, u, r.w * 0.5, 0.06, 0.8, '#ffd24a', { rx: -Math.atan2(r.h, r.len) }); } const o = G.add(m); o.position.set(r.x, 0, r.z); o.rotation.y = r.a; }
    G.add(g); G.add(f, matFacet);
    const ground = (x, z) => { let y = 0; for (const r of ramps) { const dx = x - r.x, dz = z - r.z, u = dx * r.s + dz * r.c, v = dx * r.c - dz * r.s; if (u > 0 && u < r.len && Math.abs(v) < r.w / 2) y = Math.max(y, u * r.h / r.len); } return y; };
    const hoops = ramps.slice(0, 4).map(r => { const m = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.35, 8, 30), new THREE.MeshBasicMaterial({ color: '#ff7a2c' })), d = r.len + 11; m.position.set(r.x + r.s * d, r.h + 3.2, r.z + r.c * d); m.rotation.y = r.a; G.scene.add(m); return { m, cool: 0 }; });

    // 8 racks of 10 giant pins
    const pinM = new Mold().add(new THREE.LatheGeometry([[0, 0], [0.5, 0], [0.72, 0.7], [0.66, 1.3], [0.34, 2], [0.3, 2.3], [0.4, 2.65], [0.28, 2.95], [0, 3.05]].map(p => new THREE.Vector2(...p)), 14), '#fffaf0').rod(0, 2.08, 0, 0.35, 0.37, 0.13, '#e8322a').rod(0, 2.3, 0, 0.33, 0.33, 0.1, '#e8322a');
    const racks = [[24, 24], [-26, 22], [-22, -26], [26, -30], [-66, 20], [66, 14], [20, 66], [-16, -74]], pins = [], PI = G.inst(pinM, 80);
    racks.forEach(([x, z], k) => { const a = Math.atan2(x, z); for (let r = 0; r < 4; r++) for (let c = 0; c <= r; c++) { const u = r * 1.7, v = (c - r / 2) * 1.95; pins.push({ k, x: x + Math.sin(a) * u + Math.cos(a) * v, z: z + Math.cos(a) * u - Math.sin(a) * v, y: 0, up: true, rx: 0, rz: 0 }); } });
    pins.forEach((p, i) => PI.set(i, p.x, 0, p.z));

    // the T. rex
    const rex = new THREE.Group(); G.scene.add(rex); const rp = (m, x, y, z, par = rex) => { const o = new THREE.Group(); o.position.set(x, y, z); o.add(m.mesh(matFacet)); par.add(o); return o; }, gr = '#5a9a5a', gl = '#c8d890';
    const rb = rp(new Mold().ball(0, 0, 0, 1.9, gr, { s: [0.85, 0.95, 1.35] }).ball(0, -0.35, 0.5, 1.6, gl, { s: [0.75, 0.85, 1.2] }).cone(0, 0.2, -4, 1.1, 5.4, gr, { rx: -1.65 }).ball(-1.1, -0.2, 1.7, 0.3, gr).ball(1.1, -0.2, 1.7, 0.3, gr).box(-1.1, -0.6, 2, 0.2, 0.7, 0.2, gr).box(1.1, -0.6, 2, 0.2, 0.7, 0.2, gr), 0, 5, 0);
    for (let i = 0; i < 6; i++) rb.children[0].parent.add(new Mold().cone(0, 1.9 - Math.abs(i - 2) * 0.28, 1.4 - i * 0.9, 0.3, 0.9, '#e8742a').mesh(matFacet));
    const rh = rp(new Mold().pill(0, 0, -0.2, 0.75, 1, gr, { rx: 0.7 }).box(0, 1, 1.3, 1.5, 1.1, 2.3, gr).box(-0.5, 1.65, 0.7, 0.4, 0.4, 0.6, gr).box(0.5, 1.65, 0.7, 0.4, 0.4, 0.6, gr).ball(-0.72, 1.6, 0.9, 0.17, '#ffd24a').ball(0.72, 1.6, 0.9, 0.17, '#ffd24a').box(0, 0.43, 1.5, 1.35, 0.14, 1.9, '#fff'), 0, 1.3, 1.9, rb), jaw = rp(new Mold().box(0, -0.15, 0.9, 1.3, 0.35, 2, gr).box(0, 0.06, 0.95, 1.1, 0.12, 1.7, '#c8384a'), 0, 0.25, 0.4, rh);
    const rl = [-1, 1].map(s => rp(new Mold().ball(0, -0.4, 0, 0.95, gr, { s: [0.7, 1.4, 1] }).box(0, -2.3, -0.2, 0.55, 2.4, 0.6, gr).box(0, -3.5, 0.35, 0.85, 0.5, 1.7, gr), s * 1.15, 3.8, 0));
    const X = { x: -8, z: 48, yaw: 0, hp: 3, down: 0, hit: 0, goal: [30, 40] };

    // the Camaro, with Levi standing out of the roof
    const mkCar = (L, red) => { const car = new THREE.Group(); G.scene.add(car);
    const cb = new THREE.Group(); car.add(cb); cb.add(new Mold().box(0, 0.62, 0, 1.95, 0.45, 4.4, red).box(0, 0.88, 1.25, 1.8, 0.2, 1.8, red).box(0, 1.12, -0.45, 1.65, 0.5, 1.9, '#2a3040').box(0, 1.38, -0.5, 1.5, 0.08, 1.4, red).box(0, 0.92, -1.75, 1.85, 0.26, 0.9, red).box(0, 1.28, -2.05, 1.9, 0.08, 0.4, '#24242c').box(-0.8, 1.13, -2.05, 0.08, 0.3, 0.3, '#24242c').box(0.8, 1.13, -2.05, 0.08, 0.3, 0.3, '#24242c').box(-0.35, 0.99, 0.95, 0.3, 0.03, 2.3, '#14101a').box(0.35, 0.99, 0.95, 0.3, 0.03, 2.3, '#14101a').box(0, 0.66, 2.2, 1.5, 0.24, 0.1, '#14101a').ball(-0.72, 0.72, 2.2, 0.15, '#fff6c0').ball(0.72, 0.72, 2.2, 0.15, '#fff6c0').box(0, 0.75, -2.22, 1.6, 0.14, 0.06, '#ff5a3c').box(0, 1.15, 1.1, 0.5, 0.25, 0.7, '#8a90a4').mesh(matWorld));
    const wh = [[-1, 1.35], [1, 1.35], [-1, -1.35], [1, -1.35]].map(([x, z]) => { const o = new THREE.Group(), r = new THREE.Group(); r.add(new Mold().rod(0, 0, 0, 0.44, 0.44, 0.36, '#1c1c22', { rz: Math.PI / 2 }).rod(x * 0.05, 0, 0, 0.25, 0.25, 0.34, '#c9ccd8', { rz: Math.PI / 2 }).box(x * 0.2, 0, 0, 0.05, 0.42, 0.1, '#8a90a4').mesh(matWorld)); o.add(r); o.position.set(x * 0.95, 0.44, z); car.add(o); return { o, r, f: z > 0 }; });
    car.add(L.root); L.root.position.set(0, 0.55, -0.45); return { car, cb, wh }; }, L = G.person(this.id), { car, cb, wh } = mkCar(L, '#d43b2f');
    const skid = G.inst(new THREE.PlaneGeometry(0.36, 1).rotateX(-Math.PI / 2), 160, { mat: new THREE.MeshBasicMaterial({ color: '#6a4a30', transparent: true, opacity: 0.5, depthWrite: false }), cast: false }); let si = 0;
    const C = { x: 0, y: 0, z: -4, vx: 0, vy: 0, vz: 0, yaw: 0, air: 0, pitch: 0, roll: 0, steer: 0 };
    let time = 90 + U.a * 2, score = 0, nitro = 100, drift = 0, camY = 0, jumpBest = 0, kx = 0, kz = 0; const left = racks.map(() => 10);
    const add = (n, text, x, y, z, s = 30, far) => { score += n; if (!far) G.share('s', n); G.pop(`${text} +${n}`, x, y, z, s, '#ffd24a', 1.1); };
    function fall(p, vx, vz, far) { if (!far) G.share('p', pins.indexOf(p), vx, vz); const a = rand(-0.5, 0.5), k = rand(0.5, 0.95); Object.assign(p, { up: false, y: 0.6, vx: (vx * Math.cos(a) - vz * Math.sin(a)) * k, vz: (vz * Math.cos(a) + vx * Math.sin(a)) * k, vy: rand(4, 10), wx: rand(-9, 9), wz: rand(-9, 9), life: 3.5 }); left[p.k]--; score += 10 + U.w; Sfx.hit(); G.shake(0.12); if (!left[p.k]) { G.banner('STRIKE!'); add(100, 'Strike', p.x, 4, p.z, 40, true); Sfx.coin(); G.slow(0.35, 0.3); } }
    function bite() { if (X.hp <= 0) return; X.hp--; X.hit = 1.6; Sfx.screech(); G.shake(0.8); add(200, ['EXTINCT!', 'Oonga!', 'Boonga!'][X.hp], X.x, 9, X.z, 42, true); G.burst(X.x, 4, X.z, 30, ['#ffd24a', '#fff', '#5a9a5a'], 9, 0.4); if (!X.hp) { add(300, 'T. REX DOWN', X.x, 11, X.z, 46, true); G.banner('EXTINCT'); } }
    return {
      side: {
        body: car, timed: true, angle: [3, 4, 5], flat: [8], tag: 4, tagSize: 1.5, me: () => [C.x, C.y, C.z, C.yaw, C.pitch, C.roll, C.steer, C.vx * Math.sin(C.yaw) + C.vz * Math.cos(C.yaw), G.in.a && nitro > 0], clock: v => (v === undefined ? time : (time = v)),
        craft(m) { const k = mkCar(m.q, m.who === 'levi' ? '#8a2ae8' : COLORS[m.who]); m.wh = k.wh; m.cb = null; m.tilt = r => { k.cb.rotation.z = r; }; return k.car; },
        show(m, a, dt, t) { m.body.position.set(a[0], a[1], a[2]); m.body.rotation.set(a[4], a[3], 0, 'YXZ'); m.tilt(a[5]); for (const w of m.wh) { w.r.rotation.x += a[7] * dt * 2; if (w.f) w.o.rotation.y = -a[6] * 0.45; } m.q.pose(dt, t, { speed: 0, spikeT: -1, set: a[8] ? { ar: -2.9, al: -2.9, arz: -0.3, alz: 0.3 } : { ar: -1.2, al: -1.2, tx: 0.1 } }); if (a[8]) G.burst(a[0] - Math.sin(a[3]) * 2.3, a[1] + 0.5, a[2] - Math.cos(a[3]) * 2.3, 2, ['#4adbe8', '#ffffff', '#ff7a2c'], 2, 0.35, -2); },
        on([k, i, x, z]) { if (k === 'p' && pins[i] && pins[i].up) fall(pins[i], clamp(x, -60, 60), clamp(z, -60, 60), true); else if (k === 's') score += clamp(i, 0, 1000); else if (k === 'x') bite(); },
        sync: () => [score, X.x, X.z, X.yaw, X.hp], put(a) { score = Math.max(score, a[0]); X.x += (a[1] - X.x) * 0.4; X.z += (a[2] - X.z) * 0.4; X.yaw += wrap(a[3] - X.yaw) * 0.4; X.hp = Math.min(X.hp, a[4]); },
        rise(a) { C.x = a[0] * 0.9; C.z = a[2] * 0.9; C.y = a[1] + 1; C.vx = C.vz = 0; },
      },
      state: { C, road: { ground, keep(b) { const r = Math.hypot(b.x, b.z); if (r > EDGE) { b.x *= EDGE / r; b.z *= EDGE / r; b.bump(-b.x / EDGE, -b.z / EDGE); } } }, fall, add, pins, X, hoops, racks, left, ramps, get score() { return score; }, get time() { return time; } },
      update(dt, t) {
        const I = G.in; time -= dt;
        const fx = Math.sin(C.yaw), fz = Math.cos(C.yaw), sp = C.vx * fx + C.vz * fz, lat = C.vx * fz - C.vz * fx, grd = C.y <= ground(C.x, C.z) + 0.05;
        const boost = I.a && nitro > 0; nitro = clamp(nitro + dt * (boost ? -38 * (1 - U.s * 0.07) : 9 + U.s), 0, 100);
        const gas = Math.abs(I.y) < 0.2 && Math.abs(I.x) > 0.3 ? 0.6 : I.y;
        if (grd) {
          const acc = (gas > 0 ? gas * 24 : gas * (sp > 1 ? 42 : 14)) + (boost ? 34 : 0), max = (boost ? 47 : 31) * (1 + U.r * 0.02), grip = I.b ? 1.3 : 6.5;
          const ns = clamp(sp + acc * dt - sp * dt * 0.55, -12, Math.max(max, sp - dt * 20)), nl = lat * Math.exp(-dt * grip);
          C.vx = fx * ns + fz * nl; C.vz = fz * ns - fx * nl;
          C.steer = damp(C.steer, I.x, 9, dt); C.yaw -= C.steer * dt * (I.b ? 2.9 : 2.1) * clamp(sp / 9, -1, 1);
          if (Math.abs(lat) > 5) { drift += dt * Math.abs(lat); for (const s of [-1, 1]) { skid.set(si, C.x - fx * 1.3 + fz * s, C.y + 0.03, C.z - fz * 1.3 - fx * s, 0, Math.atan2(C.vx, C.vz), 0); si = (si + 1) % 160; } if (Math.random() < 0.5) G.burst(C.x - fx * 2, C.y + 0.2, C.z - fz * 2, 2, ['#f0d0a0', '#e0b880'], 3, 0.4, -1); }
          else { if (drift > 16) add(Math.round(drift / 2) * 5, 'Drift', C.x, C.y + 3, C.z); drift = 0; }
        } else C.yaw -= I.x * dt * 0.8;
        C.x += C.vx * dt; C.z += C.vz * dt; C.vy -= 24 * dt; C.y += C.vy * dt;
        const gy = ground(C.x, C.z);
        if (gy - C.y > 0.9) { C.x -= C.vx * dt * 2; C.z -= C.vz * dt * 2; C.vx *= -0.4; C.vz *= -0.4; G.shake(0.5); Sfx.heavy(); }
        else if (C.y <= gy) {
          if (C.air > 0.55) { const n = Math.round(C.air * 10) * 10; jumpBest = Math.max(jumpBest, C.air); add(n, C.air > 1.5 ? 'HUGE AIR' : 'Air', C.x, C.y + 3, C.z, 34); G.shake(0.5); Sfx.stomp(); G.burst(C.x, gy, C.z, 22, ['#f0d0a0', '#e0b880'], 7, 0.5); }
          const rise = (gy - (C.gy === undefined ? gy : C.gy)) / dt; C.y = gy; C.vy = clamp(rise, 0, 16); C.air = 0;
        } else C.air += dt;
        C.gy = gy;
        const r = Math.hypot(C.x, C.z); if (r > EDGE) { C.x *= EDGE / r; C.z *= EDGE / r; const n = (C.vx * C.x + C.vz * C.z) / EDGE; if (n > 0) { C.vx -= C.x / EDGE * n * 1.6; C.vz -= C.z / EDGE * n * 1.6; } if (n > 6) { G.shake(0.4); Sfx.hit(); } }
        // pose the car on the ground ahead and behind it
        const tp = grd ? -Math.atan2(ground(C.x + fx * 1.4, C.z + fz * 1.4) - ground(C.x - fx * 1.4, C.z - fz * 1.4), 2.8) : clamp(-C.vy * 0.03, -0.5, 0.45); C.pitch = damp(C.pitch, tp, 9, dt); C.roll = damp(C.roll, grd ? clamp(-lat * 0.02, -0.18, 0.18) : 0, 7, dt);
        car.position.set(C.x, C.y, C.z); car.rotation.set(C.pitch, C.yaw, 0, 'YXZ'); cb.rotation.z = C.roll; for (const w of wh) { w.r.rotation.x += sp * dt * 2; if (w.f) w.o.rotation.y = -C.steer * 0.45; }
        L.pose(dt, t, { speed: 0, spikeT: -1, set: C.air > 0.3 || boost ? { ar: -2.9, al: -2.9, arz: -0.3, alz: 0.3, tx: -0.1 } : { ar: -1.2, al: -1.2, tx: 0.1 } });
        if (boost) { G.burst(C.x - fx * 2.3, C.y + 0.5, C.z - fz * 2.3, 2, ['#4adbe8', '#ffffff', '#ff7a2c'], 2, 0.35, -2); if (!this.bo) Sfx.special(); } this.bo = boost;
        const v = Math.hypot(C.vx, C.vz);
        pins.forEach((p, i) => {
          if (p.gone) return;
          if (p.up) { if (Math.abs(C.y) < 2.6 && Math.hypot(C.x - p.x, C.z - p.z) < 1.9 && v > 4) fall(p, C.vx, C.vz); return; }
          p.vy -= 22 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.wx * dt; p.rz += p.wz * dt; if (p.y < 0.5) { p.y = 0.5; p.vy *= -0.4; p.vx *= 0.75; p.vz *= 0.75; p.wx *= 0.7; p.wz *= 0.7; }
          for (const q of pins) if (q.up && q.k === p.k && Math.hypot(q.x - p.x, q.z - p.z) < 1.35 && Math.hypot(p.vx, p.vz) > 2) fall(q, p.vx * 0.9, p.vz * 0.9);
          p.life -= dt; if (p.life < 0) { p.gone = true; PI.hide(i); } else PI.set(i, p.x, p.y, p.z, p.rx, 0, p.rz, Math.min(1, p.life));
        });
        for (const h of hoops) { h.cool -= dt; h.m.material.color.set(h.cool > 0 ? '#8a8a94' : Math.sin(t * 20) > 0 ? '#ff7a2c' : '#ffb04a'); if (h.cool <= 0) { if (Math.random() < 0.4) { const a = rand(0, TAU); G.burst(h.m.position.x + Math.cos(a) * 4.3 * Math.cos(h.m.rotation.y), h.m.position.y + Math.sin(a) * 4.3, h.m.position.z - Math.cos(a) * 4.3 * Math.sin(h.m.rotation.y), 1, ['#ff7a2c', '#ffd24a'], 1, 0.4, -4); } if (Math.hypot(C.x - h.m.position.x, C.y + 0.8 - h.m.position.y, C.z - h.m.position.z) < 4.6) { h.cool = 12; add(150, 'FLAMING HOOP', C.x, C.y + 3, C.z, 38); Sfx.buy(); nitro = 100; } } }
        // rex wanders, roars, and gets flattened at speed
        X.hit -= dt; if (X.hp > 0) { const dx = X.goal[0] - X.x, dz = X.goal[1] - X.z; if (Math.hypot(dx, dz) < 5) X.goal = [rand(-55, 55), rand(-55, 55)]; X.yaw += wrap(Math.atan2(dx, dz) - X.yaw) * dt * 1.5; if (X.hit <= 0) { X.x += Math.sin(X.yaw) * dt * 5.5; X.z += Math.cos(X.yaw) * dt * 5.5; }
          const d = Math.hypot(C.x - X.x, C.z - X.z); if (d < 3.4 && C.y < 5 && X.hit <= 0) { if (v > 20) { bite(); G.share('x'); G.slow(0.3, 0.2); } else { const n = (C.x - X.x) / d, m = (C.z - X.z) / d; C.vx = n * 15; C.vz = m * 15; X.hit = 0.6; Sfx.heavy(); G.pop('Faster!', X.x, 9, X.z, 32); } } }
        else X.down = Math.min(1, X.down + dt * 1.3);
        const w = Math.sin(t * 4.4); rex.position.set(X.x, X.down ? 0.3 : Math.abs(w) * 0.25, X.z); rex.rotation.set(0, X.yaw, X.down * 1.5 + (X.hit > 0.8 ? Math.sin(t * 40) * 0.08 : 0), 'YXZ'); rl.forEach((l, i) => { l.rotation.x = X.hit > 0 || X.down ? 0 : (i ? -w : w) * 0.55; }); jaw.rotation.x = 0.25 + Math.max(0, Math.sin(t * 1.4)) * 0.5; rh.rotation.y = Math.sin(t * 0.9) * 0.3;
        // chase camera looks where the car is going, not just where it points
        if (G.side) for (const m of G.side.up) { const dx = C.x - m.at[0], dz = C.z - m.at[2], d = Math.hypot(dx, dz) || 1; if (d < 3 && Math.abs(C.y - m.at[1]) < 2) { C.x += dx / d * (3 - d); C.z += dz / d * (3 - d); const n = (C.vx * dx + C.vz * dz) / d; if (n < 0) { C.vx -= dx / d * n * 1.5; C.vz -= dz / d * n * 1.5; if (n < -6) { G.shake(0.4); Sfx.heavy(); G.pop('CRUNCH!', C.x, C.y + 3, C.z, 30); } } } }
        kx = damp(kx, v > 3 ? C.vx / v : fx, 4, dt); kz = damp(kz, v > 3 ? C.vz / v : fz, 4, dt); if (t < 0.1) { kx = fx; kz = fz; } const l = Math.hypot(kx, kz) || 1, d = (innerWidth < innerHeight ? 13 : 10) + v * 0.07; camY = damp(camY, C.y, 6, dt);
        G.camera.position.set(C.x - kx / l * d, camY + 4.4, C.z - kz / l * d); G.camera.lookAt(C.x + kx * 3, camY + 1.6, C.z + kz * 3); G.focus.set(C.x, 0, C.z); G.zoom = damp(G.zoom, boost ? 1.16 : 1, 5, dt); G.resize();
        G.stat(`${score}\n${Math.max(0, Math.ceil(time))}s`); G.bar(nitro / 100, 'Nitro', '#4adbe8'); G.dim('a', nitro < 2);
        if (time <= 0) { const n = score >= 2200 ? 3 : score >= 1150 ? 2 : score >= 450 ? 1 : 0, m = `${score} points. ${80 - left.reduce((a, b) => a + b, 0)} pins, best air ${jumpBest.toFixed(1)}s${X.hp ? '' : ', and one extinct T. rex'}.`; if (n) G.win(n, m + (n < 3 ? ' Nitro into the rex is worth the most.' : '')); else G.lose(m + ' Drive through the bowling pins to get started.'); }
      },
    };
  },
};
