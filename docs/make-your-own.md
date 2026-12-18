# Make your own year

This is the path from an empty folder to a finished poster and page in the ring design, the one 2026 uses. The commands take the year first.

## 1. Start the year

```
node make.mjs new 2027
```

This creates `years/2027/` from `designs/ring/template/`. If an earlier year is there, the new year starts in the same design, and its `profile.json` and the sentence in the middle of the ring are carried over.

## 2. Say whose year it is

`profile.json`

| Field | What it is |
|---|---|
| `name` | The name as it is lettered at the top right |
| `plain` | The name without degrees, used in the page's description |
| `lines` | One or two lines under the name |
| `links` | Pairs of what to show and where it goes |

## 3. Fill in what happened

`data.json` is the only data the drawing uses. Write it by hand, or build it from a private record ([private-record.md](private-record.md)).

| Field | What it is |
|---|---|
| `through` | The last day counted, as `2027-12-31` |
| `daily` | One number for each day from January 1 through `through`: that day's GitHub contributions |
| `published` | Papers. Each has `id`, `title` (a short title for the poster), `journal`, `doi`, `online` (the date it appeared), and `refs`, one pair for each work it cites: the year, and the number of authors |
| `funded` | Grants. Each has `name` and `month` (1 to 12) |
| `named` | Anything else worth a place on the ring. Each has `kind` (`software`, `essay`, `fellowship`, `talk` or `conference`), `date`, `label`, and `monthOnly: true` when only the month is known |
| `courses` | Each has `label`, `from` and `to` |
| `texture` | Twelve numbers from 0 to 2, one for each month: how rough the ring is drawn there. Use all zeros for a calm ring |
| `people` | Optional. `students` and `colleagues`, two whole numbers, drawn as stars |

## 4. Get a first picture

```
node make.mjs place 2027
node make.mjs 2027 --png
```

`place` gives everything in `data.json` a rough first place and writes it into `layout.json`. It never moves anything that already has a place, so it is safe to use again when something is added later in the year.

Open `out/2027/night.png`. Expect labels on top of each other. That is the starting point.

## 5. Place things by hand

`layout.json` says where everything goes. The sheet is 2400 units wide and 3200 tall, which prints at 18 by 24 inches. `x` grows to the right and `y` grows downward.

| Entry | What the numbers mean |
|---|---|
| `design` | The design that draws this year. `ring` is the only one so far |
| `ring` | The center and radius of the year |
| `title`, `name` | Where the big year and the name block start |
| `plants` | One for each paper, by `id`. `head` is where the plant opens. `grow` is the direction it opens toward. `leave` is the direction its stem leaves the ring, and `pull` is how strongly the stem keeps to those two directions. `fan` is how wide it opens, in degrees. `label` is where the title starts, `lines` and `journal` are the title and journal broken into lines, and `anchor` is `start`, `middle` or `end` |
| `courses` | One for each course, by `label`: how far outside the ring it is drawn, the day of the year where its name goes, a small lift for the name, and the name itself |
| `sprouts` | One for each grant or named item, by its name or `label`. `e` is where its stem ends and its symbol is drawn. `t` is where its words start, `at` is their anchor, and `lines` are the words. An optional `c` bends the stem through a point |
| `stories` | Where each block of text in `stories.json` goes: x, y, anchor, and optionally the text size and line spacing |
| `notes` | A short note with an arrow: x, y, anchor, then the points the arrow passes through. A fifth entry, a list of widths, draws a highlighter behind each line |
| `people` | The collaborators. `note` is where the note starts, with its text size and line spacing. `key` is where its two small star symbols go. `star` is the size of a star. `sky` lists the rectangles the stars may occupy, each as left, top, right, bottom. `turn` is the height at which the order of the stars, left to right along the lower rows, turns upward |
| `skip` | Labels of things in `data.json` that should stay off the poster. `place` leaves them alone |

Change a number, draw again, look. To see one part up close, give the scale and a crop in sheet units (x, y, width, height):

```
node designs/ring/draw.mjs 2027 night
bash designs/ring/render.sh 2027 night 1 90 60 1500 640
```

The label check lists what still collides. It measures on light paper, so it draws the `twoink` colors first. Every color version shares one geometry.

```
node designs/ring/draw.mjs 2027 twoink
python3 designs/ring/check-labels.py 2027
```

Each line it prints is one problem: `EDGE` for a label too close to the edge of the sheet, `MARK` for a label on top of something drawn, `TEXT` for two labels on top of each other. It is finished when it prints `PASS`.

## 6. Write the words

`stories.json` has the sentences. A `|` starts a new line on the poster. `center` is the sentence in the middle of the ring. Add a block by giving it a name here and a place under `stories` in `layout.json`. A block with a `title` gets a heading.

`details.json` is for the interactive page. Give an item a longer `title`, a line `about` it, a `when` to replace its date, or a `link` (the words to show, then the address). Papers are found by `id`, everything else by its label in lower case with hyphens, such as `summer-writing-fellowship`.

## 7. Check it, and put it on record

```
node make.mjs check 2027
node make.mjs 2027 --all-themes
node make.mjs verify 2027 --update
```

`verify --update` writes the checksums of this year's drawings to `years/2027/expected.sha256`. From then on, `node make.mjs verify 2027` says whether a change to the code has changed the picture.

## Colors and the typeface

`night` is the default. The other color versions are `cyanotype`, `twoink`, `pink`, `purples` and `kinds`. They are defined at the top of `designs/ring/draw.mjs`. A new one is a new line there, and its name is added to `designs/ring/design.json`.

The typeface is Shantell Sans, loaded from Google Fonts when a picture is rendered and when the page is opened. The SVG names it and falls back to a system cursive face without it.

## Another design

A year does not have to be a ring. A design is a folder in `designs/` with these parts.

| Part | What it does |
|---|---|
| `design.json` | Lists its color versions as `themes`, the default first |
| `draw.mjs` | Takes the year and a color version, and writes `out/<year>/<version>.svg` |
| `template/` | A year's starting files, with a `layout.json` that names the design |
| `page.mjs`, `render.sh`, `place.mjs`, `check-labels.py`, `check-page.mjs` | Optional. The interactive page, the PNG, rough first places, and the two checks |

`node make.mjs new 2028 --design=name` starts a year in it. A year's `data.json` and `profile.json` do not depend on the design, so a new design can read them as they are.

## What the tools need

| Step | Needs |
|---|---|
| Drawing the SVG and building the page | Node.js 22 or later |
| A PNG, the label check, the page check | Google Chrome. Set `CHROME` to its location if it is not found |
| The label check | Python 3 with `numpy` and `pillow` |
| Fetching GitHub activity | The `gh` command, signed in |
