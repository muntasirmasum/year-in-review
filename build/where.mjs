// Where things are. Every script takes the year first, for example: node make.mjs 2026
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
export const year = (arg = process.argv[2]) => { if (!/^\d{4}$/.test(arg || '')) { console.error('Give the year first, for example: 2026'); process.exit(1); } return +arg; };
const under = (env, name, y) => path.join(path.resolve(process.env[env] || path.join(ROOT, name)), String(y)) + path.sep;
export const yearDir = y => under('YEARS', 'years', y);   // the public files of one year
export const outDir = y => under('OUT', 'out', y);        // everything made from them; never committed
export const daysIn = y => (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1)) / 864e5;
export const json = f => JSON.parse(fs.readFileSync(f, 'utf8'));
// The private record of a year is kept outside this repository. LEDGER names its folder, or local.json does: { "ledger": { "2026": "/path/to/it" } }
export const ledgerDir = y => { let d = process.env.LEDGER; const f = path.join(ROOT, 'local.json'); if (!d && fs.existsSync(f)) d = json(f).ledger?.[y]; if (!d) return null; d = path.resolve(ROOT, d); return fs.existsSync(d) ? d + path.sep : null; };
export const needLedger = y => ledgerDir(y) || (console.error(`No private record for ${y}. Set LEDGER to its folder, or name it in local.json. See docs/private-record.md.`), process.exit(1));
// Google Chrome draws the pictures and runs the page checks. CHROME names it when it is somewhere unusual.
export const chrome = () => { const hit = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean).find(f => fs.existsSync(f)); if (!hit) { console.error('Google Chrome was not found. Set CHROME to where it is.'); process.exit(1); } return hit; };
