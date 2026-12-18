// Fails if anything public says more than it should.
// node build/check-privacy.mjs <year> [--all | file ...]
// Always: the year's data file holds only the allowed fields, and the page holds nothing about the ring's roughness.
// With the private record at hand (LEDGER, or local.json): no public file may name anything turned down or pending, or any collaborator.
// --all also reads every file git would commit, so that nothing private can come along in code or notes.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { ROOT, year, yearDir, outDir, ledgerDir, json } from './where.mjs';
const YEAR = year(), IN = yearDir(YEAR), OUT = outDir(YEAR), LED = ledgerDir(YEAR), args = process.argv.slice(3);
let bad = 0; const fail = (...a) => { console.log('FAIL', ...a); bad++; };

// ---- what may never appear in public, worked out from the private record
const banned = new Set(); let folk = null;
if (LED) { const { papers } = json(LED + 'papers.json'), other = json(LED + 'other.json');
  const ok = new Set(papers.filter(p => p.public === 'named').map(p => p.journal.toLowerCase()));
  if (fs.existsSync(LED + 'banned-terms.txt')) for (const t of fs.readFileSync(LED + 'banned-terms.txt', 'utf8').split('\n').map(s => s.trim()).filter(Boolean)) banned.add(t);
  for (const p of papers) { if (p.public === 'unnamed') banned.add(p.id);
    for (const l of p.legs) if (l.out === 'rejected' || l.out === 'pending') { const v = l.venue.replace(/ \(.*/, ''); if (v.length > 4 && !ok.has(v.toLowerCase())) banned.add(v); } }
  for (const p of other.proposals || []) if (p.out !== 'funded') banned.add(p.id);
  // the people: every name in the private list, with and without accents. Parts under four letters are left to the longer parts.
  if (fs.existsSync(LED + 'people.json')) { folk = json(LED + 'people.json'); const plain = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    for (const n of [...folk.people, ...(folk.not_counted || [])].map(p => p.name).concat(folk.mentored_only || [])) for (const w of [...n.split(/[\s.\-]+/), ...plain(n).split(/[\s.\-]+/)]) if (w.length >= 4) banned.add(w); } }

// ---- the files: this year's public files and everything made from them, then whatever else was asked for
const PICTURE = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|pdf|zip)$/i;
const walk = d => fs.existsSync(d) ? fs.readdirSync(d, { recursive: true }).map(f => path.join(d, f)).filter(f => fs.statSync(f).isFile() && !PICTURE.test(f)) : [];
const own = [...walk(IN), ...walk(OUT)], inRecord = f => LED && path.resolve(f).startsWith(path.resolve(LED));
const more = args.includes('--all') ? execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(f => f && !PICTURE.test(f)).map(f => path.join(ROOT, f)).filter(f => fs.existsSync(f) && !inRecord(f)) : args.map(f => path.resolve(f));
const files = [...new Set([...own, ...more])], show = f => path.relative(ROOT, f);
for (const f of files) { const t = fs.readFileSync(f, 'utf8');
  for (const b of banned) if (new RegExp('(^|[^a-z0-9])' + b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z0-9])', 'i').test(t)) fail(show(f), '->', b); }
if (own.some(f => /\b(rejected|declined|under review)\b/i.test(fs.readFileSync(f, 'utf8')))) fail('outcome word in a public file');

// ---- the data file: only these fields
const pub = json(IN + 'data.json');
const want = { top: ['through', 'texture', 'published', 'funded', 'named', 'courses', 'daily', 'people'], published: ['id', 'title', 'journal', 'doi', 'online', 'refs'],
  funded: ['name', 'month'], named: ['kind', 'date', 'label', 'monthOnly'], courses: ['label', 'from', 'to'] };
const extra = (where, o) => Object.keys(o).filter(k => !want[where].includes(k)).forEach(k => fail('field not allowed:', where, k));
extra('top', pub); for (const w of ['published', 'funded', 'named', 'courses']) pub[w].forEach(o => extra(w, o));
const tally = r => folk.people.filter(p => p.role === r).length;
if (pub.people && (JSON.stringify(Object.keys(pub.people)) !== '["students","colleagues"]' || !Object.values(pub.people).every(Number.isInteger))) fail('people must be two whole numbers and nothing else');
else if (pub.people && folk && (pub.people.students !== tally('student') || pub.people.colleagues !== tally('colleague'))) fail('the two totals differ from the private list');
if (pub.texture.length !== 12 || pub.texture.some(v => ![0, 1, 2].includes(v))) fail('texture must be 12 levels from 0 to 2');

// ---- the interactive page: its extra details are limited to four fields, and it may hold nothing about the ring's roughness
if (fs.existsSync(IN + 'details.json')) { const d = json(IN + 'details.json'), slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), known = new Set([...pub.published.map(p => p.id), ...pub.funded.map(f => slug(f.name)), ...pub.named.map(n => slug(n.label))]);
  for (const [id, o] of Object.entries(d)) { if (!known.has(id)) fail('details for something not in the public file:', id); Object.keys(o).filter(k => !['title', 'about', 'when', 'link'].includes(k)).forEach(k => fail('detail field not allowed:', id, k)); } }
if (fs.existsSync(OUT + 'page/index.html')) { const h = fs.readFileSync(OUT + 'page/index.html', 'utf8'), m = h.match(/const DATA = (\{.*?\});\n/s); if (!m) fail('the page has no data block to check');
  else { const data = JSON.parse(m[1]); Object.keys(data).filter(k => !['items', 'where', 'days', 'marks', 'name', 'ring'].includes(k)).forEach(k => fail('page data not allowed:', k)); if (/texture|rough/i.test(m[1])) fail('the page data mentions the ring\'s roughness');
    if (data.days.some(([d, n]) => pub.daily[d] !== n)) fail('a day on the page differs from the public file'); } }
console.log(bad ? bad + ' problem(s)' : `PASS ${files.length} files, ` + (LED ? `${banned.size} banned terms` : 'fields only (no private record at hand)')); process.exit(bad ? 1 : 0);
