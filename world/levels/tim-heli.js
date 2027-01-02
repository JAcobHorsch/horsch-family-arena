// Tim flies the fire helicopter. A bucket on a rope, one lake, and a forest that will not stop burning.
import * as THREE from 'three';
import { Mold, matWorld, matFacet, bake } from '../art.js';
import { G, clamp, damp, lerp, rand, seeded, wrap, TAU } from '../engine.js';

const ROPE = 7.4, CRUISE = 15.5, NT = 150, HURT = 62, PAD = [0, 41];
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const H = (x, z) => {
  const d = Math.hypot(x * 0.85, z), r = Math.hypot(x, z), pad = smooth((Math.hypot(x - PAD[0], z - PAD[1]) - 8) / 9);
  const hill = 4.5 + 5 * Math.sin(x * 0.045 + 1) * Math.cos(z * 0.05) + 2.6 * Math.sin(x * 0.09 + z * 0.07);
  return lerp(-3, lerp(1.4, Math.max(1.2, hill), pad), smooth((d - 20) / 17)) + (r > 86 ? 36 * smooth((r - 86) / 52) * (0.85 + 0.3 * Math.sin(Math.atan2(x, z) * 5 + 1) + 0.15 * Math.sin(Math.atan2(x, z) * 13)) : 0);
};
export default {
  id: 'tim', key: 'tim-heli', title: 'Bucket Brigade', kind: 'Firefighting helicopter', music: 'boss',
  line: '"Nobody told me this thing had a pedal."',
  goal: 'Dip the bucket in the lake, dump it on the fires, and fly the campers (and the bear) back to the landing pad.',
  tip: 'Left thumb flies. Hold Lower to dip or pick somebody up. Hold Dump over the flames.',
  keysTip: 'WASD to fly, drag to look, hold J to lower, hold Space to dump.',
  coop: 'Two buckets, one forest. Split up!',
  controls: { stick: true, look: true, a: 'Dump', b: 'Lower' },
  build() {
    const U = G.up, R = seeded(417), boss = () => !G.side || G.side.host;
    G.sky({ top: '#3a78b8', hor: '#ffc890', hemiTop: '#ffe8d0', hemiBot: '#8a7a50', hemi: 1.7, sun: 2.6, sunColor: '#ffd0a0', fog: [80, 250], clouds: 90, cloudTint: '#ffe0c0', shadow: 34, dir: [-26, 40, 18] });
    // the valley
    const gg = new THREE.PlaneGeometry(300, 300, 110, 110).rotateX(-Math.PI / 2), p = gg.attributes.position, col = [], c = new THREE.Color(), c2 = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = H(x, z); p.setY(i, h); const sl = Math.hypot(H(x + 1, z) - h, H(x, z + 1) - h); c.set(h < 0.6 ? '#d8c088' : sl > 0.75 ? '#8a7a70' : '#7fae48').lerp(c2.set(h > 25 ? '#ffffff' : h < 0.6 ? '#c8ac70' : '#5c9440'), h > 25 ? 0.9 : R() * 0.7); col.push(c.r, c.g, c.b); }
    gg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); gg.computeVertexNormals(); const land = new THREE.Mesh(gg, matFacet); land.receiveShadow = true; G.scene.add(land);
    const wave = G.tex(128, 128, (g, w) => { g.fillStyle = '#3aa0d0'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2.5; for (let i = 0; i < 9; i++) { const x = (i * 47) % 110, y = (i * 31) % 120 + 4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 9, y - 6, x + 18, y); g.stroke(); } }, [9, 9]);
    const lake = new THREE.Mesh(new THREE.CircleGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: wave, transparent: true, opacity: 0.88 })); lake.receiveShadow = true; G.scene.add(lake);
    // landing pad, cabin, lookout tower, tents and a dock
    const g = new Mold(), [px, pz] = PAD; g.rod(px, 1.45, pz, 6, 6.3, 0.3, '#5a6070').rod(px, 1.62, pz, 5.4, 5.4, 0.04, '#ffd24a').rod(px, 1.64, pz, 5, 5, 0.04, '#5a6070').box(px - 1.3, 1.69, pz, 0.7, 0.04, 4.6, '#fff').box(px + 1.3, 1.69, pz, 0.7, 0.04, 4.6, '#fff').box(px, 1.69, pz, 2, 0.04, 0.7, '#fff'); for (let i = 0; i < 12; i++) g.ball(px + Math.cos(i / 12 * TAU) * 5.8, 1.7, pz + Math.sin(i / 12 * TAU) * 5.8, 0.2, i % 2 ? '#ff5a3c' : '#fff6c0');
    const cab = (x, z, w, d) => { const y = H(x, z); g.box(x, y + 1.6, z, w, 3.6, d, '#9a6234'); for (let i = 0; i < 6; i++) g.box(x, y + 0.3 + i * 0.6, z, w + 0.12, 0.12, d + 0.12, '#7a4a26'); for (const s of [-1, 1]) g.box(x + s * w * 0.27, y + 4.2, z, w * 0.72, 0.25, d + 1.4, '#b83a2e', { rz: -s * 0.6 }); g.box(x, y + 1.2, z - d / 2 - 0.06, 1.3, 2.4, 0.1, '#4a2c1a').box(x - 2, y + 1.9, z - d / 2 - 0.06, 1.2, 1.1, 0.1, '#ffe9a0').box(x + 2, y + 1.9, z - d / 2 - 0.06, 1.2, 1.1, 0.1, '#ffe9a0').box(x + w * 0.3, y + 5, z + 1, 0.8, 2.4, 0.8, '#8a8a92'); };
    cab(-13, 47, 7, 5); { const x = 14, z = 47, y = H(x, z); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.rod(x + a * 1.4, y + 4, z + b * 1.4, 0.16, 0.2, 8.4, '#7a4a26'); g.box(x, y + 8.2, z, 4.4, 0.3, 4.4, '#9a6234').box(x, y + 9.4, z, 3, 2.2, 3, '#c98d48').box(x, y + 9.7, z, 3.1, 0.8, 3.1, '#8ad8ff').cone(x, y + 11.3, z, 3, 1.8, '#b83a2e'); }
    g.box(0, 0.5, 31, 1.8, 0.2, 9, '#a8713a'); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) g.rod(s * 0.8, -0.2, 27.5 + i * 2.4, 0.13, 0.13, 2, '#7a4a26');
    // rocks where people are stuck
    const SPOT = [[-52, -14], [44, 34], [-36, -54], [60, -22], [14, -62]], WHO = ['brooks', 'addi', 'dayne', 'hayes'];
    for (const [x, z] of SPOT) { const y = H(x, z); g.rod(x, y + 0.3, z, 2.6, 3.4, 1.4, '#9a9088').rod(x, y + 1.02, z, 2.3, 2.5, 0.1, '#b8aea4'); for (let i = 0; i < 5; i++) g.ball(x + Math.cos(i * 1.3) * 3.2, y, z + Math.sin(i * 1.3) * 3.2, 0.7 + R() * 0.5, '#8a8078'); g.add(new THREE.ConeGeometry(1.5, 1.9, 4), ['#ff9a4a', '#4adbe8', '#ffd24a', '#e84a92', '#8a5a34'][SPOT.findIndex(q => q[0] === x)], x + 4.6, H(x + 4.6, z) + 0.9, z + 1); }
    for (let i = 0; i < 46; i++) { const a = R() * TAU, r = 27 + R() * 55, x = Math.cos(a) * r, z = Math.sin(a) * r; if (H(x, z) > 1) g.ball(x, H(x, z), z, 0.35 + R() * 0.7, i % 3 ? '#98a088' : '#6a9a48', { s: [1.2, 0.7, 1] }); } G.add(g);
    const guys = WHO.map(id => { const q = G.person(id, true); q.root.updateMatrixWorld(true); for (let i = 0; i < 30; i++) q.pose(0.05, 0, { speed: 0, spikeT: -1, set: { ar: -2.7, al: -2.7, arz: -0.4, alz: 0.4 } }); const m = bake(q); G.scene.remove(q.root); return G.add(m); });
    const bm = new Mold().ball(0, 1, 0, 0.85, '#7a4a2a', { s: [1, 1.15, 0.95] }).ball(0, 0.95, 0.35, 0.6, '#a87a4a', { s: [0.9, 1.1, 0.8] }).ball(0, 2.1, 0.1, 0.55, '#7a4a2a').ball(0, 1.98, 0.55, 0.26, '#c89a68').ball(0, 2.08, 0.78, 0.1, '#14101a'); for (const s of [-1, 1]) bm.ball(s * 0.42, 2.55, 0.05, 0.2, '#7a4a2a').ball(s * 0.2, 2.25, 0.55, 0.09, '#fff').ball(s * 0.19, 2.25, 0.63, 0.05, '#14101a').pill(s * 0.9, 1.9, 0.1, 0.24, 0.8, '#6a3e22', { rz: -s * 0.6 }).pill(s * 0.45, 0.2, 0.25, 0.3, 0.3, '#6a3e22', { rx: 1.3 }); guys.push(G.add(bm));
    const res = SPOT.map(([x, z], i) => ({ i, x, z, y: H(x, z) + 1.05, st: 0, by: null, m: guys[i], hop: 0 }));
    const flare = new THREE.Mesh(new THREE.ConeGeometry(1.1, 26, 10, 1, true).translate(0, 13, 0), new THREE.MeshBasicMaterial({ color: '#ff7ae0', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, fog: false })), flares = SPOT.map(() => { const m = flare.clone(); G.scene.add(m); return m; });
    // the forest, and everything a tree can go through
    const trees = []; for (let n = 0; trees.length < NT && n < 9000; n++) { const a = R() * TAU, r = 36 + R() * 50, x = Math.cos(a) * r, z = Math.sin(a) * r; if (H(x, z) < 1.6 || Math.hypot(x - px, z - pz) < 19 || SPOT.some(q => Math.hypot(q[0] - x, q[1] - z) < 6.5) || trees.some(q => Math.hypot(q.x - x, q.z - z) < 4.3)) continue; trees.push({ i: trees.length, x, z, y: H(x, z) - 0.1, s: 0.85 + R() * 0.6, heat: 0, fuel: 1, wet: 0, was: -1, yaw: R() * 6 }); }
    for (const t of trees) t.near = trees.filter(o => o !== t && Math.hypot(o.x - t.x, o.z - t.z) < 9).map(o => o.i);
    const TI = G.inst(new Mold().rod(0, 0.9, 0, 0.2, 0.32, 1.9, '#b08060').cone(0, 2.3, 0, 1.7, 2.5, '#ffffff').cone(0, 3.7, 0, 1.3, 2.2, '#f0fff0').cone(0, 5, 0, 0.85, 1.9, '#ffffff'), trees.length, { tint: true, mat: matFacet });
    const FI = G.inst(new THREE.LatheGeometry([[0.3, 0], [0.75, 0.45], [0.82, 0.9], [0.55, 1.6], [0.3, 2.3], [0, 3.2]].map(q => new THREE.Vector2(...q)), 7), trees.length * 3, { tint: true, mat: new THREE.MeshBasicMaterial(), cast: false, receive: false }), SN = 110;
    const SI = G.inst(new THREE.IcosahedronGeometry(1, 2), SN, { tint: true, mat: new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.3, depthWrite: false }), cast: false, receive: false }), sm = Array.from({ length: SN }, () => ({ l: 0 })); let si = 0;
    const tintOf = q => (q.fuel <= 0 ? '#2a2420' : q.fuel < 0.6 ? '#6a5a30' : ['#4f9a44', '#3f8a4a', '#5faa48'][q.i % 3]);
    const WN = 260, WI = G.inst(new THREE.IcosahedronGeometry(0.2, 0), WN, { mat: new THREE.MeshBasicMaterial({ color: '#9fe8ff' }), cast: false, receive: false }), drops = Array.from({ length: WN }, () => ({ l: 0 })); let wi = 0;
    // helicopter and bucket, one for each player
    const hg = new Mold().ball(0, -0.42, 0.25, 1.25, '#d43b2f', { s: [0.95, 0.52, 1.3] }).box(0, 0.1, -1.05, 1.5, 1.5, 0.9, '#d43b2f').box(0, 0.1, -0.2, 1, 1, 0.16, '#4a4a54').box(0, -0.35, 0, 2.1, 0.3, 2.7, '#fff').rod(0, 0.3, -3, 0.16, 0.42, 3.6, '#d43b2f', { rx: -Math.PI / 2 }).box(0, 0.9, -4.7, 0.14, 1.6, 0.8, '#ffd24a').box(0, 0.35, -4.5, 1.7, 0.1, 0.5, '#fff').rod(0, 1.25, -0.5, 0.13, 0.2, 0.6, '#3a3a44').box(0, 0.95, -0.7, 0.9, 0.5, 1.5, '#b02a22'); for (const s of [-1, 1]) { g; hg.rod(s * 0.95, -1.35, 0, 0.08, 0.08, 3.4, '#3a3a44', { rx: Math.PI / 2 }).rod(s * 0.8, -1, 0.7, 0.06, 0.06, 0.8, '#3a3a44', { rz: s * 0.4 }).rod(s * 0.8, -1, -0.7, 0.06, 0.06, 0.8, '#3a3a44', { rz: s * 0.4 }).ball(s * 0.7, -0.3, 1.45, 0.15, '#fff6c0'); }
    const hGeo = hg.geometry(), rGeo = new Mold().box(0, 0, 0, 0.32, 0.05, 8.6, '#2a2a34').box(0, 0, 0, 8.6, 0.05, 0.32, '#2a2a34').box(0, 0, 4, 0.34, 0.06, 0.6, '#ffd24a').box(0, 0, -4, 0.34, 0.06, 0.6, '#ffd24a').ball(0, 0.05, 0, 0.25, '#8a90a4').geometry(), tGeo = new Mold().box(0, 0, 0, 0.05, 1.7, 0.14, '#2a2a34').geometry();
    const bGeo = new Mold().add(new THREE.CylinderGeometry(1, 0.72, 1.3, 14, 1, true), '#ff8a2a', 0, 0, 0).rod(0, -0.62, 0, 0.72, 0.72, 0.06, '#c85a1a').add(new THREE.TorusGeometry(1, 0.09, 6, 18), '#fff', 0, 0.65, 0, { rx: Math.PI / 2 }).add(new THREE.CylinderGeometry(0.96, 0.7, 1.25, 14, 1, true), '#b85a1a', 0, 0.02, 0, { s: [-1, 1, 1] }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; bGeo.rod(Math.cos(a) * 0.5, 1.35, Math.sin(a) * 0.5, 0.025, 0.025, 1.65, '#fff', { rx: -Math.sin(a) * 0.62, rz: Math.cos(a) * 0.62 }); } const bkGeo = bGeo.geometry();
    const glass = new THREE.MeshLambertMaterial({ color: '#bfeaff', transparent: true, opacity: 0.3, depthWrite: false }), poolM = new THREE.MeshBasicMaterial({ color: '#7fdcff' }), ropeM = new THREE.MeshBasicMaterial({ color: '#2a2430' });
    const mk = q => {
      const o = { heli: new THREE.Group(), bucket: new THREE.Mesh(bkGeo, matWorld), rope: new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 5).translate(0, -0.5, 0), ropeM), pool: new THREE.Mesh(new THREE.CircleGeometry(0.9, 16).rotateX(-Math.PI / 2), poolM), rotor: new THREE.Mesh(rGeo, matWorld), tail: new THREE.Mesh(tGeo, matWorld) };
      const body = new THREE.Mesh(hGeo, matWorld), gl = new THREE.Mesh(new THREE.SphereGeometry(1.12, 14, 10), glass); gl.position.set(0, 0.3, 0.55); gl.scale.set(0.95, 1.05, 1.15); body.castShadow = o.bucket.castShadow = o.rotor.castShadow = true; o.rotor.position.set(0, 1.6, -0.5); o.tail.position.set(0.18, 0.9, -4.8); o.bucket.add(o.pool); q.root.position.set(0, -0.72, 0.4); q.root.rotation.set(0, 0, 0); q.root.scale.setScalar(0.95); o.heli.add(body, gl, o.rotor, o.tail, q.root); G.scene.add(o.heli, o.bucket, o.rope); return o;
    };
    const sit = (q, dt, t, x = 0) => q.pose(dt, t, { speed: 0, spikeT: -1, set: { hipY: 0.42, lr: -1.45, ll: -1.45, sr: 1.3, sl: 1.3, ar: -1 - x * 0.2, al: -1 + x * 0.2, fr: -0.6, fl: -0.6, tx: 0.05 } });
    const v = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
    const draw = (o, x, y, z, yaw, tp, tr, bx, by, bz, w, dt) => { o.heli.position.set(x, y, z); o.heli.rotation.set(tp, yaw, tr, 'YXZ'); o.rotor.rotation.y += dt * 31; o.tail.rotation.x += dt * 37; o.bucket.position.set(bx, by, bz); dir.set(x - bx, y - 1 - by, z - bz); const l = dir.length(); o.bucket.quaternion.setFromUnitVectors(UP, dir.normalize()); o.rope.position.set(x, y - 1, z); o.rope.scale.y = Math.max(0.1, l - 2.1); o.rope.quaternion.copy(o.bucket.quaternion); o.pool.position.y = -0.5 + w * 1.05; o.pool.visible = w > 0.03; };
    const P = G.person(this.id), me = mk(P), h = { x: 0, z: PAD[1] - 3, y: 18, vx: 0, vz: 0, vy: 0, yaw: Math.PI, camYaw: Math.PI, tp: 0, tr: 0 }, b = { x: 0, y: 11, z: PAD[1] - 3, vx: 0, vy: 0, vz: 0, w: 0, drip: 0 };
    const mark = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.9, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, depthTest: false })); mark.renderOrder = 3; G.scene.add(mark);
    const arrow = G.add(new Mold().add(new THREE.ConeGeometry(0.7, 1.5, 4), '#ffd24a', 0, 0, 0.9, { rx: Math.PI / 2, s: [1, 1, 0.4] }).box(0, 0, -0.3, 0.45, 0.25, 1.3, '#ffd24a'), new THREE.MeshBasicMaterial({ vertexColors: true }), false, false);
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.5, 70, 5).translate(0, 35, 0), new THREE.MeshBasicMaterial({ color: '#fffbd0', fog: false })); bolt.visible = false; G.scene.add(bolt);
    let time = 0, lost = 0, saved = 0, pitch = 0.36, wave2 = 0, burning = 0, out = 0, first = 0, splash = 0, boltT = 0; const hits = new Map(); let since = 0, STRIKE = [[26, -44, -30], [58, 34, -46], [90, 52, 12], [118, -24, 62]], lean = 0;
    const light = (x, z, n) => { const q = [...trees].filter(o => o.fuel > 0).sort((a, c) => Math.hypot(a.x - x, a.z - z) - Math.hypot(c.x - x, c.z - z)).slice(0, n); for (const o of q) { o.heat = Math.max(o.heat, 0.45); o.wet = 0; } };
    light(20, -46, 5); light(-50, 6, 4);
    const soak = (q, n) => { q.wet = 14; if (q.heat > 0) { q.heat -= n; if (q.heat <= 0) { q.heat = 0; out++; Sfx.coin(); G.pop('Psssh!', q.x, q.y + 6, q.z, 24, '#9fe8ff'); G.burst(q.x, q.y + 3, q.z, 8, ['#fff', '#d8e4ec'], 3, 0.5, -4); } } };
    const take = (q, by, far) => { q.st = 1; q.by = by; Sfx.jump(); if (!far) { G.share('p', q.i); G.pop(q.i === 4 ? 'BEAR HUG!' : 'Got you!', b.x, b.y + 2, b.z, 32, '#4ae86a'); G.banner('To the landing pad!'); } };
    const land2 = (q, far) => { q.st = 2; q.by = null; q.hop = 1; q.a = saved * 1.1 + 0.4; saved++; Sfx.victory(); G.pop(q.i === 4 ? 'The bear is fine!' : 'Safe!', PAD[0], 5, PAD[1], 38, '#4ae86a'); if (!far) G.share('d', q.i); };
    return {
      side: {
        body: me.heli, timed: true, angle: [3], jump: 60, tag: 3.2, tagSize: 2.2,
        me: () => [h.x, h.y, h.z, h.yaw, h.tp, h.tr, b.x, b.y, b.z, b.w / 100, pour ? 1 : 0], flat: [10],
        craft(m) { Object.assign(m, mk(m.q)); return m.heli; },
        show(m, a, dt, t) { draw(m, a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9], dt); sit(m.q, dt, t); if (a[10]) spill(a[6], a[7], a[8], 0, 0, 0, dt, false); },
        on([k, i, n], m) { if (k === 'w' && trees[i]) soak(trees[i], n); else if (k === 'p' && res[i] && res[i].st === 0) take(res[i], m, true); else if (k === 'd' && res[i] && res[i].st < 2) land2(res[i], true); else if (k === 'z') strike(i, true); },
        // the host's forest: five trees to a number, 0-7 burning, 8 gone
        sync() { const o = []; for (let i = 0; i < trees.length; i += 5) { let n = 0; for (let j = 4; j >= 0; j--) { const q = trees[i + j]; n = n * 10 + (!q ? 0 : q.fuel <= 0 ? 8 : q.heat > 0 ? 1 + Math.round(q.heat * 6) : 0); } o.push(n); } return o; },
        put(a) { a.forEach((n, k) => { for (let j = 0; j < 5; j++) { const q = trees[k * 5 + j], d = n % 10; n = Math.floor(n / 10); if (!q) continue; if (d === 8) { q.fuel = 0; q.heat = 0; } else { const w = d ? (d - 1) / 6 : 0; if (!d !== !q.heat || Math.abs(w - q.heat) > 0.2) q.heat = d ? Math.max(0.05, w) : 0; if (q.fuel <= 0) q.fuel = 0.5; } } }); },
        rise(a) { h.x = a[0] + 6; h.z = a[2]; b.x = h.x; b.z = h.z; },
      },
      state: { h, b, trees, res, H, PAD, get time() { return time; }, get lost() { return lost; }, get saved() { return saved; }, get burning() { return burning; } },
      update(dt, t) {
        const I = G.in; time += dt; h.camYaw -= I.lookX; pitch = clamp(pitch + I.lookY * 0.7, 0.15, 1.1);
        const mag = Math.min(1, Math.hypot(I.x, I.y)), s = Math.sin(h.camYaw), cc = Math.cos(h.camYaw), load = res.find(q => q.st === 1 && q.by === me), top = (19 + U.s * 0.8) * (I.b ? 0.5 : 1) * (load && load.i === 4 ? 0.8 : 1), wx = (I.y * s - I.x * cc) * top, wz = (I.y * cc + I.x * s) * top;
        h.vx = damp(h.vx, mag > 0.1 ? wx : 0, 1.9, dt); h.vz = damp(h.vz, mag > 0.1 ? wz : 0, 1.9, dt); h.x += h.vx * dt; h.z += h.vz * dt; const r = Math.hypot(h.x, h.z); if (r > 90) { h.x *= 90 / r; h.z *= 90 / r; }
        const sp = Math.hypot(h.vx, h.vz); if (sp > 2) { const o = wrap(Math.atan2(h.vx, h.vz) - h.yaw); h.yaw += o * Math.min(1, dt * 2.6); if (mag > 0.3) { const k = wrap(Math.atan2(h.vx, h.vz) - h.camYaw); if (Math.abs(k) < 2.5) h.camYaw += k * dt * 0.75; } }
        const gy = Math.max(0, H(b.x, b.z)), ahead = Math.max(0, H(h.x, h.z), H(h.x + h.vx * 0.7, h.z + h.vz * 0.7) - 2, gy), goal = I.b ? gy + ROPE + 1.1 : ahead + CRUISE; h.y = damp(h.y, goal, I.b ? 2.4 : 1.6, dt);
        const fs = Math.sin(h.yaw), fc = Math.cos(h.yaw), ax = wx * (mag > 0.1) - h.vx, az = wz * (mag > 0.1) - h.vz; h.tp = damp(h.tp, clamp((h.vx * fs + h.vz * fc) * 0.011 + (ax * fs + az * fc) * 0.016, -0.4, 0.45), 4, dt); h.tr = damp(h.tr, clamp((ax * fc - az * fs) * -0.02, -0.45, 0.45), 4, dt);
        // the bucket hangs on, more or less
        for (let k = 0; k < 2; k++) { const d = dt / 2; b.vy -= 27 * d; const dr = Math.exp(-d * (1.05 + U.a * 0.05)); b.vx *= dr; b.vz *= dr; b.x += b.vx * d; b.y += b.vy * d; b.z += b.vz * d; let ex = b.x - h.x, ey = b.y - h.y + 1, ez = b.z - h.z; const l = Math.hypot(ex, ey, ez); if (l > ROPE) { ex /= l; ey /= l; ez /= l; b.x = h.x + ex * ROPE; b.y = h.y - 1 + ey * ROPE; b.z = h.z + ez * ROPE; const q = (b.vx - h.vx) * ex + b.vy * ey + (b.vz - h.vz) * ez; if (q > 0) { b.vx -= q * ex; b.vy -= q * ey; b.vz -= q * ez; } } const f = H(b.x, b.z), wet = f < -0.2 ? -0.35 : f + 0.65; if (b.y < wet) { b.y = wet; b.vy = Math.max(0, b.vy); b.vx *= 0.96; b.vz *= 0.96; } }
        const inLake = H(b.x, b.z) < -0.2; if (inLake && b.y < 0.5 && b.w < 100) { const was = b.w; b.w = Math.min(100, b.w + dt * 130); splash -= dt; if (splash < 0) { splash = 0.12; Sfx.step(); G.burst(b.x, 0.2, b.z, 7, ['#fff', '#9fe8ff'], 5, 0.25); } if (b.w >= 100 && was < 100) { Sfx.coin(); G.pop(Math.random() < 0.3 ? 'Full! (and a fish)' : 'Full!', b.x, 2, b.z, 32, '#9fe8ff'); first = Math.max(first, 1); } }
        pour = I.a && b.w > 0; if (pour) { b.w = Math.max(0, b.w - dt * (62 - U.r * 2)); spill(b.x, b.y, b.z, b.vx, b.vy, b.vz, dt, true); } else if (I.aHit) { Sfx.denied(); G.pop('Empty! Dip it in the lake', b.x, b.y + 1, b.z, 24); } G.dim('a', b.w <= 0);
        for (let i = 0; i < WN; i++) { const d = drops[i]; if (d.l <= 0) continue; d.l -= dt; d.vy -= 13 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; const f = Math.max(0, H(d.x, d.z)); if (d.y < f + 1.2 || d.l <= 0) { d.l = 0; WI.hide(i); if (Math.random() < 0.3) G.burst(d.x, f + 0.3, d.z, 1, ['#9fe8ff', '#fff'], 3, 0.2); if (d.mine) for (const q of trees) if (Math.abs(q.x - d.x) < 5 && Math.hypot(q.x - d.x, q.z - d.z) < 4.6) hits.set(q.i, (hits.get(q.i) || 0) + 0.055 * (1 + U.w * 0.06)); } else WI.set(i, d.x, d.y, d.z, 0, 0, 0, 1, 1.7, 1); }
        since += dt; if (since > 0.15 && hits.size) { since = 0; for (const [i, n] of hits) { const q = trees[i]; if (q.heat > 0 || q.wet < 8) { G.share('w', i, n); soak(q, n); } } hits.clear(); }
        // fire: grows, jumps to the neighbours, and runs out of tree
        burning = lost = 0; let hx = 0, hz = 0, hd = 1e9;
        for (const q of trees) {
          q.wet -= dt; if (q.fuel <= 0) lost++; else if (q.heat > 0) {
            burning++; q.heat = Math.min(1, q.heat + dt * 0.05); q.fuel -= dt * 0.0155 * q.heat * (1 - U.a * 0.04); if (q.fuel <= 0) { q.heat = 0; G.burst(q.x, q.y + 2, q.z, 6, ['#2a2420', '#ff8a2a'], 3, 0.3); }
            if (boss() && q.heat > 0.6 && Math.random() < dt * 0.075 * (1 + (G.team - 1) * 0.5)) { const o = trees[q.near[Math.floor(rand(0, q.near.length))]]; if (o && o.fuel > 0 && o.heat <= 0 && o.wet <= 0) o.heat = 0.12; }
            const d = Math.hypot(q.x - b.x, q.z - b.z); if (d < hd) { hd = d; hx = q.x; hz = q.z; } if (Math.random() < dt * 0.9) { Object.assign(sm[si], { x: q.x, y: q.y + 5, z: q.z, l: 5, r: rand(0.9, 1.7), k: q.heat }); SI.tint(si, ['#5a5058', '#7a6a68', '#4a424c'][si % 3]); si = (si + 1) % SN; }
          }
          const k = q.fuel <= 0 ? 2 : q.fuel < 0.6 ? 1 : 0; if (k !== q.was) { q.was = k; TI.set(q.i, q.x, q.y, q.z, 0, q.yaw, k === 2 ? 0.08 : 0, q.s * (k === 2 ? 0.55 : 1), q.s * (k === 2 ? 0.9 : 1)); TI.tint(q.i, tintOf(q)); }
          for (let n = 0; n < 3; n++) { const f = q.i * 3 + n; if (q.heat > 0) { const z = q.s * (0.5 + q.heat * 1.15) * (0.85 + 0.25 * Math.sin(t * 11 + f * 2.3)) * (n === 2 ? 0.75 : 0.85); FI.set(f, q.x + (n === 0 ? -0.8 : n === 1 ? 0.75 : 0) * q.s, q.y + (n === 2 ? 2.6 : 0.5) * q.s, q.z + (n - 1) * 0.6, 0, f, Math.sin(t * 8 + f) * 0.14, z * 1.15, z * (1.3 + 0.3 * Math.sin(t * 15 + f)), z * 1.15); FI.tint(f, n === 2 ? '#ffd24a' : n ? '#ff8a1c' : '#ff5a1c'); q['f' + n] = 1; } else if (q['f' + n]) { q['f' + n] = 0; FI.hide(f); } }
        }
        for (let i = 0; i < SN; i++) { const q = sm[i]; if (q.l <= 0) continue; q.l -= dt; q.y += dt * 4.2; q.x += dt * 1.4; q.r += dt * 0.75; if (q.l <= 0) SI.hide(i); else SI.set(i, q.x, q.y, q.z, 0, i, 0, q.r * Math.min(1, q.l * 0.7) * (0.6 + q.k * 0.6)); }
        while (wave2 < STRIKE.length && time > STRIKE[wave2][0]) { if (!boss()) { wave2++; continue; } G.share('z', wave2); strike(wave2); } boltT -= dt; bolt.visible = boltT > 0 && Math.sin(t * 60) > -0.3;
        // campers wave, ride the bucket, and hop off at the pad
        for (const q of res) {
          const m = q.m, o = q.by; if (q.st === 1 && o !== me && !(o && o.ok)) q.st = 0; flares[q.i].visible = q.st === 0; flares[q.i].position.set(q.x - 1.4, q.y, q.z); flares[q.i].rotation.y = t; flares[q.i].material.opacity = 0.3;
          if (q.st === 0) { m.position.set(q.x, q.y + Math.abs(Math.sin(t * 6 + q.i)) * 0.35, q.z); m.rotation.set(0, Math.atan2(b.x - q.x, b.z - q.z), Math.sin(t * 9 + q.i) * 0.14); if (!load && Math.hypot(b.x - q.x, b.z - q.z) < 3.4 && b.y < q.y + 3.2) take(q, me); else if (Math.sin(t * 0.8 + q.i * 2) > 0.995) G.pop(q.i === 4 ? 'Grr?' : 'Over here!', q.x, q.y + 3, q.z, 24); }
          else if (q.st === 1) { const k = o === me ? me : o; m.position.copy(k.bucket.position).addScaledVector(v.set(0, 1, 0).applyQuaternion(k.bucket.quaternion), q.i === 4 ? 0.3 : 0.05); m.quaternion.copy(k.bucket.quaternion); m.rotateY(t * 0.6); if (o === me && Math.hypot(b.x - PAD[0], b.z - PAD[1]) < 6 && b.y < 5) land2(q); }
          else { const x = PAD[0] + Math.cos(q.a * 1.15 + 0.6) * 7.6, z = PAD[1] + Math.sin(q.a * 1.15 + 0.6) * 5 + 3; if (q.hop > 0) { q.hop = Math.max(0, q.hop - dt * 1.2); m.position.set(lerp(x, PAD[0], q.hop), 1.5 + Math.sin(q.hop * Math.PI) * 3, lerp(z, PAD[1], q.hop)); } else m.position.set(x, H(x, z) + Math.abs(Math.sin(t * 5 + q.i)) * 0.3, z); m.rotation.set(0, Math.atan2(h.x - x, h.z - z), 0); }
        }
        lake.material.map.offset.set(t * 0.012, Math.sin(t * 0.3) * 0.03);
        lean = damp(lean, I.x, 5, dt); sit(P, dt, t, lean); draw(me, h.x, h.y + Math.sin(t * 2.3) * 0.12, h.z, h.yaw, h.tp, h.tr, b.x, b.y, b.z, b.w / 100, dt); mark.position.set(b.x, Math.max(0.1, H(b.x, b.z) + 0.2), b.z); const over = hd < 5 && b.w > 0; mark.material.color.set(over ? '#4ae86a' : inLake ? '#4adbe8' : '#ffffff'); mark.scale.setScalar(over ? 1.3 + Math.sin(t * 9) * 0.12 : 1);
        // the arrow over the cockpit: lake, fire, camper or pad
        let to = null, say = ''; if (load) { to = PAD; say = 'Landing pad'; } else if (b.w < 15) { const d = Math.hypot(b.x, b.z) || 1, k = Math.min(1, 15 / d); to = [b.x * k, b.z * k]; say = 'Fill up at the lake'; } else if (burning) { to = [hx, hz]; say = 'Dump it on the fire'; } else { const q = res.filter(q => !q.st).sort((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z))[0]; if (q) { to = [q.x, q.z]; say = 'Pick them up'; } else say = 'Watch the sky'; }
        arrow.visible = !!to && Math.hypot(to[0] - b.x, to[1] - b.z) > 7; if (to) { const a = Math.atan2(to[0] - h.x, to[1] - h.z); arrow.position.set(h.x + Math.sin(a) * 4.5, h.y + 2.6, h.z + Math.cos(a) * 4.5); arrow.rotation.y = a; }
        const tall = innerWidth < innerHeight, D = tall ? 21 : 19, cx = h.x - Math.sin(h.camYaw) * Math.cos(pitch) * D, cz = h.z - Math.cos(h.camYaw) * Math.cos(pitch) * D; G.camera.position.set(cx, Math.max(H(cx, cz) + 3, h.y - 1 + Math.sin(pitch) * D), cz); G.camera.lookAt(h.x + Math.sin(h.camYaw) * 2, h.y - (tall ? 3.2 : 4.6), h.z + Math.cos(h.camYaw) * 2); G.focus.set(h.x, Math.max(0, H(h.x, h.z)), h.z);
        const good = 1 - lost / HURT; G.stat(`${burning} fire${burning === 1 ? '' : 's'}\n${saved} of 5 safe`); G.bar(good, say, good > 0.5 ? '#4ae86a' : good > 0.25 ? '#ffd24a' : '#ff5a3c');
        if (!boss()) return; const pct = Math.round((1 - lost / trees.length) * 100);
        if (lost >= HURT) G.lose(`The forest is mostly toothpicks now. Hit small fires early, and wet the trees around the big ones.`);
        else if (!burning && saved === 5 && wave2 === STRIKE.length) G.win(pct >= 80 ? 3 : pct >= 68 ? 2 : 1, `${pct}% of the forest saved, ${out} fires out and five passengers delivered. The bear gave it five stars.`);
      },
    };
    function strike(i, far) { const q = STRIKE[i]; wave2 = Math.max(wave2, i + 1); light(q[1], q[2], 4); bolt.position.set(q[1], H(q[1], q[2]), q[2]); boltT = 0.5; G.flash('#ffffff', 0.35); G.banner('Lightning!'); Sfx.heavy(); }
    function spill(x, y, z, vx, vy, vz, dt, mine) { for (let n = Math.floor(dt * 95 + Math.random()); n > 0; n--) { Object.assign(drops[wi], { x: x + rand(-0.5, 0.5), y: y - 0.5, z: z + rand(-0.5, 0.5), vx: vx * 0.8 + rand(-1.6, 1.6), vy: Math.min(0, vy) - 2, vz: vz * 0.8 + rand(-1.6, 1.6), l: 4, mine }); wi = (wi + 1) % WN; } if (Math.random() < 0.2) Sfx.step(); }
    var pour = false;
  },
};
