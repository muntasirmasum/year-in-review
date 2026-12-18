// Builds the interactive page from the drawing, the public data file and details.json.
// node designs/ring/page.mjs <year>   ->  out/<year>/page/index.html   (one file; the only outside request is the typeface)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process'; import { year, yearDir, outDir, daysIn, json } from '../../build/where.mjs';
const DIR = path.dirname(fileURLToPath(import.meta.url)) + path.sep, read = f => fs.readFileSync(DIR + f, 'utf8');
const YEAR = year(), DAYS = daysIn(YEAR), IN = yearDir(YEAR), OUT = outDir(YEAR), JAN1 = Date.parse(YEAR + '-01-01');
execFileSync(process.execPath, [DIR + 'draw.mjs', String(YEAR), 'night', 'web'], { stdio: 'inherit' });
const svg = fs.readFileSync(OUT + 'night-web.svg', 'utf8'), M = json(OUT + 'night-marks.json'), Y = json(IN + 'data.json'), D = json(IN + 'details.json'), L = json(IN + 'layout.json'), ST = json(IN + 'stories.json'), PR = json(IN + 'profile.json');
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const date = (iso, o = { month: 'long', day: 'numeric', year: 'numeric' }) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { ...o, timeZone: 'UTC' });
const monthOf = iso => date(iso, { month: 'long', year: 'numeric' }), span = (a, b) => `${date(a, { month: 'long', day: 'numeric' })} to ${date(b)}`, plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// ---- one record for every item: what the card says, and where it points
const items = {}, KIND = { grant: 'Grant', fellowship: 'Fellowship', software: 'Software', essay: 'Essay', talk: 'Talk', conference: 'Conference' };
for (const p of Y.published) items[p.id] = { kind: 'paper', title: D[p.id]?.title || p.title, short: p.title, meta: [p.journal, `Published online ${date(p.online)}`], link: ['Read the paper', 'https://doi.org/' + p.doi], day: (Date.parse(p.online) - JAN1) / 864e5 };
for (const n of [...Y.funded.map(f => ({ kind: 'grant', label: f.name, when: `${date(`${YEAR}-${String(f.month).padStart(2, '0')}-15`, { month: 'long' })} ${YEAR}` })), ...Y.named.map(n => ({ ...n, when: n.monthOnly ? monthOf(n.date) : date(n.date) }))]) {
  const m = M.sprouts[n.label]; if (!m) continue; const id = slug(n.label), d = D[id] || {};
  items[id] = { kind: n.kind, title: d.title || n.label, meta: [...(d.about ? [d.about] : []), (n.kind === 'software' && !d.when ? 'Released ' : n.kind === 'essay' ? 'Published ' : '') + (d.when || n.when)], link: d.link || null, day: m.day }; }
for (const c of Y.courses) items[slug(c.label)] = { kind: 'course', title: L.courses[c.label][3], meta: ['Taught ' + span(c.from, c.to)], link: null, day: (Date.parse(c.from) - JAN1) / 864e5 };
for (const id of Object.keys(D)) if (!items[id]) throw new Error('details without an item: ' + id);
// the people: one record for the whole group, and only the two totals
const crowd = M.people ? { student: Y.people.students, colleague: Y.people.colleagues } : {};
if (M.people) items.collaborators = { kind: 'people', title: `${crowd.student + crowd.colleague} people`, meta: [`${plural(crowd.student, 'student')} and ${plural(crowd.colleague, 'colleague')}`, `People who shared a ${YEAR} paper, poster, or grant proposal`], link: null, day: DAYS };
if (M.people && (M.people.stars.filter(s => !s[2]).length !== crowd.student || M.people.stars.length !== crowd.student + crowd.colleague)) throw new Error('the stars do not match the public file');
const worked = Object.keys(M.days).map(Number).sort((a, b) => a - b), dayName = d => date(new Date(JAN1 + d * 864e5).toISOString().slice(0, 10));
const days = worked.map(d => [d, Y.daily[d], dayName(d)]);

// ---- the drawing, in two layers: the ring's own strands, and everything that can light up
const head = svg.slice(0, svg.indexOf('>') + 1), defs = [...svg.matchAll(/<defs>.*?<\/defs>/gs)].map(m => m[0]).join('');
const a = svg.indexOf('<g id="strands">'), b = svg.indexOf('</g>', a) + 4, strands = svg.slice(a, b);
let rest = (svg.slice(0, a) + svg.slice(b)).replace(head, '').replace(/<\/svg>\s*$/, '').replace(/<defs>.*?<\/defs>/gs, '').replace(/<rect width="2400" height="3200"[^>]*>/, '').replace(/<a href/g, '<a tabindex="-1" target="_blank" rel="noopener" href');
const layer = (cls, body) => `<svg class="${cls}" viewBox="0 0 2400 3200" aria-hidden="true" focusable="false">${body}</svg>`;

// ---- the order of the year, for the keyboard and for the list
const inOrder = Object.entries(items).sort((x, y) => x[1].day - y[1].day || x[0].localeCompare(y[0]));
const name = { paper: 'Paper', course: 'Course', people: 'Collaborators', ...KIND }, spoken = i => [name[i.kind], i.title, ...i.meta].join('. ') + '.' + (i.link ? ' Press Enter to go to its link.' : '') + (i.kind === 'paper' ? ' Arrow keys move through the years it cites.' : '');
const band = M.people ? M.people.sky.slice(0, -1) : [], wide = !M.people ? null : [Math.max(...Object.keys(crowd).map(k => M.key[k][0] + M.key[k][2])) + 16, Math.min(...band.map(b => b[1])) - 22, Math.max(...band.map(b => b[2])) + 22, Math.max(...band.map(b => b[3])) + 22];   // the stars beside the note, for the keyboard's outline
const spot = id => { const i = items[id], z = 2400, h = 3200; if (i.kind === 'people') { const [x, y] = M.people.stars[0]; return [x, y, 20]; } if (i.kind === 'paper') { const [x, y] = L.plants[id].head; return [x, y, 168]; } if (i.kind === 'course') { const p = M.courses[id], c = Object.entries(L.courses).find(([k]) => slug(k) === id)[1], all = p[Math.min(p.length - 1, Math.max(0, Math.round((c[1] - i.day) / 2)))]; return [...all, 80]; }
  const s = Object.entries(M.sprouts).find(([k]) => slug(k) === id)[1]; return [s.at[0] + Math.cos(s.toward) * 27, s.at[1] + Math.sin(s.toward) * 27, 46]; };
const KEYS = { paper: [130, 2880, 380, 245], course: [975, 2900, 300, 200], day: [1306, 2880, 300, 220], ...M.key }, KEYSAY = { paper: 'papers', course: 'courses', day: 'days with GitHub contributions', software: 'software', grant: 'grants', fellowship: 'fellowships', essay: 'essays', talk: 'talks and posters', colleague: 'colleagues', student: 'students' };
const where = Object.fromEntries(Object.keys(items).map(id => [id, spot(id).map(v => Math.round(v * 10) / 10)]));
const pc = (v, of) => (v / of * 100).toFixed(3) + '%';
const hits = inOrder.map(([id, i]) => { const [x, y, r] = where[id], [l, t, w, h] = i.kind === 'people' ? [wide[0], wide[1], wide[2] - wide[0], wide[3] - wide[1]] : [x - r, y - r, 2 * r, 2 * r]; return `<button type="button"${i.kind === 'people' ? ' class="wide"' : ''} data-for="${id}" style="left:${pc(l, 2400)};top:${pc(t, 3200)};width:${pc(w, 2400)};height:${pc(h, 3200)}" aria-label="${esc(spoken(i))}"></button>`; }).join('\n')
  + `\n<div id="daykey" role="slider" tabindex="0" aria-label="GitHub contributions by day" aria-valuemin="1" aria-valuemax="${days.length}" aria-valuenow="1" aria-valuetext="${days[0][2]}, ${plural(days[0][1], 'contribution')}" style="left:${pc(L.ring.cx - 640, 2400)};top:${pc(L.ring.cy - 640, 3200)};width:${pc(1280, 2400)};height:${pc(1280, 3200)}"></div>\n`
  + Object.entries(KEYS).map(([k, [x, y, w, h]]) => `<button type="button" class="key" data-kind="${k}" style="left:${pc(x, 2400)};top:${pc(y, 3200)};width:${pc(w, 2400)};height:${pc(h, 3200)}" aria-label="Legend: light up all ${KEYSAY[k]}"></button>`).join('\n');

// ---- the same content as a list
const entry = ([id, i]) => `<li>${i.link ? `<a href="${esc(i.link[1])}" target="_blank" rel="noopener">${esc(i.title)}</a>` : `<b>${esc(i.title)}</b>`}${i.meta.map(m => `<span>${esc(m)}</span>`).join('')}${i.kind === 'paper' ? `<details><summary>Works cited, by year</summary><p>${M.dots[id].slice().sort((p, q) => p[0] - q[0]).map(([y, n]) => `${y} (${n})`).join(', ')}</p></details>` : ''}</li>`;
const group = (h, kinds, extra = '') => inOrder.some(([, i]) => kinds.includes(i.kind)) ? `<section><h3>${h}</h3>${extra}<ul>${inOrder.filter(([, i]) => kinds.includes(i.kind)).map(entry).join('')}</ul></section>` : '';   // a kind with nothing in it this year is left out
const flat = s => s.replace(/\|/g, ' ');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const byMonth = MONTHS.map((m, k) => [m, days.filter(d => new Date(JAN1 + d[0] * 864e5).getUTCMonth() === k)]).filter(r => r[1].length);
const list = `<h2>The same year as a list</h2><p class="lead">${esc(flat(ST.center.text))}</p><div class="cols">
${group('Papers', ['paper'])}${group('Essays', ['essay'], ST.newsletter ? `<p>${esc(flat(ST.newsletter.text))}</p>` : '')}${group('Software', ['software'])}${group('Grants and fellowships', ['grant', 'fellowship'])}${group('Teaching', ['course'])}${group('Talks and posters', ['talk', 'conference'])}${group('Collaborators', ['people'])}
</div><details class="code"><summary>GitHub contributions, day by day</summary><table><thead><tr><th scope="col">Month</th><th scope="col">Day and number of contributions</th></tr></thead><tbody>${byMonth.map(([m, r]) => `<tr><th scope="row">${m}</th><td>${r.map(d => `<span>${new Date(JAN1 + d[0] * 864e5).getUTCDate()} <i>(${d[1]})</i></span>`).join(' ')}</td></tr>`).join('')}</tbody></table></details>
<nav aria-label="Elsewhere">${[...svg.matchAll(/<a href="([^"]+)"><text[^>]*>([^<]+)/g)].map(m => `<a href="${m[1]}">${m[2]}</a>`).join('')}</nav>`;

const data = { items, where, days, marks: { days: M.days, dots: M.dots, stems: M.stems, courses: M.courses, key: KEYS, ...(M.people ? { people: { stars: M.people.stars, sky: M.people.sky, count: crowd } } : {}), sprouts: Object.fromEntries(Object.entries(M.sprouts).map(([k, v]) => [slug(k), v.kind])) }, name, ring: L.ring };
const fill = t => t.replaceAll('{{year}}', YEAR).replaceAll('{{days}}', DAYS).replaceAll('{{half}}', DAYS / 2).replaceAll('{{name}}', esc(PR.name)).replaceAll('{{plain}}', esc(PR.plain || PR.name));   // the few places where the page's own text names the year or its author
const html = fill(read('page.html')).replace('/*CSS*/', () => read('page.css')).replace('<!--RING-->', () => layer('ring', defs + '<g stroke-linecap="round" stroke-linejoin="round" fill="none">' + strands + '</g>')).replace('<!--REST-->', () => layer('rest', rest)).replace('<!--HITS-->', () => hits).replace('<!--LIST-->', () => list).replace('/*DATA*/', () => JSON.stringify(data).replace(/</g, '\\u003c')).replace('/*JS*/', () => fill(read('page.js')));
fs.mkdirSync(OUT + 'page', { recursive: true }); fs.writeFileSync(OUT + 'page/index.html', html);
console.log('page', (html.length / 1e6).toFixed(2), 'MB,', Object.keys(items).length, 'items,', days.length, 'days');
