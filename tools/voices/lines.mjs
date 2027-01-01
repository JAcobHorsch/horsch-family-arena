// Lists everything that gets said out loud, for record.py: node tools/voices/lines.mjs > lines.json
import fs from 'node:fs';
import vm from 'node:vm';
const root = new URL('../../', import.meta.url), read = p => fs.readFileSync(new URL(p, root), 'utf8');
const box = { performance, URL }; vm.createContext(box);
vm.runInContext(read('js/voices.js') + ';this.V = VOICE_LINES; this.P = PARTY_LINES; this.S = VOICE_SAID; this.slug = voiceSlug;', box);
const out = [], seen = new Set();
const add = (who, text, kind) => { const file = `${who}/${box.slug(text)}.mp3`; if (!seen.has(file)) { seen.add(file); out.push({ who, text, kind, said: box.S[text] || text, file }); } };
const str = s => Function(`return ${s}`)();
const Q = `'(?:[^'\\\\]|\\\\.)*'|"(?:[^"\\\\]|\\\\.)*"`;

for (const f of fs.readdirSync(new URL('world/levels/', root)).sort()) {
  const s = read('world/levels/' + f), id = s.match(/^\s+id: '(\w+)'/m), line = s.match(new RegExp(`^\\s+line: (${Q})`, 'm'));
  if (id && line) add(id[1], str(line[1]).replace(/"/g, ''), 'pick');
}
for (const kind of ['ouch', 'win', 'lose', 'power', 'pick', 'form']) for (const who in box.V) for (const t of box.V[who][kind] || []) add(who, t, kind);
for (const f of ['js/campaign.js', 'js/campaign2.js']) for (const m of read(f).matchAll(new RegExp(`say: '(\\w+)', text: (${Q})`, 'g'))) add(m[1], str(m[2]), 'story');
for (const m of read('world/house.js').matchAll(new RegExp(`\\['(todd|sonya)', '\\w+', (${Q})\\]`, 'g'))) add(m[1], str(m[2]), 'story');
for (const t of str(read('world/party.js').match(/hello: (\[.*?\]),\n/)[1])) add('jerod', t, 'host');
for (const t of str(read('world/party.js').match(/round: (\[.*?\]),\n/)[1])) add('jerod', t, 'host');
for (const t of str(read('world/party.js').match(/last: (\[.*?\]),\n/)[1])) add('jerod', t, 'host');
for (const k of ['first', 'lead', 'behind', 'zero', 'champ']) for (const t of box.P[k]) add('jerod', t, 'host');
const NAMES = { todd: 'Todd', sonya: 'Sonya', jordan: 'Jordan', jerod: 'Jerod', jacob: 'Jacob', samantha: 'Samantha', cassandra: 'Cassandra', erika: 'Erika', levi: 'Levi', ronathon: 'Ronathon', tim: 'Tim', myah: 'Myah', isla: 'Isla', hayes: 'Hayes', addi: 'Addi', brooks: 'Brooks', dayne: 'Dayne' };
for (const k in NAMES) add('jerod', box.P.pass(NAMES[k]), 'host');
// Names and noises spelled the way they sound.
const SOUND = [['Myah', 'Maya'], ['Isla', 'Eyela'], ['Addi,', 'Addie,'], ['Addi!', 'Addie!'], ['Jerod', 'Jared'], ['Dayne', 'Dane'], ['Collette', 'Colette'], ['HM', 'H M']];
for (const l of out) for (const [a, b] of SOUND) l.said = l.said.replaceAll(a, b);
console.log(JSON.stringify(out, null, 1));
