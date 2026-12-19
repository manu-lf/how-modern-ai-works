---
title: "How This Article Series Was Authored"
description: "Who wrote How Modern AI Works, which AI tools helped, and how the articles, figures and labs were made and checked."
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
---

# How This Article Series Was Authored

This series is written by Manu Chatterjee, VP of AI at Leapfrog Technology, and published by Leapfrog Technology. AI tools helped with drafting, editing, code, figures and labs. Every article was reviewed, and is owned, by its human author.

## AI contributors

These tools contributed to the series. The changelog in the series' source repository records each contribution as it was made.

* **Claude** (Anthropic)
* **Gemini** (Google)
* **Codex** (OpenAI)
* **Grok** (xAI)
* **Local AI models** running on the author's own hardware

## How the articles were written

Manu chose the topics, the order and the framing of each article, and directed and edited the writing. AI tools drafted and revised passages in his voice, built figures and labs, and reviewed the series for clarity, accuracy and overstated claims. Every article was read and approved by Manu before it was published.

## How the figures and labs were built

The site is plain HTML built from Markdown by a small Node.js script, with pages and figures written in [bitwrench.js](https://www.npmjs.com/package/bitwrench). Figures are drawn as SVG when the site is built and animate in the browser. Each lab is ordinary JavaScript in its article's folder and runs entirely in the browser, with no model calls and nothing sent to a server. The book is printed to PDF with headless Chrome and converted to EPUB with pandoc.

## How the content was checked

The facts in each article come from the sources listed at its end. AI tools helped check dates, figures and product details against those sources and against each company's own announcements, and product descriptions are as of the edition date. Every build checks each internal link, and the book build checks the EPUB's links, images and chapters before anything is published. Outside reviews of the full series are recorded in the changelog, along with the changes that came from them.

## Licenses

The text and figures are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). You may share and adapt them with credit to Leapfrog Technology. The code (lab scripts, samples and build tools) is licensed under [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0). The Leapfrog name and logo are trademarks of Leapfrog Technology and are not covered by either license.
