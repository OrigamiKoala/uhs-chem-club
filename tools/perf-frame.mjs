#!/usr/bin/env node
/**
 * perf-frame.mjs — what one frame of each world costs, from where a player lands and from its benches: the whole frame (the graphics card kept busy, so
 * the time is what the frame costs and not what the screen allows), the script's part in it, and what the script's part is spent on.
 *
 *   node tools/perf-frame.mjs unit13 [unit01 ...] [--build] [--phone] [--webgl] [--spots=3] [--passes] [--dpr=2]
 *     --try=file.js  runs that code on (S, r), the stage and the renderer, first: to compare a change before it is made
 *     --ab="r.drawingPipeline.nearFirst = on"   runs that with `on` true and false by turns, eight times each, and gives both times: the machine's own speed
 *               drifts by a third from one run to the next, so only what is measured by turns can be compared
 *     --passes  the graphics card's own clock on every pass of a frame (WebGPU), dearest first
 *
 * Run it alone: two at once share the graphics card and both read slow.
 */
import fs from 'node:fs';
import { openGame } from './lib/dist-page.mjs';

const args = process.argv.slice(2), has = k => args.includes(`--${k}`), arg = (k, d) => args.find(a => a.startsWith(`--${k}=`))?.split('=')[1] ?? d;
const units = args.filter(a => !a.startsWith('--'));
if (!units.length) { console.error('usage: node tools/perf-frame.mjs <unitNN> ...'); process.exit(1); }
const { BASE, open, quit } = await openGame({ build: has('build'), net: 0, phone: has('phone'), webgl: has('webgl'), dpr: Number(arg('dpr', 1)) });
const { page } = await open();

const measure = async ({ spots, passes, ab }) => {
  const S = window.__avalonStage, W = S.activeWorld, r = S.renderer, q = r.backend.device?.queue, gl = r.backend.gl, cam = S.camera, sleep = ms => new Promise(d => setTimeout(d, ms));
  S.isPaused = true;
  if (window.__try) window.__try(S, r);
  const px = new Uint8Array(4), idle = async () => { if (q) await q.onSubmittedWorkDone(); else { gl.finish(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } };
  const frame = () => { const a = performance.now(); W.update(1 / 60, cam.position); const b = performance.now(); (r._nodes || r.nodes).nodeFrame.update(); S._drawFrame++; S.draw(W.scene, cam); return [b - a, performance.now() - b]; };
  const run = async n => { let up = 0, dr = 0; const t = performance.now(), line = []; for (let i = 0; i < n; i++) { const [u, d] = frame(); up += u; dr += d; if (q) { line.push(q.onSubmittedWorkDone()); if (line.length > 2) await line.shift(); } else if (i % 2) await idle(); } await Promise.all(line); await idle(); return [(performance.now() - t) / n, up / n, dr / n]; };
  const views = [[cam.position.clone(), cam.quaternion.clone(), 'landing']];
  const benches = [...(W.benchAnchors?.values() || [])].map(a => [a.position[0] ?? a.position.x, a.position[2] ?? a.position.z]).filter(p => p.every(Number.isFinite));
  for (let k = 0; k < Math.min(spots, benches.length); k++) { const [x, z] = benches[Math.floor(k * benches.length / spots)], c = cam.clone(); c.parent = null; c.position.set(x + 7, (W.getTerrainHeight?.(x + 7, z + 5) ?? 0) + 1.6, z + 5); c.lookAt(x, c.position.y - 0.3, z); views.push([c.position.clone(), c.quaternion.clone(), `${Math.round(x)},${Math.round(z)}`]); }
  const out = [];
  for (const [p, quat, name] of views) {
    cam.position.copy(p); cam.quaternion.copy(quat); cam.updateMatrixWorld(true);
    for (let k = 0; k < 60; k++) { frame(); await sleep(k < 40 ? 4 : 16); }
    await run(6); let best = [Infinity]; for (let i = 0; i < 3; i++) { const x = await run(24); if (x[0] < best[0]) best = x; }
    r.info.autoReset = false; r.info.reset(); frame(); const { drawCalls, triangles } = r.info.render; r.info.autoReset = true;
    let by = ''; const b = r.backend;
    if (ab) {
      const set = new Function('S', 'r', 'on', ab), T = { true: [], false: [] }, mid = l => l.sort((x, y) => x - y)[l.length >> 1];
      for (let i = 0; i < 16; i++) { const on = (i + (i >> 1)) % 2 === 0; set(S, r, on); await run(3); T[on].push((await run(14))[0]); }
      set(S, r, true); by = `      with ${mid(T.true).toFixed(1)} ms, without ${mid(T.false).toFixed(1)} ms`;
    }
    if (passes && b.hasFeature?.('timestamp-query')) {
      const begin = b.beginRender, seen = new Map(), sums = new Map(); b.trackTimestamp = true;
      b.beginRender = function (c) { begin.call(this, c); const t = c.textures?.[0]; seen.set(this.getTimestampUID(c), `${t?.name || (c.depthTexture && !t ? 'depth' : 'screen')} ${c.width}x${c.height}`); };
      for (let f = 0; f < 36; f++) {
        seen.clear(); frame(); const names = new Map(seen), at = new Map(b.timestampQueryPool.render.queryOffsets), kind = b.timestampQueryPool.render, D = b.device, n = kind.currentQueryIndex; kind.currentQueryIndex = 0; kind.queryOffsets.clear();
        const A = D.createBuffer({ size: n * 8, usage: 0x200 | 0x4 }), B = D.createBuffer({ size: n * 8, usage: 0x8 | 0x1 }), e = D.createCommandEncoder(); e.resolveQuerySet(kind.querySet, 0, n, A, 0); e.copyBufferToBuffer(A, 0, B, 0, n * 8); q.submit([e.finish()]); await B.mapAsync(1);
        const T = [...new BigUint64Array(B.getMappedRange())].map(t => Number(t) / 1e6); B.destroy(); A.destroy(); if (f < 6) continue;
        // Passes overlap on this kind of card, so a pass's own share is from the end of the one before it to its own end.
        let last = 0; const one = new Map(); for (const [uid, o] of [...at].sort((x, y) => T[x[1] + 1] - T[y[1] + 1])) { const m = names.get(uid) || uid, ms = Math.max(0, T[o + 1] - Math.max(last, T[o])); last = Math.max(last, T[o + 1]); one.set(m, (one.get(m) || 0) + ms); }
        for (const [m, ms] of one) sums.set(m, (sums.get(m) || 0) + ms / 30);
      }
      b.beginRender = begin; b.trackTimestamp = false; by = [...sums].sort((x, y) => y[1] - x[1]).slice(0, 7).map(([m, ms]) => `      ${ms.toFixed(2)} ms  ${m}`).join('\n');
    }
    out.push({ by, name, all: best[0], update: best[1], draw: best[2], drawCalls, triangles });
  }
  S.isPaused = false; return out;
};
for (const u of units) {
  try {
    await page.goto(`${BASE}#/learn/${u}`); await page.reload();
    await page.waitForFunction(() => window.__arr.off !== null && window.__avalonStage?.activeWorld, null, { timeout: 120000 });
    await page.waitForTimeout(1200);
    if (arg('try')) await page.evaluate(src => { window.__try = new Function('S', 'r', src); }, fs.readFileSync(arg('try'), 'utf8'));
    for (const v of await page.evaluate(measure, { spots: Number(arg('spots', 3)), passes: has('passes'), ab: args.find(a => a.startsWith('--ab='))?.slice(5) })) console.log(`${u} ${v.name.padEnd(9)} frame ${v.all.toFixed(1).padStart(5)} ms   script ${(v.update + v.draw).toFixed(1).padStart(4)} (world ${v.update.toFixed(1)}, drawing ${v.draw.toFixed(1)})   ${v.drawCalls} draws, ${Math.round(v.triangles / 1000)} k triangles${v.by ? `\n${v.by}` : ''}`);
  } catch (e) { console.log(`${u}: failed: ${e.message.slice(0, 300)}`); }
}
await quit(0);
