/**
 * ember/works/rig.js — DRILLING RIG 4, on the rim west of the landing pad: a 49 m mast over the plant's next well.
 *
 * HOW IT WORKS. The mast holds a string of pipe with a bit on its foot; the top drive under the travelling block turns it. Mud is pumped down the
 * middle of the pipe and comes up round it with the cuttings, over the shakers and back to the tanks. The stack of valves under the floor shuts
 * the well in when steam comes up instead. The block goes up and down its mast here, a stand at a time.
 */

import { EmberWorks, wheel, TAU, mix, mix3, kit } from './kit.js';

export const RIG = { x: -84, z: 92 };
const FLOOR = 8.2, TOP = 49, HALF = 5.4;

function mast(w) {
  // Four legs leaning in; the side that looks at the catwalk is left open for two bays, so that pipe can come in.
  const b0 = 4.1, b1 = 1.15, n = 11, hw = y => mix(b0, b1, (y - FLOOR) / (TOP - FLOOR)), C = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  const at = (k, y) => { const [sx, sz] = C[(k + 4) % 4], h = hw(y); return [sx * h, y, sz * h]; };
  const ys = Array.from({ length: n + 1 }, (_, i) => mix(FLOOR, TOP, 1 - Math.pow(1 - i / n, 1.18)));
  for (let k = 0; k < 4; k++) {
    w.beam('redP', at(k, FLOOR), at(k, TOP), [0.3, 0.3]);
    w.box('darkSteel', [0.7, 0.5, 0.7], [C[k][0] * b0, FLOOR + 0.25, C[k][1] * b0], { c: 0.03, solid: false });
    for (let i = 0; i < n; i++) {
      const y = ys[i], z = ys[i + 1], m = (y + z) / 2, open = k === 0 && i < 2;
      if (!open || i === 1) w.bar('whiteP', at(k, z), at(k + 1, z), 0.075, 6, { solid: true });
      if (open) continue;
      const p = mix3(at(k, z), at(k + 1, z), 0.5);
      if (i % 3 === 2) { w.bar('redP', at(k, y), at(k + 1, z), 0.06, 5); w.bar('redP', at(k + 1, y), at(k, z), 0.06, 5); }
      else { w.bar('redP', at(k, y), p, 0.06, 5); w.bar('redP', at(k + 1, y), p, 0.06, 5); w.fine(() => { w.bar('whiteP', at(k, m), mix3(at(k, y), p, 0.5), 0.035, 4); w.bar('whiteP', at(k + 1, m), mix3(at(k + 1, y), p, 0.5), 0.035, 4); }); }
    }
  }
  // The crown: its beams, seven sheaves on one shaft, a rail and the flag post.
  w.deck(-2.1, 2.1, -2.1, 2.1, TOP + 0.35, { key: 'perf' });
  w.rail('yellowP', [[-2.05, TOP + 0.35, -2.05], [2.05, TOP + 0.35, -2.05], [2.05, TOP + 0.35, 2.05], [-2.05, TOP + 0.35, 2.05]], { close: true, step: 1.4 });
  for (const s of [-1, 1]) { w.joist('darkSteel', [-1.6, TOP + 0.75, s * 0.75], [1.6, TOP + 0.75, s * 0.75], 0.7, 0.3); }
  for (let i = 0; i < 6; i++) w.within([mix(-0.95, 0.95, i / 5), TOP + 1.2, 0], () => wheel(w, 'steel', 0.62, { rim: 0.1, spokes: 6, hub: 0.14, thick: 0.12 }), [0, Math.PI / 2, 0]);
  w.cyl('steel', 0.1, 0.1, 2.5, 10, [0, TOP + 1.2, 0], { rot: [0, 0, Math.PI / 2], solid: false });
  for (const s of [-1, 1]) for (const q of [-1, 1]) w.beam('redP', [s * 1.5, TOP + 0.4, q * 1.5], [s * 0.3, TOP + 3.1, 0], [0.12, 0.12], { solid: false });
  w.bar('galv', [0, TOP + 3, 0], [0, TOP + 5.4, 0], 0.035, 6); w.cyl('gearRed', 0.14, 0.16, 0.3, 10, [0, TOP + 5.5, 0], { solid: false });
  // The monkey board: where the derrickman stands and racks the stands, and the fingers that hold their heads.
  const my = FLOOR + 25.6, mh = hw(my);
  w.deck(-mh - 2.2, -mh + 0.9, -2.2, 2.2, my, { key: 'perf' });
  w.rail('yellowP', [[-mh + 0.4, my, -2.15], [-mh - 2.15, my, -2.15], [-mh - 2.15, my, 2.15], [-mh + 0.4, my, 2.15]], { step: 1.1, toe: 'yellowP' });
  for (const s of [-1, 1]) w.bar('redP', [-mh - 2, my - 0.2, s * 2], at(s > 0 ? 3 : 2, my - 3.4), 0.055, 5);
  w.sheetWall('sheetR', -mh - 2.2, -mh + 0.2, my + 0.1, my + 1.9, -2.24); w.sheetWall('sheetR', -mh - 2.2, -mh + 0.2, my + 0.1, my + 1.9, 2.24);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) w.box('darkSteel', [0.05, 0.08, 1.35], [-mh + 0.75 + i * 0.27, my + 0.05, s * 1.05], { solid: false });
  // Stands of pipe racked in the mast, twenty-seven metres each.
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < (kit.lite ? 2 : 3); j++) {
    const z = s * (0.5 + j * 0.34), foot = [-3.2 + i * 0.27, FLOOR + 0.3, s * (0.9 + j * 0.42)], head = [-mh + 0.88 + i * 0.27, FLOOR + 27.4, z];
    w.bar('pipeSteel', foot, head, 0.068, 6);
    w.fine(() => { for (const t of [0.0, 0.335, 0.67, 1]) { const p = mix3(foot, head, t); w.bar('gearDark', [p[0], p[1] - 0.18, p[2]], [p[0], p[1] + 0.18, p[2]], 0.092, 6); } });
  }
  w.box('timber', [2.2, 0.16, 3.4], [-2.6, FLOOR + 0.13, 0], { c: 0.02, solid: false });
  // Ladder up the back leg, the standpipe and its hose, floodlights.
  w.within([-hw(FLOOR) - 0.05, 0, 2.4], () => { const lean = Math.atan2(b0 - b1, TOP - FLOOR); w.within([0, FLOOR, 0], () => w.ladder('galv', 0, 0, my - FLOOR + 1, 0, -Math.PI / 2, { hoops: 2.4, off: 0.12 }), [0, 0, -lean]); });
  const sx = -hw(20), pz = -hw(20) * 0.5;
  w.pipe('greyP', [[-b0 - 0.3, FLOOR + 0.4, -2.3], [sx + 0.4, 20, pz], [sx + 0.9, 21.2, pz * 0.6]], 0.09, { bend: 0.5 });
  w.tube('cable', [[sx + 0.9, 21.2, pz * 0.6], [sx + 1.8, 21.8, -0.8], [-0.6, 15.5, -0.9], [-0.35, 13.6, -0.55], [-0.2, 17.6, -0.35]], 0.1, 8, 30);
  for (const y of [17, 30, 43]) for (const s of [-1, 1]) { const h = hw(y); w.box('blackP', [0.34, 0.26, 0.5], [h + 0.18, y, s * h * 0.6], { rot: [0, 0, -0.7], solid: false }); w.box('lantern', [0.02, 0.2, 0.42], [h + 0.31, y - 0.1, s * h * 0.6], { rot: [0, 0, -0.7], solid: false }); }
}

function floor(w) {
  // The substructure: box columns, braces, the beams the floor lies on.
  for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) {
    w.beam('blueP', [sx * 4.6, -0.8, sz * 4.6], [sx * 4.6, FLOOR - 0.7, sz * 4.6], [0.5, 0.5]);
    w.span('concrete', sx * 4.6 - 0.8, sx * 4.6 + 0.8, -1.4, 0.22, sz * 4.6 - 0.8, sz * 4.6 + 0.8, { c: 0.04 });
  }
  for (const sx of [-1, 1]) for (const s of [-1, 1]) { w.bar('blueP', [sx * 4.6, 0.4, 0], [sx * 4.6, FLOOR - 0.9, s * 4.5], 0.12, 7); w.bar('blueP', [sx * 4.6, FLOOR - 0.9, 0], [sx * 4.6, 0.4, s * 4.5], 0.12, 7); }
  w.bar('blueP', [-4.5, 0.6, -4.6], [4.5, FLOOR - 0.9, -4.6], 0.12, 7); w.bar('blueP', [4.5, 0.6, -4.6], [-4.5, FLOOR - 0.9, -4.6], 0.12, 7);
  for (const z of [-4.6, 0, 4.6]) w.joist('blueP', [-HALF, FLOOR - 0.42, z], [HALF, FLOOR - 0.42, z], 0.62, 0.34);
  for (const x of [-4.6, -1.3, 1.3, 4.6]) w.joist('blueP', [x, FLOOR - 0.4, -HALF], [x, FLOOR - 0.4, HALF], 0.5, 0.26, 0.02, { solid: false });
  w.span('chequer', -HALF, HALF, FLOOR - 0.08, FLOOR, -HALF, HALF, {});
  // Wind walls round three sides, on posts; a handrail with a gate on the fourth.
  const wall = (x0, z0, x1, z1, t) => { const X = z0 === z1; w.span('sheetR', X ? x0 : x0 - 0.03, X ? x1 : x0 + 0.03, FLOOR + 0.12, FLOOR + t, X ? z0 - 0.03 : z0, X ? z0 + 0.03 : z1, {}); const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 1.8); for (let i = 0; i <= n; i++) w.beam('blueP', [mix(x0, x1, i / n), FLOOR, mix(z0, z1, i / n)], [mix(x0, x1, i / n), FLOOR + t + 0.08, mix(z0, z1, i / n)], [0.1, 0.1], { solid: false }); };
  wall(-HALF, -HALF, -HALF, HALF, 3.2); wall(-HALF, -HALF, HALF, -HALF, 3.2); wall(-HALF, HALF, HALF - 3.4, HALF, 3.2);
  w.rail('yellowP', [[HALF - 0.05, FLOOR, -HALF + 0.1], [HALF - 0.05, FLOOR, -1.4]], { toe: 'yellowP', step: 1.3 }); w.rail('yellowP', [[HALF - 0.05, FLOOR, 1.4], [HALF - 0.05, FLOOR, HALF - 0.1]], { toe: 'yellowP', step: 1.3 });
  // The rotary, the drawworks and its brake, the iron roughneck, the driller's cabin.
  w.cyl('steel', 0.95, 1.05, 0.22, 28, [0, FLOOR + 0.1, 0], { bevel: 0.04, solid: false }); w.cyl('gearDark', 0.45, 0.45, 0.4, 20, [0, FLOOR + 0.2, 0], { bevel: 0.04, solid: false });
  w.bar('pipeSteel', [0, FLOOR - 6.4, 0], [0, FLOOR + 1.5, 0], 0.075, 10);
  w.box('blueP', [1.6, 0.4, 3.2], [2.9, FLOOR + 0.25, -3.3], { c: 0.03 }); w.cyl('steel', 0.62, 0.62, 1.8, 24, [2.9, FLOOR + 1.05, -3.3], { rot: [Math.PI / 2, 0, 0] }); for (const s of [-1, 1]) w.cyl('redP', 0.92, 0.92, 0.12, 28, [2.9, FLOOR + 1.05, -3.3 + s * 0.96], { rot: [Math.PI / 2, 0, 0], solid: false }); w.box('blueP', [1.7, 1.0, 0.36], [2.9, FLOOR + 1.0, -4.55], { c: 0.05, solid: false });
  w.fine(() => { for (let i = 0; i < 20; i++) w.cyl('cable', 0.645, 0.645, 0.034, 20, [2.9, FLOOR + 1.05, -4.1 + i * 0.085], { rot: [Math.PI / 2, 0, 0], open: true, solid: false }); });
  w.box('greyP', [0.7, 1.9, 0.6], [1.3, FLOOR + 1.0, 1.3], { c: 0.05 }); w.box('redP', [0.62, 0.36, 0.5], [0.72, FLOOR + 1.0, 0.75], { c: 0.04, solid: false });
  w.span('whiteP', 2.4, 4.9, FLOOR, FLOOR + 2.5, 2.6, 4.9, { c: 0.04 });
  w.window(2.39, FLOOR + 1.45, 3.75, -Math.PI / 2, 1.9, 1.2, { frame: 'blackP', nx: 3, ny: 1, hood: false }); w.window(3.65, FLOOR + 1.45, 2.59, Math.PI, 2, 1.2, { frame: 'blackP', nx: 3, ny: 1, hood: false }); w.window(4.91, FLOOR + 1.5, 3.75, Math.PI / 2, 1.5, 1.0, { frame: 'blackP', nx: 2, ny: 1, hood: false });
  w.box('galv', [1.2, 0.6, 0.9], [3.6, FLOOR + 2.8, 3.8], { c: 0.04, solid: false });
  // The preventers under the floor: annular on top, three rams, the choke and kill lines, and the well's own head.
  const S = [[0.5, 0.0, 'greenP'], [0.42, 0.8, 'redP'], [0.42, 1.9, 'redP'], [0.42, 3.0, 'redP']];
  w.cyl('concrete', 1.6, 1.6, 0.5, 24, [0, 0.0, 0]); w.cyl('greenP', 0.34, 0.4, 1.0, 18, [0, 0.7, 0], { bevel: 0.03 }); w.flange([0, 1.25, 0], [0, 1, 0], 0.36);
  for (const [r, y, key] of S.slice(1)) { const Y = 1.0 + y; w.box(key, [0.9, 0.62, 0.9], [0, Y, 0], { c: 0.08 }); for (const s of [-1, 1]) { w.cyl(key, 0.27, 0.3, 0.85, 16, [s * 0.85, Y, 0], { rot: [0, 0, Math.PI / 2], bevel: 0.04, solid: false }); w.cyl('steel', 0.16, 0.16, 0.5, 12, [s * 1.45, Y, 0], { rot: [0, 0, Math.PI / 2], solid: false }); } w.flange([0, Y + 0.52, 0], [0, 1, 0], r); }
  w.lathe('greenP', [[0.45, 4.55], [0.85, 4.75], [0.95, 5.2], [0.85, 5.65], [0.5, 5.85], [0.5, 6.2]], 24, [0, 0, 0]); w.cyl('steel', 0.42, 0.42, 1.4, 18, [0, 6.7, 0], { solid: false });
  for (const s of [-1, 1]) { w.pipe('greyP', [[0, 2.45, s * 0.4], [0, 2.45, s * 2.2], [-2.2, 2.45, s * 2.2], [-2.2, 0.5, s * 2.2], [-7, 0.5, s * 2.2]], 0.075, {}); w.valve([0, 2.45, s * 1.1], [0, 0, 1], 0.1); }
  // The stair from the ground, and the slide the pipe comes up.
  w.stair('blueP', [HALF + 5.6, 0, HALF - 1.1], [HALF + 0.05, FLOOR, HALF - 1.1], 1.1, { rail: 'yellowP', tread: 'perf' });
  w.skin('steel', 2, 8, (u, v) => { const t = v; return [HALF + t * 6.4, FLOOR - (FLOOR - 1.35) * (1 - Math.pow(1 - t, 1.25)), mix(-1.2, 1.2, u)]; }, { flip: false });
  for (const s of [-1, 1]) w.tube('yellowP', [0, 0.25, 0.5, 0.75, 1].map(t => [HALF + t * 6.4, FLOOR - (FLOOR - 1.35) * (1 - Math.pow(1 - t, 1.25)) + 0.12, s * 1.22]), 0.09, 6, 14);
  for (const s of [-1, 1]) { w.beam('blueP', [HALF + 3, 0, s * 1.1], [HALF + 3, FLOOR - 4.6, s * 1.1], [0.2, 0.2]); w.beam('blueP', [HALF + 0.2, FLOOR - 0.5, s * 1.1], [HALF + 6.3, 1.1, s * 1.1], [0.16, 0.3], { solid: false }); }
}

function catwalk(w) {
  const X0 = HALF + 6.3, X1 = HALF + 24, y = 1.32;
  w.span('blueP', X0, X1, 0.05, 0.4, -1.3, 1.3, { c: 0.03 }); for (let x = X0 + 0.4; x < X1; x += 2.3) for (const s of [-1, 1]) w.beam('blueP', [x, 0.3, s * 1.1], [x, y - 0.1, s * 1.1], [0.16, 0.16], { solid: false });
  w.span('chequer', X0, X1, y - 0.12, y, -1.3, 1.3, {}); w.span('gearDark', X0, X1 - 1, y, y + 0.03, -0.2, 0.2, { solid: false });
  w.rail('yellowP', [[X1, y, -1.28], [X1, y, 1.28]], { step: 1.3 });
  w.stair('blueP', [X1 + 1.7, 0, 0], [X1 + 0.03, y, 0], 1.0, { rail: 'yellowP', tread: 'perf' });
  // Racks either side: drill pipe with its tool joints, then casing.
  for (const s of [-1, 1]) {
    for (const x of [X0 + 3, X0 + 8, X0 + 13]) { w.beam('darkSteel', [x, 0.9, s * 1.7], [x, 0.9, s * 6.2], [0.2, 0.22]); for (const z of [1.9, 4, 6]) w.beam('darkSteel', [x, -0.3, s * z], [x, 0.85, s * z], [0.14, 0.14], { solid: false }); w.beam('darkSteel', [x, 0.9, s * 6.2], [x, 1.9, s * 6.2], [0.1, 0.1], { solid: false }); }
    const big = s > 0, r = big ? 0.17 : 0.07, step = big ? 0.36 : 0.19, n = Math.floor(4.1 / step), rows = big ? 2 : 4;
    for (let k = 0; k < rows; k++) for (let i = 0; i < n - k; i += kit.lite ? 2 : 1) {
      const z = s * (2.0 + (i + k * 0.5) * step), py = 1.01 + r + k * step * 0.87, j = (w.rnd() - 0.5) * 0.5;
      w.rod(big ? 'rusted' : 'pipeSteel', [X0 + 1.2 + j, py, z], [X0 + 14.6 + j, py, z], r, big ? 14 : 7, { solid: i === 0 && k === 0 });
      if (!big) w.fine(() => { for (const e of [X0 + 1.3 + j, X0 + 14.5 + j]) w.rod('gearDark', [e - 0.18, py, z], [e + 0.18, py, z], r * 1.36, 7, { solid: false }); });
    }
  }
}

function mud(w) {
  // Three tanks behind the rig, joined by a walk; the shakers over the first; the pumps; the powders' shed.
  for (let i = 0; i < 3; i++) {
    const x0 = -21.5 + i * 4.6, x1 = x0 + 4.2, z0 = -13, z1 = -2;
    w.span('livery', x0, x1, 0.25, 2.5, z0, z1, { c: 0.03 }); w.span('darkSteel', x0 + 0.3, x1 - 0.3, -0.3, 0.26, z0 + 0.3, z1 - 0.3, { solid: false });
    for (let z = z0 + 0.5; z < z1; z += 1.1) for (const s of [x0 - 0.05, x1 + 0.05]) w.box('livery', [0.12, 2.1, 0.12], [s, 1.35, z], { solid: false });
    w.span('mud', x0 + 0.12, x1 - 0.12, 2.5, 2.53, z0 + 0.12, z1 - 0.12, { solid: false });
    w.deck(x0 - 0.1, x1 + 0.1, z0 + 0.2, z0 + 1.3, 2.66); w.deck(x0 - 0.1, x1 + 0.1, z1 - 1.3, z1 - 0.2, 2.66);
    for (const z of [-9.2, -5.6]) { w.cyl('greenP', 0.28, 0.28, 0.9, 14, [x0 + 2.1, 3.4, z], { bevel: 0.04, solid: false }); w.box('darkSteel', [4.2, 0.18, 0.3], [x0 + 2.1, 2.8, z], { solid: false }); w.box('greyP', [0.6, 0.4, 0.6], [x0 + 2.1, 2.98, z], { solid: false }); }
  }
  w.rail('yellowP', [[-21.55, 2.66, -12.75], [-8.2, 2.66, -12.75]], {}); w.rail('yellowP', [[-21.55, 2.66, -2.25], [-8.2, 2.66, -2.25]], {}); w.rail('yellowP', [[-21.55, 2.66, -12.7], [-21.55, 2.66, -2.3]], {});
  w.stair('blueP', [-6.2, 0, -12.2], [-8.15, 2.62, -12.2], 0.9, { rail: 'yellowP', tread: 'perf' });
  for (const z of [-10.4, -7.4, -4.4]) w.at(-10.1, 2.7, z, 0, () => { w.box('blueP', [2.6, 0.9, 1.5], [0, 0.5, 0], { c: 0.04 }); w.box('perf', [2.3, 0.05, 1.3], [0.2, 1.05, 0], { rot: [0, 0, -0.09], solid: false }); for (const s of [-1, 1]) w.box('blueP', [2.5, 0.34, 0.06], [0.15, 1.16, s * 0.7], { rot: [0, 0, -0.09], solid: false }); w.cyl('orangeP', 0.16, 0.16, 1.2, 12, [-0.1, 1.45, 0], { rot: [Math.PI / 2, 0, 0], solid: false }); });
  w.pipe('rusted', [[-1, 6.6, 0], [-1.4, 6.4, 0], [-6, 5.6, 0], [-6, 5.2, -7.4], [-8.9, 4.7, -7.4]], 0.3, { every: 3 });
  // Gas separator, trip tank, two triplex pumps with their dampeners.
  w.vessel('whiteP', -8.6, 2.2, 4.6, 0.75, 4.4, { skirt: 1.4, bands: 2 }); w.pipe('greyP', [[-8.6, 7.0, 4.6], [-8.6, 12.4, 4.6], [-8.6, 13.0, 5.2]], 0.16, { every: 2 });
  for (const z of [3, 7.4]) w.at(-15.6, 0, z, 0, () => {
    w.span('darkSteel', -3.2, 3.2, -0.2, 0.4, -1.1, 1.1, {}); w.box('blueP', [2.4, 1.5, 1.9], [-1.4, 1.2, 0], { c: 0.12 }); w.cyl('blueP', 0.95, 0.95, 1.7, 26, [-1.9, 1.35, 0], { rot: [Math.PI / 2, 0, 0], bevel: 0.06, solid: false });
    for (const s of [-1, 0, 1]) { w.cyl('steel', 0.2, 0.2, 1.4, 14, [0.5, 1.0, s * 0.55], { rot: [0, 0, Math.PI / 2], solid: false }); w.box('greyP', [0.6, 1.0, 0.44], [1.4, 1.05, s * 0.55], { c: 0.04, solid: false }); w.cyl('steel', 0.13, 0.13, 0.3, 10, [1.4, 1.7, s * 0.55], { solid: false }); }
    w.lathe('redP', [[0.16, 0], [0.18, 0.2], [0.44, 0.45], [0.5, 0.75], [0.4, 1.05], [0.1, 1.2]], 18, [2.2, 1.3, 0.55], { solid: false }); w.cyl('darkSteel', 0.12, 0.12, 0.9, 10, [2.2, 0.95, 0.55], { solid: false }); w.pipe('greyP', [[2.2, 0.8, -0.9], [2.2, 0.8, 0.9], [3.4, 0.8, 0.9]], 0.12, {});
    w.box('orangeP', [1.5, 1.2, 1.3], [-1.3, 2.55, 0], { c: 0.06 });
  });
  w.pipe('greyP', [[-12.2, 0.8, 3.9], [-6.4, 0.8, 3.9], [-6.4, 0.8, -2.3], [-6.4, FLOOR + 0.6, -2.3], [-4.6, FLOOR + 0.6, -2.3]], 0.12, { every: 4 });
  // Power: three sets in their housings, stacks and radiators, and a fuel tank in its bund.
  for (let i = 0; i < 3; i++) w.at(-19 + i * 4.3, 0, 13.6, 0, () => {
    w.span('concrete', -1.7, 1.7, -0.4, 0.15, -3.5, 3.5, { c: 0.03 }); w.span('creamP', -1.45, 1.45, 0.3, 3, -3.2, 3.2, { c: 0.05 }); w.span('darkSteel', -1.3, 1.3, 0.14, 0.31, -3.1, 3.1, { solid: false });
    for (let k = 0; k < 9; k++) w.box('blackP', [2.4, 0.05, 0.12], [0, 0.65 + k * 0.24, -3.24], { rot: [0.6, 0, 0], solid: false }); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { w.box('greyP', [0.03, 2, 1.5], [s * 1.46, 1.6, -2 + k * 2], { solid: false }); w.box('blackP', [0.04, 0.5, 1.1], [s * 1.47, 2.1, -2 + k * 2], { solid: false }); }
    w.cyl('rusted', 0.2, 0.2, 1.9, 14, [0.5, 3.9, 1.6], { solid: false }); w.cyl('rusted', 0.34, 0.34, 1.0, 16, [0.5, 3.6, 1.6], { bevel: 0.05, solid: false }); w.cyl('galv', 0.95, 1.05, 0.4, 24, [0, 3.2, -1.7], { solid: false });
  });
  w.at(-4.2, 0, 13.4, 0, () => { w.span('concrete', -2.2, 2.2, -0.4, 0.5, -3.7, 3.7, { c: 0.04 }); w.at(0, 0, 0, Math.PI / 2, () => w.drum('whiteP', 2.0, 1.15, 5.2, { foot: 0.5 })); });
  // The crew's cabins, stacked, with a stair.
  for (const [k, key] of [[0, 'greyP'], [1, 'whiteP']]) w.at(11.5, k * 2.75, 13.5, 0, () => {
    w.span(key, -4.6, 4.6, 0.15, 2.8, -1.45, 1.45, { c: 0.05 }); for (const x of [-4.5, 4.5]) for (const s of [-1.36, 1.36]) w.box('darkSteel', [0.16, 2.66, 0.16], [x, 1.47, s], { solid: false });
    for (const x of [-3.1, -0.4, 2.9]) w.window(x, 1.75, -1.46, Math.PI, 1.2, 0.9, { frame: 'blackP', nx: 2, ny: 1, hood: false }); w.box('blueP', [0.9, 2.05, 0.05], [1.4, 1.25, -1.47], { solid: false });
  });
  w.span('concrete', 6.7, 16.3, -0.5, 0.15, 11.9, 15.1, { c: 0.03 }); w.deck(6.9, 16.1, 10.9, 12.05, 2.92); w.rail('yellowP', [[16.05, 2.92, 10.95], [6.95, 2.92, 10.95]], {}); w.stair('blueP', [4.0, 0.0, 11.4], [6.9, 2.9, 11.4], 0.95, { rail: 'yellowP', tread: 'perf' });
  for (const x of [7.2, 11.5, 15.8]) w.beam('blueP', [x, -0.2, 11.0], [x, 2.75, 11.0], [0.1, 0.1], { solid: false });
}

export function buildRig(W) {
  const y = W.plan.landHeight(RIG.x, RIG.z), w = new EmberWorks(W, 'works-rig', { cell: 60 });
  w.at(RIG.x, y, RIG.z, 0, () => {
    mast(w); floor(w); catwalk(w); mud(w);
    w.sign('rig', 5.4, [HALF + 0.05, FLOOR - 1.7, -3.1], Math.PI / 2); w.sign('h2s', 1.6, [HALF + 0.08, FLOOR + 1.4, 3.4], Math.PI / 2);
    // Guy lines from the crown out to anchors.
    for (const [sx, sz, d] of [[1, 1, 17], [1, -1, 13], [-1, 1, 20], [-1, -1, 15.5]]) { w.stay('cable', [sx * 1.7, TOP - 0.3, sz * 1.7], [sx * (d + 3), w.land(sx * (d + 3), sz * d) + 0.3, sz * d], 0.024); w.span('concrete', sx * (d + 3) - 0.5, sx * (d + 3) + 0.5, w.land(sx * (d + 3), sz * d) - 0.8, w.land(sx * (d + 3), sz * d) + 0.35, sz * d - 0.5, sz * d + 0.5, { c: 0.05 }); }
    w.lamp(4.8, FLOOR + 3.0, 0.2, { intensity: 0 });
  });
  const still = w.done();

  // The travelling block, its hook and the top drive, on rails; and the eight falls it hangs in.
  const b = new EmberWorks(W, 'works-rig-block', { cell: 1e4, sink: false });
  b.box('gearYellow', [0.95, 1.5, 0.72], [0, 0.9, 0], { c: 0.12 }); for (const s of [-1, 1]) b.cyl('gearYellow', 0.72, 0.72, 0.1, 24, [s * 0.34, 1.1, 0], { rot: [0, 0, Math.PI / 2], bevel: 0.03 });
  b.cyl('gearDark', 0.16, 0.2, 0.7, 14, [0, -0.1, 0]); b.box('gearRed', [1.5, 2.1, 1.1], [0, -1.6, 0], { c: 0.08 }); b.cyl('gearDark', 0.36, 0.36, 1.3, 18, [0.42, -1.5, 0.75], { bevel: 0.05 }); b.cyl('gearDark', 0.36, 0.36, 1.3, 18, [-0.42, -1.5, 0.75], { bevel: 0.05 });
  for (const s of [-1, 1]) { b.bar('gearSteel', [s * 0.3, -2.6, 0], [s * 0.18, -4.6, 0], 0.045, 7); b.box('gearDark', [0.16, 0.5, 0.3], [s * 0.72, -1.5, -0.5], { c: 0.02 }); }
  b.cyl('gearSteel', 0.1, 0.1, 3.2, 12, [0, -4, 0]); b.box('gearYellow', [0.6, 0.36, 0.5], [0, -4.75, 0], { c: 0.05 });
  const block = b.mover(); block.position.set(RIG.x, y + 30, RIG.z);
  const f = new EmberWorks(W, 'works-rig-falls', { cell: 1e4, sink: false });
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) f.bar('gearDark', [mix(-0.95, 0.95, i / 5), 0, s * 0.6], [mix(-0.3, 0.3, i / 5), -1, s * 0.6], 0.022, 4);
  const falls = f.mover(); falls.position.set(RIG.x, y + TOP + 1.2, RIG.z);
  const LO = FLOOR + 6.6, HI = FLOOR + 32;
  const place = h => { block.position.y = y + h; falls.scale.y = TOP + 1.2 - h - 1.1; };
  place(LO + 12);
  return {
    groups: [still, block, falls],
    vents: [{ x: RIG.x - 8.6, y: y + 13, z: RIG.z + 5.4, size: 0.9, rise: 20, life: 13, rate: 0.6, alpha: 0.26 }, { x: RIG.x - 18.5, y: y + 4.9, z: RIG.z + 15.2, size: 0.3, rise: 8, life: 6, rate: 0.4, tint: 0.15, alpha: 0.2 }, { x: RIG.x - 14.2, y: y + 4.9, z: RIG.z + 15.2, size: 0.3, rise: 8, life: 6, rate: 0.4, tint: 0.15, alpha: 0.2 }],
    // Down slowly with the pipe, up empty and quicker, and a pause at each end while a stand is made up.
    update(t) {
      const c = (t % 96) / 96, s = x => x * x * (3 - 2 * x);
      place(c < 0.55 ? mix(HI, LO, s(c / 0.55)) : c < 0.67 ? LO : c < 0.92 ? mix(LO, HI, s((c - 0.67) / 0.25)) : HI);
    }
  };
}
