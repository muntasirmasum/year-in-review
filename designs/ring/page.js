(() => {
const $ = s => document.querySelector(s), root = document.documentElement, stage = $('#stage'), sheet = $('#sheet'), rest = $('svg.rest'), lit = $('svg.lit'), cover = $('#cover'), card = $('#card'), live = $('#live'), slider = $('#daykey');
const { items, where, days, marks, name, ring } = DATA, still = matchMedia('(prefers-reduced-motion: reduce)'), phone = matchMedia('(max-width: 700px)');
const dayAt = new Map(days.map((d, i) => [d[0], i])), years = Object.fromEntries(Object.entries(marks.dots).map(([id, l]) => [id, [...l].sort((a, b) => a[0] - b[0])]));
const all = (q, el = rest) => [...el.querySelectorAll(q)], el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const svg = (t, at, kids = []) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in at) e.setAttribute(k, at[k]); e.append(...kids); return e; };
const KINDS = { paper: 'Papers', course: 'Courses', day: 'GitHub contributions', software: 'Software', grant: 'Grants', fellowship: 'Fellowships', essay: 'Essays', talk: 'Talks and posters', colleague: 'Colleagues', student: 'Students' };
const kindOf = id => items[id].kind === 'conference' ? 'talk' : items[id].kind, ofKind = k => Object.keys(items).filter(id => kindOf(id) === k).sort((a, b) => items[a].day - items[b].day);

// ---- lighting something up: a copy of it stays bright while the drawing behind it dims
const copy = n => { const c = n.cloneNode(true); for (const e of [c, ...c.querySelectorAll('[id]')]) e.removeAttribute('id'); return c; };
const parts = id => all(`.x[data-id="${id}"]`).map(copy);
function glow(s) {
  if (s.type === 'item') return parts(s.id);
  if (s.type === 'day') { const pts = marks.days[days[s.i][0]], a = pts[0], b = pts[pts.length - 1]; return [svg('path', { d: `M${pts.length > 1 ? pts.map(p => p.join(' ')).join('L') : `${a.join(' ')}h.1`}`, fill: 'none', stroke: '#5a72d6', 'stroke-width': 26, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }), ...parts('day-' + days[s.i][0])]; }
  if (s.type === 'year') { const [y, , x, z, r] = years[s.id][s.i]; return [svg('g', { opacity: .3 }, parts(s.id)), ...all(`#${s.id} .y[data-year="${y}"]`).map(copy), svg('circle', { cx: x, cy: z, r: r + 9, fill: 'none', stroke: '#fff', 'stroke-width': 3 })]; }
  if (s.kind in marks.people.count) return all(`.p[data-role="${s.kind}"], .z[data-key="${s.kind}"]`).map(copy);
  return s.kind === 'day' ? all('#coding .x').map(copy) : ofKind(s.kind).flatMap(parts);
}

// ---- the card
const key = s => s && [s.type, s.id, s.kind, s.i].join('/');
function words(s) {
  const out = [], add = (c, t) => t && out.push(el('p', c, t)), title = t => { const e = el('p', 'title', t); e.id = 'card-title'; out.push(e); };
  if (s.type === 'item') { const i = items[s.id]; add('what', name[i.kind]); title(i.title); i.meta.forEach(m => add('more', m)); if (i.kind === 'paper') add('more', 'Each dot is a year of work this paper cites.'); if (i.kind === 'people') add('more', 'Each star is one person.');
    if (i.link) { const a = el('a', 'go', i.link[0]); a.href = i.link[1]; a.target = '_blank'; a.rel = 'noopener'; out.push(a); } }
  else if (s.type === 'year') { const [y, n] = years[s.id][s.i]; add('what', items[s.id].short); title(String(y)); add('more', `${n} cited work${n === 1 ? '' : 's'} from this year`); }
  else if (s.type === 'day') { const [, n, d] = days[s.i]; add('what', 'GitHub'); title(d); add('more', `${n} contribution${n === 1 ? '' : 's'}`); if (finger) { const p = el('p', 'steps'); [['Earlier', -1], ['Later', 1]].forEach(([t, d]) => { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-label', t + ' day'); b.disabled = !days[s.i + d]; b.onclick = e => { e.stopPropagation(); show({ type: 'day', i: s.i + d }, true); }; p.append(b); }); out.push(p); } }
  else { title(KINDS[s.kind]); if (s.kind in marks.people.count) { const n = marks.people.count[s.kind]; add('more', `${n} ${n === 1 ? 'person' : 'people'}, the ${s.kind === 'student' ? 'open' : 'solid'} stars`); } else if (s.kind === 'day') add('more', `Each line of dots is one day. ${matchMedia('(hover: none)').matches ? 'Tap' : 'Point at'} a line for its date.`); else { const u = el('ul'); ofKind(s.kind).forEach(id => u.append(el('li', '', items[id].short || items[id].title))); out.push(u); } }
  const x = el('button', 'close'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3l11 10.5M13.2 2.6L3 13.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'; x.onclick = () => hide(true); out.push(x);
  return out;
}
// the part of the drawing the card must leave uncovered, in drawing units: left, top, right, bottom
function zone(s) {
  if (s.type === 'year') { const [, , x, y, r] = years[s.id][s.i]; return [x - r - 14, y - r - 14, x + r + 14, y + r + 14]; }
  if (s.type === 'day') { const p = marks.days[days[s.i][0]], a = p.map(q => q[0]), b = p.map(q => q[1]); return [Math.min(...a) - 16, Math.min(...b) - 16, Math.max(...a) + 16, Math.max(...b) + 16]; }
  if (s.type === 'kind') { const [x, y, w, h] = marks.key[s.kind]; return [x, y, x + w, y + h]; }
  if (items[s.id].kind === 'people') { const b = marks.people.sky.slice(0, -1); return [Math.min(...b.map(q => q[0])), Math.min(...b.map(q => q[1])), Math.max(...b.map(q => q[2])), Math.max(...b.map(q => q[3]))]; }   // the stars beside the note
  const [x, y, r] = where[s.id]; return [x - r, y - r, x + r, y + r];
}
// everything the card should not hide, in drawing units, with how much each part matters
function keep(s) {
  const z = zone(s), out = [[...z, 3]], sky = marks.people.sky.map(q => [q[0] - 16, q[1] - 16, q[2] + 16, q[3] + 16, 3]); if (s.type === 'kind') out.push(...(s.kind in marks.people.count ? sky : [[110, 2890, 2310, 3125, 3]]));
  if (s.type === 'item' && items[s.id].kind === 'people') out.push(...sky);
  if (s.type === 'day') for (const d in marks.days) for (const [x, y] of marks.days[d]) out.push([x - 10, y - 10, x + 10, y + 10, 2]);   // the neighbors, so the next one can be reached
  if (s.type === 'year') for (const id in marks.dots) { const [x, y, r] = where[id]; out.push([x - r, y - r, x + r, y + r, 3]); }
  if (s.type !== 'item' && s.type !== 'year') return out;
  if (!boxes) measure(); const b = boxes.find(q => q[0] === s.id); if (b) out.push([...b.slice(1), 3]);
  (marks.stems[s.id] || marks.courses[s.id] || []).forEach(([x, y]) => out.push([x - 20, y - 20, x + 20, y + 20, 1])); return out;
}
let cursor = null;
function place(s) {
  const b = sheet.getBoundingClientRect(), k = b.width / 2400, o = stage.getBoundingClientRect(); card.classList.remove('top'); card.style.left = card.style.top = '';
  const h = card.offsetHeight, w = card.offsetWidth, z = zone(s).map(v => v * k), gap = 14; if (phone.matches) { if (b.top + z[3] > innerHeight - h - 16) card.classList.add('top'); return; }
  const parts = keep(s).map(([l, t, r, d, m]) => [b.left + l * k, b.top + t * k, b.left + r * k, b.top + d * k, m]); if (cursor) parts.push([cursor[0] - 16, cursor[1] - 16, cursor[0] + 16, cursor[1] + 20, 9]);
  const big = s.type === 'day' ? [parts[0], [b.left + 640 * k, b.top + 1440 * k, b.left + 1360 * k, b.top + 1960 * k, 3]] : parts.filter(q => q[4] >= 3), mx = b.left + (z[0] + z[2]) / 2, my = b.top + (z[1] + z[3]) / 2, xs = [mx - w / 2], ys = [my - h / 2]; for (const [l, t, r, d] of big) { xs.push(r + gap, l - gap - w, l, r - w); ys.push(d + gap, t - gap - h, t, d - h); }
  let best = 1e12, spot = [8, 8]; for (const x0 of xs) for (const y0 of ys) { const x = Math.max(8, Math.min(innerWidth - 8 - w, x0)), y = Math.max(8, Math.min(innerHeight - 8 - h, y0));
    const cost = parts.reduce((c, [l, t, r, d, m]) => c + m * Math.max(0, Math.min(x + w, r + 6) - Math.max(x, l - 6)) * Math.max(0, Math.min(y + h, d + 6) - Math.max(y, t - 6)), 0) + 30 * Math.hypot(Math.max(x - mx, 0, mx - x - w), Math.max(y - my, 0, my - y - h)); if (cost < best) { best = cost; spot = [x, y]; } }
  card.style.left = spot[0] - o.left + 'px'; card.style.top = spot[1] - o.top + 'px';
}
let on = null, pinned = false, timer = 0, finger = false;
function show(s, pin = false) {
  clearTimeout(timer); timer = 0; const same = key(s) === key(on); pinned = pin; card.classList.toggle('pinned', pin); if (same) return; on = s;
  lit.replaceChildren(svg('g', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, glow(s))); stage.classList.add('dim');
  card.replaceChildren(...words(s)); card.hidden = false; card.setAttribute('aria-labelledby', 'card-title'); place(s);
}
let home = null;
function hide(back) { clearTimeout(timer); timer = 0; const inside = card.contains(document.activeElement); on = null; pinned = false; stage.classList.remove('dim', 'over'); lit.replaceChildren(); card.hidden = true; card.classList.remove('pinned'); if (back && inside && home) home.focus({ preventScroll: true }); }
const later = (f, ms) => { clearTimeout(timer); timer = setTimeout(f, ms); };

// ---- what is nearest to a point
let boxes = null;
const measure = () => { boxes = Object.keys(items).map(id => { const b = all(`.x[data-id="${id}"] text`).map(t => t.getBBox()); return b.length && [id, Math.min(...b.map(q => q.x)), Math.min(...b.map(q => q.y)), Math.max(...b.map(q => q.x + q.width)), Math.max(...b.map(q => q.y + q.height))]; }).filter(Boolean); };
const toBox = (x, y, l, t, r, b) => Math.hypot(Math.max(l - x, 0, x - r), Math.max(t - y, 0, y - b));
const toLine = (x, y, p) => { let m = 1e9; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); m = Math.min(m, Math.hypot(x - a - t * u, y - b - t * v)); } return m; };
function nearest(x, y, reach, touch) {
  if (!boxes) measure(); let best = null, far = reach; const see = (d, s) => { if (d < far) { far = d; best = s; } };
  for (const k in marks.key) { const [l, t, w, h] = marks.key[k]; if (!toBox(x, y, l, t, l + w, t + h)) return { type: 'kind', kind: k }; }
  for (const [id, l, t, r, b] of boxes) see(toBox(x, y, l, t, r, b) + 1, { type: 'item', id });
  for (const id in items) { const i = items[id], [a, b, r] = where[id];
    if (i.kind === 'paper') { const within = Math.hypot(x - a, y - b) < r, open = on && on.id === id; see(Math.max(0, toLine(x, y, marks.stems[id]) - 9) + 2, { type: 'item', id }); if (within) see(touch ? 0 : 14, { type: 'item', id });
      if (!touch || open) years[id].forEach((q, n) => { const d = Math.hypot(x - q[2], y - q[3]) - q[4]; if (touch ? within || d < reach * .5 : d < reach) see(touch ? d / reach - 1 : d, { type: 'year', id, i: n }); }); }
    else if (i.kind === 'course') see(Math.max(0, toLine(x, y, marks.courses[id]) - 6) + 2, { type: 'item', id });
    else if (i.kind === 'people') see(Math.min(...marks.people.stars.map(q => Math.max(0, Math.hypot(x - q[0], y - q[1]) - 26))) + 1, { type: 'item', id });   // any star stands for the whole group: none of them is a named person
    else see(Math.max(0, Math.hypot(x - a, y - b) - r * .8) + 1, { type: 'item', id }); }
  if (Math.hypot(x - ring.cx, y - ring.cy) < ring.r) for (const d in marks.days) for (const p of marks.days[d]) see(Math.hypot(x - p[0], y - p[1]) - 5, { type: 'day', i: dayAt.get(+d) });
  return best;
}
const at = e => { const b = sheet.getBoundingClientRect(), k = 2400 / b.width; return [(e.clientX - b.left) * k, (e.clientY - b.top) * k, k]; };

// ---- pointing and tapping
let swallow = false;
sheet.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch' || playing) return; if (e.target.closest('a')) { stage.classList.remove('over'); if (!pinned && on) later(hide, 250); return; }
  cursor = [e.clientX, e.clientY]; const [x, y, k] = at(e), s = nearest(x, y, 11 * k, false); stage.classList.toggle('over', !!s); if (pinned) return;
  if (!s) { if (on) { if (!timer) timer = setTimeout(hide, 350); } return; } if (key(s) === key(on)) { clearTimeout(timer); timer = 0; return; } if (on) later(() => show(s), 70); else show(s); });
sheet.addEventListener('pointerleave', () => { stage.classList.remove('over'); if (on && !pinned) later(hide, 350); });
card.addEventListener('pointerenter', () => { clearTimeout(timer); timer = 0; }); card.addEventListener('pointerleave', () => { if (!pinned && on) later(hide, 350); });
document.addEventListener('pointerdown', e => { finger = e.pointerType === 'touch'; }, true);
sheet.addEventListener('click', e => { if (swallow) { swallow = false; e.preventDefault(); return; } if (playing || e.target.closest('a') || e.target.closest('#hits')) return; const [x, y, k] = at(e), s = nearest(x, y, (finger ? 22 : 11) * k, finger); home = null; cursor = [e.clientX, e.clientY]; s ? show(s, true) : hide(); });
document.addEventListener('click', e => { if (on && !sheet.contains(e.target) && !card.contains(e.target) && e.target.isConnected) hide(); });

// ---- the keyboard
for (const b of document.querySelectorAll('#hits button')) { const id = b.dataset.for, s = id ? { type: 'item', id } : { type: 'kind', kind: b.dataset.kind }; let i = -1;
  b.addEventListener('focus', () => { if (playing) return; cursor = null; i = -1; home = b; show(s); }); b.addEventListener('blur', e => { if (!card.contains(e.relatedTarget)) hide(); });
  b.addEventListener('click', e => { e.stopPropagation(); home = b; show(s, true); const a = card.querySelector('a'); if (a) a.focus(); });
  if (id && items[id].kind === 'paper') b.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const l = years[id]; i = i < 0 ? (d > 0 ? 0 : l.length - 1) : (i + d + l.length) % l.length; show({ type: 'year', id, i }); live.textContent = `${l[i][0]}, ${l[i][1]} cited work${l[i][1] === 1 ? '' : 's'}`; }); }
let nth = 0; const step = i => { nth = Math.max(0, Math.min(days.length - 1, i)); const [, n, d] = days[nth]; slider.setAttribute('aria-valuenow', nth + 1); slider.setAttribute('aria-valuetext', `${d}, ${n} contribution${n === 1 ? '' : 's'}`); show({ type: 'day', i: nth }); };
slider.addEventListener('focus', () => { if (!playing) { cursor = null; home = slider; step(nth); } }); slider.addEventListener('blur', e => { if (!card.contains(e.relatedTarget)) hide(); });
slider.addEventListener('keydown', e => { const to = { ArrowRight: nth + 1, ArrowUp: nth + 1, ArrowLeft: nth - 1, ArrowDown: nth - 1, PageUp: nth + 10, PageDown: nth - 10, Home: 0, End: days.length - 1 }[e.key]; if (to == null) return; e.preventDefault(); step(to); });
card.addEventListener('keydown', e => { if (e.key === 'Tab' && home) { const f = [...card.querySelectorAll('a, button')].filter(x => x.offsetParent), i = f.indexOf(document.activeElement); if (e.shiftKey ? i === 0 : i === f.length - 1) { const b = home; b.focus(); if (e.shiftKey) e.preventDefault(); } } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && on) { e.preventDefault(); hide(true); } });
addEventListener('resize', () => { if (on) place(on); });

// ---- the opening: the year draws itself once, at a size that shows the whole sheet, then grows to reading size
let playing = false, frame = 0; const seen = { get: () => { try { return sessionStorage.getItem('year-{{year}}'); } catch { return null; } }, set: () => { try { sessionStorage.setItem('year-{{year}}', '1'); } catch {} } };
const timeline = all('.x[data-day]').map(n => [+n.dataset.day, n]).sort((a, b) => a[0] - b[0]), LENGTH = 4300, WAKE = ['wheel', 'touchmove', 'pointerdown', 'keydown'];
function skip(e) { if (!playing) return; if (e.type === 'pointerdown') { swallow = sheet.contains(e.target); setTimeout(() => { swallow = false; }, 600); } finish(false); }
function finish(grow) {
  cancelAnimationFrame(frame); playing = false; WAKE.forEach(w => removeEventListener(w, skip, true)); root.classList.remove('opening', 'playing'); cover.hidden = true; timeline.forEach(([, n]) => n.classList.remove('in'));
  const clear = () => { root.classList.remove('growing'); stage.style.height = sheet.style.transform = ''; };
  if (grow && sheet.style.transform) { root.classList.add('growing'); stage.style.height = sheet.offsetHeight + 'px'; sheet.style.transform = 'scale(1)'; setTimeout(clear, 950); } else clear();
}
function play() {
  hide(); seen.set(); scrollTo(0, 0); root.classList.add('opening', 'playing'); root.classList.remove('growing'); timeline.forEach(([, n]) => n.classList.remove('in')); cover.style.setProperty('--sweep', '0deg'); cover.hidden = false;
  const s = Math.min(1, (innerHeight - stage.getBoundingClientRect().top - 12) / sheet.offsetHeight); if (s < 1) { stage.style.height = sheet.offsetHeight * s + 'px'; sheet.style.transform = `scale(${s})`; }
  playing = true; WAKE.forEach(w => addEventListener(w, skip, { capture: true, passive: true })); let t0 = 0, n = 0;
  const tick = t => { t0 ||= t; const u = Math.min(1, (t - t0) / LENGTH), d = {{days}} * (.6 * u + .4 * u * u * (3 - 2 * u)); cover.style.setProperty('--sweep', (180 + (d - {{half}}) / {{days}} * 352.08) + 'deg');
    while (n < timeline.length && timeline[n][0] <= d) timeline[n++][1].classList.add('in'); if (u < 1) frame = requestAnimationFrame(tick); else { cover.hidden = true; frame = setTimeout(() => playing && finish(true), 650); } };
  frame = requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) finish(false); });
$('#replay').addEventListener('click', e => { e.currentTarget.blur(); play(); });
if (root.classList.contains('opening')) { if (still.matches || scrollY > 0 || location.hash) finish(false); else Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]).then(() => requestAnimationFrame(play)); }
})();
