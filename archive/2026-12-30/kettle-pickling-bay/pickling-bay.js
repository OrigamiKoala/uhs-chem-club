// Cut from src/three/kettle/stations.js on 2026-12-30. Reads that file's own helpers (start, finish, tank).

/**
 * THE PICKLING BAY. Scale is taken off the iron in acid here: the long acid tank and the rinse tank against the wall
 * behind the plate, a gantry over them carrying the burettes that dose the bath, the hoist and its basket, the fume
 * risers, the carboys the acid comes in and the rack the pickled plates dry on.
 */
export function buildPicklingBay(w) {
  const h = start(w, 'site-7', 'pickling-bay');
  const { k, G, M, g, room } = h;
  const z0 = room.z0 + 0.1, z1 = -2.75;
  tank(h, -8.0, 2.6, z0, z1, { mat: M.paintYellow, liquid: M.acid, rim: 1.1, level: 0.86 });
  tank(h, 3.6, 10.0, z0, z1, { mat: M.concrete, liquid: M.pool, rim: 1.1, level: 0.86 });
  const zc = (z0 + z1) / 2;
  // The gantry: four posts, two runway beams, a cross beam the burettes hang from.
  for (const x of [-8.3, 10.3]) for (const z of [z0 + 0.25, -2.35]) { k.post(g, x, z, 4.5, 0.2); h.round(x, z, 0.22); }
  for (const z of [z0 + 0.25, -2.35]) k.beam(g, [-8.4, 4.6, z], [10.4, 4.6, z], { d: 0.3, f: 0.2 });
  k.box(g, [0.2, 0.2, z1 - z0], M.steel, [-2.6, 4.5, zc]);
  for (const x of [-4.6, -2.6, -0.6]) {                                               // three burettes over the acid
    k.cyl(g, [0.045, 0.045, 2.3, 12], M.glass, [x, 3.15, zc], null, false);
    k.box(g, [0.14, 0.14, 0.14], M.brass, [x, 1.95, zc]);
    k.box(g, [0.18, 0.4, 0.18], M.caseDark, [x, 4.25, zc]);
    k.box(g, [0.06, 0.06, 0.3], M.steel, [x, 4.45, zc], null, false);
  }
  k.box(g, [0.8, 0.5, 0.6], M.rusted, [6.8, 4.25, zc]);                               // the hoist's crab, its chain and basket
  k.strut(g, [6.8, 4.0, zc], [6.8, 2.3, zc], 0.025, M.darkSteel, 5);
  k.box(g, [1.2, 0.5, 0.9], M.mesh, [6.8, 2.05, zc], null, false);
  for (const dx of [-0.6, 0.6]) for (const dz of [-0.45, 0.45]) k.box(g, [0.04, 0.5, 0.04], M.darkSteel, [6.8 + dx, 2.05, zc + dz], null, false);
  // The fume risers either side of the plate, up through the roof.
  for (const x of [-6.9, 7.0]) {
    k.box(g, [1.0, room.top - 0.1, 0.7], M.clad, [x, (room.top - 0.1) / 2 + 0.05, -2.3]);
    k.box(g, [1.1, 0.5, 0.8], M.darkSteel, [x, 1.3, -2.3], null, false);
    h.solid(x, -2.3, 0.55, 0.4);
  }
  // The carboys the acid comes in, in their baskets, on a rack along the left wall.
  const lx = room.x0 + 0.5;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
    const z = 1.2 + i * 1.0;
    if ((i + j) % 5 === 4) continue;
    k.cyl(g, [0.3, 0.26, 0.5, 14], M.timber, [lx, 0.35 + j * 1.0, z]);
    k.cyl(g, [0.2, 0.25, 0.4, 12], M.glassDark, [lx, 0.72 + j * 1.0, z]);
  }
  for (const z of [0.6, 3.7, 6.8]) for (const dx of [-0.35, 0.35]) k.box(g, [0.06, 2.0, 0.06], M.darkSteel, [lx + dx, 1.0, z]);
  k.box(g, [0.8, 0.05, 6.4], M.steel, [lx, 1.05, 3.7]);
  k.box(g, [0.8, 0.05, 6.4], M.steel, [lx, 0.06, 3.7]);
  h.solid(lx, 3.7, 0.45, 3.3);
  // The drying rack, plates on edge; and the soda bin for spills.
  k.box(g, [2.6, 0.1, 1.0], M.darkSteel, [5.2, 0.3, 10.6]);
  for (const dx of [-1.25, 1.25]) k.box(g, [0.08, 2.0, 0.9], M.darkSteel, [5.2 + dx, 1.0, 10.6]);
  k.box(g, [2.6, 0.08, 0.08], M.darkSteel, [5.2, 2.0, 10.6]);
  for (let i = 0; i < 9; i++) k.box(g, [0.04, 1.4 + (i % 3) * 0.12, 0.8], i % 4 ? M.ingot : M.steel, [4.2 + i * 0.25, 1.05 + (i % 3) * 0.06, 10.6], [0, 0, 0.06]);
  h.solid(5.2, 10.6, 1.35, 0.55);
  k.box(g, [2.0, 1.8, 1.4], M.timber, [-6.2, 0.9, 10.8]);
  k.box(g, [2.1, 0.08, 1.5], M.darkSteel, [-6.2, 1.84, 10.8], [0.12, 0, 0]);
  G.heap(g, 0.6, 0.3, M.sand, -4.7, 0, 10.9, { lumps: 0 });
  h.solid(-6.2, 10.8, 1.05, 0.75);
  h.hang(-4, 1.6, 4.4);
  h.hang(6.5, 4.8, 4.4);
  return finish(h);
}

