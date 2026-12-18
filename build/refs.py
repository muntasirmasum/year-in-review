"""The works each published paper cites: the year and the number of authors of every one.

python3 build/refs.py <year> [step ...]     steps: fetch, retry, fill, check. With no step: fetch, retry, fill.

It works in the refs/ folder of the year's private record (LEDGER, or local.json):
  <paper id>.json            the paper's reference list as Crossref has it; fetched by DOI when it is not there
  <paper id>.resolved.json   one entry per cited work: year, number of authors, where the number came from
  known.json                 numbers found by hand where no source had one:
                             { "<paper id>": { "<place in the list>": [authors, "how it was found"] } }

fetch   the reference list, then the year and author count of each work. A paper already resolved is left alone (--again redoes it).
retry   one at a time and patiently, whatever is still missing; then a search by title where a work has no DOI.
fill    the numbers in known.json.
check   does each cited DOI lead to the cited title? Reads only, and prints what does not match.

Only the DOIs and titles of published, cited works are sent, to Crossref and DataCite."""
import concurrent.futures as cf, difflib, json, os, pathlib, re, sys, time, urllib.error, urllib.parse, urllib.request
ROOT = pathlib.Path(__file__).resolve().parent.parent
if len(sys.argv) < 2 or not re.fullmatch(r"\d{4}", sys.argv[1]): sys.exit("Give the year first, for example: python3 build/refs.py 2026")
YEAR = sys.argv[1]; STEPS = [a for a in sys.argv[2:] if not a.startswith("--")] or ["fetch", "retry", "fill"]; AGAIN = "--again" in sys.argv
led = os.environ.get("LEDGER") or (json.loads((ROOT / "local.json").read_text()).get("ledger", {}).get(YEAR) if (ROOT / "local.json").exists() else None)
if not led or not (ROOT / led).resolve().is_dir(): sys.exit(f"No private record for {YEAR}. Set LEDGER to its folder, or name it in local.json. See docs/private-record.md.")
REFS = (ROOT / led).resolve() / "refs"; REFS.mkdir(exist_ok=True)
PAPERS = [p for p in json.loads((REFS.parent / "papers.json").read_text())["papers"] if p.get("public") == "named" and p.get("doi")]
load = lambda f: json.loads(f.read_text()); save = lambda f, o: f.write_text(json.dumps(o, indent=1, ensure_ascii=False))
AGENT = {"User-Agent": "reference-check/1.0"}

def get(u, patient=True):
    for k in range(6 if patient else 1):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=AGENT), timeout=30))
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            time.sleep(2 ** k)
        except Exception: time.sleep(2)

def one(r):
    txt = r.get("unstructured", ""); doi = r.get("DOI"); n = None; src = None
    y = r.get("year", "")[:4]
    if not y.isdigit():
        ys = re.findall(r"\b(19[5-9]\d|20[0-2]\d)\b", re.sub(r"https?://\S+", "", txt)); y = ys[-1] if ys else ""
    if doi:
        m = get("https://api.crossref.org/works/" + urllib.parse.quote(doi), patient=False)
        if m and m["message"].get("author"): n, src = len(m["message"]["author"]), "crossref"
        if n is None:
            m = get("https://api.datacite.org/dois/" + urllib.parse.quote(doi), patient=False)
            if m and m.get("data", {}).get("attributes", {}).get("creators"): n, src = len(m["data"]["attributes"]["creators"]), "datacite"
    return dict(year=int(y) if y else None, authors=n, src=src, doi=doi, title=r.get("article-title") or r.get("volume-title") or txt[:160], first=r.get("author"))

def report(pid, out):
    for i, o in enumerate(out):
        if not o["authors"]: print("   ?", i + 1, o["year"], o["first"], "|", (o["title"] or "")[:110], "|", o["doi"])
        if o["year"] is None: print("   no year", i + 1, (o["title"] or "")[:110])

def fetch(p):
    raw, done = REFS / f"{p['id']}.json", REFS / f"{p['id']}.resolved.json"
    if done.exists() and not AGAIN: print(p["id"], "already resolved; --again redoes it"); return
    if not raw.exists():
        m = get("https://api.crossref.org/works/" + urllib.parse.quote(p["doi"]))
        if not m or not m["message"].get("reference"): print(p["id"], "Crossref has no reference list for", p["doi"], "- put one in", raw.name, "by hand"); return
        save(raw, m["message"]["reference"])
    with cf.ThreadPoolExecutor(4) as ex: out = list(ex.map(one, load(raw)))
    save(done, out); a = [o["authors"] for o in out if o["authors"]]
    print(p["id"], len(out), "works | no year", sum(o["year"] is None for o in out), "| authors known", len(a)); report(p["id"], out)

norm = lambda s: re.sub(r"[^a-z0-9]", "", (s or "").lower())
def retry(p):
    f = REFS / f"{p['id']}.resolved.json"
    if not f.exists(): return
    out = load(f)
    for o in out:
        if o["authors"]: continue
        if o["doi"]:
            m = get("https://api.crossref.org/works/" + urllib.parse.quote(o["doi"]))
            if m and m["message"].get("author"): o["authors"], o["src"] = len(m["message"]["author"]), "crossref"
            elif m and m["message"].get("editor"): o["authors"], o["src"] = len(m["message"]["editor"]), "crossref editors"
            else:
                m = get("https://api.datacite.org/dois/" + urllib.parse.quote(o["doi"]))
                if m and m["data"]["attributes"].get("creators"): o["authors"], o["src"] = len(m["data"]["attributes"]["creators"]), "datacite"
        elif o["title"] and o["first"]:
            m = get("https://api.crossref.org/works?rows=4&query.bibliographic=" + urllib.parse.quote(f'{o["title"]} {o["first"]}'))
            for it in (m or {}).get("message", {}).get("items", []):
                t = norm((it.get("title") or [""])[0]); q = norm(o["title"])
                if it.get("author") and len(q) > 25 and (t.startswith(q[:45]) or q.startswith(t[:45]) and len(t) > 25) and any(norm(a.get("family")) in norm(o["first"]) for a in it["author"] if a.get("family")):
                    o["authors"], o["src"], o["found"] = len(it["author"]), "crossref title search", it["DOI"]; break
        time.sleep(.35)
    save(f, out); print(p["id"], len(out), "works | authors known", sum(bool(o["authors"]) for o in out))
    for i, o in enumerate(out):
        if o["src"] in ("crossref title search", "crossref editors"): print("   found by search", i + 1, o["authors"], (o["title"] or "")[:70], o.get("found"))
    report(p["id"], out)

def fill(p):
    f, k = REFS / f"{p['id']}.resolved.json", REFS / "known.json"
    if not f.exists(): return
    out = load(f); known = load(k).get(p["id"], {}) if k.exists() else {}
    for at, (n, why) in known.items():
        if not out[int(at) - 1]["authors"]: out[int(at) - 1].update(authors=n, src=why)
    save(f, out); print(p["id"], len(out), "works | still unknown:", [i + 1 for i, o in enumerate(out) if not o["authors"]], "| years", min(o["year"] for o in out if o["year"]), "to", max(o["year"] for o in out if o["year"]))

tidy = lambda s: re.sub(r"[^a-z0-9 ]", "", re.sub(r"<[^>]+>", "", s or "").lower())
def check(p):
    f = REFS / f"{p['id']}.resolved.json"; n = bad = 0
    if not f.exists(): return
    for i, o in enumerate(load(f)):
        if not o["doi"]: continue
        m = get("https://api.crossref.org/works/" + urllib.parse.quote(o["doi"])); time.sleep(.3); n += 1
        if not m: bad += 1; print(p["id"], i + 1, "DOI NOT IN CROSSREF", o["doi"], "|", o["title"][:120]); continue
        t = tidy((m["message"].get("title") or [""])[0]); q = tidy(o["title"])
        if not (t[:40] in q or q[:40] in t or difflib.SequenceMatcher(None, t, q).ratio() > .75):
            bad += 1; print(p["id"], i + 1, "DIFFERENT TITLE", o["doi"], "| cited:", o["title"][:110], "| record:", t[:110])
    print(p["id"], "checked", n, "problems", bad, flush=True)

for step in STEPS:
    if step not in ("fetch", "retry", "fill", "check"): sys.exit("No such step: " + step + ". Choose from fetch, retry, fill, check.")
    print("==", step, flush=True)
    for p in PAPERS: {"fetch": fetch, "retry": retry, "fill": fill, "check": check}[step](p)
