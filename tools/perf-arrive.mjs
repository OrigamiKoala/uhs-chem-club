#!/usr/bin/env node
/**
 * perf-arrive.mjs — what a player sees change after the loading plate lifts, on a world or a bench. A reading aid, not a check.
 *
 * Opens each target in a production build, over a throttled line, with everything but the 3D canvas hidden, and takes pictures from the moment the
 * plate lifts while nothing is touched. Whatever differs from the settled picture was not ready when the plate went: a surface still wearing its
 * stand-in, a thing waiting for its shader. Reports for each target:
 *   plate     when the plate lifted (s)
 *   late      picture and model files that finished after it, and their KB
 *   change    the share of 16-pixel tiles that differ from the settled picture, at each moment; the last figure is the scene's own movement
 *   held      things a frame left out because their shader was not ready, summed over the frames after the plate
 *   memory    what the renderer holds (textures, buffers), and the script heap
 *
 *   node tools/perf-arrive.mjs <outdir> unit13 unit09/q1-handover ... [--build] [--net=40] [--phone] [--webgl] [--chain] [--walk=6]
 *     --net     the line in Mbit/s (40; 0 for none)      --phone  touch, 844x390 at 2x, WebGL 2
 *     --chain   the targets one after another on one page, as a player travels, to see what is given back
 *     --walk=s  then walks forward for s seconds and saves pictures of it (`<target>-walk-<n>.jpg`), and lists frames over 34 ms
 *     --stages=n  on a bench, then opens its next n stages: for how many frames, and ms, the new table stood there unfinished
 *     --stay=s  how long each arrival is watched (6)
 *     --why     what was fetched, by folder, and what the graphics memory holds, by size and kind
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { openGame } from './lib/dist-page.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const arg = (k, d) => { const a = args.find(x => x.startsWith(`--${k}=`)); return a ? a.split('=').slice(1).join('=') : d; };
const has = k => args.includes(`--${k}`);
const [out, ...targets] = args.filter(a => !a.startsWith('--'));
if (!out || !targets.length) { console.error('usage: node tools/perf-arrive.mjs <outdir> <unitNN[/quest]> ...'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const QUESTS = fs.readdirSync(path.join(root, 'src/learn/quests')).filter(d => /^unit\d+$/.test(d)).flatMap(d => fs.readdirSync(path.join(root, 'src/learn/quests', d)).filter(f => /^(q\d|boss).*\.js$/.test(f)).map(f => `${d}/${f.slice(0, -3)}`)).concat(fs.readdirSync(path.join(root, 'src/learn/sites')).filter(d => !d.startsWith('_') && !d.endsWith('.js')).map(d => `unit13/${d}`));
const NET = Number(arg('net', 40)), STAY = Number(arg('stay', 6)), WALK = Number(arg('walk', 0)), phone = has('phone');
const { BASE, open, quit } = await openGame({ build: has('build'), net: NET, phone, webgl: has('webgl') });

const stats = page => page.evaluate(() => { const r = window.__avalonStage?.renderer, m = r?.info?.memory || {}; const MB = v => Math.round((v || 0) / 1048576); return { backend: r?.backend?.isWebGPUBackend ? 'webgpu' : 'webgl2', textures: m.textures, texMB: MB(m.texturesSize), bufMB: MB((m.attributesSize || 0) + (m.indexAttributesSize || 0) + (m.storageAttributesSize || 0)), heapMB: MB(performance.memory?.usedJSHeapSize), calls: r?.info?.render?.drawCalls, ktris: Math.round((r?.info?.render?.triangles || 0) / 1000), pipelines: r?._pipelines?.caches?.size }; });

let at = null;
for (const t of targets) {
  const fresh = !at || !has('chain');
  if (fresh) { if (at) await at.ctx.close(); at = await open(); }
  const { page } = at, name = t.replace(/\W+/g, '-');
  try {
    if (fresh) {
      await page.goto(`${BASE}#/learn/${t}`);
      // A bench opens straight away only for a player who has been there: every quest counts as begun.
      if (t.includes('/')) await page.evaluate(ids => { for (const k of ids) window.__avalonSession.learn = { ...window.__avalonSession.learn, [k]: { stages: [0], completedAt: Date.now() } }; window.__avalonSession.saveLearn?.(); window.__avalonSession.saveSession?.(); }, QUESTS);
      await page.reload();
    } else await page.evaluate(h => { window.__arr.off = null; window.__arr.held = 0; window.__arr.frames = []; performance.clearResourceTimings(); window.location.hash = h; }, `#/learn/${t}`);
    await page.evaluate(() => { performance.setResourceTimingBufferSize(4000); });
    await page.waitForTimeout(400);
    await page.waitForFunction(() => window.__arr.off !== null && window.__avalonStage?.activeWorld, null, { timeout: 120000, polling: 16 });
    const shots = [], t0 = Date.now();
    const off = await page.evaluate(() => [window.__arr.off, performance.now()]);
    while (Date.now() - t0 < STAY * 1000) {
      const s = (off[1] - off[0] + Date.now() - t0) / 1000, file = `${out}/${name}-${String(shots.length).padStart(2, '0')}.jpg`;
      await page.screenshot({ path: file, type: 'jpeg', quality: 92, animations: 'allow' }); shots.push([s, file]);
      await page.waitForTimeout(shots.length < 8 ? 30 : 500);
    }
    const late = await page.evaluate(o => performance.getEntriesByType('resource').filter(r => r.responseEnd > o && /\.(jpg|webp|png|bin|glb|js|json)(\?|$)/.test(r.name)).map(r => [r.name.replace(/^https?:\/\/[^/]+/, ''), Math.round(r.encodedBodySize / 1024), Math.round(r.responseEnd - o)]), off[0]);
    const all = await page.evaluate(() => performance.getEntriesByType('resource').reduce((n, r) => n + r.encodedBodySize, 0) / 1048576);
    const held = await page.evaluate(() => window.__arr.held), S = await stats(page);
    const ch = JSON.parse(execFileSync('python3', [path.join(root, 'tools/lib/arrive-diff.py'), ...shots.map(s => s[1])], { encoding: 'utf8' }));
    console.log(`\n${t}  ${S.backend}  plate ${(off[0] / 1000).toFixed(1)} s  fetched ${all.toFixed(1)} MB  late ${late.length} files ${late.reduce((n, l) => n + l[1], 0)} KB  held ${held}`);
    console.log(`  change % ${shots.map((s, i) => `${s[0].toFixed(1)}s:${ch[i]}`).join('  ')}`);
    console.log(`  memory textures ${S.textures} = ${S.texMB} MB, buffers ${S.bufMB} MB, heap ${S.heapMB} MB; ${S.calls} draws, ${S.ktris} k triangles, ${S.pipelines} pipelines`);
    if (late.length) console.log(`  late: ${late.sort((a, b) => b[2] - a[2]).slice(0, 14).map(l => `${l[0]} (${l[2]} ms)`).join(', ')}`);
    if (has('why')) console.log(await page.evaluate(() => {
      const MB = v => (v / 1048576).toFixed(1), by = new Map(), add = (m, k, v) => { const e = m.get(k) || [0, 0]; e[0] += v; e[1]++; m.set(k, e); }, list = (m, n) => [...m].sort((a, b) => b[1][0] - a[1][0]).slice(0, n).map(([k, [v, c]]) => `    ${MB(v).padStart(7)} MB  ${String(c).padStart(4)}  ${k}`).join('\n');
      for (const r of performance.getEntriesByType('resource')) add(by, r.name.replace(/^https?:\/\/[^/]+/, '').split('?')[0].replace(/\/[^/]*$/, '') || '/', r.encodedBodySize);
      const S = window.__avalonStage, own = new Map(), tex = new Map(), mark = (scene, n) => scene?.traverse(o => { for (const m of [].concat(o.material || [])) for (const k in m) if (m[k]?.isTexture && !own.has(m[k])) own.set(m[k], n); });
      mark(S.activeWorld?.scene, 'world'); mark(S.shipScene, 'ship');
      const src = new Map(); for (const [t, v] of window.__tex) { const i = t.image || {}, kind = t.isRenderTargetTexture ? 'target' : t.isDepthTexture ? 'depth' : t.isCanvasTexture ? 'canvas' : t.isDataTexture ? 'data' : i.constructor?.name; add(tex, `${own.get(t) || 'other'} ${kind} ${i.width}x${i.height}${i.depth > 1 ? 'x' + i.depth : ''} ${t.isRenderTargetTexture || t.isDepthTexture ? t.name : ''} f${t.format} t${t.type}`, v); if (t.source) add(src, t.source.uuid, v); }
      const twice = [...src.values()].filter(e => e[1] > 1).reduce((n, e) => n + e[0] * (1 - 1 / e[1]), 0);
      return `  fetched:\n${list(by, 22)}\n  graphics memory (${MB([...window.__tex.values()].reduce((a, b) => a + b, 0))} MB; ${MB(twice)} MB is a picture sent more than once):\n${list(tex, 34)}`;
    }));
    if (arg('stages', 0)) await page.waitForFunction(() => window.__lqStage, null, { timeout: 12000 }).catch(async () => console.log('  no bench opened:', await page.evaluate(() => document.querySelector('.lq-loading, .learn-build-plate, main, #app')?.innerText?.slice(0, 160))));
    for (let n = 2; n < 2 + Number(arg('stages', 0)); n++) {
      const R = await page.evaluate(k => new Promise(done => {
        const names = new Map(); window.__avalonStage.renderer.userData.smooth.onHeld = (o, m) => { let q = o, s = ''; while (q && s.split('/').length < 5) { s = (q.name || q.type) + '/' + s; q = q.parent; } const rt = window.__avalonStage.renderer.getRenderTarget(); s += ' ' + (m.name || m.type) + ' in ' + (rt ? `${rt.texture?.name || 'target'} ${rt.width}x${rt.height}` : 'screen'); names.set(s, (names.get(s) || 0) + 1); };
        const S = window.__avalonStage, st = () => S.renderer.userData.smooth, t0 = performance.now(), log = []; if (!window.__lqStage) return done(null);
        window.__lqStage(k); const build = performance.now() - t0; let quiet = 0, swap = 0; const v = S.activeQuestViewer;
        const look = () => { const s = st(); log.push([performance.now() - t0, s.lastDeferred, s.inFlight]); if (!swap && !v?.coming) swap = performance.now() - t0; quiet = v?.coming || s.lastDeferred || s.inFlight ? 0 : quiet + 1; if (quiet > 20 || performance.now() - t0 > 6000) { const bad = log.filter(l => l[1] > 0); done({ names: [...names].slice(0, 6).map(e => e.join(' x')), build, swap, bad: bad.length, until: bad.length ? bad[bad.length - 1][0] : 0, most: Math.max(0, ...bad.map(l => l[1])), worst: Math.max(...log.map((l, i) => l[0] - (i ? log[i - 1][0] : 0))) }); } else requestAnimationFrame(look); };
        requestAnimationFrame(look);
      }), n);
      if (!R) break;
      console.log(`  stage ${n}: made in ${R.build.toFixed(0)} ms, on the plate at ${R.swap.toFixed(0)} ms; ${R.bad} frames with parts missing (up to ${R.most}), the last at ${R.until.toFixed(0)} ms; longest frame ${R.worst.toFixed(0)} ms${R.names.length ? `\n      held: ${R.names.join('; ')}` : ''}`);
      await page.waitForTimeout(400);
    }
    if (WALK) {
      await page.evaluate(() => { window.__arr.frames = []; window.__arr.held = 0; });
      await page.mouse.click(700, 400); await page.keyboard.down('KeyW'); const w0 = Date.now(); let n = 0;
      while (Date.now() - w0 < WALK * 1000) { await page.screenshot({ path: `${out}/${name}-walk-${String(n++).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 92 }); await page.waitForTimeout(60); }
      await page.keyboard.up('KeyW');
      const fr = await page.evaluate(() => [window.__arr.frames.map(f => f[1]), window.__arr.held]); const slow = fr[0].filter(f => f > 34);
      console.log(`  walk: ${fr[0].length} frames, ${slow.length} over 34 ms, worst ${Math.max(0, ...fr[0]).toFixed(0)} ms, held ${fr[1]}`);
    }
  } catch (e) { console.log(`\n${t}  failed: ${e.message.slice(0, 300)}`); }
}
await quit(0);
