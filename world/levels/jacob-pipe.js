// Jacob, part 2: surf a manhole cover down the main line. The pipe is round, and so is the track.
import * as THREE from 'three';
import { Mold, matWorld } from '../art.js';
import { G, clamp, damp, lerp, rand, seeded, wrap, TAU } from '../engine.js';
import { nameOf } from '../cast.js';
import { KEYS, SLIME, wrench } from '../plumbing.js';

const R0 = 6.5, STEP = 2;
export default {
  id: 'jacob', key: 'jacob-pipe', title: 'Down the Drain', kind: '360-degree pipe surfing', music: 'boss', expr: 'surprised',
  line: '"I am surfing a manhole cover. Mom can never know."',
  goal: 'Ride the main line to the bottom. Steer up the walls and over the ceiling, and whack every clog in the way.',
  tip: 'Left thumb steers all the way around the pipe. Whack clogs, steer around the grates, jump the low pipes.',
  keysTip: 'A and D steer all the way around the pipe. J to whack clogs, Space to jump the low pipes.',
  controls: { stick: true, a: 'Whack', b: 'Jump', keys: KEYS },
  build() {
    const U = G.up;
    G.sky({ top: '#0b2a26', hor: '#14524c', hemi: 2.1, hemiTop: '#bff2e2', hemiBot: '#3a7a5a', sun: 0.5, shadow: 0, fog: [24, 125] });
    const R = seeded(77), pts = []; let x = 0, y = 0, z = 0, yaw = 0, pit = -0.15;
    for (let i = 0; i < 46; i++) { pts.push(new THREE.Vector3(x, y, z)); const k = i < 2 ? 0 : 1; yaw += (Math.sin(i * 0.9) * 0.34 + (R() - 0.5) * 0.3) * k; pit = clamp(-0.28 + Math.sin(i * 0.62) * 0.42, -0.85, 0.15) * k; x += Math.sin(yaw) * Math.cos(pit) * 36; z += Math.cos(yaw) * Math.cos(pit) * 36; y += Math.sin(pit) * 36; }
    const curve = new THREE.CatmullRomCurve3(pts), L = curve.getLength(), N = Math.floor(L / STEP), fr = curve.computeFrenetFrames(N), C = Array.from({ length: N + 1 }, (_, i) => curve.getPointAt(i / N)), down = C.map((_, i) => Math.atan2(-fr.binormals[i].y, -fr.normals[i].y));
    const a3 = new THREE.Vector3(), b3 = new THREE.Vector3();
    // where s metres along, angle th, height h above the wall is; out gets position, up gets the inward direction
    const at = (s, th, h, out, up, fwd) => { const u = clamp(s / STEP, 0, N - 0.001), i = Math.floor(u), k = u - i, c = Math.cos(th), q = Math.sin(th); a3.copy(fr.normals[i]).lerp(fr.normals[i + 1], k).multiplyScalar(c); b3.copy(fr.binormals[i]).lerp(fr.binormals[i + 1], k).multiplyScalar(q); a3.add(b3).normalize(); out.copy(C[i]).lerp(C[i + 1], k).addScaledVector(a3, R0 - h); if (up) up.copy(a3).negate(); if (fwd) fwd.copy(fr.tangents[i]).lerp(fr.tangents[i + 1], k).normalize(); return out; };
    const low = s => { const u = clamp(s / STEP, 0, N - 0.001), i = Math.floor(u); return down[i] + wrap(down[i + 1] - down[i]) * (u - i); };
    const brick = G.tex(128, 128, (g, w, h) => { g.fillStyle = '#123f3a'; g.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { g.fillStyle = ['#2f7a6c', '#35877a', '#2a6e62', '#3a9082'][(i * 3 + j * 5 + 8) % 4]; g.fillRect(i * 64 + (j % 2) * 32 + 3, j * 32 + 3, 58, 26); } }, [L / 7, 6]);
    G.scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, N, R0, 18), new THREE.MeshLambertMaterial({ map: brick, side: THREE.BackSide })));
    const o = new THREE.Vector3(), up = new THREE.Vector3(), fw = new THREE.Vector3(), M = new THREE.Matrix4(), side = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
    const frame = (s, th, h, k = 1) => { at(s, th, h, o, up, fw); side.crossVectors(up, fw).normalize(); return M.makeBasis(side, up, fw).scale(S1.setScalar(k)).setPosition(o); };
    // slime running along the lowest line, and ribs every few metres
    { const p = [], n2 = []; for (let i = 0; i < N; i++) for (const [di, w] of [[0, -1], [0, 1], [1, 1], [0, -1], [1, 1], [1, -1]]) { const s = (i + di) * STEP; at(s, low(s) + w * (0.2 + 0.05 * Math.sin(s * 0.7)), 0.06, o, up); p.push(o.x, o.y, o.z); n2.push(up.x, up.y, up.z); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n2, 3)); G.scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#56d84a', side: THREE.DoubleSide, transparent: true, opacity: 0.75 }))); }
    const ribs = G.inst(new THREE.TorusGeometry(R0 - 0.05, 0.2, 5, 22), Math.floor(L / 14), { cast: false, mat: new THREE.MeshLambertMaterial({ color: '#c87f3a' }) }); for (let i = 0; i < ribs.count; i++) { at(i * 14 + 7, 0, R0, o, up, fw); side.crossVectors(up, fw); ribs.setMatrixAt(i, M.makeBasis(side, up, fw).setPosition(o)); }

    // the course
    const things = [], golds = []; const add = (k, s, th, q = {}) => things.push({ k, s, th: low(s) + th, on: true, ...q });
    const trail = (s, th, n, twist = 0) => { for (let i = 0; i < n; i++) golds.push({ s: s + i * 3.2, th: low(s + i * 3.2) + th + twist * i, on: true }); };
    trail(50, 0, 6);
    let s0 = 84, n = 0;
    for (; s0 < L - 90; s0 += 27 - Math.min(5, n * 0.14), n++) {
      const th = (R() - 0.5) * (n < 5 ? 1.2 : 4.4), k = n < 2 ? 0 : n === 3 ? 2 : n === 5 ? 1 : Math.floor(R() * 5);
      if (k === 0 || k === 4) { add('clog', s0, th); if (n > 7) add('clog', s0, th + 2.1); if (n > 14) add('clog', s0 + 1, th - 2.1); trail(s0 + 7, th, 4); }
      else if (k === 1) { const gap = th; add('grate', s0, gap + Math.PI, { half: Math.PI - 0.72 }); trail(s0 - 8, gap, 6); }
      else if (k === 2) { add('pipe', s0, 0); trail(s0 - 3, th, 1); golds.push({ s: s0, th: low(s0) + th, on: true, h: 2.6 }); }
      else { add('jet', s0, th * 0.6); trail(s0 + 6, th * 0.6, 7, 0.3 * (th > 0 ? 1 : -1)); }
    }
    const clogGeo = new Mold(), low6 = new THREE.SphereGeometry(1, 9, 7), lump = (x, y, z, r, c, k = [1, 1, 1]) => clogGeo.add(low6, c, x, y, z, { s: k.map(v => v * r) }); lump(0, 0.6, 0, 1.1, '#6fae3c', [1.1, 0.9, 1]); lump(0.7, 0.4, 0.3, 0.55, '#8ccb50'); lump(-0.7, 0.5, 0.1, 0.6, '#568f34'); lump(0, 1.3, -0.2, 0.5, '#8ccb50'); for (const q of [-1, 1]) { lump(q * 0.4, 1.05, -0.85, 0.3, '#fff'); lump(q * 0.36, 1.03, -1.1, 0.13, '#14101a'); clogGeo.box(q * 0.42, 1.38, -0.95, 0.55, 0.11, 0.14, '#26401c', { rz: -q * 0.4 }); } clogGeo.box(0, 0.5, -0.98, 0.9, 0.2, 0.12, '#2c1230');
    const clogs = things.filter(q => q.k === 'clog'), CI = G.inst(clogGeo, clogs.length, { cast: false }); clogs.forEach((q, i) => { q.i = i; CI.setMatrixAt(i, frame(q.s, q.th, 0)); });
    const bar = new THREE.MeshLambertMaterial({ color: '#e8742a' }), pipeM = new THREE.MeshLambertMaterial({ color: '#d9dce6' }), jetM = new THREE.MeshBasicMaterial({ color: '#7ae8ff', transparent: true, opacity: 0.8, side: THREE.DoubleSide });
    for (const q of things) {
      if (q.k === 'pipe') { at(q.s, 0, R0, o, up, fw); side.crossVectors(up, fw); const m = new THREE.Mesh(new THREE.TorusGeometry(R0 - 0.35, 0.5, 8, 30), pipeM); m.applyMatrix4(M.makeBasis(side, up, fw).setPosition(o)); G.scene.add(m); }
      if (q.k === 'grate') { const cnt = Math.round(q.half * 2 / 0.24), m = G.inst(new THREE.BoxGeometry(0.34, 3.4, 0.34).translate(0, 1.7, 0), cnt, { cast: false, mat: bar }), rail = new THREE.Mesh(new THREE.TorusGeometry(R0 - 3.2, 0.2, 5, 30, q.half * 2), bar); for (let i = 0; i < cnt; i++) m.setMatrixAt(i, frame(q.s, q.th - q.half + (i + 0.5) / cnt * q.half * 2, 0)); const u = clamp(Math.round(q.s / STEP), 0, N); rail.applyMatrix4(M.makeBasis(a3.copy(fr.normals[u]).applyAxisAngle(fr.tangents[u], q.th - q.half), b3.crossVectors(fr.tangents[u], a3), fr.tangents[u]).setPosition(C[u])); G.scene.add(rail); }
      if (q.k === 'jet') { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 7).rotateX(-Math.PI / 2), jetM); m.applyMatrix4(frame(q.s, q.th, 0.16)); G.scene.add(m); }
    }
    const WI = G.inst(wrench(), golds.length, { cast: false });
    const exit = new THREE.Mesh(new THREE.CircleGeometry(R0, 30), new THREE.MeshBasicMaterial({ color: '#d8fff0', side: THREE.DoubleSide, fog: false })); at(L - 4, 0, R0, o, up, fw); exit.position.copy(o); exit.lookAt(a3.copy(o).add(fw)); G.scene.add(exit);

    const mkBoard = () => { const board = new THREE.Group(); board.matrixAutoUpdate = false; G.scene.add(board); const m = new Mold().rod(0, 0.1, 0, 1.05, 1.1, 0.16, '#6a6f7e'); for (let i = -2; i < 3; i++) m.box(i * 0.36, 0.2, 0, 0.12, 0.06, 1.5, '#9aa0b0'); board.add(m.mesh(matWorld)); return board; }, J = G.person(this.id), board = mkBoard(), who = nameOf(this.id); J.root.matrixAutoUpdate = false;
    const surf = (J, board, dt, t, s, th, h, sw, swT, hurt, vt, vh) => {
      J.pose(dt, t, { speed: 0, swing: swT < 1 ? sw : 0, swingT: Math.min(1, swT), spikeT: -1, hurt, air: h > 0.5, vy: vh, set: swT < 1 || h > 0.5 || hurt > 0 ? undefined : { lr: 0.55, ll: -0.65, sr: 0.5, sl: 0.6, hipY: 0.72, tx: 0.25, arz: -1, alz: 1.1, ar: 0.2, al: -0.3, tz: vt * 0.12 } });
      board.matrix.copy(frame(s, th, h)); board.matrixWorldNeedsUpdate = true; J.root.matrix.copy(frame(s, th, h + 0.2)); J.root.matrixWorldNeedsUpdate = true;
    };
    const lamp = new THREE.PointLight('#fff2c8', 90, 40, 1.6); G.scene.add(lamp);
    let s = 6, th = low(6), vt = 0, h = 0, vh = 0, sp = 20, hearts = 5 + Math.floor(U.a / 2), safe = 0, sw = 0, swT = 1, got = 0, smash = 0, camTh = th, boost = 0, hurt = 0; const cp = new THREE.Vector3(), cl = new THREE.Vector3(), cu = new THREE.Vector3();
    const ouch = text => { if (safe > 0) return; hearts--; safe = 1.4; hurt = 0.4; sp *= 0.5; Sfx.hurt(); G.shake(0.5); G.flash(); at(s + 4, th, 2, o); G.pop(text, o.x, o.y, o.z, 34, '#ff9a8a'); };
    function plunk(q, far) { q.on = false; if (!far) G.share('c', things.indexOf(q));  CI.setMatrixAt(q.i, M.makeScale(0, 0, 0)); CI.instanceMatrix.needsUpdate = true; smash++; at(q.s, q.th, 1, o); G.burst(o.x, o.y, o.z, 26, SLIME, 9, 0.35, 0); G.pop(['Plunk!', 'Splunk!', 'KA-PLUNGE!', 'Gloop!'][smash % 4], o.x, o.y, o.z, 36, '#ffd24a'); Sfx.heavy(); G.shake(0.25); }
    function gold(q, far) { q.on = false; got++; if (!far) { G.share('g', golds.indexOf(q)); Sfx.coin(); } }
    return {
      side: {
        body: J.root, race: 12, angle: [1], flat: [3, 4, 5], tag: 2.6, me: () => [s, th, h, swT < 0.6 ? sw : 0, hurt > 0, boost > 0],
        craft(m) { m.q.root.matrixAutoUpdate = false; m.board = mkBoard(); m.board.userData.local = true; m.q.root.add(new THREE.Object3D()); return m.q.root; },
        show(m, a, dt, t) { if (a[3] && a[3] !== m.sw) m.swT = 0; m.sw = a[3] || m.sw; if (!a[3]) m.sw = 0; m.swT = Math.min(1, (m.swT === undefined ? 1 : m.swT) + dt / 0.36); surf(m.q, m.board, dt, t, a[0], a[1], a[2], m.sw || 1, m.sw ? m.swT : 1, a[4] ? 0.3 : 0, 0, 1); m.board.visible = true; if (Math.random() < 0.3) { at(a[0] - 0.8, a[1], 0.2, o); G.burst(o.x, o.y, o.z, 1, a[5] ? ['#7ae8ff', '#fff'] : SLIME, 2.5, 0.2, 0); } },
        on([k, i]) { if (k === 'c' && things[i] && things[i].i !== undefined) plunk(things[i], true); else if (k === 'g' && golds[i] && golds[i].on) gold(golds[i], true); },
        rise(a) { s = Math.max(6, a[0] - 4); camTh = th = a[1]; h = vh = vt = 0; sp = 20; hearts = Math.max(3, hearts); safe = 3; },
      },
      state: { things, golds, plunk, gold, spot(q) { const v = new THREE.Vector3(); at(q.s, q.th, q.h || 1, v); return v; }, low, L, get dir() { return -sgn(); }, get s() { return s; }, get th() { return th; }, get h() { return h; }, get hearts() { return hearts; }, get got() { return got; } },
      update(dt, t) {
        const I = G.in; boost -= dt; safe -= dt; hurt -= dt; sp = damp(sp, (21 + s / L * 11) * (boost > 0 ? 1.45 : 1), boost > 0 ? 3 : 1, dt); s += sp * dt * (G.side ? 1 + clamp((G.side.lead(0) - s - 5) / 110, 0, 0.3) : 1);
        // right on the stick is right on the screen, wherever we are on the wall
        vt = damp(vt, -I.x * 2.7 + (Math.abs(I.x) < 0.15 ? clamp(wrap(low(s) - th), -1, 1) * 0.9 : 0), 7, dt); th += vt * dt * sgn();
        if (I.bHit && h <= 0) { vh = 11; Sfx.jump(); } vh -= 27 * dt; h += vh * dt; if (h <= 0) { if (vh < -6) { at(s, th, 0.2, o); G.burst(o.x, o.y, o.z, 6, SLIME, 3, 0.14, 0); Sfx.step(); } h = 0; vh = 0; }
        if (I.aHit && swT >= 0.55) { sw = sw % 2 + 1; swT = 0; Sfx.step(); } swT += dt / 0.36;
        for (const q of things) {
          if (!q.on) continue; const ds = q.s - s, dth = Math.abs(wrap(q.th - th)) * R0; if (ds < -4) { q.on = false; continue; } if (ds > 10) continue;
          if (q.k === 'clog') {
            if (swT < 0.8 && ds < 6.5 && ds > -1.5 && dth < 3.3 + U.w * 0.2) { plunk(q); G.slow(0.05, 0.2); }
            else if (Math.abs(ds) < 1.1 && dth < 1.7 && h < 1.9) { q.on = false; ouch('Glorp!'); }
          } else if (q.k === 'grate') { if (Math.abs(ds) < 0.8 && Math.abs(wrap(q.th - th)) < q.half - 0.06) { q.on = false; ouch('Clang!'); } }
          else if (q.k === 'pipe') { if (Math.abs(ds) < 0.8 && h < 0.75) { q.on = false; ouch('Bonk!'); } }
          else if (Math.abs(ds) < 3.5 && dth < 2.2 && h < 1) { q.on = false; boost = 1.5 + U.s * 0.15; Sfx.special(); G.banner('Pressure!'); }
        }
        golds.forEach((q, i) => { const ds = q.s - s; if (q.on && ds > -6 && ds < 95) { if (Math.abs(ds) < 1.6 && Math.abs(wrap(q.th - th)) * R0 < 1.9 + U.r * 0.2 && Math.abs((q.h || 1) - h - 0.9) < 1.7) { gold(q); WI.setMatrixAt(i, M.makeScale(0, 0, 0)); return; } M.makeRotationY(t * 3 + i); const m2 = M.clone(); WI.setMatrixAt(i, frame(q.s, q.th, q.h || 1, 1.25).multiply(m2)); } else WI.setMatrixAt(i, M.makeScale(0, 0, 0)); }); WI.instanceMatrix.needsUpdate = true;
        // rider
        surf(J, board, dt, t, s, th, h, sw, swT, hurt, vt, vh); board.visible = true; J.root.visible = safe <= 0 || Math.sin(t * 42) > -0.3;
        if (Math.random() < 0.6) { at(s - 0.8, th, 0.2, o); G.burst(o.x, o.y, o.z, 1, boost > 0 ? ['#7ae8ff', '#fff'] : SLIME, 2.5, 0.2, 0); }
        camTh += wrap(th - camTh) * (1 - Math.exp(-dt * 6)); const tall = innerWidth < innerHeight; at(Math.max(0.5, s - (tall ? 8.5 : 7)), camTh, 3.7, cp, cu); at(s + 7, camTh + wrap(th - camTh) * 0.5, 1.6, cl); G.camera.up.copy(cu); G.camera.position.copy(cp); G.camera.lookAt(cl); at(s + 2, th, 4, lamp.position); G.zoom = damp(G.zoom, boost > 0 ? 1.2 : 1, 4, dt); G.resize();
        G.stat(`${Math.max(0, Math.round(L - s))} m to go\n${got} of ${golds.length} wrenches`); G.bar(hearts / 5, who, hearts < 3 ? '#ff5a3c' : '#4ae86a');
        if (hearts <= 0) G.lose(`Wiped out with ${Math.round(L - s)} m to go. Whack clogs before you reach them, and steer for the gap in every grate.`);
        else if (s > L - 12) { const f = got / golds.length; G.flash('#d8fff0', 0.9); G.win(f >= 0.6 && hearts >= 3 ? 3 : f >= 0.35 || hearts >= 4 ? 2 : 1, `${got} gold wrenches, ${smash} clogs plunged and ${hearts} of 5 hearts left. The Sewer Kingdom is straight ahead.`); }
      },
    };
    function sgn() { at(s, th, 0, o, up, fw); const u = clamp(Math.floor(s / STEP), 0, N); side.crossVectors(fw, up); a3.copy(fr.normals[u]).multiplyScalar(-Math.sin(th)).addScaledVector(fr.binormals[u], Math.cos(th)); return a3.dot(side) > 0 ? -1 : 1; }
  },
};
