# How Modern AI Works (LLM_articles_main)

This folder holds the article series, the site that presents it, and the notes we work from. The markdown files are the source of truth. The HTML pages are generated from them so they read and index well without JavaScript.

## Layout

Planning notes, outlines and discussion live outside this folder in `../planning/`, so this folder (the repo) holds polished content only.

The folder is arranged so it can become a standalone site or the start of a book without moving things around.

* **about.md** - what the series is for, who it is for, and who is behind it. Rendered on the landing page.
* **resources_index.md** - articles, key terms, and sources. Rendered to `resources.html`.
* **authored.md** - how the series was authored and which AI tools helped. Rendered to `authored.html`.
* **series.json** - the article list used to build the landing page and next links. Set `siteUrl` here once the site has a home.
* **articles/NN_slug/** - one folder per article, with `article.md`, `lab.md`, `lab.js`, `code/`, and the generated pages.
* **assets/** - shared CSS, the animated figures (`lf-figures.js`), small site script (`lf-site.js`), and a vendored copy of bitwrench.js.
* **tools/build.mjs** - the build. It needs Node 18 or later and nothing else.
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
