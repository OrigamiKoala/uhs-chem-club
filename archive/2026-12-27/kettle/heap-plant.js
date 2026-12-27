// Retired 2026-12-27 from src/three/kettle/plant.js: the first, simple slag trestle and ore bridge. Replaced by `src/three/kettle/grand/yards.js`
// (buildSlagTrestle) and `src/three/kettle/grand/ore.js` (buildOreBridge, buildGrab). Kept for reference; nothing imports it.

/**
 * ON THE HEAPS (closed ground, never walked): the tipping trestle along the slag tip's crest with a slag pot standing on
 * it, and the ore bridge standing over the ore stock. Each is this works' own, and each is where its heap came from.
 */
export function buildHeapPlant(w) {
  const { M } = w;
  const k = kitFor(w), G = gearFor(w, k);
  const g = new THREE.Group();
  g.name = 'heap-plant';
  const ground = (x, z) => w.getTerrainHeight(x, z);
  const tip = w.plan.hills.find(h => h.id === 'slag-tip');
  if (tip) {
    // The trestle runs along the crest from the works' side to the tip's far end, level, on timber bents.
    const x = tip.rect.maxX - 26, z0 = tip.rect.minZ + 22, z1 = tip.rect.maxZ - 24, deck = tip.H + 2.6;
    for (let z = z0; z <= z1 + 0.1; z += 5) {
      const y = ground(x, z);
      for (const dx of [-1.1, 1.1]) k.bar(g, [x + dx * 1.5, y - 0.2, z], [x + dx, deck, z], 0.26, M.timber);
      k.box(g, [2.8, 0.26, 0.26], M.timber, [x, deck - 0.13, z]);
      k.bar(g, [x - 1.5, y + 0.4, z], [x + 1.1, deck - 0.5, z], 0.14, M.timber);
    }
    for (const dx of [-0.72, 0.72]) k.box(g, [0.08, 0.12, z1 - z0 + 2], M.steel, [x + dx, deck + 0.06, (z0 + z1) / 2], null, false);
    for (const dx of [-1.0, 1.0]) k.box(g, [0.24, 0.24, z1 - z0 + 2], M.timber, [x + dx, deck - 0.12, (z0 + z1) / 2]);
    const pz = z0 + 12;                                               // the slag pot on its car, tipped toward the slope
    k.box(g, [2.0, 0.3, 2.6], M.darkSteel, [x, deck + 0.33, pz]);
    const pot = G.lathe(g, [[0.001, -0.95], [0.5, -0.9], [0.78, -0.6], [1.2, 0.8], [1.3, 0.82], [1.3, 0.94], [1.14, 0.94], [1.05, 0.5], [0.001, 0.3]], M.oldIron, x - 0.3, deck + 1.5, pz, 24);
    pot.rotation.z = 0.5;
    for (const dz of [-0.8, 0.8]) for (const dx of [-0.72, 0.72]) k.cyl(g, [0.26, 0.26, 0.1, 12], M.oldIron, [x + dx, deck + 0.3, pz + dz], [0, 0, Math.PI / 2]);
  }
  const ore = w.plan.hills.find(h => h.id === 'ore-stock');
  if (ore) {
    // The ore bridge: two braced legs across the stock, a truss between them, the grab hanging over the heap.
    const zc = (ore.rect.minZ + ore.rect.maxZ) / 2, xa = ore.rect.minX + 5, xb = ore.rect.maxX - 6, top = 19;
    for (const x of [xa, xb]) {
      for (const dz of [-4, 4]) {
        k.bar(g, [x, ground(x, zc + dz) - 0.2, zc + dz], [x, top, zc + dz * 0.25], 0.5, M.steel);
        k.box(g, [1.4, 0.5, 1.4], M.concrete, [x, ground(x, zc + dz) + 0.1, zc + dz]);
      }
      k.bar(g, [x, 7, zc - 2.9], [x, 7, zc + 2.9], 0.3, M.rusted);
      k.bar(g, [x, 13, zc - 1.9], [x, 13, zc + 1.9], 0.3, M.rusted);
    }
    for (const dz of [-1, 1]) {
      k.bar(g, [xa - 6, top, zc + dz], [xb + 5, top, zc + dz], 0.4, M.steel);
      k.bar(g, [xa - 6, top + 2.6, zc + dz], [xb + 5, top + 2.6, zc + dz], 0.3, M.steel);
      const n = 12;
      for (let i = 0; i <= n; i++) {
        const x = xa - 6 + (xb + 11 - xa) * (i / n);
        k.bar(g, [x, top, zc + dz], [x, top + 2.6, zc + dz], 0.16, M.rusted);
        if (i < n) k.bar(g, [x, top + (i % 2 ? 2.6 : 0), zc + dz], [xa - 6 + (xb + 11 - xa) * ((i + 1) / n), top + (i % 2 ? 0 : 2.6), zc + dz], 0.14, M.rusted);
      }
    }
    const gx = xa + 14;
    k.box(g, [3.2, 2.2, 2.6], M.clad, [gx, top + 1.3, zc]);            // the trolley and its cab
    k.strut(g, [gx, top, zc], [gx, 13.5, zc], 0.05, M.darkSteel, 5);
    for (const s of [-1, 1]) k.box(g, [1.3, 1.5, 1.8], M.rusted, [gx + s * 0.75, 12.6, zc], [0, 0, s * 0.45]);   // the grab's two jaws
  }
  return g;
}
