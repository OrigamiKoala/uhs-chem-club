/**
 * kettle/grand/furnace.js — the blast furnace's own works: the gas uptakes and the tower at its top, the downcomer to the dust catcher and the washer
 * behind it, a third stove, the bridges between the stoves' heads, the lift, and the skip bridge that climbs from the stockhouse to the bells.
 */

import * as THREE from 'three';
import { Rig, TAU, polar, mix, mix3 } from './kit.js';

const FX = 0, FZ = -72;
/** The skip bridge: the foot and the head of its rails, in the plane z = FZ. */
export const SKIP = { foot: [41.2, 1.4], head: [2.35, 33.6], tracks: [-0.74, 0.74] };

/** Gas goes up four pipes from the throat, crosses over into one, and comes down it to the dust catcher; what the charge needs stands among them. */
export function buildTop(w) {
  const A = new Rig(w, 'furnace-top'), X = FX, Z = FZ;
  // The uptakes, lined and riveted, leaving the throat's cone at its shoulders.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      A.pipe('shell', [[X + sx * 1.5, 24.2, Z + sz * 1.5], [X + sx * 2.15, 26.4, Z + sz * 2.15], [X + sx * 2.15, 35.4, Z + sz * 2.15]], 0.52, { every: 2.6, hoops: true, bend: 1.4, ends: false });
      A.rivetRing('darkSteel', X + sx * 2.15, 30.2, Z + sz * 2.15, 0.53, 14, 0.03);
    }
    A.pipe('shell', [[X + sx * 2.15, 35.2, Z + 2.15], [X + sx * 2.15, 37.2, Z + 1.4], [X + sx * 2.15, 38.2, Z - 2.2], [X + sx * 1.0, 38.7, Z - 5.0], [X, 38.5, Z - 6.6]], 0.6, { every: 2.4, hoops: true, bend: 1.6, ends: false });
    A.pipe('shell', [[X + sx * 2.15, 35.2, Z - 2.15], [X + sx * 2.15, 41.6, Z - 2.15]], 0.52, { every: 2.4, hoops: true, ends: false });
    // The bleeder on each: a mushroom valve on a seat, its lever and its counterweight.
    A.lathe('rusted', [[0.55, 0], [0.7, 0.05], [0.7, 0.2], [0.5, 0.26]], 22, [X + sx * 2.15, 41.55, Z - 2.15]); A.lathe('oldIron', [[0.001, 0.62], [0.2, 0.56], [0.62, 0.32], [0.64, 0.26], [0.1, 0.3]].reverse(), 22, [X + sx * 2.15, 41.7, Z - 2.15], { solid: false });
    A.beam('steel', [X + sx * 2.15, 42.4, Z - 3.6], [X + sx * 2.15, 42.4, Z - 1.6], [0.1, 0.14], {}); A.beam('steel', [X + sx * 2.15, 41.6, Z - 3.0], [X + sx * 2.15, 42.4, Z - 3.0], 0.1, {}); A.box('oldIron', [0.4, 0.5, 0.4], [X + sx * 2.15, 42.3, Z - 3.7], { c: 0.04 });
  }
  // The downcomer: over a metre and a half of brick-lined pipe down the sky, hung from the tower and stayed.
  A.pipe('shell', [[X, 38.9, Z - 5.6], [X, 37.6, Z - 7.6], [X, 26.6, Z - 17.0], [X, 23.4, Z - 17.5]], 0.86, { every: 2.7, hoops: true, bend: 2.6, ends: false });
  A.lathe('shell', [[0.86, 0], [0.86, 0.5], [0.7, 0.95], [0.001, 1.15]], 24, [X, 38.4, Z - 6.1], { solid: false });

  /* THE TOWER on the throat gallery: four lattice legs, its decks round the hopper, the bell beams, the sheaves, a sheeted cap. */
  const S = 3.55, y0 = 22.55, y1 = 43.4;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.lattice('steel', [X + sx * S, y0, Z + sz * S], [X + sx * S, y1, Z + sz * S], 0.42, 0.42, { n: 34, chord: 0.085, brace: 0.045 });
  for (const y of [28, 33.4, 39.4, y1]) for (const s of [-1, 1]) { A.joist('steel', [X - S, y - 0.2, Z + s * S], [X + S, y - 0.2, Z + s * S], 0.36, 0.2); if (!(s > 0 && y < 36 && y > 30)) A.joist('steel', [X + s * S, y - 0.2, Z - S], [X + s * S, y - 0.2, Z + S], 0.36, 0.2); else for (const e of [-1, 1]) A.joist('steel', [X + S, y - 0.2, Z + e * S], [X + S, y - 0.2, Z + e * 1.8], 0.36, 0.2); }
  for (const [a, b] of [[23, 27.7], [28.2, 33], [33.8, 39], [39.6, 43]]) for (const s of [-1, 1]) { A.beam('steel', [X - S, a, Z + s * S], [X + S, b, Z + s * S], [0.07, 0.1], { solid: false, tier: 0 }); A.beam('steel', [X + S, a, Z + s * S], [X - S, b, Z + s * S], [0.07, 0.1], { solid: false, tier: 0 }); if (s < 0) { A.beam('steel', [X + s * S, a, Z - S], [X + s * S, b, Z + S], [0.07, 0.1], { solid: false, tier: 0 }); A.beam('steel', [X + s * S, a, Z + S], [X + s * S, b, Z - S], [0.07, 0.1], { solid: false, tier: 0 }); } }
  // Charging floor round the hopper, open to the skips on the east.
  A.span('deckPlate', X - S - 0.9, X - 1.95, 33.4, 33.46, Z - S - 0.9, Z + S + 0.9, {}); for (const s of [-1, 1]) A.span('deckPlate', X - 1.95, X + S + 0.9, 33.4, 33.46, s < 0 ? Z - S - 0.9 : Z + 1.95, s < 0 ? Z - 1.95 : Z + S + 0.9, {});
  A.rail('paintYellow', [[X + S + 0.85, 33.46, Z - 1.95], [X + S + 0.85, 33.46, Z - S - 0.85], [X - S - 0.85, 33.46, Z - S - 0.85], [X - S - 0.85, 33.46, Z + S + 0.85], [X + S + 0.85, 33.46, Z + S + 0.85], [X + S + 0.85, 33.46, Z + 1.95]]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { A.beam('steel', [X + sx * S, 32.4, Z + sz * S], [X + sx * (S + 0.85), 33.38, Z + sz * S], 0.08, { solid: false, tier: 0 }); A.beam('steel', [X + sx * S, 32.4, Z + sz * S], [X + sx * S, 33.38, Z + sz * (S + 0.85)], 0.08, { solid: false, tier: 0 }); }
  A.lathe('rusted', [[1.62, 31.5], [2.0, 33.3], [2.02, 33.9], [1.9, 33.9], [1.5, 31.6]], 28, [X, 0, Z], { solid: false });
  // The bells hang from two beams balanced on a pedestal: the rods go down through the hopper, the weights hang behind.
  A.deck(X - S, X + S, Z - S, Z - 1.2, 39.45, { sides: 's', d: 0.2 });
  for (const s of [-0.55, 0.55]) { A.slab('oldIron', [[-3.3, -0.12], [0, -0.36], [2.9, -0.1], [2.9, 0.1], [0, 0.36], [-3.3, 0.12]], 0.14, [X + s, 36.6, Z - 1.2], { ry: Math.PI / 2 }); A.drum('steel', 0.14, 0.4, 14, [X + s, 36.6, Z - 1.2], 'x', { tier: 0 }); A.rod('steel', [X + s, 36.5, Z - 4.0], [X + s, 34.6, Z - 4.0], 0.04, 8); A.box('oldIron', [0.75, 1.1, 0.75], [X + s * 1.0, 34.2, Z - 4.0], { c: 0.05 }); }
  for (const s of [-0.55, 0.55]) A.rod('steel', [X + s * 0.3, 36.45, Z + 1.55 * 0 + 0.0], [X + s * 0.3, 31.6, Z], 0.05 - s * 0.01, 10); A.beam('steel', [X, 33.46, Z - 1.95], [X, 36.4, Z - 1.4], [0.7, 0.2], {}); A.beam('oldIron', [X - 0.55, 36.55, Z + 0.0], [X + 0.55, 36.55, Z], [0.12, 0.2], { solid: false, tier: 0 });
  // The sheaves for the skips' ropes, high at the back, and the cap over all.
  for (const s of [-1, 1]) { A.within([X - 0.4, 41.6, Z + s * 0.74], () => A.wheel('oldIron', 0.95, { rim: 0.12, thick: 0.16, spokes: 8, n: 32 })); A.beam('steel', [X - 1.5, 41.5, Z + s * 0.74 - s * 0.25], [X + 0.7, 41.5, Z + s * 0.74 - s * 0.25], [0.12, 0.26], {}); A.beam('steel', [X - 1.5, 41.5, Z + s * 0.74 + s * 0.25], [X + 0.7, 41.5, Z + s * 0.74 + s * 0.25], [0.12, 0.26], {}); } for (const x of [X - 1.45, X + 0.65]) A.joist('steel', [x, 41.2, Z - S], [x, 41.2, Z + S], 0.32, 0.2);
  A.gable(X - S, X + S, Z - S, Z + S, y1 + 0.1, 1.5, { axis: 'x', over: 0.5, frames: [X - S, X, X + S] }); for (const s of [-1, 1]) A.beam('darkSteel', [X + s * 0.2, y1 + 1.8, Z], [X + s * 0.2, y1 + 1.8, Z], 0.05, {}); A.rod('darkSteel', [X, y1 + 1.6, Z], [X, y1 + 4.2, Z], 0.035, 6);
  for (const [x, z, yw] of [[X - S - 0.45, Z + 1.0, -Math.PI / 2]]) { A.ladder('steel', x, 26.4, 33.4, z, yw, {}); A.ladder('steel', x + 0.2, 33.5, 39.4, z - 2, yw, {}); }
  for (const [x, z] of [[X - 3.3, Z + 3.9], [X + 3.3, Z + 3.9], [X - 3.3, Z - 3.9]]) A.lamp(x, 35.6, z, { s: 1.6, arm: [x, 36.4, z - Math.sign(z - Z) * 0.5] });
  // Water for the shell: a header round the throat, its feeds hanging down in a skirt.
  A.ring('rusted', X, 22.0, Z, 3.95, 0.07, { n: 44, tier: 0 }); for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * TAU, [p, q] = polar(1, a); A.bar('rusted', [X + p * 3.95, 22.0, Z + q * 3.95], [X + p * 5.55, 11.2, Z + q * 5.55], 0.022, 5, { tier: 1 }); }
  return A.done();
}

/** THE DUST CATCHER and THE WASHER: a great riveted bottle on columns where the gas drops its dust, then a tower of sprays. */
export function buildGasPlant(w) {
  const A = new Rig(w, 'gas-plant'), x = 0, z = -89.5, R = 3.3;
  A.lathe('shell', [[0.5, 4.3], [0.62, 4.4], [R - 0.1, 9.9], [R, 10.3], [R, 19.0], [R - 0.12, 19.5], [1.15, 22.6], [1.02, 23.0], [1.02, 24.0], [0.9, 24.0]], 40, [x, 0, z]);
  for (const y of [10.3, 12.1, 13.9, 15.7, 17.5, 19.0]) { A.hoop('shell', x, y, z, R, 0.16, 0.025, 40); A.rivetRing('darkSteel', x, y + 0.08, z, R + 0.025, 60, 0.035); }
  for (const [y, r] of [[7.2, 1.98], [21, 2.1]]) A.hoop('shell', x, y, z, r, 0.12, 0.05, 36);
  A.lathe('darkSteel', [[R, 10.0], [R + 0.42, 10.0], [R + 0.42, 10.06], [R + 0.06, 10.1], [R + 0.06, 10.5], [R + 0.42, 10.54], [R + 0.42, 10.6], [R, 10.6]], 40, [x, 0, z], {});
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, [p, q] = polar(R + 0.2, a), b = (i + 1.5) / 8 * TAU, [p2, q2] = polar(R + 0.2, b); A.column('steel', x + p, z + q, 0, 10, { yaw: a, d: 0.38, f: 0.32 }); for (let k = 0; k < 3; k++) A.box('darkSteel', [0.05, 0.42, 0.34], [0, 0, 0], { solid: false, tier: 2 }); if (i !== 3 && i !== 7) { A.bar('steel', [x + p, 0.8, z + q], [x + p2, 9.6, z + q2], 0.032, 6, { tier: 0 }); A.bar('steel', [x + p2, 0.8, z + q2], [x + p, 9.6, z + q], 0.032, 6, { tier: 0 }); } A.beam('steel', [x + p, 5.2, z + q], [x + p2, 5.2, z + q2], [0.12, 0.16], {}); }
  A.gallery(x, 19.1, z, R, R + 1.1, { n: 36, brackets: 16 }); A.ladder('steel', x + 0, 0.2, 19.2, z + R + 0.55, 0, { off: 0.4 });
  // At its foot: the dust valve, its chute, and the wagon it is drawn into; the pug mill's water.
  A.valve('oldIron', [x, 3.95, z], [0, 1, 0], 0.4, { up: [1, 0, 0], h: 1.9 }); A.lathe('rusted', [[0.42, 0], [0.46, 0.5], [0.34, 1.2], [0.36, 1.2], [0.5, 0.45]].reverse().map(([r, y]) => [r, 1.2 - y]), 18, [x, 2.35, z], { solid: false }); A.heap('slagRock', x + 0.4, 0, z - 0.1, 1.5, 1.4, 0.9, { seed: 12 });
  // Manholes with their davits; a rupture disc; a nameless plate or two.
  for (const [a, y] of [[1.2, 11.4], [4.0, 14.8]]) { const [p, q] = polar(1, a); A.turn('oldIron', [[0.36, 0], [0.36, 0.18], [0.48, 0.2], [0.48, 0.3], [0.001, 0.34]], 20, [x + p * (R - 0.03), y, z + q * (R - 0.03)], [p, 0, q]); for (let k = 0; k < 10; k++) { const t = k / 10 * TAU; A.bolt('steel', [x + p * (R + 0.26) + q * Math.sin(t) * 0.42, y + Math.cos(t) * 0.42, z + q * (R + 0.26) - p * Math.sin(t) * 0.42], 0.028, [p, 0, q]); } }
  /* The washer. */
  const wx = -13.2, wz = -90, r = 1.9;
  A.pipe('shell', [[x - R + 0.1, 16.6, z], [-7.4, 16.6, z], [-7.4, 4.4, z - 0.5], [wx + r - 0.1, 4.4, wz]], 0.72, { every: 2.4, hoops: true, bend: 1.7, ends: false });
  A.lathe('shell', [[1.2, 0.5], [r, 1.6], [r, 23.0], [r - 0.2, 23.7], [0.72, 24.9], [0.7, 25.2]], 34, [wx, 0, wz]); A.cyl('wallConcrete', r + 0.7, r + 0.8, 0.6, 28, [wx, 0.25, wz], { bevel: 0.04 }); A.lathe('oldIron', [[r - 0.4, 0.5], [r + 0.3, 0.55], [r + 0.3, 0.68], [r, 0.7], [r, 1.7]], 30, [wx, 0, wz]);
  for (let y = 2.6; y < 23; y += 1.85) { A.hoop('shell', wx, y, wz, r, 0.13, 0.02, 34); A.rivetRing('darkSteel', wx, y + 0.065, wz, r + 0.02, 36, 0.03); }
  for (const y of [8.4, 13.6, 18.8]) { A.gallery(wx, y, wz, r, r + 0.95, { n: 24, brackets: 9 }); A.ring('rusted', wx, y + 1.35, wz, r + 0.32, 0.075, { n: 32, tier: 0 }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, [p, q] = polar(1, a); A.bar('rusted', [wx + p * (r + 0.32), y + 1.35, wz + q * (r + 0.32)], [wx + p * (r - 0.02), y + 1.5, wz + q * (r - 0.02)], 0.035, 6, { tier: 0 }); A.handwheel('paintRed', [wx + p * (r + 0.42), y + 1.35, wz + q * (r + 0.42)], [p, 0, q], 0.09); } }
  for (const [y0, y1, a] of [[0.5, 8.4, 0.4], [8.4, 13.6, 1.3], [13.6, 18.8, 0.4]]) { const [p, q] = polar(r + 0.6, a); A.ladder('steel', wx + p, y0, y1, wz + q, a, { off: 0.5 }); }
  A.pipe('rusted', [[wx + 0.4, 0.4, wz + r + 0.75], [wx + 0.4, 20.1, wz + r + 0.75]], 0.11, { every: 3.2 }); A.valve('oldIron', [wx + 0.4, 1.5, wz + r + 0.75], [0, 1, 0], 0.1, { up: [0, 0, 1], h: 0.5 });
  // Its slurry goes down a launder to a settling box; the clean gas over the top and along to the stoves.
  A.pipe('shell', [[wx, 25.0, wz], [wx, 26.6, wz], [-20.4, 26.6, wz + 0.2], [-20.4, 10.6, -87.6], [-20.4, 10.6, -84.2]], 0.62, { every: 3, hoops: true, bend: 1.5, ends: false }); A.pipe('shell', [[-20.4, 10.6, -84.6], [-9.0, 10.6, -80.4], [9.0, 10.6, -80.4], [14.5, 10.6, -80.0], [14.5, 9.2, -78.1]], 0.5, { every: 3, hoops: true, bend: 1.5, ends: false }); A.pipe('shell', [[-26, 10.6, -84.0], [-20.0, 10.6, -84.6]], 0.5, { every: 0, ends: false }); A.pipe('shell', [[-26, 10.6, -83.6], [-26, 9.2, -81.6]], 0.44, { every: 0, ends: false }); A.pipe('shell', [[-14.5, 10.6, -82.0], [-14.5, 9.2, -78.0]], 0.44, { every: 0, ends: false });
  A.lattice('steel', [-20.4, 0.3, -88.2], [-20.4, 9.8, -87.8], 1.0, 0.8, { n: 10, chord: 0.09, brace: 0.05 }); A.span('wallConcrete', -21.2, -19.6, -0.05, 0.3, -89, -87.4, { c: 0.03 }); for (const zz of [-86.0]) A.lattice('steel', [-5.0, 0.3, -81.2], [-5.0, 10.0, -80.6], 0.9, 0.7, { n: 10, chord: 0.08, brace: 0.045 });
  A.span('wallConcrete', wx - 4.6, wx - 2.7, -0.05, 1.1, wz - 2.2, wz + 2.4, { c: 0.04 }); A.span('pool', wx - 4.4, wx - 2.9, 1.0, 1.02, wz - 2.0, wz + 2.2, { solid: false }); for (const e of [-0.24, 0.24]) A.beam('rusted', [wx - 1.2, 1.5, wz + e], [wx - 3.0, 1.25, wz + e], [0.03, 0.3], {}); A.beam('rusted', [wx - 1.2, 1.36, wz], [wx - 3.0, 1.12, wz], [0.5, 0.03], {});
  return A.done();
}

/** A HOT BLAST STOVE like its two neighbours, further west, and the footbridges that tie the stoves' heads to the furnace. */
export function buildThirdStove(w) {
  const A = new Rig(w, 'third-stove'), x = -26, z = -79, R = 2.7;
  const dome = Array.from({ length: 10 }, (_, i) => { const a = i / 9 * Math.PI / 2; return [R * Math.cos(a) + 0.001, 22.6 + R * Math.sin(a)]; });
  A.lathe('shell', [[R, 0.6], ...dome], 38, [x, 0, z]); A.cyl('wallConcrete', 3.0, 3.1, 0.65, 32, [x, 0.3, z], { bevel: 0.04 });
  for (let y = 2.4; y < 23; y += 2.02) { A.hoop('shell', x, y - 0.06, z, R, 0.15, 0.022, 38); A.rivetRing('darkSteel', x, y, z, R + 0.022, 44, 0.032); }
  A.gallery(x, 22.7, z, R, R + 1.0, { n: 30, brackets: 14 }); A.ladder('steel', x - 0.4, 0.6, 22.8, z + R + 0.55, 0, { off: 0.4 }); A.lathe('oldIron', [[0.5, 0], [0.5, 0.35], [0.62, 0.37], [0.62, 0.47], [0.001, 0.55]], 22, [x, 22.55 + R, z]);
  // Its fittings: the hot blast valve and its branch to the main, the gas burner, the chimney valve, doors to rake the checkers.
  A.pipe('rusted', [[x + R - 0.1, 8.4, z], [-17.0, 8.4, -76.6]], 0.6, { every: 2.2, hoops: true, ends: false }); A.along([-21.6, 8.4, -77.95], [-20.6, 8.4, -77.68], () => { A.cyl('oldIron', 0.98, 0.98, 0.5, 24, [0, 0, 0], { bevel: 0.03 }); }); A.box('oldIron', [0.4, 2.0, 0.6], [-21.5, 9.8, -77.9], { c: 0.05 }); A.handwheel('paintRed', [-21.5, 9.6, -77.3], [0, 0, 1], 0.45);
  A.turn('oldIron', [[0.7, 0], [0.7, 0.5], [0.9, 0.52], [0.9, 0.66], [0.001, 0.72]], 24, [x - R + 0.1, 1.9, z], [-1, 0, 0]); for (const a of [0.9, -0.9]) { const [p, q] = polar(1, a); A.turn('oldIron', [[0.42, 0], [0.42, 0.24], [0.56, 0.26], [0.56, 0.36], [0.001, 0.4]], 20, [x + p * (R - 0.06), 1.7, z + q * (R - 0.06)], [p, 0, q]); for (let k = 0; k < 4; k++) A.bar('steel', [x + p * (R + 0.34) + q * (k - 1.5) * 0.18, 1.35, z + q * (R + 0.34) - p * (k - 1.5) * 0.18], [x + p * (R + 0.34) + q * (k - 1.5) * 0.18, 2.05, z + q * (R + 0.34) - p * (k - 1.5) * 0.18], 0.02, 5, { tier: 1 }); }
  /* The footbridges, stove to stove to furnace, a hand's breadth over the galleries they land on. */
  const bridge = (a, b, y) => { const d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d); A.at(a[0], y, a[1], Math.atan2(d[0], d[1]), () => { for (const s of [-1, 1]) { A.truss('steel', [s * 0.55, -0.02, 0], [s * 0.55, -0.02, L], 1.1, Math.round(L / 1.1), { chord: 0.08, post: 0.045, brace: 0.04, plates: false }); } A.box('deckPlate', [1.06, 0.04, L], [0, 0.04, L / 2], {}); for (let i = 0; i <= Math.round(L / 1.1); i++) A.beam('steel', [-0.55, -0.02, L * i / Math.round(L / 1.1)], [0.55, -0.02, L * i / Math.round(L / 1.1)], 0.07, { solid: false }); }); };
  const edge = (p, r, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * r / d, p[1] + (q[1] - p[1]) * r / d]; }, W1 = [-14.5, -75.5], E1 = [14.5, -75.5], T = [x, z], F = [FX, FZ];
  bridge(edge(T, 3.6, W1), edge(W1, 3.6, T), 22.72); bridge(edge(W1, 3.3, F), edge(F, 5.0, W1), 22.72); bridge(edge(E1, 3.3, F), edge(F, 5.0, E1), 22.72);
  return A.done();
}

/** THE LIFT: a laced tower with a cage in it, its landings bridged to the furnace's galleries, a stair of ladders up its side. */
export function buildLift(w) {
  const A = new Rig(w, 'furnace-lift'), x = 8.7, z = -83.2, H = 40.5, s = 1.25;
  A.span('wallConcrete', x - 1.9, x + 1.9, -0.1, 0.4, z - 1.9, z + 1.9, { c: 0.05 });
  for (let k = 0; k < 4; k++) { const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], p = C[k], q = C[(k + 1) % 4]; A.beam('steel', [x + p[0] * s, 0.4, z + p[1] * s], [x + p[0] * s, H, z + p[1] * s], [0.16, 0.16], { c: 0.01 });
    for (let i = 0; i < 16; i++) { const y0 = 0.5 + i * 2.5, y1 = y0 + 2.5; A.beam('steel', [x + p[0] * s, y0, z + p[1] * s], [x + q[0] * s, y0, z + q[1] * s], [0.09, 0.11], { solid: false, tier: 0 }); if (!(k === 2 && [0, 8, 12].includes(i))) { A.beam('steel', [x + p[0] * s, y0, z + p[1] * s], [x + q[0] * s, y1, z + q[1] * s], [0.05, 0.08], { solid: false, tier: 0 }); if (i % 2) A.beam('steel', [x + q[0] * s, y0, z + q[1] * s], [x + p[0] * s, y1, z + p[1] * s], [0.05, 0.08], { solid: false, tier: 0 }); } } }
  // Head: the sheave, its beams, a hood; the counterweight's guides down one side; the ropes.
  A.wheelAt(x, H + 0.5, z, 0.8); for (const e of [-1, 1]) A.joist('steel', [x + e * 0.4, H + 0.1, z - s], [x + e * 0.4, H + 0.1, z + s], 0.3, 0.16); A.gable(x - s, x + s, z - s, z + s, H + 1.7, 0.8, { axis: 'z', over: 0.35, tie: false, frames: [z - s, z + s] }); for (const a of [-1, 1]) for (const b of [-1, 1]) A.beam('steel', [x + a * s, H, z + b * s], [x + a * s, H + 1.7, z + b * s], 0.1, {});
  for (const e of [-0.4, 0.4]) A.bar('steel', [x + e, 0.5, z - s - 0.25], [x + e, H, z - s - 0.25], 0.03, 6, { solid: true, tier: 0 }); A.box('oldIron', [0.7, 2.2, 0.28], [x, 29.5, z - s - 0.25], { c: 0.03 }); A.bar('darkSteel', [x, 30.6, z - s - 0.25], [x, H + 0.5, z - 0.8], 0.018, 5);
  A.ladder('steel', x + s + 0.55, 0.4, H, z, Math.PI / 2, { off: 0.5 });
  // Landings and their bridges to the throat gallery and the charging floor.
  const land = (y, tx, tz) => { const a = [x - 0.4, z + s], d = [tx - a[0], tz - a[1]], L = Math.hypot(...d); A.at(a[0], y, a[1], Math.atan2(d[0], d[1]), () => { A.box('deckPlate', [1.1, 0.05, L], [0, 0, L / 2], {}); for (const e of [-1, 1]) A.truss('steel', [e * 0.57, -0.06, 0], [e * 0.57, -0.06, L], 1.12, Math.max(3, Math.round(L / 1.2)), { chord: 0.08, post: 0.045, brace: 0.04, plates: false }); }); };
  land(22.75, 3.6, -76.3); land(33.55, 4.0, -76.6);
  for (const y of [22.75, 33.55]) A.span('deckPlate', x - s, x + s, y - 0.06, y - 0.01, z - s, z + s, { solid: false });
  // Its engine at the foot, in a sheet-iron lean-to.
  A.span('sheet', x + 2.1, x + 4.3, 0.1, 2.3, z - 1.6, z + 1.2, {}); A.corrugated('roofSheet', [x + 4.6, 2.3, z - 1.9], [x + 4.6, 2.3, z + 1.5], [-2.7, 0.75, 0]); A.box('paintGreen', [0.05, 1.9, 0.9], [x + 4.32, 1.05, z - 0.4], { c: 0.01, solid: false });
  return A.done();
}
export function buildCage(w) {
  const c = new Rig(w, 'lift-cage', { whole: true });
  c.box('mvIron', [2.0, 0.12, 2.0], [0, 0, 0], {}); c.box('mvIron', [2.0, 0.08, 2.0], [0, 2.3, 0], {}); for (const a of [-1, 1]) { for (const b of [-1, 1]) c.box('mvSteel', [0.08, 2.3, 0.08], [a * 0.96, 1.15, b * 0.96]); for (let i = -4; i <= 4; i++) c.box('mvSteel', [0.02, 2.2, 0.03], [a * 0.98, 1.15, i * 0.2]); } c.rod('mvSteel', [0, 2.3, 0], [0, 3.1, 0], 0.05, 8); c.box('mvIron', [0.2, 0.3, 1.2], [0, 2.5, 0]);
  const g = c.mover(); g.position.set(8.7, 0.5, -83.2);
  // Up, a wait at the top, down, a wait at the foot.
  const advance = t => { const p = (t / 46 + 0.12) % 1, k = p < 0.1 ? 0 : p < 0.45 ? (p - 0.1) / 0.35 : p < 0.6 ? 1 : p < 0.95 ? 1 - (p - 0.6) / 0.35 : 0, e = k * k * (3 - 2 * k); g.position.y = 0.55 + e * 32.95; };
  advance(0); return { nodes: [g], advance };
}

/** THE SKIP BRIDGE: thirty-odd metres up in under fifty, two tracks on a lattice girder, a stair beside them, two bents to stand it on. */
export function buildSkipBridge(w) {
  const A = new Rig(w, 'skip-bridge'), a = [SKIP.foot[0], SKIP.foot[1], FZ], b = [SKIP.head[0], SKIP.head[1], FZ], D = Math.hypot(b[0] - a[0], b[1] - a[1]), th = Math.atan2(b[1] - a[1], a[0] - b[0]);
  // In its own frame: z runs up the bridge, y square off it, x across it (+x is south).
  A.within(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.sin(th), Math.cos(th), 0), new THREE.Vector3(-Math.cos(th), Math.sin(th), 0)).setPosition(...a), () => {
    const n = 22, W = 1.65, d = 2.5;
    for (const s of [-1, 1]) A.truss('steel', [s * W, -d, 1.5], [s * W, -d, D], d - 0.2, n, { chord: 0.2, post: 0.1, brace: 0.09 });
    for (let i = 0; i <= n; i++) { const z = 1.5 + (D - 1.5) * i / n; A.beam('steel', [-W, -0.3, z], [W, -0.3, z], [0.12, 0.2], { solid: false, tier: 0 }); A.beam('steel', [-W, -d, z], [W, -d, z], [0.1, 0.12], { solid: false, tier: 0 }); if (i < n) { const z1 = 1.5 + (D - 1.5) * (i + 1) / n; A.beam('steel', [i % 2 ? W : -W, -d, z], [i % 2 ? -W : W, -d, z1], [0.07, 0.07], { solid: false, tier: 0 }); } }
    for (const s of SKIP.tracks) for (const e of [-0.45, 0.45]) { A.box('rusted', [0.1, 0.12, D - 0.4], [s + e, -0.13, D / 2 + 0.2], { solid: false, tier: 0 }); A.box('ingot', [0.06, 0.03, D - 0.4], [s + e, -0.055, D / 2 + 0.2], { solid: false, tier: 0 }); }
    for (let z = 1.2; z < D; z += 1.1) A.box('timber', [3.0, 0.12, 0.2], [0, -0.21, z], { solid: false, tier: 0 });
    // The stair: a ladder of treads on brackets, railed on its outside.
    A.box('steel', [0.05, 0.2, D - 1], [W + 1.05, -0.2, D / 2 + 0.5], {}); for (let z = 1.4; z < D; z += 0.42) A.within([W + 0.62, -0.1, z], () => A.box('deckPlate', [0.82, 0.03, 0.26], [0, 0, 0], { solid: false, tier: 0 }), [th, 0, 0]); for (let i = 0; i <= n; i++) { const z = 1.5 + (D - 1.5) * i / n; A.beam('steel', [W, -0.7, z], [W + 1.05, -0.24, z], [0.05, 0.07], { solid: false, tier: 1 }); }
    for (const h of [0.55, 1.05]) A.bar('paintYellow', [W + 1.05, h, 1], [W + 1.05, h, D], 0.024, 6, { solid: true, tier: 1 }); for (let z = 1; z <= D; z += 1.55) A.bar('darkSteel', [W + 1.05, -0.2, z], [W + 1.05, 1.05, z], 0.022, 5, { tier: 1 });
    // Rollers the ropes run on.
    for (const s of SKIP.tracks) for (let z = 5; z < D - 2; z += 4.6) { A.drum('oldIron', 0.09, 0.3, 10, [s, -0.03, z], 'x', { solid: false, tier: 1 }); A.box('oldIron', [0.9, 0.05, 0.2], [s, -0.11, z], { solid: false, tier: 1 }); }
  });
  // The bents, legs splayed, laced, on their footings.
  const at = x => mix(a[1], b[1], (a[0] - x) / (a[0] - b[0]));
  for (const [x, sp] of [[30.6, 2.7], [18.6, 3.3]]) { const top = at(x) - 2.5 / Math.cos(th) - 0.1; for (const s of [-1, 1]) { A.span('wallConcrete', x - 0.9, x + 0.9, -0.1, 0.5, FZ + s * sp - 0.7, FZ + s * sp + 0.7, { c: 0.05 }); A.lattice('steel', [x, 0.5, FZ + s * sp], [x, top, FZ + s * 1.65], 0.7, 0.55, { n: Math.round(top / 0.75), chord: 0.11, brace: 0.055 }); }
    A.joist('steel', [x, top, FZ - 2.1], [x, top, FZ + 2.1], 0.4, 0.3); const m = Math.max(2, Math.round(top / 4.2)); for (let i = 0; i < m; i++) { const y0 = mix(0.8, top - 0.3, i / m), y1 = mix(0.8, top - 0.3, (i + 1) / m), q = y => mix(sp, 1.65, y / top); A.beam('steel', [x, y0, FZ - q(y0)], [x, y1, FZ + q(y1)], [0.09, 0.12], { solid: false, tier: 0 }); A.beam('steel', [x, y0, FZ + q(y0)], [x, y1, FZ - q(y1)], [0.09, 0.12], { solid: false, tier: 0 }); if (i) A.beam('steel', [x, y0, FZ - q(y0)], [x, y0, FZ + q(y0)], [0.14, 0.18], {}); } }
  // Where it comes to the top: curved dumping rails, held off the tower.
  for (const s of SKIP.tracks) for (const e of [-0.45, 0.45]) A.tube('rusted', [[b[0] + 0.3, b[1] - 0.25, FZ + s + e], [b[0] - 0.5, b[1] + 0.2, FZ + s + e], [b[0] - 1.1, b[1] - 0.05, FZ + s + e]], 0.045, 6, 10, { tier: 0 });
  /* THE HOIST HOUSE, off to the north, and the ropes down to it. */
  const hx = 30.6, hz = -89.4; A.span('brick', hx - 2.6, hx + 2.6, 0, 3.4, hz - 2.2, hz + 2.2, {}); A.span('wallConcrete', hx - 2.72, hx + 2.72, -0.05, 0.5, hz - 2.32, hz + 2.32, { c: 0.03 }); A.gable(hx - 2.6, hx + 2.6, hz - 2.2, hz + 2.2, 3.45, 1.5, { axis: 'x', over: 0.4, tie: false }); for (const s of [-1, 1]) A.slab('brick', [[-2.2, 0], [2.2, 0], [0, 1.45]], 0.3, [hx + s * 2.45, 3.4, hz], { ry: Math.PI / 2 });
  A.at(hx, 0, hz + 2.2, 0, () => { for (const x of [-1.5, 1.5]) { A.box('window', [0.9, 1.3, 0.04], [x, 1.9, 0.01], { solid: false }); for (const e of [-1, 1]) A.box('firebrickWall', [0.14, 1.5, 0.1], [x + e * 0.5, 1.9, 0.02], { solid: false }); A.box('wallConcrete', [1.2, 0.12, 0.2], [x, 1.2, 0.05], { c: 0.015, solid: false }); A.box('firebrickWall', [1.2, 0.24, 0.1], [x, 2.7, 0.02], { solid: false }); for (const v of [-0.22, 0.22]) A.box('darkSteel', [0.9, 0.03, 0.03], [x, 1.9 + v, 0.04], { solid: false }); A.box('darkSteel', [0.03, 1.3, 0.03], [x, 1.9, 0.04], { solid: false }); } A.at(-0.45, 0.45, 0.06, 0, () => A.leaf(0.9, 2.05, { key: 'paintGreen', t: 0.05 })); });
  for (const s of [-1, 1]) A.cable('darkSteel', [-0.8, 42.4, FZ + s * 0.74], [hx - 2.3, 4.6, hz + 0.4 + s * 0.4], 0.9, 0.022, 14, 4);
  return A.done();
}

/** The two skips, one down as the other comes up, with the ropes that draw them. */
export function buildSkips(w) {
  const a = [SKIP.foot[0], SKIP.foot[1]], b = SKIP.head, th = Math.atan2(b[1] - a[1], a[0] - b[0]), nodes = [];
  const set = SKIP.tracks.map((s, i) => {
    const c = new Rig(w, `skip-${i}`, { whole: true });
    // z up the track, its mouth looking uphill.
    c.slab('mvRust', [[-1.35, 0.3], [0.9, 0.3], [1.5, 1.35], [-1.35, 1.35]], 0.05, [-0.46, 0, 0], { ry: -Math.PI / 2 }); c.slab('mvRust', [[-1.35, 0.3], [0.9, 0.3], [1.5, 1.35], [-1.35, 1.35]], 0.05, [0.46, 0, 0], { ry: -Math.PI / 2 }); c.box('mvRust', [0.92, 0.05, 2.3], [0, 0.3, -0.2]); c.box('mvRust', [0.92, 1.05, 0.05], [0, 0.82, -1.33]); c.beam('mvRust', [0, 0.3, 0.92], [0, 1.0, 1.32], [0.92, 0.04]);
    for (const e of [-1, 1]) { c.beam('mvIron', [e * 0.5, 1.33, -1.36], [e * 0.5, 1.33, 1.48], [0.07, 0.07]); for (const z of [-0.9, 0, 0.8]) c.box('mvIron', [0.05, 1.0, 0.07], [e * 0.5, 0.82, z]); for (const z of [-1.0, 0.75]) { c.drum('mvIron', 0.2, 0.1, 16, [e * 0.45, 0.16, z], 'x'); c.drum('mvSteel', 0.07, 0.2, 10, [e * 0.47, 0.16, z], 'x'); } c.beam('mvSteel', [e * 0.54, 0.6, 0.2], [e * 0.2, 0.95, 2.3], [0.03, 0.08]); } c.box('mvSteel', [0.5, 0.08, 0.1], [0, 0.95, 2.3]); c.heap('ore', 0, 1.18, -0.1, 0.44, 1.15, 0.36, { n: 14, m: 4, seed: i + 2 });
    const g = c.mover(); g.rotation.order = 'YXZ'; g.rotation.set(-th, -Math.PI / 2, 0); nodes.push(g);
    const r = new Rig(w, `skip-rope-${i}`, { whole: true }); r.rod('mvSteel', [0, 0, 0], [0, 1, 0], 0.024, 6); const rope = r.mover(); nodes.push(rope);
    return { g, rope, s, i };
  });
  const top = new THREE.Vector3(0.45, 42.0, 0), from = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  const advance = t => {
    const p = (t / 40) % 1, k = p < 0.42 ? p / 0.42 : p < 0.5 ? 1 : p < 0.92 ? 1 - (p - 0.5) / 0.42 : 0, e = k * k * (3 - 2 * k);
    for (const q of set) { const u = mix(0.05, 0.955, q.i ? 1 - e : e); q.g.position.set(mix(a[0], b[0], u), mix(a[1], b[1], u), FZ + q.s); from.set(-Math.cos(th) * 2.3 + Math.sin(th) * 0.95, Math.sin(th) * 2.3 + Math.cos(th) * 0.95, 0).add(q.g.position); top.z = FZ + q.s; dir.copy(top).sub(from); q.rope.position.copy(from); q.rope.scale.set(1, dir.length(), 1); q.rope.quaternion.setFromUnitVectors(up, dir.normalize()); }
  };
  advance(9); return { nodes, advance };
}

/** THE STOCKHOUSE: bins on columns over the skips' pit, filled along their top by the conveyor, drawn from below into a scale car. */
export function buildStockhouse(w) {
  const A = new Rig(w, 'stockhouse'), x0 = 38.4, x1 = 47.4, z0 = -80, z1 = -64.4, yb = 7.2, yt = 12.2, xc = (x0 + x1) / 2;
  for (const z of [-79.6, -75.8, -68.2, -64.8]) for (const x of [x0 + 0.3, x1 - 0.3]) { A.column('steel', x, z, 0, yb, { d: 0.42, f: 0.36, yaw: Math.PI / 2 }); }
  for (const x of [x0 + 0.3, x1 - 0.3]) A.joist('steel', [x, yb - 0.1, z0], [x, yb - 0.1, z1], 0.6, 0.32); for (const z of [-79.6, -75.8, -72, -68.2, -64.8]) A.joist('steel', [x0, yb - 0.1, z], [x1, yb - 0.1, z], 0.5, 0.26);
  for (const x of [x0 + 0.3, x1 - 0.3]) for (const [a, b] of [[-79.6, -75.8], [-68.2, -64.8]]) { A.beam('steel', [x, 3.2, a], [x, yb - 0.4, b], [0.09, 0.11], { solid: false, tier: 0 }); A.beam('steel', [x, 3.2, b], [x, yb - 0.4, a], [0.09, 0.11], { solid: false, tier: 0 }); }
  // The bin walls: plate, stiffened by angles outside, each bay a hopper under it with its gate.
  for (const s of [0, 1]) { const x = s ? x1 : x0; A.span('rusted', x - 0.03, x + 0.03, yb, yt, z0, z1, {}); for (let i = 0; i <= 16; i++) A.beam('oldIron', [x + (s ? 0.09 : -0.09), yb, mix(z0, z1, i / 16)], [x + (s ? 0.09 : -0.09), yt, mix(z0, z1, i / 16)], [0.14, 0.08], { solid: false, tier: 0 }); for (const y of [yb + 0.1, yb + 1.7, yb + 3.3, yt - 0.06]) A.beam('oldIron', [x + (s ? 0.12 : -0.12), y, z0], [x + (s ? 0.12 : -0.12), y, z1], [0.12, 0.12], { solid: false, tier: 0 }); for (let i = 0; i < 16; i++) A.rivets('oldIron', [x + (s ? 0.032 : -0.032), yb + 0.3, mix(z0, z1, (i + 0.12) / 16)], [x + (s ? 0.032 : -0.032), yt - 0.2, mix(z0, z1, (i + 0.12) / 16)], [s ? 1 : -1, 0, 0], 0.3, 0.026); }
  for (const s of [0, 1]) { const z = s ? z1 : z0; A.span('rusted', x0, x1, yb, yt, z - 0.03, z + 0.03, {}); for (let i = 0; i <= 9; i++) A.beam('oldIron', [mix(x0, x1, i / 9), yb, z + (s ? 0.09 : -0.09)], [mix(x0, x1, i / 9), yt, z + (s ? 0.09 : -0.09)], [0.08, 0.14], { solid: false, tier: 0 }); for (const y of [yb + 0.1, yb + 1.7, yb + 3.3, yt - 0.06]) A.beam('oldIron', [x0, y, z + (s ? 0.12 : -0.12)], [x1, y, z + (s ? 0.12 : -0.12)], [0.12, 0.12], { solid: false, tier: 0 }); }
  for (let j = 0; j < 4; j++) for (const s of [-1, 1]) { const z = z0 + 1.95 + j * 3.9, x = xc + s * 2.25, h = [[-2.15, -1.9], [2.15, -1.9], [2.15, 1.9], [-2.15, 1.9]], l = [[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]]; for (let k = 0; k < 4; k++) for (const f of [true, false]) A.skin('rusted', 1, 1, (u, v) => { const p = h[k], q = h[(k + 1) % 4], m = l[k], n = l[(k + 1) % 4]; return [x + mix(mix(p[0], q[0], u), mix(m[0], n[0], u), v), mix(yb, 4.6, v), z + mix(mix(p[1], q[1], u), mix(m[1], n[1], u), v)]; }, { flip: f, tier: 0 }); A.box('oldIron', [1.0, 0.4, 1.0], [x, 4.42, z], { c: 0.03 }); A.beam('steel', [x + s * 0.4, 4.5, z], [x + s * 1.5, 4.0, z], [0.05, 0.08], { solid: false, tier: 0 }); A.chain('darkSteel', [x + s * 1.45, 4.02, z], [x + s * 1.45, 2.4, z], 0, 0.08); }
  A.span('ore', x0 + 0.1, x1 - 0.1, yt - 0.9, yt - 0.7, z0 + 0.1, z1 - 0.1, { solid: false }); for (let j = 0; j < 4; j++) for (const s of [-1, 1]) A.heap(j % 3 === 1 ? 'lime' : j % 3 === 2 ? 'coke' : 'ore', xc + s * 2.2, yt - 0.75, z0 + 1.95 + j * 3.9, 2.1, 1.85, 1.0, { seed: j * 3 + s });
  // The gallery along the bins' top, for the conveyor's tripper: posts, a sheeted roof, a railed walk either side.
  for (const s of [-1, 1]) { A.span('deckPlate', xc + s * 1.0 - 0.45 + s * 0.4, xc + s * 1.0 + 0.45 + s * 0.4, yt + 0.02, yt + 0.07, z0, z1, {}); A.rail('paintYellow', [[xc + s * 1.85, yt + 0.07, z0], [xc + s * 1.85, yt + 0.07, z1]]); A.span('deckPlate', s < 0 ? x0 - 0.95 : x1 + 0.15, s < 0 ? x0 - 0.15 : x1 + 0.95, yt - 0.06, yt - 0.01, z0, z1, {}); A.rail('paintYellow', [[s < 0 ? x0 - 0.9 : x1 + 0.9, yt, z0], [s < 0 ? x0 - 0.9 : x1 + 0.9, yt, z1]]); for (let i = 0; i <= 5; i++) A.beam('oldIron', [s < 0 ? x0 - 0.1 : x1 + 0.1, yt - 0.9, mix(z0 + 0.2, z1 - 0.2, i / 5)], [s < 0 ? x0 - 0.9 : x1 + 0.9, yt - 0.08, mix(z0 + 0.2, z1 - 0.2, i / 5)], 0.07, { solid: false, tier: 0 }); }
  for (let i = 0; i <= 4; i++) { const z = mix(z0 + 0.2, z1 - 0.2, i / 4); for (const s of [-1, 1]) A.beam('steel', [xc + s * 1.95, yt, z], [xc + s * 1.95, yt + 3.0, z], 0.14, {}); A.beam('steel', [xc - 1.95, yt - 0.1, z], [xc + 1.95, yt - 0.1, z], [0.2, 0.3], { solid: false, tier: 0 }); A.beam('steel', [x0, yt - 0.1, z], [x1, yt - 0.1, z], [0.16, 0.24], { solid: false, tier: 0 }); }
  A.gable(xc - 1.95, xc + 1.95, z0, z1, yt + 3.0, 0.95, { axis: 'z', over: 0.4, tie: false, frames: [0, 1, 2, 3, 4].map(i => mix(z0 + 0.2, z1 - 0.2, i / 4)) });
  for (const s of [-0.42, 0.42]) A.beam('steel', [xc + s, yt + 0.55, z0 + 0.5], [xc + s, yt + 0.55, z1], [0.08, 0.16], {}); A.box('rubber', [0.74, 0.02, z1 - z0 - 0.6], [xc, yt + 0.72, (z0 + z1) / 2], { solid: false }); for (let z = z0 + 0.8; z < z1; z += 1.1) { A.drum('oldIron', 0.06, 0.8, 8, [xc, yt + 0.65, z], 'x', { solid: false, tier: 1 }); for (const s of [-0.42, 0.42]) A.beam('steel', [xc + s, yt, z], [xc + s, yt + 0.5, z], 0.05, { solid: false, tier: 1 }); } A.drum('oldIron', 0.24, 0.86, 18, [xc, yt + 0.52, z0 + 0.5], 'x', { tier: 0 });
  A.box('paintYellow', [1.5, 1.2, 1.4], [xc, yt + 1.15, -70], { c: 0.03 }); A.stair('steel', [x1 + 1.45, 0.05, -78.0], [x1 + 1.45, yt - 0.02, -65.2], 0.8, {}); for (const z of [-73.5, -68.5]) A.beam('steel', [x1 + 1.45, 0, z], [x1 + 1.45, (z + 78) / 12.8 * yt - 0.2, z], 0.14, {}); A.span('deckPlate', x1 + 0.95, x1 + 1.95, yt - 0.06, yt - 0.01, -65.3, -64.3, {});
  // Under them: the scale car on its short track, and the skips' pit with its curb and rail.
  for (const e of [-0.72, 0.72]) A.box('ingot', [0.07, 0.1, 14.8], [xc + 0.9 + e, 0.05, -72.2], { solid: false, tier: 0 }); A.box('paintGreen', [1.9, 0.3, 3.0], [xc + 0.9, 0.75, -67.6], { c: 0.03 }); A.slab('rusted', [[-0.55, 0.9], [0.55, 0.9], [0.95, 2.1], [-0.95, 2.1]], 2.2, [xc + 0.9, 0, -67.3]); A.box('paintGreen', [1.7, 1.3, 0.12], [xc + 0.9, 1.5, -69.0], { c: 0.02 }); for (const e of [-0.72, 0.72]) for (const z of [-68.5, -66.7]) A.drum('oldIron', 0.32, 0.12, 20, [xc + 0.9 + e, 0.42, z], 'x', { tier: 0 }); A.gauge(xc + 0.5, 1.75, -69.09, Math.PI, 0.2);
  A.span('wallConcrete', 39.9, 43.0, -0.05, 0.35, -73.9, -73.6, { c: 0.02 }); A.span('wallConcrete', 39.9, 43.0, -0.05, 0.35, -70.4, -70.1, { c: 0.02 }); A.span('glassDark', 40.0, 42.9, 0.0, 0.03, -73.6, -70.4, { solid: false }); A.rail('paintYellow', [[40.0, 0.35, -73.75], [43.0, 0.35, -73.75], [43.0, 0.35, -70.25], [40.0, 0.35, -70.25]]); for (const s of [-1, 1]) A.slab('rusted', [[-0.9, 3.9], [0.2, 3.9], [-0.6, 2.7], [-1.2, 2.7]], 0.9, [41.7 + 0.9, 0.3, FZ + s * 0.74], {}); for (const s of [-1, 1]) for (const q of [41.85, 42.7]) A.beam('oldIron', [q, 4.1, FZ + s * 0.74], [q, 7.0, FZ + s * 0.2], [0.08, 0.03], {});
  for (const z of [-77.5, -66.5]) A.lamp(xc, 5.4, z, { intensity: 24, distance: 18, s: 1.5, arm: [xc, 6.8, z] });
  return A.done();
}
