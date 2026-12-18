// Draws one year as one SVG. No libraries. Same seed, same drawing.
// node designs/ring/draw.mjs <year> [theme] [web]   ->  out/<year>/<theme>.svg
import fs from 'node:fs'; import { year, yearDir, outDir, daysIn, json } from '../../build/where.mjs';
const YEAR = year(), DAYS = daysIn(YEAR), IN = yearDir(YEAR), OUT = outDir(YEAR);
const Y = json(IN + 'data.json');       // what happened: the only data the drawing uses
const L = json(IN + 'layout.json');     // where each thing goes on the sheet, placed by hand
const ST = json(IN + 'stories.json');   // the words; '|' marks a line break on the poster
const PR = json(IN + 'profile.json');   // whose year it is: name, title lines, links
// swipe: the highlighter behind the starting note, and the words on it
// done: how finished work is marked. disc = solid shape behind the symbol, mark = the symbol's own color, warm = strands that become a paper
// shades: the ring's strands in several tones. kinds: a color of its own for each kind of work. blend: the ring runs through these colors from left to right, in three strengths. glow: light around finished work
const THEMES = {
  purples: { paper: '#f4f2f6', field: null, ink: '#46166b', soft: '#46166b', plant: '#46166b', text: '#3a1159', quiet: '#5f3a80', fill: '#ffc91f', accent: '#46166b', done: { disc: '#ffc91f', mark: '#46166b', warm: '#ffc91f', word: 'Gold' }, swipe: ['#ffc91f', '#3a1159'], shades: ['#240639', '#46166b', '#7438ad', '#b184dc'] },
  kinds: { paper: '#f4f2f6', field: null, ink: '#262262', soft: '#262262', plant: '#262262', text: '#1d1a4b', quiet: '#4a4780', fill: '#ffbe1a', accent: '#262262', done: { disc: '#ffbe1a', mark: '#1d1a4b', warm: '#ffbe1a', word: 'Gold' }, swipe: ['#ffbe1a', '#1d1a4b'], shades: ['#1d1a4b', '#3b3784', '#8481bd'], kinds: { software: '#2cc4a8', grant: '#f7705a', fellowship: '#f7705a', essay: '#5a86f0' } },
  night: { paper: '#0b1036', field: null, ink: '#ffffff', soft: '#8fa3e6', plant: '#ffe08a', text: '#ffffff', quiet: '#c9d3f5', fill: null, accent: '#c9d3f5', done: { disc: '#ffe08a', mark: '#0b1036', warm: '#ffe08a', word: 'Pale gold' }, swipe: ['#ffe08a', '#0b1036'], blend: [['#6a3fd0', '#3169d2', '#1fa596'], ['#9468fa', '#5796fb', '#42dccb'], ['#cbb4ff', '#abcdff', '#b4f5ea']], glow: '#ffe08a' },
  cyanotype: { paper: '#f6f8f9', field: '#0d3f78', ink: '#ffffff', soft: '#8fbbe2', plant: '#ffffff', text: '#ffffff', quiet: '#cfe2f2', fill: null, accent: '#ffffff', done: { disc: '#ffffff', mark: '#0d3f78', warm: '#ffffff', word: 'Solid white' }, swipe: ['#ffffff', '#0d3f78'], ringInk: .25 },
  twoink: { paper: '#f4f2f6', field: null, ink: '#46166b', soft: '#46166b', plant: '#46166b', text: '#3a1159', quiet: '#5f3a80', fill: '#ffc91f', accent: '#46166b', done: { disc: '#ffc91f', mark: '#46166b', warm: '#ffc91f', word: 'Gold' }, swipe: ['#ffc91f', '#3a1159'], ringInk: .5 },
  pink: { paper: '#ffffff', field: null, ink: '#15171d', soft: '#15171d', plant: '#e3007b', text: '#15171d', quiet: '#4c505c', fill: null, accent: '#15171d', done: { disc: null, mark: '#e3007b', warm: '#e3007b', word: 'Pink' }, swipe: ['#ffb8dc', '#15171d'], ringInk: .5 },
};
const WEB = process.argv[4] === 'web';   // the same drawing, with each item labeled for the interactive page, and a list of where everything is
const tag = (s, at) => WEB ? `<g ${Object.entries(at).map(([k, v]) => `${k}="${v}"`).join(' ')}>${s}</g>` : s;
const MARKS = { days: {}, dots: {}, stems: {}, sprouts: {}, courses: {}, key: {} };
const name = process.argv[3] || 'night', C = THEMES[name], W = 2400, H = 3200;   // 18 x 24 in
if (!C) { console.error('No such colors: ' + name + '. Choose from ' + Object.keys(THEMES).join(', ') + '.'); process.exit(1); }

// ---- chance, always the same
let s = 1220;
const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const jit = a => (rnd() - .5) * 2 * a, range = n => Array.from({ length: n }, (_, i) => i);
const ease = t => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const noise1 = () => { const T = range(1024).map(() => jit(1)); return x => { const i = Math.floor(x), f = ease(x - i); return lerp(T[i & 1023], T[(i + 1) & 1023], f); }; };
const noise2 = () => { const T = range(4096).map(() => jit(1)); const at = (i, k) => T[((i & 63) + (k & 63) * 64)]; return (x, y) => { const i = Math.floor(x), k = Math.floor(y), f = ease(x - i), g = ease(y - k); return lerp(lerp(at(i, k), at(i + 1, k), f), lerp(at(i, k + 1), at(i + 1, k + 1), f), g); }; };

// ---- the year as a circle: winter at the foot, midsummer at the top
const many = C.shades || C.blend;
const tone = v => C.blend ? `url(#blend${v < .45 ? 0 : v < .82 ? 1 : 2})` : C.shades ? C.shades[Math.floor(v * C.shades.length)] : v < C.ringInk ? C.ink : C.soft;   // v from 0 to 1
const { cx, cy, r: R } = L.ring, NOW = Y.daily.length, TAU = Math.PI * 2;
const day = iso => (Date.parse(iso) - Date.parse(YEAR + '-01-01')) / 864e5;
const ang = d => (d - DAYS / 2) / DAYS * TAU * .978;   // a small gap is left at the foot, between December and January
const P = (d, r) => { const a = ang(d); return [cx + r * Math.sin(a), cy - r * Math.cos(a)]; };
const MS = range(13).map(m => (Date.UTC(YEAR, m, 1) - Date.UTC(YEAR, 0, 1)) / 864e5);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const LEVEL = [0, .34, 1.2];   // calm, rippled, wild: far enough apart to tell at a glance
const MONTH = DAYS === 365 ? 30.42 : 30.5;   // a twelfth of the year, in days
const rough = d => { const x = clamp((d - 15) / MONTH, 0, 10.999), i = Math.floor(x); return lerp(LEVEL[Y.texture[i]], LEVEL[Y.texture[i + 1]], ease(x - i)); };

// ---- marks
const f1 = v => Math.round(v * 10) / 10;
const pt = p => f1(p[0]) + ' ' + f1(p[1]);
const curve = p => { let d = 'M' + pt(p[0]); for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c; d += 'C' + pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6]) + ' ' + pt([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6]) + ' ' + pt(c); } return d; };
const out = []; const put = x => out.push(x);
const line = (p, w, o = 1, c = C.ink) => `<path d="${curve(p)}" fill="none" stroke="${c}" stroke-width="${f1(w * 10) / 10}"${o < 1 ? ` opacity="${f1(o * 10) / 10}"` : ''}/>`;
const dot = (x, y, r, c, o = 1) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
// A pen stroke whose width breathes: a closed outline, not a line of one weight.
const pen = (p, w, grain, c = C.ink, o = 1) => { const n = noise1(), m = noise1(), A = [], B = [];
  p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = i / (p.length - 1), e = Math.min(1, 14 * t, 14 * (1 - t));
    const u = w(t) * e / 2; A.push([q[0] - dy / l * (u + n(i * .9) * grain * e), q[1] + dx / l * (u + n(i * .9) * grain * e)]); B.push([q[0] + dy / l * (u + m(i * .9) * grain * e), q[1] - dx / l * (u + m(i * .9) * grain * e)]); });
  return `<path d="${curve([...A, ...B.reverse()])}Z" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`; };
const esc = t => t.replace(/&/g, '&amp;');
const text = (x, y, t, size, { a = 'start', w = 500, c = C.text, i = false, track = 0 } = {}) => `<text x="${f1(x)}" y="${f1(y)}" font-size="${size}" font-weight="${w}"${i ? ' font-style="italic"' : ''} text-anchor="${a}" fill="${c}"${track ? ` letter-spacing="${track}"` : ''}>${esc(t)}</text>`;
const block = (x, y, s, size, lead, o) => s.split('|').map((t, k) => text(x, y + k * lead, t, size, o)).join('');
const SMALL = 31, STORY = 35, LEAD = 46, HEAD = 56, PAPER = 41, KEY = 24.5, NOTE = 27;
let pid = 0;
const arcText = (d, r, t, size, o = {}) => { const a = ang(d), flip = Math.abs(a) > Math.PI / 2, q = t.length * size * .34 / r + .05, rr = flip ? r + size * .66 : r, e = k => [cx + rr * Math.sin(a + k * q), cy - rr * Math.cos(a + k * q)], id = 'p' + pid++;
  return `<path id="${id}" d="M${pt(e(flip ? 1 : -1))}A${f1(rr)} ${f1(rr)} 0 0 ${flip ? 0 : 1} ${pt(e(flip ? -1 : 1))}" fill="none"/><text font-size="${size}" font-weight="${o.w || 500}" fill="${o.c || C.text}" text-anchor="middle"><textPath href="#${id}" startOffset="50%">${esc(t)}</textPath></text>`; };

// ---- ground
put(`<rect width="${W}" height="${H}" fill="${C.paper}"/>`);
if (C.blend) put(`<defs>${C.blend.map((run, k) => `<linearGradient id="blend${k}" gradientUnits="userSpaceOnUse" x1="${L.ring.cx - L.ring.r}" y1="0" x2="${L.ring.cx + L.ring.r}" y2="0">${run.map((c, i) => `<stop offset="${i / (run.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`).join('')}</defs>`);
if (C.glow) put(`<defs><radialGradient id="glow"><stop offset=".3" stop-color="${C.glow}" stop-opacity=".5"/><stop offset=".6" stop-color="${C.glow}" stop-opacity=".14"/><stop offset="1" stop-color="${C.glow}" stop-opacity="0"/></radialGradient></defs>`);
if (C.field) { // a sheet coated by hand: wet edges at the sides, bristle marks where each brush stroke starts and stops
  put(`<defs><radialGradient id="wash" gradientUnits="userSpaceOnUse" cx="1150" cy="1650" r="2150"><stop offset="0" stop-color="#114b8b"/><stop offset=".6" stop-color="${C.field}"/><stop offset="1" stop-color="#0a3163"/></radialGradient></defs>`);
  const n = noise1(), x0 = 32, x1 = W - 32, y0 = 62, y1 = H - 46, strokes = [];
  for (let x = x0; x < x1;) { const w = 150 + rnd() * 190; strokes.push([x, Math.min(x1, x + w), jit(17), jit(17)]); x += w; }
  const end = (x, k) => { const q = strokes.find(v => x <= v[1]) || strokes.at(-1), e = Math.min(1, (x - q[0]) / 26, (q[1] - x) / 26); return q[k] + (1 - Math.max(0, e)) * 9; }, e = [];
  for (let y = y0 + 30; y <= y1 - 30; y += 22) e.push([x1 + n(y * .006) * 13 + n(y * .05 + 60) * 3, y]);
  for (let x = x1; x >= x0; x -= 6) e.push([x, y1 - end(x, 3) + jit(4.5)]);
  for (let y = y1 - 30; y >= y0 + 30; y -= 22) e.push([x0 + n(y * .006 + 400) * 13 + n(y * .05 + 260) * 3, y]);
  for (let x = x0; x <= x1; x += 6) e.push([x, y0 + end(x, 2) + jit(4.5)]);
  put(`<path d="M${e.map(pt).join('L')}Z" fill="url(#wash)"/>`);
  for (let i = 0; i < 300; i++) { const x = lerp(x0 + 8, x1 - 8, rnd()), top = rnd() < .5, l = 8 + rnd() ** 3 * 44, w = 1.2 + rnd() * 2.6, y = top ? y0 + end(x, 2) : y1 - end(x, 3); put(`<rect x="${f1(x)}" y="${f1(top ? y - l : y - 6)}" width="${f1(w)}" height="${f1(l + 6)}" fill="${C.field}" opacity="${f1(.35 + rnd() * .6)}"/>`); }
  for (let i = 0; i < 230; i++) { const x = lerp(x0 + 8, x1 - 8, rnd()), top = rnd() < .5, l = 12 + rnd() ** 2 * (top ? 110 : 26), y = top ? y0 + end(x, 2) - 4 : y1 - end(x, 3) + 4 - l; put(`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(.8 + rnd() * 1.8)}" height="${f1(l)}" fill="${C.paper}" opacity="${f1(.1 + rnd() * .35)}"/>`); }
  for (const [, b] of strokes.slice(0, -1)) put(`<rect x="${f1(b - 5)}" y="${y0 + 34}" width="9" height="${y1 - y0 - 68}" fill="#072a57" opacity=".16"/>`);
}
s = 1220; // the ground never changes the drawing

// ---- coding: one mark for each contribution, hanging inward from its day like a root
const rootTop = R - 164; const roots = [], seeds = [];
Y.daily.forEach((n, d) => { if (!n) return;
  const arms = n > 60 ? 3 : n > 26 ? 2 : 1, per = Math.ceil(n / arms); let left = n;
  for (let k = 0; k < arms; k++) { const m = Math.min(per, left); left -= m; const w = noise1(), side = k - (arms - 1) / 2, lean = jit(.5), p = [P(d + .5, rootTop + 26), P(d + .5, rootTop + 10)];
    let a = ang(d + .5), r = rootTop;
    for (let i = 0; i < m; i++) { r -= 12.2 + jit(1.5); a += (w(i * .21) * 5.2 + lean * 2 + side * 9 * Math.exp(-i / 7)) / Math.max(r, 170); p.push([cx + r * Math.sin(a), cy - r * Math.cos(a)]); }
    roots.push(tag(pen(p, u => 2.6 * (1 - u) + .5, .25, C.soft, .75), { class: 'x', 'data-id': 'day-' + d, 'data-day': d }));
    seeds.push(tag(p.slice(2).map((q, i) => dot(q[0], q[1], lerp(4.9, 2.7, i / Math.max(m, 22)) + jit(.7), C.ink)).join(''), { class: 'x', 'data-id': 'day-' + d, 'data-day': d })); (MARKS.days[d] ||= []).push(...p.slice(2).map(q => q.map(f1))); } });

// ---- ring strands
const field = noise2(), slow = noise2(), HALF = 64;
const hold = v => Math.abs(v) < 78 ? v : Math.sign(v) * (78 + (Math.abs(v) - 78) * .4);   // the wildest loops stay off the words on either side
const strandR = (d, u, own, ro) => { const k = rough(d); return R + hold(u * HALF * (1 + .16 * slow(d * .02, 3)) + slow(d * .035, u * 1.6 + 9) * 9 + field(d * .11, u * 5 + 20) * (1.6 + 14 * k) + own(d * .42) * (.6 + 17 * k) + own(d * 1.1 + 300) * (.2 + 13 * k * k) * ro); };
const ring = [], N = 190;
for (let i = 0; i < N; i++) { const u = (i / (N - 1) * 2 - 1) + jit(.03), own = noise1(), ro = rnd() ** 2 * 1.6, a = rnd() ** 2.4 * 15, b = NOW - rnd() ** 2.2 * 11 + (rnd() < .2 ? 3 : 0), p = [];
  for (let d = a; d <= b; d += rough(d) > .2 ? .8 : 1.6) p.push(P(d, strandR(d, u, own, ro)));
  if (p.length < 2) continue;   // early in a year, a strand may not have begun
  const heavy = rnd() < .07; ring.push(line(p, heavy ? 2.6 + rnd() : .6 + rnd() * .9, heavy ? .95 : .6 + rnd() * .4, tone(rnd()))); }

// ---- courses: four heavy strokes, each broken once for its name
const courses = [];
for (const c of Y.courses) { const [off, gap, lift, called] = L.courses[c.label], own = noise1(), a = day(c.from), b = Math.min(day(c.to), NOW), hole = (called.length * 28 * .27 + 20) / (R + off) / (TAU * .978) * DAYS;
  const seg = (x, y) => { const p = []; for (let d = x; d <= y; d += .7) p.push(P(d, R + off + own(d * .3) * (3 + 7 * rough(d)) + own(d * .9 + 99) * 5 * rough(d))); return pen(p, t => 9.5 + 3 * own(t * 9 + 50), 1.7); };
  courses.push(tag(seg(a, gap - hole) + seg(gap + hole, b) + arcText(gap, R + off - 11 + lift, called, 28, { w: 600 }), { class: 'x', 'data-id': c.label.replace(' ', '-').toLowerCase(), 'data-day': f1(a) })); MARKS.courses[c.label.replace(' ', '-').toLowerCase()] = range(Math.ceil((b - a) / 2) + 1).map(k => P(Math.min(b, a + k * 2), R + off).map(f1)); }

// ---- papers: strands leave the ring, gather into a stem, and open into one filament per work cited
const unit = v => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l]; };
const reach = age => 46 + 18.4 * Math.sqrt(Math.max(0, age)), size = n => 8.2 * Math.sqrt(n);     // older sits farther out, more works make a bigger dot
const bloom = (x, y, n) => C.fill ? dot(x + 2.5, y + 2.5, size(n), C.fill) + `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(size(n))}" fill="none" stroke="${C.plant}" stroke-width="2.3"/>` : dot(x, y, size(n), C.plant);
const halo = (x, y, r) => C.glow ? `<circle class="glow" cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="url(#glow)"/>` : '';
const papers = Y.published.map(p => { const g = L.plants[p.id], on = day(p.online), up = unit(g.grow), lv = unit(g.leave), start = P(on, R + 8), [hx, hy] = g.head, back = [], front = [], tips = [], warm = [];
  const years = [...new Set(p.refs.map(r => r[0]))].sort().map(y => [y, p.refs.filter(r => r[0] === y).length]), Nf = years.length;
  const c1 = [start[0] + lv[0] * g.pull[0], start[1] + lv[1] * g.pull[0]], c2 = [hx - up[0] * g.pull[1], hy - up[1] * g.pull[1]];
  const bz = t => { const q = 1 - t, k = [q ** 3, 3 * q * q * t, 3 * q * t * t, t ** 3]; return [0, 1].map(i => k[0] * start[i] + k[1] * c1[i] + k[2] * c2[i] + k[3] * g.head[i]); };
  const order = range(Nf).sort(() => rnd() - .5), turnOf = k => Math.atan2(up[1], up[0]) + ((Nf > 1 ? k / (Nf - 1) : .5) - .5) * g.fan * Math.PI / 180;
  const tipOf = (i, k) => { const l = reach(YEAR - years[i][0]), a = turnOf(k); return [hx + Math.cos(a) * l, hy + Math.sin(a) * l, size(years[i][1])]; };
  const crowd = o => { const q = o.map((k, i) => tipOf(i, k)); let c = 0; q.forEach((u, i) => q.slice(i + 1).forEach(v => { c += Math.max(0, u[2] + v[2] + 7 - Math.hypot(u[0] - v[0], u[1] - v[1])); })); return c; };
  let place = null, least = Infinity; for (let k = 0; k < 4000; k++) { const o = range(Nf); for (let i = Nf - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } const c = crowd(o); if (c < least) { least = c; place = o; } }   // of 4,000 orders around the head, the one with the least overlap
  years.forEach(([yr, n], i) => { const own = noise1(), lane = (Nf > 1 ? order[i] / (Nf - 1) : .5) * 2 - 1, from = on - 6 - rnd() * 16, path = [];
    for (let d = from; d < on - 3; d += 1.5) { const t = (d - from) / (on - 3 - from); path.push(P(d, R + lane * 54 * (1 - .25 * t) + own(d * .3) * 6 + t * 8)); }
    const leaves = path.length;
    for (let k = 1; k <= 15; k++) { const t = k / 15, q = bz(t), z = bz(Math.min(1, t + .01)), y = bz(t - .01), dx = z[0] - y[0], dy = z[1] - y[1], l = Math.hypot(dx, dy) || 1, w = lane * (lerp(38, 7, ease(Math.min(1, t * 1.3)))) + own(t * 6) * 4 * Math.sin(Math.PI * t); path.push([q[0] + dy / l * w, q[1] - dx / l * w]); }
    const wd = 1.5 + rnd() * .7, turn = leaves + (i % 5 === 2 ? 99 : Math.floor(rnd() * 7));
    warm.push(line(path.slice(0, leaves + 1), wd + 1.2, 1, C.done.warm)); if (turn < 99) back.push(line(path.slice(Math.max(leaves, turn) - 1), wd, 1, C.plant));
    back.unshift(line(path.slice(leaves - 1, Math.min(turn, path.length - 1) + 1), wd + 1.2, 1, C.done.warm));
    const len = reach(YEAR - yr), th = turnOf(place[i]), e = [hx + Math.cos(th) * len, hy + Math.sin(th) * len], bow = jit(.16), c = [hx + Math.cos(th + bow) * len * .5, hy + Math.sin(th + bow) * len * .5], o = path.at(-1);
    const own1 = { class: 'y', 'data-year': yr }; front.push(tag(line([o, c, e], 1.7 + rnd() * .5, 1, C.plant), own1)); back.unshift(tag(halo(e[0], e[1], size(n) * 2.6), own1)); tips.push([n, tag(bloom(e[0], e[1], n), own1)]); (MARKS.dots[p.id] ||= []).push([yr, n, f1(e[0]), f1(e[1]), f1(size(n))]); });
  MARKS.stems[p.id] = [...range(6).map(k => P(on - 18 + k * 3, R)), ...range(16).map(k => bz(k / 15))].map(q => q.map(f1));
  return { p, g, back, front, tips: tips.sort((a, b) => b[0] - a[0]).map(t => t[1]), warm, years }; });

// ---- small growth: a few strands leave the ring and end in a form that says what it is
let INK = C.accent;
const GLYPH = {
  software: (x, y, a, k) => { const p = []; for (let t = 0; t <= 1; t += .03) { const r = 27 * (1 - t) ** .8 + 1.5, b = a + Math.PI / 2 * k - k * t * TAU * 2.15; p.push([x + Math.cos(a) * 27 + Math.cos(b - k * Math.PI) * r * 1, y + Math.sin(a) * 27 + Math.sin(b - k * Math.PI) * r]); } return pen(p, t => 5.4 - 3.2 * t, .5, INK); },
  grant: (x, y, a) => { let o = ''; const tip = [x + Math.cos(a) * 62, y + Math.sin(a) * 62]; for (let i = -4; i <= 4; i++) { const m = [x + Math.cos(a) * 29 - Math.sin(a) * i * 8.4, y + Math.sin(a) * 29 + Math.cos(a) * i * 8.4]; o += `<path d="M${pt([x, y])}Q${pt(m)} ${pt(tip)}" fill="none" stroke="${INK}" stroke-width="${Math.abs(i) === 4 ? 2.6 : 1.5}"/>`; } return o + dot(tip[0], tip[1], 4.6, INK); },
  fellowship: (x, y, a) => { const c = [x + Math.cos(a) * 25, y + Math.sin(a) * 25]; let o = ''; for (const [r, w] of [[25, 2.8], [18.5, 1.2], [12, 1.2]]) o += `<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${r}" fill="none" stroke="${INK}" stroke-width="${w}"/>`; return o + dot(c[0], c[1], 4.6, INK); },
  essay: (x, y, a) => { // a paragraph, ragged on the right and always upright
    const side = Math.cos(a) > .3, x0 = side ? x + 5 : x - 20, y0 = side ? y - 29 : y - 62, len = [38, 43, 35, 44, 40, 42, 21]; let o = '';
    len.forEach((l, i) => { o += `<path d="M${pt([x0, y0 + i * 9.6])}h${l}" stroke="${INK}" stroke-width="3.4"/>`; }); return o; },
  talk: (x, y, a) => { // a speaker and the rows in front
    let o = dot(x, y, 5, INK); [[16, 3, 2.9], [27, 5, 2.7], [38, 7, 2.5]].forEach(([r, n, q]) => { for (let i = 0; i < n; i++) { const b = a + (i / (n - 1) - .5) * 1.75; o += dot(x + Math.cos(b) * r, y + Math.sin(b) * r, q, INK); } }); return o; },
};
GLYPH.conference = GLYPH.talk;
const DISC = { software: 27, grant: 30, fellowship: 25, essay: 0 };
const symbol = (kind, x, y, a, k) => { if (!(kind in DISC)) return GLYPH[kind](x, y, a, k); INK = C.done.mark;
  let o = ''; if (C.done.disc) { const z = DISC[kind], side = Math.cos(a) > .3, c = kind === 'essay' ? [side ? x + 27 : x + 2, side ? y : y - 33] : [x + Math.cos(a) * z, y + Math.sin(a) * z]; o = dot(c[0] + (C.fill ? 3 : 0), c[1] + (C.fill ? 3 : 0), kind === 'essay' ? 43 : 39, C.kinds?.[kind] || C.done.disc); o = halo(c[0], c[1], 82) + o; }
  o += GLYPH[kind](x, y, a, k); INK = C.accent; return o; };
const small = [...Y.funded.map(f => ({ kind: 'grant', label: f.name, d: (MS[f.month - 1] + MS[f.month]) / 2 })), ...Y.named.map(n => ({ ...n, d: day(n.date) }))].filter(n => L.sprouts[n.label]).sort((a, b) => a.d - b.d);
const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const sprouts = small.map((n, i) => { const g = L.sprouts[n.label], quiet = GLYPH[n.kind] === GLYPH.talk, e = g.e, b0 = P(n.d, R + 60), far = Math.hypot(e[0] - b0[0], e[1] - b0[1]), a = ang(n.d) - Math.PI / 2, c = g.c || [b0[0] + Math.cos(a) * far * .55, b0[1] + Math.sin(a) * far * .55], b = Math.atan2(e[1] - c[1], e[0] - c[0]), o = [];
  for (let k = 0; k < 7; k++) { const own = noise1(), ln = (k - 3) / 3, pts = []; for (let q = 6 + rnd() * 7; q > 1.5; q -= 2) pts.push(P(n.d - q, R + ln * 42 + own(q) * 6));
    for (let t = .12; t < .99; t += .16) { const w = ln * 11 * (1 - t) ** 1.1, q = [0, 1].map(z => (1 - t) ** 2 * b0[z] + 2 * (1 - t) * t * c[z] + t * t * e[z]), z = Math.atan2(lerp(c[1] - b0[1], e[1] - c[1], t), lerp(c[0] - b0[0], e[0] - c[0], t)); pts.push([q[0] + Math.sin(z) * w, q[1] - Math.cos(z) * w]); } pts.push(e); o.push(line(pts, (1.1 + rnd() * .8) * (quiet ? .75 : 1), 1, C.kinds?.[n.kind] || C.accent)); }
  o.push(symbol(n.kind, e[0], e[1], b, i % 2 ? 1 : -1));
  g.lines.forEach((t, k) => o.push(text(g.t[0], g.t[1] + k * (quiet ? 32 : 36), t, quiet ? NOTE : SMALL, { a: g.at || 'start', w: quiet ? 400 : 500, c: quiet ? C.quiet : C.text })));
  MARKS.sprouts[n.label] = { kind: n.kind, day: f1(n.d), at: e.map(f1), toward: f1(b * 100) / 100, lines: g.lines.length, t: g.t, a: g.at || 'start' };
  return tag(o.join(''), { class: 'x', 'data-id': slug(n.label), 'data-kind': n.kind, 'data-day': f1(n.d) }); });

// ---- the year, lettered with the same strands. A digit is one stroke, or a list of strokes; two points almost on top of each other make a corner.
const DIGIT = { 2: [[8, 40], [13, 17], [33, 3], [60, 3], [82, 19], [86, 43], [74, 69], [50, 93], [25, 114], [5, 134], [5.2, 134.2], [30, 133], [60, 133], [93, 134]],
  0: [[50, 2], [20, 18], [7, 68], [19, 118], [49, 136], [80, 118], [92, 69], [80, 19], [50, 2], [38, 5]], 6: [[80, 12], [55, 8], [31, 28], [14, 60], [9, 94], [22, 125], [49, 137], [77, 126], [89, 101], [77, 76], [50, 67], [25, 78], [11, 99]],
  1: [[22, 36], [40, 22], [57, 3], [57.2, 3.3], [57, 48], [56, 92], [55, 136]],
  3: [[12, 24], [30, 7], [54, 2], [77, 12], [84, 35], [70, 56], [44, 66], [44.3, 66.2], [72, 74], [89, 96], [83, 121], [60, 135], [33, 135], [9, 120]],
  4: [[[69, 3], [48, 33], [26, 64], [5, 95], [5.2, 95.3], [36, 95], [66, 95], [95, 95]], [[70, 4], [69, 70], [68, 137]]],
  5: [[85, 4], [56, 3], [24, 4], [24.2, 4.3], [20, 32], [16, 60], [16.3, 59.8], [38, 50], [62, 52], [83, 69], [89, 95], [79, 120], [55, 135], [29, 133], [8, 118]],
  7: [[8, 6], [38, 4], [66, 5], [92, 4], [91.8, 4.3], [74, 40], [58, 76], [46, 108], [38, 137]],
  8: [[76, 24], [62, 7], [40, 3], [21, 15], [18, 37], [35, 57], [62, 74], [84, 94], [85, 118], [65, 134], [38, 136], [14, 121], [12, 97], [32, 77], [60, 60], [79, 42], [80, 24], [70, 10]],
  9: [[20, 128], [45, 132], [69, 112], [86, 80], [91, 46], [78, 15], [51, 3], [23, 14], [11, 39], [23, 64], [50, 73], [75, 62], [89, 41]] };
const strokes = n => typeof DIGIT[n][0][0] === 'number' ? [DIGIT[n]] : DIGIT[n];
const title = []; [...String(YEAR)].forEach((n, i) => { for (let k = 0; k < 11; k++) { const own = noise1(), o = (k - 5) * 1.35; let j0 = 0; for (const st of strokes(n)) { const p = st.map(([x, y], j) => [L.title.x + (x + i * 108 + o * .92 + own((j0 + j) * .7) * .9) * L.title.s, L.title.y + (y + o * .42 + own((j0 + j) * .7 + 50) * .9) * L.title.s]); title.push(line(p, k % 5 === 0 ? 2.2 : 1.25, 1, many ? tone((C.blend ? .45 : 0) + (k * 3 % 11) / 11 * (C.blend ? .5 : .74)) : C.ink)); j0 += st.length; } } });
title.push(text(L.name.x, L.name.y, PR.name, 56, { w: 650 }), ...PR.lines.map((t, k) => text(L.name.x, L.name.y + 58 + k * 48, t, 37, { w: 400 })));
PR.links.forEach(([t, href], k) => title.push(`<a href="${href}">${text(L.name.x, L.name.y + 68 + PR.lines.length * 48 + k * 37, t, 30, { w: 400, c: C.quiet })}</a>`));

// ---- how to read it
const key = []; { const Z = 3004, y = Z + 44, say = (x, ls) => ls.forEach((t, k) => key.push(text(x, y + k * 31, t, KEY, { c: C.quiet, w: 400 })));
  [[172, 1, 1], [222, 12, 5], [282, 39, 2]].forEach(([x, age, n]) => { const l = reach(age) * .56; key.push(line([[x, Z], [x + 2, Z - l / 2], [x, Z - l]], 1.9, 1, C.plant), bloom(x, Z - l, n)); }); say(150, ['One dot per year of work', 'cited, farther out if older,', 'bigger if more works']);
  for (let i = 0; i < 9; i++) { const own = noise1(), p = []; for (let x = 0; x <= 210; x += 5) { const k = clamp((x - 70) / 90, 0, 1); p.push([590 + x, Z - 52 + i * 6 + own(x * .03) * 3 + own(x * .16 + 50) * 13 * k]); } key.push(line(p, 1.1 + (i % 4 === 0 ? 1.2 : 0), .9, many ? tone((i * 4 % 9) / 9) : C.ink)); } say(590, ['Rougher in months when', 'some work was turned down']);
  key.push(pen(range(22).map(i => [1000 + i * 9.5, Z - 27 + Math.sin(i * .7) * 2.5]), () => 11, 1.6)); say(1000, ['A course, for the', 'weeks it was taught']);
  for (let i = 0; i < 9; i++) key.push(dot(1332 + Math.sin(i * .8) * 5 + i * 3, Z - 80 + i * 11, 4.8 - i * .22, C.ink)); say(1320, ['One dot per GitHub', 'contribution that day']);
  [['software', ['Software'], 1700], ['grant', ['Grant'], 1832], ['fellowship', ['Fellowship'], 1968], ['essay', ['Essay'], 2104], ['talk', ['Talk or', 'poster'], 2232]].forEach(([k, l, x]) => { key.push(tag(symbol(k, k === 'essay' ? x - 2 : x, k === 'essay' ? Z + 4 : Z, -Math.PI / 2, 1) + l.map((v, n) => text(x, y + n * 31, v, KEY, { a: 'middle', c: C.quiet, w: 400 })).join(''), { class: 'z', 'data-key': k })); MARKS.key[k] = [x - 62, Z - 84, 124, l.length > 1 ? 170 : 138]; }); }

// ---- the stories
const stories = Object.entries(L.stories).map(([id, [x, y, a, z = STORY, lead = LEAD]]) => ST[id].title ? text(x, y, ST[id].title, z / STORY * HEAD, { a, w: 650 }) + block(x, y + lead * 1.2, ST[id].text, z, lead, { a, w: 400 }) : block(x, y, ST[id].text, z, lead, { a, w: 500 }));

// ---- notes in the margin of the drawing, each with a short line to what it explains
const notes = Object.entries(L.notes).map(([id, [x, y, a, p, loud]]) => { const c = loud ? C.text : C.quiet, w = loud ? 4.2 : 1.8, n = loud ? 24 : 13, e = p.at(-1), b = Math.atan2(e[1] - p.at(-2)[1], e[0] - p.at(-2)[0]), barb = k => [e[0] - Math.cos(b + k) * n, e[1] - Math.sin(b + k) * n];
  const arrow = line(p, w, 1, c) + `<path d="M${pt(barb(.55))}L${pt(e)}L${pt(barb(-.55))}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  if (!loud) return block(x, y, ST[id].text, NOTE, 33, { a, w: 400, c }) + arrow;
  const swipes = loud.map((wide, i) => { const l = x - 13 + jit(5), r = x + wide + 13 + jit(7), v = y - 10 + i * 40, tilt = -2.5 + jit(2), own = noise1(), edge = (z, s) => range(9).map(k => [lerp(l, r, k / 8) + s * 4, v + tilt * (k / 4 - 1) + s * -17.5 + own(k * .8 + z) * 1.8]);
    return `<path d="${curve(edge(0, 1))}L${curve(edge(40, -1).reverse()).slice(1)}Z" fill="${C.swipe[0]}"/>`; });   // one pull of the highlighter per line
  return `<g id="swipe">${swipes.join('')}</g>` + block(x, y, ST[id].text, 31.5, 40, { a, w: 650, c: C.swipe[1] }) + arrow; });

// ---- the people this year's work was written with: one star each. Their chance is their own, so nothing else on the sheet moves.
const people = []; if (Y.people && L.people) { const G = L.people, [nx, ny, z, lead] = G.note, big = G.star || 15, n = { student: Y.people.students, colleague: Y.people.colleagues }; let q = 1220;
  const rp = () => { q |= 0; q = q + 0x6D2B79F5 | 0; let t = Math.imul(q ^ q >>> 15, 1 | q); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, sway = a => (rp() - .5) * 2 * a;
  // four points, drawn by hand so that no two are alike: open for a student, solid for a colleague
  const star = (x, y, r, waist) => { const turn = sway(.2), P = [], Q = []; for (let i = 0; i < 4; i++) { const a = turn + i * Math.PI / 2, l = r * (1 + sway(.09)), w = r * waist * (1 + sway(.12)); P.push([x + Math.sin(a) * l, y - Math.cos(a) * l]); Q.push([x + Math.sin(a + Math.PI / 4) * w, y - Math.cos(a + Math.PI / 4) * w]); }
    return 'M' + pt(P[0]) + P.map((_, i) => `Q${pt(Q[i])} ${pt(P[(i + 1) % 4])}`).join('') + 'Z'; };
  const one = (role, x, y, k = 1) => role === 'student' ? `<path d="${star(x, y, big * k, .36)}" fill="none" stroke="${C.ink}" stroke-width="${f1(big * .16 * k)}" stroke-linejoin="round"/>` : `<path d="${star(x, y, big * .96 * k, .22)}" fill="${C.ink}"/>`;
  // spread over the open sky: each new star takes the emptiest of many places tried
  const area = G.sky.map(([a, b, c, d]) => (c - a) * (d - b)), sum = area.reduce((v, w) => v + w, 0), spots = [];
  const any = () => { let t = rp() * sum, k = 0; while (k < area.length - 1 && t > area[k]) t -= area[k++]; const [a, b, c, d] = G.sky[k]; return [a + rp() * (c - a), b + rp() * (d - b)]; };
  for (let i = 0; i < n.student + n.colleague; i++) { let best = null, far = -1; for (let k = 0; k < 400; k++) { const c = any(), d = Math.min(1e9, ...spots.map(v => Math.hypot(v[0] - c[0], v[1] - c[1]))); if (d > far) { far = d; best = c; } } spots.push(best); }
  // students and colleagues are mixed along the trail, from the note to the name: evenly first, then a few neighbors trade places
  const along = ([x, y]) => y > G.turn ? x : G.sky.at(-1)[2] + G.turn - y; spots.sort((v, w) => along(v) - along(w));
  const all = spots.length, phase = rp(), roles = spots.map((_, i) => Math.floor((i + phase) * n.student / all) !== Math.floor((i + 1 + phase) * n.student / all) ? 'student' : 'colleague');
  for (let i = 0; i < 7; i++) { const k = Math.floor(rp() * (all - 1)); [roles[k], roles[k + 1]] = [roles[k + 1], roles[k]]; }
  if (roles.filter(r => r === 'student').length !== n.student) throw new Error('the stars do not match the count of students');
  MARKS.people = { stars: [], sky: G.sky };
  spots.forEach(([x, y], i) => { people.push(tag(one(roles[i], x, y), { class: 'p', 'data-role': roles[i] })); MARKS.people.stars.push([f1(x), f1(y), roles[i] === 'student' ? 0 : 1]); });
  people.push(text(nx, ny, ST.people.title, z / STORY * HEAD, { w: 650 }) + block(nx, ny + lead * 1.2, ST.people.text.replace('{students}', n.student).replace('{colleagues}', n.colleague), z, lead, { w: 400 }));
  for (const [role, [x, y]] of Object.entries(G.key)) { const w = 36 + ST.people.key[role].length * NOTE * .52; people.push(tag(one(role, x + 13, y - 10, .8) + text(x + 34, y, ST.people.key[role], NOTE, { c: C.quiet, w: 400 }), { class: 'z', 'data-key': role })); MARKS.key[role] = [x - 6, y - 34, f1(w + 12), 50]; } }

// ---- assemble, back to front
put(`<g stroke-linecap="round" stroke-linejoin="round">`);
put(`<g id="coding">${roots.join('')}${seeds.join('')}</g><g id="ring">${tag(ring.join(''), { id: 'strands' })}${papers.map(p => tag(p.warm.join(''), { class: 'x', 'data-id': p.p.id, 'data-day': day(p.p.online) })).join('')}</g><g id="courses">${courses.join('')}</g>`);
put(`<g id="months">${MONTHS.map((m, i) => arcText((MS[i] + Math.min(MS[i + 1], DAYS)) / 2, R - 124, m, 30, { c: C.quiet })).join('')}</g>`);
sprouts.forEach(x => put(`<g class="sprout">${x}</g>`));
papers.forEach(({ p, g, back, front, tips }) => { const [x, y] = g.label, a = g.anchor, n = g.lines.length * 45;
  put(`<g id="${p.id}"${WEB ? ` class="x" data-id="${p.id}" data-day="${day(p.online)}"` : ''}>${back.join('')}${front.join('')}${tips.join('')}${g.lines.map((t, k) => text(x, y + k * 45, t, PAPER, { a, w: 650 })).join('')}${g.journal.map((t, k) => text(x, y + n - 5 + k * 34, t, 28, { a, c: C.quiet, w: 400 })).join('')}</g>`); });
put(`<g id="stories">${stories.join('')}</g><g id="notes">${notes.join('')}</g>`);
if (people.length) put(`<g id="people"${WEB ? ` class="x" data-id="collaborators" data-day="${DAYS}"` : ''}>${people.join('')}</g>`);
put(`<g id="title">${title.join('')}</g><g id="key">${key.join('')}</g></g>`);
fs.mkdirSync(OUT, { recursive: true });
if (WEB) fs.writeFileSync(OUT + `${name}-marks.json`, JSON.stringify(MARKS));
const FILE = OUT + `${name}${WEB ? '-web' : ''}.svg`;
fs.writeFileSync(FILE, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="'Shantell Sans', 'Comic Sans MS', cursive">${out.join('\n')}</svg>`);
console.log(name, (fs.statSync(FILE).size / 1e6).toFixed(2) + ' MB', 'dots', papers.map(p => p.tips.length).join(' '), 'for works', papers.map(p => p.years.reduce((a, b) => a + b[1], 0)).join(' '), 'coding marks', seeds.length);
