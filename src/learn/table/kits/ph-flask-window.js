/**
 * kits/ph-flask-window.js — the particle window of a titration: what is in the flask, atom by atom, while base is poured in.
 *
 * The acid stands in a few `places`, each the same number of moles. As base goes in, one OH⁻ comes down to a place at a time and takes the
 * H⁺ from the molecule there; both are then drawn as what they have become. A place is left unreacted while any of its acid is left, so the
 * last one goes exactly at the equivalence point. Base past that point has no acid to meet: it takes the H⁺ from an indicator molecule if
 * there is one, or stays as OH⁻. The ions that never react stand along the bottom.
 *
 * `paintFlaskWindow` is handed counts (`{ reacted, spare, lost }`) that come from a planner and decides nothing but where atoms stand. It
 * remembers (`memo`) when each place changed, so a held burette plays every meeting, and an Undo or a first sight plays none.
 */

import { drawSpecies, drawProton, protonSite, nameSpecies, drawDye, dyeProton, GIVES } from './ph-atoms.js';
import { put } from './ph-flask.js';
import { lensFrame, ease, clamp01 } from './ph-lens.js';
import { PLATE_COLORS } from '../../engine/plates.js';

const AMBER = PLATE_COLORS.amber;
const FALL = 0.55; const HOP = 0.65;

/** When entry `i` of the list `key` changed: Infinity while it has not, -99 when it already had at the first sight. */
function stamps(m, key, n, count, clock) {
  const first = !m[key];
  const list = (m[key] ||= Array(n).fill(Infinity));
  for (let i = 0; i < n; i++) {
    if (i >= count) list[i] = Infinity;
    else if (list[i] === Infinity) list[i] = first ? -99 : clock;
  }
  return list;
}

/**
 * `spec`: `{ acid, places, stand, dyes, cols }`: the acid's species key, its places, the ions standing by from the start (species keys, in order),
 * and the number of indicator molecules (0 for none), `cols` cells to a row, `full` when no cell need be kept for OH⁻ left over. `now`: `{ reacted, spare, lost, dye }`: places used up, OH⁻ left over, indicator
 * molecules without their H⁺, and `dye` (`{ on: 'O'|'N', held, bare }`, null while no indicator is in the flask).
 */
export function paintFlaskWindow(ctx, F, box, spec, now, m, clock) {
  const { x, y, w, h } = box;
  lensFrame(ctx, F, x, y, w, h);
  const strip = 9;
  const COLS = spec.cols || 3;
  // Wide pictures (`cols` past the default) run the indicator on in the same row; otherwise it has a row of its own.
  const oneRow = COLS >= spec.places + (spec.dyes || 1);
  const acidRows = oneRow ? 1 : Math.ceil((spec.places + (spec.dyes || spec.full ? 0 : 1)) / COLS);
  const rows = acidRows + (spec.dyes && !oneRow ? 1 : 0);
  const dyeFrom = oneRow ? spec.places : acidRows * COLS;
  const cw = w / COLS; const ch = (h - strip) / rows;
  const size = Math.min(ch * 0.165, cw / 11.5);
  const cell = i => {
    const cx = x + (i % COLS + 0.5) * cw + Math.sin(clock * 1.3 + i * 1.7) * 0.2;
    const cy = y + (Math.floor(i / COLS) + 0.45) * ch + Math.cos(clock * 1.1 + i * 2.3) * 0.2;
    return { a: { x: cx - cw * 0.2, y: cy }, b: { x: cx + cw * 0.27, y: cy }, nameY: y + (Math.floor(i / COLS) + 0.9) * ch };
  };
  const drop = (q, t) => ({ x: q.x, y: y + 3 + (q.y - y - 3) * ease(t) });
  const drift = spec.acid === 'CH3COOH' ? 0.55 * size : 0;

  const reacted = stamps(m, 'reacted', spec.places, now.reacted, clock);
  for (let i = 0; i < spec.places; i++) {
    const q = cell(i); q.b.y += drift;
    const u = clock - reacted[i];
    const tFall = u >= 0 ? clamp01(u / FALL) : 0; const tHop = u >= 0 ? clamp01((u - FALL) / HOP) : 0;
    if (tHop >= 1) {
      drawSpecies(ctx, F, GIVES[spec.acid], q.a.x, q.a.y, size);
      drawSpecies(ctx, F, 'H2O*', q.b.x, q.b.y, size, { flip: true });
      nameSpecies(ctx, F, GIVES[spec.acid], q.a.x, q.nameY, 2.5, AMBER); nameSpecies(ctx, F, 'H2O', q.b.x, q.nameY, 2.5, AMBER);
      continue;
    }
    drawSpecies(ctx, F, tHop > 0 ? GIVES[spec.acid] : spec.acid, q.a.x, q.a.y, size);
    nameSpecies(ctx, F, spec.acid, q.a.x, q.nameY, 2.5);
    if (u < 0) continue;
    const d = drop(q.b, tFall);
    drawSpecies(ctx, F, 'OH-', d.x, d.y, size, { flip: true });
    nameSpecies(ctx, F, 'OH-', q.b.x, q.nameY, 2.5);
    if (tHop > 0) drawProton(ctx, F, protonSite(spec.acid, q.a.x, q.a.y, size), protonSite('OH-', q.b.x, q.b.y, size, { flip: true }), ease(tHop), size);
  }

  if (spec.dyes && now.dye) {
    const lost = stamps(m, 'lost', spec.dyes, now.lost, clock);
    for (let i = 0; i < spec.dyes; i++) {
      const q = cell(dyeFrom + i);
      const u = clock - lost[i];
      const tFall = u >= 0 ? clamp01(u / FALL) : 0; const tHop = u >= 0 ? clamp01((u - FALL) / HOP) : 0;
      const held = tHop <= 0;
      drawDye(ctx, F, now.dye, held, q.a.x, q.a.y, size, tHop >= 1);
      put(ctx, tHop >= 1 ? '$\\ce{In-}$' : '$\\ce{HIn}$', F.x(q.a.x), F.y(q.nameY), F.size(2.5, 6.4), { color: tHop >= 1 ? AMBER : PLATE_COLORS.text, weight: 700 });
      if (u < 0) continue;
      const d = drop(q.b, tFall);
      drawSpecies(ctx, F, tHop >= 1 ? 'H2O*' : 'OH-', d.x, d.y, size, { flip: true });
      nameSpecies(ctx, F, tHop >= 1 ? 'H2O' : 'OH-', q.b.x, q.nameY, 2.5, tHop >= 1 ? AMBER : PLATE_COLORS.text);
      if (tHop > 0 && tHop < 1) drawProton(ctx, F, dyeProton(q.a.x, q.a.y, size), protonSite('OH-', q.b.x, q.b.y, size, { flip: true }), ease(tHop), size);
    }
  }

  // OH⁻ with nothing left to react with, in the cells after the last place (or the last indicator molecule).
  const from = spec.dyes ? dyeFrom + spec.dyes : spec.places;
  const room = rows * COLS - from;
  const spare = stamps(m, 'spare', room, Math.min(room, now.spare), clock);
  for (let k = 0; k < room; k++) {
    if (spare[k] === Infinity) continue;
    const q = cell(from + k); const d = drop(q.b, clamp01((clock - spare[k]) / FALL));
    drawSpecies(ctx, F, 'OH-', d.x, d.y, size, { flip: true });
    nameSpecies(ctx, F, 'OH-', q.b.x, q.nameY, 2.5);
  }

  // The ions that never react: the acid's own, then one Na⁺ for each OH⁻ that has come in.
  const most = spec.stand.length + spec.places + 1;
  const row = [...spec.stand.map(k => [k, -99]), ...reacted.filter(t => t !== Infinity).map(t => ['Na+', t]), ...spare.slice(0, 1).filter(t => t !== Infinity).map(t => ['Na+', t])];
  row.forEach(([key, t], i) => {
    const c = { x: x + ((i + 0.5) / most) * w + Math.sin(clock * 1.2 + i * 2.1) * 0.25, y: y + h - strip * 0.42 };
    const d = t > -99 ? drop(c, clamp01((clock - t) / FALL)) : c;
    drawSpecies(ctx, F, key, d.x, d.y, key === 'SO4-2' ? 1.5 : 2.1);
  });
}

/** Counts for a strong or weak acid after `vMl` of base: places used up, and OH⁻ over (at least one as soon as any base is). */
export function windowCounts({ places, eqMl }, vMl) {
  const share = eqMl / places;
  const over = vMl - eqMl;
  return { reacted: Math.min(places, Math.floor(vMl / share + 1e-9)), spare: over > 1e-9 ? Math.ceil(over / share - 1e-9) : 0 };
}
