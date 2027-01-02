// Brooks eats a cookie the size of a house. The corridors are full of crumbs, and the babysitters are full of plans.
import * as THREE from 'three';
import { Mold, matWorld } from '../art.js';
import { G, clamp, damp, rand, pick, seeded, wrap, TAU } from '../engine.js';
import { COLORS, nameOf } from '../cast.js';

const MAP = `
###################
#........#........#
#o##.###.#.###.##o#
#.................#
#.##.#.#####.#.##.#
#....#...#...#....#
####.###.#.###.####
####.#.......#.####
####.#.##-##.#.####
.......#---#.......
####.#.#####.#.####
####.#.......#.####
####.#.#####.#.####
#........#........#
#.##.###.#.###.##.#
#o.#...........#.o#
##.#.#.#####.#.#.##
#....#...#...#....#
#.######.#.######.#
#.................#
###################`.trim().split('\n');
const COLS = 19, ROWS = 21, C = 2, UP = 2.15, DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
// pretzel bridges: cell by cell, a ramp at each end
const DECKS = [[[3, 7], [2, 7], [2, 6], [2, 5], [2, 4]], [[15, 7], [16, 7], [16, 6], [16, 5], [16, 4]], [[9, 16], [9, 17], [10, 17], [11, 17], [11, 18]], [[9, 16], [9, 17], [8, 17], [7, 17], [7, 18]]], FEET = { '3,7': [4, 7], '2,4': [2, 3], '15,7': [14, 7], '16,4': [16, 3], '9,16': [9, 15], '11,18': [11, 19], '7,18': [7, 19] };
const SIT = [['sonya', 'Brooks, sweetie!', 4.7], ['samantha', 'Cut him off!', 4.8], ['jordan', 'Hold that pose!', 4.5], ['todd', 'HERE I COME!', 3.9]];

export default {
  id: 'brooks', key: 'brooks-chomp', title: 'Chomp', kind: '3D maze muncher', music: 'boss',
  line: '"Mine. Mine. MINE."',
  goal: 'Eat every crumb in the cookie maze and do not get caught for nap time. Sugar cubes make Brooks huge: then chase the babysitters and bite right through the walls.',
  tip: 'Push where you want to go and he keeps running. Burp when they get close.',
  keysTip: 'WASD or arrows to run, Space to burp at babysitters who get too close.',
  coop: 'Split up. Crumbs and sugar count for everybody',
  controls: { stick: true, a: 'Burp' },
  build() {
    const U = G.up, R = seeded(31), X = c => (c - 9) * C, Z = r => (r - 10) * C, id = (c, r, l = 0) => l * 1000 + r * COLS + c;
    G.sky({ top: '#8fd0e8', hor: '#ffe8c0', hemiTop: '#fff4e0', hemiBot: '#c89a68', hemi: 1.8, sun: 2.3, dir: [-18, 34, 14], fog: [60, 150], shadow: 19 });
    // tablecloth, plate, the cookie with three bites out of it
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: G.tex(128, 128, (g, w) => { g.fillStyle = '#fff6ea'; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(226,74,66,.55)'; g.fillRect(0, 0, 64, 128); g.fillRect(0, 0, 128, 64); }, [34, 34]) })); cloth.position.y = -3.6; G.scene.add(cloth);
    const g = new Mold(); g.rod(0, -3, 0, 37, 30, 1, '#f4f8ff').rod(0, -2.45, 0, 37, 37, 0.12, '#4a86e8').rod(0, -2.4, 0, 35.5, 35.5, 0.14, '#ffffff');
    const bites = [[33, 6, 8], [-31, -9, 7], [6, 34, 8]], sh = new THREE.Shape(), rim = [];
    for (let i = 0; i < 220; i++) { const a = i / 220 * TAU; let r = 29.6 + Math.sin(a * 9) * 0.25 + Math.sin(a * 23) * 0.15; for (let k = 0; k < 40 && bites.some(([x, z, b]) => Math.hypot(Math.cos(a) * r - x, Math.sin(a) * r - z) < b + Math.sin(a * 60) * 0.25); k++) r -= 0.25; rim.push(new THREE.Vector2(Math.cos(a) * r, -Math.sin(a) * r)); }
    sh.setFromPoints(rim); g.add(new THREE.ExtrudeGeometry(sh, { depth: 1.9, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.3, bevelSegments: 2 }), '#dca45e', 0, -2.2, 0, { rx: -Math.PI / 2 });
    for (let i = 0; i < 130; i++) { const a = R() * TAU, r = 21 + R() * 8, x = Math.cos(a) * r, z = Math.sin(a) * r; if ((Math.abs(x) < 19.6 && Math.abs(z) < 21.6) || bites.some(b => Math.hypot(x - b[0], z - b[1]) < b[2] + 1.5)) continue; if (i % 2) g.add(new THREE.SphereGeometry(0.5 + R() * 0.7, 8, 5), '#5a2f1c', x, 0, z, { s: [1, 0.6, 1] }); else g.ball(x, 0, z, 0.7 + R(), '#cf9450', { s: [1, 0.25, 1] }); }
    // things on the table
    g.rod(-34, 6, -44, 8, 6.6, 20, '#e8f4ff').rod(-34, 13.5, -44, 8.1, 8, 6, '#ffffff').rod(40, 3, -38, 9, 9, 3, '#c98a48').rod(41, 6.2, -37, 9, 9, 3, '#dca45e').rod(39, 9.4, -39, 9, 9, 3, '#c98a48').box(0, 8, -56, 22, 30, 6, '#37b34a').pill(-46, -2.6, 18, 1.1, 26, '#c8ced8', { rx: 1.57 }).ball(-46, -2.4, 36, 4, '#d8dee8', { s: [1, 0.3, 1.4] }); for (let i = 0; i < 40; i++) g.ball(rand(-44, 44), -3.4, rand(32, 60), 0.4 + R() * 0.5, '#dca45e');
    { const s = G.sign('BROOKS-O\'S', 20, 7, '#ffd24a', '#c8202a', 0.8); s.position.set(0, 12, -52.9); G.scene.add(s); }

    // the maze as a graph, so up on a bridge and down in the tunnel below are different places
    const N = new Map(), open = (c, r) => MAP[r] && MAP[r][c] && MAP[r][c] !== '#', deck = new Set(), dots = [], walls = new Map();
    const node = (c, r, l, y, o = {}) => { const k = id(c, r, l); if (!N.has(k)) N.set(k, { id: k, c, r, l, x: X(c), y, z: Z(r), nb: [null, null, null, null], ...o }); return N.get(k); };
    const link = (a, b, d) => { a.nb[d] = b; b.nb[(d + 2) % 4] = a; }, toward = (a, b) => DIR.findIndex(([x, z]) => x === b[0] - a[0] && z === b[1] - a[1]);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (open(c, r)) node(c, r, 0, 0, { pen: MAP[r][c] === '-' });
    for (const n of N.values()) for (const d of [1, 2]) { const q = N.get(id(n.c + DIR[d][0], n.r + DIR[d][1])); if (q && n.c + DIR[d][0] < COLS) link(n, q, d); } link(N.get(id(0, 9)), N.get(id(18, 9)), 3);
    for (const path of DECKS) path.forEach((p, i) => { const foot = FEET[p.join()], n = node(p[0], p[1], 1, foot ? UP / 2 : UP, { ramp: !!foot, foot }); deck.add(p.join()); if (foot) link(n, N.get(id(...foot)), toward(p, foot)); if (i) link(node(path[i - 1][0], path[i - 1][1], 1), n, toward(path[i - 1], p)); });
    const spare = (c, r) => c < 1 || r < 1 || c > COLS - 2 || r > ROWS - 2 || deck.has(c + ',' + r) || (r >= 8 && r <= 10 && c >= 7 && c <= 11);
    const wm = new Mold().box(0, 0.45, 0, C, 0.9, C, '#8a4a2a').box(0, 0.94, 0, C * 0.99, 0.2, C * 0.99, '#ffffff'); for (let i = 0; i < 7; i++) wm.box((R() - 0.5) * 1.5, 1.06, (R() - 0.5) * 1.5, 0.3, 0.07, 0.09, ['#ffd24a', '#4adbe8', '#ff5a8a', '#7ec850'][i % 4], { ry: R() * 6 }); for (const [x, y, z, r] of [[0.99, 0.5, 0.3, 0.2], [-0.5, 0.35, 0.99, 0.18], [0.4, 0.6, -0.99, 0.16]]) wm.add(new THREE.IcosahedronGeometry(r, 1), '#4a2414', x, y, z);
    { let n = 0; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (!open(c, r) && !FEET[c + ',' + r]) walls.set(id(c, r), { c, r, i: n++ }); } const WI = G.inst(wm, walls.size, { tint: true }); for (const w of walls.values()) { WI.set(w.i, X(w.c), 0, Z(w.r), 0, ((w.c * 7 + w.r * 3) % 4) * Math.PI / 2, 0); WI.tint(w.i, spare(w.c, w.r) ? '#ffd9ae' : w.r < 8 ? '#ffb8d6' : w.r < 13 ? '#c6f0d8' : '#cfd8ff'); }
    for (const p of deck) { const [c, r] = p.split(',').map(Number), n = N.get(id(c, r, 1)), x = n.x, z = n.z, d = n.ramp ? toward([c, r], n.foot) : 0, long = n.nb[0] || n.nb[2];
      if (n.ramp) { const a = Math.atan2(UP / 2, C), t = new THREE.Group(), q = new Mold(); for (let i = 0; i < 8; i++) q.pill(0, 0, (i - 3.7) * 0.5, 0.15, 1.3, i % 2 ? '#a8642c' : '#c07a38', { rz: Math.PI / 2 }); for (const s of [-1, 1]) q.pill(s * 0.8, -0.1, -0.1, 0.1, 3.7, '#8a4e20', { rx: Math.PI / 2 }); t.add(q.mesh(matWorld)); t.position.set(x, UP / 2 - 0.12, z); t.rotation.set(0, [Math.PI, Math.PI / 2, 0, -Math.PI / 2][d], 0); t.children[0].rotation.x = a; G.scene.add(t); }
      else { for (let i = 0; i < 4; i++) { const o = (i - 1.5) * 0.52; if (long) g.pill(x, UP - 0.12, z + o, 0.14, 1.4, i % 2 ? '#a8642c' : '#c07a38', { rz: Math.PI / 2 }); else g.pill(x + o, UP - 0.12, z, 0.14, 1.4, i % 2 ? '#a8642c' : '#c07a38', { rx: Math.PI / 2 }); g.ball(x + (long ? (i % 2 ? 0.4 : -0.3) : o), UP + 0.03, z + (long ? o : 0.3), 0.06, '#fff'); } if (!open(c, r)) for (const [a, b] of [[-0.8, -0.8], [0.8, 0.8], [-0.8, 0.8], [0.8, -0.8]]) g.rod(x + a, 1.5, z + b, 0.09, 0.09, 1.2, '#8a4e20'); } }
    { const q = new Mold(); q.box(0, 0.05, 0, 5.6, 0.1, 1.8, '#4a5a8a').box(0, 0.5, 0.1, 0.9, 0.12, 0.8, '#e8524a').box(0, 1, -0.3, 0.9, 1, 0.12, '#e8524a').box(0, 1.5, -0.3, 1.2, 0.3, 0.1, '#ffd24a'); for (const s of [-1, 1]) q.rod(s * 0.35, 0.25, 0.4, 0.05, 0.05, 0.5, '#a83a32').rod(s * 0.35, 0.25, -0.25, 0.05, 0.05, 0.5, '#a83a32'); const o = G.add(q); o.position.set(0, 0, Z(9)); const s = G.sign('TIME OUT', 4.6, 0.85, '#4a5a8a', '#fff', 0.8); s.position.set(0, 1.2, Z(10) + 0.35); s.rotation.x = -0.7; G.scene.add(s); }
    G.add(g);

    for (const n of N.values()) if (!n.pen && !(n.c === 9 && n.r === 15)) dots.push({ n, on: true, big: MAP[n.r][n.c] === 'o' && !n.l });
    const DI = G.inst(new THREE.IcosahedronGeometry(0.25, 0), dots.length, { mat: new THREE.MeshLambertMaterial({ color: '#fff3c8', emissive: '#c87a1a', emissiveIntensity: 0.55 }), cast: false }); dots.forEach((q, i) => { q.i = i; if (!q.big) DI.set(i, q.n.x, q.n.y + 0.5, q.n.z, 0, i, 0); });
    const cubes = dots.filter(q => q.big).map(q => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), new THREE.MeshLambertMaterial({ color: '#fff', emissive: '#9fdcff', emissiveIntensity: 0.6 })); m.castShadow = true; m.position.set(q.n.x, 0.9, q.n.z); G.scene.add(m); q.m = m; return q; }), at = new Map(dots.map(q => [q.n.id, q]));
    const treat = G.add(new Mold().add(new THREE.TorusGeometry(0.42, 0.24, 8, 18), '#e8a860', 0, 0, 0).add(new THREE.TorusGeometry(0.42, 0.25, 8, 18), '#ff7ab0', 0, 0, 0.06).box(0.3, 0.3, 0.3, 0.16, 0.05, 0.05, '#fff', { rz: 1 }).box(-0.35, 0.25, 0.3, 0.16, 0.05, 0.05, '#ffd24a', { rz: 2 }).box(0, -0.42, 0.3, 0.16, 0.05, 0.05, '#4adbe8')); treat.visible = false; const late = cubes[0].m.clone(); late.visible = false; G.scene.add(late);

    // somebody running along the graph: n -> to, k of the way
    const go = (m, dist, turn) => { for (let i = 0; i < 4 && dist > 0; i++) { if (!m.to) { const d = turn(m); if (d < 0) return false; m.d = d; m.to = m.n.nb[d]; m.k = 0; } const far = Math.abs(m.to.x - m.n.x) > 6, len = far ? C : Math.hypot(m.to.x - m.n.x, m.to.y - m.n.y, m.to.z - m.n.z), left = (1 - m.k) * len; if (dist < left) { m.k += dist / len; dist = 0; } else { dist -= left; m.n = m.to; m.to = null; m.k = 0; if (m.reach) m.reach(m.n); } } return true; };
    const put = m => { const a = m.n, b = m.to; if (!b) { m.x = a.x; m.y = a.y; m.z = a.z; return; } const [dx] = DIR[m.d]; if (Math.abs(b.x - a.x) > 6) { m.x = m.k < 0.5 ? a.x + dx * C * m.k : b.x - dx * C * (1 - m.k); m.y = 0; m.z = a.z; return; } m.x = a.x + (b.x - a.x) * m.k; m.z = a.z + (b.z - a.z) * m.k; m.y = a.y + (b.y - a.y) * m.k; };
    // a mouth that means it
    const dress = P => { const j = new THREE.Group(), m = new Mold().ball(0, 0, 0, 0.13, '#5c1424', { s: [1.15, 1, 0.6] }).ball(0, -0.06, 0.05, 0.07, '#e8607a', { s: [1.2, 0.5, 0.7] }); for (let i = -2; i < 3; i++) m.box(i * 0.045, 0.1 - Math.abs(i) * 0.012, 0.055, 0.04, 0.045, 0.02, '#fff').box(i * 0.04, -0.1 + Math.abs(i) * 0.012, 0.055, 0.035, 0.035, 0.02, '#fff'); j.add(m.mesh(matWorld, false)); j.position.set(0, 0.09, 0.14); P.head.add(j); P.jaw = j; return P; };
    const paint = (P, dt, t, x, y, z, yaw, v, big, burp) => { const k = P.big = damp(P.big || 1, big ? 1.75 : 1, 8, dt); P.root.position.set(x, y + (v ? Math.abs(Math.sin(t * 13)) * 0.08 : 0), z); P.root.rotation.y = yaw; P.root.scale.setScalar(1.6 * k); const c = burp ? 1.5 : v ? 0.35 + Math.abs(Math.sin(t * 13)) * 1 : 0.25; P.jaw.scale.set(1, c, 1); P.pose(dt, t, { speed: v ? 9 : 0, spikeT: -1, set: burp ? { tx: 0.3, hx: -0.3, ar: 0.9, al: 0.9 } : big ? { ar: -1.5 + Math.sin(t * 13) * 0.5, al: -1.5 - Math.sin(t * 13) * 0.5, fr: -0.9, fl: -0.9, hx: -0.25 - Math.abs(Math.sin(t * 13)) * 0.3 } : { hx: -0.15 - Math.abs(Math.sin(t * 13)) * 0.2, ar: -0.9, al: -0.9, fr: -1, fl: -1 } }); };
    const who = nameOf(this.id), B = { n: N.get(id(9, 15)), to: null, k: 0, d: 1, x: 0, y: 0, z: 0, yaw: Math.PI, camYaw: Math.PI, P: dress(G.person(this.id)) };
    const sit = SIT.map(([w, call, v], i) => { const P = G.person(w), ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.85, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: COLORS[w], transparent: true, opacity: 0.85, depthWrite: false })); P.root.scale.setScalar(1.25); G.scene.add(ring); const n = N.get(id([9, 8, 10, 9][i], 9)); return { w, call, v, i, P, ring, n, to: null, k: 0, d: 0, x: n.x, y: 0, z: n.z, yaw: 0, st: 0, t: 1.5 + i * 3.2, stun: 0, run: 0, hush: 0, px: n.x, py: 0, pz: n.z }; });

    put(B); let rush = 0, naps = 4, lost = 0, gas = 1, burpT = 0, want = 1, nap = 1.2, eaten = 0, bit = 0, chain = 0, clock = 0, treatT = 0, treats = 0, hole = 0, lateT = 6, halt = true, cx = 0, cz = Z(15); const all = dots.length, full = 26;
    const heroes = () => [...(out || nap > 0 ? [] : [B]), ...(G.side ? G.side.up.map(m => ({ x: m.at[0], y: m.at[1], z: m.at[2], d: m.at[7] | 0 })) : [])]; let out = false;
    const eat = (q, far) => { if (!q.on) return; q.on = false; eaten++; if (q.big) q.m.visible = false; else DI.hide(q.i); if (!far) { G.share('d', q.i); gas = Math.min(1, gas + 1 / full); if (q.big) sugar(); else { G.burst(q.n.x, q.n.y + 0.5, q.n.z, 2, ['#ffe9a0', '#dca45e'], 2.5, 0.09); if (eaten % 2) Sfx.step(); } } };
    const sugar = far => { rush = 8.5 + U.s * 0.4; chain = 0; if (!far) { G.share('r'); Sfx.special(); } G.banner('SUGAR RUSH!'); G.shake(0.3); for (const s of sit) if (s.to && s.st === 1) { [s.n, s.to] = [s.to, s.n]; s.k = 1 - s.k; s.d = (s.d + 2) % 4; } };
    const crunch = (w, far) => { if (!walls.has(id(w.c, w.r))) return; walls.delete(id(w.c, w.r)); WI.hide(w.i); const n = node(w.c, w.r, 0, 0); DIR.forEach(([dx, dz], d) => { const q = N.get(id(w.c + dx, w.r + dz)); if (q && !q.pen) link(n, q, d); }); G.burst(n.x, 0.7, n.z, 20, ['#8a4a2a', '#dca45e', '#ffb8d6', '#ffd24a'], 7, 0.26); if (!far) { G.share('w', id(w.c, w.r)); hole++; Sfx.heavy(); G.shake(0.22); G.pop(['CRUNCH!', 'NOM!', 'Mine!'][hole % 3], n.x, 2, n.z, 34, '#ffd24a'); } };
    const timeout = (s, far) => { if (s.st !== 1) return; s.st = 2; s.t = 7; s.fx = s.x; s.fy = s.y; s.fz = s.z; s.hush = 1; s.to = null; bit++; if (!far) { G.share('b', s.i); chain++; Sfx.coin(); Sfx.hit(); G.shake(0.3); G.slow(0.08, 0.2); G.pop(['TIME OUT!', 'Double time out!', 'Triple!', 'ALL OF THEM!'][Math.min(3, chain - 1)], s.x, 3, s.z, 34, '#4ae86a'); } G.burst(s.x, s.y + 1, s.z, 14, [COLORS[s.w], '#fff'], 6, 0.2); };
    const gust = (x, z, far) => { G.burst(x, 1, z, 40, ['#b8f07a', '#e8ffb0', '#7ec850'], 11, 0.3, 1); for (const s of sit) if (s.st === 1 && Math.hypot(s.x - x, s.z - z) < 6.2 + U.r * 0.4) s.stun = 3; if (!far) { G.share('u', x, z); Sfx.fart(); G.shake(0.3); G.pop('BUUURP!', x, 2.6, z, 44, '#b8f07a'); } };
    const ok = (n, d) => n.nb[d] && !n.nb[d].pen ? n.nb[d] : null, soft = (n, d) => { if (rush <= 0 || n.l) return null; const c = n.c + DIR[d][0], r = n.r + DIR[d][1]; return spare(c, r) ? null : walls.get(id(c, r)); };
    const steer = m => { if (ok(m.n, want)) return want; const w = soft(m.n, want); if (w) { crunch(w); return want; } if (alt >= 0 && ok(m.n, alt)) return alt; return ok(m.n, m.d) ? m.d : -1; }; let alt = -1;
    const near = (x, z, hs) => hs.reduce((b, h) => { const d = Math.hypot(h.x - x, h.z - z); return d < b.d ? { h, d } : b; }, { h: null, d: 1e9 });
    // steps to the closest way there; only Sonya is that organised
    const trail = (n, tx, tz) => { const seen = new Map([[n, -1]]), q = [n]; for (let i = 0; i < q.length; i++) { const a = q[i]; if (i && Math.hypot(a.x - tx, a.z - tz) < 1.1) return seen.get(a); for (let d = 0; d < 4; d++) { const b = a.nb[d]; if (b && !b.pen && !seen.has(b)) { seen.set(b, i ? seen.get(a) : d); q.push(b); } } } return -1; };
    const think = s => { const n = s.n, hs = heroes(), ways = [0, 1, 2, 3].filter(d => n.nb[d] && (!n.nb[d].pen || n.pen)), fwd = ways.filter(d => d !== (s.d + 2) % 4), L = fwd.length ? fwd : ways; if (!L.length) return -1; const { h, d } = near(n.x, n.z, hs), flip = rush > 0 ? -1 : 1; let tx, tz;
      if (n.pen) { tx = 0; tz = Z(5); } else if (!h || (rush <= 0 && clock % 26 < 8)) { tx = X(s.i % 2 ? 17 : 1); tz = Z(s.i > 1 ? 19 : 1); } else { tx = h.x; tz = h.z; if (s.i === 1 && rush <= 0) { tx += DIR[h.d][0] * 8; tz += DIR[h.d][1] * 8; } if (s.i === 2 && rush <= 0 && (Math.random() < 0.4 || d < 5)) return pick(L); }
      if (s.i === 0 && rush <= 0 && !n.pen) { const q = trail(n, tx, tz); if (q >= 0) return q; }
      let best = L[0], bd = 1e9; for (const q of L) { const b = n.nb[q], e = (Math.hypot(b.x - tx, b.z - tz) + (h && !b.pen && h.y > 1 ? -b.y * 2 : 0)) * (n.pen ? 1 : flip) + Math.random() * 0.3; if (e < bd) { bd = e; best = q; } } if (s.i === 3) s.run = best === s.d ? Math.min(1, s.run + 0.17) : 0; return best; };
    // babysitters: the host's positions win, in between every phone works them out itself
    const world = (dt, t) => {
      clock += dt; if (rush > 0 && (rush -= dt) <= 0) G.banner('Sugar crash'); const hs = heroes();
      for (const s of sit) {
        s.hush -= dt; s.stun -= dt; let v = 0;
        if (s.st === 0) { if ((s.t -= dt) <= 0) { s.st = 1; s.d = 0; G.pop(s.call, s.x, 3.2, s.z, 24, COLORS[s.w], 1.3); } }
        else if (s.st === 2) { s.t -= dt; const u = clamp((7 - s.t) / 0.8, 0, 1), e = N.get(id(9, 9)); s.x = s.fx + (e.x + (s.i - 1.5) * 1.1 - s.fx) * u; s.z = s.fz + (e.z + 0.2 - s.fz) * u; s.y = s.fy * (1 - u) + Math.sin(u * Math.PI) * 5; if (s.t <= 0) { s.st = 1; s.n = e; s.to = null; s.d = 0; } }
        else { v = s.stun > 0 || (!hs.length && nap > 0) ? 0 : rush > 0 ? 2.9 : (s.v + (s.i === 3 ? s.run * 3 : 0)) * (1 + Math.min(0.1, eaten / all * 0.12)) * (1 - U.a * 0.01 - Math.min(0.12, lost * 0.04)); if (v) { go(s, v * dt, think); put(s); } }
        const k = 1 - Math.exp(-dt * 16); if (Math.hypot(s.x - s.px, s.z - s.pz) > 8) { s.px = s.x; s.py = s.y; s.pz = s.z; } const ox = s.px, oz = s.pz; s.px += (s.x - s.px) * k; s.py += (s.y - s.py) * k; s.pz += (s.z - s.pz) * k; if (v && Math.hypot(s.px - ox, s.pz - oz) > 1e-4) s.yaw += wrap(Math.atan2(s.px - ox, s.pz - oz) - s.yaw) * (1 - Math.exp(-dt * 14)); if (s.st !== 1) s.yaw = damp(s.yaw, 0, 6, dt);
        const sc = rush > 0 && s.st === 1, P = s.P; P.root.position.set(s.px, s.py, s.pz); P.root.rotation.y = s.yaw; P.root.rotation.x = s.st === 2 && s.t > 6.2 ? (7 - s.t) * 7.85 : 0; s.ring.visible = s.st === 1; s.ring.position.set(s.px, s.py + 0.07, s.pz); s.ring.material.color.set(sc ? (rush < 2 && Math.sin(t * 18) > 0 ? '#ffffff' : '#3a6aff') : COLORS[s.w]); s.ring.scale.setScalar(sc ? 1.2 : 1);
        P.pose(dt, t, { speed: s.stun > 0 ? 0 : v * 1.3, spikeT: -1, hurt: 0, set: s.st === 2 ? (s.t < 6.2 ? { hipY: 0.5, lr: -1.5, ll: -1.5, sr: 1.5, sl: 1.5, hx: 0.5, ar: -0.3, al: -0.3 } : undefined) : s.stun > 0 ? { ar: -2.2, al: -2.2, fr: -1.6, fl: -1.6, tx: -0.35, tz: Math.sin(t * 9) * 0.15 } : sc ? { ar: -2.9 + Math.sin(t * 20) * 0.3, al: -2.9 - Math.sin(t * 20) * 0.3, hx: -0.2 } : s.st === 1 ? { ar: -1.45 + Math.sin(t * 9) * 0.15, al: -1.45 - Math.sin(t * 9) * 0.15 } : undefined });
        if (s.stun > 0 && Math.random() < 0.15) G.burst(s.px, s.py + 2.3, s.pz, 1, ['#b8f07a'], 1, 0.15, -1);
      }
      cubes.forEach((q, i) => { if (q.on) { q.m.rotation.set(t, t * 1.3 + i, 0); q.m.position.y = 0.95 + Math.sin(t * 4 + i) * 0.15; q.m.scale.setScalar(1 + Math.sin(t * 6) * 0.08); } });
    };
    return {
      side: {
        body: B.P.root, angle: [3], flat: [4, 5, 6, 7], tag: 2.1, tagSize: 1.5, me: () => [B.x, B.y, B.z, B.yaw, halt ? 0 : 1, nap > 0 ? 1 : 0, burpT > 0, B.d],
        craft(m) { dress(m.q); const r = m.ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false })); r.userData.local = true; G.scene.add(r); return m.q.root; },
        show(m, a, dt, t) { paint(m.q, dt, t, a[0], a[1], a[2], a[3], a[4], rush > 0, a[6]); m.ring.position.set(a[0], a[1] + 0.07, a[2]); },
        on([k, a, b]) { if (k === 'd' && dots[a]) eat(dots[a], true); else if (k === 'r') sugar(true); else if (k === 'w' && walls.get(a)) crunch(walls.get(a), true); else if (k === 'b' && sit[a]) timeout(sit[a], true); else if (k === 'u') gust(a, b, true); },
        sync: () => sit.flatMap(s => [s.n.id, s.to ? s.to.id : -1, s.k, s.d, s.st, s.t]),
        put(y) { sit.forEach((s, i) => { const [n, to, k, d, st, tt] = y.slice(i * 6, i * 6 + 6), a = N.get(n), b = N.get(to); if (s.hush > 0 || !a || (to >= 0 && !b)) return; if (st === 2 && s.st !== 2) { s.fx = s.x; s.fy = s.y; s.fz = s.z; } s.st = st; s.t = tt; s.d = d; s.n = a; s.to = b || null; s.k = k; if (st === 1) put(s); }); },
        rise(a) { out = false; naps = Math.max(naps, 1); nap = 0.6; home(a); }, down(dt, t) { out = true; world(dt, t); },
      },
      state: { S: B, N, dots, sit, walls, DIR, ok, get rush() { return rush; }, get gas() { return gas; }, get left() { return all - eaten; }, get naps() { return naps; } },
      update(dt, t) {
        const I = G.in, ax = Math.abs(I.x), ay = Math.abs(I.y); out = false; burpT -= dt;
        if (Math.max(ax, ay) > 0.3) { const h = I.x > 0 ? 1 : 3, v = I.y > 0 ? 0 : 2; want = ax > ay ? h : v; alt = Math.min(ax, ay) > 0.35 ? (ax > ay ? v : h) : -1; halt = false; } else alt = -1;
        if (nap > 0) { nap -= dt; if (nap <= 0) halt = true; }
        else {
          if (I.aHit) { if (gas >= 1) { gas = 0; burpT = 0.6; gust(B.x, B.z); } else { Sfx.denied(); G.pop(`${Math.ceil((1 - gas) * full)} more bites`, B.x, B.y + 2.6, B.z, 22); } }
          if (B.to && want === (B.d + 2) % 4) { [B.n, B.to] = [B.to, B.n]; B.k = 1 - B.k; B.d = want; }
          if (!halt && burpT <= 0.2) { const moved = go(B, (rush > 0 ? 7.6 : 6.1 + U.s * 0.08) * dt, steer); if (!moved && !ok(B.n, want)) halt = true; put(B); }
          B.yaw += wrap(Math.atan2(DIR[B.d][0], DIR[B.d][1]) - B.yaw) * (1 - Math.exp(-dt * 16));
          for (const n of [B.n, B.to]) { const q = n && at.get(n.id); if (q && q.on && Math.hypot(q.n.x - B.x, q.n.z - B.z) < 0.95) eat(q); }
          if (!treat.visible && treats < 2 && eaten > all * (treats ? 0.66 : 0.33)) { treats++; treat.visible = true; treatT = 14; } if (treat.visible) { treat.position.set(0, 1 + Math.sin(t * 3) * 0.15, Z(15)); treat.rotation.y = t * 2; treatT -= dt; if (Math.hypot(B.x, B.z - Z(15)) < 1.2) { treat.visible = false; naps = Math.min(5, naps + 1); G.pop('Donut! Extra try', B.x, 2.5, B.z, 30, '#ff7ab0'); Sfx.buy(); gas = 1; } else if (treatT < 0) treat.visible = false; }
          // once the cubes are gone a fresh one turns up now and then, so the last crumbs are never hopeless
          if (!late.visible && rush <= 0 && !cubes.some(q => q.on) && (lateT -= dt) < 0) { late.visible = true; late.position.set(0, 1, Z(13)); late.position.x = X(B.x > 0 ? 1 : 17); G.pop('More sugar!', B.x, B.y + 3, B.z, 28, '#9fdcff'); } if (late.visible) { late.rotation.set(t, t * 1.3, 0); if (Math.hypot(B.x - late.position.x, B.z - late.position.z) < 1.2) { late.visible = false; lateT = 14; sugar(); } }
          for (const s of sit) if (s.st === 1 && Math.hypot(s.px - B.x, s.py - B.y, s.pz - B.z) < (rush > 0 ? 1.7 : 1.05)) {
            if (rush > 0) timeout(s); else if (s.stun <= 0) { lost++; naps--; nap = 1.5; Sfx.hurt(); G.flash('#4a5ae8'); G.shake(0.4); G.banner(naps > 0 ? 'Nap time!' : 'Night night'); G.pop('Gotcha!', s.x, 3, s.z, 34, COLORS[s.w]); if (naps <= 0) { G.lose(`${nameOf(s.w)} tucked him in with ${all - eaten} crumbs to go. Keep a burp ready, and save sugar for when they all gather.`); return; } G.later(0.9, () => home()); break; }
          }
        }
        world(dt, t); paint(B.P, dt, t, B.x, B.y + (nap > 0.6 ? (1.5 - nap) * 3 : 0), B.z, B.yaw, !halt && nap <= 0 ? 1 : 0, rush > 0, burpT > 0);
        const tall = innerWidth < innerHeight, k = (tall ? 1.3 : 0.86) * (rush > 0 ? 1.06 : 1); this.k = damp(this.k || k, k, 3, dt); cx = damp(cx, clamp(B.x, tall ? -14.5 : -9, tall ? 14.5 : 9), 6, dt); cz = damp(cz, clamp(B.z, -17, tall ? 11 : 15), 6, dt); G.camera.position.set(cx, 14.5 * this.k + B.y * 0.4, cz + 9.6 * this.k); G.camera.lookAt(cx, 0, cz - (tall ? 0.5 : 0.9)); G.focus.set(cx, 0, cz - 2);
        G.dim('a', gas < 1); G.stat(`${all - eaten} crumb${all - eaten === 1 ? '' : 's'} left\n${naps} ${naps === 1 ? 'try' : 'tries'}`); G.bar(rush > 0 ? rush / 8.5 : gas, rush > 0 ? 'SUGAR RUSH' : 'Burp', rush > 0 ? '#9fdcff' : '#b8f07a');
        if (eaten >= all) { G.burst(B.x, 1.5, B.z, 60, ['#ffd24a', '#ff7ab0', '#4adbe8', '#fff'], 9, 0.22); G.win(lost <= 1 ? 3 : lost <= 3 ? 2 : 1, `${who} ate the whole cookie in ${Math.round(clock)} seconds, ${hole} wall${hole === 1 ? '' : 's'} included, and sent ${bit} babysitter${bit === 1 ? '' : 's'} to time-out.${lost ? ` Naps: ${lost}.` : ' No nap. Not one.'}`); }
      },
    };
    function home(a) { const q = a ? [...N.values()].filter(n => !n.pen && !sit.some(s => Math.hypot(s.x - n.x, s.z - n.z) < 7)).sort((m, n) => Math.hypot(m.x - a[0], m.z - a[2]) - Math.hypot(n.x - a[0], n.z - a[2]))[0] : null; B.n = q || N.get(id(9, 15)); B.to = null; B.k = 0; halt = true; put(B); if (!a) for (const s of sit) if (s.st === 1 && Math.hypot(s.x - B.x, s.z - B.z) < 9) s.stun = 2; }
  },
};
