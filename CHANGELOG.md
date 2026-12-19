# Changelog

All commits to this repository are made by Manu Chatterjee (`manu-lf`), who is responsible for every release. AI tools that helped with a change are credited here in plain words, like any other contributor. Commits themselves carry no AI attribution.

Each entry says what changed, who directed it, and which AI tools helped.

## Unreleased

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
