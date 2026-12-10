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

const A_COL = '#f0a030';
const B_COL = '#5cc8f0';
const SOLID_COL = '#9e845c';

// Letters standing for any substance (A, B, P, "products") are not formulas: their particles stay plain balls.
const GENERIC = /(^|[\s+→])(A|B|C|I|P|products)(?=$|[\s+→])/;

function speciesOf(f) {
  const eq = String(f.props?.equation || '');
  if (!eq || GENERIC.test(eq)) return () => null;
  let parsed;
  try { parsed = parseEquation(eq.replace(/\s*\(([^)]*)\)/g, '')); } catch { return () => null; }
  const a = parsed.lhs[0]?.f; const b = parsed.rhs[0]?.f;
  return d => { const c = String(d.color).toLowerCase(); return c === A_COL ? a : c === B_COL ? b : null; };
}

const inWater = f => /aq|H₂O₂|H2O2/.test(String(f.props?.equation || ''));

const glass = drivenDress({
  windows: (f, state, found) => {
    const species = speciesOf(f);
    const wet = inWater(f);
    return found.map(w => ({
      ...w, view: 'top', shape: 'tank', height: Math.min(10, w.h * 0.6), sealed: !wet, liquid: wet ? { level: 0.85 } : null,
      species, rings: true, spin: d => (String(d.color).toLowerCase() === SOLID_COL ? 0 : wet ? 0.6 : 1.8),
      // The solid's particles (a lump or a powder) rest on the vessel's floor.
      floorDots: d => String(d.color).toLowerCase() === SOLID_COL
    }));
  }
});

for (const kind of ['kvessel', 'lead']) {
  const h = fixtureHandler(kind);
  if (h) h.dress3d = glass;
}
