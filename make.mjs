#!/usr/bin/env node
// One command for a year.
//   node make.mjs 2026                 draw the poster and build the interactive page, into out/2026/
//   node make.mjs 2026 --all-themes    also the other color versions
//   node make.mjs 2026 --png           also a picture of the poster (needs Google Chrome)
//   node make.mjs new 2027             start a year's folder, in the design of the year before (or --design=name)
//   node make.mjs place 2027           give everything without a place on the sheet a rough first one
//   node make.mjs verify 2026          is this the same picture as the one on record?  (--update puts the new one on record)
//   node make.mjs check 2026           privacy, then the design's own checks (the ring's two need Google Chrome)
// A year is drawn by the design that its layout.json names. Each design is a folder in designs/.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { execFileSync } from 'node:child_process';
import { ROOT, year, yearDir, outDir, ledgerDir, json } from './build/where.mjs';
const [, , first, ...rest] = process.argv, WORDS = ['new', 'place', 'verify', 'check'], word = WORDS.includes(first) ? first : 'draw';
const Y = year(word === 'draw' ? first : rest[0]), flags = new Set(rest.filter(a => a.startsWith('--'))), IN = yearDir(Y), OUT = outDir(Y);
const node = (f, ...a) => execFileSync(process.execPath, [path.join(ROOT, f), ...a], { stdio: 'inherit' });
const run = (cmd, ...a) => { try { execFileSync(cmd, a, { stdio: 'inherit', cwd: ROOT }); return true; } catch { return false; } };
// the design: the one the year's layout.json names; for a new year, the one asked for, or the one the year before used
const years = path.dirname(path.dirname(IN + 'x')), before = fs.existsSync(years) ? fs.readdirSync(years).filter(d => /^\d{4}$/.test(d) && +d < Y && fs.existsSync(path.join(years, d, 'profile.json'))).sort().at(-1) : null;
const named = f => fs.existsSync(f) ? json(f).design : null, asked = [...flags].find(f => f.startsWith('--design='))?.slice(9);
const DESIGN = (word === 'new' ? asked || (before && named(path.join(years, before, 'layout.json'))) : named(IN + 'layout.json')) || 'ring', D = `designs/${DESIGN}/`, has = f => fs.existsSync(path.join(ROOT, D, f));
if (!has('design.json')) { console.error(`There is no design called ${DESIGN}. The designs are: ${fs.readdirSync(path.join(ROOT, 'designs')).filter(d => fs.existsSync(path.join(ROOT, 'designs', d, 'design.json'))).join(', ')}.`); process.exit(1); }
const INFO = json(path.join(ROOT, D, 'design.json')), THEMES = INFO.themes, FIRST = THEMES[0];
const sum = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

if (word === 'draw') {
  if (!fs.existsSync(IN + 'data.json')) { console.error(`There is no ${Y} yet. Start it with: node make.mjs new ${Y}`); process.exit(1); }
  if (!json(IN + 'data.json').daily.length) { console.error(`Nothing to draw yet: ${path.relative(process.cwd(), IN + 'data.json')} has no days in it. See docs/make-your-own.md.`); process.exit(1); }
  if (flags.has('--all-themes')) for (const t of THEMES.slice(1)) node(D + 'draw.mjs', String(Y), t);
  node(D + 'draw.mjs', String(Y), FIRST); if (has('page.mjs')) node(D + 'page.mjs', String(Y));
  if (flags.has('--png')) run('bash', path.join(ROOT, D, 'render.sh'), String(Y), FIRST);
  console.log(`\nPoster: ${path.relative(process.cwd(), OUT + FIRST + '.svg')}` + (has('page.mjs') ? `\nPage:   ${path.relative(process.cwd(), OUT + 'page/index.html')}` : ''));
}

if (word === 'new') {
  if (fs.existsSync(IN)) { console.error(`${path.relative(process.cwd(), IN)} is already there. Nothing was changed.`); process.exit(1); }
  fs.mkdirSync(IN, { recursive: true }); for (const f of fs.readdirSync(path.join(ROOT, D, 'template'))) fs.copyFileSync(path.join(ROOT, D, 'template', f), IN + f);
  if (before) { fs.copyFileSync(path.join(years, before, 'profile.json'), IN + 'profile.json');   // the same person, and the same sentence in the middle, until they are changed
    const was = path.join(years, before, 'stories.json'), old = fs.existsSync(was) ? json(was) : {}, st = fs.existsSync(IN + 'stories.json') ? json(IN + 'stories.json') : {}; if (old.center && st.center) { st.center = old.center; fs.writeFileSync(IN + 'stories.json', JSON.stringify(st, null, 1) + '\n'); } }
  fs.writeFileSync(IN + 'data.json', JSON.stringify({ through: `${Y}-01-01`, texture: Array(12).fill(0), published: [], funded: [], named: [], courses: [], daily: [] }, null, 1));
  console.log(`Started ${path.relative(process.cwd(), IN)} in the ${DESIGN} design${before ? `, with the name and the center sentence from ${before}` : ''}.\nNext: fill data.json (by hand, or from a private record with build/build-public.mjs), then: node make.mjs place ${Y}`);
}

if (word === 'place') { if (has('place.mjs')) node(D + 'place.mjs', String(Y)); else console.log(`The ${DESIGN} design has no placement tool.`); }

if (word === 'verify') { const f = IN + 'expected.sha256';
  if (flags.has('--update')) { const drawn = THEMES.map(t => t + '.svg'), lines = [...drawn, ...fs.readdirSync(OUT).filter(f => /\.(svg|json)$/.test(f) && !drawn.includes(f)).sort(), 'page/index.html'].filter(m => fs.existsSync(OUT + m)).map(m => `${sum(OUT + m)}  ${m}`); fs.writeFileSync(f, lines.join('\n') + '\n'); console.log(`Put ${lines.length} files on record in ${path.relative(process.cwd(), f)}`); }
  else { let bad = 0; for (const [want, m] of fs.readFileSync(f, 'utf8').trim().split('\n').map(l => l.split('  '))) { const got = fs.existsSync(OUT + m) ? sum(OUT + m) : null; if (got !== want) bad++; console.log(got === want ? 'same      ' : got ? 'DIFFERENT ' : 'not drawn ', m); }
    console.log(bad ? `${bad} file(s) differ from the record. Draw with: node make.mjs ${Y} --all-themes` : 'The same picture as the one on record.'); process.exit(bad ? 1 : 0); } }

if (word === 'check') { let bad = 0; const step = (name, ok) => { console.log(ok ? `== ${name}: passed\n` : `== ${name}: FAILED\n`); if (!ok) bad++; };
  if (!ledgerDir(Y)) console.log(`Note: no private record for ${Y} is at hand, so names and turned-down work cannot be looked for. Only the fields are checked.\n`);
  step('privacy', run(process.execPath, 'build/check-privacy.mjs', String(Y), '--all'));
  if (has('check-labels.py')) { node(D + 'draw.mjs', String(Y), INFO.labels || FIRST); step('labels', run('python3', D + 'check-labels.py', String(Y))); }
  const awake = process.platform === 'darwin' && fs.existsSync('/usr/bin/caffeinate') ? ['/usr/bin/caffeinate', '-i'] : [];   // a sleeping Mac stalls the browser
  if (has('check-page.mjs')) step('page', run(...awake, process.execPath, D + 'check-page.mjs', String(Y)));
  process.exit(bad ? 1 : 0); }
