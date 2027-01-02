// Jacob, part 4: the Clog King. First with a plunger, then with the truck.
import * as THREE from 'three';
import { Mold, matWorld } from '../art.js';
import { G, clamp, damp, rand, wrap, TAU } from '../engine.js';
import { Truck, Plumber, Crew, KEYS, SLIME, word } from '../plumbing.js';

const RIM = 27, CORE = 6.2, HP = 760;
export default {
  id: 'jacob', key: 'jacob-king', title: 'The Clog King', kind: 'Giant boss fight, with truck', music: 'boss-final', expr: 'rage',
  line: '"You are not up to code."',
  goal: 'Dodge the Clog King, whack his hands while they are stuck, then ram him down the drain with the HM truck.',
  tip: 'Run out of the red ring, then whack the hand. Jump the gold shockwaves and the slime arm.',
  keysTip: 'WASD to move, drag to look. J to whack, Space to jump, K to spike. In the truck, J is the jet boost.',
  controls: { stick: true, look: true, a: 'Whack', b: 'Jump', c: 'Spike', keys: KEYS },
  build() {
    G.sky({ top: '#0a2420', hor: '#1a5a4e', bot: '#0a2420', hemi: 2.2, hemiTop: '#c8f5e6', hemiBot: '#4a8a5a', sun: 1.8, sunColor: '#e8ffe8', dir: [-10, 40, 16], fog: [45, 130], shadow: 34 });
    const brick = (c1, c2, rx, ry) => G.tex(128, 128, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { g.fillStyle = c2[(i * 3 + j * 5 + 8) % 4]; g.fillRect(i * 64 + (j % 2) * 32 + 3, j * 32 + 3, 58, 26); } }, [rx, ry]);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(RIM + 2, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: brick('#1e3a38', ['#587a74', '#628680', '#50706a', '#5a7f7a'], 14, 14) })); floor.receiveShadow = true; G.scene.add(floor);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(RIM + 9, RIM + 9, 34, 40, 1, true), new THREE.MeshLambertMaterial({ map: brick('#123f3a', ['#37877a', '#3d9486', '#31796d', '#429d8e'], 30, 8), side: THREE.BackSide })); wall.position.y = 10; G.scene.add(wall);
    const moat = new THREE.Mesh(new THREE.RingGeometry(RIM + 1, RIM + 9, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#5ae04a' })); moat.position.y = -0.3; G.scene.add(moat);
    const w = new Mold(); w.add(new THREE.TorusGeometry(RIM + 1.2, 0.5, 6, 60).rotateX(Math.PI / 2), '#c87f3a').add(new THREE.TorusGeometry(6.4, 0.45, 6, 40).rotateX(Math.PI / 2), '#8a929c', 0, 0.05, 0);
    for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU, x = Math.cos(a) * (RIM + 8), z = Math.sin(a) * (RIM + 8); w.rod(x, 9 + (i % 3) * 3, z, 1.9, 1.9, 3, '#7a8c96', { rz: Math.PI / 2, ry: 0 }).rod(x, 12, z, 0.7, 0.7, 32, i % 2 ? '#c87f3a' : '#7a8c96').rod(x, 4 + (i % 4) * 4, z, 0.95, 0.95, 0.6, '#8a5a2c'); }
    G.add(w);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(6.2, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0a1a18' })); disc.position.y = 0.03; G.scene.add(disc);

    // his majesty
    const K = new THREE.Group(), body = new THREE.Group(); K.add(body); G.scene.add(K);
    const m = new Mold(), A = '#6fae3c', B = '#568f34', C = '#8ccb50'; m.ball(0, 2, 0, 6, B, { s: [1, 0.6, 1] }).ball(0, 5.4, 0, 4.7, A, { s: [1.05, 1.05, 0.95] }).ball(0, 9, 0, 3.3, A);
    for (let i = 0; i < 40; i++) { const a = i * 2.4, y = 0.8 + (i * 0.618 % 1) * 8, r = y < 3 ? 5.3 - y * 0.2 : 5.1 - (y - 3) * 0.33; if (Math.sin(a) > 0.55 && y > 5) continue; m.ball(Math.cos(a) * r, y, Math.sin(a) * r * 0.95, 0.7 + (i % 4) * 0.22, i % 2 ? C : B); }
    for (let i = 0; i < 22; i++) m.add(new THREE.TorusGeometry(1 + (i % 4) * 0.3, 0.1, 4, 10, 3.4), '#4a3422', Math.cos(i * 1.9) * 2, 10.6, Math.sin(i * 1.9) * 2 - 0.5, { rx: i, ry: i * 2 });
    for (const s of [-1, 1]) m.ball(s * 1.35, 9.4, 2.7, 1.05, '#fff').ball(s * 1.2, 9.3, 3.6, 0.45, '#14101a').box(s * 1.45, 10.5, 3, 2, 0.42, 0.7, '#26401c', { rz: s * 0.42 });
    // crown of plungers, toilet-seat medallion, and assorted treasure
    m.add(new THREE.CylinderGeometry(2.3, 2.1, 0.9, 16), '#ffd24a', 0, 12, -0.2); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; m.rod(Math.cos(a) * 2.1, 13.1, Math.sin(a) * 2.1 - 0.2, 0.12, 0.12, 1.6, '#c98d48').rod(Math.cos(a) * 2.1, 14, Math.sin(a) * 2.1 - 0.2, 0.25, 0.55, 0.6, '#c8402f'); }
    m.add(new THREE.TorusGeometry(1.15, 0.32, 8, 20), '#fffaf0', 0, 4.6, 4.75, { s: [0.85, 1.1, 1], rx: -0.1 }).box(-3.6, 5.5, 3, 1.4, 1, 0.3, '#e84a92', { ry: -0.8, rz: 0.4 }).box(3.7, 3.4, 3.2, 1.2, 1.5, 0.2, '#fff', { ry: 0.8, rz: -0.3 }).rod(4.3, 6.4, 1.8, 0.5, 0.5, 1.4, '#4a86e8', { rz: 1 }).ball(-4.2, 3, 3, 0.7, '#ffd24a');
    body.add(m.mesh(matWorld));
    const jaw = new THREE.Group(); jaw.position.set(0, 7.4, 2.9); body.add(jaw); { const j = new Mold().box(0, 0, 0, 3, 1.3, 0.8, '#2c1230'); for (let i = 0; i < 6; i++) j.cone(-1.25 + i * 0.5, 0.5, 0.45, 0.25, 0.6, '#fff7d8', { rx: Math.PI }).cone(-1.1 + i * 0.44, -0.45, 0.45, 0.22, 0.5, '#fff7d8'); jaw.add(j.mesh(matWorld)); }
    const P = new Plumber({ dist: 10.5, pitch: 0.34, safe: 0 }), crew = new Crew(P, keep); P.keep = keep; P.solids.push({ x: 0, y: 0, z: 0, w: 120, d: 120, h: 1 }); P.place(0, 0, -19, 0);
    function keep(b, r) { const d = Math.hypot(b.x, b.z) || 1, lo = CORE + r, hi = RIM - r; if (d < lo) { b.x *= lo / d; b.z *= lo / d; } else if (d > hi) { b.x *= hi / d; b.z *= hi / d; } }
    let hp = HP, phase = 1, st = 'rest', tt = 0, step = 0, yaw = Math.PI, rams = 0, gone = 0, T = null, clock = 0, squash = 0, ramCool = 0;
    const hands = [-1, 1].map(s => {
      const g = new THREE.Group(), q = new Mold().ball(0, 1, 0, 1.5, A, { s: [1.1, 0.85, 1.2] }); for (let i = 0; i < 4; i++) q.pill(-1.05 + i * 0.7, 0.55, 1.6, 0.36, 0.8, C, { rx: Math.PI / 2 - 0.25 }); q.pill(s * -1.5, 0.7, 0.3, 0.4, 0.7, C, { rz: s * 0.9 }).ball(0, 1.5, -0.6, 0.9, B); g.add(q.mesh(matWorld)); G.scene.add(g);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.1, 1, 10).translate(0, 0.5, 0).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: B })); arm.castShadow = true; G.scene.add(arm);
      const h = { s, g, arm, x: 0, y: 6, z: 0, r: 1.5, tall: 2.2, st: 'idle', t: 0 };
      h.hurt = (dmg, fx, fz, heavy) => { hp -= dmg; squash = 0.3; h.sq = 0.25; G.burst(h.x, 1.6, h.z, heavy ? 16 : 9, SLIME, 6, 0.2); G.pop(word(heavy), h.x, 3, h.z, heavy ? 42 : 28, heavy ? '#ffd24a' : '#fff'); if (hp <= 0) wedge(); };
      return h;
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff3a2a', transparent: true, opacity: 0.9, depthWrite: false })), fill = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff3a2a', transparent: true, opacity: 0.35, depthWrite: false })); G.scene.add(ring, fill); ring.visible = fill.visible = false;
    const lash = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, RIM - 5, 5, 12).rotateX(Math.PI / 2).translate(0, 0, (RIM + 5) / 2), new THREE.MeshLambertMaterial({ color: '#a8f05a', emissive: '#4a8a1a' })); lash.visible = false; lash.castShadow = true; G.scene.add(lash);
    const free = h => { h.st = 'back'; h.t = 0; const i = P.foes.indexOf(h); if (i >= 0) P.foes.splice(i, 1); };
    function wedge() { if (phase !== 1) return; phase = 2; tt = 0; hands.forEach(free); crew.clear(); ring.visible = fill.visible = lash.visible = false; G.slow(0.4, 0.15); G.shake(0.9); Sfx.screech(); G.banner('He is wedged in!'); P.safe = 9; G.later(1.5, () => { G.banner('Bring the truck!'); const a = Math.atan2(P.x, P.z); T = new Truck(Math.sin(a) * 20, Math.cos(a) * 20, a + Math.PI / 2); T.y = 34; T.vy = -6; }); }
    const start = () => { phase = 3; P.away = true; P.hp = P.max; P.safe = 0; T.seat(P.p, true); P.p.root.visible = true; G.label('a', 'Jet'); G.label('b', 'Honk'); G.label('c', ''); G.banner('Ram him!'); tt = 0; };
    P.onKo = () => { if (P.ko < 3) { G.banner(P.ko === 1 ? 'Get up, Jacob!' : 'Last chance!'); P.hp = P.max; P.safe = 3; } };
    const need = 4 + G.pals.length * 2, keepTruck = (b, r, boom = ram) => { const d = Math.hypot(b.x, b.z) || 1, nx = b.x / d, nz = b.z / d; if (d > RIM - 1) { b.x = nx * (RIM - 1); b.z = nz * (RIM - 1); b.bump(-nx, -nz); } if (d < CORE + r + 0.6) { const v = -(b.vx * nx + b.vz * nz); b.x = nx * (CORE + r + 0.6); b.z = nz * (CORE + r + 0.6); if (v > 12.5 && ramCool <= 0) boom(nx, nz, v); else if (v > 2) { b.vx = nx * 15; b.vz = nz * 15; if (v > 4 && ramCool <= 0) G.pop('Faster!', b.x, 5, b.z, 34); } } };
    function ram(nx, nz, v) { if (phase !== 3) return; rams++; squash = 0.8; if (v) { ramCool = 1.2; T.vx = nx * 21; T.vz = nz * 21; T.pressure = 100; G.slow(0.35, 0.15); } G.shake(1); Sfx.heavy(); Sfx.stomp(); G.burst(nx * 6, 3, nz * 6, 60, SLIME, 13, 0.55); G.pop(['CRUNCH!', 'KER-SPLAT!', 'GA-LOOSH!', 'FLUSHED!'][(rams - 1) % 4], nx * 6, 8, nz * 6, 54, '#ffd24a'); if (rams >= need) { gone = 0.01; phase = 4; Sfx.die(); G.banner('Down he goes!'); G.later(3.4, () => G.win(3 - Math.min(2, P.ko), `The Clog King is down the drain and every sink in town works again${P.ko ? '' : ', and Jacob was never knocked out'}. The invoice is going to be incredible.`)); } }
    return {
      state: { P, crew, hands, lash, keepTruck, ram: (x, z) => ram(x, z, 0), get T() { return T; }, get hp() { return hp; }, get phase() { return phase; }, get rams() { return rams; }, get st() { return st; } },
      update(dt, t) {
        clock += dt; tt += dt; ramCool -= dt; squash = Math.max(0, squash - dt); const I = G.in;
        if (phase <= 2) P.update(dt);
        if (phase === 2 && T) { const y = T.y; T.vy -= 30 * dt; T.y = Math.max(0, T.y + T.vy * dt); if (y > 0 && T.y === 0) { G.shake(1); Sfx.stomp(); G.burst(T.x, 0.3, T.z, 40, ['#d8d0bc', '#fff'], 10, 0.5); G.later(0.7, start); } T.pose(dt, T.y < 0.1); }
        if (phase >= 3) { I.lookX = I.lookY = 0; if (I.bHit) { Sfx.coin(); G.pop('HONK', T.x, 5, T.z, 36); } T.drive(dt, phase === 4 ? 0 : I.x, phase === 4 ? 0 : I.y, I.a && phase === 3, { keep: keepTruck, max: 20 }); P.x = T.x; P.z = T.z; P.y = T.y; P.vx = T.vx; P.vz = T.vz; P.calm += dt; P.safe -= dt; T.camera(dt, { dist: innerWidth < innerHeight ? 17 : 14, high: 8 }); G.dim('a', T.pressure < 2); P.away = false; }
        crew.update(dt);
        // behaviour
        const px = P.x, pz = P.z, want = Math.atan2(px, pz); if (phase < 4) yaw += wrap(want - yaw) * (1 - Math.exp(-dt * 2.2)); const rage = 1 - hp / HP;
        if (phase === 1) {
          if (st === 'rest' && tt > 1.5 - rage * 0.6) { st = ['slam', 'spit', 'slam', 'lash', 'slam'][step++ % 5]; tt = 0; if (st === 'slam') { const h = hands[step % 2]; if (h.st !== 'idle') { st = 'rest'; step--; } else { h.st = 'aim'; h.t = 0; Sfx.creak(); } } if (st === 'lash') { lash.visible = true; lash.a = want + Math.PI * 0.9; Sfx.screech(); G.pop('JUMP!', px, 3, pz, 38, '#ffd24a', 1.2); } if (st === 'spit') { Sfx.screech(); for (let i = 0; i < 3 + Math.round(rage * 2); i++) G.later(0.35 + i * 0.28, () => { if (phase === 1) crew.glob(Math.sin(yaw) * 4, 8, Math.cos(yaw) * 4, P.x + P.vx * 0.5 + rand(-1.5, 1.5), P.z + P.vz * 0.5 + rand(-1.5, 1.5), 1.25, { size: 0.6, color: '#8ce04a', rad: 1.7, spawn: crew.left < 4 && i % 2 === 0 ? (i ? 'rat' : 'clog') : null }); }); } }
          if ((st === 'slam' && !hands.some(h => h.st === 'aim' || h.st === 'drop')) || (st === 'spit' && tt > 2)) { st = 'rest'; tt = st === 'slam' ? -0.8 : 0; }
          if (st === 'lash') { const k = clamp(tt / 0.7, 0, 1); lash.a += dt * (tt > 0.7 ? 2.3 + rage * 0.5 : 0); lash.position.y = 0.55 + (1 - k) * 2.5; lash.rotation.y = lash.a; const off = wrap(Math.atan2(px, pz) - lash.a), d = Math.hypot(px, pz); if (tt > 0.7 && Math.abs(off) * d < 0.75 && P.y < 0.95) P.take(15, Math.cos(lash.a), -Math.sin(lash.a)); if (tt > 0.7 + TAU * 1.05 / (2.3 + rage * 0.5)) { st = 'rest'; tt = 0; lash.visible = false; } }
        }
        if (phase === 3 && tt > 2.2) { tt = 0; for (let i = 0; i < 2; i++) crew.glob(Math.sin(yaw) * 4, 8, Math.cos(yaw) * 4, px + T.vx * 0.9 + rand(-3, 3), pz + T.vz * 0.9 + rand(-3, 3), 1.2, { size: 0.6, color: '#8ce04a', rad: 1.8, dmg: 14 }); }
        ring.visible = fill.visible = false;
        for (const h of hands) {
          h.t += dt; h.sq = Math.max(0, (h.sq || 0) - dt); const ix = Math.cos(yaw) * h.s * 7.2 + Math.sin(yaw) * 2, iz = -Math.sin(yaw) * h.s * 7.2 + Math.cos(yaw) * 2;
          if (h.st === 'idle' || h.st === 'back') { const k = h.st === 'back' ? 3 : 6; h.x = damp(h.x, ix, k, dt); h.z = damp(h.z, iz, k, dt); h.y = damp(h.y, phase > 1 ? 1.2 + Math.abs(Math.sin(t * 9 + h.s)) * 2.5 : 4.5 + Math.sin(t * 2 + h.s) * 0.7, k, dt); if (h.st === 'back' && h.t > 0.9) h.st = 'idle'; }
          else if (h.st === 'aim') { const T0 = 1.15 - rage * 0.25; if (h.t < T0 - 0.35) { h.tx = px + P.vx * 0.15; h.tz = pz + P.vz * 0.15; const d = Math.hypot(h.tx, h.tz); if (d < 9) { h.tx *= 9 / d; h.tz *= 9 / d; } } h.x = damp(h.x, h.tx, 9, dt); h.z = damp(h.z, h.tz, 9, dt); h.y = damp(h.y, 8.5, 7, dt); ring.visible = fill.visible = true; ring.position.set(h.tx, 0.09, h.tz); fill.position.set(h.tx, 0.08, h.tz); ring.scale.setScalar(2.9); fill.scale.setScalar(2.9 * clamp(h.t / T0, 0.05, 1)); if (h.t > T0) { h.st = 'drop'; h.t = 0; } }
          else if (h.st === 'drop') { h.x = h.tx; h.z = h.tz; h.y = Math.max(0, 8.5 - h.t * 75); if (!h.y) { h.st = 'stuck'; h.t = 0; P.foes.push(h); G.shake(0.7); Sfx.stomp(); G.burst(h.x, 0.3, h.z, 30, ['#587a74', '#8ccb50', '#fff'], 8, 0.3); const d = Math.hypot(px - h.x, pz - h.z); if (d < 2.9 && P.y < 2) P.take(26, (px - h.x) / (d || 1), (pz - h.z) / (d || 1)); crew.ring(h.x, h.z, 13, 14, 9); G.pop('Stuck!', h.x, 4, h.z, 32, '#ffd24a', 1.1); } }
          else if (h.st === 'stuck') { if (h.t > 2.9 - rage * 0.5) free(h); }
          h.g.position.set(h.x, h.y + (h.st === 'stuck' ? Math.sin(t * 40) * 0.05 : 0), h.z); h.g.rotation.y = Math.atan2(h.x, h.z); h.g.scale.set(1 + h.sq, 1 - h.sq * 1.5, 1 + h.sq); const sx = Math.cos(yaw) * h.s * 3.6, sz = -Math.sin(yaw) * h.s * 3.6, sy = 6; h.arm.position.set(sx, sy, sz); h.arm.lookAt(h.x, h.y + 1.2, h.z); h.arm.scale.set(1, 1, Math.hypot(h.x - sx, h.y + 1.2 - sy, h.z - sz)); if (gone) { h.g.visible = h.arm.visible = gone < 0.5; }
        }
        // squash, sulk, and finally spin down the plughole
        const puff = 1 + Math.sin(t * 1.8) * 0.02; body.scale.set(puff + squash * 0.25, (2 - puff) * (1 - squash * 0.35) * (1 - rams * 0.36 / need), puff + squash * 0.25); body.rotation.z = phase === 2 || phase === 3 ? Math.sin(t * 24) * 0.02 : 0; jaw.scale.y = 0.45 + Math.max(0, Math.sin(t * (st === 'spit' ? 14 : 2.4))) * 0.8 + squash;
        K.rotation.y = yaw; K.position.y = phase >= 2 && !gone ? damp(K.position.y, -2.2 - rams * 3.6 / need, 3, dt) : K.position.y;
        if (gone) { gone += dt; yaw += dt * gone * 9; const k = Math.max(0.02, 1 - gone / 2.6); K.scale.set(k, 0.4 + k * 0.6, k); K.position.y -= dt * (2 + gone * 3); if (gone < 2.8) G.burst(Math.cos(t * 9) * 5 * k, 0.5, Math.sin(t * 9) * 5 * k, 4, ['#9fe0ff', '#fff', '#8ccb50'], 7, 0.4); moat.material.color.lerp(new THREE.Color('#4ab8f0'), dt * 1.5); disc.material.color.lerp(new THREE.Color('#4ab8f0'), dt); }
        G.stat(phase < 3 ? `Clog King ${Math.max(0, Math.ceil(hp / HP * 100))}%${P.ko ? `\n${3 - P.ko} ${P.ko === 2 ? 'try' : 'tries'} left` : ''}` : `${Math.min(need, rams)} of ${need} rams`); G.bar(P.hp / P.max, phase < 3 ? 'Jacob' : 'HM truck', P.hp < 50 ? '#ff5a3c' : '#4ae86a');
        if (P.ko >= 3 && phase < 4) G.lose(phase < 3 ? 'The Clog King wins this round. Leave the red ring, jump the gold one, then whack the stuck hand.' : 'So close. Keep the truck moving and hit him flat out with Jet.');
      },
    };
  },
};
