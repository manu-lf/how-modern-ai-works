// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
// checklinks.mjs - checks every local href and src in the built pages.
// Run on its own (node tools/checklinks.mjs) or from the end of build.mjs.
// Reports links to missing files and to missing #anchors. External links are
// listed with --external but not fetched.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function htmlFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name === 'node_modules' || e.name.startsWith('.') || e.name === 'exports') return [];
    const p = path.join(dir, e.name);
    return e.isDirectory() ? htmlFiles(p) : e.name.endsWith('.html') ? [p] : [];
  });
}
const unescape = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

export function checkLinks({ external = false } = {}) {
  const pages = htmlFiles(ROOT);
  const ids = new Map(pages.map((p) => [p, new Set([...fs.readFileSync(p, 'utf8').matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]))]));
  const bad = [], ext = new Set();
  let n = 0;
  for (const p of pages) {
    const html = fs.readFileSync(p, 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
    for (const m of html.matchAll(/\b(href|src)="([^"]*)"/g)) {
      const u = unescape(m[2]); n++;
      if (/^https?:\/\//.test(u)) { ext.add(u); continue; }
      if (/^(mailto:|data:|javascript:)/.test(u)) continue;
      if (u === '') { bad.push([p, u, 'empty link']); continue; }
      const [beforeHash, frag] = u.split('#');
      const rawPath = beforeHash.split('?')[0];
      let target = rawPath ? path.resolve(path.dirname(p), decodeURIComponent(rawPath)) : p;
      if (rawPath.endsWith('/')) target = path.join(target, 'index.html');
      // The book downloads are built by tools/book.mjs (and in CI), so they may not exist yet.
      if (!fs.existsSync(target) && /^downloads\//.test(path.relative(ROOT, target))) continue;
      if (!fs.existsSync(target)) { bad.push([p, u, 'missing file']); continue; }
      if (frag && target.endsWith('.html') && !(ids.get(target) || new Set()).has(frag)) bad.push([p, u, 'missing anchor']);
    }
  }
  for (const [p, u, why] of bad) console.warn(`  broken link (${why}): ${path.relative(ROOT, p)} -> ${u}`);
  console.log(`links: ${pages.length} pages, ${n} links checked, ${bad.length} broken, ${ext.size} external (not fetched)`);
  if (external) console.log([...ext].sort().join('\n'));
  return bad.length;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exit(checkLinks({ external: process.argv.includes('--external') }) ? 1 : 0);
}
