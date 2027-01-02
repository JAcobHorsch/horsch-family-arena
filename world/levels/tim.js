// Tim and a fire hose. Real water arcs, spreading fire, and people who need catching.
import * as THREE from 'three';
import { Mold, matWorld } from '../art.js';
import { G, Walker, rand, clamp, damp, seeded, TAU } from '../engine.js';

const CREW = ['hayes', 'addi', 'brooks', 'dayne', 'samantha', 'erika'];
export default {
  id: 'tim', title: 'Five-Alarm Street', kind: 'Fire hose rescue', music: 'dread-night',
  line: '"Stand back. I have been waiting my whole life for this hose."',
  goal: 'Put out the street. When someone jumps, stand on their circle to catch them.',
  tip: 'Right thumb aims. Hold Spray. Fire spreads to nearby windows, so hit clusters first.',
  keysTip: 'WASD to move, drag to aim, hold Space to spray, K for a power blast.',
  controls: { stick: true, look: true, a: 'Spray', b: 'Blast' },
  build() {
    const U = G.up;
    G.sky({ top: '#0c1030', hor: '#5a2a4a', hemiTop: '#8a90d0', hemiBot: '#6a3a2a', hemi: 1.5, sun: 1.1, sunColor: '#a8b8ff', dir: [14, 30, 20], fog: [45, 140], stars: 500, shadow: 24 });
    const R = seeded(71), g = new Mold();
    g.box(0, -0.25, 0, 120, 0.5, 90, '#2c2e3c').box(0, 0.06, -9.5, 64, 0.14, 7, '#5c6070').box(0, 0.06, 13, 64, 0.14, 6, '#5c6070'); for (let x = -30; x < 31; x += 4) g.box(x, 0.015, 2, 2, 0.03, 0.2, '#ffd24a');
    // the fire engine, hydrants, puddles
    g.box(-15, 1.5, 9.4, 9, 2, 2.9, '#c8281e').box(-9.6, 1.4, 9.4, 2.2, 2.3, 2.9, '#c8281e').box(-9, 2.1, 9.4, 1.2, 0.9, 3, '#8ab0d8').box(-15, 2.7, 9.4, 8.6, 0.25, 1.1, '#d8dce8').box(-15, 1, 9.4, 9.1, 0.25, 3, '#fff').box(-9.6, 2.7, 9.4, 1, 0.3, 1.6, '#4a86e8'); for (const x of [-18, -12, -9.4]) for (const z of [7.95, 10.85]) g.rod(x, 0.6, z, 0.6, 0.6, 0.35, '#14101a', { rx: Math.PI / 2 }); for (let i = 0; i < 12; i++) g.box(-19 + i * 0.75, 2.88, 9.4, 0.1, 0.08, 1, '#8a90a4');
    for (const x of [-22, 22, 2]) g.rod(x, 0.55, 10.6, 0.22, 0.28, 0.9, '#ffd24a').ball(x, 1.05, 10.6, 0.25, '#ffd24a').rod(x, 0.7, 10.6, 0.1, 0.1, 0.75, '#e8a820', { rz: Math.PI / 2 });
    const wins = [], B = [], col = ['#8a4a3a', '#6a5a7a', '#9a7a4a', '#5a7468', '#8a5060'];
    for (let b = 0; b < 5; b++) {
      const cx = (b - 2) * 10.8, fl = [3, 4, 3, 5, 3][b], h = fl * 3.1 + 1;
      g.box(cx, h / 2, -17, 9.6, h, 8, col[b]).box(cx, h + 0.15, -17, 10, 0.5, 8.4, '#3a3440').box(cx, h * 0.5, -12.94, 9.7, 0.2, 0.2, '#3a3440').box(cx, 1.1, -12.94, 1.5, 2.3, 0.15, '#2a2030').box(cx, 2.5, -12.5, 2.4, 0.16, 1.1, '#3a3440');
      const name = G.sign(['BAIT SHOP', 'HM PLUMBING', 'TORTILLAS', 'KC HOTEL', 'GOOSE LAW'][b], 5, 0.8, '#1a1626', ['#ffb04a', '#4ae86a', '#ff8a7a', '#8ad8ff', '#ffd24a'][b], 0.75); name.position.set(cx, 3.2, -12.85); G.scene.add(name);
      for (let f = 1; f < fl; f++) for (let k = -1; k <= 1; k++) { const x = cx + k * 2.9, y = f * 3.1 + 1.6; g.box(x, y, -12.97, 1.7, 2, 0.16, '#d8ccb8').box(x, y, -12.9, 1.4, 1.7, 0.16, '#241c34').box(x, y - 1.05, -12.75, 2, 0.16, 0.5, '#d8ccb8'); wins.push({ x, y, b, f, k, heat: 0, wet: 0, char: 0 }); }
      B.push({ cx, h });
    }
    for (let i = 0; i < 26; i++) { const x = (i - 13) * 7 + R() * 3, h = 8 + R() * 22; g.box(x, h / 2, -42 - R() * 18, 6, h, 6, '#1a1c38'); for (let k = 0; k < 6; k++) g.box(x - 2 + R() * 4, R() * h, -38.8 - 0.0, 0.5, 0.7, 0.1, '#5a5880'); }
    G.add(g);
    const fm = G.inst(new THREE.ConeGeometry(0.5, 1.5, 7).translate(0, 0.5, 0), wins.length * 4, { mat: new THREE.MeshBasicMaterial(), tint: true, cast: false }), soot = G.inst(new THREE.CircleGeometry(1.2, 14), wins.length, { mat: new THREE.MeshBasicMaterial({ color: '#0c0810', transparent: true, opacity: 0.6, depthWrite: false }), cast: false });
    const smoke = G.inst(new THREE.IcosahedronGeometry(1, 1), 60, { mat: new THREE.MeshLambertMaterial({ color: '#4a4258', transparent: true, opacity: 0.45, depthWrite: false }), cast: false, receive: false }), sm = Array.from({ length: 60 }, () => ({ l: 0 })); let smi = 0;
    const glow = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ff7a2c', 0, 26, 1.4); G.scene.add(l); return l; }); const siren = new THREE.PointLight('#ff2a2a', 30, 24, 1.5); siren.position.set(-9.6, 4, 9); G.scene.add(siren);
    const WN = 240, water = G.inst(new THREE.IcosahedronGeometry(0.13, 0), WN, { mat: new THREE.MeshBasicMaterial({ color: '#8fe0ff' }), cast: false, receive: false }), drops = Array.from({ length: WN }, () => ({ l: 0 })); let wi = 0;
    const T = new Walker('tim', { x: 0, z: 4, yaw: Math.PI, camYaw: Math.PI, floor: 0, speed: 7.5, dist: 5.6, pitch: -0.12, auto: 0, minPitch: -0.75, camFloor: 0.5 });
    const noz = G.add(new Mold().rod(0, 0, 0.35, 0.05, 0.09, 0.7, '#ffd24a', { rx: Math.PI / 2 }).rod(0, 0, 0, 0.11, 0.11, 0.3, '#c8281e', { rx: Math.PI / 2 }));
    const hose = G.inst(new THREE.SphereGeometry(0.12, 6, 4), 150, { mat: new THREE.MeshLambertMaterial({ color: '#d8b060' }) });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.4, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#4ae86a', side: THREE.DoubleSide })); ring.visible = false; G.scene.add(ring);
    for (const i of [1, 9, 10, 15, 20, 24, 30]) if (wins[i]) wins[i].heat = 0.7;
    const aimD = new THREE.Vector3(), nz = new THREE.Vector3();
    let dmg = 0, saved = 0, lost = 0, next = 9, who = null, line = 0, tank = 100, flare = 16, time = 0, acc = 0, put = 0;
    const shoot = (sp, j) => { const d = drops[wi]; Object.assign(d, { x: nz.x, y: nz.y, z: nz.z, vx: aimD.x * sp + rand(-j, j), vy: aimD.y * sp + rand(-j, j), vz: aimD.z * sp + rand(-j, j), l: 1.7, p: j > 1 ? 1.6 : 1 }); wi = (wi + 1) % WN; };
    function douse(w, n) { w.heat -= n; w.wet = 3; if (w.heat <= 0) { w.heat = 0; w.wet = 9; put++; Sfx.coin(); G.pop('Psssh!', w.x, w.y + 0.5, -12, 26, '#8fe0ff'); G.burst(w.x, w.y, -12.4, 12, ['#fff', '#c8d8e8'], 3, 0.3, -3); } }
    const soak = (w, n) => { if (w.heat > 0) douse(w, n); else w.wet = Math.max(w.wet, 5); };
    const rain = (drops, water, dt, wet) => {
      for (let i = 0; i < WN; i++) {
          const d = drops[i]; if (d.l <= 0) continue; d.l -= dt; d.vy -= 11 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; let hit = d.y < 0.05;
          if (d.z < -12.8) { hit = true; for (const w of wins) if (Math.abs(d.x - w.x) < 1.35 && Math.abs(d.y - w.y) < 1.45) { wet(w, d.p); } }
          if (hit || d.l <= 0) { d.l = 0; water.hide(i); if (Math.random() < 0.25) G.burst(d.x, Math.max(0.05, d.y), d.z + 0.1, 1, ['#8fe0ff', '#fff'], 2, 0.08); } else water.set(i, d.x, d.y, d.z, Math.atan2(-d.vy, Math.hypot(d.vx, d.vz)), Math.atan2(d.vx, d.vz), 0, 1, 1, 2.6);
        }
    };
    const under = (x, z, r) => [T, ...G.pals].some(q => Math.hypot(q.x - x, q.z - z) < r);
    return {
      state: { T, wins, soak, get put() { return put; }, get who() { return who; }, get dmg() { return dmg; }, get saved() { return saved; }, get time() { return time; } },
      // a friend's phone: their own hose, telling the host which windows got wet
      local(dt, t, P, act, U) {
        const I = G.in, L = this.mine || (this.mine = { water: G.inst(new THREE.IcosahedronGeometry(0.13, 0), WN, { mat: new THREE.MeshBasicMaterial({ color: '#8fe0ff' }), cast: false, receive: false }), noz: G.add(new Mold().rod(0, 0, 0.35, 0.05, 0.09, 0.7, '#ffd24a', { rx: Math.PI / 2 }).rod(0, 0, 0, 0.11, 0.11, 0.3, '#c8281e', { rx: Math.PI / 2 })), drops: Array.from({ length: WN }, () => ({ l: 0 })), i: 0, acc: 0, tank: 100, hits: new Map(), since: 0 }); L.water.userData.local = L.noz.userData.local = true;
        const el = clamp(-P.pitch + 0.2, -0.35, 1.15), d = [Math.sin(P.camYaw) * Math.cos(el), Math.sin(el), Math.cos(P.camYaw) * Math.cos(el)], n = [P.x + d[0] * 0.55, 1.15 + d[1] * 0.55, P.z + d[2] * 0.55]; L.noz.position.set(...n); L.noz.lookAt(n[0] + d[0], n[1] + d[1], n[2] + d[2]);
        const fire = (sp, j) => { Object.assign(L.drops[L.i], { x: n[0], y: n[1], z: n[2], vx: d[0] * sp + rand(-j, j), vy: d[1] * sp + rand(-j, j), vz: d[2] * sp + rand(-j, j), l: 1.7, p: j > 1 ? 1.6 : 1 }); L.i = (L.i + 1) % WN; };
        if (I.a) { L.acc += dt * 75; while (L.acc > 1) { L.acc--; fire(25 + U.r * 1.2, 0.55); } if (Math.random() < 0.15) Sfx.step(); }
        if (I.bHit) { if (L.tank >= 35) { L.tank -= 35 - U.s * 2.5; Sfx.special(); G.shake(0.35); for (let i = 0; i < 90; i++) fire(24, 3.4); } else Sfx.denied(); } L.tank = Math.min(100, L.tank + dt * 6); G.dim('b', L.tank < 35);
        rain(L.drops, L.water, dt, (w, p) => { const i = wins.indexOf(w); L.hits.set(i, (L.hits.get(i) || 0) + 0.021 * p * (1 + U.w * 0.1)); });
        if ((L.since += dt) > 0.12 && L.hits.size) { L.since = 0; act('douse', { w: [...L.hits].map(([i, v]) => [i, Math.round(v * 1000) / 1000]) }); L.hits.clear(); }
      },
      update(dt, t) {
        const I = G.in; time += dt; T.update(dt, { noJump: true, speed: I.a ? 0.65 : 1 }); T.x = clamp(T.x, -28, 28); T.z = clamp(T.z, -11.5, 7.4);
        T.yaw = T.camYaw; const el = clamp(-T.pitch + 0.2, -0.35, 1.15);
        aimD.set(Math.sin(T.camYaw) * Math.cos(el), Math.sin(el), Math.cos(T.camYaw) * Math.cos(el)); nz.set(T.x, 1.15, T.z).addScaledVector(aimD, 0.55); noz.position.copy(nz); noz.lookAt(nz.x + aimD.x, nz.y + aimD.y, nz.z + aimD.z);
        T.pose = { set: { ar: -1.35 - el * 0.9, al: -1.35 - el * 0.9, arz: 0.28, alz: -0.28, tx: I.a ? -0.12 : 0.05 } };
        if (I.a) { acc += dt * 75; while (acc > 1) { acc--; shoot(25 + U.r * 1.2, 0.55); } if (Math.random() < 0.15) Sfx.step(); }
        if (I.bHit) { if (tank >= 35) { tank -= 35 - U.s * 2.5; Sfx.special(); G.shake(0.35); for (let i = 0; i < 90; i++) shoot(24, 3.4); T.vx -= aimD.x * 7; T.vz -= aimD.z * 7; } else Sfx.denied(); } tank = Math.min(100, tank + dt * 6); G.dim('b', tank < 35);
        rain(drops, water, dt, (w, p) => soak(w, 0.021 * p * (1 + U.w * 0.1)));
        let burning = 0, hot = [];
        wins.forEach((w, i) => {
          w.wet -= dt; if (w.heat > 0) { burning++; hot.push(w); w.heat = Math.min(1, w.heat + dt * (w.wet > 2.5 ? 0 : 0.035)); w.char = Math.min(1, w.char + dt * 0.05); dmg += dt * w.heat * 0.11 * (1 - U.a * 0.06) * (1 + G.pals.length * 0.35);
            if (w.heat > 0.75 && Math.random() < dt * 0.045 * (1 + G.pals.length * 0.6)) { const n = wins.filter(o => o.heat <= 0 && o.wet <= 0 && Math.hypot(o.x - w.x, o.y - w.y) < 5); if (n.length) { n[Math.floor(rand(0, n.length))].heat = 0.15; } } if (Math.random() < dt * 1.5) { const s = sm[smi]; Object.assign(s, { x: w.x, y: w.y + 1, z: -12, l: 4, r: rand(0.5, 1) }); smi = (smi + 1) % 60; } }
          for (let k = 0; k < 4; k++) { const n = i * 4 + k; if (w.heat > 0.02) { const s = (0.45 + w.heat) * (k === 3 ? 0.55 : 0.85) * (0.8 + 0.3 * Math.sin(t * 13 + n * 2)); fm.set(n, w.x + (k - 1) * 0.45 * (k < 3 ? 1 : 0), w.y - 0.85, -12.55 + (k === 3 ? 0.25 : 0), Math.sin(t * 9 + n) * 0.15, 0, Math.sin(t * 7 + n) * 0.22, s, s * 1.5, s); fm.tint(n, k === 3 ? '#fff0a0' : k === 1 ? '#ffb02c' : '#ff5a1c'); w.lit = true; } else if (w.lit) fm.hide(n); } if (w.heat <= 0) w.lit = false; if (w.char > 0) soot.set(i, w.x, w.y + 0.7, -12.78, 0, 0, 0, w.char, w.char * 1.3, 1);
        });
        for (let i = 0; i < 60; i++) { const s = sm[i]; if (s.l <= 0) continue; s.l -= dt; s.y += dt * 2.6; s.x += dt * 0.6; s.r += dt * 0.5; if (s.l <= 0) smoke.hide(i); else smoke.set(i, s.x, s.y, s.z, 0, 0, 0, s.r * Math.min(1, s.l)); }
        glow.forEach((l, i) => { const w = hot[Math.floor(i * hot.length / 3)]; l.intensity = w ? 40 * w.heat * (0.8 + Math.sin(t * 17 + i) * 0.2) : 0; if (w) l.position.set(w.x, w.y, -10); }); siren.color.set(Math.sin(t * 7) > 0 ? '#ff2a2a' : '#2a5aff');
        for (let i = 0; i < 150; i++) { const k = i / 149, x = T.x + (-14 - T.x) * k, z = T.z + 0.3 + (7.6 - T.z) * k; hose.set(i, x + Math.sin(k * 14) * 0.7 * Math.sin(k * 3.1), 0.1 + Math.max(0, 1 - k * 14) * 0.9, z + Math.cos(k * 11) * 0.4 * Math.sin(k * 3.1)); }
        // somebody is always stuck at a window
        next -= dt; if (!who && next <= 0 && saved + lost < 6) { const c = hot.filter(w => w.f >= 1), w = c[Math.floor(rand(0, c.length))] || wins[Math.floor(rand(0, wins.length))], p = G.person(CREW[saved + lost]); who = { p, x: w.x, y: w.y - 0.9, z: -12.2, t: 0, st: 'call', vy: 0 }; G.banner('Someone needs a catch!'); Sfx.screech(); }
        ring.visible = !!who && who.st !== 'run'; if (who) {
          who.t += dt; if (who.st === 'call') { ring.position.set(who.x, 0.16, -7.5); ring.scale.setScalar(1 + Math.sin(t * 6) * 0.1); if (Math.floor(who.t) !== Math.floor(who.t - dt) && Math.floor(who.t) % 3 === 0) G.pop('Help!', who.x, who.y + 2, who.z, 30); who.p.pose(dt, t, { speed: 0, spikeT: -1, set: { ar: -2.7 + Math.sin(t * 12) * 0.3, al: -2.7 - Math.sin(t * 12) * 0.3 } }); const close = under(who.x, -7.5, 1.5); if (close || who.t > 20) { who.st = 'jump'; who.vy = 4; who.t = 0; who.T = (4 + Math.sqrt(16 + 2 * 12 * (who.y - 1.2))) / 12; } }
          else if (who.st === 'jump') { who.vy -= 12 * dt; who.y += who.vy * dt; who.z += 4.7 / who.T * dt; who.p.root.rotation.x += dt * 5; who.p.pose(dt, t, { speed: 0, air: true, vy: 1, spikeT: -1, set: { ar: -2.9, al: -2.9 } }); if (who.y < 1.2) { const ok = under(who.x, who.z, 2); if (ok) { saved++; dmg = Math.max(0, dmg - 6); tank = 100; Sfx.victory(); G.pop('GOT YOU!', who.x, 3, who.z, 42, '#4ae86a'); } else { lost++; dmg += 8; Sfx.hurt(); G.pop('Ouch! (they are fine)', who.x, 2, who.z, 28); } who.st = 'run'; who.y = 0; who.p.root.rotation.x = 0; who.t = 0; } }
          else { who.z += dt * 7; who.p.root.rotation.y = 0; who.p.pose(dt, t, { speed: 6, spikeT: -1 }); if (who.t > 2.4) { G.scene.remove(who.p.root); who = null; next = rand(3, 6); } }
          if (who) who.p.root.position.set(who.x, who.y, who.z);
        }
        flare -= dt; if (flare <= 0 && time < 80) { flare = 13; for (let i = 0; i < 4; i++) { const w = wins[Math.floor(rand(0, wins.length))]; if (w.heat <= 0) w.heat = 0.35; } G.banner('Flare-up!'); Sfx.heavy(); }
        const all = saved + lost >= 6 && !who;
        G.stat(`${burning} fire${burning === 1 ? '' : 's'}\n${saved} of 6 caught`); G.bar(1 - dmg / 100, 'The street', dmg > 65 ? '#ff5a3c' : '#4ae86a');
        if (dmg >= 100) G.lose(`The street is toast, but ${saved} ${saved === 1 ? 'person' : 'people'} got out. Wet windows cannot catch fire, so spray ahead of the flames.`);
        else if (burning === 0 && all) G.win(dmg < 35 && saved >= 5 ? 3 : dmg < 65 ? 2 : 1, `${put} fires out and ${saved} of 6 caught in ${Math.round(time)} seconds. Tim would like to keep the hose.`);
      },
    };
  },
};
