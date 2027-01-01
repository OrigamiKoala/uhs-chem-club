/**
 * kits/instrument.js — one way to write an instrument for the optional olympiad benches of Teeter, Verdigris and Brinewire
 * (`pans-pressure.js`, `pans-select.js`, `ph-forms.js`, `ph-solids.js`, `cell-frost.js`, `cell-meter.js`).
 *
 * An instrument says what stands in its glass ONCE, and both pictures come from that: at 3D Off a dark window with a crowd of particles, a
 * heap of solid and a level of liquid; at 3D On real laboratory glass (`vessel-dress.js`, `real: true`) holding the same species in the
 * same numbers. Beside the glass it may stand solid apparatus (`rig`, from the labware the worlds' laboratories are furnished with).
 * Figures, graphs and equations are flat at both.
 *
 *   defineInstrument(register, kind, {
 *     rows(f)            rows of tap cells (`graph-draw.js` `cellsOf`), each setting one of the fixture's dials
 *     glass(f, state)    [{ key, shape, x, y, w, h, contents: [{ f, phase, n }], liquid: { level, tint, cloudy }, sealed, piston, tempC, name }]
 *                        x, y, w, h: the window on the flat picture, in fixture units from its top-left corner
 *     draw(ctx, F, f, b, state)   everything else that is flat
 *     rig(api)           -> { sync(f, state), tick(dt, quiet) }, solid parts at 3D On (`rig3d.js` `rigOf`)
 *   })
 */

import * as THREE from 'three';
import { say, frameOf } from './matter-draw.js';
import { vesselDress } from './vessel-dress.js';
import { rigOf } from './rig3d.js';
import { INKS, zonesOf, paintCells, cellDial, paintWindow, paintCrowd, paintKey } from './graph-draw.js';

/** The flat ink of each species, and how large its disc is. At 3D On every atom wears its own element's color instead. */
const SPECIES = {
  PCl5: ['#c9a877', 1.7], PCl3: ['#b5694a', 1.4], Cl2: ['#9db866', 1.2], Ar: ['#8e8679', 1.1], NH3: ['#6f8fb0', 1.1], H2S: ['#c9b04a', 1.2], NH4HS: ['#cfc8b8', 1.9],
  H2: ['#dcd6c8', 0.8], H2O: ['#7f9bb0', 1.0], CO: ['#a58a6a', 1.1], CO2: ['#b0563a', 1.3], O2: ['#b0563a', 1.1],
  'Ag+': ['#c9ccd0', 1.1], 'Cl-': ['#78a142', 1.2], 'CrO4 2-': ['#d8b13a', 1.5], AgCl: ['#e2dfe4', 1.7], Ag2CrO4: ['#8c3322', 1.8], AgBr: ['#d8cfa8', 1.7], AgI: ['#d6c463', 1.7],
  'NO3-': ['#6f8fb0', 1.3], 'Na+': ['#b4ab97', 1.0], 'La 3+': ['#a7b7b0', 1.2], 'C2O4 2-': ['#b0563a', 1.5], 'La2(C2O4)3': ['#e4e0d6', 1.9], 'Ca 2+': ['#d2cab6', 1.1],
  CaSO4: ['#d9d2c4', 1.8], CaCO3: ['#efe9dc', 1.8], 'SO4 2-': ['#c9b04a', 1.5], 'CO3 2-': ['#a58a6a', 1.4], 'Ag(NH3)2+': ['#8fb0cf', 1.7], 'Ag(Cl)2-': ['#a8c46a', 1.6],
  H2CO3: ['#c98f6a', 1.5], 'HCO3-': ['#c9a877', 1.4], 'H3O+': ['#d8703a', 1.1], H3PO4: ['#b0563a', 1.5], 'H2PO4-': ['#c9a050', 1.5], 'HPO4 2-': ['#7f9a86', 1.5], 'PO4 3-': ['#6f8fb0', 1.5],
  CH3COOH: ['#c9a877', 1.5], 'CH3COO-': ['#7f9a86', 1.4], 'NH4+': ['#8fa8d0', 1.2], 'F-': ['#a8c48a', 1.1], 'CN-': ['#8a7f9a', 1.2], HF: ['#c8d6a0', 1.2], 'Br-': ['#a0583c', 1.2], 'I-': ['#8a6a9a', 1.3], 'Pb 2+': ['#9a9fa6', 1.2],
  CaF2: ['#d9dcd2', 1.8], PbI2: ['#d8b024', 1.8], 'Zn 2+': ['#9fb0bd', 1.1], 'Fe 2+': ['#9dbb95', 1.1], 'Fe 3+': ['#c98a4a', 1.1], ZnS: ['#e8e4da', 1.8], FeS: ['#2f2c28', 1.8], 'Zn(OH)2': ['#e9e6de', 1.8], 'Zn(OH)4 2-': ['#a8b7c6', 1.6],
  'Cu 2+': ['#4f8fbf', 1.1], 'Cu(OH)2': ['#7fb0c8', 1.8], 'Cu(NH3)4 2+': ['#2f55a8', 1.8], 'Cu+': ['#c98a6a', 1.1], 'Ce 4+': ['#d8a23a', 1.2], 'Ce 3+': ['#c8c2b4', 1.2], 'Au(Cl)4-': ['#d8a832', 1.6], NO: ['#a08bb0', 1.1], 'Mn 2+': ['#d8b8b8', 1.1], 'OH-': ['#b8705a', 1.0],
  'MnO4-': ['#8a3a78', 1.4], MnO2: ['#3a2f28', 1.6], 'Sn 2+': ['#a9adb0', 1.2], H2O2: ['#c98f6a', 1.3], Fe2O3: ['#9a4a2c', 1.8],
  // Kettle's descriptive benches: metals, their ions, their solids, and the nonmetals with what they make.
  Li: ['#a9aaa6', 1.2], Na: ['#b9b6a8', 1.4], K: ['#aaa9b0', 1.6], Mg: ['#a8aeb2', 1.3], Al: ['#b4b8ba', 1.3], Zn: ['#8f9aa3', 1.3], Cu: ['#b8693a', 1.3], 'Li+': ['#c98a7a', 0.9], 'K+': ['#a58fb5', 1.1], 'Mg 2+': ['#b8c0b0', 1.0], 'Sr 2+': ['#c97a6a', 1.1],
  'Ba 2+': ['#a9b48a', 1.3], 'Al 3+': ['#b4b8ba', 0.9], 'Cd 2+': ['#b0a58a', 1.1], 'Hg 2+': ['#9a9fa6', 1.2], 'Ni 2+': ['#7fae7a', 1.1], 'Co 2+': ['#c98a8e', 1.1], 'Ti 3+': ['#8d78a8', 1.1], 'Cr 3+': ['#6f8a86', 1.1], 'H+': ['#d8703a', 0.8], 'O 2-': ['#b0563a', 1.2], 'O2 2-': ['#b0563a', 1.4], 'O2-': ['#b0563a', 1.4],
  'S 2-': ['#c9b04a', 1.4], 'HS-': ['#c9b04a', 1.2], BaSO4: ['#e9e4d8', 1.8], BaCO3: ['#ece6d8', 1.8], PbCl2: ['#e2dfe4', 1.8], PbSO4: ['#e6e2da', 1.8], Ag2O: ['#4a3a2e', 1.8], Ag2SO4: ['#e0dcd0', 1.8], 'Pb(OH)2': ['#e6e2da', 1.8], 'Mg(OH)2': ['#e9e6de', 1.8], 'Al(OH)3': ['#e9e6de', 1.7], 'Al(OH)4-': ['#b4c0c6', 1.6],
  CuS: ['#25211e', 1.8], CdS: ['#d8a021', 1.8], MnS: ['#d8a8a0', 1.8], Mg3N2: ['#bdb878', 1.9], MgO: ['#ece8de', 1.7], CaO: ['#e4ddcc', 1.7], BaO: ['#e4ddcc', 1.7], N2: ['#6f8fb0', 1.1],
  Br2: ['#a0583c', 1.3], I2: ['#6a4a7a', 1.4], HCl: ['#a8c46a', 1.1], HBr: ['#b5694a', 1.2], 'ClO-': ['#a8a04a', 1.3], 'ClO3-': ['#c9a050', 1.5], SOCl2: ['#b0a040', 1.6], SO2: ['#c9a050', 1.3], SO3: ['#c9a050', 1.4], H3PO3: ['#b0705a', 1.5], H2SO3: ['#c9a050', 1.5], NO2: ['#a0522c', 1.3], NH2Cl: ['#8fa84a', 1.3], NaCl: ['#ded9cd', 1.7], NaBr: ['#ded3c0', 1.7]
};
export const inkOfSpecies = f => (SPECIES[f] || ['#b8afa0', 1.3])[0];
const sizeOf = f => (SPECIES[f] || ['#b8afa0', 1.3])[1];
const hash = i => { const v = Math.sin(i * 91.7 + 47.3) * 24634.6345; return v - Math.floor(v); };

/** One glass, flat: its liquid, the solid lying in it, and what moves in it. */
function paintGlass(ctx, F, g, clock) {
  const level = g.liquid?.level ?? 0;
  paintWindow(ctx, F, g, level ? { color: g.liquid.tint || '#5f86a0', alpha: g.liquid.deep ? 0.6 : 0.3, level } : null);
  if (g.piston != null) {
    const y = g.y + g.h * (1 - g.piston);
    ctx.fillStyle = '#767c84'; ctx.fillRect(F.x(g.x), F.y(y - 2), F.len(g.w), F.len(2)); if (g.rod !== false) ctx.fillRect(F.x(g.x + g.w / 2 - 0.9), F.y(g.y - 2.4), F.len(1.8), F.len(Math.max(0, y - g.y + 0.6)));
  }
  if (g.haze) { ctx.globalAlpha = 0.5 * (g.haze.k ?? 0.4) + 0.14; ctx.fillStyle = g.haze.tint; ctx.fillRect(F.x(g.x), F.y(g.y), F.len(g.w), F.len(g.h * (1 - level))); ctx.globalAlpha = 1; }
  const roof = g.piston != null ? 1 - g.piston + 0.01 : 0;
  const crowd = [];
  let base = 0;
  for (const e of (g.contents || []).filter(q => q.phase === 's' && q.n > 0)) {
    const r = sizeOf(e.f); const across = Math.max(1, Math.floor((g.w - 2) / (2 * r)));
    for (let i = 0; i < e.n; i++) {
      const row = Math.floor(i / across); const inRow = Math.min(across, e.n - row * across); const x = g.x + g.w / 2 + ((i % across) - (inRow - 1) / 2) * 2 * r;
      ctx.fillStyle = inkOfSpecies(e.f); ctx.beginPath(); ctx.arc(F.x(x), F.y(g.y + g.h - 0.4 - r - base - row * 1.75 * r), Math.max(1.8, F.len(r * 0.96)), 0, Math.PI * 2); ctx.fill();
    }
    base += Math.ceil(e.n / across) * 1.75 * r;
  }
  const floor = 1 - Math.min(0.8, base / g.h);
  for (const e of (g.contents || []).filter(q => q.phase !== 's' && q.n > 0)) {
    const wet = e.phase !== 'g';
    for (let i = 0; i < e.n; i++) crowd.push({ color: inkOfSpecies(e.f), r: sizeOf(e.f) * (g.fit ? 0.85 : 1), v: wet ? 3 + hash(i) * 2 : 8, y0: wet ? 1 - level : roof, y1: wet || !level ? floor : 1 - level });
  }
  paintCrowd(ctx, F, g, crowd, clock);
}

/** How far down the plate a glass's own middle stands: its front edge stops at the foot of its window, so nothing printed under it is hidden. */
export const standAt = g => g.y + g.h * 0.57;

const given = list => (list || []).filter(e => e.n > 0).map(({ f, phase, n, escape }) => ({ f, phase, n, ...(escape ? { escape } : {}) }));
/** The same glass for `vessel-dress.js`: the footprint and height a vessel of that window has on the plate. */
function vesselOf(g) {
  const side = Math.min(g.w, g.d ?? g.w, g.h * 0.86); const tall = Math.min(g.tall ?? g.h, 40);
  return {
    key: g.key, shape: g.shape || 'beaker', real: true, x: g.x + g.w / 2, y: standAt(g), w: side, d: side, h: tall * 0.86, sealed: Boolean(g.sealed), piston: g.piston ?? null, rod: g.rod, fit: g.fit, unit: g.unit,
    sig: g.sig ?? JSON.stringify([g.key, g.contents, g.piston ?? 0, g.liquid ? 1 : 0]), tempC: g.tempC, contents: given(g.contents),
    ...(g.before ? { before: given(g.before), play: Boolean(g.play) } : {}), haze: g.haze || null, liquid: g.liquid || null, solvent: g.liquid ? { n: g.water ?? 6 } : false
  };
}

export function defineInstrument(register, kind, spec) {
  const vessels = spec.glass ? vesselDress((f, state) => spec.glass(f, state).map(vesselOf)) : null;
  register(kind, {
    paint(ctx, f, state, b) {
      const F = frameOf(b);
      const rows = spec.rows?.(f) || [];
      if (rows.length) paintCells(ctx, F, f, rows);
      const list = spec.glass?.(f, state) || [];
      if (!b.bodies) for (const g of list) paintGlass(ctx, F, g, b.clock || 0);
      for (const g of list) if (g.name) say(ctx, g.name, F.x(g.x + g.w / 2), F.y(g.y + g.h + (g.nameY ?? 3.4)), F.size(2.1, 5.2), { align: 'center', color: INKS.text, weight: 700, maxW: F.len(g.nameW ?? g.w + 8) });
      spec.draw?.(ctx, F, f, b, state);
    },
    live: f => Boolean(spec.glass?.(f, null)?.length),
    ...(spec.rows ? { tapZones: f => zonesOf(spec.rows(f)) } : {}),
    ...(vessels || spec.rig ? {
      dress3d(f, state, c) {
        const parts = [vessels?.(f, state, c), spec.rig ? rigOf(c, spec.rig) : null].filter(Boolean);
        parts[parts.length - 1].userData.sync?.(f, state);
        if (parts.length === 1) return parts[0];
        const group = new THREE.Group(); group.name = 'instrument-3d';
        for (const p of parts) group.add(p);
        group.userData.sync = (fx, stt) => { for (const p of parts) p.userData.sync?.(fx, stt); };
        group.userData.tick = (dt, quiet) => { for (const p of parts) p.userData.tick?.(dt, quiet); };
        group.userData.vessels = parts[0].userData.vessels;
        Object.defineProperty(group.userData, 'counts', { enumerable: true, get: () => parts[0].userData.counts });
        return group;
      }
    } : {})
  });
}

/** A fixture of an instrument: `cells` is { dial: [name, labels, start] }, the rest goes in its props. */
export function instrumentFixture(kind, id, at, { title, cells = {}, w = 120, h = 64, ...props }) {
  return {
    id, kind, label: title, at: { ...at }, size: { w, h }, noRun: true,
    dials: Object.fromEntries(Object.entries(cells).map(([k, [name, labels, start = 1]]) => [k, cellDial(name, labels, start)])),
    props: { title, hidden: Object.keys(cells), hideLabel: true, ...props }
  };
}

/** Lines of text down a column: [text, y, ink, size]. */
export function column(ctx, F, cx, w, list) {
  for (const [t, y, color = INKS.text, u = 2.5] of list) say(ctx, t, F.x(cx), F.y(y), F.size(u, 5.6), { align: 'center', color, weight: 700, maxW: F.len(w) });
}

/** A small table: `cols` [[head, x]], `rows` [[...cells]] and which row is lit. */
export function table(ctx, F, { cols, rows, y, step = 7.6, lit = -1, x0, x1, u = 2.3 }) {
  cols.forEach(([t, x]) => say(ctx, t, F.x(x), F.y(y), F.size(2.1, 5.2), { align: 'center', color: INKS.dust, weight: 700 }));
  rows.forEach((r, i) => {
    const yy = y + step * (i + 1) + 0.6;
    if (i === lit) { ctx.fillStyle = 'rgba(229,155,36,0.12)'; ctx.fillRect(F.x(x0), F.y(yy - step / 2 + 0.2), F.len(x1 - x0), F.len(step - 0.4)); }
    r.forEach((t, k) => say(ctx, t, F.x(cols[k][1]), F.y(yy), F.size(u, 5.5), { align: 'center', color: i === lit || t === '?' ? INKS.amber : INKS.text, weight: 700 }));
  });
}

/** The key under a window, one entry a species: [[species, label], ...]. */
export const keyOf = (ctx, F, b, list, x, y, w) => paintKey(ctx, F, list.map(([f, label]) => ({ color: inkOfSpecies(f), f, label })), x, y, w, b);
