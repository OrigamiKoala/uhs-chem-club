/**
 * kits/pot-titrate.js — Titration glassware on the pot kit: a 3D vertical burette on a retort stand hanging directly above an
 * Erlenmeyer flask, with a hold-to-dispense stopcock button right on the burette (fixed 0.5 mL step), an optional indicator dropper
 * slot, and an optional microscopic particle/dye window.
 *
 * Every reading comes from `engine/reactdata-titrate.js` / `reactdata.js` `titrate`; a painter decides nothing.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { addTourText } from '../tour.js';
import { isHoldingRun } from '../gestures.js';
import { registerFixture, registerPiece } from './pot-registry.js';
import { vesselDress } from './vessel-dress.js';
import { buildLabContainer3d } from './pot-props3d.js';
import { frameOf, say, slab } from './pot-draw.js';
import { seatedIn } from './pot-read.js';
import { titrate } from '../../engine/reactdata.js';
import { flaskAt, permanganateAt, equivalenceMl, BURETTE_ML } from '../../engine/reactdata-titrate.js';
import { paintFlaskWindow, windowCounts } from './ph-flask-window.js';
import { INDICATOR_DYE } from './ph-atoms.js';
import { buretteRig, paintBuretteFlat, TAP_RECT } from './burette-rig.js';
import { bodiesDress } from './ph-3d.js';
import { memo } from './ph-lens.js';

const AMBER = PLATE_COLORS.amber;
const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;

/** Fixed volume dispensed per tap / tick while holding the stopcock button. */
export const BURETTE_STEP_ML = 0.5;

const round = (x, d = 4) => Math.round(x * 10 ** d) / 10 ** d;

/* ------------------------------------------------------------------
   COLOURS
   ------------------------------------------------------------------ */

/** The ink a colour word is drawn in (the planner says the word; this is only how it looks). */
export const COLOUR_INK = Object.freeze({
  colourless: '#9fb4c0', pink: '#e54894', red: '#c0392b', orange: '#d9822b', yellow: '#d8c43a', pale: '#b8c4a8', purple: '#8a3fb0'
});

/** The colours each indicator can show, for the card's swatches (the colour words are `indicatorColour`'s). */
export const INDICATORS = Object.freeze({
  phenolphthalein: { name: 'Phenolphthalein', subtitle: 'Acid: clear · Base: pink', colours: ['colourless', 'pink'] },
  'methyl orange': { name: 'Methyl orange', subtitle: 'Acid: red · Base: yellow', colours: ['red', 'orange', 'yellow'] }
});

/* ------------------------------------------------------------------
   THE INDICATOR CARD
   ------------------------------------------------------------------ */

export const INDICATOR_RECT = Object.freeze({ hw: 11, hh: 6 });

/** An indicator card: `indicator` is a key of `INDICATORS`. */
export const indicatorCard = (id, indicator, at, extra = {}) => ({
  id, kind: 'indicator', label: INDICATORS[indicator].name, at, props: { indicator }, ...extra
});

function paintIndicator(ctx, p, state, o) {
  const box = slab(ctx, o, INDICATOR_RECT, '#1d1a16');
  const sc = o.sc;
  const def = INDICATORS[p.props.indicator];
  say(ctx, def.name, o.x, box.y0 + 3.3 * sc, Math.max(6.2, 2.0 * sc), { align: 'center', weight: 700, maxW: box.w - 2 * sc });
  const n = def.colours.length;
  const sw = (box.w - 3 * sc) / n;
  def.colours.forEach((c, i) => {
    const x = box.x0 + 1.5 * sc + i * sw;
    const y = box.y0 + 6.2 * sc;
    ctx.fillStyle = c === 'colourless' ? '#16140f' : COLOUR_INK[c];
    ctx.fillRect(x, y, sw - 1, 3.4 * sc);
    ctx.strokeStyle = DUST; ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(sw - 1), Math.round(3.4 * sc));
  });
}

registerPiece('indicator', {
  kind: { r: 8, rect: INDICATOR_RECT, nojoin: true },
  paint: paintIndicator,
  piece3d: (p, state, c) => {
    const def = INDICATORS[p.props.indicator];
    const col = def?.colours?.find(k => k !== 'colourless');
    return buildLabContainer3d(c, {
      shape: 'dropper',
      fillKind: 'liquid',
      fillColor: col ? COLOUR_INK[col] : '#8a98a8',
      fillAlpha: 0.65,
      fillLevel: 0.52,
      title: p.label,
      subtitle: def?.subtitle || ''
    });
  },
  faceKey: p => `indicator|${p.props.indicator}`,
  printed: p => String(p.label)
});

/* ------------------------------------------------------------------
   THE TITRATOR
   ------------------------------------------------------------------ */

const SLOT = { w: 18, h: 13 };


/**
 * The burette-and-flask setup. Fixed 0.5 mL per tick; hold the stopcock button on the burette to dispense continuously and lift to stop.
 * `sys` is `{ acid: {M, mL, nH}, base: {M, nOH} }` (see `reactdata-titrate.js`); `perm` is `{ fe: {M, mL}, mn: {M} }`.
 * `window` draws the flask's particles, the acid in `places` equal parts, with `dyes` indicator molecules; `indicator` false leaves the
 * indicator slot off.
 */
export function titratorFixture(id, at, o = {}) {
  const {
    sys = null, perm = null, step = BURETTE_STEP_ML, window: win = false, places = 5, dyes = 0, indicator = true,
    named = true, title = 'Titration setup', runLabel = 'Hold', baseName = '$\\ce{NaOH}$', acidName = 'acid',
    pour = true, winW = 78, h = 58
  } = o;
  const w = win ? 49 + winW + 3 : 54;
  const dy = Math.round((h - 58) / 2);
  const x0 = at.x - w / 2;
  const y0 = at.y - h / 2;
  const slots = [];
  let mouth = null;
  if (indicator) {
    mouth = `${id}.mouth`;
    slots.push({ id: mouth, label: ' ', at: { x: x0 + 36.5, y: y0 + 39.5 + dy }, size: { ...SLOT } });
  }
  return {
    fixture: {
      id, kind: 'titrator', label: title, at: { ...at }, size: { w, h }, dials: {},
      ...(pour ? { runLabel } : { noRun: true }),
      props: {
        backdrop: true, hideLabel: true, named, ctop: 3, c0: 4,
        mode: perm ? 'perm' : 'acid', sys, perm, step,
        window: win, winW, dy, places, dyes, mouth, baseName, acidName,
        runRect: { x0: TAP_RECT.x0, x1: TAP_RECT.x1, y0: TAP_RECT.y0 + dy, y1: TAP_RECT.y1 + dy }, runOn3d: true, holdRun: 120
      }
    },
    slots, mouth, size: { w, h }
  };
}

/** What the titrator reads: the total let out so far, the fixed step, the indicator in the flask, and the flask's state. */
export function titratorRead(state, fid) {
  const f = state.fixtures[fid];
  const p = f.props;
  const rows = state.recorder.rows.filter(r => r.label.startsWith(`${fid}|`));
  const vMl = rows.length ? rows[rows.length - 1].x : 0;
  const press = p.step || BURETTE_STEP_ML;
  const card = p.mouth ? seatedIn(state, p.mouth) : null;
  const indicator = card?.props?.indicator || null;
  const flask = p.mode === 'perm' ? permanganateAt(p.perm.fe, p.perm.mn, vMl) : flaskAt(p.sys, vMl, indicator);
  return { f, rows, presses: rows.length, vMl, press, indicator, flask, colour: flask.colour };
}

/** One dispense tick: lets 0.5 mL out of the burette into the flask. */
function runTitrator(state, fid) {
  const r = titratorRead(state, fid);
  const v = round(r.vMl + r.press, 4);
  if (v > BURETTE_ML + 1e-9) return { noop: `The burette holds ${BURETTE_ML.toFixed(1)} mL and is empty.` };
  return { x: v, y: round(r.flask.acidLeft ?? r.flask.feLeft ?? 0, 9), label: `${fid}|${r.presses + 1}` };
}

/* ------------------------------------------------------------------
   THE WINDOW
   ------------------------------------------------------------------ */

const WINDOW = Object.freeze({ x: 49, y: 3, w: 78, h: 52 });

/** The window's counts at the flask's present volume: places used up, OH⁻ left over, and indicator molecules without their H⁺. */
export function titratorWindow(state, f) {
  const p = f.props;
  const r = titratorRead(state, f.id);
  const c = windowCounts({ places: p.places, eqMl: equivalenceMl(p.sys) }, r.vMl);
  const dye = p.dyes && r.indicator ? INDICATOR_DYE[r.indicator] : null;
  const share = dye ? 1 / (1 + 10 ** (dye.pKa - titrate(p.sys.acid, p.sys.base, r.vMl).pH)) : 0;
  return { ...c, dye, lost: dye ? Math.round(p.dyes * share) : 0 };
}

function paintWindow(ctx, f, state, b) {
  const p = f.props;
  if (!p.window) return;
  const now = titratorWindow(state, f);
  const m = memo(f, b);
  // Another indicator in the flask is another set of molecules, not a change in these ones.
  if (m.dye !== now.dye) { m.dye = now.dye; delete m.lost; }
  const stand = p.sys.acid.nH === 2 ? Array(p.places / 2).fill('SO4-2') : Array(p.places).fill('Cl-');
  const box = { x: 49, y: 3, w: p.winW || WINDOW.w, h: f.size.h - 6 };
  paintFlaskWindow(ctx, frameOf(b), box, { acid: 'H3O+', places: p.places, stand, dyes: p.dyes }, now, m, b.clock || 0);
}

function paintTitrator(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const dy = p.dy || 0;
  const r = titratorRead(state, f.id);
  const fx = 14;
  const ink = COLOUR_INK[r.colour] || COLOUR_INK.colourless;

  if (!b.bodies) {
    paintBuretteFlat(ctx, { ...F, y: v => F.y(v + dy) }, { x: fx, mL: r.vMl, cap: BURETTE_ML, ink, clear: r.colour === 'colourless', holding: isHoldingRun(f.id), clock: b.clock || 0, bare: Boolean(f.noRun) });
  }

  // Clear, minimal labels: what is in the burette, volume added, and what is in the flask.
  const lx = 24.5;
  const maxW = F.len(22.5);
  const strength = p.mode === 'perm' ? p.perm.mn.M : p.sys.base.M;
  say(ctx, `${strength.toFixed(3)} M ${p.baseName}`, F.x(lx), F.y(9.4 + dy), F.size(2.7, 6.5), { color: DUST, weight: 700, maxW });
  if (!f.noRun) say(ctx, `${r.vMl.toFixed(1)} mL added`, F.x(lx), F.y(15 + dy), F.size(3, 7.5), { color: AMBER, weight: 700, maxW });

  if (p.mouth) say(ctx, 'Indicator', F.x(36.5), F.y(30.2 + dy), F.size(2.5, 6.2), { align: 'center', color: DUST, weight: 700, maxW });
  const flaskMl = p.mode === 'perm' ? p.perm.fe.mL : p.sys.acid.mL;
  say(ctx, `${flaskMl.toFixed(1)} mL ${p.acidName}`, F.x(2.2), F.y(51.8 + dy), F.size(2.7, 6.2), { color: DUST, weight: 700, maxW: F.len(46) });

  // At 3D On the plate leaves the window's atoms to the solid spheres (`bodiesDress`).
  if (b.bodies) { ctx.__skip = true; try { paintWindow(ctx, f, state, b); } finally { ctx.__skip = false; } } else paintWindow(ctx, f, state, b);
}

/**
 * The 3D Erlenmeyer flask under the burette tip.
 */
function titratorVessels(f, state) {
  const p = f.props;
  const dy = p.dy || 0;
  const r = titratorRead(state, f.id);
  const tint = r.colour === 'colourless' ? '#8aa0b0' : COLOUR_INK[r.colour] || COLOUR_INK.colourless;
  return [{
    key: 'flask', shape: 'flask', x: 14, y: 39 + dy, w: 13.5, d: 13.5, h: 12,
    liquid: { level: 0.42, tint, deep: r.colour !== 'colourless' }, solvent: false,
    contents: [], sig: 'flask'
  }];
}

/** The 3D apparatus: the flask (`vesselDress`), the burette over it (`burette-rig.js`), and the window's atoms as solid spheres. */
const makeFlaskDress = vesselDress(titratorVessels);
function dressTitrator(f, state, c) {
  const group = makeFlaskDress(f, state, c);
  let now = state;
  const dy = f.props.dy || 0;
  const rig = f.noRun ? null : buretteRig(c, {
    fid: f.id, x: 14, y: 39 + dy, flaskH: 12, cap: BURETTE_ML, label: f.runLabel || 'Hold',
    hot: { x: (TAP_RECT.x0 + TAP_RECT.x1) / 2, y: (TAP_RECT.y0 + TAP_RECT.y1) / 2 + dy },
    read: () => { const r = titratorRead(now, f.id); return { mL: r.vMl, presses: r.presses }; }
  });
  if (rig) group.add(rig.group);
  const bodies = f.props.window ? bodiesDress(f, state, c, paintWindow) : null;
  if (bodies) group.add(bodies);
  const { sync, tick } = group.userData;
  group.userData.sync = (fx, st) => { now = st; sync?.(fx, st); bodies?.userData.sync(fx, st); rig?.sync(); };
  group.userData.tick = (dt, still) => { tick?.(dt, still); bodies?.userData.tick(dt, still); rig?.tick(dt, still); };
  return group;
}

registerFixture('titrator', { paint: paintTitrator, run: runTitrator, dress3d: dressTitrator });

/* ------------------------------------------------------------------
   TOUR WORDS
   ------------------------------------------------------------------ */

const TITRATOR_TEXT = f => (f.props.mouth
  ? 'Put an indicator in the flask. Hold the burette button to pour base.'
  : 'Hold the burette button to pour base; let go to stop.');

addTourText({
  'pot:titrator': { title: 'Burette and flask', dials: false, text: TITRATOR_TEXT }
}, {
  indicator: null
});
