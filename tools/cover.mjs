// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
// cover.mjs - the book cover, drawn as HTML and photographed by headless Chrome.
//
// renderCovers(series, chrome) writes:
//   exports/book/cover-print.png   1275 x 1650 at 2x (US Letter at 300 dpi), page 1 of the PDF
//   exports/book/cover-ebook.png   1600 x 2400, the EPUB cover
//   assets/img/book/cover.png      800 x 1200, shown on the site's Book page
// The cover lists every article in reading order, so it follows series.json like everything else.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from './series.mjs';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function coverHtml(series, W, H) {
  const logo = fs.readFileSync(path.join(ROOT, 'assets/img/lf-logo-white.svg'), 'utf8');
  const u = W / 100; // one unit is 1% of the width, so the layout scales to any size
  const shades = ['#B4FFD6', '#8DE6B5', '#65CD95', '#2AA764', '#038E43', '#179B53'];
  // The series as a rising staircase of tiles, one per article, colored by part.
  const n = series.articles.length, gap = 0.55 * u, tw = (W - 12 * u - gap * (n - 1)) / n;
  const tiles = series.articles.map((a, i) => {
    const h = (5 + i * (19 / Math.max(1, n - 1))) * u;
    return `<div class="tile" style="left:${6 * u + i * (tw + gap)}px;width:${tw}px;height:${h}px;background:${shades[a.partIndex % shades.length]};animation-delay:${i * 0.03}s"><span>${a.n}</span></div>`;
  }).join('');
  const parts = series.parts.map((p) => `<li><b>Part ${p.n}</b> ${esc(p.title)}</li>`).join('');
  const tokens = [['{"role": "user"}', 52, 4.5], ['tokens', 80, 7], ['attention', 60, 10], ['p=0.22', 84, 12.5], ['tool_call', 50, 14.5], ['embedding', 70, 16.5], ['next token', 82, 19.5], ['agent', 58, 20]]
    .map((t, i) => `<span class="tok" style="left:${t[1] * u}px;top:${t[2] * (H / 100)}px;opacity:${0.3 + (i % 4) * 0.12}">${esc(t[0])}</span>`).join('');
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=JetBrains+Mono:wght@400&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#0B0B0B}
body{position:relative;color:#fff;font-family:Inter,Arial,sans-serif;
  background:
    radial-gradient(ellipse ${70 * u}px ${55 * u}px at 88% 18%, rgba(3,142,67,.55), transparent 70%),
    radial-gradient(ellipse ${60 * u}px ${45 * u}px at 8% 78%, rgba(0,223,102,.18), transparent 70%),
    linear-gradient(160deg,#141414 0%,#0B0B0B 55%,#06140C 100%)}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:${5 * u}px ${5 * u}px}
.arc{position:absolute;right:${-18 * u}px;top:${-14 * u}px;width:${80 * u}px;height:${80 * u}px;border-radius:50%;border:${1.6 * u}px solid rgba(3,142,67,.55);border-left-color:transparent;border-bottom-color:transparent;transform:rotate(-8deg)}
.arc2{position:absolute;right:${-8 * u}px;top:${-4 * u}px;width:${60 * u}px;height:${60 * u}px;border-radius:50%;border:${0.5 * u}px solid rgba(101,205,149,.5);border-left-color:transparent;border-bottom-color:transparent;transform:rotate(-8deg)}
.tok{position:absolute;font-family:'JetBrains Mono',monospace;font-size:${1.7 * u}px;color:#65CD95;border:1px solid rgba(101,205,149,.45);border-radius:${0.6 * u}px;padding:${0.3 * u}px ${0.8 * u}px;white-space:nowrap}
.logo{position:absolute;left:${6 * u}px;top:${6 * u}px}
.logo svg{width:${30 * u}px;height:auto;display:block}
.kicker{position:absolute;left:${6 * u}px;top:${H * 0.25}px;color:#65CD95;font-weight:700;letter-spacing:.18em;text-transform:uppercase;font-size:${2.3 * u}px}
h1{position:absolute;left:${6 * u}px;right:${6 * u}px;top:${H * 0.25 + 4 * u}px;margin:0;font-family:'Space Grotesk',Arial,sans-serif;font-weight:700;font-size:${13.5 * u}px;line-height:.95;letter-spacing:-.02em}
h1 em{font-style:normal;color:#038E43;color:#2AA764}
.sub{position:absolute;left:${6 * u}px;width:${70 * u}px;top:${H * 0.25 + 33 * u}px;font-size:${3.6 * u}px;line-height:1.3;color:#E9E9E9}
.parts{position:absolute;left:${6 * u}px;right:${6 * u}px;top:${H * 0.25 + 45 * u}px;list-style:none;margin:0;padding:0;font-size:${2.05 * u}px;line-height:1.75;color:#BDBDBD;columns:2;column-gap:${4 * u}px}
.parts b{color:#65CD95;font-weight:600;display:inline-block;min-width:${10 * u}px}
.stairs{position:absolute;left:0;right:0;bottom:${17 * u}px;height:${25 * u}px}
.tile{position:absolute;bottom:0;border-radius:${0.7 * u}px ${0.7 * u}px 0 0;display:flex;justify-content:center;padding-top:${0.9 * u}px}
.tile span{font-family:'Space Grotesk',Arial,sans-serif;font-weight:700;font-size:${1.9 * u}px;color:#0B0B0B}
.base{position:absolute;left:${6 * u}px;right:${6 * u}px;bottom:${17 * u}px;height:2px;background:rgba(255,255,255,.5)}
.foot{position:absolute;left:${6 * u}px;right:${6 * u}px;bottom:${5 * u}px;display:flex;justify-content:space-between;align-items:flex-end}
.author{font-size:${3.2 * u}px;font-weight:700}
.author small{display:block;font-size:${2.2 * u}px;font-weight:400;color:#D9D9D9;margin-top:${0.6 * u}px}
.labs{font-size:${2 * u}px;color:#D9D9D9;text-align:right;line-height:1.5}
.bar{position:absolute;left:0;right:0;bottom:0;height:${1.6 * u}px;background:linear-gradient(90deg,#038E43,#00DF66)}
</style></head><body>
<div class="grid"></div><div class="arc"></div><div class="arc2"></div>${tokens}
<div class="logo">${logo}</div>
<div class="kicker">A Leapfrog Technology series</div>
<h1>How Modern<br>AI <em>Works</em></h1>
<div class="sub">${esc(series.seriesSubtitle)}</div>
<ul class="parts">${parts}</ul>
<div class="stairs">${tiles}</div><div class="base"></div>
<div class="foot"><div class="author">${esc(series.author)}<small>${esc(series.authorTitle)}</small></div>
<div class="labs">${n} articles, each with<br>an interactive lab online</div></div>
<div class="bar"></div>
</body></html>`;
}

export function renderCovers(series, chrome) {
  const jobs = [
    { file: path.join(ROOT, 'exports/book/cover-print.png'), w: 1275, h: 1650, scale: 2 },
    { file: path.join(ROOT, 'exports/book/cover-ebook.png'), w: 1600, h: 2400, scale: 1 },
    { file: path.join(ROOT, 'assets/img/book/cover.png'), w: 800, h: 1200, scale: 1 }
  ];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lf-cover-'));
  for (const j of jobs) {
    fs.mkdirSync(path.dirname(j.file), { recursive: true });
    const html = path.join(tmp, `c${j.w}.html`);
    fs.writeFileSync(html, coverHtml(series, j.w, j.h));
    execFileSync(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${path.join(tmp, 'profile')}`,
      `--window-size=${j.w},${j.h}`, `--force-device-scale-factor=${j.scale}`, '--virtual-time-budget=6000',
      `--screenshot=${j.file}`, `file://${html}`], { stdio: 'ignore', timeout: 120000 });
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  return jobs.map((j) => j.file);
}
