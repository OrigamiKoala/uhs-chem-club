/**
 * chamber/vibrate.js — Bonds that stretch and shorten on the model, each at a rate set by its wavenumber. Pure.
 *
 *   vibrate: [{ bond: 'a.C1-a.O1', wave: 1715 }, ...]      on a stage, a lead card or an `after`, with a model on the glass
 *
 * The two atoms move along the bond by shares set the way a spring sets them: the lighter one moves farther. Every bond keeps its true rate
 * against the others; all are slowed by one factor, so 1500 per centimeter is one swing a second. The reach is enlarged about four times.
 */
import { siteOf } from './chem.js';

const MASS = { H: 1, D: 2, C: 12, N: 14, O: 16, F: 19, S: 32, Cl: 35, Br: 79, I: 127 };
export const SLOWED = 1500; const REACH = 0.34;
/** How many swings a second a bond makes on the glass. */
export const swings = wave => wave / SLOWED;

/** { step(seconds) } moves the atoms and the places to touch of `scene`; `reach` scales how far. */
export function shaker(scene, list, reach = 1) {
  const g = scene.graph; const rest = Float64Array.from(scene.p); const homes = scene.sites.map(s => [...s.at]);
  const all = list.map(({ bond, wave }) => { const s = siteOf(g, bond); if (s?.kind !== 'bond') throw new Error(`vibrate: no bond "${bond}"`); const u = [0, 1, 2].map(d => rest[s.b * 3 + d] - rest[s.a * 3 + d]); const L = Math.hypot(...u); const ma = 1 / MASS[g.atoms[s.a].el]; const mb = 1 / MASS[g.atoms[s.b].el]; return { ...s, u: u.map(v => v / L), a1: ma / (ma + mb), b1: mb / (ma + mb), f: swings(wave) }; });
  return {
    step(t) {
      scene.p.set(rest); for (const v of all) { const k = REACH * reach * 0.5 * Math.sin(2 * Math.PI * v.f * t); for (let d = 0; d < 3; d++) { scene.p[v.a * 3 + d] -= v.u[d] * k * v.a1; scene.p[v.b * 3 + d] += v.u[d] * k * v.b1; } }
      scene.sites.forEach((s, i) => { const by = n => [0, 1, 2].map(d => scene.p[n * 3 + d] - rest[n * 3 + d]); const m = s.kind === 'bond' ? by(s.a).map((v, d) => (v + by(s.b)[d]) / 2) : by(s.a); s.at = homes[i].map((v, d) => v + m[d]); });
    }
  };
}
