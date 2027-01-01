/**
 * lab/organics.js — Solids that are purified and parted rather than reacted: how much dissolves at a temperature, which layer a substance sits in, where it melts.
 *
 * `contents.org { id: grams }` (a solvent is counted in milliliters). `settle` works out what is crystal and what is dissolved and writes `item.crystals`, `item.layers`
 * and `item.look`; the engine's own contents (`aq`) hold the water, acid and base beside it.
 *
 * Solubility of benzoic acid in water, g in 100 mL: 0.17 at 0 C, 0.34 at 25, 0.85 at 50, 2.2 at 75, 5.6 at 100 (CRC Handbook). In ethanol 58 at 25 C.
 * Ether floats on water (0.71 g/mL); benzoic acid prefers it about 30 to 1, its salt stays in the water, and naphthalene stays in the ether.
 */
import { REAGENTS } from './reagents.js';

export const ORGANIC = {
  benzoic: { M: 122.12, solid: true, mp: 122.4, rgb: [0.95, 0.95, 0.93] }, naphthalene: { M: 128.17, solid: true, mp: 80.3, rgb: [0.96, 0.96, 0.96] },
  benzoate: { M: 122.12, rgb: null }, tar: { M: 200, solid: false, rgb: [0.55, 0.36, 0.12] },
  ether: { solvent: true, density: 0.713, boils: 307.8 }, ethanol: { solvent: true, density: 0.789, boils: 351.4 }
};
const CURVE = [[273.15, 0.17], [298.15, 0.34], [323.15, 0.85], [348.15, 2.2], [373.15, 5.6]];
/** Grams of benzoic acid that 100 mL of water holds. */
export function benzoicIn(T) { if (T <= CURVE[0][0]) return CURVE[0][1]; for (let i = 1; i < CURVE.length; i++) { const [a, x] = CURVE[i - 1]; const [b, y] = CURVE[i]; if (T <= b) return x * (y / x) ** ((T - a) / (b - a)); } return 5.6; }
const solventMl = c => (c?.org?.ether || 0) + (c?.org?.ethanol || 0);
export function organicMass(c) { if (!c?.org) return 0; return Object.entries(c.org).reduce((t, [id, g]) => t + g * (ORGANIC[id]?.density || 1), 0); }

/** Acid and base share out the benzoic acid, then what will not stay dissolved comes out as crystals. */
export function settle(i) {
  const c = i.c; const o = c.org; const total = (o.benzoic || 0) + (o.benzoate || 0);
  if (c.ml > 0.01 && total > 0 && (i.ware !== 'sep-125' || i.shaken)) {
    const a = c.aq; const net = (a['OH-'] || 0) - (a['H+'] || 0) - Math.max(0, (a['HSO4-'] || 0)); const salt = (o.benzoate || 0) / 122.12;
    if (net > 1e-9) { const m = Math.min(net, (o.benzoic || 0) / 122.12); a['OH-'] -= m; a['Na+'] = a['Na+'] || 0; o.benzoate = (salt + m) * 122.12; o.benzoic = (o.benzoic || 0) - m * 122.12; }
    else if (net < -1e-9 && salt > 0) { const m = Math.min(-net, salt); a['H+'] = Math.max(0, (a['H+'] || 0) - m); o.benzoate = (salt - m) * 122.12; o.benzoic = (o.benzoic || 0) + m * 122.12; }
    const free = (a['H+'] || 0) - (a['OH-'] || 0); if (free > 0) { a['H+'] = free; a['OH-'] = 0; } else { a['OH-'] = -free; a['H+'] = 0; }
  }
  const room = (o.ethanol ? 0.58 * o.ethanol : 0) + (o.ether ? 0.4 * o.ether : 0) + benzoicIn(c.T) * c.ml / 100; const wetted = c.ml > 0.5 || solventMl(c) > 0.5;
  i.crystals = {}; if (o.benzoic) i.crystals.benzoic = wetted ? Math.max(0, o.benzoic - room) : o.benzoic; if (o.naphthalene) i.crystals.naphthalene = (o.ether || 0) > 0.5 ? Math.max(0, o.naphthalene - 0.5 * o.ether) : o.naphthalene;
  const net = ((c.aq['H+'] || 0) - (c.aq['OH-'] || 0)) / Math.max(1e-6, c.ml / 1000); const hold = (o.benzoate || 0) > 1e-4 && (o.benzoic || 0) > 1e-4;
  const pH = c.ml < 0.5 ? null : hold ? 4.2 : net > 1e-6 ? -Math.log10(net) : net < -1e-6 ? 14 + Math.log10(-net) : 7;
  const tint = Math.min(1, (o.tar || 0) / Math.max(5, c.ml + solventMl(c)) * 120);
  i.look = { ml: c.ml + solventMl(c), pH, T: c.T, rgb: [1 - 0.12 * tint, 1 - 0.36 * tint, 1 - 0.75 * tint], spectrum: null, gas: 0, solids: Object.entries(i.crystals).filter(([, g]) => g > 0.002).map(([id, g]) => ({ id, g, rgb: o.tar > 0.01 && !wetted ? [0.86, 0.76, 0.58] : ORGANIC[id].rgb })) };
  i.layers = o.ether > 0.5 && c.ml > 0.5 ? [{ id: 'water', ml: c.ml, rgb: [0.9, 0.95, 0.97] }, { id: 'ether', ml: o.ether, rgb: [0.97, 0.94, 0.82] }] : null;
}

export const sep = {
  solventMl,
  shake(s, i, say) {
    if (!i.c.org && i.c.ml < 1) return say(s, 'There is nothing to shake.'); i.pressure = (i.pressure || 0) + 1; i.shaken = true; if (i.c.org) settle(i);
    return say(s, i.pressure > 1 ? 'Ether vapor is pushing at the stopper. Turn the funnel tap up and open it to let the pressure out.' : 'Shaken. The layers part again as it stands.');
  },
  /** The lower layer leaves first; past the line between them the upper one follows. */
  tap(s, i, to, n, { wobble, look, add }) {
    if (i.pressure > 1) { s.note = 'Let the pressure out first: open the tap to vent.'; return s; }
    const ml = n * wobble(s, 0.06); const c = i.c; const water = Math.min(c.ml, ml); const over = Math.min(solventMl(c), ml - water); if (water + over < 1e-4) { s.note = 'The funnel is empty.'; return s; }
    const p = { T: c.T, ml: water, aq: {}, solid: {}, org: {} }; const k = c.ml > 0 ? water / c.ml : 0; for (const [id, m] of Object.entries(c.aq)) { p.aq[id] = m * k; c.aq[id] = m * (1 - k); }
    if (c.org?.benzoate) { p.org.benzoate = c.org.benzoate * k; c.org.benzoate *= 1 - k; } c.ml -= water;
    if (over > 0) { const e = over / solventMl(c); for (const id of ['ether', 'ethanol', 'naphthalene', 'benzoic', 'tar']) if (c.org[id]) { p.org[id] = c.org[id] * e; c.org[id] *= 1 - e; } if (water > 0) s.note = 'The line between the layers has gone through the tap.'; }
    if (c.org && Object.values(c.org).every(v => v < 1e-6)) delete c.org;
    if (to) { add(to, p); look(s, to, 1); } look(s, i, 0.001); s.moved = { a: i.id, b: to?.id || null, ml: water + over, verb: 'tap', layer: over > 0 ? 'ether' : 'water' }; return s;
  },
  /** Warming, cooling and boiling away for a vessel that holds organic solids. */
  heat(s, i, seconds) {
    const t = i.on && s.tools[i.on]; const target = t?.kind === 'hotplate' ? [298.15, 333.15, 400][t.level] : t?.kind === 'ice' ? 273.65 : t?.kind === 'bath' ? t.T : 298.15; const o = i.c.org; const top = o.ethanol > 1 ? 351.4 : o.ether > 1 ? 307.8 : 373.15;
    const k = t ? 1 / 130 : 1 / 900; const want = target + (i.c.T - target) * Math.exp(-k * seconds); i.c.T = Math.min(top, want); i.slow = !t;
    if (want > top + 2 && !i.condenser) { const gone = seconds * 0.02 * Math.min(3, (want - top) / 10); if (o.ether) o.ether = Math.max(0, o.ether - gone * 4); else if (o.ethanol) o.ethanol = Math.max(0, o.ethanol - gone); else { const f = Math.max(0, 1 - gone / Math.max(0.1, i.c.ml)); i.c.ml *= f; i.c.aq.H2O = (i.c.aq.H2O || 0) * f; } }
    if (o.ether && t?.kind === 'bath') o.ether = Math.max(0, o.ether - seconds * 0.05); if (o.ether < 0.05) delete o.ether;
  },
  /** First melt to last, in whole degrees: pure and dry is sharp, and anything mixed in makes it low and wide. */
  melting(q) { const kinds = Object.entries(q.org).filter(([id, g]) => ORGANIC[id]?.solid && g > 1e-4); if (!kinds.length) return [0, 0]; const all = Object.values(q.org).reduce((a, b) => a + b, 0); const [main, g] = kinds.sort((a, b) => b[1] - a[1])[0]; const dirt = (1 - g / all) * 100 + Math.min(12, q.damp * 22); const mp = ORGANIC[main].mp; return [Math.round(mp - 1 - dirt * 1.3), Math.round(mp - dirt * 0.45)]; }
};
void REAGENTS;
