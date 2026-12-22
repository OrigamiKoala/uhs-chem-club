/**
 * kits/ph-mix-window.js — the particle window of a buffer: a few molecules of a weak acid and of its conjugate base, and what each H₃O⁺ or
 * OH⁻ that is poured in does to them.
 *
 * `mixCells` is the bookkeeping, one molecule at a time: an H₃O⁺ gives its H⁺ to a base molecule, an OH⁻ takes one from an acid molecule, and
 * with none left to meet it stays as it is. `paintMixWindow` draws the cells and plays the latest change in each. The pH is the planner's.
 */

import { drawSpecies, drawProton, protonSite, nameSpecies } from './ph-atoms.js';
import { lensFrame, ease, clamp01 } from './ph-lens.js';
import { PLATE_COLORS } from '../../engine/plates.js';

const AMBER = PLATE_COLORS.amber; const TEXT = PLATE_COLORS.text;
const FALL = 0.6; const HOP = 0.7;

/**
 * The window's cells after `events` ('acid' or 'base', in order) into `a` molecules of the base and `ha` of its acid (or `water` of water).
 * A cell is `{ kind, was, partner, came, ev }`: the molecule, what it was before its last change, what stands beside it, what came in, and which event did it.
 */
export function mixCells({ ha = 0, a = 0, water = 0 }, events) {
  const cells = [...Array(a).fill('A'), ...Array(ha).fill('HA'), ...Array(water).fill('H2O')].map(kind => ({ kind, was: kind, partner: null, came: null, ev: -1 }));
  events.forEach((e, ev) => {
    const [came, meets, makes] = e === 'acid' ? ['H3O+', 'A', 'HA'] : ['OH-', 'HA', 'A'];
    const opposite = e === 'acid' ? 'OH-' : 'H3O+';
    const at = cells.find(c => c.kind === meets && !c.partner) || cells.find(c => c.kind === meets && c.partner === 'H2O');
    if (at) { Object.assign(at, { was: meets, kind: makes, partner: 'H2O', came, ev }); return; }
    const spent = cells.find(c => c.partner === opposite);
    if (spent) { Object.assign(spent, { was: spent.kind, partner: 'H2O', came, ev }); return; }
    const room = cells.find(c => !c.partner) || cells.find(c => c.partner === 'H2O');
    if (room) Object.assign(room, { was: room.kind, partner: came, came, ev });
  });
  return cells;
}

export function paintMixWindow(ctx, F, box, { cells, cols, HA, A }, m, clock, seen) {
  const { x, y, w, h } = box;
  lensFrame(ctx, F, x, y, w, h);
  const key = { A, HA, H2O: 'H2O' };
  const rows = Math.ceil(cells.length / cols) || 1;
  const cw = w / cols; const ch = h / rows;
  const u = Math.min(ch * 0.16, cw / 11.5);
  // When each event was first seen: a pour plays once, and Undo or a first sight plays nothing.
  const first = !m.t; const t = (m.t ||= []);
  t.length = Math.min(t.length, seen);
  while (t.length < seen) t.push(first ? -99 : clock);
  cells.forEach((c, i) => {
    const cx = x + (i % cols + 0.5) * cw + Math.sin(clock * 1.3 + i * 1.7) * 0.2;
    const cy = y + (Math.floor(i / cols) + 0.42) * ch + Math.cos(clock * 1.1 + i * 2.3) * 0.2;
    const nameY = y + (Math.floor(i / cols) + 0.42) * ch + Math.min(u * 3.5, ch * 0.46);
    const at = { x: cx - cw * 0.2, y: cy }; const by = { x: cx + cw * 0.27, y: cy + u * 0.5 };
    const age = c.ev < 0 ? 99 : clock - t[c.ev];
    const fall = clamp01(age / FALL); const hop = clamp01((age - FALL) / HOP);
    const changed = c.kind !== c.was; const done = hop >= 1;
    const now = changed && !done ? key[c.was] : key[c.kind];
    // While its H⁺ is on the way, a giver is drawn without it.
    const giving = changed && hop > 0 && !done;
    drawSpecies(ctx, F, giving && c.was === 'HA' ? A : now, at.x, at.y, u);
    nameSpecies(ctx, F, now, at.x, nameY, 2.5, changed && done ? AMBER : TEXT);
    if (!c.partner) return;
    const became = c.partner === 'H2O' && done;
    const d = { x: by.x, y: y + 3 + (by.y - y - 3) * ease(fall) };
    const shown = became ? (c.came === 'OH-' ? 'H2O*' : 'H2O') : giving && c.came === 'H3O+' ? 'H2O' : c.came;
    drawSpecies(ctx, F, shown, d.x, d.y, u, { flip: true });
    nameSpecies(ctx, F, became ? 'H2O' : c.came, by.x, nameY, 2.5, became ? AMBER : TEXT);
    if (giving) {
      const mine = protonSite(HA, at.x, at.y, u); const theirs = protonSite('OH-', by.x, by.y, u, { flip: true });
      if (c.came === 'H3O+') drawProton(ctx, F, theirs, mine, ease(hop), u); else drawProton(ctx, F, mine, theirs, ease(hop), u);
    }
  });
}
