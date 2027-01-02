// Jerod prints a tower, one layer at a time, from the top of it.
import * as THREE from 'three';
import { Mold, matWorld } from '../art.js';
import { G, clamp, damp, rand, TAU } from '../engine.js';

export default {
  id: 'jerod', title: 'Zero Percent Warp', kind: 'Tower stacker into space', music: 'dusk-comedy',
  line: '"Two hours in and no spaghetti. Do not breathe near it."',
  goal: 'Drop each layer on the last one. Whatever hangs over gets cut off. Reach 35 layers for three stars.',
  tip: 'Tap anywhere to drop the layer. Line up 4 perfect layers in a row to grow the print back.',
  keysTip: 'Space or click to drop the layer. 4 perfect layers in a row grow the print back.',
  controls: { taps: 'a' },
  build() {
    const U = G.up;
    G.sky({ top: '#2a3a7a', hor: '#8fd0f0', bot: '#e8c84a', fog: [60, 260], stars: 400, clouds: 14, shadow: 16, hemi: 1.7 });
    const H = 0.62, bed = new Mold();
    bed.rod(0, -0.3, 0, 70, 70, 0.2, '#6a8a9a').box(0, -0.15, 0, 9, 0.3, 9, '#2a2c3a').box(0, 0, 0, 8, 0.05, 8, '#3c4054');
    for (let i = -4; i <= 4; i++) bed.box(i, 0.03, 0, 0.03, 0.02, 8, '#5a6080').box(0, 0.03, i, 8, 0.02, 0.03, '#5a6080');
    for (const s of [-1, 1]) bed.box(s * 5.2, 0.6, 0, 0.5, 1.6, 1.2, '#4a505c');
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.2; bed.rod(Math.cos(a) * 15, 1, Math.sin(a) * 15, 1.2, 1.2, 1.1, ['#e8524a', '#4ae86a', '#4a86e8', '#e84ad0'][i % 4]).rod(Math.cos(a) * 15, 1, Math.sin(a) * 15, 1.6, 1.6, 0.12, '#2a2c3a'); }
    G.add(bed);
    const gantry = new THREE.Group(); G.scene.add(gantry);
    const gm = new Mold(); for (const s of [-1, 1]) gm.box(s * 5.2, -30, 0, 0.35, 68, 0.35, '#8a90a4').box(s * 5.2, 0, 0, 0.7, 0.7, 0.7, '#e8c84a'); gm.box(0, 0, 0, 10.6, 0.22, 0.22, '#c9ccd8').box(0, 0.3, 0, 10.6, 0.14, 0.14, '#c9ccd8'); gantry.add(gm.mesh(matWorld));
    const head = G.add(new Mold().box(0, 0.15, 0, 1.1, 1, 1, '#4a505c').box(0, 0.3, 0.52, 0.7, 0.35, 0.05, '#4adbe8').rod(0, -0.55, 0, 0.28, 0.07, 0.5, '#e8a04a').ball(0, -0.82, 0, 0.1, '#ff7a2c'));
    const layerMesh = (w, d, c) => { const m = new Mold().box(0, 0, 0, w, H, d, c); for (let i = -1; i <= 1; i++) m.box(0, i * H * 0.3, 0, w + 0.05, 0.045, d + 0.05, new THREE.Color(c).multiplyScalar(0.72)); return m.mesh(matWorld); };
    const hue = i => new THREE.Color().setHSL((0.12 + i * 0.022) % 1, 0.75, 0.6);
    const stack = [{ x: 0, z: 0, w: 4.2, d: 4.2 }];
    const base = layerMesh(4.2, 4.2, hue(0)); base.position.y = H / 2; G.scene.add(base);
    const J = G.person(this.id); J.root.position.set(0, H, 0); J.root.scale.setScalar(0.85);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); G.scene.add(ring);
    const falling = [], tint = new THREE.Color();
    let cur = null, streak = 0, hop = 0, ringT = 1, jx = 0, jz = 0, cy = 3, best = 0;
    const spawn = () => {
      const top = stack[stack.length - 1], n = stack.length, ax = n % 2 ? 'x' : 'z';
      cur = { ax, w: top.w, d: top.d, x: top.x, z: top.z, y: n * H + H / 2, ph: -Math.PI / 2, v: (1.35 + Math.min(1.5, n * 0.035)) * (1 - U.r * 0.035), c: hue(n), m: layerMesh(top.w, top.d, hue(n)) };
      G.scene.add(cur.m);
    };
    spawn();
    function drop() {
      const top = stack[stack.length - 1], a = cur.ax, s = a === 'x' ? 'w' : 'd', off = cur[a] - top[a], over = top[s] - Math.abs(off);
      G.scene.remove(cur.m); cur.m.geometry.dispose();
      if (over <= 0.05) { const m = layerMesh(cur.w, cur.d, cur.c); m.position.set(cur.x, cur.y, cur.z); G.scene.add(m); falling.push({ m, vx: 0, vy: 0, vz: 0, r: rand(-2, 2) }); return end(); }
      const perfect = Math.abs(off) < 0.14 * (1 + U.w * 0.09);
      if (perfect) {
        cur[a] = top[a]; streak++; ringT = 0; Sfx.coin(); G.pop(streak > 1 ? `Perfect x${streak}` : 'Perfect', cur.x, cur.y + 1.2, cur.z, 30, '#ffd24a');
        if (streak % 4 === 0) { cur.w = Math.min(4.2, cur.w + 0.7 + U.s * 0.08); cur.d = Math.min(4.2, cur.d + 0.7 + U.s * 0.08); Sfx.special(); G.banner('Power Gulp!'); G.shake(0.3); G.burst(cur.x, cur.y, cur.z, 30, ['#ffffff', '#f4f0e6'], 7, 0.2); }
      } else {
        streak = 0; Sfx.heavy(); const cut = Math.abs(off) * (1 - U.a * 0.05), sg = Math.sign(off);
        const fw = a === 'x' ? cut : cur.w, fd = a === 'z' ? cut : cur.d, m = layerMesh(fw, fd, cur.c);
        cur[s] = over; cur[a] = top[a] + off / 2;
        m.position.set(a === 'x' ? cur.x + sg * (over / 2 + cut / 2) : cur.x, cur.y, a === 'z' ? cur.z + sg * (over / 2 + cut / 2) : cur.z); G.scene.add(m);
        falling.push({ m, vx: a === 'x' ? sg * 1.5 : 0, vz: a === 'z' ? sg * 1.5 : 0, vy: 0, r: sg * 2.5 }); G.shake(0.1);
      }
      const m = layerMesh(cur.w, cur.d, cur.c); m.position.set(cur.x, cur.y, cur.z); G.scene.add(m);
      stack.push({ x: cur.x, z: cur.z, w: cur.w, d: cur.d }); G.share('l', cur.x, cur.z, cur.w, cur.d, stack.length - 1); hop = 1; best = stack.length - 1;
      if (best === 15) G.banner('Above the clouds'); if (best === 30) G.banner('Hello, space');
      if (best >= 50) { cur = null; G.win(3, '50 layers. The Masterprint. Zero warp.'); return; }
      spawn();
    }
    function end() {
      cur = null; const n = best >= 35 ? 3 : best >= 22 ? 2 : best >= 12 ? 1 : 0, msg = `${best} layers tall.`;
      G.out(n, n ? msg + (n === 3 ? ' You can see Kansas City from here.' : ' Chain perfect layers to widen the print.') : msg + ' Reach 12 layers for your first star.');
    }
    const common = (dt, t) => {
      const top = stack[stack.length - 1], n = stack.length;
      jx = damp(jx, top.x, 10, dt); jz = damp(jz, top.z, 10, dt); hop = Math.max(0, hop - dt * 3);
      J.root.position.set(jx, (n - (hop > 0.6 ? 1 : 0)) * H + Math.sin(Math.min(1, hop) * Math.PI) * 0.8, jz);
      J.pose(dt, t, { speed: 0, air: hop > 0, vy: 1, spikeT: -1, set: streak > 1 ? { ar: -2.8, al: -2.8 } : undefined });
      for (let i = falling.length - 1; i >= 0; i--) { const f = falling[i]; f.vy -= 20 * dt; f.m.position.x += f.vx * dt; f.m.position.y += f.vy * dt; f.m.position.z += f.vz * dt; f.m.rotation.x += f.r * dt * (f.vz ? 1 : 0.2); f.m.rotation.z -= f.r * dt * (f.vx ? 1 : 0.2); if (f.m.position.y < -40) { G.scene.remove(f.m); falling.splice(i, 1); } }
      ringT = Math.min(1, ringT + dt * 2.2); ring.position.set(top.x, (n - 0.5) * H, top.z); ring.scale.setScalar(2 + ringT * 6); ring.material.opacity = (1 - ringT) * 0.9;
      cy = damp(cy, n * H, 4, dt); const a = 0.78 + Math.sin(t * 0.13) * 0.14, d = innerWidth < innerHeight ? 13.5 : 11.5;
      G.camera.position.set(Math.sin(a) * d, cy + 5.6, Math.cos(a) * d); G.camera.lookAt(0, cy + 0.3, 0); G.focus.set(0, cy, 0);
      const up = Math.min(1, cy / 21), k = 1 - up * 0.86; G.skyTint(tint.setRGB(k * (1 - up * 0.3), k * (1 - up * 0.3), k)); G.clouds.visible = up < 0.8;
      gantry.position.y = damp(gantry.position.y, n * H + 4.2, 6, dt);
    };
    const SPOT = [[-8.5, -5.5], [5.5, -8.5], [-5, -14]];
    const lay = (m, [x, z, w, d, i]) => { const q = layerMesh(clamp(w, 0.05, 4.4), clamp(d, 0.05, 4.4), hue(i)); q.position.set(clamp(x, -9, 9), (clamp(i, 1, 60) + 0.5) * H, clamp(z, -9, 9)); m.tower.add(q); };
    return {
      side: {
        body: J.root, flat: [0], tag: 2.3, tagSize: 1.4, me: () => [stack.length, cur ? cur.x : 0, cur ? cur.z : 0, cur ? cur.w : 0, cur ? cur.d : 0, jx, jz],
        // a tower of their own, printed next to yours
        craft(m) { const [x, z] = SPOT[m.i % 3]; m.tower = new THREE.Group(); m.tower.position.set(x, 0, z); m.tower.add(layerMesh(4.2, 4.2, hue(0))); m.tower.children[0].position.y = H / 2; m.tower.userData.local = true; G.scene.add(m.tower); m.next = new THREE.Mesh(new THREE.BoxGeometry(1, H, 1), new THREE.MeshLambertMaterial({ color: '#ffd24a' })); m.next.userData.local = true; G.scene.add(m.next); m.q.root.scale.setScalar(0.85); return m.q.root; },
        show(m, a, dt, t) { const [x, z] = SPOT[m.i % 3], y = a[0] * H; m.q.root.position.set(x + a[5], y, z + a[6]); m.q.root.rotation.y = 0.6; m.q.pose(dt, t, { speed: 0, spikeT: -1 }); m.next.visible = a[3] > 0.1; m.next.position.set(x + a[1], y + H / 2, z + a[2]); m.next.scale.set(Math.max(0.1, a[3]), 1, Math.max(0.1, a[4])); m.next.material.color.copy(hue(a[0])); },
        on([k, ...a], m) { if (k === 'l' && m) lay(m, a); },
        // a fresh wide layer to build on
        rise() { const q = stack[stack.length - 1]; stack.push({ x: q.x, z: q.z, w: 2.8, d: 2.8 }); const m = layerMesh(2.8, 2.8, hue(stack.length - 1)); m.position.set(q.x, (stack.length - 0.5) * H, q.z); G.scene.add(m); best = stack.length - 1; G.share('l', q.x, q.z, 2.8, 2.8, best); streak = 0; spawn(); },
      },
      state: { get cur() { return cur; }, stack, get best() { return best; } },
      update(dt, t) {
        if (cur) {
          cur.ph += cur.v * dt; const top = stack[stack.length - 1]; cur[cur.ax] = top[cur.ax] + Math.sin(cur.ph) * 4.9;
          cur.m.position.set(cur.x, cur.y, cur.z); head.position.set(cur.x, cur.y + 1.25, cur.z); gantry.position.z = cur.z;
          if (Math.random() < 0.35) G.burst(cur.x, cur.y + 0.35, cur.z, 1, ['#ffb04a', '#ff7a2c'], 1.5, 0.07, 6);
          if (G.in.aHit) drop();
        }
        common(dt, t); G.stat(`${best} layers`);
      },
      over: common,
    };
  },
};
