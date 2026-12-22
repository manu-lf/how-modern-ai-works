# Changelog

All commits to this repository are made by Manu Chatterjee (`manu-lf`), who is responsible for every release. AI tools that helped with a change are credited here in plain words, like any other contributor. Commits themselves carry no AI attribution.

Each entry says what changed, who directed it, and which AI tools helped.

## Unreleased

Manu Chatterjee directed an editorial review. Codex (OpenAI) reviewed the articles, labs, glossary, mini-site, and book builds and recommended edits to the reading order, first-use definitions, author anecdotes, and publishing.

### Article 1 review fixes - 2026-12-22

Directed by Manu Chatterjee, who approved five fixes from a review of the new version. Article 1 now opens with the story and keeps the how-to-read notes to two sentences. Desk calculators are mentioned before the first large automatic machines, Claude Shannon is introduced at his first mention, the ten-times figure is stated as Manu's own experience, and three phrases that showed the wrong hover definition are reworded.

AI assistance: Claude (Anthropic) reviewed the article and made the edits.

### Article 1 retold as handing work to machines - 2026-12-22

Directed by Manu Chatterjee, from his talk track. Article 1's history section now runs from calculation by hand, through machines built for one job, machine code, programming languages and scripting, to stating intent in plain language. The who-does-what table and its figure now count down the jobs people do, three, two, one, none, with an asterisk on the cheeky last column, as in Manu's talk. Claude Shannon and the other people named in Articles 1 to 3, 16 and 18 are now introduced with a few words on who they were.

AI assistance: Claude (Anthropic) drafted the new section from Manu's notes and checked dates against published sources, for his review.

### Small diagrams on the terms page - 2026-12-21

Suggested and directed by Manu Chatterjee. 56 of the 127 entries in Concepts and Terms now have a small still diagram beside the definition, for the ideas a picture makes easier to see. They are drawn in `tools/termfigs.mjs` and placed by the build.

AI assistance: Claude (Anthropic) chose the terms and drew the diagrams for Manu's review.

### The other labs rebuilt as short exercises - 2026-12-21

Directed by Manu Chatterjee. The labs for Articles 6 and 8 to 21 now follow the same pattern as the early ones. Each has one or two experiments with a problem, what the reader controls, what to do, goals to meet, a hint and a worked solution. The earlier step-by-step views stay as optional extras where they show something the experiments do not. A shared exercise frame, `LF.exercise`, holds the buttons and goals. The articles' descriptions of their labs are updated to match.

AI assistance: Claude (Anthropic) designed, wrote and tested the new experiments for Manu's review.

### A menu for every lab - 2026-12-21

Directed by Manu Chatterjee, who suggested a side bar for choosing an experiment and asked for labs that are not too long. Every lab page now has a menu of its experiments with an estimated time for each, and shows one experiment at a time. On a phone the menu is a box at the top. Each experiment has its own address, and a reader can still show the whole lab on one page. The labs for Articles 1, 2, 3, 4, 5 and 7 are trimmed to about 150 words per experiment. The labs for Articles 6 and 21 have a numbered experiment for the menu to point to. The audit lists labs that run long, and the length limits are recorded in NORTHSTAR.md, REVIEWING.md and AGENTS.md.

AI assistance: Claude (Anthropic) built the menu and trimmed the labs for Manu's review.

### Early labs rebuilt as short exercises - 2026-12-21

Directed by Manu Chatterjee, who asked for labs that lead the reader in, make it clear what to do and what they control, and take only a few minutes. The labs for Articles 1, 2, 3, 4, 5 and 7 are now sets of short exercises. In most of them the reader sets something up, tests it against clear goals, and can ask for a hint or a worked solution. New exercises include writing rules for ELIZA, choosing what to tell a model, fixing a word-for-word translation, bringing down the bill for a long conversation, and choosing the checks that catch a misread invoice. The small language model in the Article 1 lab now blends its word counts, so a high temperature really does drift. The six articles' notes about their labs match, and the rules for labs in NORTHSTAR.md, REVIEWING.md and AGENTS.md now ask for clear controls, plain steps and about three minutes each.

AI assistance: Claude (Anthropic) rewrote the labs for Manu's review.

### Article 3 lab, problem first - 2026-12-20

Directed by Manu Chatterjee, from his review of the lab. Each of the four experiments now opens with an everyday problem, says what makes it hard and then shows the technique solving it, with the obvious rule running beside it so the reader can see where it fails. The fan experiment is now a design exercise: the reader writes the rules, sets where cold, warm and hot begin, tests the design on a working day against four goals, and can ask for a hint or a worked solution. Every experiment in all 21 labs now opens by saying what the reader will be doing and what the method is for. These rules for labs are recorded in NORTHSTAR.md, REVIEWING.md and AGENTS.md.

AI assistance: Claude (Anthropic) rewrote the lab for Manu's review.

### Article 1 title, AGENTS.md and llms.txt - 2026-12-20

Directed by Manu Chatterjee. Article 1 is now titled "Introduction and Backstory of Modern AI", without the second half. Its web address is unchanged. A new `AGENTS.md` tells AI tools how to work on this repository, and the build now writes an `llms.txt` that describes the site and its articles for other language models.

AI assistance: Claude (Anthropic) made the changes for Manu's review.

### Book footer and copyright page - 2026-12-20

Directed by Manu Chatterjee. Every page of both PDFs after the cover now carries a footer with the series title, lftechnology.com and the page number. The copyright page sets out the notice, version and date, sharing terms and where to find the latest version. The site footer and the book no longer name the open-source libraries used in the build. Those stay in the build documentation, NOTICE and the page about how the series was authored.

AI assistance: Claude (Anthropic) made the changes for Manu's review.

### Feedback button on by default - 2026-12-20

Directed by Manu Chatterjee. The feedback button now shows for every reader, set by `feedback.default` in `series.json`. Anyone can turn it off for their own browser on `feedback.html`, and no cookie is set until they do. Notes still stay in the reader's browser until they email or download them.

AI assistance: Claude (Anthropic) made the change for Manu's review.

### Reviewer guide - 2026-12-20

Directed by Manu Chatterjee. A new `REVIEWING.md` tells human and AI reviewers who the articles are for, how the three tracks work, what plain language and an understated voice mean here, why the asides matter, and what to check in each article. NORTHSTAR.md links to it, and now states the purpose and tracks in Manu's words. Both carry the rule that a term is introduced properly once, where the series first uses it, and not defined again later. The editorial audit now lists terms used before they are introduced and terms that may be defined again.

AI assistance: Claude (Anthropic) drafted it for Manu's review.

### Code scanning, secret scanning and Dependabot - 2026-12-20

Directed by Manu Chatterjee. A CodeQL workflow (`.github/workflows/codeql.yml`, actions pinned by commit SHA) scans the JavaScript, the Python examples and the workflows on each push and pull request and monthly, skipping vendored files. A quiet Dependabot config covers npm and GitHub Actions monthly, with one grouped pull request per ecosystem and exact versions kept exact. On the repository, Dependabot alerts, Dependabot security updates and private vulnerability reporting were turned on; secret scanning and push protection were already on. A short SECURITY.md says how to report a problem.

AI assistance: Claude (Anthropic) set these up for Manu's review.

### quikdown 1.3.8 and exact pinning - 2026-12-20

Directed by Manu Chatterjee. The vendored quikdown moved from 1.2.0 to 1.3.8, checked against its npm integrity hash; it fixes a missing paragraph tag after headings and stray closing tags at the end of some articles. The multi-paragraph blockquote problem remains in 1.3.8, so the build keeps its workaround, and it was reported upstream. Every dependency is now pinned to an exact version: bitwrench 2.1.16 in package.json with `save-exact` in `.npmrc`, GitHub Actions by commit SHA, Node 20.20.2, and pandoc 3.1.12.1 checked against its SHA-256 in CI.

AI assistance: Claude (Anthropic) made the upgrade and the pinning for Manu's review, and filed the upstream issues at Manu's request.

### Phone and tablet layout fixes - 2026-12-20

Directed by Manu Chatterjee. Every page was checked at 360, 414, 768, 1024 and 1280 pixels wide. On phones the header links now wrap onto their own line, without the lftechnology.com link, which stays in the footer; on tablets the series name leaves the header so it fits on one line. Hover definitions no longer push the page sideways and stay on screen near the edges. The home page comparison table fits a phone, long inline code names wrap, and figures keep their labels legible on phones (about 9 pixels at the smallest, instead of 4) by scrolling sideways, with a short hint under each.

AI assistance: Claude (Anthropic) found and fixed these for Manu's review.

### North star file - 2026-12-20

Directed by Manu Chatterjee. A new `NORTHSTAR.md` holds the series' four pillars (purpose, narrative, reader continuity, voice), its readers and what each way of reading delivers, a one-line job for every article, what the series is not, rules for timeless and dated content, and a decision log. The README links to it and the editorial audit reads its pillars from it.

AI assistance: Claude (Anthropic) drafted it for Manu's review.

### Accuracy qualifiers from the GPT Astra review - 2026-12-20

Directed by Manu Chatterjee. Thirteen statements were qualified after the GPT Astra (OpenAI) review of December 20: transformers as nearly universal rather than universal (1), temperature zero as steadier but not guaranteed identical (1, glossary, explainer), what the application sends as the only way in, with the messages array as one example (1, figure), a model reflecting its training data along with its design and training (2), inference costs adding up at scale (2), random forests' random feature selection (3), embeddings refined by context (4), newer ways of encoding position (4), more than context length behind what models learned (4), caching and trimming in the cost of context (5), cheaper fine-tuning methods (6), MCP's data and prompt templates alongside tools (9), A2A as a boundary rather than a privacy guarantee (12), the agent table labelled as illustrative decisions (14), and the OpenTelemetry AI conventions as still settling (20).

AI assistance: Claude (Anthropic) made the edits for Manu's review. GPT Astra (OpenAI) identified them.

### Editorial audit before each check-in - 2026-12-20

Directed by Manu Chatterjee. A new advisory report, `tools/audit.mjs` (`npm run audit`, or `npm run precheck` together with the private-material check), checks each article for a stated audience and outcome, the author's own asides, and dated facts without an "as of" date. It never blocks a commit.

AI assistance: Claude (Anthropic) wrote the audit for Manu's review.

### Essentials edition of the book - 2026-12-20

Directed by Manu Chatterjee. `tools/book.mjs` now also prints an essentials edition, `how-modern-ai-works-essentials.pdf`, with only the opening of each article (above the essentials divider, or above the first section where an article has no divider yet). The book page offers it as a third download, and the book check and release manifest include it. This is a reading test while the content changes, not a finished edition.

AI assistance: Claude (Anthropic) changed the build for Manu's review.

### Home page intro and comparison table, skim split trial - 2026-12-19

Directed by Manu Chatterjee. The home page now opens with what the collection is, three ways to read it (skim, go deep, hands-on) and a comparison table, followed by the experiments. As a trial, Articles 1 and 2 are reordered so the main ideas and key diagrams come first, followed by a quiet divider ("That's the essentials. The rest is how it works under the hood.", marked `<!-- essentials-end -->` in the Markdown) and the depth below. The text was reordered, not rewritten. Feedback emails now have a searchable subject prefix.

AI assistance: Claude (Anthropic) drafted the copy and reordered the two articles for Manu's review.

### Home page copy, private-material guard - 2026-12-19

Directed by Manu Chatterjee. The home page has a new lede, a "See it before you read about it" lead-in to the experiments, a shorter introduction, and six reading paths, including new "Practical AI and security" and "Agents and AI coworkers" paths. The "What you will get" band was removed. A new check, `tools/checkrepo.mjs` (`npm run check-repo`), fails if private material or a secret would be committed or published, and the publish workflow now runs it twice.

AI assistance: Claude (Anthropic) drafted the copy from Manu's notes for his approval and wrote the check.

### Review feedback tool - 2026-12-19

Directed by Manu Chatterjee. With `?feedback=true`, every page gets a feedback button that captures the visible screen and saves a note (time, site version, full URL, scroll position, nearest heading, selected text, comment, screenshot) in the browser. A new, unlisted `feedback.html` lists the notes, downloads the latest or all as JSON or Markdown, emails them and clears them, and turns the button on or off. The screenshot uses html2canvas-pro 2.6.6 (MIT), vendored in `assets/vendor/` with its license.

AI assistance: Claude (Anthropic) built the tool and checked the library's provenance for Manu's review.

### Provenance metadata, release manifest, 1.0 checklist - 2026-12-19

Directed by Manu Chatterjee. Provenance is now built into every format: page metadata and Schema.org identifiers, PDF information and XMP metadata (`tools/pdfmeta.mjs`), EPUB Dublin Core with a persistent `urn:uuid` publication id, metadata inside every figure SVG, SPDX license headers on project code, and a hashed `release-manifest.json` written with the book (`tools/manifest.mjs`). The README now states the editorial principle (every article worth reading even if the reader never becomes a customer) and what 1.0 needs. Text watermarking is not built in yet.

AI assistance: Claude (Anthropic) built the provenance layers and wrote the docs for Manu's review. The 1.0 list and the layer plan came from a GPT Astra (OpenAI) review Manu shared.

### Home page experiments, Labs page, reader-goal paths - 2026-12-19

Directed by Manu Chatterjee. A second outside review, by GPT Astra (OpenAI), read the site as an executive, an engineering director and a prospective client. These changes come from the parts we agreed with.

* **Home page** - a "Try it yourself" band right under the hero with three two-minute labs (the RAG travel policy, ELIZA, the decision guide), a line saying the labs need no install, account or API key, and hero buttons for trying an experiment, reading, and choosing an approach.
* **Reading paths** - five paths by reader goal (ten minutes, evaluating an investment, understanding the technology, running AI in production, building), with times worked out from the articles' word counts.
* **Labs page** - new `labs.html`, every lab grouped by part with the experiments inside it and a note on what runs in the browser. "Labs" is in the top nav, and "Index" is now "Resources".
* **Staircase** - the figure caption and the decision guide now say the steps are not a maturity scale.
* **Cleanups** - the authorship page has real text in place of its placeholders, the bios start with capitals, the repeated byline under each article header is gone on the site, and Article 17 marks "the more common failure" as experience.

AI assistance: Claude (Anthropic) made the changes for Manu's review.

### Review fixes from the Codex editorial review, analytics hook - 2026-12-19

Directed by Manu Chatterjee, who chose which review findings to act on. Codex (OpenAI) wrote the editorial review these fixes come from (December 18), covering the reading map, the book build and overstated wording.

* **Reading map** - the decision guide's article numbers, "seventeen articles", the About page and two chapter openings now use the series tokens, so they follow `series.json`. Reading paths in `series.json` list slugs, and the builder path is "all".
* **Book** - EPUB links to Concepts and Terms go to the appendix, the "hover or tap" directions are reworded for print, the contents fit on one page, each chapter's lab address sits under its byline, and stray blank pages are gone.
* **Publish checks** - new `tools/checkbook.mjs` (`npm run check-book`) fails the CI build if a download is missing or the EPUB has a broken link, missing image, website-only link or wrong chapter count. The Pages workflow no longer copies `tmp/`.
* **Wording** - about twenty claims narrowed to what the example or evidence shows, keeping the understated voice (memory between requests, "sources come almost for free", "most widely used agent", the 95 percent example, the model-upgrade release rule, and others).
* **Analytics** - new `assets/js/lf-analytics.js`, a cookieless hook on every page (page views, first lab use, explainer opens, book downloads, outbound links, read 75 percent). It sends nothing until `series.json` "analytics" names a provider, never on localhost, and never when Do Not Track or Global Privacy Control is on.
* **Dates** - build dates are stamped in Pacific time.

AI assistance: Claude (Anthropic) made the changes for Manu's review.

### Version number, book copyright page - 2026-12-19

Directed by Manu Chatterjee. The version in `package.json` (0.1.0) is now the single source: it shows in small type in every page footer and on the book's second page. That page now carries the title, author, publisher, version and date, the Leapfrog Technology copyright, both licenses with links, the trademark notice, a suggested attribution line, the AI contributors and a currency disclaimer. The EPUB rights field carries the version too. The Book page tagline and the staircase labels ("History", "How models learn") were also updated.

AI assistance: Claude (Anthropic) made the changes for Manu's review.

### Expandable explainers on Concepts and Terms - 2026-12-19

Directed by Manu Chatterjee. Thirty foundational terms on the Concepts and Terms page now have an "Explain from the start" panel under the short definition, collapsed by default. Each one assumes no technical background (API starts from what programs and functions are, then requests, responses and REST) and many carry a figure. The text lives in `assets/data/explainers.md`, one "## Term" section per entry, so more can be added without touching code. Two new figures, `apicall` and `tokenbits`.

AI assistance: Claude (Anthropic) wrote the explainers and figures for Manu's review.

### AI coworker term and Bots section - 2026-12-19

Directed by Manu Chatterjee, who set the framing. Concepts and Terms has a new "AI coworker" entry (a persistent agent with its own identity, always on, many requesters, memory, priced like a hire, in contrast to an agent started for one job) and a "bot" entry noting that bot is the everyday word for one. The Bots article has a new section, "From bot to AI coworker", with product examples checked against each company's announcement: OpenAI Dots, xAI Grok Bot, Anthropic Claude Duet and OpenClaw.

AI assistance: Claude (Anthropic) drafted the entries and section and verified the product names for Manu's review.

### Book page, nav link and branded cover - 2026-12-19

Directed by Manu Chatterjee. The site has a new Book page (`book.html`) with the cover, PDF and EPUB download buttons and the contents by part, and "Book" is now in the top nav on every page. The home page lede links to it. A new `tools/cover.mjs` draws a Leapfrog-branded cover (dark background with green glow, white logo, the parts, and a rising staircase of all the articles in reading order) and renders it for the PDF as a full-bleed first page, for the EPUB as its cover image, and for the Book page. The cover follows `series.json`, so it updates when articles are added or reordered.

AI assistance: Claude (Anthropic) designed the cover and built the page for Manu's review.

### New opening order, two new history articles, reorder-proof structure - 2026-12-19

Directed by Manu Chatterjee. The series now opens with four history articles in Part I, "How We Got Here": the backstory (Shannon to ELIZA), a new "Neural Networks and Deep Learning" (skippable, from the perceptron to AlexNet and GPUs), a new "The Quiet Decades" (the AI winters, then fuzzy logic, hidden Markov models, naive Bayes, support vector machines, decision trees, random forests and boosting, and why they are still used), and transformers. The old Part I becomes Part II, "Foundations," and the series has 21 articles in six parts.

* **New articles** - both are in Manu's voice with references, figures (`neuron`, `layers`, `nntimeline`, `winters`, `classicml`) and labs. The neural networks lab sets a neuron's weights by hand and trains a small network by backpropagation in the page. The Quiet Decades lab has a fuzzy fan controller, a hidden Markov model reading machine states (Viterbi), a naive Bayes spam filter you can correct, and nearest neighbors, a decision tree and a margin classifier on points you place. Sixteen glossary terms were added.
* **Backstory** - a new aside on rule-based systems, expert systems and fuzzy logic, and pointers to the new articles.
* **Transformers** - a new section, "Why 2017, and not 1987," on GPUs, TPUs and web-scale text making attention affordable to try.
* **Reordering is now a one-place change** - article folders are named by slug only (`articles/transformers/`), so web addresses no longer change with the order. `series.json` lists articles and parts by slug in reading order, and the new `tools/series.mjs` works out every number, part numeral and next link at build time. Markdown cross-references use `{{n:slug}}` tokens, the glossary names articles by slug, the resources page's article table is generated, and browser code (the decision guide, the ladder figure) reads the order from the generated `assets/js/lf-series-data.js`. The book and export tools follow the same order.

AI assistance: Claude (Anthropic) drafted the two articles, figures and labs, and restructured the build for Manu's review.

### New Article 2 on transformers, references across the series - 2026-12-19

Directed by Manu Chatterjee. A new Article 2, "How Transformers Work: Attention, Translation and Learning From Context," sits between the backstory and conversations. It covers the history of machine translation from the 1954 Georgetown-IBM demonstration to "Attention Is All You Need," why translation is more than swapping words (word order, gender and agreement, Turkish's genderless pronoun, Hawaiian reduplication, Chinese characters), how attention works step by step, and how longer context and deeper learning led to inferred knowledge. It has three new figures (`mtarc`, `wordorder`, `attention`) and a lab with three parts: word alignment across five languages, an attention explorer, and the attention arithmetic with a query you set. Four glossary terms were added (attention, backpropagation, machine translation, softmax).

Articles 2 to 18 are now 3 to 19. Their folders, share images, cross-references, the glossary's article numbers, the decision guide's links and the ladder figure were renumbered to match. Nothing had been published, so no redirects were needed.

Every article now ends with "References and further reading" in one style, with papers first in order of publication, followed by documentation. Citations were checked and completed with volumes, pages and links where available. Article 1 now cites Rumelhart, Hinton and Williams (1986) on backpropagation, and Article 19 adds "Key papers along the way," a short timeline from Markov (1913) to ReAct (2023).

AI assistance: Claude (Anthropic) drafted the article, figures and lab and did the renumbering for Manu's review.

### Article 1 retitled, book downloads, CI publishing - 2026-12-19

Directed by Manu Chatterjee. Article 1 is now "Introduction and Backstory of Modern AI: From Shannon and ELIZA to Language Models". Its folder and web address are unchanged, so existing links still work. The home page links to the book as a PDF and an EPUB, served from `downloads/`. A new GitHub Actions workflow (`.github/workflows/pages.yml`) builds the site and the book on every push to main, with the Pages address as the site URL, and publishes both to GitHub Pages, so the book is never built by hand. The link checker allows `downloads/` to be missing locally.

AI assistance: Claude (Anthropic) made the changes and wrote the workflow for Manu's review.

### Book edition, PDF and EPUB - 2026-12-19

Directed by Manu Chatterjee, for the marketing team. A new `npm run book` (`tools/book.mjs`) builds the whole series as one book in `exports/`. The PDF, about 200 pages and printed by headless Chrome or Edge, has a cover, copyright and license page, contents by part, part dividers, every article with its figures shown still, asides printed open, and a Concepts and Terms appendix. The EPUB is built by pandoc from the Markdown export, with the figures as images and the same appendix. Hover definitions and lab widgets stay on the website, and lab links become web addresses once `siteUrl` is set.

AI assistance: Claude (Anthropic) built the book tool for Manu's review.

### Series intro, home page lede, SEO - 2026-12-19

Directed by Manu Chatterjee. Article 1 now opens more slowly, from Manu's wording: what the series is, who it is for, the labs for technical readers, the Concepts and Terms dictionary, and a lead-in to the brief history. On the home page, a fuller lede under the hero replaces the numbers strip. Every page now gets a search-length title and description, with the longer versions kept for social cards. Pages also get Open Graph and Twitter card tags with a 1200 by 630 share image, and structured data: TechArticle with breadcrumbs for articles, LearningResource for labs, a DefinedTermSet for the terms page, and WebSite, Organization, Person and CreativeWorkSeries on the home page. When `siteUrl` is set, the build also writes canonical links, absolute image URLs, `sitemap.xml` with last-changed dates, `robots.txt` and an RSS feed. The share images are made by `tools/og-images.mjs`, which uses a local Chrome or Edge in headless mode and is run by hand when titles change.

AI assistance: Claude (Anthropic) drafted the copy and built the SEO and share-image tooling for Manu's review.

### Shannon and Markov before ELIZA - 2026-12-18

Directed by Manu Chatterjee. Article 1 has a new section, "Before ELIZA, chains of letters and words". It covers probability and information theory, Markov's 1913 letter counts in *Eugene Onegin*, and Shannon's 1948 ladder of approximations to English, from random letters to word-like groupings to chains of words. A new figure shows the ladder with samples made from the article's own text. The lab has a new first section where readers build the chains themselves from Article 1 or from text they paste in. The build can now pass an article's prose to its lab (`article_text: true` in the lab's front matter). New glossary entries cover probability, information theory and Markov chain, and the Shannon and Markov papers were added to further reading.

AI assistance: Claude (Anthropic) drafted the section, figure and lab for Manu's review.

### Lab text tightened - 2026-12-18

Directed by Manu Chatterjee. The text around every lab was reread to match the plainer articles: jargon explained where it first appears (word embeddings, rank fusion, the database-command attack, model name aliases), stock AI phrasing removed, and the article 15 wording carried over. Lab pages now get hover definitions too, and the glossary now recognizes "Model Context Protocol" and "Agent2Agent" spelled out. The interactive parts of the labs are unchanged.

AI assistance: Claude (Anthropic) drafted the edits for Manu's review.

### Hover definitions everywhere, Concepts and Terms page - 2026-12-18

Directed by Manu Chatterjee. Hover definitions are now automatic: the build wraps the first use of every glossary term in each article where it appears, so later articles carry reminders of earlier ideas. An article can still require a term (`terms:`) or opt out of one (`noterms:`). Each glossary entry now records the article that introduces it, and 21 new entries were added (model, training, ELIZA, ELIZA effect, assistant role, API key, schema, RAG, latency, pull request, diff, version control, unit test, coverage, regression, rubric, allowlist, audit trail, DevOps, CI, observability). A new Concepts and Terms page (`terms.html`), built from the glossary with bitwrench, lists every term A to Z with a filter box, the introducing article and the other articles that use it. It is linked from the site header, the footer and the home page. The hand-kept terms list on the Index page now points there.

AI assistance: Claude (Anthropic) built the page and the build changes and wrote the new definitions for Manu's review.

### Plain-language pass, all articles - 2026-12-18

Directed by Manu Chatterjee. Every article was reread from an outsider's point of view and edited for a business reader, following Manu's voice notes (plainer sentences, no stock AI phrasing) and his framing that a model takes tokens in and puts tokens out. New terms are explained the first time they appear, and later articles carry short reminders of concepts from earlier ones, with the article number to go back to. Article 1 gained an "ELIZA, step by step" walkthrough that matches the lab's rules. Article 6 now presents MCP as a special case of tool calling. Payloads, figures, labs and code are unchanged, and cross-references between articles were checked. New glossary entries cover chatbot, prompt, fine-tuning, metadata, protocol, OAuth, service account, deterministic, idempotent, shell and repository, and several existing definitions were made plainer.

AI assistance: Claude (Anthropic) drafted the edits for Manu's review.

### Plain-language rewrite, sample article - 2026-12-18

Directed by Manu Chatterjee. Article 5 (Tool Calling) rewritten for a business reader at about a 10th-grade level: everyday words for "tool", "function" and "arguments" up front, shorter sentences, and plainer wording throughout, with the payloads, figures, asides and lab unchanged. New plain hover definitions for tool, function and arguments in `assets/data/glossary.json`, and plainer ones for tool call and middleware. Fixed the hover-term builder, which could wrap words inside tags it had just added and stopped looking once it met its first term.

AI assistance: Claude (Anthropic) drafted the rewrite and the build fix for Manu's review.

### Home page redesign - 2026-12-18

Directed by Manu Chatterjee. A full landing page replaces the plain card grid: a plain-language hero, a series-at-a-glance strip, what readers get, three reading paths (leaders, builders, just curious), the series staircase with a plain summary for each part, cards with reading time and a lab tag, "inside every article", author and publisher, and a contact call to action. Card and part summaries in `series.json` are rewritten for a business reader, and the home content lives in a new `home` block there. The home page is built with bitwrench objects rendered to static HTML.

AI assistance: Claude (Anthropic) designed and built the page and wrote the copy for Manu's review.

## 0.1.0 - 2026-12-18 (baseline)

Directed, reviewed and committed by Manu Chatterjee (manu-lf).

First commit of the series as it stood on 2026-12-18: 18 interactive articles with labs, the build tools and the static site, ready for GitHub Pages. The Leapfrog demo deploy (server, login, Lilypad) moved to a separate private repo.

Added licenses (Apache-2.0 for code, CC BY 4.0 for content, Leapfrog brand excluded) with LICENSE, LICENSE-CONTENT.md and NOTICE, a provenance comment at the top of every generated page, and a placeholder "How this article series was authored" page.

AI assistance: Claude (Anthropic) helped draft and edit the articles and labs, build the site, figures and tooling, set up this repository and add the licenses. The series as a whole also drew on Gemini, Codex, Grok and local AI models; `authored.md` covers who did what.
