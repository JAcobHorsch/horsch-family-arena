// Ronathon refuses to buy a minivan. The minivans do not accept this.
import * as THREE from 'three';
import { Mold, matWorld } from '../art.js';
import { G, Walker, rand, clamp, damp, wrap, TAU } from '../engine.js';

export default {
  id: 'ronathon', title: 'Not Buying a Minivan', kind: 'Floating parking lot sumo', music: 'boss', expr: 'rage',
  line: '"I said I was JUST LOOKING!"',
  goal: 'Knock every minivan off the lot. Do not get rammed off yourself.',
  tip: 'Shout when a van is close and facing it. Jump over charging vans so they drive off the edge.',
  keysTip: 'WASD to move, drag to look, Space to jump, K to shout.',
  controls: { stick: true, look: true, a: 'Jump', b: 'SHOUT' },
  build() {
    const U = G.up;
    G.sky({ top: '#3a2a8a', hor: '#ff9a7a', bot: '#6a3a8a', fog: [60, 200], clouds: -45, cloudTint: '#ffc0a8', shadow: 24, stars: 120 });
    const R0 = 15, lot = new THREE.Group(), rings = []; G.scene.add(lot);
    const cols = ['#4a4e5c', '#545868', '#4a4e5c', '#545868'];
    // four rings of asphalt: the outer two break away as the night goes on
    [[0, 6], [6, 9], [9, 12], [12, 15]].forEach(([a, b], k) => {
      const sh = new THREE.Shape().absarc(0, 0, b, 0, TAU); if (a) sh.holes.push(new THREE.Path().absarc(0, 0, a, 0, TAU, true));
      const m = new Mold().add(new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false, curveSegments: 36 }).rotateX(Math.PI / 2), cols[k]);
      if (k) for (let i = 0; i < 12 + k * 4; i++) { const t = i / (12 + k * 4) * TAU; m.box(Math.sin(t) * (a + b) / 2, 0.01, Math.cos(t) * (a + b) / 2, 0.13, 0.03, b - a - 0.7, '#fff6d8', { ry: t }); }
      else m.add(new THREE.TorusGeometry(3.4, 0.14, 4, 40).rotateX(Math.PI / 2), '#ffd24a', 0, 0, 0).add(new THREE.TorusGeometry(1.2, 0.12, 4, 30).rotateX(Math.PI / 2), '#ffd24a');
      const o = m.mesh(matWorld); lot.add(o); rings.push({ o, b, vy: 0, t: -1 });
    });
    const rock = new Mold(); for (let i = 0; i < 26; i++) rock.add(new THREE.DodecahedronGeometry(rand(1.5, 3.4), 0), i % 2 ? '#6a4a5e' : '#7e5a6c', Math.cos(i) * rand(0, 7), -2.5 - i * 0.35, Math.sin(i) * rand(0, 7) * (1 - i / 40)); G.add(rock);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, m = G.add(new Mold().box(0, -1, 0, 6, 1, 6, '#6a4a5e').box(0, 2.5, 0, 0.3, 6, 0.3, '#c9ccd8').ball(0, 5.8, 0, 0.5, '#fff2a8')); m.position.set(Math.cos(a) * 34, rand(-7, 3), Math.sin(a) * 34); const s = G.sign(['0% APR\nFOREVER', 'SEATS 8!', 'SLIDING\nDOORS', 'CUP HOLDERS\nx17', 'FAMILY\nSIZE', 'TRADE IN\nYOUR PRIDE'][i], 5.4, 2.8, ['#e8322a', '#4a86e8', '#37b34a'][i % 3], '#fff', 0.62); s.position.copy(m.position).y += 4; s.lookAt(0, s.position.y, 0); G.scene.add(s); }
    const P = new Walker('ronathon', { speed: 7.4, jump: 10.5, dist: 9.5, pitch: 0.55, auto: 0.35, minPitch: 0.15 }); const floor = { x: 0, y: 0, z: 0, r: R0, h: 1 }; P.solids.push(floor);
    const C = ['#b8c4d8', '#7ab0e8', '#e8b0b0', '#a8d8a8', '#e8d8a0'];
    const mkVan = big => {
      const m = new THREE.Group(), c = big ? '#8a2a8a' : C[Math.floor(rand(0, 5))], k = big ? 1.9 : 1;
      m.add(new Mold().box(0, 0.75, -0.1, 1.7, 0.75, 3.3, c).box(0, 1.35, -0.35, 1.55, 0.65, 2.5, '#2a3446').box(0, 1.7, -0.4, 1.5, 0.1, 2.4, c).box(-0.79, 1.35, 0.2, 0.05, 0.66, 0.12, c).box(0.79, 1.35, 0.2, 0.05, 0.66, 0.12, c).box(0, 0.5, 1.6, 1.72, 0.2, 0.15, '#3a3a44').box(-0.5, 1.84, -0.4, 0.06, 0.12, 2, '#3a3a44').box(0.5, 1.84, -0.4, 0.06, 0.12, 2, '#3a3a44')
        .ball(-0.5, 0.92, 1.52, 0.25, '#fff').ball(0.5, 0.92, 1.52, 0.25, '#fff').ball(-0.46, 0.9, 1.72, 0.11, '#14101a').ball(0.46, 0.9, 1.72, 0.11, '#14101a').box(-0.48, 1.18, 1.62, 0.5, 0.1, 0.12, '#14101a', { rz: -0.45 }).box(0.48, 1.18, 1.62, 0.5, 0.1, 0.12, '#14101a', { rz: 0.45 }).box(0, 0.58, 1.68, 0.9, 0.12, 0.06, '#fff')
        .rod(-0.8, 0.35, 1, 0.35, 0.35, 0.25, '#1c1c22', { rz: Math.PI / 2 }).rod(0.8, 0.35, 1, 0.35, 0.35, 0.25, '#1c1c22', { rz: Math.PI / 2 }).rod(-0.8, 0.35, -1.1, 0.35, 0.35, 0.25, '#1c1c22', { rz: Math.PI / 2 }).rod(0.8, 0.35, -1.1, 0.35, 0.35, 0.25, '#1c1c22', { rz: Math.PI / 2 }).mesh(matWorld));
      m.scale.setScalar(k); G.scene.add(m); return { m, k, big };
    };
    const vans = [], more = G.pals.length, WAVES = [3 + more, 4 + more, 6 + more, 7 + more, 1];
    let wave = -1, hearts = 5 + Math.floor(U.a / 2), cool = 0, size = R0, safe = 0, wait = 1, out = 0, ringT = 1;
    const shock = new THREE.Mesh(new THREE.TorusGeometry(1, 0.13, 8, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true })); G.scene.add(shock);
    const spawn = (i, n, big) => { const a = i / n * TAU + rand(0, 0.5), v = mkVan(big); Object.assign(v, { x: Math.sin(a) * (size - 2.5), z: Math.cos(a) * (size - 2.5), y: 14 + i * 2.5, vx: 0, vz: 0, vy: 0, yaw: a + Math.PI, st: 'drop', t: 0, hit: 0, spin: 0 }); vans.push(v); };
    const hurt = (fx, fz, v) => { if (safe > 0) return; hearts--; safe = 1.5; P.stun = 0.5; P.vx = fx; P.vz = fz; P.vy = 5; P.on = null; Sfx.hurt(); G.shake(0.5); G.flash(); G.pop(['Sign here!', 'Great mileage!', 'So roomy!', 'Low monthly!'][Math.floor(rand(0, 4))], P.x, P.y + 2.5, P.z, 32, '#ff8a7a'); };
    const yelp = f => G.pop(['NO!', 'I SAID NO!', 'JUST LOOKING!', 'NOT TODAY!'][Math.floor(rand(0, 4))], f.x, f.y + 2.6, f.z, 42, '#ffd24a');
    const blast = (o, r, w) => { for (const v of vans) { const dx = v.x - o.x, dz = v.z - o.z, d = Math.hypot(dx, dz) || 1; if (v.st !== 'fall' && v.y < 3 && d < 6.2 * (1 + r * 0.05) * (v.big ? 1.25 : 1)) { const f = (1.25 - d / 9) * (v.big ? 11 : 21) * (1 + w * 0.06); v.vx = v.vx * 0.3 + dx / d * f; v.vz = v.vz * 0.3 + dz / d * f; v.vy = 3; v.st = 'hit'; v.t = 0; v.spin = rand(-6, 6); Sfx.heavy(); } } };
    // a friend shouting
    const shout = (f, r, w) => { Sfx.screech(); yelp(f); for (let i = 0; i < 20; i++) G.burst(f.x + Math.sin(i / 20 * TAU) * 3.5, f.y + 0.7, f.z + Math.cos(i / 20 * TAU) * 3.5, 1, ['#ffd24a', '#fff'], 4, 0.25, 2); blast(f, r, w); };
    return {
      state: { P, vans, get out() { return out; }, get hearts() { return hearts; }, get wave() { return wave; }, get size() { return size; }, shout } ,
      update(dt, t) {
        cool -= dt; safe -= dt; ringT = Math.min(1, ringT + dt * 2.6);
        if (G.in.bHit && cool <= 0) {
          cool = 0.85 * (1 - U.s * 0.07); ringT = 0; Sfx.screech(); G.shake(0.3); yelp(P);
          blast(P, U.r, U.w);
        }
        G.dim('b', cool > 0); shock.position.set(P.x, P.y + 0.7, P.z); shock.scale.setScalar(0.5 + ringT * 6); shock.material.opacity = 1 - ringT;
        for (const s of rings) if (s.t >= 0) { s.t += dt; if (s.t < 1.6) s.o.position.y = Math.sin(s.t * 50) * 0.05; else { s.vy -= 16 * dt; s.o.position.y += s.vy * dt; s.o.rotation.x += dt * 0.15; } if (s.t > 1.6 && size > s.b - 3) size = floor.r = s.b - 3; }
        P.pose = { set: cool > 0.45 ? { ar: -0.4, al: -0.4, arz: -1.2, alz: 1.2, tx: -0.25, hx: -0.3 } : P.stun > 0 ? { ar: -2.6, al: -2.6, tx: -0.5 } : undefined };
        P.update(dt); P.p.root.visible = safe <= 0 || Math.sin(t * 40) > -0.3;
        if (P.y < -9) { hearts--; safe = 2; Sfx.denied(); P.place(0, 5, 0, P.camYaw); G.banner('Back on the lot!'); }
        let live = 0;
        for (const v of vans) {
          if (v.gone) continue; live++; v.t += dt;
          const dx = P.x - v.x, dz = P.z - v.z, d = Math.hypot(dx, dz) || 1, r = Math.hypot(v.x, v.z), q = G.pals.reduce((b, p) => (!p.away && Math.hypot(p.x - v.x, p.z - v.z) < Math.hypot(b.x - v.x, b.z - v.z) ? p : b), P);
          if (v.st === 'drop') { v.vy -= 24 * dt; v.y += v.vy * dt; if (v.y <= 0) { v.y = 0; v.vy = 0; v.st = 'aim'; v.t = rand(-0.9, 0); G.shake(0.25 * v.k); Sfx.stomp(); G.burst(v.x, 0.1, v.z, 12, ['#9a9eac', '#fff'], 5, 0.2); } }
          else if (v.st === 'fall') { v.vy -= 22 * dt; v.y += v.vy * dt; v.x += v.vx * dt; v.z += v.vz * dt; v.m.rotation.x += dt * 2; v.m.rotation.z += v.spin * dt * 0.5; if (v.y < -40) { v.gone = true; G.scene.remove(v.m); } }
          else {
            if (v.st === 'aim') { v.yaw += wrap(Math.atan2(q.x - v.x, q.z - v.z) - v.yaw) * Math.min(1, dt * 5); v.vx *= 1 - dt * 5; v.vz *= 1 - dt * 5; if (v.t > (v.big ? 1.1 : 1.5)) { v.st = 'rev'; v.t = 0; Sfx.creak(); G.pop('BEEP BEEP', v.x, 2.6 * v.k, v.z, 24, '#ff8a7a'); } }
            else if (v.st === 'rev') { v.vx = -Math.sin(v.yaw) * 1.6; v.vz = -Math.cos(v.yaw) * 1.6; if (r > size - 1.5) v.vx = v.vz = 0; if (v.t > 0.7) { v.st = 'charge'; v.t = 0; } }
            else if (v.st === 'charge') { const s = (13 + wave * 1.1) * Math.min(1, v.t * 4); v.yaw += clamp(wrap(Math.atan2(q.x - v.x, q.z - v.z) - v.yaw), -1, 1) * dt * 0.5; v.vx = Math.sin(v.yaw) * s; v.vz = Math.cos(v.yaw) * s; const ahead = Math.hypot(v.x + v.vx * 0.28, v.z + v.vz * 0.28); if (v.t > 0.5 && (v.t > 1.7 || (ahead > size && Math.random() < dt * (3 + wave)))) { v.st = 'aim'; v.t = 0; } if (Math.random() < 0.4) G.burst(v.x - v.vx * 0.12, 0.3, v.z - v.vz * 0.12, 1, ['#9a9eac'], 1, 0.35, -1); }
            else { v.yaw += v.spin * dt; v.vx *= Math.exp(-dt * 1.5); v.vz *= Math.exp(-dt * 1.5); if (v.t > 1) { v.st = 'aim'; v.t = 0.4; } }
            v.vy -= 20 * dt; v.y = Math.max(0, v.y + v.vy * dt); v.x += v.vx * dt; v.z += v.vz * dt;
            if (Math.hypot(v.x, v.z) > size + 0.5) { v.st = 'fall'; v.vy = 1; v.spin = rand(-5, 5); out++; Sfx.die(); G.pop(v.big ? 'REPOSSESSED!' : ['No sale!', 'Bye-bye!', 'Denied!'][out % 3], v.x, 2.5, v.z, v.big ? 48 : 34, '#4ae86a'); }
            if (P.y < 1.75 * v.k && P.y > -0.5) { const c = Math.cos(v.yaw), s = Math.sin(v.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < 0.9 * v.k + 0.35 && Math.abs(lz) < 1.75 * v.k + 0.35) { const sp = Math.hypot(v.vx, v.vz); if (sp > 6 && v.st === 'charge') { hurt(v.vx * 0.75, v.vz * 0.75, v); v.st = 'aim'; v.t = -0.5; } else { P.x += dx / d * 0.15; P.z += dz / d * 0.15; } } }
            else if (P.y < 1.9 * v.k + 0.25 && d < 1.3 * v.k && P.vy < 0) { P.vy = 11; P.on = null; v.vx *= 1.25; v.vz *= 1.25; Sfx.jump(); }
            for (const w of vans) if (w !== v && !w.gone && w.st !== 'fall' && w.st !== 'drop') { const ex = w.x - v.x, ez = w.z - v.z, e = Math.hypot(ex, ez) || 1, m = (v.k + w.k) * 1.15; if (e < m) { const rel = (v.vx - w.vx) * ex / e + (v.vz - w.vz) * ez / e; v.x -= ex / e * (m - e) / 2; v.z -= ez / e * (m - e) / 2; w.x += ex / e * (m - e) / 2; w.z += ez / e * (m - e) / 2; if (rel > 3) { w.vx += ex / e * rel * 0.9 / w.k; w.vz += ez / e * rel * 0.9 / w.k; v.vx -= ex / e * rel * 0.7; v.vz -= ez / e * rel * 0.7; w.st = 'hit'; w.t = 0.3; w.spin = rand(-4, 4); if (rel > 6) { Sfx.heavy(); G.pop('CRUNCH', w.x, 2.4, w.z, 28); G.burst(w.x, 1, w.z, 8, ['#ffd24a', '#fff'], 5, 0.12); } } } }
          }
          v.m.position.set(v.x, v.y, v.z); if (v.st !== 'fall') v.m.rotation.set(v.st === 'rev' ? -0.08 + Math.sin(t * 60) * 0.02 : 0, v.yaw, v.st === 'hit' ? Math.sin(v.t * 14) * 0.15 : 0);
        }
        if (!live && (wait -= dt) <= 0) { wave++; wait = 1.2; if (wave >= WAVES.length) { G.win(hearts >= 4 ? 3 : hearts >= 2 ? 2 : 1, `${out} minivans rejected with ${hearts} wallet${hearts === 1 ? '' : 's'} intact. Ronathon is keeping the truck.`); return; } G.banner(WAVES[wave] === 1 ? 'The Mega Minivan' : `Wave ${wave + 1}`); for (let i = 0; i < WAVES[wave]; i++) spawn(i, WAVES[wave], wave === 4); if (wave === 4) { spawn(1, 3); spawn(2, 3); } if (wave === 2) { rings[3].t = 0; Sfx.creak(); } if (wave === 4) { rings[2].t = 0; Sfx.creak(); } }
        G.stat(`Wave ${Math.min(5, wave + 1)} of 5\n${live} van${live === 1 ? '' : 's'} left`); G.bar(hearts / 5, 'Wallet', hearts < 3 ? '#ff5a3c' : '#4ae86a');
        if (hearts <= 0) G.lose(`Ronathon now owns ${Math.max(1, out)} minivan${out > 1 ? 's' : ''}. Shout as they charge, or jump and let them drive off the edge.`);
      },
    };
  },
};
