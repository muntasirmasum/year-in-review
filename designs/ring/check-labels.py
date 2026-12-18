"""Every label against every other label, every drawn mark and the edge of the sheet.
python3 designs/ring/check-labels.py <year> [theme]    (needs Google Chrome, numpy, pillow; draw the theme first)
Labels are measured on light paper, so the default theme is twoink: every theme shares one geometry."""
import json, os, pathlib, re, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageFilter
R = pathlib.Path(__file__).resolve().parent.parent.parent
if len(sys.argv) < 2 or not re.fullmatch(r'\d{4}', sys.argv[1]): sys.exit('Give the year first, for example: python3 designs/ring/check-labels.py 2026')
year = sys.argv[1]; theme = sys.argv[2] if len(sys.argv) > 2 else 'twoink'
svg = (pathlib.Path(os.environ.get('OUT') or R / 'out').resolve() / year / f'{theme}.svg').read_text(); S = .5; CLEAR = 6; EDGE = 80     # drawing units
svg = svg.replace('viewBox="0 0 2400 3200"', 'viewBox="0 0 2400 3200" width="1200" height="1600"')
FONT = '<meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Shantell+Sans:wght@300..800&display=block" rel="stylesheet"><style>html,body{margin:0}svg{display:block}%s</style>'
CH = next((c for c in [os.environ.get('CHROME'), '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'] if c and os.path.exists(c)), None) or sys.exit('Google Chrome was not found. Set CHROME to where it is.'); tmp = pathlib.Path(tempfile.mkdtemp())
def chrome(html, *a):
    (tmp / 'i.html').write_text(html)
    return subprocess.run([CH, '--headless=new', '--disable-gpu', '--hide-scrollbars', f'--user-data-dir={tmp}/p', '--virtual-time-budget=9000', '--window-size=1200,1600', *a, f'file://{tmp}/i.html'], capture_output=True, text=True).stdout
js = "<script>document.fonts.ready.then(()=>{const o=[...document.querySelectorAll('text')].map(t=>{const b=t.getBoundingClientRect();return [t.textContent,b.x*2,b.y*2,b.right*2,b.bottom*2,+t.getAttribute('font-size'),!!t.querySelector('textPath')]});const p=document.createElement('pre');p.id='o';p.textContent=JSON.stringify(o);document.body.append(p)})</script>"
dom = chrome(FONT % '' + svg + js, '--dump-dom'); T = json.loads(re.search(r'<pre id="o">(.*?)</pre>', dom, re.S)[1].replace('&amp;', '&'))
marks = re.sub(r'<rect [^>]*/>', '', re.sub(r'<text.*?</text>', '', re.sub(r'<g id="swipe">.*?</g>', '', svg, flags=re.S), flags=re.S)) if theme not in ('cyanotype', 'night') else sys.exit('use a theme on light paper: the geometry is shared')
chrome(FONT % 'body{background:#fff}' + marks, f'--screenshot={tmp}/m.png')
chrome(FONT % 'body{background:#fff}svg *{visibility:hidden}text,text *{visibility:visible;fill:#000}' + svg, f'--screenshot={tmp}/t.png')
load = lambda f: Image.open(tmp / f).convert('L').resize((1200, 1600))
mark = np.array(load('m.png')) < 235; near = np.array(load('t.png').filter(ImageFilter.MinFilter(int(CLEAR * S) * 2 + 1))) < 140
bad = 0
for i, (t, x0, y0, x1, y1, z, arc) in enumerate(T):
    if min(x0, 2400 - x1) < EDGE or y0 < EDGE or 3200 - y1 < EDGE - 10: print('EDGE ', t, [round(v) for v in (x0, y0, x1, y1)]); bad += 1
    a, b, c, d = [int(v * S) for v in (x0 - CLEAR, y0 - CLEAR, x1 + CLEAR, y1 + CLEAR)]; hit = (mark & near)[max(0, b):d, max(0, a):c].sum()
    if hit: print(f'MARK  {t!r} {hit} px within {CLEAR} units of a drawn mark'); bad += 1
    for u, p0, q0, p1, q1, w, arc2 in T[i + 1:]:
        if arc and arc2: continue     # upright boxes around slanted text say nothing; lanes are 37 units apart for 23-unit capitals
        h, g = (y1 - y0 - z) / 2, (q1 - q0 - w) / 2; ox = min(x1, p1) - max(x0, p0); oy = min(y1 - h, q1 - g) - max(y0 + h, q0 + g)
        if ox > -8 and oy > 2: print('TEXT ', repr(t), 'x', repr(u), round(ox), round(oy)); bad += 1
print(f'{"FAIL" if bad else "PASS"}: {len(T)} pieces of text, {bad} problem(s); right-most {max(t[3] for t in T):.0f}, left-most {min(t[1] for t in T):.0f}')
sys.exit(1 if bad else 0)
