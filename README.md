# Year in review

Code and data behind my year-in-review poster and interactive page.

The 2026 poster draws the year as one ring, read clockwise from January. Papers grow out of the ring, with one dot for each year of work they cite. Courses are drawn beside it for the weeks they were taught. Each day's GitHub contributions hang inside it. Grants, fellowships, software, essays and talks leave it on the date they happened.

![The 2026 poster. A ring of fine violet, blue and turquoise strands on a dark blue sheet, with the months around its inside, gold dandelion-like plants for the published papers, and small gold symbols for grants, fellowships, software and essays.](./years/2026/poster.png)

The drawing is plain SVG, written by one Node script with no libraries. The same data and the same seed always give the same picture.

A later year may be drawn another way. Each way of drawing a year is a design in its own folder, and each year names the design it uses, so an earlier year can still be redrawn after a new design is added.

## Rebuild 2026

You need [Node.js](https://nodejs.org) 22 or later. Nothing is installed.

```
git clone https://github.com/muntasirmasum/year-in-review.git
cd year-in-review
node make.mjs 2026 --all-themes
node make.mjs verify 2026
```

The first command writes the poster to `out/2026/night.svg`, five other color versions beside it, and the interactive page to `out/2026/page/index.html`. Open either in a browser. The second command compares what was drawn with the checksums on record, and ends with "The same picture as the one on record."

For a PNG of the poster, add `--png`. That step uses Google Chrome and an internet connection, because the typeface ([Shantell Sans](https://fonts.google.com/specimen/Shantell+Sans)) is loaded from Google Fonts.

```
node make.mjs 2026 --png
```

## What is here

| Folder | What is in it |
|---|---|
| `years/2026/` | Everything specific to one year: the data, where each label goes, the words, and whose year it is |
| `designs/ring/` | The ring design: the drawing (`draw.mjs`), the interactive page (`page.mjs` and its three parts), its two checks, and the starting files for a new year |
| `build/` | Tools that gather a year's data, and the privacy check |
| `example/` | A made-up private record, to show the format and to test the tools |
| `docs/` | How to make your own year, and how the private record works |

A year is five small files.

| File in `years/2026/` | What is in it |
| --- | --- |
| `data.json` | What happened: papers and the works they cite, grants, named events, courses, and a count of GitHub contributions for each day |
| `layout.json` | Which design draws the year, and where each thing goes on the sheet. Every label is placed by hand |
| `stories.json` | The sentences on the poster |
| `details.json` | The extra line or link each item shows on the interactive page |
| `profile.json` | Name, title lines and links |

## Make your own year

```
node make.mjs new 2027
```

This starts `years/2027/` in the design of the year before. Fill in `profile.json` and `data.json`, then give everything a rough first place and draw it.

```
node make.mjs place 2027
node make.mjs 2027 --png
```

The first picture will have labels on top of each other. Placing them well is hand work in `layout.json`, and a check lists every overlap that is left. [docs/make-your-own.md](./docs/make-your-own.md) walks through each file and each step.

## What is not here

My own record of the year is not in this repository. It lists every submission and its outcome, and it names the people I worked with. It stays on my computer.

`years/2026/data.json` contains only what the poster shows. Work that was turned down appears in one way: each month has one of three levels of roughness in the ring, blurred across the neighboring months. There are no counts, names or dates behind those levels in this repository. Collaborators appear as two totals.

`build/check-privacy.mjs` enforces this. It fails if the data file has any field that is not on its list, and, when run beside the private record, if any public file names a collaborator or anything turned down or still pending. [docs/private-record.md](./docs/private-record.md) describes the format, with a made-up sample in `example/ledger/`.

## Checks

```
node make.mjs check 2026
```

This runs the privacy check, then the ring design's two checks, which need Google Chrome. One measures every label against every other label, every drawn mark and the edge of the sheet. The other opens the interactive page and tries each item by mouse, touch and keyboard, comparing every card with the data file. The label check also needs Python with `numpy` and `pillow` (`pip install -r requirements.txt`).

On every push, GitHub redraws 2026, compares it with the record, and draws a new year from the made-up sample.

## License

The code is under the [MIT License](./LICENSE). The contents of `years/`, which are my data, my words and the pictures of my posters, are under [Creative Commons Attribution 4.0](./LICENSE-CC-BY.md): reuse them with credit to Muntasir Masum.
