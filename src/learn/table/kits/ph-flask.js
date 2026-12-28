/**
 * kits/ph-flask.js — the flask and the pH meter, registered on the ph kit (`ph-registry.js`). Verdigris's first instrument (`q3-weak`).
 *
 *   FLASK   a flask holding one solution (an acid or a base from the tables, at a concentration). Its WINDOW is a magnified square of
 *           200 formula units drawn as spheres: hydronium amber, hydroxide blue, an acid grey, a base or the leftover of an acid green.
 *           Each cell is one unit of the solute; a unit that has let go of a proton (or taken one) shows as the two spheres it made.
 *           Water is not drawn. The count of such units is `round(200 × the fraction)` from the planner, so a share under one unit in
 *           200 shows none. Under the window a seat takes the meter.
 *   METER   the pH meter (a piece). Laid in a flask's seat it reads that flask's pH to two places from `phdata.js`; a flask with no seat
 *           has none. The flask keeps the last reading it was given, printed in the seat once the meter is lifted.
 *
 * A THIN WRAPPER over `engine/phdata.js` through `ph-read.js`: a painter decides nothing. The window is flat (a layer of units seen from
 * above, as the pans kit's pan is), and at `3D On` stands in a low glass dish (`dress3d`); the meter is a brass-edged solid with its face
 * toward the player (`piece3d`).
 */

import * as THREE from 'three';
import { PLATE_COLORS, mulberry32, fillFit } from '../../engine/plates.js';
import { drawMathText, hasCanvasMath } from '../../../ui/math-canvas.js';
import { roundedSlab } from '../../engine/table-props.js';
import { registerFixture, registerPiece } from './ph-registry.js';
import { frameOf } from './matter-draw.js';
import { fmt } from '../../engine/phdata.js';
import { withDial } from './ph-replay.js';
import { windowAt, shuffle, scratch } from '../../engine/phmotion.js';
import {
  flaskSol, flaskPH, windowOf, meterRead, concText, UNITS, H_INK, OH_INK, ACID_INK, BASE_INK, ionText, windowSpecies, ionizedCells, cellGrid, seedOf
} from './ph-read.js';
import './ph-tour.js';
import { drawSpecies, nameSpecies } from './ph-atoms.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const AMBER = PLATE_COLORS.amber;
const TEXT = PLATE_COLORS.text;

/** The window's top edge, in units from the top of the flask's box (the name and the strength stand above it, clear of the glass rim). */
const WIN_TOP = 15;

export { H_INK, OH_INK, ACID_INK, BASE_INK, ionText };

const SUP_TO_ASCII = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '+', '⁻': '-', '−': '-' };
const SCI_UNI_RE = /(\d+(?:\.\d+)?)\s*×\s*10([⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻−]+)/g;
function formatCanvasSci(str) {
  if (hasCanvasMath(str) || !SCI_UNI_RE.test(str)) return str;
  SCI_UNI_RE.lastIndex = 0;
  return str.replace(SCI_UNI_RE, (_, m, sup) => {
    const exp = [...sup].map(ch => SUP_TO_ASCII[ch] ?? ch).join('');
    return `$${m} \\times 10^{${exp}}$`;
  });
}

function font(ctx, size, weight = 500) { ctx.font = `${weight} ${Math.max(6, size)}px "Quantico", "JetBrains Mono", sans-serif`; }
export function put(ctx, s, x, y, size, { color = TEXT, align = 'center', weight = 500, maxW = null } = {}) {
  const str = formatCanvasSci(String(s ?? ''));
  if (hasCanvasMath(str)) {
    drawMathText(ctx, str, x, y, { size: Math.max(6, size), weight, color, align, base: 'middle', maxW: maxW || 0 });
    return;
  }
  font(ctx, size, weight);
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
  if (CHARGE_RE.test(str)) { chargeText(ctx, str, x, y, size, weight, align, maxW); return; }
  if (maxW) fillFit(ctx, str, x, y, maxW); else ctx.fillText(str, x, y);
}

/* An ion's charge drawn as a real superscript: the label font has no superscript minus, so `ionText` writes "−", which would sit on the line
   ("CN−"). A run of charge marks after a formula is drawn small and raised instead. */
const CHARGE_RE = /[A-Za-z₀-₉0-9)\]][⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻−](?=$|[\s,;:)\]])/;
const SUP_PLAIN = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '+', '⁻': '−', '−': '−' };
function chargeText(ctx, str, x, y, size, weight, align, maxW) {
  const runs = [];
  const re = /([⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻−])(?=$|[\s,;:)\]])/g;
  let last = 0; let m;
  while ((m = re.exec(str))) {
    const prev = str[m.index - 1];
    if (!prev || !/[A-Za-z₀-₉0-9)\]]/.test(prev)) continue;
    if (m.index > last) runs.push({ t: str.slice(last, m.index), sup: false });
    runs.push({ t: [...m[1]].map(c => SUP_PLAIN[c] ?? c).join(''), sup: true });
    last = m.index + m[1].length;
  }
  if (last < str.length) runs.push({ t: str.slice(last), sup: false });
  const widthAt = s => runs.reduce((w, r) => { font(ctx, r.sup ? s * 0.68 : s, weight); return w + ctx.measureText(r.t).width; }, 0);
  let s = size; let w = widthAt(s);
  if (maxW && w > maxW) { s = Math.max(6, size * (maxW / w)); w = widthAt(s); }
  let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.textAlign = 'left';
  for (const r of runs) {
    font(ctx, r.sup ? s * 0.68 : s, weight);
    ctx.fillText(r.t, cx, r.sup ? y - s * 0.34 : y);
    cx += ctx.measureText(r.t).width;
  }
  ctx.textAlign = align;
}

/** Brightness of a CSS hex colour (0..1), to choose dark or light text on an atom sphere. */
export function inkLuma(ink) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(ink || '').trim());
  if (!m) return 0.5;
  const n = parseInt(m[1], 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

/** A sphere: a disc with a lighter spot and optional element/ion text, so it reads as a labeled solid ball on the plate. */
export function ball(ctx, x, y, r, ink, label = '', id = null) {
  // The 3D dress runs a painter against a recording canvas (`__ball`) to learn where every sphere is; at 3D On the flat plate leaves the spheres to it (`__skip`).
  if (ctx.__ball) { ctx.__ball(x, y, r, ink, label, id); return; }
  if (ctx.__skip) return;
  ctx.fillStyle = ink;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.32, r * 0.34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  if (label && r >= 4.2) {
    const txt = ionText(label);
    const bright = inkLuma(ink) > 0.58;
    const sz = Math.max(5.5, Math.min(r * 1.15, (r * 1.75) / Math.max(1, txt.length * 0.62)));
    font(ctx, sz, 700);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(1.2, sz * 0.16);
    ctx.strokeStyle = bright ? 'rgba(255,255,255,0.45)' : 'rgba(15,12,9,0.75)';
    ctx.strokeText(txt, x, y + 0.4, r * 1.85);
    ctx.fillStyle = bright ? '#17140f' : '#f5f0e6';
    fillFit(ctx, txt, x, y + 0.4, r * 1.85);
    ctx.lineWidth = 1;
  }
}

/** A small flat dot (a sample's particle, a molecule in a row): recorded like a sphere, or a filled square on the flat plate. */
export function dot(ctx, x, y, r, ink) {
  if (ctx.__ball) { ctx.__ball(x, y, r, ink); return; }
  if (ctx.__skip) return;
  ctx.fillStyle = ink; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/* ------------------------------------------------------------------ the window */

function paintWindow(ctx, F, f, x, y, w, h, clock = 0) {
  const p = f.props;
  const win = windowOf(p);
  const sp = windowSpecies(win);
  ctx.fillStyle = '#1c1a16'; ctx.fillRect(F.x(x), F.y(y), F.len(w), F.len(h));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(x)) + 0.5, Math.round(F.y(y)) + 0.5, Math.round(F.len(w)), Math.round(F.len(h)));
  const cells = cellGrid(win.units, p.cols, x + 0.6, y + 0.6, w - 1.2, h - 1.2);
  // Every unit wobbles, and in a weak solution units hand a proton over and take it back while their count stays the planner's.
  const seed = seedOf(p);
  const now = windowAt(win.units, win.ionized, seed, clock, (scratch(f).order ||= shuffle(win.units, seed)));
  cells.forEach((c, i) => {
    const m = now[i];
    const cx = c.x + m.wx * c.cw * 0.5; const cy = c.y + m.wy * c.ch * 0.5;
    const R = Math.min(c.cw, c.ch) * 0.44;
    // A hand-over in progress: the two particles part (or come together) over the move; before it lands the cell keeps its old look.
    const sep = m.dir === 1 ? m.p : m.dir === -1 ? 1 - m.p : (m.ion ? 1 : 0);
    if (sep <= 0.001) { ball(ctx, F.x(cx), F.y(cy), Math.max(1.6, F.len(R)), sp.whole.ink, sp.whole.name, i * 4); return; }
    const r = Math.max(1.4, F.len(R * (1 - 0.38 * sep)));
    const gap = r * 0.95 * sep;
    ball(ctx, F.x(cx) - gap, F.y(cy), r, sep > 0.5 ? sp.parts[0].ink : sp.whole.ink, sep > 0.5 ? sp.parts[0].name : sp.whole.name, i * 4 + 1);
    ball(ctx, F.x(cx) + gap, F.y(cy), r, sep > 0.5 ? sp.parts[1].ink : sp.whole.ink, sep > 0.5 ? sp.parts[1].name : sp.whole.name, i * 4 + 2);
  });
  return { win, sp };
}

/** The legend under the window: a swatch and a name for every species the window holds, wrapped to the flask's width. */
function paintLegend(ctx, F, f, sp, win, x, y, w) {
  const items = win.ionized > 0 ? [sp.parts[0], sp.parts[1]] : [];
  if (win.whole > 0) items.push(sp.whole);
  const size = F.size(2.25, 6.6);
  const sw = F.len(1.7);
  const u = F.len(1);
  let cx = x; let cy = y;
  for (const it of items) {
    const name = ionText(it.name);
    font(ctx, size, 500);
    const tu = (ctx.measureText(name).width + sw + F.len(2.4)) / u;
    if (cx + tu > x + w && cx > x) { cx = x; cy += 3.3; }
    ctx.fillStyle = it.ink; ctx.fillRect(F.x(cx), F.y(cy) - sw / 2, sw, sw);
    put(ctx, name, F.x(cx) + sw + F.len(0.6), F.y(cy), size, { align: 'left', color: DUST });
    cx += tu;
  }
}

/** A dissolved salt: its ions, two of each, large enough to read (`p.ions`: the two species of `ph-atoms.js`). */
function paintIons(ctx, F, p, x, y, w, h, clock) {
  ctx.fillStyle = '#1c1a16'; ctx.fillRect(F.x(x), F.y(y), F.len(w), F.len(h));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(x)) + 0.5, Math.round(F.y(y)) + 0.5, Math.round(F.len(w)), Math.round(F.len(h)));
  const u = Math.min(w / 11, h / 9.5);
  [0, 1, 1, 0].forEach((k, i) => {
    const cx = x + (i % 2 ? 0.74 : 0.27) * w + Math.sin(clock * 1.2 + i * 1.9) * 0.3;
    const cy = y + (i < 2 ? 0.24 : 0.7) * h + Math.cos(clock * 1.05 + i * 2.6) * 0.3;
    drawSpecies(ctx, F, p.ions[k], cx, cy, u);
  });
}

function paintFlask(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const w = f.size.w;
  // The strength of the solution, well clear above the glass rim.
  // A flask that shows its percent ionized shows that one number only: its strength is printed where it is used (the rig's column, the dial).
  if (!p.showPct && p.conc !== false) put(ctx, concText(p.solute.c), F.x(2), F.y(8.2), F.size(3.3, 8.2), { align: 'left', color: '#f6f0e4', weight: 700 });
  if (p.ions) paintIons(ctx, F, p, 2, WIN_TOP, w - 4, p.wh, b.clock || 0);
  const { win } = p.ions ? {} : paintWindow(ctx, F, f, 2, WIN_TOP, w - 4, p.wh, b.clock || 0);
  if (p.showPct) {
    const pct = flaskSol(p).percent;
    const right = p.dilute ? w - 20 : w - 4;
    put(ctx, `${pct.toFixed(1)}% ionized`, F.x(2), F.y(f.size.h - 6.5), F.size(4.2, 10), { align: 'left', color: AMBER, weight: 700, maxW: F.len(right - 2) });
  } else if (p.showCount) {
    put(ctx, `${win.ionized} of ${win.units} ionized`, F.x(w - 2), F.y(8.2), F.size(2.8, 7.6), { align: 'right', color: AMBER, weight: 700, maxW: F.len(w - 5.5) - F.size(3.3, 8.2) * 0.6 * concText(p.solute.c).length });
  }
  // Legends removed across Verdigris: species are labeled directly on the particles.
  // The seat: the last reading the flask was given, until the meter is laid there.
  if (p.seat) {
    const m = meterRead(state, f.id);
    const s = p.seatRel;
    if (!m.meter && m.noted != null) put(ctx, `pH ${fmt(m.noted, 2)}`, F.x(s.x), F.y(s.y), F.size(2.8, 6.6), { color: DUST, weight: 700 });
  }
}

/** The flask keeps the pH it was last read at (the planner's, to two places). Run after every action, from the table as it stands. */
function settle(state) {
  for (const f of Object.values(state.fixtures)) {
    // A flask that can be diluted: each step adds water, a tenth the concentration.
    if (f.kind === 'phflask' && f.props.dilute) f.props.solute = { ...f.props.solute, c: f.props.c0 * Math.pow(0.1, Math.round(f.dials.steps.value)) };
    if (f.kind !== 'phflask' || !f.props.seat) continue;
    const m = meterRead(state, f.id);
    if (m.meter) f.props.noted = Math.round(flaskPH(f) * 100) / 100;
  }
}

/** Dilute: one press adds water; the row it records is the pH now. */
function run(state, fid) {
  const f = state.fixtures[fid];
  if (!f.props.dilute) return null;
  const n = Math.round(f.dials.steps.value);
  if (n >= f.dials.steps.max) return { noop: 'No more water can be added.' };
  const solute = { ...f.props.solute, c: f.props.c0 * Math.pow(0.1, n + 1) };
  return { x: n + 1, y: Math.round(flaskPH({ props: { ...f.props, solute } }) * 100) / 100, label: fid, dials: { [fid]: { steps: n + 1 } } };
}

const flaskReplay = {
  count: f => (f.props.dilute ? Math.round(f.dials.steps.value) : 0),
  at: (f, i) => ({ ...withDial(f, 'steps', i), props: { ...f.props, solute: { ...f.props.solute, c: f.props.c0 * Math.pow(0.1, i) } } })
};
registerFixture('phflask', { run, replay: flaskReplay, demo: (f, t) => {
  if (!f.props.dilute) return null;
  const i = Math.floor(t / 1.4) % (f.dials.steps.max + 1);
  return { dials: { steps: i }, props: { solute: { ...f.props.solute, c: f.props.c0 * Math.pow(0.1, i) } } };
}, bodies3d: true,
  // Every molecule is drawn large enough to read: a window of 200 stands a sample of them, as many as its floor has room for.
  glass: f => (f.props.units <= 10 ? { molScale: 14, height: 3.6, capFrac: 0.7, midHeight: true } : { molScale: 40, height: 3.6, capFrac: 0.86, maxDots: Math.max(10, Math.min(24, Math.round((f.size.w - 4) * f.props.wh / 100))), midHeight: true, spread: true }), noGlass: f => Boolean(f.props.ions), paint: paintFlask, settle, dress3d: dressFlask, live: () => true });

/** A low glass dish round the window at `3D On`: four thin walls, the particles seen through the open top. */
function dressFlask(f, state, c) {
  const { THREE: T, scale: s, toPlate, box } = c;
  const p = f.props;
  const group = new T.Group();
  const w = f.size.w - 4; const h = p.wh;
  const cx = box.x0 + 2 + w / 2; const cy = box.y0 + WIN_TOP + h / 2;
  const t = 0.005; const H = 0.024;
  const wall = (lw, ld, dx, dz) => {
    const m = new T.Mesh(new T.BoxGeometry(lw, H, ld), c.mats.labGlass);
    const q = toPlate({ x: cx, y: cy });
    m.position.set(q.x + dx, c.ground + H / 2, q.z + dz);
    m.castShadow = false; m.receiveShadow = false;
    group.add(m);
  };
  wall(w * s + 2 * t, t, 0, -(h * s) / 2 - t / 2);
  wall(w * s + 2 * t, t, 0, (h * s) / 2 + t / 2);
  wall(t, h * s, -(w * s) / 2 - t / 2, 0);
  wall(t, h * s, (w * s) / 2 + t / 2, 0);
  return group;
}

/**
 * A flask for a stage. `solute` is `{ id, c, T? }` (`id` a key of `ACIDS` or `BASES`). Options: `label` (the name the frame prints),
 * `w`, `window` (the window's height in units), `meter: false` (no seat, no meter: the stage asks the player to work the pH out),
 * `legend: false`, `waterNote: false`, `conc: false` (the label already says the concentration). Returns `{ fixture, slot, size }`; add the slot (null without a meter) to the stage's slots.
 */
export function flaskFixture(id, at, { solute, label, w = 38, window = 14, meter = true, legend = true, waterNote = true, units = UNITS, cols = 20, dilute = 0, showCount = false, showPct = false, ions = null, conc = true } = {}) {
  const wh = window;
  const seatH = meter ? 12.5 : 0;
  // A flask that prints its percent ionized prints it in a band under the glass, where no molecule tag or glass wall covers it.
  const pctBand = showPct && !meter ? 12 : 0;
  const h = Math.round((WIN_TOP + wh + (meter ? 3.5 + seatH : 2.5) + pctBand) * 10) / 10;
  const x0 = at.x - w / 2; const y0 = at.y - h / 2;
  // When Dilute key sits at bottom-right, shift meter seat left so it never covers the Dilute key.
  const seatW = Math.min(22, dilute ? w - 18 : w - 4);
  const seatRel = { x: dilute ? 2 + seatW / 2 : w / 2, y: h - 1.2 - seatH / 2, w: seatW, h: seatH };
  const slot = meter ? { id: `${id}.seat`, label: ' ', at: { x: x0 + seatRel.x, y: y0 + seatRel.y }, size: { w: seatRel.w, h: seatRel.h } } : null;
  return {
    fixture: {
      id, kind: 'phflask', label: label ?? `${solute.id}`, at: { ...at }, size: { w, h }, ...(dilute ? { runLabel: 'Dilute' } : { noRun: true }),
      dials: dilute ? { steps: { min: 0, max: dilute, step: 1, value: 0, label: 'Dilutions' } } : { x: { min: 0, max: 1, step: 1, value: 0, label: 'Flask' } },
      props: { hidden: [dilute ? 'steps' : 'x'], dilute, c0: solute.c, backdrop: true, solute: { ...solute }, units, cols, wh, legend, waterNote, showCount, showPct, ions, conc, seat: slot ? slot.id : null, seatRel, noted: null }
    },
    slot,
    size: { w, h }
  };
}

/* ------------------------------------------------------------------ the pH meter (a piece) */

const RECT_METER = { hw: 9.5, hh: 5.4 };

/** The flask a meter lies in (its seat's fixture id), or null. */
const seatFlask = (p, state) => {
  const m = /^slot:(.+)\.seat$/.exec(p.zone || '');
  return m ? state.fixtures[m[1]] : null;
};

function paintMeter(ctx, p, state, o) {
  const sc = o.sc;
  const x0 = o.x - RECT_METER.hw * sc; const y0 = o.y - RECT_METER.hh * sc; const w = RECT_METER.hw * 2 * sc; const h = RECT_METER.hh * 2 * sc;
  ctx.fillStyle = '#2a2620'; ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = o.lit ? AMBER : DUST; ctx.lineWidth = o.lit ? 2 : 1; ctx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1); ctx.lineWidth = 1;
  put(ctx, 'pH meter', o.x, y0 + 2.1 * sc, Math.max(6.4, 1.9 * sc), { color: DUST, weight: 700, maxW: w - 1.6 * sc });
  const fl = seatFlask(p, state);
  const reading = fl ? fmt(flaskPH(fl), 2) : '—';
  ctx.fillStyle = '#181612'; ctx.fillRect(x0 + 1.2 * sc, y0 + 3.9 * sc, w - 2.4 * sc, h - 5.1 * sc);
  put(ctx, reading, o.x, y0 + 7.4 * sc, Math.max(9, 3.8 * sc), { color: fl ? AMBER : DIM, weight: 700, maxW: w - 2.8 * sc });
}

/** The meter: a brass-edged case with a probe, its display facing the player. */
function pieceMeter3d(p, state, c) {
  const { hw, hh, mats: m } = c;
  const g = new THREE.Group();
  const H = 0.03;
  const body = new THREE.Mesh(roundedSlab(hw * 2, hh * 2, H, Math.min(hw, hh) * 0.2, 0.003), m.labCast);
  body.castShadow = true; body.receiveShadow = true; g.add(body);
  const rim = new THREE.Mesh(roundedSlab(hw * 2 * 0.97, hh * 2 * 0.94, 0.006, Math.min(hw, hh) * 0.18, 0.002), m.labBrass);
  rim.position.y = H; rim.castShadow = true; g.add(rim);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2 * 0.9, hh * 2 * 0.84), c.face());
  face.rotation.x = -Math.PI / 2; face.position.y = H + 0.0068; face.receiveShadow = true; g.add(face);
  const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, hh * 1.15, 10), m.labBrass);
  probe.rotation.x = Math.PI / 2; probe.position.set(0, 0.008, -hh - hh * 0.52); probe.castShadow = true; g.add(probe);
  g.userData.height = H + 0.007;
  return g;
}

registerPiece('phmeter', {
  kind: { r: 8.4, rect: RECT_METER, nojoin: true },
  paint: paintMeter,
  faceKey: (p, state) => { const fl = seatFlask(p, state); return `phmeter|${fl ? fmt(flaskPH(fl), 2) : '-'}`; },
  piece3d: pieceMeter3d,
  printed: () => 'pH meter'
});

/** The pH meter, loose on the table at `at`. */
export const meterPiece = (id, at, extra = {}) => ({ id, kind: 'phmeter', label: 'pH meter', at, props: {}, ...extra });

export { flaskSol };
