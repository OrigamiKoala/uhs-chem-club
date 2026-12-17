/**
 * verify-guide.mjs — Does the guide chevron turn before the player reaches a corner?
 *
 * The owner overshot corners because the chevron (`src/three/guide-arrow.js`) only turned once it
 * had passed the corner itself, a fraction of a second before the player got there at walking
 * pace. This walks a player along an L-shaped route at walking and sprint speed and requires the
 * chevron, and the plate's dial, to have swung well toward the next leg while the player still has
 * at least a second of travel before the corner, and to point straight along each leg away from
 * corners.
 *
 *   node tools/verify-guide.mjs
 */
import { installDomShim } from './lib/dom-shim.mjs';
installDomShim({ tier: 'T4' });
const THREE = await import('three');
const { GuideArrow } = await import('../src/three/guide-arrow.js');

let failed = 0;
const check = (ok, msg) => {
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${msg}`);
  if (!ok) failed++;
};
const deg = r => (r * 180) / Math.PI;

// North 60 m along +z, then a right-angle turn onto +x for 30 m (a left turn: facing +z, +x is on the left).
const ROUTE = [[0, 0], [0, 60], [30, 60]];
const CORNER_Z = 60;

for (const [name, speed] of [['walking', 7.6], ['sprinting', 12.6]]) {
  console.log(`${name} at ${speed} m/s`);
  const g = new GuideArrow();
  // The shim's DOM does not parse markup: stand in a plate that keeps what is set on it.
  const els = {};
  const el = () => ({ attrs: {}, textContent: '', setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k] ?? null; } });
  g.chip = { hidden: true, querySelector: sel => (els[sel] ||= el()) };
  g.show(new THREE.Scene(), ROUTE, { label: 'Bench' });
  const cam = new THREE.PerspectiveCamera();
  const dt = 1 / 60;
  let t = 0, onLeg = null, early = null;
  // Walk up the first leg toward the corner.
  for (let z = 0; z < CORNER_Z; z += speed * dt) {
    cam.position.set(0, 1.6, z);
    cam.lookAt(0, 1.6, z + 1);
    g.update(cam, t);
    t += dt;
    const yaw = g.group.rotation.y;          // 0 = along +z (first leg), +90° = along +x (next leg)
    const secondsToCorner = (CORNER_Z - z) / speed;
    if (onLeg === null && z > 5 && secondsToCorner > 3) onLeg = yaw;
    if (early === null && secondsToCorner <= 1.0) {
      const rot = g.chip?.querySelector('.voyage-guide-chev')?.getAttribute('transform') || '';
      const dial = Number((rot.match(/rotate\((-?[\d.]+)\)/) || [])[1]);
      early = { yaw, dial };
    }
  }
  check(onLeg !== null && Math.abs(deg(onLeg)) < 3, `points along the first leg away from the corner (${deg(onLeg ?? NaN).toFixed(1)}°)`);
  check(early && deg(early.yaw) >= 35, `has swung toward the next leg 1 s before the corner (${deg(early?.yaw ?? NaN).toFixed(1)}° of 90°)`);
  check(early && early.dial <= -20, `the plate's dial turns left 1 s before the corner too (${(early?.dial ?? NaN).toFixed(1)}°)`);
  // Round the corner and walk the second leg.
  let second = null;
  for (let x = 0; x < 20; x += speed * dt) {
    cam.position.set(x, 1.6, CORNER_Z);
    cam.lookAt(x + 1, 1.6, CORNER_Z);
    g.update(cam, t);
    t += dt;
    if (x > 2 && x < 6) second = g.group.rotation.y;
  }
  check(second !== null && Math.abs(deg(second) - 90) < 3, `points along the next leg after the corner (${deg(second ?? NaN).toFixed(1)}°)`);
  g.hide();
}

if (failed) {
  console.log(`\nverify-guide: ${failed} failed`);
  process.exit(1);
}
console.log('\nverify-guide: all passed');
