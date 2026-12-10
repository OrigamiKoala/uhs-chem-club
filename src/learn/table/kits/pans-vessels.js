/**
 * kits/pans-vessels.js — Teeter's glassware at `3D On` (the 3D reaction kit in driven mode, `vessel-drive.js`).
 *
 * Every particle stays where the bench's own painter puts it, so the tallies, the graphs and the counts printed under each window are
 * the picture's own. What changes is what the particles stand in and what they look like:
 *
 *   pan     (q1-both)      the dish seen from above becomes a low glass tray; A and B are the bench's abstract particles and stay plain
 *                          balls in their orange and blue; a tracer keeps its ring
 *   vessel  (q6-lean)      the box with its piston becomes a glass cylinder of gas with a steel piston where the volume dial puts it; each
 *                          sphere becomes the molecule of its gas (N2, H2, NH3, N2O4, NO2, argon)
 *   beaker  (q7-dissolve)  a glass beaker of water: the dissolved ions are the salt's ions, and the heap on the floor is a lattice of them
 *
 * The bars, plots and gauges beside the windows stay flat. Everything outside a window keeps the pans kit's own dress (`pans-3d.js`).
 */

import { fixtureHandler } from './pans-registry.js';
import { drivenDress } from './vessel-drive.js';
import { dressRecorded } from './pans-3d.js';
import { vesselRead, spheres, GAS_INK } from './pans-stress.js';
import { beakerRead, beakerLayout } from './pans-beaker.js';
import { speciesKey, molecule } from '../../engine/molecules3d.js';
import { A_INK, B_INK, RATE_ROOM } from './pans-pan.js';

const PLOT_Y = 9; // pans-stress: the window's top (its `PLOT_Y`)
const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

function panWindows(f) {
  const p = f.props;
  if (p.window === false) return [];
  const top = 9; const h = f.size.h;
  const ph = (p.tracer ? h - top - 30 : h - top - 11) - (p.rates ? RATE_ROOM : 0);
  const wh = p.tracer ? ph : Math.min(ph, 30 * 0.75);
  return [{ key: 'pan', view: 'top', shape: 'tank', x: 3.5, y: top, w: 30, h: wh, height: 5, spin: () => 0.8 }];
}

function vesselWindows(f, state) {
  const p = f.props;
  if (p.window === false) return [];
  const r = vesselRead(state, f.id);
  const kinds = spheres(r).kinds.map(([sp]) => sp);
  const frac = Math.min(1, r.res.post.V / p.Vmax);
  return [{
    key: 'gas', view: 'side', shape: 'tank', x: 3.5, y: PLOT_Y, w: 24, h: 17, depth: 13, sealed: true, piston: frac,
    // Two gases of a reaction never share an ink; argon, the gas that does not react, has its own.
    species: d => kinds.find(sp => same(GAS_INK[sp], d.color)) || null,
    spin: () => 2.2
  }];
}

/** Ions of a heap of `units` formula units, laid in rows on the floor of the glass, cations and anions alternating. */
function heapOf(units, ions, room, unit) {
  const list = [];
  for (let k = 0; k < units; k++) for (const [key, n] of ions) for (let j = 0; j < n; j++) list.push(key);
  if (!list.length) return [];
  const rMax = Math.max(...ions.map(([key]) => molecule(key).radius));
  const sp = 2 * rMax * unit * 0.92;
  const span = (room.half ? room.half[0] : room.radiusAt(room.floor + sp)) * 1.6;
  const per = Math.max(1, Math.floor(span / sp));
  const rows = Math.max(1, Math.ceil(list.length / (per * 2)));
  return list.map((key, i) => {
    const layer = Math.floor(i / (per * rows)); const r = i % (per * rows);
    const ix = r % per; const iz = Math.floor(r / per);
    return { key, spin: 0, pos: [(ix - (per - 1) / 2) * sp, room.floor + rMax * unit + layer * sp, (iz - (rows - 1) / 2) * sp] };
  });
}

function beakerWindows(f, state) {
  const p = f.props;
  const r = beakerRead(state, f.id);
  const L = beakerLayout(p, f.size.w);
  const { x, y, w, h } = L.pict;
  const cat = speciesKey(r.S.cation); const an = speciesKey(r.S.anion);
  const [m, n] = r.S.ions;
  // The heap the flat picture draws as squares: one square for each third of the salt's solubility, up to three rows.
  const ref = p.ref ?? r.s0;
  const sq = p.compact ? 1.5 : 2.0;
  const per = Math.max(1, Math.floor((w - 1.4) / (sq + 0.3)));
  const heap = r.solid > 0 ? Math.min(per * 3, Math.max(1, Math.round((r.solid / ref) * 3))) : 0;
  return [{
    key: 'beaker', view: 'side', shape: 'beaker', x, y, w, h, depth: w, liquid: { level: (h - 2.2) / h },
    species: d => (same(d.color, A_INK) ? cat : same(d.color, B_INK) ? an : null),
    extra: ({ room, unit }) => heapOf(heap, [[cat, m], [an, n]], room, unit)
  }];
}

const HOOKS = { pan: panWindows, vessel: vesselWindows, beaker: beakerWindows };
for (const [kind, windows] of Object.entries(HOOKS)) {
  const h = fixtureHandler(kind);
  if (!h) continue;
  h.dress3d = drivenDress({ windows, rest: (f, state, c, outside) => dressRecorded(h, { flat: Boolean(h.flat3d), keep: outside })(f, state, c) });
}
