// Brooks is the pinball.
import * as THREE from 'three';
import { Mold, matWorld } from '../art.js';
import { G, clamp, damp, rand, TAU } from '../engine.js';
import { nameOf, COLORS } from '../cast.js';

export default {
  id: 'brooks', title: 'Tornado Pinball', kind: 'Pinball, but you are the ball', music: 'dusk-comedy', expr: 'smug',
  line: '"AGAIN! AGAIN! AGAIN!"',
  goal: 'Keep Brooks bouncing. Knock down all six letters to start Tornado Mode for triple points.',
  tip: 'Tap the left half of the screen for the left flipper and the right half for the right one.',
  keysTip: 'A or Left for the left flipper, D or Right for the right one.',
  controls: { taps: 'sides', keys: { a: ['KeyA', 'ArrowLeft', 'KeyZ'], b: ['KeyD', 'ArrowRight', 'Slash'] } },
  build() {
    const U = G.up;
    G.sky({ top: '#1a1440', hor: '#5a2a7a', fog: [70, 200], stars: 500, shadow: 17, hemi: 1.9, dir: [-10, 30, 6] });
    const W = 7.5, TOP = -14, BOT = 14, g = new Mold(), wallC = '#37b34a', segs = [];
    g.box(0, -0.5, 0, 16.6, 1, 30, '#2a3a8a'); for (let i = 0; i < 22; i++) { const a = i * 0.55, r = 0.8 + i * 0.28; g.rod(Math.cos(a) * r, 0.01, Math.sin(a) * r - 1, 0.33 + i * 0.016, 0.33 + i * 0.016, 0.03, i % 2 ? '#4adbe8' : '#8a4ae8'); } g.box(0, -1.6, 0, 18, 1.4, 31.4, '#8a5a34'); for (const x of [-8.3, 8.3]) g.box(x, 0.4, 0, 0.7, 1.9, 31, '#a86a3c'); g.box(0, 0.4, -15.3, 17.3, 1.9, 0.7, '#a86a3c');
    for (let i = 0; i < 26; i++) for (const x of [-8.3, 8.3]) g.ball(x, 1.42, -14.5 + i * 1.16, 0.15, i % 2 ? '#ffd24a' : '#ff8ab0');
    const seg = (x0, z0, x1, z1, o = {}) => { const s = { x0, z0, x1, z1, r: 0.22, e: 0.5, ...o }; segs.push(s); if (!o.hide) { const l = Math.hypot(x1 - x0, z1 - z0); g.box((x0 + x1) / 2, 0.45, (z0 + z1) / 2, 0.44, 0.9, l, o.c || wallC, { ry: Math.atan2(x1 - x0, z1 - z0) }).rod(x0, 0.45, z0, 0.22, 0.22, 0.9, o.c || wallC).rod(x1, 0.45, z1, 0.22, 0.22, 0.9, o.c || wallC); } return s; };
    seg(-W, -9, -W, 9.5); seg(W, -9, W, 9.5); for (let i = 0; i < 8; i++) { const a = Math.PI + i / 8 * Math.PI, b = Math.PI + (i + 1) / 8 * Math.PI; seg(Math.cos(a) * W, -9 + Math.sin(a) * 5.4, Math.cos(b) * W, -9 + Math.sin(b) * 5.4); }
    seg(-W, 9.5, -3.15, 11.7); seg(W, 9.5, 3.15, 11.7);
    // slingshots
    const slings = [[-5.2, 5.6, -3.7, 8.6], [5.2, 5.6, 3.7, 8.6]].map(q => { const s = seg(q[0], q[1], q[2], q[3], { kick: 13, c: '#ff8ab0', e: 0.6, pts: 50 }); seg(q[0], q[1], q[0] + Math.sign(q[0]) * 0.1, 8, { c: '#ff8ab0' }); seg(q[0] + Math.sign(q[0]) * 0.1, 8, q[2], q[3], { c: '#ff8ab0' }); return s; });
    seg(-4.9, -7.6, -3.6, -9.6, { c: '#ffd24a' }); seg(4.9, -7.6, 3.6, -9.6, { c: '#ffd24a' });
    const bumpers = [[0, -7.4, 1.15, 'goose'], [-2.8, -4.3, 1.1, 'mom'], [2.8, -4.3, 1.1, 'taco'], [0, -1.4, 0.95, 'duck']].map(([x, z, r, k], i) => { const m = new THREE.Group(), q = new Mold().rod(0, 0.35, 0, r, r * 1.1, 0.7, ['#e8524a', '#4adbe8', '#ffb04a', '#e84ad0'][i]).rod(0, 0.75, 0, r * 1.12, r * 1.12, 0.16, '#fff'); if (k === 'goose') q.ball(0, 1.15, -0.1, 0.5, '#fff', { s: [0.8, 0.8, 1.2] }).pill(0, 1.6, 0.3, 0.12, 0.6, '#1d1d24').ball(0, 2.05, 0.38, 0.19, '#1d1d24').cone(0, 2.02, 0.65, 0.09, 0.3, '#ff8a2a', { rx: 1.57 }); if (k === 'taco') q.add(new THREE.CylinderGeometry(0.8, 0.8, 0.5, 20, 1, false, 0, Math.PI), '#ffd27a', 0, 0.9, 0, { rx: Math.PI / 2, rz: Math.PI / 2, ry: 0 }).ball(0, 1.45, 0, 0.3, '#7ec850').ball(0.35, 1.3, 0, 0.27, '#e8402f').ball(-0.35, 1.3, 0, 0.27, '#8a4a2a'); if (k === 'duck') q.ball(0, 1.15, 0, 0.5, '#ffd24a', { s: [0.9, 0.8, 1.2] }).ball(0, 1.7, 0.25, 0.33, '#ffd24a').cone(0, 1.67, 0.65, 0.14, 0.3, '#ff8a2a', { rx: 1.57 }); m.add(q.mesh(matWorld)); m.position.set(x, 0, z); G.scene.add(m); if (k === 'mom') { const p = G.person('cassandra'); m.add(p.root); p.root.position.y = 0.83; p.root.scale.setScalar(0.85); m.userData.p = p; } return { x, z, r: r * 1.1, m, k, hit: 0 }; });
    // six drop targets
    const letters = 'BROOKS'.split('').map((c, i) => { const left = i < 3, x = left ? -W + 0.45 : W - 0.45, z = -5.2 + (i % 3) * 2, m = new THREE.Group(); m.add(new Mold().box(0, 0.6, 0, 0.35, 1.2, 1.6, '#ffd24a').mesh(matWorld)); const s = G.sign(c, 1.4, 1.1, '#ffd24a', '#14101a', 0.95); s.position.set(left ? 0.19 : -0.19, 0.62, 0); s.rotation.y = left ? Math.PI / 2 : -Math.PI / 2; m.add(s); const top = G.sign(c, 1.3, 1.3, '#37b34a', '#fff', 0.95); top.position.set(0, 1.22, 0); top.rotation.set(-Math.PI / 2, 0, 0); m.add(top); m.position.set(x, 0, z); G.scene.add(m); const sg = { x0: x + (left ? 0.1 : -0.1), z0: z - 0.75, x1: x + (left ? 0.1 : -0.1), z1: z + 0.75, r: 0.2, e: 0.7, letter: true }; segs.push(sg); return { c, m, sg, up: true }; }); letters.forEach(l => { l.sg.l = l; });
    G.add(g);
    const FL = 2.75, flip = [-1, 1].map(s => { const m = G.add(new Mold().add(new THREE.CapsuleGeometry(0.3, FL - 0.2, 6, 12), '#ff5a3c', -s * FL / 2, 0.45, 0, { rz: Math.PI / 2 }).rod(0, 0.45, 0, 0.45, 0.45, 0.8, '#fff').rod(0, 0.88, 0, 0.2, 0.2, 0.1, '#ffd24a')); m.position.set(s * 3.15, 0, 11.7); return { s, m, a: 0.48, w: 0 }; });
    const ramp = new THREE.Group(); { const m = new Mold(); for (let i = 0; i < 26; i++) { const a = i * 0.35; m.ball(Math.cos(a) * 0.5 * (i / 9), 0.15 + i * 0.16, Math.sin(a) * 0.5 * (i / 9), 0.13 + i * 0.006, i % 2 ? '#d8e8ff' : '#a8c0f0'); } ramp.add(m.mesh(matWorld)); } ramp.position.set(0, 0, 3); ramp.visible = false; G.scene.add(ramp);
    const mkBall = (P, c) => { const shell = new THREE.Mesh(new THREE.SphereGeometry(0.62, 22, 16), new THREE.MeshLambertMaterial({ color: '#a8f0ff', transparent: true, opacity: 0.3, depthWrite: false })), roll = new THREE.Group(); G.scene.add(roll); roll.add(shell); roll.add(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 28), new THREE.MeshBasicMaterial({ color: c }))); P.root.scale.setScalar(0.85); roll.add(P.root); P.root.position.y = -0.5; return roll; }, P = G.person(this.id), roll = mkBall(P, '#37b34a'), who = nameOf(this.id);
    const b = { x: 6.2, z: 8, vx: 0, vz: 0, r: 0.62 }; let balls = 3, score = 0, combo = 0, comboT = 0, torn = 0, save = 0, wait = 0.8, stuck = 0, mode = 0, drop = 0, best = 0, ax = new THREE.Vector3(), q4 = new THREE.Quaternion(), cx = 0, cz = 4;
    const launch = () => { Object.assign(b, { x: 5.4, z: 3.5, vx: -3 + rand(-1, 1), vz: -27 }); save = 9 + U.a * 1.5; Sfx.special(); G.pop('WHEEE!', b.x, 1.6, b.z, 34, '#4ae86a'); };
    const add = (n, x, z, text) => { combo++; comboT = 2.2; best = Math.max(best, combo); const m = torn > 0 ? 3 : 1, p = Math.round(n * m * (1 + U.w * 0.05)); score += p; G.share('s', p); if (text || combo % 4 === 0) G.pop(text || `${combo} hits!`, x, 1.8, z, 30, '#ffd24a'); else G.pop('+' + p, x, 1.5, z, 21); };
    const bounce = (nx, nz, e, kick = 0) => { const v = b.vx * nx + b.vz * nz; if (v < 0) { b.vx -= nx * v * (1 + e); b.vz -= nz * v * (1 + e); } if (kick) { const u = b.vx * nx + b.vz * nz; if (u < kick) { b.vx += nx * (kick - u); b.vz += nz * (kick - u); } } };
    const near = (x0, z0, x1, z1) => { const dx = x1 - x0, dz = z1 - z0, u = clamp(((b.x - x0) * dx + (b.z - z0) * dz) / (dx * dx + dz * dz || 1), 0, 1); return [x0 + dx * u, z0 + dz * u]; };
    const letter = (l, far) => { l.up = false; l.sg.off = true; if (!far) G.share('l', letters.indexOf(l)); if (letters.every(l => !l.up)) { torn = 16 + U.s * 2; G.banner('TORNADO MODE!'); Sfx.ascend(); G.shake(0.5); if (!far) { const p = 1000 + U.r * 150; score += p; G.share('s', p); } } };
    return {
      side: {
        body: roll, tag: 1.3, tagSize: 1.3, me: () => [b.x, b.z, b.vx, b.vz],
        craft(m) { return mkBall(m.q, COLORS[m.who]); },
        show(m, a, dt, t) { const v = Math.hypot(a[2], a[3]); m.body.position.set(a[0], b.r, a[1]); if (v > 0.2) { q4.setFromAxisAngle(ax.set(a[3] / v, 0, -a[2] / v), v * dt / b.r * 0.55); m.body.quaternion.premultiply(q4); } m.q.pose(dt, t, { speed: 0, spikeT: -1, set: { ar: 0, al: 0, arz: -1.6, alz: 1.6, lr: -0.5, ll: 0.5 } }); },
        on([k, i]) { if (k === 's') score += clamp(i, 0, 5000); else if (k === 'l' && letters[i] && letters[i].up) letter(letters[i], true); },
        rise() { balls = 2; wait = 0.5; b.vx = b.vz = 0; },
      },
      state: { b, flip, letters, get score() { return score; }, get balls() { return balls; }, get torn() { return torn; } },
      update(dt, t) {
        const I = G.in; comboT -= dt; if (comboT < 0) combo = 0; save -= dt; if (I.aHit || I.bHit) Sfx.step();
        if (wait > 0) { wait -= dt; b.x = 5.4; b.z = 3.5; if (wait <= 0) launch(); }
        else {
          const N = 10, h = dt / N, pals = G.side ? G.side.up : []; for (let k = 0; k < N; k++) {
            for (const m of pals) { const dx = b.x - m.at[0], dz = b.z - m.at[1], d = Math.hypot(dx, dz) || 1, R = b.r * 2; if (d < R) { b.x = m.at[0] + dx / d * R; b.z = m.at[1] + dz / d * R; bounce(dx / d, dz / d, 0.8, 9); add(50, b.x, b.z, 'BONK!'); Sfx.hit(); } }
            for (const f of flip) { const on = f.s < 0 ? I.a : I.b, want = on ? -0.52 : 0.48, old = f.a; f.a += clamp(want - f.a, -h * 20, h * 13); f.w = (f.a - old) / h; }
            b.vz += 12.5 * h; if (torn > 0) { const dx = -b.x, dz = 0 - b.z, d = Math.hypot(dx, dz) || 1; b.vx += (-dz / d * 10 + dx / d * 3) * h; b.vz += (dx / d * 10 + (b.z > 6 ? -16 : 0)) * h; }
            const sp = Math.hypot(b.vx, b.vz); if (sp > 34) { b.vx *= 34 / sp; b.vz *= 34 / sp; } b.x += b.vx * h; b.z += b.vz * h;
            for (const s of segs) { if (s.off) continue; const [px, pz] = near(s.x0, s.z0, s.x1, s.z1), dx = b.x - px, dz = b.z - pz, d = Math.hypot(dx, dz), R = b.r + s.r; if (d >= R || d < 1e-4) continue; b.x = px + dx / d * R; b.z = pz + dz / d * R; const hard = -(b.vx * dx + b.vz * dz) / d; bounce(dx / d, dz / d, s.e, hard > 1.5 ? s.kick || 0 : 0); if (s.kick && hard > 1.5) { add(s.pts, px, pz); Sfx.hit(); G.shake(0.12); } if (s.letter && s.l.up) { add(100, px, pz, s.l.c + '!'); Sfx.coin(); G.burst(px, 1, pz, 12, ['#ffd24a', '#fff'], 5, 0.16); letter(s.l); } }
            for (const q of bumpers) { const dx = b.x - q.x, dz = b.z - q.z, d = Math.hypot(dx, dz) || 1, R = b.r + q.r; if (d < R) { b.x = q.x + dx / d * R; b.z = q.z + dz / d * R; bounce(dx / d, dz / d, 0.7, 15); q.hit = 1; add(100, q.x, q.z, q.k === 'goose' && combo % 3 === 1 ? 'HONK!' : q.k === 'mom' && combo % 3 === 2 ? "That's my boy!" : ''); Sfx[q.k === 'goose' ? 'screech' : 'heavy'](); G.shake(0.18); G.burst(b.x, 0.8, b.z, 6, ['#fff', '#ffd24a', '#4adbe8'], 5, 0.13); } }
            for (const f of flip) { const px = f.s * 3.15, pz = 11.7, c = Math.cos(f.a), s = Math.sin(f.a), tx = px - f.s * c * FL, tz = pz + s * FL, [qx, qz] = near(px, pz, tx, tz), dx = b.x - qx, dz = b.z - qz, d = Math.hypot(dx, dz), R = b.r + 0.3; if (d >= R || d < 1e-4) continue; const nx = dx / d, nz = dz / d; b.x = qx + nx * R; b.z = qz + nz * R; const arm = Math.hypot(qx - px, qz - pz), sx = f.s * s * f.w * arm, sz = c * f.w * arm; b.vx -= sx; b.vz -= sz; bounce(nx, nz, 0.35); b.vx += sx; b.vz += sz; if (f.w < -2) { if (b.vz > -19) b.vz = damp(b.vz, -24, 30, h); } }
          }
          stuck = Math.hypot(b.vx, b.vz) < 0.7 && b.z < 9 ? stuck + dt : 0; if (stuck > 1.2) { b.vx += rand(-9, 9); b.vz -= 10; stuck = 0; G.pop('Wiggle!', b.x, 1.6, b.z, 26); }
          if (b.z > 15.6) { if (save > 0 || torn > 0) { G.pop('Saved!', 0, 2, 11, 36, '#4ae86a'); wait = 0.5; } else { balls--; Sfx.denied(); wait = 1.1; if (balls > 0) G.banner(balls === 1 ? 'Last ball!' : `${balls} balls left`); } b.vx = b.vz = 0; }
        }
        if (torn > 0) { torn -= dt; ramp.visible = true; ramp.position.set(Math.cos(t * 1.1) * 2.5, 0, 1.5 + Math.sin(t * 1.1) * 3); ramp.rotation.y = -t * 11; if (Math.random() < 0.7) { const a = rand(0, TAU); G.burst(Math.cos(a) * rand(1, 7), 0.5, Math.sin(a) * 9 - 2, 1, ['#d8e8ff', '#ffd24a'], 5, 0.14, -4); } if (torn <= 0) { ramp.visible = false; letters.forEach(l => { l.up = true; l.sg.off = false; }); G.banner('Letters reset'); } }
        letters.forEach(l => { l.m.position.y = damp(l.m.position.y, l.up ? 0 : -1.15, 14, dt); }); bumpers.forEach(q => { q.hit = Math.max(0, q.hit - dt * 4); const k = 1 + q.hit * 0.25; q.m.scale.set(k, 1 + q.hit * 0.15, k); if (q.k !== 'mom') q.m.rotation.y = Math.atan2(b.x - q.x, b.z - q.z); else { q.m.userData.p.root.rotation.y = Math.atan2(b.x - q.x, b.z - q.z); q.m.userData.p.pose(dt, t, { speed: 0, spikeT: -1, set: { ar: -2.6 + Math.sin(t * 8) * 0.3, al: -2.6 - Math.sin(t * 8) * 0.3 } }); } }); flip.forEach(f => { f.m.rotation.y = f.s * f.a; });
        const v = Math.hypot(b.vx, b.vz); roll.position.set(b.x, b.r, b.z); roll.visible = b.z < 15.7; if (v > 0.2) { q4.setFromAxisAngle(ax.set(b.vz / v, 0, -b.vx / v), v * dt / b.r * 0.55); roll.quaternion.premultiply(q4); } P.pose(dt, t, { speed: 0, spikeT: -1, set: { ar: 0, al: 0, arz: -1.6, alz: 1.6, lr: -0.5, ll: 0.5 } }); if (v > 18) G.burst(b.x, 0.5, b.z, 1, torn > 0 ? ['#d8e8ff', '#ffd24a'] : ['#37b34a', '#a8f0ff'], 1, 0.22, 0);
        const tall = innerWidth < innerHeight; cx = damp(cx, b.x * 0.12, 3, dt); cz = damp(cz, tall ? clamp(b.z * 0.16, -1.6, 1.4) : clamp(b.z * 0.55, -5, 5), 4, dt); if (tall) { G.camera.position.set(cx, 24 * Math.max(1, 0.5 / G.camera.aspect), cz + 15.5); G.camera.lookAt(cx, 0, cz + 1); } else { G.camera.position.set(cx, 21.5, 16.5); G.camera.lookAt(cx, 0, 1.6); } G.focus.set(0, 0, 0);
        G.stat(`${score}\n${Math.max(0, balls)} ball${balls === 1 ? '' : 's'}`); G.bar(torn > 0 ? torn / 16 : letters.filter(l => !l.up).length / 6, torn > 0 ? 'TORNADO x3' : 'Letters', torn > 0 ? '#4adbe8' : '#ffd24a');
        const goal = 1 + (G.team - 1) * 0.6; if (score >= 15000 * goal) { G.win(3, `${score} points. The machine gave up first. ${who} wants another turn.`); return; }
        if (balls <= 0) { const n = score >= 9000 * goal ? 3 : score >= 4500 * goal ? 2 : score >= 1800 * goal ? 1 : 0, m = `${score} points and a best run of ${best} hits in a row.`; G.out(n, n ? m + (n < 3 ? ' The letters on the side walls start Tornado Mode.' : ` ${who} is not even dizzy.`) : m + ' Wait for the ball to roll toward the tip of the flipper, then tap.'); }
      },
    };
  },
};
