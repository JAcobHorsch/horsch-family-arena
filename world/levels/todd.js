// Todd, five stories tall on pure sugar, flattens a city made of candy.
import * as THREE from 'three';
import { Mold, matWorld } from '../art.js';
import { G, Walker, rand, clamp, seeded, TAU } from '../engine.js';
import { walk } from '../side.js';

export default {
  id: 'todd', title: 'Sugar Rush', kind: 'Giant smash-up', music: 'boss',
  line: '"I had one donut. ONE."',
  goal: 'Flatten the candy city before the sugar crash. Donut shops top you back up.',
  tip: 'Left thumb stomps around. Smash punches. Needles hit everything nearby but burn sugar.',
  keysTip: 'WASD to stomp, drag to look, Space to smash, K for needles.',
  controls: { stick: true, look: true, a: 'Smash', b: 'Needles' },
  build() {
    const U = G.up;
    G.sky({ top: '#6ec6f0', hor: '#ffd6e8', fog: [40, 120], clouds: 50, cloudTint: '#ffc9e0', shadow: 24 });
    const R = seeded(11), N = 9, GAP = 5.2, half = (N * GAP) / 2, CANDY = ['#ff9ac2', '#9fe0d0', '#ffe08a', '#c9a8f0', '#ffb48a', '#a8d4ff'];
    const g = new Mold();
    g.box(0, -0.25, 0, 130, 0.5, 130, '#b8e8a0').box(0, -0.02, 0, N * GAP + 4, 0.06, N * GAP + 4, '#8a6a7e');
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) g.box((i - 4) * GAP, 0.03, (j - 4) * GAP, 3.7, 0.1, 3.7, '#f4e4ea');
    for (let i = 0; i <= N; i++) for (let k = -24; k < 24; k += 1.3) { const p = (i - 4.5) * GAP; g.box(p, 0.02, k, 0.07, 0.03, 0.6, '#fff3c0').box(k, 0.02, p, 0.6, 0.03, 0.07, '#fff3c0'); }
    for (let i = 0; i < 34; i++) { const a = i / 34 * TAU, r = 33 + R() * 14, h = 4 + R() * 5; g.rod(Math.cos(a) * r, h / 2, Math.sin(a) * r, 0.22, 0.22, h, '#fff').add(new THREE.CylinderGeometry(1.7, 1.7, 0.5, 18), CANDY[i % 6], Math.cos(a) * r, h + 1.2, Math.sin(a) * r, { rx: Math.PI / 2, ry: 0 }).add(new THREE.TorusGeometry(1.05, 0.16, 6, 18), '#fff', Math.cos(a) * r, h + 1.2, Math.sin(a) * r, { s: [1, 1, 2] }); }
    G.add(g);

    const windows = G.tex(64, 64, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { c.fillStyle = '#7a5a8a'; c.fillRect(7 + x * 32, 8 + y * 32, 18, 19); c.fillStyle = '#ffe9a0'; c.fillRect(9 + x * 32, 10 + y * 32, 14, 15); } });
    const wall = new THREE.MeshLambertMaterial({ map: windows });
    const MAX = 130;
    const body = G.inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), MAX, { mat: wall, tint: true });
    const frost = new Mold().box(0, 0.06, 0, 1.1, 0.16, 1.1, '#fff'); for (let i = 0; i < 12; i++) { const s = i % 4, k = Math.floor(i / 4) * 0.35 - 0.35; frost.add(new THREE.IcosahedronGeometry(0.11, 0), '#fff', s < 2 ? (s ? 0.53 : -0.53) : k, -0.03 - (i % 3) * 0.05, s < 2 ? k : s === 2 ? 0.53 : -0.53, { s: [1, 1.6, 1] }); }
    const roof = G.inst(frost, MAX, { tint: true });
    const donutM = new Mold().add(new THREE.TorusGeometry(0.75, 0.36, 10, 22), '#d99a5a', 0, 0, 0).add(new THREE.TorusGeometry(0.75, 0.37, 10, 22), '#ff7ab0', 0, 0, 0.07);
    for (let i = 0; i < 16; i++) donutM.box(Math.cos(i * 2.4) * (0.6 + (i % 3) * 0.15), Math.sin(i * 2.4) * (0.6 + (i % 3) * 0.15), 0.42, 0.13, 0.04, 0.04, CANDY[i % 6], { rz: i });
    const donuts = G.inst(donutM, 16);

    const T = new Walker(this.id, { z: GAP * 0.5, x: GAP * 0.5, floor: 0, speed: 5.6, dist: 6.2, pitch: 0.24, grav: 24 });
    const bld = [];
    let shops = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const shop = (i * 7 + j * 3) % 8 === 0, lots = shop ? 1 : R() < 0.45 ? 1 : 2;
      for (let k = 0; k < lots; k++) {
        const w = lots === 1 ? 2.6 : 1.45, d = lots === 1 ? 2.6 : 2.5, mid = 1 - Math.hypot(i - 4, j - 4) / 6, h = shop ? 1.1 : 0.9 + R() * 1 + Math.max(0, mid) * 2.2 * R();
        const b = { n: bld.length, x: (i - 4) * GAP + (lots === 1 ? 0 : k ? 0.9 : -0.9), z: (j - 4) * GAP, y: h, w, d, h, hp: h > 1.9 ? 2 : 1, c: CANDY[Math.floor(R() * 6)], shop: shop ? shops++ : -1, lean: 0 };
        bld.push(b); T.solids.push(b); body.tint(b.n, b.c); roof.tint(b.n, shop ? '#ff7ab0' : '#fffaf0');
        b.touch = () => { if (b.h < 1.25) hit(b, 1); };
      }
    }
    const draw = b => { body.set(b.n, b.x + rand(-b.lean, b.lean), 0, b.z + rand(-b.lean, b.lean), 0, 0, b.lean * 0.3, b.w, b.h, b.d); roof.set(b.n, b.x, b.h, b.z, 0, 0, b.lean * 0.3, b.w, 1, b.d); if (b.shop >= 0) donuts.set(b.shop, b.x, b.h + 1.15, b.z, 0, G.time + b.n, 0); };
    bld.forEach(draw);

    // rubble with simple bouncing physics
    const RUB = 360, rub = G.inst(new THREE.BoxGeometry(1, 1, 1), RUB, { tint: true, receive: false }), rb = Array.from({ length: RUB }, () => ({ life: 0 }));
    let ri = 0;
    const cars = G.inst(new Mold().box(0, 0.14, 0, 0.3, 0.16, 0.62, '#fff').box(0, 0.27, -0.03, 0.26, 0.13, 0.32, '#4a5a7a'), 44, { tint: true }), car = [];
    for (let i = 0; i < 44; i++) { const lane = (Math.floor(R() * 10) - 4.5) * GAP, dir = R() < 0.5 ? 1 : -1; car.push({ along: R() < 0.5, lane: lane + dir * 0.35, p: rand(-half, half), v: dir * (1.4 + R() * 1.8), on: true }); cars.tint(i, CANDY[i % 6]); }
    const heliM = new Mold().ball(0, 0, 0, 0.3, '#5c4ae8', { s: [1, 0.9, 1.5] }).box(0, 0.05, -0.6, 0.08, 0.1, 0.7, '#5c4ae8').box(0, 0.3, 0, 1.3, 0.03, 0.1, '#ffffff').box(0, 0.3, 0, 0.1, 0.03, 1.3, '#fff').ball(0, 0.02, 0.3, 0.2, '#bfeaff');
    const helis = [0, 1, 2, 3, 4].map(i => { const m = G.add(heliM); m.position.set(0, -50, 0); return { m, a: i * 1.26, hp: 1, cool: 3 + i, back: 6 + i * 5 }; });
    const shots = [], marsh = G.inst(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 10), 20);

    let sugar = 100, down = 0, swing = 0, swingT = 0, struck = false, needle = 0, combo = 0;
    const need = G.inst(new THREE.ConeGeometry(0.05, 0.9, 5).rotateX(Math.PI / 2), 40, { mat: new THREE.MeshBasicMaterial({ color: '#bff4ff' }), cast: false });
    function hit(b, dmg, far) {
      if (b.off) return;
      b.hp -= dmg; b.lean = 0.16; G.shake(0.12);
      if (b.hp > 0) { Sfx.hit(); G.pop('Crack!', b.x, b.h + 0.4, b.z, 22); return; }
      b.off = true; down++; combo++; if (!far) G.share('b', b.n);
      body.hide(b.n); roof.hide(b.n); Sfx.heavy(); G.shake(0.25);
      const n = Math.round(6 + b.h * 4);
      for (let i = 0; i < n; i++) { const q = rb[ri]; const s = rand(0.16, 0.5), a = rand(0, TAU); Object.assign(q, { x: b.x + rand(-0.5, 0.5) * b.w, y: rand(0.2, b.h), z: b.z + rand(-0.5, 0.5) * b.d, vx: Math.cos(a) * rand(1, 4.5) + T.vx * 0.5, vy: rand(2, 7), vz: Math.sin(a) * rand(1, 4.5) + T.vz * 0.5, r: rand(0, 6), s, life: rand(3, 6) }); rub.tint(ri, i % 3 ? b.c : '#fffaf0'); ri = (ri + 1) % RUB; }
      G.burst(b.x, 0.4, b.z, 12, ['#ffffff', b.c, '#ffe9f2'], 4, 0.26, 2);
      if (b.shop >= 0) { donuts.hide(b.shop); sugar = Math.min(100, sugar + 26); Sfx.coin(); G.pop('SUGAR!', b.x, b.h + 1.5, b.z, 38, '#ff9ac2'); }
      else if (combo % 5 === 0) G.pop(['Timber!', 'Delicious!', 'Oops!', 'Respect!'][combo / 5 % 4 | 0], b.x, b.h + 0.8, b.z, 32, '#ffd24a');
      if (down >= bld.length) G.win(3, `All ${bld.length} buildings. There is no city left. Nap time.`);
    }
    return {
      side: {
        ...walk(T, { extra: () => needle > 0 }), on([k, i]) { if (k === 'b' && bld[i]) hit(bld[i], 99, true); },
        rise(a) { sugar = 55; T.pose = {}; swing = 0; T.p.root.rotation.x = 0; T.place(a[0] + 1, 0, a[2] + 1, a[3]); },
      },
      state: { get down() { return down; }, get sugar() { return sugar; }, bld, T, hit, giveSugar(n) { sugar = Math.min(100, sugar + n); } },
      update(dt, t) {
        const I = G.in;
        if (I.aHit && !swing) { swing = T.last = (T.last || 0) % 3 + 1; swingT = 0; struck = false; }
        if (swing) {
          swingT += dt / (swing === 3 ? 0.5 : 0.36);
          if (!struck && swingT > 0.36) {
            struck = true; const big = swing === 3, r = (big ? 3.1 : 1.9) + U.w * 0.1, fx = T.x + Math.sin(T.yaw) * (big ? 0.8 : 1.3), fz = T.z + Math.cos(T.yaw) * (big ? 0.8 : 1.3);
            for (const b of bld) if (!b.off && Math.hypot(clamp(fx, b.x - b.w / 2, b.x + b.w / 2) - fx, clamp(fz, b.z - b.d / 2, b.z + b.d / 2) - fz) < r - 0.7) hit(b, big ? 2 : 1);
            if (big) { Sfx.stomp(); G.shake(0.4); G.burst(fx, 0.1, fz, 16, ['#f4e4ea', '#c9a8b8'], 6, 0.2); }
          }
          if (swingT >= 1) swing = 0;
        }
        if (I.bHit) {
          if (sugar > 22 && needle <= 0) { sugar -= 10 - U.s * 0.9; needle = 0.5; Sfx.special(); G.shake(0.3); G.pop('DIABETES CRY!', T.x, 2.6, T.z, 34, '#bff4ff'); for (const b of bld) if (Math.hypot(b.x - T.x, b.z - T.z) < 6.2 * (1 + U.r * 0.07)) hit(b, 2); for (const h of helis) if (h.up) { h.up = false; h.back = 9; G.burst(h.m.position.x, h.m.position.y, h.m.position.z, 14, ['#ffd24a', '#ff7a2c', '#5c4ae8'], 5, 0.2); } }
          else Sfx.denied();
        }
        needle -= dt;
        for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, d = (0.5 - needle) * 14; if (needle > 0) need.set(i, T.x + Math.sin(a) * d, 0.5 + (i % 4) * 0.45, T.z + Math.cos(a) * d, 0, a, 0); else if (needle > -0.1) need.hide(i); }
        T.pose = { swing, swingT };
        T.update(dt, { noJump: true, speed: swing ? 0.5 : 1 });
        T.x = clamp(T.x, -half - 3, half + 3); T.z = clamp(T.z, -half - 3, half + 3);
        if (T.on && Math.hypot(T.vx, T.vz) > 2) { T.rum = (T.rum || 0) + dt; if (T.rum > 0.34) { T.rum = 0; G.shake(0.07); Sfx.stomp(); } }
        for (const b of bld) if (!b.off) { if (b.lean > 0) { b.lean = Math.max(0, b.lean - dt * 0.5); draw(b); } else if (b.shop >= 0) draw(b); }
        for (let i = 0; i < RUB; i++) {
          const q = rb[i]; if (q.life <= 0) continue;
          q.life -= dt; q.vy -= 18 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
          if (q.y < q.s / 2) { q.y = q.s / 2; q.vy *= -0.35; q.vx *= 0.7; q.vz *= 0.7; } else q.r += dt * 6;
          const k = q.s * Math.min(1, q.life * 2); if (q.life <= 0) rub.hide(i); else rub.set(i, q.x, q.y, q.z, q.r, q.r * 0.7, 0, k);
        }
        car.forEach((c, i) => {
          if (!c.on) return;
          c.p += c.v * dt * 1.6; if (Math.abs(c.p) > half) c.p = -Math.sign(c.p) * half;
          const x = c.along ? c.lane : c.p, z = c.along ? c.p : c.lane;
          cars.set(i, x, 0.03, z, 0, c.along ? (c.v > 0 ? 0 : Math.PI) : (c.v > 0 ? Math.PI / 2 : -Math.PI / 2), 0);
          if (Math.hypot(x - T.x, z - T.z) < 0.5) { c.on = false; cars.set(i, x, 0.03, z, 0, 1, 0, 1.3, 0.15, 1.3); Sfx.hit(); G.pop('Beep!', x, 0.6, z, 20); G.burst(x, 0.2, z, 6, ['#ffd24a', '#aaa'], 3, 0.09); }
        });
        helis.forEach((h, i) => {
          if (!h.up) { h.back -= dt; h.m.position.y = Math.max(-50, h.m.position.y - dt * 20); if (h.back <= 0) { h.up = true; h.r = 30; h.cool = 2; } return; }
          h.a += dt * 0.5; h.r += (4.6 + i * 0.5 - h.r) * dt * 0.8;
          h.m.position.set(T.x + Math.cos(h.a) * h.r, 2.3 + Math.sin(t * 2 + i) * 0.3 + i * 0.15, T.z + Math.sin(h.a) * h.r); h.m.rotation.y = Math.atan2(T.x - h.m.position.x, T.z - h.m.position.z);
          if (struck && swing === 3 && swingT < 0.5 && h.r < 5.4) { h.up = false; h.back = 8; G.burst(h.m.position.x, h.m.position.y, h.m.position.z, 14, ['#ffd24a', '#ff7a2c'], 5, 0.2); Sfx.die(); return; }
          if ((h.cool -= dt) < 0 && shots.length < 20) { h.cool = rand(2.5, 4.5); const p = h.m.position, d = Math.hypot(T.x - p.x, T.z - p.z); shots.push({ x: p.x, y: p.y, z: p.z, vx: (T.x - p.x) / d * 6, vz: (T.z - p.z) / d * 6, vy: -0.8, life: 2 }); }
        });
        for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (Math.hypot(s.x - T.x, s.z - T.z) < 0.4) { s.life = 0; sugar -= 3; Sfx.step(); G.burst(s.x, s.y, s.z, 6, ['#fff'], 2, 0.13); } if (s.life <= 0) shots.splice(i, 1); }
        for (let i = 0; i < 20; i++) { const s = shots[i]; if (s) marsh.set(i, s.x, s.y, s.z, t * 9, 0, t * 5); else marsh.hide(i); }
        sugar -= dt * (2.4 + down * 0.012) * (1 - U.a * 0.05);
        G.bar(sugar / 100, sugar < 25 ? 'Sugar: CRASHING' : 'Sugar', sugar < 25 ? '#ff5a3c' : '#ff7ab0'); G.dim('b', sugar <= 22);
        G.stat(`${down} of ${bld.length}\nsmashed`);
        if (sugar <= 0) {
          const k = down / bld.length, n = k > 0.7 ? 3 : k > 0.45 ? 2 : k > 0.22 ? 1 : 0, msg = `${down} buildings flattened before the crash.`;
          T.pose = { hurt: 9 }; G.out(n, n ? msg + (n < 3 ? ' Hit more donut shops to keep going.' : '') : msg + ' Donut shops have a giant donut on the roof. Aim for those.');
        }
      },
      over(dt) { T.p.root.rotation.x = Math.max(-1.5, T.p.root.rotation.x - dt * 2.4); },
    };
  },
};
