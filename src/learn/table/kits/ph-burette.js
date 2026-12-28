/**
 * kits/ph-burette.js — the burette over one or two flasks, registered on the ph kit (`ph-registry.js`). Verdigris's titration curves
 * (`q6-titrate`) and the Leach's dosing run (`boss-leach`).
 *
 *   BURETTE  a graduated tube over each flask (the same glass as `q9-titrate`, `burette-rig.js`). Holding the button on it pours one
 *            `step` after another into every flask together; the volume poured is kept in a hidden dial, in tenths of a mL. Beside each
 *            flask stand its name, what it holds and, with `meter`, its pH. A rack stands one tube of the flask's liquid for each
 *            indicator, in that indicator's colour.
 *   Every step also writes one reading per flask on the paper strip (`label` "<fixture>|<flask>", x the mL poured, y the pH), which
 *   is what the curve plotter (`ph-curve.js`) draws, so a curve holds only the volumes that were poured.
 *
 * A THIN WRAPPER over `engine/phdata.js` (`titrationML`, `indicatorShare`): a painter decides nothing.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './ph-registry.js';
import { frameOf } from './matter-draw.js';
import { put } from './ph-flask.js';
import { vesselDress } from './vessel-dress.js';
import { buretteRig, paintBuretteFlat, TAP_RECT } from './burette-rig.js';
import { isHoldingRun } from '../gestures.js';
import { titrationML, indicatorShare, INDICATORS, fmt } from '../../engine/phdata.js';
import './ph-burette-tour.js';

const DUST = PLATE_COLORS.dust;
const STEEL = PLATE_COLORS.steel;
const AMBER = PLATE_COLORS.amber;
const TEXT = '#f0eae0';

/** Tenths of a mL let out at a time while the button is held. */
export const POUR_STEP = 5;
const COL = 50;
const FLASK = { x: 14, y: 39, w: 13.5, h: 12 };
const TUBE_PITCH = 19;
const PLAIN = '#8aa0b0';

/** The two colours of each indicator: [its acid form, its base form]. */
export const INDICATOR_INK = Object.freeze({
  methylOrange: ['#b8382c', '#d3b02e'],
  methylRed: ['#b8382c', '#d7c040'],
  bromothymol: ['#d7c040', '#4a78b8'],
  phenolphthalein: ['#5b5a55', '#c4457c']
});

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** The colour of an indicator at a pH: its two forms mixed by the share in the second form. */
export function indicatorColour(id, pH) {
  const s = indicatorShare(INDICATORS[id], pH);
  const [a, b] = INDICATOR_INK[id].map(hex);
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * s)).join(',')})`;
}

/** What the burette reads: the volume poured and each flask's pH from the planner. */
export function buretteRead(state, fid) {
  const f = state.fixtures[fid];
  const tenths = Math.round(f.dials.v.value);
  const mL = tenths / 10;
  const samples = f.props.samples.map(s => ({ ...s, pH: titrationML(s, mL) }));
  return { f, tenths, mL, cap: f.props.cap, samples };
}

/** The mL text of a volume, one decimal. */
export const mlText = v => `${(Math.round(v * 10) / 10).toFixed(1)}`;

/** Where the rack's tubes stand (centres, in the fixture's units). */
const rackAt = (p, fw = 0) => {
  const list = p.rack || [];
  if (!list.length) return [];
  if (p.rackBelow) {
    const span = list.length * TUBE_PITCH;
    const x0 = Math.max(2, (fw - span) / 2) + TUBE_PITCH / 2;
    return list.map((id, j) => ({ id, x: x0 + j * TUBE_PITCH, y: 66 }));
  }
  return list.map((id, j) => ({ id, x: p.samples.length * COL + 8 + j * TUBE_PITCH, y: 32 }));
};
const flaskInk = s => (s.tint ? indicatorColour(s.tint, s.pH) : PLAIN);

function paintBurette(ctx, f, state, b) {
  const F = frameOf(b);
  const r = buretteRead(state, f.id);
  const p = f.props;
  const dy = p.dy || 0;
  r.samples.forEach((s, k) => {
    const x0 = k * COL;
    if (!b.bodies) paintBuretteFlat(ctx, { ...F, x: v => F.x(v + x0), y: v => F.y(v + dy) }, { x: FLASK.x, mL: r.mL, cap: r.cap, ink: flaskInk(s), clear: !s.tint, holding: isHoldingRun(f.id), clock: b.clock || 0, bare: Boolean(f.noRun) });
    const lx = x0 + 24.5; const maxW = F.len(COL - 25);
    const line = (text, y, size, color) => put(ctx, text, F.x(lx), F.y(y + dy), F.size(size, 6.8), { align: 'left', color, weight: 700, maxW });
    if (!f.noRun) { line(p.titrant, 9.4, 2.7, DUST); line(`${mlText(r.mL)} mL added`, 15, 3, AMBER); }
    if (s.meter) line(`pH ${fmt(s.pH, 2)}`, 38, 4.2, AMBER);
    put(ctx, s.title, F.x(x0 + 2.2), F.y(50.2 + dy), F.size(2.7, 6.8), { align: 'left', color: TEXT, weight: 700, maxW: F.len(COL - 4) });
    if (s.sub) put(ctx, s.sub, F.x(x0 + 2.2), F.y(53.8 + dy), F.size(2.5, 6.4), { align: 'left', color: DUST, maxW: F.len(COL - 4) });
  });
  rackAt(p, f.size.w).forEach(({ id, x, y }) => {
    const ink = indicatorColour(id, r.samples[0].pH);
    const ty = p.rackBelow ? y : y + dy;
    if (!b.bodies) {
      ctx.fillStyle = ink; ctx.fillRect(F.x(x - 3), F.y(ty - 8), F.len(6), F.len(15));
      ctx.strokeStyle = STEEL; ctx.strokeRect(F.x(x - 3), F.y(ty - 11), F.len(6), F.len(18));
    }
    const [first, second] = INDICATORS[id].name.split(' ');
    const ly = p.rackBelow ? ty + 10.5 : 43.5 + dy;
    const maxW = F.len(TUBE_PITCH - 3.5);
    put(ctx, first[0].toUpperCase() + first.slice(1), F.x(x), F.y(ly), F.size(2.4, 6.4), { color: TEXT, weight: 700, maxW });
    if (second) put(ctx, second, F.x(x), F.y(ly + 3.4), F.size(2.4, 6.4), { color: TEXT, weight: 700, maxW });
  });
}

/* ------------------------------------------------------------------ 3D On: the glass */

function vessels(f, state) {
  const r = buretteRead(state, f.id);
  const dy = f.props.dy || 0;
  const glass = (key, shape, x, y, w, h, ink, deep) => ({
    key, shape, x, y, w, d: w, h, liquid: { level: shape === 'tube' ? 0.7 : 0.42, tint: ink, deep }, solvent: false, contents: [], sig: key
  });
  return [
    ...r.samples.map((s, k) => glass(`flask${k}`, 'flask', k * COL + FLASK.x, FLASK.y + dy, FLASK.w, FLASK.h, flaskInk(s), Boolean(s.tint))),
    ...rackAt(f.props, f.size.w).map(({ id, x, y }) => glass(id, 'tube', x, f.props.rackBelow ? y : y + dy, 7, 13, indicatorColour(id, r.samples[0].pH), true))
  ];
}
const dressGlass = vesselDress(vessels);

function dressBurette(f, state, c) {
  const group = dressGlass(f, state, c);
  if (f.noRun) return group;
  let now = state;
  const dy = f.props.dy || 0;
  // Every burette's button is the fixture's one Run key: they pour together.
  const hot = { x: (TAP_RECT.x0 + TAP_RECT.x1) / 2, y: (TAP_RECT.y0 + TAP_RECT.y1) / 2 + dy };
  const rigs = f.props.samples.map((s, k) => buretteRig(c, {
    fid: f.id, x: k * COL + FLASK.x, y: FLASK.y + dy, flaskH: FLASK.h, hot, cap: f.props.cap, label: f.runLabel,
    read: () => { const r = buretteRead(now, f.id); return { mL: r.mL, presses: r.tenths }; }
  }));
  for (const r of rigs) group.add(r.group);
  const { sync, tick } = group.userData;
  group.userData.sync = (fx, st) => { now = st; sync?.(fx, st); for (const r of rigs) r.sync(); };
  group.userData.tick = (dt, still) => { tick?.(dt, still); for (const r of rigs) r.tick(dt, still); };
  return group;
}

function run(state, fid) {
  const r = buretteRead(state, fid);
  const next = r.tenths + r.f.props.step;
  if (next > r.cap * 10) return { noop: `The burette holds only ${r.cap} mL.` };
  const mL = next / 10;
  const rows = r.f.props.samples.map((s, k) => ({ x: mL, y: Math.round(titrationML(s, mL) * 100) / 100, label: `${fid}|${k}` }));
  return { x: rows[0].x, y: rows[0].y, label: fid, rows, dials: { [fid]: { v: next } } };
}

registerFixture('phburette', {
  demo: (f, t) => (f.noRun ? null : { dials: { v: Math.min(f.props.cap * 10, (Math.floor(t / 0.3) % 14) * 10) } }),
  paint: paintBurette, run, dress3d: dressBurette, live: () => true
});

/**
 * The burette over its flasks. `samples`: [{ title, sub, analyte, c0, V0, ct, meter?, tint? }] (`analyte` as `titrationPH`, volumes in mL,
 * strengths in M); `titrant` what the tube holds, as printed; `rack`: indicator ids to stand as tubes; `cap`: mL the burette holds; `step`
 * tenths of a mL at a time; `pour: false` shows the flasks alone, with nothing over them.
 */
export function buretteFixture(id, at, { samples, titrant = '$0.100\\text{ M}$ $\\ce{NaOH}$', cap = 50, rack = null, rackBelow = false, h: height = null, title = 'Burette', step = POUR_STEP, pour = true } = {}) {
  const w = rack && rackBelow
    ? Math.max(samples.length * COL, rack.length * TUBE_PITCH + 2)
    : samples.length * COL + (rack ? rack.length * TUBE_PITCH + 1 : 0);
  const h = height ?? (rack && rackBelow ? 86 : 58);
  const dy = rack && rackBelow ? 0 : Math.round((h - 58) / 2);
  return {
    id, kind: 'phburette', label: title, at: { ...at }, size: { w, h }, ...(pour ? { runLabel: 'Hold' } : { noRun: true }),
    dials: { v: { min: 0, max: cap * 10, step: 1, value: 0, label: 'Dispensed' } },
    props: {
      hidden: ['v'], backdrop: true, hideLabel: true, samples: samples.map(s => ({ ...s })), titrant, cap, rack: rack ? [...rack] : null, rackBelow: Boolean(rack && rackBelow), dy, step,
      runRect: { x0: TAP_RECT.x0, x1: TAP_RECT.x1, y0: TAP_RECT.y0 + dy, y1: TAP_RECT.y1 + dy }, runOn3d: true, holdRun: step > POUR_STEP ? 320 : 120
    }
  };
}
