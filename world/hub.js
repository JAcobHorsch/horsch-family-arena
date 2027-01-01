// Level select: the whole family lined up on a stage, one level each.
import * as THREE from 'three';
import { Mold, matWorld } from './art.js';
import { $, G, TAU, damp, wrap, drawFace, openLevel, openHub, setHub, stars, boot } from './engine.js';
import { LEVELS } from './levels/index.js';

const NAMES = { todd: 'Super Todd' };
const nameOf = id => NAMES[id] || id[0].toUpperCase() + id.slice(1);
let at = 0, cx = 0, swipe = null;
const starHtml = n => [1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('');

function select(i, jump) {
  at = (i + LEVELS.length) % LEVELS.length;
  if (jump) cx = at;
  const L = LEVELS[at];
  $('pickName').textContent = nameOf(L.id); $('pickLevel').textContent = L.title; $('pickKind').textContent = L.kind;
  $('pickStars').innerHTML = starHtml(stars(L.id));
  [...$('strip').children].forEach((b, n) => b.classList.toggle('on', n === at));
  const b = $('strip').children[at], s = $('strip');
  if (b) s.scrollTo({ left: b.offsetLeft - s.clientWidth / 2 + 35, behavior: jump ? 'auto' : 'smooth' });
}
function enter(L) {
  if (L.page) { location.href = L.page; return; }
  openLevel(L);
}
function fillStrip() {
  $('strip').replaceChildren(...LEVELS.map((L, i) => {
    const b = document.createElement('button'), c = document.createElement('canvas'), n = document.createElement('span'), s = document.createElement('div');
    c.width = c.height = 104; drawFace(c, L.id, 'neutral', 1); n.textContent = nameOf(L.id); s.className = 'stars'; s.innerHTML = starHtml(stars(L.id));
    b.append(c, n, s); b.addEventListener('click', () => (i === at ? enter(L) : select(i)));
    return b;
  }));
  $('total').textContent = `${LEVELS.reduce((n, L) => n + stars(L.id), 0)} of ${LEVELS.length * 3} stars`;
}

const COLORS = { todd: '#e8524a', sonya: '#e84a92', jordan: '#e8784a', jerod: '#e8c84a', jacob: '#4ae86a', samantha: '#4ae8b2', cassandra: '#4adbe8', erika: '#4a86e8', levi: '#8a4ae8', ronathon: '#c24ae8', tim: '#c9a86a', myah: '#e84ad0', isla: '#f2a3c2', hayes: '#5c4ae8', addi: '#9fdcff', brooks: '#37b34a', dayne: '#b0b6c4' };
const GAP = 3.1;
setHub({
  build() {
    G.sky({ top: '#2c1a58', hor: '#ff9a6a', bot: '#3a1f5a', hemiTop: '#ffd9c0', hemiBot: '#5a3a7a', hemi: 1.6, sun: 2.4, sunColor: '#ffe0b0', dir: [-10, 22, 26], fog: [26, 90], stars: 300 });
    const m = new Mold(), n = LEVELS.length;
    m.box(n * GAP / 2, -0.6, -3, n * GAP + 90, 1, 17, '#4a2f6e').box(n * GAP / 2, -0.12, -3, n * GAP + 90, 0.1, 16.4, '#5d3d86');
    for (let i = -6; i < n + 7; i++) {
      for (let j = 0; j < 7; j++) m.box(i * GAP, 1.1 + j * 1.05, -9.5, GAP * 0.92, 0.95, 0.3, j % 2 === (i & 1) ? '#6a3f8e' : '#57327a');
      m.ball(i * GAP + GAP / 2, 0.05, 4.9, 0.17, i % 2 ? '#ffd24a' : '#ff8a5a');
    }
    G.add(m);
    const people = LEVELS.map((L, i) => {
      const p = G.person(L.id); p.root.position.set(i * GAP, 0.42, 0);
      const d = new Mold(); d.rod(0, 0.2, 0, 1.05, 1.15, 0.4, COLORS[L.id]).rod(0, 0.41, 0, 0.92, 0.92, 0.03, '#fffaf0');
      const ped = d.mesh(matWorld); ped.position.x = i * GAP; G.scene.add(ped);
      // a star over the pedestal for each one earned
      const s = new Mold();
      for (let k = 0; k < stars(L.id); k++) s.add(new THREE.OctahedronGeometry(0.15), '#ffd24a', (k - (stars(L.id) - 1) / 2) * 0.42, 0, 0);
      const st = s.pos.length ? s.mesh(matWorld) : null;
      if (st) { st.position.set(i * GAP, p.size * 1.9 + 0.85, 0); G.scene.add(st); }
      return { p, ped, st, y: 0 };
    });
    fillStrip(); select(at, true);
    return {
      update(dt, t) {
        cx = Math.abs(at - cx) > 9 ? at : damp(cx, at, 7, dt);
        people.forEach((o, i) => {
          const near = Math.abs(i - cx) < 3.6, me = i === at;
          o.p.root.visible = o.ped.visible = near; if (o.st) { o.st.visible = near; o.st.rotation.y = t * 1.5; }
          if (!near) return;
          const jump = me ? Math.max(0, Math.sin(t * 3.4)) * 0.16 : 0;
          o.p.root.position.y = 0.42 + jump;
          o.p.root.rotation.y = damp(o.p.root.rotation.y, me ? Math.sin(t * 0.8) * 0.35 : wrap((cx - i) * 0.25), 6, dt);
          o.p.pose(dt, t + i, { speed: 0, spikeT: -1, set: me ? { al: -2.7 + Math.sin(t * 9) * 0.12, alz: 0.35 + Math.sin(t * 9) * 0.3, fl: -0.3, ar: -0.3, arz: -0.5 } : undefined });
        });
        const tall = innerWidth < innerHeight, c = people[at].p.size;
        G.camera.position.set(cx * GAP, 1.75 + Math.sin(t * 0.5) * 0.05, tall ? 7.2 : 6.2); G.camera.lookAt(cx * GAP + (tall ? 0 : 0.5), tall ? 0.05 + c * 0.2 : innerHeight > 480 ? 0.1 : 0.75, 0);
        G.focus.set(cx * GAP, 0, 0);
      },
    };
  },
  next(L) { select(LEVELS.indexOf(L) + 1, true); const N = LEVELS[at]; if (N.page) openHub(); else openLevel(N); },
});
$('pickPlay').addEventListener('click', () => enter(LEVELS[at]));
const view = $('view');
view.addEventListener('pointerdown', e => { if (G.mode === 'hub') swipe = { x: e.clientX, i: at }; });
view.addEventListener('pointermove', e => { if (swipe && G.mode === 'hub') { const i = swipe.i - Math.round((e.clientX - swipe.x) / 90); if (i !== at && i >= 0 && i < LEVELS.length) select(i); } });
addEventListener('pointerup', () => { swipe = null; });
addEventListener('keydown', e => {
  if (G.mode !== 'hub') return;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') select(at + 1);
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') select(at - 1);
  if (e.code === 'Enter' && document.activeElement === document.body) enter(LEVELS[at]);
});
window.WORLD.levels = LEVELS;
openHub(); boot();
