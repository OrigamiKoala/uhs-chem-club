#!/usr/bin/env node
/**
 * lodestone-cost.mjs — What each body of Lodestone costs to draw: meshes and thousands of triangles, by top group and by material, with the scanned pieces
 * read from the disk (the other checks build with a box for each).
 *
 *   node tools/lodestone-cost.mjs [rows] [--lite]
 */
import { installDomShim } from './lib/dom-shim.mjs';
installDomShim({ tier: 'T4' });
const { LodestoneWorld } = await import('../src/three/lodestone.js'), { piecesFromDisk } = await import('../src/three/lodestone/pictures.js'), { kit } = await import('../src/three/lib/lite.js');
await piecesFromDisk(); kit.asked = process.argv.includes('--lite');
const w = new LodestoneWorld(null), G = new Map(), K = new Map(), rows = Number(process.argv.find(a => /^\d+$/.test(a))) || 40; let D = 0, T = 0;
const add = (m, k, t) => { const e = m.get(k) || [0, 0]; e[0]++; e[1] += t; m.set(k, e); };
w.scene.traverse(o => {
  if (!o.isMesh || !o.visible) return; let top = o; while (top.parent && top.parent !== w.scene) top = top.parent;
  const t = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); D++; T += t;
  add(G, top.name || o.name || o.type, t); add(K, [].concat(o.material)[0].name || [].concat(o.material)[0].type, t);
});
console.log(`${D} draws, ${Math.round(T / 1000)}k triangles`);
for (const m of [G, K]) console.log([...m].sort((a, b) => b[1][1] - a[1][1]).slice(0, rows).map(([k, [d, t]]) => `${String(d).padStart(4)} ${(t / 1000).toFixed(1).padStart(7)}k ${k}`).join('\n') + '\n');
