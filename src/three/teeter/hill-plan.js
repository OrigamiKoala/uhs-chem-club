/**
 * teeter/hill-plan.js — which of the land round the terraces is nobody's: `wild` is 1 where water may shape it and 0 on the terraces and under every work that
 * stands on the hill (the flowstone cascade, the reservoir, the brine main), so nothing built out there floats or sinks. Pure numbers.
 */
import { LEVEL, SHELF, TERRACE_Z, land } from './terrace-plan.js';

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

export function wild(x, z) {
  const dE = x - (SHELF.maxX + 5), dN = Math.abs(z) - (TERRACE_Z + 4);
  let w = Math.max(smooth(0, 34, dE), smooth(0, 34, dN));
  if (w <= 0) return 0;
  // The flowstone cascade climbs the gully behind the shelf, and the reservoir stands at the aqueduct's head.
  w *= smooth(22, 40, Math.hypot(x - Math.max(96, Math.min(158, x)), z - 9));
  w *= smooth(18, 34, Math.hypot(x - Math.max(96, Math.min(124, x)), z + 50));
  if (x > -280 && x < 120) w *= smooth(5, 20, Math.abs(z - (150 + Math.sin(((110 - x) / 380) * 3) * 14)));
  return w;
}

/**
 * THE GULLY behind the shelf, where the spring comes out: brine has eaten a bay into the hill, its floor climbing at a third of the hill's slope to a headwall.
 * The flowstone pools (`cascade.js`) lie on that floor, deep enough to be pools.
 */
export function gully(x, z) {
  if (x < SHELF.maxX + 1 || x > 172) return 0;
  const d = x - SHELF.maxX - 1, wide = 23 - d * 0.08 + 2.5 * Math.sin(x * 0.13);
  const m = (1 - smooth(wide, wide + 13, Math.abs(z - 9))) * (1 - smooth(50, 72, d));
  return m > 0 ? Math.min(0, LEVEL[0] + 0.5 + d * 0.34 - land(x, z)) * m : 0;
}
