/**
 * kits/ph-race.js — the proton race and its acid cards, registered on the ph kit (`ph-registry.js`). Verdigris's `q4-structure`.
 *
 *   RACE   two places: an acid, and the base another acid leaves behind. The protons start on the acid (100 of them); "Race" lets them go
 *          to whichever side holds them better and the two windows show where they ended, 100 sites each (grey holds a proton, green
 *          holds none). The count is `phdata.js` `raceCount`; the race prints no pKa. Every race run is kept in a short list, so results
 *          can be compared when the cards are back on the rail.
 *   CARD   an acid, drawn with the structure facts a stage prints on it (never a pKa). In the first place it acts as the acid, in the
 *          second as the base it leaves. `face: 'base'` prints the base's formula large (the stage that ranks bases).
 *
 * A thin wrapper over the planner: a painter decides nothing, the recorder row is the only memory.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture, registerPiece } from './ph-registry.js';
import { frameOf, slab } from './matter-draw.js';
import { seatedIn } from './heat-read.js';
import { put, ball, ionText } from './ph-flask.js';
import { ionizedCells, cellGrid, ACID_INK, BASE_INK } from './ph-read.js';
import { RACE, raceCount } from '../../engine/phdata.js';
import { wobble, scratch } from '../../engine/phmotion.js';
import './ph-race-tour.js';
import { buildAcidCard } from '../../engine/conjbase-3d.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const AMBER = PLATE_COLORS.amber;
const TEXT = PLATE_COLORS.text;

export const SITES = 100;
export const CARD = { hw: 11.5, hh: 9.5 };
/** Where the base's charge cloud is drawn on a card: card units from the card's centre across, from its top edge down. */
export const SHADE_AT = { x: -2.6, y: 15.1 };
const W = 166; const H = 70;
const COL = { a: 23, b: 71 };
const WIN = { y: 33, s: 28 };

/** The words a card goes by in the first place and in the second. */
export const nameAcid = c => (c.props.anon ? String(c.label) : RACE[c.props.acid].acid);
export const nameBase = c => (c.props.anon ? `base of ${c.label}` : RACE[c.props.acid].base);
const baseShort = c => (c.props.anon ? `base ${c.label}` : RACE[c.props.acid].base);

/** An acid card. `rows` are the structure facts printed under the formula (strings). */
export const acidCard = (id, acid, at, { rows = [], face = 'acid', label = null, anon = false, conj = false, struct = face !== 'base' } = {}) => ({
  id, kind: 'phacid', label: label ?? (face === 'base' ? RACE[acid].base : RACE[acid].acid), at, props: { acid, rows, face, anon, conj, struct }
});

export const CONJ_STYLE = {
  hf: { kind: 'ion', r: 1.15, alpha: 0.56, tag: 'F⁻' },
  hcl: { kind: 'ion', r: 1.55, alpha: 0.36, tag: 'Cl⁻' },
  hbr: { kind: 'ion', r: 1.95, alpha: 0.24, tag: 'Br⁻' },
  ch4: { kind: 'ion', r: 1.25, alpha: 0.56, tag: 'CH₃⁻' },
  nh3: { kind: 'ion', r: 1.25, alpha: 0.46, tag: 'NH₂⁻' },
  h2o: { kind: 'ion', r: 1.25, alpha: 0.36, tag: 'OH⁻' },
  hclo: { kind: 'oxy', extra: 0, tag: 'ClO⁻' },
  hclo2: { kind: 'oxy', extra: 1, tag: 'ClO₂⁻' },
  hclo3: { kind: 'oxy', extra: 2, tag: 'ClO₃⁻' },
  hclo4: { kind: 'oxy', extra: 3, tag: 'ClO₄⁻' },
  ethanol: { kind: 'res', shared: false, tag: 'RO⁻' },
  acetic: { kind: 'res', shared: true, tag: 'RCO₂⁻' },
  formic: { kind: 'res', shared: true, tag: 'HCO₂⁻' }
};

function drawShade(ctx, x, y, rx, ry, alpha) {
  ctx.save();
  ctx.fillStyle = `rgba(218, 165, 68, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(218, 165, 68, ${Math.min(0.85, alpha + 0.22)})`;
  ctx.lineWidth = Math.max(0.7, rx * 0.14);
  ctx.stroke();
  ctx.restore();
}

function drawConjBase(ctx, p, box, sc, ox, flat = false) {
  const spec = p.props.conj !== false && CONJ_STYLE[p.props.acid];
  if (!spec) return;
  const cy = box.y0 + SHADE_AT.y * sc;
  const gx = ox + SHADE_AT.x * sc;
  // At 3D On the cloud stands up over the card as a solid (`engine/conjbase-3d.js`); the face keeps the base's name.
  if (flat) { /* no shade on the face */ } else if (spec.kind === 'ion') {
    drawShade(ctx, gx, cy, spec.r * sc, spec.r * sc, spec.alpha);
  } else if (spec.kind === 'oxy') {
    const a = Math.max(0.16, 0.55 - spec.extra * 0.13);
    drawShade(ctx, gx - 1.8 * sc, cy, 1.3 * sc, 1.3 * sc, a);
    for (let i = 0; i < spec.extra; i++) {
      drawShade(ctx, gx + (0.9 + i * 1.45) * sc, cy, 0.65 * sc, 0.65 * sc, 0.18);
    }
  } else if (spec.kind === 'res') {
    if (spec.shared) drawShade(ctx, gx, cy, 2.9 * sc, 1.15 * sc, 0.28);
    else drawShade(ctx, gx - 1.1 * sc, cy, 1.35 * sc, 1.35 * sc, 0.56);
  }
  const tag = p.props.anon ? 'base⁻' : spec.tag;
  put(ctx, ionText(tag), ox + 4.8 * sc, cy + 0.1 * sc, Math.max(7.2, 2.0 * sc), { color: '#e5dfd3', maxW: 9 * sc });
}

/** Draw a straight-line structural diagram on an acid card (no arcs/ellipses so 3D On stays flatShapes === 0). */
function paintStructure(ctx, acid, cx, cy, sc) {
  const ln = (x1, y1, x2, y2, w = 0.28, col = '#cfc7b8') => {
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(0.8, w * sc);
    ctx.beginPath();
    ctx.moveTo(cx + x1 * sc, cy + y1 * sc);
    ctx.lineTo(cx + x2 * sc, cy + y2 * sc);
    ctx.stroke();
  };
  const lbl = (s, x, y, sz = 2.05, col = '#e8e1d5') => put(ctx, s, cx + x * sc, cy + y * sc, Math.max(6.2, sz * sc), { color: col, weight: 700 });
  const dbl = (x1, y1, x2, y2, nx, ny, d = 0.34, col = '#e59b24') => {
    ln(x1 + nx * d, y1 + ny * d, x2 + nx * d, y2 + ny * d, 0.24, col);
    ln(x1 - nx * d, y1 - ny * d, x2 - nx * d, y2 - ny * d, 0.24, col);
  };
  if (acid === 'hf' || acid === 'hcl' || acid === 'hbr') {
    const half = acid === 'hf' ? 2.1 : acid === 'hcl' ? 3.9 : 5.7;
    const atom = acid === 'hf' ? 'F' : acid === 'hcl' ? 'Cl' : 'Br';
    lbl('H', -half - 1.3, 0, 2.2);
    ln(-half, 0, half, 0, 0.34, acid === 'hbr' ? '#d98a4a' : '#cfc7b8');
    lbl(atom, half + 1.5, 0, 2.2, '#e59b24');
    return;
  }
  if (acid === 'ch4' || acid === 'nh3' || acid === 'h2o') {
    const atom = acid === 'ch4' ? 'C' : acid === 'nh3' ? 'N' : 'O';
    lbl('H', -4.2, 0, 2.2);
    ln(-2.9, 0, 2.0, 0, 0.3, '#cfc7b8');
    // Straight arrowhead pointing from H toward the more electronegative atom
    ln(0.5, -0.8, 1.9, 0, 0.26, '#e59b24');
    ln(0.5, 0.8, 1.9, 0, 0.26, '#e59b24');
    lbl(atom, 3.6, 0, 2.2, '#e59b24');
    return;
  }
  if (acid === 'hclo' || acid === 'hclo2' || acid === 'hclo3' || acid === 'hclo4') {
    const extra = acid === 'hclo' ? 0 : acid === 'hclo2' ? 1 : acid === 'hclo3' ? 2 : 3;
    lbl('H', -6.8, 0.2, 1.95);
    ln(-5.6, 0.2, -3.7, 0.2, 0.24);
    lbl('O', -2.5, 0.2, 1.95, '#d89b72');
    ln(-1.2, 0.2, 1.1, 0.2, 0.26);
    lbl('Cl', 2.5, 0.2, 1.95, '#b6cf82');
    if (extra >= 1) { dbl(2.5, -1.2, 2.5, -3.0, 1, 0, 0.26); lbl('O', 2.5, -4.1, 1.8, '#e59b24'); }
    if (extra >= 2) { dbl(2.5, 1.5, 2.5, 3.2, 1, 0, 0.26); lbl('O', 2.5, 4.2, 1.8, '#e59b24'); }
    if (extra >= 3) { dbl(4.0, 0.2, 5.8, 0.2, 0, 1, 0.26); lbl('O', 7.1, 0.2, 1.8, '#e59b24'); }
    return;
  }
  if (acid === 'ethanol') {
    lbl('C₂H₅', -5.4, 0.4, 1.75);
    ln(-2.3, 0.4, 0.2, 0.4, 0.26);
    lbl('O', 1.6, 0.4, 1.95, '#d89b72');
    ln(2.9, 0.4, 4.9, 0.4, 0.26);
    lbl('H', 6.1, 0.4, 1.95);
    return;
  }
  if (acid === 'acetic' || acid === 'formic') {
    const left = acid === 'acetic' ? 'CH₃' : 'H';
    lbl(left, -6.2, 0.8, 1.75);
    ln(-3.7, 0.8, -1.7, 0.8, 0.24);
    lbl('C', -0.4, 0.8, 1.95);
    dbl(-0.4, -0.5, -0.4, -2.5, 1, 0, 0.25);
    lbl('O', -0.4, -3.6, 1.85, '#e59b24');
    ln(0.9, 0.8, 2.7, 0.8, 0.24);
    lbl('O', 4.0, 0.8, 1.95, '#d89b72');
    ln(5.2, 0.8, 6.7, 0.8, 0.24);
    lbl('H', 7.8, 0.8, 1.9);
  }
}

/** An acid card laid in a race's base place turns over: it shows the base the acid leaves once its proton is gone. */
const inBasePlace = p => p.props.face !== 'base' && /^slot:.+\.b$/.test(p.zone || '');

function paintCard(ctx, p, state, o) {
  const box = slab(ctx, o, CARD, '#24201a');
  const sc = o.sc;
  const turned = inBasePlace(p);
  const rows = turned ? [`from ${nameAcid(p)}`] : (p.props.rows || []);
  const hasStruct = !turned && p.props.struct !== false && p.props.face !== 'base' && Boolean(p.props.acid);
  const big = ionText(turned ? baseShort(p) : p.label);
  if (hasStruct) {
    put(ctx, big, o.x, box.y0 + 3.4 * sc, Math.max(9.5, Math.min(3.5 * sc, (box.w - 1.2 * sc) / (Math.max(2, big.length) * 0.56))), { weight: 700, color: '#f4efe6', maxW: box.w - 1 * sc });
    paintStructure(ctx, p.props.acid, o.x, box.y0 + (rows.length ? 10.2 : 11.4) * sc, sc);
    rows.slice(0, 1).forEach(r => put(ctx, ionText(r), o.x, box.y0 + 16.4 * sc, Math.max(7.8, 2.1 * sc), { color: '#e5dfd3', weight: 600, maxW: box.w - 1 * sc }));
  } else {
    put(ctx, big, o.x, box.y0 + (rows.length ? 4.4 : 8.5) * sc, Math.max(10, Math.min(3.7 * sc, (box.w - 1.2 * sc) / (Math.max(2, big.length) * 0.56))), { weight: 700, color: '#f4efe6', maxW: box.w - 1 * sc });
    rows.slice(0, 2).forEach((r, i) => put(ctx, ionText(r), o.x, box.y0 + (9.0 + i * 3.4) * sc, Math.max(8.2, 2.25 * sc), { color: '#e5dfd3', weight: 600, maxW: box.w - 1 * sc }));
  }
  drawConjBase(ctx, p, box, sc, o.x, Boolean(o.flat));
}

registerPiece('phacid', {
  kind: { r: 9, rect: CARD, nojoin: true },
  paint: paintCard,
  piece3d: (p, state, c) => buildAcidCard(p, c),
  faceKey: p => `phacid|${inBasePlace(p) ? 'base|' : ''}${p.label}|${(p.props.rows || []).join('/')}|${p.props.conj !== false ? p.props.acid : 'plain'}|${p.props.struct !== false ? p.props.acid : 'no'}|${p.props.anon ? 1 : 0}`,
  printed: p => ionText(p.label)
});

/* ------------------------------------------------------------------ the race */

const keyOf = (fid, a, b) => `race:${fid}:${a.id}|${b.id}`;

/** What the race holds: the two cards, the result for this very pair if it has been run, and the list of races run (latest last). */
export function raceRead(state, fid) {
  const f = state.fixtures[fid];
  const a = seatedIn(state, f.props.slotA); const b = seatedIn(state, f.props.slotB);
  const rows = (state.recorder?.rows || []).filter(r => String(r.label).startsWith(`race:${fid}:`));
  const log = [];
  for (const r of rows) {
    const [ia, ib] = r.label.slice(`race:${fid}:`.length).split('|');
    const i = log.findIndex(l => l.a === ia && l.b === ib);
    if (i >= 0) log.splice(i, 1);
    log.push({ a: ia, b: ib, n: r.y });
  }
  const now = a && b ? log.find(l => l.a === a.id && l.b === b.id) : null;
  return { a, b, crossed: now ? now.n : null, log };
}

const ease = u => u * u * (3 - 2 * u);
const STAGGER = 1.6; const FLIGHT = 0.55;

function paintRace(ctx, f, state, bx) {
  const F = frameOf(bx);
  const r = raceRead(state, f.id);
  // A race is timed from the first frame its result is shown: the protons cross one after another, and the counts follow the ones that have landed.
  const clock = bx.clock || 0;
  const key = r.a && r.b && r.crossed != null ? `${r.a.id}|${r.b.id}|${r.crossed}` : null;
  const sc = scratch(f, bx.sk);
  if (sc.key !== key) { sc.key = key; sc.t0 = clock; }
  const total = r.crossed ?? 0;
  const el = key ? clock - sc.t0 : 0;
  const landedAt = k => (k / Math.max(1, total)) * STAGGER + FLIGHT;
  let landed = 0; for (let k = 0; k < total; k++) if (el >= landedAt(k)) landed++;
  const sz = (k, m = 6) => F.size(k, m);
  put(ctx, 'Acid', F.x(COL.a), F.y(4.4), sz(2.6, 7), { color: TEXT, weight: 700 });
  put(ctx, 'Base', F.x(COL.b), F.y(4.4), sz(2.6, 7), { color: TEXT, weight: 700, maxW: F.len(46) });
  const ready = r.a && r.b;
  const n = key ? landed : 0;
  const seeds = [3, 11];
  [[COL.a, SITES - n, 'On the acid'], [COL.b, n, 'On the base']].forEach(([cx, held, cap], k) => {
    const x = cx - WIN.s / 2;
    ctx.fillStyle = '#1c1a16'; ctx.fillRect(F.x(x), F.y(WIN.y), F.len(WIN.s), F.len(WIN.s));
    ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(x)) + 0.5, Math.round(F.y(WIN.y)) + 0.5, Math.round(F.len(WIN.s)), Math.round(F.len(WIN.s)));
    const cells = cellGrid(SITES, 10, x + 0.6, WIN.y + 0.6, WIN.s - 1.2, WIN.s - 1.2);
    const without = ionizedCells(SITES, SITES - held, seeds[k]);
    cells.forEach((c, i) => { const wb = wobble(i + k * 100, clock); ball(ctx, F.x(c.x + wb.wx * c.cw * 0.5), F.y(c.y + wb.wy * c.ch * 0.5), Math.max(1.4, F.len(Math.min(c.cw, c.ch) * 0.42)), without.has(i) ? BASE_INK : ACID_INK, without.has(i) ? 'A⁻' : 'HA'); });
    put(ctx, ready || k === 0 ? `${cap}: ${held}` : `${cap}: 0`, F.x(cx), F.y(WIN.y + WIN.s + 3.4), sz(2.8, 7.5), { color: ready && r.crossed != null ? AMBER : DUST, weight: 700, maxW: F.len(WIN.s + 14) });
  });
  // Protons in flight: from a cell of the acid's window to a cell of the base's, in an arc.
  if (key) {
    const wa = cellGrid(SITES, 10, COL.a - WIN.s / 2 + 0.6, WIN.y + 0.6, WIN.s - 1.2, WIN.s - 1.2); const wb2 = cellGrid(SITES, 10, COL.b - WIN.s / 2 + 0.6, WIN.y + 0.6, WIN.s - 1.2, WIN.s - 1.2);
    for (let k = 0; k < total; k++) {
      const u = (el - (landedAt(k) - FLIGHT)) / FLIGHT;
      if (u <= 0 || u >= 1) continue;
      const A = wa[(k * 7) % wa.length]; const B = wb2[k % wb2.length]; const e = ease(u);
      ball(ctx, F.x(A.x + (B.x - A.x) * e), F.y(A.y + (B.y - A.y) * e - Math.sin(e * Math.PI) * 5), Math.max(1.3, F.len(0.7)), '#f4f0e6', 'H⁺');
    }
  }
  // The list of races run, and what the colours mean.
  put(ctx, 'Races run', F.x(98), F.y(6.8), sz(2.8, 7.5), { align: 'left', color: TEXT, weight: 700 });
  put(ctx, 'Protons on the base, of 100', F.x(98), F.y(11.4), sz(2.3, 6.8), { align: 'left', color: DUST, maxW: F.len(66) });
  const names = id => { const c = state.pieces[id]; return c ? c : null; };
  r.log.slice(-6).forEach((l, i) => {
    const ca = names(l.a); const cb = names(l.b);
    if (!ca || !cb) return;
    put(ctx, `${ionText(nameAcid(ca))} + ${ionText(baseShort(cb))}`, F.x(98), F.y(17 + i * 4.8), sz(2.7, 7.8), { align: 'left', color: TEXT, maxW: F.len(50) });
    put(ctx, String(l.n), F.x(163), F.y(17 + i * 4.8), sz(2.9, 8.2), { align: 'right', color: AMBER, weight: 700 });
  });
}

function run(state, fid) {
  const r = raceRead(state, fid);
  if (!r.a || !r.b) return { noop: 'Put a card in each place first.' };
  const n = raceCount(r.a.props.acid, r.b.props.acid, SITES);
  const label = keyOf(fid, r.a, r.b);
  return { x: (state.recorder?.rows || []).length + 1, y: n, label };
}

registerFixture('phrace', { bodies3d: true, paint: paintRace, run, live: () => true });

/** The proton race: returns `{ fixture, slots, size }`; add the slots to the stage's `zones.slots`. */
export function raceParts(id, at, { title = 'Proton race' } = {}) {
  const x0 = at.x - W / 2; const y0 = at.y - H / 2;
  const slotA = `${id}.a`; const slotB = `${id}.b`;
  const slot = (sid, cx) => ({ id: sid, label: ' ', at: { x: x0 + cx, y: y0 + 19.5 }, size: { w: 25, h: 19 } });
  return {
    fixture: {
      id, kind: 'phrace', label: title, runLabel: 'Race', at: { ...at }, size: { w: W, h: H }, dials: {},
      // Race stands between the two places, where the hands already are.
      props: { backdrop: true, slotA, slotB, runRect: { x0: 39.5, x1: 54.5, y0: 15.5, y1: 23.5 } }
    },
    slots: [slot(slotA, COL.a), slot(slotB, COL.b)],
    size: { w: W, h: H }
  };
}
