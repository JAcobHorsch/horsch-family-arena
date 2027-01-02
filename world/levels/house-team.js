// Todd's House for more than one phone: the same house, yard and monsters as house.js, in the engine the other
// levels share so friends can come along. Playing alone still uses the page of its own.
import * as THREE from 'three';
import { Mold, matWorld } from '../art.js';
import { G, clamp, damp, rand } from '../engine.js';
import { Plumber, Crew, addMonster } from '../plumbing.js';
import { buildPlace, solids, COINS, HOUSE, BOUNDS, PORCH, FLOOR } from '../place.js';
import { Save } from '../save.js';
import { BEASTS } from './coliseum.js';

const YARD = [[-7, 12], [6, 19], [-13, -9], [3, -18], [11, -15], [-6, -24], [-16, 14], [-4, 24], [18, 22]], ROOMS = [[4.6, 3.6], [0.2, -2.6], [-5, 1.4], [-2, 3.8]];
const SONYA = { yard: 'Todd! Your old toys are standing up again!', house: 'The big one is on the couch!', end: 'Look around all you want. Nice job, everybody!' };
// the place is only ever built once and then put back into each new scene
let place = null, root = null;
function house() {
  if (!root) { root = new THREE.Group(); root.userData.local = true; place = buildPlace(root); for (const o of [...root.children]) if (o.material && o.material.side === THREE.BackSide) root.remove(o); }
  G.scene.add(root); return place;
}
const inside = (p, m = 0) => p.x > HOUSE.x0 + m && p.x < HOUSE.x1 - m && p.z > HOUSE.z0 + m && p.z < HOUSE.z1 - m && p.y < 3.4;
function walls() {
  const out = [{ x: 0, y: 0, z: 0, w: 400, d: 400, h: 1 }];
  for (const s of solids) {
    if (s.lid) continue; if (s.r !== undefined) { out.push({ x: s.x, z: s.z, r: s.r, y: s.y1, h: s.y1 - s.y0, bounce: s.bounce ? 14 : undefined }); continue; }
    const w = s.x1 - s.x0, d = s.z1 - s.z0, z = (s.z0 + s.z1) / 2;
    if (s.ramp) { const n = 10; for (let i = 0; i < n; i++) { const y = s.ramp[0] + (s.ramp[1] - s.ramp[0]) * (i + 0.5) / n; out.push({ x: s.x0 + w * (i + 0.5) / n, z, w: w / n, d, y, h: y - s.y0 }); } } else out.push({ x: (s.x0 + s.x1) / 2, z, w, d, y: s.y1, h: s.y1 - s.y0 });
  }
  return out;
}

export default {
  id: 'todd', key: 'todd-house', title: "Todd's House", kind: 'Open-world monster brawl', music: 'suburb-day', expr: 'determined',
  line: '"Nobody sits in my spot."', goal: 'Clear the My Pet Monsters out of the yard, then the house. The big one is on the couch.', tip: 'Whack to combo. The trampoline out back works.', keysTip: 'J whacks, Space jumps, K throws. The trampoline out back works.',
  controls: { stick: true, look: true, a: 'Whack', b: 'Jump', c: 'Spike', keys: { a: ['KeyJ'], b: ['Space'], c: ['KeyK'] } },
  build() {
    addMonster('pet', ...BEASTS.pet); G.sky({ fog: [60, 190] }); const home = house(), list = walls(), U = G.up;
    const P = new Plumber({ who: 'todd', dist: 7.5, pitch: 0.35, solids: list });
    P.keep = b => { b.x = clamp(b.x, BOUNDS.x0, BOUNDS.x1); b.z = clamp(b.z, BOUNDS.z0, BOUNDS.z1); };
    const tall = list.filter(q => q.y > 0.5 && q.y - q.h < 1), crew = new Crew(P, (b, r) => {
      // monsters stay on their own side of the front door and out of the furniture
      if (b.zone === 'house') { b.x = clamp(b.x, HOUSE.x0 + r + 0.2, HOUSE.x1 - r - 0.2); b.z = clamp(b.z, HOUSE.z0 + r + 0.2, HOUSE.z1 - r - 0.2); } else P.keep(b);
      for (const q of tall) { if (b.y > q.y - 0.3) continue; if (q.r !== undefined) { const x = b.x - q.x, z = b.z - q.z, d = Math.hypot(x, z) || 1, R = q.r + r; if (d < R) { b.x = q.x + x / d * R; b.z = q.z + z / d * R; } continue; }
        const nx = clamp(b.x, q.x - q.w / 2, q.x + q.w / 2), nz = clamp(b.z, q.z - q.d / 2, q.z + q.d / 2), x = b.x - nx, z = b.z - nz, d = Math.hypot(x, z); if (d >= r) continue; if (d > 1e-4) { b.x += x / d * (r - d); b.z += z / d * (r - d); } else { const e = [b.x - q.x + q.w / 2, q.x + q.w / 2 - b.x, b.z - q.z + q.d / 2, q.z + q.d / 2 - b.z], m = Math.min(...e); if (m === e[0]) b.x = q.x - q.w / 2 - r; else if (m === e[1]) b.x = q.x + q.w / 2 + r; else if (m === e[2]) b.z = q.z - q.d / 2 - r; else b.z = q.z + q.d / 2 + r; } }
    });
    P.place(0, 0, 21, Math.PI);
    const sonya = G.person('sonya', Save.tiers('sonya').form); sonya.root.position.set(PORCH.x, FLOOR, PORCH.z); const say = k => { G.pop(SONYA[k], PORCH.x, FLOOR + 2.6, PORCH.z, 26, '#ffd24a', 3.5); };
    const gold = G.inst(new Mold().add(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 16), '#ffd24a', 0, 0, 0, { rx: Math.PI / 2 }), COINS.length), coins = COINS.map(([x, y, z]) => ({ x, y: y + 0.65, z, on: true })), arrow = new Mold().cone(0, 0, 0, 0.5, 1, '#ff5a3c', { rx: Math.PI }).mesh(matWorld); G.scene.add(arrow);
    let stage = 0, wait = 2, got = 0, kos = 0, down = 0, total = 0, cam = 0.35;
    const send = (spots, zone) => { for (const [x, z] of spots) crew.spawn('pet', x, z, { zone, y: zone === 'house' ? FLOOR : 0, base: zone === 'house' ? FLOOR : 0, range: 60 }); total = crew.left; };
    P.onKo = () => { kos++; down = 5; P.away = true; G.banner('Todd needs a minute'); };
    return {
      state: { P, crew, coins, get stage() { return stage; }, get down() { return down; } },
      // on every phone: lift the roof off and look down whenever your own fighter is indoors
      local(dt, t, W) { const n = inside(W); home.roof.visible = !n; home.clouds.rotation.y = t * 0.004; cam = damp(cam, n ? 0.95 : 0, 5, dt); W.minPitch = cam > 0.05 ? cam : -0.1; W.pitch = Math.max(W.pitch, W.minPitch); if (!n && cam > 0.05) W.pitch = damp(W.pitch, 0.35, 5, dt); },
      start() { G.banner("Todd's House"); },
      update(dt, t) {
        if (down > 0) { down -= dt; P.safe = 1; P.vx = P.vz = 0; P.pose = {}; P.draw(dt); P.p.root.visible = true; P.p.root.rotation.x = damp(P.p.root.rotation.x, -1.45, 8, dt); if (down <= 0) { P.away = false; P.hp = P.max; P.safe = 2.5; P.p.root.rotation.x = 0; Sfx.ascend(); } } else P.update(dt);
        this.local(dt, t, P); crew.update(dt); sonya.root.rotation.y = Math.atan2(P.x - PORCH.x, P.z - PORCH.z); sonya.pose(dt, t, { speed: 0, spikeT: -1 });
        if (wait > 0 && (wait -= dt) <= 0) { if (stage === 0) { stage = 1; say('yard'); G.banner('Clear the yard'); G.music('boss'); send(YARD.slice(0, 6 + G.pals.length), 'yard'); } else if (stage === 1) { stage = 2; say('house'); G.banner('The living room'); send(ROOMS.slice(0, 2 + G.pals.length), 'house'); const b = crew.spawn('pet', 5.6, -1.6, { zone: 'house', y: FLOOR, base: FLOOR, range: 60 }); b.K = { ...b.K, size: 1.6, dmg: 20, speed: 3.2 }; b.r = 1; b.tall = 2.9; b.hp *= 4.5; total = crew.left; } else { const n = coins.filter(c => !c.on).length; G.win(kos < 2 ? 3 : kos < 4 ? 2 : 1, `The yard and the house are clear, and you found ${n} of ${coins.length} coins.${kos ? ` Todd got knocked out ${kos === 1 ? 'once' : kos + ' times'}.` : ' Nobody knocked Todd out.'}`); return; } }
        if (stage > 0 && wait <= 0 && !crew.left) { wait = stage === 1 ? 2.5 : 3; P.hp = Math.min(P.max, P.hp + 60); for (const p of G.pals) p.heal(); if (stage === 1) { G.banner('Yard cleared'); Sfx.victory(); } else { say('end'); G.banner('House cleared'); Sfx.victory(); } }
        coins.forEach((c, i) => { if (c.on) for (const m of [P, ...G.pals]) if (!m.away && Math.hypot(m.x - c.x, m.z - c.z) < 1 && Math.abs(m.y + 0.8 - c.y) < 1.3) { c.on = false; got++; Sfx.coin(); G.burst(c.x, c.y, c.z, 6, ['#ffd24a', '#fff'], 3, 0.12); break; } gold.set(i, c.x, c.y, c.z, 0, t * 3 + i, 0, c.on ? 1 : 0); });
        const e = crew.list[0]; arrow.visible = !!e && crew.left < 4; if (e) { arrow.position.set(e.x, e.y + e.tall + 1.3 + Math.sin(t * 5) * 0.15, e.z); }
        G.stat(stage === 0 ? 'The toys are waking up' : `${stage === 1 ? 'Yard' : 'House'}: ${total - crew.left} of ${total}\n${got} coins`); G.bar(P.hp / P.max, down > 0 ? 'Down' : 'Todd', P.hp < 50 ? '#ff5a3c' : '#4ae86a');
      },
    };
  },
};
