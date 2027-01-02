// Jacob, part 3: an open sewer with four clogged drains, a locked gate, and a Rust Golem behind it.
import * as THREE from 'three';
import { Mold, matWorld } from '../art.js';
import { G, clamp, damp, rand, TAU } from '../engine.js';
import { Plumber, Crew, DRAINS, KEYS, SLIME, pushOut, wrench } from '../plumbing.js';

const H = 9;
// walkable areas; they overlap where they join
const AREAS = [[0, 10, 20, 20], [0, 26, 8, 16], [0, 44, 28, 24], [-20, 44, 16, 8], [-36, 44, 20, 24], [20, 44, 16, 8], [36, 44, 20, 24], [0, 82, 32, 30]].map(([x, z, w, d]) => ({ x, z, w, d }));
const GATE = { x: 0, z: 61, w: 8, d: 16 };
// [drain, area, drain position, guards]
const JOBS = [[0, 0, -7, 13, 'clog clog rat'], [1, 2, 10, 53, 'clog clog rat rat'], [2, 4, -43, 44, 'clog spit clog rat spit'], [3, 6, 43, 44, 'rat rat rat clog rat spit'], [4, 7, 0, 93, 'golem clog spit rat']];

export default {
  id: 'jacob', key: 'jacob-sewer', title: 'The Sewer Kingdom', kind: 'Sewer monster brawl', music: 'boss', expr: 'determined',
  line: '"Found the problem. The problem has teeth."',
  goal: 'Clear the sewer monsters guarding each drain, then plunge it. Four drains open the gate to the last one.',
  tip: 'Left thumb moves, drag the right side to look. Whack three times for a big hit. Spike bounces between monsters.',
  keysTip: 'WASD to move, drag to look. J or click to whack, Space to jump, K for the volleyball spike.',
  controls: { stick: true, look: true, a: 'Whack', b: 'Jump', c: 'Spike', keys: KEYS },
  build() {
    G.sky({ top: '#0b2a26', hor: '#123f39', bot: '#0b2a26', hemi: 2.3, hemiTop: '#c8f5e6', hemiBot: '#4a8a5a', sun: 1.3, sunColor: '#d8ffe8', dir: [-8, 40, 12], fog: [20, 74], shadow: 24 });
    const all = [...AREAS, GATE]; let open = false;
    const inside = (x, z, m, gate = open) => all.some(a => (a !== GATE || gate) && Math.abs(x - a.x) < a.w / 2 - m && Math.abs(z - a.z) < a.d / 2 - m);
    const brick = (c1, c2, rx, ry) => G.tex(128, 128, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { g.fillStyle = c2[(i * 3 + j * 5 + 8) % 4]; g.fillRect(i * 64 + (j % 2) * 32 + 3, j * 32 + 3, 58, 26); } }, [rx, ry]);
    const wallM = new THREE.MeshLambertMaterial({ map: brick('#123f3a', ['#37877a', '#3d9486', '#31796d', '#429d8e'], 1, 3.5) }), floorT = brick('#1e3a38', ['#587a74', '#628680', '#50706a', '#5a7f7a'], 1, 1);
    // floors, and a wall panel wherever an edge is not open to the next area
    const panels = [], arches = new Mold();
    all.forEach((a, k) => {
      const t = floorT.clone(); t.repeat.set(a.w / 4, a.d / 4); t.needsUpdate = true;
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(a.w, a.d).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: t })); fl.position.set(a.x, k * 0.004, a.z); fl.receiveShadow = true; G.scene.add(fl);
      for (const s of [-1, 1]) { for (let u = -a.w / 2 + 1; u < a.w / 2; u += 2) { const x = a.x + u, z = a.z + s * a.d / 2; if (!inside(x, z + s * 0.1, 0, true)) panels.push([x, z + s * 0.15, 0]); } for (let u = -a.d / 2 + 1; u < a.d / 2; u += 2) { const x = a.x + s * a.w / 2, z = a.z + u; if (!inside(x + s * 0.1, z, 0, true)) panels.push([x + s * 0.15, z, Math.PI / 2]); } }
      for (let u = -a.w / 2; u <= a.w / 2 + 0.1; u += a.w > 20 ? 7 : 5) { arches.box(a.x + u, H - 0.3, a.z, 0.7, 0.8, a.d, '#2a6a5e'); }
      arches.box(a.x, H + 0.3, a.z, a.w + 0.6, 0.4, a.d + 0.6, '#1a4a42');
    });
    const PI = G.inst(new THREE.BoxGeometry(2, H, 0.3), panels.length, { mat: wallM, cast: false }); panels.forEach(([x, z, r], i) => PI.set(i, x, H / 2, z, 0, r, 0));
    const w = new Mold(), solids = [], goo = [], V = '#c87f3a';
    const pipe = (x0, z0, x1, z1, y, r, c) => { const l = Math.hypot(x1 - x0, z1 - z0); w.rod((x0 + x1) / 2, y, (z0 + z1) / 2, r, r, l, c, x0 === x1 ? { rx: Math.PI / 2 } : { rz: Math.PI / 2 }); for (let i = 0; i <= l; i += 4) w.rod(x0 + (x1 - x0) * i / l, y, z0 + (z1 - z0) * i / l, r * 1.25, r * 1.25, 0.3, '#8a5a2c', x0 === x1 ? { rx: Math.PI / 2 } : { rz: Math.PI / 2 }); };
    pipe(-9.3, 0, -9.3, 20, 5.5, 0.4, V); pipe(9.3, 0, 9.3, 20, 3.6, 0.55, '#7a8c96'); pipe(-13.4, 32, -13.4, 40, 4, 0.5, V); pipe(13.3, 32, 13.3, 40, 5.5, 0.5, '#7a8c96'); pipe(-46, 32.7, -26, 32.7, 4.4, 0.6, V); pipe(26, 55.3, 46, 55.3, 4.8, 0.6, '#7a8c96'); pipe(-16, 67.6, -4, 67.6, 5, 0.6, V); pipe(-15.3, 68, -15.3, 96, 6, 0.5, '#7a8c96'); pipe(15.3, 68, 15.3, 96, 4, 0.7, V);
    const crate = (x, z, s, h = s) => { w.box(x, h / 2, z, s, h, s, '#9a7040').box(x, h / 2, z, s + 0.06, h * 0.14, s + 0.06, '#6a4a28').box(x, h - 0.06, z, s + 0.06, 0.12, s + 0.06, '#6a4a28'); solids.push({ x, y: h, z, w: s, d: s, h }); };
    const drum = (x, z, h, c = '#4a86a8') => { w.rod(x, h / 2, z, 0.8, 0.8, h, c).rod(x, h * 0.33, z, 0.85, 0.85, 0.12, '#2a4a5a').rod(x, h * 0.72, z, 0.85, 0.85, 0.12, '#2a4a5a'); solids.push({ x, y: h, z, r: 0.8, h, w: 1.6, d: 1.6 }); };
    const shelf = (x, z, ww, d, y) => { w.rod(x, y - 0.35, z, 0.5, 0.5, Math.max(ww, d), V, ww > d ? { rz: Math.PI / 2 } : { rx: Math.PI / 2 }).box(x, y - 0.06, z, ww, 0.12, d, '#8a929c'); solids.push({ x, y, z, w: ww, d, h: 0.6, high: 1 }); };
    crate(7.5, 15, 1.4); crate(8, 17.4, 2.2); shelf(5, 18.6, 3, 1.6, 3.6); drum(-7.8, 4, 1.5); drum(-11.5, 34.5, 1.4); crate(-11.4, 37.3, 2.4); shelf(-11, 41, 2.6, 2.4, 3.8); drum(11.5, 34, 1.6, '#a85a4a'); crate(-28, 54, 1.5); crate(-30.2, 54.2, 2.6); shelf(-34, 54, 3.4, 2, 4.1); drum(-44, 35, 1.6); crate(28, 34, 1.5); crate(30.3, 33.6, 2.6); shelf(34.4, 34, 3.4, 2, 4.1); drum(44, 53.5, 1.5, '#a85a4a'); crate(-12.5, 71, 1.5); crate(-13.6, 73.6, 2.7); shelf(-13, 78.6, 2.6, 4, 4.3); crate(13, 92, 2); drum(13, 72, 1.6);
    for (const [x, z, ww, d] of [[0, 27, 8, 3], [0, 40, 12, 3], [-36, 39, 9, 3], [36, 49, 9, 3], [-7, 82, 3, 12], [7, 82, 3, 12]]) { goo.push({ x, z, w: ww, d }); w.box(x, 0.03, z, ww + 0.7, 0.05, d + 0.7, '#2c4a44'); }
    const gooM = new THREE.MeshBasicMaterial({ color: '#5ae04a' }); for (const q of goo) { const m = new THREE.Mesh(new THREE.PlaneGeometry(q.w, q.d).rotateX(-Math.PI / 2), gooM); m.position.set(q.x, 0.07, q.z); G.scene.add(m); }
    for (const [x, z] of [[-9.8, 10], [9.8, 6], [-13.8, 50], [13.8, 50], [-36, 55.8], [36, 32.2], [-15.8, 88], [15.8, 82], [-36, 32.2], [36, 55.8]]) { w.box(x, 6.4, z, 0.5, 0.5, 0.5, '#fff6b8').box(x, 6.75, z, 0.8, 0.16, 0.8, '#3a3a44'); }
    G.add(w, matWorld); G.add(arches, matWorld, false);
    const gm = new Mold(); for (let i = -4; i < 5; i++) gm.rod(i * 0.95, 3, 0, 0.16, 0.16, 6, '#e8742a'); gm.box(0, 1.4, 0, 8.4, 0.35, 0.3, '#b85a1c').box(0, 4.6, 0, 8.4, 0.35, 0.3, '#b85a1c').add(new THREE.TorusGeometry(0.9, 0.16, 6, 18), '#e8322a', 0, 3, 0.3); const gate = G.add(gm); gate.position.set(0, 0, 56.3);

    const P = new Plumber({ dist: 7.4, pitch: 0.42, clip: true }); P.solids.push({ x: 0, y: 0, z: 46, w: 200, d: 200, h: 1 }, ...solids); P.place(0, 0, 8.2, 0);
    const hold = (b, r) => {
      if (inside(b.x, b.z, r)) { b.ox = b.x; b.oz = b.z; return; }
      if (b.ox === undefined) { b.ox = b.x; b.oz = b.z; return; }
      if (inside(b.x, b.oz, r)) b.z = b.oz; else if (inside(b.ox, b.z, r)) b.x = b.ox; else { b.x = b.ox; b.z = b.oz; } b.ox = b.x; b.oz = b.z;
    };
    P.keep = hold; const low = solids.filter(s => !s.high), crew = new Crew(P, (b, r) => { pushOut(b, r, low); hold(b, r); });
    const cam = new THREE.Vector3(), eye = new THREE.Vector3(); let camK = 1;
    P.camFix = dt => { eye.set(P.cx, P.cy, P.cz); cam.copy(G.camera.position); let k = 1; for (; k > 0.2; k -= 0.06) if (inside(eye.x + (cam.x - eye.x) * k, eye.z + (cam.z - eye.z) * k, 0.45)) break; camK = damp(camK, k, k < camK ? 20 : 4, dt); G.camera.position.lerpVectors(eye, cam, Math.min(camK, k + 0.06)); G.camera.position.y = clamp(G.camera.position.y + (1 - camK) * 1.6, 0.4, H - 0.9); G.camera.lookAt(eye.x, eye.y + 0.1, eye.z); };
    const lamp = new THREE.PointLight('#fff0c0', 50, 22, 1.5); G.scene.add(lamp);

    const jobs = JOBS.map(([d, a, x, z, guards]) => {
      const D = DRAINS[d], m = new Mold().rod(0, 6, 0, 1.05, 1.05, 6.4, '#8a98a4').rod(0, 2.9, 0, 1.35, 1.35, 0.5, '#5f6c78').rod(0, 5.5, 0, 1.25, 1.25, 0.35, '#5f6c78').rod(0, 0.06, 0, 1.6, 1.6, 0.14, '#3a4a50'), o = { D, a: AREAS[a], x, z, y: 0, r: 1, tall: 3.2, hp: 6, st: 0, guards: guards.split(' ') };
      for (let i = -2; i < 3; i++) m.box(i * 0.5, 0.14, 0, 0.1, 0.06, 2.6, '#14201f'); G.add(m).position.set(x, 0, z);
      const c = new Mold().ball(0, 0, 0, 1.15, '#6fae3c', { s: [1, 1.1, 1] }).ball(0.6, -0.5, 0.4, 0.55, '#8ccb50').ball(-0.6, -0.3, 0.5, 0.6, '#4c8a30').ball(0, -1, 0, 0.5, '#8ccb50').ball(-0.4, 0.2, -0.8, 0.6, '#8ccb50').box(0.3, -0.5, 0.95, 0.5, 0.3, 0.1, D.color, { rz: 0.4 }).box(-0.8, 0, -0.6, 0.4, 0.5, 0.12, '#fff', { ry: 1 }); o.plug = G.add(c); o.plug.position.set(x, 2, z);
      const s = G.sign(`${D.who.toUpperCase()}'S\n${D.what.toUpperCase()}`, 3.6, 1.6, D.color, '#fff', 0.74), toC = Math.atan2(o.a.x - x, (a === 7 ? 70 : a === 2 ? 40 : o.a.z) - z); s.position.set(x + Math.sin(toC) * 1.4, 4.6, z + Math.cos(toC) * 1.4); s.rotation.y = toC; G.scene.add(s);
      o.fall = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 2.9, 14, 1, true), new THREE.MeshLambertMaterial({ color: '#8adcff', transparent: true, opacity: 0.75, side: THREE.DoubleSide })); o.fall.position.set(x, 1.45, z); o.fall.visible = false; G.scene.add(o.fall);
      const post = { x, y: 9, z, r: 0.9, h: 9 }; P.solids.push(post); low.push({ x, z, w: 1.6, d: 1.6 });
      o.hurt = () => { o.hp--; o.sq = 0.3; G.burst(x, 1.6, z, 12, SLIME, 6, 0.2); G.pop(['KA-PLUNGE!', 'Glorp!', 'Almost!', 'Gurgle...', 'Plunge!', 'Splorp!'][o.hp], x, 3.3, z, 32, '#ffd24a'); if (o.hp <= 0) pop(o); };
      return o;
    });
    const beacon = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.6, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffd24a', depthTest: false })); beacon.renderOrder = 9; G.scene.add(beacon);
    const GOLD = [[7.5, 2.1, 15], [5, 4.3, 18.6], [-7.8, 2.2, 4], [0, 2.4, 27], [-11, 4.5, 41], [-11.4, 3.1, 37.3], [11.5, 2.3, 34], [-20, 0.9, 44], [-34, 4.8, 54], [-44, 2.3, 35], [20, 0.9, 44], [34.4, 4.8, 34], [44, 2.2, 53.5], [-13, 5, 78.6], [13, 2.7, 92]].map(([x, y, z]) => ({ x, y, z, on: true })), WI = G.inst(wrench(), GOLD.length);
    const lake = new THREE.Mesh(new THREE.PlaneGeometry(130, 130).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#4ab8f0', transparent: true, opacity: 0.7 })); lake.position.set(0, -1, 46); G.scene.add(lake);
    let got = 0, done = 0, now = null, clock = 0, ended = false; const guide = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 4).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd24a', depthTest: false })); guide.renderOrder = 9; G.scene.add(guide);
    function pop(o) {
      o.st = 3; o.dead = true; P.foes.splice(P.foes.indexOf(o), 1); o.plug.visible = false; o.fall.visible = true; done++; now = null; P.hp = P.max; Sfx.buy(); G.shake(0.5); G.slow(0.25, 0.3); G.burst(o.x, 2, o.z, 50, ['#9fe0ff', '#fff', '#4ab0e8'], 9, 0.3); G.banner(`${o.D.who}'s ${o.D.what} is clear!`); G.pop(`It was ${o.D.item}!`, o.x, 3.6, o.z, 24, '#fff', 2.8, 0.4);
      if (done === 4) G.later(2, () => { open = true; Sfx.creak(); G.shake(0.5); G.banner('The gate is open!'); });
      if (done === 5) { ended = true; G.later(2.2, () => G.win(1 + (got >= 10 ? 1 : 0) + (P.ko === 0 ? 1 : 0), `Five drains running, ${crew.beaten} sewer monsters plunged, ${got} of 15 gold wrenches${P.ko ? ` and ${P.ko} knockout${P.ko > 1 ? 's' : ''}` : ' and never knocked out'}. But something enormous is still gurgling.`)); }
    }
    P.onKo = () => { G.banner('Shake it off!'); P.hp = P.max; P.safe = 3; const a = now ? now.a : AREAS[0]; P.place(a.x - Math.sign(a.x) * (a.w / 2 - 2), 0, a.x ? a.z : a.z - a.d / 2 + 2, a.x ? Math.sign(a.x) * Math.PI / 2 : 0); P.ox = undefined; };
    function grab(i) { const g = GOLD[i]; g.on = false; got++; WI.hide(i); Sfx.coin(); G.burst(g.x, g.y, g.z, 10, ['#ffd24a', '#fff2c0'], 4, 0.12); G.pop(`${got} of 15`, g.x, g.y + 0.8, g.z, 24, '#ffd24a'); }
    return {
      state: { P, crew, jobs, GOLD, grab, set open(v) { open = v; }, get open() { return open; }, get done() { return done; }, get got() { return got; } },
      update(dt, t) {
        clock += dt; P.update(dt); crew.update(dt);
        if (P.y < 0.08 && goo.some(q => Math.abs(P.x - q.x) < q.w / 2 && Math.abs(P.z - q.z) < q.d / 2)) { G.burst(P.x, 0.2, P.z, 14, SLIME, 6, 0.2); P.vy = 9.5; P.on = null; P.hop = false; if (P.safe <= 0) { P.hp -= 10; P.safe = 0.5; P.calm = 0; Sfx.hurt(); G.pop('Ew!', P.x, 2.4, P.z, 30, '#b8f07a'); if (P.hp <= 0) { P.ko++; P.onKo(); } } }
        for (const o of jobs) {
          if (o.st === 0 && clock > 1 && !now && !(o === jobs[4] && !open) && Math.abs(P.x - o.a.x) < o.a.w / 2 - 1.5 && Math.abs(P.z - o.a.z) < o.a.d / 2 - 1.5) { o.st = 1; now = o; o.wait = 0.3 * o.guards.length + 0.4; G.banner(o.guards[0] === 'golem' ? 'Rust Golem!' : 'Sewer monsters!'); Sfx.screech(); o.guards.forEach((k, i) => G.later(i * 0.3, () => { const a = i / o.guards.length * TAU, r = 3.4; crew.spawn(k, o.x + (o.a.x - o.x) * 0.45 + Math.cos(a) * r, o.z + ((o.a.d > 26 ? 84 : o.a.z) - o.z) * 0.45 + Math.sin(a) * r, { vy: 8 }); })); }
          else if (o.st === 1 && (o.wait -= dt) < 0 && !crew.left) { o.st = 2; P.foes.push(o); G.banner('Plunge it!'); }
          if (o.st === 2) { o.sq = Math.max(0, (o.sq || 0) - dt); o.plug.scale.set(1 + o.sq, 1 - o.sq * 1.4, 1 + o.sq); o.plug.rotation.z = Math.sin(t * 22) * 0.05 * (7 - o.hp); } else if (o.st < 2) o.plug.scale.setScalar(1 + Math.sin(t * 2.5 + o.x) * 0.05);
          if (o.st === 3) { o.fall.rotation.y = t * 3; if (Math.random() < 0.5) G.burst(o.x, 0.2, o.z, 1, ['#9fe0ff', '#fff'], 4, 0.25); }
        }
        if (open && gate.position.y < 6.2) gate.position.y += dt * 3;
        GOLD.forEach((g, i) => { if (!g.on) return; if (Math.hypot(P.x - g.x, P.z - g.z) < 1.1 && g.y > P.y - 0.6 && g.y < P.y + 2.4) grab(i); else WI.set(i, g.x, g.y + Math.sin(t * 2.5 + i) * 0.1, g.z, 0, t * 2.4 + i, 0, 1.3); });
        // point at what matters next
        const todo = now || jobs.filter(o => o.st < 3 && (o !== jobs[4] || open)).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; beacon.visible = guide.visible = !!todo && !ended;
        if (todo) { beacon.position.set(todo.x, 3.9 + Math.sin(t * 4) * 0.15, todo.z); beacon.rotation.y = t * 2; const f = crew.left ? P.near(99) : null; let gx = f ? f.x : todo.x, gz = f ? f.z : todo.z; if (!f && Math.abs(todo.x) > 20 && Math.abs(P.x) < 14 && Math.abs(P.z - 44) > 4) { gx = 0; gz = 44; } else if (!f && todo.z > 90 && P.z < 54 && Math.abs(P.x) > 3) { gx = Math.abs(P.x) > 14 ? Math.sign(P.x) * 10 : 0; gz = Math.abs(P.x) > 14 ? 44 : 52; } guide.position.set(P.x, P.y + 2.7, P.z); guide.rotation.y = Math.atan2(gx - P.x, gz - P.z); guide.visible = Math.hypot(gx - P.x, gz - P.z) > 5; }
        if (ended) lake.position.y = damp(lake.position.y, 1.1, 1.2, dt);
        gooM.color.setHSL(0.31, 0.72, 0.5 + Math.sin(t * 3) * 0.06); lamp.position.set(P.x, 4.5, P.z);
        G.stat(`${done} of 5 drains\n${got} of 15 wrenches${crew.left ? `\n${crew.left} left` : ''}`); G.bar(P.hp / P.max, 'Jacob', P.hp < 50 ? '#ff5a3c' : '#4ae86a');
        if (P.ko >= 5) G.lose(`${done} of 5 drains cleared. Keep moving, jump the golem's shockwave, and finish with the third whack.`);
      },
    };
  },
};
