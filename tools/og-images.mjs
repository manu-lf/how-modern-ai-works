#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * og-images.mjs
 * Makes the 1200x630 share images (Open Graph and Twitter cards) for the
 * home page, the terms page and each article, in assets/img/og/.
 * Run it by hand when titles change: node tools/og-images.mjs
 * It uses a locally installed Chrome or Edge in headless mode, with a
 * throwaway profile, and is not part of the normal build.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadSeries } from './series.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const series = loadSeries();
const OUT = path.join(ROOT, 'assets/img/og');
const CHROME = process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome', '/usr/bin/chromium'
].find((p) => fs.existsSync(p));
if (!CHROME) { console.error('No Chrome or Edge found. Set CHROME=/path/to/chrome.'); process.exit(1); }

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const logo = fs.readFileSync(path.join(ROOT, 'assets/img/lf-logo-white.svg'), 'utf8');
const partOf = (n) => series.parts.find((p) => p.articles.includes(n));

function card({ kicker, title, sub, dek = '' }) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Space+Grotesk:wght@700&display=swap" rel="stylesheet">
<style>
html,body{margin:0;width:1200px;height:630px;overflow:hidden}
body{background:#111 radial-gradient(circle at 85% 15%,rgba(3,142,67,.45),transparent 55%);color:#fff;font-family:Inter,Arial,sans-serif;position:relative}
.bar{position:absolute;left:0;right:0;bottom:0;height:12px;background:#038E43}
.wrap{position:absolute;left:80px;right:80px;top:70px;bottom:70px;display:flex;flex-direction:column}
.logo svg{width:210px;height:40px}
.kicker{margin-top:56px;color:#65CD95;font-weight:600;letter-spacing:.12em;text-transform:uppercase;font-size:26px}
h1{font-family:'Space Grotesk',Arial,sans-serif;font-size:${title.length > 60 ? 58 : 68}px;line-height:1.08;margin:18px 0 0}
.dek{margin-top:26px;font-size:30px;line-height:1.35;color:#fff;opacity:.85;max-width:960px}
.sub{margin-top:auto;font-size:28px;color:#D9D9D9}
</style></head><body><div class="wrap"><div class="logo">${logo}</div>
<div class="kicker">${esc(kicker)}</div><h1>${esc(title)}</h1>${dek ? `<div class="dek">${esc(dek)}</div>` : ''}<div class="sub">${esc(sub)}</div></div><div class="bar"></div></body></html>`;
}

const jobs = [
  { file: 'home.png', kicker: 'A Leapfrog series', title: series.seriesTitle, dek: series.seriesSubtitle, sub: `By ${series.author}, ${series.authorTitle}` },
  { file: 'terms.png', kicker: series.seriesTitle, title: 'Concepts and Terms', sub: 'Plain-language definitions for every term in the series' }
];
for (const a of series.articles.filter((x) => x.folder)) {
  const p = partOf(a.n);
  jobs.push({ file: `${a.folder}.png`, kicker: `Article ${a.n} · ${p ? p.title : ''}`, title: a.title, dek: a.summary, sub: `${series.seriesTitle} · by ${series.author}` });
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lf-og-'));
for (const j of jobs) {
  const html = path.join(tmp, 'card.html');
  fs.writeFileSync(html, card(j));
  execFileSync(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${path.join(tmp, 'profile')}`,
    '--window-size=1200,630', '--virtual-time-budget=4000', `--screenshot=${path.join(OUT, j.file)}`, `file://${html}`], { stdio: 'ignore' });
  console.log('  assets/img/og/' + j.file);
}
fs.rmSync(tmp, { recursive: true, force: true });
