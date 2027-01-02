// Jacob, part 1: drive the HM truck to every backed-up house in town before it floods.
import * as THREE from 'three';
import { Mold, matWorld, matFacet } from '../art.js';
import { G, clamp, damp, rand, seeded, TAU } from '../engine.js';
import { Truck, Plumber, Crew, DRAINS, KEYS, SLIME, pushOut } from '../plumbing.js';

const ROADS = [-50, 0, 50];
// where each call is: [drain, house x, house z, manhole x, manhole z]
const CALLS = [[0, 15.5, 15.5, 1.5, 15.5], [2, -34.5, 15.5, -48.5, 15.5], [3, -15.5, -34.5, -15.5, -48.5], [1, 34.5, -15.5, 48.5, -15.5], [4, 15.5, 34.5, 15.5, 48.5]];

export default {
  id: 'jacob', key: 'jacob-calls', title: 'House Calls', kind: 'Drive the HM truck', music: 'suburb-day', expr: 'determined',
  line: '"Every drain in town? At the same time? That is not a coincidence."',
  goal: 'Drive the HM truck to five flooding houses. Hop out, whack whatever crawls up, and plunge the manhole.',
  tip: 'Left thumb drives. Follow the gold arrow, park by the manhole and tap Hop out. On foot: Whack, Jump and Spike.',
  keysTip: 'WASD to drive or walk. J: jet boost or whack. Space: hop in and out, or jump. K: volleyball spike.',
  controls: { stick: true, look: true, a: 'Jet', b: 'Hop out', c: 'Spike', keys: KEYS },
  build() {
    G.sky({ top: '#3f8fd0', hor: '#ffe9c0', fog: [70, 230], clouds: 50, shadow: 34 });
    const R = seeded(23), w = new Mold(), f = new Mold(), solids = [], water = [];
    w.box(0, -0.5, 0, 520, 0.9, 520, '#7cb850').box(0, -0.06, 0, 158, 0.1, 158, '#86c258');
    for (const r of ROADS) {
      w.box(r, 0, 0, 11, 0.06, 158, '#565b6a').box(0, 0.005, r, 158, 0.06, 11, '#565b6a');
      for (const s of [-1, 1]) for (const [a, b] of [[-64.5, 17], [-25, 39], [25, 39], [64.5, 17]]) { w.box(r + s * 6.3, 0.04, a, 1.6, 0.12, b, '#d8d2c2').box(a, 0.045, r + s * 6.3, b, 0.12, 1.6, '#d8d2c2'); }
      for (let i = -76; i < 78; i += 5) if (ROADS.every(q => Math.abs(i - q) > 7)) w.box(r, 0.04, i, 0.25, 0.03, 2.4, '#ffe07a').box(i, 0.045, r, 2.4, 0.03, 0.25, '#ffe07a');
    }
    const COL = ['#f2e2b8', '#b8d4e8', '#f0c0a8', '#c8e0b8', '#e8d0e8', '#fff3dc'], ROOF = ['#8a4438', '#4a5a7a', '#6a4a3a', '#3f6a5a'];
    const house = (x, z, ax, sgn, n, tint) => {
      const c = COL[n % 6], rf = tint || ROOF[n % 4], W = ax === 'x' ? 9 : 11, D = ax === 'x' ? 11 : 9, h = 4 + (n % 3) * 0.7, face = ax === 'x' ? sgn * Math.PI / 2 : sgn > 0 ? 0 : Math.PI;
      w.box(x, h / 2, z, W, h, D, c).box(x, 0.25, z, W + 0.4, 0.5, D + 0.4, '#b8ae9c');
      const gy = h + 1.3, along = ax === 'x' ? 'z' : 'x';
      for (const s of [-1, 1]) { if (along === 'x') w.box(x, gy, z + s * D * 0.27, W + 1.2, 0.3, D * 0.68, rf, { rx: s * 0.5 }); else w.box(x + s * W * 0.27, gy, z, W * 0.68, 0.3, D + 1.2, rf, { rz: -s * 0.5 }); }
      const put = (u, y, ww, hh, col, dd = 0.15) => { const dx = Math.cos(face) * u + Math.sin(face) * 4.55, dz = -Math.sin(face) * u + Math.cos(face) * 4.55; w.box(x + dx, y, z + dz, ww, hh, dd, col, { ry: face }); };
      put(0, 1.5, 1.5, 2.5, '#fffaf0'); put(0, 1.45, 1.2, 2.3, ['#c8402f', '#2f6a9a', '#3f8a4a'][n % 3], 0.24); for (const s of [-1, 1]) { put(s * 3.3, 2.1, 2, 1.7, '#fffaf0'); put(s * 3.3, 2.1, 1.7, 1.4, '#6fb4d8', 0.22); }
      w.box(x + 2, h + 2.6, z + 1, 0.9, 2, 0.9, '#a8563f'); solids.push({ x, z, w: W, d: D });
    };
    let n = 0;
    for (const bx of [-25, 25]) for (const bz of [-25, 25]) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = bx + sx * 9.5, z = bz + sz * 9.5, c = CALLS.find(q => q[1] === x && q[2] === z), alongX = c ? Math.abs(c[3] - x) > 1 : R() < 0.5;
      house(x, z, alongX ? 'x' : 'z', c ? Math.sign(alongX ? c[3] - x : c[4] - z) : alongX ? sx : sz, n++, c && DRAINS[c[0]].color);
    }
    for (const s of [-1, 1]) for (const q of [-28, 24]) { house(s * 66, q, 'x', -s, n++); if (s > 0) house(q, s * 66, 'z', -s, n++); }
    const tree = (x, z, k) => { w.rod(x, 1.2 * k, z, 0.25 * k, 0.36 * k, 2.4 * k, '#7a5233'); for (let i = 0; i < 4; i++) f.add(new THREE.IcosahedronGeometry(1.5 * k, 1), ['#5da53c', '#6fb548', '#4c9436', '#86c254'][i], x + Math.cos(i * 1.7) * 0.8 * k, (2.9 + i * 0.5) * k, z + Math.sin(i * 1.7) * 0.8 * k); solids.push({ x, z, w: 0.7 * k, d: 0.7 * k }); };
    for (const bx of [-25, 25]) for (const bz of [-25, 25]) { tree(bx, bz, 1.5); tree(bx + 3, bz - 15.5, 0.9); tree(bx - 15.5, bz + 3, 0.9); }
    for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, r = 96 + R() * 22; if (Math.cos(a - Math.PI * 1.5) < 0.96) tree(Math.cos(a) * r, Math.sin(a) * r, 1.6 + R() * 1.2); }
    // the storm drain at the end of Main Street
    w.box(-11, 5, -92, 12, 10, 12, '#a8a294').box(11, 5, -92, 12, 10, 12, '#a8a294').box(0, 11, -92, 34, 3, 12, '#b8b2a4').box(0, 0.01, -82, 11, 0.06, 22, '#565b6a').box(0, 5, -97, 14, 10, 1, '#0d1f1c');
    for (let i = 0; i < 5; i++) w.add(new THREE.TorusGeometry(5.4 - i * 0.12, 0.35, 6, 24, Math.PI), i % 2 ? '#2f6a5c' : '#3f8a78', 0, 0.3, -86.5 - i * 1.6);
    const sg = G.sign('STORM DRAIN', 12, 2, '#1c6a34', '#fffaf0', 0.72); sg.position.set(0, 11, -85.9); G.scene.add(sg);
    const RAMP = { x: 0, z: -72, w: 8, d: 9, h: 2.6 }, ramp = G.add(new Mold().add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(9, 0), new THREE.Vector2(9, 2.6)]), { depth: 8, bevelEnabled: false }), '#e8a030', 0, 0, 0, { ry: Math.PI / 2 })); ramp.position.set(-4, 0, RAMP.z + 4.5); ramp.visible = false;
    const gate = G.add(new Mold().box(0, 1, 0, 11, 0.3, 0.3, '#ff7a2c').box(0, 1.8, 0, 11, 0.3, 0.3, '#fff').box(-4, 1, 0, 0.3, 2, 0.3, '#3a3a44').box(4, 1, 0, 0.3, 2, 0.3, '#3a3a44')); gate.position.set(0, 0, -66);
    G.add(w, matWorld); G.add(f, matFacet);
    const flood = new THREE.Mesh(new THREE.PlaneGeometry(520, 520).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#3fa8e0', transparent: true, opacity: 0.62, depthWrite: false })); flood.position.y = -0.3; G.scene.add(flood);

    // everything a truck can knock over, all of it billable
    const KINDS = [['Trash can', new Mold().rod(0, 0.55, 0, 0.42, 0.36, 1.1, '#7a8494').rod(0, 1.14, 0, 0.47, 0.47, 0.12, '#98a2b4')], ['Mailbox', new Mold().box(0, 0.55, 0, 0.12, 1.1, 0.12, '#7a5636').box(0, 1.25, 0, 0.4, 0.36, 0.62, '#3f6ab0').box(0.24, 1.4, 0, 0.04, 0.26, 0.1, '#e8322a')],
      ['Garden gnome', new Mold().cone(0, 1.1, 0, 0.27, 0.7, '#e8322a').ball(0, 0.72, 0, 0.23, '#f0c8a0').ball(0, 0.6, 0.1, 0.2, '#fff').rod(0, 0.3, 0, 0.24, 0.32, 0.6, '#3f6ab0')], ['Cone', new Mold().cone(0, 0.5, 0, 0.3, 1, '#ff7a2c').rod(0, 0.5, 0, 0.16, 0.2, 0.18, '#fff').box(0, 0.05, 0, 0.75, 0.1, 0.75, '#ff7a2c')]];
    const props = []; KINDS.forEach(([name, m], k) => { const I = G.inst(m, 22); for (let i = 0; i < 22; i++) { const r = ROADS[Math.floor(R() * 3)], s = R() < 0.5 ? -1 : 1, u = (R() - 0.5) * 144; if (ROADS.some(q => Math.abs(u - q) < 9)) { I.hide(i); continue; } const off = k === 3 ? s * 3.9 : s * 6.5, p = { name, I, i, x: i % 2 ? r + off : u, z: i % 2 ? u : r + off, y: 0, rx: 0, rz: 0 }; I.set(i, p.x, 0, p.z); props.push(p); } });

    // the calls themselves
    const lid = new Mold().rod(0, 0.06, 0, 1.25, 1.3, 0.14, '#6a6f7e'); for (let i = -2; i < 3; i++) lid.box(i * 0.4, 0.14, 0, 0.12, 0.05, 1.7, '#8a90a0');
    const calls = CALLS.map(([d, hx, hz, x, z]) => {
      const D = DRAINS[d], o = { D, hx, hz, x, z, y: 0, r: 1.1, tall: 1.4, hp: 5, st: 0, t: 0 };
      o.lid = G.add(lid); o.lid.position.set(x, 0, z);
      o.plug = G.add(new Mold().ball(0, 0.2, 0, 1.1, '#6fae3c', { s: [1, 0.7, 1] }).ball(0.5, 0.5, 0.3, 0.5, '#8ccb50').ball(-0.5, 0.4, -0.2, 0.55, '#4c8a30')); o.plug.position.set(x, 0, z); o.plug.visible = false;
      const s = G.sign(`${D.who.toUpperCase()}'S HOUSE`, 5.4, 1.3, D.color, '#fff', 0.68), a = Math.abs(x - hx) > 1 ? [Math.sign(x - hx), 0] : [0, Math.sign(z - hz)]; s.position.set(hx + a[0] * 4.95, 3.6, hz + a[1] * 4.95); s.rotation.y = Math.atan2(a[0], a[1]); G.scene.add(s);
      o.jet = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.25, 1, 10, 1, true).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: '#9fe0ff', transparent: true, opacity: 0.7, side: THREE.DoubleSide })); o.jet.visible = false; G.scene.add(o.jet); return o;
    });
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.7, 4).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd24a', depthTest: false })); arrow.renderOrder = 9; G.scene.add(arrow);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 26, 20, 1, true).translate(0, 13, 0), new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })); G.scene.add(beam);

    const T = new Truck(0, 62, Math.PI), P = new Plumber({ dist: 8.5, pitch: 0.5 }), crew = new Crew(P, keepFoot); P.keep = keepFoot; P.away = true; P.solids.push({ x: 0, y: 0, z: 0, w: 400, d: 400, h: 1 }); T.seat(P.p, true);
    let at = -1, foot = false, level = 0.12, money = 0, wreck = 0, clock = 0, ended = false, dry = 0, next = 2.2;
    function bounds(b, r) { const E = 77 - r; b.x = clamp(b.x, -E, E); const open = at >= 5 && Math.abs(b.x) < 5.6; if (b.z > E) { b.z = E; if (b.bump) b.bump(0, -1); } if (b.z < (open ? -95 : -65.5 + r * 0.2) && Math.abs(b.x) < 8) b.z = open ? -95 : -65.5 + r * 0.2; else if (b.z < -E && !open) { b.z = -E; } if (b.z < -77) b.x = clamp(b.x, -3.4, 3.4); }
    function keepFoot(b, r) { pushOut(b, r, solids); bounds(b, r); if (foot) for (const s of [-1.3, 1.3]) { const tx = T.x + Math.sin(T.yaw) * s, tz = T.z + Math.cos(T.yaw) * s, dx = b.x - tx, dz = b.z - tz, d = Math.hypot(dx, dz) || 1, q = 1.5 + r; if (d < q) { b.x = tx + dx / d * q; b.z = tz + dz / d * q; } } }
    const keepTruck = (b, r) => { pushOut(b, r, solids); bounds(b, r); };
    const ground = (x, z) => (ramp.visible && Math.abs(x) < 4.3 && Math.abs(z - RAMP.z) < 4.5 ? (RAMP.z + 4.5 - z) / 9 * RAMP.h : 0);
    const call = () => calls[at];
    P.onKo = () => { G.banner('Shake it off!'); level = Math.min(0.97, level + 0.1); P.hp = P.max; P.safe = 3; };
    function dispatch() { at++; if (at < 5) { const c = call(); c.st = 1; c.t = 0; c.jet.visible = c.plug.visible = true; G.banner(`${c.D.who}'s ${c.D.what}!`); Sfx.special(); } else { gate.visible = false; ramp.visible = true; G.banner('To the storm drain!'); G.music('boss'); } }
    function hopOut() {
      foot = true; P.away = false; T.seat(P.p, false); T.vx = T.vz = T.sp = 0; const c = call(), s = Math.cos(T.yaw), q = -Math.sin(T.yaw), side = c && (c.x - T.x) * s + (c.z - T.z) * q < 0 ? -1 : 1; P.place(T.x + s * side * 3.2, 0, T.z + q * side * 3.2, c ? Math.atan2(c.x - T.x, c.z - T.z) : T.yaw); P.hp = P.max; P.safe = 1; Sfx.jump();
      if (c && c.st === 1) { c.st = 2; const n2 = 3 + Math.floor(at * 0.8); for (let i = 0; i < n2; i++) G.later(0.35 * i + 0.3, () => { const a = i / n2 * TAU; crew.spawn(at > 0 && i % 2 ? 'rat' : at > 2 && i === 0 ? 'spit' : 'clog', c.x + Math.cos(a) * 1.4, c.z + Math.sin(a) * 1.4, { vx: Math.cos(a) * 6, vz: Math.sin(a) * 6, vy: 9 }); }); c.wait = 0.35 * n2 + 0.5; G.music('boss'); }
    }
    function hopIn() { foot = false; P.away = true; T.seat(P.p, true); T.kx = undefined; Sfx.stomp(); P.swing = 0; P.spikeT = -1; }
    const plunge = c => { c.hurt = () => {
      c.hp--; c.sq = 0.35; G.burst(c.x, 0.6, c.z, 12, SLIME, 6, 0.2); G.pop(['KA-PLUNGE!', 'Glorp!', 'Almost!', 'Gurgle...', 'Plunge!'][c.hp], c.x, 2, c.z, 34, '#ffd24a');
      if (c.hp > 0) return;
      c.st = 4; c.dead = true; P.foes.splice(P.foes.indexOf(c), 1); c.plug.visible = c.jet.visible = false; c.geyser = 2.2; Sfx.buy(); G.shake(0.6); G.slow(0.25, 0.3);
      const pay = 150 + Math.max(0, Math.round((75 - c.t) * 2)); money += pay; level = Math.max(0.03, level - 0.34); G.banner(`+$${pay}`); G.pop(`It was ${c.D.item}!`, c.x, 4.5, c.z, 26, '#fff', 2.6, 0.5); G.music('suburb-day'); next = 2.6;
    }; P.foes.push(c); c.st = 3; G.banner('Plunge it!'); };
    return {
      state: { T, P, road: { ground, keep: keepTruck, solids, foot: (b, r) => { pushOut(b, r, solids); bounds(b, r); } }, crew, calls, get at() { return at; }, get foot() { return foot; }, get level() { return level; }, get money() { return money; } },
      update(dt, t) {
        const I = G.in, c = call(); clock += dt;
        if (next > 0 && !foot && (next -= dt) <= 0) dispatch();
        if (c && at < 5 && c.st < 4) { level += dt * (0.0085 + at * 0.0011); c.t += dt; }
        const near = c && c.st === 1 && Math.hypot(T.x - c.x, T.z - c.z) < 12;
        if (!foot) {
          if (near && I.bHit && Math.abs(T.sp) < 15) hopOut(); else if (I.bHit) Sfx.denied();
          T.drive(ended ? dt * 1.2 : dt, ended ? 0 : I.x, ended ? 1 : I.y, I.a, { ground, keep: keepTruck }); I.lookX = I.lookY = 0; if (!foot) { P.x = T.x; P.z = T.z; T.camera(dt, { solids }); if (near && Math.abs(T.sp) < 15) G.label('b', 'Hop out'); else G.label('b', ''); G.dim('b', !near); G.label('a', 'Jet'); G.label('c', ''); G.dim('a', T.pressure < 2); }
        } else {
          const home = Math.hypot(P.x - T.x, P.z - T.z) < 4.6 && c.st === 4;
          if (home && I.bHit) hopIn();
          else { P.update(dt); T.pose(dt); G.label('b', home ? 'Drive' : 'Jump'); G.label('a', 'Whack'); G.label('c', 'Spike'); G.dim('a', false); G.dim('b', false); G.zoom = damp(G.zoom, 1, 5, dt); }
          if (c.st === 2 && (c.wait -= dt) < 0 && !crew.left) plunge(c);
        }
        crew.update(dt);
        for (const q of calls) {
          if (q.geyser > 0) { q.geyser -= dt; G.burst(q.x, 0.4, q.z, 5, ['#9fe0ff', '#ffffff', '#4ab0e8'], 15, 0.35, 16); q.lid.position.y = Math.max(0, Math.sin((2.2 - q.geyser) / 2.2 * Math.PI) * 9); q.lid.rotation.x += dt * 8; if (q.geyser <= 0) q.lid.rotation.x = 0; }
          if (q.jet.visible) { q.jet.position.set(q.hx + 2, 7.2, q.hz + 1); q.jet.scale.set(1, 3.4 + Math.sin(t * 9) * 0.5, 1); if (Math.random() < 0.7) G.burst(q.hx + 2, 10.5, q.hz + 1, 2, ['#9fe0ff', '#fff'], 5, 0.3); q.sq = Math.max(0, (q.sq || 0) - dt); q.plug.scale.set(1 + q.sq, Math.max(0.3, 1 - q.sq * 1.6) * (1 + Math.sin(t * 5) * 0.08), 1 + q.sq); }
        }
        // knock things over
        const v = Math.hypot(T.vx, T.vz);
        for (const p of props) {
          if (p.gone) continue;
          if (!p.up) { if (!foot && v > 3 && Math.hypot(p.x - T.x - Math.sin(T.yaw) * 1.2, p.z - T.z - Math.cos(T.yaw) * 1.2) < 2.1) { Object.assign(p, { up: true, vx: T.vx * rand(0.7, 1.2) + rand(-4, 4), vz: T.vz * rand(0.7, 1.2) + rand(-4, 4), vy: rand(5, 11), wx: rand(-9, 9), life: 3 }); wreck++; money -= 5; G.pop(`${p.name} -$5`, p.x, 2.5, p.z, 24, '#ff9a8a', 1.1); Sfx.hit(); } continue; }
          p.life -= dt; p.vy -= 22 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.wx * dt; if (p.y < 0.2) { p.y = 0.2; p.vy *= -0.4; p.vx *= 0.7; p.vz *= 0.7; p.wx *= 0.7; }
          if (p.life < 0) { p.gone = true; p.I.hide(p.i); } else p.I.set(p.i, p.x, p.y, p.z, p.rx, 0, p.rx * 0.6, Math.min(1, p.life));
        }
        if (v > 8 && level > 0.35 && !foot && T.y < 0.3) G.burst(T.x - Math.sin(T.yaw) * 2, 0.2, T.z - Math.cos(T.yaw) * 2, 1, ['#9fe0ff', '#fff'], 5, 0.3);
        flood.position.y = damp(flood.position.y, -0.22 + level * 0.62, 2, dt); flood.material.opacity = 0.55 + Math.sin(t * 2) * 0.05;
        // guide
        const goal = foot ? (c.st === 4 ? T : c) : c && c.st === 1 ? c : at >= 5 ? { x: 0, z: -88 } : null, who = foot ? P : T; arrow.visible = beam.visible = !!goal && !ended;
        if (goal) { arrow.position.set(who.x, (who.y || 0) + (foot ? 3.2 : 5), who.z); arrow.rotation.set(0, Math.atan2(goal.x - who.x, goal.z - who.z), 0); arrow.scale.setScalar(foot ? 0.6 : 1); beam.position.set(goal.x, 0, goal.z); beam.material.opacity = 0.2 + Math.sin(t * 4) * 0.08; }
        G.stat(`$${money}\n${at < 0 ? 'On shift' : at < 5 ? `Call ${at + 1} of 5` : 'Storm drain!'}${crew.left ? `\n${crew.left} left` : ''}`);
        if (foot && P.hp < P.max) G.bar(P.hp / P.max, 'Jacob', P.hp < 50 ? '#ff5a3c' : '#4ae86a'); else G.bar(level, 'Flood level', level > 0.7 ? '#ff5a3c' : '#3fa8e0');
        if (at >= 5 && T.z < -86 && !ended) { ended = true; G.shake(0.6); G.win(money >= 1050 ? 3 : money >= 800 ? 2 : 1, `Invoice: $${money} for five calls${wreck ? `, after $${wreck * 5} in trash cans, mailboxes and gnomes` : ' and not one gnome harmed'}. Something big is down there.`); }
        if (level >= 1) G.lose(`The town went under with ${Math.max(0, at)} of 5 calls done. Use Jet on the straight roads and park close to the manhole.`);
      },
      over(dt) { if (ended) { T.drive(dt, 0, 1, true, { ground, keep: keepTruck }); } },
    };
  },
};
