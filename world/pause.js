// The pause menu, and adding a player from it: a code to scan that drops them into whatever is going on.
// Alone everything stops. The host stops a level for everybody; town, and anybody else's menu, lets the game go on.
import { G, $, drawFace, openSheet, resume, leave, setMenu, setIdle, hold, exitName } from './engine.js';
import { SEATS, drawQr, joinLink } from './net.js';
import { nameOf, COLORS } from './cast.js';
import { Team, pause } from './together.js';
import { Invite } from './station.js';

let adding = false, shown = '', live = false, had = 0;
const isOpen = () => !$('pause').classList.contains('off'), level = () => window.WORLD.level;
// the two-on-one-phone fire run has no room for more phones
const canAdd = () => level().plaza || Team.on || Invite.crew || !!level().again;

export function openPause() {
  adding = false; live = false; had = Object.keys(Invite.players).length; goesOn(); draw(); $('pause').scrollTop = 0;
}
// does the world keep turning behind the menu?
function goesOn() {
  live = Invite.crew || (Team.on && (!Team.host || !!level().plaza)); openSheet('pause'); if (live) { G.mode = 'play'; setIdle(true); } else { hold(true); pause(true); }
}
function close() { if (!isOpen()) return; $('pause').classList.add('off'); const was = live; live = false; if (was) setIdle(false); else pause(false); resume(); }
export function invite() { if (!isOpen()) openPause(); adding = true; Invite.open(); draw(); }

function draw() {
  const P = Invite.players, ids = Object.keys(P), friends = ids.filter(id => id !== Invite.me), full = ids.length >= SEATS, code = Invite.code, bad = adding && !!Invite.note && !code;
  $('pzTitle').textContent = friends.length ? 'Playing together' : live ? 'Menu' : 'Paused';
  $('pzFolk').classList.toggle('off', !friends.length); $('pzFolk').replaceChildren(...friends.map(id => { const s = document.createElement('span'), c = document.createElement('canvas'); c.width = c.height = 80; drawFace(c, P[id].who, 'smug', 1); c.style.borderColor = COLORS[P[id].who]; s.append(c, nameOf(P[id].who)); return s; }));
  $('pzWall').classList.toggle('off', !adding); $('pzQr').classList.toggle('off', !code || full); $('pzCodeBox').classList.toggle('off', !code || full); $('pzCode').textContent = code;
  $('pzNote').textContent = Invite.note || (!code ? 'Getting a code...' : full ? 'That is everybody. Four is the most.' : friends.length ? `Room for ${SEATS - ids.length} more. Scan to join.` : 'Scan with a phone camera to join in right here.');
  if (code && adding && shown !== code) { shown = code; drawQr($('pzQr'), joinLink(code)).catch(() => { shown = ''; $('pzQr').classList.add('off'); }); }
  $('pzGo').textContent = ids.length > Math.max(1, had) && !live ? 'Play together' : 'Resume';
  $('pzAdd').classList.toggle('off', !canAdd() || full || (adding && !bad)); $('pzAdd').textContent = bad ? 'Try again' : 'Add player';
  $('pzAlone').classList.toggle('off', !(friends.length && Invite.host) || Invite.crew); $('pzLeave').textContent = level().plaza && Team.host ? 'Fire station' : Invite.crew && !Invite.host ? 'Leave the game' : exitName();
}
Invite.watch(() => { if (!isOpen() || !level()) return; if (!live && Team.on && level().plaza) goesOn(); draw(); });

$('pzGo').addEventListener('click', close);
$('pzAdd').addEventListener('click', () => { Sfx.step(); invite(); });
$('pzAlone').addEventListener('click', () => { live = false; setIdle(false); Invite.end(); });
$('pzLeave').addEventListener('click', () => { const w = live; live = false; if (w) setIdle(false); G.mode = 'play'; leave(); });
setMenu(() => { if (isOpen()) { close(); return true; } if (G.mode !== 'play' || !level() || document.querySelector('.sheet:not(.off)')) return false; openPause(); return true; });
