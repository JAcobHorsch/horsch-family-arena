// Jacob's plumbing kit, shared by his four levels: the HM truck, his moves, and the sewer monsters.
import * as THREE from 'three';
import { Mold, matWorld, matFacet, makeVolleyball } from './art.js';
import { G, Walker, rand, clamp, damp, wrap, pick, TAU } from './engine.js';

export const SLIME = ['#7ad04a', '#4c9a38', '#b8f07a', '#3a6a2c'];
export const KEYS = { a: ['KeyJ', 'Enter'], b: ['Space'], c: ['KeyK', 'KeyI'] };
const HALF = Math.PI / 2;

/* ------------------------------ the HM truck ------------------------------ */

export class Truck {
  constructor(x, z, yaw) {
    Object.assign(this, { x, z, y: 0, vx: 0, vy: 0, vz: 0, yaw, steer: 0, pitch: 0, roll: 0, r: 1.7, pressure: 100, sp: 0, camY: 0 });
    const g = this.g = new THREE.Group(), b = this.body = new THREE.Group(), W = '#fbfaf5', GR = '#2f9a50', D = '#2a2c36';
    G.scene.add(g); g.add(b);
    const m = new Mold();
    m.box(0, 1.95, -0.95, 2.4, 2.35, 4.1, W).box(0, 0.72, 0.1, 2.3, 0.35, 6, D).box(0, 1.22, 2.35, 2.25, 0.9, 1.5, W).box(0, 1.2, 1.2, 2.25, 0.75, 1, W);
    m.box(0, 2.52, 1.5, 2.2, 0.14, 1.5, W).box(-1.02, 2.05, 2.1, 0.1, 0.9, 0.1, W).box(1.02, 2.05, 2.1, 0.1, 0.9, 0.1, W);
    m.box(0, 1.02, -0.95, 2.44, 0.3, 4.12, GR).box(0, 1.02, 2.35, 2.29, 0.26, 1.52, GR).box(0, 0.62, 3.15, 2.3, 0.28, 0.2, '#c9ccd8').box(0, 1.2, 3.11, 1.2, 0.4, 0.06, D);
    for (const s of [-1, 1]) {
      m.ball(s * 0.85, 1.28, 3.08, 0.19, '#fff2b0', { s: [1, 1, 0.5] }).box(s * 1.0, 1.35, -3.02, 0.24, 0.36, 0.06, '#ff5a3c').box(s * 1.32, 1.75, 2, 0.2, 0.34, 0.1, D);
      m.rod(s * 0.75, 3.24, -0.95, 0.08, 0.08, 4.4, '#c87f3a', { rx: HALF }).rod(s * 0.5, 3.24, -0.95, 0.06, 0.06, 4.4, '#d9dce6', { rx: HALF });
      m.box(s * 0.9, 3.18, 0.6, 0.1, 0.16, 0.1, D).box(s * 0.9, 3.18, -2.4, 0.1, 0.16, 0.1, D);
    }
    m.box(0, 3.17, 0.6, 2, 0.06, 0.1, D).box(0, 3.17, -2.4, 2, 0.06, 0.1, D).box(0, 1.95, -3.03, 0.05, 2, 0.05, '#c9ccd8');
    // the plunger on the roof
    m.rod(0, 3.35, -1.5, 0.07, 0.07, 2.6, '#c98d48', { rx: HALF }).add(new THREE.CylinderGeometry(0.2, 0.5, 0.5, 14), '#c8402f', 0, 3.4, 0.05, { rx: -HALF }).add(new THREE.CylinderGeometry(0.52, 0.52, 0.1, 14), '#9c2f24', 0, 3.4, 0.33, { rx: HALF });
    b.add(m.mesh(matWorld));
    for (const s of [-1, 1]) { const q = G.sign('HM\nPLUMBING', 3.5, 1.5, W, '#1c6a34', 0.78); q.position.set(s * 1.215, 2.2, -0.95); q.rotation.y = s * HALF; b.add(q); }
    const glass = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.8, 1.35), new THREE.MeshLambertMaterial({ color: '#a8dcf0', transparent: true, opacity: 0.35 })); glass.position.set(0, 2.05, 1.5); b.add(glass);
    this.lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.24, 10), new THREE.MeshBasicMaterial({ color: '#ffb02a' })); this.lamp.position.set(0, 2.72, 1.5); b.add(this.lamp);
    this.wheels = [[-1, 2.05], [1, 2.05], [-1, -1.9], [1, -1.9]].map(([x2, z2]) => {
      const o = new THREE.Group(), r = new THREE.Group(); o.add(r); o.position.set(x2 * 1.02, 0.5, z2); g.add(o);
      r.add(new Mold().rod(0, 0, 0, 0.5, 0.5, 0.36, '#1c1c22', { rz: HALF }).rod(x2 * 0.04, 0, 0, 0.27, 0.27, 0.34, '#c9ccd8', { rz: HALF }).box(x2 * 0.2, 0, 0, 0.05, 0.46, 0.1, GR).mesh(matWorld));
      return { o, r, f: z2 > 0 };
    });
    this.pose();
  }
  // seat Jacob behind the wheel
  seat(p, on) {
    (on ? this.body : G.scene).add(p.root);
    p.root.scale.setScalar(on ? 0.78 : 1);
    if (p.tool) p.tool.visible = !on;
    if (on) { p.root.position.set(0.5, 0.62, 1.15); p.root.rotation.set(0, 0, 0); this.driver = p; } else this.driver = null;
  }
  // o: { ground(x, z), keep(truck, r), max }
  drive(dt, ix, iy, jet, o = {}) {
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), ground = o.ground ? o.ground(this.x, this.z) : 0, grd = this.y <= ground + 0.06;
    const sp = this.vx * fx + this.vz * fz, lat = this.vx * fz - this.vz * fx, gas = Math.abs(iy) < 0.2 && Math.abs(ix) > 0.3 ? 0.55 : iy;
    jet = this.jet = jet && this.pressure > 0; this.pressure = clamp(this.pressure + dt * (jet ? -36 : 12), 0, 100);
    if (grd) {
      const top = (o.max || 21) * (jet ? 1.5 : 1), acc = (gas > 0 ? gas * 19 : gas * (sp > 1 ? 40 : 12)) + (jet ? 26 : 0);
      const ns = clamp(sp + acc * dt - sp * dt * (Math.abs(gas) < 0.1 ? 1.5 : 0.5), Math.min(-9, sp), Math.max(top, sp - dt * 22)), nl = lat * Math.exp(-dt * 6);
      this.vx = fx * ns + fz * nl; this.vz = fz * ns - fx * nl;
      this.steer = damp(this.steer, ix, 9, dt); this.yaw -= this.steer * dt * 2.3 * clamp(sp / 7, -1, 1);
    }
    this.x += this.vx * dt; this.z += this.vz * dt; this.vy -= 24 * dt; this.y += this.vy * dt;
    const g2 = o.ground ? o.ground(this.x, this.z) : 0;
    if (this.y <= g2) { const rise = (g2 - (this.gy === undefined ? g2 : this.gy)) / dt; if (this.vy < -9) { G.shake(0.5); Sfx.stomp(); G.burst(this.x, g2, this.z, 14, ['#d8d0bc', '#fff'], 6, 0.3); } this.y = g2; this.vy = clamp(rise, 0, 13); }
    this.gy = g2; this.sp = sp; this.lat = lat;
    if (o.keep) o.keep(this, this.r);
    if (jet) { if (!this.was) Sfx.special(); G.burst(this.x - fx * 3.2, this.y + 0.7, this.z - fz * 3.2, 2, ['#7ad8ff', '#ffffff'], 3, 0.3, 3); }
    this.was = jet; this.pose(dt, grd);
  }
  // bounce off a wall whose outward normal is n
  bump(nx, nz) {
    const v = this.vx * nx + this.vz * nz;
    if (v >= 0) return;
    this.vx -= nx * v * 1.35; this.vz -= nz * v * 1.35;
    if (v < -7) { G.shake(0.4); Sfx.heavy(); G.burst(this.x - nx * 2, 1, this.z - nz * 2, 8, ['#ffd24a', '#fff'], 5, 0.13); }
  }
  pose(dt = 0.03, grd = true) {
    this.pitch = damp(this.pitch, grd ? (this.jet ? -0.05 : 0) : clamp(-this.vy * 0.03, -0.4, 0.35), 7, dt); this.roll = damp(this.roll, clamp(-(this.lat || 0) * 0.025 + this.steer * this.sp * 0.005, -0.16, 0.16), 7, dt);
    this.g.position.set(this.x, this.y, this.z); this.g.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); this.body.rotation.z = this.roll; this.body.position.y = Math.sin(G.time * 32) * 0.012 * (this.driver ? 1 : 0);
    this.lamp.material.color.set(Math.sin(G.time * 11) > 0 ? '#ffd23a' : '#a85a10');
    for (const w of this.wheels) { w.r.rotation.x += this.sp * dt * 1.9; if (w.f) w.o.rotation.y = -this.steer * 0.45; }
    if (this.driver) this.driver.pose(dt, G.time, { speed: 0, spikeT: -1, set: { ar: -1.25, al: -1.25, arz: 0.12, alz: -0.12, fr: -0.4, fl: -0.4, lr: -1.4, ll: -1.4, sr: 1.4, sl: 1.4, tz: -this.steer * 0.15 } });
  }
  camera(dt, o = {}) {
    const v = Math.hypot(this.vx, this.vz), fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), rev = this.sp < -2;
    const tx = v > 3 && !rev ? this.vx / v : fx, tz = v > 3 && !rev ? this.vz / v : fz;
    if (this.kx === undefined) { this.kx = fx; this.kz = fz; }
    this.kx = damp(this.kx, tx, 4, dt); this.kz = damp(this.kz, tz, 4, dt);
    const l = Math.hypot(this.kx, this.kz) || 1, d = (o.dist || (innerWidth < innerHeight ? 14 : 11.5)) + v * 0.08; this.camY = damp(this.camY, this.y, 6, dt);
    // pull in, and look down more, when a building is in the way
    let k = 1; if (o.solids) for (let u = 0.25; u <= 1.001; u += 0.05) { const cx = this.x - this.kx / l * d * u, cz = this.z - this.kz / l * d * u; if (o.solids.some(s => Math.abs(cx - s.x) < s.w / 2 + 1.1 && Math.abs(cz - s.z) < s.d / 2 + 1.1)) { k = u - 0.05; break; } }
    this.camK = damp(this.camK || 1, k, k < (this.camK || 1) ? 14 : 2.5, dt);
    G.camera.position.set(this.x - this.kx / l * d * this.camK, this.camY + (o.high || 6) + (1 - this.camK) * 5, this.z - this.kz / l * d * this.camK);
    G.camera.lookAt(this.x + this.kx * 4, this.camY + 1.7, this.z + this.kz * 4);
    G.focus.set(this.x, 0, this.z); G.zoom = damp(G.zoom, this.jet ? 1.14 : 1, 5, dt); G.resize();
  }
}

// Pushes a body out of axis-aligned footprints { x, z, w, d }. Trucks also bounce.
export function pushOut(b, r, list) {
  for (const s of list) {
    if (s.off) continue;
    const nx = clamp(b.x, s.x - s.w / 2, s.x + s.w / 2), nz = clamp(b.z, s.z - s.d / 2, s.z + s.d / 2), dx = b.x - nx, dz = b.z - nz, d = Math.hypot(dx, dz);
    if (d >= r) continue;
    let ux, uz, p;
    if (d > 1e-4) { ux = dx / d; uz = dz / d; p = r - d; }
    else { const ex = s.w / 2 - Math.abs(b.x - s.x), ez = s.d / 2 - Math.abs(b.z - s.z); ux = ex < ez ? Math.sign(b.x - s.x) || 1 : 0; uz = ux ? 0 : Math.sign(b.z - s.z) || 1; p = Math.min(ex, ez) + r; }
    b.x += ux * p; b.z += uz * p; if (b.bump) b.bump(ux, uz);
  }
}

/* ------------------------------ Jacob on foot ------------------------------ */

const SWINGS = [null, { dur: 0.34, dmg: 20, kb: 6 }, { dur: 0.34, dmg: 20, kb: 6 }, { dur: 0.5, dmg: 38, kb: 12 }];
const WORDS = ['Plunk!', 'Splunk!', 'Thwop!', 'Gloop!', 'Bonk!'];
export const word = heavy => (heavy ? 'KA-PLUNGE!' : pick(WORDS));

// A = plunger, B = jump, C = volleyball. Anything in `foes` with { x, y, z, r, tall, hurt(dmg, fx, fz, heavy) } can be hit.
export class Plumber extends Walker {
  constructor(o) {
    const U = G.up, max = 150 + U.a * 15;
    super(o.who || 'jacob', { speed: 7.2, jump: 10, dist: 7.2, pitch: 0.36, hp: max, max, U, en: 100, foes: [], swing: 0, swingT: 0, want: 0, comboT: 0, combo: 0, spikeT: -1, safe: 0, calm: 9, ko: 0, balls: [], ...o });
  }
  near(range, arc = 9) {
    let best = null, bd = range;
    for (const e of this.foes) { const d = Math.hypot(e.x - this.x, e.z - this.z) - e.r; if (!e.dead && d < bd && Math.abs(wrap(Math.atan2(e.x - this.x, e.z - this.z) - this.yaw)) < arc) { bd = d; best = e; } }
    return best;
  }
  update(dt, o = {}) {
    const I = G.in;
    this.want -= dt; this.comboT -= dt; this.safe -= dt; this.calm += dt; this.en = Math.min(100, this.en + dt * (10 + this.U.s * 2));
    if (this.calm > 5) this.hp = Math.min(this.max, this.hp + dt * 9);
    if (I.aHit && !o.freeze) this.want = 0.3;
    if (this.want > 0 && !this.swing && this.stun <= 0 && this.spikeT < 0) {
      this.combo = this.comboT > 0 ? this.combo % 3 + 1 : 1; this.swing = this.combo; this.swingT = 0; this.done = false; this.want = 0; Sfx.step();
      const t = this.near(3); if (t) this.yaw = Math.atan2(t.x - this.x, t.z - this.z);
      const gap = t ? clamp((Math.hypot(t.x - this.x, t.z - this.z) - t.r - 0.9) * 6, 0, 8) : 4; this.vx = Math.sin(this.yaw) * gap; this.vz = Math.cos(this.yaw) * gap;
    }
    if (this.power) { if (I.cHit && !o.freeze && this.stun <= 0) this.power(); }
    else if (I.cHit && !o.freeze && this.spikeT < 0 && this.stun <= 0) {
      if (this.en < 35) Sfx.denied();
      else { this.en -= 35; this.spikeT = 0; this.threw = false; this.swing = 0; this.aim = this.near(20, 1.4) || this.near(10); if (this.aim) this.yaw = Math.atan2(this.aim.x - this.x, this.aim.z - this.z); }
    }
    if (!this.power) G.dim('c', this.en < 35);
    if (this.swing) {
      const S = SWINGS[this.swing]; this.swingT += dt / S.dur;
      if (!this.done && this.swingT > 0.34) {
        this.done = true; const heavy = this.swing === 3; let n = 0; if (this.onSwing) this.onSwing(heavy);
        for (const e of [...this.foes]) {
          if (e.dead) continue;
          const dx = e.x - this.x, dz = e.z - this.z, d = Math.hypot(dx, dz) || 1, off = Math.abs(wrap(Math.atan2(dx, dz) - this.yaw));
          if (d - e.r > (heavy ? 2.3 : 1.8) || (off > (heavy ? 1.7 : 1.25) && d > e.r + 0.7) || this.y > (e.y || 0) + (e.tall || 1.6) + 0.6 || this.y + 1.8 < (e.y || 0)) continue;
          e.hurt(S.dmg * (1 + this.U.w * 0.12) * (this.might || 1), dx / d, dz / d, heavy, S.kb); n++;
        }
        if (n) { heavy ? Sfx.heavy() : Sfx.hit(); G.shake(heavy ? 0.3 : 0.12); G.slow(heavy ? 0.07 : 0.035, 0.1); this.en = Math.min(100, this.en + 6); }
      }
      if (this.swingT >= 1) { this.swing = 0; this.comboT = 0.45; }
    }
    if (this.spikeT >= 0) { this.spikeT += dt / 0.55; if (!this.threw && this.spikeT > 0.45) { this.threw = true; this.throwBall(); } if (this.spikeT >= 1) this.spikeT = -1; }
    this.stepBalls(dt);
    const busy = this.swing || this.spikeT >= 0;
    this.pose = { swing: this.swing, swingT: this.swingT, spikeT: this.spikeT };
    // the base walker jumps on A
    const a = I.a, ah = I.aHit; I.a = I.b; I.aHit = I.bHit; super.update(dt, { ...o, speed: busy ? 0.3 : 1 }); I.a = a; I.aHit = ah;
    this.p.root.visible = this.safe <= 0 || Math.sin(G.time * 42) > -0.3;
  }
  draw(dt, o) { if (this.keep) this.keep(this, this.r); super.draw(dt, o); if (this.camFix) this.camFix(dt); }
  // from: a friend on another phone can throw one too
  throwBall(from = this) {
    const m = makeVolleyball(), s = Math.sin(from.yaw), c = Math.cos(from.yaw), b = { m, x: from.x + s * 0.5, y: from.y + 2, z: from.z + c * 0.5, vx: s * 19, vy: 1, vz: c * 19, k: from === this ? (1 + this.U.r * 0.15) * (this.might || 1) : from.k || 1, life: 2.4, left: 5, hit: new Set() };
    G.scene.add(m); this.aimBall(b, from.aim && !from.aim.dead ? from.aim : null, 19); this.balls.push(b); Sfx.special();
  }
  aimBall(b, t, v) { if (!t) return false; const T = Math.max(0.14, Math.hypot(t.x - b.x, t.z - b.z) / v); b.vx = (t.x - b.x) / T; b.vz = (t.z - b.z) / T; b.vy = ((t.y || 0) + (t.tall || 1.4) * 0.5 - b.y) / T + 6 * T; return true; }
  stepBalls(dt) {
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i]; b.life -= dt; b.vy -= 12 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.y < 0.2 && b.vy < 0) { b.y = 0.2; b.vy *= -0.65; }
      for (const e of this.foes) {
        if (e.dead || b.hit.has(e) || Math.hypot(b.x - e.x, b.z - e.z) > e.r + 0.5 || b.y > (e.y || 0) + (e.tall || 1.4) + 0.5) continue;
        b.hit.add(e); b.left--; const s = Math.hypot(b.vx, b.vz) || 1; e.hurt(34 * b.k, b.vx / s, b.vz / s, false, 8); Sfx.hit();
        const n = this.foes.filter(q => !q.dead && !b.hit.has(q) && Math.hypot(q.x - b.x, q.z - b.z) < 10).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0];
        if (this.aimBall(b, n, 16)) b.life = Math.max(b.life, 1); else { b.vx *= -0.4; b.vz *= -0.4; b.vy = 6; b.life = Math.min(b.life, 0.8); }
        break;
      }
      b.m.position.set(b.x, b.y, b.z); b.m.rotation.x += dt * 14; b.m.rotation.y += dt * 6;
      if (b.life <= 0 || b.left <= 0) { G.burst(b.x, b.y, b.z, 6, ['#fff7e2', '#4a86e8'], 3, 0.1); G.scene.remove(b.m); this.balls.splice(i, 1); }
    }
  }
  take(dmg, fx, fz) {
    if (this.safe > 0 || this.hp <= 0) return false;
    this.hp -= dmg; this.safe = 1.1; this.stun = 0.32; this.calm = 0; this.swing = 0; this.spikeT = -1; this.vx = fx * 7; this.vz = fz * 7; this.vy = 3.5; this.on = null;
    Sfx.hurt(); G.shake(0.35); G.flash(); if (this.hp <= 0) { this.ko++; if (this.onKo) this.onKo(); } return true;
  }
}

/* ------------------------------ sewer monsters ------------------------------ */

const eyes = (m, y, z, s, gap = 0.26) => { for (const k of [-1, 1]) m.ball(k * gap * s, y, z, 0.2 * s, '#ffffff').ball(k * gap * 0.86 * s, y - 0.02 * s, z + 0.16 * s, 0.09 * s, '#14101a').box(k * gap * s, y + 0.2 * s, z + 0.06 * s, 0.36 * s, 0.07 * s, 0.1 * s, '#26401c', { rz: k * 0.42 }); return m; };
const teeth = (m, y, z, n, w, h) => { m.box(0, y, z - 0.02, w * n + 0.08, h * 1.5, 0.08, '#2c1230'); for (let i = 0; i < n; i++) m.box((i - (n - 1) / 2) * w, y + (i % 2 ? -h * 0.35 : h * 0.35), z + 0.03, w * 0.7, h * 0.75, 0.05, '#fff7d8'); return m; };
const ART = {
  // a drain clog: slime, hair and whatever else went down there
  clog() {
    const m = new Mold(); m.ball(0, 0.55, 0, 0.66, '#6fae3c', { s: [1.1, 0.95, 1] }).ball(0, 0.16, 0, 0.8, '#4c8a30', { s: [1.15, 0.3, 1.15] });
    for (let i = 0; i < 11; i++) { const a = i * 2.4, y = 0.3 + (i % 5) * 0.17, r = 0.64 - Math.abs(y - 0.5) * 0.4; m.ball(Math.cos(a) * r, y, Math.sin(a) * r, 0.13 + (i % 3) * 0.05, i % 2 ? '#8ccb50' : '#568f34'); }
    for (let i = 0; i < 9; i++) m.add(new THREE.TorusGeometry(0.16 + (i % 3) * 0.05, 0.022, 4, 9, 3.6), '#4a3422', Math.cos(i * 1.9) * 0.3, 1.06, Math.sin(i * 1.9) * 0.28, { rx: i, ry: i * 2 });
    m.box(0.56, 0.7, -0.1, 0.1, 0.36, 0.2, '#f26aa8', { rz: -0.5 }).box(-0.5, 0.95, -0.15, 0.3, 0.09, 0.09, '#4adbe8', { rz: 0.7 });
    return teeth(eyes(m, 0.78, 0.5, 1), 0.42, 0.64, 5, 0.13, 0.13);
  },
  rat() {
    const m = new Mold(), F = '#8a7f8e', P = '#f0a0a8'; m.ball(0, 0.42, -0.1, 0.38, F, { s: [0.9, 0.9, 1.35] }).ball(0, 0.55, 0.45, 0.27, F, { s: [0.95, 0.9, 1.2] }).cone(0, 0.5, 0.82, 0.13, 0.34, F, { rx: HALF }).ball(0, 0.5, 0.98, 0.075, P);
    for (const s of [-1, 1]) m.rod(s * 0.24, 0.82, 0.36, 0.19, 0.19, 0.05, P, { rx: HALF }).ball(s * 0.13, 0.66, 0.66, 0.08, '#fff').ball(s * 0.13, 0.65, 0.73, 0.045, '#d02030').pill(s * 0.25, 0.12, 0.25, 0.07, 0.12, P, { rx: HALF }).pill(s * 0.25, 0.12, -0.35, 0.08, 0.16, P, { rx: HALF });
    m.box(0, 0.36, 0.88, 0.1, 0.15, 0.03, '#fff7d8'); for (let i = 0; i < 7; i++) m.ball(Math.sin(i * 0.8) * 0.12, 0.3 + i * 0.06, -0.62 - i * 0.12, 0.055 - i * 0.004, P);
    return m;
  },
  // grease spitter: a greasy pipe elbow that learned to aim
  spit() {
    const m = new Mold(), K = '#3a3a44', Y = '#e8c84a'; m.rod(0, 0.55, 0, 0.36, 0.44, 0.9, K).rod(0, 0.14, 0, 0.56, 0.6, 0.24, '#54545f').rod(0, 1, 0, 0.46, 0.46, 0.14, '#54545f').ball(0, 1.2, 0, 0.42, K).rod(0, 1.25, 0.42, 0.3, 0.3, 0.6, K, { rx: HALF }).rod(0, 1.25, 0.74, 0.42, 0.42, 0.16, '#54545f', { rx: HALF }).rod(0, 1.25, 0.8, 0.28, 0.28, 0.1, Y, { rx: HALF });
    for (let i = 0; i < 6; i++) m.ball(Math.cos(i) * 0.4, 0.4 + (i % 4) * 0.2, Math.sin(i) * 0.4, 0.1, Y);
    return eyes(m, 1.68, 0.05, 1, 0.2);
  },
  golem() {
    const m = new Mold(), R = '#b06a32', D = '#7a4420', S = '#8a8f9c'; m.box(0, 1.75, 0, 1.9, 1.5, 1.2, R).rod(0, 1, 0, 0.55, 0.7, 0.8, D).rod(0, 1.75, 0.62, 0.5, 0.5, 0.2, S, { rx: HALF }).add(new THREE.TorusGeometry(0.42, 0.09, 6, 14), '#e8322a', 0, 1.75, 0.78).box(0, 1.75, 0.78, 0.8, 0.09, 0.07, '#e8322a').box(0, 1.75, 0.78, 0.09, 0.8, 0.07, '#e8322a');
    m.rod(0, 2.75, 0.1, 0.42, 0.5, 0.65, D); for (const s of [-1, 1]) m.rod(s * 0.5, 0.35, 0, 0.28, 0.34, 0.8, D).box(s * 0.5, 0.1, 0.12, 0.6, 0.22, 0.8, S).ball(s * 0.18, 2.8, 0.5, 0.11, '#ffe04a').box(s * 0.7, 2.5, -0.3, 0.2, 0.7, 0.2, S).ball(s * 0.7, 2.9, -0.3, 0.17, '#fff');
    for (let i = 0; i < 8; i++) m.ball(-0.8 + (i % 4) * 0.53, i < 4 ? 2.38 : 1.12, 0.62, 0.08, '#e8b070'); m.box(0, 2.58, 0.48, 0.5, 0.09, 0.06, '#14101a');
    return m;
  },
  arm() { return new Mold().ball(0, 0, 0, 0.42, '#7a4420').rod(0, -0.6, 0, 0.24, 0.24, 1, '#b06a32').rod(0, -1.05, 0, 0.36, 0.36, 0.2, '#8a8f9c').box(0, -1.45, 0.05, 0.75, 0.7, 0.75, '#b06a32').box(0, -1.45, 0.05, 0.8, 0.16, 0.8, '#7a4420'); },
};
ART.mini = ART.clog;
const made = {};
// Monsters go for whoever is closest, and friends bring out tougher ones.
const crowd = P => [P, ...G.pals];
const mark = (P, e) => { let b = P, bd = P.hp > 0 && !P.away ? Math.hypot(P.x - e.x, P.z - e.z) : 1e9; for (const q of G.pals) if (!q.away) { const d = Math.hypot(q.x - e.x, q.z - e.z); if (d < bd) { bd = d; b = q; } } return b; };
const part = k => { const m = new THREE.Mesh(made[k] || (made[k] = ART[k]().geometry()), k === 'golem' || k === 'arm' ? matFacet : matWorld); m.castShadow = m.receiveShadow = true; return m; };
const KIND = {
  clog: { hp: 62, size: 1, r: 0.72, tall: 1.3, speed: 3.3, dmg: 13, wind: 0.5 },
  mini: { hp: 20, size: 0.55, r: 0.42, tall: 0.8, speed: 4.6, dmg: 7, wind: 0.4 },
  rat: { hp: 38, size: 1, r: 0.55, tall: 1, speed: 6.2, dmg: 9, wind: 0.34 },
  spit: { hp: 56, size: 1, r: 0.6, tall: 1.9, speed: 2.2, dmg: 12, wind: 0.7 },
  golem: { hp: 330, size: 1, r: 1.15, tall: 3.1, speed: 2.6, dmg: 24, wind: 0.85 },
};
// Other levels can bring their own monsters: addMonster('ant', { hp, size, r, tall, speed, dmg, wind, like: 'rat' }, () => Mold)
export function addMonster(kind, stats, art) { KIND[kind] = stats; ART[kind] = art; }

// Runs every monster in a level. P is the Plumber; keep(body, r) holds them inside the map.
export class Crew {
  constructor(P, keep) { this.P = P; this.keep = keep; this.list = []; this.globs = []; this.rings = []; this.beaten = 0; }
  get left() { return this.list.length; }
  spawn(kind, x, z, o = {}) {
    const K = KIND[kind], like = K.like || kind, g = new THREE.Group(), sq = new THREE.Group(), crew = this; g.add(sq); sq.add(part(kind)); G.scene.add(g);
    const e = { kind, like, K, g, sq, x, z, y: o.y || 0, vx: 0, vy: o.vy || 0, vz: 0, r: K.r, tall: K.tall, hp: K.hp * (1 + G.pals.length * 0.4), yaw: rand(0, TAU), st: 'rise', t: 0, cool: rand(0.3, 1.2), hit: 0, ph: rand(0, 6), strafe: pick([-1, 1]), ...o };
    if (kind === 'golem') e.arms = [-1, 1].map(s => { const a = new THREE.Group(); a.add(part('arm')); a.position.set(s * 1.3, 2.3, 0); sq.add(a); return a; });
    e.hurt = (dmg, fx, fz, heavy, kb) => crew.hurt(e, dmg, fx, fz, heavy, kb);
    this.list.push(e); this.P.foes.push(e); G.burst(x, 0.4, z, 12, SLIME, 4, 0.16); return e;
  }
  hurt(e, dmg, fx, fz, heavy, kb) {
    e.hp -= dmg; e.hit = heavy ? 0.4 : 0.2; const big = e.like === 'golem', k = big ? 0.25 : 1; e.vx = fx * kb * k; e.vz = fz * kb * k; if (heavy && !big) e.vy = 5;
    if (heavy || (!big && e.st !== 'wind')) { if (!big) { e.st = 'chase'; e.t = 0; } e.cool = Math.max(e.cool, 0.35); }
    G.burst(e.x - fx * 0.3, e.y + e.tall * 0.6, e.z - fz * 0.3, heavy ? 12 : 7, big ? ['#e8a050', '#fff'] : SLIME, heavy ? 6 : 4, 0.14);
    G.pop(word(heavy), e.x + rand(-0.3, 0.3), e.y + e.tall + 0.4, e.z, heavy ? 36 : 24, heavy ? '#ffd24a' : '#ffffff');
    if (e.hp <= 0) this.kill(e);
  }
  kill(e) {
    e.dead = true; this.list.splice(this.list.indexOf(e), 1); this.P.foes.splice(this.P.foes.indexOf(e), 1); G.scene.remove(e.g); this.beaten++; Sfx.die();
    G.burst(e.x, e.y + e.tall * 0.5, e.z, e.kind === 'golem' ? 60 : 24, e.kind === 'golem' ? ['#b06a32', '#8a8f9c', '#e8322a'] : e.kind === 'rat' ? ['#8a7f8e', '#f0a0a8'] : SLIME, e.kind === 'golem' ? 9 : 5, e.kind === 'golem' ? 0.3 : 0.2);
    if (e.kind === 'clog') for (const s of [-1, 1]) this.spawn('mini', e.x + s * 0.6, e.z, { vx: s * 5, vy: 6, st: 'chase', cool: 1, quest: e.quest });
    if (this.onKill) this.onKill(e);
  }
  clear() { for (const e of this.list) { e.dead = true; G.scene.remove(e.g); this.P.foes.splice(this.P.foes.indexOf(e), 1); } this.list = []; for (const q of this.globs) { G.scene.remove(q.m); G.scene.remove(q.s); } this.globs = []; }
  // lob grease at a spot; the ring shows where it lands
  glob(x, y, z, tx, tz, T = 1.1, o = {}) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(o.size || 0.32, 1), new THREE.MeshLambertMaterial({ color: o.color || '#e8c84a', emissive: o.color || '#e8c84a', emissiveIntensity: 0.35 })), s = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 24).rotateX(-HALF), new THREE.MeshBasicMaterial({ color: '#ff5a3c', transparent: true, opacity: 0.85, depthWrite: false }));
    G.scene.add(m, s); s.position.set(tx, 0.07, tz); this.globs.push({ m, s, x, y, z, vx: (tx - x) / T, vz: (tz - z) / T, vy: (0.2 - y) / T + 9 * T, t: 0, T, rad: o.rad || 1.3, dmg: o.dmg || 12, spawn: o.spawn });
  }
  ring(x, z, max, dmg, speed = 9) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.16, 6, 44).rotateX(HALF), new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true })); G.scene.add(m); this.rings.push({ m, x, z, R: 0.6, max, dmg, speed }); }
  update(dt) {
    for (const e of [...this.list]) {
      const P = mark(this.P, e), K = e.K, dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz) || 1, gap = d - e.r - P.r, ok = P.hp > 0 && !P.away && d < (e.range || 30); e.t += dt; e.hit -= dt; e.cool -= dt;
      let gx = 0, gz = 0, sp = 0;
      if (e.st === 'rise') { if (e.t > 0.55) { e.st = 'chase'; e.t = 0; } }
      else if (e.st === 'chase' && ok) {
        gx = dx / d; gz = dz / d;
        if (e.like === 'spit') {
          if (d < 5) { sp = -K.speed; } else if (d > 11) sp = K.speed; else { const q = gx; gx = gz * e.strafe; gz = -q * e.strafe; sp = 1.2; }
          if (e.cool <= 0 && d < 16) { e.st = 'wind'; e.t = 0; Sfx.creak(); }
        } else if (gap < (e.like === 'golem' ? 1.3 : e.like === 'rat' ? 1.5 : 0.7) && e.cool <= 0) { e.st = 'wind'; e.t = 0; Sfx.creak(); }
        else sp = gap > 0.35 ? K.speed * (e.like === 'rat' ? 1 + Math.min(0.3, this.list.length * 0.04) : 1) : 0;
      } else if (e.st === 'wind') {
        gx = dx / d; gz = dz / d;
        if (e.t > K.wind) {
          e.st = 'strike'; e.t = 0; e.done = false;
          if (e.like === 'spit') { this.glob(e.x + gx * 0.8, 1.4, e.z + gz * 0.8, P.x + P.vx * 0.45, P.z + P.vz * 0.45, 1, { dmg: K.dmg }); Sfx.special(); e.done = true; }
          else if (e.like !== 'golem') { const v = e.like === 'rat' ? 10 : 7; e.vx = gx * v; e.vz = gz * v; e.vy = e.like === 'rat' ? 4 : 3; }
        }
      } else if (e.st === 'strike') {
        if (e.like === 'golem' && !e.done && e.t > 0.12) { e.done = true; const hx = e.x + Math.sin(e.yaw) * 1.6, hz = e.z + Math.cos(e.yaw) * 1.6; G.shake(0.5); Sfx.stomp(); G.burst(hx, 0.2, hz, 18, ['#c9ccd8', '#b06a32'], 6, 0.2); this.ring(hx, hz, 8, 16, 8); if (Math.hypot(P.x - hx, P.z - hz) < 1.9 && P.y < 1.5) P.take(K.dmg, dx / d, dz / d); }
        else if (!e.done && gap < 0.3 && P.y < e.y + e.tall) { e.done = true; P.take(K.dmg, dx / d, dz / d); }
        if (e.t > (e.like === 'golem' ? 0.9 : 0.42)) { e.st = 'chase'; e.t = 0; e.cool = e.like === 'spit' ? rand(1.4, 2.6) : rand(0.7, 1.5); }
      }
      for (const q of this.list) if (q !== e) { const ox = e.x - q.x, oz = e.z - q.z, od = Math.hypot(ox, oz), R = e.r + q.r + 0.1; if (od < R && od > 0.01) { e.x += ox / od * (R - od) * 0.3; e.z += oz / od * (R - od) * 0.3; } }
      const f = 1 - Math.exp(-dt * (e.hit > 0 || e.st === 'strike' ? 3.5 : 8)), s2 = e.hit > 0 ? 0 : sp; e.vx += (gx * s2 - e.vx) * f; e.vz += (gz * s2 - e.vz) * f;
      e.x += e.vx * dt; e.z += e.vz * dt; e.vy -= 24 * dt; e.y = Math.max(e.base || 0, e.y + e.vy * dt); if (e.y <= (e.base || 0)) e.vy = Math.max(0, e.vy); if (this.keep) this.keep(e, e.r);
      if ((gx || gz) && e.hit <= 0) e.yaw += wrap(Math.atan2(e.like === 'spit' ? dx : gx, e.like === 'spit' ? dz : gz) - e.yaw) * (1 - Math.exp(-dt * 9));
      // all squash, no skeleton
      const v = Math.hypot(e.vx, e.vz); e.ph += dt * (3 + v * (e.like === 'rat' ? 4 : 2.2)); let q = 1 + Math.sin(e.ph * 2) * (0.03 + Math.min(0.1, v * 0.02)), lean = 0;
      if (e.st === 'wind') { q = e.like === 'rat' ? 0.7 : 1.2; lean = -0.3; } if (e.st === 'strike') { q = 0.85; lean = e.like === 'golem' ? 0.2 : 0.35; } if (e.hit > 0) { q = 0.68; lean = -0.25; } if (e.like === 'golem') { q = 1 + (q - 1) * 0.25; }
      const s = K.size * (e.st === 'rise' ? clamp(e.t / 0.45, 0.05, 1) : 1); e.sq.scale.y = damp(e.sq.scale.y, s * q, 16, dt); e.sq.scale.x = e.sq.scale.z = s * (2 - Math.min(1.4, e.sq.scale.y / s)) ** 0.6; e.sq.rotation.x = damp(e.sq.rotation.x, lean, 14, dt); e.sq.rotation.z = Math.sin(e.ph) * 0.06 * Math.min(1, v);
      if (e.arms) { const a = e.st === 'wind' ? -2.9 : e.st === 'strike' ? -0.9 : 0; e.arms.forEach((o, i) => { o.rotation.x = damp(o.rotation.x, a || Math.sin(e.ph + i * Math.PI) * 0.45, e.st === 'strike' ? 30 : 9, dt); }); }
      e.g.position.set(e.x, e.y + (e.like === 'golem' ? 0 : Math.abs(Math.sin(e.ph)) * 0.1 * Math.min(1, v)), e.z); e.g.rotation.y = e.yaw;
    }
    for (let i = this.globs.length - 1; i >= 0; i--) {
      const q = this.globs[i]; q.t += dt; q.vy -= 18 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.m.position.set(q.x, q.y, q.z); q.m.rotation.x += dt * 9; q.s.scale.setScalar(q.rad * (1.5 - 0.5 * Math.min(1, q.t / q.T)));
      if (q.t < q.T) continue;
      G.scene.remove(q.m); G.scene.remove(q.s); this.globs.splice(i, 1); G.burst(q.x, 0.2, q.z, 14, ['#e8c84a', '#a88a2a', '#fff2a8'], 5, 0.18); Sfx.hit();
      for (const P of crowd(this.P)) { const d = Math.hypot(P.x - q.x, P.z - q.z); if (!P.away && d < q.rad + 0.2 && P.y < 1.2) P.take(q.dmg, (P.x - q.x) / (d || 1), (P.z - q.z) / (d || 1)); }
      if (q.spawn) this.spawn(q.spawn, q.x, q.z);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const q = this.rings[i]; q.R += q.speed * dt; q.m.position.set(q.x, 0.18, q.z); q.m.scale.set(q.R, 1, q.R); q.m.material.opacity = clamp((q.max - q.R) / q.max * 2, 0, 1);
      for (const P of crowd(this.P)) { const d = Math.hypot(P.x - q.x, P.z - q.z); if (!P.away && Math.abs(d - q.R) < 0.5 && P.y < 0.45) P.take(q.dmg, (P.x - q.x) / (d || 1), (P.z - q.z) / (d || 1)); }
      if (q.R > q.max) { G.scene.remove(q.m); this.rings.splice(i, 1); }
    }
  }
}

// What everybody flushed.
export const DRAINS = [
  { who: 'Todd', what: 'kitchen sink', item: '400 candy wrappers', color: '#e8524a' },
  { who: 'Sonya', what: 'bathtub', item: 'an overdue library book', color: '#e84a92' },
  { who: 'Myah', what: 'washing machine', item: '40 left socks', color: '#e84ad0' },
  { who: 'Hayes', what: 'bathroom sink', item: 'his entire homework folder', color: '#5c4ae8' },
  { who: 'Brooks', what: 'potty', item: 'most of a sandwich', color: '#37b34a' },
  { who: 'Samantha', what: 'laundry tub', item: 'a very surprised chicken', color: '#4ae8b2' },
];
// A gold pipe wrench to collect
export const wrench = () => new Mold().box(0, -0.12, 0, 0.13, 0.62, 0.09, '#ffd24a').box(0, 0.26, 0, 0.34, 0.16, 0.11, '#ffc02a').box(0.13, 0.42, 0, 0.11, 0.24, 0.11, '#ffd24a').box(-0.11, 0.4, 0, 0.1, 0.16, 0.11, '#ffe58a').rod(0, 0.15, 0, 0.13, 0.13, 0.13, '#e8a020', { rx: HALF });
