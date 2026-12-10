/**
 * kits/pans-hill.js — the energy hill: why temperature, a catalyst and ΔG° act the way they do. Teeter `q6-lean` 5 and 6, `q8-free` 2.
 *
 * Energy is drawn up the page and the reaction's progress across it: the reactants rest in the left well, the products in the right one,
 * and between them stands the barrier every reacting molecule has to climb. Each well holds a crowd, as many as the vessel holds of that
 * side, jiggling with the heat. Now and then one molecule climbs over the top and runs down the other side: that crossing is one reaction.
 * The crossings each way come at the vessel's own two rates (`leanRates`, the same numbers its rate graph draws), so heating, iron powder
 * and the amounts act on them exactly as they act on the vessel.
 *
 *   linked to a vessel (`of`)   the hill of its reaction to scale: the barrier from the reactant side (`EA_FWD`) and from the product side
 *                               (that minus ΔH). Iron powder draws a second, lower top, the same energy lower from both sides; the
 *                               crossings then go over it. The temperature is the vessel's.
 *   standing alone (`dG`)       two wells ΔG° apart with a fixed barrier, at 298 K: each well holds its Boltzmann share of 20 molecules,
 *                               and crossings come at the same rate each way, because the vessel has settled.
 *
 * The crowd's height in a well is drawn larger than its true share of the energy, so the jiggle can be seen; the barrier heights are to
 * scale. A painter prints what the planner says; only the jiggle and the crossings move.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './pans-registry.js';
import { say, frameOf } from './matter-draw.js';
import { driftOf } from './pans-pan.js';
import { vesselRead, rateRun, leanRates, EA_FWD, FWD_INK, REV_INK, GAS_INK } from './pans-stress.js';
import { leanAt, LEAN_CAT, R_GAS } from '../../engine/eqdata.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const TEXT = PLATE_COLORS.text;
const R_INK = '#c0652b';
const P_INK = '#6f8fb0';

const hash = (a, b) => { let v = Math.imul(a ^ 0x9e3779b9, 2654435761) ^ Math.imul(b + 0x85ebca6b, 2246822519); v ^= v >>> 13; v = Math.imul(v, 3266489917); v ^= v >>> 16; return (v >>> 0) / 4294967296; };

function frame(ctx, F, x, y, w, h) {
  ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(x), F.y(y), F.len(w), F.len(h));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(x)) + 0.5, Math.round(F.y(y)) + 0.5, Math.round(F.len(w)), Math.round(F.len(h)));
}

/** The barrier the hops go over (kJ/mol) is the smooth top of `curve(u)`, u from 0 (reactant well) to 1 (product well). */
function curve(u, eR, eP, top) {
  // Flat floors at each end, a smooth climb to the top at the middle.
  if (u <= 0.22) return eR;
  if (u >= 0.78) return eP;
  if (u <= 0.5) { const k = (u - 0.22) / 0.28; return eR + (top - eR) * (k * k * (3 - 2 * k)); }
  const k = (u - 0.5) / 0.28; return top + (eP - top) * (k * k * (3 - 2 * k));
}

/** What the hill stands for now: energies of the floors and the top(s), the temperature, the crowd on each side, and the crossings per second. */
export function hillRead(state, f) {
  const p = f.props;
  if (p.of) {
    const r = vesselRead(state, p.of);
    const rxn = r.rxn;
    const T = r.res.post.T;
    const cat = Boolean(r.st.catalyst);
    const ea = EA_FWD[rxn.id] ?? 80;
    const now = leanAt(rxn, r.res, r.t).n;
    let nR = 0; let nP = 0;
    for (const [sp, nu] of Object.entries(rxn.species)) { if (nu < 0) nR += now[sp] || 0; else nP += now[sp] || 0; }
    const run = rateRun(r);
    const rate = leanRates(rxn, now, r.res.post.V, T, cat);
    // A catalyst's factor on both rates, as a lower top: the same energy off both climbs.
    const drop = cat ? (R_GAS * T * Math.log(LEAN_CAT)) / 1000 : 0;
    const sides = Object.entries(rxn.species);
    const name = side => sides.filter(([, nu]) => (side < 0 ? nu < 0 : nu > 0)).map(([sp, nu]) => `${Math.abs(nu) > 1 ? `${Math.abs(nu)} ` : ''}${rxn.names[sp]}`).join(' + ');
    return {
      eR: 0, eP: rxn.dH, top: ea, catTop: cat ? ea - drop : null, T, shareP: nP / Math.max(1e-9, nR + nP),
      // Half a crossing a second each way for the vessel as it stood at the start; at most eight a second, so a crowd of climbs stays countable.
      perS: { fw: Math.min(8, 0.5 * rate.fw / run.unit), rv: Math.min(8, 0.5 * rate.rv / run.unit) },
      names: [name(-1), name(1)], inks: [GAS_INK[sides.find(([, nu]) => nu < 0)[0]], GAS_INK[rxn.product]], drop
    };
  }
  const dG = p.dG ?? -4; const T = 298.15;
  const RT = (R_GAS * T) / 1000;
  return { eR: 0, eP: dG, top: p.barrier ?? 14, catTop: null, T, shareP: 1 / (1 + Math.exp(dG / RT)), perS: { fw: 0.8, rv: 0.8 }, names: ['reactant', 'product'], inks: [R_INK, P_INK], dG };
}

function paintHill(ctx, f, state, b) {
  const F = frameOf(b);
  const clock = b.clock || 0;
  const r = hillRead(state, f);
  const { w, h } = f.size;
  const x0 = 3.5; const x1 = w - 3.5; const y0 = 9; const y1 = h - 7;
  frame(ctx, F, x0, y0, x1 - x0, y1 - y0);
  const lo = Math.min(r.eR, r.eP); const hi = r.top;
  const E = e => y1 - 2.4 - ((e - lo) / (hi - lo)) * (y1 - y0 - 6);
  const U = u => x0 + 2 + u * (x1 - x0 - 4);
  const path = top => { ctx.beginPath(); for (let k = 0; k <= 60; k++) { const u = k / 60; const px = F.x(U(u)); const py = F.y(E(curve(u, r.eR, r.eP, top))); if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); } ctx.stroke(); };
  ctx.strokeStyle = r.catTop != null ? DIM : DUST; ctx.lineWidth = Math.max(1.4, F.len(0.35)); path(r.top);
  if (r.catTop != null) { ctx.strokeStyle = DUST; ctx.setLineDash([3, 2]); path(r.catTop); ctx.setLineDash([]); }
  ctx.lineWidth = 1;
  const crossTop = r.catTop ?? r.top;
  const sz = F.size(2.0, 5.6);
  // The two climbs, each from its own floor to the top the crossings use, with its height in kJ/mol.
  const climb = (u, floor, ink, align) => {
    ctx.strokeStyle = ink; ctx.setLineDash([1.5, 2]);
    ctx.beginPath(); ctx.moveTo(F.x(U(u)), F.y(E(floor))); ctx.lineTo(F.x(U(u)), F.y(E(crossTop))); ctx.stroke(); ctx.setLineDash([]);
    say(ctx, `${Math.round(crossTop - floor)} kJ`, F.x(U(u) + (align === 'left' ? 1 : -1)), F.y((E(floor) + E(crossTop)) / 2), sz, { color: ink, weight: 700, align });
  };
  climb(0.3, r.eR, FWD_INK, 'left');
  climb(0.7, r.eP, REV_INK, 'right');
  if (r.catTop != null) say(ctx, 'iron powder: lower top', F.x(U(0.5)), F.y(y0) + sz * 0.8, sz, { color: DUST, align: 'center', maxW: F.len(x1 - x0 - 4) });
  // The crowds: each well holds as many as the vessel holds of that side (out of 20), jiggling higher the hotter it is.
  const N = 20; const nP = Math.round(N * r.shareP); const nR = N - nP;
  const amp = (r.T / 700) * 1.6;
  const well = (side, count, ink) => {
    const floor = side ? r.eP : r.eR;
    const ua = side ? 0.81 : 0.02; const ub = side ? 0.98 : 0.19;
    for (let i = 0; i < count; i++) {
      const d = driftOf(i + side * 40 + 5, clock, 1.2 + r.T / 400);
      const px = U(ua + (ub - ua) * ((i % 7 + 0.5) / 7)) + d.dx * 0.5;
      const py = E(floor) - 0.9 - Math.floor(i / 7) * 1.7 - Math.abs(d.dy) * amp;
      if (!b.bodies) { ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(F.x(px), F.y(py), Math.max(1.6, F.len(0.7)), 0, Math.PI * 2); ctx.fill(); }
    }
  };
  well(0, nR, r.inks[0]);
  well(1, nP, r.inks[1]);
  // The crossings: a molecule climbs from its well over the top and down the other side over 1.2 s, ringed in its direction's ink.
  if (clock) {
    const LIFE = 1.2; const SLOT = 0.2;
    const s0 = Math.floor((clock - LIFE) / SLOT); const s1 = Math.floor(clock / SLOT);
    for (const [k, rate, ink, from] of [[0, r.perS.fw, FWD_INK, 0], [1, r.perS.rv, REV_INK, 1]]) {
      if ((from === 0 && nR === 0) || (from === 1 && nP === 0)) continue;
      const lam = rate * SLOT;
      for (let sl = s0; sl <= s1; sl++) {
        const count = Math.floor(lam + hash(sl, k + 3));
        for (let j = 0; j < count; j++) {
          const age = clock - (sl + hash(sl, k * 5 + j + 9)) * SLOT;
          if (age < 0 || age > LIFE) continue;
          const g = age / LIFE;
          const u = from === 0 ? 0.12 + g * 0.78 : 0.88 - g * 0.78;
          const px = U(u); const py = E(curve(u, r.eR, r.eP, crossTop)) - 0.9;
          if (!b.bodies) { ctx.fillStyle = from === 0 ? r.inks[0] : r.inks[1]; ctx.beginPath(); ctx.arc(F.x(px), F.y(py), Math.max(1.6, F.len(0.7)), 0, Math.PI * 2); ctx.fill(); }
          if (b.bodies) continue; // at 3D On the dress stands the ring up
          ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.2, F.len(0.25));
          ctx.beginPath(); ctx.arc(F.x(px), F.y(py), Math.max(3, F.len(1.4)), 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1;
        }
      }
    }
  }
  // Under the hill: what each well holds, and the temperature (or ΔG°).
  const ny = h - 4.2;
  say(ctx, r.names[0], F.x(x0), F.y(ny), sz, { color: r.inks[0], weight: 700, maxW: F.len((x1 - x0) * 0.4) });
  say(ctx, r.names[1], F.x(x1), F.y(ny), sz, { color: r.inks[1], weight: 700, align: 'right', maxW: F.len((x1 - x0) * 0.4) });
  say(ctx, r.dG != null ? `ΔG° ${String(r.dG).replace('-', '−')} kJ/mol` : `${Math.round(r.T)} K`, F.x((x0 + x1) / 2), F.y(ny), sz, { color: TEXT, weight: 700, align: 'center' });
}

registerFixture('hill', { paint: paintHill, live: () => true, flat3d: true });

/**
 * An energy hill. Linked to a vessel: `{of: vesselId}`. Standing alone: `{dG}` in kJ/mol (and `barrier`, kJ/mol from the reactant side).
 */
export function hillFixture(id, at, { of = null, dG = null, barrier = null, title = 'Energy hill', w = 70, h = 34 } = {}) {
  return { id, kind: 'hill', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { ...(of ? { of } : {}), ...(dG != null ? { dG } : {}), ...(barrier != null ? { barrier } : {}) } };
}
