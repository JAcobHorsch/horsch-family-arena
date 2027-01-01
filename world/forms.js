// The final forms, worn over the normal 3D cast. Each one matches its 2D description in js/data.js.
// A dresser gets { P: the Person, L: its look, on(joint, mold, mat), aura(color) } and may return fx(dt, t, s).
import * as THREE from 'three';
import { Mold, joint, matWorld } from './art.js';

const TAU = Math.PI * 2, HALF = Math.PI / 2, GOLD = '#ffc93a', GOLD2 = '#c98a1a';
const hide = (...js) => js.forEach(j => { j.children.forEach(c => { if (c.isMesh) c.visible = false; }); });
const ring = (n, r, make) => { const m = new Mold(); for (let i = 0; i < n; i++) { const a = i / n * TAU; make(m, Math.cos(a) * r, Math.sin(a) * r, a, i); } return m; };

const WEAR = {
  // bald, bearded, shirtless and impossibly ripped
  todd({ P, L, on }) {
    P.rig.scale.multiplyScalar(1.12);
    const m = new Mold(); for (const s of [-1, 1]) { m.ball(s * 0.11, 0.42, 0.13, 0.115, L.skin, { s: [1.15, 0.8, 0.6] }).ball(s * 0.2, 0.52, 0, 0.11, L.skin); for (let i = 0; i < 3; i++) m.ball(s * 0.055, 0.3 - i * 0.085, 0.15, 0.052, L.stub, { s: [1, 0.75, 0.5] }); }
    on(P.torso, m); for (const a of [P.armR, P.armL]) on(a, new Mold().ball(0, -0.11, 0.02, 0.13, L.skin)); for (const a of [P.foreR, P.foreL]) on(a, new Mold().ball(0, -0.27, 0.01, 0.12, L.skin).rod(0, -0.17, 0, 0.09, 0.09, 0.06, GOLD));
    on(P.torso, new Mold().add(new THREE.TorusGeometry(0.15, 0.018, 6, 18), GOLD, 0, 0.5, 0.1, { rx: -0.9 }).ball(0, 0.37, 0.22, 0.045, GOLD));
  },
  // one (1) Xanax: serene and levitating
  sonya({ P, aura }) { aura('#e0b8ff'); const h = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 6, 24).rotateX(HALF), new THREE.MeshBasicMaterial({ color: '#fff0b0' })); h.position.y = 0.62; P.head.add(h); return (dt, t, s) => { P.rig.position.y = 0.35 + Math.sin(t * 1.6) * 0.1; if (s.speed < 8) { P.legR.rotation.x = -0.5; P.legL.rotation.x = -0.2; P.shinR.rotation.x = 1; P.shinL.rotation.x = 0.7; } }; },
  // the nieces and nephews tag along
  jordan({ P }) {
    const C = [['#5c4ae8', '#221b4d'], ['#9fdcff', '#a08a68'], ['#37b34a', '#9a7a48'], ['#f2a3c2', '#b08a68']];
    const kids = C.map(([c, h], i) => { const m = new Mold().ball(0, 0.62, 0, 0.17, '#f4c8a2').ball(0, 0.68, -0.02, 0.175, h, { s: [1, 0.8, 1] }).pill(0, 0.3, 0, 0.12, 0.16, c).pill(-0.16, 0.38, 0.05, 0.04, 0.16, c, { rz: 1.2 }).pill(0.16, 0.38, 0.05, 0.04, 0.16, c, { rz: -1.2 }).pill(-0.06, 0.08, 0, 0.05, 0.1, '#3a3a5a').pill(0.06, 0.08, 0, 0.05, 0.1, '#3a3a5a').ball(-0.06, 0.63, 0.15, 0.03, '#14101a').ball(0.06, 0.63, 0.15, 0.03, '#14101a').mesh(matWorld); P.root.add(m); m.scale.setScalar(1.15 - i * 0.1); return m; });
    return (dt, t) => kids.forEach((k, i) => { const a = t * 2.1 + i * TAU / 4, r = 1.05 + Math.sin(t * 3 + i) * 0.12; k.position.set(Math.cos(a) * r, Math.abs(Math.sin(t * 8 + i * 1.3)) * 0.22, Math.sin(a) * r); k.rotation.y = -a; });
  },
  // he becomes the machine
  jerod({ P, on }) {
    P.rig.scale.multiplyScalar(1.18); const K = '#2a2c36', O = '#ff8a2a', m = new Mold();
    for (const x of [-1, 1]) { for (const z of [-1, 1]) m.box(x * 0.42, 0.42, z * 0.3, 0.07, 1.25, 0.07, K); m.box(x * 0.42, 1.02, 0, 0.07, 0.07, 0.6, K).box(x * 0.42, -0.18, 0, 0.08, 0.1, 0.66, O); }
    m.box(0, 1.02, 0.3, 0.9, 0.07, 0.07, K).box(0, 1.02, -0.3, 0.9, 0.07, 0.07, K).box(0, -0.18, 0, 0.9, 0.09, 0.66, K).box(0, -0.06, 0.34, 0.4, 0.16, 0.05, '#4adbe8').rod(0.56, 0.6, -0.1, 0.22, 0.22, 0.12, '#4ae86a', { rz: HALF }).rod(0.56, 0.6, -0.1, 0.09, 0.09, 0.14, K, { rz: HALF });
    on(P.torso, m); const noz = on(P.torso, new Mold().box(0, 1.08, 0, 0.2, 0.18, 0.2, O).cone(0, 0.93, 0, 0.07, 0.14, GOLD, { rx: Math.PI })); const hot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffb04a' })); hot.position.y = 0.85; noz.add(hot);
    return (dt, t) => { noz.position.x = Math.sin(t * 3) * 0.26; noz.position.z = Math.cos(t * 2.3) * 0.18; hot.scale.setScalar(1 + Math.sin(t * 20) * 0.3); };
  },
  // WRENCHY: a giant golden pipe wrench with opinions
  jacob({ P, on }) {
    P.rig.scale.multiplyScalar(1.15); hide(P.head, P.torso); const m = new Mold();
    m.box(0, 0.3, 0, 0.3, 0.9, 0.2, GOLD).box(0, 0.3, 0.11, 0.16, 0.7, 0.02, GOLD2).rod(0, 0.78, 0, 0.2, 0.2, 0.22, GOLD2).box(0.13, 1.22, 0, 0.16, 0.7, 0.26, GOLD).box(-0.03, 1.55, 0, 0.5, 0.2, 0.26, GOLD); for (let i = 0; i < 4; i++) m.box(-0.2 + i * 0.1, 1.43, 0, 0.05, 0.08, 0.24, '#8a929c', { rz: 0.78 });
    for (let i = 0; i < 3; i++) m.add(new THREE.TorusGeometry(0.2, 0.02, 5, 16).rotateX(HALF), GOLD2, 0, 0.7 + i * 0.07, 0);
    for (const s of [-1, 1]) m.ball(0.12 + s * 0.085, 1.28, 0.14, 0.08, '#fff').ball(0.12 + s * 0.075, 1.27, 0.2, 0.038, '#14101a').box(0.12 + s * 0.09, 1.4, 0.16, 0.14, 0.03, 0.05, GOLD2, { rz: s * 0.35 });
    on(P.torso, m); const jaw = on(P.torso, new Mold().box(-0.1, 1.05, 0, 0.42, 0.16, 0.24, GOLD).box(-0.1, 1.15, 0, 0.3, 0.06, 0.22, '#8a929c')); return (dt, t, s) => { jaw.position.y = Math.abs(Math.sin(t * (s.speed > 1 || s.talk ? 9 : 2.5))) * 0.12; };
  },
  // no explanation, no mercy
  samantha({ P, on }) {
    P.rig.scale.multiplyScalar(1.2); hide(P.head, P.torso); const W = '#fffaf0';
    const m = new Mold().ball(0, 0.2, -0.05, 0.45, W, { s: [1, 1.05, 1.15] }).ball(0, 0.62, 0.1, 0.24, W); for (let i = 0; i < 7; i++) m.pill((i - 3) * 0.08, 0.42, -0.55, 0.06, 0.34, i % 2 ? '#e8dcc8' : W, { rx: -0.7, rz: -(i - 3) * 0.16 });
    for (const s of [-1, 1]) m.ball(s * 0.4, 0.22, 0, 0.27, '#f0e4d0', { s: [0.35, 0.9, 1.2] });
    on(P.torso, m); const h = new Mold().ball(0, 0.3, 0, 0.24, W).cone(0, 0.27, 0.3, 0.1, 0.26, '#ff9a2a', { rx: HALF }).ball(0, 0.12, 0.22, 0.07, '#e8322a', { s: [0.8, 1.5, 0.8] }); for (let i = 0; i < 3; i++) h.ball(0, 0.55 - Math.abs(i - 1) * 0.04, 0.1 - i * 0.11, 0.09, '#e8322a', { s: [0.6, 1.2, 1] }); for (const s of [-1, 1]) h.ball(s * 0.12, 0.36, 0.17, 0.06, '#fff').ball(s * 0.125, 0.36, 0.22, 0.03, '#14101a');
    const hd = on(P.head, h); return (dt, t, s) => { hd.position.z = Math.sin(t * (3 + s.speed * 2)) * 0.06; };
  },
  // a giant Italian sub
  cassandra({ P, on }) {
    P.rig.scale.multiplyScalar(1.12); const m = new Mold(), B = '#d89a4a', C = '#f2d08a';
    m.pill(0, 0.42, -0.27, 0.34, 0.85, B, { s: [1.25, 1, 0.6] }).pill(0, 0.42, -0.16, 0.3, 0.82, C, { s: [1.25, 1, 0.3] }).pill(0, 0.18, 0.3, 0.32, 0.4, B, { s: [1.25, 1, 0.5] });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; m.ball(Math.cos(a) * 0.43, 0.42 + Math.sin(a) * 0.68, 0, 0.1, i % 3 ? '#6fc04a' : '#8ada5a', { s: [1, 1, 1.4] }); } for (let i = 0; i < 6; i++) m.rod((i % 2 ? 1 : -1) * 0.4, -0.02 + i * 0.17, 0.06, 0.13, 0.13, 0.05, i % 3 ? '#e8402f' : '#d87a6a', { rx: HALF }); for (let i = 0; i < 9; i++) m.ball(Math.sin(i * 2.4) * 0.28, 0.1 + i * 0.1, -0.47, 0.025, '#fff4d0');
    m.rod(0.2, 1.25, -0.2, 0.012, 0.012, 0.5, '#c98d48').ball(0.2, 1.48, -0.2, 0.07, '#7ab03a'); on(P.torso, m);
  },
  // RICKMOTHY. A lateral move at best.
  erika({ P, L, on }) { P.rig.scale.multiplyScalar(0.84); on(P.torso, new Mold().ball(0, 0.12, 0.1, 0.27, L.shirt, { s: [1.05, 0.95, 0.9] }).ball(0, 0.06, 0.33, 0.025, L.stub).box(0, 0.38, 0.19, 0.3, 0.03, 0.02, '#8a7a58')); return (dt, t, s) => { P.torso.rotation.z += Math.sin(t * 9) * 0.05 * Math.min(1, s.speed / 3); }; },
  // one-man demolition
  levi({ P, L, on }) {
    P.rig.scale.multiplyScalar(1.15); const h = new Mold(); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.17 + (i % 3) * 0.03; h.ball(Math.cos(a) * r, 0.38 - (i % 4) * 0.05, Math.sin(a) * r - 0.05, 0.1, i % 2 ? L.hair : L.hairLt); } on(P.head, h);
    for (const a of [P.foreR, P.foreL]) on(a, new Mold().ball(0, -0.3, 0.02, 0.2, L.skin).box(0, -0.38, 0.1, 0.24, 0.12, 0.16, L.skin));
    on(P.foreR, new Mold().rod(0, -0.3, 0.4, 0.035, 0.035, 1, '#c98d48', { rx: HALF }).rod(0, -0.3, 0.92, 0.2, 0.2, 0.56, '#e8322a', { rz: HALF }).rod(-0.3, -0.3, 0.92, 0.22, 0.22, 0.08, GOLD, { rz: HALF }).rod(0.3, -0.3, 0.92, 0.22, 0.22, 0.08, GOLD, { rz: HALF }));
  },
  // RYAN DUGAN: eyeglasses in all directions
  ronathon({ P, on }) {
    const big = (m, x, y, z, k, o) => { for (const s of [-1, 1]) m.add(new THREE.TorusGeometry(0.1 * k, 0.022 * k, 6, 18), '#14101a', x + s * 0.13 * k, y, z, o); return m.box(x, y, z, 0.08 * k, 0.025 * k, 0.025 * k, '#14101a'); };
    on(P.head, big(new Mold(), 0, 0.22, 0.25, 1.35)); const o = ring(6, 0.95, (m, x, z, a) => { const g = new Mold(); big(g, 0, 0, 0, 0.8); m.add(g.geometry(), '#c24ae8', x, 0, z, { ry: -a + HALF }); }).mesh(matWorld); P.root.add(o); return (dt, t) => { o.position.y = 1.05 + Math.sin(t * 2) * 0.15; o.rotation.y = t * 1.8; };
  },
  // he becomes a firetruck
  tim({ P, on }) {
    P.rig.scale.multiplyScalar(1.18); const R = '#d43b2f', m = new Mold(); m.box(0, 0.22, 0, 0.72, 0.62, 0.95, R).box(0, 0.2, 0, 0.74, 0.09, 0.97, '#fff').box(0, -0.06, 0.5, 0.66, 0.1, 0.08, '#c9ccd8').box(0, 0.38, 0.48, 0.52, 0.2, 0.03, '#a8dcf0');
    for (const s of [-1, 1]) { m.ball(s * 0.24, 0.1, 0.5, 0.07, '#fff2b0'); for (const z of [-0.3, 0.3]) m.rod(s * 0.37, -0.1, z, 0.15, 0.15, 0.1, '#1c1c22', { rz: HALF }).rod(s * 0.4, -0.1, z, 0.07, 0.07, 0.08, '#c9ccd8', { rz: HALF }); m.box(s * 0.1, 0.72, -0.35, 0.04, 0.04, 1.2, '#e8ecf4', { rx: 0.35 }); } for (let i = 0; i < 6; i++) m.box(0, 0.56 + i * 0.065, 0.02 - i * 0.17, 0.2, 0.03, 0.03, '#e8ecf4');
    on(P.torso, m); const lamps = [-1, 1].map(s => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.12), new THREE.MeshBasicMaterial()); l.position.set(s * 0.25, 0.58, 0.38); P.torso.add(l); return l; }); return (dt, t) => lamps.forEach((l, i) => l.material.color.set(Math.sin(t * 12) * (i ? 1 : -1) > 0 ? '#ff4a3a' : '#4aa8ff'));
  },
  // eight hours of sleep: radiant
  myah({ P, aura }) { aura('#fff2b8'); const r = ring(12, 0.5, (m, x, y, a, i) => m.box(x, y, 0, 0.05, i % 2 ? 0.28 : 0.18, 0.03, GOLD, { rz: a - HALF })).mesh(new THREE.MeshBasicMaterial({ vertexColors: true })); r.position.set(0, 0.25, -0.2); P.head.add(r); return (dt, t) => { r.rotation.z = t * 0.5; }; },
  // she walks now. poorly.
  isla({ P, on }) { P.rig.scale.multiplyScalar(1.35); const m = new Mold(); for (const s of [-1, 1]) m.rod(s * 0.13, 0.3, -0.27, 0.1, 0.1, 0.36, '#fffaf0').cone(s * 0.13, 0.55, -0.27, 0.08, 0.14, '#f2b05a').rod(s * 0.13, 0.46, -0.27, 0.11, 0.11, 0.06, '#f2a3c2'); on(P.torso, m); for (const a of [P.armR, P.armL]) on(a, new Mold().ball(0, -0.13, 0.03, 0.12, '#f8d0b0')); return (dt, t, s) => { P.rig.rotation.z = Math.sin(t * 5) * 0.16; P.rig.rotation.x = Math.sin(t * 3.7) * 0.08; }; },
  // the full suit
  hayes({ P, on }) {
    P.rig.scale.multiplyScalar(1.3); const A = '#6a7ae8', D = '#34386a', S = '#c9ccd8', cy = '#4adbe8';
    on(P.torso, new Mold().box(0, 0.36, 0.02, 0.6, 0.42, 0.42, A).rod(0, 0.38, 0.24, 0.09, 0.09, 0.05, cy, { rx: HALF }).box(0, 0.1, 0, 0.38, 0.16, 0.34, D).rod(-0.16, 0.34, -0.3, 0.1, 0.13, 0.44, S).rod(0.16, 0.34, -0.3, 0.1, 0.13, 0.44, S)); on(P.head, new Mold().box(0, 0.42, 0, 0.44, 0.14, 0.42, A).box(-0.24, 0.2, 0, 0.06, 0.34, 0.3, A).box(0.24, 0.2, 0, 0.06, 0.34, 0.3, A).cone(0, 0.6, 0.05, 0.05, 0.3, GOLD));
    for (const a of [P.armR, P.armL]) on(a, new Mold().box(0, 0.02, 0, 0.27, 0.22, 0.27, A)); for (const a of [P.foreR, P.foreL]) on(a, new Mold().box(0, -0.15, 0, 0.2, 0.26, 0.2, S)); for (const a of [P.shinR, P.shinL]) on(a, new Mold().box(0, -0.18, 0.02, 0.2, 0.28, 0.22, A).box(0, -0.37, 0.06, 0.22, 0.12, 0.34, D));
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 1), new THREE.MeshBasicMaterial({ color: cy })); b.position.set(0, -0.3, 0.62); P.foreR.add(b); const j = [-1, 1].map(s => { const f = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.5, 8).rotateX(Math.PI).translate(0, -0.25, 0), new THREE.MeshBasicMaterial({ color: '#ffb04a' })); f.position.set(s * 0.16, 0.12, -0.3); P.torso.add(f); return f; }); return (dt, t, s) => j.forEach(f => { f.visible = !!s.air; f.scale.y = 0.8 + Math.random() * 0.6; });
  },
  // the coronation
  addi({ P, aura }) {
    P.rig.scale.multiplyScalar(1.15); aura('#bfeaff'); const c = new Mold().rod(0, 0.5, 0, 0.17, 0.15, 0.1, GOLD); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; c.cone(Math.cos(a) * 0.15, 0.62, Math.sin(a) * 0.15, 0.04, 0.18, i % 2 ? '#bfeaff' : GOLD); } const k = new THREE.Mesh(c.geometry(), matWorld); P.head.add(k);
    const ice = ring(7, 0.85, (m, x, z, a, i) => m.add(new THREE.OctahedronGeometry(0.1), i % 2 ? '#e8fbff' : '#8adcff', x, (i % 3) * 0.3, z, { s: [0.7, 1.8, 0.7] })).mesh(matWorld); P.root.add(ice); return (dt, t) => { ice.rotation.y = t * 1.3; ice.position.y = 0.4 + Math.sin(t * 2) * 0.1; };
  },
  // he throws himself
  brooks({ P, on }) { P.rig.scale.multiplyScalar(1.2); const b = new THREE.Group(); b.add(new Mold().box(-0.24, 0, 0, 0.62, 0.16, 0.06, '#c98d48', { rz: 0.55 }).box(0.24, 0, 0, 0.62, 0.16, 0.06, '#c98d48', { rz: -0.55 }).box(-0.42, -0.1, 0.01, 0.16, 0.17, 0.07, '#37b34a', { rz: 0.55 }).box(0.42, -0.1, 0.01, 0.16, 0.17, 0.07, '#37b34a', { rz: -0.55 }).mesh(matWorld)); P.root.add(b); return (dt, t) => { b.position.set(Math.cos(t * 3) * 0.95, 0.75 + Math.sin(t * 2) * 0.2, Math.sin(t * 3) * 0.95); b.rotation.set(HALF, 0, t * 14); }; },
  // he made the move
  dayne({ P, on }) { on(P.torso, new Mold().box(0, 0.38, 0.185, 0.2, 0.14, 0.02, GOLD).box(-0.045, 0.38, 0.2, 0.03, 0.1, 0.01, '#d43b2f').box(0.045, 0.38, 0.2, 0.06, 0.1, 0.01, '#d43b2f').box(0, 0.25, -0.26, 0.34, 0.4, 0.16, '#7a5233').rod(0, 0.52, -0.26, 0.09, 0.09, 0.5, '#4a86e8', { rz: HALF })); const f = new THREE.Group(); f.add(new Mold().rod(0, 0.5, 0, 0.016, 0.016, 1, '#c9ccd8').box(0.24, 0.84, 0, 0.46, 0.3, 0.02, '#d43b2f').box(0.24, 0.84, 0.012, 0.2, 0.08, 0.01, GOLD).mesh(matWorld)); f.position.set(-0.14, 0.5, -0.3); P.torso.add(f); return (dt, t) => { f.rotation.z = 0.12 + Math.sin(t * 4) * 0.08; }; },
};

export function dressForm(P, id, L) {
  const on = (j, m) => joint(j, 0, 0, 0, m.geometry());
  const aura = color => {
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
    for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 28).rotateX(-HALF), mat); g.add(m); } P.root.add(g);
    P.aura = t => g.children.forEach((m, i) => { const u = (t * 0.6 + i * 0.5) % 1; m.position.y = 0.05 + u * 1.9; m.scale.setScalar(1.1 - u * 0.5); m.visible = u < 0.92; });
  };
  const fx = WEAR[id] && WEAR[id]({ P, L, on, aura });
  P.fx = (dt, t, s) => { if (fx) fx(dt, t, s); if (P.aura) P.aura(t); };
}
