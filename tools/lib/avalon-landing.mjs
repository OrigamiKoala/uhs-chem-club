/** avalon-landing.mjs — Where the 3D Avalon sets down on a built world, as `src/pixel/avalon.json` keeps it: metres to a tenth, heading in quarter turns. */
import { solveLanding, landingPrefsFor, localToWorld, RAMP_FOOT } from '../../src/three/ship-exterior.js';

const round = v => Math.round(v * 10) / 10 + 0;
export function landingOf(world) {
  const L = solveLanding(world, landingPrefsFor(world)), foot = localToWorld(L, RAMP_FOOT.x, 0, RAMP_FOOT.z);
  return { at: [round(L.x), round(L.z)], turn: ((Math.round(L.yaw / (Math.PI / 2)) % 4) + 4) % 4, foot: [round(foot.x), round(foot.z)] };
}
