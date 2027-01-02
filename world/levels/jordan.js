// Jordan rides a safari jeep and photographs the wildlife, which is mostly his family.
import * as THREE from 'three';
import { Mold, matWorld, matFacet, makeVolleyball } from '../art.js';
import { G, clamp, seeded, damp, TAU } from '../engine.js';

const V = new THREE.Vector3(), V2 = new THREE.Vector3();
export default {
  id: 'jordan', title: 'Uncle Safari', kind: 'First-person photo safari', music: 'suburb-day', expr: 'smug',
  line: '"Nobody move. Actually, everybody move. That\'s better."',
  goal: 'Ride the jeep and photograph all 8 creatures. Big, centered and mid-action scores best.',
  tip: 'Drag to aim. Snap takes the photo. Zoom gets you closer.',
  keysTip: 'Drag to aim, click or Space to snap, K to zoom.',
  controls: { look: true, a: 'Snap', b: 'Zoom' },
  build() {
    const U = G.up;
    G.sky({ top: '#3f9fd8', hor: '#ffe6b0', fog: [50, 170], clouds: 50, shadow: 28 });
    const R = seeded(33), path = new THREE.CatmullRomCurve3([[0, 34], [26, 28], [36, 4], [24, -22], [2, -30], [-20, -36], [-38, -16], [-30, 8], [-36, 30], [-14, 40]].map(p => new THREE.Vector3(p[0], 0, p[1])), true);
    const g = new Mold(), f = new Mold();
    g.rod(0, -0.25, 0, 130, 130, 0.5, '#a8b85a');
    for (let i = 0; i < 220; i++) { const p = path.getPointAt(i / 220), q = path.getTangentAt(i / 220); g.box(p.x, 0.02, p.z, 3.4, 0.05, 1.5, i % 2 ? '#d8b478' : '#d2ac70', { ry: Math.atan2(q.x, q.z) }); }
    g.rod(6, 0.03, 2, 11, 11, 0.06, '#5ab4d0').rod(6, 0.02, 2, 12, 12, 0.05, '#e0cc90');
    const clear = (x, z) => { for (let i = 0; i < 60; i++) { const p = path.getPointAt(i / 60); if (Math.hypot(p.x - x, p.z - z) < 5) return false; } return Math.hypot(x - 6, z - 2) > 14; };
    for (let i = 0; i < 150; i++) {
      const a = R() * TAU, r = 10 + R() * 62, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!clear(x, z)) continue;
      const k = 0.8 + R() * 0.8, kind = R();
      if (kind < 0.4) { f.add(new THREE.CylinderGeometry(0.16 * k, 0.3 * k, 4 * k, 6), '#8a6238', x, 2 * k, z); for (let j = 0; j < 3; j++) f.add(new THREE.CylinderGeometry(0.4 * k, 2.3 * k, 0.55 * k, 8), j % 2 ? '#7ea63e' : '#6a9636', x + (j - 1) * 1.2 * k, (4.1 + (j % 2) * 0.5) * k, z + (j % 2) * k); }
      else if (kind < 0.62) f.add(new THREE.DodecahedronGeometry(0.9 * k, 0), '#b09a80', x, 0.4 * k, z, { ry: R() * 6, s: [1.3, 0.8, 1] });
      else for (let j = 0; j < 4; j++) f.add(new THREE.ConeGeometry(0.16, 1.3 * k, 4), '#c9b04a', x + R() * 0.9, 0.5 * k, z + R() * 0.9, { rz: R() * 0.4 - 0.2 });
    }
    G.add(g, matWorld, false); G.add(f, matFacet);

    // beside the track at fraction u, offset to one side
    const spot = (u, off) => { const p = path.getPointAt(u), q = path.getTangentAt(u); return { x: p.x + q.z * off, z: p.z - q.x * off }; };
    const subs = [], add = (name, h, best, mesh, at, update) => { mesh.position.set(at.x, 0, at.z); if (!mesh.parent) G.scene.add(mesh); subs.push({ name, h, best, mesh, at, update, act: 0, score: 0 }); };
    const face = m => { m.rotation.y = Math.atan2(G.camera.position.x - m.position.x, G.camera.position.z - m.position.z); };
    const rock = (at, s) => { const m = new Mold().add(new THREE.DodecahedronGeometry(1, 0), '#a8927a', 0, 0.25 * s, 0, { s: [1.5 * s, 0.75 * s, 1.5 * s] }); const o = G.add(m, matFacet); o.position.set(at.x, 0, at.z); };
    { const at = spot(0.1, 7), p = G.person('hayes'); rock(at, 1.5); add('Hayes, mid-leap', 1.3, 'in the air', p.root, at, function (dt, t) { const u = (t * 0.55) % 1, j = Math.max(0, Math.sin(u * TAU)); this.act = j > 0.55 ? 1 : 0; p.root.position.y = 1.4 + j * 2.2; face(p.root); p.pose(dt, t, { speed: 0, air: j > 0, vy: 1, spikeT: -1, set: j > 0 ? { ar: -2.9, al: -2.9, lr: -0.8, ll: 0.7 } : undefined }); }); }
    { const at = spot(0.235, -7), p = G.person('addi'); add('Addi, twirling', 1.3, 'mid-twirl', p.root, at, function (dt, t) { const s = (t * 0.3) % 1 < 0.5; this.act = s ? 1 : 0; if (s) p.root.rotation.y += dt * 11; else face(p.root); p.pose(dt, t, { speed: 0, spikeT: -1, set: s ? { ar: -0.3, al: -0.3, arz: -1.5, alz: 1.5 } : undefined }); if (s && Math.random() < 0.3) G.burst(at.x, 1, at.z, 2, ['#dff6ff', '#9fdcff'], 3, 0.1, 2); }); }
    { const at = spot(0.36, 6.5), m = new THREE.Group(), b = new Mold().ball(0, 0.7, 0, 0.55, '#f4f4f0', { s: [0.8, 0.8, 1.25] }).pill(0, 1.3, 0.5, 0.12, 0.7, '#1d1d24', { rx: 0.25 }).ball(0, 1.8, 0.65, 0.19, '#1d1d24').cone(0, 1.76, 0.95, 0.1, 0.32, '#ff8a2a', { rx: Math.PI / 2 }).box(0.11, 1.84, 0.76, 0.05, 0.05, 0.05, '#fff').box(-0.11, 1.84, 0.76, 0.05, 0.05, 0.05, '#fff').rod(0.2, 0.15, 0, 0.04, 0.04, 0.35, '#ff8a2a').rod(-0.2, 0.15, 0, 0.04, 0.04, 0.35, '#ff8a2a'); m.add(b.mesh(matWorld));
      const wg = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * 0.35, 0.95, 0); w.add(new Mold().ball(s * 0.5, 0, -0.05, 0.5, '#d8dad8', { s: [1.1, 0.16, 0.75] }).mesh(matWorld)); m.add(w); return w; });
      add('The Goose', 1.9, 'wings out', m, at, function (dt, t) { const on = (t * 0.35) % 1 < 0.45; this.act = on ? 1 : 0; face(m); wg.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (on ? 0.5 + Math.sin(t * 18) * 0.7 : -1.2); }); m.position.y = on ? 0.3 + Math.abs(Math.sin(t * 9)) * 0.3 : 0; }); }
    { const at = spot(0.47, -7), p = G.person('brooks'); add('Brooks, full tornado', 1.2, 'spinning', p.root, at, function (dt, t) { const s = (t * 0.28) % 1 < 0.55; this.act = s ? 1 : 0; const a = t * 0.9; p.root.position.x = at.x + Math.sin(a) * 2; p.root.position.z = at.z + Math.cos(a) * 2; if (s) p.root.rotation.y += dt * 24; else face(p.root); p.pose(dt, t, { speed: s ? 0 : 4, spikeT: -1, set: s ? { ar: 0, al: 0, arz: -1.5, alz: 1.5 } : undefined }); if (s) G.burst(p.root.position.x, 0.1, p.root.position.z, 1, ['#d8b478', '#c9a060'], 4, 0.2, -2); }); }
    { const at = spot(0.6, 6), p = G.person('dayne'), ball = makeVolleyball(); G.scene.add(ball); add('Dayne, missing the ball', 1.6, 'mid-dive', p.root, at, function (dt, t) { const u = (t * 0.33) % 1, d = clamp((u - 0.35) * 5, 0, 1), up = clamp((u - 0.75) * 6, 0, 1), k = d * (1 - up); this.act = k > 0.35 ? 1 : 0; p.root.rotation.set(0, Math.atan2(-at.x, -at.z) + 1.5, 0); p.root.rotateX(k * 1.45); p.root.position.y = Math.sin(d * Math.PI) * 0.8 + k * 0.2; p.pose(dt, t, { speed: 0, spikeT: -1, set: k > 0.1 ? { ar: -3, al: -3 } : undefined }); const b = clamp((u - 0.2) * 3, 0, 1); ball.position.set(at.x + Math.sin(p.root.rotation.y) * (3.4 - b * 2), 0.3 + Math.sin(b * Math.PI) * 3 + (1 - b) * 2, at.z + 1.5); }); }
    { const at = spot(0.715, -12), m = new THREE.Group(), b = new Mold(); b.pill(0, 1.5, 0, 0.55, 0.9, '#6a4a32').ball(0, 2.55, 0.08, 0.42, '#6a4a32').ball(0, 2.5, 0.34, 0.27, '#b08a68', { s: [1, 1, 0.6] }).pill(-0.28, 0.45, 0, 0.22, 0.6, '#5a3c28').pill(0.28, 0.45, 0, 0.22, 0.6, '#5a3c28').ball(-0.1, 2.6, 0.5, 0.05, '#14101a').ball(0.1, 2.6, 0.5, 0.05, '#14101a').pill(-0.7, 1.5, 0, 0.17, 0.9, '#5a3c28'); m.add(b.mesh(matWorld)); const arm = new THREE.Group(); arm.position.set(0.62, 2, 0); arm.add(new Mold().pill(0, 0.55, 0, 0.17, 0.8, '#5a3c28').ball(0, 1.1, 0, 0.2, '#b08a68').mesh(matWorld)); m.add(arm);
      const tr = new Mold().rod(0, 3, 0, 0.7, 0.9, 6, '#8a6238').add(new THREE.IcosahedronGeometry(3, 1), '#6a9636', 0, 7, 0); const o = G.add(tr, matFacet), p = path.getPointAt(0.7), dx = p.x - at.x, dz = p.z - at.z, l = Math.hypot(dx, dz); o.position.set(at.x + dx / l * 1.6, 0, at.z + dz / l * 1.6);
      add('Sasquatch (rare!)', 2.9, 'waving', m, at, function (dt, t) { const u = (t * 0.22) % 1, k = clamp(Math.sin(u * TAU) * 2.5, 0, 1); this.act = k > 0.8 ? 1 : 0; this.hide = k < 0.4; m.position.x = at.x + dz / l * 2.6 * k; m.position.z = at.z - dx / l * 2.6 * k; face(m); arm.rotation.z = k > 0.8 ? -0.3 + Math.sin(t * 9) * 0.4 : -2.8; }); }
    { const at = spot(0.85, 6), p = G.person('isla'); rock(at, 1.1); add('Isla, flexing', 1, 'double biceps', p.root, at, function (dt, t) { const s = (t * 0.4) % 1 < 0.45; this.act = s ? 1 : 0; face(p.root); p.root.position.y = 1.05 + (s ? 0 : Math.abs(Math.sin(t * 6)) * 0.15); p.pose(dt, t, { speed: 0, spikeT: -1, set: s ? { ar: 0, al: 0, arz: -1.5, alz: 1.5, fr: -2.3, fl: -2.3 } : undefined }); }); }
    { const m = new THREE.Group(); m.add(new Mold().ball(0, 0, 0, 2, '#aab0c8', { s: [1.5, 0.32, 1.5] }).ball(0, 0.5, 0, 1.1, '#8ff4d0', { s: [1, 0.8, 1] }).mesh(matWorld)); const beam = new THREE.Mesh(new THREE.ConeGeometry(2.4, 9, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#b8ffd8', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = -4.6; m.add(beam); const cow = new Mold().box(0, 0, 0, 0.7, 0.6, 1.2, '#fff').box(0.2, 0.05, 0.2, 0.4, 0.55, 0.5, '#24242c').box(0, 0.25, 0.8, 0.4, 0.4, 0.45, '#fff').box(0, 0.15, 1.03, 0.3, 0.2, 0.1, '#ff9ac2'); for (const q of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) cow.box(q[0] * 0.25, -0.5, q[1] * 0.45, 0.14, 0.5, 0.14, '#fff'); const cm = cow.mesh(matWorld); m.add(cm);
      add('UFO (very rare!)', 5, 'stealing a cow', m, { x: 6, z: 2 }, function (dt, t) { const u = (t * 0.05 + 0.1) % 1; m.position.set(6 + Math.cos(t * 0.4) * 6, 11 + Math.sin(t * 1.3), 2 + Math.sin(t * 0.4) * 6); m.rotation.y = t; this.act = u > 0.3 ? 1 : 0; beam.visible = cm.visible = u > 0.3; cm.position.y = -8 + (u - 0.3) * 8; cm.rotation.set(t, t * 0.7, 0); }); }

    const hood = new THREE.Group();
    hood.add(new Mold().box(0, -1.12, -1.9, 1.9, 0.25, 1.5, '#d8b04a').box(0, -0.98, -1.9, 0.3, 0.06, 1.5, '#3a3a44').box(0, -0.78, -1.15, 1.7, 0.06, 0.06, '#3a3a44').box(-0.85, -0.9, -1.15, 0.06, 0.3, 0.06, '#3a3a44').box(0.85, -0.9, -1.15, 0.06, 0.3, 0.06, '#3a3a44').mesh(matWorld, false)); G.scene.add(hood);
    const LOOP = 105, album = [];
    const u0 = (G.side ? G.side.seat : 0) * 0.024; let clicks = 0, u = u0, yaw = 0, pitch = 0.02, zoom = false, z = 1, film = 24 + U.r * 2, cool = 0;
    const size = s => s.h;
    function snap() {
      if (cool > 0) return;
      if (film <= 0) { Sfx.denied(); return; }
      film--; clicks++; cool = 0.55 * (1 - U.w * 0.1); Sfx.hit(); G.flash('#ffffff', 0.9);
      let best = null, bp = 0;
      for (const s of subs) {
        V.copy(s.mesh.position); V.y += size(s) * (s.h > 4 ? 0 : 0.5); const d = V.distanceTo(G.camera.position); V2.copy(V).project(G.camera);
        if (V2.z > 1 || Math.abs(V2.x) > 0.95 || Math.abs(V2.y) > 0.95 || s.hide) continue;
        const frame = size(s) / (d * Math.tan(G.camera.fov * Math.PI / 360) * 2), c = 1 - Math.min(1, Math.hypot(V2.x * 0.8, V2.y)), fill = clamp(frame / 0.42, 0, 1);
        const pts = Math.round((c * 400 + fill * 400 + (s.act || s.wow > 0 ? 200 : 0)) * (1 + U.s * 0.06) / 10) * 10;
        if (pts > bp && frame > 0.05) { bp = pts; best = s; }
      }
      G.after(cv => {
        const c = document.createElement('canvas'); c.width = 224; c.height = 168; const k = Math.min(cv.width / 4, cv.height / 3) * 0.95;
        c.getContext('2d').drawImage(cv, cv.width / 2 - k * 2, cv.height / 2 - k * 1.5, k * 4, k * 3, 0, 0, 224, 168);
        if (best && bp >= best.score) { best.shot = c.toDataURL('image/jpeg', 0.8); }
      });
      if (!best) { G.pop('A lovely photo of nothing', G.camera.position.x + Math.sin(yaw) * 4, 1.5, G.camera.position.z + Math.cos(yaw) * 4, 22); return; }
      const first = !best.score, better = bp > best.score;
      V.copy(best.mesh.position); G.pop(`${best.name}  ${bp}`, V.x, V.y + best.h + 0.3, V.z, 25, bp > 800 ? '#ffd24a' : '#fff', 1.6, 0.4);
      if (better) { best.score = bp; G.share('s', subs.indexOf(best), bp); } if (first) Sfx.coin(); if (bp > 800) Sfx.buy();
    }
    return {
      side: {
        body: hood, timed: true, angle: [1], flat: [3], tag: 1.5, me: () => [u, yaw, pitch, clicks], clock: v => (v === undefined ? u - u0 : (u = v + u0)),
        craft(m) { m.jeep = hood.clone(); G.scene.add(m.jeep); m.jeep.userData.local = true; return m.q.root; },
        show(m, a, dt, t) {
          const p = path.getPointAt(((a[0] % 1) + 1) % 1), q = path.getTangentAt(((a[0] % 1) + 1) % 1); m.jeep.position.set(p.x, 2.1, p.z); m.jeep.rotation.y = Math.atan2(q.x, q.z) + Math.PI;
          m.q.root.position.set(p.x, 0.75, p.z); m.q.root.rotation.y = a[1]; m.q.pose(dt, t, { speed: 0, spikeT: -1, set: { ar: -1.9 - a[2], al: -1.9 - a[2], arz: 0.35, alz: -0.35, fr: -0.9, fl: -0.9 } }); if (m.click !== undefined && a[3] > m.click) { G.burst(p.x + Math.sin(a[1]) * 0.6, 2.2, p.z + Math.cos(a[1]) * 0.6, 10, ['#fff'], 3, 0.16); G.pop('Click!', p.x, 3.2, p.z, 24); } m.click = a[3];
        },
        on([k, i, n]) { const s = subs[i]; if (k === 's' && s && n > s.score) s.score = clamp(n, 0, 1300); }, rise() {},
      },
      state: { subs, get film() { return film; }, aim(s) { V.copy(s.mesh.position); V.y += s.h * (s.h > 4 ? 0 : 0.5); V.sub(G.camera.position); yaw = Math.atan2(V.x, V.z); pitch = Math.atan2(V.y, Math.hypot(V.x, V.z)); } },
      update(dt, t) {
        const I = G.in; cool -= dt; u += dt / LOOP / (1 + U.a * 0.05);
        if (I.bHit) { zoom = !zoom; Sfx.step(); G.label('b', zoom ? 'Wide' : 'Zoom'); }
        z = damp(z, zoom ? 0.38 : 1, 10, dt); if (Math.abs(G.zoom - z) > 0.001) { G.zoom = z; G.resize(); }
        const p = path.getPointAt(u % 1), q = path.getTangentAt(u % 1), face0 = Math.atan2(q.x, q.z);
        if (t < 0.1) yaw = face0 - 0.5; else yaw += Math.atan2(Math.sin(face0 - (this.prev || face0)), Math.cos(face0 - (this.prev || face0)));
        this.prev = face0;
        yaw -= I.lookX * z; pitch = clamp(pitch - I.lookY * z, -0.6, 1.1);
        G.camera.position.set(p.x, 2.1 + Math.sin(t * 7) * 0.025, p.z);
        V.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).add(G.camera.position); G.camera.lookAt(V);
        hood.position.copy(G.camera.position); hood.rotation.y = face0 + Math.PI; hood.visible = z > 0.8; G.focus.copy(p);
        for (const s of subs) { s.update(dt, t); s.wow = Math.max(0, (s.wow || 0) - dt); }
        if (I.aHit) { G.camera.updateMatrixWorld(); snap(); }
        const n = subs.filter(s => s.score).length, pts = subs.reduce((a, s) => a + s.score, 0);
        G.stat(`${n} of 8 found\n${pts} points\n${film} shots left`); G.bar(1 - u + u0, 'Ride left', '#ffd24a');
        if (u - u0 >= 1 || (film <= 0 && cool < 0 && G.team < 2)) {
          const el = document.createElement('div'); for (const s of subs) if (s.shot) { const i = new Image(); i.src = s.shot; i.alt = s.name; el.append(i); }
          const k = n >= 8 && pts > 5600 ? 3 : n >= 6 && pts > 3800 ? 2 : n >= 4 ? 1 : 0, msg = `${n} of 8 creatures for ${pts} points.`;
          if (k) G.win(k, msg + (k < 3 ? ' Catch them mid-action and fill the frame for more.' : ' Gallery worthy.'), el); else G.lose(msg + ' Look on both sides of the track, and up.', el);
        }
      },
    };
  },
};
