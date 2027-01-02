// Keeps another phone's copy of a scene the same as the host's. Both build the same level from the same random
// seed, so objects are known by their order; after that the host only sends what moved, appeared or went away.
import * as THREE from 'three';
import { matWorld, matFacet, matToon, matInk } from './art.js';
import { matPlain } from './engine.js';

const NAMED = { world: matWorld, facet: matFacet, toon: matToon, ink: matInk, plain: matPlain };
const nameOf = m => Object.keys(NAMED).find(k => NAMED[k] === m);
// anything marked userData.local (sky, sparks, other players) looks after itself
const walk = (o, fn) => { for (const c of o.children) if (!c.userData.local) { fn(c, o); walk(c, fn); } };
const POS = 1, ROT = 2, SIZE = 4, SEEN = 8, HOME = 16, WHOLE = 32, GONE = 64, LIT = 128;

// what every copy has to agree on before anything is sent
function census(scene) {
  const nodes = [], mats = []; let h = 7;
  walk(scene, o => { nodes.push(o); h = (h * 31 + o.type.length + (o.geometry && o.geometry.attributes.position ? o.geometry.attributes.position.count : 0) + (o.count || 0)) % 1000000007; if (o.material && !Array.isArray(o.material) && !nameOf(o.material) && !mats.includes(o.material)) mats.push(o.material); });
  return { nodes, mats, sign: nodes.length * 1000 + h % 1000 };
}

// small messages can arrive as a view into a bigger buffer
const buf = a => (ArrayBuffer.isView(a) ? a.buffer.slice(a.byteOffset, a.byteOffset + a.byteLength) : a);

class Pen {
  constructor() { this.b = new ArrayBuffer(65536); this.v = new DataView(this.b); this.n = 0; }
  room(k) { if (this.n + k > this.b.byteLength) { const b = new ArrayBuffer(Math.max(this.b.byteLength * 2, this.n + k)); new Uint8Array(b).set(new Uint8Array(this.b)); this.b = b; this.v = new DataView(b); } }
  u8(x) { this.room(1); this.v.setUint8(this.n, x); this.n++; }
  u16(x) { this.room(2); this.v.setUint16(this.n, x); this.n += 2; }
  i16(x) { this.room(2); this.v.setInt16(this.n, x); this.n += 2; }
  f32(x) { this.room(4); this.v.setFloat32(this.n, x); this.n += 4; }
  hex(c) { this.u8(c >> 16 & 255); this.u8(c >> 8 & 255); this.u8(c & 255); }
  hold() { const at = this.n; this.u16(0); return n => this.v.setUint16(at, n); }
  done() { return this.b.slice(0, this.n); }
}
class Eye {
  constructor(b) { this.v = new DataView(buf(b)); this.n = 0; }
  u8() { return this.v.getUint8(this.n++); }
  u16() { this.n += 2; return this.v.getUint16(this.n - 2); }
  i16() { this.n += 2; return this.v.getInt16(this.n - 2); }
  f32() { this.n += 4; return this.v.getFloat32(this.n - 4); }
  hex() { return this.u8() << 16 | this.u8() << 8 | this.u8(); }
}


const look = m => ({ c: m.color ? m.color.getHex() : 0, e: m.emissive ? m.emissive.getHex() : 0, o: m.opacity });

/* ------------------------------ host ------------------------------ */

export class Sender {
  constructor(scene) {
    this.scene = scene; this.recs = new Map(); this.frame = 0; this.geo = new Map(); this.mat = new Map(); this.gone = []; this.fresh = []; this.shapes = []; this.next = 0;
    const C = census(scene); this.sign = C.sign;
    for (const o of C.nodes) { const r = this.note(o); if (o.geometry && !this.geo.has(o.geometry)) this.geo.set(o.geometry, 'n' + r.id); }
    this.mats = C.mats.map((m, i) => { this.mat.set(m, 'm' + i); return { m, i, ...look(m) }; });
  }
  note(o) {
    const r = { o, id: this.next++, at: new Float32Array(10), parent: o.parent, vis: o.visible, live: true, all: false };
    this.read(o, r.at); if (!o.matrixAutoUpdate) r.whole = o.matrix.elements.slice();
    if (o.isInstancedMesh) { r.im = o.instanceMatrix.array.slice(); r.iv = o.instanceMatrix.version; if (o.instanceColor) { r.ic = o.instanceColor.array.slice(); r.cv = o.instanceColor.version; } }
    if (o.isLight) { r.li = o.intensity; r.lc = o.color.getHex(); }
    this.recs.set(o, r); return r;
  }
  read(o, a) { const p = o.position, q = o.quaternion, s = o.scale; a[0] = p.x; a[1] = p.y; a[2] = p.z; a[3] = q.x; a[4] = q.y; a[5] = q.z; a[6] = q.w; a[7] = s.x; a[8] = s.y; a[9] = s.z; }
  // somebody joined halfway: tell them everything
  resync() { for (const r of this.recs.values()) { r.all = true; if (!r.live) r.tell = true; } for (const m of this.mats) m.all = true; this.fresh = [...this.recs.values()].filter(r => r.def && r.live).map(r => r.def); this.shapes = [...this.geo.values()].filter(g => g.id); }
  shape(g) {
    let k = this.geo.get(g); if (k) return k.id || k;
    const a = g.attributes, d = { id: 'g' + this.geo.size, p: buf(new Float32Array(a.position.array)) };
    if (a.normal) d.n = buf(Int8Array.from(a.normal.array, x => x * 127)); if (a.color) d.c = buf(Uint8Array.from(a.color.array, x => Math.min(255, x * 255))); if (a.uv) d.u = buf(new Float32Array(a.uv.array)); if (g.index) d.i = buf(new Uint32Array(g.index.array));
    this.geo.set(g, d); this.shapes.push(d); return d.id;
  }
  paint(m) {
    if (!m) return null; const k = nameOf(m) || this.mat.get(m); if (k) return k;
    const d = { t: m.type, ...look(m), tr: m.transparent, s: m.side, dw: m.depthWrite, dt: m.depthTest, v: m.vertexColors, f: !!m.flatShading, fog: m.fog, ei: m.emissiveIntensity };
    if (m.map && m.map.image && m.map.image.toDataURL) d.map = m.map.image.toDataURL('image/jpeg', 0.7); return d;
  }
  meet(o) {
    const r = this.note(o), t = o.isInstancedMesh ? 'I' : o.isMesh ? 'M' : 'G';
    r.def = { id: r.id, t, h: o.parent === this.scene ? -1 : this.recs.get(o.parent).id, a: Array.from(r.at), v: o.visible, ro: o.renderOrder, cs: o.castShadow, rs: o.receiveShadow };
    if (t !== 'G') { r.def.g = this.shape(o.geometry); r.def.m = this.paint(o.material); if (t === 'I') { r.def.n = o.count; r.all = true; } if (o.material && !nameOf(o.material) && !this.mat.has(o.material) && o.material.transparent) r.fade = o.material; }
    this.fresh.push(r.def); return r;
  }
  // everything that changed since last time
  take() {
    const P = new Pen(), f = ++this.frame, now = new Float32Array(10), I = [], K = [];
    const end = P.hold(); let n = 0; const back = [];
    walk(this.scene, o => {
      let r = this.recs.get(o); if (!r) r = this.meet(o); r.f = f; let w = 0;
      if (!r.live) { r.live = true; r.all = true; if (r.def) back.push(r.def); }
      const a = r.at; this.read(o, now); const all = r.all; r.all = false;
      if (!o.matrixAutoUpdate) { const e = o.matrix.elements; if (all || !r.whole || e.some((v, i) => Math.abs(v - r.whole[i]) > 1e-3)) { r.whole = e.slice(); w |= WHOLE; } }
      else {
        if (all || Math.abs(now[0] - a[0]) + Math.abs(now[1] - a[1]) + Math.abs(now[2] - a[2]) > 2e-3) w |= POS;
        if (all || Math.abs(now[3] - a[3]) + Math.abs(now[4] - a[4]) + Math.abs(now[5] - a[5]) + Math.abs(now[6] - a[6]) > 3e-3) w |= ROT;
        if (all || Math.abs(now[7] - a[7]) + Math.abs(now[8] - a[8]) + Math.abs(now[9] - a[9]) > 3e-3) w |= SIZE;
      }
      if (all || o.visible !== r.vis) { r.vis = o.visible; w |= SEEN; }
      if (all || o.parent !== r.parent) { r.parent = o.parent; w |= HOME; }
      if (o.isLight && (all || Math.abs(o.intensity - r.li) > 0.05 || o.color.getHex() !== r.lc)) { r.li = o.intensity; r.lc = o.color.getHex(); w |= LIT; } else if (r.fade && Math.abs(r.fade.opacity - (r.fo === undefined ? -9 : r.fo)) > 0.02) { r.fo = r.fade.opacity; w |= LIT; }
      if (w) {
        n++; P.u16(r.id); P.u8(w);
        if (w & POS) for (let i = 0; i < 3; i++) P.f32(a[i] = now[i]); if (w & ROT) for (let i = 3; i < 7; i++) { a[i] = now[i]; P.i16(Math.round(now[i] * 32767)); } if (w & SIZE) for (let i = 7; i < 10; i++) P.f32(a[i] = now[i]);
        if (w & SEEN) P.u8(o.visible ? 1 : 0); if (w & HOME) P.u16(o.parent === this.scene ? 65535 : this.recs.get(o.parent).id); if (w & WHOLE) for (const v of r.whole) P.f32(v);
        if (w & LIT) { P.f32(o.isLight ? r.li : r.fo); P.hex(o.isLight ? r.lc : 0); }
      }
      if (o.isInstancedMesh && (all || o.instanceMatrix.version !== r.iv)) { r.iv = o.instanceMatrix.version; I.push([r, all]); }
      if (o.isInstancedMesh && o.instanceColor && (all || o.instanceColor.version !== r.cv)) { r.cv = o.instanceColor.version; K.push([r, all]); }
    });
    for (const r of this.recs.values()) if ((r.live || r.tell) && r.f !== f) { r.tell = false; r.live = false; n++; P.u16(r.id); P.u8(GONE); if (r.def) this.recs.delete(r.o); }
    end(n); P.u16(I.length);
    for (const [r, all] of I) {
      const e = r.o.instanceMatrix.array, l = r.im; P.u16(r.id); const fin = P.hold(); let k = 0;
      for (let i = 0; i < r.o.count; i++) {
        const j = i * 16; let d = 0; for (let q = 0; q < 15; q++) d += Math.abs(e[j + q] - l[j + q]); if (d < 4e-3 && !all) continue; k++; let big = 0.01;
        for (let q = 0; q < 16; q++) { l[j + q] = e[j + q]; if (q < 11) big = Math.max(big, Math.abs(e[j + q])); } P.u16(i); P.f32(e[j + 12]); P.f32(e[j + 13]); P.f32(e[j + 14]); P.f32(big); for (const q of [0, 1, 2, 4, 5, 6, 8, 9, 10]) P.i16(Math.round(e[j + q] / big * 32767));
      } fin(k);
    }
    P.u16(K.length);
    for (const [r, all] of K) { const e = r.o.instanceColor.array; if (!r.ic || r.ic.length !== e.length) r.ic = new Float32Array(e.length).fill(-1); P.u16(r.id); const fin = P.hold(); let k = 0; for (let i = 0; i < r.o.count; i++) { const j = i * 3; if (!all && Math.abs(e[j] - r.ic[j]) + Math.abs(e[j + 1] - r.ic[j + 1]) + Math.abs(e[j + 2] - r.ic[j + 2]) < 0.01) continue; k++; P.u16(i); for (let q = 0; q < 3; q++) { r.ic[j + q] = e[j + q]; P.u8(Math.min(255, e[j + q] * 255)); } } fin(k); }
    const fin = P.hold(); let k = 0; for (const q of this.mats) { const c = look(q.m); if (!q.all && c.c === q.c && c.e === q.e && Math.abs(c.o - q.o) < 0.02) continue; Object.assign(q, c, { all: false }); k++; P.u16(q.i); P.hex(c.c); P.hex(c.e); P.f32(c.o); } fin(k);
    const out = { b: P.done() }; if (this.fresh.length) out.d = this.fresh.splice(0); if (back.length) out.d = [...(out.d || []), ...back]; if (this.shapes.length) out.g = this.shapes.splice(0); return out;
  }
}

/* ------------------------------ everyone else ------------------------------ */

const KIND = { MeshLambertMaterial: THREE.MeshLambertMaterial, MeshBasicMaterial: THREE.MeshBasicMaterial, MeshToonMaterial: THREE.MeshToonMaterial };
export class Receiver {
  constructor(scene) { this.scene = scene; const C = census(scene); this.sign = C.sign; this.mats = C.mats; this.recs = new Map(C.nodes.map((o, i) => [i, { o }])); this.geo = new Map(); this.moving = new Set(); this.swarm = new Set(); }
  put(m) {
    for (const d of m.g || []) if (!this.geo.has(d.id)) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf(d.p)), 3)); if (d.n) g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf(d.n)), 3, true)); if (d.c) g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(buf(d.c)), 3, true)); if (d.u) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(buf(d.u)), 2)); if (d.i) g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf(d.i)), 1)); this.geo.set(d.id, g); }
    for (const d of m.d || []) this.add(d);
    this.apply(new Eye(m.b));
  }
  paint(d) {
    if (typeof d === 'string') return NAMED[d] || this.mats[+d.slice(1)]; if (!d) return undefined;
    const o = { color: d.c, opacity: d.o, transparent: d.tr, side: d.s, depthWrite: d.dw, depthTest: d.dt, vertexColors: d.v, fog: d.fog }; if (d.t !== 'MeshBasicMaterial') { o.emissive = d.e; o.emissiveIntensity = d.ei; o.flatShading = d.f; }
    const q = new (KIND[d.t] || THREE.MeshLambertMaterial)(o); if (d.map) { q.map = new THREE.TextureLoader().load(d.map); q.map.colorSpace = THREE.SRGBColorSpace; } return q;
  }
  add(d) {
    if (this.recs.has(d.id)) return; const g = d.g && (d.g[0] === 'n' ? this.recs.get(+d.g.slice(1)).o.geometry : this.geo.get(d.g));
    const o = d.t === 'G' ? new THREE.Group() : d.t === 'I' ? new THREE.InstancedMesh(g, this.paint(d.m), d.n) : new THREE.Mesh(g, this.paint(d.m)); if (d.t === 'I') o.frustumCulled = false;
    o.position.fromArray(d.a); o.quaternion.fromArray(d.a, 3); o.scale.fromArray(d.a, 7); o.visible = d.v; o.renderOrder = d.ro; o.castShadow = d.cs; o.receiveShadow = d.rs; const h = d.h < 0 ? this.scene : (this.recs.get(d.h) || {}).o; if (!h) return; h.add(o); this.recs.set(d.id, { o, made: true });
  }
  apply(E) {
    for (let n = E.u16(); n > 0; n--) {
      const id = E.u16(), w = E.u8(), r = this.recs.get(id) || { o: new THREE.Group() }, o = r.o;
      if (w & GONE) { o.removeFromParent(); this.moving.delete(r); if (r.made) this.recs.delete(id); continue; }
      if (w & (POS | ROT | SIZE)) { if (!r.t) { r.t = { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }; } this.moving.add(r); }
      if (w & POS) { r.t.p.set(E.f32(), E.f32(), E.f32()); if (r.t.p.distanceToSquared(o.position) > 36 || !o.visible || !o.parent) o.position.copy(r.t.p); }
      if (w & ROT) { r.t.q.set(E.i16(), E.i16(), E.i16(), E.i16()).normalize(); } if (w & SIZE) r.t.s.set(E.f32(), E.f32(), E.f32());
      if (w & SEEN) { const v = !!E.u8(); if (v && !o.visible && r.t) { o.position.copy(r.t.p); o.quaternion.copy(r.t.q); o.scale.copy(r.t.s); } o.visible = v; }
      if (w & HOME) { const h = E.u16(), p = h === 65535 ? this.scene : (this.recs.get(h) || {}).o; if (p && o.parent !== p) { p.add(o); if (r.t) { o.position.copy(r.t.p); o.quaternion.copy(r.t.q); o.scale.copy(r.t.s); } } }
      if (w & WHOLE) { const e = []; for (let i = 0; i < 16; i++) e.push(E.f32()); r.w = e; this.moving.add(r); }
      if (w & LIT) { const v = E.f32(), c = E.hex(); if (o.isLight) { o.intensity = v; o.color.setHex(c); } else if (o.material) o.material.opacity = v; }
    }
    for (let n = E.u16(); n > 0; n--) {
      const r = this.recs.get(E.u16()) || { o: { instanceMatrix: { array: [] } } }, now = r.o.instanceMatrix.array; if (!r.im) { r.im = Float32Array.from(now); r.go = new Set(); } this.swarm.add(r);
      for (let k = E.u16(); k > 0; k--) { const i = E.u16(), j = i * 16, t = r.im; t[j + 12] = E.f32(); t[j + 13] = E.f32(); t[j + 14] = E.f32(); const big = E.f32() / 32767; for (const q of [0, 1, 2, 4, 5, 6, 8, 9, 10]) t[j + q] = E.i16() * big; t[j + 15] = 1; const dx = t[j + 12] - now[j + 12], dy = t[j + 13] - now[j + 13], dz = t[j + 14] - now[j + 14]; if (dx * dx + dy * dy + dz * dz > 30) for (let q = 0; q < 16; q++) now[j + q] = t[j + q]; r.go.add(i); }
    }
    for (let n = E.u16(); n > 0; n--) { const r = this.recs.get(E.u16()) || {}; for (let k = E.u16(); k > 0; k--) { const i = E.u16(), a = E.u8() / 255, b = E.u8() / 255, c = E.u8() / 255; if (!r.o) continue; if (!r.o.instanceColor) r.o.setColorAt(0, new THREE.Color(1, 1, 1)); r.o.instanceColor.array.set([a, b, c], i * 3); r.o.instanceColor.needsUpdate = true; } }
    for (let n = E.u16(); n > 0; n--) { const q = this.mats[E.u16()], c = E.hex(), e = E.hex(), o = E.f32(); if (!q) continue; if (q.color) q.color.setHex(c); if (q.emissive) q.emissive.setHex(e); q.opacity = o; }
  }
  // glide toward the latest news
  step(dt) {
    const k = 1 - Math.exp(-dt * 17);
    for (const r of this.moving) {
      const o = r.o; if (r.w) { const e = o.matrix.elements; let d = 0; for (let i = 0; i < 16; i++) { const g = r.w[i] - e[i]; d += Math.abs(g); e[i] += g * k; } o.matrixAutoUpdate = false; o.matrixWorldNeedsUpdate = true; if (d < 1e-3) this.moving.delete(r); continue; }
      o.position.lerp(r.t.p, k); o.quaternion.slerp(r.t.q, k); o.scale.lerp(r.t.s, k);
      if (o.position.distanceToSquared(r.t.p) < 1e-6 && Math.abs(o.quaternion.dot(r.t.q)) > 0.999999 && o.scale.distanceToSquared(r.t.s) < 1e-6) { o.position.copy(r.t.p); o.quaternion.copy(r.t.q); o.scale.copy(r.t.s); this.moving.delete(r); }
    }
    for (const r of this.swarm) { const a = r.o.instanceMatrix.array, t = r.im; for (const i of r.go) { let d = 0; for (let j = i * 16; j < i * 16 + 16; j++) { const g = t[j] - a[j]; d += Math.abs(g); a[j] += g * k; } if (d < 1e-3) r.go.delete(i); } r.o.instanceMatrix.needsUpdate = true; if (!r.go.size) this.swarm.delete(r); }
  }
}
