/**
 * kits/rate-vessels.js — Quicklight's reaction vessels at `3D On` (the 3D reaction kit in driven mode, `vessel-drive.js`).
 *
 * The vessel (`kvessel`) and the lead-in clip (`lead`) draw a dark window with the reacting particles moving in it; their 3D was a glass box
 * with spheres. Now the window is the kit's glass with the same particles at the same places: in a vessel that names its reaction, an
 * orange reactant dot is the equation's first reactant and a blue product dot its first product (N₂O₅ and NO₂, H₂O₂ and H₂O), drawn as
 * their molecules; an intermediate, a catalyst ring and a clip's particles stay plain balls of their ink. A reaction in water has water in
 * the glass; a gas reaction is a sealed box. The curves beside the window stay flat.
 */

import { fixtureHandler } from './rate-registry.js';
import { drivenDress } from './vessel-drive.js';
import { parseEquation } from '../../engine/reactdata.js';
import { INK } from './rate-sim.js';

const A_COL = '#f0a030';
const B_COL = '#628786';
const SOLID_COL = '#9e845c';

// Letters standing for any substance (A, B, P, "products") are not formulas: their particles stay plain balls.
const GENERIC = /(^|[\s+→])(A|B|C|I|P|products)(?=$|[\s+→])/;

function speciesOf(f) {
  // A vessel that names its species (the pre-equilibrium run: NO, N₂O₂, O₂, NO₂) draws each ink as that molecule.
  const L = f.props?.speciesLabels;
  if (L && !f.props?.equation) {
    const plain = t => String(t || '').replace(/[₀-₉]/g, d => String(d.charCodeAt(0) - 0x2080));
    const byInk = { [A_COL]: L.a, [INK.I.toLowerCase()]: L.i, [INK.O.toLowerCase()]: L.o, [B_COL]: L.b };
    return d => { const sp = byInk[String(d.color).toLowerCase()]; return sp && !GENERIC.test(sp) ? plain(sp) : null; };
  }
  const eq = String(f.props?.equation || '');
  if (!eq || GENERIC.test(eq)) return () => null;
  let parsed;
  try { parsed = parseEquation(eq.replace(/\s*\(([^)]*)\)/g, '')); } catch { return () => null; }
  const a = parsed.lhs[0]?.f; const b = parsed.rhs[0]?.f;
  return d => { const c = String(d.color).toLowerCase(); return c === A_COL ? a : c === B_COL ? b : null; };
}

// The tank's top edge leans up the plate toward the camera, so a tall tank covers the title above its window. It is no
// taller than the room between the title and the window allows (and lower still under a row of settings).
function tankHeight(f, w) {
  const base = f.props?.changeDial || f.props?.twoStepDial || f.props?.twoStep?.mode === 'preeq' || Object.keys(f.props?.concDials || {}).length > 1 ? 5.0 : 7.5;
  const top = (f.at?.y ?? 0) - (f.size?.h ?? 0) / 2;
  const room = w.y - top - 3.4;
  const pr = f.props?.changeDial && f.dials?.change ? f.props.changeDial.presets[Math.round(f.dials.change.value) - 1] : null;
  const h = Math.max(3.2, Math.min(base, w.h * 0.42, f.kind === 'lead' ? base : room * 1.1));
  // "Larger vessel" visually expands the glass tank height so the extra volume reads in 3D as well as 2D.
  return pr?.bigger ? Math.min(h * 1.38, w.h * 0.48) : h;
}

// Under the bench's warm lamps the sky-blue product ink reads green in the glass, the same as the green ink beside it. In 3D the
// product's plain balls take a deeper blue that stays blue under that light, so they match the blue product curve.
const DEEP_B = '#3a78f0';
const ink3d = c => (String(c).toLowerCase() === B_COL ? DEEP_B : c);

const inWater = f => /aq|H₂O₂|H2O2/.test(String(f.props?.equation || ''));

const glass = drivenDress({
  windows: (f, state, found) => {
    const species = speciesOf(f);
    const wet = inWater(f);
    // The particle window is the panel at the left. The graph beside it also holds round dots (its marked points and half-life
    // markers), which must stay flat on the plot rather than stand up as particles in a second glass.
    // A vessel with a row of settings above it (or a tall window under a short title) gets a lower tank, so the top edge of the glass does not rise over the row or the title.
    // A lead clip's windows are all particle windows (the catalyst clip has two side by side), so it keeps every one.
    const left = Math.min(...found.map(w => w.x));
    return found.filter(w => f.kind === 'lead' || w.x <= left + 1).map(w => { const height = tankHeight(f, w); return {
      ...w, view: 'top', shape: 'tank', height, sealed: !wet, liquid: wet ? { level: 0.85 } : null,
      // Molecules are sized from the tank's height (`vessel-drive.js`), so a tank kept low keeps them as big as in a full one.
      species, ink: ink3d, molScale: 1.6 * Math.min(2.2, 7.5 / height), rings: true, spin: d => (String(d.color).toLowerCase() === SOLID_COL ? 0 : wet ? 0.6 : 1.8),
      // The solid's particles (a lump or a powder) rest on the vessel's floor.
      floorDots: d => String(d.color).toLowerCase() === SOLID_COL
    }; });
  }
});

for (const kind of ['kvessel', 'lead']) {
  const h = fixtureHandler(kind);
  if (h) h.dress3d = glass;
}
