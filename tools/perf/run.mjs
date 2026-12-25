#!/usr/bin/env node
// Performance budget: opens every scene straight from map.html#<key> in headless Chrome (DevTools protocol, no
// packages) and records triangles and draw calls of the opening shot, seconds until the scene shows and the
// worst frame on the way. Compares them with tools/perf/budget.json and exits 1 when a scene got worse.
//
//   node tools/perf/run.mjs                    every scene, compare with the budget
//   node tools/perf/run.mjs grc expo           some scenes
//   node tools/perf/run.mjs --update           write the measured numbers (plus margins) as the new budget
//   options: --ci (software GL, the GitHub runner), --chrome <path>, --out <file.json>, --keep (no budget check)
//
// The budget is kept per environment (local: a Mac's GPU, ci: software GL), since the look picks its passes by
// what the GPU offers; seconds get a wide margin and the worst frame is only reported. Frame rate is never checked.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = normalize(join(fileURLToPath(new URL('.', import.meta.url)), '../..'));
const args = process.argv.slice(2), flag = n => args.includes(n), opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const CI = flag('--ci') || !!process.env.CI, ENV = CI ? 'ci' : 'local';
const budgetPath = join(root, 'tools/perf/budget.json');
const budget = existsSync(budgetPath) ? JSON.parse(readFileSync(budgetPath, 'utf8')) : { scenes: {} };
const ALL = ['rebirth', 'expo', 'harlem', 'times', 'battle', 'ultron', 'sanctum', 'ferry', 'coney', 'village', 'heist', 'grc', 'reveal', 'bridge', 'liberty', 'rockefeller', 'gargantos', 'josie', 'kitchen', 'void', 'dodc', 'roosevelt', 'incursion'];
const keys = args.filter((a, i) => !a.startsWith('--') && !['--chrome', '--out'].includes(args[i - 1]));
const scenes = keys.length ? keys : ALL;

// ---------- a static server for the repo (the site has no build step)
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.bin': 'application/octet-stream', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const p = normalize(join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'));
  if (!p.startsWith(root) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(readFileSync(p));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const site = `http://127.0.0.1:${server.address().port}`;

// ---------- Chrome
const chromePath = opt('--chrome') || process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find(existsSync);
if (!chromePath) { console.error('No Chrome found (set CHROME=...)'); process.exit(2); }
const gl = CI ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : process.platform === 'darwin' ? ['--use-angle=metal'] : [];
const W = 1600, H = 1000, dport = 9300 + Math.floor(Math.random() * 500);
const prof = mkdtempSync(join(tmpdir(), 'perf-')); // Chrome's throwaway profile: deleted on exit
const chrome = spawn(chromePath, ['--headless=new', ...gl, '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', ...(CI ? ['--no-sandbox'] : []),
  `--window-size=${W},${H}`, `--remote-debugging-port=${dport}`, `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
process.on('exit', () => {
  try { chrome.kill('SIGKILL'); } catch {}
  // Chrome's helper processes can still be writing for a moment, which makes the delete fail: try for up to 3 s.
  for (let i = 0; i < 30; i++) {
    try { rmSync(prof, { recursive: true, force: true }); } catch {}
    if (!existsSync(prof)) break;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
  }
});
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(1));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let tabs; for (let i = 0; i < 100 && !tabs; i++) { await sleep(200); try { tabs = await (await fetch(`http://127.0.0.1:${dport}/json`)).json(); } catch {} }
if (!tabs) { console.error('Chrome did not start'); chrome.kill(); process.exit(2); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0, errs = [], logs = []; const pending = new Map();
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') errs.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split('\n')[0].slice(0, 200));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') logs.push(m.params.args.map(a => a.value ?? a.description ?? '').join(' ').split('\n')[0].slice(0, 200));
};
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => {
  // A page that stops drawing never answers a promise that waits for frames: give up after a minute.
  const m = await Promise.race([send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }), sleep(60000).then(() => ({}))]);
  if (m.result?.exceptionDetails && process.env.PERF_DEBUG) console.error('evaluate:', m.result.exceptionDetails.exception?.description?.split('\n')[0]);
  return m.result?.result?.value;
};
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
// Frame times from the first frame on, kept by the page itself.
await send('Page.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__f = []; (function f(t) { window.__f.push(t); requestAnimationFrame(f); })(performance.now());` });

// ---------- one scene
const SETTLE = CI ? 8000 : 4000, LIMIT = CI ? 300000 : 90000;
async function measure(key) {
  // A fresh page per scene (only the hash would change otherwise, and the page would not reload).
  await send('Page.navigate', { url: 'about:blank' }); await sleep(300);
  errs = []; logs = [];
  await send('Page.navigate', { url: `${site}/map.html?bench=1#${key}` });
  const t0 = Date.now(); let ok = false;
  while (Date.now() - t0 < LIMIT) {
    await sleep(250);
    ok = await evaluate(`(() => { const v = window.NYC && NYC.views[0]; return !!(v && v.state === 'ready' && v.key === ${JSON.stringify(key)}); })()`);
    if (ok) break;
  }
  if (!ok) return { key, fail: 'scene did not show in ' + LIMIT / 1000 + ' s', errors: [...new Set(errs)], logs: [...new Set(logs)] };
  const secs = await evaluate(`(() => { const f = window.__f; return +((f[f.length - 1] - f[0]) / 1000).toFixed(1); })()`);
  await sleep(SETTLE);   // the city around the scene streams in after it shows
  // The opening shot, held still: no orbit, no swing.
  const r = await evaluate(`new Promise(done => {
    const v = NYC.views[0], I = NYC.renderer.info, f = window.__f; let worst = 0;
    for (let i = 1; i < f.length; i++) worst = Math.max(worst, f[i] - f[i - 1]);
    v.cam.position.copy(v.home.p); v.controls.target.copy(v.home.t); v.cam.fov = v.home.fov; v.controls.autoRotate = false; v.swing = 0; v.fly = null;
    let n = 0; I.autoReset = false;
    (function step() { I.reset(); requestAnimationFrame(() => { if (++n < 4) step(); else { const out = { tris: I.render.triangles, calls: I.render.calls, programs: I.programs.length, worst: Math.round(worst) }; I.autoReset = true; done(out); } }); })();
  })`);
  if (!r || r.tris == null) return { key, fail: 'the page stopped answering', errors: [...new Set(errs)], logs: [...new Set(logs)] };
  return { key, secs, ...r, errors: [...new Set(errs)], logs: [...new Set(logs)] };
}

const results = [];
// One untimed page first: the first load of a run pays for Chrome's and the disk's cold start.
await send('Page.navigate', { url: `${site}/map.html?bench=1` }); await sleep(CI ? 20000 : 6000);
for (const key of scenes) {
  const r = await measure(key);
  results.push(r);
  console.log(key.padEnd(12), r.fail ? 'FAIL ' + r.fail : `tris ${String(r.tris).padStart(8)}  calls ${String(r.calls).padStart(5)}  toScene ${String(r.secs).padStart(5)} s  worst frame ${r.worst} ms  programs ${r.programs}`, r.errors.length ? '\n    uncaught: ' + r.errors.slice(0, 3).join(' | ') : '', r.logs.length ? '\n    console errors: ' + r.logs.slice(0, 2).join(' | ') : '');
}
ws.close(); chrome.kill(); server.close();
if (opt('--out')) writeFileSync(opt('--out'), JSON.stringify({ env: ENV, results }, null, 1));

// ---------- the budget
// Kept per environment (local: a Mac's GPU; ci: software GL on the GitHub runner), since the look picks its
// passes by what the GPU offers. tris and calls: measured + 3% (figures animate); seconds: generous.
const SLACK = { local: [2, 4], ci: [3, 10] };
if (flag('--update')) {
  budget.note = 'Per scene and environment: triangles and draw calls of the opening shot and seconds until the scene shows. Written by node tools/perf/run.mjs --update [--ci] [keys]. targets: where scenes should get to (not checked).';
  budget.targets = budget.targets || { tris: 1500000, calls: 600 };
  for (const r of results) if (!r.fail) {
    const [k, c] = SLACK[ENV];
    (budget.scenes[r.key] = budget.scenes[r.key] || {})[ENV] = { tris: Math.ceil(r.tris * 1.03), calls: Math.ceil(r.calls * 1.03), secs: +(r.secs * k + c).toFixed(1) };
  }
  budget.scenes = Object.fromEntries(ALL.filter(k => budget.scenes[k]).map(k => [k, budget.scenes[k]]));
  writeFileSync(budgetPath, JSON.stringify(budget, null, 1).replace(/\n {3,}/g, ' ').replace(/\n {2}\}/g, ' }') + '\n');
  console.log('budget written:', budgetPath);
  process.exit(0);
}
if (flag('--keep')) process.exit(0);
let bad = 0;
for (const r of results) {
  // CI without its own budget yet: triangles and calls against the Mac's (software GL mostly gets the same or a lower
  // tier of the look, but may be measured before all batching is done); seconds are not checked. Seed one with --ci --update from a run's perf.json machine.
  const own = (budget.scenes[r.key] || {})[ENV], mac = (budget.scenes[r.key] || {}).local;
  const b = own || (CI && mac ? { tris: mac.tris, calls: mac.calls, secs: Infinity } : null), why = [];
  if (r.fail) why.push(r.fail);
  else if (b) {
    if (r.tris > b.tris) why.push(`triangles ${r.tris} > budget ${b.tris}`);
    if (r.calls > b.calls) why.push(`draw calls ${r.calls} > budget ${b.calls}`);
    if (r.secs > b.secs) why.push(`${r.secs} s to the scene > budget ${b.secs} s`);
  } else console.log(`(no ${ENV} budget for ${r.key}: node tools/perf/run.mjs --update${CI ? ' --ci' : ''} ${r.key})`);
  // Uncaught exceptions fail; console errors are listed only (main already logs one from three's texture upload).
  if (r.errors && r.errors.length) why.push('uncaught: ' + r.errors.slice(0, 2).join(' | '));
  if (why.length) { bad++; console.log(`OVER  ${r.key}: ${why.join('; ')}`); }
}
const T = budget.targets;
if (T) { const over = results.filter(r => !r.fail && (r.tris > T.tris || r.calls > T.calls)).map(r => r.key); if (over.length) console.log(`(targets ${T.tris} tris / ${T.calls} calls, not checked: ${over.length} scenes still above: ${over.join(' ')})`); }
console.log(bad ? `${bad} scene(s) over budget` : 'all scenes within budget');
process.exit(bad ? 1 : 0);
