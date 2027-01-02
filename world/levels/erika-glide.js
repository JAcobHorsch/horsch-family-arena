// Erika jumps off a mountain under a gas-station poncho. Diving buys speed, pulling up spends it, and the canyon has opinions.
import * as THREE from 'three';
import { Mold, matWorld, matFacet } from '../art.js';
import { G, clamp, damp, lerp, rand, seeded, TAU } from '../engine.js';
import { COLORS } from '../cast.js';

const END = 4300, STEP = 11, LAND = END - 190;
export default {
  id: 'erika', key: 'erika-glide', title: 'Poncho Glide', kind: 'Wingsuit canyon dive', music: 'boss', expr: 'scared',
  line: '"The poncho will hold. The poncho has to hold."',
  goal: 'Glide down the canyon, thread the arches, and land on the porta-potty at the bottom.',
  tip: 'Push up to dive and go fast, pull down to climb, sideways to turn. Skim the rock for points. Flare brakes for landing.',
  keysTip: 'W dives, S climbs, A and D turn. Hold Space to flare and slow down. Skim the rock for points.',
  coop: 'Glide together. Arches count for everybody',
  controls: { stick: true, a: 'Flare' },
  build() {
    const U = G.up, R = seeded(88);
    G.sky({ top: '#3f7fd0', hor: '#ffd9a8', hemiTop: '#e8f0ff', hemiBot: '#c08a6a', fog: [120, 520], clouds: 70, cloudTint: '#ffe0c8', shadow: 30, dir: [26, 40, -14], sunColor: '#ffe2b0' });
    const cx = s => s < 0 ? 0 : (Math.sin(s * 0.0052) * 70 + Math.sin(s * 0.0131) * 26) * Math.min(1, s / 300) * clamp((END - 60 - s) / 500, 0, 1);
    const fy = s => 700 - s * 0.235 - (s > 0 ? Math.min(70, s * 0.9) : 0) + Math.sin(s * 0.009) * 12 * clamp((LAND - s) / 400, 0, 1), flat = s => clamp((s - LAND + 260) / 200, 0, 1);
    const wide = s => lerp(lerp(25 + Math.sin(s * 0.011) * 8 + Math.sin(s * 0.031) * 4, 60, clamp(1 - s / 260, 0, 1)), 74, flat(s)), rim = s => lerp(74 + Math.sin(s * 0.013) * 14, 26, flat(s));
    const noise = (x, s) => Math.sin(s * 0.11 + x * 0.19) * 1.6 + Math.sin(s * 0.047 - x * 0.31) * 2.1;
    // u is metres across from the middle of the canyon
    const ground = (u, s) => { const a = Math.abs(u), w = wide(s), f = fy(s); if (s < 2) return f + 76 + (a > 14 ? noise(u, s) : 0); if (a < w) return f + (a / w) ** 4 * 5 + noise(u, s) * 0.45 * (1 - flat(s)); const k = (a - w) / 15, h = rim(s); return f + 5 + (k < 1 ? h * (Math.floor(k * 4) + Math.min(1, (k * 4 % 1) * 1.9)) / 4 : h + Math.min(18, (k - 1) * 4)) + noise(u, s) * (k > 1 ? 1.2 : 0.6); };
    // strata-coloured canyon, in pieces so the far side of the mountain is skipped
    const XS = [-170, -110, -80]; for (let i = -28; i <= 28; i++) XS.push(i); XS.push(80, 110, 170); const BAND = ['#b8502e', '#d8743a', '#c65f34', '#e89a58', '#a84632', '#dc8446'].map(c => new THREE.Color(c)), sand = new THREE.Color('#e8b878'), grass = new THREE.Color('#9aa858'), snow = new THREE.Color('#f6f4f8'), tmp = new THREE.Color(), rock = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
    const across = (j, s) => { const v = XS[j]; if (Math.abs(v) > 40) return v; const a = Math.abs(v), w = wide(s); return Math.sign(v) * (a < 12 ? a / 12 * w : a < 28 ? w + (a - 12) / 15 * 15 : w + 17); };
    for (let c = -330; c < END + 200; c += STEP * 30) { const p = [], col = [], ix = []; for (let r = 0; r <= 30; r++) { const s = c + r * STEP + (c + r * STEP > -6 && c + r * STEP < 2 ? 1.9 - (c + r * STEP) : 0), W = XS.length; for (let j = 0; j < W; j++) { const u = across(j, s), y = ground(u, s), h = y - fy(s); p.push(cx(s) + u, y, s); tmp.copy(h < 6 ? sand : BAND[Math.abs(Math.floor((y + s * 0.05) / 7)) % 6]).multiplyScalar(0.9 + R() * 0.16); if (h > rim(s) + 1) tmp.lerp(grass, 0.8); if (s < 60) tmp.lerp(snow, clamp(0.95 - s / 60, 0, 1)); col.push(tmp.r, tmp.g, tmp.b); if (r && j) { const a = (r - 1) * W + j - 1, b = r * W + j - 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.setIndex(ix); q.computeVertexNormals(); const m = new THREE.Mesh(q, rock); m.receiveShadow = true; G.scene.add(m); }
    // a river along the bottom
    { const p = [], n = []; for (let s = 60; s < LAND - 40; s += STEP) { const a = [s, s + STEP].map(q => { const o = Math.sin(q * 0.02) * wide(q) * 0.4, y = fy(q) + 1.3; return [[cx(q) + o - 4.5, y, q], [cx(q) + o + 4.5, y, q]]; }); for (const v of [a[0][0], a[1][0], a[0][1], a[1][0], a[1][1], a[0][1]]) { p.push(...v); n.push(0, 1, 0); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.scene.add(new THREE.Mesh(q, new THREE.MeshLambertMaterial({ color: '#4ac0d8', emissive: '#0a4a5a', side: THREE.DoubleSide }))); }
    // arches to thread, spires to miss, warm air to ride
    const arches = [], spires = [], warm = []; for (let s = 330, i = 0; s < LAND - 210; s += 150 + R() * 45, i++) { const w = wide(s), r = 15 - Math.min(4.5, i * 0.25), u = (R() - 0.5) * (w - r) * 1.1, h = 14 + R() * 24 + (i % 4 === 3 ? 14 : 0); arches.push({ s, u, h, r, y: fy(s) + h, on: true, i }); if (i % 3 === 1) { const q = s + 75; spires.push({ s: q, u: (R() < 0.5 ? -1 : 1) * R() * wide(q) * 0.5, r: 4 + R() * 2, h: 40 + R() * 30 }); } if (i % 3 === 2) warm.push({ s: s + 80, u: (R() - 0.5) * wide(s) * 0.8 }); }
    const AR = ['#c65f34', '#e89a58', '#b8502e'], tor = new THREE.MeshBasicMaterial({ color: '#ffe14a', transparent: true, opacity: 0.9 });
    for (const a of arches) { const m = new Mold(), X = cx(a.s) + a.u; for (let k = 0; k < 21; k++) { const t = k / 21 * TAU, rr = a.r + 3.4; m.add(new THREE.DodecahedronGeometry(3.6 + (k % 3) * 0.5, 0), AR[k % 3], X + Math.cos(t) * rr, a.y + Math.sin(t) * rr, a.s, { ry: k, rx: k * 0.7 }); } const y0 = fy(a.s); for (const q of [-1, 1]) m.add(new THREE.CylinderGeometry(3, 5.5, a.y - y0 + 5, 7), AR[1], X + q * (a.r + 4), (a.y + y0) / 2 - 2.5, a.s); G.add(m, matFacet); a.ring = new THREE.Mesh(new THREE.TorusGeometry(a.r - 0.6, 0.35, 6, 40), tor.clone()); a.ring.position.set(X, a.y, a.s); G.scene.add(a.ring); }
    for (const q of spires) { const X = cx(q.s) + q.u, y = fy(q.s), m = new Mold(); for (let k = 0; k < 5; k++) m.add(new THREE.CylinderGeometry(q.r * (1.1 - k * 0.1), q.r * (1.3 - k * 0.1), q.h / 5 + 0.3, 7), AR[k % 3], X + Math.sin(k * 2) * 0.7, y + (k + 0.5) * q.h / 5, q.s, { ry: k }); m.add(new THREE.DodecahedronGeometry(q.r * 1.35, 0), AR[1], X, y + q.h + 1, q.s, { s: [1, 0.6, 1] }); G.add(m, matFacet); }
    const puffs = G.inst(new THREE.IcosahedronGeometry(1, 0), warm.length * 9, { mat: new THREE.MeshBasicMaterial({ color: '#fff6d8', transparent: true, opacity: 0.5 }), cast: false });
    { let m = new Mold(), n = 0; for (let s = 40; s < END; s += 17) { if (++n % 20 === 0) { G.add(m, matFacet, false); m = new Mold(); } for (const q of [-1, 1]) { const u = q * (wide(s) + 19 + R() * 40), y = ground(u, s), k = 1 + R(), X = cx(s) + u; if (R() < 0.6) m.rod(X, y + 1.6 * k, s, 0.3 * k, 0.4 * k, 3.2 * k, '#4a7a4a').add(new THREE.ConeGeometry(2 * k, 5 * k, 6), s < 260 ? '#e8f2f0' : '#4f8a52', X, y + 5 * k, s); else m.add(new THREE.DodecahedronGeometry(2 * k, 0), '#b86a48', X, y + 0.6, s); if (R() < 0.35 && s > 100) { const v = q * wide(s) * (0.55 + R() * 0.3), Y = ground(v, s); m.pill(cx(s) + v, Y + 2, s, 0.5, 3, '#4f9a52').pill(cx(s) + v + 1, Y + 2.3, s, 0.32, 1.2, '#4f9a52', { rz: 0.5 }); } } } G.add(m, matFacet, false); }
    // jump platform, and the target a long way down
    { const y = ground(0, 0), m = new Mold().box(0, y + 0.1, -7, 5, 0.4, 16, '#c98d48').box(0, y + 0.35, 0.6, 5, 0.15, 0.6, '#e8322a'); for (const q of [-1, 1]) m.rod(q * 2.6, y + 1, -2, 0.1, 0.1, 2, '#fff').rod(q * 2.6, y + 1, -12, 0.1, 0.1, 2, '#fff').rod(q * 2.6, y + 1.9, -7, 0.07, 0.07, 10, '#e8524a', { rx: Math.PI / 2 }); G.add(m); const s = G.sign('NO PONCHOS', 4, 1.2, '#e8322a', '#fff', 0.7); s.position.set(-5, y + 2.6, -1); s.rotation.y = Math.PI - 0.3; G.scene.add(s); G.add(new Mold().rod(-5, y + 1, -0.9, 0.1, 0.1, 2.4, '#8a5a34')); }
    const PZ = END - 60, py = ground(0, PZ), bull = new THREE.Group(); bull.position.set(0, py, PZ); G.scene.add(bull); { const m = new Mold(); [[40, '#fff'], [30, '#e8322a'], [20, '#fff'], [11, '#e8322a'], [4.5, '#ffd24a']].forEach(([r, c], i) => m.add(new THREE.CylinderGeometry(r, r, 0.3, 40), c, 0, 0.5 + i * 0.12, 0)); m.box(0, 3, 0, 3, 5, 3, '#4a86e8').box(0, 5.7, 0, 3.4, 0.4, 3.4, '#fff').box(0, 2.8, -1.55, 2, 4, 0.1, '#dff0ff').ball(0.7, 2.8, -1.65, 0.16, '#14101a'); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; m.rod(Math.cos(a) * 43, 4, Math.sin(a) * 43, 0.16, 0.16, 8, '#fff').box(Math.cos(a) * 43, 7, Math.sin(a) * 43 + 1.2, 0.1, 1.6, 2.4, ['#e8322a', '#ffd24a', '#4ae8b2'][i % 3]); } bull.add(m.mesh(matWorld)); }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 240, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe14a', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false, fog: false })); beam.position.set(0, py + 120, PZ); G.scene.add(beam);

    // the poncho: one sheet whose corners are her hands and feet, rippled every frame
    const mkPoncho = c => { const g = new THREE.PlaneGeometry(1, 1, 8, 6), m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, flatShading: true })); m.castShadow = true; m.frustumCulled = false; const s = new THREE.Group(); s.add(m); G.scene.add(s); s.flap = (t, v, open) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = (i % 9) / 8 * 2 - 1, b = Math.floor(i / 9) / 6, w = lerp(0.35, lerp(1.25, 0.75, b), open); p.setXYZ(i, a * w, Math.sin(t * 24 + b * 7 + Math.abs(a) * 2) * 0.05 * (0.3 + b) * v + (1 - a * a) * 0.28 * open - 0.02, 0.5 - b * 1.75); } p.needsUpdate = true; g.computeVertexNormals(); }; return s; };
    const E = G.person(this.id), pon = mkPoncho(COLORS[this.id] || '#4a86e8');
    const fly = (q, pon, dt, t, x, y, z, yaw, pitch, bank, st) => { q.root.rotation.order = pon.rotation.order = 'YXZ'; if (st === 1) { q.root.position.set(x, y, z); q.root.rotation.set(1.35 + pitch * 0.9, yaw, -bank); q.root.translateY(-1.1); q.pose(dt, t, { speed: 0, spikeT: -1, set: { ar: 0, al: 0, arz: -1.35 + Math.sin(t * 20) * 0.03, alz: 1.35, fr: 0, fl: 0, lr: 0.15, ll: 0.15, sr: 0.25, sl: 0.25, hx: -0.85, tx: 0 } }); } else { q.root.position.set(x, y, z); q.root.rotation.set(0, yaw, 0); q.pose(dt, t, { speed: st === 2 ? 8 : 0, spikeT: -1, set: st === 3 ? { ar: -2.8, al: -2.8, arz: -0.4, alz: 0.4 } : undefined }); } pon.visible = st === 1; pon.position.set(x, y, z); pon.rotation.set(pitch * 0.9 - 0.15, yaw, -bank); pon.translateY(-0.2); pon.flap(t, 1, 1); };
    const P = { x: 0, y: ground(0, -12) + 0.3, s: -12, v: 0, pitch: 0, yaw: 0, bank: 0, st: 2 }; let got = 0, prox = 0, chain = 0, hearts = 5 + Math.floor(U.a / 2), safe = 0, time = 0, pts = 0, vy = 0, camY = P.y + 5, camX = 0, over = 0, close = 0, back = 0; const cam = new THREE.Vector3(0, P.y + 4, -22);
    const landed = dt => { cam.x = damp(cam.x, P.x + 8, 3, dt); cam.y = damp(cam.y, P.y + 6, 3, dt); cam.z = damp(cam.z, P.s - 14, 3, dt); G.camera.position.copy(cam); G.camera.lookAt(P.x, P.y + 1, P.s); };
    const thread = (i, far) => { const a = arches[i]; a.on = false; a.t = 0; a.ring.material.color.set('#4ae86a'); got++; if (got % 5 === 0 && hearts < 5) { hearts++; G.pop('Patched up!', P.x, P.y + 5, P.s + 12, 28, '#9fffc0'); } if (far) return; G.share('a', i); pts += 100; Sfx.coin(); G.pop(['Threaded!', 'Through the needle!', 'Wheee!', 'Again!'][i % 4], P.x, P.y + 3, P.s + 12, 34, '#ffe14a'); P.v += 3; };
    const crash = text => { if (safe > 0) return; hearts--; safe = 1.6; Sfx.hurt(); G.shake(0.7); G.flash(); G.burst(P.x, P.y, P.s, 26, ['#e89a58', '#c65f34', '#fff'], 9, 0.4); G.pop(text, P.x, P.y + 3, P.s + 6, 36, '#ff9a8a'); chain = 0; if (hearts > 0) { back = 0.01; } };
    return {
      side: {
        body: E.root, race: 25, angle: [3, 5], flat: [6], tag: 3, tagSize: 1.6, jump: 60, me: () => [P.x, P.y, P.s, P.yaw, P.pitch, P.bank, P.st],
        craft(m) { m.pon = mkPoncho(COLORS[m.who]); m.pon.userData.local = true; return m.q.root; },
        show(m, a, dt, t) { m.pon.visible = true; fly(m.q, m.pon, dt, t, a[0], a[1], a[2], a[3], a[4], a[5], a[6]); },
        on([k, i]) { if (k === 'a' && arches[i] && arches[i].on) thread(i, true); },
        rise(a) { Object.assign(P, { s: Math.max(4, a[2] - 12), pitch: 0, yaw: 0, bank: 0, v: 36, st: 1 }); P.x = cx(P.s); P.y = Math.max(a[1] + 3, fy(P.s) + 24); hearts = Math.max(3, hearts); safe = 2.5; cam.set(P.x, P.y + 5, P.s - 14); camX = P.x; camY = P.y; over = 0; },
      },
      state: { P, arches, spires, warm, cx, fy, ground, wide, PZ, py, get hearts() { return hearts; }, get got() { return got; } },
      over(dt, t) { if (P.st === 3) fly(E, pon, dt, t, P.x, P.y, P.s, Math.PI + 0.5, 0, 0, 3), landed(dt); },
      update(dt, t) {
        const I = G.in, tall = innerWidth < innerHeight; time += dt; safe -= dt;
        if (P.st === 2) { P.x = G.side ? (G.side.seat % 3) * 1.5 : 0; P.v = damp(P.v, 9, 3, dt); P.s += P.v * dt; P.y = ground(0, -5) + 0.3; if (P.s > 1) { P.st = 1; P.v = 24; P.pitch = 0.5; Sfx.jump(); G.banner('JUMP!'); } }
        else if (P.st === 1) {
          const flare = I.a, dive = I.y; P.pitch = damp(P.pitch, clamp(dive, -1, 1) * 0.85 + 0.12, 3.4, dt); P.bank = damp(P.bank, I.x * 0.95, 5, dt);
          // height for speed and speed for height
          const sink = Math.sin(P.pitch), slow = clamp((22 - P.v) / 10, 0, 1); P.v += (sink * 27 - (flare ? 26 : 0) - (P.v * P.v) * 0.0042) * dt; P.v = clamp(P.v, flare ? 9 : 13, 74);
          vy = damp(vy, -Math.sin(P.pitch) * P.v - 3 - slow * 12 * (P.pitch < 0.1 ? 1 : 0.3) + (flare ? 3 : 0), 5, dt); let h = P.y - fy(P.s);
          for (const w of warm) { const d = Math.hypot(w.u + cx(w.s) - P.x, w.s - P.s); if (d < 15) { vy += 62 * dt; if (!w.hit) { w.hit = true; Sfx.special(); G.banner('Warm air!'); } } }
          if (h > 92) vy -= (h - 92) * 2.5 * dt;
          const drift = (cx(P.s + 5) - cx(P.s)) / 5, f = Math.cos(P.pitch) * P.v; P.yaw = damp(P.yaw, Math.atan(drift * 0.8) - P.bank * 0.45, 5, dt); P.x += (drift * 0.66 * f - P.bank * (16 + P.v * 0.42)) * dt; P.s += f * dt * (G.side ? 1 + clamp((G.side.lead(2) - P.s - 12) / 400, 0, 0.3) : 1); P.y += vy * dt;
          const u = P.x - cx(P.s), gy = ground(u, P.s); let near = P.y - gy; for (const q of [-5, 5]) near = Math.min(near, P.y - ground(u + q, P.s)); let hit = P.y < gy + 0.7 ? (P.s > LAND - 60 ? 'land' : 'Canyon!') : '';
          for (const a of arches) { const ds = a.s - P.s; if (ds < -9 || ds > 9) continue; const d = Math.hypot(P.x - cx(a.s) - a.u, P.y - a.y); if (a.on && Math.abs(ds) < 2.5 && d < a.r) thread(a.i); if (Math.abs(ds) < 3) { if (d > a.r && d < a.r + 6.5) hit = hit || 'Bonk!'; else if (Math.abs(d - a.r) < 5) near = Math.min(near, 3); } }
          for (const q of spires) { const d = Math.hypot(P.x - cx(q.s) - q.u, P.s - q.s) - q.r; if (P.y < fy(q.s) + q.h + 3) { if (d < 0.8) hit = hit || 'Rock!'; near = Math.min(near, d); } }
          if (safe > 0.9 && hit !== 'land') hit = '';
          if (near < 6.5 && !hit && P.s > 120 && P.s < LAND - 60 && P.v > 24) { close = 0.5; prox += dt; chain += dt; pts += dt * (20 + P.v) * (1 + U.r * 0.05); if (Math.random() < 0.7) G.burst(P.x + rand(-1, 1), P.y - 0.5, P.s, 1, ['#ffe14a', '#fff'], 3, 0.16, 2); } else if ((close -= dt) < 0) { if (chain > 1.1) { G.pop(`Close call +${Math.round(chain * 50)}`, P.x, P.y + 3, P.s + 12, 30, '#9fe4ff'); Sfx.buy(); } chain = 0; }
          if (hit === 'land') {
            const d = Math.hypot(P.x, P.s - PZ), soft = P.v < 30 && vy > -16; if (P.s < PZ - 48) { P.y = gy + 1; vy = 5; P.v *= 0.86; G.burst(P.x, gy, P.s, 12, ['#e8b878', '#fff'], 6, 0.3); Sfx.stomp(); if (P.v < 16) P.v = 22; }
            else { P.st = 3; P.y = gy + (d < 2.4 ? 5.6 : d < 40 ? 0.9 : 0); const bulls = d < 6 ? 3 : d < 22 ? 2 : 1, score = got / arches.length; G.shake(0.5); Sfx.heavy(); G.burst(P.x, P.y, P.s, 40, ['#ffd24a', '#fff', '#e8322a'], 9, 0.3); G.banner(d < 6 ? 'BULLSEYE!' : d < 22 ? 'Nice landing' : 'Close enough'); P.yaw = Math.PI; over = 1; const n = (bulls === 3 ? 1 : bulls === 2 ? 0.7 : 0.3) + score + Math.min(0.5, prox / 30) + (soft ? 0.1 : 0); G.win(n > 1.5 ? 3 : n > 1 ? 2 : 1, `Landed ${Math.round(d)} m from the door with ${got} of ${arches.length} arches and ${Math.round(prox)} seconds of very close calls. The poncho held.`); }
          } else if (hit) crash(hit);
          if (back) { back = 0; const a = Math.max(20, P.s - 20); P.s = a; P.x = cx(a); P.y = fy(a) + 34; P.v = 30; vy = 0; P.bank = P.yaw = 0; P.pitch = 0; cam.set(P.x, P.y + 5, a - 14); }
          if (P.s > END + 40) { P.s = PZ - 130; P.y = py + 24; P.x = 0; P.v = 26; hearts--; G.banner('Too high! Go around'); }
        }
        fly(E, pon, dt, t, P.x, P.y, P.s, P.yaw, P.pitch, P.bank, P.st); E.root.visible = safe <= 0 || Math.sin(t * 40) > -0.3; pon.visible = pon.visible && E.root.visible;
        for (const a of arches) { const ds = a.s - P.s; a.ring.visible = ds > -30 && ds < 480 && (a.on || a.t < 0.6); if (!a.on) { a.t += dt; a.ring.scale.setScalar(1 + a.t * 0.6); a.ring.material.opacity = Math.max(0, 0.9 - a.t * 1.5); } else a.ring.scale.setScalar(1 + Math.sin(t * 5) * 0.015); }
        warm.forEach((w, i) => { if (Math.abs(w.s - P.s) > 450) return; for (let j = 0; j < 9; j++) { const k = (t * 0.28 + j / 9) % 1, a = t * 2 + j * 2.1; puffs.set(i * 9 + j, cx(w.s) + w.u + Math.cos(a) * 8, fy(w.s) + k * 80, w.s + Math.sin(a) * 8, a, a, 0, (w.s - P.s > 5 ? 1.1 : 0) * Math.sin(k * Math.PI)); } });
        // streaks of air past the camera when it is fast
        if (P.v > 42 && P.st === 1) for (let i = 0; i < 2; i++) { const a = rand(0, TAU); G.burst(P.x + Math.cos(a) * 9, P.y + Math.sin(a) * 6, P.s + 30, 1, ['#fff'], 0.2, 0.09, 0); }
        const D = tall ? 11.5 : 9.5, k = 1 - Math.exp(-dt * 9); camX = lerp(camX, P.x - cx(P.s), k); camY += (P.y - camY) * k; if (P.st === 3) landed(dt);
        else { const bx = P.s - D; cam.set(cx(bx) + camX - Math.sin(P.yaw) * 2, camY + 2.6 + P.pitch * 3.4, bx); cam.y = Math.max(cam.y, ground(cam.x - cx(bx), bx) + 1.5); G.camera.position.copy(cam); const ah = P.s + 14; if (P.st === 2) { cam.set(-3.5, P.y + 3.6, P.s - 6.5); G.camera.position.copy(cam); G.camera.lookAt(1, P.y - 1.5, P.s + 9); } else G.camera.lookAt(cx(ah) + camX * 0.9 - P.bank * 1.5, camY + (vy / Math.max(P.v, 12)) * 11 + 0.8, ah); if (P.st === 1) G.camera.rotateZ(P.bank * 0.22); }
        G.zoom = damp(G.zoom, 1 + clamp((P.v - 30) / 44, 0, 1) * 0.28, 3, dt); G.resize(); G.focus.set(P.x, P.y, P.s + 8); beam.material.opacity = 0.16 + Math.sin(t * 3) * 0.05;
        G.stat(`${Math.max(0, Math.round(PZ - P.s))} m\n${got} of ${arches.length} arches\n${Math.round(P.v * 3.6)} km/h`); G.bar(hearts / 5, close > 0 && chain > 0.3 ? 'CLOSE!' : 'Poncho', close > 0 && chain > 0.3 ? '#ffe14a' : hearts < 3 ? '#ff5a3c' : '#4ae86a');
        if (!over && hearts <= 0) { over = 1; G.lose(`The poncho is mostly holes, ${Math.round(PZ - P.s)} m from the door. Dive for speed, then pull up before the floor does.`); }
      },
    };
  },
};
