/* The Green Mire's outline while the region was not built (`outlines.js` BODIES.mire): fifteen trunks heaped at random. */
export const BODIES = {
  mire(ctx, g, r) {
    const { M } = ctx, hanks = [];
    for (let i = 0; i < 15; i++) {
      const a = i * 2.399, d = 7 + 9.2 * Math.sqrt(i), x = Math.cos(a) * d, z = Math.sin(a) * d, t = r() * 3.14, L = 9 + r() * 8, rr = 1.4 + r() * 1.1, c = Math.cos(t), s = Math.sin(t);
      g.add(limb(ctx, [x - c * L, rr * 0.5, z - s * L], [x + c * L, rr * (0.9 + r() * 2.4), z + s * L], rr, rr * 0.7, M.barkV, { seed: i * 13, cols: 11, rows: 5, broken: 1 }));
      for (let k = 0; k < 9; k++) { const f = (r() - 0.5) * 1.7 * L, q = k % 2 ? 1 : -1; hanks.push({ x: x + c * f - s * rr * 0.8 * q, y: rr * (1.5 + r() * 0.6), z: z + s * f + c * rr * 0.8 * q, L: 1 + r() * 1.6, w: 0.9 + r() * 0.8, turn: r() * 6.28 }); }
      // Shelves of fungus out of the trunk's side: half discs, thick at the wood and thin at the lip.
      for (let k = 0; k < 4; k++) { const f = (k / 3 - 0.5) * L * 1.2; const m = part(ctx, new THREE.CylinderGeometry(1.1 + r() * 0.5, 0.5, 0.3, 10, 1, false, 0, Math.PI), M.fungus, x + c * f - s * rr * 0.86, rr * (1.0 + (k % 2) * 0.5), z + s * f + c * rr * 0.86); m.rotation.y = Math.PI / 2 - t + Math.PI; g.add(m); }
    }
    g.add(ctx.forest.hanks(hanks));
  }
};
