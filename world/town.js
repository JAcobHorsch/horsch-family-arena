// Horschville: everybody's house on one map. Used for the drivable town and for the co-op fire run.
import * as THREE from 'three';
import { Mold, Person, bake, matWorld, matFacet } from './art.js';
import { G, Walker, $, clamp, damp, rand, wrap, seeded, openLevel, openSheet, resume, openHub, setHome, leave, drawFace } from './engine.js';
import { Truck, pushOut } from './plumbing.js';
import { Save } from './save.js';
import { COLORS, nameOf } from './cast.js';
import { LEVELS, REUNION, COLISEUM } from './levels/index.js';
import { openShop } from './shop.js';
import { openParty } from './party.js';
import { openStation, endRoom } from './station.js';
import { Team, townPlan, inTown, ask, swap, play, solo } from './together.js';

const TAU = Math.PI * 2, HALF = Math.PI / 2, ROADS = [-75, -25, 25, 75], EDGE = 88;
export const REUNION_STARS = 20;
const E1 = [[10, 40, 0, -1], [-10, 40, 0, -1], [10, -40, 0, 1], [-10, -40, 0, 1], [40, 10, -1, 0], [40, -10, -1, 0], [-40, 10, 1, 0], [-40, -10, 1, 0]];
const E2 = []; for (const a of [1, -1]) for (const b of [1, -1]) E2.push([a * 40, b * 40, -a, 0], [a * 60, b * 40, 0, -b], [a * 40, b * 60, -a, 0]);
// who lives where: the near ring first, then the corners
const WHERE = ['jacob', 'shop', 'party', 'todd', 'tim', 'coop', 'sonya', 'samantha', 'hayes', 'jerod', 'levi', 'jordan', 'brooks', 'cassandra', 'addi', 'isla', 'erika', 'ronathon', 'myah', 'dayne'];
const PLACE = { shop: ['Star Shop', '#ffd24a'], party: ['Party Night', '#ff6ab0'], coop: ['Co-op Fire Station', '#ff7a2c'] };
const SIGNS = { todd: 'DONUTS', sonya: 'LIBRARY', jordan: 'PHOTOS', jerod: '3D PRINTS', jacob: 'HM PLUMBING', samantha: 'CHICKENS', cassandra: 'LITTLE BEAR SUBS', erika: 'RESTROOMS', levi: 'FULL SEND GARAGE', ronathon: 'NO MINIVANS', tim: 'FIRE STATION', myah: 'LAUNDRY', isla: 'NURSERY', hayes: 'MECH HANGAR', addi: 'ICE CASTLE', brooks: 'PINBALL', dayne: 'MOVING TO KC', shop: 'STAR SHOP', party: 'PARTY NIGHT', coop: 'CO-OP' };
const starGeo = () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + HALF, r = i % 2 ? 0.45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.15); };

// What stands on each roof, built around the origin. Each is about five metres across.
const ROOF = {
  todd: m => { m.add(new THREE.TorusGeometry(1.7, 0.85, 10, 24), '#d89a4a', 0, 2.5, 0).add(new THREE.TorusGeometry(1.7, 0.8, 10, 24), '#ff8ac0', 0, 2.5, 0.16); for (let i = 0; i < 16; i++) m.box(Math.cos(i * 2.4) * (1.4 + (i % 3) * 0.3), 2.5 + Math.sin(i * 2.4) * (1.4 + (i % 3) * 0.3), 0.95, 0.3, 0.09, 0.09, ['#ffd24a', '#4adbe8', '#fff'][i % 3], { rz: i }); },
  sonya: m => { for (let i = 0; i < 5; i++) m.box(Math.sin(i) * 0.3, 0.5 + i * 0.9, 0, 3.6 - i * 0.3, 0.8, 2.6, ['#e84a92', '#4a86e8', '#ffd24a', '#37b34a', '#8a4ae8'][i], { ry: i * 0.3 }).box(Math.sin(i) * 0.3, 0.5 + i * 0.9, 0.1, 3.5 - i * 0.3, 0.55, 2.62, '#fff7e2', { ry: i * 0.3 }); },
  jordan: m => { m.box(0, 1.7, 0, 4.4, 2.8, 1.8, '#2a2c36').rod(0, 1.7, 1.2, 1.1, 1.1, 1, '#5a5a68', { rx: HALF }).rod(0, 1.7, 1.75, 0.8, 0.8, 0.1, '#6ec6f0', { rx: HALF }).box(0, 3.4, 0, 1.6, 0.7, 1.2, '#3a3c48').box(1.5, 3.3, 0, 0.7, 0.4, 0.7, '#e8322a').box(-1.5, 2.6, 0.95, 0.8, 0.5, 0.1, '#fff'); },
  jerod: m => { for (const x of [-1, 1]) m.box(x * 2, 2.2, 0, 0.3, 4.4, 0.3, '#2a2c36'); m.box(0, 4.3, 0, 4.3, 0.3, 0.3, '#2a2c36').box(0, 0.15, 0, 4.4, 0.3, 3, '#5a6080').box(0.5, 3.9, 0, 0.7, 0.7, 0.6, '#ff8a2a').cone(0.5, 3.3, 0, 0.25, 0.5, '#ffc93a', { rx: Math.PI }); for (let i = 0; i < 9; i++) m.box(0.2, 0.45 + i * 0.28, 0, 2.2 - i * 0.14, 0.25, 1.8 - i * 0.12, `hsl(${i * 36}, 75%, 60%)`); },
  jacob: m => { m.rod(0, 2.6, 0, 0.16, 0.16, 4, '#c98d48', { rz: 0.35 }).rod(0.8, 0.9, 0, 0.5, 1.2, 1.2, '#c8402f', { rz: 0.35 }).rod(1, 0.35, 0, 1.25, 1.25, 0.25, '#9c2f24', { rz: 0.35 }); for (const s of [-1, 1]) m.rod(s * 2.6, 1.3, 0, 0.3, 0.3, 2.6, '#c87f3a').ball(s * 2.6, 2.6, 0, 0.42, '#c87f3a'); m.rod(-1.9, 2.6, 0, 0.3, 0.3, 1.4, '#c87f3a', { rz: HALF }); },
  samantha: m => { m.ball(0, 1.6, -0.2, 1.6, '#fffaf0', { s: [1, 0.95, 1.25] }).ball(0, 3.2, 1, 0.85, '#fffaf0').cone(0, 3.1, 2, 0.35, 0.9, '#ff9a2a', { rx: HALF }).ball(0, 2.5, 1.7, 0.25, '#e8322a', { s: [0.8, 1.6, 0.8] }); for (let i = 0; i < 3; i++) m.ball(0, 4.05, 1.3 - i * 0.4, 0.33, '#e8322a', { s: [0.5, 1.2, 1] }); for (const s of [-1, 1]) m.ball(s * 0.45, 3.4, 1.6, 0.16, '#14101a').ball(s * 1.45, 1.7, -0.2, 0.9, '#efe4d0', { s: [0.35, 0.8, 1.2] }); },
  cassandra: m => { m.pill(0, 1, 0, 1, 3.4, '#d89a4a', { rz: HALF, s: [0.6, 1, 1.2] }).pill(0, 2.5, 0, 1, 3.4, '#d89a4a', { rz: HALF, s: [0.7, 1, 1.2] }); for (let i = 0; i < 9; i++) m.ball(-2 + i * 0.5, 1.6, 1, 0.42, '#6fc04a', { s: [1, 0.4, 1] }).rod(-2 + i * 0.5, 1.85, 0.9, 0.42, 0.42, 0.12, i % 2 ? '#e8402f' : '#d87a6a'); m.rod(0, 3.6, 0, 0.05, 0.05, 1.4, '#c98d48').ball(0, 4.2, 0, 0.3, '#7ab03a'); },
  erika: m => { m.box(0, 2, 0, 2.2, 4, 2.2, '#ffc93a').box(0, 1.9, 1.12, 1.6, 3.2, 0.1, '#e8a82a').box(0, 4.2, 0, 2.5, 0.4, 2.5, '#fff').add(new THREE.TorusGeometry(0.35, 0.1, 6, 14, 4.6), '#fff', 0, 2.9, 1.2).rod(2, 0.7, 0.4, 0.6, 0.6, 0.9, '#fff', { rz: HALF }).rod(2, 0.7, 0.4, 0.25, 0.25, 0.95, '#c9b08a', { rz: HALF }); },
  levi: m => { m.box(0, 1, 0, 2.2, 0.7, 4.4, '#8a4ae8', { rx: -0.3 }).box(0, 1.6, -0.5, 1.9, 0.6, 2, '#2a2c36', { rx: -0.3 }).box(0.45, 1.46, 0.4, 0.3, 0.75, 4.5, '#fff', { rx: -0.3 }); for (const s of [-1, 1]) for (const z of [-1.5, 1.5]) m.rod(s * 1.1, 0.75 + z * 0.3, z, 0.55, 0.55, 0.4, '#1c1c22', { rz: HALF }); for (let i = 0; i < 5; i++) m.cone((i - 2) * 0.3, 0.4, -2.6 - (i % 2) * 0.3, 0.3, 1.2, i % 2 ? '#ffd24a' : '#ff7a2c', { rx: -HALF }); },
  ronathon: m => { m.box(0, 1.5, 0, 1.9, 1.7, 3, '#9aa4b4').box(0, 1.9, 1, 1.7, 0.7, 0.9, '#5a7a9a').add(new THREE.TorusGeometry(2.3, 0.3, 8, 30), '#e8322a', 0, 2.3, 1.7).box(0, 2.3, 1.7, 0.45, 4.4, 0.3, '#e8322a', { rz: 0.78 }); },
  tim: m => { m.ball(0, 1.4, 0, 1.5, '#d43b2f', { s: [1, 1, 1.1] }).rod(0, 0.9, 0, 2.3, 2.3, 0.25, '#b02a22', { s: [1, 1, 1.2] }).box(0, 2, 1.55, 1, 1.2, 0.2, '#ffd24a').box(0, 2.6, 0, 0.3, 0.5, 2.6, '#b02a22'); for (const s of [-1, 1]) m.box(s * 2.2, 2, -0.5, 0.15, 4, 0.15, '#e8ecf4').box(s * 2.2, 2, -1.3, 0.15, 4, 0.15, '#e8ecf4'); },
  myah: m => { m.box(0, 1.8, 0, 3.4, 3.6, 2.4, '#fff').rod(0, 1.7, 1.2, 1.2, 1.2, 0.2, '#c9ccd8', { rx: HALF }).rod(0, 1.7, 1.32, 0.95, 0.95, 0.1, '#6ec6f0', { rx: HALF }).box(0, 3.3, 1.22, 3, 0.4, 0.1, '#e84ad0'); for (let i = 0; i < 6; i++) m.ball(Math.cos(i) * 0.5, 1.6 + Math.sin(i * 2) * 0.5, 1.4, 0.22, ['#e8524a', '#ffd24a', '#37b34a'][i % 3]).ball(-1.2 + i * 0.5, 3.9 + (i % 2) * 0.5, 0, 0.45, '#e8f8ff'); },
  isla: m => { m.rod(0, 1.7, 0, 1, 1, 3, '#fffaf0').rod(0, 2, 0, 1.04, 1.04, 0.15, '#f2a3c2').rod(0, 1.2, 0, 1.04, 1.04, 0.15, '#f2a3c2').rod(0, 3.4, 0, 1.15, 1.15, 0.5, '#f2a3c2').ball(0, 3.9, 0, 0.7, '#f2c89a').ball(0, 4.5, 0, 0.35, '#f2b07a'); },
  hayes: m => { m.box(0, 2.6, 0, 2.6, 1.7, 1.6, '#6a7ae8').box(0, 3.9, 0.1, 1.2, 0.9, 1.1, '#5c4ae8').box(0, 3.95, 0.7, 0.9, 0.25, 0.1, '#4adbe8').rod(0, 2.7, 0.85, 0.35, 0.35, 0.2, '#4adbe8', { rx: HALF }); for (const s of [-1, 1]) m.box(s * 0.8, 0.9, 0, 0.8, 1.8, 1, '#34386a').box(s * 1.8, 2.3, 0, 0.7, 2.2, 0.8, '#c9ccd8').box(s * 1.8, 3.4, 0, 1, 0.6, 1.1, '#6a7ae8'); m.box(1.8, 2.6, 2, 0.16, 0.16, 3.4, '#ff6a3a'); },
  addi: m => { for (const [x, z, h] of [[0, 0, 5], [-1.8, 0.5, 3.4], [1.8, 0.5, 3.4], [-1, -1, 3.9], [1, -1, 3.9]]) m.rod(x, h / 2, z, 0.5, 0.65, h, '#bfeaff').cone(x, h + 0.7, z, 0.75, 1.5, '#8adcff'); for (let i = 0; i < 7; i++) m.add(new THREE.OctahedronGeometry(0.5), '#e8fbff', Math.cos(i) * 2.4, 0.5, Math.sin(i) * 1.8, { s: [0.6, 1.6, 0.6], rz: i }); },
  brooks: m => { for (let i = 0; i < 9; i++) m.add(new THREE.TorusGeometry(0.35 + i * 0.24, 0.24, 6, 18).rotateX(HALF), i % 2 ? '#9ada8a' : '#37b34a', Math.sin(i * 0.9) * 0.3, 0.4 + i * 0.5, Math.cos(i * 0.9) * 0.3); m.ball(0, 5.2, 0, 0.7, '#f4c8a2').ball(0, 5.45, 0, 0.7, '#9a7a48', { s: [1, 0.7, 1] }); },
  dayne: m => { m.box(0, 1.9, -0.6, 2.2, 2.4, 3.4, '#ffd24a').box(0, 1.3, 1.8, 2, 1.5, 1.3, '#d43b2f').box(0, 1.6, 2.46, 1.7, 0.6, 0.05, '#a8dcf0'); for (const s of [-1, 1]) for (const z of [-1.5, 1.7]) m.rod(s * 1, 0.5, z, 0.5, 0.5, 0.4, '#1c1c22', { rz: HALF }); m.box(0, 3.5, -0.6, 1.4, 0.8, 1, '#4a86e8', { ry: 0.3 }).box(0.3, 4.2, -0.6, 1, 0.5, 1.6, '#c98d48', { ry: -0.4 }); },
  shop: m => { m.add(starGeo(), '#ffd24a', 0, 2.6, 0, { s: [2.3, 2.3, 2.3] }); },
  party: m => { for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.95, y = 3 + (i % 2) * 0.9; m.ball(x, y, 0, 0.75, ['#ff6ab0', '#4adbe8', '#ffd24a', '#4ae86a', '#8a4ae8'][i], { s: [1, 1.2, 1] }).rod(x / 2, y / 2, 0, 0.03, 0.03, y, '#fff', { rz: -x * 0.13 }); } },
  coop: m => { m.rod(0, 1.3, 0, 0.8, 0.9, 2.6, '#e8322a').ball(0, 2.7, 0, 0.8, '#e8322a').rod(0, 3.4, 0, 0.25, 0.25, 0.5, '#ffd24a').rod(0, 1.6, 0, 0.4, 0.4, 2.4, '#ffd24a', { rz: HALF }).rod(0, 0.2, 0, 1.2, 1.2, 0.4, '#b02a22'); },
};
const SPINS = { shop: 1.2, brooks: 4, isla: 0.5, todd: 0.6, party: 0 };

// How far along somebody's house is: one step for each of their four missions that has been finished.
// 0 a boarded-up wreck, 1 cleared out and glazed, 2 painted with its sign lit, 3 a garden and a porch, 4 done.
export const STEPS = ['a wreck', 'cleaned up', 'painted', 'landscaped', 'finished'];
export const stepOf = id => LEVELS.filter(L => L.id === id && Save.best(L.key || L.id)).length;

// o: { fixed: true } draws every house finished, whatever has been earned
export function buildTown(o = {}) {
  const R = seeded(41), w = new Mold(), f = new Mold(), solids = [], plots = [], spin = [];
  w.box(0, -0.5, 0, 620, 0.9, 620, '#7cb850').box(0, -0.06, 0, 182, 0.1, 182, '#8ac85c').box(0, -0.03, 0, 36, 0.1, 36, '#9ad86a');
  for (const r of ROADS) {
    w.box(r, 0, 0, 11, 0.06, 161, '#565b6a').box(0, 0.005, r, 161, 0.06, 11, '#565b6a');
    for (let i = -78; i < 80; i += 5) if (ROADS.every(q => Math.abs(i - q) > 7)) w.box(r, 0.04, i, 0.25, 0.03, 2.4, '#ffe07a').box(i, 0.045, r, 2.4, 0.03, 0.25, '#ffe07a');
  }
  for (const x of [-50, 0, 50]) for (const z of [-50, 0, 50]) for (const s of [-1, 1]) w.box(x + s * 18.6, 0.04, z, 1.6, 0.12, 38.8, '#d8d2c2').box(x, 0.045, z + s * 18.6, 38.8, 0.12, 1.6, '#d8d2c2');
  const wake = id => (o.fixed || PLACE[id] ? 4 : Math.min(4, stepOf(id)));
  [...E1, ...E2].forEach(([x, z, dx, dz], i) => {
    const id = WHERE[i], st = wake(id), ok = st > 3, lit = st > 1, C = PLACE[id] ? PLACE[id][1] : COLORS[id], ax = dx !== 0, W = ax ? 9 : 11, D = ax ? 11 : 9, h = 4.6, face = Math.atan2(dx, dz);
    const c = lit ? C : st ? '#9a948c' : '#8a8a90', lt = lit ? '#' + new THREE.Color(C).lerp(new THREE.Color('#fff'), 0.72).getHexString() : st ? '#e2dccf' : '#a6a5a4', dk = lit ? '#' + new THREE.Color(C).multiplyScalar(0.7).getHexString() : '#6a6a70';
    w.box(x, h / 2, z, W, h, D, lt).box(x, 0.25, z, W + 0.4, 0.5, D + 0.4, '#b8ae9c').box(x, h + 0.1, z, W + 0.7, 0.5, D + 0.7, c).box(x, h + 0.4, z, W - 0.5, 0.1, D - 0.5, dk);
    const put = (u, y, ww, hh, col, dd = 0.15, rz = 0) => { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, face, rz, 'YXZ')); w.box(x + Math.cos(face) * u + dx * 4.55, y, z - Math.sin(face) * u + dz * 4.55, ww, hh, dd, col, { q }); };
    // at: a spot in front of the house, u to the side and v out from the wall; near(mold): boxes turned to face the street
    const at = (u, v) => [x + Math.cos(face) * u + dx * (4.5 + v), z - Math.sin(face) * u + dz * (4.5 + v)], bit = (m, u, y, v, ww, hh, dd, col, rx = 0, rz = 0, ry = 0) => { const [a, b] = at(u, v); m.box(a, y, b, ww, hh, dd, col, { q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, face + ry, rz, 'YXZ')) }); };
    put(0, 1.5, 1.7, 2.6, st ? '#fffaf0' : '#77736c'); put(0, 1.45, 1.3, 2.4, c, 0.24, st ? 0 : 0.09);
    for (const s of [-1, 1]) { put(s * 3.5, 1.9, 2, 1.7, st ? '#fffaf0' : '#8a867e'); put(s * 3.5, 1.9, 1.7, 1.4, st ? '#8fd0f0' : '#2a2c34', 0.22); if (!st) for (const k of [-1, 1]) put(s * 3.5, 1.9, 2.3, 0.3, '#8a6a48', 0.34, k * 0.5); else { put(s * 3.5, 1.9, 0.09, 1.4, '#fffaf0', 0.26); put(s * 3.5, 1.9, 1.7, 0.09, '#fffaf0', 0.26); } if (lit) put(s * 3.5, 2.95, 2.3, 0.35, c, 0.9); }
    const sg = G.sign(st ? SIGNS[id] : 'CONDEMNED', 7.4, 1.15, lit ? C : st ? '#fffaf0' : '#77777c', lit ? '#14101a' : st ? '#9a948c' : '#c8c8cc', 0.72); sg.position.set(x + dx * 4.66, st ? 3.85 : 3.6, z + dz * 4.66); sg.rotation.set(0, face, st ? 0 : -0.07, 'YXZ'); G.scene.add(sg);
    if (!st) { // cracks, a hole in the roof, weeds and a heap of junk
      for (const [u, y, a, l] of [[-1.7, 2.6, 0.5, 1.5], [-1.4, 2.0, -0.6, 0.9], [1.9, 1, 0.7, 1.3], [5, 2.8, -0.5, 1.2]]) if (Math.abs(u) < W / 2) put(u, y, 0.09, l, '#5a5a60', 0.16, a);
      w.box(x + 1.5, h + 0.42, z - 1, 2.6, 0.12, 2, '#2a2a30', { ry: 0.4 }).box(x + 1, h + 0.55, z - 0.7, 3, 0.12, 0.3, '#8a6a48', { ry: 0.9, rz: 0.1 }).box(x + 2, h + 0.55, z - 1.4, 2.6, 0.12, 0.3, '#7a5a3a', { ry: -0.5 });
      for (let k = 0; k < 9; k++) { const [a, b] = at((k % 2 ? 1 : -1) * (2 + k * 0.38), 0.9 + (k * 0.7) % 1.6); f.cone(a, 0.5, b, 0.22, 1 + (k % 3) * 0.35, k % 2 ? '#8a9a4a' : '#a09a52', { rz: (k % 3 - 1) * 0.3 }); }
      bit(w, 4.3, 0.4, 2.2, 1.5, 0.8, 1.1, '#77736c', 0.2, 0.2); bit(w, 4.7, 0.9, 2, 1.1, 0.5, 0.9, '#8a6a48', 0.3, -0.5); bit(w, 3.7, 0.5, 2.6, 0.5, 1.1, 0.5, '#5a6a78', 0, 0.5); const [a, b] = at(4.1, 2.2); w.add(new THREE.TorusGeometry(0.5, 0.2, 6, 14), '#2a2a30', a, 1.25, b, { rx: 1.2 });
    }
    if (st === 1) { // half-way: scaffolding, filler on the cracks, paint waiting
      for (const u of [-3.8, -1.5, 1.5, 3.8]) bit(w, u, 2.3, 1.5, 0.1, 4.6, 0.1, '#c9a24a'); for (const y of [3, 4.6]) bit(w, 0, y, 1.1, 8, 0.1, 1, '#b8894a'); bit(w, -2.6, 1.5, 1.5, 3, 0.08, 0.08, '#c9a24a', 0, 0.9); bit(w, 2.6, 1.5, 1.5, 3, 0.08, 0.08, '#c9a24a', 0, -0.9);
      for (const [u, y] of [[-1.7, 2.3], [1.9, 1], [-4, 0.8]]) put(u, y, 0.9, 0.6, '#f4f0e6', 0.17, 0.2);
      for (let k = 0; k < 3; k++) { const [a, b] = at(-1.6 + k * 0.7, 1.1); w.rod(a, 3.3, b, 0.22, 0.22, 0.45, '#c9ccd8').rod(a, 3.53, b, 0.19, 0.19, 0.04, C); }
    }
    if (st === 2) { bit(w, 4.2, 2.2, 1.1, 0.1, 4.6, 0.1, '#c9a24a', -0.28); bit(w, 4.9, 2.2, 1.1, 0.1, 4.6, 0.1, '#c9a24a', -0.28); for (let k = 0; k < 7; k++) bit(w, 4.55, 0.5 + k * 0.6, 1.57 - k * 0.17, 0.7, 0.07, 0.07, '#c9a24a'); const [a, b] = at(-4, 1.4); w.rod(a, 0.25, b, 0.28, 0.28, 0.5, '#c9ccd8').rod(a, 0.51, b, 0.24, 0.24, 0.04, C); for (let k = 0; k < 3; k++) bit(f, -2.4 + k * 0.1, 0.25 + k * 0.35, 1.5, 1.3, 0.34, 0.7, '#7a5a3a', 0, 0, k * 0.3); }
    if (st > 2) { // the garden: a picket fence, flower boxes, a lamp, and a porch roof
      for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const u = s * (2.1 + k * 0.5); if (Math.abs(u) < 5.3) { bit(w, u, 0.45, 3.1, 0.2, 0.9, 0.08, '#fffaf0'); } } for (const s of [-1, 1]) { bit(w, s * 3.6, 0.55, 3.06, 3.2, 0.1, 0.06, '#fffaf0'); put(s * 3.5, 0.95, 2.1, 0.32, '#8a5a3a', 0.7); for (let k = 0; k < 5; k++) { const [a, b] = at(s * 3.5 - 0.8 + k * 0.4, 0.3); f.add(new THREE.IcosahedronGeometry(0.2, 0), ['#ff6ab0', '#ffd24a', '#fff', C, '#ff8a5a'][k], a, 1.25, b); } const [a, b] = at(s * 1.7, 2.9); w.rod(a, 1, b, 0.06, 0.08, 2, '#2a2c36').ball(a, 2.1, b, 0.22, '#fff3b0'); bit(w, s * 1.2, 1.4, 1.4, 0.16, 2.8, 0.16, '#fffaf0'); }
      bit(w, 0, 2.95, 0.75, 3, 0.22, 1.7, c); bit(w, 0, 0.1, 1.6, 1.7, 0.1, 3, '#d8c8a8');
    }
    if (st === 3) { for (const a of [0, 1, 2]) w.box(x - 1 + a * 0.9, h + 0.9, z + (a - 1) * 0.8, 1.3, 1, 1.2, '#c98d48', { ry: a }).box(x - 1 + a * 0.9, h + 0.9, z + (a - 1) * 0.8, 1.34, 0.14, 1.24, '#e8dcc0', { ry: a }); w.rod(x + 2.6, h + 2.2, z, 0.12, 0.14, 3.8, '#ffb02a').box(x + 1, h + 4, z, 4, 0.2, 0.2, '#ffb02a').rod(x - 0.6, h + 3, z, 0.03, 0.03, 2, '#2a2c36'); }
    if (ok) { const m = new Mold(); ROOF[id](m); const t = m.mesh(matWorld); t.position.set(x, h + 0.35, z); t.rotation.y = face; G.scene.add(t); if (SPINS[id] !== undefined) spin.push({ t, v: SPINS[id], y: h + 0.35 }); for (let k = 0; k <= 12; k++) { const u = (k / 12 - 0.5) * 8.6; put(u, 4.72 - Math.abs(Math.sin(k / 12 * Math.PI * 3)) * 0.3, 0.2, 0.2, ['#ffe89a', '#ff8ac0', '#8ae8ff', '#b8ff9a'][k % 4], 0.5); } }
    for (const s of [-1, 1]) if (st) { const [bx, bz] = at(s * 4.9, 1.1); f.add(new THREE.IcosahedronGeometry(st > 2 ? 0.7 : 0.45, 1), '#5da53c', bx, st > 2 ? 0.5 : 0.35, bz); if (st > 2) f.add(new THREE.IcosahedronGeometry(0.25, 0), C, bx + 0.3, 1.1, bz + 0.2); }
    const p = { id, x, z, dx, dz, face, ok, st, C, px: x + dx * 10.3, pz: z + dz * 10.3, solid: { x, z, w: W, d: D, h: h + 0.6, y: h + 0.6 } };
    // the doorstep pad
    w.rod(p.px, 0.07, p.pz, 2.9, 2.9, 0.05, lit ? C : '#9a9a9e').rod(p.px, 0.08, p.pz, 2.4, 2.4, 0.06, '#fffaf0').rod(p.px, 0.09, p.pz, 1.9, 1.9, 0.07, lit ? C : '#9a9a9e'); for (let k = 0; k < (PLACE[id] ? 0 : st); k++) { const a = face + (k - 1.5) * 0.5; w.add(new THREE.OctahedronGeometry(0.3), '#ffd24a', p.px + Math.sin(a) * 2.9, 0.35, p.pz + Math.cos(a) * 2.9); }
    solids.push(p.solid); plots.push(p);
  });
  // the park in the middle
  w.rod(0, 0.3, 0, 3.4, 3.6, 0.6, '#c9c2b4').rod(0, 0.55, 0, 3, 3, 0.3, '#6ec6f0').rod(0, 1.3, 0, 0.5, 0.7, 2, '#c9c2b4').rod(0, 2.2, 0, 1.4, 0.5, 0.4, '#c9c2b4'); solids.push({ x: 0, z: 0, w: 5.6, d: 5.6, h: 2.4, y: 2.4 });
  for (const [x, z] of [[-12, -9], [12, -9], [-12, 9], [12, 9]]) { w.box(x, 0.95, z, 3.6, 0.16, 1.5, '#c8402f').box(x, 0.5, z + 1.2, 3.6, 0.12, 0.5, '#b8803f').box(x, 0.5, z - 1.2, 3.6, 0.12, 0.5, '#b8803f').box(x, 0.45, z, 0.3, 0.9, 1.2, '#7a5233'); solids.push({ x, z, w: 3.6, d: 2.9, h: 1, y: 1 }); }
  for (const s of [-1, 1]) w.rod(s * 6, 2.6, -11, 0.2, 0.25, 5.2, '#c98d48'); const ban = G.sign('FAMILY REUNION', 12, 1.8, '#e8322a', '#fff', 0.74); ban.position.set(0, 4.6, -11); G.scene.add(ban); w.rod(0, 0.08, -14, 2.9, 2.9, 0.06, '#e8322a').rod(0, 0.09, -14, 2.3, 2.3, 0.07, '#ffd24a');
  for (const s of [-1, 1]) w.rod(s * 6, 2.6, 11, 0.5, 0.6, 5.2, '#e0c8a0').ball(s * 6, 5.5, 11, 0.7, '#c8402f'); const col = G.sign('THE COLISEUM', 12, 1.8, '#c8402f', '#ffd24a', 0.74); col.position.set(0, 4.6, 11); G.scene.add(col); w.rod(0, 0.08, 14, 2.9, 2.9, 0.06, '#c8402f').rod(0, 0.09, 14, 2.3, 2.3, 0.07, '#ffd24a');
  const tree = (x, z, k) => { w.rod(x, 1.2 * k, z, 0.25 * k, 0.36 * k, 2.4 * k, '#7a5233'); for (let i = 0; i < 4; i++) f.add(new THREE.IcosahedronGeometry(1.5 * k, 1), ['#5da53c', '#6fb548', '#4c9436', '#86c254'][i], x + Math.cos(i * 1.7) * 0.8 * k, (2.9 + i * 0.5) * k, z + Math.sin(i * 1.7) * 0.8 * k); solids.push({ x, z, w: 0.7 * k, d: 0.7 * k, h: 9, y: 9 }); };
  for (const s of [-1, 1]) for (const q of [-1, 1]) { tree(s * 16, q * 16, 1); tree(s * 63, q * 63, 1.5); tree(s * 50, q * 51, 1.1); tree(s * 62, q * 9, 1.3); tree(s * 9, q * 62, 1.3); }
  for (let i = 0; i < 54; i++) { const a = i / 54 * TAU, r = 126 + R() * 24; tree(Math.cos(a) * r, Math.sin(a) * r, 1.8 + R() * 1.4); }
  // humps on the outer road
  const humps = [[75, 0, 0], [-75, 0, 0], [0, 75, 1], [0, -75, 1]], HL = 7, HH = 2.7;
  for (const [x, z, k] of humps) { const q = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-HL, 0), new THREE.Vector2(HL, 0), new THREE.Vector2(0, HH)]), { depth: 9, bevelEnabled: false }).translate(0, 0, -4.5); w.add(q, '#e8a030', x, 0, z, { ry: k ? 0 : HALF }); for (const s of [-3, 0, 3]) w.box(x + (k ? 0 : s), HH * 0.55, z + (k ? s : 0), k ? HL * 1.05 : 0.7, 0.08, k ? 0.7 : HL * 1.05, '#fff', k ? { rz: -Math.atan(HH / HL) } : { rx: Math.atan(HH / HL) }); }
  const ground = (x, z) => { for (const [hx, hz, k] of humps) { const u = k ? x - hx : z - hz, v = k ? z - hz : x - hx; if (Math.abs(u) < HL && Math.abs(v) < 4.5) return (1 - Math.abs(u) / HL) * HH; } return 0; };
  G.add(w, matWorld); G.add(f, matFacet);
  const keep = (b, r) => { pushOut(b, r, solids); for (const a of ['x', 'z']) { if (b[a] > EDGE - r) { b[a] = EDGE - r; if (b.bump) b.bump(a === 'x' ? -1 : 0, a === 'z' ? -1 : 0); } if (b[a] < r - EDGE) { b[a] = r - EDGE; if (b.bump) b.bump(a === 'x' ? 1 : 0, a === 'z' ? 1 : 0); } } };
  // a hydrant on every stretch of the inner ring
  const hydrants = [[17, 32.5], [-17, 32.5], [17, -32.5], [-17, -32.5], [32.5, 24], [-32.5, 24], [32.5, -24], [-32.5, -24]].map(([x, z]) => ({ x: Math.sign(x) * Math.abs(x), z }));
  return { solids, plots, ground, keep, hydrants, animate(dt, t) { for (const s of spin) { s.t.rotation.y += dt * s.v; if (!s.v) s.t.position.y = s.y + Math.sin(t * 2) * 0.3; } if (Math.random() < 0.6) G.burst(0, 2.6, 0, 1, ['#9fe0ff', '#fff'], 3.2, 0.16, 9); } };
}

/* ------------------------------ driving around ------------------------------ */

const STARS = [[75, 5.4, 0], [-75, 5.4, 0], [0, 5.4, 75], [0, 5.4, -75], [84, 1.2, 84], [-84, 1.2, 84], [84, 1.2, -84], [-84, 1.2, -84], [50, 1.2, 50.1], [-50, 1.2, 57], [50, 1.2, -57], [-50, 1.2, -57], [0, 1.2, 50], [0, 1.2, -50], [50, 1.2, 0], [-50, 1.2, 0], [15, 1.2, 0], [-15, 1.2, 0], [0, 1.2, 9], [66, 1.2, 25], [-66, 1.2, -25], [25, 1.2, -66], [-25, 1.2, 66], [84, 1.2, 30]].map(([x, y, z]) => (x === 50 && z === 50.1 ? [57, y, 51] : [x, y, z]));
let spot = null;
export const townSpot = () => spot;

export function openTown(id) { openLevel({ ...TOWN, from: id, ...townPlan() }); }
const TOWN = {
  id: 'jacob', town: true, plaza: true, title: 'Horschville', kind: '', music: 'suburb-day', line: '', goal: '', tip: '', keysTip: '',
  controls: { stick: true, look: true, a: 'Jet', b: 'Hop out', c: 'Honk', keys: { a: ['Space'], b: ['KeyE', 'Enter', 'KeyJ'], c: ['KeyH', 'KeyK'] } },
  close() { resume(); },
  build() {
    G.sky({ top: '#3f8fd0', hor: '#ffe9c0', fog: [80, 250], clouds: 55, shadow: 34 });
    const town = buildTown(), { plots, solids } = town, who = Save.who, from = plots.find(p => p.id === this.from) || ({ reunion: { px: 0, pz: -14, face: 0, dx: 0, dz: 0 }, coliseum: { px: 0, pz: 14, face: 0, dx: 0, dz: 0 } }[this.from] || null);
    const stars = LEVELS.reduce((n, L) => n + Save.best(L.key || L.id), 0), open = stars >= REUNION_STARS;
    const pads = [...plots, { id: 'reunion', px: 0, pz: -14 }, { id: 'coliseum', px: 0, pz: 14 }];
    const nth = Team.on ? [...Team.mates.keys()].filter(k => k < Team.me).length * 3.6 : 0, T = new Truck((from ? from.px : 0) + nth, from ? from.pz : 25, from ? from.face + HALF : HALF), W = new Walker(who, { floor: 0, speed: 8, jump: 10.5, dist: 7, pitch: 0.34, solids });
    T.seat(W.p, true); let foot = false, near = null, air = 0, tip = 9;
    // everyone at home: cheering once their house is finished, moping while it is a wreck
    const folk = plots.filter(p => !PLACE[p.id] && p.id !== who).map(p => {
      const q = new Person(p.id, Save.look(p.id)); q.pose(9, 0, { speed: 0, spikeT: -1, set: p.st > 2 ? { al: -2.6, alz: 0.4, fl: -0.4, ar: -0.2, arz: -0.5 } : p.st ? { al: -0.3, fl: -0.5, ar: -0.3, fr: -0.5 } : { ar: -0.1, al: -0.1, hx: 0.5, tx: 0.25, arz: -0.05, alz: 0.05 } });
      const m = bake(q); m.position.set(p.x + p.dx * 6 + p.dz * 2.6, 0.06, p.z + p.dz * 6 + p.dx * 2.6); m.rotation.y = p.face; G.scene.add(m); return { m, p, ph: rand(0, 6), said: 0 };
    });
    const coop = plots.find(p => p.id === 'samantha'), hens = coop.ok ? G.inst(new Mold().ball(0, 0.35, 0, 0.32, '#fffaf0', { s: [0.9, 0.95, 1.2] }).ball(0, 0.72, 0.28, 0.18, '#fffaf0').cone(0, 0.7, 0.5, 0.07, 0.18, '#ff9a2a', { rx: HALF }).ball(0, 0.92, 0.26, 0.08, '#e8322a'), 16) : null, flock = Array.from({ length: 16 }, () => ({ x: coop.px + rand(-9, 9), z: coop.pz + rand(-9, 9), a: rand(0, 6), t: rand(0, 2), up: 0, vy: 0 }));
    const gold = G.inst(starGeo(), STARS.length, { mat: new THREE.MeshLambertMaterial({ color: '#ffd24a', emissive: '#a86a00' }) });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 16, 20, 1, true).translate(0, 8, 0), new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })); beam.visible = false; G.scene.add(beam);
    if (!open) { const lock = G.sign(`${stars} of ${REUNION_STARS}\nSTARS`, 5, 2.2, '#3a3a44', '#ffd24a', 0.7); lock.position.set(0, 2, -14); G.scene.add(lock); }
    const map = $('map'), mg = map.getContext('2d'), S = map.width / (EDGE * 2), px = v => (v + EDGE) * S;
    const drawMap = () => {
      mg.fillStyle = '#6aa848'; mg.fillRect(0, 0, map.width, map.height); mg.fillStyle = '#565b6a'; for (const r of ROADS) { mg.fillRect(px(r) - 4, 0, 8, map.height); mg.fillRect(0, px(r) - 4, map.width, 8); }
      for (const p of plots) { mg.fillStyle = '#77777c'; mg.fillRect(px(p.x) - 7, px(p.z) - 7, 14, 14); mg.fillStyle = p.C; mg.fillRect(px(p.x) - 7, px(p.z) + 7 - p.st * 3.5, 14, p.st * 3.5); } mg.fillStyle = open ? '#e8322a' : '#55555a'; mg.beginPath(); mg.arc(px(0), px(-14), 6, 0, TAU); mg.fill(); mg.fillStyle = '#ffd24a'; mg.beginPath(); mg.arc(px(0), px(14), 6, 0, TAU); mg.fill(); for (const m of Team.mates.values()) if (m.a && m.a[0] >= 0) { mg.fillStyle = COLORS[m.who]; mg.strokeStyle = '#fff'; mg.lineWidth = 3; mg.beginPath(); mg.arc(px(m.pos.x), px(m.pos.z), 7, 0, TAU); mg.fill(); mg.stroke(); }
      const b = foot ? W : T; mg.save(); mg.translate(px(b.x), px(b.z)); mg.rotate(-b.yaw); mg.fillStyle = '#fff'; mg.strokeStyle = '#14101a'; mg.lineWidth = 2.5; mg.beginPath(); mg.moveTo(0, 11); mg.lineTo(8, -8); mg.lineTo(-8, -8); mg.closePath(); mg.fill(); mg.stroke(); mg.restore();
    };
    const keepFoot = () => { const b = W; for (const a of ['x', 'z']) b[a] = clamp(b[a], 0.5 - EDGE, EDGE - 0.5); for (const s of [-1.3, 1.3]) { const tx = T.x + Math.sin(T.yaw) * s, tz = T.z + Math.cos(T.yaw) * s, dx = b.x - tx, dz = b.z - tz, d = Math.hypot(dx, dz) || 1; if (d < 1.9 && b.y < 2.5) { b.x = tx + dx / d * 1.9; b.z = tz + dz / d * 1.9; } } };
    function enter(p) {
      spot = p.id; Sfx.door(); T.vx = T.vz = 0;
      if (p.id === 'shop') return openShop(who, () => openTown('shop'));
      if (Team.on && !Team.host) { spot = null; ask(p.id === 'coop' ? 'the fire station' : p.id === 'reunion' ? 'the reunion' : p.id === 'coliseum' ? 'the Coliseum' : p.id === 'party' ? 'Party Night' : `${nameOf(p.id)}'s place`); return; }
      if (p.id === 'party' && Team.on) { G.banner('One phone only'); return; }
      if (p.id === 'party') { endRoom(); return openParty(() => openTown('party')); }
      if (p.id === 'coop') return Team.on ? leave() : openStation(() => openTown('coop'));
      if (p.id === 'reunion') { if (!open) { Sfx.denied(); G.banner(`${REUNION_STARS - stars} more stars`); return; } if (Team.on) return play(REUNION); setHome(() => openTown('reunion')); return solo(REUNION); }
      if (p.id === 'coliseum') { if (Team.on) return play(COLISEUM); setHome(() => openTown('coliseum')); return solo(COLISEUM); }
      openDoor(p.id);
    }
    map.classList.remove('off'); drawMap();
    const fixed = plots.filter(p => p.ok && !PLACE[p.id]).length, built = plots.reduce((n, p) => n + (PLACE[p.id] ? 0 : p.st), 0), grew = from && from.st && built > (Save.townSeen === undefined ? built : Save.townSeen);
    return {
      state: { T, W, plots, enter, get foot() { return foot; } },
      start() { G.banner(!grew ? 'Horschville' : from.ok ? `${nameOf(from.id)}'s house is finished!` : `${nameOf(from.id)}'s house is ${STEPS[from.st]}! ${from.st} of 4`); if (grew) { Sfx.victory(); for (let i = 0; i < (from.ok ? 7 : 3); i++) G.later(i * 0.3, () => G.burst(from.px + rand(-4, 4), 6, from.pz + rand(-4, 4), 30, ['#ffd24a', '#ff6ab0', '#4adbe8', '#fff'], 9, 0.25)); } Save.townSeen = built; },
      update(dt, t) {
        const I = G.in, b = foot ? W : T;
        near = pads.find(p => Math.hypot(b.x - p.px, b.z - p.pz) < 4.2) || null;
        const slow = foot || Math.abs(T.sp) < 14, ride = foot && Math.hypot(W.x - T.x, W.z - T.z) < 4.6;
        if (I.bHit) {
          if (near && slow) { enter(near); return; }
          if (ride) { foot = false; T.seat(W.p, true); T.kx = undefined; Sfx.stomp(); }
          else if (!foot && slow) { foot = true; T.seat(W.p, false); T.vx = T.vz = T.sp = 0; W.place(T.x + Math.cos(T.yaw) * 2.7, T.y, T.z - Math.sin(T.yaw) * 2.7, T.yaw); Sfx.jump(); }
          else Sfx.denied();
        }
        if (I.cHit) { Sfx.coin(); G.pop(foot ? 'Hey y\'all!' : 'HONK HONK', b.x, b.y + (foot ? 2.5 : 4.5), b.z, 34, '#ffd24a'); let near = null, nd = 16; for (const q of folk) { const d = Math.hypot(q.m.position.x - b.x, q.m.position.z - b.z); if (d < 16) q.hop = 0.5; if (d < nd) { nd = d; near = q; } } if (near && !Voices.busy) Voices.react(near.p.id, near.p.ok ? 'win' : 'pick'); }
        if (foot) { W.update(dt); keepFoot(); W.p.root.position.set(W.x, W.y, W.z); T.pose(dt); G.zoom = damp(G.zoom, 1, 5, dt); }
        else { const fly = T.y > town.ground(T.x, T.z) + 0.4; T.drive(dt, I.x, I.y, I.a, { ground: town.ground, keep: town.keep }); I.lookX = I.lookY = 0; if (fly) air += dt; else { if (air > 0.55) { G.pop(air > 1 ? 'HUGE AIR!' : 'Nice air!', T.x, 5, T.z, 36, '#ffd24a'); } air = 0; } T.camera(dt, { solids }); }
        G.label('a', foot ? 'Jump' : 'Jet'); G.label('b', near && slow ? 'Enter' : ride ? 'Drive' : foot ? '' : 'Hop out'); G.label('c', foot ? 'Wave' : 'Honk'); G.dim('a', !foot && T.pressure < 2);
        beam.visible = !!near; if (near) beam.position.set(near.px, 0, near.pz);
        town.animate(dt, t); if ((tip -= dt) < 0 || near) tip = 0;
        $('tip').textContent = near ? (near.id === 'reunion' ? 'The family reunion' : near.id === 'coliseum' ? `The Coliseum${Save.wave ? `: best wave ${Save.wave}` : ''}` : PLACE[near.id] ? PLACE[near.id][0] : `${nameOf(near.id)}'s place`) : tip > 0 ? 'Drive onto a ring by any house, then tap Enter' : '';
        for (const q of folk) { const d = Math.hypot(q.m.position.x - b.x, q.m.position.z - b.z); q.m.visible = d < 75; q.hop = Math.max(0, (q.hop || 0) - dt); q.m.position.y = 0.06 + (q.p.ok ? Math.abs(Math.sin(t * 4 + q.ph)) * 0.16 : 0) + Math.sin(q.hop / 0.5 * Math.PI) * 1.1; q.m.rotation.z = q.p.ok ? Math.sin(t * 4 + q.ph) * 0.06 : 0; if (d < 9 && (q.said -= dt) <= 0) { q.said = 14; G.pop(q.p.ok ? pickLine(q.p.id) : ['Please fix my house!', 'It has windows again!', 'Look at that paint!', 'One more and it is done!'][q.p.st], q.m.position.x, 3, q.m.position.z, 24, q.p.st ? '#fff' : '#ffb0a0', 2, 0.3); } }
        if (hens) flock.forEach((h, i) => { h.t -= dt; const d = Math.hypot(h.x - b.x, h.z - b.z); if (d < 4) { h.a = Math.atan2(h.x - b.x, h.z - b.z); h.t = 0.8; if (!h.up) { h.vy = 6; if (i % 4 === 0) Sfx.step(); } } const run = d < 6 ? 7 : h.t > 0 ? 1.6 : 0; if (h.t < -1.4) { h.t = rand(0.5, 1.6); h.a = Math.hypot(h.x - coop.px, h.z - coop.pz) > 13 ? Math.atan2(coop.px - h.x, coop.pz - h.z) : rand(0, TAU); } h.vy -= 18 * dt; h.up = Math.max(0, h.up + h.vy * dt); h.x += Math.sin(h.a) * run * dt; h.z += Math.cos(h.a) * run * dt; hens.set(i, h.x, h.up, h.z, run ? Math.sin(t * 20 + i) * 0.15 : h.t < -0.6 ? 0.5 : 0, h.a, 0); });
        const snow = plots.find(p => p.id === 'addi'); if (snow.ok && Math.random() < 0.5) G.burst(snow.x + rand(-7, 7), 12, snow.z + rand(-7, 7), 1, ['#fff', '#dff6ff'], 1, 0.16, 5);
        STARS.forEach((s, i) => { if (Save.found(i)) { if (!s.hid) { s.hid = true; gold.hide(i); } return; } s.hid = false; gold.set(i, s[0], s[1] + Math.sin(t * 2 + i) * 0.2, s[2], 0, t * 2 + i, 0, 0.8); if (Math.hypot(b.x - s[0], b.z - s[2]) < (foot ? 1.4 : 2.8) && Math.abs(b.y + 1 - s[1]) < 2.8) { Save.find(i); Sfx.buy(); G.pop('+1 star', s[0], s[1] + 1.5, s[2], 38, '#ffd24a', 1.3); G.burst(s[0], s[1], s[2], 20, ['#ffd24a', '#fff'], 6, 0.2); } });
        G.stat(`${Save.bank} stars\n${fixed} of 17 houses`); drawMap();
        if (Team.on) inTown(dt, t, foot ? [0, W.x, W.y, W.z, W.yaw, Math.hypot(W.vx, W.vz), !W.on, 0] : [1, T.x, T.y, T.z, T.yaw, T.sp, T.steer, T.jet]);
      },
      idle(dt, t) { town.animate(dt, t); },
    };
  },
};
const LINES = { todd: 'Who wants a donut?', sonya: 'Read a book!', jordan: 'Smile!', jerod: 'Printing now...', jacob: 'Call HM Plumbing!', samantha: 'Have you seen a chicken?', cassandra: 'Order up!', erika: 'It is occupied.', levi: 'FULL SEND!', ronathon: 'No minivans!', tim: 'Stop, drop and roll!', myah: 'It is all folded!', isla: 'Goo!', hayes: 'I AM A ROBOT', addi: 'Brrr-eautiful!', brooks: 'WHEEE!', dayne: 'I live in Kansas City now' };
const pickLine = id => LINES[id];

/* ------------------------------ the front door ------------------------------ */

const starHtml = n => [1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('');
function openDoor(id) {
  $('doorName').textContent = nameOf(id); { const n = Math.min(4, stepOf(id)); $('doorStep').textContent = n > 3 ? 'The house is finished' : `The house is ${STEPS[n]}. Missions done: ${n} of 4`; } drawFace($('doorFace'), id, 'smug', 1);
  $('doorRows').replaceChildren(...LEVELS.filter(L => L.id === id).map(L => { const b = document.createElement('button'), t = document.createElement('span'), k = document.createElement('small'), s = document.createElement('div'); b.className = 'pick'; t.textContent = L.title; k.textContent = L.kind; t.append(k); s.className = 'stars'; s.innerHTML = starHtml(Save.best(L.key || L.id)); b.append(t, s); b.addEventListener('click', () => { if (Team.on) { play(L); return; } if (L.page) { location.href = L.page; return; } setHome(() => openTown(id)); solo(L); }); return b; }));
  $('doorPlay').classList.toggle('off', Save.who === id); $('doorPlay').onclick = () => { Save.who = id; swap(id); openTown(id); };
  $('doorUp').onclick = () => openShop(id, () => openTown(id)); openSheet('door');
}
$('doorBack').addEventListener('click', resume);
