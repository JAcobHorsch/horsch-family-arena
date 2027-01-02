// Cassandra throws Brooks. You steer Brooks. Together they build the biggest sandwich on earth.
import * as THREE from 'three';
import { Mold, matWorld, matFacet } from '../art.js';
import { G, clamp, seeded, damp, rand, TAU } from '../engine.js';
import { nameOf } from '../cast.js';

const V = new THREE.Vector3(), V2 = new THREE.Vector3();
const ITEMS = [['Lettuce', '#7ec850'], ['Tomato', '#e8402f'], ['Salami', '#b8463a'], ['Cheese', '#ffc93a'], ['Onion', '#e8d4f0'], ['Ham', '#f29a9a'], ['Pickle', '#5a9a3a'], ['Pepperoni', '#c8382a']];
export default {
  id: 'cassandra', title: 'Orbital Brooks', kind: 'Free-flying ingredient run', music: 'suburb-day', expr: 'smug',
  line: '"Arms out, buddy! Mommy needs lettuce!"',
  goal: 'Steer Brooks through every floating ingredient, then fly him home to the sandwich.',
  tip: 'Drag anywhere to steer: up to climb, sideways to bank. Hold Wheee to boost.',
  keysTip: 'WASD or arrows to steer (W climbs). Hold Space to boost.',
  controls: { stick: true, a: 'WHEEE!' },
  build() {
    const U = G.up;
    G.sky({ top: '#3f9fe0', hor: '#dff4ff', fog: [90, 330], clouds: 30, shadow: 40, dir: [-20, 40, 18] });
    const R = seeded(51), g = new Mold(), f = new Mold();
    // a picnic blanket the size of a town
    g.box(0, -0.6, 0, 700, 1, 700, '#7fb84a');
    for (let i = -7; i < 7; i++) for (let j = -7; j < 7; j++) g.box(i * 10 + 5, -0.05, j * 10 + 5, 10, 0.2, 10, (i + j) % 2 ? '#fffaf0' : (i % 2 ? '#e8524a' : '#f08a80'));
    const cup = (x, z, c) => { g.add(new THREE.CylinderGeometry(6, 4.6, 17, 24), c, x, 8.5, z).add(new THREE.CylinderGeometry(6.4, 6.4, 0.8, 24), '#fff', x, 17.3, z).rod(x + 1.5, 24, z, 0.5, 0.5, 17, '#fff', { rz: -0.15 }).box(x, 9, z + 5.4, 5, 5, 0.3, '#fff'); };
    cup(-45, -28, '#4adbe8'); cup(48, 30, '#ffb04a'); cup(-30, 50, '#e84a92');
    g.box(40, 7, -42, 24, 14, 17, '#b8803f').box(40, 14.5, -42, 25, 1.2, 18, '#9a6a30'); for (let i = 0; i < 8; i++) g.box(40, 1 + i * 1.8, -33.3, 24.2, 0.5, 0.3, i % 2 ? '#9a6a30' : '#d09a54'); g.add(new THREE.TorusGeometry(10, 0.9, 8, 24, Math.PI), '#9a6a30', 40, 15, -42, { ry: 0 });
    for (let i = 0; i < 9; i++) { const a = i * 0.7; g.ball(-52 + Math.cos(a) * (i % 3) * 3, 2.6 + (i > 5 ? 3.6 : 0), 12 + Math.sin(a) * (i % 3) * 3, 2.7, '#6a3a8a'); }
    for (const [x, z, c] of [[20, 55, '#e8402f'], [27, 52, '#ffc93a']]) g.add(new THREE.CylinderGeometry(2.6, 3.1, 12, 16), c, x, 6, z).cone(x, 13.5, z, 1.5, 4, c);
    for (let i = 0; i < 80; i++) { const a = R() * TAU, r = 100 + R() * 130, k = 4 + R() * 5, x = Math.cos(a) * r, z = Math.sin(a) * r; f.add(new THREE.CylinderGeometry(0.4 * k, 0.7 * k, 4 * k, 7), '#7a5233', x, 2 * k, z).add(new THREE.IcosahedronGeometry(2.6 * k, 1), i % 2 ? '#5da53c' : '#77b84c', x, 5 * k, z); }
    G.add(g); G.add(f, matFacet, false);
    // arches made of cutlery to fly through
    const gold = new Mold(); for (const [x, z, a] of [[0, -50, 0], [-12, 22, 1.2], [30, 6, -0.6]]) { const c = Math.cos(a), s = Math.sin(a); for (const d of [-9, 9]) gold.box(x + c * d, 11, z - s * d, 1.3, 22, 0.5, '#d8dce8', { ry: a }); gold.box(x, 22.5, z, 21, 2.2, 0.8, '#d8dce8', { ry: a }); } G.add(gold);

    // the sandwich and Mom
    const sub = new THREE.Group(); G.scene.add(sub);
    const bun = (y, top) => { const m = new Mold().pill(0, 0, 0, 4, 10, '#d99a4a', { rz: Math.PI / 2, s: [0.42, 1, 1] }).box(0, top ? -1.5 : 1.5, 0, 16, 0.4, 7.4, '#fff0cc'); const o = m.mesh(matWorld); o.position.y = y; return o; };
    sub.add(bun(2, false)); const lid = bun(2, true); lid.visible = false; sub.add(lid);
    const M = G.person('cassandra'); M.root.position.set(0, 0, 12); M.root.scale.setScalar(4.2);
    const B = G.person(this.id === 'cassandra' ? 'brooks' : this.id), flier = nameOf(B.id);  B.root.scale.setScalar(3); const spin = new THREE.Group();
    const trail = []; for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? '#37b34a' : '#ffd24a', transparent: true, opacity: 0.55 * (1 - i / 26) })); m.scale.setScalar(0); G.scene.add(m); trail.push(m); } let ti = 0;

    const path = new THREE.CatmullRomCurve3([[0, 12, 30], [-22, 20, 44], [-44, 28, 34], [-62, 16, 10], [-52, 9, -14], [-28, 24, -44], [0, 12, -52], [24, 30, -58], [56, 24, -44], [62, 12, -14], [40, 9, 2], [30, 12, 8], [50, 27, 34], [26, 22, 58], [6, 30, 40], [-12, 13, 22]].map(p => new THREE.Vector3(...p)), true);
    const ingr = [], N = 24;
    for (let i = 0; i < N; i++) {
      const p = path.getPointAt((i + 0.6) / N), [name, c] = ITEMS[i % 8], m = new Mold(), k = i % 8;
      if (k === 0) for (let j = 0; j < 8; j++) m.ball(Math.cos(j * 0.8) * 1.3, Math.sin(j * 0.8) * 1.3, Math.sin(j * 3) * 0.3, 0.95, j % 2 ? c : '#9ad86a', { s: [1, 1, 0.25] });
      else if (k === 3) m.box(0, 0, 0, 3, 3, 0.35, c, { rz: 0.4 }).ball(0.5, 0.6, 0.1, 0.35, '#e8a820', { s: [1, 1, 0.7] }).ball(-0.7, -0.4, 0.1, 0.45, '#e8a820', { s: [1, 1, 0.5] });
      else { m.add(new THREE.CylinderGeometry(1.8, 1.8, 0.4, 24), c, 0, 0, 0, { rx: Math.PI / 2 }); if (k === 1) { m.add(new THREE.CylinderGeometry(1.45, 1.45, 0.44, 24), '#ff8a70', 0, 0, 0, { rx: Math.PI / 2 }); for (let j = 0; j < 7; j++) m.ball(Math.cos(j * 0.9) * 0.95, Math.sin(j * 0.9) * 0.95, 0, 0.16, '#ffe9a0', { s: [1, 1, 1.6] }); } else if (k === 4) m.add(new THREE.CylinderGeometry(1.2, 1.2, 0.46, 24), '#fff', 0, 0, 0, { rx: Math.PI / 2 }); else for (let j = 0; j < 8; j++) m.ball(Math.cos(j * 2.4) * (0.4 + j * 0.13), Math.sin(j * 2.4) * (0.4 + j * 0.13), 0, 0.15, k === 6 ? '#a8d070' : '#ffc9b8', { s: [1, 1, 1.5] }); }
      const o = G.add(m); o.position.copy(p); const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.18, 8, 36), new THREE.MeshBasicMaterial({ color: '#ffd24a' })); ring.position.copy(p); G.scene.add(ring); ingr.push({ o, ring, name, c, on: true });
    }
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.3, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd24a' })); G.scene.add(arrow);
    const P = new THREE.Vector3(0, 11, 20), cam = new THREE.Vector3(0, 13, 8);
    let yaw = 0, pitch = 0.15, roll = 0, sp = 15, giggle = 100, got = 0, time = 0, home = false, spinA = 0, crash = 0, h = 3.6;
    const soar = (B, dt, t, x, y, z, yaw, pitch, turn) => {
      B.root.position.set(x, y, z); B.root.rotation.set(0, 0, 0); B.root.rotation.order = 'YXZ'; B.root.rotation.y = yaw; B.root.rotation.x = Math.PI / 2 - pitch; B.root.rotateY(turn);
      B.pose(dt, t, { speed: 0, spikeT: -1, set: { ar: 0, al: 0, arz: -1.5 + Math.sin(t * 12) * 0.08, alz: 1.5 - Math.sin(t * 12) * 0.08, fr: 0, fl: 0, lr: 0.1 + Math.sin(t * 10) * 0.15, ll: 0.1 - Math.sin(t * 10) * 0.15, hx: -1 } });
    };
    return {
      side: {
        body: B.root, angle: [3, 5], flat: [6], jump: 60, tag: 5.5, tagSize: 3, me: () => [P.x, P.y, P.z, yaw, pitch, -roll + spinA, G.in.a && giggle > 5],
        craft(m) { m.q.root.scale.setScalar(3); return m.q.root; },
        show(m, a, dt, t) { soar(m.q, dt, t, a[0], a[1], a[2], a[3], a[4], a[5]); if (Math.random() < (a[6] ? 0.8 : 0.35)) G.burst(a[0], a[1], a[2], 1, ['#37b34a', '#ffd24a'], 1, 0.6, 0); },
        on([k, i]) { const q = ingr[i]; if (k === 'i' && q && q.on) { q.far = q.grab = true; } },
        rise(a) { P.set(a[0] + 4, Math.max(4, a[1]), a[2] + 4); yaw = a[3]; pitch = 0.1; giggle = Math.max(giggle, 45); cam.copy(P); },
      },
      state: { P, ingr, get got() { return got; }, get yaw() { return yaw; }, get pitch() { return pitch; }, get home() { return home; } },
      update(dt, t) {
        const I = G.in; time += dt; crash -= dt;
        yaw -= I.x * dt * 2.1; pitch = clamp(damp(pitch, I.y * 0.85, 2.6, dt), -0.95, 0.95); roll = damp(roll, I.x * 0.95, 5, dt);
        const boost = I.a && giggle > 5; sp = damp(sp, boost ? 29 + U.r : 16 + U.r * 0.4, 2.5, dt); giggle -= dt * (boost ? 4.4 : 1.5) * (1 - U.s * 0.06); spinA += dt * (boost ? 16 : 0);
        if (!boost) spinA = damp(spinA, Math.round(spinA / TAU) * TAU, 5, dt);
        V.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)); P.addScaledVector(V, sp * dt);
        if (P.y < 1.8) { P.y = 1.8; pitch = 0.6; if (crash <= 0) { crash = 1; giggle -= 4 * (1 - U.a * 0.12); Sfx.jump(); G.pop('Boing!', P.x, P.y + 2, P.z, 34); G.burst(P.x, 0.5, P.z, 14, ['#7fb84a', '#fff'], 8, 0.5); } } if (P.y > 62) pitch = Math.min(pitch, -0.2);
        const far = Math.hypot(P.x, P.z); if (far > 96) { const a = Math.atan2(-P.x, -P.z); yaw += Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw)) * dt * 2.5; }
        for (const [x, z, r, top] of [[-45, -28, 6.5, 17], [48, 30, 6.5, 17], [-30, 50, 6.5, 17], [-52, 12, 7, 8]]) { const d = Math.hypot(P.x - x, P.z - z); if (d < r + 1 && P.y < top + 1) { P.x = x + (P.x - x) / d * (r + 1); P.z = z + (P.z - z) / d * (r + 1); yaw = Math.atan2(P.x - x, P.z - z) + 0.8; if (crash <= 0) { crash = 1; giggle -= 4 * (1 - U.a * 0.12); Sfx.hit(); G.shake(0.5); G.pop('Bonk!', P.x, P.y + 2, P.z, 34); } } }
        soar(B, dt, t, P.x, P.y, P.z, yaw, pitch, -roll + spinA);
        this.tt = (this.tt || 0) + dt; if (this.tt > 0.035) { this.tt = 0; trail[ti].position.copy(P).addScaledVector(V, -1.6); trail[ti].userData.k = 1; ti = (ti + 1) % 26; } for (const q of trail) { q.userData.k = Math.max(0, (q.userData.k || 0) - dt * 1.3); q.scale.setScalar(q.userData.k * (boost ? 1.5 : 0.8)); }
        let best = null, bd = 1e9;
        for (const q of ingr) { if (!q.on) continue; q.o.rotation.y = t * 1.4; q.ring.lookAt(G.camera.position); const d = q.o.position.distanceTo(P); if (d < bd) { bd = d; best = q; }
          if (d < 5 + U.w * 0.3 || q.grab) {
            q.on = false; G.scene.remove(q.ring); got++; giggle = Math.min(100, giggle + (q.far ? 4 : 9)); if (!q.far) { G.share('i', ingr.indexOf(q)); Sfx.coin(); } G.pop(q.name + '!', P.x, P.y + 2.5, P.z, 34, '#ffd24a'); G.burst(P.x, P.y, P.z, 16, [q.c, '#fff'], 10, 0.4, 3);
            q.o.position.set(rand(-4.5, 4.5), h, rand(-1, 1)); q.o.rotation.set(Math.PI / 2, 0, rand(0, 6)); q.o.scale.setScalar(1.35); sub.add(q.o); h += 0.36; q.fixed = true;
            if (got === N) { home = true; G.banner('Fly home to Mom!'); Sfx.buy(); }
          } }
        for (const q of ingr) if (q.fixed) q.o.rotation.y = 0;
        V2.copy(home ? V2.set(0, h + 4, 0) : best.o.position); arrow.position.copy(P).addScaledVector(V, 2).y += 2.6; arrow.lookAt(V2);
        M.root.rotation.y = Math.atan2(P.x, P.z - 12); M.pose(dt, t, { speed: 0, spikeT: -1, set: { ar: -2.6 + Math.sin(t * 6) * 0.2, al: -2.6 - Math.sin(t * 6) * 0.2, arz: -0.4, alz: 0.4 } });
        V2.copy(P).addScaledVector(V, innerWidth < innerHeight ? -13 : -10.5); V2.y += 3; cam.lerp(V2, 1 - Math.exp(-dt * 6)); cam.y = Math.max(1.5, cam.y); G.camera.position.copy(cam); V2.copy(P).addScaledVector(V, 7); G.camera.lookAt(V2); G.camera.rotateZ(-roll * 0.16); G.focus.copy(P); G.focus.y = 0;
        G.stat(`${got} of ${N}\ningredients`); G.bar(giggle / 100, 'Giggles', giggle < 25 ? '#ff5a3c' : '#37b34a');
        if (home && P.distanceTo(V2.set(0, h + 2, 0)) < 11) { lid.visible = true; lid.position.y = h + 2; Sfx.stomp(); G.shake(0.6); G.burst(0, h, 0, 60, ['#ffd24a', '#7ec850', '#e8402f', '#fff'], 16, 0.6); G.win(time < 75 ? 3 : time < 105 ? 2 : 1, `The Little Bear Special, ${Math.round(h)} meters tall, in ${Math.round(time)} seconds. ${flier} wants to go again.`); }
        else if (giggle <= 0) { const n = got >= 20 ? 2 : got >= 12 ? 1 : 0; G.out(n, n ? `${flier} ran out of giggles with ${got} ingredients. Still a solid sandwich.` : `Only ${got} ingredients before the giggles ran out. Follow the yellow arrow, and save the boost for long gaps.`); }
      },
    };
  },
};
