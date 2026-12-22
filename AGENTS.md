# Notes for AI agents

This repository holds How Modern AI Works, a series of articles with interactive labs by Manu Chatterjee, published by Leapfrog Technology as a website and a book. These notes are for AI tools that help write, review or build it. If you only want to read or cite the series, see [llms.txt](llms.txt).

## Read first

These files say what the series is and how work on it is done. Read the ones that fit your task before changing anything.

* **[NORTHSTAR.md](NORTHSTAR.md)** - the purpose, the readers and three tracks, the job of each article, what the series is not, and the decisions already made. Check every content change against it.
* **[REVIEWING.md](REVIEWING.md)** - how to review an article, with a checklist.
* **[README.md](README.md)** - the folder layout, the build, writing conventions, publishing and dependencies.
* **[CHANGELOG.md](CHANGELOG.md)** - what changed and who did it.

## What to edit

Markdown and `series.json` are the source. The build overwrites the generated files, so do not edit those by hand.

* **Edit** - `articles/<slug>/article.md`, `lab.md` and `lab.js`, the root Markdown files, `series.json`, `assets/data/`, `assets/css/` and `assets/js/`.
* **Generated** - every `.html` page, `llms.txt`, `sitemap.xml`, `robots.txt`, `feed.xml`, `assets/js/lf-series-data.js`, `downloads/`, `exports/` and `release-manifest.json`.
* **Vendored** - `assets/js/bitwrench.umd.min.js`, `tools/quikdown.mjs` and `assets/vendor/`. Do not modify these.

The order of the articles comes from `series.json`. Never type an article number. Write `Article {{n:rag}}` and the build fills it in.

## Commands

The build needs Node 18 or later and no install. The book also needs Chrome or Edge, and pandoc.

* **`npm run build`** - builds the site and checks every local link.
* **`npm run book`** - builds the site, both PDFs and the EPUB.
* **`npm run check-book`** - checks the PDFs and the EPUB.
* **`npm run precheck`** - run before every check-in. It fails if anything private would be committed, then prints an advisory editorial audit.

## Writing

The voice is plain and understated, a friendly guide rather than a pitch. The full rules are in NORTHSTAR.md and REVIEWING.md. These are the ones most often missed:

* **Format** - a short paragraph after every heading, bullets with a bold topic, no em-dashes and almost no horizontal rules.
* **Terms** - introduce a concept or acronym properly once, where the series first uses it, and keep its entry in `assets/data/glossary.json`. If a picture would make it clearer, add a small diagram in `tools/termfigs.mjs`.
* **Labs** - every experiment goes from a problem, to what makes it hard, to the technique that solves it, lists what the reader controls and what to do, and takes about three minutes. Keep it to about 150 words, with at most four experiments in a lab. In `lab.md`, each `## 1. Title` becomes a line in the lab's menu, and each `### Title` becomes an optional extra. New experiments use `LF.exercise` in `assets/js/lf-components.js`, which supplies the test button, goals, hint, solution and start over. Shared pieces for goals, hints and solutions are in `assets/js/lf-components.js`. See the Labs section of REVIEWING.md.
* **Facts** - check them against a source, and give model names, prices and limits an "as of" date.
* **Stories** - "From the field" asides are the author's own experience. Never invent one or add details to one.

## Commits and credit

The author makes the commits and is responsible for every release.

* **Do not commit, push or tag** unless the author asks for that commit. Leave changes in the working tree and say what changed.
* **No AI attribution in commits or pull requests** - no co-author trailers or "generated with" lines. Record AI help in CHANGELOG.md instead.
* **Keep private material out** - no credentials, client information, internal notes or personal tool settings such as `.claude/`.

## Ownership and dependencies

The work belongs to Leapfrog Technology, so be careful about what is brought into it.

* **Licenses** - text and figures are CC BY 4.0 and code is Apache-2.0. The Leapfrog name and logo are covered by neither. See [NOTICE](NOTICE).
* **Outside material** - do not copy text, figures or code from elsewhere unless its license allows it and it is credited. Do not add material that belongs to another company, including the author's other work, without the author's approval.
* **Dependencies** - pin every one to an exact version, and check its publisher, source repository and release history before adding or upgrading it. Prefer adding none.
