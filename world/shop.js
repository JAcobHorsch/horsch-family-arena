// Spend stars on upgrades. Tracks, tier names and final forms are the arena's; what each one does here is below.
import { $, G, drawFace, openSheet } from './engine.js';
import { Save, TRACKS, MAX, FORM_COST } from './save.js';
import { FAMILY, arena, nameOf } from './cast.js';

// [weapon, armor, ranged, ability]
const DOES = {
  todd: ['Bigger, harder smashes', 'Sugar lasts longer, more health at the house', 'Needles reach farther', 'Needles cost less sugar'],
  sonya: ['Grab books from farther away', 'Faster feet', 'Higher jumps', 'Floats down more slowly'],
  jordan: ['Quicker shutter', 'The safari ride goes slower', 'More film', 'Every photo scores more'],
  jerod: ['Easier perfect layers', 'Lose less off a bad layer', 'Layers slide slower', 'Power Gulp adds more width'],
  jacob: ['Plunger hits harder', 'More health', 'Harder spikes, wider wrench grab', 'Spike recharges faster, longer pipe boosts'],
  samantha: ['Squawk shoves chickens farther', 'More time', 'Wider squawk', 'Squawk recharges faster'],
  cassandra: ['Grab ingredients from farther away', 'Crashes cost fewer giggles', 'Brooks flies faster', 'Giggles last longer'],
  erika: ['Stronger clench', 'Urgency builds slower', 'Runs faster', 'More time between gurgles'],
  levi: ['More points per pin', 'More time', 'Higher top speed', 'Nitro lasts longer'],
  ronathon: ['Shouts shove harder', 'Extra wallets', 'Shouts reach farther', 'Shouts recharge faster'],
  tim: ['Water puts out fires faster', 'The street burns slower', 'The hose reaches farther', 'The big blast costs less'],
  myah: ['Laundry ball grows faster', 'More time', 'Rolls faster', 'Dash recharges faster'],
  isla: ['Flex reaches farther', 'Extra hearts', 'Crawls faster', 'Flex recharges faster'],
  hayes: ['Stronger lasers', 'Tougher cardboard', 'Fires faster', 'Missiles reload faster'],
  addi: ['Tricks earn more crystals', 'The avalanche is slower', 'Grab crystals from farther away', 'Frost lasts longer'],
  brooks: ['Every hit scores more', 'Longer ball saver', 'Bigger Tornado Mode bonus', 'Longer Tornado Mode'],
  dayne: ['Jumps higher', 'More falls allowed', 'Shrugs off hits', 'Better steering in the air'],
};
let at = 0, done = null;
// a plain row with a price, for the Coliseum's gear
export function upRow({ label, does, cost, maxed, off, go }) {
  const d = document.createElement('div'), t = document.createElement('div'), h = document.createElement('b'), s = document.createElement('small'), b = document.createElement('button');
  d.className = 'up'; h.textContent = label; s.textContent = does; t.append(h, s); b.textContent = maxed ? 'Max' : cost; b.disabled = maxed || off; b.addEventListener('click', go); d.append(t, b); return d;
}

function draw() {
  const id = FAMILY[at], c = arena(id), u = Save.tiers(id), full = Save.maxed(id);
  $('shopName').textContent = nameOf(id); $('shopBank').textContent = `${Save.bank} star${Save.bank === 1 ? '' : 's'} to spend`;
  drawFace($('shopFace'), id, u.form ? 'smug' : 'determined', 1);
  const rows = TRACKS.map((t, i) => row(trackMeta(c, t).label, trackMeta(c, t).tiers[Math.min(u[t], MAX - 1)], DOES[id][i], u[t], Save.cost(id, t), u[t] >= MAX, () => buy(id, t)));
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
  Sfx.buy(); draw();
}
let reveal = () => {};
export function onForm(f) { reveal = f; }
export function openShop(id, back) { at = Math.max(0, FAMILY.indexOf(id)); if (back) done = back; draw(); openSheet('shop'); $('shopRows').scrollTop = 0; }
export function closeShop() { const d = done; done = null; if (d) d(); }
const turn = d => { at = (at + d + FAMILY.length) % FAMILY.length; Sfx.step(); draw(); $('shopRows').scrollTop = 0; };
$('shopPrev').addEventListener('click', () => turn(-1)); $('shopNext').addEventListener('click', () => turn(1)); $('shopDone').addEventListener('click', closeShop);
