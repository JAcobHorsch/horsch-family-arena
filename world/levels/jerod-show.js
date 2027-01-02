// Glowing studio floor of tiles. Rounds: remember the safe pattern, run to the right answer, spinning sweep arms, shrinking floor; giant wheel picks each round; rude host screens. Players stay on stage over a slime pit.
import * as THREE from 'three';
import { Mold } from '../art.js';
import { G, Walker, clamp, damp, rand, drawFace, TAU } from '../engine.js';
import { walk } from '../side.js';
import { nameOf } from '../cast.js';

const N = 6, W = 2.4, HALF = N * W / 2, SPIN = 3.4, ZONE = ['#ff5a6e', '#ffc93a', '#4a9dff'];
const NAMES = { quiz: 'Dumb Question', mem: 'Remember This', sweep: 'The Noodle', shrink: 'Less Floor' };
const LEN = { quiz: 9.4, mem: 8.6, sweep: 13, shrink: 14 }, HUE = { quiz: '#4a9dff', mem: '#4ae86a', sweep: '#ff8a3c', shrink: '#e84ad0' };
const ASK = [
  ["Jerod's favorite food?", ['Salad', 'Queso', 'Air'], 1], ['How many legs do 3 dogs have?', ['9', '12', 'A lot'], 1], ['What is 3D printing, mostly?', ['Art', 'Science', 'Waiting'], 2],
  ['Who wrote this question?', ['Jerod', 'A robot', 'A cat'], 0], ['Biggest animal ever?', ['Blue whale', 'T. rex', 'Todd'], 0], ['What does a plumber fix?', ['Pipes', 'Cakes', 'The moon'], 0],
  ['7 + 8 = ?', ['14', '15', '78'], 1], ['Your printer made spaghetti. That is...', ['Dinner', 'Bad', 'Fancy'], 1], ['Which one is a planet?', ['Kansas', 'The Sun', 'Saturn'], 2], ['How many sides has a triangle?', ['3', '4', 'Inside'], 0],
];
const RUDE = ['That was the floor.', 'The slime says hi.', 'I also fell once. In 1998.', 'Bold choice. Wrong, but bold.', 'Somebody get a towel.', 'The judges are giggling.'];
const NICE = ['Fine. Correct.', 'Lucky.', 'I made it too easy.', 'My mom would be proud of you.', 'Nobody likes a show-off.'];
export default {
  id: 'jerod', key: 'jerod-show', title: 'Wheel of Jerod', kind: 'Falling-tile game show', music: 'title',
  line: '"Welcome to the show. I wrote the questions myself."',
  goal: 'The wheel picks a game. Stay on the floor for 10 rounds and keep out of the slime.',
  tip: 'Left thumb runs, Jump hops over the noodle. Get to a safe tile before the floor drops.',
  keysTip: 'WASD or arrows to run, Space to jump. Get to a safe tile before the floor drops.',
  coop: 'Same show, same slime. Outlast the wheel together',
  controls: { stick: true, a: 'Jump' },
  build() {
    const U = G.up;
    G.sky({ top: '#170a38', hor: '#3c1a72', bot: '#0c2a1c', fog: [50, 130], stars: 250, hemi: 1.9, hemiTop: '#e8dcff', hemiBot: '#4a8a5a', sun: 1.9, sunColor: '#ffe9d0', shadow: 20, dir: [-10, 30, 16] });
    const g = new Mold();
    // the studio: stage rim, bleachers, trusses, slime pit
    g.box(0, -7.2, 0, 90, 0.4, 90, '#1c3a24'); for (const s of [-1, 1]) { g.box(s * (HALF + 0.55), -0.1, 0, 0.7, 0.5, HALF * 2 + 1.8, '#ffd24a').box(0, -0.1, s * (HALF + 0.55), HALF * 2 + 0.4, 0.5, 0.7, '#ffd24a').box(s * (HALF + 0.55), -3.7, 0, 0.5, 6.8, HALF * 2 + 1.4, '#3a1c66').box(0, -3.7, -HALF - 0.55, HALF * 2, 6.8, 0.5, '#3a1c66'); }
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) g.box(s * (14 + k * 2), -3 + k * 1.2, -1, 2, 7 + k * 0.2, 32, k % 2 ? '#4a2486' : '#5a2e9e');
    for (const s of [-1, 1]) { g.box(s * 11.5, 6, -14, 0.8, 26, 0.8, '#8a90a4').box(s * 11.5, 16, 4, 0.5, 0.5, 36, '#8a90a4'); for (let k = 0; k < 5; k++) g.box(s * 11.5, 15.2, -10 + k * 6, 1, 1.2, 1, '#2a2c3a'); } g.box(0, 18.6, -14, 24, 0.8, 0.8, '#8a90a4');
    g.box(0, 0.8, -12.4, 15, 7.6, 0.6, '#241044').box(0, -2, -13.5, 30, 12, 1, '#2e1458');
    G.add(g);
    const slime = G.tex(128, 128, (c, w) => { c.fillStyle = '#4fd83a'; c.fillRect(0, 0, w, w); for (let i = 0; i < 26; i++) { c.fillStyle = i % 2 ? '#7cf05a' : '#35b82c'; c.beginPath(); c.arc(rand(0, w), rand(0, w), rand(4, 15), 0, 7); c.fill(); } }, [7, 7]);
    const pit = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: slime })); pit.position.y = -5; G.scene.add(pit);
    const crowd = G.inst(new Mold().pill(0, 0.45, 0, 0.36, 0.5, '#ffffff').ball(0, 1.25, 0, 0.32, '#f0c09a').ball(0, 1.38, -0.05, 0.33, '#3a2418', { s: [1, 0.8, 1] }).pill(-0.42, 1, 0, 0.1, 0.5, '#ffffff', { rz: -0.4 }).pill(0.42, 1, 0, 0.1, 0.5, '#ffffff', { rz: 0.4 }), 96, { tint: true, cast: false }), SEAT = [];
    for (let i = 0; i < 96; i++) { const s = i % 2 ? 1 : -1, k = (i >> 1) % 6, r = Math.floor(i / 12); SEAT.push([s * (14 + k * 2), 0.55 + k * 1.3, -14 + r * 3.7 + (k % 2), s]); crowd.tint(i, ['#e8524a', '#4a86e8', '#ffd24a', '#4ae8b2', '#e84ad0', '#ffffff'][i * 7 % 6]); }
    const beam = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.04, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }), beams = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(2.6, 22, 20, 1, true).translate(0, -11, 0), beam); m.position.set(i % 2 ? 11.5 : -11.5, 15, -8 + (i >> 1) * 8); G.scene.add(m); return m; });

    // the wheel
    const wheel = new THREE.Group(); wheel.position.set(0, 10.4, -13.2); G.scene.add(wheel); const KIND = ['quiz', 'mem', 'sweep', 'shrink'];
    wheel.add(new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshBasicMaterial({ map: G.tex(512, 512, (c, w) => { c.translate(w / 2, w / 2); for (let i = 0; i < 8; i++) { const k = KIND[i % 4]; c.save(); c.rotate(i * TAU / 8); c.fillStyle = HUE[k]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, w / 2, -Math.PI / 2 - TAU / 16, -Math.PI / 2 + TAU / 16); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '900 92px system-ui'; c.fillText({ quiz: '?', mem: '★', sweep: '⟳', shrink: '▼' }[k], 0, -150); c.restore(); } }) })));
    const wm = new Mold().add(new THREE.TorusGeometry(6.1, 0.35, 8, 48), '#ffd24a').ball(0, 0, 0.1, 1, '#ffd24a', { s: [1, 1, 0.5] }); for (let i = 0; i < 24; i++) wm.ball(Math.sin(i / 24 * TAU) * 6.1, Math.cos(i / 24 * TAU) * 6.1, 0.35, 0.2, i % 2 ? '#fff' : '#ff5a6e'); wheel.add(wm.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }), false)); G.add(new Mold().cone(0, 16.4, -12.4, 0.7, 1.8, '#ff3a4e', { rx: Math.PI }));
    // the host: a very large television
    const tv = document.createElement('canvas'), face = document.createElement('canvas'); tv.width = 1024; tv.height = 420; face.width = face.height = 380; const tvTex = new THREE.CanvasTexture(tv); tvTex.colorSpace = THREE.SRGBColorSpace; let said = '';
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(14.2, 5.82), new THREE.MeshBasicMaterial({ map: tvTex })); screen.position.set(0, 1.5, -12.05); G.scene.add(screen);
    const say = (text, mood = 'smug', color = '#2a1460') => {
      if (said === text + mood) return; said = text + mood; const c = tv.getContext('2d'); c.fillStyle = color; c.fillRect(0, 0, 1024, 420); c.fillStyle = 'rgba(255,255,255,.06)'; for (let y = 0; y < 420; y += 12) c.fillRect(0, y, 1024, 5);
      drawFace(face, 'jerod', mood, 1); c.drawImage(face, 4, 20); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; const L = [''], w = text.split(' '); for (const q of w) { if ((L[L.length - 1] + ' ' + q).length > 15 && L[L.length - 1]) L.push(q); else L[L.length - 1] += (L[L.length - 1] ? ' ' : '') + q; }
      let px = Math.min(112, 350 / L.length); c.font = `900 ${px}px system-ui`; const m = Math.max(...L.map(l => c.measureText(l).width)); if (m > 610) { px *= 610 / m; c.font = `900 ${px}px system-ui`; } L.forEach((l, i) => c.fillText(l, 695, 212 + (i - (L.length - 1) / 2) * px * 1.12)); tvTex.needsUpdate = true;
    };
    // the floor
    const slab = G.inst(new Mold().box(0, -0.35, 0, W - 0.08, 0.6, W - 0.08, '#4a3a78').box(0, -0.06, 0, W - 0.08, 0.1, W - 0.08, '#e8e4ff'), 36, { cast: false }), glow = G.inst(new THREE.BoxGeometry(W - 0.34, 0.06, W - 0.34), 36, { tint: true, cast: false, mat: new THREE.MeshBasicMaterial() }), T = [], solids = [];
    for (let i = 0; i < 36; i++) { const q = { x: (i % N + 0.5) * W - HALF, z: (Math.floor(i / N) + 0.5) * W - HALF, y: 0, w: W, d: W, h: 0.6, col: i % N, row: Math.floor(i / N), dy: 0 }; T.push(q); solids.push(q); }
    const words = ZONE.map((c, i) => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, W * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })); m.position.set((i - 1) * W * 2, 0.06, -W * 1.2); m.visible = false; m.write = t => { const k = cv.getContext('2d'); k.clearRect(0, 0, 512, 512); k.fillStyle = '#fff'; k.strokeStyle = '#14101a'; k.lineJoin = 'round'; k.textAlign = 'center'; k.textBaseline = 'middle'; const ls = t.split(' '); let px = 190; k.font = `900 ${px}px system-ui`; const w = Math.max(...ls.map(l => k.measureText(l).width)); if (w > 480) px *= 480 / w; px = Math.min(px, 400 / ls.length); k.font = `900 ${px}px system-ui`; k.lineWidth = px * 0.16; ls.forEach((l, j) => { const y = 256 + (j - (ls.length - 1) / 2) * px * 1.05; k.strokeText(l, 256, y); k.fillText(l, 256, y); }); tx.needsUpdate = true; }; G.scene.add(m); return m; });
    const noodle = new THREE.Group(); { const m = new Mold().rod(0, 0.9, 0, 0.5, 0.7, 1.8, '#ffd24a').ball(0, 1.9, 0, 0.6, '#ff3a4e'); for (let i = 0; i < 9; i++) m.rod(0.9 + i * 1.02 + 0.3, 0.42, 0, 0.3, 0.3, 1.02, i % 2 ? '#ffffff' : '#ff8a3c', { rz: Math.PI / 2 }); noodle.add(m.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#402010' }))); G.scene.add(noodle); noodle.visible = false; } const noodle2 = noodle.clone(); noodle2.children[0].rotation.y = Math.PI; G.scene.add(noodle2);

    // the running order, the same on every phone
    const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(0, i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, qs = mix([...ASK]), SHOW = []; let end = 1.2;
    for (const [n, k] of ['quiz', 'mem', 'sweep', 'quiz', 'shrink', 'mem', 'sweep', 'quiz', 'mem', 'shrink'].entries()) {
      const r = { k, n, t0: end, go: end + SPIN, seg: KIND.indexOf(k) + (n % 2) * 4 }; r.end = end = r.go + LEN[k];
      if (k === 'quiz') r.q = qs.pop(); if (k === 'mem') r.safe = mix([...Array(36).keys()]).slice(0, n < 3 ? 6 : n < 7 ? 4 : 3); if (k === 'sweep' || n === 9) { r.dir = n > 5 ? -1 : 1; r.two = n === 6; }
      if (k === 'shrink') { const cx = Math.floor(rand(1, 5)), cz = Math.floor(rand(1, 5)); r.drop = []; [...Array(36).keys()].sort((a, b) => Math.hypot(b % N - cx, Math.floor(b / N) - cz) - Math.hypot(a % N - cx, Math.floor(a / N) - cz) + rand(-1.2, 1.2)).forEach((i, j) => { r.drop[i] = j < (n === 9 ? 29 : 31) ? 1.6 + j * 0.31 : 1e9; }); }
      SHOW.push(r);
    }
    const S = new Walker(this.id, { x: 0, z: W, yaw: Math.PI, camYaw: Math.PI, auto: 0, solids, speed: 7 + U.s * 0.1, jump: 9.2, grav: 24 }), me = nameOf(this.id), blob = new THREE.Mesh(new THREE.CircleGeometry(0.55, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.4, depthWrite: false })); G.scene.add(blob); S.p.root.scale.setScalar(1.35);
    const LIVES = 5 + Math.floor(U.a / 3); let clock = 0, hearts = LIVES, safe = 0, falls = 0, clean = true, cur = null, was = null, cheer = 0, sink = -1, talk = 0, line = '', wa = 0, cx = 0, cz = 0;
    // what tile i does at time T: [drop 0-1, colour]
    const tile = (i, r, t) => {
      const q = T[i], d = (at, back) => clamp((t - at) * 2.4, 0, 1) * (1 - clamp((t - back) * 1.6, 0, 1)), idle = HUE[r.k], wave = Math.sin(clock * 5 + q.col * 0.9 + q.row * 0.7) > 0;
      if (t < 0) return [0, wave ? idle : '#3a2c78'];
      if (r.k === 'quiz') { const z = q.col >> 1, bad = z !== r.q[2], out = d(7, 8.8); return [bad ? out : 0, t > 6.2 && bad && Math.sin(t * 30) > 0 ? '#ffffff' : t > 7 && !bad ? '#4ae86a' : ZONE[z]]; }
      if (r.k === 'mem') { const ok = r.safe.includes(i), show = r.n < 3 ? 3 : 2.5; return [ok ? 0 : d(6.3, 8), t < show ? (ok ? '#4aff7a' : '#2c2058') : t > 6.3 && ok ? '#4aff7a' : t > 5.5 && Math.sin(t * 30) > 0 ? '#ffffff' : '#5a4a9a']; }
      if (r.k === 'shrink') { const at = r.drop[i]; return [d(at, 13.2), t > at - 1.3 ? (Math.sin(t * 26) > 0 ? '#ffffff' : '#ff3a4e') : '#e84ad0']; }
      return [0, (q.col + q.row) % 2 ? '#ff8a3c' : '#ffc07a'];
    };
    const arm = (r, t) => r.dir * (0.9 * t + 0.045 * t * t) + 2.2, armOn = r => r && r.dir && clock > r.go - 1 && clock < r.end - 0.4;
    const fresh = () => { let b = null, bd = 1e9; for (const q of T) { const d = Math.hypot(q.x, q.z); if (!q.off && !q.soon && d < bd) { bd = d; b = q; } } return b || T[14]; };
    const common = (dt, t) => {
      SEAT.forEach(([x, y, z, s], i) => { const k = Math.abs(Math.sin(t * (4 + i % 3) + i)); crowd.set(i, x, y + k * (0.15 + cheer * 0.9), z, 0, -s * 1.2, 0, 1.15); }); beams.forEach((m, i) => { m.rotation.set(Math.sin(t * 0.7 + i) * 0.35, 0, (i % 2 ? -1 : 1) * (0.75 + Math.sin(t * 0.9 + i * 2) * 0.35)); }); slime.offset.set(Math.sin(t * 0.2) * 0.3, t * 0.03); cheer = Math.max(0, cheer - dt * 0.5);
      const tall = innerWidth < innerHeight; cx = damp(cx, S.x * (tall ? 0.42 : 0.3), 4, dt); cz = damp(cz, clamp(S.z, -7, 7) * 0.2, 4, dt); G.camera.position.set(cx, tall ? 18.5 : 10.2, (tall ? 23.5 : 14.6) + cz); G.camera.lookAt(cx * 0.9, tall ? 0.9 : 1.9, -3 + cz); G.focus.set(0, 0, 0);
    };
    const run = {
      side: { ...walk(S), down(dt) { clock += dt; }, tag: 2.9, tagSize: 1.5, craft(m) { m.q.root.scale.setScalar(1.35); return m.q.root; }, clock: v => (v === undefined ? clock : (clock = v)), on() {}, rise() { const q = fresh(); S.place(q.x, 3, q.z); hearts = Math.max(hearts, 2); safe = 2; sink = -1; } },
      state: { S, T, SHOW, W, tile, arm, armOn, get cur() { return cur; }, get clock() { return clock; }, get falls() { return falls; } },
      update(dt, t) {
        clock += dt; safe -= dt; talk -= dt; const r = cur = SHOW.find(q => clock < q.end) || null;
        if (!r) { const n = falls < 2 ? 3 : falls < 4 ? 2 : 1; cheer = 1; for (let i = 0; i < 5; i++) G.burst(rand(-6, 6), 6, rand(-6, 2), 20, ZONE, 6, 0.25, 5); say('Fine. You win.', 'hurt'); common(dt, t); G.win(n, falls ? `10 rounds and ${falls} dip${falls > 1 ? 's' : ''} in the slime. The prize is a used spool of filament.` : '10 rounds and bone dry. Jerod is rewriting the questions.'); return; }
        const u = clock - r.go;
        if (r !== was) { if (was && clean) { cheer = 1; Sfx.coin(); line = NICE[was.n % 5]; G.burst(S.x, 2, S.z, 24, ZONE, 6, 0.2); } was = r; clean = true; r.live = false; if (r.q) words.forEach((w, i) => w.write(r.q[1][i])); Sfx.buy(); }
        if (u > 0 && !r.live) { r.live = true; G.banner(NAMES[r.k]); Sfx.special(); line = ''; }
        words.forEach(w => { w.visible = r.k === 'quiz' && u > 0 && u < 7; });
        wa = r.seg * TAU / 8 + (1 - clamp((u + SPIN) / (SPIN - 0.5), 0, 1)) ** 3 * 17; wheel.rotation.z = wa; if (u < -0.6 && Math.floor(wa * 2) !== Math.floor((run.wa || 0) * 2)) Sfx.step(); run.wa = wa;
        for (let i = 0; i < 36; i++) { const q = T[i], [d, c] = tile(i, r, u), shut = u > LEN[r.k] - 1; q.off = d > 0.04; q.soon = !shut && tile(i, r, u + 1.1)[0] > 0.04; const y = -d * d * 6.5, s = d > 0.98 ? 0.001 : 1; slab.set(i, q.x, y, q.z, d * 0.5, 0, d * 0.3 * (i % 2 ? 1 : -1), s); glow.set(i, q.x, y + 0.02, q.z, d * 0.5, 0, d * 0.3 * (i % 2 ? 1 : -1), s); if (q.c !== c) { q.c = c; glow.tint(i, c); } }
        // the host never stops talking
        if (talk > 0) say(line, 'grin'); else if (u < -1) say(line || (r.n ? `Round ${r.n + 1}. Spin it!` : 'Welcome, victims.'), 'smug'); else if (u < 0) say(NAMES[r.k] + '!', 'surprised', '#5a1450');
        else if (r.k === 'quiz') say(u < 7 ? r.q[0] : r.q[1][r.q[2]] + '. Obviously.', u < 7 ? 'determined' : 'smug', '#14386a'); else if (r.k === 'mem') say(u < (r.n < 3 ? 3 : 2.5) ? 'Green is safe. Look!' : u < 6.3 ? `Stand on green! ${Math.ceil(6.3 - u)}` : 'Bye, tiles.', 'determined', '#14502a'); else if (r.k === 'sweep') say(r.two ? 'Two noodles. Jump!' : 'Jump the noodle!', 'rage', '#6a3010'); else say(r.dir ? 'Less floor AND a noodle.' : 'Red tiles are leaving.', 'rage', '#5a1450');
        const on = !!armOn(r), a = on ? arm(r, Math.max(0, u)) : 0, grow = clamp((clock - r.go + 1) * 1.5, 0, 1); noodle.visible = on; noodle2.visible = on && !!r.two; noodle.rotation.y = noodle2.rotation.y = -a; noodle.position.y = noodle2.position.y = (grow - 1) * 3;
        if (on && u > 0 && safe <= 0 && S.y < 0.62 && S.y > -0.6) for (const off of r.two ? [0, Math.PI] : [0]) { const c = Math.cos(a + off), s = Math.sin(a + off), along = S.x * c + S.z * s, cross = -S.x * s + S.z * c; if (along > 0.5 && along < 10.4 && Math.abs(cross) < 0.62) { const k = (12 - U.a * 0.4) * r.dir; S.vx = -s * k + c * 4; S.vz = c * k + s * 4; S.vy = 7; S.on = null; S.stun = 0.55; safe = 1; Sfx.hit(); G.shake(0.3); G.pop('BONK!', S.x, 2, S.z, 36, '#ffd24a'); } }
        S.update(dt, { noCam: true }); blob.visible = S.y > -0.1 && T.some(q => !q.off && Math.abs(q.x - S.x) < W / 2 && Math.abs(q.z - S.z) < W / 2); blob.position.set(S.x, 0.07, S.z); S.p.root.visible = safe <= 0 || Math.sin(t * 40) > -0.4;
        if (Math.abs(S.x) > HALF + 0.2 || Math.abs(S.z) > HALF + 0.2) if (S.on && S.y > -0.5) S.on = null;
        if (sink < 0 && S.y < -4.6) { sink = 1.1; hearts--; falls++; clean = false; G.burst(S.x, -4.6, S.z, 40, ['#7cf05a', '#4fd83a', '#c8ffb0'], 10, 0.5); Sfx.fart(); G.shake(0.3); G.flash('#4fd83a', 0.35); G.pop('SPLORP!', S.x, -2, S.z, 42, '#b8ff9a'); line = RUDE[(falls + r.n) % 6]; talk = 2.6; S.p.root.visible = false; }
        if (sink >= 0) { S.place(S.x, -12, S.z); S.p.root.visible = false; if ((sink -= dt) < 0) { if (hearts <= 0) { sink = 9; common(dt, t); G.lose(`${me} needs a towel. You lasted ${r.n + 1} of 10 rounds. Look for safe tiles first, then run.`); return; } const q = fresh(); S.place(q.x, 2.5, q.z); S.yaw = Math.PI; safe = 1.6; sink = -1; } }
        common(dt, t); G.stat(`Round ${r.n + 1} of 10`); G.bar(hearts / LIVES, 'Dry socks', hearts < 3 ? '#ff5a3c' : '#4ae86a');
      },
      over: common,
    };
    run.side.show = (f => (m, a, dt, t) => { f(m, a, dt, t); if (a[1] < -6) m.q.root.position.y = -50; })(run.side.show);
    return run;
  },
};
