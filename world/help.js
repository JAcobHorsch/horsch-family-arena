// What friends on other phones can do in each level. `s` is the level's state on the host phone; `f` is the friend:
// { who, x, y, z, yaw, vx, vz, mode, away, take(dmg, fx, fz) }.
// walk: runs around the level. drive: has an HM truck of their own. fly: rides a plunger through the host's view.
// act(s, f, heavy): a whack landed. spike(s, f): the throw button. near(s, f, dt): every frame.
// aim(s): what a flying friend can zap, as { x, y, z, go() }.
import { G, clamp, wrap, rand } from './engine.js';
import { word } from './plumbing.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const ahead = (f, n) => [f.x + Math.sin(f.yaw) * n, f.z + Math.cos(f.yaw) * n];

// the same rules as the Plumber's own swing, for anything in the level that can be hit
function strike(s, f, heavy) {
  const P = G.walkers[0]; let n = 0; if (!P || !P.foes) return;
  for (const e of [...P.foes]) {
    if (e.dead) continue; const dx = e.x - f.x, dz = e.z - f.z, d = Math.hypot(dx, dz) || 1, off = Math.abs(wrap(Math.atan2(dx, dz) - f.yaw));
    if (d - e.r > (heavy ? 2.7 : 2.3) || (off > 1.7 && d > e.r + 0.7) || f.y > (e.y || 0) + (e.tall || 1.6) + 0.8 || f.y + 1.9 < (e.y || 0)) continue;
    e.hurt(heavy ? 38 : 20, dx / d, dz / d, heavy, heavy ? 12 : 6); n++;
  }
  if (n) { if (heavy) Sfx.heavy(); else Sfx.hit(); }
}
function lob(s, f) {
  const P = G.walkers[0]; if (!P || !P.foes) return;
  f.aim = P.foes.filter(e => !e.dead && dist(e, f) < 20).sort((a, b) => dist(a, f) - dist(b, f))[0]; P.throwBall(f);
}
const fight = { act: strike, spike: lob };

export const HELP = {
  todd: {
    tip: 'Smash the candy city with Todd', leash: 45,
    act(s, f, heavy) { const [x, z] = ahead(f, 1); for (const b of s.bld) if (!b.off && Math.hypot(clamp(x, b.x - b.w / 2, b.x + b.w / 2) - x, clamp(z, b.z - b.d / 2, b.z + b.d / 2) - z) < (heavy ? 1.9 : 1.1)) s.hit(b, heavy ? 2 : 1); },
    spike(s, f) { G.pop('SLAM!', f.x, f.y + 2.6, f.z, 34, '#bff4ff'); Sfx.stomp(); G.shake(0.3); for (const b of s.bld) if (!b.off && dist(b, f) < 3.6) s.hit(b, 1); },
  },
  'todd-house': { ...fight, tip: 'Clear the pet monsters with Todd', leash: 75 },
  sonya: { tip: 'Climb with Sonya and grab gold books', near(s, f) { for (const o of s.over) if (o.on && dist(o.m.position, f) < 1.4 && Math.abs(f.y + 0.9 - o.m.position.y) < 1.7) s.take(o, f.x, f.y, f.z); } },
  samantha: {
    tip: 'Herd the chickens through the red gate', leash: 90, box: [-33, 33, -33, 33],
    near(s, f, dt) { for (const c of s.C) { const d = dist(c, f) || 1; if (!c.in && d < 5.5) { const k = (1 - d / 5.5) * 42 * dt; c.vx += (c.x - f.x) / d * k; c.vz += (c.z - f.z) / d * k; c.panic = Math.max(c.panic, 0.8); } } },
    act(s, f) { for (const c of s.C) { const d = dist(c, f) || 1; if (!c.in && d < 8) { const k = 8 * (1 - d / 9); c.vx += (c.x - f.x) / d * k; c.vz += (c.z - f.z) / d * k; c.vy = 3; c.panic = 1.2; } } G.pop('SHOO!', f.x, f.y + 2.4, f.z, 28, '#ffd24a'); },
  },
  erika: { tip: 'Cheer Erika on. Every cheer calms the urgency', act: cheer, spike: cheer },
  ronathon: {
    tip: 'Shove the minivans off the edge',
    act(s, f) { let n = 0; for (const v of s.vans) { const dx = v.x - f.x, dz = v.z - f.z, d = Math.hypot(dx, dz) || 1; if (!v.gone && v.st !== 'fall' && v.y < 3 && d < 5.2 * (v.big ? 1.25 : 1)) { s.shove(v, dx / d, dz / d, (1.25 - d / 9) * (v.big ? 7 : 15)); n++; } } if (n) G.pop('NOPE!', f.x, f.y + 2.5, f.z, 32, '#ffd24a'); },
    near(s, f) { for (const v of s.vans) if (!v.gone && v.st === 'charge' && f.y < 1.7 && dist(v, f) < 1.9 * v.k) f.take(25, v.vx / 9, v.vz / 9); },
  },
  tim: {
    tip: 'Spray the burning windows, and stand on the ring to catch people', box: [-28, 28, -11.5, 7.4],
    act(s, f) {
      const hit = s.wins.filter(w => w.heat > 0 && Math.abs(wrap(Math.atan2(w.x - f.x, -12 - f.z) - f.yaw)) < 0.45).sort((a, b) => Math.abs(a.x - f.x) + a.y * 0.3 - Math.abs(b.x - f.x) - b.y * 0.3)[0], [x, z] = hit ? [hit.x, -12.4] : ahead(f, 9), y = hit ? hit.y : 2;
      for (let i = 1; i < 9; i++) { const u = i / 8; G.burst(f.x + (x - f.x) * u, 1.3 + (y - 1.3) * u + Math.sin(u * Math.PI) * 1.2, f.z + (z - f.z) * u, 1, ['#8fe0ff', '#ffffff'], 1, 0.2, 2); } Sfx.step(); if (hit) s.douse(hit, 0.17);
    },
  },
  dayne: { tip: 'Swat the low signs before they bonk Dayne', leash: 60, act(s, f) { for (const q of s.gates) if (q.on && q.z > f.z - 2 && q.z < f.z + 11) { q.on = q.warn = false; G.burst(f.x, f.y + 1.6, q.z, 24, ['#ffd24a', '#37b34a', '#fff'], 8, 0.25); G.pop('SWATTED!', f.x, f.y + 2.6, f.z, 34, '#4ae86a'); Sfx.heavy(); } } },
  levi: {
    drive: true, tip: 'Smash pins in your own HM truck',
    near(s, f) {
      const v = Math.hypot(f.vx, f.vz), X = s.X; if (f.y < 2.6 && v > 4) for (const p of s.pins) if (!p.gone && p.up && dist(p, f) < 2.3) s.fall(p, f.vx, f.vz);
      if (X.hp > 0 && X.hit <= 0 && v > 17 && f.y < 5 && dist(X, f) < 3.8) { X.hp--; X.hit = 1.6; Sfx.screech(); G.shake(0.6); s.add(200, 'BY HM PLUMBING!', X.x, 9, X.z, 42); G.burst(X.x, 4, X.z, 30, ['#ffd24a', '#fff', '#5a9a5a'], 9, 0.4); if (!X.hp) { s.add(300, 'T. REX DOWN', X.x, 11, X.z, 46); G.banner('EXTINCT'); } }
    },
  },
  'jacob-calls': { ...fight, drive: true, foot: true, tip: 'Drive to the call, hop out and fight' },
  'jacob-sewer': { ...fight, tip: 'Fight the sewer monsters with Jacob', near(s, f) { s.GOLD.forEach((g, i) => { if (g.on && dist(g, f) < 1.2 && g.y > f.y - 0.6 && g.y < f.y + 2.4) s.grab(i); }); } },
  'jacob-king': { ...fight, tip: 'Whack his hands while they are stuck' },
  reunion: { ...fight, tip: 'Fight the Potluck with the whole family' },
  coliseum: { ...fight, tip: 'Survive together. Anybody down gets back up if one of you is still standing', leash: 200 },
  'jacob-pipe': { fly: 8, wait: 0.55, tip: 'Zap clogs and wrenches ahead of Jacob', aim: s => [...s.things.filter(q => q.on && q.k === 'clog' && q.s > s.s + 5 && q.s < s.s + 75).map(q => ({ ...pt(s.spot(q)), go: () => s.plunk(q) })), ...s.golds.filter(q => q.on && q.s > s.s + 3 && q.s < s.s + 55).map(q => ({ ...pt(s.spot(q)), go: () => s.gold(q) }))] },
  cassandra: { fly: 12, wait: 1.6, tip: 'Zap ingredients onto the sandwich', aim: s => s.ingr.filter(q => q.on && q.o.position.distanceTo(s.P) < 55).map(q => ({ ...pt(q.o.position), go() { q.grab = true; } })) },
  myah: { fly: 9, wait: 0.35, tip: 'Zap things onto the laundry ball', aim: s => s.items.filter(q => q.on && !q.toss && s.b.r >= q.r * 1.02 && dist(q, s.b) < 9 + s.b.r * 7).map(q => ({ x: q.x, y: q.r, z: q.z, go() { q.toss = true; } })) },
  isla: { fly: 7, wait: 0.6, tip: 'Zap dust bunnies and bottles for Isla', aim: s => (s.fly ? [] : [...s.bun.filter(b => b.on && b.k === s.cur).map(b => ({ ...pt(b.m.position), go: () => s.poof(b) })), ...s.bots.filter(b => b.on && b.k === s.cur).map(b => ({ ...pt(b.m.position), go() { b.grab = true; } }))].filter(q => G.camera.position.distanceTo(q) < 16)) },
  hayes: { fly: 13, wait: 0.28, tip: 'Blast school supplies next to the mech', aim: s => s.targets().map(e => ({ x: e.x, y: e.y, z: e.z, go: () => s.zap(e, 1.6) })) },
  addi: { fly: 9, wait: 0.4, tip: 'Zap crystals. Every zap slows the avalanche', aim: s => s.gems.map((q, i) => [q, i]).filter(([q]) => q.on && q.s > s.a.s + 4 && q.s < s.a.s + 80).map(([q, i]) => ({ ...s.spot(q), go() { s.pick(i); s.hold(0.7); } })) },
  brooks: { fly: 16, wait: 1.5, tip: 'Zap Brooks to knock him back up the table', aim: s => (s.b.z < 15 && s.b.z > -12 ? [{ x: s.b.x, y: 1, z: s.b.z, go() { s.b.vz = -17; s.b.vx += rand(-5, 5); G.pop('BOOP!', s.b.x, 1.6, s.b.z, 30, '#4adbe8'); } }] : []) },
  jordan: { fly: 7, wait: 1, tip: 'Zap a creature to make it pose for bonus points', aim: s => s.subs.filter(q => !q.hide).map(q => ({ x: q.mesh.position.x, y: q.mesh.position.y + q.h * 0.5, z: q.mesh.position.z, go() { q.wow = 4; G.pop('SAY CHEESE!', q.mesh.position.x, q.mesh.position.y + q.h + 1, q.mesh.position.z, 30, '#ffd24a'); } })) },
  jerod: { fly: 10, wait: 1, tip: 'Zap the moving layer to slow it down', aim: s => (s.cur && !s.cur.slow ? [{ ...pt(s.cur.m.position), go() { s.cur.slow = true; s.cur.v *= 0.5; G.pop('Sloooow', s.cur.m.position.x, s.cur.m.position.y + 1, s.cur.m.position.z, 30, '#8fe0ff'); } }] : []) },
};
function pt(v) { return { x: v.x, y: v.y, z: v.z }; }
function cheer(s, f) { if (f.cheer > 0) return; f.cheer = 2.5; s.calm(0.014); G.pop(['You got this!', 'Hold it!', 'Almost there!', 'Be strong!'][Math.floor(rand(0, 4))], f.x, f.y + 2.5, f.z, 28, '#4ae86a'); Sfx.coin(); }

// A friend fired through the host's view: (u, v) is where they are on it.
const V = new G.THREE.Vector3(), D = new G.THREE.Vector3();
export function zap(s, f, rule) {
  const cam = G.camera; D.set(f.x, f.y, -1).normalize().applyQuaternion(cam.quaternion); let best = null, ba = 0.24;
  for (const q of rule.aim(s)) { V.set(q.x, q.y, q.z).sub(cam.position); const a = V.angleTo(D); if (a < ba) { ba = a; best = q; } }
  V.set(f.x, f.y, -1).multiplyScalar(rule.fly).applyQuaternion(cam.quaternion).add(cam.position);
  const to = best || V.clone().addScaledVector(D, 30), from = pt(V); for (let i = 0; i < 14; i++) { const u = i / 13; G.burst(from.x + (to.x - from.x) * u, from.y + (to.y - from.y) * u, from.z + (to.z - from.z) * u, 1, ['#7affc0', '#ffffff', '#ffd24a'], 0.6, 0.2, 0); }
  Sfx.special(); if (best) { G.burst(best.x, best.y, best.z, 12, ['#7affc0', '#fff', '#ffd24a'], 6, 0.25, 2); best.go(); }
}
export { word };
