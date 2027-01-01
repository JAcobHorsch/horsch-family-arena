// Two players, one truck: Jacob drives while Tim rides on the roof with the hose.
import * as THREE from 'three';
import { Mold } from '../art.js';
import { G, clamp, damp, rand, pick, wrap, TAU } from '../engine.js';
import { Truck } from '../plumbing.js';
import { buildTown } from '../town.js';
import { nameOf } from '../cast.js';

const WN = 220, TIME = 150;
export default {
  id: 'tim', key: 'coop', title: 'Co-op Fire Run', kind: 'Two players, one truck', music: 'boss', expr: 'determined',
  line: '"You drive. I spray. Nobody brakes."',
  goal: 'One of you drives the HM truck. The other rides on the roof and works the hose. Keep Horschville from burning for two and a half minutes.',
  tip: 'Sharing a phone or tablet: the left half drives, the right half aims the hose. Drive past hydrants to refill the tank.',
  keysTip: 'Two controllers work best on a TV. Or share the keyboard: WASD drives, Space is the jet boost, and the arrow keys aim the hose. With one controller, the right stick is the hose.',
  controls: { stick: true, two: true, a: 'Jet' },
  build() {
    G.sky({ top: '#4a3a7a', hor: '#ff9a5a', fog: [80, 250], clouds: 55, cloudTint: '#ffc0a0', shadow: 34, sunColor: '#ffc08a', hemi: 1.9 });
    const town = buildTown({ fixed: true }), T = new Truck(0, 25, HALF), J = G.person('jacob'), M = G.person('tim'); T.seat(J, true);
    T.body.add(M.root); M.root.position.set(0, 3.15, -1.3); M.root.scale.setScalar(0.9);
    const homes = town.plots.filter(p => p.solid && !['shop', 'party', 'coop'].includes(p.id)).map(p => ({ ...p, heat: 0, burn: 0, wet: 0 }));
    const flame = G.inst(new Mold().cone(0, 0.9, 0, 0.75, 1.8, '#ffffff').ball(0, 0.25, 0, 0.66, '#ffffff'), homes.length * 7, { tint: true, cast: false, mat: new THREE.MeshBasicMaterial({ vertexColors: true }) });
    const water = G.inst(new THREE.SphereGeometry(0.2, 6, 5), WN, { cast: false, mat: new THREE.MeshLambertMaterial({ color: '#8fe0ff', emissive: '#2a7ab0' }) }), drops = Array.from({ length: WN }, () => ({ l: 0 })); let wi = 0;
    const hyd = new Mold().rod(0, 0.5, 0, 0.28, 0.34, 1, '#e8322a').ball(0, 1.05, 0, 0.3, '#e8322a').rod(0, 0.7, 0, 0.14, 0.14, 0.95, '#ffd24a', { rz: HALF }); for (const h of town.hydrants) { G.add(hyd).position.set(h.x, 0, h.z); h.ring = new THREE.Mesh(new THREE.RingGeometry(4.4, 5, 32).rotateX(-HALF), new THREE.MeshBasicMaterial({ color: '#4adbe8', transparent: true, opacity: 0.6, depthWrite: false })); h.ring.position.set(h.x, 0.1, h.z); G.scene.add(h.ring); }
    // embers on legs, on their way to start something
    const impM = new Mold().ball(0, 0.6, 0, 0.55, '#ff6a2a').cone(0, 1.35, 0, 0.45, 1, '#ffb02c').cone(-0.3, 1.1, 0, 0.2, 0.6, '#ff8a2a', { rz: 0.4 }).cone(0.3, 1.1, 0, 0.2, 0.6, '#ff8a2a', { rz: -0.4 }).box(0, 0.45, 0.5, 0.4, 0.12, 0.08, '#3a0a0a'); for (const s of [-1, 1]) impM.ball(s * 0.2, 0.72, 0.45, 0.13, '#fff').ball(s * 0.18, 0.71, 0.55, 0.07, '#14101a').rod(s * 0.22, 0.1, 0, 0.09, 0.09, 0.3, '#8a2a1a');
    const IN = 14, imps = G.inst(impM, IN), imp = Array.from({ length: IN }, () => ({ on: false }));
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.7, 4).rotateX(HALF), new THREE.MeshBasicMaterial({ color: '#ff7a2c', depthTest: false })); arrow.renderOrder = 9; G.scene.add(arrow);
    let time = TIME, health = 100, tank = 100, put = 0, squish = 0, next = 1.5, nextImp = 12, acc = 0, aim = T.yaw, wave = 0, back = false, full = true, dry = 0;
    const ignite = h => { h.heat = 0.35; h.burn = 0; G.pop('FIRE!', h.px, 6, h.pz, 34, '#ff8a4a'); };
    return {
      state: { T, homes, imp, town, get tank() { return tank; }, get health() { return health; }, get put() { return put; }, get time() { return time; } },
      start() { G.banner('Driver ready? Hose ready?'); },
      update(dt, t) {
        const I = G.in; time -= dt;
        T.drive(dt, I.x, I.y, I.a, { ground: town.ground, keep: town.keep }); T.camera(dt, { solids: town.solids, dist: innerWidth < innerHeight ? 17 : 14, high: 8 }); G.dim('a', T.pressure < 2);
        // the hose: pushing the stick points it across the screen, and it leans toward whatever is burning there
        const on = I.a2 && tank > 0, cam = Math.atan2(T.kx, T.kz); let want = aim, reach = 15, tgt = null;
        if (I.a2 && Math.hypot(I.x2, I.y2) > 0.2) want = cam - Math.atan2(I.x2, I.y2);
        const look = [...homes.filter(h => h.heat > 0).map(h => ({ x: h.px - h.dx * 4, z: h.pz - h.dz * 4, y: 3.4 })), ...imp.filter(q => q.on).map(q => ({ x: q.x, z: q.z, y: 0.7 }))]; let bs = 1e9;
        for (const q of look) { const d = Math.hypot(q.x - T.x, q.z - T.z), off = Math.abs(wrap(Math.atan2(q.x - T.x, q.z - T.z) - want)); if (d < 27 && off < 0.62) { const s = d + off * 16; if (s < bs) { bs = s; tgt = q; reach = d; } } }
        if (tgt) want = Math.atan2(tgt.x - T.x, tgt.z - T.z);
        aim += wrap(want - aim) * (1 - Math.exp(-dt * 14)); M.root.rotation.y = aim - T.yaw; M.pose(dt, t, { speed: 0, spikeT: -1, set: { ar: -1.5, al: -1.5, arz: 0.28, alz: -0.28, tx: on ? -0.15 : 0.1, lr: 0.3, ll: -0.3 } });
        if (on) {
          tank -= dt * 8; acc += dt * 62; const y0 = T.y + 4.3, v = 24, ty = tgt ? tgt.y : 0.5, tt = Math.max(0.15, reach / v), vy = (ty - y0) / tt + 9 * tt;
          while (acc > 1) { acc--; Object.assign(drops[wi], { x: T.x + Math.sin(aim) * 1.4, y: y0, z: T.z + Math.cos(aim) * 1.4, vx: Math.sin(aim) * v + T.vx * 0.15 + rand(-0.9, 0.9), vy: vy + rand(-0.7, 0.7), vz: Math.cos(aim) * v + T.vz * 0.15 + rand(-0.9, 0.9), l: 1.9 }); wi = (wi + 1) % WN; } if (Math.random() < 0.12) Sfx.step();
        } else if (I.a2 && (dry -= dt) <= 0) { dry = 1.2; Sfx.denied(); G.pop('Empty! Find a hydrant!', T.x, 6, T.z, 30, '#8fe0ff'); }
        for (let i = 0; i < WN; i++) {
          const d = drops[i]; if (d.l <= 0) continue; d.l -= dt; d.vy -= 18 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; let hit = d.y < 0.05;
          for (const h of homes) if (Math.abs(d.x - h.x) < h.solid.w / 2 + 0.4 && Math.abs(d.z - h.z) < h.solid.d / 2 + 0.4 && d.y < 8) { hit = true; if (h.heat > 0) { h.heat -= 0.011; h.wet = 1; if (h.heat <= 0) { h.heat = 0; h.cool = 14; put++; Sfx.buy(); G.pop(`${nameOf(h.id)}'s place is safe!`, h.px, 6, h.pz, 30, '#8fe0ff', 1.4); G.burst(h.px - h.dx * 4, 4, h.pz - h.dz * 4, 24, ['#fff', '#c8d8e8'], 5, 0.5, -3); } } break; }
          for (const q of imp) if (q.on && Math.hypot(d.x - q.x, d.z - q.z) < 1.1 && d.y < 2.2) { hit = true; q.hp -= 0.12; if (q.hp <= 0) pop(q, 'Psssh!'); break; }
          if (hit) { d.l = 0; water.hide(i); if (Math.random() < 0.2) G.burst(d.x, Math.max(0.1, d.y), d.z, 1, ['#8fe0ff', '#fff'], 3, 0.14); } else if (d.l <= 0) water.hide(i); else water.set(i, d.x, d.y, d.z, Math.atan2(-d.vy, Math.hypot(d.vx, d.vz)), Math.atan2(d.vx, d.vz), 0, 1, 1, 2.4);
        }
        function pop(q, text) { q.on = false; imps.hide(imp.indexOf(q)); squish++; Sfx.hit(); G.pop(text, q.x, 3, q.z, 32, '#ffd24a'); G.burst(q.x, 0.8, q.z, 16, ['#ff7a2c', '#ffd24a', '#fff'], 6, 0.25); }
        // hydrants
        let filling = false; for (const h of town.hydrants) { const inR = Math.hypot(T.x - h.x, T.z - h.z) < 5.6; if (inR && tank < 100) { filling = true; tank = Math.min(100, tank + dt * 62); G.burst(h.x, 1, h.z, 2, ['#8fe0ff', '#fff'], 6, 0.2); } h.ring.material.opacity = (tank < 40 ? 0.55 + Math.sin(t * 8) * 0.35 : 0.35); h.ring.material.color.set(tank < 40 ? '#ffffff' : '#4adbe8'); } if (filling && !full && tank >= 100) { full = true; Sfx.coin(); G.pop('Tank full!', T.x, 6, T.z, 32, '#8fe0ff'); } if (tank < 90) full = false;
        // what goes wrong next
        next -= dt; if (next <= 0 && time > 6) { wave++; next = Math.max(7, 13 - wave * 0.5); const c = homes.filter(h => h.heat <= 0 && !(h.cool > 0)).sort((a, b) => Math.hypot(a.px - T.x, a.pz - T.z) - Math.hypot(b.px - T.x, b.pz - T.z)); const n = !back && time < 45 ? 3 : 1; if (n === 3) { back = true; G.banner('BACKDRAFT!'); Sfx.heavy(); } for (let i = 0; i < n && c.length; i++) ignite(c.splice(Math.floor(rand(0, Math.min(c.length, 9))), 1)[0]); Sfx.special(); }
        nextImp -= dt; if (nextImp <= 0 && time > 10) { nextImp = Math.max(4.5, 9 - wave * 0.3); const h = pick(homes), n = 2 + (wave > 7 ? 1 : 0); for (let i = 0; i < n; i++) { const q = imp.find(q => !q.on); if (!q) break; const a = rand(0, TAU); Object.assign(q, { on: true, hp: 1, h, x: h.px + h.dx * 26 + Math.cos(a) * 3, z: h.pz + h.dz * 26 + Math.sin(a) * 3, ph: rand(0, 6) }); } }
        imp.forEach((q, i) => {
          if (!q.on) return; const dx = q.h.px - q.x, dz = q.h.pz - q.z, d = Math.hypot(dx, dz) || 1, v = 3.3; q.x += dx / d * v * dt; q.z += dz / d * v * dt; q.ph += dt * 9; town.keep(q, 0.4); imps.set(i, q.x, Math.abs(Math.sin(q.ph)) * 0.5, q.z, 0, Math.atan2(dx, dz), Math.sin(q.ph) * 0.2); if (Math.random() < 0.15) G.burst(q.x, 1.4, q.z, 1, ['#ff7a2c', '#ffd24a'], 1, 0.2, -4);
          if (Math.hypot(q.x - T.x, q.z - T.z) < 2.4 && Math.hypot(T.vx, T.vz) > 5 && T.y < 1.5) { pop(q, pick(['SQUISH!', 'Splat!', 'Bye-bye!'])); G.shake(0.25); return; }
          if (d < 1.4) { q.on = false; imps.hide(i); if (q.h.heat <= 0) ignite(q.h); else q.h.heat = Math.min(1, q.h.heat + 0.3); G.burst(q.x, 1, q.z, 14, ['#ff7a2c', '#ffd24a'], 6, 0.3); }
        });
        let lit = 0, worst = null; homes.forEach((h, i) => {
          h.cool -= dt; h.wet = Math.max(0, h.wet - dt * 3); if (h.heat > 0) { lit++; h.heat = Math.min(1, h.heat + dt * 0.03 * (1 - h.wet)); health -= dt * (0.12 + h.heat * 0.28); const d = Math.hypot(h.px - T.x, h.pz - T.z); if (!worst || d < worst.d) worst = { h, d }; if (Math.random() < 0.25) G.burst(h.x + rand(-4, 4), 6, h.z + rand(-4, 4), 1, ['#3a3038', '#5a4a50'], 2, 0.8, -6); }
          for (let k = 0; k < 7; k++) { const n = i * 7 + k; if (h.heat > 0.01) { const s = (0.6 + h.heat * 1.3) * (0.8 + 0.25 * Math.sin(t * 13 + n * 2)), u = k < 4 ? (k - 1.5) * 2.4 : (k - 5) * 3, top = k >= 4; flame.set(n, h.x + Math.cos(h.face) * u + h.dx * (top ? 0 : 4.9), top ? 5 : 1.6 + (k % 2) * 1.3, h.z - Math.sin(h.face) * u + h.dz * (top ? 0 : 4.9), Math.sin(t * 9 + n) * 0.15, 0, Math.sin(t * 7 + n) * 0.2, s * 1.2, s * 1.7, s * 1.2); flame.tint(n, k % 3 === 0 ? '#ffd24a' : k % 3 === 1 ? '#ff8a2a' : '#ff5a1c'); h.lit = true; } else if (h.lit) flame.hide(n); } if (h.heat <= 0) h.lit = false;
        });
        const low = tank < 12 ? town.hydrants.reduce((a, b) => (Math.hypot(a.x - T.x, a.z - T.z) < Math.hypot(b.x - T.x, b.z - T.z) ? a : b)) : null, go = low ? { x: low.x, z: low.z } : worst ? { x: worst.h.px, z: worst.h.pz } : null; arrow.visible = !!go; if (go) { arrow.material.color.set(low ? '#4adbe8' : '#ff7a2c'); arrow.position.set(T.x, T.y + 6.6, T.z); arrow.rotation.set(0, Math.atan2(go.x - T.x, go.z - T.z), 0); }
        G.stat(`${Math.max(0, Math.ceil(time))}s\n${lit} burning\nTown ${Math.max(0, Math.round(health))}%`); G.bar(tank / 100, tank < 12 ? 'Water: HYDRANT!' : 'Water', tank < 12 ? '#ff5a3c' : '#4ab8f0');
        if (health <= 0) G.lose(`Horschville is well done, with ${put} fires put out. Hose: aim at the front of the house. Driver: slow down so they can hit it.`);
        else if (time <= 0) G.win(health >= 65 ? 3 : health >= 35 ? 2 : 1, `${put} fires out and ${squish} embers squished, with ${Math.round(health)}% of the town standing. High five each other.`);
      },
    };
  },
};
const HALF = Math.PI / 2;
