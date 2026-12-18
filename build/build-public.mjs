// Private record -> the year's public data file. Only fields written here can reach the artwork.
// node build/build-public.mjs <year>     THROUGH=2026-12-17 sets the last day counted (default: today, or December 31 once the year is over)
// Nothing turned down, declined or pending is written: no record, month, count or total.
// What remains of it is `texture`, one of three levels a month, blurred across neighbors.
import fs from 'node:fs'; import { year, yearDir, needLedger, json } from './where.mjs';
const YEAR = year(), LED = needLedger(YEAR), OUT = yearDir(YEAR);
const { papers } = json(LED + 'papers.json'), other = json(LED + 'other.json');
const people = fs.existsSync(LED + 'people.json') ? json(LED + 'people.json').people : null;   // names stay behind: only two totals go out
const count = role => people.filter(p => p.role === role).length;
if (people && count('student') + count('colleague') !== people.length) throw new Error('every person is a student or a colleague');
const today = new Date().toISOString().slice(0, 10), last = `${YEAR}-12-31`;
const month = d => +d.slice(5, 7), through = process.env.THROUGH || (today < last ? today : last);

const raw = Array(14).fill(0);
const inYear = d => String(d).startsWith(String(YEAR));   // a decision made in another year belongs to that year's picture
for (const l of papers.flatMap(p => p.legs)) if (l.out === 'rejected' && inYear(l.dec)) raw[month(l.dec)]++;
for (const p of other.proposals || []) if (p.out === 'declined' && inYear(p.dec || p.sub)) raw[month(p.dec || p.sub)]++;
raw[0] = raw[1]; raw[13] = raw[12];
const blur = Array.from({ length: 12 }, (_, i) => (raw[i] + 2 * raw[i + 1] + raw[i + 2]) / 4);
const cut = [...blur].sort((a, b) => a - b);
const texture = blur.map(v => v <= cut[3] ? 0 : v <= cut[7] ? 1 : 2);

const published = papers.filter(p => p.public === 'named').map(p => ({
  id: p.id, title: p.title, journal: p.journal, doi: p.doi, online: p.online,
  refs: json(`${LED}refs/${p.id}.resolved.json`).map(r => [r.year, r.authors || 0])   // in the order the paper lists them
})).sort((a, b) => a.online.localeCompare(b.online));
const gh = json(LED + 'github-raw.json').data.viewer.contributionsCollection.contributionCalendar.weeks
  .flatMap(w => w.contributionDays).filter(d => d.date.startsWith(String(YEAR)) && d.date <= through);
const out = { through, texture, published,
  funded: (other.proposals || []).filter(p => p.out === 'funded').map(p => ({ name: p.name, month: month(p.dec) })),
  named: (other.named || []).map(({ kind, date, label, prec }) => ({ kind, date, label, ...(prec ? { monthOnly: true } : {}) })),
  courses: other.courses || [], daily: gh.map(d => d.contributionCount), ...(people ? { people: { students: count('student'), colleagues: count('colleague') } } : {}) };
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(OUT + 'data.json', JSON.stringify(out, null, 1));
console.log('texture', texture.join(' '), '| references', published.map(p => p.refs.length).join(' '), '| days', out.daily.length, ...(people ? ['| people', out.people.students, 'students', out.people.colleagues, 'colleagues'] : []));
