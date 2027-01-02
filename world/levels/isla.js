// Isla's crib mobile, from the inside: tiny planets with their own gravity.
import * as THREE from 'three';
import { Mold, matWorld, matFacet } from '../art.js';
import { G, clamp, damp, rand, seeded, TAU } from '../engine.js';

const V = THREE.Vector3;
export default {
  id: 'isla', title: 'Crib Mobile Galaxy', kind: 'Tiny-planet gravity adventure', music: 'title',
  line: '"Goo." (Translation: I run this galaxy.)',
  goal: 'Crawl around each little world, grab every bottle, then ride the star to the next one.',
  tip: 'You can walk all the way around, even upside down. Flex pops the dust bunnies.',
  keysTip: 'WASD to crawl, drag to turn, Space to jump, K to flex. You can go upside down.',
  controls: { stick: true, look: true, a: 'Jump', b: 'FLEX' },
  build() {
    const U = G.up;
    G.sky({ top: '#1a1040', hor: '#4a2a7a', bot: '#1a1040', hemiTop: '#ffe8ff', hemiBot: '#a890e0', hemi: 2.1, sun: 1.9, fog: [90, 260], stars: 900, shadow: 16 });
    const R = seeded(91), PL = [
      { n: 'Cookie', p: [0, 0, 0], r: 6 }, { n: 'Moon Cheese', p: [22, 9, 12], r: 5 }, { n: 'Yarn Ball', p: [40, 2, -8], r: 6.5 },
      { n: 'Garden', p: [30, 20, -34], r: 7 }, { n: 'Donut', p: [2, 28, -42], r: 5.5 }, { n: 'Grandpa\'s Head', p: [-24, 16, -22], r: 8 },
    ].map(q => ({ ...q, c: new V(...q.p) }));
    const dirs = (n, seed) => { const r = seeded(seed), o = []; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, k = Math.sqrt(1 - y * y), a = i * 2.39996 + r() * 0.5; o.push(new V(Math.cos(a) * k, y, Math.sin(a) * k)); } return o; };
    const up = new V(0, 1, 0), onto = (m, pl, d, fn) => { const o = new Mold(); fn(o); const q = new THREE.Quaternion().setFromUnitVectors(up, d), b = o.geometry(), p = pl.c.clone().addScaledVector(d, pl.r); b.applyQuaternion(q).translate(p.x, p.y, p.z); const a = b.attributes; for (const k of ['position', 'normal', 'color']) for (const v of a[k].array) m[k.slice(0, 3)].push(v); for (const v of a.uv.array) m.uv.push(v); };
    PL.forEach((pl, k) => {
      const m = new Mold(), c = pl.c, S = (r, col, d = 2) => m.add(new THREE.IcosahedronGeometry(r, d + 2), col, c.x, c.y, c.z);
      if (k === 0) { S(6, '#d99a54'); dirs(26, 3).forEach((d, i) => m.ball(c.x + d.x * 5.9, c.y + d.y * 5.9, c.z + d.z * 5.9, 0.5 + (i % 3) * 0.15, '#5a3420')); }
      if (k === 1) { S(5, '#ffd95a'); dirs(22, 4).forEach((d, i) => m.ball(c.x + d.x * 4.9, c.y + d.y * 4.9, c.z + d.z * 4.9, 0.4 + (i % 4) * 0.17, '#e8a828', { s: [1, 1, 1] })); }
      if (k === 2) { S(6.4, '#e84a92'); for (let i = 0; i < 16; i++) m.add(new THREE.TorusGeometry(6.35, 0.2, 5, 50), i % 2 ? '#ff7ab4' : '#d03a80', c.x, c.y, c.z, { rx: i * 0.7, ry: i * 1.1 }); }
      if (k === 3) { S(7, '#7ac850'); dirs(40, 5).forEach((d, i) => onto(m, pl, d, o => { if (i % 4 === 0) o.rod(0, 0.6, 0, 0.14, 0.2, 1.2, '#8a5a34').ball(0, 1.6, 0, 0.75, '#3f9a3a'); else { o.rod(0, 0.3, 0, 0.04, 0.04, 0.6, '#3f8a2e'); for (let j = 0; j < 5; j++) o.ball(Math.cos(j * 1.26) * 0.17, 0.62, Math.sin(j * 1.26) * 0.17, 0.12, ['#ff7ab4', '#ffd24a', '#fff'][i % 3]); o.ball(0, 0.64, 0, 0.1, '#ffb02c'); } })); }
      if (k === 4) { S(5.5, '#ff9ac8'); dirs(70, 6).forEach((d, i) => onto(m, pl, d, o => o.pill(0, 0.03, 0, 0.09, 0.35, ['#4adbe8', '#ffd24a', '#fff', '#8a4ae8'][i % 4], { rz: Math.PI / 2, ry: i }))); }
      if (k === 5) { S(8, '#f0c09a'); const at = (a, e, r) => [c.x + Math.sin(a) * Math.cos(e) * r, c.y + Math.sin(e) * r, c.z + Math.cos(a) * Math.cos(e) * r]; for (const s of [-1, 1]) { m.ball(...at(s * 0.4, 0.15, 7.5), 1.25, '#fff').ball(...at(s * 0.4, 0.15, 8.5), 0.45, '#14101a').pill(...at(s * 0.42, 0.48, 7.9), 0.3, 1.6, '#8a8078', { rz: Math.PI / 2 + s * 0.15, ry: s * 0.4 }).ball(...at(s * 1.57, 0, 8), 1.3, '#e8b088', { s: [0.6, 1.2, 1] }); } m.ball(...at(0, -0.1, 8.1), 1, '#e8a888').pill(...at(0, -0.38, 7.7), 0.45, 2.2, '#a89888', { rz: Math.PI / 2 }); dirs(90, 7).forEach((d, i) => { if (d.y > 0.35 || (d.z < -0.1 && d.y > -0.3)) m.ball(c.x + d.x * 7.7, c.y + d.y * 7.7, c.z + d.z * 7.7, 0.75, i % 2 ? '#a89a8c' : '#b8ac9c'); }); }
      pl.m = G.add(m, k === 2 ? matFacet : matWorld);
      // mobile strings up into the dark
      const s = new Mold().rod(c.x, c.y + pl.r + 40, c.z, 0.05, 0.05, 80, '#fff2c0'); G.add(s, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.35 }), false, false);
    });
    const botM = new Mold().rod(0, 0.35, 0, 0.2, 0.2, 0.6, '#fff').rod(0, 0.28, 0, 0.21, 0.21, 0.35, '#fff6d8').rod(0, 0.7, 0, 0.22, 0.22, 0.12, '#4adbe8').ball(0, 0.85, 0, 0.13, '#ffb088', { s: [1, 1.4, 1] }), bots = [], bun = [];
    PL.forEach((pl, k) => { const ds = dirs(5, 20 + k); ds.forEach((d, i) => { const m = G.add(botM); bots.push({ k, d, m, on: true, ph: i }); }); for (let i = 0; i < 1 + Math.floor(k * 0.8); i++) { const g = new Mold(); for (let j = 0; j < 12; j++) g.ball(Math.cos(j * 2.4) * 0.3, 0.45 + Math.sin(j * 1.7) * 0.28, Math.sin(j * 2.4) * 0.3, 0.27, j % 2 ? '#b8b0cc' : '#a098b8'); g.ball(-0.14, 0.6, 0.5, 0.09, '#fff').ball(0.14, 0.6, 0.5, 0.09, '#fff').ball(-0.14, 0.6, 0.57, 0.05, '#e8322a').ball(0.14, 0.6, 0.57, 0.05, '#e8322a').pill(-0.14, 1.1, 0, 0.08, 0.35, '#b8b0cc', { rz: 0.2 }).pill(0.14, 1.1, 0, 0.08, 0.35, '#b8b0cc', { rz: -0.2 }); bun.push({ k, n: dirs(7, 50 + k + i)[(i + 3) % 7].clone(), f: new V(1, 0, 0.3), m: G.add(g), on: true, hop: rand(0, 3) }); } });
    const starG = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? 0.45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1 }).translate(0, 0, -0.15); })();
    const star = new THREE.Mesh(starG, new THREE.MeshBasicMaterial({ color: '#ffd24a' })); star.visible = false; G.scene.add(star);
    const P = G.person(this.id), I3 = { n: new V(0, 1, 0), f: new V(0, 0, 1), face: new V(0, 0, 1), h: 0, vh: 0 }, tmp = new V(), side = new V(), mv = new V(), pos = new V(), mx = new THREE.Matrix4(), camP = new V(0, 12, -8), camU = new V(0, 1, 0), vel = new V();
    let cur = 0, fly = null, got = 0, hearts = 5 + Math.floor(U.a / 2), safe = 0, flex = 0, cool = 0, time = 0, walked = 0, popd = 0, pitch = 0.62;
    const tangent = (v, n) => v.addScaledVector(n, -v.dot(n)).normalize();
    const left = () => bots.filter(b => b.k === cur && b.on).length;
    const orient = (o, p, n, f) => { side.crossVectors(n, f).normalize(); tmp.crossVectors(side, n); mx.makeBasis(side, n, tmp); o.position.copy(p); o.quaternion.setFromRotationMatrix(mx); };
    function poof(b, far) { b.on = false; if (!far) G.share('u', bun.indexOf(b)); G.scene.remove(b.m); popd++; Sfx.coin(); G.pop('POOF!', b.m.position.x, b.m.position.y, b.m.position.z, 32, '#ffd24a'); G.burst(b.m.position.x, b.m.position.y, b.m.position.z, 20, ['#b8b0cc', '#fff'], 4, 0.2, 0); }
    function drink(b, far) { b.on = false; b.m.visible = false; got++; const p = b.m.position; G.burst(p.x, p.y, p.z, 12, ['#fff', '#4adbe8'], 4, 0.14, 2); if (far) return; G.share('b', bots.indexOf(b)); Sfx.coin(); G.pop(left() ? `${left()} to go` : 'All of them!', p.x, p.y, p.z, 26, '#ffd24a'); }
    // how: 0 crawling, 1 in the air, 2 flexing
    const crawl = (P, dt, t, how, v) => { const w = Math.sin(t * 13) * Math.min(1, v / 3); P.pose(dt, t, { speed: 0, air: false, spikeT: -1, set: how === 2 ? { ar: 0, al: 0, arz: -1.5, alz: 1.5, fr: -2.3, fl: -2.3 } : how === 1 ? { ar: -2.6, al: -2.6, lr: -0.5, ll: 0.4 } : { hipY: 0.42, tx: 1.25, hx: -1.05, ar: -1.25 + w * 0.5, al: -1.25 - w * 0.5, lr: -0.1 + w * 0.5, ll: -0.1 - w * 0.5, sr: 1.5, sl: 1.5 } }); };
    return {
      side: {
        body: P.root, flat: [0, 10], jump: 60, tag: 1.5, tagSize: 0.7, me: () => [fly ? cur + 1 : cur, pos.x, pos.y, pos.z, I3.n.x, I3.n.y, I3.n.z, I3.face.x, I3.face.y, I3.face.z, fly ? 3 : flex > 0 ? 2 : I3.h > 0 ? 1 : 0, vel.length()],
        show(m, a, dt, t) { const p = new V(a[1], a[2], a[3]), n = new V(a[4], a[5], a[6]).normalize(), f = tangent(new V(a[7], a[8], a[9]), n); orient(m.q.root, p, n, f); if (a[10] === 3) { m.q.root.rotateX(t * 7); G.burst(p.x, p.y, p.z, 1, ['#ffd24a', '#fff'], 2, 0.16, 0); } crawl(m.q, dt, t, a[10] === 3 ? 1 : a[10], a[11]); },
        on([k, i]) { if (k === 'b' && bots[i] && bots[i].on) drink(bots[i], true); else if (k === 'u' && bun[i] && bun[i].on) poof(bun[i], true); },
        rise(a) { cur = clamp(a[0] | 0, 0, PL.length - 1); fly = null; star.visible = false; I3.n.set(a[1], a[2], a[3]).sub(PL[cur].c).normalize(); tangent(I3.f, I3.n); I3.face.copy(I3.f); I3.h = 2; I3.vh = 0; vel.set(0, 0, 0); hearts = Math.max(3, hearts); safe = 3; flex = 0; camP.copy(PL[cur].c).addScaledVector(I3.n, PL[cur].r + 8); },
      },
      state: { I3, PL, poof, bots, star, bun, get cur() { return cur; }, get fly() { return fly; }, get hearts() { return hearts; }, get got() { return got; } },
      update(dt, t) {
        const I = G.in; time += dt; safe -= dt; flex -= dt; cool -= dt; const pl = PL[cur];
        if (fly) {
          fly.t += dt / 2.1; const u = Math.min(1, fly.t), e = u * u * (3 - 2 * u); pos.lerpVectors(fly.a, fly.b, e).addScaledVector(fly.up, Math.sin(u * Math.PI) * 7); P.root.position.copy(pos); P.root.rotateX(dt * 7); P.root.rotateZ(dt * 2); P.pose(dt, t, { speed: 0, air: true, vy: 1, spikeT: -1, set: { ar: -2.9, al: -2.9, lr: 0.2, ll: 0.2 } });
          G.burst(pos.x, pos.y, pos.z, 1, ['#ffd24a', '#fff', '#ff9ac8'], 2, 0.16, 0);
          if (u >= 1) { cur++; I3.n.copy(fly.b).sub(PL[cur].c).normalize(); I3.h = 0; I3.vh = 0; I3.f.copy(tangent(I3.f.clone(), I3.n)); I3.face.copy(I3.f); fly = null; vel.set(0, 0, 0); Sfx.stomp(); G.shake(0.3); G.banner(PL[cur].n); G.burst(pos.x, pos.y, pos.z, 20, ['#fff', '#ffd24a'], 5, 0.16, 3); }
        } else {
          I3.f.applyAxisAngle(I3.n, -I.lookX); pitch = clamp(pitch + I.lookY * 0.6, 0.25, 1.15);
          side.crossVectors(I3.f, I3.n); const m = Math.min(1, Math.hypot(I.x, I.y)), sp = flex > 0.2 ? 0 : 5.2 * (1 + U.r * 0.04); mv.copy(I3.f).multiplyScalar(I.y).addScaledVector(side, I.x).multiplyScalar(m > 0.12 ? sp / Math.max(1, Math.hypot(I.x, I.y)) : 0);
          vel.lerp(mv, 1 - Math.exp(-dt * 10)); const v = vel.length();
          if (v > 0.05) { const ax = tmp.crossVectors(I3.n, vel).normalize(), an = v * dt / (pl.r + I3.h); I3.n.applyAxisAngle(ax, an).normalize(); I3.f.applyAxisAngle(ax, an); vel.applyAxisAngle(ax, an); tangent(I3.f, I3.n); vel.addScaledVector(I3.n, -vel.dot(I3.n)); if (v > 0.5) { I3.face.lerp(mv.copy(vel).normalize(), 1 - Math.exp(-dt * 12)); } walked += v * dt; if (I3.h === 0 && walked > 1.1) { walked = 0; Sfx.step(); } } tangent(I3.face, I3.n);
          if (m > 0.3) I3.f.applyAxisAngle(I3.n, -I.x * dt * 0.9);
          if (I.aHit && I3.h === 0) { I3.vh = 8; Sfx.jump(); } I3.vh -= 15 * dt; I3.h = Math.max(0, I3.h + I3.vh * dt); if (I3.h === 0) I3.vh = 0;
          if (I.bHit && cool <= 0) { cool = 0.9 * (1 - U.s * 0.07); flex = 0.7; Sfx.special(); G.shake(0.2); }
          pos.copy(pl.c).addScaledVector(I3.n, pl.r + I3.h); orient(P.root, pos, I3.n, I3.face);
          crawl(P, dt, t, flex > 0 ? 2 : I3.h > 0 ? 1 : 0, v); P.root.visible = safe <= 0 || Math.sin(t * 40) > -0.3;
          for (const b of bun) { if (!b.on || b.k !== cur) continue; b.hop += dt; const gap = tmp.copy(pos).sub(b.m.position); const d = gap.length(), close = d < 7 && Math.sin(b.hop) > -0.6; if (close) { gap.addScaledVector(b.n, -gap.dot(b.n)).normalize(); b.f.lerp(gap, dt * 3); } tangent(b.f, b.n); const s = (close ? 2.9 : 1.5) * dt / pl.r, a = side.crossVectors(b.n, b.f).normalize().clone(); b.n.applyAxisAngle(a, s).normalize(); b.f.applyAxisAngle(a, s);
            if (d < (flex > 0.35 ? 3.3 + U.w * 0.3 : 0)) poof(b); else if (d < 0.95 && safe <= 0 && I3.h < 0.9) { hearts--; safe = 1.6; Sfx.hurt(); G.flash(); I3.vh = 6; I3.h = 0.01; G.pop('Achoo!', pos.x, pos.y, pos.z, 30); } }
          for (const b of bots) if (b.on && b.k === cur && (b.grab || b.m.position.distanceTo(pos) < 1.35)) drink(b);
          if (!star.visible && !left()) { if (cur === PL.length - 1) { G.win(hearts >= 5 ? 3 : hearts >= 3 ? 2 : 1, `Six worlds, ${got} bottles and ${popd} dust bunnies in ${Math.round(time)} seconds. Nap time.`); return; } tmp.copy(PL[cur + 1].c).sub(pl.c).normalize(); star.userData.n = tmp.clone(); star.visible = true; Sfx.buy(); G.banner('Find the star!'); }
          if (star.visible && star.position.distanceTo(pos) < 1.9) { star.visible = false; const d = star.userData.n, nx = PL[cur + 1]; fly = { t: 0, a: pos.clone(), b: nx.c.clone().addScaledVector(d, -nx.r), up: I3.n.clone().addScaledVector(d, -I3.n.dot(d) * 0.5) }; if (fly.up.length() < 0.2) fly.up.set(0, 1, 0); Sfx.ascend(); }
        }
        for (const b of bun) if (b.on) { tmp.copy(PL[b.k].c).addScaledVector(b.n, PL[b.k].r + Math.abs(Math.sin(b.hop * 5)) * 0.35); const p = tmp.clone(); tangent(b.f, b.n); orient(b.m, p, b.n, b.f); }
        for (const b of bots) if (b.on) { const q = PL[b.k], p = q.c.clone().addScaledVector(b.d, q.r + 0.15 + Math.sin(t * 2 + b.ph) * 0.12); b.m.position.copy(p); b.m.quaternion.setFromUnitVectors(up, b.d); b.m.rotateY(t * 2); b.m.scale.setScalar(1.25); }
        if (star.visible) { star.position.copy(pl.c).addScaledVector(star.userData.n, pl.r + 1.3); star.quaternion.setFromUnitVectors(up, star.userData.n); star.rotateY(t * 3); star.scale.setScalar(1.1 + Math.sin(t * 5) * 0.12); }
        // camera hangs behind her, with "up" following the ground
        const n = fly ? tmp.copy(fly.up).normalize().clone() : I3.n, D = (fly ? 14 : 5.4) * (innerWidth < innerHeight ? 1.2 : 1), want = pos.clone().addScaledVector(n, Math.sin(pitch) * D + 0.5).addScaledVector(I3.f, -Math.cos(pitch) * D); if (t < 0.1) { camP.copy(want); } camP.lerp(want, 1 - Math.exp(-dt * (fly ? 2.5 : 7))); camU.lerp(n, 1 - Math.exp(-dt * (fly ? 2 : 7))).normalize();
        G.camera.up.copy(camU); G.camera.position.copy(camP); G.camera.lookAt(pos.clone().addScaledVector(n, 0.5)); G.focus.copy(pos);
        G.stat(`World ${cur + 1} of 6\n${left()} bottle${left() === 1 ? '' : 's'} left`); G.bar(hearts / 5, star.visible ? 'Find the star!' : pl.n, '#f2a3c2'); G.dim('b', cool > 0);
        if (hearts <= 0) G.lose(`Too many dust bunnies on ${pl.n}. Flex when they get close, and they go poof.`);
      },
    };
  },
};
