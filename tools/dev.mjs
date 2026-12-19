#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * dev.mjs  (npm run dev)
 * Builds the site, serves it with bitwrench's bwcli, and rebuilds whenever
 * a source file changes. Refresh the browser to see the change.
 *
 *   npm install      # once, installs bitwrench (for bwcli)
 *   npm run dev      # then open http://localhost:6573
 *
 * PORT=3000 npm run dev  to use another port.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = process.env.PORT || '6573';
const bwcli = path.join(ROOT, 'node_modules', 'bitwrench', 'bin', 'bwcli.js');

if (!fs.existsSync(bwcli)) {
  console.error('bwcli not found. Run "npm install" once in this folder, then "npm run dev".');
  process.exit(1);
}

// Build once, then on every change to a source file.
function build() {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [path.join(ROOT, 'tools', 'build.mjs')], { cwd: ROOT, stdio: ['ignore', 'pipe', 'inherit'] });
    p.on('close', (code) => {
      console.log(code === 0 ? `[dev] rebuilt ${new Date().toLocaleTimeString()}` : '[dev] build failed, see above');
      resolve();
    });
  });
}

// Sources are markdown, the series manifest, lab scripts, figures, CSS and the build itself.
// Generated HTML is ignored so a build does not trigger another build.
const isSource = (f) => f && /\.(md|json|js|mjs|css)$/.test(f) && !f.includes('node_modules');
let timer = null, building = false, again = false;
function schedule() {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    if (building) { again = true; return; }
    building = true; await build(); building = false;
    if (again) { again = false; schedule(); }
  }, 150);
}

await build();

for (const dir of ['articles', 'assets', 'tools']) {
  fs.watch(path.join(ROOT, dir), { recursive: true }, (_, f) => { if (isSource(f)) schedule(); });
}
fs.watch(ROOT, (_, f) => { if (isSource(f) && f !== 'package.json' && f !== 'package-lock.json') schedule(); });

const server = spawn(process.execPath, [bwcli, 'serve', '.', '--port', PORT, '--listen', String(Number(PORT) + 1), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'inherit' });
console.log(`[dev] serving http://localhost:${PORT}  (Ctrl+C to stop)`);
const stop = () => { server.kill(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
