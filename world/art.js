// World mode art kit: materials, a geometry builder, and the 3D cast.
// Everything is built from primitives in code, like the rest of the game.
// Models face +Z; the character's right hand is on -X.
import * as THREE from 'three';
import { dressForm } from './forms.js';
import { ARMOR, WEAPON } from './outfit.js';

const INK = '#14101a';

const ramp = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;

export const matToon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
export const matWorld = new THREE.MeshLambertMaterial({ vertexColors: true });
export const matFacet = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

// a soft halo that fades out towards its edge
const matGlow = new THREE.ShaderMaterial({ vertexColors: true, transparent: true, depthWrite: false,
  vertexShader: 'varying vec3 c; varying float k; void main() { c = color; vec4 p = modelViewMatrix * vec4(position, 1.0); k = abs(dot(normalize(normalMatrix * normal), normalize(p.xyz))); gl_Position = projectionMatrix * p; }',
  fragmentShader: 'varying vec3 c; varying float k; void main() { gl_FragColor = vec4(c, k * k * k * 0.5); \n#include <colorspace_fragment>\n }' });

// Comic ink line: the same geometry drawn inside-out and pushed along its normals.
export const matInk = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
matInk.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <begin_vertex>',
    'vec3 transformed = position + normal * 0.017;');
};

// Collects coloured primitives and merges them into one mesh (one draw call).
export class Mold {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.uv = []; }

  add(geo, color, x = 0, y = 0, z = 0, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const s = o.s || [1, 1, 1];
    const q = o.q || new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0));
    g.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z), q, new THREE.Vector3(s[0], s[1], s[2])));
    const c = new THREE.Color(color), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
      const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
      this.pos.push(px, py, pz);
      this.nor.push(nx, ny, nz);
      this.col.push(c.r, c.g, c.b);
      // UVs follow world metres so tiled textures line up across pieces
      this.uv.push(Math.abs(nx) > 0.5 ? pz : px, Math.abs(ny) > 0.5 ? pz : py);
    }
    return this;
  }
  take(m) { for (const k of ['pos', 'nor', 'col', 'uv']) for (const v of m[k]) this[k].push(v); return this; }
  box(x, y, z, w, h, d, color, o) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, o); }
  ball(x, y, z, r, color, o) { return this.add(new THREE.SphereGeometry(r, r < 0.06 ? 10 : 16, r < 0.06 ? 8 : 12), color, x, y, z, o); }
  rod(x, y, z, r0, r1, h, color, o) { return this.add(new THREE.CylinderGeometry(r0, r1, h, 12), color, x, y, z, o); }
  cone(x, y, z, r, h, color, o) { return this.add(new THREE.ConeGeometry(r, h, 7), color, x, y, z, o); }
  pill(x, y, z, r, len, color, o) { return this.add(new THREE.CapsuleGeometry(r, len, 5, 12), color, x, y, z, o); }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
  mesh(mat, cast = true, receive = true) {
    const m = new THREE.Mesh(this.geometry(), mat);
    m.castShadow = cast; m.receiveShadow = receive;
    return m;
  }
}

// A joint: a group that carries one inked, toon-shaded mesh.
export function joint(parent, x, y, z, geo) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (geo) {
    const m = new THREE.Mesh(geo, matToon);
    m.castShadow = true;
    g.add(m, new THREE.Mesh(geo, matInk));
  }
  parent.add(g);
  return g;
}

const UP = new THREE.Vector3(0, 1, 0);
export const aim = (x, y, z) => new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(x, y, z).normalize());
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);

/* ------------------------------ people ------------------------------ */

// [skin, stubble/jaw, hair, hair light, style, shirt, shirt dark, pants, boots, iris, extras]
const SPEC = {
  jacob: ['#e6ae80', '#c4946c', '#1c4928', '#2f6b40', 'spiky', '#4ae86a', '#3ca759', '#2c4a5e', '#6b4226', '#3f6b4c', { tools: 1 }],
  todd: ['#e0ab80', '#c09070', '#4a1c1c', '#6e3430', 'wavy', '#e8524a', '#b03a36', '#a83834', '#4a1c1c', '#5a3a1e', { wide: 1.12 }],
  sonya: ['#eeba90', 0, '#4b1b34', '#7c4a5c', 'pony', '#e84a92', '#aa3975', '#5a3a6a', '#4b1b34', '#3f6b4c', { lady: 1 }],
  jordan: ['#e8b184', '#cf9a70', '#4b291f', '#7a5644', 'spiky', '#e8784a', '#aa5942', '#4a4a58', '#3a2a24', '#5a3a1e', { camera: 1, wide: 0.94 }],
  jerod: ['#edbb92', '#cfa078', '#4b401f', '#7a6c46', 'wavy', '#e8c84a', '#aa9142', '#4a505c', '#3a3a44', '#4a6a8a', { wide: 1.16 }],
  samantha: ['#f0c09a', 0, '#1c493d', '#3c7a68', 'pony', '#4ae8b2', '#3ca78b', '#2f4a58', '#e8e4da', '#5a4a6e', { lady: 1 }],
  cassandra: ['#ecb98e', 0, '#1c464d', '#3c7378', 'long', '#4adbe8', '#3c9eb1', '#4a5a7a', '#6a4a3a', '#4a6a5a', { lady: 1, apron: 1 }],
  erika: ['#f2c49f', 0, '#1c2d4d', '#4c5c78', 'pony', '#4a86e8', '#3c63b1', '#e8e4f0', '#8a94a8', '#4a5a8a', { lady: 1 }],
  levi: ['#ddab7c', '#bd8c62', '#2f1b4d', '#5c4a74', 'shaggy', '#8a4ae8', '#6839b1', '#3a3a52', '#24242c', '#5a3a1e', { wide: 1.15 }],
  ronathon: ['#e9b68c', '#cf9a72', '#401b4d', '#6c4a74', 'wavy', '#c24ae8', '#9039b1', '#4a4458', '#2a2024', '#4a3a2a', { glasses: 1, tie: 1 }],
  tim: ['#e2ac7e', '#c49268', '#423728', '#6f6250', 'none', '#c9a86a', '#957a59', '#b08f54', '#24242c', '#3a5a7a', { helmet: 1, stripes: 1, wide: 1.12 }],
  myah: ['#f0c19c', 0, '#4b1b46', '#7c4a68', 'bun', '#e84ad0', '#aa39a0', '#6a6a8a', '#f4f0f4', '#5a3a2a', { lady: 1 }],
  hayes: ['#f2c096', 0, '#221b4d', '#514a75', 'spiky', '#5c4ae8', '#4839b1', '#3a3a5a', '#8a8fa0', '#4a6ab0', { kid: 0.72, cape: '#e8322a' }],
  addi: ['#f6cdaa', 0, '#6a5a48', '#a08a68', 'pony', '#9fdcff', '#779fc1', '#dff3ff', '#ffffff', '#4a8ab8', { kid: 0.7, lady: 1, gown: 1, tiara: 1 }],
  brooks: ['#f4c8a2', 0, '#6a4a28', '#9a7a48', 'shaggy', '#37b34a', '#2e8242', '#3f6fa8', '#e8524a', '#4a7a4a', { kid: 0.58, overalls: 1 }],
  isla: ['#f8d0b0', 0, '#8a6a50', '#b08a68', 'wisp', '#f2a3c2', '#b17796', '#f2a3c2', '#fadfea', '#5a7ab0', { kid: 0.5, bow: 1 }],
  dayne: ['#e4b287', '#c6966e', '#3a3b42', '#67686c', 'none', '#b0b6c4', '#838498', '#5a6a8a', '#e8e4da', '#5a4a3a', { cap: '#d43b2f' }],
};
const LOOKS = {};
for (const id in SPEC) {
  const [skin, stub, hair, hairLt, style, shirt, shirtDk, pants, boot, iris, x] = SPEC[id];
  LOOKS[id] = { skin, stub: stub || skin, hair, hairLt, style, shirt, shirtDk, pants, boot, iris, belt: id === 'jacob' ? '#8a5a2c' : shirtDk, x };
}
export const CAST_IDS = Object.keys(LOOKS);
// Final forms that change the person underneath; the rest wear their form (see forms.js).
const FORM_LOOK = {
  todd: L => ({ ...L, shirt: L.skin, shirtDk: L.stub, belt: '#2a1a1a', style: 'bald', x: { wide: 1.5, beard: 1 } }),
  erika: L => ({ ...L, style: 'bald', shirt: '#c8b48a', shirtDk: '#9a8a68', pants: '#5a5a48', x: { wide: 1.35, beard: 1, glasses: 1 } }),
  levi: L => ({ ...L, x: { wide: 1.6 } }),
  ronathon: L => ({ ...L, x: { ...L.x, wide: 1.1 } }),
  dayne: L => ({ ...L, shirt: '#d43b2f', shirtDk: '#a82a22', x: { cap: '#d43b2f', wide: 1.12 } }),
};

function headMold(L) {
  const m = new Mold();
  m.rod(0, -0.02, 0, 0.075, 0.085, 0.14, L.stub);
  m.ball(0, 0.2, 0, 0.2, L.skin, { s: [0.95, 1.08, 0.98] });
  m.ball(0, 0.1, 0.015, 0.165, L.stub, { s: [0.95, 0.85, 0.99] });
  m.ball(-0.195, 0.19, 0, 0.045, L.skin, { s: [0.6, 1, 0.9] });
  m.ball(0.195, 0.19, 0, 0.045, L.skin, { s: [0.6, 1, 0.9] });
  m.ball(0, 0.165, 0.2, 0.032, L.skin, { s: [0.9, 1.25, 1] });
  m.box(0, 0.085, 0.177, 0.085, 0.014, 0.02, '#7a3638');
  for (const s of [-1, 1]) {
    m.ball(s * 0.078, 0.215, 0.163, 0.043, '#ffffff', { s: [1.05, 0.95, 0.6] });
    m.ball(s * 0.074, 0.213, 0.186, 0.024, L.iris, { s: [1, 1, 0.5] });
    m.ball(s * 0.074, 0.213, 0.196, 0.013, INK, { s: [1, 1, 0.5] });
    m.box(s * 0.08, 0.272, 0.183, 0.085, 0.02, 0.03, L.hair, { rz: s * 0.14 });
  }
  // hair cap, then the headband and knot over it
  if (L.style === 'bald') m.ball(0, 0.26, -0.01, 0.2, L.skin, { s: [0.98, 0.95, 1] }); else m.ball(0, 0.27, -0.025, 0.205, L.hair, { s: [1.02, 0.86, 1] });
  if (L.x.beard) { for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.33; m.ball(Math.sin(a) * 0.15, 0.05 - Math.cos(a) * 0.05, Math.cos(a) * 0.14 + 0.02, 0.062, i % 2 ? L.hair : L.hairLt); } m.ball(-0.05, 0.12, 0.185, 0.035, L.hair, { s: [1.6, 0.7, 0.7] }).ball(0.05, 0.12, 0.185, 0.035, L.hair, { s: [1.6, 0.7, 0.7] }); }
  const back = (n, y0, step, r) => { for (let i = 0; i < n; i++) m.ball(Math.sin(i * 1.3) * 0.015, y0 - i * step, -0.2 - Math.sin(i / n * 2.6) * 0.07, r * (1 - i / n * 0.45), i % 2 ? L.hair : L.hairLt); };
  if (L.style === 'pony') { back(5, 0.36, 0.075, 0.075); m.ball(0, 0.43, 0.06, 0.1, L.hairLt, { s: [1.5, 0.5, 1] }); }
  else if (L.style === 'long') { for (const s of [-1, 1]) m.pill(s * 0.17, 0.12, -0.06, 0.06, 0.26, L.hair); m.pill(0, 0.08, -0.15, 0.13, 0.26, L.hairLt, { s: [1.3, 1, 0.7] }); m.ball(0.05, 0.43, 0.05, 0.1, L.hairLt, { s: [1.5, 0.5, 1] }); }
  else if (L.style === 'bun') { m.ball(0, 0.52, -0.08, 0.11, L.hairLt).ball(0.05, 0.57, -0.05, 0.05, L.hair); for (const s of [-1, 1]) m.pill(s * 0.185, 0.15, 0.03, 0.022, 0.14, L.hair); }
  else if (L.style === 'wisp') { m.cone(0, 0.5, 0.03, 0.03, 0.12, L.hairLt, { rz: 0.5 }).cone(0.03, 0.49, 0.05, 0.03, 0.1, L.hair, { rz: -0.6 }); }
  else if (L.style === 'none' || L.style === 'bald') { /* hidden under a hat */ }
  else if (L.style === 'spiky') {
    const spikes = [[0, 1, 0.35, 0.2], [-0.5, 1, 0.3, 0.17], [0.5, 1, 0.3, 0.17], [-0.95, 0.75, 0, 0.16], [0.95, 0.75, 0, 0.16],
      [-0.3, 1, -0.4, 0.2], [0.35, 1, -0.4, 0.2], [0, 0.7, -1, 0.18], [-0.7, 0.5, -0.8, 0.16], [0.7, 0.5, -0.8, 0.16]];
    for (const [x, y, z, h] of spikes) {
      const q = aim(x, y, z), d = new THREE.Vector3(x, y, z).normalize().multiplyScalar(0.2);
      m.cone(d.x, 0.27 + d.y * 0.95, d.z - 0.02, 0.075, h + 0.06, h > 0.18 ? L.hairLt : L.hair, { q });
    }
  } else {
    for (const [x, y, z] of [[-0.12, 0.42, 0.07], [0.02, 0.46, 0.06], [0.14, 0.41, 0.05], [-0.07, 0.44, -0.08], [0.1, 0.43, -0.09], [0, 0.35, -0.17]])
      m.ball(x, y, z, 0.085, L.hairLt);
  }
  if (L.x.glasses) { for (const s of [-1, 1]) m.add(new THREE.TorusGeometry(0.058, 0.01, 6, 16), '#2a2024', s * 0.078, 0.213, 0.2); m.box(0, 0.22, 0.207, 0.05, 0.012, 0.012, '#2a2024'); }
  if (L.x.lady || L.x.kid) for (const s of [-1, 1]) { m.ball(s * 0.12, 0.13, 0.158, 0.03, '#f09a8a', { s: [1.2, 0.8, 0.4] }); m.box(s * 0.118, 0.24, 0.18, 0.04, 0.012, 0.015, INK, { rz: s * 0.5 }); }
  if (L.x.helmet) { m.ball(0, 0.3, 0, 0.245, '#d43b2f', { s: [1, 0.85, 1.05] }).rod(0, 0.3, -0.03, 0.34, 0.34, 0.03, '#b02a22', { s: [0.95, 1, 1.15] }).box(0, 0.4, 0.22, 0.12, 0.15, 0.03, '#ffd24a', { rx: -0.3 }).box(0, 0.49, -0.02, 0.04, 0.06, 0.4, '#b02a22'); return m; }
  if (L.x.cap) { m.ball(0, 0.29, -0.01, 0.222, L.x.cap, { s: [1, 0.85, 1] }).box(0, 0.33, 0.25, 0.24, 0.025, 0.2, L.x.cap, { rx: 0.15 }).box(0, 0.4, 0.19, 0.11, 0.08, 0.02, '#fff', { rx: -0.35 }); return m; }
  if (L.x.tiara) { m.add(new THREE.TorusGeometry(0.19, 0.016, 6, 20), '#e8fbff', 0, 0.36, 0, { rx: Math.PI / 2 - 0.2 }); for (const x of [-0.1, 0, 0.1]) m.cone(x, 0.47 - Math.abs(x) * 0.5, 0.17 - Math.abs(x) * 0.3, 0.035, x ? 0.1 : 0.16, x ? '#bfeaff' : '#4adbe8'); return m; }
  if (L.x.bow) { for (const s of [-1, 1]) m.ball(s * 0.07 + 0.08, 0.47, 0.06, 0.06, '#ff7ab0', { s: [1.2, 0.8, 0.6] }); m.ball(0.08, 0.47, 0.08, 0.03, '#ffd6e8'); return m; }
  m.add(new THREE.TorusGeometry(0.2, 0.026, 8, 24), L.shirt, 0, 0.315, -0.005, { rx: Math.PI / 2 - 0.12, s: [1.02, 1.03, 1.3] });
  m.ball(0.12, 0.3, -0.19, 0.04, L.shirt);
  m.box(0.15, 0.2, -0.22, 0.05, 0.2, 0.015, L.shirtDk, { rz: 0.25, rx: 0.25 });
  m.box(0.09, 0.2, -0.23, 0.05, 0.18, 0.015, L.shirt, { rz: -0.1, rx: 0.3 });
  return m;
}

export class Person {
  // worn: what Save.look(id) says they have bought, or true for just the final form
  constructor(look, worn) {
    const form = worn === true || !!(worn & 1), gun = form ? 0 : Math.min(5, (worn >> 1) & 7), suit = form ? 0 : Math.min(5, (worn >> 4) & 7);
    let L = form && FORM_LOOK[look] ? FORM_LOOK[look](LOOKS[look]) : LOOKS[look];
    const B = {}, held = new Mold(), glow = new Mold(); for (const k of ['torso', 'head', 'hips', 'upper', 'fore', 'thigh', 'shin']) B[k] = new Mold();
    if (suit) L = { ...L, ...ARMOR[look][suit - 1](B, L) };
    if (gun) WEAPON[look][gun - 1](held, B, glow);
    this.id = look; this.form = form;
    this.root = new THREE.Group();
    this.size = L.x.kid || 1;   // kids are shorter with bigger heads; root stays unscaled for the caller
    const rig = this.rig = new THREE.Group();
    rig.scale.setScalar(this.size); this.root.add(rig);
    this.phase = 0;

    this.hips = joint(rig, 0, 0.84, 0, new Mold()
      .pill(0, 0.02, 0, 0.135, 0.1, L.pants, { rz: Math.PI / 2, s: [1, 1, 0.9] }).take(B.hips).geometry());

    const t = new Mold();
    t.ball(0, 0.36, 0, 0.25, L.shirt, { s: [1.02, 0.95, 0.72] });
    t.rod(0, 0.18, 0, 0.215, 0.165, 0.28, L.shirt, { s: [1, 1, 0.78] });
    t.rod(0, 0.05, 0, 0.18, 0.18, 0.075, L.belt, { s: [1, 1, 0.82] });
    t.box(0, 0.05, 0.145, 0.07, 0.06, 0.03, '#ffd24a');
    if (L.x.tools) {       // tool belt: pouch, wrench, and the HM patch
      t.box(0.18, 0, 0.04, 0.06, 0.14, 0.12, '#a8713a');
      t.rod(0.19, 0.08, 0.05, 0.014, 0.014, 0.16, '#c9ccd8');
      t.box(0.19, 0.17, 0.05, 0.03, 0.05, 0.07, '#c9ccd8');
      t.box(0.1, 0.4, 0.168, 0.09, 0.055, 0.02, '#ffffff', { ry: 0.25 });
    }
    if (L.x.camera) t.box(0, 0.27, 0.22, 0.17, 0.11, 0.08, '#2a2a34').rod(0, 0.27, 0.28, 0.045, 0.045, 0.07, '#5a5a68', { rx: Math.PI / 2 }).box(-0.1, 0.42, 0.15, 0.025, 0.28, 0.02, '#2a2a34', { rz: -0.35 }).box(0.1, 0.42, 0.15, 0.025, 0.28, 0.02, '#2a2a34', { rz: 0.35 });
    if (L.x.tie) t.box(0, 0.36, 0.185, 0.055, 0.28, 0.02, '#ffd24a', { rx: 0.05 }).box(0, 0.5, 0.155, 0.06, 0.05, 0.03, '#ffd24a').box(0.13, 0.42, 0.165, 0.11, 0.07, 0.02, '#fff', { ry: 0.3 });
    if (L.x.stripes) for (const y of [0.16, 0.34]) t.rod(0, y, 0, y > 0.2 ? 0.262 : 0.225, y > 0.2 ? 0.262 : 0.215, 0.05, '#f2ee4a', { s: [1, 1, 0.76] });
    if (L.x.apron) t.box(0, 0.25, 0.172, 0.26, 0.34, 0.02, '#fffaf0').box(0, 0, 0.17, 0.32, 0.26, 0.02, '#fffaf0');
    if (L.x.overalls) { t.box(0, 0.24, 0.165, 0.26, 0.24, 0.03, L.pants); for (const s of [-1, 1]) t.box(s * 0.1, 0.42, 0.15, 0.05, 0.24, 0.03, L.pants, { rx: -0.25 }).ball(s * 0.1, 0.35, 0.18, 0.02, '#ffd24a'); }
    if (L.x.gown) t.add(new THREE.CylinderGeometry(0.17, 0.46, 0.68, 14), '#bfeaff', 0, -0.28, 0).add(new THREE.TorusGeometry(0.45, 0.03, 6, 20), '#ffffff', 0, -0.6, 0, { rx: Math.PI / 2 });
    this.torso = joint(this.hips, 0, 0.06, 0, t.take(B.torso).geometry());
    this.torso.scale.x = this.torso.scale.z = L.x.wide || (L.x.lady ? 0.86 : 1);
    this.head = joint(this.torso, 0, 0.62, 0.01, headMold(L).take(B.head).geometry());
    if (L.x.kid) this.head.scale.setScalar(1.45);
    if (L.x.lady) this.head.scale.set(1 / 0.86, 1, 1 / 0.86).multiplyScalar(L.x.kid ? 1.4 : 1);
    if (L.cape || L.x.cape) this.cape = joint(this.torso, 0, 0.5, -0.17, new Mold().box(0, -0.36, 0, 0.46, 0.75, 0.025, L.cape || L.x.cape).geometry());

    const upper = new Mold().ball(0, 0, 0, 0.1, L.shirt).pill(0, -0.12, 0, 0.078, 0.14, L.shirt).take(B.upper).geometry();
    const fore = new Mold().pill(0, -0.12, 0, L.sleeve ? 0.068 : 0.06, 0.17, L.sleeve || L.skin).ball(0, -0.27, 0.01, 0.078, L.glove || L.skin).take(B.fore).geometry();
    const thigh = new Mold().pill(0, -0.18, 0, 0.098, 0.22, L.pants).take(B.thigh).geometry();
    const shin = new Mold().pill(0, -0.15, 0, 0.08, 0.2, L.pants)
      .ball(0, -0.36, 0.05, 0.1, L.boot, { s: [0.95, 0.72, 1.6] }).take(B.shin).geometry();
    this.armR = joint(this.torso, -0.29, 0.44, 0, upper);
    this.armL = joint(this.torso, 0.29, 0.44, 0, upper);
    this.foreR = joint(this.armR, 0, -0.25, 0, fore);
    this.foreL = joint(this.armL, 0, -0.25, 0, fore);
    this.legR = joint(this.hips, -0.105, -0.02, 0, thigh);
    this.legL = joint(this.hips, 0.105, -0.02, 0, thigh);
    this.shinR = joint(this.legR, 0, -0.38, 0, shin);
    this.shinL = joint(this.legL, 0, -0.38, 0, shin);

    if (held.pos.length) {
      this.tool = joint(this.foreR, 0, -0.27, 0.02, held.geometry());
      if (glow.pos.length) { const m = new THREE.Mesh(glow.geometry(), matGlow); m.renderOrder = 2; this.tool.add(m); }
    } else if (L.x.tools) {
      this.tool = joint(this.foreR, 0, -0.27, 0.02, new Mold()
        .rod(0, 0.28, 0, 0.026, 0.026, 0.8, '#c98d48')
        .rod(0, 0.7, 0, 0.05, 0.05, 0.07, '#7e2a22')
        .rod(0, 0.8, 0, 0.17, 0.07, 0.17, '#c8402f')
        .rod(0, 0.895, 0, 0.18, 0.175, 0.035, '#9c2f24').geometry());
    }
    if (form) dressForm(this, look, L);
  }

  // s.set overrides any joint angle by name, for level-specific poses
  // s: { speed, air, vy, swing (0-3), swingT (0-1), spikeT (0-1 or -1), hurt, talk }
  pose(dt, time, s) {
    const run = Math.min(1, s.speed / 6);
    this.phase += dt * (5 + s.speed * 1.35);
    const a = Math.sin(this.phase), k = run * 0.95;
    const breathe = Math.sin(time * 2.2) * (1 - run);
    let hipY = 0.84 + Math.abs(Math.cos(this.phase)) * 0.07 * run - 0.03 * run;
    let tx = run * 0.2, ty = -a * 0.18 * run, tz = 0;
    let lr = -a * k, ll = a * k;
    let sr = Math.max(0, Math.cos(this.phase)) * 1.3 * run + 0.06, sl = Math.max(0, -Math.cos(this.phase)) * 1.3 * run + 0.06;
    let ar = a * k * 0.9, al = -a * k * 0.9, arz = -0.16, alz = 0.16;
    let fr = -0.35 - run * 0.8, fl = -0.35 - run * 0.8;
    let hx = -tx * 0.6 + breathe * 0.02, tool = 2.1;

    if (s.air) {
      const up = s.vy > 0;
      lr = up ? -0.9 : -0.4; ll = up ? 0.35 : 0.1; sr = up ? 1.3 : 0.6; sl = up ? 0.7 : 0.4;
      ar = up ? -1.2 : -0.5; al = up ? 0.3 : -0.4; arz = -0.5; alz = 0.7;
    }
    if (s.talk) { al = -0.7 + Math.sin(time * 5) * 0.18; fl = -1.2 + Math.sin(time * 6.3) * 0.2; hx += Math.sin(time * 7) * 0.05; }
    if (s.swing) {
      // wind up, whip through, hold the follow-through
      const u = s.swingT, w = u < 0.22 ? -ease(u / 0.22) : lerp(-1, 1, ease(Math.min(1, (u - 0.22) / 0.3)));
      tool = 2.75; fr = -0.25;
      if (s.swing === 3) {
        ar = lerp(-3.1, -0.75, (w + 1) / 2); al = lerp(-2.6, -0.4, (w + 1) / 2);
        tx = lerp(-0.35, 0.6, (w + 1) / 2); arz = 0.05;
      } else {
        const dir = s.swing === 1 ? 1 : -1;
        ty = w * dir * 1.05; ar = -1.45; arz = -0.35 * w * dir; al = 0.5; fl = -1.3; tx = 0.18;
      }
      if (!s.air) { lr = 0.45; ll = -0.55; sr = 0.25; sl = 0.45; hipY = 0.79; }
      hx = -tx * 0.7;
    }
    if (s.spikeT >= 0) {
      const u = s.spikeT, w = u < 0.45 ? ease(u / 0.45) : 1 - ease((u - 0.45) / 0.3);
      al = u < 0.45 ? lerp(0, -3, w) : lerp(-1, -3, Math.max(0, w)); fl = -0.2;
      tx = u < 0.45 ? -0.3 * w : 0.35; hipY += 0.1 * Math.sin(Math.min(1, u) * Math.PI);
    }
    if (s.hurt > 0) { tx = -0.4; hx = -0.3; ar = al = -0.8; }

    if (s.set) ({ hipY = hipY, tx = tx, ty = ty, tz = tz, hx = hx, lr = lr, ll = ll, sr = sr, sl = sl, ar = ar, al = al, arz = arz, alz = alz, fr = fr, fl = fl } = s.set);

    const f = 1 - Math.exp(-dt * (s.swing ? 40 : 18));
    const to = (o, ax, v) => { o.rotation[ax] += (v - o.rotation[ax]) * f; };
    this.hips.position.y += (hipY - this.hips.position.y) * f;
    to(this.torso, 'x', tx); to(this.torso, 'y', ty); to(this.torso, 'z', tz);
    to(this.head, 'x', hx); to(this.head, 'y', -ty * 0.7);
    to(this.legR, 'x', lr); to(this.legL, 'x', ll); to(this.shinR, 'x', sr); to(this.shinL, 'x', sl);
    to(this.armR, 'x', ar); to(this.armL, 'x', al); to(this.armR, 'z', arz); to(this.armL, 'z', alz);
    to(this.foreR, 'x', fr); to(this.foreL, 'x', fl);
    if (this.tool) to(this.tool, 'x', tool);
    if (this.cape) to(this.cape, 'x', 0.15 + run * 0.9 + Math.sin(time * 8) * 0.06 * (1 + run));
    this.torso.scale.y = 1 + breathe * 0.012;
    if (this.fx) this.fx(dt, time, s);
  }
}

// Freezes a posed Person into one mesh, for crowds.
export function bake(p) {
  const pos = [], nor = [], col = [], v = new THREE.Vector3(), nm = new THREE.Matrix3();
  p.root.updateMatrixWorld(true); const inv = p.root.matrixWorld.clone().invert(), M = new THREE.Matrix4();
  p.root.traverse(o => {
    if (!o.isMesh || !o.visible || o.material === matInk || !o.geometry.attributes.color) return;
    M.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(M); const g = o.geometry.attributes;
    for (let i = 0; i < g.position.count; i++) { v.fromBufferAttribute(g.position, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(g.normal, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(g.color.getX(i), g.color.getY(i), g.color.getZ(i)); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, matToon); m.castShadow = true; return m;
}

/* --------------------------- My Pet Monster --------------------------- */

let PET = null;
function petParts() {
  if (PET) return PET;
  const OUT = '#241a42', DK = '#3f2f6b', MID = '#6552a4', LT = '#8a76c6', HORN = '#e6d49a', MUZ = '#f2e3bf';
  const b = new Mold();
  b.ball(0, 0.42, 0, 0.4, MID, { s: [1.02, 1, 0.92] });
  b.ball(0, 0.4, 0.13, 0.3, LT, { s: [0.92, 1, 0.9] });
  b.ball(0, 0.86, 0.03, 0.34, MID, { s: [1.06, 0.92, 0.95] });
  // shaggy tufts everywhere but the face and belly
  const N = 74;
  for (let i = 0; i < N; i++) {
    const y = 1 - (i + 0.5) / N * 2, r = Math.sqrt(1 - y * y), an = i * 2.39996;
    const x = Math.cos(an) * r, z = Math.sin(an) * r;
    if (z > 0.35 && y < 0.8) continue;
    const head = i % 2;
    const R = head ? 0.31 : 0.38, cy = head ? 0.86 : 0.42;
    b.cone(x * R, cy + y * R * 0.95, z * R * 0.92, 0.085, 0.22, i % 3 ? MID : DK, { q: aim(x, y - 0.35, z) });
  }
  b.ball(-0.33, 0.98, 0, 0.1, DK).ball(0.33, 0.98, 0, 0.1, DK);
  for (const s of [-1, 1]) {
    b.cone(s * 0.19, 1.2, 0.08, 0.075, 0.24, HORN, { rz: -s * 0.35 });
    b.ball(s * 0.125, 0.97, 0.29, 0.115, OUT, { s: [1, 1, 0.55] });
    b.ball(s * 0.125, 0.97, 0.315, 0.095, '#ffffff', { s: [1, 1, 0.6] });
    b.ball(s * 0.1, 0.955, 0.37, 0.036, INK, { s: [1, 1, 0.5] });
    b.box(s * 0.13, 1.07, 0.35, 0.21, 0.055, 0.07, OUT, { rz: s * 0.38 });
  }
  b.ball(0, 0.78, 0.25, 0.2, MUZ, { s: [1.15, 0.68, 0.7] });
  b.ball(0, 0.865, 0.385, 0.045, INK, { s: [1.3, 0.8, 0.8] });
  b.box(0, 0.745, 0.375, 0.27, 0.075, 0.035, '#5c2038');
  for (let i = 0; i < 5; i++) b.cone(-0.105 + i * 0.052, i % 2 ? 0.732 : 0.758, 0.395, 0.026, 0.058, '#ffffff', { rx: i % 2 ? 0 : Math.PI });
  b.box(0.26, 0.2, 0.3, 0.1, 0.12, 0.015, '#fff7e2', { ry: 0.6, rz: 0.3 });   // the toy's care tag

  const arm = side => {
    const a = new Mold();
    a.pill(0, -0.17, 0, 0.1, 0.22, MID);
    for (let i = 0; i < 6; i++) a.cone(side * 0.09, -0.05 - i * 0.045, (i % 2 ? 1 : -1) * 0.05, 0.05, 0.13, i % 2 ? DK : MID, { q: aim(side, -0.7, 0) });
    a.rod(0, -0.29, 0, 0.125, 0.125, 0.11, '#ff7d1c');
    a.rod(0, -0.29, 0, 0.13, 0.13, 0.03, '#ffb066');
    a.ball(0, -0.42, 0.01, 0.115, LT);
    const link = new THREE.TorusGeometry(0.04, 0.014, 6, 10);
    a.add(link, '#aab0c0', side * 0.14, -0.33, 0).add(link, '#8a90a0', side * 0.15, -0.4, 0, { ry: 1.5 });
    return a.geometry();
  };
  const foot = new Mold().pill(0, 0.02, 0.04, 0.1, 0.1, DK, { rx: Math.PI / 2 }).ball(0, 0.04, 0.16, 0.07, LT).geometry();
  return (PET = { body: b.geometry(), armR: arm(-1), armL: arm(1), foot });
}

export class PetMonster {
  constructor(size) {
    const P = petParts();
    this.root = new THREE.Group();
    this.squash = new THREE.Group();
    this.root.add(this.squash);
    this.squash.scale.setScalar(size);
    this.size = size;
    this.body = joint(this.squash, 0, 0.08, 0, P.body);
    this.armR = joint(this.body, -0.36, 0.6, 0.04, P.armR);
    this.armL = joint(this.body, 0.36, 0.6, 0.04, P.armL);
    this.footR = joint(this.squash, -0.17, 0.08, 0, P.foot);
    this.footL = joint(this.squash, 0.17, 0.08, 0, P.foot);
    this.phase = Math.random() * 6;
  }
  // s: { speed, state, t (0-1 through the state), hurt }
  pose(dt, time, s) {
    const run = Math.min(1, s.speed / 3);
    this.phase += dt * (3 + s.speed * 2.6);
    const a = Math.sin(this.phase);
    let bx = 0, bz = a * 0.13 * run, arms = -0.15 + a * 0.4 * run, armsL = -0.15 - a * 0.4 * run, spread = 0.25, sq = 1 + Math.sin(time * 3 + this.phase) * 0.015;
    if (s.state === 'windup') { arms = armsL = -2.9; bx = -0.28; sq = 1.08; spread = 0.1; bz = Math.sin(time * 45) * 0.03; }
    else if (s.state === 'strike') { arms = armsL = -0.8; bx = 0.5; sq = 0.88; }
    if (s.hurt > 0) { bx = -0.4; arms = armsL = -1.4; sq = 0.84; spread = 0.9; }
    const f = 1 - Math.exp(-dt * (s.state === 'strike' ? 38 : 14));
    const to = (o, ax, v) => { o.rotation[ax] += (v - o.rotation[ax]) * f; };
    to(this.body, 'x', bx); to(this.body, 'z', bz);
    to(this.armR, 'x', arms); to(this.armL, 'x', armsL); to(this.armR, 'z', -spread); to(this.armL, 'z', spread);
    this.footR.position.set(-0.17, 0.08 + Math.max(0, a) * 0.12 * run, -Math.cos(this.phase) * 0.14 * run);
    this.footL.position.set(0.17, 0.08 + Math.max(0, -a) * 0.12 * run, Math.cos(this.phase) * 0.14 * run);
    this.squash.scale.y += (this.size * sq - this.squash.scale.y) * f;
    this.squash.scale.x = this.squash.scale.z = this.size * (1 + (1 - this.squash.scale.y / this.size) * 0.6);
  }
}

export function makeVolleyball() {
  const m = new Mold().ball(0, 0, 0, 0.2, '#fff7e2');
  for (const [rx, ry] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]])
    m.add(new THREE.TorusGeometry(0.195, 0.013, 6, 20), '#4a86e8', 0, 0, 0, { rx, ry });
  const g = new THREE.Group();
  joint(g, 0, 0, 0, m.geometry());
  return g;
}
