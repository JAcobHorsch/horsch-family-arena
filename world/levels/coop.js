// The fire run. Two people on one device (Jacob drives, Tim hoses), or up to four phones with two trucks.
import * as THREE from 'three';
import { Mold, Person, matWorld } from '../art.js';
import { G, $, clamp, damp, rand, pick, wrap, TAU } from '../engine.js';
import { Truck } from '../plumbing.js';
import { buildTown } from '../town.js';
import { nameOf } from '../cast.js';

const WN = 220, TIME = 150, HALF = Math.PI / 2;

// Who is playing, when more than one phone is. Null means everyone shares this device.
// { me, host, players: { id: { who, form } }, seats: [driver, hose, driver, hose], stream(msg), ended(n, text) }
let crew = null;
export function setCrew(c) { crew = c; }
const r2 = v => Math.round(v * 100) / 100, num = v => (Number.isFinite(v) ? v : 0);

const COOP = {
  id: 'tim', key: 'coop', title: 'Co-op Fire Run', kind: 'Two players, one truck', music: 'boss', expr: 'determined',
  line: '"You drive. I spray. Nobody brakes."',
  goal: 'One of you drives the HM truck. The other rides on the roof and works the hose. Keep Horschville from burning for two and a half minutes.',
  tip: 'Sharing a phone or tablet: the left half drives, the right half aims the hose. Drive past hydrants to refill the tank.',
  keysTip: 'Two controllers work best on a TV. Or share the keyboard: WASD drives, Space is the jet boost, and the arrow keys aim the hose. With one controller, the right stick is the hose.',
  controls: { stick: true, two: true, a: 'Jet' },
  build() {
    G.sky({ top: '#4a3a7a', hor: '#ff9a5a', fog: [80, 250], clouds: 55, cloudTint: '#ffc0a0', shadow: 34, sunColor: '#ffc08a', hemi: 1.9 });
    const net = crew, seats = net ? net.seats : ['me', 'me2', null, null], me = net ? net.me : 'me', boss = !net || net.host, NT = seats[2] ? 2 : 1, town = buildTown({ fixed: true });
    const person = id => { if (!net) return G.person(id === 'me' ? 'jacob' : 'tim'); const p = net.players[id], q = new Person(p.who, p.form); G.scene.add(q.root); return q; };
    const mine = Math.max(0, seats.indexOf(me)) >> 1;
    const fleet = Array.from({ length: NT }, (_, k) => { const T = new Truck(0, k ? -25 : 25, HALF); return Object.assign(T, { k, aim: T.yaw, tank: 100, full: true, dry: 0, acc: 0, on: false, net: null, crewKey: '' }); }), T = fleet[mine];
    // puts people where the seats say, and again whenever somebody drops out
    function board(t) {
      const d = seats[t.k * 2], h = seats[t.k * 2 + 1], key = `${d}|${h}`; if (t.crewKey === key) return; t.crewKey = key;
      if (t.driver) { t.driver.root.removeFromParent(); t.driver = null; } if (t.man) { t.man.root.removeFromParent(); t.man = null; } if (t.tag) { t.tag.removeFromParent(); t.tag = null; }
      t.g.visible = !!d; if (!d) return; t.seat(person(d), true); if (!h) { t.gun = t.gun || new Mold().rod(0, 0.5, 0, 0.3, 0.4, 0.9, '#e8322a').rod(0, 1, 0.6, 0.12, 0.2, 1.5, '#c9ccd8', { rx: HALF }).mesh(matWorld); t.gun.position.set(0, 3.15, -1.3); t.body.add(t.gun); } else { if (t.gun) t.gun.removeFromParent(); t.man = person(h); t.body.add(t.man.root); t.man.root.position.set(0, 3.15, -1.3); t.man.root.scale.setScalar(0.9); }
      if (t !== T) { const names = [d, h].filter(Boolean).map(id => nameOf(net.players[id].who)).join(' + '); t.tag = G.sign(names, Math.max(4, names.length * 0.42), 1.2, '#14101a', '#ffd24a', 0.7); G.scene.add(t.tag); }
    }
    fleet.forEach(board);
    const homes = town.plots.filter(p => p.solid && !['shop', 'party', 'coop'].includes(p.id)).map((p, i) => ({ ...p, i, heat: 0, wet: 0 }));
    const flame = G.inst(new Mold().cone(0, 0.9, 0, 0.75, 1.8, '#ffffff').ball(0, 0.25, 0, 0.66, '#ffffff'), homes.length * 7, { tint: true, cast: false, mat: new THREE.MeshBasicMaterial({ vertexColors: true }) });
    const ND = WN * NT, water = G.inst(new THREE.SphereGeometry(0.2, 6, 5), ND, { cast: false, mat: new THREE.MeshLambertMaterial({ color: '#8fe0ff', emissive: '#2a7ab0' }) }), drops = Array.from({ length: ND }, () => ({ l: 0 })); let wi = 0;
    const hyd = new Mold().rod(0, 0.5, 0, 0.28, 0.34, 1, '#e8322a').ball(0, 1.05, 0, 0.3, '#e8322a').rod(0, 0.7, 0, 0.14, 0.14, 0.95, '#ffd24a', { rz: HALF }); for (const h of town.hydrants) { G.add(hyd).position.set(h.x, 0, h.z); h.ring = new THREE.Mesh(new THREE.RingGeometry(4.4, 5, 32).rotateX(-HALF), new THREE.MeshBasicMaterial({ color: '#4adbe8', transparent: true, opacity: 0.6, depthWrite: false })); h.ring.position.set(h.x, 0.1, h.z); G.scene.add(h.ring); }
    // embers on legs, on their way to start something
    const impM = new Mold().ball(0, 0.6, 0, 0.55, '#ff6a2a').cone(0, 1.35, 0, 0.45, 1, '#ffb02c').cone(-0.3, 1.1, 0, 0.2, 0.6, '#ff8a2a', { rz: 0.4 }).cone(0.3, 1.1, 0, 0.2, 0.6, '#ff8a2a', { rz: -0.4 }).box(0, 0.45, 0.5, 0.4, 0.12, 0.08, '#3a0a0a'); for (const s of [-1, 1]) impM.ball(s * 0.2, 0.72, 0.45, 0.13, '#fff').ball(s * 0.18, 0.71, 0.55, 0.07, '#14101a').rod(s * 0.22, 0.1, 0, 0.09, 0.09, 0.3, '#8a2a1a');
    const IN = 18, imps = G.inst(impM, IN), imp = Array.from({ length: IN }, () => ({ on: false, x: 0, z: 0, a: 0, ph: rand(0, 6) }));
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.7, 4).rotateX(HALF), new THREE.MeshBasicMaterial({ color: '#ff7a2c', depthTest: false })); arrow.renderOrder = 9; G.scene.add(arrow);
    let time = TIME, health = 100, put = 0, squish = 0, next = 1.5, nextImp = 12, wave = 0, back = false, sendT = 0, tipT = 9, seq = 0, seen = -1; const queue = [];
    // things that happen once, shown on every phone. The host decides; the others are told.
    const SHOW = {
      fire(i) { const h = homes[i]; if (!h) return; Sfx.special(); G.pop('FIRE!', h.px, 6, h.pz, 34, '#ff8a4a'); },
      safe(i) { const h = homes[i]; if (!h) return; Sfx.buy(); G.pop(`${nameOf(h.id)}'s place is safe!`, h.px, 6, h.pz, 30, '#8fe0ff', 1.4); G.burst(h.px - h.dx * 4, 4, h.pz - h.dz * 4, 24, ['#fff', '#c8d8e8'], 5, 0.5, -3); },
      imp(x, z, w) { Sfx.hit(); G.pop(['Psssh!', 'SQUISH!', 'Splat!', 'Bye-bye!'][w] || 'Splat!', x, 3, z, 32, '#ffd24a'); G.burst(x, 0.8, z, 16, ['#ff7a2c', '#ffd24a', '#fff'], 6, 0.25); },
      lit(x, z) { G.burst(x, 1, z, 14, ['#ff7a2c', '#ffd24a'], 6, 0.3); },
      draft() { G.banner('BACKDRAFT!'); Sfx.heavy(); },
      full(k) { const t = fleet[k]; if (t) { if (t === T) Sfx.coin(); G.pop('Tank full!', t.x, 6, t.z, 32, '#8fe0ff'); } },
    };
    const tell = (n, ...a) => { SHOW[n](...a); if (net) queue.push([n, ...a.map(r2)]); };
    const ignite = h => { h.heat = 0.35; tell('fire', h.i); };
    const douse = (q, w) => { q.on = false; squish++; tell('imp', q.x, q.z, w); };
    const over = (n, text) => { if (net) net.ended(n, text); if (n) G.win(n, text); else G.lose(text); };

    /* who is running which truck: the driver's phone moves it, the hose player's phone aims it, and the host does the rest */
    const pack = t => [r2(t.x), r2(t.y), r2(t.z), r2(t.yaw), r2(t.vx), r2(t.vz), r2(t.steer), r2(t.sp), t.jet ? 1 : 0];
    const unpack = (t, a) => { if (!Array.isArray(a) || a.length < 9) return; const v = a.map(num); t.net = { x: clamp(v[0], -99, 99), y: clamp(v[1], -2, 30), z: clamp(v[2], -99, 99), yaw: v[3], vx: clamp(v[4], -50, 50), vz: clamp(v[5], -50, 50), steer: clamp(v[6], -1, 1), sp: clamp(v[7], -50, 50), jet: !!v[8] }; };
    function follow(t, dt) {
      const n = t.net; if (!n) { t.pose(dt); return; } n.x += n.vx * dt; n.z += n.vz * dt;
      const far = Math.hypot(n.x - t.x, n.z - t.z) > 10, k = far ? 60 : 13; t.x = damp(t.x, n.x, k, dt); t.y = damp(t.y, n.y, k, dt); t.z = damp(t.z, n.z, k, dt); t.yaw += wrap(n.yaw - t.yaw) * (1 - Math.exp(-dt * k)); t.vx = n.vx; t.vz = n.vz; t.steer = n.steer; t.sp = n.sp; t.jet = n.jet;
      if (n.jet) G.burst(t.x - Math.sin(t.yaw) * 3.2, t.y + 0.7, t.z - Math.cos(t.yaw) * 3.2, 1, ['#7ad8ff', '#ffffff'], 3, 0.3, 3); t.pose(dt);
    }
    const keep = (b, r) => { town.keep(b, r); if (b !== T) return; for (const o of fleet) if (o !== b && o.g.visible) { const dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz) || 1; if (d < 3.6) { b.x += dx / d * (3.6 - d); b.z += dz / d * (3.6 - d); b.bump(dx / d, dz / d); } } };
    return {
      state: { T, fleet, homes, imp, town, seats, get tank() { return T.tank; }, get health() { return health; }, get put() { return put; }, get time() { return time; } },
      start() { const s = this.seat = seats.indexOf(me); $('bA').classList.toggle('off', !!(s & 1) && !!net); G.banner(!net ? 'Driver ready? Hose ready?' : s & 1 ? 'You have the hose!' : seats[s + 1] ? 'You are driving!' : 'You drive, it sprays!'); },
      // messages from the other phones
      hear(from, m) {
        if (boss) { if (m.k !== 'i') return; const s = seats.indexOf(from); if (s < 0) return; const t = fleet[s >> 1]; if (!t) return; if (!(s & 1)) unpack(t, m.t); if ((s & 1 || !seats[s + 1]) && Array.isArray(m.h)) { t.aimTo = num(m.h[0]); t.on = !!m.h[1]; } return; }
        if (m.k !== 's' || !Array.isArray(m.tr) || !Array.isArray(m.ho) || !Array.isArray(m.im)) return;
        if (Array.isArray(m.ev)) for (const e of m.ev) if (Array.isArray(e) && Object.hasOwn(SHOW, e[0])) SHOW[e[0]](...e.slice(1).map(num));
        if (num(m.n) <= seen) return; seen = num(m.n); time = num(m.ti); health = num(m.he); put = num(m.pu);
        m.tr.slice(0, NT).forEach((a, k) => { const t = fleet[k]; if (!Array.isArray(a)) return; if (seats[k * 2] !== me) unpack(t, a[0]); t.tank = num(a[3]); if (!t.hoseMine) { t.aimTo = num(a[1]); t.on = !!a[2]; } });
        homes.forEach((h, i) => { h.heat = clamp(num(m.ho[i]) / 100, 0, 1); });
        imp.forEach((q, i) => { const a = m.im[i]; if (!Array.isArray(a)) { q.on = false; return; } q.tx = num(a[0]); q.tz = num(a[1]); q.a = num(a[2]); if (!q.on) { q.x = q.tx; q.z = q.tz; q.on = true; } });
      },
      update(dt, t) {
        const I = G.in; time -= dt; fleet.forEach(board); if (net && this.seat !== undefined && seats.indexOf(me) !== this.seat) this.start();
        for (const o of fleet) {
          if (!o.g.visible) continue; const driving = seats[o.k * 2] === me, hose = seats[o.k * 2 + 1], auto = !hose, aiming = net ? hose === me || (auto && driving) : true; o.hoseMine = aiming;
          if (driving) { const use = !net || !(seats.indexOf(me) & 1); o.drive(dt, use ? I.x : 0, use ? I.y : 0, use && I.a, { ground: town.ground, keep }); G.dim('a', o.pressure < 2); } else follow(o, dt);
          // the hose: pushing the stick points it across the screen, and it leans toward whatever is burning there
          const hx = net ? I.x : I.x2, hy = net ? I.y : I.y2, push = Math.hypot(hx, hy) > 0.25, cam = Math.atan2(o.kx || 0, o.kz || 1); let want = aiming ? o.aim : o.aimTo === undefined ? o.aim : o.aimTo, reach = 15, tgt = null, bs = 1e9, go = aiming ? (auto ? false : net ? push : I.a2) : o.on;
          if (aiming && !auto && push) want = cam - Math.atan2(hx, hy);
          const wide = aiming && auto ? 9 : 0.62, see = (x, z, y) => { const d = Math.hypot(x - o.x, z - o.z), off = Math.abs(wrap(Math.atan2(x - o.x, z - o.z) - want)); if (d < (auto ? 21 : 27) && off < wide) { const s = d + (auto ? 0 : off * 16); if (s < bs) { bs = s; tgt = { x, z, y }; reach = d; } } };
          for (const h of homes) if (h.heat > 0) see(h.px - h.dx * 4, h.pz - h.dz * 4, 3.4); for (const q of imp) if (q.on) see(q.x, q.z, 0.7);
          if (aiming && auto) go = !!tgt; if (tgt) want = Math.atan2(tgt.x - o.x, tgt.z - o.z);
          o.aim += wrap(want - o.aim) * (1 - Math.exp(-dt * 14)); if (aiming) o.on = go; const on = go && o.tank > 0;
          if (o.man) { o.man.root.rotation.y = o.aim - o.yaw; o.man.pose(dt, t, { speed: 0, spikeT: -1, set: { ar: -1.5, al: -1.5, arz: 0.28, alz: -0.28, tx: on ? -0.15 : 0.1, lr: 0.3, ll: -0.3 } }); } else if (o.gun) o.gun.rotation.y = o.aim - o.yaw;
          if (on) {
            if (boss) o.tank = Math.max(0, o.tank - dt * (auto ? 10 : 8)); o.acc += dt * (auto ? 46 : 62); const y0 = o.y + 4.3, v = 24, ty = tgt ? tgt.y : 0.5, tt = Math.max(0.15, reach / v), vy = (ty - y0) / tt + 9 * tt;
            while (o.acc > 1) { o.acc--; Object.assign(drops[wi], { x: o.x + Math.sin(o.aim) * 1.4, y: y0, z: o.z + Math.cos(o.aim) * 1.4, vx: Math.sin(o.aim) * v + o.vx * 0.15 + rand(-0.9, 0.9), vy: vy + rand(-0.7, 0.7), vz: Math.cos(o.aim) * v + o.vz * 0.15 + rand(-0.9, 0.9), l: 1.9 }); wi = (wi + 1) % ND; } if (o === T && Math.random() < 0.12) Sfx.step();
          } else if (go && o === T && (o.dry -= dt) <= 0) { o.dry = 1.2; Sfx.denied(); G.pop('Empty! Find a hydrant!', o.x, 6, o.z, 30, '#8fe0ff'); }
          if (o.tag) { o.tag.position.set(o.x, o.y + 7, o.z); o.tag.quaternion.copy(G.camera.quaternion); const far = o.tag.position.distanceTo(G.camera.position); o.tag.visible = far > 9; o.tag.scale.setScalar(clamp(far / 48, 0.2, 1.5)); }
          for (const h of town.hydrants) if (Math.hypot(o.x - h.x, o.z - h.z) < 5.6 && o.tank < 100) { if (boss) o.tank = Math.min(100, o.tank + dt * 62); G.burst(h.x, 1, h.z, 2, ['#8fe0ff', '#fff'], 6, 0.2); }
          if (boss) { if (!o.full && o.tank >= 100) { o.full = true; tell('full', o.k); } if (o.tank < 90) o.full = false; }
        }
        T.camera(dt, { solids: town.solids, dist: innerWidth < innerHeight ? 17 : 14, high: 8 });
        for (const h of town.hydrants) { h.ring.material.opacity = T.tank < 40 ? 0.55 + Math.sin(t * 8) * 0.35 : 0.35; h.ring.material.color.set(T.tank < 40 ? '#ffffff' : '#4adbe8'); }
        for (let i = 0; i < ND; i++) {
          const d = drops[i]; if (d.l <= 0) continue; d.l -= dt; d.vy -= 18 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; let hit = d.y < 0.05;
          for (const h of homes) if (Math.abs(d.x - h.x) < h.solid.w / 2 + 0.4 && Math.abs(d.z - h.z) < h.solid.d / 2 + 0.4 && d.y < 8) { hit = true; if (boss && h.heat > 0) { h.heat -= 0.011; h.wet = 1; if (h.heat <= 0) { h.heat = 0; h.cool = 14; put++; tell('safe', h.i); } } break; }
          for (const q of imp) if (q.on && Math.hypot(d.x - q.x, d.z - q.z) < 1.1 && d.y < 2.2) { hit = true; if (boss && (q.hp -= 0.12) <= 0) douse(q, 0); break; }
          if (hit) { d.l = 0; water.hide(i); if (Math.random() < 0.2) G.burst(d.x, Math.max(0.1, d.y), d.z, 1, ['#8fe0ff', '#fff'], 3, 0.14); } else if (d.l <= 0) water.hide(i); else water.set(i, d.x, d.y, d.z, Math.atan2(-d.vy, Math.hypot(d.vx, d.vz)), Math.atan2(d.vx, d.vz), 0, 1, 1, 2.4);
        }
        if (boss) {
          // what goes wrong next. A second truck means trouble comes faster, spread around both of them.
          const busy = NT > 1 ? 1.6 : 1, near = (h, o) => Math.hypot(h.px - o.x, h.pz - o.z), live = fleet.filter(o => o.g.visible);
          next -= dt * busy; if (next <= 0 && time > 6) { wave++; next = Math.max(8.5, 14 - wave * 0.45 / busy); const o = live[wave % live.length], c = homes.filter(h => h.heat <= 0 && !(h.cool > 0)).sort((a, b) => near(a, o) - near(b, o)); const n = !back && time < 45 ? 2 + NT : 1; if (n > 1) { back = true; tell('draft'); } for (let i = 0; i < n && c.length; i++) ignite(c.splice(Math.floor(rand(0, Math.min(c.length, 9))), 1)[0]); }
          nextImp -= dt * busy; if (nextImp <= 0 && time > 10) { nextImp = Math.max(8, 14 - wave * 0.4 / busy); const h = pick(homes), n = wave > 5 ? 2 : 1, side = Math.random() < 0.5 ? 24 : -24; for (let i = 0; i < n; i++) { const q = imp.find(q => !q.on); if (!q) break; const a = rand(0, TAU); Object.assign(q, { on: true, hp: 1, h, x: clamp(h.px + h.dz * side + Math.cos(a) * 2, -86, 86), z: clamp(h.pz + h.dx * side + Math.sin(a) * 2, -86, 86) }); } }
        }
        imp.forEach((q, i) => {
          if (!q.on) { if (q.drawn) { imps.hide(i); q.drawn = false; } return; } q.ph += dt * 9;
          if (boss) {
            const dx = q.h.px - q.x, dz = q.h.pz - q.z, d = Math.hypot(dx, dz) || 1; q.x += dx / d * 3.3 * dt; q.z += dz / d * 3.3 * dt; town.keep(q, 0.4); q.a = Math.atan2(dx, dz);
            for (const o of fleet) if (o.g.visible && Math.hypot(q.x - o.x, q.z - o.z) < 2.4 && Math.hypot(o.vx, o.vz) > 5 && o.y < 1.5) { douse(q, 1 + Math.floor(rand(0, 3))); if (o === T) G.shake(0.25); return; }
            if (d < 1.4) { q.on = false; tell('lit', q.x, q.z); if (q.h.heat <= 0) ignite(q.h); else q.h.heat = Math.min(1, q.h.heat + 0.3); return; }
          } else { q.x = damp(q.x, q.tx, 9, dt); q.z = damp(q.z, q.tz, 9, dt); }
          q.drawn = true; imps.set(i, q.x, Math.abs(Math.sin(q.ph)) * 0.5, q.z, 0, q.a, Math.sin(q.ph) * 0.2); if (Math.random() < 0.15) G.burst(q.x, 1.4, q.z, 1, ['#ff7a2c', '#ffd24a'], 1, 0.2, -4);
        });
        let lit = 0, worst = null; homes.forEach((h, i) => {
          h.cool -= dt; h.wet = Math.max(0, h.wet - dt * 3); if (h.heat > 0) { lit++; if (boss) { h.heat = Math.min(1, h.heat + dt * 0.03 * (1 - h.wet)); health -= dt * (0.08 + h.heat * 0.18) * (NT > 1 ? 0.62 : 1); } const d = Math.hypot(h.px - T.x, h.pz - T.z); if (!worst || d < worst.d) worst = { h, d }; if (Math.random() < 0.25) G.burst(h.x + rand(-4, 4), 6, h.z + rand(-4, 4), 1, ['#3a3038', '#5a4a50'], 2, 0.8, -6); }
          for (let k = 0; k < 7; k++) { const n = i * 7 + k; if (h.heat > 0.01) { const s = (0.6 + h.heat * 1.3) * (0.8 + 0.25 * Math.sin(t * 13 + n * 2)), u = k < 4 ? (k - 1.5) * 2.4 : (k - 5) * 3, top = k >= 4; flame.set(n, h.x + Math.cos(h.face) * u + h.dx * (top ? 0 : 4.9), top ? 5 : 1.6 + (k % 2) * 1.3, h.z - Math.sin(h.face) * u + h.dz * (top ? 0 : 4.9), Math.sin(t * 9 + n) * 0.15, 0, Math.sin(t * 7 + n) * 0.2, s * 1.2, s * 1.7, s * 1.2); flame.tint(n, k % 3 === 0 ? '#ffd24a' : k % 3 === 1 ? '#ff8a2a' : '#ff5a1c'); h.lit = true; } else if (h.lit) flame.hide(n); } if (h.heat <= 0) h.lit = false;
        });
        const low = T.tank < 12 ? town.hydrants.reduce((a, b) => (Math.hypot(a.x - T.x, a.z - T.z) < Math.hypot(b.x - T.x, b.z - T.z) ? a : b)) : null, go = low ? { x: low.x, z: low.z } : worst ? { x: worst.h.px, z: worst.h.pz } : null; arrow.visible = !!go; if (go) { arrow.material.color.set(low ? '#4adbe8' : '#ff7a2c'); arrow.position.set(T.x, T.y + 6.6, T.z); arrow.rotation.set(0, Math.atan2(go.x - T.x, go.z - T.z), 0); }
        G.stat(`${Math.max(0, Math.ceil(time))}s\n${lit} burning\nTown ${Math.max(0, Math.round(health))}%`); G.bar(T.tank / 100, T.tank < 12 ? 'Water: HYDRANT!' : 'Water', T.tank < 12 ? '#ff5a3c' : '#4ab8f0');
        if (net) {
          const quiet = !boss && net.quiet() > 2500, s = seats.indexOf(me); tipT -= dt; $('tip').textContent = quiet ? 'Waiting for the host phone...' : tipT > 0 ? (s & 1 ? 'Push the stick toward a fire to spray it' : seats[s + 1] ? 'Follow the arrow and slow down near fires' : 'Follow the arrow. The hose aims itself') : '';
          if ((sendT -= dt) <= 0) { sendT = 1 / 15;
            if (boss) net.stream({ k: 's', n: seq++, ti: r2(time), he: r2(health), pu: put, tr: fleet.map(o => [pack(o), r2(o.aim), o.on ? 1 : 0, r2(o.tank)]), ho: homes.map(h => Math.ceil(h.heat * 100)), im: imp.map(q => (q.on ? [r2(q.x), r2(q.z), r2(q.a)] : 0)), ev: queue.splice(0) });
            else net.stream({ k: 'i', t: s & 1 ? 0 : pack(T), h: T.hoseMine ? [r2(T.aim), T.on ? 1 : 0] : 0 }); }
        }
        if (!boss) return;
        if (health <= 0) over(0, `Horschville is well done, with ${put} fires put out. Hose: aim at the front of the house. Driver: slow down so they can hit it.`);
        else if (time <= 0) over(health >= 65 ? 3 : health >= 35 ? 2 : 1, `${put} fires out and ${squish} embers squished, with ${Math.round(health)}% of the town standing. High five each other.`);
      },
    };
  },
};
export default COOP;
