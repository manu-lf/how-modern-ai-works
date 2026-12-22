#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * build.mjs
 * Turns the markdown sources into static HTML pages with full text, meta
 * tags and pre-rendered figures, so every page reads and indexes well
 * without JavaScript. JavaScript on the page only adds animation and labs.
 *
 *   node tools/build.mjs
 *
 * Inputs:  series.json, about.md, resources_index.md,
 *          articles/<slug>/article.md (order and numbers come from series.json, see tools/series.mjs)
 * Outputs: index.html, terms.html, resources.html, articles/<slug>/index.html,
 *          llms.txt, and sitemap.xml and robots.txt (only when siteUrl is set)
 *
 * No npm install needed. bitwrench and quikdown are vendored.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import quikdown from './quikdown.mjs';
import { loadSeries, writeBrowserData } from './series.mjs';
import { TERM_FIGS } from './termfigs.mjs';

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
const series = loadSeries();
// Version shown in the footer; bump it in package.json.
// Review feedback (assets/js/lf-feedback.js). In series.json, "feedback": { "default": "on" or "off" }
// sets whether readers see the button unless they choose otherwise, and "email" fills in the To line.
const FEEDBACK_EMAIL = (series.feedback && series.feedback.email) || '';
const FEEDBACK_DEFAULT = series.feedback && series.feedback.default === 'on' ? 'on' : 'off';
// Analytics settings for every page (series.json "analytics", read by assets/js/lf-analytics.js).
const ANALYTICS = (({ _note, ...a }) => a)(series.analytics || { provider: 'none' });
const SITE_VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
writeBrowserData(series);
const LFFigures = require(path.join(ROOT, 'assets/js/lf-figures.js'));
const LF = require(path.join(ROOT, 'assets/js/lf-components.js'))(bw);
const GLOSSARY = series.glossary;
// The one base URL. siteUrl in series.json is the site's real home (canonical links, sitemap,
// share images) and wins when set; SITE_URL, e.g. a preview host, is the fallback. Every
// link inside the pages is relative, so the files work under any host or folder.
const siteUrl = (series.siteUrl || process.env.SITE_URL || '').replace(/\/$/, '');
// SEO helpers. Absolute URLs need siteUrl; without it, links stay relative.
const abs = (rel) => (siteUrl ? `${siteUrl}/${rel}` : rel);
// Dates are Pacific time, where the author works (override with LF_TZ).
const dayOf = (d) => d.toLocaleDateString('en-CA', { timeZone: process.env.LF_TZ || 'America/Los_Angeles' });
const fileDate = (rel) => { try { return dayOf(fs.statSync(path.join(ROOT, rel)).mtime); } catch { return dayOf(new Date()); } };
const PERSON = { '@type': 'Person', '@id': abs('#author'), name: series.author, jobTitle: series.authorTitle, worksFor: { '@id': abs('#publisher') } };
const ORG = { '@type': 'Organization', '@id': abs('#publisher'), name: series.publisher, url: series.publisherUrl, logo: { '@type': 'ImageObject', url: abs('assets/img/lf-logo.svg') } };
const SERIES_REF = { '@type': 'CreativeWorkSeries', '@id': abs('#series'), name: series.seriesTitle, url: abs('') };
const LICENSE_URL = 'https://creativecommons.org/licenses/by/4.0/';
const ogImage = (name) => (fs.existsSync(path.join(ROOT, 'assets/img/og', name)) ? `assets/img/og/${name}` : 'assets/img/og/home.png');
const SITEMAP = [];
// Search results cut titles near 60 characters and descriptions near 160, so clip at a word.
const clip = (t, n) => (t.length <= n ? t : t.slice(0, t.lastIndexOf(' ', n - 1)).replace(/[,;:.]$/, '') + '…');

// ---------------------------------------------------------------- helpers
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Minimal front matter reader: "key: value" and "key: [a, b]".
function readDoc(file) {
  // Cross-reference tokens such as {{n:rag}} become the article's current number.
  const self = (path.relative(ROOT, file).match(/^articles\/([\w-]+)\//) || [])[1];
  const raw = series.refs(fs.readFileSync(file, 'utf8'), self);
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
  // Provenance: each figure carries its id, source, publisher and license inside the SVG.
  const svg = bw.html(fn()).replace(/^<svg([^>]*)>/, (m, attrs) => `<svg${attrs} data-lf-figure="${name}"><metadata>${esc(`${series.seriesTitle}, figure "${name}". ${series.copyright}. CC BY 4.0. ${series.publicationId}`)}</metadata>`);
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

// Hover definitions. Wrap the first plain-text use of every glossary term
// that appears, skipping code, headings, links, figures and existing tooltips.
// Terms named in front matter (required) warn when missing; noterms opts out.
// Which articles use each term, filled in as articles are built, for the terms page.
const TERM_USES = {};
let CURRENT_ARTICLE = null;
function addTerms(html, required, noterms) {
  required = required || [];
  const skip = new Set(noterms || []);
  const terms = [...new Set([...required, ...Object.keys(GLOSSARY).filter((k) => k !== '_note')])].filter((k) => !skip.has(k));
  const skipTags = /^(pre|code|h1|h2|h3|h4|a|figure|svg|summary|script|style|title)$/i;
  // Longest patterns first, so "tool call" is wrapped before "tool" can claim the same words.
  const ordered = [...terms].sort((x, y) => ((GLOSSARY[y] || {}).match || '').length - ((GLOSSARY[x] || {}).match || '').length);
  for (const name of ordered) {
    const g = GLOSSARY[name];
    if (!g) { console.warn('  glossary has no entry for:', name); continue; }
    const re = new RegExp(g.match, 'i');
    // Split afresh for each term, so tags added by earlier terms are seen as tags, never as text.
    const parts = html.split(/(<[^>]+>)/);
    let depth = 0, termSpans = 0, done = false;
    for (let i = 0; i < parts.length && !done; i++) {
      const p = parts[i];
      const tag = p.match(/^<(\/?)([a-zA-Z0-9]+)[^>]*?(\/?)>$/);
      if (tag) {
        const closing = tag[1] === '/', selfClosing = tag[3] === '/', name2 = tag[2].toLowerCase();
        if (selfClosing) continue;
        if (skipTags.test(name2)) depth += closing ? -1 : 1;
        if (name2 === 'span') {
          if (termSpans > 0) termSpans += closing ? -1 : 1;           // inside an existing hover term
          else if (!closing && /class="lf-term"/.test(p)) termSpans = 1;
        }
        continue;
      }
      if (depth > 0 || termSpans > 0 || p.includes('@@')) continue;
      const m = p.match(re);
      if (m) {
        parts[i] = p.slice(0, m.index) + bw.html(LF.term(m[0], g.def)) + p.slice(m.index + m[0].length);
        done = true;
        if (CURRENT_ARTICLE) (TERM_USES[name] = TERM_USES[name] || new Set()).add(CURRENT_ARTICLE);
      }
    }
    if (!done && required.includes(name)) console.warn('  term not found in text:', name);
    html = parts.join('');
  }
  return html;
}

// The prose of an article as plain text, for labs that learn from it.
function plainText(md) {
  return md.replace(/```[\s\S]*?```/g, ' ').replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/^\|.*\|\s*$/gm, ' ').replace(/^#+\s.*$/gm, ' ').replace(/^>\s?/gm, '')
    .replace(/`[^`]*`/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_]/g, '')
    .replace(/^\s*(?:[-*]|\d+\.)\s+/gm, '').replace(/\s+/g, ' ').trim();
}

// Split a lab page at its headings and list the parts in a menu. Each "## 1. ..." is an
// experiment, and each "### ..." is an optional extra. Without JavaScript the whole lab
// shows and the menu is plain links; lf-site.js shows one part at a time.
// The minutes are an estimate: reading at 200 words a minute, plus two minutes to try it.
const labWords = (html) => html.replace(/<span role="tooltip"[^>]*>[\s\S]*?<\/span>/g, '').replace(/<div class="lf-lab"[\s\S]*?<\/div>/g, '').replace(/<[^>]+>/g, ' ').trim().split(/\s+/).length;
function labSections(html) {
  const parts = html.split(/(?=<h[23] id=)/).map((h) => h.trim()).filter(Boolean);
  const secs = parts.map((h) => {
    const m = h.match(/^<(h[23]) id="([^"]+)">([\s\S]*?)<\/\1>/);
    if (!m) return { id: 'overview', name: 'Overview', html: h };
    const name = m[3].replace(/<span role="tooltip"[^>]*>[\s\S]*?<\/span>/g, '').replace(/<[^>]+>/g, '').trim();
    return { id: m[2], name, note: m[1] === 'h3' ? 'optional' : `about ${Math.round(labWords(h) / 200 + 2)} minutes`, html: h };
  });
  const nav = secs.map((s) => `<li><a href="#${s.id}">${s.name}${s.note ? `<small>${s.note}</small>` : ''}</a></li>`).join('');
  return `<div class="lf-lab-layout">\n<nav class="lf-lab-menu" aria-label="Experiments in this lab"><p class="lf-lab-menu-title">In this lab</p><ul>${nav}</ul></nav>\n<div class="lf-lab-parts">\n` +
    secs.map((s) => `<section class="lf-prose lf-lab-page lf-lab-part"${s.id === 'overview' ? ' id="overview"' : ''} data-part="${s.id}">\n${s.html}\n</section>`).join('\n') + '\n</div></div>';
}

function mdToHtml(md, terms, noterms) {
  const asides = [];
  // Protect link targets: quikdown would turn the underscores in
  // paths like articles/backstory/ into <em> tags.
  const urls = [];
  md = md.replace(/\]\(([^)\s]+)\)/g, (_, u) => `](lfurl${urls.push(u) - 1}x)`);
  md = extractAsides(md, asides);
  const pre = md.replace(/^<!--[ \t]*figure:[ \t]*([\w-]+)[ \t]*-->[ \t]*$/gm, '\n@@FIG:$1@@\n');
  const pre2 = pre.replace(/^<!--[ \t]*lab:[ \t]*([\w-]+)[ \t]*-->[ \t]*$/gm, '\n@@LAB:$1@@\n');
  // Where the skimmable top of an article ends (series.json "essentialsEnd" is the wording).
  const pre3 = pre2.replace(/^<!--[ \t]*essentials-end[ \t]*-->[ \t]*$/gm, '\n@@ESSENTIALS@@\n');
  let html = quikdown(pre3, { fence_plugin: fence });
  html = html.replace(/ class="quikdown-[\w-]+"/g, '');
  html = html.replace(/<p>@@FIG:([\w-]+)@@\s*<\/p>/g, (_, n) => figureHtml(n));
  html = html.replace(/<p>@@LAB:([\w-]+)@@\s*<\/p>/g, (_, n) =>
    `<div class="lf-lab" id="lab-${n}" data-lab="${n}"><p class="lf-lab-loading">This interactive example needs JavaScript. The text around it describes what it shows.</p></div>`);
  // A table right after a figure is the same data. Keep it for the blog and
  // for screen readers, folded under the figure on the site.
  html = html.replace(/(<\/figure>)\s*(<table>[\s\S]*?<\/table>)/g,
    (_, f, t) => `${f}<details class="lf-table-alt"><summary>Show this figure as a table</summary>${t}</details>`);
  html = html.replace(/<p>@@ASIDE:(\d+)@@\s*<\/p>/g, (_, n) => asides[Number(n)]);
  html = html.replace(/<p>@@ESSENTIALS@@\s*<\/p>/g, () => `<div class="lf-essentials-end" role="note"><p>${esc(series.essentialsEnd || "That's the essentials. The rest is how it works under the hood.")}</p></div>`);
  html = html.replace(/lfurl(\d+)x/g, (_, n) => urls[Number(n)]);
  if (terms !== false) html = addTerms(html, terms, noterms);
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
function page({ title, description, keywords = [], canonicalPath, depth, bodyHtml, jsonLd, ogType = 'article', active = '', extraScripts = '', image = 'assets/img/og/home.png', imageAlt = '', ogTitle = '', ogDescription = '', published = '', modified = '', section = '', lastmod = '', noindex = false }) {
  const up = depth ? '../'.repeat(depth) : './';
  const canonical = siteUrl ? `${siteUrl}/${canonicalPath}` : '';
  if (!noindex) SITEMAP.push({ loc: canonicalPath, lastmod: lastmod || modified || dayOf(new Date()) });
  const img = siteUrl ? `${siteUrl}/${image}` : up + image;
  const alt = imageAlt || title;
  const articleMeta = ogType === 'article' ? [
    `<meta property="article:author" content="${esc(series.author)}">`,
    published ? `<meta property="article:published_time" content="${esc(published)}">` : '',
    modified ? `<meta property="article:modified_time" content="${esc(modified)}">` : '',
    section ? `<meta property="article:section" content="${esc(section)}">` : '',
    ...(Array.isArray(keywords) ? keywords : []).slice(0, 8).map((k) => `<meta property="article:tag" content="${esc(k)}">`)
  ].filter(Boolean).join('\n') + '\n' : '';
  const kw = Array.isArray(keywords) ? keywords.join(', ') : keywords;
  return `<!DOCTYPE html>
${provenance}
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(clip(description, 160))}">
<meta name="lf-analytics" content="${esc(JSON.stringify(ANALYTICS))}">
${kw ? `<meta name="keywords" content="${esc(kw)}">\n` : ''}<meta name="author" content="${esc(series.author)}">
<meta name="robots" content="${noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1'}">
<meta name="lf-version" content="${esc(SITE_VERSION)}">
<meta name="lf-feedback-default" content="${FEEDBACK_DEFAULT}">${FEEDBACK_EMAIL ? `\n<meta name="lf-feedback-email" content="${esc(FEEDBACK_EMAIL)}">` : ''}
<meta name="theme-color" content="#111111">
${canonical ? `<link rel="canonical" href="${esc(canonical)}">\n` : ''}<link rel="license" href="https://creativecommons.org/licenses/by/4.0/">
<meta name="dcterms.rightsHolder" content="${esc(series.publisher)}">
<meta name="dcterms.isPartOf" content="${esc(series.seriesTitle)}, version ${esc(SITE_VERSION)}, ${esc(series.publicationId)}">
<meta property="og:type" content="${ogType}">
<meta property="og:title" content="${esc(ogTitle || title)}">
<meta property="og:description" content="${esc(ogDescription || description)}">
<meta property="og:site_name" content="${esc(series.seriesTitle)} | ${esc(series.publisher)}">
<meta property="og:locale" content="en_US">
${canonical ? `<meta property="og:url" content="${esc(canonical)}">\n` : ''}<meta property="og:image" content="${esc(img)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(alt)}">
${articleMeta}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(ogTitle || title)}">
<meta name="twitter:description" content="${esc(clip(ogDescription || description, 200))}">
<meta name="twitter:image" content="${esc(img)}">
<meta name="twitter:image:alt" content="${esc(alt)}">
${siteUrl ? `<link rel="alternate" type="application/rss+xml" title="${esc(series.seriesTitle)}" href="${siteUrl}/feed.xml">\n` : ''}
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
      <a href="${up}labs.html"${active === 'labs' ? ' aria-current="page"' : ''}>Labs</a>
      <a href="${up}terms.html"${active === 'terms' ? ' aria-current="page"' : ''}>Terms</a>
      <a href="${up}resources.html"${active === 'index' ? ' aria-current="page"' : ''}>Resources</a>
      <a href="${up}book.html"${active === 'book' ? ' aria-current="page"' : ''}>Book</a>
      <a class="lf-nav-ext" href="https://www.lftechnology.com" rel="noopener">lftechnology.com</a>
    </nav>
  </div>
  <div class="lf-progress" aria-hidden="true"></div>
</header>
${bodyHtml}
<footer class="lf-footer">
  <div class="lf-footer-inner">
    <div><strong>${esc(series.seriesTitle)}</strong> by ${esc(series.author)}, ${esc(series.authorTitle)}.<br>&copy; ${new Date().getFullYear()} ${esc(series.publisher)} &middot; <a href="${esc(series.publisherUrl)}">lftechnology.com</a>${series.contactUrl ? ` &middot; <a href="${esc(series.contactUrl)}">Contact</a>` : ''}</div>
    <div>Text and figures <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, code <a href="https://www.apache.org/licenses/LICENSE-2.0">Apache-2.0</a>. The Leapfrog name and logo are not covered by either license. <a href="${up}terms.html">Concepts and terms</a> &middot; <a href="${up}authored.html">How this series was authored</a>.</div>
    <div>Figures animate when JavaScript is on, and all content is readable without it.</div>
    <div class="lf-footer-ver">Version ${esc(SITE_VERSION)}</div>
  </div>
</footer>
<script src="${up}assets/js/bitwrench.umd.min.js?v=${ver('assets/js/bitwrench.umd.min.js')}"></script>
<script src="${up}assets/js/lf-series-data.js?v=${ver('assets/js/lf-series-data.js')}"></script>
<script src="${up}assets/js/lf-figures.js?v=${ver('assets/js/lf-figures.js')}"></script>
<script src="${up}assets/js/lf-components.js?v=${ver('assets/js/lf-components.js')}"></script>
<script src="${up}assets/js/lf-site.js?v=${ver('assets/js/lf-site.js')}"></script>
<script src="${up}assets/js/lf-analytics.js?v=${ver('assets/js/lf-analytics.js')}" defer></script>
<script src="${up}assets/js/lf-feedback.js?v=${ver('assets/js/lf-feedback.js')}" defer></script>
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
  const trimmed = body.trimStart().replace(/^#\s+.*\n+/, '').replace(/^\*Part[^\n]*\*\n+/, '').replace(/^\*Article \d+ of [^\n]*\*\n+/m, '');
  const part = partOf(a.n);
  const next = articleBy(a.n + 1);
  const hasLab = fs.existsSync(path.join(ROOT, dir, 'lab.md'));
  const title = meta.title || a.title;
  const description = meta.description || a.summary;
  const modified = fileDate(path.join(dir, 'article.md'));
  const image = ogImage(`${a.folder}.png`);
  const jsonLd = { '@context': 'https://schema.org', '@graph': [
    {
      '@type': 'TechArticle', '@id': abs(`${dir}/#article`), headline: title, alternativeHeadline: a.title, description,
      keywords: (meta.keywords || []).join(', '), inLanguage: 'en', datePublished: meta.date, dateModified: modified,
      image: { '@type': 'ImageObject', url: abs(image), width: 1200, height: 630 },
      author: PERSON, publisher: ORG, isPartOf: SERIES_REF, position: a.n, articleSection: part.title,
      license: LICENSE_URL, isAccessibleForFree: true, url: abs(`${dir}/`), mainEntityOfPage: abs(`${dir}/`),
      identifier: `${series.publicationId}#${a.slug}`, version: SITE_VERSION, copyrightHolder: ORG, copyrightYear: Number((series.copyright || '').match(/\d{4}/)?.[0]) || undefined, creditText: `${series.seriesTitle} by ${series.author}, ${series.publisher}`,
      audience: { '@type': 'Audience', audienceType: 'Business leaders and technical teams' },
      ...(hasLab ? { hasPart: { '@type': 'LearningResource', name: `Interactive lab for Article ${a.n}`, url: abs(`${dir}/lab.html`) } } : {})
    },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: series.seriesTitle, item: abs('') },
      { '@type': 'ListItem', position: 2, name: `Article ${a.n}: ${a.title}`, item: abs(`${dir}/`) }
    ] }
  ] };
  // Article and lab as two tabs of one page.
  const tabs = (on) => hasLab ? `\n<nav class="lf-tabs" aria-label="Article ${a.n} views"><div class="lf-tabs-inner">` +
    `<a href="index.html"${on === 'text' ? ' class="is-on" aria-current="page"' : ''}>Article ${a.n} (text)</a>` +
    `<a href="lab.html"${on === 'lab' ? ' class="is-on" aria-current="page"' : ''}>Article ${a.n} (lab)</a></div></nav>` : '';
  const actions = (hasLab ? `<a class="lf-btn" href="lab.html">Open the interactive lab</a>` : '') +
    `<a class="lf-btn lf-btn-ghost" href="../../index.html">All articles</a>`;
  const nextCard = next ? `<div class="lf-next-card"><div><small>Next in the series</small><div>${next.n}. ${esc(next.title)}</div></div>${next.folder ? `<a class="lf-btn" href="../${next.folder}/index.html">Read next</a>` : '<span class="lf-card-status">Coming soon</span>'}</div>` : '';
  CURRENT_ARTICLE = a.n;
  const proseHtml = mdToHtml(trimmed, meta.terms, meta.noterms);
  CURRENT_ARTICLE = null;
  const bodyHtml = hero({
    kicker: `Part ${part.n} &middot; ${esc(part.title)} &middot; Article ${a.n}${meta.status === 'preview' ? ' &middot; Preview' : meta.status === 'outline' ? ' &middot; Outline' : ''}`,
    title, dek: description, actions
  }) + tabs('text') + `\n<main class="lf-main"><article class="lf-prose">\n${proseHtml}\n</article>\n${nextCard}\n</main>`;
  write(path.join(dir, 'index.html'), page({ title: `${a.title} | ${series.seriesTitle}`, ogTitle: title, description: `${a.summary} Article ${a.n} of ${series.seriesTitle}, with an interactive lab.`, ogDescription: description, keywords: meta.keywords, canonicalPath: `${dir}/`, depth: 2, bodyHtml, jsonLd, image, imageAlt: `Article ${a.n}: ${a.title}`, published: meta.date, modified, section: part.title }));

  if (hasLab) {
    const lab = readDoc(path.join(ROOT, dir, 'lab.md'));
    const labBody = lab.body.trimStart().replace(/^#\s+.*\n+/, '');
    const labHtml = hero({
      kicker: `Interactive lab &middot; Article ${a.n}`, title: lab.meta.title, dek: lab.meta.description, byline: false,
      actions: `<a class="lf-btn" href="index.html">Read the article</a><a class="lf-btn lf-btn-ghost" href="../../index.html">All articles</a>`
    }) + tabs('lab') + `\n<main class="lf-main">${labSections(mdToHtml(labBody, [], lab.meta.noterms))}</main>`;
    // lab_data.js (optional) holds precomputed data the lab needs, and loads first.
    // article_text: true in the lab's front matter gives the lab the article's prose as window.LF_ARTICLE_TEXT.
    const textJs = lab.meta.article_text === 'true' ? `<script>window.LF_ARTICLE_TEXT = ${JSON.stringify(plainText(trimmed)).replace(/</g, '\\u003c')};</script>\n` : '';
    const labJs = textJs + ['lab_data.js', 'lab.js'].filter((f) => fs.existsSync(path.join(ROOT, dir, f))).map((f) => `<script src="${f}"></script>\n`).join('');
    write(path.join(dir, 'lab.html'), page({
      title: clip(`Lab: ${a.title} | ${series.seriesTitle}`, 70), ogTitle: lab.meta.title, description: `Interactive lab for Article ${a.n} of ${series.seriesTitle}. ${a.summary}`, ogDescription: lab.meta.description, keywords: lab.meta.keywords,
      canonicalPath: `${dir}/lab.html`, depth: 2, bodyHtml: labHtml, ogType: 'website', extraScripts: labJs,
      image, imageAlt: `Interactive lab for Article ${a.n}: ${a.title}`, lastmod: fileDate(path.join(dir, 'lab.md')),
      jsonLd: { '@context': 'https://schema.org', '@graph': [
        { '@type': 'LearningResource', name: lab.meta.title, description: lab.meta.description, url: abs(`${dir}/lab.html`),
          learningResourceType: 'Interactive lab', interactivityType: 'active', inLanguage: 'en', isAccessibleForFree: true,
          license: 'https://www.apache.org/licenses/LICENSE-2.0', author: PERSON, publisher: ORG,
          isPartOf: { '@type': 'TechArticle', '@id': abs(`${dir}/#article`), headline: a.title, url: abs(`${dir}/`) },
          image: abs(image), keywords: (lab.meta.keywords || []).join(', ') },
        { '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: series.seriesTitle, item: abs('') },
          { '@type': 'ListItem', position: 2, name: `Article ${a.n}: ${a.title}`, item: abs(`${dir}/`) },
          { '@type': 'ListItem', position: 3, name: 'Lab', item: abs(`${dir}/lab.html`) }
        ] }
      ] }
    }));
  }
}

// ---------------------------------------------------------------- landing page
// Built from series.json (home, parts, articles) with bitwrench TACO objects rendered to static HTML.
{
  const H = series.home;
  const T = (t, a, c) => ({ t, a: a || {}, c });
  const live = series.articles.filter((a) => a.folder);
  const hasLab = (a) => a.folder && fs.existsSync(path.join(ROOT, 'articles', a.folder, 'lab.md'));
  const minutes = (a) => {
    const t = fs.readFileSync(path.join(ROOT, 'articles', a.folder, 'article.md'), 'utf8').replace(/^---[\s\S]*?\n---\n/, '').replace(/```[\s\S]*?```/g, ' ');
    return Math.max(3, Math.round(t.split(/\s+/).filter(Boolean).length / 230));
  };
  const href = (a) => `articles/${a.folder}/index.html`;
  // Reading time for a path, from the articles' own word counts (labs not included).
  const pathTime = (ns) => {
    const m = ns.map(articleBy).filter((a) => a && a.folder).reduce((t, a) => t + minutes(a), 0);
    if (ns.length > 12) return 'The whole series, at your own pace';
    if (m < 50) return `About ${Math.round(m / 5) * 5 || 5} minutes`;
    const hrs = Math.round(m / 30) / 2;
    return `About ${hrs === 1 ? 'an hour' : `${hrs} hours`}`;
  };
  const labCount = live.filter(hasLab).length;

  // The lede: a fuller welcome under the hero, before the sections below it.
  const linkify = (txt) => txt.split(/(\[[^\]]+\]\([^)]+\))/).map((bit) => {
    const m = bit.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    return m ? T('a', { href: m[2] }, m[1]) : bit;
  });
  const lede = T('section', { class: 'lf-home-intro', 'aria-label': 'About the series' }, T('div', { class: 'lf-home-inner lf-home-intro-inner' },
    (H.lede || []).map((para) => T('p', {}, linkify(para)))));

  // What the collection is and the ways to read it (series.json home.start).
  const S = H.start || {};
  const cell = (c) => c === true ? T('span', { class: 'lf-ways-yes', 'aria-label': 'Included' }, '\u2713') : c === false ? T('span', { class: 'lf-ways-no', 'aria-label': 'Not included' }, '') : linkify(String(c));
  const start = T('section', { class: 'lf-home-band lf-home-start', id: 'start' }, T('div', { class: 'lf-home-inner' }, [
    T('h2', { class: 'lf-home-h2' }, S.title || ''),
    ...(S.text || []).map((t) => T('p', { class: 'lf-home-start-text' }, linkify(t))),
    S.waysLead ? T('p', { class: 'lf-home-start-text' }, S.waysLead) : '',
    T('ul', { class: 'lf-home-ways' }, (S.ways || []).map((w) => T('li', {}, [T('strong', {}, w.title), ' - ' + w.text]))),
    T('div', { class: 'lf-ways-wrap' }, T('table', { class: 'lf-ways' }, [
      T('thead', {}, T('tr', {}, [T('th', { scope: 'col' }, T('span', { class: 'lf-sr' }, 'Feature')), ...(S.columns || []).map((c) => T('th', { scope: 'col' }, c))])),
      T('tbody', {}, (S.rows || []).map((r) => T('tr', {}, [T('th', { scope: 'row' }, r.label), ...r.cells.map((c) => T('td', {}, cell(c)))])))
    ]))
  ]));

  const tryit = T('section', { class: 'lf-home-band lf-home-try', id: 'try' }, T('div', { class: 'lf-home-inner' }, [
    T('p', { class: 'lf-home-eyebrow' }, 'Try it yourself'),
    T('h2', { class: 'lf-home-h2' }, 'See it before you read about it'),
    T('p', { class: 'lf-home-facts' }, H.tryitLead || ''),
    T('div', { class: 'lf-home-grid3' }, (H.tryit || []).map((x) => T('a', { class: 'lf-try-card', href: x.href }, [
      T('h3', {}, x.title), T('p', {}, x.text), T('span', { class: 'lf-try-go' }, `Try it, ${x.time}`)
    ]))),
    T('p', { class: 'lf-home-after' }, `Behind these are ${live.length} short articles, each with its own lab for anyone who wants to look under the hood. Read them online or as a free book. Nothing to install, no account, no API key.`)
  ]));

  const outcomes = T('section', { class: 'lf-home-band' }, T('div', { class: 'lf-home-inner' }, [
    T('p', { class: 'lf-home-eyebrow' }, 'What you will get'),
    T('h2', { class: 'lf-home-h2' }, 'Enough to make good decisions about AI, without a computer science degree'),
    T('div', { class: 'lf-home-grid3' }, H.outcomes.map((o, i) => T('div', { class: 'lf-home-outcome' }, [
      T('span', { class: 'lf-home-outcome-n' }, String(i + 1).padStart(2, '0')), T('h3', {}, o.title), T('p', {}, o.text)
    ])))
  ]));

  const paths = T('section', { class: 'lf-home-band is-tint', id: 'paths' }, T('div', { class: 'lf-home-inner' }, [
    T('p', { class: 'lf-home-eyebrow' }, 'Pick your path'),
    T('h2', { class: 'lf-home-h2' }, 'Start where it makes sense for you'),
    // Paths list article slugs, or "all" for the whole series in reading order.
    T('div', { class: 'lf-home-grid3' }, H.paths.map((p0) => ({ ...p0, articles: p0.articles === 'all' ? series.articles.map((a) => a.n) : p0.articles.map((x) => typeof x === 'string' ? series.num(x) : x) })).map((p) => T('div', { class: 'lf-path-card', id: `path-${p.id}` }, [
      T('div', { class: 'lf-path-head' }, [T('h3', {}, p.title), T('span', { class: 'lf-path-time' }, p.time || pathTime(p.articles))]),
      T('p', {}, p.text),
      T('ol', { class: 'lf-path-list' }, p.articles.map(articleBy).filter((a) => a && a.folder).slice(0, p.articles.length > 9 ? 4 : 9).map((a) =>
        T('li', {}, T('a', { href: href(a) }, [T('span', {}, String(a.n)), a.title])))),
      p.articles.length > 9 ? T('p', { class: 'lf-path-more' }, `...and ${p.articles.length - 4} more, in order.`) : '',
      T('a', { class: 'lf-btn', href: href(articleBy(p.articles[0])) }, `Start with Article ${p.articles[0]}`)
    ])))
  ]));

  const parts = series.parts.map((p) => T('div', { class: 'lf-home-part', id: `part-${p.n}` }, [
    T('div', { class: 'lf-home-part-head' }, [
      T('h3', { class: 'lf-part-title' }, [T('span', {}, `Part ${p.n}`), p.title]),
      p.summary ? T('p', { class: 'lf-home-part-sum' }, p.summary) : ''
    ]),
    T('div', { class: 'lf-cards' }, p.articles.map(articleBy).map((a) => {
      const meta = a.folder ? [T('span', {}, `${minutes(a)} min read`), hasLab(a) ? T('span', { class: 'is-lab' }, 'Lab') : ''] : [T('span', {}, 'Coming soon')];
      const inner = [T('div', { class: 'lf-card-num' }, String(a.n)), T('h3', {}, a.title), T('p', {}, a.summary), T('div', { class: 'lf-card-meta' }, meta)];
      return a.folder ? T('a', { class: 'lf-card', href: href(a) }, inner) : T('div', { class: 'lf-card is-planned' }, inner);
    }))
  ]));
  const series_ = T('section', { class: 'lf-home-band', id: 'series' }, T('div', { class: 'lf-home-inner' }, [
    T('p', { class: 'lf-home-eyebrow' }, 'The series'),
    T('h2', { class: 'lf-home-h2' }, `${['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', 'Nineteen', 'Twenty', 'Twenty-one', 'Twenty-two', 'Twenty-three', 'Twenty-four', 'Twenty-five'][series.articles.length] || series.articles.length} articles, each building on the last`),
    T('p', { class: 'lf-home-lede' }, 'Each article adds one capability to the one before, from a model that can only write text to agents that act inside your business. Every article stands on its own, so you can also jump straight to the topic you need.'),
    T('figure', { class: 'lf-fig lf-home-fig', 'data-fig': 'ladder', id: 'fig-ladder' }, [
      T('div', { class: 'lf-fig-body' }, LFFigures.figures.ladder()),
      T('figcaption', {}, T('span', {}, [T('b', {}, 'Figure.'), LFFigures.captions.ladder]))
    ]),
    ...parts
  ]));

  const features = T('section', { class: 'lf-home-band is-dark' }, T('div', { class: 'lf-home-inner' }, [
    T('p', { class: 'lf-home-eyebrow' }, 'Inside every article'),
    T('h2', { class: 'lf-home-h2' }, 'Read it, see it, then try it'),
    T('div', { class: 'lf-home-grid4' }, H.features.map((f) => T('div', { class: 'lf-home-feature' }, [T('h3', {}, f.title), T('p', {}, f.text)])))
  ]));

  const { body: aboutBody } = readDoc(path.join(ROOT, 'about.md'));
  const who = aboutBody.split(/\n## /).find((s) => s.startsWith('Who is behind it')) || '';
  const bullet = (label) => { const m = who.match(new RegExp('\\*\\*' + label + '\\*\\* - ([^\\n]+)')); return m ? m[1] : ''; };
  const md1 = (s) => bw.raw(quikdown(s).replace(/^<p>|<\/p>\s*$/g, '').replace(/ class="quikdown-[\w-]+"/g, ''));
  const about = T('section', { class: 'lf-home-band' }, T('div', { class: 'lf-home-inner lf-home-about' }, [
    T('div', {}, [
      T('p', { class: 'lf-home-eyebrow' }, 'The author'),
      T('h2', { class: 'lf-home-h2' }, series.author),
      T('p', { class: 'lf-home-role' }, series.authorTitle),
      T('p', {}, md1(bullet('Manu Chatterjee')))
    ]),
    T('div', {}, [
      T('p', { class: 'lf-home-eyebrow' }, 'The publisher'),
      T('h2', { class: 'lf-home-h2' }, series.publisher),
      T('p', { class: 'lf-home-role' }, T('a', { href: series.publisherUrl }, 'lftechnology.com')),
      T('p', {}, md1(bullet('Leapfrog Technology')))
    ])
  ]));

  const cta = T('section', { class: 'lf-cta' }, T('div', { class: 'lf-cta-inner' }, [
    T('div', {}, [T('h2', {}, H.cta.title), T('p', {}, H.cta.text)]),
    T('div', { class: 'lf-cta-actions' }, [
      T('a', { class: 'lf-btn', href: series.contactUrl || series.publisherUrl }, H.cta.button),
      T('a', { class: 'lf-btn lf-btn-ghost', href: href(live[0]) }, 'Start reading')
    ])
  ]));

  const jsonLd = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebSite', '@id': abs('#website'), name: series.seriesTitle, url: abs(''), inLanguage: 'en', publisher: { '@id': abs('#publisher') } },
    ORG, PERSON,
    { ...SERIES_REF, description: series.seriesSubtitle, inLanguage: 'en', author: { '@id': abs('#author') }, publisher: { '@id': abs('#publisher') },
      image: abs('assets/img/og/home.png'), license: LICENSE_URL, isAccessibleForFree: true,
      hasPart: live.map((a) => ({ '@type': 'TechArticle', '@id': abs(`articles/${a.folder}/#article`), headline: a.title, position: a.n, url: abs(`articles/${a.folder}/`) })) }
  ] };
  const bodyHtml = hero({
    kicker: 'A Leapfrog series', title: series.seriesTitle, dek: H.dek,
    actions: `<a class="lf-btn" href="#try">Try an experiment</a><a class="lf-btn lf-btn-ghost" href="${href(live[0])}">Start reading</a><a class="lf-btn lf-btn-ghost" href="articles/decision-guide/lab.html">Do I need an agent?</a>`
  }) + '\n<main class="lf-home">\n' + [start, tryit, paths, series_, features, about, cta].map((x) => bw.html(x)).join('\n') + '\n</main>';
  write('index.html', page({
    title: `${series.seriesTitle}: a plain-language AI series | ${series.publisher}`, ogTitle: `${series.seriesTitle}: ${series.seriesSubtitle}`,
    description: 'How modern AI works, in plain language: language models, tools, agents, security and governance, with an interactive lab for every article.',
    ogDescription: 'A plain-language series by Leapfrog Technology on how modern AI works: language models, context, your own documents, tool use, agents, security and governance, with an interactive lab for every article.',
    keywords: ['how AI works', 'LLM', 'large language models', 'AI agents', 'tool calling', 'MCP', 'A2A', 'RAG', 'agentic workflows', 'AI governance'],
    canonicalPath: '', depth: 0, bodyHtml, jsonLd, ogType: 'website', active: 'series', imageAlt: `${series.seriesTitle}, a Leapfrog series by ${series.author}`
  }));
}

// ---------------------------------------------------------------- resources page
{
  const { meta, body } = readDoc(path.join(ROOT, 'resources_index.md'));
  const bodyHtml = hero({ kicker: 'Reference', title: meta.title, dek: meta.description, byline: false, tokens: false }) +
    `\n<main class="lf-main"><article class="lf-prose">\n${mdToHtml(body.trimStart().replace(/^#\s+.*\n+/, ''), false)}\n</article></main>`;
  write('resources.html', page({ title: `${meta.title} | ${series.seriesTitle}`, description: meta.description, canonicalPath: 'resources.html', depth: 0, bodyHtml, ogType: 'website', active: 'index', lastmod: fileDate('resources_index.md'),
    jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: meta.title, description: meta.description, url: abs('resources.html'), inLanguage: 'en', isPartOf: SERIES_REF, publisher: ORG } }));
}

// ---------------------------------------------------------------- concepts and terms page
// Built from assets/data/glossary.json: every term, its plain definition, the
// article that introduces it, and the other articles where it is used.
{
  const entries = Object.entries(GLOSSARY).filter(([k]) => k !== '_note')
    .sort(([x], [y]) => x.localeCompare(y, 'en', { sensitivity: 'base' }));
  const termId = (k) => 'term-' + slugify(k);
  const artLink = (n) => {
    const a = articleBy(n);
    return a && a.folder ? { t: 'a', a: { href: `articles/${a.folder}/index.html` }, c: `Article ${n}: ${a.title}` } : `Article ${n}`;
  };
  const shortLink = (n) => {
    const a = articleBy(n);
    return a && a.folder ? { t: 'a', a: { href: `articles/${a.folder}/index.html`, title: a.title }, c: String(n) } : String(n);
  };
  const groups = {};
  for (const [k, v] of entries) {
    const letter = /^[a-z]/i.test(k) ? k[0].toUpperCase() : '#';
    (groups[letter] = groups[letter] || []).push([k, v]);
  }
  const letters = Object.keys(groups);
  // Longer explainers, collapsed under the short definition (assets/data/explainers.md).
  const MORE = {};
  const exPath = path.join(ROOT, 'assets/data/explainers.md');
  if (fs.existsSync(exPath)) {
    const src = fs.readFileSync(exPath, 'utf8').replace(/^<!--[\s\S]*?-->\s*/, '');
    for (const chunk of src.split(/^## /m).slice(1)) {
      const nl = chunk.indexOf('\n'), name = chunk.slice(0, nl).trim();
      if (!GLOSSARY[name]) { console.warn('  explainer for unknown term:', name); continue; }
      MORE[name] = mdToHtml(chunk.slice(nl + 1).trim(), false);
    }
  }
  for (const k of Object.keys(TERM_FIGS)) if (!GLOSSARY[k]) console.warn('  diagram for unknown term:', k);
  const entry = ([k, v]) => {
    const others = [...(TERM_USES[k] || [])].filter((n) => n !== v.article).sort((x, y) => x - y);
    const meta = [{ t: 'span', c: ['Introduced in ', artLink(v.article)] }];
    if (others.length) meta.push({ t: 'span', c: ['Also used in ', ...others.flatMap((n, i) => (i ? [', ', shortLink(n)] : [shortLink(n)]))] });
    return { t: 'div', a: { class: 'lf-gl-entry', id: termId(k), 'data-term': `${k} ${v.def}`.toLowerCase() }, c: [
      { t: 'dt', c: k },
      { t: 'dd', c: { t: 'p', c: v.def } },
      ...(TERM_FIGS[k] ? [{ t: 'dd', a: { class: 'lf-gl-fig' }, c: TERM_FIGS[k].svg }] : []),
      { t: 'dd', c: [
        ...(MORE[k] ? [{ t: 'details', a: { class: 'lf-gl-more' }, c: [{ t: 'summary', c: 'Explain from the start' }, { t: 'div', a: { class: 'lf-gl-more-body' }, c: bw.raw(MORE[k]) }] }] : []),
        { t: 'p', a: { class: 'lf-gl-meta' }, c: meta }] }
    ] };
  };
  const main = { t: 'main', a: { class: 'lf-main' }, c: { t: 'article', a: { class: 'lf-prose lf-glossary' }, c: [
    { t: 'p', c: `These are the words and ideas the series relies on, each explained in plain language. In the articles, a dotted underline marks a term the first time it appears, and hovering over it (or tapping it) shows the same definition you see here. Some have a small diagram, where a picture makes the idea easier to see. Each entry also says which article introduces the idea, if you want the fuller story.` },
    { t: 'div', a: { class: 'lf-gl-tools' }, c: [
      { t: 'label', a: { for: 'lf-gl-filter', class: 'lf-gl-label' }, c: 'Find a term' },
      { t: 'input', a: { id: 'lf-gl-filter', type: 'search', placeholder: 'Type to filter, for example token or agent', autocomplete: 'off' } },
      { t: 'p', a: { class: 'lf-gl-count', 'aria-live': 'polite' }, c: `${entries.length} terms` }
    ] },
    { t: 'nav', a: { class: 'lf-gl-letters', 'aria-label': 'Jump to letter' }, c: letters.map((L) => ({ t: 'a', a: { href: `#letter-${L}` }, c: L })) },
    ...letters.map((L) => ({ t: 'section', a: { class: 'lf-gl-group', id: `letter-${L}` }, c: [
      { t: 'h2', c: L },
      { t: 'dl', c: groups[L].map(entry) }
    ] }))
  ] } };
  const filterJs = `<script>
(function(){var box=document.getElementById('lf-gl-filter');if(!box)return;var items=[].slice.call(document.querySelectorAll('.lf-gl-entry'));var groups=[].slice.call(document.querySelectorAll('.lf-gl-group'));var count=document.querySelector('.lf-gl-count');
box.addEventListener('input',function(){var q=box.value.trim().toLowerCase();var shown=0;items.forEach(function(el){var on=!q||el.getAttribute('data-term').indexOf(q)>=0;el.hidden=!on;if(on)shown++;});groups.forEach(function(g){g.hidden=!g.querySelector('.lf-gl-entry:not([hidden])');});count.textContent=shown+(shown===1?' term':' terms');});})();
</script>\n`;
  const bodyHtml = hero({ kicker: 'Reference', title: 'Concepts and Terms', dek: 'Plain-language definitions for every term used in the series, with the article that introduces each one.', byline: false, tokens: false }) + '\n' + bw.html(main);
  write('terms.html', page({ title: `Concepts and Terms | ${series.seriesTitle}`, description: 'Plain-language definitions for the terms used in How Modern AI Works, with the article that introduces each one.', canonicalPath: 'terms.html', depth: 0, bodyHtml, ogType: 'website', active: 'terms', extraScripts: filterJs,
    image: ogImage('terms.png'), imageAlt: 'Concepts and Terms, the dictionary for How Modern AI Works', lastmod: fileDate('assets/data/glossary.json'),
    jsonLd: { '@context': 'https://schema.org', '@type': 'DefinedTermSet', '@id': abs('terms.html#terms'), name: `Concepts and Terms: ${series.seriesTitle}`,
      url: abs('terms.html'), inLanguage: 'en', publisher: ORG, author: PERSON, isPartOf: SERIES_REF,
      hasDefinedTerm: entries.map(([k, v]) => ({ '@type': 'DefinedTerm', name: k, description: v.def, url: abs(`terms.html#${termId(k)}`),
        ...(articleBy(v.article) && articleBy(v.article).folder ? { subjectOf: abs(`articles/${articleBy(v.article).folder}/`) } : {}) })) } }));
}

// ---------------------------------------------------------------- how this series was authored
{
  const { meta, body } = readDoc(path.join(ROOT, 'authored.md'));
  const bodyHtml = hero({ kicker: 'About the series', title: meta.title, dek: meta.description, byline: false, tokens: false }) +
    `\n<main class="lf-main"><article class="lf-prose">\n${mdToHtml(body.trimStart().replace(/^#\s+.*\n+/, ''), false)}\n</article></main>`;
  write('authored.html', page({ title: `${meta.title} | ${series.seriesTitle}`, description: meta.description, canonicalPath: 'authored.html', depth: 0, bodyHtml, ogType: 'website', lastmod: fileDate('authored.md'),
    jsonLd: { '@context': 'https://schema.org', '@type': 'AboutPage', name: meta.title, description: meta.description, url: abs('authored.html'), inLanguage: 'en', isPartOf: SERIES_REF, author: PERSON, publisher: ORG } }));
}

// ---------------------------------------------------------------- the labs page
// Every lab in reading order, grouped by part, with the experiments inside each one.
{
  const skip = /^(how this lab works|things to try|what to try|try it|the code|code|further reading|references|next)/i;
  const cards = (p) => p.articles.map(articleBy).filter((a) => a && a.folder && fs.existsSync(path.join(ROOT, 'articles', a.folder, 'lab.md'))).map((a) => {
    const lab = readDoc(path.join(ROOT, 'articles', a.folder, 'lab.md'));
    const desc = String(lab.meta.description || '').replace(/^Interactive lab for [^.]*?How Modern AI Works\.\s*/, '');
    const parts = [...lab.body.matchAll(/^## (.+)$/gm)].map((m) => m[1].replace(/^\d+\.\s*/, '').trim()).filter((h) => !skip.test(h));
    return `<div class="lf-lab-card"><p class="lf-lab-card-n">Article ${a.n}</p><h3><a href="articles/${a.folder}/lab.html">${esc(String(lab.meta.title).replace(/^Lab:\s*/, ''))}</a></h3>
<p>${esc(desc)}</p>${parts.length > 1 ? `<ul class="lf-lab-card-parts">${parts.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
<p class="lf-lab-card-links"><a class="lf-btn" href="articles/${a.folder}/lab.html">Open the lab</a> <a href="articles/${a.folder}/index.html">Read the article</a></p></div>`;
  }).join('');
  const groups = series.parts.map((p) => `<section class="lf-labs-part"><h2>Part ${p.n}. ${esc(p.title)}</h2><div class="lf-labs-grid">${cards(p)}</div></section>`).join('\n');
  const bodyHtml = hero({ kicker: 'Interactive labs', title: 'Labs', dek: 'Every experiment in the series, in one place. They run in your browser, with nothing to install and no account or API key.', byline: false, tokens: false }) +
    `\n<main class="lf-main"><div class="lf-labs">
<p class="lf-labs-note">Each lab goes with one article, and you can open it on its own. No lab calls a real model from your browser. The searching, scoring, routing and checking run in the page, and where a model's answer appears it is a prepared example. Several articles also have a Python example in their code folder that can call a real model with your own key.</p>
${groups}</div></main>`;
  write('labs.html', page({ title: `Labs | ${series.seriesTitle}`, description: `Every interactive lab in ${series.seriesTitle}, grouped by part: see tokens, retrieval, tool calls, agents and release checks at work in your browser.`, canonicalPath: 'labs.html', depth: 0, bodyHtml, ogType: 'website', active: 'labs', lastmod: fileDate('series.json'),
    jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `Labs: ${series.seriesTitle}`, url: abs('labs.html'), inLanguage: 'en', isPartOf: SERIES_REF, publisher: ORG } }));
}

// ---------------------------------------------------------------- the book page
// The PDF and EPUB are built by tools/book.mjs into downloads/ (in CI on every push).
{
  const title = `${series.seriesTitle}: the book`;
  const description = `The whole ${series.seriesTitle} series as one book, as a PDF for print and an EPUB for e-readers. ${series.articles.length} articles in ${series.parts.length} parts, with every figure and a dictionary of terms.`;
  const contents = series.parts.map((p) => `<li><strong>Part ${p.n}. ${esc(p.title)}</strong><ol start="${p.articles[0]}">` +
    p.articles.map((n) => articleBy(n)).map((a) => `<li><a href="articles/${a.folder}/index.html">${esc(a.title)}</a></li>`).join('') + '</ol></li>').join('');
  const cover = fs.existsSync(path.join(ROOT, 'assets/img/book/cover.png')) ? `<img class="lf-book-cover" src="assets/img/book/cover.png" width="400" height="600" alt="Cover of ${esc(series.seriesTitle)}, by ${esc(series.author)}">` : '';
  const bodyHtml = hero({ kicker: 'The book', title, dek: 'Understand AI from its beginnings through modern agents, in plain language, with worked examples and an interactive lab for every chapter.', byline: false, tokens: false }) +
    `\n<main class="lf-main"><div class="lf-book">${cover}<div class="lf-book-text lf-prose">
<p>The book collects every article in the series, in reading order, with the figures shown as still images and a Concepts and Terms appendix at the back. The interactive labs stay on this site, and each chapter ends with the address of its lab.</p>
<p class="lf-book-btns"><a class="lf-btn" href="downloads/how-modern-ai-works.pdf" download>Download the PDF</a> <a class="lf-btn lf-btn-light" href="downloads/how-modern-ai-works.epub" download>Download the EPUB</a></p>
<p>For a quicker read, the essentials edition holds only the opening of each article: the main ideas and the key diagrams, without the detail.</p>
<p class="lf-book-btns"><a class="lf-btn lf-btn-light" href="downloads/how-modern-ai-works-essentials.pdf" download>Download the essentials PDF</a></p>
<p class="lf-note">The PDF is sized for US Letter paper. The EPUB works in Apple Books, Google Play Books, Kobo and most other e-readers.</p>
<h2>Contents</h2><ol class="lf-book-toc">${contents}<li><strong>Appendix</strong> Concepts and Terms</li></ol>
</div></div></main>`;
  write('book.html', page({ title: `The book | ${series.seriesTitle}`, ogTitle: title, description, canonicalPath: 'book.html', depth: 0, bodyHtml, ogType: 'website', active: 'book',
    image: ogImage('home.png'), imageAlt: `${series.seriesTitle}, the book`, lastmod: fileDate('series.json'),
    jsonLd: { '@context': 'https://schema.org', '@type': 'Book', name: series.seriesTitle, alternativeHeadline: series.seriesSubtitle, url: abs('book.html'), inLanguage: 'en', author: PERSON, publisher: ORG, isPartOf: SERIES_REF,
      bookFormat: 'https://schema.org/EBook', license: LICENSE_URL, ...(fs.existsSync(path.join(ROOT, 'assets/img/book/cover.png')) ? { image: abs('assets/img/book/cover.png') } : {}) } }));
}

// ---------------------------------------------------------------- feedback (review tool)
// A page for reviewing feedback saved in this browser by assets/js/lf-feedback.js.
// Reached from the feedback panel; not in the sitemap, and not indexed.
{
  const bodyHtml = hero({ kicker: 'Review', title: 'Feedback', dek: 'Notes saved in this browser while reading the series. Nothing here leaves your computer until you download or email it.', byline: false, tokens: false }) +
    `\n<main class="lf-main"><div class="lf-prose lf-fb-page" id="lf-fb-page">
<p class="lf-note">This page needs JavaScript to list your saved notes.</p>
</div></main>`;
  write('feedback.html', page({ title: `Feedback | ${series.seriesTitle}`, description: 'Review feedback saved in this browser.', canonicalPath: 'feedback.html', depth: 0, bodyHtml, ogType: 'website', noindex: true }));
}

// ---------------------------------------------------------------- llms.txt
// A plain summary of the site for language models (llmstxt.org), built from series.json.
// Links are full addresses when the site's address is known, and relative otherwise.
{
  const at = (p) => (siteUrl ? `${siteUrl}/${p}` : p);
  const L = [`# ${series.seriesTitle}`, '',
    `> A series of ${series.articles.length} articles, each with an interactive lab, on how modern AI works, with historical perspective and real-world feedback, for business and technical audiences. Written by ${series.author}, ${series.authorTitle}, and published by ${series.publisher}.`, '',
    'The articles build on each other in order, and each can also be read on its own. The labs run in the browser and make no live model calls. Any model responses they show are simulated or prepared in advance. There is no registration.', '',
    `The text and figures are licensed under CC BY 4.0 and the code under Apache-2.0. Please credit "${series.seriesTitle}" by ${series.author}, ${series.copyright}, and link to the article you used. AI changes quickly, so check the date and version of a page before relying on product details.`, ''];
  for (const p of series.parts) {
    L.push(`## Part ${p.n}: ${p.title}`, '', p.summary, '');
    for (const a of series.articles.filter((x) => x.folder && x.part === p.n)) L.push(`- [Article ${a.n}: ${a.title}](${at(`articles/${a.folder}/index.html`)}): ${a.summary} [Lab](${at(`articles/${a.folder}/lab.html`)})`);
    L.push('');
  }
  L.push('## Reference', '',
    `- [Concepts and Terms](${at('terms.html')}): plain definitions of the terms used in the series`,
    `- [Resources](${at('resources.html')}): sources and further material`,
    `- [Labs](${at('labs.html')}): every lab in one place`,
    `- [How this series was authored](${at('authored.html')}): how it was written and which AI tools helped`, '',
    '## Optional', '',
    `- [Full book, PDF](${at('downloads/how-modern-ai-works.pdf')}): all the articles in one file`,
    `- [Essentials edition, PDF](${at('downloads/how-modern-ai-works-essentials.pdf')}): a shorter read`,
    `- [Full book, EPUB](${at('downloads/how-modern-ai-works.epub')}): for e-readers`, '');
  write('llms.txt', L.join('\n'));
}

// ---------------------------------------------------------------- sitemap + robots
if (siteUrl) {
  // Every page the build wrote, with the date its source last changed.
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${SITEMAP.map((u) => `  <url><loc>${esc(abs(u.loc))}</loc><lastmod>${u.lastmod}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
  // A simple RSS feed of the articles, newest change first.
  const items = series.articles.filter((a) => a.folder).map((a) => ({ a, d: fileDate(path.join('articles', a.folder, 'article.md')) }))
    .sort((x, y) => (x.d < y.d ? 1 : x.d > y.d ? -1 : y.a.n - x.a.n));
  write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>\n<title>${esc(series.seriesTitle)}</title><link>${siteUrl}/</link><description>${esc(series.seriesSubtitle)}</description><language>en</language>\n<atom:link href="${siteUrl}/feed.xml" rel="self" type="application/rss+xml"/>\n${items.map(({ a, d }) => `<item><title>${esc(`Article ${a.n}: ${a.title}`)}</title><link>${siteUrl}/articles/${a.folder}/</link><guid>${siteUrl}/articles/${a.folder}/</guid><description>${esc(a.summary)}</description><pubDate>${new Date(d + 'T12:00:00Z').toUTCString()}</pubDate></item>`).join('\n')}\n</channel></rss>\n`);
} else {
  console.log('note: siteUrl is empty in series.json, so canonical links, absolute share images, sitemap.xml, robots.txt and feed.xml are skipped.');
}

console.log('built:\n  ' + written.join('\n  '));

// Every local link in the built pages must resolve.
const { checkLinks } = await import('./checklinks.mjs');
if (checkLinks()) process.exitCode = 1;
