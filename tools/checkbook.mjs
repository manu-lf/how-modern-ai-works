// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
// checkbook.mjs - checks the built book before it is published.
//
// Fails (exit 1) if either download is missing or empty, or if the EPUB has
// a broken internal link, a missing image, the wrong number of chapters, or
// a link back to the website's own pages (terms.html, ../ paths) that only
// works on the site. Lab links must be absolute URLs.
//
//   node tools/checkbook.mjs            checks downloads/
//   node tools/checkbook.mjs exports    checks another folder
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, loadSeries } from './series.mjs';

const dir = path.join(ROOT, process.argv[2] || 'downloads');
const NAME = 'how-modern-ai-works';
const series = loadSeries();
const problems = [];

for (const file of [`${NAME}.pdf`, `${NAME}-essentials.pdf`, `${NAME}.epub`]) {
  const f = path.join(dir, file);
  if (!fs.existsSync(f)) problems.push(`missing ${path.relative(ROOT, f)}`);
  else if (fs.statSync(f).size < 50000) problems.push(`${path.relative(ROOT, f)} is suspiciously small`);
}
const pdf = path.join(dir, `${NAME}.pdf`);
for (const p of [pdf, path.join(dir, `${NAME}-essentials.pdf`)]) if (fs.existsSync(p) && !fs.readFileSync(p).subarray(0, 5).toString().startsWith('%PDF')) problems.push(`${path.basename(p)} is not a PDF`);

const epub = path.join(dir, `${NAME}.epub`);
if (fs.existsSync(epub)) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lf-epub-'));
  execFileSync('unzip', ['-q', '-o', epub, '-d', tmp]);
  const files = [];
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : files.push(p); } })(tmp);
  const xhtml = files.filter((f) => /\.x?html$/.test(f));
  const ids = new Map(xhtml.map((f) => [f, new Set([...fs.readFileSync(f, 'utf8').matchAll(/ id="([^"]+)"/g)].map((m) => m[1]))]));
  for (const f of xhtml) {
    const html = fs.readFileSync(f, 'utf8'), rel = path.relative(tmp, f);
    for (const [, href] of html.matchAll(/<a [^>]*href="([^"]+)"/g)) {
      if (/^(https?:|mailto:)/.test(href)) continue;
      if (/terms\.html|^\.\.\//.test(href)) { problems.push(`${rel}: website-only link ${href}`); continue; }
      const [file, frag] = href.split('#');
      const target = file ? path.resolve(path.dirname(f), decodeURIComponent(file)) : f;
      if (!fs.existsSync(target)) { problems.push(`${rel}: link to missing file ${href}`); continue; }
      if (frag && ids.has(target) && !ids.get(target).has(frag)) problems.push(`${rel}: link to missing anchor ${href}`);
    }
    for (const [, src] of html.matchAll(/<(?:img|image)[^>]*?(?:src|xlink:href)="([^"]+)"/g)) {
      if (/^https?:/.test(src)) continue;
      if (!fs.existsSync(path.resolve(path.dirname(f), decodeURIComponent(src)))) problems.push(`${rel}: missing image ${src}`);
    }
  }
  // One chapter per article in the contents.
  const nav = files.find((f) => /nav\.xhtml$/.test(f));
  if (nav) {
    const want = series.articles.filter((a) => a.folder).length;
    const got = (fs.readFileSync(nav, 'utf8').match(/>Article \d+\./g) || []).length;
    if (got !== want) problems.push(`EPUB contents list ${got} chapters, expected ${want}`);
  } else problems.push('EPUB has no nav.xhtml');
  fs.rmSync(tmp, { recursive: true, force: true });
}

if (problems.length) {
  console.error(`book check: ${problems.length} problem(s)`);
  for (const p of problems) console.error('  ' + p);
  process.exit(1);
}
console.log(`book check: ${path.relative(ROOT, dir)}/ both PDFs and the EPUB present, EPUB links, images and chapters OK`);
