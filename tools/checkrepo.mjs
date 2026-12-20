// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
//
// checkrepo.mjs - fails (exit 1) if anything private would be committed or published.
//
//   node tools/checkrepo.mjs          checks what git would commit: tracked files,
//                                     staged files and untracked files not ignored
//   node tools/checkrepo.mjs <dir>    checks a folder about to be published (CI runs
//                                     this on the Pages copy before deploying)
//
// It looks for private folders and files by path (working notes, review drafts,
// background material, Claude settings, keys) and for secrets by content
// (private keys, API key and token patterns). It changes nothing.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from './series.mjs';

const BAD_PATHS = [
  [/(^|\/)tmp\//, 'tmp/ holds review drafts and scripts'],
  [/(^|\/)about_manu\//, 'about_manu/ is private background material'],
  [/(^|\/)(notes|planning|_to_delete|_superseded[^/]*)\//, 'working notes from the parent folder'],
  [/(^|\/)\.claude\//, '.claude/ holds personal Claude Code settings'],
  [/(^|\/)\.env(\.|$)/, 'environment file'],
  [/(^|\/)\.ssh\//, 'SSH folder'],
  [/\.(key|pem|p12)$|(^|\/)id_(rsa|ed25519)/, 'key file'],
  [/\.(pptx|docx)$/i, 'office document, likely working material'],
  [/CV[^/]*\.pdf$|certificate[^/]*\.pdf$/i, 'CV or certificate'],
];
const BAD_TEXT = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key'],
  [/\bsk-(ant-|proj-)?[A-Za-z0-9_-]{24,}/, 'API key (sk-...)'],
  [/\bgh[pousr]_[A-Za-z0-9]{30,}/, 'GitHub token'],
  [/\bAKIA[0-9A-Z]{16}\b/, 'AWS access key'],
  [/\bxox[abpr]-[A-Za-z0-9-]{10,}/, 'Slack token'],
  [/\bAIza[0-9A-Za-z_-]{35}\b/, 'Google API key'],
  [/lilypad[^\n]{0,40}(password|passwd|secret)\s*[:=]/i, 'Lilypad credential'],
];
const TEXT_EXT = /\.(md|html?|js|mjs|cjs|json|ya?ml|txt|py|sh|css|svg|xml|toml|ini|env)$/i;

const arg = process.argv[2];
let files, base, what;
if (arg) {
  base = path.resolve(arg); what = `publish folder ${arg}`;
  files = [];
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : files.push(path.relative(base, p)); } })(base);
} else {
  base = ROOT; what = 'what git would commit';
  const git = (...a) => execFileSync('git', a, { cwd: ROOT }).toString().split('\n').filter(Boolean);
  files = [...new Set([...git('ls-files'), ...git('diff', '--cached', '--name-only'), ...git('ls-files', '--others', '--exclude-standard')])]
    .filter((f) => fs.existsSync(path.join(ROOT, f)));
}

const problems = [];
// The release manifest is built in CI and published, but not committed.
if (!arg) BAD_PATHS.push([/(^|\/)release-manifest\.json$/, 'generated in CI, not committed']);
for (const f of files) {
  const rel = f.split(path.sep).join('/');
  for (const [re, why] of BAD_PATHS) if (re.test(rel)) { problems.push(`${rel}: ${why}`); break; }
  if (!TEXT_EXT.test(rel) || /assets\/vendor\/|bitwrench\.umd\.min\.js$/.test(rel)) continue;
  const full = path.join(base, f);
  if (fs.statSync(full).size > 5e6) continue;
  const text = fs.readFileSync(full, 'utf8');
  for (const [re, why] of BAD_TEXT) if (re.test(text)) problems.push(`${rel}: looks like a ${why}`);
}

if (problems.length) {
  console.error(`repo check: ${problems.length} problem(s) in ${what}:\n  ` + problems.join('\n  '));
  process.exit(1);
}
console.log(`repo check: ${files.length} files in ${what}, nothing private found`);
