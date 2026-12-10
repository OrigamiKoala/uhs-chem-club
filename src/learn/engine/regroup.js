/**
 * engine/regroup.js — Which atom of which reactant particle becomes which atom of which product particle, when a reaction is drawn as
 * the reactants' own atoms regrouping. PURE: no DOM, no THREE. Used by the 3D reaction glass (`vessel3d.js`) and the flat particle
 * views (`table/kits/regroup-flat.js`), and held by `tools/verify-vessels.mjs`.
 *
 * A reaction only moves atoms from one partner to another: none is made and none is lost. A picture that obeys that has to say, for
 * each place in each product, which reactant atom fills it. The rule here is element by element: a product's places are filled first from
 * particles that already give it an atom (so one O₂ feeds neighbouring waters), then from the nearest particle with a spare atom of that
 * element, preferring a particle already broken open over a whole one. Its scarcest element is placed first, so a product takes its rare atom's partners along with it. A picture's counts may not balance (an unbalanced equation on the board, or counts rounded to a few particles): then some
 * places get no atom (null) and some atoms get no place.
 */

/**
 * `used`: `[{ atoms: [{el}], at: [x, y, z?] }]` the reactant particles a reaction takes apart. `made`: `[{ atoms: [{el}] }]` the product
 * particles. Returns `{ links, centres }`: `links[i][j]` the `[usedIndex, atomIndex]` that fills place `j` of product `i` (null where
 * none is left), `centres[i]` the mean position of the particles that feed product `i` (null if none does).
 */
export function regroupLinks(used, made) {
  const free = used.map(u => u.atoms.map(() => true));
  const links = []; const centres = [];
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + ((a[2] || 0) - (b[2] || 0)) ** 2;
  for (const m of made) {
    const feeds = new Set(); const row = m.atoms.map(() => null);
    let c = null;
    // The scarcest element first: the carbon of a CO₂ picks its CO, and the CO's own oxygen then goes with it.
    const spare = el => used.reduce((n, u, ui) => n + u.atoms.filter((a, ai) => free[ui][ai] && a.el === el).length, 0);
    const order = m.atoms.map((a, j) => [j, spare(a.el)]).sort((a, b) => a[1] - b[1] || a[0] - b[0]).map(x => x[0]);
    for (const j of order) {
      const at = m.atoms[j];
      let best = null; let bestD = Infinity;
      for (let ui = 0; ui < used.length; ui++) {
        const atoms = used[ui].atoms;
        for (let ai = 0; ai < atoms.length; ai++) {
          if (!free[ui][ai] || atoms[ai].el !== at.el) continue;
          const broken = free[ui].some(f => !f);
          const d = feeds.has(ui) ? -2 : broken ? -1 + ui * 1e-6 : c ? d2(c, used[ui].at) : ui;
          if (d < bestD) { bestD = d; best = [ui, ai]; }
          break;
        }
        if (bestD === -2) break;
      }
      if (best) {
        free[best[0]][best[1]] = false;
        feeds.add(best[0]);
        const pts = [...feeds].map(ui => used[ui].at);
        c = [0, 1, 2].map(i => pts.reduce((a, q) => a + (q[i] || 0), 0) / pts.length);
      }
      row[j] = best;
    }
    links.push(row); centres.push(c);
  }
  return { links, centres };
}

/**
 * The same, for pictures that draw whole molecules by formula: a molecule that is on both sides unchanged (a spectator, or a reactant
 * left over) is first paired whole with one of the same formula after the arrow, and travels across intact; the rest are regrouped atom
 * by atom. `before`, `after`: `[{ f, atoms: [{el}], at }]`. Returns `{ whole: [[beforeIndex, afterIndex]], links }` where `links[i]` is
 * null for an after molecule paired whole, else its places' `[beforeIndex, atomIndex]` (null where no atom is left).
 */
export function regroupMolecules(before, after) {
  const whole = [];
  const takenB = new Set(); const takenA = new Set();
  const leftF = new Map(); const rightF = new Map();
  for (const m of before) leftF.set(m.f, (leftF.get(m.f) || 0) + 1);
  for (const m of after) rightF.set(m.f, (rightF.get(m.f) || 0) + 1);
  // Only the surplus of a formula that appears on both sides is unchanged: 3 CO in, 1 CO out means 1 CO rode through.
  for (const [f, nA] of rightF) {
    let k = Math.min(nA, leftF.get(f) || 0);
    if (!k) continue;
    const bs = before.map((m, i) => i).filter(i => before[i].f === f).reverse();
    const as = after.map((m, i) => i).filter(i => after[i].f === f).reverse();
    while (k-- > 0) { const b = bs.shift(); const a = as.shift(); whole.push([b, a]); takenB.add(b); takenA.add(a); }
  }
  const usedIdx = before.map((_, i) => i).filter(i => !takenB.has(i));
  const madeIdx = after.map((_, i) => i).filter(i => !takenA.has(i));
  const plan = regroupLinks(usedIdx.map(i => before[i]), madeIdx.map(i => after[i]));
  const links = after.map(() => null);
  madeIdx.forEach((ai, k) => { links[ai] = plan.links[k].map(l => (l ? [usedIdx[l[0]], l[1]] : null)); });
  return { whole, links };
}
