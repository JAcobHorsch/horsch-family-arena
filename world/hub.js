// Level select: the whole family lined up on a stage.
import * as THREE from 'three';
import { Mold, matWorld } from './art.js';
import { $, G, TAU, damp, wrap, drawFace, openLevel, openHub, setHub, setHome, startPlay, stars, boot, leave } from './engine.js';
import { BUILD } from './version.js';
import { LEVELS, ALL, COOP, REUNION, COLISEUM } from './levels/index.js';
import { Save } from './save.js';
import { COLORS, nameOf, arena } from './cast.js';
import { openTown, townSpot, REUNION_STARS } from './town.js';
import { openShop, onForm } from './shop.js';
import { openParty } from './party.js';
import { openStation, endRoom } from './station.js';
import { Team, play, swap, solo, rest } from './together.js';
import { openPause, invite as openInvite } from './pause.js';
import { cleanCode } from './net.js';

// one pedestal per person; some people have several levels
const CAST = [...new Set(LEVELS.map(L => L.id))].map(id => ({ id, levels: LEVELS.filter(L => L.id === id), sub: 0 }));
const keyOf = L => L.key || L.id;
const earned = c => c.levels.reduce((n, L) => n + stars(keyOf(L)), 0);
const chosen = () => CAST[at].levels[CAST[at].sub];
let at = 0, cx = 0, swipe = null;
const starHtml = n => [1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('');

function select(i, jump) {
  at = (i + CAST.length) % CAST.length;
  if (jump) cx = at;
  const c = CAST[at];
  $('pickName').textContent = nameOf(c.id);
  $('pickTabs').replaceChildren(...(c.levels.length < 2 ? [] : c.levels.map((L, n) => {
    const b = document.createElement('button'); b.textContent = n + 1; b.setAttribute('aria-label', `Level ${n + 1}: ${L.title}`);
    b.addEventListener('click', () => { c.sub = n; showLevel(); }); return b;
  })));
  showLevel();
  [...$('strip').children].forEach((b, n) => b.classList.toggle('on', n === at));
  const b = $('strip').children[at], s = $('strip');
  if (b) s.scrollTo({ left: b.offsetLeft - s.clientWidth / 2 + 35, behavior: jump ? 'auto' : 'smooth' });
}
function showLevel() {
  const L = chosen(), c = CAST[at];
  $('pickLevel').textContent = L.title; $('pickKind').textContent = L.kind; $('pickStars').innerHTML = starHtml(stars(keyOf(L)));
  [...$('pickTabs').children].forEach((b, n) => b.classList.toggle('on', n === c.sub));
}
function enter(L) {
  if (Team.on) { play(L); return; }
  if (L.page) { location.href = L.page; return; }
  solo(L);
}
function fillStrip() {
  $('strip').replaceChildren(...CAST.map((L, i) => {
    const b = document.createElement('button'), c = document.createElement('canvas'), n = document.createElement('span'), s = document.createElement('div');
    c.width = c.height = 104; drawFace(c, L.id, 'neutral', 1); n.textContent = nameOf(L.id); s.className = 'stars'; if (L.levels.length > 1) s.textContent = `${earned(L)} of ${L.levels.length * 3}`; else s.innerHTML = starHtml(earned(L));
    b.append(c, n, s); b.addEventListener('click', () => { if (i === at) return enter(chosen()); select(i); Voices.react(L.id, 'pick'); });
    return b;
  }));
  $('total').textContent = `${ALL.reduce((n, L) => n + stars(keyOf(L)), 0)} of ${ALL.length * 3} stars`;
  const n = LEVELS.reduce((k, L) => k + stars(keyOf(L)), 0); $('goReunion').textContent = n >= REUNION_STARS ? 'Reunion' : `Reunion ${n}/${REUNION_STARS}`; $('goReunion').disabled = n < REUNION_STARS; $('goShop').textContent = `Upgrades (${Save.bank})`;
}

const GAP = 3.1;
setHub({
  build() {
    rest(); G.sky({ top: '#2c1a58', hor: '#ff9a6a', bot: '#3a1f5a', hemiTop: '#ffd9c0', hemiBot: '#5a3a7a', hemi: 1.6, sun: 2.4, sunColor: '#ffe0b0', dir: [-10, 22, 26], fog: [26, 90], stars: 300 });
    const m = new Mold(), n = CAST.length;
    m.box(n * GAP / 2, -0.6, -3, n * GAP + 90, 1, 17, '#4a2f6e').box(n * GAP / 2, -0.12, -3, n * GAP + 90, 0.1, 16.4, '#5d3d86');
    for (let i = -6; i < n + 7; i++) {
      for (let j = 0; j < 7; j++) m.box(i * GAP, 1.1 + j * 1.05, -9.5, GAP * 0.92, 0.95, 0.3, j % 2 === (i & 1) ? '#6a3f8e' : '#57327a');
      m.ball(i * GAP + GAP / 2, 0.05, 4.9, 0.17, i % 2 ? '#ffd24a' : '#ff8a5a');
    }
    G.add(m);
    const people = CAST.map((L, i) => {
      const p = G.person(L.id); p.root.position.set(i * GAP, 0.42, 0);
      const d = new Mold(); d.rod(0, 0.2, 0, 1.05, 1.15, 0.4, COLORS[L.id]).rod(0, 0.41, 0, 0.92, 0.92, 0.03, '#fffaf0');
      const ped = d.mesh(matWorld); ped.position.x = i * GAP; G.scene.add(ped);
      // a star over the pedestal for each one earned
      const s = new Mold();
      const got = earned(L); for (let k = 0; k < got; k++) { const row = Math.floor(k / 6), wide = Math.min(6, got - row * 6); s.add(new THREE.OctahedronGeometry(0.15), '#ffd24a', (k % 6 - (wide - 1) / 2) * 0.42, row * 0.4, 0); }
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
  next(L) { L = L.src || L; if (!LEVELS.includes(L)) { leave(); return; } const N = LEVELS[(LEVELS.indexOf(L) + 1) % LEVELS.length], i = CAST.findIndex(c => c.id === N.id); CAST[i].sub = CAST[i].levels.indexOf(N); select(i, true); if (N.page) openHub(); else solo(N); },
});
$('pickPlay').addEventListener('click', () => enter(chosen()));
const view = $('view');
view.addEventListener('pointerdown', e => { if (G.mode === 'hub') swipe = { x: e.clientX, i: at }; });
view.addEventListener('pointermove', e => { if (swipe && G.mode === 'hub') { const i = swipe.i - Math.round((e.clientX - swipe.x) / 90); if (i !== at && i >= 0 && i < CAST.length) select(i); } });
addEventListener('pointerup', () => { swipe = null; });
addEventListener('keydown', e => {
  if (G.mode !== 'hub') return;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') select(at + 1);
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') select(at - 1);
  if (e.code === 'Enter' && document.activeElement === document.body) enter(chosen());
});
const jump = id => { const i = CAST.findIndex(c => c.id === id); if (i >= 0) select(i, true); };
$('goTown').addEventListener('click', () => { Save.who = CAST[at].id; openTown(townSpot()); });
$('goParty').addEventListener('click', () => { endRoom(); openParty(openHub); });
$('goCoop').addEventListener('click', () => openStation(openHub));
$('goReunion').addEventListener('click', () => enter(REUNION));
$('goColiseum').addEventListener('click', () => enter(COLISEUM));
$('goShop').addEventListener('click', () => openShop(CAST[at].id, openHub));
// a final form gets its own curtain call
onForm(id => { at = CAST.findIndex(c => c.id === id); openHub(); G.banner(arena(id).finalForm.name); for (let k = 0; k < 4; k++) setTimeout(() => G.mode === 'hub' && G.burst(at * GAP + G.rand(-1, 1), 2.5, 0.5, 40, ['#ffd24a', '#fff', COLORS[id]], 6, 0.16), k * 300); });
Object.assign(window.WORLD, { levels: LEVELS, extra: { COOP, REUNION, COLISEUM }, Team, openTown, openParty, openStation, openShop, Save, jump, play, swap, solo, openPause });
const ask = new URLSearchParams(location.search), invite = cleanCode(ask.get('join')), add = LEVELS.find(L => keyOf(L) === ask.get('add'));
if (add) { history.replaceState(null, '', location.pathname); setHome(() => openTown(add.id)); solo(add); startPlay(); openInvite(); } else if (invite) openStation(() => openTown('coop'), invite); else if (location.hash === '#levels') openHub(); else openTown(); boot();
$('build').textContent = $('stBuild').textContent = `Build ${BUILD}`;
