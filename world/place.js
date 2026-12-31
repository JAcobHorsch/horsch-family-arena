// World mode map: Todd's childhood home, its yard, and the street outside.
// Units are metres. +X east, +Z south (the street side), Y up.
import * as THREE from 'three';
import { Mold, matWorld, matFacet } from './art.js';

export const FLOOR = 0.3;          // house floor height
const TOP = 3.5;                   // ground-storey wall top
export const HOUSE = { x0: -8, x1: 8, z0: -5.5, z1: 5.5 };
export const BOUNDS = { x0: -57, x1: 57, z0: -50, z1: 55 };
export const TRAMPOLINE = { x: -13, z: -19, r: 2.5, y: 0.75 };
export const PORCH = { x: 1.9, z: 7 };

const C = {
  siding: '#efe3c4', trim: '#fffaf0', roof: '#8a4438', door: '#c8402f', wood: '#a87c50', woodDk: '#7a5636',
  cream: '#f2e6c8', trunk: '#7a5233', leaf: ['#5da53c', '#6fb548', '#4c9436', '#86c254'], pine: '#3a7a44',
  steel: '#aab0c0', brick: '#a8563f', stone: '#c9bfae',
};

// Colliders: axis-aligned boxes and upright cylinders. `cam` ones also block the camera.
export const solids = [];
const solid = (x0, x1, z0, z1, y0, y1, o) => solids.push({ x0, x1, z0, z1, y0, y1, ...o });
const post = (x, z, r, y1) => solids.push({ x, z, r, y0: 0, y1 });

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}

const matSiding = new THREE.MeshLambertMaterial({ vertexColors: true, map: canvasTex(8, 128, (g, w, h) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) { g.fillStyle = '#b9b2a4'; g.fillRect(0, i * 32, w, 3); g.fillStyle = '#e8e4da'; g.fillRect(0, i * 32 + 3, w, 4); }
}, 1) });
// the living-room wallpaper from the 2D stage: stripes with little flowers
const matPaper = new THREE.MeshLambertMaterial({ map: canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#ead9a8'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#f2e6c0'; g.fillRect(0, 0, 40, h);
  g.fillStyle = '#c9ae72';
  for (const [x, y] of [[84, 32], [84, 96]]) {
    for (const [dx, dy] of [[-8, 0], [8, 0], [0, -8], [0, 8]]) { g.beginPath(); g.arc(x + dx, y + dy, 6, 0, 7); g.fill(); }
    g.fillStyle = '#a8854a'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); g.fillStyle = '#c9ae72';
  }
}, 1.2) });
const matPlank = new THREE.MeshLambertMaterial({ vertexColors: true, map: canvasTex(128, 128, (g, w, h) => {
  for (let i = 0; i < 4; i++) {
    g.fillStyle = ['#fff', '#eadfd2', '#f5ece0', '#e2d5c6'][i]; g.fillRect(0, i * 32, w, 32);
    g.fillStyle = '#a89480'; g.fillRect(0, i * 32, w, 2); g.fillRect((i * 47) % 128, i * 32, 2, 32);
  }
}, 0.7) });

const world = new Mold(), siding = new Mold(), paper = new Mold(), plank = new Mold(), facet = new Mold();
const lid = new Mold(), lidSiding = new Mold();   // everything hidden while the player is indoors

/* ------------------------------ helpers ------------------------------ */

// Gable roof with its ridge along X. Triangular ends take the wall colour.
function gable(mold, x, z, w, d, y, h, color, endColor, ends) {
  const over = 0.5, slope = Math.atan2(h, d / 2), run = d / 2 + over;
  for (const s of [-1, 1])
    mold.box(x, y + h - (run / 2) * Math.tan(slope) + 0.1, z + s * run / 2, w + over * 2, 0.2, run / Math.cos(slope), color, { rx: s * slope });
  const tri = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
  const g = new THREE.ExtrudeGeometry(tri, { depth: w, bevelEnabled: false });
  (ends || mold).add(g, endColor, x - w / 2, y, z, { ry: Math.PI / 2 });
}

// A wall along one axis with openings cut out. out: +1/-1 = side facing outdoors, 0 = interior wall.
function wall(axis, c, a, b, out, holes) {
  const put = (mold, a0, a1, y0, y1, off, th, color) => {
    if (a1 - a0 < 0.01 || y1 - y0 < 0.01) return;
    const m = (a0 + a1) / 2, y = (y0 + y1) / 2;
    if (axis === 'x') mold.box(m, y, c + off, a1 - a0, y1 - y0, th, color);
    else mold.box(c + off, y, m, th, y1 - y0, a1 - a0, color);
  };
  const block = (a0, a1, y0, y1, o) => axis === 'x'
    ? solid(a0, a1, c - 0.15, c + 0.15, y0, y1, o) : solid(c - 0.15, c + 0.15, a0, a1, y0, y1, o);
  const slab = (a0, a1, y0, y1) => {
    if (a1 - a0 < 0.01 || y1 - y0 < 0.01) return;
    if (out) put(siding, a0, a1, y0 === FLOOR ? 0 : y0, y1, out * 0.08, 0.14, C.siding);
    for (const s of out ? [-out] : [-1, 1]) {
      put(world, a0, a1, y0, Math.min(y1, 1.25), s * 0.06, 0.12, C.cream);
      put(paper, a0, a1, Math.max(y0, 1.25), y1, s * 0.06, 0.12, '#fff');
      if (y0 <= FLOOR) put(world, a0, a1, FLOOR, FLOOR + 0.18, s * 0.09, 0.12, C.trim);
      if (y0 < 1.25 && y1 > 1.2) put(world, a0, a1, 1.2, 1.3, s * 0.09, 0.12, C.trim);
    }
  };
  let at = a;
  for (const h of holes) {
    const l = h.at - h.w / 2, r = h.at + h.w / 2;
    slab(at, l, FLOOR, TOP); block(at, l, 0, TOP, { cam: true });
    slab(l, r, FLOOR, h.y0); slab(l, r, h.y1, TOP); block(l, r, h.y1, TOP, { cam: true });
    if (h.y0 > FLOOR) block(l, r, 0, h.y1);                      // windows: see through, can't walk through
    for (const e of [l, r]) put(world, e - 0.07, e + 0.07, h.y0 - 0.05, h.y1 + 0.07, 0, 0.4, C.trim);
    put(world, l, r, h.y1 - 0.02, h.y1 + 0.12, 0, 0.4, C.trim);
    if (h.y0 > FLOOR) {
      put(world, l - 0.1, r + 0.1, h.y0 - 0.1, h.y0 + 0.02, 0, 0.5, C.trim);
      put(world, h.at - 0.03, h.at + 0.03, h.y0, h.y1, 0, 0.08, C.trim);
      put(world, l, r, (h.y0 + h.y1) / 2 - 0.03, (h.y0 + h.y1) / 2 + 0.03, 0, 0.08, C.trim);
    }
    at = r;
  }
  slab(at, b, FLOOR, TOP); block(at, b, 0, TOP, { cam: true });
}

function tree(x, z, k = 1, h = (2.2 + rnd()) * k) {
  facet.add(new THREE.CylinderGeometry(0.2 * k, 0.34 * k, h, 7), C.trunk, x, h / 2, z);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.1 + rnd(), r = i ? 0.95 * k : 0;
    facet.add(new THREE.IcosahedronGeometry((i ? 1.25 : 1.6) * k * (0.9 + rnd() * 0.25), 1), pick(C.leaf),
      x + Math.cos(a) * r, h + (i ? 0.5 : 1.5) * k, z + Math.sin(a) * r, { ry: rnd() * 6, s: [1, 0.88, 1] });
  }
  post(x, z, 0.36 * k, h + k);
}
function pine(x, z, k = 1) {
  facet.add(new THREE.CylinderGeometry(0.16 * k, 0.24 * k, 1.4 * k, 6), C.trunk, x, 0.7 * k, z);
  for (let i = 0; i < 3; i++) facet.add(new THREE.ConeGeometry((1.7 - i * 0.42) * k, 2.2 * k, 8), i % 2 ? '#468a4e' : C.pine, x, (2 + i * 1.25) * k, z, { ry: rnd() * 6 });
  post(x, z, 0.3 * k, 4 * k);
}
function fence(x0, z0, x1, z1) {
  const len = Math.hypot(x1 - x0, z1 - z0), along = Math.abs(x1 - x0) > 0.1, n = Math.round(len / 0.32);
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n;
    world.box(x, 0.55, z, along ? 0.17 : 0.04, 1.1, along ? 0.04 : 0.17, C.trim);
  }
  for (const y of [0.35, 0.85]) world.box((x0 + x1) / 2, y, (z0 + z1) / 2, along ? len : 0.07, 0.09, along ? 0.07 : len, '#e6dcc6');
  solid(Math.min(x0, x1) - 0.08, Math.max(x0, x1) + 0.08, Math.min(z0, z1) - 0.08, Math.max(z0, z1) + 0.08, 0, 1.15);
}
function fakeWindow(mold, x, y, z, w, h, face) {   // painted window for upper floors and neighbours
  const nx = face === 'e' ? 1 : face === 'w' ? -1 : 0, nz = face === 's' ? 1 : face === 'n' ? -1 : 0;
  const b = (dy, bw, bh, off, th, c) => mold.box(x + nx * off, y + dy, z + nz * off, nx ? th : bw, bh, nx ? bw : th, c);
  b(0, w + 0.24, h + 0.24, 0.03, 0.1, C.trim); b(0, w, h, 0.06, 0.08, '#7fb4cf'); b(h * 0.22, w * 0.98, h * 0.2, 0.065, 0.08, '#a9d3e4');
  b(0, 0.06, h, 0.08, 0.08, C.trim); b(0, w, 0.06, 0.08, 0.08, C.trim);
}
function neighbour(x, z, dir, color, roof) {
  siding.box(x, 2.6, z, 12, 5.2, 9, color);
  gable(world, x, z, 12, 9, 5.2, 2.8, roof, color);
  const f = dir > 0 ? 's' : 'n', fz = z + dir * 4.5;
  for (const [dx, y] of [[-3.8, 1.7], [3.8, 1.7], [-3.8, 4.1], [0, 4.1], [3.8, 4.1]]) fakeWindow(world, x + dx, y, fz, 1.4, 1.2, f);
  world.box(x, 1.15, fz + dir * 0.05, 1.2, 2.3, 0.12, roof);
  world.box(x, 0.12, fz + dir * 0.8, 2.4, 0.24, 1.6, C.stone);
  world.box(x + 3, 7.2, z - 1.5, 0.9, 2.2, 0.9, C.brick);
  solid(x - 6, x + 6, z - 4.5, z + 4.5, 0, 9, { cam: true });
}

/* ------------------------------ the house ------------------------------ */

function buildHouse() {
  const { x0, x1, z0, z1 } = HOUSE;
  plank.box(0, FLOOR / 2, 0, 16, FLOOR, 11, '#b98a5a');
  solid(x0, x1, z0, z1, 0, FLOOR);
  const door = at => ({ at, w: 1.5, y0: FLOOR, y1: 2.75 }), win = (at, w = 1.8) => ({ at, w, y0: 1.35, y1: 2.8 });
  wall('x', z1, x0, x1, 1, [win(-5.2), door(0), win(4.6, 2.2)]);
  wall('x', z0, x0, x1, -1, [win(-5.2), door(0.2)]);
  wall('z', x0, z0, z1, -1, [win(0)]);
  wall('z', x1, z0, z1, 1, []);
  wall('z', -2.5, z0, z1, 0, [{ at: 1.6, w: 1.8, y0: FLOOR, y1: 2.85 }]);
  // corner boards
  for (const x of [x0, x1]) for (const z of [z0, z1]) world.box(x + Math.sign(x) * 0.08, 1.75, z + Math.sign(z) * 0.08, 0.3, 3.5, 0.3, C.trim);
  // doors, standing open
  world.box(-0.95, 1.5, 4.75, 0.08, 2.4, 1.3, C.door, { ry: 0.25 });
  world.box(0.95, 1.5, -4.8, 0.08, 2.4, 1.3, C.woodDk, { ry: 0.2 });
  world.ball(-0.98, 1.4, 4.25, 0.06, '#ffd24a');

  // upper storey and roof: lifted off while you are inside
  lid.box(0, TOP + 0.08, 0, 16.4, 0.18, 11.4, C.trim);
  lidSiding.box(0, 4.8, 0, 16.3, 2.5, 11.3, C.siding);
  gable(lid, 0, 0, 16.3, 11.3, 6.05, 3.2, C.roof, C.siding, lidSiding);
  for (const x of [-5.2, 0, 5.2]) { fakeWindow(lid, x, 4.8, 5.65, 1.5, 1.3, 's'); fakeWindow(lid, x, 4.8, -5.65, 1.5, 1.3, 'n'); }
  fakeWindow(lid, -8.15, 4.8, 0, 1.5, 1.3, 'w'); fakeWindow(lid, -8.15, 7.2, 0, 1, 1, 'w');
  lid.box(5, 8.9, -2, 1, 2.8, 1, C.brick).box(5, 10.3, -2, 1.2, 0.2, 1.2, C.stone);
  solid(x0, x1, z0, z1, TOP, 9, { cam: true, lid: true });

  // porch
  plank.box(0, 0.15, 6.8, 7, 0.3, 2.6, '#c9a070'); solid(-3.5, 3.5, 5.5, 8.1, 0, 0.3);
  plank.box(0, 0.075, 8.4, 2.4, 0.15, 0.6, '#b98a5a'); solid(-1.2, 1.2, 8.1, 8.7, 0, 0.15);
  plank.box(0.2, 0.15, -6.4, 2.6, 0.3, 1.8, '#b98a5a'); solid(-1.1, 1.5, -7.3, -5.5, 0, 0.3);
  for (const x of [-3.3, -1.5, 1.5, 3.3]) { if (Math.abs(x) > 2) { lid.box(x, 1.7, 7.9, 0.2, 2.8, 0.2, C.trim); post(x, 7.9, 0.14, 3); } }
  lid.box(0, 3.2, 6.9, 7.4, 0.2, 2.9, C.roof, { rx: 0.12 });
  for (const s of [-1, 1]) {
    world.box(s * 2.4, 1.05, 7.95, 1.8, 0.09, 0.1, C.trim).box(s * 3.35, 1.05, 6.8, 0.1, 0.09, 2.3, C.trim);
    for (let i = 0; i < 6; i++) world.box(s * (1.6 + i * 0.32), 0.7, 7.95, 0.06, 0.7, 0.06, C.trim);
    for (let i = 0; i < 7; i++) world.box(s * 3.35, 0.7, 5.8 + i * 0.32, 0.06, 0.7, 0.06, C.trim);
    solid(s > 0 ? 1.5 : -3.4, s > 0 ? 3.4 : -1.5, 7.88, 8.02, 0.3, 1.1); solid(s * 3.35 - 0.07, s * 3.35 + 0.07, 5.6, 8, 0.3, 1.1);
  }

  // garage
  siding.box(11.5, 1.75, 1.25, 7, 3.5, 8.5, C.siding);
  gable(world, 11.5, 1.25, 7, 8.5, 3.5, 2, C.roof, C.siding);
  world.box(11.5, 1.35, 5.52, 5.2, 2.7, 0.1, C.trim);
  for (let i = 0; i < 4; i++) world.box(11.5, 0.38 + i * 0.64, 5.57, 4.9, 0.56, 0.08, '#f3ecdc');
  solid(8, 15, -3, 5.5, 0, 5, { cam: true });

  /* living room */
  world.box(4.7, FLOOR + 0.02, 0.6, 4.6, 0.03, 4.4, '#b8463a').box(4.7, FLOOR + 0.03, 0.6, 3.9, 0.03, 3.7, '#e6c98a').box(4.7, FLOOR + 0.04, 0.6, 3.2, 0.03, 3, '#b8463a');
  // sofa, facing the TV
  const so = '#6a7a4a', soL = '#7e9058';
  world.box(2.6, 0.6, 0.6, 1.05, 0.5, 2.9, so).box(2.18, 1, 0.6, 0.35, 0.8, 2.9, so).box(2.7, 0.85, -0.7, 1, 0.5, 0.3, so).box(2.7, 0.85, 1.9, 1, 0.5, 0.3, so);
  world.box(2.75, 0.9, -0.05, 0.75, 0.16, 1.2, soL).box(2.75, 0.9, 1.25, 0.75, 0.16, 1.2, soL).box(2.6, 1.15, 1.5, 0.16, 0.42, 0.42, '#e8c84a', { rz: 0.3 });
  solid(2, 3.15, -0.9, 2.1, 0, 0.98);
  world.box(4.7, 0.62, 0.6, 0.8, 0.08, 1.4, C.wood); for (const dz of [-0.55, 0.55]) world.box(4.7, 0.45, 0.6 + dz, 0.6, 0.3, 0.08, C.woodDk);
  world.box(4.7, 0.68, 0.9, 0.3, 0.04, 0.4, '#4a86e8').rod(4.65, 0.73, 0.25, 0.05, 0.04, 0.13, '#fff');
  solid(4.3, 5.1, -0.1, 1.3, 0, 0.66);
  // wood-cabinet TV
  world.box(7.45, 0.85, 0.6, 0.75, 1.1, 1.7, C.woodDk).box(7.06, 0.92, 0.42, 0.06, 0.72, 1.02, '#1d2036').box(7.03, 0.92, 0.42, 0.04, 0.6, 0.88, '#8fc6d8').box(7.05, 0.9, 1.2, 0.05, 0.7, 0.3, '#c9ae72');
  world.rod(7.4, 1.65, 0.45, 0.012, 0.012, 0.6, C.steel, { rx: 0.5 }).rod(7.4, 1.65, 0.75, 0.012, 0.012, 0.6, C.steel, { rx: -0.5 });
  solid(7.05, 7.9, -0.3, 1.5, 0, 1.4);
  // the houseplant from the 2D stage
  world.rod(7, 0.6, 4.6, 0.36, 0.26, 0.6, '#b8704a').rod(7, 0.92, 4.6, 0.4, 0.4, 0.1, '#c98058');
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7, l = 0.45 + (i % 3) * 0.12;
    world.rod(7 + Math.cos(a) * l * 0.5, 1.3, 4.6 + Math.sin(a) * l * 0.5, 0.02, 0.025, 0.85, '#4f8a3a', { rz: -Math.cos(a) * 0.6, rx: Math.sin(a) * 0.6 });
    world.ball(7 + Math.cos(a) * l, 1.7, 4.6 + Math.sin(a) * l, 0.17, i % 2 ? '#6fb548' : '#5a9a42', { s: [1.3, 0.35, 0.9], ry: -a });
  }
  post(7, 4.6, 0.42, 1.6);
  // staircase up the back wall
  for (let i = 0; i < 10; i++) {
    const sx = 4.05 + i * 0.39, top = FLOOR + (i + 1) * 0.24;
    world.box(sx, (FLOOR + top) / 2, -4.7, 0.39, top - FLOOR, 1.35, C.trim); plank.box(sx - 0.02, top - 0.02, -4.7, 0.44, 0.06, 1.38, '#a06a3c');
    world.box(sx, top + 0.45, -4.05, 0.05, 0.9, 0.05, C.trim);
  }
  solid(3.7, 7.9, -5.4, -4.02, 0, FLOOR + 2.4, { ramp: [FLOOR, FLOOR + 2.4] });   // walked as a slope along X
  world.box(5.8, FLOOR + 2.24, -4.05, 4.15, 0.09, 0.11, C.woodDk, { rz: Math.atan2(0.24, 0.39) });
  world.box(3.78, 0.95, -4.05, 0.16, 1.3, 0.16, C.woodDk).ball(3.78, 1.65, -4.05, 0.12, C.woodDk);
  // framed family photos
  const frame = (x, y, z, w, h, side) => {
    const b = (off, k, c) => side === 'e' ? world.box(x + off, y, z, 0.05, h * k, w * k, c) : world.box(x, y, z - off, w * k, h * k, 0.05, c);
    b(0.02, 1, C.woodDk); b(0.035, 0.84, '#dfeaf0'); b(0.045, 0.45, '#8a7a5a');
  };
  frame(-2.36, 2.1, -2.6, 0.9, 0.7, 'e'); frame(-2.36, 2.2, -1.1, 0.6, 0.8, 'e'); frame(-2.36, 2.1, 3.9, 1, 0.75, 'e'); frame(2.2, 2.1, 5.36, 0.8, 0.65, 's');

  /* Todd's old bedroom, with the toy box they came out of */
  world.box(-5.2, FLOOR + 0.02, 0.5, 3, 0.03, 3.6, '#3f6fa8').box(-5.2, FLOOR + 0.03, 0.5, 2.5, 0.03, 3.1, '#5f8fc8');
  world.box(-6.8, 0.6, -3.7, 1.7, 0.35, 3, C.wood).box(-6.8, 0.85, -3.6, 1.6, 0.25, 2.8, '#e8524a').box(-6.8, 1, -4.7, 1.3, 0.2, 0.6, '#fff').box(-6.8, 1.05, -5.25, 1.8, 1.3, 0.12, C.woodDk);
  solid(-7.7, -5.95, -5.3, -2.2, 0, 0.98);
  world.box(-7, 0.65, 3.8, 1.2, 0.7, 1.7, '#3f8fd0').box(-7.55, 1.25, 3.8, 0.1, 1.15, 1.75, '#ffd24a', { rz: 0.15 }).box(-6.38, 0.65, 3.8, 0.04, 0.3, 1.1, '#ffd24a');
  world.ball(-7, 1.05, 3.5, 0.26, '#ff7d1c').ball(-6.8, 1.05, 4.1, 0.22, '#4ae86a').box(-5.4, 0.45, 4.2, 0.28, 0.28, 0.28, '#e8524a', { ry: 0.5 }).box(-5, 0.45, 3.8, 0.28, 0.28, 0.28, '#ffd24a', { ry: 1.1 });
  solid(-7.7, -6.4, 2.9, 4.7, 0, 1);
}

/* ------------------------------ outdoors ------------------------------ */

function buildYard() {
  // fences: gaps at the west side gate and the back woods path
  fence(-24, -34, -3, -34); fence(3, -34, 24, -34); fence(-24, -34, -24, 0); fence(24, -34, 24, 0);
  fence(-24, 0, -13.5, 0); fence(-10.5, 0, -8.2, 0); fence(15.2, 0, 24, 0);

  // trampoline
  const T = TRAMPOLINE;
  world.add(new THREE.CylinderGeometry(T.r - 0.35, T.r - 0.35, 0.05, 28), '#2a2c3a', T.x, T.y, T.z);
  world.add(new THREE.TorusGeometry(T.r - 0.15, 0.17, 8, 32), '#3f8fd0', T.x, T.y, T.z, { rx: Math.PI / 2, s: [1, 1, 0.6] });
  for (let i = 0; i < 6; i++) world.rod(T.x + Math.cos(i * 1.047) * 2.3, 0.37, T.z + Math.sin(i * 1.047) * 2.3, 0.05, 0.05, 0.75, C.steel);
  world.box(T.x + 2.9, 0.18, T.z, 0.9, 0.36, 1.1, C.wood);
  solid(T.x + 2.4, T.x + 3.4, T.z - 0.55, T.z + 0.55, 0, 0.36);
  solids.push({ x: T.x, z: T.z, r: T.r, y0: 0, y1: T.y, bounce: true });

  // swing set
  for (const x of [8, 13]) for (const s of [-1, 1]) world.rod(x, 1.35, -22 + s * 0.7, 0.07, 0.07, 2.85, '#e8524a', { rx: s * -0.5 });
  world.rod(10.5, 2.6, -22, 0.07, 0.07, 5.2, '#e8524a', { rz: Math.PI / 2 });
  for (const x of [9.5, 11.5]) { for (const s of [-0.25, 0.25]) world.rod(x + s, 1.6, -22, 0.015, 0.015, 2, C.steel); world.box(x, 0.6, -22, 0.6, 0.06, 0.28, '#ffd24a'); }
  for (const x of [8, 13]) post(x, -22, 0.35, 2.7);

  // sandbox, picnic table, shed
  world.box(2, 0.1, -14, 3.6, 0.2, 3.6, '#ecd49a'); for (const s of [-1, 1]) world.box(2 + s * 1.8, 0.16, -14, 0.22, 0.32, 3.8, C.wood).box(2, 0.16, -14 + s * 1.8, 3.8, 0.32, 0.22, C.wood);
  world.cone(1.4, 0.4, -14.4, 0.5, 0.5, '#e0c486').rod(2.9, 0.35, -13.4, 0.18, 0.13, 0.3, '#e8524a').box(2.2, 0.28, -13, 0.5, 0.18, 0.28, '#ffd24a');
  solid(0.1, 3.9, -15.9, -12.1, 0, 0.2);
  plank.box(-4, 0.78, -11.5, 2.4, 0.1, 1.1, '#b98a5a'); for (const s of [-1, 1]) { plank.box(-4, 0.45, -11.5 + s, 2.4, 0.08, 0.4, '#b98a5a'); world.box(-4 + s * 0.8, 0.4, -11.5, 0.1, 0.75, 1.5, C.woodDk); }
  solid(-5.2, -2.8, -12.05, -10.95, 0, 0.83); solid(-5.2, -2.8, -12.7, -10.3, 0, 0.49);
  siding.box(19, 1.3, -28, 5, 2.6, 4, '#b8463a'); gable(world, 19, -28, 5, 4, 2.6, 1.3, '#5a4a44', '#b8463a');
  world.box(19, 1.05, -25.97, 1.5, 2.1, 0.1, C.trim).box(19, 1.05, -25.93, 1.25, 1.85, 0.08, '#9c3a30');
  solid(16.5, 21.5, -30, -26, 0, 3.6, { cam: true });

  // climbable crates up to the treehouse
  tree(-17, -29, 1.9, 7.4);
  plank.box(-17, 2.3, -28.6, 4.6, 0.16, 4.2, '#a87c50'); solid(-19.3, -14.7, -30.7, -26.5, 2.2, 2.38);
  for (const [x, z] of [[-19.1, -26.7], [-14.9, -26.7], [-19.1, -30.5], [-14.9, -30.5]]) { world.box(x, 1.55, z, 0.18, 3.1, 0.18, C.woodDk); post(x, z, 0.14, 3.1); }
  world.box(-19.2, 3, -28.6, 0.08, 0.1, 4, C.wood).box(-17, 3, -30.6, 4.4, 0.1, 0.08, C.wood);
  for (const [x, z, s, y] of [[-12.4, -27.6, 1, 0], [-13.7, -28.7, 1.2, 0], [-12.2, -29.4, 0.7, 0]]) {
    world.box(x, y + s / 2, z, s, s, s, '#c08a4e').box(x, y + s / 2, z, s + 0.04, s * 0.16, s + 0.04, C.woodDk); solid(x - s / 2, x + s / 2, z - s / 2, z + s / 2, y, y + s);
  }

  // front yard: path, mailbox, flower beds, oak with a tyre swing
  world.box(-3.3, 0.6, 26, 0.12, 1.2, 0.12, C.woodDk).box(-3.3, 1.3, 26, 0.32, 0.3, 0.55, '#4a6a9a').box(-3.12, 1.45, 26.1, 0.03, 0.26, 0.1, C.door); post(-3.3, 26, 0.2, 1.4);
  tree(-15, 14, 1.75);
  world.rod(-12.6, 2.1, 14.6, 0.025, 0.025, 2.6, '#c9ae72').add(new THREE.TorusGeometry(0.42, 0.15, 8, 16), '#2a2c3a', -12.6, 0.75, 14.6, { ry: 0.6 });
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const x = s * (4.1 + i * 0.42), z = 6.2 + (i % 2) * 0.35;
    if (x > 7.9) continue;
    facet.add(new THREE.IcosahedronGeometry(0.3 + rnd() * 0.1, 0), '#4c9436', x, 0.2, z); world.ball(x, 0.52, z + 0.1, 0.09, pick(['#ff7aa8', '#ffd24a', '#ffffff', '#e8524a']));
  }
  // Jacob's work van in the driveway
  const vx = 11.5, vz = 15;
  world.box(vx, 1.45, vz - 0.6, 2.1, 1.9, 4.2, '#fbfaf5').box(vx, 1.05, vz + 2.2, 2.05, 1.1, 1.5, '#fbfaf5').box(vx, 1.85, vz + 1.75, 1.9, 0.75, 0.9, '#3d5a6e', { rx: -0.45 });
  world.box(vx, 0.62, vz + 0.2, 2.16, 0.3, 5.6, '#3ca759').box(vx, 0.5, vz + 2.98, 2.1, 0.25, 0.12, '#3a3a44');
  for (const s of [-1, 1]) {
    world.ball(vx + s * 0.75, 0.95, vz + 2.95, 0.15, '#fff2c0', { s: [1, 1, 0.4] }).box(vx + s * 1.04, 1.75, vz + 1.15, 0.04, 0.6, 0.8, '#3d5a6e');
    for (const z of [-1.7, 1.75]) world.rod(vx + s * 0.95, 0.42, vz + z, 0.42, 0.42, 0.3, '#24242c', { rz: Math.PI / 2 }).rod(vx + s * 1.08, 0.42, vz + z, 0.2, 0.2, 0.08, C.steel, { rz: Math.PI / 2 });
    world.rod(vx + s * 0.5, 2.55, vz - 0.6, 0.07, 0.07, 4, '#b87333', { rx: Math.PI / 2 });
  }
  solid(vx - 1.08, vx + 1.08, vz - 2.75, vz + 1.6, 0, 2.45, { cam: true }); solid(vx - 1.05, vx + 1.05, vz + 1.6, vz + 3, 0, 1.6);

  neighbour(-36, 47, -1, '#a9c0c9', '#4a5a70'); neighbour(0, 47, -1, '#d9b48a', '#5a4a44'); neighbour(36, 47, -1, '#c4cf9e', '#6e4a3a');
  neighbour(-42, 4, 1, '#d8a090', '#5a3a44'); neighbour(42, 4, 1, '#b8b4d0', '#4a4660');
  for (const [x, z] of [[-21, 9], [20, 20], [-30, 17], [30, 14], [-26, 38], [18, 40], [-16, 41], [50, 38], [-50, 38], [32, -12], [-33, -14], [-8, -28], [12, -31]]) tree(x, z, 1 + rnd() * 0.35);
  // woods behind the back gate, and a ring that closes off the map
  for (let i = 0; i < 26; i++) {
    const x = -50 + rnd() * 100, z = -37 - rnd() * 12;
    if (Math.abs(x) > 4) (rnd() > 0.45 ? pine : tree)(x, z, 1 + rnd() * 0.4);
  }
  for (let i = 0; i < 88; i++) {
    const a = i / 88 * Math.PI * 2, x = Math.cos(a) * (63 + rnd() * 7), z = 2 + Math.sin(a) * (60 + rnd() * 7);
    if (Math.abs(z - 32) > 6) (rnd() > 0.5 ? pine : tree)(x, z, 1.3 + rnd() * 0.7);
  }
  // street lamps
  for (const x of [-22, 4, 28]) { world.rod(x, 2.2, 27.6, 0.06, 0.09, 4.4, '#3a4a44').box(x, 4.4, 28.1, 0.1, 0.1, 1.1, '#3a4a44').ball(x, 4.3, 28.6, 0.2, '#fff2c0'); post(x, 27.6, 0.14, 4.4); }
}

function groundTexture() {
  const S = 160, P = 2048, k = P / S, X = x => (x + S / 2) * k;
  return canvasTex(P, P, g => {
    const rect = (c, x0, z0, x1, z1) => { g.fillStyle = c; g.fillRect(X(x0), X(z0), (x1 - x0) * k, (z1 - z0) * k); };
    rect('#74ac48', -80, -80, 80, 80);
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = pick(['rgba(96,150,58,.35)', 'rgba(146,190,86,.3)', 'rgba(84,138,56,.3)']);
      g.beginPath(); g.ellipse(rnd() * P, rnd() * P, 6 + rnd() * 34, 4 + rnd() * 18, rnd() * 3, 0, 7); g.fill();
    }
    for (let i = 0; i < 16; i++) if (i % 2) rect('rgba(170,214,100,.28)', -24 + i * 3, 5.5, -21 + i * 3, 26);   // mown stripes
    rect('rgba(70,110,50,.45)', -80, -80, 80, -35.5);
    g.strokeStyle = '#c9a870'; g.lineWidth = 2.6 * k; g.lineCap = 'round';                                     // trail to the woods
    g.beginPath(); g.moveTo(X(0), X(-22)); g.quadraticCurveTo(X(-2), X(-30), X(0), X(-35)); g.quadraticCurveTo(X(4), X(-42), X(-2), X(-50)); g.stroke();
    rect('#d8cfbc', -1.1, 8.6, 1.1, 26); rect('#cfc8bb', 8.4, 5.5, 14.6, 28);
    rect('#ddd6c6', -80, 26, 80, 28); rect('#ddd6c6', -80, 36.5, 80, 38.3); rect('#6e6e78', -80, 28.2, 80, 36.3);
    g.fillStyle = 'rgba(90,80,66,.35)';
    for (let x = -80; x < 80; x += 2) { g.fillRect(X(x), X(26), 1.5, 2 * k); g.fillRect(X(x), X(36.5), 1.5, 1.8 * k); }
    for (let z = 10; z < 26; z += 1.6) g.fillRect(X(-1.1), X(z), 2.2 * k, 1.5);
    for (let x = -80; x < 80; x += 5) rect('#ffd98a', x, 32.1, x + 2.6, 32.4);
  });
}

export const COINS = [];
export function buildPlace(scene) {
  buildHouse(); buildYard();

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshLambertMaterial({ map: groundTexture() }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  const far = new THREE.Mesh(new THREE.CircleGeometry(400, 32), new THREE.MeshLambertMaterial({ color: '#7fb04f' }));
  far.rotation.x = -Math.PI / 2; far.position.y = -0.05;
  scene.add(ground, far, world.mesh(matWorld), siding.mesh(matSiding), paper.mesh(matPaper), plank.mesh(matPlank), facet.mesh(matFacet));

  const roof = new THREE.Group();
  roof.add(lid.mesh(matWorld), lidSiding.mesh(matSiding));
  scene.add(roof);

  // the van's sign
  const sign = canvasTex(512, 192, (g, w, h) => {
    g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, h); g.textAlign = 'center';
    g.fillStyle = '#1c4928'; g.font = '900 100px system-ui, sans-serif'; g.fillText('HM', w / 2, 96);
    g.fillStyle = '#3ca759'; g.font = '800 58px system-ui, sans-serif'; g.fillText('PLUMBING', w / 2, 164);
  });
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.01), new THREE.MeshLambertMaterial({ map: sign }));
    m.position.set(11.5 + s * 1.06, 1.6, 14); m.rotation.y = s * Math.PI / 2; scene.add(m);
  }

  // grass tufts
  const blade = new Mold();
  for (let i = 0; i < 3; i++) blade.add(new THREE.ConeGeometry(0.035, 0.3, 3), '#ffffff', Math.cos(i * 2.1) * 0.06, 0.13, Math.sin(i * 2.1) * 0.06, { rz: Math.cos(i * 2.1) * -0.35, rx: Math.sin(i * 2.1) * 0.35 });
  const N = 3200, tufts = new THREE.InstancedMesh(blade.geometry(), matWorld, N), M = new THREE.Matrix4(), col = new THREE.Color();
  for (let i = 0; i < N;) {
    const x = -56 + rnd() * 112, z = -50 + rnd() * 76;
    if ((x > -8.4 && x < 15.2 && z > -7.4 && z < 6) || (Math.abs(x) < 1.4 && z > 0) || (x > 8 && x < 15 && z > 0) || (Math.abs(x) < 3.6 && z > 0 && z < 9)) continue;
    if (Math.abs(x) < 4 && z < -11) continue;
    const s = 0.7 + rnd() * 0.9;
    M.makeRotationY(rnd() * 6).scale(new THREE.Vector3(s, s, s)).setPosition(x, 0, z);
    tufts.setMatrixAt(i, M); tufts.setColorAt(i, col.set(pick(['#86c254', '#5f9e3e', '#a2cf66', '#6fb548']))); i++;
  }
  tufts.receiveShadow = true;
  scene.add(tufts);

  // sky dome and clouds
  const sky = new THREE.SphereGeometry(380, 24, 16), sp = sky.attributes.position, sc = [];
  const zen = new THREE.Color('#4fa8dc'), hor = new THREE.Color('#fdeccb');
  for (let i = 0; i < sp.count; i++) { const c = hor.clone().lerp(zen, Math.pow(Math.max(0, sp.getY(i) / 380), 0.55)); sc.push(c.r, c.g, c.b); }
  sky.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  const dome = new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
  const puff = new Mold();
  for (let i = 0; i < 13; i++) {
    const a = i / 13 * 6.28 + rnd(), r = 190 + rnd() * 90, y = 55 + rnd() * 60;
    for (let j = 0; j < 4; j++) puff.add(new THREE.IcosahedronGeometry(9 + rnd() * 9, 2), j % 2 ? '#ffffff' : '#fff6e6', Math.cos(a) * r + (j - 1.5) * 13, y + rnd() * 5, Math.sin(a) * r, { s: [1.3, 0.55, 1] });
  }
  const clouds = puff.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), false, false);
  scene.add(dome, clouds);

  // coins: trails that pull you around the map
  const line = (x0, z0, x1, z1, n, y = 0) => { for (let i = 0; i < n; i++) COINS.push([x0 + (x1 - x0) * i / Math.max(1, n - 1), y, z0 + (z1 - z0) * i / Math.max(1, n - 1)]); };
  line(0, 13, 0, 24, 5); line(-12, 3, -12, -7, 4); line(0, -24, 0, -34, 4); line(-1, -39, -1, -48, 4);
  line(-20, 32, 20, 32, 8); line(4.4, -4.7, 7.5, -4.7, 1, 0.6); COINS.push([7.4, 2.75, -4.7], [6.6, 2.3, -4.7], [5.8, 1.8, -4.7]);
  for (let i = 0; i < 5; i++) COINS.push([TRAMPOLINE.x + Math.cos(i * 1.257) * 0.8, 4.2, TRAMPOLINE.z + Math.sin(i * 1.257) * 0.8]);
  for (let i = 0; i < 5; i++) COINS.push([-18.4 + i * 0.55, 2.4, -27.2]);
  line(-6, -0.5, -4.4, 0.5, 3, FLOOR); line(20, -8, 20, -20, 4); line(-34, 20, -46, 20, 4); line(34, 20, 46, 20, 4);

  return { roof, clouds };
}
