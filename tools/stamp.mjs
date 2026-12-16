#!/usr/bin/env node
// Cache busting without a build step. staticwebapp.config.json lets browsers keep scripts, styles and data for a
// year without asking again, so every URL has to change when its file does:
//   - each local <script src> / <link href> in the pages gets ?v=<hash of that file>;
//   - window.V616 in each page lists the hashes of the scripts engine.js loads later (f) and one hash of
//     everything under data/ (d), which engine.js and city.js append to the files they fetch.
// The deploy workflow runs this before uploading, so nothing needs committing. Locally:
//   node tools/stamp.mjs           stamp the pages in place (undo with: git checkout -- index.html map.html)
//   node tools/stamp.mjs --check   exit 1 if the pages are not stamped for the current files
//   node tools/stamp.mjs --clean   remove the stamps (the committed form)
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const mode = process.argv[2] || '';
const PAGES = ['index.html', 'map.html'];
const SKIP = new Set(['tools', '.github', '.git', 'node_modules', '.cache', 'data', 'assets']);
const hash = b => createHash('sha1').update(b).digest('hex').slice(0, 10);
const walk = (dir, out = []) => {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n), rel = relative(root, p).split(sep).join('/');
    if (statSync(p).isDirectory()) { if (!SKIP.has(rel) && !n.startsWith('.')) walk(p, out); }
    else out.push(rel);
  }
  return out;
};
const code = walk(root).filter(p => /\.(js|css)$/.test(p) && !/-test\.|^shot\./.test(p));
const files = Object.fromEntries(code.map(p => [p, hash(readFileSync(join(root, p)))]));
const dataFiles = existsSync(join(root, 'data')) ? (function w(d, out = []) { for (const n of readdirSync(d).sort()) { const p = join(d, n); statSync(p).isDirectory() ? w(p, out) : out.push(p); } return out; })(join(root, 'data')) : [];
const data = hash(dataFiles.map(p => relative(root, p) + ':' + hash(readFileSync(p))).join('\n'));

let stale = false;
for (const page of PAGES) {
  const path = join(root, page), before = readFileSync(path, 'utf8');
  const tagged = new Set();
  let html = before.replace(/(<script src="|<link rel="stylesheet" href=")([^":?#]+\.(?:js|css))(?:\?v=[0-9a-f]*)?"/g, (m, pre, f) => {
    tagged.add(f);
    return mode === '--clean' || !files[f] ? `${pre}${f}"` : `${pre}${f}?v=${files[f]}"`;
  });
  const later = mode === '--clean' ? {} : { f: Object.fromEntries(Object.entries(files).filter(([f]) => f.endsWith('.js') && !tagged.has(f))), d: data };
  if (!/window\.V616 = \{.*?\};/.test(html)) throw new Error(page + ': no "window.V616 = {...};" line');
  html = html.replace(/window\.V616 = \{.*?\};/, `window.V616 = ${JSON.stringify(later)};`);
  if (html !== before) { stale = true; if (mode !== '--check') writeFileSync(path, html); }
  console.log(page, html === before ? 'unchanged' : mode === '--check' ? 'NOT stamped' : 'stamped', `(${tagged.size} tags, ${Object.keys(later.f || {}).length} later, data ${later.d || '-'})`);
}
if (mode === '--check' && stale) process.exit(1);
