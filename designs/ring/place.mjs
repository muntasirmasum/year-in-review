// Gives everything in the year's data file a rough first place on the sheet. Places are then tuned by hand in layout.json.
// node designs/ring/place.mjs <year>   (or: node make.mjs place <year>)
// Nothing already placed is moved. To leave something off the poster, delete its place and add its label (for a paper, its id) to "skip".
import fs from 'node:fs'; import path from 'node:path'; import { ROOT, year, yearDir, daysIn, json } from '../../build/where.mjs';
const YEAR = year(), DAYS = daysIn(YEAR), IN = yearDir(YEAR), Y = json(IN + 'data.json'), L = json(IN + 'layout.json');
const { cx, cy, r: R } = L.ring, TAU = Math.PI * 2, NOW = Y.daily.length, r0 = v => Math.round(v), r2 = v => Math.round(v * 100) / 100;
const day = iso => (Date.parse(iso) - Date.parse(YEAR + '-01-01')) / 864e5, ang = d => (d - DAYS / 2) / DAYS * TAU * .978;
const P = (d, r) => { const a = ang(d); return [cx + r * Math.sin(a), cy - r * Math.cos(a)]; };
const away = d => { const a = ang(d); return [Math.sin(a), -Math.cos(a)]; };   // the direction that leaves the ring
// room: clear of the sheet's edge, the title above and the key below. A box is [left, top, right, bottom].
const ROOM = [90, 630, 2310, 2800], taken = [];
const boxOf = (x, y, w, h, at = 'start') => { const l = at === 'start' ? x : at === 'end' ? x - w : x - w / 2; return [l, y - 32, l + w, y - 32 + h]; };
const around = ([x, y], r) => [x - r, y - r, x + r, y + r];
const fits = b => b[0] >= ROOM[0] && b[1] >= ROOM[1] && b[2] <= ROOM[2] && b[3] <= ROOM[3];
const spots = b => [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]], [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]].map(([x, y]) => Math.hypot(x - cx, y - cy));
const onRing = b => spots(b).some(v => v > R - 190 && v < R + 85), meets = (a, b) => a[0] < b[2] + 14 && b[0] < a[2] + 14 && a[1] < b[3] + 14 && b[1] < a[3] + 14;
const cost = (...bs) => bs.reduce((v, b) => v + (fits(b) ? 0 : 1000) + (onRing(b) ? 600 : 0) + taken.filter(t => meets(t, b)).length * 300, 0);
const best = tries => tries.reduce((a, b) => b.cost < a.cost ? b : a);
const wrap = (t, n) => t.split(' ').reduce((ls, w) => { (ls.at(-1) + ' ' + w).trim().length > n && ls.at(-1) ? ls.push(w) : ls[ls.length - 1] = (ls.at(-1) + ' ' + w).trim(); return ls; }, ['']);
const skip = new Set(L.skip || []), added = [];
for (const k of ['plants', 'courses', 'sprouts', 'stories', 'notes']) L[k] ||= {};

// what is already placed keeps its room
for (const g of Object.values(L.plants || {})) taken.push(around(g.head, 200), boxOf(g.label[0], g.label[1], Math.max(...g.lines.map(t => t.length)) * 23, g.lines.length * 45 + g.journal.length * 34, g.anchor));
for (const g of Object.values(L.sprouts || {})) taken.push(around(g.e, 46), boxOf(g.t[0], g.t[1], Math.max(...g.lines.map(t => t.length)) * 17, g.lines.length * 36, g.at));
if (L.people) taken.push(...L.people.sky, boxOf(L.people.note[0], L.people.note[1], 660, 190));

// papers: the head opens well outside the ring, and its title goes beside, below or above it. Where the sheet is too narrow, the head slides around the ring until it fits.
for (const p of Y.published) { if (L.plants[p.id] || skip.has(p.id)) continue; const d = day(p.online), from = P(d, R + 8), lines = wrap(p.title, 16), journal = wrap(p.journal, 24), w = Math.max(...lines.map(t => t.length * 23), ...journal.map(t => t.length * 15)), h = lines.length * 45 + journal.length * 34, tries = [];
  for (const k of [0, 8, -8, 16, -16, 24, -24, 32, -32, 40, -40, 48, -48, 56, -56, 64, -64, 72, -72, 80, -80]) for (const far of [340, 290, 250]) { const head = P(d + k, R + far), bloom = around(head, 200);
    for (const [x, y, anchor] of [[head[0] + 215, head[1] - h / 2 + 40, 'start'], [head[0] - 215, head[1] - h / 2 + 40, 'end'], [head[0] - w / 2, head[1] + 262, 'start'], [head[0] - w / 2, head[1] - 215 - h, 'start']]) tries.push({ k, head, label: [x, y], anchor, cost: cost(boxOf(x, y, w, h, anchor)) + (fits(around(head, 160)) ? 0 : 1000) + taken.filter(t => meets(t, bloom)).length * 300 + Math.abs(k) * 4 + (340 - far) * .4 }); }
  const { k, head, label, anchor } = best(tries), up = away(d + k), l = Math.hypot(head[0] - from[0], head[1] - from[1]), go = [(head[0] - from[0]) / l * .7 + away(d)[0] * .3, (head[1] - from[1]) / l * .7 + away(d)[1] * .3];
  taken.push(around(head, 200), boxOf(label[0], label[1], w, h, anchor));
  L.plants[p.id] = { head: head.map(r0), grow: up.map(r2), leave: go.map(r2), pull: [130, 150], fan: 310, label: label.map(r0), lines, journal, anchor }; added.push('paper   ' + p.id); }

// courses: a stroke outside the ring, one lane farther out for each course it would run into
const lanes = Object.entries(L.courses).map(([k, v]) => { const c = Y.courses.find(c => c.label === k); return c ? [day(c.from), day(c.to), v[0]] : null; }).filter(Boolean);
for (const c of Y.courses) { if (L.courses[c.label] || skip.has(c.label)) continue; const a = day(c.from), b = Math.min(day(c.to), NOW); let off = 90; while (lanes.some(([x, y, o]) => Math.abs(o - off) < 40 && a < y + 6 && x < b + 6)) off += 50;
  lanes.push([a, b, off]); L.courses[c.label] = [off, r0((a + b) / 2), 2, c.label]; added.push('course  ' + c.label); }

// everything else: a short stem straight out from its date, and its words beyond that
const MS = Array.from({ length: 13 }, (_, m) => (Date.UTC(YEAR, m, 1) - Date.UTC(YEAR, 0, 1)) / 864e5);
const small = [...Y.funded.map(f => ({ label: f.name, d: (MS[f.month - 1] + MS[f.month]) / 2 })), ...Y.named.map(n => ({ label: n.label, d: day(n.date) }))].sort((a, b) => a.d - b.d);
small.forEach(n => { if (L.sprouts[n.label] || skip.has(n.label)) return; const lines = wrap(n.label, 18), w = Math.max(...lines.map(t => t.length)) * 17, h = lines.length * 36, tries = [];
  for (const k of [0, 5, -5, 10, -10, 16, -16, 24, -24, 32, -32, 42, -42]) for (const far of [175, 240, 130, 300]) { const e = P(n.d + k, R + far), [ox, oy] = away(n.d + k), at = ox > .35 ? 'start' : ox < -.35 ? 'end' : 'middle';
    const t = [e[0] + ox * 80, e[1] + oy * 80 + (oy < -.35 ? -(lines.length - 1) * 36 : oy > .35 ? 30 : 10)]; tries.push({ e, t, at, cost: cost(boxOf(t[0], t[1], w, h, at), around(e, 46)) + Math.abs(k) * 5 + (far === 175 ? 0 : 12) }); }
  const { e, t, at } = best(tries); taken.push(around(e, 46), boxOf(t[0], t[1], w, h, at));
  L.sprouts[n.label] = { e: e.map(r0), t: t.map(r0), ...(at === 'start' ? {} : { at }), lines }; added.push('item    ' + n.label); });

// the people: the note and the stars start where the template has them
if (Y.people && !L.people) { L.people = json(new URL('./template/layout.json', import.meta.url)).people; added.push('people  the note and its stars'); }

// one array to a line, so the file stays easy to edit by hand
let s = JSON.stringify(L, null, 1), was; do { was = s; s = s.replace(/\[\s*\n\s*([^\[\]{}]*?)\s*\n\s*\]/g, (m, a) => '[' + a.replace(/\s*\n\s*/g, ' ') + ']'); } while (s !== was);
if (added.length) fs.writeFileSync(IN + 'layout.json', s + '\n');
console.log(added.length ? `Placed ${added.length}:\n  ` + added.join('\n  ') + '\nThese are rough. Draw the year, look, then move them in ' + path.relative(process.cwd(), IN + 'layout.json') + '.' : 'Everything already has a place.');
