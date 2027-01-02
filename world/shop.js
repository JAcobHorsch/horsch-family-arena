// Spend stars on upgrades. Tracks, tier names and final forms are the arena's; what each one does here is below.
import { $, G, openSheet } from './engine.js';
import { portrait } from './portrait.js';
import { Save, TRACKS, MAX, FORM_COST, worn } from './save.js';
import { FAMILY, arena, nameOf } from './cast.js';

// weapon, armor, ranged, ability: every mission puts these to use in its own way
const DOES = ['More power in every mission', 'Tougher: more time, health or room for mistakes', 'More reach, range or speed', 'Special moves last longer or recharge faster'];
let at = 0, done = null;
// a plain row with a price, for the Coliseum's gear
export function upRow({ label, does, cost, maxed, off, go }) {
  const d = document.createElement('div'), t = document.createElement('div'), h = document.createElement('b'), s = document.createElement('small'), b = document.createElement('button');
  d.className = 'up'; h.textContent = label; s.textContent = does; t.append(h, s); b.textContent = maxed ? 'Max' : cost; b.disabled = maxed || off; b.addEventListener('click', go); d.append(t, b); return d;
}

function draw() {
  const id = FAMILY[at], c = arena(id), u = Save.tiers(id), full = Save.maxed(id);
  $('shopName').textContent = nameOf(id); $('shopBank').textContent = `${Save.bank} star${Save.bank === 1 ? '' : 's'} to spend`;
  portrait($('shopFace'), id, Save.look(id));
  const rows = TRACKS.map((t, i) => row(trackMeta(c, t).label, trackMeta(c, t).tiers[Math.min(u[t], MAX - 1)], DOES[i], u[t], Save.cost(id, t), u[t] >= MAX, () => buy(id, t)));
  // what the next weapon and armor look like
  rows.slice(0, 2).forEach((r, i) => { const cv = document.createElement('canvas'), n = Math.min(MAX, u[TRACKS[i]] + 1); cv.width = cv.height = 150; portrait(cv, id, worn(i ? { armor: n } : { weapon: n }), i ? 'all' : 'weapon', '#241c38'); r.prepend(cv); });
  const f = row(`Final form: ${c.finalForm.name}`, full || u.form ? c.finalForm.desc : 'Max out all four upgrades to unlock this.', id === 'erika' ? 'Boosts all four upgrades by one. Technically.' : 'Transforms the 3D model and boosts all four upgrades by two', u.form ? MAX : -1, FORM_COST, u.form, () => buy(id, 'form'), !full);
  f.className = 'up form'; $('shopRows').replaceChildren(...rows, f);
}
function row(label, tier, does, n, cost, maxed, go, locked) {
  const d = document.createElement('div'), h = document.createElement('b'), p = document.createElement('p'), s = document.createElement('small'), b = document.createElement('button'), t = document.createElement('div');
  d.className = 'up'; h.textContent = label; s.textContent = does; p.textContent = n < 0 ? tier : maxed ? `${tier} (max)` : `Next: ${tier}`;
  t.append(h); if (n >= 0) { const i = document.createElement('span'); i.className = 'pips'; i.innerHTML = Array.from({ length: MAX }, (_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join(''); h.append(i); } t.append(p, s);
  b.textContent = maxed ? 'Max' : locked ? 'Locked' : `${cost} star${cost > 1 ? 's' : ''}`; b.disabled = maxed || locked || Save.bank < cost; b.addEventListener('click', go); d.append(t, b); return d;
}
function buy(id, t) {
  if (!Save.buy(id, t)) { Sfx.denied(); return; }
  if (t === 'form') { Sfx.ascend(); MUSIC.sting('triumph'); setTimeout(() => Voices.react(id, 'form'), 900); reveal(id); return; }
  Sfx.buy(); draw(); if (t === 'weapon' || t === 'armor') { const f = $('shopFace'); f.classList.remove('new'); void f.offsetWidth; f.classList.add('new'); }
}
let reveal = () => {};
export function onForm(f) { reveal = f; }
export function openShop(id, back) { at = Math.max(0, FAMILY.indexOf(id)); if (back) done = back; draw(); openSheet('shop'); $('shopRows').scrollTop = 0; }
export function closeShop() { const d = done; done = null; if (d) d(); }
const turn = d => { at = (at + d + FAMILY.length) % FAMILY.length; Sfx.step(); draw(); $('shopRows').scrollTop = 0; };
$('shopPrev').addEventListener('click', () => turn(-1)); $('shopNext').addEventListener('click', () => turn(1)); $('shopDone').addEventListener('click', closeShop);
