# How Modern AI Works (LLM_articles_main)

This folder holds the article series, the site that presents it, and the notes we work from. The markdown files are the source of truth. The HTML pages are generated from them so they read and index well without JavaScript.

## Layout

Planning notes, outlines and discussion live outside this folder in `../planning/`, so this folder (the repo) holds polished content only.

The folder is arranged so it can become a standalone site or the start of a book without moving things around.

* **about.md** - what the series is for, who it is for, and who is behind it. Rendered on the landing page.
* **resources_index.md** - articles, key terms, and sources. Rendered to `resources.html`.
* **authored.md** - how the series was authored and which AI tools helped. Rendered to `authored.html`.
* **series.json** - the reading order. Articles are listed by slug in the order they are read, and each part lists its slugs. Article numbers, part numerals, next links, the book's chapter order and the decision guide's links are all worked out from this list at build time by `tools/series.mjs`. To reorder the series, move entries here and run `npm run build`. Set `siteUrl` here once the site has a home.
* **articles/&lt;slug&gt;/** - one folder per article, named by slug only (for example `articles/transformers/`), so its web address never changes when the order does. Each holds `article.md`, `lab.md`, `lab.js`, sometimes `code/`, and the generated pages.

Article numbers are never typed by hand. In Markdown, write `Article {{n:rag}}` for another article's number, `{{n}}` for the article's own, or `{{title:rag}}` for its title, and put `<!-- articles-table -->` where a table of all articles should go. Glossary entries name their article by slug. Browser code reads the order from `assets/js/lf-series-data.js`, which the build writes.
* **assets/** - shared CSS, the animated figures (`lf-figures.js`), small site script (`lf-site.js`), and a vendored copy of bitwrench.js.
* **tools/build.mjs** - the build. It needs Node 18 or later and nothing else.
* **tools/book.mjs** - `npm run book` builds the whole series as a PDF (with Chrome or Edge) and an EPUB (with pandoc) in `exports/`, for print and e-readers.
* **tools/og-images.mjs** - makes the social share images in `assets/img/og/` with a local Chrome or Edge. Run it by hand when titles or summaries change.
* **index.html, resources.html** - generated pages.

## Building

The build reads the markdown, renders the figures to static SVG, and writes the HTML pages.

```bash
node tools/build.mjs
SITE_URL=https://example.com/how-ai-works node tools/build.mjs   # adds canonical links, sitemap.xml, robots.txt
```

To work on the site locally with live rebuilds:

```bash
npm install        # once, installs bitwrench (provides bwcli)
npm run dev        # builds, serves http://localhost:6573, rebuilds on every save
```

Edit any markdown, lab script, figure or CSS file and refresh the browser. `PORT=3000 npm run dev` uses another port. `npm run build` builds without serving.

## Writing conventions

These keep the blog copy, the site, and a future book in step.

* **Figures** - put `<!-- figure: name -->` on its own line. Figures live in `assets/js/lf-figures.js`. On the blog the marker is an invisible comment.
* **Labs** - put `<!-- lab: name -->` in `lab.md`, and mount into `#lab-name` from `lab.js`.
* **Tables after figures** - a table directly after a figure is folded under it on the site as "Show this figure as a table," and stays visible on the blog.
* **Voice** - plain and understated, a short paragraph after every heading, bold-topic bullets, no em-dashes.

## License

© 2026 Leapfrog Technology. Written by Manu Chatterjee, with help from AI tools (Claude, Gemini, Codex, Grok and local models); see `authored.md`.

* **Code** (lab scripts, code samples, build tools, site scripts and styles) - [Apache-2.0](LICENSE).
* **Content** (articles, lab text, figures, generated pages) - [CC BY 4.0](LICENSE-CONTENT.md).
* **Brand** - the Leapfrog name and logo are trademarks of Leapfrog Technology and are not covered by either license.

[NOTICE](NOTICE) says which files fall under which license. Every generated page starts with an HTML comment carrying the same credit, built from `copyright`, `aiContributors` and `licenses` in `series.json`.

## Publishing

This repository is public and holds only the articles, their lab code and the static site. The generated pages are committed, so GitHub Pages can serve the repo root as it is (`.nojekyll` stops Jekyll from touching it). Turn it on under Settings, Pages, "Deploy from a branch", `main`, `/ (root)`.

The private Leapfrog demo deploy (Docker image, login, Lilypad) lives in a separate private repository and builds from a copy of this one. Nothing in this repository depends on it.

## Analytics

Every page loads `assets/js/lf-analytics.js`, a small cookieless hook. It records page views, first use of each lab, Concepts and Terms explainers opened, book downloads, outbound links and pages read 75 percent of the way down. Where the events go is set in `series.json` under `analytics`:

* **none** - the default. Nothing leaves the browser; events collect in `window.lfEvents` for checking in the console.
* **plausible** - Plausible's Events API, with `domain` set to the site name registered there (and `endpoint` only for a self-hosted instance).
* **endpoint** - a JSON POST to a log drain of your own.

Nothing is sent from localhost, or when the browser sends Do Not Track or Global Privacy Control.

