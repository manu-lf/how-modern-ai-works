// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
// export.mjs - standalone copies of each article for publishing elsewhere
// (Google Drive, the company blog, LinkedIn), outside this website.
//
//   node tools/export.mjs                      # all articles
//   node tools/export.mjs 5 6                  # only these article numbers
//   node tools/export.mjs --base https://example.com/how-ai-works
//
// For each article it writes, under exports/ (gitignored):
//   NN_slug.md      Markdown that reads well on its own
//   NN_slug.docx    the same, as Word (needs pandoc)
//   figures/*.png   each figure as an image (needs Google Chrome or Chromium)
//
// What changes from the website version:
//   * Figures become images with their caption. Without Chrome, the caption is
//     kept and existing PNGs in exports/figures are reused.
//   * Hover definitions become a "Key terms" list at the end.
//   * Links to the lab become plain URLs when a base URL is known (--base, or
//     siteUrl in series.json). Without one, the link text is kept and the
//     closing line says the lab is on the series website.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { loadSeries } from './series.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'exports');
const FIG_DIR = path.join(OUT, 'figures');

const bwMod = require(path.join(ROOT, 'assets/js/bitwrench.umd.min.js'));
const bw = bwMod.default || bwMod;
const series = loadSeries();
globalThis.LF_SERIES = series.browser;
const GLOSSARY = series.glossary;
const LFFigures = require(path.join(ROOT, 'assets/js/lf-figures.js'));

const args = process.argv.slice(2);
const baseIdx = args.indexOf('--base');
const BASE = (baseIdx >= 0 ? args[baseIdx + 1] : series.siteUrl || '').replace(/\/$/, '');
const only = args.filter((a, i) => /^\d+$/.test(a) && i !== baseIdx + 1).map(Number);

function readDoc(file) {
  const self = (path.relative(ROOT, file).match(/^articles\/([\w-]+)\//) || [])[1];
  const raw = series.refs(fs.readFileSync(file, 'utf8'), self);
  const m = raw.match(/^---\n([\s\S]*?)\n---\n/);
  const meta = {};
  if (m) m[1].split('\n').forEach((line) => {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (!kv) return;
    let v = kv[2].trim();
    v = v.startsWith('[') ? v.slice(1, -1).split(',').map((x) => x.trim()).filter(Boolean) : v.replace(/^"(.*)"$/, '$1');
    meta[kv[1]] = v;
  });
  return { meta, body: m ? raw.slice(m[0].length) : raw };
}

function which(...names) {
  for (const n of names) {
    if (path.isAbsolute(n)) { if (fs.existsSync(n)) return n; continue; }
    try { return execFileSync('which', [n], { encoding: 'utf8' }).trim(); } catch { /* not found */ }
  }
  return '';
}
const CHROME = which('google-chrome', 'chromium', 'chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
const PANDOC = which('pandoc');

// Render one figure to PNG with headless Chrome, at twice its natural size.
const CSS = fs.readFileSync(path.join(ROOT, 'assets/css/lf-series.css'), 'utf8');
function figurePng(name) {
  const out = path.join(FIG_DIR, `${name}.png`);
  if (!CHROME) return fs.existsSync(out) ? out : '';
  const svgHtml = bw.html(LFFigures.figures[name]());
  const vb = svgHtml.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  const [w, h] = vb ? [Math.ceil(+vb[1]), Math.ceil(+vb[2])] : [960, 400];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lf-fig-'));
  // Animations are switched off so the image shows the finished figure.
  fs.writeFileSync(path.join(tmp, 'f.html'), `<!doctype html><html><head><style>${CSS}
    *, *::before, *::after { animation: none !important; transition: none !important; }
    .lf-pop, [class*="lf-pop"] { opacity: 1 !important; transform: none !important; }
    html, body { margin: 0; padding: 0; background: #fff; }
    svg { display: block; width: ${w}px; height: ${h}px; }</style></head><body>${svgHtml}</body></html>`);
  execFileSync(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    `--window-size=${w},${h}`, '--force-device-scale-factor=2', '--virtual-time-budget=4000',
    `--screenshot=${out}`, `file://${path.join(tmp, 'f.html')}`], { stdio: 'ignore', timeout: 60000 });
  fs.rmSync(tmp, { recursive: true, force: true });
  return fs.existsSync(out) ? out : '';
}

const articles = series.articles.filter((a) => a.folder && (!only.length || only.includes(a.n)));
fs.mkdirSync(FIG_DIR, { recursive: true });
const done = [];
for (const a of articles) {
  const dir = path.join(ROOT, 'articles', a.folder);
  const { meta, body } = readDoc(path.join(dir, 'article.md'));
  const labUrl = BASE ? `${BASE}/articles/${a.folder}/lab.html` : '';
  let md = body.trimStart();

  // Figures: an image and its caption.
  md = md.replace(/^<!--[ \t]*figure:[ \t]*([\w-]+)[ \t]*-->[ \t]*$/gm, (_, name) => {
    const cap = (LFFigures.captions && LFFigures.captions[name]) || '';
    const png = figurePng(name);
    const img = png ? `![${cap.replace(/[[\]]/g, '')}](figures/${name}.png)\n\n` : '';
    return `${img}*Figure: ${cap}*`;
  });
  // The end of the skimmable top of an article.
  md = md.replace(/^<!--[ \t]*essentials-end[ \t]*-->[ \t]*$/gm, `*${series.essentialsEnd || "That's the essentials. The rest is how it works under the hood."}*`);
  // Lab links: a plain URL, or the text with a note.
  md = md.replace(/\[([^\]]+)\]\(lab\.html\)/g, (_, text) => labUrl ? `[${text}](${labUrl})` : text);
  // Links to other articles on the site.
  md = md.replace(/\[([^\]]+)\]\(\.\.\/([\w-]+)\/(?:index\.html)?\)/g, (_, text, folder) =>
    BASE ? `[${text}](${BASE}/articles/${folder}/)` : text);

  // Hover definitions become a list.
  const terms = (meta.terms || []).filter((t) => GLOSSARY[t]);
  if (terms.length) {
    md = md.trimEnd() + '\n\n## Key terms\n\n' +
      terms.map((t) => `* **${t}** - ${GLOSSARY[t].def}`).join('\n') + '\n';
  }
  md = md.trimEnd() + `\n\n---\n\n*${series.seriesTitle}, Article ${a.n}. ${meta.author || series.author}, ${meta.author_title || series.authorTitle}.` +
    (labUrl ? ` Interactive lab: ${labUrl}*\n` : ` The interactive lab for this article is on the series website.*\n`);

  const base = a.folder;
  const mdFile = path.join(OUT, `${base}.md`);
  fs.writeFileSync(mdFile, md);
  let docx = '';
  if (PANDOC) {
    docx = path.join(OUT, `${base}.docx`);
    // Word gets the title from metadata, so the body starts after the H1.
    const forDocx = path.join(os.tmpdir(), `${base}.docx.md`);
    fs.writeFileSync(forDocx, md.replace(/^# .*\n+/, ''));
    execFileSync(PANDOC, [forDocx, '-f', 'markdown-yaml_metadata_block', '-o', docx, `--resource-path=${OUT}`,
      '--metadata', `title=${meta.title || a.title}`, '--metadata', `author=${meta.author || series.author}`,
      '--metadata', `subtitle=${series.seriesTitle}, Article ${a.n}`, '--shift-heading-level-by=0'], { cwd: OUT });
    fs.rmSync(forDocx, { force: true });
  }
  done.push(`${base}.md${docx ? ' + .docx' : ''}`);
}
console.log(`exported ${done.length} articles to exports/` + (CHROME ? '' : ' (no Chrome found: figures reused or captions only)') +
  (PANDOC ? '' : ' (no pandoc found: Markdown only)') + (BASE ? '' : ' (no base URL: lab links kept as text)'));
done.forEach((d) => console.log('  ' + d));
