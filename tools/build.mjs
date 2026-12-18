#!/usr/bin/env node
/*
 * build.mjs
 * Turns the markdown sources into static HTML pages with full text, meta
 * tags and pre-rendered figures, so every page reads and indexes well
 * without JavaScript. JavaScript on the page only adds animation and labs.
 *
 *   node tools/build.mjs
 *
 * Inputs:  series.json, about.md, resources_index.md,
 *          articles/NN_slug/article.md
 * Outputs: index.html, resources.html, articles/NN_slug/index.html,
 *          sitemap.xml and robots.txt (only when siteUrl is set)
 *
 * No npm install needed. bitwrench and quikdown are vendored.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import quikdown from './quikdown.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Cache-busting: asset URLs carry a short content hash, so a browser never shows a stale stylesheet.
// Official Leapfrog logo, when present in assets/img/. The header is dark, so the version for dark
// backgrounds (lf-logo-white.svg: white wordmark, green mark) comes first, then lf-logo.svg
// or the brand-site files below.
// leapfrog-fl-lg.svg is the color logo for dark backgrounds (the header is dark); leapfrog-ic-sq.svg is the square icon.
const firstFile = (...names) => names.find((f) => fs.existsSync(path.join(ROOT, f))) || '';
const LOGO_FILE = firstFile('assets/img/lf-logo-white.svg', 'assets/img/lf-logo.svg', 'assets/img/leapfrog-fl-lg.svg', 'assets/img/leapfrog-fl-lg.png', 'assets/img/leapfrog-fl-wh.svg');
const ICON_FILE = firstFile('assets/img/leapfrog-ic-sq.svg', 'assets/img/leapfrog-ic-sq.png');
const ver = (rel) => crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, rel))).digest('hex').slice(0, 8);
const bwMod = require(path.join(ROOT, 'assets/js/bitwrench.umd.min.js'));
const bw = bwMod.default || bwMod;
const LFFigures = require(path.join(ROOT, 'assets/js/lf-figures.js'));
const LF = require(path.join(ROOT, 'assets/js/lf-components.js'))(bw);
const GLOSSARY = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/glossary.json'), 'utf8'));
const series = JSON.parse(fs.readFileSync(path.join(ROOT, 'series.json'), 'utf8'));
const siteUrl = (process.env.SITE_URL || series.siteUrl || '').replace(/\/$/, '');

// ---------------------------------------------------------------- helpers
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Minimal front matter reader: "key: value" and "key: [a, b]".
function readDoc(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n/);
  const meta = {};
  if (m) {
    m[1].split('\n').forEach((line) => {
      const kv = line.match(/^(\w+):\s*(.*)$/);
      if (!kv) return;
      let v = kv[2].trim();
      if (v.startsWith('[')) v = v.slice(1, -1).split(',').map((x) => x.trim()).filter(Boolean);
      else v = v.replace(/^"(.*)"$/, '$1');
      meta[kv[1]] = v;
    });
  }
  return { meta, body: m ? raw.slice(m[0].length) : raw };
}

// Code fences: light syntax highlighting for json and http, escaping for the rest.
function highlightJson(code) {
  const re = /("(?:[^"\\]|\\.)*")(\s*:)?|(-?\b\d+(?:\.\d+)?\b)|\b(true|false|null)\b/g;
  let out = '', last = 0, m;
  while ((m = re.exec(code))) {
    out += esc(code.slice(last, m.index));
    if (m[1]) out += m[2] ? `<span class="j-key">${esc(m[1])}</span>${m[2]}` : `<span class="j-str">${esc(m[1])}</span>`;
    else if (m[3]) out += `<span class="j-num">${m[3]}</span>`;
    else out += `<span class="j-lit">${m[4]}</span>`;
    last = re.lastIndex;
  }
  return out + esc(code.slice(last));
}
function highlightHttp(code) {
  return code.split('\n').map((line, i) => {
    if (i === 0) return line.replace(/^(\w+)(.*)$/, (_, v, r) => `<span class="h-verb">${esc(v)}</span>${esc(r)}`);
    const h = line.match(/^([\w-]+):(.*)$/);
    return h ? `<span class="h-head">${esc(h[1])}</span>:${esc(h[2])}` : esc(line);
  }).join('\n');
}
const fence = {
  render(code, lang) {
    const l = (lang || '').trim().toLowerCase();
    const body = l === 'json' ? highlightJson(code) : l === 'http' ? highlightHttp(code) : esc(code);
    return `<pre data-lang="${esc(l || 'text')}"><code class="language-${esc(l || 'text')}">${body.replace(/\n$/, '')}</code></pre>`;
  }
};

// Figures: rendered to static SVG here, animated in the browser.
function figureHtml(name) {
  const fn = LFFigures.figures[name];
  if (!fn) { console.warn('  unknown figure:', name); return ''; }
  const svg = bw.html(fn());
  const cap = LFFigures.captions[name] || '';
  return `<figure class="lf-fig" data-fig="${name}" id="fig-${name}"><div class="lf-fig-body">${svg}</div><figcaption><span><b>Figure.</b>${esc(cap)}</span></figcaption></figure>`;
}

// Opt-in sidebars. In markdown an aside is a blockquote whose first line is
//   > **Aside: Title**
// On the blog it stays a blockquote. On the site it becomes a closed <details>
// built with the LF.aside component, so readers choose to open it.
function extractAsides(md, store) {
  const lines = md.split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^>\s*\*\*Aside:\s*(.+?)\*\*\s*$/);
    if (!m) { out.push(lines[i]); continue; }
    const body = [];
    while (i + 1 < lines.length && /^>/.test(lines[i + 1])) { i++; body.push(lines[i].replace(/^>\s?/, '')); }
    const inner = quikdown(body.join('\n').trim(), { fence_plugin: fence }).replace(/ class="quikdown-[\w-]+"/g, '');
    store.push(bw.html(LF.aside(m[1], inner)));
    out.push('', `@@ASIDE:${store.length - 1}@@`, '');
  }
  return out.join('\n');
}

// Hover definitions. Wrap the first plain-text use of each listed term,
// skipping code, headings, links, figures and existing tooltips.
function addTerms(html, terms) {
  if (!terms || !terms.length) return html;
  const parts = html.split(/(<[^>]+>)/);
  const skipTags = /^(pre|code|h1|h2|h3|h4|a|figure|svg|summary|script|style|title)$/i;
  for (const name of terms) {
    const g = GLOSSARY[name];
    if (!g) { console.warn('  glossary has no entry for:', name); continue; }
    const re = new RegExp(g.match, 'i');
    let depth = 0, tipDepth = 0, done = false;
    for (let i = 0; i < parts.length && !done; i++) {
      const p = parts[i];
      const tag = p.match(/^<(\/?)([a-zA-Z0-9]+)[^>]*?(\/?)>$/);
      if (tag) {
        const closing = tag[1] === '/', name2 = tag[2];
        if (skipTags.test(name2)) depth += closing ? -1 : 1;
        if (/class="lf-term"/.test(p)) tipDepth++;
        continue;
      }
      if (depth > 0 || tipDepth > 0 || p.includes('@@')) continue;
      const m = p.match(re);
      if (m) {
        parts[i] = p.slice(0, m.index) + bw.html(LF.term(m[0], g.def)) + p.slice(m.index + m[0].length);
        done = true;
      }
    }
    if (!done) console.warn('  term not found in text:', name);
  }
  return parts.join('');
}

function mdToHtml(md, terms) {
  const asides = [];
  // Protect link targets: quikdown would turn the underscores in
  // paths like articles/01_what_ai_actually_does/ into <em> tags.
  const urls = [];
  md = md.replace(/\]\(([^)\s]+)\)/g, (_, u) => `](lfurl${urls.push(u) - 1}x)`);
  md = extractAsides(md, asides);
  const pre = md.replace(/^<!--[ \t]*figure:[ \t]*([\w-]+)[ \t]*-->[ \t]*$/gm, '\n@@FIG:$1@@\n');
  const pre2 = pre.replace(/^<!--[ \t]*lab:[ \t]*([\w-]+)[ \t]*-->[ \t]*$/gm, '\n@@LAB:$1@@\n');
  let html = quikdown(pre2, { fence_plugin: fence });
  html = html.replace(/ class="quikdown-[\w-]+"/g, '');
  html = html.replace(/<p>@@FIG:([\w-]+)@@\s*<\/p>/g, (_, n) => figureHtml(n));
  html = html.replace(/<p>@@LAB:([\w-]+)@@\s*<\/p>/g, (_, n) =>
    `<div class="lf-lab" id="lab-${n}" data-lab="${n}"><p class="lf-lab-loading">This interactive example needs JavaScript. The text around it describes what it shows.</p></div>`);
  // A table right after a figure is the same data. Keep it for the blog and
  // for screen readers, folded under the figure on the site.
  html = html.replace(/(<\/figure>)\s*(<table>[\s\S]*?<\/table>)/g,
    (_, f, t) => `${f}<details class="lf-table-alt"><summary>Show this figure as a table</summary>${t}</details>`);
  html = html.replace(/<p>@@ASIDE:(\d+)@@\s*<\/p>/g, (_, n) => asides[Number(n)]);
  html = html.replace(/lfurl(\d+)x/g, (_, n) => urls[Number(n)]);
  html = addTerms(html, terms);
  // Heading anchors.
  html = html.replace(/<(h[23])>([\s\S]*?)<\/\1>/g, (_, t, inner) => `<${t} id="${slugify(inner)}">${inner}</${t}>`);
  // "The short version:" plus its list becomes the box for leaders.
  html = html.replace(/<p><strong>The short version:<\/strong><\/p>\s*(<ul>[\s\S]*?<\/ul>)/,
    (_, ul) => `<aside class="lf-leaders" aria-label="The short version"><p class="lf-leaders-title">The short version <span>for leaders</span></p>${ul}</aside>`);
  // "In this article:" paragraph plus the list after it becomes a summary box.
  html = html.replace(/<p><strong>In this article:<\/strong><\/p>\s*(<ul>[\s\S]*?<\/ul>)/,
    (_, ul) => `<aside class="lf-summary" aria-label="In this article"><p class="lf-summary-title">In this article</p>${ul}</aside>`);
  return html;
}

// ---------------------------------------------------------------- page shell
// Provenance comment at the top of every generated page: who owns it, who wrote it, which AI helped.
const provenance = `<!--
  ${series.seriesTitle}
  ${series.copyright || `© ${new Date().getFullYear()} ${series.publisher}`}. ${series.publisherUrl}
  Author: ${series.author}, ${series.authorTitle}.
  AI contributors: ${(series.aiContributors || []).join(', ')}. See authored.html for how the series was made.
  Text and figures: ${series.licenses?.content || 'CC BY 4.0'}. Code: ${series.licenses?.code || 'Apache-2.0'}. See LICENSE, LICENSE-CONTENT.md and NOTICE.
  The Leapfrog name and logo are trademarks of ${series.publisher} and are not covered by either license.
-->`;
function page({ title, description, keywords = [], canonicalPath, depth, bodyHtml, jsonLd, ogType = 'article', active = '', extraScripts = '' }) {
  const up = depth ? '../'.repeat(depth) : './';
  const canonical = siteUrl ? `${siteUrl}/${canonicalPath}` : '';
  const kw = Array.isArray(keywords) ? keywords.join(', ') : keywords;
  return `<!DOCTYPE html>
${provenance}
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${kw ? `<meta name="keywords" content="${esc(kw)}">\n` : ''}<meta name="author" content="${esc(series.author)}">
<meta name="robots" content="index, follow">
<meta name="theme-color" content="#111111">
${canonical ? `<link rel="canonical" href="${esc(canonical)}">\n` : ''}<meta property="og:type" content="${ogType}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:site_name" content="${esc(series.seriesTitle)} | ${esc(series.publisher)}">
${canonical ? `<meta property="og:url" content="${esc(canonical)}">\n` : ''}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
${ICON_FILE ? `<link rel="icon" href="${up}${ICON_FILE}">` : `<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%23038E43'/%3E%3Ctext x='16' y='22' font-family='Arial' font-weight='900' font-size='15' fill='white' text-anchor='middle'%3ELF%3C/text%3E%3C/svg%3E">`}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=JetBrains+Mono:wght@400;600&family=Space+Grotesk:wght@500;700&display=swap">
<link rel="stylesheet" href="${up}assets/css/lf-series.css?v=${ver('assets/css/lf-series.css')}">
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>\n` : ''}</head>
<body>
<header class="lf-header">
  <div class="lf-header-inner">
    <a class="lf-brand" href="${up}index.html" aria-label="${esc(series.seriesTitle)} home">
      ${LOGO_FILE ? `<img class="lf-brand-logo" src="${up}${LOGO_FILE}" alt="Leapfrog" width="147" height="28">` : '<span class="lf-brand-mark" aria-hidden="true">LF</span>\n      <span class="lf-brand-name">Leapfrog</span>'}
      <span class="lf-brand-series">${esc(series.seriesTitle)}</span>
    </a>
    <nav class="lf-nav" aria-label="Site">
      <a href="${up}index.html"${active === 'series' ? ' aria-current="page"' : ''}>Series</a>
      <a href="${up}resources.html"${active === 'index' ? ' aria-current="page"' : ''}>Index</a>
      <a href="https://www.lftechnology.com" rel="noopener">lftechnology.com</a>
    </nav>
  </div>
  <div class="lf-progress" aria-hidden="true"></div>
</header>
${bodyHtml}
<footer class="lf-footer">
  <div class="lf-footer-inner">
    <div><strong>${esc(series.seriesTitle)}</strong> by ${esc(series.author)}, ${esc(series.authorTitle)}.<br>&copy; ${new Date().getFullYear()} ${esc(series.publisher)} &middot; <a href="${esc(series.publisherUrl)}">lftechnology.com</a>${series.contactUrl ? ` &middot; <a href="${esc(series.contactUrl)}">Contact</a>` : ''}</div>
    <div>Text and figures <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, code <a href="https://www.apache.org/licenses/LICENSE-2.0">Apache-2.0</a>. The Leapfrog name and logo are not covered by either license. <a href="${up}authored.html">How this series was authored</a>.</div>
    <div>Interactive pages built with <a href="https://www.npmjs.com/package/bitwrench">bitwrench.js</a>. Figures animate when JavaScript is on, and all content is readable without it.</div>
  </div>
</footer>
<script src="${up}assets/js/bitwrench.umd.min.js?v=${ver('assets/js/bitwrench.umd.min.js')}"></script>
<script src="${up}assets/js/lf-figures.js?v=${ver('assets/js/lf-figures.js')}"></script>
<script src="${up}assets/js/lf-components.js?v=${ver('assets/js/lf-components.js')}"></script>
<script src="${up}assets/js/lf-site.js?v=${ver('assets/js/lf-site.js')}"></script>
${extraScripts}</body>
</html>
`;
}

function hero({ kicker, title, dek, byline = true, actions = '', tokens = true }) {
  return `<section class="lf-hero">
  ${tokens ? '<div class="lf-hero-tokens" aria-hidden="true"></div>' : ''}
  <div class="lf-hero-inner">
    <span class="lf-kicker">${kicker}</span>
    <h1>${esc(title)}</h1>
    <p class="lf-dek">${esc(dek)}</p>
    ${byline ? `<p class="lf-byline">By <strong>${esc(series.author)}</strong>, ${esc(series.authorTitle)}</p>` : ''}
    ${actions ? `<div class="lf-hero-actions">${actions}</div>` : ''}
  </div>
</section>`;
}

const partOf = (n) => series.parts.find((p) => p.articles.includes(n));
const articleBy = (n) => series.articles.find((a) => a.n === n);
const written = [];
const write = (rel, content) => { fs.writeFileSync(path.join(ROOT, rel), content); written.push(rel); };

// ---------------------------------------------------------------- articles
for (const a of series.articles.filter((x) => x.folder)) {
  const dir = path.join('articles', a.folder);
  const { meta, body } = readDoc(path.join(ROOT, dir, 'article.md'));
  // The hero carries the title and byline, so drop the H1 and the italic byline line from the body.
  const trimmed = body.trimStart().replace(/^#\s+.*\n+/, '').replace(/^\*Part[^\n]*\*\n+/, '');
  const part = partOf(a.n);
  const next = articleBy(a.n + 1);
  const hasLab = fs.existsSync(path.join(ROOT, dir, 'lab.md'));
  const title = meta.title || a.title;
  const description = meta.description || a.summary;
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'TechArticle',
    headline: title, description, keywords: (meta.keywords || []).join(', '),
    datePublished: meta.date, dateModified: meta.date,
    author: { '@type': 'Person', name: series.author, jobTitle: series.authorTitle, worksFor: { '@type': 'Organization', name: series.publisher, url: series.publisherUrl } },
    publisher: { '@type': 'Organization', name: series.publisher, url: series.publisherUrl },
    isPartOf: { '@type': 'CreativeWorkSeries', name: series.seriesTitle }, position: a.n,
    ...(siteUrl ? { mainEntityOfPage: `${siteUrl}/${dir}/` } : {})
  };
  // Article and lab as two tabs of one page.
  const tabs = (on) => hasLab ? `\n<nav class="lf-tabs" aria-label="Article ${a.n} views"><div class="lf-tabs-inner">` +
    `<a href="index.html"${on === 'text' ? ' class="is-on" aria-current="page"' : ''}>Article ${a.n} (text)</a>` +
    `<a href="lab.html"${on === 'lab' ? ' class="is-on" aria-current="page"' : ''}>Article ${a.n} (lab)</a></div></nav>` : '';
  const actions = (hasLab ? `<a class="lf-btn" href="lab.html">Open the interactive lab</a>` : '') +
    `<a class="lf-btn lf-btn-ghost" href="../../index.html">All articles</a>`;
  const nextCard = next ? `<div class="lf-next-card"><div><small>Next in the series</small><div>${next.n}. ${esc(next.title)}</div></div>${next.folder ? `<a class="lf-btn" href="../${next.folder}/index.html">Read next</a>` : '<span class="lf-card-status">Coming soon</span>'}</div>` : '';
  const bodyHtml = hero({
    kicker: `Part ${part.n} &middot; ${esc(part.title)} &middot; Article ${a.n}${meta.status === 'preview' ? ' &middot; Preview' : meta.status === 'outline' ? ' &middot; Outline' : ''}`,
    title, dek: description, actions
  }) + tabs('text') + `\n<main class="lf-main"><article class="lf-prose">\n${mdToHtml(trimmed, meta.terms)}\n</article>\n${nextCard}\n</main>`;
  write(path.join(dir, 'index.html'), page({ title: `${title} | ${series.seriesTitle}`, description, keywords: meta.keywords, canonicalPath: `${dir}/`, depth: 2, bodyHtml, jsonLd }));

  if (hasLab) {
    const lab = readDoc(path.join(ROOT, dir, 'lab.md'));
    const labBody = lab.body.trimStart().replace(/^#\s+.*\n+/, '');
    const labHtml = hero({
      kicker: `Interactive lab &middot; Article ${a.n}`, title: lab.meta.title, dek: lab.meta.description, byline: false,
      actions: `<a class="lf-btn" href="index.html">Read the article</a><a class="lf-btn lf-btn-ghost" href="../../index.html">All articles</a>`
    }) + tabs('lab') + `\n<main class="lf-main"><article class="lf-prose lf-lab-page">\n${mdToHtml(labBody)}\n</article></main>`;
    // lab_data.js (optional) holds precomputed data the lab needs, and loads first.
    const labJs = ['lab_data.js', 'lab.js'].filter((f) => fs.existsSync(path.join(ROOT, dir, f))).map((f) => `<script src="${f}"></script>\n`).join('');
    write(path.join(dir, 'lab.html'), page({
      title: `${lab.meta.title} | ${series.seriesTitle}`, description: lab.meta.description, keywords: lab.meta.keywords,
      canonicalPath: `${dir}/lab.html`, depth: 2, bodyHtml: labHtml, ogType: 'website', extraScripts: labJs
    }));
  }
}

// ---------------------------------------------------------------- landing page
{
  const { body } = readDoc(path.join(ROOT, 'about.md'));
  // The landing page shows the article grid from series.json, then the overview text
  // up to (not including) the working-notes sections.
  const intro = body.trimStart().replace(/^#\s+.*\n+/, '');
  const cards = series.parts.map((p) => {
    const items = p.articles.map(articleBy).map((a) => {
      const href = a.folder ? `articles/${a.folder}/index.html` : null;
      const status = a.status === 'draft' ? '<span class="lf-card-status is-draft">Draft</span>'
        : a.status === 'outline' ? '<span class="lf-card-status is-outline">Outline + lab</span>'
        : a.status === 'preview' ? '<span class="lf-card-status">Preview</span>' : '<span class="lf-card-status">Planned</span>';
      const inner = `${status}<div class="lf-card-num">${a.n}</div><h3>${esc(a.title)}</h3><p>${esc(a.summary)}</p>`;
      return href ? `<a class="lf-card" href="${href}">${inner}</a>` : `<div class="lf-card is-planned">${inner}</div>`;
    }).join('\n');
    return `<h2 class="lf-part-title"><span>Part ${p.n}</span>${esc(p.title)}</h2>\n<div class="lf-cards">${items}</div>`;
  }).join('\n');
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'CreativeWorkSeries', name: series.seriesTitle, description: series.seriesSubtitle,
    author: { '@type': 'Person', name: series.author, jobTitle: series.authorTitle },
    publisher: { '@type': 'Organization', name: series.publisher, url: series.publisherUrl },
    hasPart: series.articles.filter((a) => a.folder).map((a) => ({ '@type': 'TechArticle', headline: a.title, position: a.n }))
  };
  const bodyHtml = hero({
    kicker: 'A Leapfrog series', title: series.seriesTitle,
    dek: 'How AI systems actually work, from the first chatbots to agents that take action. Every article shows the real messages moving between the pieces, with animated figures and a lab you can try in your browser.',
    actions: `<a class="lf-btn" href="articles/${series.articles[0].folder}/index.html">Start with Article 1</a><a class="lf-btn lf-btn-ghost" href="resources.html">Index and key terms</a>`
  }) + `\n<main class="lf-main">\n${cards}\n<article class="lf-prose lf-home-intro">\n${mdToHtml(intro)}\n<figure class="lf-fig" data-fig="ladder" id="fig-ladder"><div class="lf-fig-body">${bw.html(LFFigures.figures.ladder())}</div><figcaption><span><b>Figure.</b>${esc(LFFigures.captions.ladder)}</span></figcaption></figure>\n</article>\n</main>`;
  write('index.html', page({
    title: `${series.seriesTitle}: ${series.seriesSubtitle} | ${series.publisher}`,
    description: 'A series by Leapfrog Technology on how modern AI works: language models, context, RAG, tool calling, MCP, A2A, bots, workflows, agents, security and governance, with interactive examples.',
    keywords: ['how AI works', 'LLM', 'large language models', 'AI agents', 'tool calling', 'MCP', 'A2A', 'RAG', 'agentic workflows', 'AI governance'],
    canonicalPath: '', depth: 0, bodyHtml, jsonLd, ogType: 'website', active: 'series'
  }));
}

// ---------------------------------------------------------------- resources page
{
  const { meta, body } = readDoc(path.join(ROOT, 'resources_index.md'));
  const bodyHtml = hero({ kicker: 'Reference', title: meta.title, dek: meta.description, byline: false, tokens: false }) +
    `\n<main class="lf-main"><article class="lf-prose">\n${mdToHtml(body.trimStart().replace(/^#\s+.*\n+/, ''))}\n</article></main>`;
  write('resources.html', page({ title: `${meta.title} | ${series.seriesTitle}`, description: meta.description, canonicalPath: 'resources.html', depth: 0, bodyHtml, ogType: 'website', active: 'index' }));
}

// ---------------------------------------------------------------- how this series was authored
{
  const { meta, body } = readDoc(path.join(ROOT, 'authored.md'));
  const bodyHtml = hero({ kicker: 'About the series', title: meta.title, dek: meta.description, byline: false, tokens: false }) +
    `\n<main class="lf-main"><article class="lf-prose">\n${mdToHtml(body.trimStart().replace(/^#\s+.*\n+/, ''))}\n</article></main>`;
  write('authored.html', page({ title: `${meta.title} | ${series.seriesTitle}`, description: meta.description, canonicalPath: 'authored.html', depth: 0, bodyHtml, ogType: 'website' }));
}

// ---------------------------------------------------------------- sitemap + robots
if (siteUrl) {
  const urls = [''].concat('resources.html', 'authored.html', series.articles.filter((a) => a.folder).flatMap((a) => [`articles/${a.folder}/`, `articles/${a.folder}/lab.html`]));
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${siteUrl}/${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
} else {
  console.log('note: siteUrl is empty in series.json, so canonical links and sitemap.xml are skipped.');
}

console.log('built:\n  ' + written.join('\n  '));

// Every local link in the built pages must resolve.
const { checkLinks } = await import('./checklinks.mjs');
if (checkLinks()) process.exitCode = 1;
