// The year's GitHub contributions, one count for each day, saved in the private record as github-raw.json.
// node build/fetch-github.mjs <year>     (needs the gh command, signed in: https://cli.github.com)
// It asks GitHub for one thing: the signed-in account's own contribution calendar for the year.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { year, needLedger } from './where.mjs';
const YEAR = year(), LED = needLedger(YEAR);
const query = 'query($from: DateTime!, $to: DateTime!) { viewer { contributionsCollection(from: $from, to: $to) { contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } } } }';
let out; try { out = execFileSync('gh', ['api', 'graphql', '-f', 'query=' + query, '-f', `from=${YEAR}-01-01T00:00:00Z`, '-f', `to=${YEAR}-12-31T23:59:59Z`], { encoding: 'utf8' }); }
catch { console.error('GitHub did not answer. Is the gh command installed and signed in? Try: gh auth status'); process.exit(1); }
const days = JSON.parse(out).data.viewer.contributionsCollection.contributionCalendar.weeks.flatMap(w => w.contributionDays).filter(d => d.date.startsWith(String(YEAR)));
fs.writeFileSync(LED + 'github-raw.json', out.trim() + '\n');
console.log(`${days.length} days of ${YEAR}, ${days.reduce((a, d) => a + d.contributionCount, 0)} contributions, ${days.filter(d => d.contributionCount).length} days with at least one`);
