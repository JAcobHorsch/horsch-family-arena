// Shrunk onto the print bed; a skyscraper-size nozzle lays glowing plastic walls that become real climbable geometry in real time; dodge nozzle and hot lines, ride the moving bed, climb layer by layer to hit the emergency stop.
import * as THREE from 'three';
import { Mold, matWorld } from '../art.js';
import { G, Walker, clamp, damp, rand, wrap, TAU } from '../engine.js';
import { walk } from '../side.js';
import { nameOf } from '../cast.js';

const SEG = 44, LAYERS = 12, H = 0.95, R0 = 9.6, BR = 1.35, TOT = SEG * LAYERS, HOT = 2.3, WAIT = 3.5;
export default {
  id: 'jerod', key: 'jerod-nozzle', title: 'Hot End', kind: 'Inside the 3D printer', music: 'boss',
  line: '"I should not have crawled in here."',
  goal: 'The printer is building a tower. Run on the cooled plastic, hop up every new layer, and hit the red stop button at the top.',
  tip: 'Push up to run around the wall. Jump gaps, hot strings and new layers. Glowing orange is hot!',
  keysTip: 'W to run around the wall, A and D to shift over, Space to jump. Glowing orange is hot!',
  coop: 'Climb the same print. Whoever hits the button saves everybody',
  expr: 'surprised', controls: { stick: true, a: 'Jump' },
  build() {
    const U = G.up;
    G.sky({ top: '#232c52', hor: '#6e5c90', bot: '#2a2238', fog: [45, 150], hemi: 2.5, hemiTop: '#eef2ff', hemiBot: '#b08a8a', sun: 2.2, sunColor: '#ffe2b8', shadow: 24, dir: [-16, 34, 14] });
    // where the nozzle is after k beads: once around is one layer, and the outline slowly changes
    const wob = (l, a) => { const s = l < 6 ? [3, [0, 0.2, 0.7, 1.2, 1.2, 0.7]] : [5, [0.2, 0.7, 1, 1, 0.6, 0.2]]; return R0 + Math.sin(a * s[0]) * s[1][l % 6]; };
    const spot = (k, o = {}) => { k = clamp(k, 0, TOT - 0.001); const l = Math.floor(k / SEG), a = (k / SEG - l) * TAU, b = clamp((a - TAU + 0.5) / 0.5, 0, 1), r = wob(l, a) * (1 - b) + wob(Math.min(LAYERS - 1, l + 1), a) * b; o.x = Math.cos(a) * r; o.z = Math.sin(a) * r; o.y = (l + 1) * H; o.a = a; o.l = l; o.r = r; return o; };
    const A = {}, when = [], beads = []; { let t = WAIT; for (let k = 0; k <= TOT; k++) { when.push(t); t += 1 / (3.5 + Math.min(0.9, k / TOT * 1.3)); } } const DONE = when[TOT];
    const nozzleAt = t => { if (t <= WAIT) return 0; let a = 0, b = TOT; while (b - a > 1) { const m = (a + b) >> 1; if (when[m] <= t) a = m; else b = m; } return Math.min(TOT, a + (t - when[a]) / (when[b] - when[a])); };
    // gaps to jump, strings and blobs to hop, golden screws to grab
    const things = []; for (let k = 0; k < TOT; k++) beads.push({ gap: false });
    for (let l = 0; l < LAYERS; l++) { let j = l ? 7 : 12, n = 0; while (j < SEG - 7) { const k = l * SEG + Math.round(j), c = l ? (l + n * 2 + Math.floor(rand(0, 2))) % (l < 2 ? 2 : l < 4 ? 3 : 4) : 9; if (c === 1) things.push({ k: 'string', at: k }); else if (c === 2) { beads[k].gap = true; if (l > 6) beads[k + 1].gap = true; } else if (c === 3) things.push({ k: 'blob', at: k, side: rand(-0.55, 0.55) }); things.push({ k: 'gold', at: k + (c === 2 && l > 6 ? 0.5 : 0), h: c === 9 || !c ? 0.8 : 2, side: 0 }, { k: 'gold', at: k + 2.6, h: 0.8, side: rand(-0.6, 0.6) }); j += rand(8.2, 10.5) - l * 0.18; n++; } }
    for (const q of things) { const s = spot(q.at); q.l = s.l; q.a = s.a; q.y = s.y; q.x = Math.cos(s.a) * (s.r + (q.side || 0)); q.z = Math.sin(s.a) * (s.r + (q.side || 0)); q.t = when[Math.floor(q.at)] + (q.k === 'gold' ? HOT : 0.3); q.on = true; }
    const solids = [{ x: 0, y: 0, z: 0, w: 34, d: 34, h: 1 }];
    beads.forEach((b, k) => { const s = spot(k + 0.5, {}), e = spot(k, {}), f = spot(Math.min(k + 1, TOT - 0.01), {}); Object.assign(b, s, { k, t: when[k], ry: Math.atan2(-(k % SEG === SEG - 1 ? Math.cos(s.a) : f.z - e.z), k % SEG === SEG - 1 ? -Math.sin(s.a) : f.x - e.x) }); b.solid = { x: s.x, y: s.y, z: s.z, r: BR, h: H, off: true, b }; if (!b.gap) solids.push(b.solid); });
    // finale: a bridge to the middle
    const top = LAYERS * H, pad = []; for (let i = 0; i < 6; i++) { const q = { x: R0 - 1.6 - i * 1.55, y: top, z: 0, r: i === 5 ? 2.6 : 1.3, h: H, off: true, t: DONE + 0.4 + i * 0.45 }; pad.push(q); solids.push(q); }
    solids.push({ x: 0.2, y: top + 1.1, z: 0, r: 1.15, h: 1.1, off: true, stop: true }); const stopS = solids[solids.length - 1];

    // the bed stays under your feet, so everything else in the printer slides past it
    const bed = new Mold().box(0, -0.35, 0, 34, 0.7, 34, '#2c3044').box(0, 0, 0, 33, 0.04, 33, '#3d4460'); for (let i = -5; i <= 5; i++) bed.box(i * 3, 0.03, 0, 0.1, 0.02, 33, '#5a6488').box(0, 0.03, i * 3, 33, 0.02, 0.1, '#5a6488'); for (const s of [-1, 1]) for (const e of [-1, 1]) bed.rod(s * 15.6, 0.05, e * 15.6, 0.7, 0.7, 0.3, '#c9ccd8').box(s * 15.6, 0.22, e * 15.6, 1, 0.05, 0.16, '#3c4054'); bed.box(0, -2.4, 0, 8, 3.4, 8, '#22242f'); G.add(bed);
    const room = new THREE.Group(); G.scene.add(room); const g = new Mold();
    g.box(0, -6.6, 0, 300, 1, 300, '#8a5a3a'); for (let i = -14; i < 14; i++) g.box(0, -6.08, i * 10, 300, 0.02, 0.35, '#744a2e'); for (const s of [-1, 1]) g.rod(s * 9, -3.2, 0, 0.7, 0.7, 110, '#c9ccd8', { rx: Math.PI / 2 }).box(s * 21, 12, 0, 3, 46, 3, '#e8742a').box(s * 21, 35.5, 0, 4, 2, 4, '#2a2c3a').box(s * 21, -5, 0, 5, 3, 50, '#e8742a').rod(s * 18.6, 12, 0, 0.5, 0.5, 46, '#c9ccd8'); g.box(0, 36, 0, 46, 3, 3, '#e8742a');
    for (const [x, z, c, k] of [[-44, -28, '#e8524a', 1], [-46, -6, '#4a86e8', 1.2], [48, -34, '#4ae86a', 1.1], [46, 22, '#e84ad0', 1]]) g.rod(x, 1 * k, z, 10 * k, 10 * k, 1, '#22242f', { rx: Math.PI / 2 }).rod(x, 1 * k + 3, z, 7.6 * k, 7.6 * k, 6, c, { rx: Math.PI / 2 }).rod(x, 1 * k + 3, z + 3.4, 10 * k, 10 * k, 0.9, '#22242f', { rx: Math.PI / 2 }).rod(x, 1 * k + 3, z + 4, 3, 3, 0.4, '#8a5a3a', { rx: Math.PI / 2 });
    g.rod(-38, 4, 34, 8, 7.4, 20, '#f4f0e6').add(new THREE.TorusGeometry(5, 1.3, 8, 20), '#f4f0e6', -46, 4, 34).rod(-38, 14.1, 34, 7.3, 7.3, 0.2, '#4a2a1c').box(4, 14, -74, 64, 36, 3, '#1c1e28').box(4, 14, -72.4, 60, 32, 0.4, '#123a5a').box(4, -5, -74, 20, 3, 14, '#2a2c3a'); for (let i = 0; i < 9; i++) g.box(-14 + (i * 7) % 11, 25 - i * 2.8, -72, 12 + (i * 5) % 14, 1, 0.2, ['#4ae86a', '#ffd24a', '#7ab8ff'][i % 3]);
    for (let i = 0; i < 26; i++) g.add(new THREE.TorusGeometry(2 + i % 4, 0.35, 5, 16), i % 2 ? '#ffb04a' : '#ffd07a', 36 + Math.sin(i * 2.2) * 5, -4 + (i % 5) * 1.3, -4 + Math.cos(i * 1.7) * 6, { rx: i * 1.1, ry: i * 2.3 }); g.box(0, 30, 92, 300, 90, 2, '#3a3352').box(0, 30, -110, 300, 90, 2, '#3a3352').box(110, 30, 0, 2, 90, 240, '#40385a').box(-110, 30, 0, 2, 90, 240, '#40385a').box(-108.5, 34, -20, 1, 40, 50, '#a8d8ff').box(-108, 34, -20, 1, 40, 1.5, '#fff').box(-108, 34, -20, 1, 1.5, 50, '#fff');
    const rm = g.mesh(matWorld, false, false); room.add(rm); const note = G.sign('DO NOT\nCRAWL IN', 9, 7, '#ffe66a', '#14101a', 0.7); note.position.set(13.5, 33, 2.2); note.rotation.z = -0.06; room.add(note);
    const gantry = new THREE.Group(); room.add(gantry); gantry.add(new Mold().box(0, 8.4, -2.6, 42, 1.5, 1.2, '#8a90a4').rod(0, 10.4, -2.6, 0.35, 0.35, 42, '#c9ccd8', { rz: Math.PI / 2 }).box(-21, 9, -1.6, 4.4, 5, 3.4, '#2a2c3a').box(21, 9, -1.6, 4.4, 5, 3.4, '#2a2c3a').mesh(matWorld));
    // the hot end
    const noz = new THREE.Group(); G.scene.add(noz); const nm = new Mold().add(new THREE.CylinderGeometry(2.3, 0.42, 2.6, 24), '#ffcf5a', 0, 1.3, 0).add(new THREE.CylinderGeometry(2.3, 2.3, 1.2, 6), '#f0b040', 0, 3.1, 0).box(0.6, 5, 0, 5.6, 2.6, 4, '#d8503a').box(0.6, 5, 2.05, 3.4, 1.4, 0.1, '#fff'); for (let i = 0; i < 5; i++) nm.add(new THREE.CylinderGeometry(2.5, 2.5, 0.35, 20), '#c9ccd8', 0, 7.1 + i * 0.75, 0); nm.rod(0, 8.6, 0, 1.2, 1.2, 5, '#9aa0b4').box(0, 9.3, -1.2, 7.4, 5, 2.2, '#2a2c3a').box(-3.2, 9, 1, 0.8, 4.6, 4.4, '#2a2c3a').rod(0, 15, 0, 0.3, 0.3, 7, '#4ae86a').rod(2, 16, -1.5, 0.45, 0.45, 10, '#22242f', { rz: -0.25 });
    noz.add(nm.mesh(matWorld)); const sgn = G.sign('215°', 3.2, 1.3, '#ffffff', '#d8402a', 0.9); sgn.position.set(0.6, 5, 2.16); noz.add(sgn); const fan = new THREE.Group(); { const m = new Mold(); for (let i = 0; i < 5; i++) m.box(Math.cos(i * 1.257) * 1, Math.sin(i * 1.257) * 1, 0, 1.5, 0.6, 0.1, '#7adfff', { rz: i * 1.257, rx: 0.4 }); m.ball(0, 0, 0, 0.4, '#fff'); fan.add(m.mesh(matWorld)); } fan.position.set(0.8, 9.3, 1.9); noz.add(fan);
    const drip = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffb02a' })); noz.add(drip); const heat = new THREE.PointLight('#ff8a3c', 120, 22, 1.6); heat.position.y = 1; noz.add(heat);
    // emergency stop, dangling from the frame
    const stop = new THREE.Group(); stop.add(new Mold().rod(0, 0.55, 0, 1.2, 1.35, 1.1, '#ffd24a').rod(0, 1.25, 0, 0.45, 0.45, 0.4, '#8a90a4').ball(0, 1.6, 0, 1.15, '#ff2a3a', { s: [1, 0.55, 1] }).rod(0, 40, -1.3, 0.1, 0.1, 78, '#14101a').mesh(matWorld)); const lab = G.sign('STOP', 1.7, 0.62, '#14101a', '#ffd24a', 0.85); lab.position.set(0, 0.55, 1.36); stop.add(lab); const lab2 = lab.clone(); lab2.position.set(1.36, 0.55, 0); lab2.rotation.y = Math.PI / 2; stop.add(lab2); room.add(stop);

    // printed plastic: three squished lines per bead
    const bm = new Mold(); for (let i = 0; i < 3; i++) bm.add(new THREE.CylinderGeometry(1, 1, 1.62, 8).rotateY(Math.PI / 8).rotateZ(Math.PI / 2), i === 1 ? '#e6e6ee' : '#ffffff', 0, -H * (i + 0.5) / 3, 0, { s: [1, H / 6 * 1.08, BR] });
    const wall = G.inst(bm, TOT + 6, { tint: true }), glow = G.inst(new THREE.CylinderGeometry(1, 1, 1.6, 8).rotateY(Math.PI / 8).rotateZ(Math.PI / 2), 40, { tint: true, cast: false, receive: false, mat: new THREE.MeshBasicMaterial() }), C0 = new THREE.Color(), C1 = new THREE.Color('#ffc02a'), C2 = new THREE.Color('#ff4a10'), hue = l => C0.setHSL((0.52 + l * 0.083) % 1, 0.72, 0.6);
    const inf = new Mold(); for (let i = -5; i <= 5; i++) { const w = Math.sqrt(Math.max(0, 60 - i * i * 2.6)) * 2; inf.box(i * 1.5, 0.5, 0, 0.18, 1, w, '#d8c8f0').box(0, 0.5, i * 1.5, w, 1, 0.18, '#c8b4e8'); } const fill = G.add(inf); fill.scale.y = 0.001;
    const kinds = { string: new Mold().rod(0, 0.55, 0, 0.07, 0.07, BR * 2.1, '#ff7a1c', { rx: Math.PI / 2 }).rod(0, 0.4, -BR, 0.09, 0.14, 0.9, '#ffb04a').rod(0, 0.4, BR, 0.09, 0.14, 0.9, '#ffb04a').rod(0, 0.3, 0, 0.05, 0.05, BR * 2.1, '#ff9a3c', { rx: Math.PI / 2 }), blob: new Mold().ball(0, 0.25, 0, 0.62, '#ff6a1c', { s: [1, 0.85, 1] }).ball(0.1, 0.55, 0.05, 0.36, '#ffb02a').ball(0.05, 0.9, 0, 0.14, '#ffe27a'), gold: new Mold().rod(0, 0.28, 0, 0.3, 0.3, 0.16, '#ffd24a').rod(0, -0.06, 0, 0.13, 0.1, 0.6, '#ffe27a') }, K = {};
    for (const k in kinds) { const L = things.filter(q => q.k === k); K[k] = { L, m: G.inst(kinds[k], L.length, { cast: k === 'gold', mat: k === 'gold' ? matWorld : new THREE.MeshBasicMaterial({ vertexColors: true }) }) }; } const golds = K.gold.L;

    const S = new Walker(this.id, { x: R0, z: -7, yaw: 0, camYaw: 0, auto: 0, solids, speed: 7.4 + U.s * 0.1, jump: 9.4, grav: 24, dist: 7 }), me = nameOf(this.id);
    let clock = 0, hp = 100, safe = 0, got = 0, laid = 0, ca = -0.6, cy = 3, won = false, warn = 0, hint = 0, pushed = 0; const N = { x: R0, y: 0, z: 0, k: 0 }, cam = new THREE.Vector3(), aim = new THREE.Vector3();
    const back = () => { let k = clamp(Math.floor(N.k) - 13, 0, TOT - 4); while (k > 0 && (beads[k].gap || things.some(q => q.k !== 'gold' && Math.abs(q.at - k) < 2.5))) k--; const b = beads[k]; if (clock < WAIT + 5) S.place(R0, 0, -6); else S.place(b.x, b.y + 0.6, b.z); S.yaw = Math.atan2(-Math.sin(b.a), Math.cos(b.a)); safe = 1.8; };
    const ouch = (n, text, home) => { if (safe > 0 && !home) return; if (safe <= 0) { hp -= n * (1 - U.a * 0.06); Sfx.hurt(); G.flash('#ff7a2c', 0.4); G.shake(0.35); G.pop(text, S.x, S.y + 2, S.z, 36, '#ffb04a'); } safe = 1.1; if (home) back(); };
    const grab = (q, far) => { if (!q || !q.on) return; q.on = false; got++; if (!far) { G.share('g', golds.indexOf(q)); Sfx.coin(); hp = Math.min(100, hp + 2); } G.burst(q.x, q.y + q.h, q.z, 8, ['#ffd24a', '#fff'], 4, 0.14); };
    const pose = (k, t) => { spot(k, N); N.k = k; const f = clamp((clock - DONE) / 2.5, 0, 1); N.y += f * 7; N.x *= 1 - f; N.z *= 1 - f; if (!f && k > 0) N.y += Math.abs(Math.sin(t * 24)) * 0.06; };
    const common = (dt, t) => {
      pose(nozzleAt(clock), t); noz.position.set(N.x, N.y + (clock < WAIT ? (WAIT - clock) * 2.2 : 0), N.z); fan.rotation.z += dt * 24; drip.scale.setScalar(clock > DONE ? 0.01 : 0.9 + Math.sin(t * 30) * 0.12); heat.intensity = clock > DONE ? 30 : 120;
      room.position.z = N.z; gantry.position.y = noz.position.y; stop.position.set(0, clock > DONE ? top + Math.max(0, 9 - (clock - DONE) * 3.4) : N.y + 15, -N.z + N.z * clamp(1 - (clock - DONE) / 2, 0, 1)); stopS.off = clock < DONE + 2.7;
      while (laid < TOT && when[laid] <= clock) { const b = beads[laid]; if (!b.gap) { wall.set(laid, b.x, b.y, b.z, 0, b.ry, 0); wall.tint(laid, hue(b.l)); b.solid.off = false; } laid++; }
      pad.forEach((q, i) => { if (q.off && q.t <= clock) { q.off = false; wall.set(TOT + i, q.x, q.y, q.z, 0, 0, 0, q.r > 2 ? 3 : 1, 1, q.r > 2 ? 2 : 1); wall.tint(TOT + i, '#ffffff'); G.burst(q.x, q.y, q.z, 8, ['#ffb04a'], 3, 0.15); } });
      for (let i = 0; i < 40; i++) { const k = laid - 1 - i, b = beads[k], age = b ? clock - b.t : 9; if (!b || b.gap || age > HOT || clock > DONE + HOT) { glow.hide(i); continue; } const f = age / HOT; glow.set(i, b.x, b.y - H * 0.42, b.z, 0, b.ry, 0, 1.02, H * 0.5 * (1.07 - f * 0.09), BR * (1.05 - f * 0.06)); glow.setColorAt(i, hue(b.l).lerp(A.c || (A.c = new THREE.Color()).copy(C1).lerp(C2, Math.min(1, f * 1.6)), 1 - f ** 4)); } glow.instanceColor.needsUpdate = true;
      fill.scale.y = Math.max(0.001, damp(fill.scale.y, Math.max(0.001, (N.l - 0.6) * H), 2, dt));
      for (const k in K) K[k].L.forEach((q, i) => { const live = q.on && clock > q.t && N.l - q.l < 2; if (!live) { if (q.seen !== 0) { K[k].m.hide(i); q.seen = 0; } return; } q.seen = 1; const s = Math.min(1, (clock - q.t) * 4); if (k === 'gold') K[k].m.set(i, q.x, q.y + q.h + Math.sin(t * 3 + i) * 0.1, q.z, 0.35, t * 2.5 + i, 0, 1.15 * s); else K[k].m.set(i, q.x, q.y, q.z, 0, -q.a, 0, s * (k === 'blob' ? 1 + Math.sin(t * 9 + i) * 0.06 : 1), s, k === 'string' ? 1 : s, 1); });
      // the camera rides the wall behind you
      const a = Math.atan2(S.z, S.x), r = Math.hypot(S.x, S.z), tall = innerWidth < innerHeight; ca += wrap(a - ca) * (1 - Math.exp(-dt * 7)); cy = damp(cy, S.y, 5, dt); const bk = tall ? 0.8 : 0.66, R = clamp(r, 7, 12); cam.set(Math.cos(ca - bk) * (R + (tall ? 3.6 : 3)), cy + (tall ? 5.6 : 4.4), Math.sin(ca - bk) * (R + (tall ? 3.6 : 3))); aim.set(Math.cos(ca + 0.3) * (R - 0.6), cy + 0.9, Math.sin(ca + 0.3) * (R - 0.6)); if (clock > DONE + 1) { const k = clamp((clock - DONE - 1) * 0.5, 0, 0.75); aim.lerp(A.m || (A.m = new THREE.Vector3(0, top + 1.5, 0)), k); cam.y += k * 2; } G.camera.position.copy(cam); G.camera.lookAt(aim); G.focus.set(S.x * 0.6, S.y, S.z * 0.6);
    };
    return {
      side: { ...walk(S), clock: v => (v === undefined ? clock : (clock = v)), down(dt) { clock += dt; }, on([k, i]) { if (k === 'g') grab(golds[i], true); }, rise(a) { hp = Math.max(hp, 45); S.place(a[0], a[1] + 1, a[2]); safe = 3; if (S.y < (N.l - 1.5) * H) back(); } },
      state: { S, beads, things, golds, SEG, H, HOT, N, get clock() { return clock; }, get hp() { return hp; }, DONE, pad },
      update(dt, t) {
        clock += dt; safe -= dt; warn -= dt; const th = Math.atan2(S.z, S.x); S.camYaw = Math.atan2(-Math.sin(th), Math.cos(th)); if (clock > DONE + 1 && Math.hypot(S.x, S.z) < 8) S.camYaw = damp(pushed || S.camYaw, S.camYaw, 1, dt); pushed = S.camYaw;
        common(dt, t); S.update(dt, { noCam: true }); if (!S.on && S.vy < 0) { /* pull gently back over the wall, so a curve never throws anybody off */ const r = Math.hypot(S.x, S.z), k = (wob(Math.min(N.l, LAYERS - 1), th < 0 ? th + TAU : th) - r) * dt * 1.5; if (Math.abs(r - R0) < 3.2) { S.x += S.x / r * k; S.z += S.z / r * k; } }
        S.x = clamp(S.x, -16, 16); S.z = clamp(S.z, -16, 16); S.p.root.visible = safe <= 0 || Math.sin(t * 40) > -0.3;
        const b = S.on && S.on.b; if (b && clock - b.t < HOT * (0.86 - U.a * 0.03) && clock < DONE + 1) { ouch(7, 'Hot hot hot!'); const a = b.a; S.vx = Math.sin(a) * 7; S.vz = -Math.cos(a) * 7; S.vy = 7; S.on = null; S.stun = 0.35; }
        const nd = Math.hypot(S.x - N.x, S.z - N.z), busy = clock > WAIT && clock < DONE; if (busy && nd < 1.7 && S.y > N.y - 2.4 && S.y < N.y + 4) ouch(18, 'Squished!', true);
        const lead = ((th - N.a) % TAU + TAU) % TAU; if (busy && lead < 0.75 && lead > 0.15 && N.l > 0 && warn <= 0 && safe <= 0) { warn = 4; G.banner('Nozzle behind you!'); Sfx.creak(); }
        if (safe <= 0) for (const q of things) { if (!q.on || q.k === 'gold' || clock < q.t || Math.abs(q.y - S.y) > 1.2 || N.l - q.l > 1) continue; const d = Math.hypot(q.x - S.x, q.z - S.z); if (q.k === 'blob' ? d < 0.85 && S.y < q.y + 0.75 : d < 1.6 && Math.abs(wrap(th - q.a)) * R0 < 0.3 && S.y < q.y + 0.55) { ouch(8, q.k === 'blob' ? 'Ow, a zit!' : 'Stringing!'); S.vx = Math.sin(th) * 5; S.vz = -Math.cos(th) * 5; S.vy = 6; S.on = null; S.stun = 0.35; } }
        for (const q of golds) if (q.on && clock > q.t && Math.abs(q.x - S.x) < 1.6 && Math.hypot(q.x - S.x, q.z - S.z) < 1.05 + U.r * 0.08 && Math.abs(q.y + q.h - S.y - 0.9) < 1.3) grab(q);
        if (S.y < (Math.min(N.l, LAYERS - 1) - 1.3) * H && clock > WAIT + 6) ouch(12, S.x * S.x + S.z * S.z < R0 * R0 ? 'Into the infill!' : 'Off the edge!', true); else if (clock > WAIT + 9 && S.y < H * 0.6 && hint <= 0) { hint = 6; G.banner('Hop up on the wall!'); } hint -= dt;
        G.stat(clock > DONE ? 'Hit the button!' : `Layer ${Math.min(LAYERS, N.l + 1)} of ${LAYERS}\n${got} screws`); G.bar(hp / 100, me, hp < 35 ? '#ff5a3c' : '#4ae86a'); if (clock > DONE && !won) { won = true; G.banner('Hit the stop button!'); Sfx.special(); }
        if (!stopS.off && Math.hypot(S.x - 0.2, S.z) < 1.9) { stop.children[0].scale.y = 0.85; Sfx.heavy(); G.shake(0.6); G.burst(0, top + 2, 0, 50, ['#ff2a3a', '#ffd24a', '#fff'], 9, 0.3); G.win(hp >= 45 && got >= golds.length * 0.4 ? 3 : hp >= 25 || got >= golds.length * 0.5 ? 2 : 1, `Print cancelled at 99 percent. ${got} golden screws and ${Math.round(hp)}% ${me}.`); }
        else if (clock > DONE + 30) G.out(1, 'The printer ran out of filament before you reached the button. That counts.'); else if (hp <= 0) G.lose(`${me} is part of the print now. Stay between the glowing plastic ahead and the nozzle behind.`);
      },
      over: common,
    };
  },
};
