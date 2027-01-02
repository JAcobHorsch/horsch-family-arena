// What World mode remembers: best stars per level, the star bank, upgrades and finds.
// Level stars keep their own key, so saves from before the bank existed still work.
const KEY = 'horsch-world', BANK = 'horsch-world-bank';
const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked: play without saving */ } };

export const TRACKS = ['weapon', 'armor', 'ranged', 'ability'];
export const COSTS = [1, 1, 2, 2, 3], MAX = 5, FORM_COST = 10;

const best = read(KEY) || {};
// stars earned before there was a bank can still be spent
const bank = read(BANK) || { stars: Object.values(best).reduce((a, b) => a + (b | 0), 0), up: {}, found: [] };
bank.up = bank.up || {}; bank.found = bank.found || [];

export const worn = u => (u.form ? 1 : 0) + ((u.weapon | 0) << 1) + ((u.armor | 0) << 4);
// the same number from another phone
export const lookOf = v => (Number.isInteger(v) && v >= 0 && v < 128 ? v : 0);

// While a level is being built with other phones, levels and looks come from the host's save.
let lent = null;
const own = key => Math.max(0, Math.min(3, best[key] | 0));

export const Save = {
  borrow(s) { lent = s; },
  lend: () => JSON.parse(JSON.stringify({ best, up: bank.up })),
  best: key => (lent ? Math.max(0, Math.min(3, (lent.best || {})[key] | 0)) : own(key)),
  get bank() { return bank.stars; },
  get who() { return bank.who || 'jacob'; },
  set who(id) { bank.who = id; write(BANK, bank); },
  // Finishing a level pays its stars every time; each new best star pays two more.
  finish(key, n) {
    const fresh = Math.max(0, n - own(key)), pay = n + fresh * 2;
    if (fresh) { best[key] = n; write(KEY, best); }
    Save.give(pay); return pay;
  },
  give(n) { bank.stars += n; write(BANK, bank); },
  // the furthest anybody has made it in the Coliseum
  get wave() { return bank.wave | 0; },
  reached(n) { if (n > (bank.wave | 0)) { bank.wave = n; write(BANK, bank); return true; } return false; },
  found: i => bank.found.includes(i),
  find(i) { if (Save.found(i)) return; bank.found.push(i); Save.give(1); },
  tiers: id => ({ weapon: 0, armor: 0, ranged: 0, ability: 0, form: false, ...((lent ? lent.up || {} : bank.up)[id]) }),
  // what Person draws: the final form, or the weapon and armor bought so far, as one number
  look: id => worn(Save.tiers(id)),
  maxed: id => TRACKS.every(t => Save.tiers(id)[t] >= MAX),
  cost: (id, t) => (t === 'form' ? FORM_COST : COSTS[Save.tiers(id)[t]]),
  buy(id, t) {
    const u = Save.tiers(id), c = Save.cost(id, t);
    if (t === 'form' ? u.form || !Save.maxed(id) : u[t] >= MAX) return false;
    if (bank.stars < c) return false;
    bank.stars -= c; u[t] = t === 'form' ? true : u[t] + 1; bank.up[id] = u; write(BANK, bank); return true;
  },
  // The numbers levels read: 0-5 per track, and the final form counts as two more on all of them
  // (one for Rickmothy, who is a lateral move at best).
  power(id) {
    const u = Save.tiers(id), f = u.form ? (id === 'erika' ? 1 : 2) : 0;
    return { w: u.weapon + f, a: u.armor + f, r: u.ranged + f, s: u.ability + f, form: u.form };
  },
};
export const NO_POWER = { w: 0, a: 0, r: 0, s: 0, form: false };
