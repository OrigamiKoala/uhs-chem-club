#!/usr/bin/env node
/**
 * pick-lead-spots.mjs — place a world's side-lead props and items (an authoring aid; `verify:leads` is the check).
 *
 *   node tools/npc/pick-lead-spots.mjs <world>           print a spot for every prop or item that names `near`
 *   node tools/npc/pick-lead-spots.mjs <world> --write   and write them into src/npc/leads/<world>.js
 *
 * A prop or item with `near: '<post id>'` is placed on the walkable cell closest to 5 m of walking from that crew
 * post that passes every rule in `tools/lib/lead-spots.mjs`, and turned to face the post (the way the player comes
 * from). One without `near` keeps its spot and is only checked. Only the world's own lead file is written.
 */
import { readFileSync, writeFileSync } from 'node:fs';
const { installDomShim } = await import('../lib/dom-shim.mjs');
installDomShim({ tier: 'T4' });
const { leadWorld, spotProblems } = await import('../lib/lead-spots.mjs');

const key = process.argv[2];
const write = process.argv.includes('--write');
if (!key) { console.error('usage: node tools/npc/pick-lead-spots.mjs <world> [--write]'); process.exit(1); }
const W = await leadWorld(key);
const r2 = v => Math.round(v * 100) / 100;

/** Walking distance from `from` to every reachable cell. */
function flood(from) {
  const g = W.grid;
  const [si, sj] = g.cellOf(...from);
  const dist = new Float32Array(g.NI * g.NJ).fill(Infinity);
  const q = [];
  outer: for (let r = 0; r < 10; r++) for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) {
    if (g.open(si + di, sj + dj)) { dist[(si + di) * g.NJ + sj + dj] = 0; q.push([si + di, sj + dj]); break outer; }
  }
  for (let h = 0; h < q.length; h++) {
    const [i, j] = q[h];
    const d = dist[i * g.NJ + j];
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + a, nj = j + b;
      if (g.open(ni, nj) && dist[ni * g.NJ + nj] === Infinity) { dist[ni * g.NJ + nj] = d + 0.5; q.push([ni, nj]); }
    }
  }
  return q.map(([i, j]) => ({ c: g.center(i, j), d: dist[i * g.NJ + j] }));
}

const picks = [];
for (const t of W.things) {
  if (!t.near) {
    const bad = spotProblems(W, t.pos[0], t.pos[1], t.r, `${t.lead}/${t.id}`, { item: t.kind === 'item' });
    console.log(`${t.lead}/${t.id}: kept at [${t.pos}]${bad.length ? `: ${bad.join('; ')}` : ''}`);
    continue;
  }
  const post = W.posts.find(p => p.id === t.near);
  if (!post) { console.error(`${t.lead}/${t.id}: near names no post "${t.near}"`); process.exitCode = 1; continue; }
  let best = null, bs = Infinity;
  for (const { c: [x, z], d } of flood(post.pos)) {
    if (d < 2.5 || d > 14) continue;
    if (spotProblems(W, x, z, t.r, `${t.lead}/${t.id}`, { item: t.kind === 'item' }).length) continue;
    const s = Math.abs(d - 5);
    if (s < bs) { bs = s; best = [x, z]; }
  }
  if (!best) { console.error(`${t.lead}/${t.id}: no spot near ${t.near}`); process.exitCode = 1; continue; }
  const pos = [r2(best[0]), r2(best[1])];
  const yaw = r2(Math.atan2(post.pos[0] - pos[0], post.pos[1] - pos[1]));
  t.pos = pos;   // later picks keep clear of this one
  picks.push({ ...t, pos, yaw });
  console.log(`${t.lead}/${t.id}: [${pos}] yaw ${yaw} (near ${t.near})`);
}

if (write && picks.length) {
  const file = new URL(`../../src/npc/leads/${key}.js`, import.meta.url);
  let src = readFileSync(file, 'utf8');
  for (const p of picks) {
    const id = p.id.includes('-') ? `'${p.id}'` : p.id;
    const re = p.kind === 'prop'
      ? new RegExp(`(${id.replace(/[-']/g, m => `\\${m}`)}: \\{[^\\n]*?pos: )\\[[^\\]]*\\](, yaw: )?(-?[\\d.]+)?`)
      : new RegExp(`(item: \\{ id: '${p.id}'[^\\n]*?pos: )\\[[^\\]]*\\]`);
    if (!re.test(src)) { console.error(`${p.lead}/${p.id}: could not find its line to write`); process.exitCode = 1; continue; }
    src = p.kind === 'prop' ? src.replace(re, `$1[${p.pos.join(', ')}], yaw: ${p.yaw}`) : src.replace(re, `$1[${p.pos.join(', ')}]`);
  }
  writeFileSync(file, src);
  console.log(`wrote ${picks.length} spot(s) to src/npc/leads/${key}.js`);
}
