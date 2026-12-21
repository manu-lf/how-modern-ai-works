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
* **AGENTS.md** - notes for AI tools that work on this repository.
* **llms.txt** - a summary of the site and its articles for language models that read or cite it. Generated from `series.json` by the build.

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

## Editorial principle

Every article must be worth reading even if the reader never becomes a Leapfrog customer. The series explains the technology and answers the questions readers actually have. It does not sell Leapfrog services, gate the book or labs behind a form, or turn examples into success stories. The trust it earns comes from the teaching.

## North star

The series' purpose, readers, chapter spine, non-goals, rules for dated content and decision log are in [NORTHSTAR.md](NORTHSTAR.md). Read it before rewriting, adding, splitting or combining an article.

## What 1.0 needs

The end-of-year release is a first edition, coherent and technically sound, with the understanding that a living publication keeps changing. Before tagging 1.0:

* **Accuracy** - all 21 articles reviewed for technical accuracy and consistency.
* **Labs** - every lab works and says clearly what runs in the browser and what is a prepared example.
* **Onboarding** - the home page experiments and reading paths in place.
* **The author's voice** - personal observations from Manu's own work added where they help.
* **References** - references, cross-links and glossary entries checked.
* **Book** - the PDF and EPUB complete and passing `npm run check-book`.
* **Authorship** - the page on how the series was written and the AI tools used, finished.
* **Licensing** - licensing, attribution and version information clear on the site, in the book and in the release manifest.

Everything after that can change continuously.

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

The site's real home will be a page on lftechnology.com. GitHub Pages is a preview copy.

* **One base URL** - set `siteUrl` in `series.json` to the final address, for example `https://www.lftechnology.com/how-modern-ai-works`. It is used only where a full address is required: canonical links, share images, the sitemap, the feed, the structured data, the book's lab links and the release manifest. When it is set it wins everywhere, so the GitHub Pages copy also points search engines at the real home.
* **Everything else is relative** - links, scripts, styles, images and lab data inside the pages are relative paths, so the built files work unchanged in any folder on any host. A check of the built site with a test base URL found no absolute or root-relative links inside the pages.
* **Deploying elsewhere** - run `npm run book` (which also builds the site), then copy the repository root without `.git`, `.github`, `exports`, `node_modules`, `tmp` and `.claude`, the same set the Pages workflow excludes. `robots.txt` only takes effect at the root of a domain, so on a subfolder the sitemap needs to be listed in the domain's own `robots.txt` or submitted to search engines directly.
* **GitHub Pages** - `.github/workflows/pages.yml` builds the site and book on every push to `main` and publishes them. Its Pages address is used as the base URL only while `siteUrl` is empty.

The private Leapfrog demo deploy (Docker image, login, Lilypad) lives in a separate private repository and builds from a copy of this one. Nothing in this repository depends on it.

## Keeping private material out

Working notes, review drafts and background material live outside this repository, in the parent folder or in `tmp/`, and `.gitignore` covers them. Run `npm run check-repo` before committing: it lists anything private that git would pick up (tmp, notes, background files, Claude settings, keys, office documents, CVs) and anything that looks like a secret, and fails if it finds one. The publish workflow runs the same check on the repository and again on the exact files it is about to put online.

## Dependencies

Every third-party dependency is pinned to an exact version, and checked for provenance (publisher, source repository, release history) before it is added or upgraded.

* **Vendored in the repo** - bitwrench 2.1.16 (`assets/js/bitwrench.umd.min.js`), quikdown 1.3.8 (`tools/quikdown.mjs`, with its npm integrity hash in the header) and html2canvas-pro 2.6.6 (`assets/vendor/`). The build needs no npm install.
* **npm** - bitwrench 2.1.16 exactly, only for `bwcli serve`. `.npmrc` sets `save-exact`, and `package-lock.json` records integrity hashes.
* **CI** - GitHub Actions are pinned to commit SHAs, Node to 20.20.2, and pandoc to 3.1.12.1, downloaded from its release page and checked against its SHA-256.
* **Security checks** - CodeQL code scanning, GitHub secret scanning with push protection, Dependabot alerts and security updates, and a quiet Dependabot config (monthly, one grouped pull request per ecosystem). Dependabot cannot see the vendored files or pandoc, so those are upgraded by hand. See [SECURITY.md](SECURITY.md).

## Before each check-in

Run `npm run precheck`. It runs the private-material check, which fails if something private would be committed, and then an editorial audit, which is advisory and never blocks. The audit asks three questions of every article and writes the details to `tmp/audit-report.md`:

* **Outcome** - does the article say who it is for and what a reader can decide or do afterwards (`audience:` and `outcome:` in its front matter, checked against the readers in NORTHSTAR.md), and does it carry the author's own point of view ("From the field" asides)?
* **Timeless or dated** - are model names, prices, sizes and time-relative words like "currently" either avoided or dated with "as of"?
* **Terms** - is any dictionary term used before the article that introduces it, or defined again in a later one? This is a pattern match, so expect some false alarms.

## Review feedback

A feedback button sits in the header of every page. It captures the visible screen and opens a small panel for a comment. Notes stay in the reader's browser until they choose to email or download them, and nothing is sent automatically. `feedback.html` lists the notes and downloads, emails or clears them.

The settings are in `series.json` under `feedback`:

* **`default`** - `"on"` shows the button to every reader, and `"off"` hides it unless someone turns it on.
* **`email`** - the address filled in when a reader emails their notes.

A reader can switch the button off or on for their own browser on `feedback.html`, or by adding `?feedback=false` or `?feedback=true` to any address. Their choice is kept in a cookie for a year. No cookie is set until they choose.

## Analytics

Every page loads `assets/js/lf-analytics.js`, a small cookieless hook. It records page views, first use of each lab, Concepts and Terms explainers opened, book downloads, outbound links and pages read 75 percent of the way down. Where the events go is set in `series.json` under `analytics`:

* **none** - the default. Nothing leaves the browser; events collect in `window.lfEvents` for checking in the console.
* **plausible** - Plausible's Events API, with `domain` set to the site name registered there (and `endpoint` only for a self-hosted instance).
* **endpoint** - a JSON POST to a log drain of your own.

Nothing is sent from localhost, or when the browser sends Do Not Track or Global Privacy Control.

## Provenance

Each release records where its material came from, so correct attribution is easy and copies can be traced back. The text is openly licensed, so the aim is recognition, not restriction.

* **Web pages** - canonical URLs, a license link, `dcterms` tags and Schema.org metadata with the author, publisher, dates, license, version and an identifier made from the publication id and the article's slug.
* **PDF** - a full information dictionary and an XMP packet (Dublin Core, rights, license URL, edition and publication id), added by `tools/pdfmeta.mjs`.
* **EPUB** - Dublin Core metadata with the same persistent `urn:uuid` identifier (`publicationId` in `series.json`), rights, description and contributors.
* **Figures** - every SVG carries `data-lf-figure` and a `<metadata>` element naming the series, the figure, the copyright, the license and the publication id.
* **Code** - project code files start with an SPDX license line and the copyright holder.
* **Release manifest** - `release-manifest.json`, built with the book, lists each article's id, URL, revision date and SHA-256 hashes of its sources, and hashes of the PDF and EPUB. It is generated in CI and not committed.

