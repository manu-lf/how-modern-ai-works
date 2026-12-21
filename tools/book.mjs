#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * book.mjs - the whole series as one book, for print and e-readers.
 *
 *   npm run book                     # PDF and EPUB
 *   node tools/book.mjs --pdf        # PDF only
 *   node tools/book.mjs --epub       # EPUB only
 *   node tools/book.mjs --base https://example.com/how-ai-works
 *
 * Writes, under exports/ (gitignored):
 *   book/how-modern-ai-works.html   the book as one HTML page (the PDF source)
 *   how-modern-ai-works.pdf         printed from that page by headless Chrome or Edge
 *   how-modern-ai-works.epub        built by pandoc from the Markdown export
 *
 * The book holds the articles only, in order and grouped by part, with a
 * cover, a contents page, a Concepts and Terms appendix and a colophon.
 * Labs are interactive, so they stay on the website: links to them become
 * plain web addresses when a base URL is known (--base or siteUrl in
 * series.json), and plain text otherwise.
 *
 * Figures are the same SVG the site uses, shown in their finished state with
 * the animations switched off. Hover definitions are dropped from the text,
 * since the appendix carries every definition. Optional asides are printed
 * open. The "show this figure as a table" copies are left out.
 *
 * Needs: Node 18+, Chrome or Edge for the PDF, pandoc for the EPUB.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadSeries } from './series.mjs';
import { renderCovers } from './cover.mjs';
import { writePdfMeta } from './pdfmeta.mjs';
import { writeManifest } from './manifest.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'exports');
const BOOK_DIR = path.join(OUT, 'book');
const NAME = 'how-modern-ai-works';
// The essentials edition: only the top of each article, above the "essentials" divider
// (<!-- essentials-end --> in the Markdown), or above the first section where there is none yet.
const SKIM_NAME = 'how-modern-ai-works-essentials';
let SKIM = false;
const series = loadSeries();
const GLOSSARY = series.glossary;

const args = process.argv.slice(2);
const baseIdx = args.indexOf('--base');
// siteUrl in series.json (the real home) wins; --base and SITE_URL are fallbacks for previews.
const BASE = (series.siteUrl || (baseIdx >= 0 ? args[baseIdx + 1] : process.env.SITE_URL) || '').replace(/\/$/, '');
const wantPdf = !args.includes('--epub') || args.includes('--pdf');
const wantEpub = !args.includes('--pdf') || args.includes('--epub');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function which(...names) {
  for (const n of names) {
    if (path.isAbsolute(n)) { if (fs.existsSync(n)) return n; continue; }
    try { return execFileSync('which', [n], { encoding: 'utf8' }).trim(); } catch { /* not found */ }
  }
  return '';
}
const CHROME = process.env.CHROME || which('google-chrome', 'chromium', 'chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge');
const PANDOC = which('pandoc');
const year = (series.copyright || '').match(/\d{4}/)?.[0] || String(new Date().getFullYear());

// Build the site first, so the book uses the current pages and figures.
execFileSync(process.execPath, [path.join(ROOT, 'tools/build.mjs')], { stdio: 'ignore', env: { ...process.env, ...(BASE ? { SITE_URL: BASE } : {}) } });

// The cover, drawn from the series order (tools/cover.mjs).
// Version comes from package.json, the date from the build.
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
// Dates are Pacific time, where the author works (override with LF_TZ).
const EDITION_DATE = new Date().toLocaleDateString('en-CA', { timeZone: process.env.LF_TZ || 'America/Los_Angeles' });
// Website-only directions in the articles, reworded for print and e-readers.
const PRINT_HOVER = /In the articles, a word with a dotted underline[\s\S]*?if you are curious\./;
const PRINT_HOVER_TEXT = 'In this book, the terms are defined in the Concepts and Terms appendix at the back, and the shaded boxes are optional detail.';
const COVER_PRINT = path.join(BOOK_DIR, 'cover-print.png'), COVER_EBOOK = path.join(BOOK_DIR, 'cover-ebook.png');
if (CHROME) renderCovers(series, CHROME);
const articles = series.articles.filter((a) => a.folder);
const byFolder = Object.fromEntries(articles.map((a) => [a.folder, a]));
const ch = (a) => `ch-${String(a.n).padStart(2, '0')}`;

// ------------------------------------------------------------ one chapter
function chapter(a) {
  const html = fs.readFileSync(path.join(ROOT, 'articles', a.folder, 'index.html'), 'utf8');
  const title = (html.match(/<h1>([\s\S]*?)<\/h1>/) || [])[1] || esc(a.title);
  const dek = (html.match(/<p class="lf-dek">([\s\S]*?)<\/p>/) || [])[1] || '';
  let body = (html.match(/<article class="lf-prose">([\s\S]*?)<\/article>/) || [])[1] || '';
  if (SKIM) {
    const cut = body.indexOf('<div class="lf-essentials-end"');
    const at = cut >= 0 ? cut : body.search(/<h2[ >]/);
    if (at > 0) body = body.slice(0, at) + `<p class="bk-skim-more">${esc(series.essentialsEnd || '')} The full article is in the complete edition and on the series website.</p>`;
  }
  body = body
    .replace(/<p><em>Article \d+ of [^<]*<\/em><\/p>/, '')                             // byline, shown in the chapter head
    .replace(/<span role="tooltip"[^>]*class="lf-tip">[\s\S]*?<\/span>/g, '')         // hover definitions
    .replace(PRINT_HOVER, PRINT_HOVER_TEXT)                                            // website-only directions
    .replace(/<details class="lf-table-alt">[\s\S]*?<\/details>/g, '')                 // table copies of figures
    .replace(/<details class="lf-aside">/g, '<details class="lf-aside" open>')         // asides printed open
    .replace(/ id="([^"]+)"/g, (_, id) => ` id="${ch(a)}-${id}"`)                    // ids unique across the book
    .replace(/<a ([^>]*?)href="([^"]*)"([^>]*)>([\s\S]*?)<\/a>/g, (m, pre, href, post, text) => {
      if (/^(https?:|mailto:)/.test(href)) return m;
      if (href.startsWith('#')) return `<a ${pre}href="#${ch(a)}-${href.slice(1)}"${post}>${text}</a>`;
      const other = href.match(/^\.\.\/([\w-]+)\/(?:index\.html)?(#.*)?$/);
      if (other && byFolder[other[1]]) return `<a href="#${ch(byFolder[other[1]])}">${text}</a>`;
      if (/(^|\/)terms\.html/.test(href)) return `<a href="#glossary">${text}</a>`;
      if (/^lab\.html/.test(href)) return BASE ? `<a href="${BASE}/articles/${a.folder}/lab.html">${text}</a>` : text;
      const rel = path.posix.normalize(`articles/${a.folder}/${href}`);
      return BASE ? `<a href="${BASE}/${rel}">${text}</a>` : text;
    });
  const part = series.parts.find((p) => p.articles.includes(a.n));
  const lab = BASE ? `${BASE}/articles/${a.folder}/lab.html` : '';
  return `<section class="bk-chapter" id="${ch(a)}">
<p class="bk-kicker">Article ${a.n}${part ? ` &middot; ${esc(part.title)}` : ''}</p>
<h1 class="bk-title">${title}</h1>
${dek ? `<p class="bk-dek">${dek}</p>` : ''}
<p class="bk-byline">By ${esc(series.author)}, ${esc(series.authorTitle)}</p>
<p class="bk-labnote">${lab ? `Interactive lab for this chapter: <a href="${lab}">${esc(lab.replace(/^https?:\/\//, ''))}</a>` : 'The interactive lab for this chapter is on the series website.'}</p>
<div class="lf-prose bk-prose">${body}</div>
</section>`;
}

// ------------------------------------------------------------ the book as one page
function bookHtml() {
  const terms = Object.entries(GLOSSARY).filter(([k]) => k !== '_note').sort(([x], [y]) => x.localeCompare(y, 'en', { sensitivity: 'base' }));
  const toc = series.parts.map((p) => `<li class="bk-toc-part"><span>Part ${p.n}. ${esc(p.title)}</span><ol>${
    p.articles.map((n) => byFolder[articles.find((a) => a.n === n)?.folder]).filter(Boolean)
      .map((a) => `<li><a href="#${ch(a)}"><span>${a.n}. ${esc(a.title)}</span></a></li>`).join('')}</ol></li>`).join('');
  const parts = series.parts.map((p) => {
    const list = p.articles.map((n) => articles.find((a) => a.n === n)).filter(Boolean);
    if (!list.length) return '';
    return `<section class="bk-part" id="part-${p.n}"><p class="bk-kicker">Part ${p.n}</p><h1>${esc(p.title)}</h1>${p.summary ? `<p class="bk-dek">${esc(p.summary)}</p>` : ''}</section>\n` +
      list.map(chapter).join('\n');
  }).join('\n');
  const glossary = `<section class="bk-chapter bk-glossary" id="glossary"><p class="bk-kicker">Appendix</p><h1 class="bk-title">Concepts and Terms</h1>
<p class="bk-dek">Plain-language definitions for the terms used in the series, with the article that introduces each one.</p>
<dl>${terms.map(([k, v]) => {
    const a = articles.find((x) => x.n === v.article);
    return `<div><dt id="term-${slug(k)}">${esc(k)}</dt><dd>${esc(v.def)}${a ? ` <span class="bk-ref">Article ${a.n}</span>` : ''}</dd></div>`;
  }).join('')}</dl></section>`;
  const css = fs.readFileSync(path.join(ROOT, 'assets/css/lf-series.css'), 'utf8');
  const logo = fs.readFileSync(path.join(ROOT, 'assets/img/lf-logo.svg'), 'utf8');
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>${esc(series.seriesTitle)}: ${esc(series.seriesSubtitle)}</title>
<meta name="author" content="${esc(series.author)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=JetBrains+Mono:wght@400;600&family=Space+Grotesk:wght@500;700&display=swap">
<style>${css}</style>
<style>
/* Book layout. Animations are off, so every figure shows its finished state. */
*, *::before, *::after { animation: none !important; transition: none !important; }
.lf-pop, .lf-grow, .lf-rise, .lf-next { opacity: 1 !important; transform: none !important; }
.lf-draw { stroke-dasharray: none !important; stroke-dashoffset: 0 !important; }
@page { size: Letter; margin: 0.8in 0.85in 0.9in; @bottom-center { content: "${series.seriesTitle.replace(/["\\]/g, '')} \\00b7  ${series.publisherUrl.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')} \\00b7  page " counter(page); font: 8.5pt Inter, Arial, sans-serif; color: #666; } }
@page :first { margin: 0; @bottom-center { content: none; } }
html, body { background: #fff; }
body { font-size: 10.5pt; }
.bk-cover-img { width: 8.5in; height: 11in; margin: 0; break-after: page; overflow: hidden; }
.bk-cover-img img { width: 8.5in; height: 11in; display: block; }
.bk-cover { height: 9.2in; display: flex; flex-direction: column; justify-content: space-between; break-after: page; }
.bk-cover .bk-logo svg { width: 2.1in; height: auto; }
.bk-cover h1 { font-family: 'Space Grotesk', Arial, sans-serif; font-size: 44pt; line-height: 1.05; margin: 0 0 .2in; color: #111; }
.bk-cover .bk-sub { font-size: 17pt; color: #333; margin: 0; max-width: 5.5in; }
.bk-cover .bk-author { font-size: 13pt; color: #111; border-top: 4px solid #038E43; padding-top: .15in; }
.bk-front { break-after: page; font-size: 9.5pt; color: #333; }
.bk-front h2 { font-size: 14pt; margin: 0 0 2pt; }
.bk-front h3 { font-size: 9.5pt; margin: 12pt 0 3pt; text-transform: uppercase; letter-spacing: .06em; color: #038E43; }
.bk-front p { margin: 0 0 5pt; line-height: 1.45; }
.bk-front .bk-sub2 { font-size: 10.5pt; color: #555; margin-bottom: 10pt; }
.bk-front .bk-ver { font-weight: 600; color: #111; }
.bk-toc { break-after: page; }
.bk-toc h1 { font-family: 'Space Grotesk', Arial, sans-serif; }
.bk-toc ol { list-style: none; padding: 0; margin: 0; }
.bk-toc { font-size: 10pt; }
.bk-toc h1 { margin-bottom: .15in; }
.bk-toc-part { margin: 0 0 .09in; }
.bk-toc-part > span { font-weight: 700; color: #038E43; text-transform: uppercase; letter-spacing: .06em; font-size: 9pt; }
.bk-toc-part li a { display: flex; color: #111; text-decoration: none; padding: .012in 0; }
.bk-part { break-before: page; break-after: page; padding-top: 2.6in; }
.bk-part h1 { font-family: 'Space Grotesk', Arial, sans-serif; font-size: 32pt; margin: .05in 0 .15in; }
.bk-chapter { break-before: page; }
.bk-kicker { color: #038E43; font-weight: 700; text-transform: uppercase; letter-spacing: .1em; font-size: 9pt; margin: 0; }
.bk-title { font-family: 'Space Grotesk', Arial, sans-serif; font-size: 24pt; line-height: 1.15; margin: .08in 0 .12in; }
.bk-dek { font-size: 12.5pt; color: #333; margin: 0 0 .1in; }
.bk-byline { font-size: 9.5pt; color: #555; margin: 0 0 .25in; padding-bottom: .12in; border-bottom: 1px solid #ddd; }
.bk-prose { max-width: none; padding: 0; }
.bk-prose h2 { break-after: avoid; }
.bk-skim-more { margin-top: 14pt; padding-top: 6pt; border-top: .5pt solid #bbb; font-style: italic; color: #555; }
.bk-prose .lf-essentials-end { margin: 18pt 0; padding: 6pt 0; border-top: .5pt solid #bbb; border-bottom: .5pt solid #bbb; text-align: center; font-style: italic; color: #555; }
.bk-prose figure, .bk-prose pre, .bk-prose table, .bk-prose aside, .bk-prose details { break-inside: avoid; }
.bk-prose figure .lf-fig-replay, .bk-prose button { display: none !important; }
.bk-prose .lf-term { border-bottom: 0; cursor: auto; }
.bk-prose pre { white-space: pre-wrap; font-size: 8.5pt; }
.bk-prose details > summary { list-style: none; }
.bk-prose p:empty { display: none; }
.bk-prose > :last-child, .bk-prose > :last-child > :last-child { margin-bottom: 0; }
.bk-labnote { font-size: 9pt; color: #555; border-bottom: 1px solid #ddd; padding-bottom: .08in; margin: 0 0 .25in; }
.bk-glossary dl > div { break-inside: avoid; margin: 0 0 .08in; }
.bk-glossary dt { font-weight: 700; }
.bk-glossary dd { margin: 0 0 0 .2in; }
.bk-ref { color: #038E43; font-size: 8.5pt; white-space: nowrap; }
a { color: inherit; }
</style></head>
<body>
${fs.existsSync(COVER_PRINT) ? `<section class="bk-cover-img"><img src="cover-print.png" alt="${esc(series.seriesTitle)}, by ${esc(series.author)}"></section>` : `<section class="bk-cover">
  <div class="bk-logo">${logo}</div>
  <div><h1>${esc(series.seriesTitle)}</h1><p class="bk-sub">${esc(series.seriesSubtitle)}</p></div>
  <p class="bk-author"><strong>${esc(series.author)}</strong><br>${esc(series.authorTitle)}</p>
</section>`}
<section class="bk-front">
  <h2>${esc(series.seriesTitle)}</h2>
  <p class="bk-sub2">${esc(series.seriesSubtitle)}</p>
  <p>By ${esc(series.author)}, ${esc(series.authorTitle)}.<br>Published by ${esc(series.publisher)}, <a href="${esc(series.publisherUrl)}">${esc(series.publisherUrl.replace(/^https?:\/\//, ''))}</a>.</p>
  <p class="bk-ver">${SKIM ? 'The essentials edition: the opening of each article, for a quick read. ' : ''}Version ${esc(VERSION)}, ${esc(EDITION_DATE)}.</p>
  <h3>Copyright</h3>
  <p>${esc(series.copyright || `© ${year} ${series.publisher}`)}. All rights reserved except as granted below.</p>
  <h3>Sharing and reuse</h3>
  <p>You may share and adapt the text and figures, including commercially, under the Creative Commons Attribution 4.0 International License (CC BY 4.0), <a href="https://creativecommons.org/licenses/by/4.0/">creativecommons.org/licenses/by/4.0</a>. The lab and example code may be reused under the Apache License, Version 2.0, <a href="https://www.apache.org/licenses/LICENSE-2.0">apache.org/licenses/LICENSE-2.0</a>.</p>
  <p>Please credit it as: <em>${esc(series.seriesTitle)}</em> by ${esc(series.author)}, ${esc(series.copyright || `© ${year} ${series.publisher}`)}, licensed under CC BY 4.0${BASE ? `, ${esc(BASE.replace(/^https?:\/\//, ''))}` : ''}. Say whether you made changes.</p>
  <p>Leapfrog, Leapfrog Technology and the Leapfrog logo are trademarks of Leapfrog Technology and are not covered by either license. Other product names mentioned in this book are the property of their owners and are used only to identify those products.</p>
  <h3>Latest version</h3>
  <p>${BASE ? `The series is updated from time to time. The latest version, and an interactive lab for each article, are at <a href="${BASE}/">${esc(BASE.replace(/^https?:\/\//, ''))}</a>.` : 'The series is updated from time to time. The latest version, and an interactive lab for each article, are on the series website.'} This edition holds the articles only, with figures shown as still images.</p>
  <h3>About this edition</h3>
  <p>AI tools helped with drafting, editing and building the series: ${esc((series.aiContributors || []).join(', '))}. The author directed and reviewed the work.</p>
  <p>This book describes products and practices as of its date. AI changes quickly, so check current documentation before relying on any detail, and nothing here is legal advice.</p>
</section>
<nav class="bk-toc"><h1>Contents</h1><ol>${toc}<li class="bk-toc-part"><span>Appendix</span><ol><li><a href="#glossary"><span>Concepts and Terms</span></a></li></ol></li></ol></nav>
${parts}
${glossary}
</body></html>
`;
}

fs.mkdirSync(BOOK_DIR, { recursive: true });
const made = [];

function makePdf(name) {
  const htmlFile = path.join(BOOK_DIR, `${name}.html`);
  fs.writeFileSync(htmlFile, bookHtml());
  made.push(`book/${name}.html`);
  if (!CHROME) console.warn('No Chrome or Edge found, so no PDF. Set CHROME=/path/to/chrome, or print exports/book/' + name + '.html from a browser.');
  else {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'lf-book-'));
    const pdf = path.join(OUT, `${name}.pdf`);
    execFileSync(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-pdf-header-footer', `--user-data-dir=${profile}`,
      '--virtual-time-budget=15000', `--print-to-pdf=${pdf}`, `file://${htmlFile}`], { stdio: 'ignore', timeout: 180000 });
    fs.rmSync(profile, { recursive: true, force: true });
    if (fs.existsSync(pdf)) {
      // Provenance: information dictionary and XMP metadata (tools/pdfmeta.mjs).
      writePdfMeta(pdf, {
        title: `${series.seriesTitle}: ${series.seriesSubtitle}${SKIM ? ' (the essentials edition)' : ''}`, author: series.author, publisher: series.publisher,
        subject: `${series.seriesTitle}, version ${VERSION}, edition of ${EDITION_DATE}. ${series.articles.length} articles on how modern AI works.`,
        keywords: ['how AI works', 'large language models', 'RAG', 'tool calling', 'MCP', 'AI agents', 'AI governance', series.publisher],
        creator: `${series.seriesTitle} book build`, edition: `${VERSION} (${EDITION_DATE})`, identifier: series.publicationId,
        source: BASE || series.publisherUrl, rights: `${series.copyright}. Text and figures CC BY 4.0, code Apache-2.0. The Leapfrog name and logo are not covered by either license.`,
        license: 'Text and figures: CC BY 4.0. Code: Apache-2.0.', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/'
      });
      made.push(`${name}.pdf`);
    }
  }
}

if (wantPdf) {
  makePdf(NAME);
  // The essentials edition, printed the same way.
  SKIM = true; makePdf(SKIM_NAME); SKIM = false;
}

if (wantEpub) {
  if (!PANDOC) console.warn('No pandoc found, so no EPUB. Install it from pandoc.org.');
  else {
    // The Markdown export already turns figures into PNGs and lab links into URLs.
    execFileSync(process.execPath, [path.join(ROOT, 'tools/export.mjs'), ...(BASE ? ['--base', BASE] : [])], { stdio: 'ignore' });
    const parts = [];
    for (const p of series.parts) {
      const list = p.articles.map((n) => articles.find((a) => a.n === n)).filter(Boolean);
      if (!list.length) continue;
      parts.push(`# Part ${p.n}. ${p.title}\n\n${p.summary || ''}\n`);
      for (const a of list) {
        let md = fs.readFileSync(path.join(OUT, `${a.folder}.md`), 'utf8');
        // The article title becomes a chapter under its part, and its own headings move down one level.
        const t = (md.match(/^# (.*)$/m) || [])[1] || a.title;
        md = md.replace(/^# .*\n+/m, '').replace(/^(#{2,5}) /gm, '#$1 ');
        md = `## Article ${a.n}. ${t}\n\n` + md;
        md = md.replace(/^\*Article \d+ of [^\n]*\*\n+/m, '');
        // Book wording, and links to the terms page go to the appendix.
        md = md.replace(PRINT_HOVER, PRINT_HOVER_TEXT).replace(/\]\((?:\.\.\/)*terms\.html(?:#[\w-]*)?\)/g, '](#glossary)');
        parts.push(md);
      }
    }
    const terms = Object.entries(GLOSSARY).filter(([k]) => k !== '_note').sort(([x], [y]) => x.localeCompare(y, 'en', { sensitivity: 'base' }));
    parts.push('# Appendix. Concepts and Terms {#glossary}\n\n' + terms.map(([k, v]) => `**${k}**\n:   ${v.def}${v.article ? ` (Article ${v.article})` : ''}\n`).join('\n'));
    const src = path.join(BOOK_DIR, `${NAME}.md`);
    fs.writeFileSync(src, parts.join('\n\n'));
    const meta = path.join(BOOK_DIR, 'metadata.yaml');
    fs.writeFileSync(meta, [
      '---', `title: "${series.seriesTitle}"`, `subtitle: "${series.seriesSubtitle}"`, `author: "${series.author}"`,
      `publisher: "${series.publisher}"`, `rights: "${(series.copyright || `© ${year} ${series.publisher}`).replace(/"/g, '\\"')}. Text and figures CC BY 4.0, code Apache-2.0. The Leapfrog name and logo are not covered by either license. Version ${VERSION}."`,
      'lang: en-US', `date: "${EDITION_DATE}"`,
      // Dublin Core for e-readers and catalogues: a persistent identifier, description and subjects.
      'identifier:', `  - scheme: UUID`, `    text: "${series.publicationId}"`,
      `description: "${series.seriesSubtitle}. Version ${VERSION}, edition of ${EDITION_DATE}.${BASE ? ` Source: ${BASE}/` : ''}"`,
      'subject: [Artificial intelligence, Large language models, AI agents, Software engineering]',
      `contributor: "AI assistance: ${(series.aiContributors || []).join(', ').replace(/"/g, '')}"`,
      '...', ''].join('\n'));
    const epubCss = path.join(BOOK_DIR, 'epub.css');
    fs.writeFileSync(epubCss, `body { font-family: serif; line-height: 1.5; }
h1, h2, h3 { font-family: sans-serif; } h1 { color: #038E43; } h2 { margin-top: 2em; }
img { max-width: 100%; } pre, code { font-family: monospace; font-size: .85em; } pre { white-space: pre-wrap; }
blockquote { border-left: 3px solid #038E43; margin-left: 0; padding-left: 1em; color: #333; }
table { border-collapse: collapse; } td, th { border: 1px solid #ccc; padding: .25em .5em; }
dt { font-weight: bold; margin-top: .6em; } dd { margin-left: 1em; }`);
    const epub = path.join(OUT, `${NAME}.epub`);
    const cover = fs.existsSync(COVER_EBOOK) ? COVER_EBOOK : path.join(ROOT, 'assets/img/og/home.png');
    execFileSync(PANDOC, [meta, src, '-f', 'markdown', '-o', epub, '--toc', '--toc-depth=2', '--split-level=2',
      `--resource-path=${OUT}`, `--css=${epubCss}`, ...(fs.existsSync(cover) ? [`--epub-cover-image=${cover}`] : [])], { cwd: OUT, stdio: 'inherit' });
    if (fs.existsSync(epub)) made.push(`${NAME}.epub`);
  }
}

// Copies for the website, so the home page can link to them (downloads/ is gitignored and built in CI).
const DL = path.join(ROOT, 'downloads');
fs.mkdirSync(DL, { recursive: true });
for (const f of [`${NAME}.pdf`, `${SKIM_NAME}.pdf`, `${NAME}.epub`]) if (made.includes(f)) fs.copyFileSync(path.join(OUT, f), path.join(DL, f));
// The release manifest, now that the downloads exist (tools/manifest.mjs).
writeManifest(series, { base: BASE, version: VERSION, date: EDITION_DATE });

console.log('book: ' + (made.length ? made.map((m) => 'exports/' + m).join(', ') : 'nothing written') + (BASE ? '' : ' (no base URL: lab links kept as text)'));
