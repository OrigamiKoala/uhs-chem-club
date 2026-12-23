/**
 * bellows-cost.mjs — where Bellows' triangles and draws are, by mesh name (Node, no picture drawn).
 *
 *   node tools/bellows-cost.mjs [rows]
 */
import { installDomShim } from './lib/dom-shim.mjs';
installDomShim();
globalThis.window = globalThis.window || globalThis;
globalThis.window.addEventListener = globalThis.window.addEventListener || (() => {});
const { BellowsWorld } = await import('../src/three/bellows.js');
const w = new BellowsWorld(null);
const by = new Map(); let all = 0, meshes = 0, cast = 0;
w.scene.traverse(o => {
  if (!o.isMesh || !o.geometry) return;
  const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.count ?? 1), k = o.name || o.parent?.name || '?', r = by.get(k) || { t: 0, n: 0 };
  r.t += t; r.n++; by.set(k, r); all += t; meshes++; if (o.castShadow) cast += t;
});
console.log(`${meshes} meshes, ${(all / 1000).toFixed(0)} k triangles, ${(cast / 1000).toFixed(0)} k cast a shadow`);
for (const [k, r] of [...by].sort((a, b) => b[1].t - a[1].t).slice(0, Number(process.argv[2] || 40))) console.log(`${(r.t / 1000).toFixed(1).padStart(8)} k  ${String(r.n).padStart(3)}  ${k}`);
process.exit(0);
