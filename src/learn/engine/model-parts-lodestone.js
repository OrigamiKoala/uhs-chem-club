/**
 * model-parts-lodestone.js — Lodestone's 3D reward models (unit12): complex ions, ball-and-stick, in their real shapes.
 *
 *   { type: 'complex', metal: 'Fe', geom: 'oct' | 'tet' | 'sq', ligands: ['h2o', ...], caption }
 *   { type: 'complexes', items: [<complex spec without type>, ...], caption }   side by side
 *
 * Each ligand stands on its donor atom with its hydrogens on the side away from the metal: water bent (104.5°), ammonia a pyramid,
 * chloride one large ion. The metal ion is the large copper-brown sphere at the centre, bonded to every donor atom. Colours are the
 * benches': water's O red, ammonia's N blue, chloride green, hydrogen white.
 */

const INK = { metal: '#b88a5a', O: '#c2443a', N: '#6f8fb0', Cl: '#7fa04a', H: '#e8e2d4', C: '#55524c' };
const RAD = { metal: 0.5, O: 0.3, N: 0.3, Cl: 0.44, H: 0.17, C: 0.28 };
/** Metal-to-donor bond length, in model units: longer for chloride, a bigger ion. */
const BOND = { h2o: 1.35, nh3: 1.4, cl: 1.6, en: 1.4 };
const DONOR = { h2o: 'O', nh3: 'N', cl: 'Cl', en: 'N' };

const s3 = 1 / Math.sqrt(3);
export const GEOM_DIRS = {
  oct: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]],
  sq: [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]],
  tet: [[s3, s3, s3], [-s3, -s3, s3], [-s3, s3, -s3], [s3, -s3, -s3]]
};

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const norm = a => { const m = Math.hypot(...a) || 1; return scale(a, 1 / m); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Two unit vectors at right angles to `u` (and to each other). */
function sideways(u) {
  const ref = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const p = norm(cross(u, ref));
  return [p, cross(u, p)];
}

/** One complex ion, centred on `at`. */
function oneComplex(spec, at = [0, 0, 0]) {
  const spheres = []; const bonds = [];
  const dirs = GEOM_DIRS[spec.geom || 'oct'];
  spheres.push({ pos: at, r: RAD.metal, color: INK.metal, kind: spec.metal || 'metal' });
  (spec.ligands || []).forEach((id, i) => {
    const u = dirs[i]; if (!u || !id) return;
    const el = DONOR[id];
    const d = add(at, scale(u, BOND[id] || 1.4));
    spheres.push({ pos: d, r: RAD[el], color: INK[el], kind: el });
    bonds.push({ a: at, b: d, order: 1 });
    const [p, q] = sideways(u);
    // Hydrogens leaning away from the metal: two for water (bent), three for ammonia (a pyramid).
    const hs = id === 'h2o'
      ? [add(scale(u, 0.6), scale(p, 0.78)), add(scale(u, 0.6), scale(p, -0.78))]
      : id === 'nh3'
        ? [0, 1, 2].map(k => { const a = (k * 2 * Math.PI) / 3; return add(scale(u, 0.35), add(scale(p, 0.92 * Math.cos(a)), scale(q, 0.92 * Math.sin(a)))); })
        : [];
    for (const h of hs) {
      const hp = add(d, scale(norm(h), 0.96));
      spheres.push({ pos: hp, r: RAD.H, color: INK.H, kind: 'H' });
      bonds.push({ a: d, b: hp, order: 1 });
    }
  });
  return { spheres, bonds };
}

export function lodestoneModelParts(spec) {
  if (spec.type === 'complex') {
    const m = oneComplex(spec);
    return { spheres: m.spheres, bonds: m.bonds, rings: [], electrons: [], radius: 2.6 };
  }
  if (spec.type === 'complexes') {
    const items = spec.items || [];
    const gap = 5.2;
    const all = { spheres: [], bonds: [], rings: [], electrons: [], radius: 0 };
    items.forEach((it, i) => {
      const x = (i - (items.length - 1) / 2) * gap;
      const m = oneComplex(it, [x, 0, 0]);
      all.spheres.push(...m.spheres); all.bonds.push(...m.bonds);
      all.radius = Math.max(all.radius, Math.abs(x) + 2.6);
    });
    return all;
  }
  return null;
}
