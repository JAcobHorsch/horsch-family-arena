// Sonya climbs a spiral of flying books. She has achieved total calm, so she floats.
import * as THREE from 'three';
import { Mold, matWorld } from '../art.js';
import { G, Walker, shift, seeded, damp, TAU } from '../engine.js';
import { walk } from '../side.js';

export default {
  id: 'sonya', title: 'The Library in the Sky', kind: 'Floating platform climb', music: 'title',
  line: '"Thirty years overdue. I am completely calm about it."',
  goal: 'Climb to the reading nook at the top. Collect the glowing overdue books on the way.',
  tip: 'Tap Jump to hop. Hold it in the air and she floats.',
  keysTip: 'WASD to move, drag to look, Space to jump. Hold Space in the air to float.',
  controls: { stick: true, look: true, a: 'Jump\n+ float' },
  build() {
    const U = G.up;
    G.sky({ top: '#3a2470', hor: '#ffb48a', bot: '#7a4a8e', hemiTop: '#ffe0ff', hemiBot: '#6a4a8a', hemi: 1.9, sun: 2.2, fog: [50, 190], stars: 260, clouds: -40, cloudTint: '#ffc9b0', shadow: 20 });
    const R = seeded(21), COV = ['#c94f3f', '#3a6b8a', '#3a7a52', '#8a5aa8', '#d49a3a', '#b0487a'];
    // the tower of shelves in the middle
    const shelf = new Mold();
    for (let y = -14; y < 44; y += 2.4) {
      shelf.rod(0, y, 0, 4.5, 4.5, 0.25, '#7a4a2a');
      for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, h = 1.3 + R() * 0.7; shelf.box(Math.sin(a) * 4, y + h / 2 + 0.1, Math.cos(a) * 4, 0.5, h, 0.7, COV[Math.floor(R() * 6)], { ry: a }); }
    }
    shelf.rod(0, 15, 0, 3.6, 3.6, 60, '#4a2a1e'); G.add(shelf);
    const fly = [];
    for (let i = 0; i < 16; i++) { const m = new THREE.Group(), c = COV[i % 6], wing = s => { const w = new Mold().box(s * 0.45, 0, 0, 0.9, 0.05, 1.2, c).box(s * 0.43, 0.05, 0, 0.82, 0.06, 1.1, '#fff7e2').mesh(matWorld); m.add(w); return w; }; fly.push({ m, l: wing(-1), r: wing(1), a: R() * TAU, y: R() * 42, d: 15 + R() * 12, v: 0.15 + R() * 0.2 }); G.scene.add(m); }

    const S = new Walker(this.id, { glide: 1.9 * (1 - U.s * 0.06), speed: 6.4 * (1 + U.a * 0.025), jump: 9 * (1 + U.r * 0.02), dist: 7, pitch: 0.3, air: 6, auto: 1.1 });
    const aura = new THREE.Mesh(new THREE.SphereGeometry(1.05, 20, 14), new THREE.MeshBasicMaterial({ color: '#e0b8ff', transparent: true, opacity: 0, depthWrite: false })); G.scene.add(aura);
    const plats = [], over = [], book = (w, d, h, c) => {
      const m = new Mold(); m.box(0, -0.05, 0, w, 0.1, d, c).box(0, -h + 0.05, 0, w, 0.1, d, c).box(-w / 2 + 0.06, -h / 2, 0, 0.13, h, d, c).box(0.05, -h / 2, 0, w - 0.25, h - 0.2, d - 0.3, '#fff7e2');
      for (let i = 1; i < 4; i++) m.box(0.06, -h / 2 + (i - 2) * h * 0.2, 0, w - 0.22, 0.02, d - 0.28, '#d8c8a8');
      m.box(0, 0.005, 0, w * 0.6, 0.02, d * 0.12, '#ffd24a').box(0, 0.005, d * 0.25, w * 0.4, 0.02, d * 0.05, '#ffd24a'); return m.mesh(matWorld);
    };
    let ang = 0, y = 0;
    const N = 36;
    for (let i = 0; i < N; i++) {
      const last = i === N - 1, kind = last ? 'top' : i < 4 || i % 9 === 0 ? 'still' : ['slide', 'still', 'sink', 'lift', 'pillow', 'still', 'page'][i % 7];
      const w = last ? 7 : i % 9 === 0 ? 4 : 2.9 - Math.min(0.9, i * 0.025), r = 9 + (i % 3) * 0.7;
      const p = { i, kind, w, d: w, h: 0.55, x: Math.sin(ang) * r, z: Math.cos(ang) * r, y, a: ang, orb: r, by: y, sink: 0, check: i % 9 === 0 };
      if (kind === 'pillow') { const m = new Mold().ball(0, -0.3, 0, 1, '#ff9ac2', { s: [1.5, 0.42, 1.5] }); for (const q of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.ball(q[0] * 1.05, -0.28, q[1] * 1.05, 0.2, '#ffd24a'); p.mesh = m.mesh(matWorld); p.bounce = 13.5; p.w = p.d = 2.5; }
      else if (kind === 'page') { p.w = p.d = 2.4; p.h = 0.15; p.mesh = new Mold().box(0, -0.06, 0, 2.4, 0.1, 2.4, '#fff7e2').box(0, 0, -0.5, 1.7, 0.02, 0.1, '#8a7a9a').box(0, 0, 0, 1.7, 0.02, 0.1, '#8a7a9a').box(-0.2, 0, 0.5, 1.3, 0.02, 0.1, '#8a7a9a').mesh(matWorld); }
      else p.mesh = book(p.w, p.d, 0.55, last ? '#5a2a8a' : COV[i % 6]);
      if (!last) p.mesh.rotation.y = 0;
      p.mesh.position.set(p.x, p.y, p.z); G.scene.add(p.mesh); plats.push(p); S.solids.push(p);
      if (i > 1 && i % 3 === 2 && over.length < 12) {
        const m = new THREE.Group(); m.add(book(0.6, 0.8, 0.18, '#ffd24a')); m.children[0].material = new THREE.MeshBasicMaterial({ vertexColors: true }); m.children[0].rotation.x = 1.2;
        m.position.set(p.x, y + (kind === 'pillow' ? 4 : 1.5), p.z); G.scene.add(m); over.push({ m, p, up: kind === 'pillow' ? 4 : 1.5, on: true });
      }
      const gap = kind === 'pillow' ? 0.62 : 0.43 + (i % 4) * 0.035; ang += gap; y += kind === 'pillow' ? 2.6 : 0.75 + (i % 3) * 0.2;
      if (last) { // the nook: armchair, lamp, tea
        const n = new Mold(); n.box(0, 0.35, -1.6, 1.5, 0.6, 1.3, '#8a4a9e').box(0, 1, -2.2, 1.5, 1.2, 0.35, '#8a4a9e').box(-0.85, 0.65, -1.6, 0.3, 0.7, 1.3, '#7a3a8e').box(0.85, 0.65, -1.6, 0.3, 0.7, 1.3, '#7a3a8e').rod(1.9, 1, -2, 0.05, 0.05, 2, '#ffd24a').cone(1.9, 2.2, -2, 0.55, 0.6, '#ffe9a0').rod(-1.8, 0.4, -1.5, 0.45, 0.45, 0.08, '#7a4a2a').rod(-1.8, 0.2, -1.5, 0.06, 0.1, 0.4, '#7a4a2a').rod(-1.8, 0.55, -1.5, 0.13, 0.09, 0.18, '#fff');
        const o = G.add(n); o.position.set(p.x, p.y, p.z); p.top = true;
      }
    }
    S.place(plats[0].x, 0, plats[0].z, Math.PI / 2);
    let check = plats[0], got = 0, falls = 0, t0 = 0, a = 0;
    return {
      side: {
        ...walk(S, { extra: () => S.gliding, pose: a => (a[7] ? { ar: -0.2, al: -0.2, arz: -1.5, alz: 1.5, lr: 0.35, ll: 0.15, sr: 0.5, sl: 0.3 } : undefined) }), race: 45,
        on([k, i]) { const o = over[i]; if (k === 'o' && o && o.on) { o.on = false; o.m.visible = false; got++; G.burst(o.m.position.x, o.m.position.y, o.m.position.z, 14, ['#ffd24a', '#fff'], 4, 0.12); } },
        rise(a) { for (const p of plats) if (p.check && p.by < a[1] && p.i > check.i) check = p; S.place(check.x, check.y + 0.4, check.z, check.a + Math.PI / 2); },
      },
      state: { S, plats, over, take(o, x, y, z) { G.share('o', over.indexOf(o)); o.on = false; o.m.visible = false; got++; Sfx.coin(); G.pop('LATE FEE!', x, y + 2, z, 28, '#ffd24a'); G.burst(o.m.position.x, o.m.position.y, o.m.position.z, 14, ['#ffd24a', '#fff'], 4, 0.12); }, get got() { return got; } },
      update(dt, t) {
        t0 += dt;
        for (const p of plats) {
          let yy = p.by + Math.sin(t * 1.2 + p.i) * 0.08, aa = p.a;
          if (p.kind === 'slide') aa += Math.sin(t * 0.9 + p.i) * 0.17;
          if (p.kind === 'lift') yy += Math.sin(t * 1.1 + p.i) * 0.7;
          if (p.kind === 'sink' || p.kind === 'page') { p.sink = S.on === p ? p.sink + dt * (p.kind === 'page' ? 1.5 : 0.7) : Math.max(0, p.sink - dt * 2); yy -= p.sink; }
          shift(p, Math.sin(aa) * p.orb, yy, Math.cos(aa) * p.orb); p.mesh.position.set(p.x, p.y, p.z);
          if (p.kind === 'page') p.mesh.rotation.z = Math.sin(t * 2 + p.i) * 0.04;
        }
        S.update(dt);
        a = damp(a, S.gliding ? 0.28 : 0, 8, dt); aura.material.opacity = a; aura.position.set(S.x, S.y + 0.9, S.z); aura.scale.setScalar(1 + Math.sin(t * 5) * 0.05);
        if (S.gliding && Math.random() < 0.3) G.burst(S.x, S.y + 0.2, S.z, 1, ['#e0b8ff', '#ffffff'], 1, 0.09, 1);
        if (S.on && S.on.check && S.on.i > check.i) { check = S.on; G.banner('Bookmarked'); Sfx.buy(); }
        for (const o of over) if (o.on) {
          o.m.position.set(o.p.x, o.p.by + o.up + Math.sin(t * 2 + o.p.i) * 0.15, o.p.z); o.m.rotation.y = t * 2;
          if (Math.hypot(S.x - o.p.x, S.z - o.p.z) < 1.25 + U.w * 0.18 && Math.abs(S.y + 0.9 - o.m.position.y) < 1.5) this.state.take(o, S.x, S.y, S.z);
        }
        for (const f of fly) { f.a += f.v * dt; const w = Math.sin(t * 7 + f.d) * 0.6; f.l.rotation.z = -w; f.r.rotation.z = w; f.m.position.set(Math.cos(f.a) * f.d, f.y + Math.sin(t + f.d) * 0.6, Math.sin(f.a) * f.d); f.m.rotation.y = -f.a + Math.PI; }
        if (S.y < check.by - 7) { falls++; S.place(check.x, check.y + 0.4, check.z, check.a + Math.PI / 2); G.banner('Shhh!'); Sfx.denied(); }
        G.stat(`${got} of ${over.length} books`); G.bar(S.y / plats[N - 1].by, 'Climb', '#e0b8ff');
        if (S.on && S.on.top) { const n = got >= over.length - 1 ? 3 : got >= 7 ? 2 : 1; G.burst(S.x, S.y + 1, S.z, 40, ['#ffd24a', '#e0b8ff', '#fff'], 7, 0.16); G.win(n, `${got} overdue books recovered in ${Math.round(t0)} seconds${falls ? `, with ${falls} dramatic fall${falls > 1 ? 's' : ''}` : ' without one fall'}.`); }
      },
    };
  },
};
