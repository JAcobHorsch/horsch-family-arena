// Coliseum gear: coins dropped by the monsters buy it between tries. Coins and gear are kept on this phone.
import { $, drawFace, openSheet } from './engine.js';
import { upRow } from './shop.js';

const KEY = 'horsch-world-coliseum', read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
const mine = { coins: 0, up: {}, ...read() }; if (!mine.up || typeof mine.up !== 'object') mine.up = {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch (e) { /* storage blocked: play without saving */ } };
// [id, name, what one step does, steps, first price, each step adds]
const GEAR = [
  ['might', 'Muscle', 'Whacks and throws hit 15% harder', 20, 20, 12],
  ['hp', 'Armor', '20 more health', 20, 20, 12],
  ['speed', 'Sandals', 'Run 4% faster', 8, 25, 20],
  ['throw', 'Throwing arm', 'Throws recharge 20% faster', 8, 25, 20],
  ['luck', 'Coin purse', 'Every coin is worth 10% more', 10, 30, 25],
];
const has = id => Math.max(0, mine.up[id] | 0), price = g => g[4] + has(g[0]) * g[5];

export const Gear = {
  get coins() { return Math.floor(mine.coins); }, has,
  earn(n) { mine.coins += n * (1 + has('luck') * 0.1); save(); },
  // put it on. Works for the Plumber on any phone.
  fit(P) { const b = P.bare || (P.bare = { max: P.max, speed: P.speed, s: P.U.s }); P.max = b.max + has('hp') * 20; P.speed = b.speed * (1 + has('speed') * 0.04); P.might = 1 + has('might') * 0.15; P.U = { ...P.U, s: b.s + has('throw') * 1.2 }; },
  buy(id) { const g = GEAR.find(q => q[0] === id); if (!g || has(id) >= g[3] || Gear.coins < price(g)) return false; mine.coins -= price(g); mine.up[id] = has(id) + 1; save(); return true; },
};

let o = null;
// o: { who, wave, host, ready(), retry(), quit() }. A friend's phone has no retry: they say they are ready and the host starts.
export function openGear(opts) { o = opts; o.ok = false; o.up = 0; openSheet('gear'); $('gearRows').scrollTop = 0; draw(); }
export function gearReady(up, of) { if (!o) return; o.up = up; o.of = of; draw(); }
function draw() {
  drawFace($('gearFace'), o.who, 'hurt', 1); $('gearTitle').textContent = `Wave ${o.wave} got you`; $('gearBank').textContent = `${Gear.coins} coin${Gear.coins === 1 ? '' : 's'} to spend`;
  $('gearRows').replaceChildren(...GEAR.map(g => upRow({ label: `${g[1]}${has(g[0]) ? ` ${has(g[0])}` : ''}`, does: g[2], cost: `${price(g)} coins`, maxed: has(g[0]) >= g[3], off: Gear.coins < price(g), go() { if (Gear.buy(g[0])) Sfx.buy(); else Sfx.denied(); draw(); } })));
  $('gearNote').textContent = o.host ? (o.of ? `${o.up} of ${o.of} friend${o.of > 1 ? 's' : ''} ready` : '') : o.ok ? 'Waiting for the host to start the wave' : 'Buy what you want, then tap Ready';
  $('gearGo').textContent = o.host ? `Retry wave ${o.wave}` : o.ok ? 'Ready!' : 'Ready'; $('gearGo').disabled = !o.host && o.ok; $('gearQuit').textContent = o.host ? 'Finish' : 'Leave';
}
$('gearGo').addEventListener('click', () => { if (!o) return; if (o.host) { const r = o.retry; o = null; r(); } else { o.ok = true; Sfx.coin(); o.ready(); draw(); } });
$('gearQuit').addEventListener('click', () => { if (!o) return; const q = o.quit; o = null; q(); });
