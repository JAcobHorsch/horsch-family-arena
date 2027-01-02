// Playing with other phones. Most levels are played side by side (side.js): every phone runs the real thing.
// SIDE lists them, with what a friend should know at the start. The levels in HELP have one shared fight instead:
// it runs on the host's phone, and friends fight, spray, shout or drive in it with a full character of their own.
// There, `s` is the level's state on the host and `f` is the friend: { who, x, y, z, yaw, vx, vz, mode, away, k, take() },
// where f.k is how hard they hit with their own upgrades.
// act(s, f, heavy): a whack landed. spike(s, f): the throw button. near(s, f, dt): every frame. use(s, f, m): anything else.
import { G, clamp, wrap } from './engine.js';

export const SIDE = {
  'jacob-pipe': 'Surf together. Clogs and gold count for everybody', addi: 'Ski together. Every coin counts for everybody', cassandra: 'Everybody flies. Every ingredient counts', isla: 'Split up and clear each planet together',
  myah: 'Everybody has a laundry ball. Roll up the house', hayes: 'Everybody has a mech. Take him down together', brooks: 'Everybody is a pinball. One big score', jordan: 'Everybody has a camera. The best photo of each creature counts',
  jerod: 'Print your own tower next to theirs', todd: 'Everybody is giant. Flatten the city', samantha: 'Everybody has a giant chicken. Herd the flock', levi: 'Everybody has a muscle car. One big score',
  erika: 'Race each other to the porta-potty', dayne: 'Race each other to Kansas City', sonya: 'Climb together. Gold books count for everybody',
};

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// the same rules as the Plumber's own swing, for anything in the level that can be hit
function strike(s, f, heavy) {
  const P = G.walkers[0]; let n = 0; if (!P || !P.foes) return;
  for (const e of [...P.foes]) {
    if (e.dead) continue; const dx = e.x - f.x, dz = e.z - f.z, d = Math.hypot(dx, dz) || 1, off = Math.abs(wrap(Math.atan2(dx, dz) - f.yaw));
    if (d - e.r > (heavy ? 2.7 : 2.3) || (off > 1.7 && d > e.r + 0.7) || f.y > (e.y || 0) + (e.tall || 1.6) + 0.8 || f.y + 1.9 < (e.y || 0)) continue;
    e.hurt((heavy ? 38 : 20) * f.k, dx / d, dz / d, heavy, heavy ? 12 : 6); n++;
  }
  if (n) { if (heavy) Sfx.heavy(); else Sfx.hit(); }
}
function lob(s, f) {
  const P = G.walkers[0]; if (!P || !P.foes) return;
  f.aim = P.foes.filter(e => !e.dead && dist(e, f) < 20).sort((a, b) => dist(a, f) - dist(b, f))[0]; P.throwBall(f);
}
const fight = { act: strike, spike: lob };

export const HELP = {
  ronathon: {
    tip: 'Shout the minivans off the edge', shout: true, use(s, f, m) { if (m.a === 'shout') s.shout(f, clamp(+m.r || 0, 0, 9), clamp(+m.w || 0, 0, 9)); },
    near(s, f) { for (const v of s.vans) if (!v.gone && v.st === 'charge' && f.y < 1.7 && dist(v, f) < 1.9 * v.k) { f.take(25, v.vx / 9, v.vz / 9); v.st = 'aim'; v.t = -0.5; } },
  },
  tim: {
    tip: 'You have a hose too. Stand on the ring to catch people', hose: true, box: [-28, 28, -11.5, 7.4],
    use(s, f, m) { if (m.a === 'douse' && Array.isArray(m.w)) for (const e of m.w.slice(0, 40)) if (Array.isArray(e) && s.wins[e[0]]) s.soak(s.wins[e[0]], clamp(+e[1] || 0, 0, 0.5)); },
  },
  'jacob-calls': { ...fight, drive: true, foot: true, tip: 'Drive to the call, hop out and fight' },
  'jacob-sewer': { ...fight, tip: 'Fight the sewer monsters together', near(s, f) { s.GOLD.forEach((g, i) => { if (g.on && dist(g, f) < 1.2 && g.y > f.y - 0.6 && g.y < f.y + 2.4) s.grab(i); }); } },
  // once he is wedged in, everybody gets a truck to ram him with
  'jacob-king': { ...fight, tip: 'Whack his hands while they are stuck', flag: s => s.phase, truckAt: 3, use(s, f, m) { if (m.a === 'ram') s.ram(clamp(+m.x || 0, -1, 1), clamp(+m.z || 0, -1, 1)); } },
  'todd-house': { ...fight, tip: 'Clear the pet monsters out of the yard and the house', leash: 75 },
  reunion: { ...fight, tip: 'Fight the Potluck with the whole family' },
  coliseum: { ...fight, tip: 'Survive together. Coins count for everybody', leash: 200 },
};
