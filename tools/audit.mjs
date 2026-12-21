// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
//
// audit.mjs - an advisory editorial report, run before each check-in. It never
// fails and never blocks a commit; it lists things worth a look.
//
//   node tools/audit.mjs            all articles
//   node tools/audit.mjs rag mcp    only these slugs
//
// Four checks, from the review cycle:
//
// 1. Outcome - who is this for, and why should they care? Each article should
//    say, in its front matter, who it is for (audience:) and what a reader can
//    decide or do after reading it (outcome:). The report also counts the
//    article's personal "From the field" asides, as a rough sign of the
//    author's own point of view.
// 2. Timeless or dated - ideas should outlast the edition; facts that change
//    (model names and versions, prices, context sizes, "latest", "currently",
//    "this year") should sit in few places and carry an "as of" date. The
//    report lists dated-looking lines in sections with no "as of" date nearby.
//
// 3. Terms - a key concept or acronym is introduced properly where the series first
//    uses it, and later articles do not define it again. Using the dictionary
//    (assets/data/glossary.json), the report lists terms used in an article before
//    the one that introduces them, and later sentences that look like a second
//    definition. Both are pattern matches, so expect some false alarms.
//
// 4. Lab length - a lab has at most four experiments, each with about 150 words of text.
//    The report lists experiments over 180 words. Optional extras are not counted.
//
// The audit reads its pillars from NORTHSTAR.md, which says who the readers are and
// what each should get.
//
// The report prints a summary and writes the details to tmp/audit-report.md,
// which is not committed.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, loadSeries } from './series.mjs';

const series = loadSeries();
const only = process.argv.slice(2);
const articles = series.articles.filter((a) => a.folder && (!only.length || only.includes(a.slug)));

const DATED = [
  [/\b(GPT-\d[\w.-]*|o\d(-mini)?\b|Claude (Opus|Sonnet|Haiku|Fable)[\w .-]*\d|Gemini \d[\w.-]*|Llama \d[\w.-]*|Grok \d[\w.-]*|Mistral \w+ \d|DeepSeek[- ]\w*\d)/, 'model version'],
  [/\$\s?\d[\d,.]*( per|\/)|\bper (million|thousand) tokens\b|\bcents? per\b/i, 'price'],
  [/\b\d[\d,.]*\s?(k|K|thousand|million|M)\s+tokens?\b|context window of \d/, 'size or limit'],
  [/\b(currently|as of today|the latest (model|version|release)s?|newest (model|version)s?|this year|recently (launched|released|announced)|just (released|launched|announced))\b/i, 'time-relative wording'],
  [/\b(in|since|by) (20(2[3-9]|3\d))\b/, 'recent year'],
];
const AS_OF = /\bas of\b|\bat the time of writing\b|\bin (December|November|January|20\d\d) 20\d\d\b/i;

// Terms from the dictionary, each with the number of the article that introduces it.
const glossary = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'data', 'glossary.json'), 'utf8'));
const numOf = Object.fromEntries(series.articles.map((x) => [x.slug, x.n]));
const terms = Object.entries(glossary).filter(([, v]) => v && v.match && numOf[v.article])
  .map(([name, v]) => ({ name, src: v.match, re: new RegExp(v.match, 'i'), intro: numOf[v.article] }));
// Prose only: no code, comments, references, link addresses, titles or lines that
// point ahead to another article ("Article 9 covers MCP").
function prose(body) {
  return body.replace(/```[\s\S]*?```/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/\n## References[\s\S]*$/i, '').replace(/\n## Next[\s\S]*$/i, '')
    .replace(/`[^`]*`/g, '').replace(/\]\([^)]*\)/g, ']')
    .split('\n').filter((l) => l.trim() && !/^#/.test(l) && !/\{\{(n|part):/.test(l));
}

const lines = [], summary = [];
const push = (s = '') => lines.push(s);
push(`# Editorial audit, ${new Date().toLocaleDateString('en-CA', { timeZone: process.env.LF_TZ || 'America/Los_Angeles' })}`);
push('');
push('Advisory only. Nothing here blocks a commit. Four checks: does each article say who it is for and what the reader gets from it, are dated facts dated, are terms introduced once, where they are first used, and are the labs short?');
push('');
const ns = path.join(ROOT, 'NORTHSTAR.md');
if (fs.existsSync(ns)) {
  const pillars = (fs.readFileSync(ns, 'utf8').match(/## The four pillars[\s\S]*?(?=\n## )/) || [''])[0];
  push('Checked against NORTHSTAR.md. The four pillars:');
  push('');
  for (const m of pillars.matchAll(/^\* \*\*(.+?)\*\* - (.*)$/gm)) push(`* **${m[1]}** - ${m[2]}`);
} else push('NORTHSTAR.md is missing.');
push('');

for (const a of articles) {
  const file = path.join(ROOT, 'articles', a.folder, 'article.md');
  const src = fs.readFileSync(file, 'utf8');
  const fm = (src.match(/^---\n([\s\S]*?)\n---/) || [])[1] || '';
  const body = src.slice(fm.length + 8);
  const field = (k) => ((fm.match(new RegExp(`^${k}:\\s*"?(.*?)"?\\s*$`, 'm')) || [])[1] || '').trim();
  const audience = field('audience'), outcome = field('outcome');
  const field_ = (body.match(/\*\*Aside: From the field\*\*/g) || []).length;
  const hasShort = /\*\*The short version:\*\*/.test(body);
  const hasEssentials = /<!--\s*essentials-end\s*-->/.test(body);

  // Dated-looking lines, skipping code, references and sections that carry an "as of" date.
  const flagged = [];
  let section = '', sectionText = '', inCode = false, inRefs = false;
  const secs = body.split(/\n(?=## )/);
  for (const sec of secs) {
    section = (sec.match(/^## (.*)/) || [])[1] || '(opening)';
    inRefs = /^References/i.test(section);
    if (inRefs) continue;
    const dated = AS_OF.test(sec);
    inCode = false;
    for (const ln of sec.split('\n')) {
      if (/^\s*```/.test(ln)) { inCode = !inCode; continue; }
      if (inCode || !ln.trim() || ln.startsWith('<!--')) continue;
      for (const [re, kind] of DATED) {
        const m = ln.match(re);
        if (m && !dated) { flagged.push({ section, kind, text: m[0], line: ln.trim().replace(/\s+/g, ' ').slice(0, 160) }); break; }
      }
    }
  }

  // Model ids in example payloads date the examples; list them once per article.
  const ids = [...new Set([...body.matchAll(/"model":\s*"([^"]+)"/g)].map((m) => m[1]))];
  const early = [], again = [];
  const pl = prose(body);
  for (const t of terms) {
    if (a.n < t.intro) {
      const l = pl.find((x) => t.re.test(x));
      if (l) early.push(`${t.name} (introduced in Article ${t.intro})`);
    } else if (a.n > t.intro + 1) {
      const def = new RegExp(`(^|[.:] |\\*\\*)(An? |The )?(${t.src})(\\*\\*)?( is| are| means| stands for|, which (is|are|means)|, short for) (an?|the|when|how|short for|simply)\\b`, 'i');
      const l = pl.find((x) => def.test(x));
      if (l) again.push(`${t.name} (introduced in Article ${t.intro}): ${l.trim().match(def)[0].replace(/^[.:] /, '')}...`);
    }
  }
  const outcomeOk = !!(audience && outcome);
  summary.push({ n: a.n, slug: a.slug, outcomeOk, field_, flagged: flagged.length, hasEssentials, early: early.length, again: again.length });
  push(`## ${a.n}. ${a.title}`);
  push('');
  push(`* **Who it is for** - ${audience || 'not stated (add `audience:` to the front matter)'}`);
  push(`* **What the reader gets** - ${outcome || 'not stated (add `outcome:` to the front matter: what can a reader decide or do after this?)'}`);
  push(`* **Point of view** - ${field_} "From the field" aside${field_ === 1 ? '' : 's'}${hasShort ? '' : ', and no short version at the top'}${hasEssentials ? ', essentials split in place' : ''}`);
  push(`* **Dated facts without an "as of" date** - ${flagged.length || 'none found'}`);
  push(`* **Terms used before they are introduced** - ${early.length ? early.join(', ') : 'none found'}`);
  push(`* **Terms that may be defined again** - ${again.length ? again.join('; ') : 'none found'}`);
  if (ids.length) push(`* **Model ids in example payloads** - ${ids.join(', ')}. Fine as examples, as long as the article or the edition says when they were current.`);
  if (flagged.length) {
    push('');
    for (const f of flagged.slice(0, 12)) push(`  * ${f.section}: ${f.kind}, "${f.text}". ${f.line}`);
    if (flagged.length > 12) push(`  * ...and ${flagged.length - 12} more`);
  }
  push('');
}

// Lab length.
const long = [], crowded = [];
for (const a of articles) {
  const file = path.join(ROOT, 'articles', a.folder, 'lab.md');
  if (!fs.existsSync(file)) continue;
  const parts = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '').split(/^(?=###? )/m).filter((p) => /^## \d/.test(p));
  if (parts.length > 4) crowded.push(`* **Article ${a.n}** - ${parts.length} experiments`);
  for (const p of parts) {
    const n = p.replace(/^.*\n/, '').trim().split(/\s+/).length;
    if (n > 180) long.push(`* **Article ${a.n}, ${p.match(/^## (.*)/)[1]}** - ${n} words`);
  }
}
push('## Labs that run long');
push('');
push('A lab has at most four experiments, each with about 150 words of text. These are over 180 words, or have too many experiments.');
push('');
for (const l of [...crowded, ...long]) push(l);
if (!long.length && !crowded.length) push('None.');
push('');

fs.mkdirSync(path.join(ROOT, 'tmp'), { recursive: true });
const out = path.join(ROOT, 'tmp', 'audit-report.md');
fs.writeFileSync(out, lines.join('\n') + '\n');

const noOutcome = summary.filter((s) => !s.outcomeOk).length;
const noField = summary.filter((s) => !s.field_).length;
const dated = summary.reduce((t, s) => t + s.flagged, 0);
console.log(`audit (advisory): ${summary.length} articles. ${noOutcome} without a stated audience and outcome, ${noField} without a "From the field" aside, ${dated} dated-looking lines without an "as of" date.`);
console.log(`terms: ${summary.reduce((t, s) => t + s.early, 0)} used before the article that introduces them, ${summary.reduce((t, s) => t + s.again, 0)} possibly defined again later.`);
console.log(`labs: ${long.length} experiments over 180 words, ${crowded.length} labs with more than four experiments.`);
console.log(`details: ${path.relative(ROOT, out)}`);
