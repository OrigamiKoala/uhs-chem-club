/**
 * kits/cell-ladder.js — the electron ladder (`cellladder`). Brinewire's why-pass (`docs/teaching-pass/brinewire-why-audit.md`, F4).
 *
 * An energy diagram, flat because it is a diagram. Each metal in play is a shelf at the height of its electrons' energy: higher for a lower
 * (more negative) E°, so the scale runs from −2.6 V at the top to +1.6 V at the bottom, with hydrogen at 0. Electrons only drop: when a cell
 * runs, its electrons leave the higher shelf and fall to the lower one, and the drop, in volts, is the cell's voltage (energy per coulomb of
 * electrons). A cell wired so its electrons would have to climb draws them stuck at the foot of a dashed arrow. A power supply is a lift
 * that raises electrons by its voltage; cells joined in a chain stack their lifts.
 *
 * Linked (`of`, one id or a list) to a potential board, ready-built rigs, galvanic cells or a supply bench; every height is `METALS[...].E0`
 * or `COUPLES`, every drop the planner's voltage. Options: `drop` (print the drop's size; off where the drop is the stage's answer),
 * `energy` (count the energy of the electrons that dropped, from the rig's own figure).
 */

import { registerFixture } from './cell-registry.js';
import { METALS, COUPLES, HYDROGEN, cellE0, fmt } from '../../engine/celldata.js';
import { boardRead } from './cell-board.js';
import { rigRead } from './cell-rig.js';
import { galvRead } from './cell-galv.js';
import { supplyRead, packsIn } from './cell-supply.js';
import { addTourText } from '../tour.js';
import { METAL, E_INK, DUST, DIM, TEXT, STEEL, clamp, ease, dot, line, windowBox , closeFrame } from './cell-close-draw.js';

const E_TOP = -2.6;
const E_BOT = 1.6;
const H_INK = '#d9b48a';
const W_INK = '#8fb0c8';

/** A shelf: `{ id, label, E, ink }`. */
const metalShelf = id => ({ id, label: METALS[id].symbol, E: METALS[id].E0, ink: METAL[id] });
const hShelf = () => ({ id: 'h', label: 'H₂', E: HYDROGEN.E0, ink: H_INK });

/**
 * What the ladder shows: shelves, falls (electrons dropping from one shelf to another, or stuck below a climb) and lifts (a supply).
 * A fall: `{ from, to, tag, n, runs }` (shelf ids; n electrons a batch). A lift: `{ under, over, by: [volts...], reaches, tag }`.
 */
export function ladderRead(state, f) {
  const ids = Array.isArray(f.props.of) ? f.props.of : [f.props.of];
  const shelves = new Map(); const falls = []; const lifts = [];
  const add = s => { if (!shelves.has(s.id)) shelves.set(s.id, s); };
  let note = '';
  ids.forEach((id, k) => {
    const src = state.fixtures?.[id];
    if (!src) return;
    const tag = ids.length > 1 ? (src.label || '').replace(/^Cell\s*/, '') || 'ABCD'[k] : '';
    if (src.kind === 'cellboard') {
      add(hShelf());
      for (const n of boardRead(state, id).strip || []) { const m = Object.keys(METALS).find(k => METALS[k].symbol === n.name); if (m) add(metalShelf(m)); }
      const r = boardRead(state, id);
      if (r.seated && !r.seated.piece.props.sealed) {
        const m = r.seated.id; add(metalShelf(m));
        // against hydrogen: electrons drop from whichever sits higher
        falls.push(METALS[m].E0 < 0 ? { from: m, to: 'h', tag: '', n: 2, runs: true } : { from: 'h', to: m, tag: '', n: 2, runs: true });
      }
    } else if (src.kind === 'cellrig') {
      const L = src.props.left; const R = src.props.right;
      add(metalShelf(L)); add(metalShelf(R));
      const r = rigRead(state, id);
      if (r.now) falls.push({ from: L, to: R, tag, n: r.now.n, runs: r.now.lit, kJ: r.now.kJ });
    } else if (src.kind === 'cellgalv') {
      const L = src.props.left; const R = src.props.right;
      if (src.props.sealed) return;
      add(metalShelf(L)); add(metalShelf(R));
      const r = galvRead(state, id);
      if (r.ran && r.link === 'bridge') {
        const hi = METALS[L].E0 < METALS[R].E0 ? L : R;
        falls.push({ from: hi, to: hi === L ? R : L, tag, n: 2, runs: true });
      }
    } else if (src.kind === 'cellsupply') {
      const r = supplyRead(state, id);
      if (src.props.scene === 'zncu') {
        add(metalShelf('zn')); add(metalShelf('cu'));
        const E = cellE0('cu', 'zn');
        if (!r.now) return;
        const Vs = r.now.Vs;
        if (r.now.dir === 'zn') {
          // the supply lifts electrons from copper toward zinc; it gets them there only if its lift is taller than the drop
          lifts.push({ under: 'cu', over: 'zn', by: [Vs], reaches: Vs > E + 1e-9, tag: `Supply ${fmt(Vs, 1)} V` });
          if (Vs <= E + 1e-9) falls.push({ from: 'zn', to: 'cu', tag: '', n: 2, runs: true });
          else falls.push({ from: 'top', to: 'zn', tag: '', n: 2, runs: true, lifted: true });
        } else {
          // pushing the same way the cell goes: both send electrons from zinc to copper
          lifts.push({ under: 'cu', over: 'zn', by: [Vs], reaches: true, tag: `Supply ${fmt(Vs, 1)} V`, helps: true });
          falls.push({ from: 'zn', to: 'cu', tag: '', n: 2, runs: true });
        }
      } else if (src.props.scene === 'water') {
        add({ id: 'h', label: 'H⁺/H₂', E: HYDROGEN.E0, ink: H_INK });
        add({ id: 'o2', label: 'O₂/H₂O', E: COUPLES.o2.E0, ink: W_INK });
        const k = packsIn(state, src).length;
        const ran = Boolean(r.now);
        const each = cellE0('cu', 'zn');
        if (k > 0) lifts.push({ under: 'o2', over: 'h', by: Array(k).fill(each), reaches: k * each > COUPLES.o2.E0 + 1e-9, tag: `${k} cell${k > 1 ? 's' : ''}`, ran });
        note = 'To split water, lift electrons from H₂O to H⁺.';
      }
    }
  });
  return { shelves: [...shelves.values()].sort((a, b) => a.E - b.E), falls, lifts, note };
}

function paintLadder(ctx, f, state, b) {
  const F = closeFrame(b);
  const p = f.props;
  const clock = b.clock || 0;
  const r = ladderRead(state, f);
  const sz = F.size(2.0, 6);
  const box = { x: 2, y: 4.4, w: f.size.w - 4, h: f.size.h - 12 };
  windowBox(ctx, F, box.x, box.y, box.w, box.h, '#14130f');
  const Y = E => box.y + 2 + ((E - E_TOP) / (E_BOT - E_TOP)) * (box.h - 4);
  // the axis: higher electron energy at the top
  const ax = box.x + 3;
  ctx.strokeStyle = DIM; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(F.x(ax), F.y(box.y + box.h - 1.2)); ctx.lineTo(F.x(ax), F.y(box.y + 1.2)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(F.x(ax - 0.9), F.y(box.y + 2.4)); ctx.lineTo(F.x(ax), F.y(box.y + 1.2)); ctx.lineTo(F.x(ax + 0.9), F.y(box.y + 2.4)); ctx.stroke();
  line(ctx, F, 'Electron energy: higher is up', box.x + 0.4, box.y - 1.8, sz, { color: TEXT, weight: 700, maxW: box.w - 0.8, alt: ['Electron energy: up', 'Energy: up'] });
  // the shelf names' column, as wide as the longest name at this scale
  const nameOf = sh => `${sh.label}  ${sh.E > 0 ? '+' : sh.E < 0 ? '−' : ''}${fmt(Math.abs(sh.E), 2)} V`;
  const labW = Math.max(14, ...r.shelves.map(sh => (nameOf(sh).length * F.size(1.9, 6) * 0.6) / F.len(1) + 1.2));
  const sx0 = ax + 2; const sx1 = box.x + box.w - 1.2;
  if (!r.shelves.length) { line(ctx, F, p.empty || 'Nothing on the bench yet.', box.x + box.w / 2, box.y + box.h / 2, sz, { align: 'center', maxW: box.w - 4 }); return; }
  for (const s of r.shelves) {
    const y = Y(s.E);
    ctx.fillStyle = s.ink; ctx.fillRect(F.x(sx0 + labW), F.y(y) - Math.max(1, F.len(0.3)), F.len(sx1 - sx0 - labW), Math.max(2, F.len(0.6)));
    line(ctx, F, nameOf(s), sx0, y, F.size(1.9, 6), { color: s.ink, weight: 700, maxW: labW - 0.6 });
    // the electrons this metal's atoms hold, resting on its shelf
    for (let j = 0; j < 3; j++) dot(ctx, F, b, sx0 + labW + 1.2 + j * 1.3 + Math.sin(clock * 2.1 + j * 2) * 0.12, y - 0.9 + Math.cos(clock * 1.7 + j) * 0.1, 0.5, E_INK);
  }
  const shelfY = id => (id === 'top' ? null : Y(r.shelves.find(s => s.id === id)?.E ?? 0));
  const lanes = r.falls.length + r.lifts.length;
  const laneX = k => sx0 + labW + 3 + ((sx1 - sx0 - labW - 6) * (k + 0.5)) / Math.max(1, lanes);
  let lane = 0;
  // lifts first: a supply column from its foot up by its voltage, electrons riding up it
  for (const L of r.lifts) {
    const x = laneX(lane++);
    const y0 = shelfY(L.under);
    let y = y0;
    L.by.forEach((v, i) => {
      const y1 = y - (v / (E_BOT - E_TOP)) * (box.h - 4);
      ctx.strokeStyle = STEEL; ctx.lineWidth = Math.max(1.4, F.len(0.45));
      ctx.strokeRect(F.x(x - 1.3), F.y(y1), F.len(2.6), F.y(y) - F.y(y1));
      ctx.lineWidth = 1;
      line(ctx, F, `${fmt(v, 2)} V`, x + 1.8, (y + y1) / 2, F.size(1.8, 6), { color: DUST });
      if (i < L.by.length - 1) { ctx.strokeStyle = DIM; ctx.beginPath(); ctx.moveTo(F.x(x - 1.3), F.y(y1)); ctx.lineTo(F.x(x + 1.3), F.y(y1)); ctx.stroke(); }
      y = y1;
    });
    const top = y;
    line(ctx, F, L.tag, x, Math.min(top, shelfY(L.over)) - 1.8, F.size(1.8, 6), { color: TEXT, weight: 700, align: 'center' });
    const going = L.ran !== false;
    if (going) {
      // electrons ride up the lift; if it reaches the shelf above they step onto it, else they slide back down
      for (let j = 0; j < 3; j++) {
        const u = ((clock * 0.35 + j / 3) % 1);
        const yy = y0 + (top - y0) * ease(u);
        if (!L.reaches && u > 0.85) continue;
        dot(ctx, F, b, x, yy, 0.55, E_INK);
      }
    }
    if (!L.reaches) {
      // the gap still to climb
      const yo = shelfY(L.over);
      ctx.strokeStyle = E_INK; ctx.setLineDash([1.2, 1.4]);
      ctx.beginPath(); ctx.moveTo(F.x(x), F.y(top)); ctx.lineTo(F.x(x), F.y(yo)); ctx.stroke(); ctx.setLineDash([]);
      line(ctx, F, 'short', x + 1.8, (top + yo) / 2, F.size(1.8, 6), { color: E_INK, weight: 700 });
    }
  }
  for (const fl of r.falls) {
    const x = laneX(lane++);
    const yA = fl.from === 'top' ? null : shelfY(fl.from); const yB = shelfY(fl.to);
    const y0 = yA ?? yB - 6;
    const down = yB > y0;
    if (fl.runs && down) {
      ctx.strokeStyle = E_INK; ctx.lineWidth = Math.max(1.2, F.len(0.3));
      ctx.beginPath(); ctx.moveTo(F.x(x), F.y(y0)); ctx.lineTo(F.x(x), F.y(yB - 0.8)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(F.x(x - 0.9), F.y(yB - 2)); ctx.lineTo(F.x(x), F.y(yB - 0.6)); ctx.lineTo(F.x(x + 0.9), F.y(yB - 2)); ctx.stroke(); ctx.lineWidth = 1;
      // a batch of n electrons falls together, again and again
      const n = Math.min(6, fl.n || 2);
      const u = (clock * 0.45) % 1;
      for (let j = 0; j < n; j++) {
        const yy = y0 + (yB - 0.9 - y0) * ease(clamp(u * 1.25 - j * 0.04));
        dot(ctx, F, b, x + (j - (n - 1) / 2) * 1.25, yy, 0.5, E_INK);
      }
      if (fl.tag) line(ctx, F, fl.tag, x + 1.3, y0 - 1.4, F.size(1.8, 6), { color: E_INK, weight: 700 });
    } else {
      // wired the other way: the electrons would have to climb, so they sit where they are
      ctx.strokeStyle = DIM; ctx.setLineDash([1.2, 1.4]);
      ctx.beginPath(); ctx.moveTo(F.x(x), F.y(y0)); ctx.lineTo(F.x(x), F.y(yB + 0.8)); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(F.x(x - 0.9), F.y(yB + 2)); ctx.lineTo(F.x(x), F.y(yB + 0.6)); ctx.lineTo(F.x(x + 0.9), F.y(yB + 2)); ctx.stroke();
      const n = Math.min(4, fl.n || 2);
      for (let j = 0; j < n; j++) dot(ctx, F, b, x + (j - (n - 1) / 2) * 1.25 + Math.sin(clock * 9 + j) * 0.12, y0 - 0.9, 0.5, E_INK);
      if (fl.tag) line(ctx, F, fl.tag, x + 1.3, y0 - 1.4, F.size(1.8, 6), { color: DIM, weight: 700 });
    }
  }
  // under the diagram: each fall's drop (or that it would climb), then the rule the picture shows
  const foot = box.y + box.h + 2.4;
  const small = F.size(1.9, 6);
  const parts = r.falls.filter(fl => !fl.lifted).map(fl => {
    const v = fmt(Math.abs(METAL_E(r, fl.to) - METAL_E(r, fl.from)), 2);
    const head = fl.tag ? `${fl.tag} ` : '';
    if (!(fl.runs && shelfY(fl.to) > (shelfY(fl.from) ?? 0))) return `${head}would climb`;
    return p.drop === false ? `${head}drop ? V` : `${head}drop ${v} V`;
  });
  const kj = r.falls.find(x => x.kJ != null && x.runs);
  let first = parts.join('   ');
  if (p.energy && kj) first = `${kj.n} mol e⁻, same drop: ${Math.round(kj.kJ)} kJ`;
  if (first) line(ctx, F, first, 2, foot, small, { color: E_INK, weight: 700, maxW: f.size.w - 4 });
  line(ctx, F, r.note || 'Electrons only drop; the drop is the voltage.', 2, foot + (first ? 3.2 : 0), small, { color: DUST, maxW: f.size.w - 4, alt: r.note ? [] : ['Electrons only drop; drop = voltage.', 'Drop = voltage.'] });
}

const METAL_E = (r, id) => r.shelves.find(s => s.id === id)?.E ?? 0;

registerFixture('cellladder', { paint: paintLadder, live: () => true, flat3d: true });

/** The electron ladder for the fixtures `of`. `drop: false` hides the size of the drop; `energy: true` counts the energy of a rig's run. */
export function ladderFixture(id, at, { of, w = 80, h = 50, drop = true, energy = false, title = 'Electron ladder', empty = null } = {}) {
  return { id, kind: 'cellladder', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { of, drop, energy, empty } };
}

addTourText({ 'cell:cellladder': { title: 'Electron ladder', dials: false, text: 'Where electrons sit in energy, and how far they drop.' } }, {});
