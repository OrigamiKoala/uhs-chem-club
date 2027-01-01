/**
 * lab/sticker.js — The paper sticker on a bottle: how its words break into lines so that they come out as large as the paper allows.
 *
 * Only what stood filled on the bench from the start has one. Glass the student fills carries no words, as in any laboratory.
 */
import { mathTextWidth } from '../../ui/math-canvas.js';

/** Long names that a printer would break. */
const BREAK = { Phenolphthalein: 'Phenol- phthalein', '$\\ce{CuSO4*5H2O}$': '$\\ce{CuSO4}$ $\\ce{*5H2O}$' };
const LEAD = 1.22; const widths = new Map();
const wide = (g, line, weight) => { const k = `${weight}|${line}`; if (!widths.has(k)) { const w = mathTextWidth(g, line, 40, weight) / 40; if (!globalThis.document?.fonts || document.fonts.status === 'loaded') widths.set(k, w); return w; } return widths.get(k); };
const words = text => text.match(/\$[^$]*\$|[^\s$]+/g) || [text];
/** Every way of setting one phrase on up to three lines. */
function ways(list) { if (list.length === 1) return [[list[0]]]; const out = []; for (let m = 0; m < 1 << (list.length - 1); m++) { const lines = [list[0]]; for (let k = 1; k < list.length; k++) { if (m >> (k - 1) & 1) lines.push(list[k]); else lines[lines.length - 1] += ` ${list[k]}`; } if (lines.length <= 3) out.push(lines); } return out; }

/** sticker(g, text, width, height, max, weight) -> { lines, size, lead } for a sticker with this much room inside its edge. A comma is always a new line. */
export function sticker(g, text, W, H, max = 1e3, weight = 500) {
  let sets = [[]]; for (const part of String(text).split(/,\s+/)) { const w = ways(words(BREAK[part] || part)); sets = sets.flatMap(s => w.map(q => [...s, ...q])); }
  let best = null; for (const lines of sets) { const size = Math.min(max, H / (lines.length * LEAD), W / Math.max(0.1, ...lines.map(q => wide(g, q, weight)))); if (!best || size > best.size + 0.01 || (size > best.size - 0.01 && lines.length < best.lines.length)) best = { lines, size }; }
  return { ...best, lead: LEAD };
}
/** Larger bottles than a school would buy, so a sticker can be read from where the student stands. On a phone they are larger again. */
const GROW = { dropper: [1.75, 2.35], wash: [1.1, 1.4] };
export const grown = (kind, narrow) => (GROW[kind] || [1.22, 1.5])[narrow ? 1 : 0];
