/**
 * kits/lode-light.js — Lodestone's light and d-orbital instruments (unit12, q5-colour, q6-spin, the Coil).
 *
 *   spec    white light from a lamp through the vial in its holder, then a prism: a strip of the six colours with the ones the solution
 *           took out drawn dark. Options: tap a colour on the strip to answer; "Add Ammonia" (the vial's complex changes); a small
 *           ladder whose gap is the energy of the light taken out; a cursor that reads the wavelength at the middle of the dark band;
 *           a cover (sealed: only the vial's own colour is seen).
 *   wheel   the six-colour wheel: each colour opposite its complementary colour; tap a colour to answer.
 *   cfield  the five d orbitals of a metal ion, each drawn in the plane it lies in, with the ligands' lone pairs on the axes closing in
 *           as the "Ligands" dial turns; an unlabelled ladder beside them shows two levels rise and three fall. Tap an orbital to mark it.
 *   dsplit  the d orbitals split by six ligands: three lower, two upper, the gap between them drawn to an energy scale. Options: tap
 *           orbitals to place electrons and "Test Energy" (with a pairing cost drawn as a bar); a "d electrons" dial and a "Gap" dial with
 *           "Fill Lowest"; a ruler of photon energies, one bar per colour, to tap the colour whose photons match the gap; a vial slot that
 *           loads a complex's d electrons, with "Shine Light" showing whether an electron can be lifted.
 *   vial    a sample tube of one complex, coloured as its solution, that keeps what an instrument read from it (its pull, its band).
 *
 * Every number is `lodedata.js`'s (COMPLEXES, BANDS, photonKJ, splitLevels, GAPS, PAIR_KJ, fillSplit, testEnergy).
 */

import { registerFixture, registerPiece } from './lode-registry.js';
import { lensBox, lensScene, paintLens, lensDress } from './lode-lens.js';
import { liveDress } from './lode-3d.js';
import * as THREE from 'three';
import { C, frameOf, say, title, orbital, glide, since, paintPick, pairPush, getArrowDrag, paintDraggedArrow } from './lode-draw.js';
import { COMPLEXES, BANDS, COMPLEMENT, photonKJ, splitLevels, GAPS, PAIR_KJ, fillSplit, testEnergy, unpaired, total, fillLevel, ceOf } from '../../engine/lodedata.js';

/** How brightly a colour-coded model part glows in its own colour, so the canyon's warm light cannot turn its hue (blue to olive). */
export const LODE_GLOW = 0.32;

const seated = (state, slot) => (slot ? Object.values(state.pieces).find(p => !p.hidden && p.zone === `slot:${slot}`) || null : null);
const bandE = b => ({ lo: photonKJ(b.hi), hi: photonKJ(b.lo) });

/* ================================================================== vial */

export const VIAL_RECT = Object.freeze({ hw: 4.6, hh: 7.2 });
export const vial = (id, cx, at, props = {}) => ({ id, kind: 'vial', label: props.name || ceOf(COMPLEXES[cx].formula), at: { ...at }, props: { cx, ...props } });

registerPiece('vial', {
  kind: { r: 6.4, rect: VIAL_RECT },
  paint(ctx, p, state, o) {
    const { x, y, sc, lit } = o;
    const c = COMPLEXES[p.props.cx];
    const w = VIAL_RECT.hw * 2 * sc * 0.62; const h = VIAL_RECT.hh * 2 * sc * 0.72;
    const tint = p.props.sealedTint ? '#7a7466' : c.tint;
    ctx.fillStyle = tint; ctx.globalAlpha = 0.9; ctx.fillRect(x - w / 2, y - h * 0.15, w, h * 0.62); ctx.globalAlpha = 1;
    ctx.strokeStyle = lit ? C.amber : '#cfd8de'; ctx.lineWidth = lit ? 2.5 : 1.5;
    ctx.beginPath(); ctx.moveTo(x - w / 2, y - h * 0.5); ctx.lineTo(x - w / 2, y + h * 0.42); ctx.quadraticCurveTo(x, y + h * 0.62, x + w / 2, y + h * 0.42); ctx.lineTo(x + w / 2, y - h * 0.5); ctx.stroke();
    ctx.lineWidth = 1;
    const lbl = p.props.name || c.formula;
    const lblSize = Math.max(8, 2.0 * sc);
    const plain = lbl.replace(/\$|\\ce\{|[{}^]/g, '');
    const lblW = Math.min(VIAL_RECT.hw * 2 * sc * 1.65, Math.max(w * 1.4, plain.length * lblSize * 0.62 + 6));
    ctx.fillStyle = 'rgba(16,15,12,0.82)';
    // The label stands over the tube's mouth, inside the piece's face (higher, its top would be cut off).
    const ly = y - h * 0.56;
    ctx.fillRect(x - lblW / 2, ly - lblSize * 0.6, lblW, lblSize * 1.2);
    say(ctx, p.props.name ? lbl : ceOf(lbl), x, ly, lblSize, { align: 'center', color: C.text, weight: 700, sans: true, maxW: lblW - 2 });
    if (p.props.pull != null) say(ctx, `pull ${p.props.pull}`, x, y + h * 0.78, Math.max(7.5, 1.75 * sc), { align: 'center', color: C.amber, weight: 700 });
  },
  faceKey: p => `vial:${p.props.cx}:${p.props.pull ?? ''}:${p.props.name || ''}`,
  printed: p => p.props.name || ceOf(COMPLEXES[p.props.cx].formula)
});

/* ================================================================== spec */

/**
 * `slot` true gives the holder a slot (returned) for a vial; `taps` answers by tapping the strip; `ammonia` adds the key; `gap` draws the
 * small ladder; `cursor` prints the wavelength at the middle of the dark band; `sealed` covers the strip. `fixed` a complex held in the
 * holder with no vial piece.
 */
export function specFixture(id, at, { w = 100, h = 44, taps = false, ammonia = false, gap = false, cursor = false, sealed = false, fixed = null, hideTint = false, lens = !fixed && !sealed, title: ttl = 'Lamp, sample and prism' } = {}) {
  const dials = taps ? { band: { min: 0, max: 6, step: 1, value: 0, label: 'Color' } } : {};
  const slotId = `${id}.holder`;
  const x0 = at.x - w / 2; const y0 = at.y - h / 2;
  return {
    fixture: {
      id, kind: 'spec', label: ttl, at: { ...at }, size: { w, h }, dials, ...(ammonia ? { runLabel: 'Add Ammonia' } : { noRun: true }),
      props: { hidden: Object.keys(dials), slot: fixed ? null : slotId, fixed, hideTint, gap, cursor, sealed, lens, ammonia: Boolean(ammonia), added: false, tapBands: taps }
    },
    slot: fixed ? null : { id: slotId, label: 'Sample', at: { x: x0 - 8, y: y0 + h / 2 }, size: { w: 13, h: 18 } }
  };
}

/** What the instrument reads: the complex in the holder (after any ammonia), the bands it takes out, the colour chosen. */
export function specRead(state, id) {
  const f = state.fixtures[id];
  const p = f.props;
  const v = p.fixed ? null : seated(state, p.slot);
  let cx = p.fixed || (v && v.props.cx) || null;
  if (cx === 'cu-aq' && p.added) cx = 'cu-nh3';
  const c = cx ? COMPLEXES[cx] : null;
  const chosenBand = f.dials.band ? BANDS[Math.round(f.dials.band.value) - 1]?.id || null : null;
  return { cx, complex: c, absorb: c ? c.absorb : [], nm: c?.nm ?? null, chosen: chosenBand, added: p.added, vial: v };
}

const stripGeom = f => {
  const x1 = f.size.w - (f.props.gap ? 26 : 4);
  // With the lens (the sample magnified, `lode-lens.js`) across the top, the strip sits below it.
  const lb = lensBox(f, x1);
  const sh = Math.min(14, Math.max(10, f.size.h * 0.22));
  const y0 = lb ? lb.y + lb.h + 4.6 : Math.max(14, (f.size.h - sh - 8) * 0.5);
  return { x0: f.props.fixed ? 34 : 14, x1, y0, y1: y0 + sh };
};

function paintSpec(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const r = specRead(state, f.id);
  title(ctx, f, F, b);
  // The lamp shines white light through the sample (in the holder on the left, or held here) and on into the prism.
  const g = stripGeom(f);
  const ly = (g.y0 + g.y1) / 2;
  if (p.fixed) {
    ctx.fillStyle = '#e9e1cc'; ctx.beginPath(); ctx.arc(F.x(6), F.y(ly), F.len(2.6), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(233,225,204,0.7)'; ctx.lineWidth = Math.max(2, F.len(0.9));
    ctx.beginPath(); ctx.moveTo(F.x(9), F.y(ly)); ctx.lineTo(F.x(16), F.y(ly)); ctx.stroke(); ctx.lineWidth = 1;
  }
  if (p.fixed) {
    ctx.fillStyle = p.hideTint ? '#8a857a' : r.complex.tint; ctx.globalAlpha = 0.85; ctx.fillRect(F.x(16), F.y(ly - 6), F.len(10), F.len(12)); ctx.globalAlpha = 1;
    say(ctx, ceOf(r.complex.formula), F.x(21), F.y(ly + 9), F.size(1.9, 6.5), { align: 'center', color: C.text });
  }
  // The sample, magnified: photons crossing the complex ions, the matching ones taken up.
  const lb = lensBox(f, g.x1);
  if (lb) paintLens(ctx, F, b, lb, lensScene(lb, r.cx, b.clock, glide(`${f.id}:nh3`, b, p.added ? 1 : 0, p.added ? 1 : 0, 1.2)), Boolean(r.complex));
  // What gets through: the beam from the holder to the prism, tinted by the solution.
  if (r.complex) {
    ctx.strokeStyle = p.hideTint ? '#c8c2b4' : r.complex.tint; ctx.lineWidth = Math.max(2, F.len(0.9));
    ctx.beginPath(); ctx.moveTo(F.x(p.fixed ? 28 : 1), F.y(p.fixed ? ly : (g.y0 + g.y1) / 2)); ctx.lineTo(F.x(g.x0 - 1), F.y((g.y0 + g.y1) / 2)); ctx.stroke(); ctx.lineWidth = 1;
  }
  // The strip, violet to red.
  const bw = (g.x1 - g.x0) / 6;
  say(ctx, 'Light passing through', F.x(g.x0), F.y(g.y0 - 2.4), F.size(1.7, 6), { color: C.dust });
  if (p.sealed) {
    ctx.fillStyle = '#2a2620'; ctx.fillRect(F.x(g.x0), F.y(g.y0), F.len(g.x1 - g.x0), F.len(g.y1 - g.y0));
    say(ctx, 'covered', F.x((g.x0 + g.x1) / 2), F.y((g.y0 + g.y1) / 2), F.size(2, 6.5), { align: 'center', color: C.dim });
  } else {
    BANDS.forEach((band, i) => {
      const dark = r.complex ? r.absorb.includes(band.id) : false;
      const shown = glide(`${f.id}:b${i}:${r.cx}`, b, dark ? 1 : 0, dark ? 1 : 0, 1.2);
      ctx.fillStyle = band.css; ctx.globalAlpha = r.complex ? 1 - 0.85 * shown : 0.25;
      ctx.fillRect(F.x(g.x0 + i * bw), F.y(g.y0), F.len(bw), F.len(g.y1 - g.y0));
      ctx.globalAlpha = 1;
      const chosen = r.chosen === band.id;
      if (chosen) { ctx.strokeStyle = C.amber; ctx.lineWidth = 2.5; ctx.strokeRect(F.x(g.x0 + i * bw) + 1, F.y(g.y0) + 1, F.len(bw) - 2, F.len(g.y1 - g.y0) - 2); ctx.lineWidth = 1; }
      say(ctx, band.name, F.x(g.x0 + (i + 0.5) * bw), F.y(g.y1 + 2.2), F.size(1.7, 6), { align: 'center', color: chosen ? C.amber : C.dust, weight: chosen ? 700 : 500, maxW: F.len(bw) });
    });
    say(ctx, '400 nm', F.x(g.x0), F.y(g.y1 + 5.2), F.size(1.5, 5.5), { color: C.dim });
    say(ctx, '700 nm', F.x(g.x1), F.y(g.y1 + 5.2), F.size(1.5, 5.5), { align: 'right', color: C.dim });
    if (p.cursor && r.complex && r.nm && r.nm <= 700) {
      const x = g.x0 + ((r.nm - 400) / 300) * (g.x1 - g.x0);
      ctx.strokeStyle = C.text; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(F.x(x), F.y(g.y0 - 1)); ctx.lineTo(F.x(x), F.y(g.y1 + 1)); ctx.stroke(); ctx.lineWidth = 1;
      say(ctx, `middle of the dark band: ${r.nm} nm`, F.x(g.x0), F.y(f.size.h - 3.4), F.size(2.1, 7), { color: C.amber, weight: 700 });
    }
  }
  // The gap: an electron's two levels, as far apart as the energy of the light taken out.
  if (p.gap && r.complex && r.nm) {
    const E = photonKJ(r.nm);
    const shownE = glide(`${f.id}:gap`, b, E, E, 1.4);
    const gx = f.size.w - 22; const base = f.size.h - 6; const k = 0.09;
    say(ctx, 'the gap', F.x(gx), F.y(12), F.size(1.8, 6), { color: C.dust });
    ctx.strokeStyle = C.d3; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(F.x(gx), F.y(base)); ctx.lineTo(F.x(gx + 12), F.y(base)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(F.x(gx), F.y(base - shownE * k)); ctx.lineTo(F.x(gx + 12), F.y(base - shownE * k)); ctx.stroke(); ctx.lineWidth = 1;
    ctx.strokeStyle = C.amber; ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.moveTo(F.x(gx + 15), F.y(base)); ctx.lineTo(F.x(gx + 15), F.y(base - shownE * k)); ctx.stroke(); ctx.setLineDash([]);
    if (p.cursor) say(ctx, '?', F.x(gx + 17), F.y(base - shownE * k / 2), F.size(2, 6.5), { color: C.amber, weight: 700 });
  }
  paintPick(ctx, f, state, b);
}

function specTaps(f) {
  if (!f.props.tapBands) return [];
  const g = stripGeom(f);
  const bw = (g.x1 - g.x0) / 6;
  return BANDS.map((_, i) => ({ x0: g.x0 + i * bw, x1: g.x0 + (i + 1) * bw, y0: g.y0, y1: g.y1 + 3.5, dial: 'band', value: i + 1 }));
}

function runSpec(state, fid) {
  const f = state.fixtures[fid];
  const r = specRead(state, fid);
  if (!r.complex) return { noop: 'There is no sample in the mount.' };
  if (f.props.added) return { noop: 'Ammonia has already been added.' };
  if (r.cx !== 'cu-aq') return { noop: 'Ammonia changes nothing in this sample.' };
  f.props.added = true;
  return { stamp: {} };
}

/** At 3D On: the instrument's live screen, and with the lens its ions and photons standing up over it. */
function dressSpec(f, state, c) {
  const screen = liveDress({ paint: paintSpec })(f, state, c);
  if (!f.props.lens) return screen;
  const lens = lensDress(THREE, f, state, c, (fx, st) => {
    const r = specRead(st, fx.id);
    return { box: r.complex ? lensBox(fx, stripGeom(fx).x1) : null, cx: r.cx, lig: fx.props.added ? 1 : 0 };
  });
  const g = new c.THREE.Group(); g.add(screen, lens);
  g.userData.sync = (fx, st) => { screen.userData.sync?.(fx, st); lens.userData.sync(fx, st); };
  g.userData.update = (fx, st) => { screen.userData.update?.(fx, st); lens.userData.update(fx, st); };
  g.userData.tick = (dt, still) => { screen.userData.tick?.(dt, still); lens.userData.tick(dt, still); };
  return g;
}

registerFixture('spec', { paint: paintSpec, run: runSpec, tapZones: specTaps, live: () => true, dress3d: dressSpec });

/* ================================================================== wheel */

export function wheelFixture(id, at, { size = 30, taps = false, title: ttl = 'Color wheel' } = {}) {
  const dials = taps ? { colour: { min: 0, max: 6, step: 1, value: 0, label: 'Color' } } : {};
  return { id, kind: 'wheel', label: ttl, at: { ...at }, size: { w: size, h: size + 4 }, dials, noRun: true, props: { hidden: Object.keys(dials), tapColours: taps } };
}
export const wheelRead = (state, id) => { const v = Math.round(state.fixtures[id].dials.colour?.value ?? 0); return v ? BANDS[v - 1].id : null; };

const WHEEL_ORDER = ['red', 'orange', 'yellow', 'green', 'blue', 'violet'];
function wheelGeom(f) { return { cx: f.size.w / 2, cy: 4 + (f.size.h - 4) / 2, R: Math.min(f.size.w, f.size.h - 4) * 0.42 }; }

function paintWheel(ctx, f, state, b) {
  const F = frameOf(b);
  title(ctx, f, F, b);
  const G = wheelGeom(f);
  const chosen = f.props.tapColours ? wheelRead(state, f.id) : null;
  WHEEL_ORDER.forEach((id, i) => {
    const band = BANDS.find(x => x.id === id);
    const a0 = -Math.PI / 2 + (i - 0.5) * (Math.PI / 3); const a1 = a0 + Math.PI / 3;
    ctx.fillStyle = band.css; ctx.beginPath(); ctx.moveTo(F.x(G.cx), F.y(G.cy)); ctx.arc(F.x(G.cx), F.y(G.cy), F.len(G.R), a0, a1); ctx.closePath(); ctx.fill();
    if (chosen === id) { ctx.strokeStyle = C.amber; ctx.lineWidth = 3; ctx.stroke(); ctx.lineWidth = 1; }
    const am = (a0 + a1) / 2;
    say(ctx, band.name, F.x(G.cx + Math.cos(am) * G.R * 0.64), F.y(G.cy + Math.sin(am) * G.R * 0.64), F.size(1.6, 6), { align: 'center', color: '#14100c', weight: 700 });
  });
}

function wheelTaps(f) {
  if (!f.props.tapColours) return [];
  const G = wheelGeom(f);
  return WHEEL_ORDER.map((id, i) => {
    const am = -Math.PI / 2 + i * (Math.PI / 3);
    const x = G.cx + Math.cos(am) * G.R * 0.6; const y = G.cy + Math.sin(am) * G.R * 0.6; const s = G.R * 0.3;
    return { x0: x - s, x1: x + s, y0: y - s, y1: y + s, dial: 'colour', value: BANDS.findIndex(bd => bd.id === id) + 1 };
  });
}

registerFixture('wheel', { paint: paintWheel, tapZones: wheelTaps });

/* ================================================================== cfield */

const ORBITALS = [
  { id: 'xy', name: 'dxy', tex: '$d_{xy}$', plane: 'x and y', lobes: 'between', points: false },
  { id: 'x2y2', name: 'dx²−y²', tex: '$d_{x^2-y^2}$', plane: 'x and y', lobes: 'on', points: true },
  { id: 'z2', name: 'dz²', tex: '$d_{z^2}$', plane: 'x and z', lobes: 'z', points: true },
  { id: 'xz', name: 'dxz', tex: '$d_{xz}$', plane: 'x and z', lobes: 'between', points: false },
  { id: 'yz', name: 'dyz', tex: '$d_{yz}$', plane: 'y and z', lobes: 'between', points: false }
];
export const CF_ORBITALS = ORBITALS;

export function cfieldFixture(id, at, { w = 140, h = 52, title: ttl = 'The five $d$ orbitals of $\\ce{Ti^{3+}}$ and six ligands' } = {}) {
  const dials = { near: { min: 0, max: 4, step: 1, value: 0, label: 'Ligands', labels: ['Far', 'Approaching', 'Near', 'Very near', 'Bonded'] } };
  const hidden = [];
  ORBITALS.forEach((_, i) => { dials[`o${i}`] = { min: 0, max: 1, step: 1, value: 0, label: `Orbital ${i + 1}` }; hidden.push(`o${i}`); });
  return { id, kind: 'cfield', label: ttl, at: { ...at }, size: { w, h }, dials, noRun: true, props: { hidden, top: 10.5 } };
}
export const cfieldRead = (state, id) => { const f = state.fixtures[id]; return { near: Math.round(f.dials.near.value), marked: ORBITALS.filter((_, i) => Math.round(f.dials[`o${i}`].value) === 1).map(o => o.id) }; };

function cfGeom(f) {
  const top = 13; const iw = (f.size.w - 4) / 5;
  return { top, iw, ih: f.size.h - top - 3 };
}

/** Lone pairs of the ligands: a pale colour of their own, so they never read as part of an orbital's blue lobes. */
const LP_COL = '#e6dcc4';

/**
 * Each orbital's own energy, drawn at its panel's right edge: a dashed line where all five start (ligands far) and a bar that rises for
 * an orbital pointing at the ligands and sinks for one pointing between them, as far as the dial has brought them in.
 */
function energyMark(ctx, F, o, x0, y0, w, h, near, marked) {
  const x = x0 + w - 4.2; const mid = y0 + h * 0.48; const span = h * 0.34;
  ctx.strokeStyle = C.steel; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(F.x(x + 1.6), F.y(mid + span)); ctx.lineTo(F.x(x + 1.6), F.y(mid - span)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(F.x(x + 1.6) - 3, F.y(mid - span) + 4); ctx.lineTo(F.x(x + 1.6), F.y(mid - span)); ctx.lineTo(F.x(x + 1.6) + 3, F.y(mid - span) + 4); ctx.stroke();
  ctx.setLineDash([2, 2]); ctx.strokeStyle = C.dim;
  ctx.beginPath(); ctx.moveTo(F.x(x), F.y(mid)); ctx.lineTo(F.x(x + 3.2), F.y(mid)); ctx.stroke(); ctx.setLineDash([]);
  const y = mid - (o.points ? 0.6 : -0.4) * span * (near / 4);
  ctx.strokeStyle = marked ? C.amber : C.d3; ctx.lineWidth = Math.max(2.4, F.len(0.7));
  ctx.beginPath(); ctx.moveTo(F.x(x - 0.4), F.y(y)); ctx.lineTo(F.x(x + 3.6), F.y(y)); ctx.stroke(); ctx.lineWidth = 1;
}

/** One orbital in its plane: two or four lobes, the axes, and the ligands' lone pairs on the axes at the distance the dial sets. */
function drawOrbital(ctx, F, o, x0, y0, w, h, near, marked, flat3d) {
  const cx = F.x(x0 + (w - 4) / 2); const cy = F.y(y0 + h / 2 - 1); const R = F.len(Math.min(w - 5, h) * 0.28);
  energyMark(ctx, F, o, x0, y0, w, h, near, marked);
  if (flat3d) {
    // At 3D On the lobes and lone pairs stand up in the dress; the plate keeps the name and the orbital's energy.
    say(ctx, o.tex, F.x(x0 + (w - 4) / 2), F.y(y0 + h - 2.6), F.size(2.3, 7.5), { align: 'center', color: marked ? C.amber : C.text, weight: 700 });
    return;
  }
  ctx.strokeStyle = C.dim; ctx.beginPath(); ctx.moveTo(cx - R * 1.6, cy); ctx.lineTo(cx + R * 1.6, cy); ctx.moveTo(cx, cy - R * 1.6); ctx.lineTo(cx, cy + R * 1.6); ctx.stroke();
  const lobe = (ang, len, wid) => {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
    ctx.fillStyle = marked ? 'rgba(217,148,35,0.55)' : 'rgba(111,143,176,0.55)'; ctx.strokeStyle = marked ? C.amber : C.d3;
    ctx.beginPath(); if (ctx.ellipse) ctx.ellipse(len * 0.55, 0, len * 0.5, wid, 0, 0, Math.PI * 2); else ctx.arc(len * 0.55, 0, wid, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  };
  if (o.lobes === 'on') for (let k = 0; k < 4; k++) lobe(k * Math.PI / 2, R * 1.1, R * 0.28);
  else if (o.lobes === 'between') for (let k = 0; k < 4; k++) lobe(Math.PI / 4 + k * Math.PI / 2, R * 1.1, R * 0.28);
  else { lobe(-Math.PI / 2, R * 1.25, R * 0.3); lobe(Math.PI / 2, R * 1.25, R * 0.3); ctx.strokeStyle = marked ? C.amber : C.d3; ctx.beginPath(); if (ctx.ellipse) ctx.ellipse(cx, cy, R * 0.55, R * 0.18, 0, 0, Math.PI * 2); ctx.stroke(); }
  // Lone pairs on the four axes drawn in this plane.
  const d = R * (2.2 - near * 0.24);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    ctx.fillStyle = LP_COL; ctx.beginPath(); ctx.arc(cx + dx * d, cy + dy * d, Math.max(2.4, F.len(0.85)), 0, Math.PI * 2); ctx.fill();
  }
  say(ctx, o.tex, F.x(x0 + (w - 4) / 2), F.y(y0 + h - 2.6), F.size(2.3, 7.5), { align: 'center', color: marked ? C.amber : C.text, weight: 700 });
}

function paintCfield(ctx, f, state, b) {
  const F = frameOf(b);
  const r = cfieldRead(state, f.id);
  const G = cfGeom(f);
  const near = glide(`${f.id}:near`, b, r.near, r.near, 0.9);
  ORBITALS.forEach((o, i) => {
    const x0 = 2 + i * G.iw;
    ctx.strokeStyle = r.marked.includes(o.id) ? C.amber : C.rim; ctx.strokeRect(Math.round(F.x(x0 + 0.4)) + 0.5, Math.round(F.y(G.top)) + 0.5, Math.round(F.len(G.iw - 0.8)), Math.round(F.len(G.ih)));
    drawOrbital(ctx, F, o, x0, G.top, G.iw, G.ih, near, r.marked.includes(o.id), Boolean(b.bodies || b.scope === '3d-live'));
  });
}

function cfieldTaps(f) {
  const G = cfGeom(f);
  return ORBITALS.map((_, i) => ({ x0: 2 + i * G.iw, x1: 2 + (i + 1) * G.iw, y0: G.top, y1: G.top + G.ih, dial: `o${i}`, step: 1, wrap: true }));
}

/**
 * The five d orbitals standing in their real directions at `3D On`: across the table is x, into the table is y, up is z. Each panel
 * holds one orbital and the six lone pairs on ±x, ±y, ±z at the distance the dial sets, so the student can see which orbitals' lobes
 * the lone pairs come straight at (dx²−y², dz²) and which they pass between. The lone pairs tremble a little, as bonded atoms do.
 */
function dressCfield(f, state, c) {
  const screen = liveDress({ paint: paintCfield })(f, state, c);
  const { scale: s, toPlate, box: fbox, own, ground } = c;
  const orb = new THREE.Group(); orb.name = 'lode-dorbitals';
  const lobeGeo = own(new THREE.SphereGeometry(1, 20, 14));
  // The canyon's warm light turns a plain blue olive: each lobe colour also glows a little in itself, so blue reads blue (`LODE_GLOW`).
  const lobeMat = col => own(new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: LODE_GLOW, roughness: 0.5, transparent: true, opacity: 0.7, depthWrite: false }));
  const lobes = new THREE.InstancedMesh(lobeGeo, lobeMat(C.d3), 24);
  const lobesMarked = new THREE.InstancedMesh(lobeGeo, lobeMat(C.amber), 24);
  const ringGeo = own(new THREE.TorusGeometry(1, 0.22, 10, 32));
  const ring = new THREE.Mesh(ringGeo, lobeMat(C.d3));
  const ringMarked = lobeMat(C.amber); const ringPlain = ring.material;
  const lp = new THREE.InstancedMesh(own(new THREE.SphereGeometry(1, 12, 9)), own(new THREE.MeshStandardMaterial({ color: LP_COL, roughness: 0.35, emissive: LP_COL, emissiveIntensity: 0.25 })), 30);
  const nuc = new THREE.InstancedMesh(own(new THREE.SphereGeometry(1, 12, 9)), own(new THREE.MeshStandardMaterial({ color: C.metal, roughness: 0.4, metalness: 0.3 })), 5);
  const axes = new THREE.InstancedMesh(own(new THREE.CylinderGeometry(1, 1, 1, 6)), own(new THREE.MeshStandardMaterial({ color: '#8a8174', roughness: 0.7 })), 15);
  for (const m of [lobes, lobesMarked, lp, nuc, axes]) { m.frustumCulled = false; m.count = 0; orb.add(m); }
  ring.visible = false; orb.add(ring);
  const tmp = new THREE.Object3D(); const Y = new THREE.Vector3(0, 1, 0); const X = new THREE.Vector3(1, 0, 0);
  // Orbital frame → world: x across, y into the table (world +z), z up (world +y).
  const W = (x, y, z) => new THREE.Vector3(x, z, y);
  const lobeDirs = {
    xy: [45, 135, 225, 315].map(a => W(Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180), 0)),
    x2y2: [0, 90, 180, 270].map(a => W(Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180), 0)),
    z2: [W(0, 0, 1), W(0, 0, -1)],
    xz: [45, 135, 225, 315].map(a => W(Math.cos(a * Math.PI / 180), 0, Math.sin(a * Math.PI / 180))),
    yz: [45, 135, 225, 315].map(a => W(0, Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)))
  };
  const AX = [W(1, 0, 0), W(-1, 0, 0), W(0, 1, 0), W(0, -1, 0), W(0, 0, 1), W(0, 0, -1)];
  let fx = f; let st = state; let clock = 0; let nearShown = null; let held = true;
  const render = () => {
    const r = cfieldRead(st, fx.id); const G = cfGeom(fx);
    if (held) nearShown = r.near; // under reduced motion (or before the clock runs) the lone pairs jump to the dial
    if (nearShown == null) nearShown = r.near;
    const R = Math.min(G.iw - 5, G.ih) * 0.17; // neighbours' side lone pairs stay apart at "Far"
    const lift = R * 2.3 + 1.2;
    const n = { l: 0, m: 0, p: 0, c: 0, a: 0 };
    ring.visible = false;
    ORBITALS.forEach((o, i) => {
      const p = toPlate({ x: fbox.x0 + 2 + i * G.iw + (G.iw - 4) / 2, y: fbox.y0 + G.top + G.ih / 2 - 1 });
      const mid = new THREE.Vector3(p.x, ground + lift * s, p.z);
      const marked = r.marked.includes(o.id);
      tmp.quaternion.identity(); tmp.position.copy(mid); tmp.scale.setScalar(0.45 * s); tmp.updateMatrix(); nuc.setMatrixAt(n.c++, tmp.matrix);
      for (let k = 0; k < 3; k++) {
        tmp.position.copy(mid); tmp.quaternion.setFromUnitVectors(Y, AX[k * 2]); tmp.scale.set(0.05 * s, R * 4.6 * s, 0.05 * s); tmp.updateMatrix(); axes.setMatrixAt(n.a++, tmp.matrix);
      }
      const len = (o.lobes === 'z' ? 1.25 : 1.1) * R; const wid = (o.lobes === 'z' ? 0.3 : 0.28) * R;
      for (const d of lobeDirs[o.id]) {
        tmp.position.copy(mid).addScaledVector(d, len * 0.55 * s); tmp.quaternion.setFromUnitVectors(X, d); tmp.scale.set(len * 0.5 * s, wid * s, wid * s); tmp.updateMatrix();
        if (marked) lobesMarked.setMatrixAt(n.m++, tmp.matrix); else lobes.setMatrixAt(n.l++, tmp.matrix);
      }
      if (o.lobes === 'z') {
        ring.visible = true; ring.position.copy(mid); ring.rotation.set(Math.PI / 2, 0, 0); ring.scale.setScalar(R * 0.55 * s);
        ring.material = marked ? ringMarked : ringPlain;
      }
      const dist = R * (2.2 - nearShown * 0.24);
      AX.forEach((d, k) => {
        const j = 0.05 * R * Math.sin(clock * 9 + i * 1.7 + k * 2.3);
        tmp.position.copy(mid).addScaledVector(d, (dist + j) * s); tmp.quaternion.identity(); tmp.scale.setScalar(0.32 * R * s); tmp.updateMatrix(); lp.setMatrixAt(n.p++, tmp.matrix);
      });
    });
    lobes.count = n.l; lobesMarked.count = n.m; lp.count = n.p; nuc.count = n.c; axes.count = n.a;
    for (const m of [lobes, lobesMarked, lp, nuc, axes]) m.instanceMatrix.needsUpdate = true;
  };
  render();
  const g = new THREE.Group(); g.add(screen, orb);
  g.userData.sync = (nf, ns) => { fx = nf || fx; st = ns || st; screen.userData.sync?.(fx, st); render(); };
  g.userData.update = g.userData.sync;
  g.userData.tick = (dt, still) => {
    screen.userData.tick?.(dt, still);
    held = still;
    if (still) return;
    clock += dt;
    const target = cfieldRead(st, fx.id).near;
    nearShown += Math.sign(target - nearShown) * Math.min(Math.abs(target - nearShown), dt / 0.9 * 4);
    render();
  };
  return g;
}

registerFixture('cfield', { paint: paintCfield, tapZones: cfieldTaps, live: () => true, dress3d: dressCfield });

/* ================================================================== dsplit */

/**
 * The split ladder. `mode` 'build' (tap orbitals, "Test Energy") | 'fill' ("Fill Lowest" for the dials' count and gap) | 'ruler' (a
 * fixed complex and a ruler of photon energies to tap) | 'vial' (a slot loads a vial's complex; "Shine Light"). `gap` kJ/mol, or `gapDial`
 * with narrow and wide; `count` the d electrons, or `countDial` options; `pair` draws the pairing cost; `cx` a complex for ruler mode.
 */
export function dsplitFixture(id, at, { mode = 'build', gap = GAPS.wide, gapDial = false, count = 6, countDial = null, fromSlot = null, pair = false, cx = null, w = 76, h = 50, title: ttl = 'd orbitals split by six ligands' } = {}) {
  const dials = {}; const hidden = [];
  if (countDial) dials.count = { min: 1, max: countDial.length, step: 1, value: 1, label: 'd electrons', labels: countDial.map(String) };
  // The gap has two settings, so it is two buttons ("Narrow gap", "Wide gap") on the row a dial would take, not a dial.
  if (gapDial) { dials.gap = { min: 1, max: 2, step: 1, value: 1, label: 'Gap', labels: ['Narrow', 'Wide'] }; hidden.push('gap'); }
  if (mode === 'build') for (let i = 0; i < 5; i++) { dials[`b${i}`] = { min: 0, max: 2, step: 1, value: 0, label: `Orbital ${i + 1}` }; hidden.push(`b${i}`); }
  if (mode === 'ruler') { dials.band = { min: 0, max: 6, step: 1, value: 0, label: 'Color' }; hidden.push('band'); }
  const runLabel = mode === 'build' ? 'Test Energy' : mode === 'fill' ? 'Fill Lowest' : mode === 'vial' ? 'Shine Light' : null;
  const slotId = `${id}.vial`;
  const x0 = at.x - w / 2; const y0 = at.y - h / 2;
  const hasVisibleDials = Boolean(countDial || gapDial);
  return {
    fixture: {
      id, kind: 'dsplit', label: ttl, at: { ...at }, size: { w, h }, dials, ...(runLabel ? { runLabel } : { noRun: true }),
      props: { mode, gap, gapDial, count, countDial, fromSlot, pair, cx, hidden, slot: mode === 'vial' ? slotId : null, test: null, filled: null, shone: null, ...(hasVisibleDials ? { top: 9.0, rowPitch: 7.4 } : {}) }
    },
    slot: mode === 'vial' ? { id: slotId, label: 'Sample', at: { x: x0 - 9, y: y0 + h / 2 }, size: { w: 13, h: 18 } } : null
  };
}

/** A ruler's gap: the photon energy at the middle of the colour the complex absorbs, so the gap line runs through one bar, not along an edge. */
const rulerGap = cx => photonKJ(BANDS.find(b => b.id === COMPLEXES[cx].absorb[0])?.nm ?? COMPLEXES[cx].nm);
const gapOf = f => (f.props.gapDial ? (Math.round(f.dials.gap.value) === 2 ? GAPS.wide : GAPS.narrow) : f.props.gap);
const countOf = f => (f.props.countDial ? f.props.countDial[Math.round(f.dials.count.value) - 1] : f.props.count);
/** With `fromSlot`: the vial seated there, whose ion's d electrons the ladder fills (none when the slot is empty). */
const slotVial = (state, f) => (f.props.fromSlot ? seated(state, f.props.fromSlot) : null);

/** What the split ladder holds: the boxes (t2g then eg), its gap and count, and the last test or fill. */
export function dsplitRead(state, id) {
  const f = state.fixtures[id];
  const p = f.props;
  let occ; let cxId = p.cx; let d = countOf(f);
  if (p.fromSlot) { const v = slotVial(state, f); cxId = v ? v.props.cx : null; d = cxId ? COMPLEXES[cxId].d : 0; }
  if (p.mode === 'build') occ = Array.from({ length: 5 }, (_, i) => Math.round(f.dials[`b${i}`].value));
  else if (p.mode === 'vial') {
    const v = seated(state, p.slot); cxId = v ? v.props.cx : null; d = cxId ? COMPLEXES[cxId].d : 0;
    occ = cxId ? fillSplit(d, GAPS.narrow) : [0, 0, 0, 0, 0];
  } else if (p.mode === 'ruler') { d = COMPLEXES[cxId].d; occ = fillSplit(d, gapOf(f)); } else {
    const key = `${d}|${gapOf(f)}`;
    occ = p.filled && p.filled.key === key ? p.filled.occ : [0, 0, 0, 0, 0];
  }
  const band = f.dials.band ? BANDS[Math.round(f.dials.band.value) - 1]?.id || null : null;
  return { occ, n: total(occ), unpaired: unpaired(occ), gap: p.mode === 'ruler' ? rulerGap(cxId) : gapOf(f), count: d, cx: cxId, band, test: p.test, filled: p.filled, shone: p.shone };
}

function dsGeom(f) {
  const nDials = Object.keys(f.dials).filter(n => !f.props.hidden.includes(n)).length + (f.props.gapDial ? 1 : 0);
  const top = nDials ? 9.0 + (nDials - 1) * 7.4 + 5.4 : 9.5;
  const bottom = f.size.h - (nDials >= 2 ? 6.5 : 8);
  const bw = 7; const gapX = 2;
  const lowerX = 10; const upperX = lowerX + (bw + gapX) * 0.5;
  const bh = nDials >= 2 ? 3.8 : 5.2;
  return { top, bottom, bw, gapX, lowerX, upperX, bh };
}

/**
 * The order "Fill Lowest" puts `n` electrons in at `gap`: step k is the lowest arrangement of k electrons, which always adds one electron
 * to step k − 1's. Each step records the box it went into and, when the electron had both a half-filled box below and room above, which
 * it took: 'pair' (pairing cost below the gap's height) or 'cross'. Once both upper boxes hold one, pairing above would cost the gap and
 * the pairing cost, so there is no choice to show.
 */
export function fillSteps(n, gap) {
  const out = [];
  let prev = [0, 0, 0, 0, 0];
  for (let k = 1; k <= n; k++) {
    const occ = fillSplit(k, gap);
    const box = occ.findIndex((v, i) => v !== prev[i]);
    const couldPair = prev.slice(0, 3).some(v => v === 1);
    const couldCross = prev.slice(3).some(v => v === 0) && prev.slice(0, 3).every(v => v >= 1);
    const choice = couldPair && couldCross ? (box < 3 ? 'pair' : 'cross') : null;
    out.push({ occ, box, choice });
    prev = occ;
  }
  return out;
}

const FILL_STEP = 0.55; // seconds per electron
/** What the ladder shows of the last fill at the clock: the boxes so far, the newest electron's box and how far it has dropped (0..1). */
function fillShown(f, r, b) {
  const steps = fillSteps(r.count, r.gap);
  const t = b.clock == null ? Infinity : since(`${f.id}:fill`, b);
  if (!Number.isFinite(t) || t >= steps.length * FILL_STEP) return { occ: r.filled.occ, box: -1, t: 2, choice: null };
  // A clock before the fill began (a tour demo's own clock, a replay) shows the ladder empty, about to fill.
  if (t < 0 || !steps.length) return { occ: [0, 0, 0, 0, 0], box: -1, t: 0, choice: null };
  const k = Math.min(steps.length - 1, Math.floor(t / FILL_STEP));
  const s = steps[k];
  const u = (t - k * FILL_STEP) / FILL_STEP;
  // While the electron drops, its box still shows the step before.
  const occ = u < 0.55 ? (k ? steps[k - 1].occ : [0, 0, 0, 0, 0]) : s.occ;
  return { occ, box: s.box, t: Math.min(1, u / 0.55), choice: s.choice };
}

function paintDsplit(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const r = dsplitRead(state, f.id);
  title(ctx, f, F, b);
  const G = dsGeom(f);
  if (p.gapDial) {
    // The two gap buttons, on the row under the dial: the one in force lit.
    const wide = Math.round(f.dials.gap.value) === 2;
    gapButtons(f).forEach(k => {
      const on = (k.value === 2) === wide;
      ctx.fillStyle = on ? '#3a2c16' : '#1c1a16'; ctx.fillRect(F.x(k.x0), F.y(k.y0), F.len(k.x1 - k.x0), F.len(k.y1 - k.y0));
      ctx.strokeStyle = on ? C.amber : C.steel; ctx.lineWidth = on ? 2 : 1;
      ctx.strokeRect(F.x(k.x0), F.y(k.y0), F.len(k.x1 - k.x0), F.len(k.y1 - k.y0)); ctx.lineWidth = 1;
      say(ctx, k.word, F.x((k.x0 + k.x1) / 2), F.y((k.y0 + k.y1) / 2), F.size(1.9, 6.5), { align: 'center', color: on ? C.amber : C.dust, weight: 700, sans: true, maxW: F.len(k.x1 - k.x0 - 1) });
    });
  }
  if (p.fromSlot && !r.cx) return;
  if (p.mode === 'vial' && !r.cx) return;
  // Energy scale: the gap is drawn to scale, 0.09 units per kJ/mol at most, fitted to the height.
  const span = Math.max(2.5, G.bottom - G.top - G.bh * 2 - 1.2);
  const k = Math.max(0.012, Math.min(0.09, span / 320));
  const gapShown = glide(`${f.id}:gap`, b, r.gap, r.gap, 1.0);
  const yLow = G.bottom - G.bh; const yUp = yLow - gapShown * k - G.bh;
  ctx.strokeStyle = C.steel;
  ctx.beginPath(); ctx.moveTo(F.x(3), F.y(G.bottom)); ctx.lineTo(F.x(3), F.y(G.top)); ctx.stroke();
  say(ctx, 'Energy', F.x(4), F.y(G.top + 1), F.size(1.7, 6), { color: C.steel });
  const test = p.test && p.test.key === r.occ.join() ? p.test : null;
  // "Fill Lowest" puts the electrons in one at a time (`fillSteps`): each goes where it costs least, so the picture shows the choice.
  if (p.mode === 'fill') glide(`${f.id}:fill`, b, 0, p.filled?.seq || 0, 0.01);
  const fill = p.mode === 'fill' && r.filled?.occ ? fillShown(f, r, b) : null;
  const occ = fill ? fill.occ : r.occ;
  const boxAt = i => (i < 3 ? { x: G.lowerX + i * (G.bw + G.gapX), y: yLow } : { x: G.upperX + (i - 3) * (G.bw + G.gapX), y: yUp });
  const drag = p.mode === 'build' ? getArrowDrag() : null;
  const dragOn = drag && drag.fixture === f.id ? drag : null;
  for (let i = 0; i < 5; i++) {
    const at = boxAt(i);
    const dialName = `b${i}`;
    const isDrop = dragOn && dragOn.overDial === dialName && occ[i] < 2;
    const shownN = dragOn && dragOn.fromDial === dialName ? Math.max(0, occ[i] - 1) : occ[i];
    const lit = Boolean(isDrop || (test && test.moves.some(m => m.from === i || m.to === i)) || (fill && fill.box === i && fill.t < 1));
    orbital(ctx, F, at.x, at.y, G.bw, G.bh, shownN, { colour: C.d3, lit, spread: pairPush(shownN, G.bw, b.clock, i) });
  }
  if (dragOn) paintDraggedArrow(ctx, F, f.id);
  // The electron going in: it drops into its box, and the two places it could go are priced beside the ladder.
  if (fill && fill.t < 1 && fill.box >= 0) {
    const at = boxAt(fill.box);
    const y = at.y - (1 - fill.t) * 4;
    ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(F.x(at.x + G.bw / 2), F.y(y + G.bh / 2), Math.max(2.2, F.len(0.6)), 0, Math.PI * 2); ctx.fill();
  }
  // The gap, with its size.
  const gx = G.lowerX + 3 * (G.bw + G.gapX) + 2;
  ctx.strokeStyle = C.amber; ctx.setLineDash([2, 2]);
  ctx.beginPath(); ctx.moveTo(F.x(gx), F.y(yLow)); ctx.lineTo(F.x(gx), F.y(yUp + G.bh)); ctx.stroke(); ctx.setLineDash([]);
  const numbered = p.mode === 'build' || p.mode === 'fill';
  // The pairing cost, drawn to the same scale right beside the gap so the two heights compare at a glance; each label stands at the
  // top of what it measures.
  const px = gx + 2.2;
  if (p.pair) {
    ctx.fillStyle = C.p3; ctx.fillRect(F.x(px), F.y(yLow - PAIR_KJ * k), F.len(3), F.len(PAIR_KJ * k));
    say(ctx, `pairing cost ${PAIR_KJ} kJ/mol`, F.x(px + 4), F.y(yLow - PAIR_KJ * k), F.size(1.8, 6.2), { color: C.text, maxW: F.len(f.size.w - px - 5) });
  }
  const gapWords = numbered ? `gap ${Math.round(r.gap)} kJ/mol` : 'gap';
  if (p.pair) say(ctx, gapWords, F.x(px + 4), F.y(yUp + G.bh), F.size(1.9, 6.2), { color: C.amber, weight: 700, maxW: F.len(f.size.w - px - 5) });
  else say(ctx, gapWords, F.x(gx + 1.5), F.y((yLow + yUp + G.bh) / 2), F.size(1.9, 6.2), { color: C.amber, weight: 700, maxW: F.len(Math.max(8, f.size.w - gx - 2.5)) });
  if (fill && fill.choice && fill.t < 1.6) {
    // Right of the ladder, above the gap's own label: the two prices this electron chose between, the one it took in amber.
    const word = (text, on, x) => say(ctx, text, F.x(x), F.y(f.size.h - 3.4), F.size(1.8, 6.2), { color: on ? C.amber : C.dim, weight: on ? 700 : 500, maxW: F.len(f.size.w / 2 - 3) });
    word(`pair: ${PAIR_KJ} kJ/mol`, fill.choice === 'pair', 2.2);
    word(`cross the gap: ${Math.round(r.gap)} kJ/mol`, fill.choice === 'cross', f.size.w / 2);
  }
  // Test Energy's moves.
  if (test && !test.lowest) {
    const ph = ((b.clock || 0) % 1.6) / 1.6;
    const posOf = i => (i < 3 ? { x: G.lowerX + i * (G.bw + G.gapX) + G.bw / 2, y: yLow + G.bh / 2 } : { x: G.upperX + (i - 3) * (G.bw + G.gapX) + G.bw / 2, y: yUp + G.bh / 2 });
    for (const m of test.moves) {
      const a = posOf(m.from); const z = posOf(m.to);
      ctx.strokeStyle = C.amber; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(F.x(a.x), F.y(a.y)); ctx.lineTo(F.x(z.x), F.y(z.y)); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(F.x(a.x + (z.x - a.x) * ph), F.y(a.y + (z.y - a.y) * ph), Math.max(2, F.len(0.6)), 0, Math.PI * 2); ctx.fill();
    }
  }
  const foot = f.size.h - 3.4;
  if (test) say(ctx, test.lowest ? 'Lowest energy' : `${test.moves.length} electron${test.moves.length > 1 ? 's' : ''} can move lower`, F.x(2.2), F.y(foot), F.size(2, 6.5), { color: test.lowest ? C.phosphor : C.amber, weight: 600, maxW: F.len(f.size.w * 0.55) });
  if (p.mode === 'build') say(ctx, `${r.n} of ${r.count}`, F.x(f.size.w - 2.2), F.y(G.top - 1), F.size(2, 6.5), { align: 'right', color: C.text, weight: 600 });
  // The ruler: one bar per colour, spanning the energies of that colour's photons, to the same scale.
  if (p.mode === 'ruler') {
    const rx = gx + 20; const bw = (f.size.w - rx - 3) / 6;
    say(ctx, 'Photon energy', F.x(rx), F.y(G.top - 1), F.size(1.7, 6), { color: C.dust });
    BANDS.forEach((band, i) => {
      const e = bandE(band);
      const x = rx + i * bw;
      ctx.fillStyle = band.css; ctx.fillRect(F.x(x + 0.4), F.y(yLow - e.hi * k), F.len(bw - 0.8), F.len((e.hi - e.lo) * k));
      ctx.strokeStyle = 'rgba(184,175,160,0.35)'; ctx.beginPath(); ctx.moveTo(F.x(x + bw / 2), F.y(yLow)); ctx.lineTo(F.x(x + bw / 2), F.y(yLow - e.lo * k)); ctx.stroke();
      const on = r.band === band.id;
      if (on) { ctx.strokeStyle = C.amber; ctx.lineWidth = 2.5; ctx.strokeRect(F.x(x + 0.4), F.y(yLow - e.hi * k), F.len(bw - 0.8), F.len((e.hi - e.lo) * k)); ctx.lineWidth = 1; }
      say(ctx, band.name, F.x(x + bw / 2), F.y(yLow + 2.2), F.size(1.55, 5.5), { align: 'center', color: on ? C.amber : C.dust, maxW: F.len(bw) });
    });
    // The gap's height carried across the ruler as a line.
    ctx.strokeStyle = C.amber; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(F.x(gx), F.y(yUp + G.bh)); ctx.lineTo(F.x(f.size.w - 2), F.y(yUp + G.bh)); ctx.stroke(); ctx.setLineDash([]);
    // When the matching colour is picked, show the electron lifting across the gap.
    if (r.band && COMPLEXES[r.cx]?.absorb?.includes(r.band)) {
      const ph = ((b.clock || 0) % 1.4) / 1.4;
      const ax = G.lowerX + G.bw / 2; const zx = G.upperX + G.bw / 2;
      ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(F.x(ax + (zx - ax) * ph), F.y(yLow + G.bh / 2 + (yUp - yLow) * ph), Math.max(2.6, F.len(0.8)), 0, Math.PI * 2); ctx.fill();
    }
  }
  // Shine Light: whether an electron in the lower set can be lifted into a free place above.
  if (p.mode === 'vial' && r.shone && r.shone.cx === r.cx) {
    const can = r.occ.slice(0, 3).some(o => o > 0) && r.occ.slice(3).some(o => o < 2);
    say(ctx, can ? 'An electron is lifted: light is absorbed' : 'No electron can be lifted: the light passes', F.x(2.2), F.y(foot), F.size(1.9, 6.2), { color: can ? C.amber : C.phosphor, weight: 700, maxW: F.len(f.size.w - 26) });
    if (can) {
      const ph = ((b.clock || 0) % 1.4) / 1.4;
      const from = r.occ.slice(0, 3).findIndex(o => o > 0); const to = 3 + r.occ.slice(3).findIndex(o => o < 2);
      const ax = G.lowerX + from * (G.bw + G.gapX) + G.bw / 2; const zx = G.upperX + (to - 3) * (G.bw + G.gapX) + G.bw / 2;
      ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(F.x(ax + (zx - ax) * ph), F.y(yLow + G.bh / 2 + (yUp - yLow) * ph), Math.max(2.2, F.len(0.7)), 0, Math.PI * 2); ctx.fill();
    }
  }
  if (p.mode === 'vial' && r.cx) say(ctx, `${ceOf(COMPLEXES[r.cx].formula)}: ${r.count} $d$ electron${r.count === 1 ? '' : 's'}`, F.x(f.size.w - 2.2), F.y((G.top + G.bottom) / 2), F.size(2, 6.5), { align: 'right', color: C.text, weight: 600, maxW: F.len(f.size.w - gx - 4) });
}

/** The two gap buttons' boxes, table units in the fixture, on the row under the "d electrons" dial (or the first row without one). */
function gapButtons(f) {
  const row = f.props.countDial ? 1 : 0;
  const y = 9.0 + row * 7.4;
  const half = (f.size.w - 6) / 2;
  return [{ value: 1, word: 'Narrow gap' }, { value: 2, word: 'Wide gap' }].map((k, i) => ({ ...k, x0: 2.5 + i * (half + 1), x1: 2.5 + i * (half + 1) + half, y0: y - 2.6, y1: y + 2.6 }));
}

function dsplitTaps(f, state) {
  const p = f.props;
  const G = dsGeom(f);
  if (p.gapDial) return gapButtons(f).map(k => ({ x0: k.x0, x1: k.x1, y0: k.y0, y1: k.y1, dial: 'gap', value: k.value }));
  if (p.mode === 'build') {
    const out = [];
    for (let i = 0; i < 3; i++) out.push({ x0: G.lowerX + i * (G.bw + G.gapX) - 0.4, x1: G.lowerX + i * (G.bw + G.gapX) + G.bw + 0.4, y0: G.bottom - G.bh - 1, y1: G.bottom + 0.6, dial: `b${i}`, step: 1, wrap: true, transfer: true });
    const r = dsplitRead(state, f.id);
    const span = G.bottom - G.top - G.bh * 2 - 2; const k = Math.min(0.09, span / 320);
    const yUp = G.bottom - G.bh - r.gap * k - G.bh;
    for (let i = 0; i < 2; i++) out.push({ x0: G.upperX + i * (G.bw + G.gapX) - 0.6, x1: G.upperX + i * (G.bw + G.gapX) + G.bw + 0.6, y0: yUp - 2.5, y1: yUp + G.bh + 2.5, dial: `b${3 + i}`, step: 1, wrap: true, transfer: true });
    return out;
  }
  if (p.mode === 'ruler') {
    const gx = G.lowerX + 3 * (G.bw + G.gapX) + 2; const rx = gx + 20; const bw = (f.size.w - rx - 3) / 6;
    return BANDS.map((_, i) => ({ x0: rx + i * bw, x1: rx + (i + 1) * bw, y0: G.top, y1: G.bottom + 3, dial: 'band', value: i + 1 }));
  }
  return [];
}

function runDsplit(state, fid) {
  const f = state.fixtures[fid];
  const p = f.props;
  const r = dsplitRead(state, fid);
  if (p.mode === 'build') {
    const t = testEnergy(splitLevels(r.gap), r.occ, PAIR_KJ);
    p.test = { key: r.occ.join(), lowest: t.lowest, moves: t.moves };
    return { stamp: {} };
  }
  if (p.mode === 'fill' && p.fromSlot && !r.cx) return { noop: 'There is no vial on the magnet balance.' };
  if (p.mode === 'fill') { p.filled = { key: `${r.count}|${r.gap}`, occ: fillSplit(r.count, r.gap), seq: (p.filled?.seq || 0) + 1 }; return { stamp: {} }; }
  if (p.mode === 'vial') { if (!r.cx) return { noop: 'There is no sample on the ladder.' }; p.shone = { cx: r.cx }; return { stamp: {} }; }
  return null;
}

registerFixture('dsplit', { paint: paintDsplit, run: runDsplit, tapZones: dsplitTaps, live: () => true });

export { COMPLEMENT, fillLevel };
