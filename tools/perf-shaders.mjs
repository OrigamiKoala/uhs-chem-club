#!/usr/bin/env node
/**
 * perf-shaders.mjs — what a first flight to a world waits for, shader by shader. A reading aid, not a check.
 *
 * Opens the star map on a fresh profile, flies to a world with every shader changed by a hair (nothing compiled before can be reused), and
 * reports how long the loading plate stood and which pipelines were compiled meanwhile: by the picture they are for, by how long each took,
 * and how many were at work at once.
 *
 *   node tools/perf-shaders.mjs thornmere [--build] [--foot=unit13] [--long=12] [--warm]
 *     --foot=unitNN  arrive on foot (a page opened on the world's address) instead of by ship
 *     --long=n       list the n pipelines that took longest
 *     --warm         leave the shaders as they are: a return visit
 *     --codes=dir    write each shader's text there, to compare
 */
import fs from 'node:fs';
import { openGame } from './lib/dist-page.mjs';
const args = process.argv.slice(2), arg = (k, d) => { const a = args.find(x => x.startsWith(`--${k}=`)); return a ? a.split('=').slice(1).join('=') : d; }, has = k => args.includes(`--${k}`);
const key = args.find(a => !a.startsWith('--')) || 'thornmere', foot = arg('foot', ''), LONG = Number(arg('long', 12)), codes = arg('codes', '');
const { BASE, open, quit } = await openGame({ build: has('build') });
const { page } = await open();
await page.addInitScript(({ salt, keep }) => {
  const D = window.GPUDevice?.prototype; if (!D) return;
  const P = window.__pipes = [], text = new WeakMap(), mod = D.createShaderModule;
  D.createShaderModule = function (d) {
    const code = salt ? d.code.replace(/(?<![\d.])(0\.5|1\.0)(?![\d])/g, (m, v) => (Number(v) + salt).toFixed(8)) : d.code, m = mod.call(this, { ...d, code });
    text.set(m, d.code); return m;
  };
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h; };
  const note = (d, how) => {
    const f = d.fragment ? text.get(d.fragment.module) : '', v = text.get(d.vertex?.module || d.compute?.module) || '';
    const p = { how, name: d.label || '', into: `${(d.fragment?.targets || []).map(t => t.format).join('+') || (d.compute ? 'compute' : 'depth only')} x${d.multisample?.count || 1}`, f: hash(f), v: hash(v), size: f.length + v.length, at: performance.now(), end: null };
    if (keep) { p.ftext = f; p.vtext = v; } P.push(p); return p;
  };
  for (const k of ['createRenderPipelineAsync', 'createComputePipelineAsync']) { const was = D[k]; D[k] = function (d) { const p = note(d, 'async'), r = was.call(this, d); const end = () => { p.end = performance.now(); }; r.then(end, end); return r; }; }
  for (const k of ['createRenderPipeline', 'createComputePipeline']) { const was = D[k]; D[k] = function (d) { const p = note(d, 'now'); const r = was.call(this, d); p.end = performance.now(); return r; }; }
}, { salt: has('warm') ? 0 : (1 + Math.floor(Math.random() * 90)) * 2.4e-7, keep: Boolean(codes) });
await page.goto('about:blank');
const t0 = Date.now();
await page.goto(`${BASE}#/${foot ? `learn/${foot}` : 'starmap'}`);
await page.waitForFunction(() => window.__arr?.off !== null && window.__avalonStage?.renderer, null, { timeout: 90000 });
let from = 0, to;
if (foot) { await page.waitForFunction(() => window.__avalonStage?.activeWorld && window.__arr.off !== null, null, { timeout: 120000, polling: 50 }); to = await page.evaluate(() => window.__arr.off); console.log(`${foot} on foot: plate off after ${(to / 1000).toFixed(1)} s`); }
else {
  const f = await page.evaluate(async key => {
    const st = window.__avalonStage, el = document.getElementById('loading-screen'), at = performance.now(); let most = 0;
    await st.loadWorld(key); const code = performance.now();
    st.requestVoyage({ key });
    await new Promise(done => { let up = false; const tick = () => { most = Math.max(most, st.renderer.info.memory.total); const on = el.classList.contains('is-active'); up ||= on; if ((up && !on) || performance.now() - at > 120000) done(); else setTimeout(tick, 20); }; tick(); });
    return { at, code, off: performance.now(), most: most / 1048576 };
  }, key);
  from = f.at; to = f.off;
  console.log(`flight to ${key}: ${((f.off - f.at) / 1000).toFixed(1)} s behind the plate (${((f.code - f.at) / 1000).toFixed(1)} s of it before the world was begun), graphics memory ${f.most.toFixed(0)} MB at most`);
}
const { pipes, log } = await page.evaluate(() => ({ pipes: window.__pipes, log: window.__avalonStage.renderer.userData.warmLog }));
const mine = pipes.filter(p => p.at >= from && p.at <= to), by = new Map();
for (const p of mine) { const e = by.get(p.into) || { n: 0, ms: 0, f: new Set(), v: new Set() }; e.n++; e.ms += (p.end ?? to) - p.at; e.f.add(p.f); e.v.add(p.v); by.set(p.into, e); }
console.log(`${mine.length} pipelines while it stood:`);
for (const [k, e] of [...by].sort((a, b) => b[1].n - a[1].n)) console.log(`  ${String(e.n).padStart(4)}  ${k}: ${e.f.size} fragment and ${e.v.size} vertex shaders, ${(e.ms / e.n).toFixed(0)} ms each on average`);
let busy = 0; const ev = mine.flatMap(p => [[p.at, 1], [p.end ?? to, -1]]).sort((a, b) => a[0] - b[0]); let n = 0, last = from; const spent = {};
for (const [t, d] of ev) { if (n) busy += t - last; const b = Math.min(n, 20); spent[b] = (spent[b] || 0) + t - last; n += d; last = t; }
console.log(`  compiling for ${(busy / 1000).toFixed(1)} s of ${((to - from) / 1000).toFixed(1)}; at once: ${Object.entries(spent).map(([k, v]) => `${k}: ${(v / 1000).toFixed(1)} s`).join(', ')}`);
console.log('warm-ups:'); for (const w of log.filter(w => w.at + (w.ms ?? 1e9) >= from && w.at <= to)) console.log(`  ${w.ms === null ? '  not done' : `${String(w.ms).padStart(7)} ms`} from ${((w.at - from) / 1000).toFixed(1).padStart(5)} s: ${w.of} ${w.part} for the ${w.build}, ${w.done} of ${w.objects}`);
if (LONG) { console.log('longest:'); for (const p of [...mine].sort((a, b) => (b.end ?? to) - b.at - (a.end ?? to) + a.at).slice(0, LONG)) console.log(`  ${((p.end ?? to) - p.at).toFixed(0).padStart(5)} ms  ${p.into}  ${p.size} characters  ${p.name}`); }
if (codes) { fs.mkdirSync(codes, { recursive: true }); mine.forEach((p, i) => { fs.writeFileSync(`${codes}/${String(i).padStart(3, '0')}-${p.into.replace(/\W+/g, '_')}.wgsl`, `// ${p.name}\n${p.vtext}\n// ---- fragment ----\n${p.ftext}`); }); }
await quit(0);
