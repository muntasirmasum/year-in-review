# The private record

A year's `data.json` can be written by hand. I build mine from a private record instead, so that one honest list of everything I sent out can feed the poster without any of it becoming public.

The record is a folder that lives outside this repository. Nothing in it is ever committed here. `example/ledger/` is a made-up one, there to show the format.

## Telling the tools where it is

Either set `LEDGER` for one command:

```
LEDGER=/path/to/my-record/2027 node build/build-public.mjs 2027
```

or create `local.json` at the top of this repository. Git ignores that file.

```
{ "ledger": { "2027": "/path/to/my-record/2027" } }
```

## What is in it

| File | What is in it |
|---|---|
| `papers.json` | Every paper worked on this year. `public` is `named` for a published paper that goes on the poster and `unnamed` for anything else. `legs` lists each place it was sent, with `venue`, the dates `sub` and `dec`, and the outcome `out`: `accepted`, `revise`, `rejected` or `pending` |
| `other.json` | `proposals` with their outcomes (`funded`, `declined` or `pending`), `named` things for the ring, and `courses` |
| `people.json` | Optional. Each person who shared a paper, poster or proposal, with a `role` of `student` or `colleague` |
| `github-raw.json` | GitHub's contribution calendar for the year |
| `refs/` | For each published paper, the works it cites |
| `banned-terms.txt` | Optional. One term on each line that must never appear in public |

## Gathering the year

```
node build/fetch-github.mjs 2027
python3 build/refs.py 2027
node build/build-public.mjs 2027
```

`fetch-github.mjs` asks GitHub, through the `gh` command, for the signed-in account's own contribution calendar.

`refs.py` gets each published paper's reference list from Crossref by its DOI, then looks up the year and the number of authors of every cited work. Where no source has a number, add it by hand to `refs/known.json` and run `python3 build/refs.py 2027 fill`. It sends only the DOIs and titles of published, cited works.

`build-public.mjs` writes `years/2027/data.json`. `THROUGH=2027-12-31` sets the last day counted.

## What crosses over, and what never does

`build-public.mjs` is the only door between the record and the public file, and it is short enough to read in a minute.

- **Published papers** go out with their title, journal, DOI, date, and the year and author count of each cited work.
- **Funded proposals** go out with their name and month.
- **Named things and courses** go out as written.
- **People** go out as two totals.
- **Everything turned down or pending** stays behind. Decisions against a paper or a proposal are counted by month, blurred across the neighboring months, and cut into three levels. Those twelve levels are the `texture` in `data.json`, and they are all that leaves.

## The check

```
node build/check-privacy.mjs 2027 --all
```

With the record at hand, this reads every file git would commit, and everything drawn, and fails if it finds:

- the name of any person in `people.json`
- the venue of anything turned down or pending, unless a published paper appeared there
- the id of an unnamed paper or of a proposal that was not funded
- any term in `banned-terms.txt`
- a field in `data.json` or `details.json` that is not on the allowed list
- anything about the ring's roughness in the interactive page's data

Without the record, it checks the last two only, and says so.

## Trying it with the made-up record

```
export YEARS=/tmp/years OUT=/tmp/out LEDGER=example/ledger THROUGH=2028-12-31
node make.mjs new 2028
node build/build-public.mjs 2028
node make.mjs place 2028
node make.mjs 2028
node build/check-privacy.mjs 2028
```

`YEARS` and `OUT` keep the trial out of this repository's own folders.
