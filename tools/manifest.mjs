// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works.
//
// manifest.mjs - writes release-manifest.json, a machine-readable record of a
// release: the version and date, and for each article its stable id (the
// slug), title, canonical URL, the date its source last changed, and SHA-256
// hashes of its article and lab sources. The book downloads are hashed too.
// Anyone can check a copy against it.
//
//   node tools/manifest.mjs [--base https://example.com/site]
// tools/book.mjs runs it after building the downloads.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ROOT, loadSeries } from './series.mjs';

const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const tz = process.env.LF_TZ || 'America/Los_Angeles';
const day = (d) => d.toLocaleDateString('en-CA', { timeZone: tz });
// The date a file last changed in git, else its modification time.
function changed(rel) {
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cI', '--', rel], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    if (out) return day(new Date(out));
  } catch { /* not a git checkout */ }
  return day(fs.statSync(path.join(ROOT, rel)).mtime);
}

export function writeManifest(series, { base = '', version, date } = {}) {
  version = version || JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
  date = date || day(new Date());
  const site = (base || series.siteUrl || '').replace(/\/$/, '');
  const url = (p) => (site ? `${site}/${p}` : p);
  const file = (rel) => (fs.existsSync(path.join(ROOT, rel)) ? { path: rel, sha256: sha(path.join(ROOT, rel)) } : null);
  const articles = series.articles.filter((a) => a.folder).map((a) => ({
    id: a.slug, n: a.n, title: a.title, part: a.part,
    url: url(`articles/${a.folder}/`), lab: fs.existsSync(path.join(ROOT, 'articles', a.folder, 'lab.md')) ? url(`articles/${a.folder}/lab.html`) : null,
    revised: changed(`articles/${a.folder}/article.md`),
    sources: [file(`articles/${a.folder}/article.md`), file(`articles/${a.folder}/lab.md`), file(`articles/${a.folder}/lab.js`)].filter(Boolean)
  }));
  const downloads = ['downloads/how-modern-ai-works.pdf', 'downloads/how-modern-ai-works-essentials.pdf', 'downloads/how-modern-ai-works.epub'].map(file).filter(Boolean)
    .map((f) => ({ ...f, url: url(f.path) }));
  const manifest = {
    title: series.seriesTitle, subtitle: series.seriesSubtitle, identifier: series.publicationId,
    version, date, author: series.author, publisher: series.publisher, url: site ? `${site}/` : null,
    copyright: series.copyright, license: { text: 'CC-BY-4.0', code: 'Apache-2.0' },
    attribution: `${series.seriesTitle} by ${series.author}, ${series.publisher}, licensed under CC BY 4.0${site ? `, ${site}/` : ''}`,
    articles, glossary: file('assets/data/glossary.json'), downloads
  };
  const out = path.join(ROOT, 'release-manifest.json');
  fs.writeFileSync(out, JSON.stringify(manifest, null, 2) + '\n');
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const i = process.argv.indexOf('--base');
  console.log('manifest:', path.relative(ROOT, writeManifest(loadSeries(), { base: i > 0 ? process.argv[i + 1] : '' })));
}
