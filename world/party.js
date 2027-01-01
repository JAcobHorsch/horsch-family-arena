// Pass-the-phone party night: 2 to 8 players, one-minute turns at random levels, Jerod hosting.
import * as THREE from 'three';
import { Mold, Person, bake, matWorld } from './art.js';
import { G, $, rand, pick, damp, drawFace, openLevel, openScene, openSheet, setReferee } from './engine.js';
import { Save } from './save.js';
import { FAMILY, COLORS, nameOf } from './cast.js';
import { LEVELS } from './levels/index.js';

const TURN = 60;
// How a minute of each level is scored: [unit, state => number]. Finishing early adds the seconds left.
const SCORE = {
  todd: ['buildings', s => s.down], sonya: ['meters up', s => Math.max(0, Math.round(s.S.y))], jerod: ['layers', s => s.best], 'jacob-pipe': ['wrenches', s => s.got],
  samantha: ['chickens', s => s.home], cassandra: ['ingredients', s => s.got], erika: ['meters', s => Math.max(0, Math.round(s.E.z))], levi: ['points', s => s.score], ronathon: ['minivans', s => s.out],
  tim: ['fires out', s => s.put], myah: ['cm wide', s => Math.round(s.b.r * 200)], isla: ['bottles', s => s.got], hayes: ['school supplies', s => s.kills], addi: ['meters', s => Math.max(0, Math.round(s.a.s))], brooks: ['points', s => s.score], dayne: ['miles', s => Math.max(0, Math.round(s.D.z / 2))],
};
const SAY = {
  hello: ['Welcome to Party Night! I am Jerod. I have milk, a microphone and very low expectations.', 'It is Party Night! Somebody here is about to be very disappointed in themselves.'],
  pass: ['Hands off the phone unless you are {n}.', '{n}, you are up. Try to look like you have done this before.', 'Give it to {n}. Gently. That is somebody\'s phone.', '{n}! Sixty seconds. My printer takes longer to warm up.', 'All eyes on {n}. No pressure. Actually, some pressure.'],
  first: ['{n} sets the bar. We will see if it is a high bar.', 'A score! From {n}! I had a whole speech ready for zero.', 'That is a number, {n}. I can confirm it is a number.'],
  lead: ['{n} takes the lead! I did not have that on my card.', 'New high score! {n}, sit down before you hurt yourself.', 'Oh, that is good. Everybody be nice to {n} now.'],
  behind: ['Not quite, {n}. But you held the phone the right way up.', 'That was brave, {n}. We will call it brave.', 'I have seen worse, {n}. I print things for a living.', '{n}, was the phone on?'],
  zero: ['Zero. {n}, that is almost harder to do.', 'A perfect zero from {n}. Zero percent warp, zero percent anything.'],
  round: ['Let us look at the damage.', 'The numbers are in. I am not mad, I am just holding a clipboard.', 'Somebody is winning. Somebody is not. You know who you are.'],
  last: ['Last round! Points are double, because I said so.'],
  champ: ['Your champion is {n}! Please carry them around the room.', '{n} wins Party Night! The prize is bragging until next time.'],
};
const say = (k, n) => pick(SAY[k]).replaceAll('{n}', n);
// Out loud there are no names, except when the phone gets passed.
const aloud = (k, line, n) => { const p = PARTY_LINES[k]; Voices.say('jerod', !p ? line : typeof p === 'function' ? p(n.replace('Super ', '')) : pick(p)); return line; };
let P = null, exit = () => {};

/* ------------------------------ the set ------------------------------ */

const SET = {
  town: true, id: 'jerod', music: 'dusk-comedy', controls: {}, close() { end(); },
  build() {
    G.sky({ top: '#1a1038', hor: '#8a2a7a', bot: '#1a1038', hemi: 1.7, hemiTop: '#ffd9f0', hemiBot: '#5a3a7a', sun: 2.2, sunColor: '#ffe0c0', dir: [-8, 22, 26], fog: [30, 90], stars: 200 });
    const m = new Mold(); m.box(0, -0.3, 0, 60, 0.6, 30, '#4a1a5e').rod(0, 0.05, 0, 9, 9, 0.12, '#7a2f8e').rod(0, 0.1, 0, 8.4, 8.4, 0.12, '#9a44b0'); for (let i = -9; i < 10; i++) m.box(i * 2.4, 4, -8, 2.2, 9, 0.4, i % 2 ? '#e84a92' : '#ffb04a'); for (let i = 0; i < 26; i++) m.ball((i - 12.5) * 1.1, 8.7, -7.6, 0.2, i % 2 ? '#fff2b0' : '#4adbe8'); G.add(m);
    const sg = G.sign('PARTY NIGHT', 11, 2, '#14101a', '#ffd24a', 0.8); sg.position.set(0, 7, -7.6); G.scene.add(sg);
    const host = G.person('jerod'); host.root.position.set(innerWidth < innerHeight ? -2.5 : -4.2, 0.15, 1.5); host.root.rotation.y = 0.5;
    const mic = new Mold().rod(0, 0, 0, 0.03, 0.03, 0.3, '#2a2c36').ball(0, 0.18, 0, 0.07, '#c9ccd8').mesh(matWorld); mic.position.set(0, -0.3, 0.05); host.foreR.add(mic);
    const who = P ? P.players : [], top = Math.max(1, ...who.map(p => p.pts)), max = Math.max(1, ...who.map(p => p.pts));
    const stands = who.map((p, i) => {
      const q = new Person(p.id, Save.tiers(p.id).form), lead = P.over && p.pts === max; q.pose(9, 0, { speed: 0, spikeT: -1, set: lead ? { ar: -2.8, al: -2.8, arz: -0.4, alz: 0.4 } : { ar: -0.2, al: -0.2, arz: -0.3, alz: 0.3 } }); const b = bake(q), h = 0.4 + (P.round ? p.pts / top * 2.2 : 0), x = (i - (who.length - 1) / 2) * 1.35 + 0.9;
      const s = new Mold().box(0, 0.5, 0, 1.15, 1, 1.15, COLORS[p.id]).box(0, 1, 0, 1.25, 0.08, 1.25, '#fffaf0').mesh(matWorld); s.position.set(x, 0.1, -2.4); s.scale.y = 0.01; G.scene.add(s, b); b.position.set(x, 0.1, -2.4); return { b, s, h, lead, y: 0.01 };
    });
    return { idle(dt, t) {
      host.pose(dt, t, { speed: 0, spikeT: -1, talk: true, set: { ar: -1.5, arz: 0.35, fr: -1.5, al: -0.9 + Math.sin(t * 3) * 0.4, alz: 0.5 } });
      stands.forEach((o, i) => { o.y = damp(o.y, o.h, 2.5, dt); o.s.scale.y = o.y; o.b.position.y = 0.14 + o.y + (o.lead ? Math.abs(Math.sin(t * 5)) * 0.5 : Math.max(0, Math.sin(t * 3 + i)) * 0.05); if (o.lead) o.b.rotation.y = Math.sin(t * 2) * 0.5; });
      if (P && P.over && Math.random() < 0.6) G.burst(rand(-6, 6), 8, rand(-4, 2), 2, ['#ffd24a', '#e84a92', '#4adbe8', '#4ae86a'], 3, 0.2, 5);
      const tall = innerWidth < innerHeight; G.camera.position.set(Math.sin(t * 0.3) * 0.6, 3.4, tall ? 14.5 : 9.5); G.camera.lookAt(0, tall ? -1.2 : 0.2, 0); G.focus.set(0, 0, 0);
    } };
  },
};

/* ------------------------------ the show ------------------------------ */

const el = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
function card({ kicker, title, line, face = 'jerod', expr = 'smug', rows = [], go, next, quit = 'End party' }) {
  $('partyKick').textContent = kicker || ''; $('partyTitle').textContent = title; $('partyLine').textContent = line; drawFace($('partyFace'), face, expr, 1);
  $('partyRows').replaceChildren(...rows); $('partyGo').textContent = go; $('partyGo').disabled = false; $('partyGo').onclick = next; $('partyQuit').textContent = quit; openSheet('party'); $('partyRows').scrollTop = 0;
}
function end() { P = null; setReferee(null); exit(); }
$('partyQuit').addEventListener('click', end);

export function openParty(back) {
  exit = back; P = null; openScene(SET);
  const picked = []; let rounds = 5;
  const grid = el('div', undefined, 'faces'), seg = el('div', undefined, 'seg');
  const fresh = () => { [...grid.children].forEach((b, i) => { const n = picked.indexOf(FAMILY[i]); b.classList.toggle('on', n >= 0); b.lastChild.textContent = n >= 0 ? n + 1 : ''; }); $('partyGo').disabled = picked.length < 2; $('partyGo').textContent = picked.length < 2 ? 'Pick 2 or more' : `Start with ${picked.length}`; };
  for (const id of FAMILY) { const b = el('button'), c = document.createElement('canvas'); c.width = c.height = 96; drawFace(c, id, 'neutral', 1); b.append(c, el('span', nameOf(id)), el('i')); b.addEventListener('click', () => { const n = picked.indexOf(id); if (n >= 0) picked.splice(n, 1); else if (picked.length < 8) picked.push(id); Sfx.step(); fresh(); }); grid.append(b); }
  for (const n of [3, 5]) { const b = el('button', `${n} rounds`); b.classList.toggle('on', n === rounds); b.addEventListener('click', () => { rounds = n; [...seg.children].forEach(q => q.classList.toggle('on', q === b)); }); seg.append(b); }
  card({ kicker: 'Party Night', title: 'Who is playing?', line: aloud('hello', say('hello')), rows: [grid, seg], go: 'Start', quit: 'Back', next: () => { const games = LEVELS.filter(L => SCORE[L.key || L.id]).sort(() => Math.random() - 0.5).slice(0, rounds); P = { players: picked.map(id => ({ id, pts: 0, score: null })), games, round: 0, turn: 0 }; openScene(SET); pass(); } });
  fresh();
}
function pass() {
  const p = P.players[P.turn], L = P.games[P.round], n = nameOf(p.id), last = P.round === P.games.length - 1;
  const best = Math.max(0, ...P.players.map(q => q.score || 0)), touch = !matchMedia('(hover:hover) and (pointer:fine)').matches;
  const rows = [el('p', L.goal), el('p', touch ? L.tip : L.keysTip, 'dimmed')]; if (best && P.turn) rows.push(el('p', `To beat: ${best} ${SCORE[L.key || L.id][0]}`, 'gold'));
  card({ kicker: `Round ${P.round + 1} of ${P.games.length}: ${L.title}${last ? ' (double points)' : ''}`, title: `Pass it to ${n}`, line: last && P.turn === 0 ? aloud('last', say('last')) : aloud('pass', say('pass', n), n), face: p.id, expr: 'determined', rows, go: 'Start my minute', next: () => play(L) });
}
function play(L) {
  const me = P; setReferee({ time: TURN, quit: end, done: r => { if (P === me) scored(L, r); } }); openLevel(L);
}
function scored(L, r) {
  const p = P.players[P.turn], [unit, read] = SCORE[L.key || L.id], n = nameOf(p.id), best = Math.max(-1, ...P.players.map(q => (q === p || q.score === null ? -1 : q.score)));
  p.score = read(window.WORLD.run.state) + (r.n ? Math.round(r.left) : 0);
  const k = !p.score ? 'zero' : best < 0 ? 'first' : p.score > best ? 'lead' : 'behind';
  openScene(SET); if (k === 'lead') Sfx.victory();
  const more = P.turn < P.players.length - 1;
  card({ kicker: L.title, title: `${n}: ${p.score} ${unit}`, line: aloud(k, say(k, n)), expr: k === 'lead' ? 'smug' : 'neutral', rows: r.n && r.left > 1 ? [el('p', `Finished early: +${Math.round(r.left)} for the time left`, 'gold')] : [], go: more ? `Pass to ${nameOf(P.players[P.turn + 1].id)}` : 'Round results', next: () => { if (more) { P.turn++; pass(); } else tally(L, unit); } });
}
export function rank(players, mult) {   // first place gets one point per player, last gets one; ties share the better place
  for (const p of players) p.won = (players.length - players.filter(q => q.score > p.score).length) * mult;
  for (const p of players) p.pts += p.won;
}
function tally(L, unit) {
  const last = P.round === P.games.length - 1; rank(P.players, last ? 2 : 1); P.round++; P.over = last;
  const order = [...P.players].sort((a, b) => b.pts - a.pts), rows = order.map((p, i) => { const d = el('div', undefined, 'rank'), c = document.createElement('canvas'); c.width = c.height = 80; drawFace(c, p.id, i ? 'neutral' : 'smug', 1); d.append(el('b', String(1 + order.filter(q => q.pts > p.pts).length)), c, el('span', nameOf(p.id)), el('small', `${p.score} ${unit}, +${p.won}`), el('strong', `${p.pts}`)); return d; });
  openScene(SET);
  if (last) {
    const top = order.filter(p => p.pts === order[0].pts), names = top.map(p => nameOf(p.id)).join(' and '); Save.give(5); Sfx.victory(); MUSIC.sting('triumph');
    card({ kicker: 'Party Night champion', title: `${names} ${top.length > 1 ? 'win' : 'wins'}!`, line: aloud('champ', say('champ', names)), face: top[0].id, rows: [...rows, el('p', '+5 stars to spend for playing', 'gold')], go: 'Play again', next: () => openParty(exit), quit: 'Done' });
  } else card({ kicker: `After round ${P.round} of ${P.games.length}`, title: order.filter(p => p.pts === order[0].pts).length > 1 ? `${order.filter(p => p.pts === order[0].pts).length}-way tie for first` : `${nameOf(order[0].id)} leads`, line: aloud('round', say('round')), rows, go: 'Next round', next: () => { P.turn = 0; for (const p of P.players) p.score = null; pass(); } });
}
