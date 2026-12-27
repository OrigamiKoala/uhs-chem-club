/**
 * mirrowen/town.js — What stands on the land: the brick warehouses behind the quays, the clock tower over the harbour stair, the church, the town climbing the
 * hill, the lighthouse on its rock.
 *
 * Every building is made in a frame whose front faces +z with its foot at y = 0. The near ones have their brickwork, their loading doors and hoists, sills with
 * snow on them; the houses up the hill (`house`) are the same parts cut plainer, since nobody stands under them.
 */

import * as THREE from 'three';
import { rng } from './kit.js';

const PI = Math.PI;

/** A small-paned window of a far house: a frame, dark glass, a sill with snow. Faces +z at z = 0. */
function pane(F, x, y, w, h, frame = 'sash') {
  if (F.far) { F.card(frame, w + 0.22, h + 0.22, x, y, 0.06); F.card('pane', w, h, x, y, 0.10); F.card(frame, 0.06, h, x, y, 0.14); F.card(frame, w, 0.06, x, y + h * 0.16, 0.14); F.card('drift', w + 0.3, 0.12, x, y - h / 2 - 0.12, 0.14); return; }
  F.slab(frame, w + 0.22, h + 0.22, 0.10, x, y, 0.05); F.slab('pane', w, h, 0.02, x, y, 0.105);
  F.slab(frame, 0.05, h, 0.03, x, y, 0.12); F.slab(frame, w, 0.05, 0.03, x, y + h * 0.16, 0.12); F.slab('drift', w + 0.3, 0.09, 0.2, x, y - h / 2 - 0.12, 0.10);
}
/** The four walls' frames of a w x d block centred at the origin: build(length) with +z out. */
const walls = (F, w, d, build, which = 'SENW') => { for (const [id, x, z, a, L] of [['S', 0, d / 2, 0, w], ['E', w / 2, 0, PI / 2, d], ['N', 0, -d / 2, PI, w], ['W', -w / 2, 0, -PI / 2, d]]) if (which.includes(id)) F.at(x, 0, z, a, () => build(L, id)); };

function chimney(F, x, z, y0, y1, w = 0.9, d = 0.7, key = 'brick') {
  F.span(key, x - w / 2, x + w / 2, y0, y1, z - d / 2, z + d / 2); F.span(key, x - w / 2 - 0.08, x + w / 2 + 0.08, y1 - 0.34, y1 - 0.12, z - d / 2 - 0.08, z + d / 2 + 0.08);
  for (const s of [-1, 1]) if (F.far) F.slab('pot', 0.24, 0.5, 0.24, x + s * w * 0.24, y1 + 0.2, z); else F.cyl('pot', 0.11, 0.14, 0.5, 8, x + s * w * 0.24, y1 + 0.2, z); F.snow(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y1, 0.12, { cell: 0.5, over: 0.02 });
}

/* ================================================================== the warehouses */

/**
 * A quayside warehouse, gable to the water: `w` across its front (its face at z = 2.6), 14 m deep behind. Floors of arched windows either side of a bay of
 * loading doors, a hoist under a hood at the head of the gable, iron tie plates between the floors.
 */
export function warehouse(F, { w = 17, depth = 14, floors = 3, fh = 3.5, wall = 'brick', style = 0 } = {}) {
  const z1 = 2.6, z0 = z1 - depth, H = floors * fh + 0.7, rise = w * (style % 2 ? 0.30 : 0.36), cz = (z0 + z1) / 2;
  F.span(wall, -w / 2, w / 2, 0.5, H, z0, z1 - 0.02, 0.04); F.span('granite', -w / 2 - 0.1, w / 2 + 0.1, -0.6, 0.85, z0 - 0.1, z1 + 0.1);
  F.snow(-w / 2 + 0.05, w / 2 - 0.05, z1, z1 + 0.1, 0.85, 0.05, { cell: 1, over: 0.01 });
  // The front: piers, string courses, a corbelled cornice stepping up the gable.
  F.at(0, 0, z1, 0, () => {
    const cols = w > 15 ? [-6.7, -4.0, 4.0, 6.7] : [-5.4, -3.0, 3.0, 5.4];
    for (const x of [-w / 2 + 0.35, (cols[0] + cols[1]) / 2, -1.95, 1.95, (cols[2] + cols[3]) / 2, w / 2 - 0.35]) F.box(wall, 0.5, H - 0.9, 0.16, x, 0.85 + (H - 0.9) / 2, 0.06);
    for (let f = 1; f <= floors; f++) { F.span(f === floors ? 'granite' : wall, -w / 2 - 0.06, w / 2 + 0.06, 0.5 + f * fh - 0.10, 0.5 + f * fh + 0.14, 0, 0.24); F.snow(-w / 2, w / 2, 0.02, 0.24, 0.5 + f * fh + 0.14, 0.07, { cell: 1.2, over: 0.01 }); }
    for (let x = -w / 2 + 0.3; x < w / 2; x += 0.62) F.box(wall, 0.26, 0.24, 0.18, x, 0.5 + floors * fh - 0.24, 0.09, 0, 0, 0, 0);
    for (let f = 0; f < floors; f++) {
      const y = 0.5 + f * fh + 1.85;
      for (const x of cols) F.window(x, y, 1.15, 1.95, { frame: style === 2 ? 'sash' : 'ironGreen', arch: true, bars: [3, 4], sill: 'granite' });
      // The loading doors: planked leaves in an iron frame, a stone lip, and on the upper floors a folding platform.
      F.box('darkSteel', 2.7, 2.75, 0.12, 0, 0.5 + f * fh + 1.6, 0.05); for (const s of [-1, 1]) { F.box(style === 1 ? 'doorGreen' : 'doorRed', 1.18, 2.5, 0.09, s * 0.62, 0.5 + f * fh + 1.55, 0.12); for (const q of [0.6, 2.3]) F.box('darkSteel', 1.05, 0.09, 0.03, s * 0.66, 0.5 + f * fh + q, 0.175); F.beam('darkSteel', [s * 1.12, 0.5 + f * fh + 0.6, 0.175], [s * 0.14, 0.5 + f * fh + 2.3, 0.175], 0.08, 0.02); }
      F.box('granite', 3.2, 0.22, 0.5, 0, 0.5 + f * fh + 0.2, 0.2); if (f) F.snow(-1.55, 1.55, 0.18, 0.44, 0.5 + f * fh + 0.31, 0.08, { cell: 0.6, over: 0.01 });
      if (f) for (const x of [-5.35, 5.35].map(v => v * (w > 15 ? 1 : 0.8))) { F.ring('darkSteel', 0.2, 0.035, x, 0.5 + f * fh + 0.02, 0.27, 0, 0, 14, 5); F.box('darkSteel', 0.05, 0.4, 0.04, x, 0.5 + f * fh + 0.02, 0.27); F.box('darkSteel', 0.4, 0.05, 0.04, x, 0.5 + f * fh + 0.02, 0.27); }
    }
    // The gable over it, stepped or raked, with a coping of stone and snow on every step.
    const pts = [[-w / 2, H]], steps = 5; const top = [];
    if (style % 2 === 0) { for (let i = 0; i < steps; i++) { const x0 = -w / 2 + (w / 2 - 1.1) * i / steps, y = H + 0.9 + (rise + 0.4) * i / (steps - 1) * 0.98; pts.push([x0, y]); const x1 = -w / 2 + (w / 2 - 1.1) * (i + 1) / steps; pts.push([x1, y]); top.push([x0, x1, y]); } const yT = H + rise + 1.9; pts.push([-1.1, yT], [1.1, yT]); top.push([-1.1, 1.1, yT]); for (let i = steps - 1; i >= 0; i--) { const [x0, x1, y] = top[i]; pts.push([-x1, y], [-x0, y]); top.push([-x1, -x0, y]); } pts.push([w / 2, H]); }
    else pts.push([-w / 2, H + 0.6], [-w / 2 + 0.8, H + 0.6], [-0.9, H + rise + 0.75], [0.9, H + rise + 0.75], [w / 2 - 0.8, H + 0.6], [w / 2, H + 0.6], [w / 2, H]);
    F.prism(wall, pts, 0.5, g => g.translate(0, 0, -0.46));
    if (style % 2 === 0) for (const [a, b, y] of top) { F.span('granite', a - 0.07, b + 0.07, y, y + 0.14, -0.55, 0.13); F.snow(a - 0.05, b + 0.05, -0.53, 0.11, y + 0.14, 0.15, { cell: 0.6, over: 0.03 }); }
    else for (const s of [-1, 1]) { const a = [s * (w / 2 - 0.6), H + 0.68, -0.21], b = [s * 0.9, H + rise + 0.84, -0.21]; F.beam('granite', a, b, 0.72, 0.15); F.beam('drift', [a[0], a[1] + 0.14, a[2]], [b[0], b[1] + 0.14, b[2]], 0.68, 0.15); F.span('granite', Math.min(s * (w / 2 - 0.85), s * (w / 2 + 0.05)), Math.max(s * (w / 2 - 0.85), s * (w / 2 + 0.05)), H + 0.6, H + 0.75, -0.55, 0.13); F.snow(Math.min(s * (w / 2 - 0.8), s * w / 2), Math.max(s * (w / 2 - 0.8), s * w / 2), -0.5, 0.1, H + 0.75, 0.14, { cell: 0.5 }); }
    if (style % 2) { F.span('granite', -1, 1, H + rise + 0.75, H + rise + 0.9, -0.55, 0.13); F.snow(-0.95, 0.95, -0.5, 0.1, H + rise + 0.9, 0.16, { cell: 0.5 }); }
    F.ring('granite', 0.75, 0.12, 0, H + rise * 0.62 + 0.5, 0.05, 0, 0, 24, 6); F.cyl('pane', 0.7, 0.7, 0.04, 24, 0, H + rise * 0.62 + 0.5, 0.05, PI / 2, 0, 0, 0); for (const a of [0, PI / 2]) F.box('sash', 1.4, 0.05, 0.05, 0, H + rise * 0.62 + 0.5, 0.08, 0, 0, a, 0);
    // The hoist: a beam out over the doors under a little hood, its wheel, its rope and hook.
    const hy = H + 1.0; F.box('timberDark', 0.24, 0.32, 2.1, 0, hy, 0.75); F.beam('darkSteel', [0, hy - 1.0, 0.1], [0, hy - 0.16, 1.2], 0.08, 0.08);
    for (const s of [-1, 1]) F.beam('slate', [s * 0.02, hy + 0.82, 0.8], [s * 1.0, hy + 0.36, 0.8], 1.7, 0.06); F.snow(-0.9, 0.9, 0.05, 1.6, hy + 0.66, 0.18, { cell: 0.5 }); for (const s of [-1, 1]) F.beam('timberDark', [s * 0.8, hy - 0.25, 0.05], [s * 0.8, hy + 0.4, 1.4], 0.08, 0.08);
    F.cyl('rusted', 0.2, 0.2, 0.1, 14, 0, hy - 0.3, 1.6, 0, 0, PI / 2); F.tube('rope', [0, hy - 0.4, 1.78], [0, 3.4 + style * 1.6, 1.78], 0.018, 5); F.ring('rusted', 0.12, 0.03, 0, 3.25 + style * 1.6, 1.78, 0, 0, 12, 5); F.icicles([-0.9, hy + 0.3, 1.62], [0.9, hy + 0.3, 1.62], 0.35, 5);
    F.icicles([-w / 2, 0.5 + floors * fh - 0.1, 0.24], [w / 2, 0.5 + floors * fh - 0.1, 0.24], 0.5, 2);
  });
  // The roof behind it, its skylights and vents.
  F.at(0, 0, cz - 0.25, PI / 2, f => { f.roof('slate', depth - 0.6, w, H, rise, { over: 0.22, snow: 0.24, barge: null }); });
  F.gableZ(wall, w - 0.02, rise - 0.12, H, z0 + 0.25, 0.3);
  for (const s of [-1, 1]) { const x = s * w * 0.26, y = H + rise * (1 - 0.52); F.box('grey', 1.4, 1.2, 1.7, x, y + 0.3, cz - 2.6); F.box('pane', 0.04, 0.75, 1.3, x + s * 0.71, y + 0.42, cz - 2.6, 0, 0, 0, 0); F.snow(x - 0.75, x + 0.75, cz - 3.5, cz - 1.7, y + 0.9, 0.18, { cell: 0.5 }); }
  F.lathe('zinc', [[0.3, 0], [0.3, 0.5], [0.55, 0.62], [0.1, 0.95], [0, 0.96]], 0, H + rise + 0.1, cz + 2.5, 12); F.lathe('zinc', [[0.3, 0], [0.3, 0.5], [0.55, 0.62], [0.1, 0.95], [0, 0.96]], 0, H + rise + 0.1, cz - 4.5, 12);
  // Its flanks, plainer; the rain pipes.
  for (const s of [-1, 1]) F.at(s * w / 2, 0, cz, s * PI / 2, () => { for (let f = 0; f < floors; f++) for (const x of [-4.4, -1.5, 1.5, 4.4]) pane(F, x, 0.5 + f * fh + 1.9, 1.0, 1.6, 'ironGreen'); F.tube('darkSteel', [6.2, 0.6, 0.12], [6.2, H - 0.1, 0.12], 0.06, 6); });
  // Snow the shovels have thrown against the foot of the wall.
  for (const s of [-1, 1]) F.heap('drift', w * 0.17, 0.9, 0.75, s * w * 0.31, -0.05, z1 + 0.55, { seg: 14, rings: 5 });
}

/* ================================================================== the clock tower */

/** A square tower of dressed granite and brick, 5.6 m a side: clock faces on four sides, an open belfry with a bell, a copper cap and spire. 31 m. */
export function clockTower(F) {
  const s = 2.8, stage = (y0, y1, h, k = 'brick') => F.span(k, -h, h, y0, y1, -h, h, 0.05);
  stage(-0.6, 1.3, s + 0.35, 'granite'); F.snow(-s - 0.33, s + 0.33, -s - 0.33, s + 0.33, 1.3, 0.05); stage(1.3, 15.6, s);
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (let y = 1.3, i = 0; y < 15.4; y += 0.62, i++) F.box('granite', i % 2 ? 0.95 : 0.62, 0.58, i % 2 ? 0.62 : 0.95, x * (s + 0.07 - (i % 2 ? 0.47 : 0.31)), y + 0.31, z * (s + 0.07 - (i % 2 ? 0.31 : 0.47)));
  for (const [y, o, h] of [[5.6, 0.16, 0.3], [10.4, 0.16, 0.3], [15.3, 0.42, 0.45], [20.4, 0.30, 0.35]]) { F.span('granite', -s - o, s + o, y, y + h, -s - o, s + o); F.snow(-s - o, s + o, -s - o, s + o, y + h, 0.08, { cell: 1.2, over: 0.01 }); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) F.icicles(a ? [a * (s + o), y, -s] : [-s, y, b * (s + o)], a ? [a * (s + o), y, s] : [s, y, b * (s + o)], 0.4, 2.5); }
  F.at(0, 0, s, 0, () => { F.box('granite', 2.2, 3.1, 0.3, 0, 2.3, 0.12); F.box('doorGreen', 1.4, 2.5, 0.12, 0, 2.1, 0.26); F.prism('granite', [[-1.4, 0], [1.4, 0], [0, 0.8]], 0.4, g => g.translate(0, 3.85, 0)); });
  walls(F, s * 2, s * 2, (L, id) => { if (id !== 'S') F.window(0, 3.6, 0.9, 1.7, { arch: true, bars: [2, 3] }); F.window(0, 8.0, 0.9, 2.0, { arch: true, bars: [2, 3] }); });
  // The clock: a pale dial in a stone ring, twelve strokes, two hands.
  walls(F, s * 2, s * 2, () => {
    const y = 13.0; F.cyl('granite', 1.85, 1.85, 0.22, 36, 0, y, 0.08, PI / 2); F.cyl('shipWhite', 1.6, 1.6, 0.06, 36, 0, y, 0.2, PI / 2, 0, 0, 0); F.ring('brass', 1.62, 0.05, 0, y, 0.22, 0, 0, 36, 6);
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; F.box('soot', i % 3 ? 0.07 : 0.13, i % 3 ? 0.26 : 0.38, 0.02, Math.sin(a) * 1.32, y + Math.cos(a) * 1.32, 0.24, 0, 0, -a, 0); }
    const hand = (a, l, w) => F.box('soot', w, l, 0.025, Math.sin(a) * l * 0.38, y + Math.cos(a) * l * 0.38, 0.27, 0, 0, -a, 0); hand(PI * 1.42, 1.0, 0.13); hand(PI * 0.5, 1.45, 0.08); F.cyl('brass', 0.09, 0.09, 0.08, 10, 0, y, 0.27, PI / 2);
  });
  // The belfry: four piers, arches between, the bell.
  for (const x of [-1, 1]) for (const z of [-1, 1]) F.box('granite', 1.1, 4.7, 1.1, x * (s - 0.55), 18.05, z * (s - 0.55));
  walls(F, s * 2, s * 2, () => { const h = s - 1.1, p = [[-h - 0.05, 2.0], [-h, 0]]; for (let i = 0; i <= 12; i++) { const a = PI - i / 12 * PI; p.push([Math.cos(a) * h, Math.sin(a) * h * 0.95]); } p.push([h + 0.05, 2.0]); p.splice(1, 1); F.prism('granite', p, 0.8, g => g.translate(0, 18.6, -0.9)); F.railing('darkSteel', [[-h, 15.78, -0.3], [h, 15.78, -0.3]], { h: 0.9, step: 0.35, r: 0.016 }); });
  F.lathe('brass', [[0, 1.3], [0.3, 1.28], [0.48, 1.0], [0.55, 0.5], [0.72, 0.12], [0.86, 0.0], [0.8, 0.02], [0.5, 0.45], [0, 0.6]], 0, 16.6, 0, 22); F.beam('timberDark', [-s + 0.4, 18.1, 0], [s - 0.4, 18.1, 0], 0.26, 0.3);
  // The copper: a bell-cast cap, an octagon, a spire, a gilt ball and vane.
  { const sq = (y, h, k) => { const r = []; for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * PI * 2, c = Math.cos(a), n = Math.sin(a), q = Math.max(Math.abs(c), Math.abs(n)); r.push([c * h * (k + (1 - k) / q), y, n * h * (k + (1 - k) / q)]); } return r; }; F.loft('verdigris', [sq(20.72, 3.15, 0), sq(21.0, 2.95, 0), sq(21.7, 2.3, 0.15), sq(22.6, 1.75, 0.45), sq(23.4, 1.5, 0.9), sq(24.6, 1.42, 1), sq(24.8, 1.6, 1), sq(25.2, 1.25, 1), sq(26.4, 0.78, 1), sq(29.6, 0.28, 1), sq(32.4, 0.05, 1)], { close: true, flip: true, capA: true }); F.ball('brass', 0.32, 0, 32.6, 0); F.tube('brass', [0, 32.6, 0], [0, 34.6, 0], 0.035, 6); F.prism('brass', [[-0.9, 0], [0.55, 0.16], [0.9, 0], [0.55, -0.16]], 0.03, g => g.translate(0, 34.1, -0.015)); }
}

/* ================================================================== the church */

export function church(F) {
  // Nave along z behind the tower, the west front to +z.
  const w = 11, L = 22, H = 8.5; F.span('plasterWhite', -w / 2, w / 2, -2, H, -L, 0); F.span('granite', -w / 2 - 0.2, w / 2 + 0.2, -2, 0.9, -L - 0.2, 0.1);
  F.at(0, 0, -L / 2, PI / 2, f => f.roof('slate', L, w, H, 6.6, { over: 0.4, snow: 0.3, ice: 0.6 })); for (const z of [-L + 0.25, -0.35]) F.gableZ('plasterWhite', w, 6.5, H, z, 0.3);
  for (const s of [-1, 1]) F.at(s * w / 2, 0, -L / 2, s * PI / 2, () => { for (let i = 0; i < 5; i++) { const x = -8.6 + i * 4.3; F.window(x, 4.6, 1.5, 4.6, { arch: true, bars: [3, 6], frame: 'granite', deep: 0.14 }); if (i < 4) { F.box('granite', 0.8, 6.0, 0.9, x + 2.15, 3.0, 0.4); F.beam('granite', [x + 2.15, 6.0, 0.86], [x + 2.15, 7.2, 0.05], 0.8, 0.2); F.snow(x + 1.77, x + 2.53, 0.2, 0.8, 6.15, 0.18, { cell: 0.5 }); } } });
  F.at(0, 0, 3.2, 0, () => {
    const s = 3.2; F.span('plasterWhite', -s, s, -2, 19, -s, s, 0.05); F.span('granite', -s - 0.2, s + 0.2, -2, 1.2, -s - 0.2, s + 0.2); for (const y of [7.4, 13.2, 18.7]) { F.span('granite', -s - 0.22, s + 0.22, y, y + 0.34, -s - 0.22, s + 0.22); F.snow(-s - 0.2, s + 0.2, -s - 0.2, s + 0.2, y + 0.34, 0.12, { cell: 1.2, over: 0.01 }); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) F.box('granite', 0.8, 18, 0.8, x * (s - 0.32), 9.6, z * (s - 0.32));
    walls(F, s * 2, s * 2, (l, id) => { F.window(0, 10.2, 1.3, 3.2, { arch: true, bars: [2, 4], frame: 'granite', deep: 0.14 }); for (const x of [-1.1, 1.1]) { F.box('granite', 1.5, 3.4, 0.2, x, 16.0, 0.04); for (let i = 0; i < 6; i++) F.box('timberDark', 1.05, 0.10, 0.28, x, 14.8 + i * 0.45, 0.12, 0.6); } if (id === 'S') { F.box('granite', 3.0, 4.2, 0.4, 0, 2.6, 0.15); F.box('doorRed', 1.9, 3.3, 0.14, 0, 2.3, 0.33); F.prism('granite', [[-2.1, 0], [2.1, 0], [0, 1.7]], 0.6, g => g.translate(0, 4.7, 0)); F.ring('granite', 1.0, 0.14, 0, 7.0 - 0.6, 0.06, 0, 0, 24, 6); } });
    const oct = (y, h, k = 1) => Array.from({ length: 24 }, (_, i) => { const a = (i + 0.5) / 24 * PI * 2, c = Math.cos(a), n = Math.sin(a), q = Math.max(Math.abs(c), Math.abs(n)); return [c * h * (k + (1 - k) / q), y, n * h * (k + (1 - k) / q)]; });
    F.loft('verdigris', [oct(19.05, 3.5, 0), oct(19.5, 3.2, 0), oct(21.4, 2.1, 0.5), oct(23.2, 1.7), oct(34, 0.55), oct(41, 0.06)], { close: true, flip: true, capA: true }); F.ball('brass', 0.34, 0, 41.2, 0); F.box('brass', 0.12, 2.0, 0.12, 0, 42.4, 0); F.box('brass', 1.1, 0.12, 0.12, 0, 42.7, 0);
  });
}

/* ================================================================== the town */

// No white wall: on a snowy hill it leaves its windows and chimneys hanging in the air.
const PAINTS = ['plasterOchre', 'plasterRed', 'sidingRed', 'plasterGrey', 'plasterBlue', 'plasterOchre', 'sidingRed', 'plasterRed', 'sidingOchre'];

/** A town house: 2 to 4 floors under a steep snowy roof, dormers, chimneys. `foot` how far its cellar runs down into the slope. */
export function townHouse(F, { w = 11, d = 9, floors = 3, wall = 'plasterOchre', seed = 1, foot = 5, near = false } = {}) {
  const r = rng(seed * 733 + 5), fh = 3.0, H = floors * fh + 0.5, rise = d * (0.42 + r() * 0.16), n = Math.max(2, Math.round(w / 2.5));
  F.span(wall, -w / 2, w / 2, 0.4, H, -d / 2, d / 2, 0); F.span('granite', -w / 2 - 0.08, w / 2 + 0.08, -foot, 0.6, -d / 2 - 0.08, d / 2 + 0.08, 0);
  F.roof('slate', w, d, H, rise, { over: 0.35, snow: 0.26, gutter: near, ice: near ? 0.5 : 0, barge: near ? 'timberDark' : null }); for (const s of [-1, 1]) F.gable(wall, d, rise - 0.12, H, s * (w / 2 - 0.12), 0.2);
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) F.slab('sash', 0.42, H - 0.6, 0.42, x * 0.992, H / 2 + 0.3, z * 0.992); F.slab('sash', w + 0.3, 0.24, d + 0.3, 0, H - 0.14, 0);
  const door = Math.floor(r() * n);
  walls(F, w, d, (L, id) => { const k = id === 'S' || id === 'N' ? n : Math.max(1, Math.round(L / 3)); for (let f = 0; f < floors; f++) for (let i = 0; i < k; i++) { const x = -L / 2 + L * (i + 0.5) / k; if (f === 0 && id === 'S' && i === door) { F.slab('granite', 1.5, 2.6, 0.16, x, 1.8, 0.08); F.slab(r() < 0.5 ? 'doorGreen' : 'doorRed', 1.05, 2.15, 0.06, x, 1.6, 0.18); F.slab('drift', 1.7, 0.16, 0.7, x, 3.2, 0.3); continue; } pane(F, x, 0.5 + f * fh + 1.6, 0.95, 1.45); } if (id === 'E' || id === 'W') pane(F, 0, H + rise * 0.36, 0.8, 1.1); }, near ? 'SENW' : 'SENW');
  for (let i = 0; i < Math.max(1, n - 2); i++) { const x = (i - (Math.max(1, n - 2) - 1) / 2) * 2.7, y = H + rise * 0.18, z = d / 2 - d * 0.10; F.box(wall, 1.35, 1.5, 1.6, x, y + 0.75, z - 0.5, 0, 0, 0, 0); F.at(x, y + 0.85, z + 0.3, 0, () => pane(F, 0, 0, 0.75, 0.95)); F.at(x, 0, z - 0.6, PI / 2, f => f.roof('slate', 1.9, 1.5, y + 1.5, 0.55, { over: 0.12, thick: 0.08, snow: 0.15, barge: null, gutter: false, ice: 0 })); }
  for (let i = 0; i < 1 + (r() < 0.6 ? 1 : 0); i++) chimney(F, (i ? 1 : -1) * w * 0.32, (r() - 0.5) * d * 0.2, H + rise * 0.6, H + rise + 1.1 + r() * 0.6, 1.0, 0.7);
}

/** Streets of houses climbing the hill south of the terrace. `clear(x, z, r)` says no where something else stands. */
export function town(F, plan, { clear = () => true } = {}) {
  const r = F.r; let i = 0; const smoke = [];
  const rows = [[121, -150, 190, 0], [140, -170, 200, 1], [160, -160, 210, 2], [182, -190, 190, 3], [207, -150, 170, 4], [236, -120, 150, 5], [268, -90, 120, 6]];
  for (const [z0, a, b, k] of rows) for (let x = a + r() * 6; x < b;) {
    const w = 9 + r() * 6, d = 8.5 + r() * 2.5; x += w / 2; const z = z0 + Math.sin(x * 0.021 + k) * 6 + (r() - 0.5) * 3, y = Math.min(plan.landHeight(x, z), plan.landHeight(x - w / 2, z - 4), plan.landHeight(x + w / 2, z - 4)) + 0.2;
    if (clear(x, z, w / 2 + 1) && r() > 0.10 + k * 0.045) { const fl = 2 + Math.floor(r() * (k < 2 ? 2.6 : 2)); F.at(x, y, z, PI + Math.cos(x * 0.021 + k) * -0.10, () => townHouse(F, { w, d, floors: fl, wall: PAINTS[Math.floor(r() * PAINTS.length)], seed: ++i, foot: 7 })); if (r() < 0.22) smoke.push({ x: x + w * 0.3, y: y + fl * 3 + d * 0.5 + 2, z }); }
    x += w / 2 + 0.8 + (r() < 0.24 ? 5 + r() * 5 : r() * 1.2);
  }
  return smoke;
}

/* ================================================================== the light */

/** The harbour light on its rock: a tapering granite tower 25 m to the gallery, a glazed lantern under a copper cap, the keeper's house at its foot. */
export function lighthouse(F, group) {
  F.heap('rock', 11, 9, 5.2, 0, -1.6, 0, { seg: 26, rings: 9, lump: 0.42, steep: 2.4 }); for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2 + F.r() * 0.3, d = 8.5 + F.r() * 3; F.chunk('rock', 2 + F.r() * 2.4, 1.6 + F.r() * 1.6, 2 + F.r() * 2, Math.cos(a) * d, F.r() * 0.5 - 0.1, Math.sin(a) * d * 0.85, F.r() * 3, { round: 0.3, wear: 0.25, chip: 0.6, cell: 0.7 }); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + 0.2, d = 11 + F.r() * 2; F.turned(Math.cos(a) * d, 0.1, Math.sin(a) * d * 0.88, F.r() - 0.5, F.r() * 3, F.r() - 0.5, () => F.chunk(F.r() < 0.5 ? 'ice' : 'iceDeep', 2.4, 0.5, 2.2, 0, 0, 0, 0, { round: 0.12, chip: 0.25, cell: 0.8 })); }
  const y = 3.4; F.lathe('granite', [[0, -1.5], [4.4, -1.5], [4.3, 1.0], [3.6, 1.2]], 0, y, 0, 32);
  const prof = []; for (let i = 0; i <= 12; i++) { const t = i / 12; prof.push([3.25 - 1.35 * Math.pow(t, 0.75), 1.2 + t * 22]); } F.lathe('plasterWhite', prof, 0, y, 0, 32);
  for (const [a, b] of [[0.30, 0.45], [0.66, 0.81]]) { const p = []; for (let i = 0; i <= 4; i++) { const t = a + (b - a) * i / 4; p.push([3.27 - 1.35 * Math.pow(t, 0.75), 1.2 + t * 22]); } F.lathe('hullPaintRed', p, 0, y, 0, 32); }
  F.lathe('granite', [[1.9, 22.8], [2.2, 23.3], [2.75, 23.6], [2.75, 23.85], [0, 23.85]], 0, y, 0, 32); { const c = Array.from({ length: 17 }, (_, i) => [Math.cos(i / 16 * PI * 2) * 2.6, y + 23.85, Math.sin(i / 16 * PI * 2) * 2.6]); F.railing('darkSteel', c, { h: 1.05, step: 0.6 }); for (let i = 0; i < 16; i++) F.icicles(c[i].map((v, k) => (k === 1 ? v - 0.25 : v * 1.05)), c[i + 1].map((v, k) => (k === 1 ? v - 0.25 : v * 1.05)), 0.9, 4); }
  F.lathe('shipWhite', [[1.5, 23.85], [1.5, 24.7], [1.42, 24.75]], 0, y, 0, 20); F.lathe('pane', [[1.38, 24.7], [1.38, 27.0]], 0, y, 0, 16); for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; F.tube('darkSteel', [Math.cos(a) * 1.42, y + 24.7, Math.sin(a) * 1.42], [Math.cos(a) * 1.42, y + 27, Math.sin(a) * 1.42], 0.035, 5); } for (const h of [25.5, 26.3]) F.ring('darkSteel', 1.42, 0.03, 0, y + h, 0, PI / 2, 0, 24, 5);
  F.lathe('verdigris', [[1.75, 26.95], [1.7, 27.15], [1.3, 27.9], [0.6, 28.5], [0.3, 28.8], [0.32, 29.1], [0.05, 29.3], [0.04, 30.8], [0, 30.8]], 0, y, 0, 24); F.lathe('lantern', [[0, 25.2], [0.4, 25.4], [0.5, 25.9], [0.4, 26.4], [0, 26.6]], 0, y, 0, 14);
  for (const [a, h] of [[0.4, 5], [1.7, 9.5], [2.9, 14], [0.9, 18]]) { const q = 3.27 - 1.35 * Math.pow((h - 1.2) / 22, 0.75); F.at(Math.sin(a + PI) * q * 0.985, y, Math.cos(a + PI) * q * 0.985, a + PI, () => F.window(0, h, 0.6, 1.1, { bars: [1, 2] })); }
  F.at(-3.2, 2.3, 4.2, 0.3, () => townHouse(F, { w: 7, d: 5.4, floors: 1, wall: 'plasterWhite', seed: 91, foot: 3, near: true }));
}
