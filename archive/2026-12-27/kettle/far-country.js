/** Retired 2026-12-27: Kettle's first far country (plain blocks), replaced by src/three/kettle/grand/far.js. Was in src/three/kettle/plant.js. */
/**
 * THE FAR COUNTRY, beyond the walk: not places, the horizon's own (`phys: 'ambient'`). North, a second works standing
 * cold; east, a gasholder in its guide frame; south, the pylons that carry the works' power out across the flat; west,
 * a battery of ovens with its quench tower.
 */
export function buildFarCountry(w) {
  const { M } = w;
  const k = kitFor(w);
  const g = new THREE.Group();
  g.name = 'far-country';
  g.userData.phys = 'ambient';
  const y0 = (x, z) => w.getTerrainHeight(x, z) - 0.5;
  // NORTH: the cold works. A long shed, a furnace with no top gear, three stacks of unequal height.
  {
    const [x, z] = [-60, -250], y = y0(x, z);
    k.slab(g, [110, 16, 30], M.farSheet, [x, y + 8, z], { tile: 6 });
    k.slab(g, [112, 0.6, 32], M.roofSheet, [x, y + 16.3, z], { tile: 6 });
    k.slab(g, [70, 4, 8], M.farSheet, [x - 10, y + 18.6, z], { tile: 6 });
    k.cyl(g, [5, 7.5, 34, 28], M.shell, [x + 74, y + 17, z + 6]);
    k.cyl(g, [3.0, 3.0, 26, 16], M.clad, [x + 90, y + 13, z + 2]);
    for (let i = 0; i < 17; i++) if (i % 5 !== 3) k.box(g, [3.6, 6.4, 0.3], M.window, [x - 50 + i * 6.2, y + 8.6, z + 15.1]);
    for (let i = 0; i < 18; i++) k.box(g, [0.6, 16.4, 0.5], M.darkSteel, [x - 53 + i * 6.2, y + 8.2, z + 15.2]);
    for (const h2 of [6, 14, 22, 30]) k.cyl(g, [6.4 - (h2 - 17) * 0.074 + 0.7, 6.4 - (h2 - 17) * 0.074 + 0.7, 0.4, 28], M.darkSteel, [x + 74, y + h2, z + 6], null, false);
    for (const [dx, h] of [[-66, 52], [-78, 44], [100, 60]]) k.cyl(g, [1.6, 2.6, h, 14], M.farBrick, [x + dx, y + h / 2, z - 14]);
  }
  // EAST: the gasholder: a bell inside a ring of guide columns, tied at three heights.
  {
    const [x, z] = [215, 70], y = y0(x, z), R = 20;
    k.cyl(g, [R, R, 22, 48], M.shell, [x, y + 11, z]);
    k.cyl(g, [R * 0.2, R, 2.4, 32], M.roofSheet, [x, y + 23.2, z]);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, b = (i + 1) / 12 * Math.PI * 2;
      const p = t => [x + Math.sin(t) * (R + 1.6), z + Math.cos(t) * (R + 1.6)];
      k.bar(g, [p(a)[0], y, p(a)[1]], [p(a)[0], y + 34, p(a)[1]], 0.6, M.rusted);
      for (const h of [12, 23, 34]) k.bar(g, [p(a)[0], y + h, p(a)[1]], [p(b)[0], y + h, p(b)[1]], 0.36, M.rusted);
    }
  }
  // SOUTH: six pylons going out across the flat from the yard's corner, the conductors between them.
  {
    let prev = null;
    for (let i = 0; i < 6; i++) {
      const x = 26 + i * 26, z = 128 + i * 44, y = y0(x, z), H = 30;
      for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) k.bar(g, [x + dx * 3.2, y, z + dz * 3.2], [x + dx * 0.5, y + H, z + dz * 0.5], 0.3, M.steel);
      for (const h of [8, 16, 23]) { const s = 3.2 - (2.7 * h) / H; k.bar(g, [x - s, y + h, z - s], [x + s, y + h, z + s], 0.18, M.steel); k.bar(g, [x + s, y + h, z - s], [x - s, y + h, z + s], 0.18, M.steel); }
      for (const h of [22, 27]) k.bar(g, [x - 6, y + h, z + 3.5], [x + 6, y + h, z - 3.5], 0.3, M.steel);
      const tips = [[-6, 22, 3.5], [6, 22, -3.5], [-6, 27, 3.5], [6, 27, -3.5]].map(([dx, h, dz]) => [x + dx, y + h - 0.6, z + dz]);
      if (prev) tips.forEach((t, n) => k.bar(g, prev[n], t, 0.07, M.darkSteel));
      prev = tips;
    }
  }
  // WEST: the oven battery: a long low block of ovens under a charging deck, the quench tower at its end.
  {
    const [x, z] = [-225, -30], y = y0(x, z);
    k.slab(g, [14, 9, 120], M.farBrick, [x, y + 4.5, z], { tile: 4 });
    for (let i = 0; i < 20; i++) k.box(g, [14.6, 9.4, 0.5], M.darkSteel, [x, y + 4.7, z - 57 + i * 6]);
    for (let i = 0; i < 20; i++) { k.box(g, [0.5, 5.6, 2.6], i % 7 === 2 ? M.rusted : M.oldIron, [x + 7.0, y + 4.4, z - 60 + i * 6 + 6]); k.box(g, [0.9, 0.5, 5.4], M.darkSteel, [x + 7.2, y + 7.8, z - 57 + i * 6 - 3]); }
    for (let i = 0; i < 20; i++) k.cyl(g, [0.45, 0.6, 3.2, 8], M.rusted, [x - 4, y + 11, z - 54 + i * 5.7]);
    k.slab(g, [10, 0.5, 122], M.concrete, [x, y + 9.4, z], { tile: 6 });
    k.box(g, [5, 5, 6], M.rusted, [x, y + 12.2, z + 20]);              // the charging car on the deck
    k.cyl(g, [5.2, 7.5, 30, 4], M.timber, [x + 2, y + 15, z - 78], [0, Math.PI / 4, 0]);   // the quench tower
    for (const dz of [-40, 0, 40]) k.cyl(g, [0.9, 1.4, 26, 10], M.farBrick, [x - 12, y + 13, z + dz]);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return g;
}
