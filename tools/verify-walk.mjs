/**
 * verify-walk.mjs — Can the player walk through anything solid, or sink through a floor?
 *
 * The walk (`src/three/fps-controls.js`) holds the player off two things: the colliders a world lists
 * by hand, and the solids `src/three/walk-grid.js` reads from the drawn scene. This check holds both
 * halves to the defects the owner found walking the ship and the Learn worlds:
 *
 *   1. THE WALK ITSELF, on a test scene: a thin wall stops a sprint at a slow frame rate (no stepping
 *      clean over it in one frame), a wall that is only drawn (no collider) stops the player, a low
 *      pad lifts the feet onto it instead of swallowing them, and a body that is already inside a
 *      solid is put out of it rather than left there.
 *   2. EVERY PLACE, built the way the stage builds it: the grid builds within budget; the spawn and
 *      every bench's approach mark are standable against the colliders AND the drawn solids; and every
 *      approach mark (every room and station, on the ship) is reachable on foot from the spawn.
 *
 *   node tools/verify-walk.mjs [ship|world ...]
 */
import { installDomShim } from './lib/dom-shim.mjs';

/** Processor time this script has used since `t0`, in ms. Not the clock on the wall: on a busy machine that measures the other programs. */
const cpuMs = t0 => { const u = process.cpuUsage(t0); return (u.user + u.system) / 1000; };
installDomShim({ tier: 'T4' });
const THREE = await import('three');
const { buildWalkGrid, isBodyMesh, markStanding } = await import('../src/three/walk-grid.js');
const { FpsControls } = await import('../src/three/fps-controls.js');
const { walkGridOf, blockedFor, BODY_R } = await import('./lib/walk-solids.mjs');
const { flood } = await import('./lib/world-shape-checks.mjs');

let failed = 0;
const check = (ok, msg) => {
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${msg}`);
  if (!ok) failed++;
};

const WORLDS = {
  tallow: 'TallowWorld', lanternfall: 'LanternfallWorld', ligar: 'LigarWorld', bellows: 'BellowsWorld',
  ember: 'EmberReachWorld', mirrowen: 'MirrowenWorld', kettle: 'KettleWorld', teeter: 'TeeterWorld',
  verdigris: 'VerdigrisWorld', brinewire: 'BrinewireWorld', quicklight: 'QuicklightWorld', lodestone: 'LodestoneWorld',
  thornmere: 'ThornmereWorld', cinderhalo: 'CinderHaloWorld', touchstone: 'TouchstoneWorld',
  world: 'WorldScene' // Erebus, the Charge Gardens campaign world
};
const pick = process.argv.slice(2);
const want = n => !pick.length || pick.includes(n);

/* ------------------------------------------------------------------ 1. the walk on a test scene */
if (!pick.length) {
  console.log('\nThe walk, on a test scene\n');
  const BOUNDS = { minX: -10, maxX: 10, minZ: -10, maxZ: 10 };

  // Walk the rig forward (−z) for `secs` at frame time `dt`; return the z positions it passed through.
  const walk = (ctl, secs, dt, sprint = true) => {
    ctl.moveForward = true;
    ctl.isSprinting = sprint;
    const zs = [];
    for (let t = 0; t < secs; t += dt) { ctl.update(dt); zs.push(ctl.basePosition.z); }
    ctl.moveForward = false;
    return zs;
  };
  const rig = (ground = () => 0, colliders = [], grid = null) => {
    const cam = new THREE.PerspectiveCamera();
    cam.position.set(0, 1.6, 2);
    cam.lookAt(0, 1.6, -10);
    const ctl = new FpsControls(cam, null);
    ctl.setMode('world', ground, BOUNDS, colliders);
    ctl.setWalkGrid(grid);
    ctl.syncFromCamera();
    return ctl;
  };

  // A 4 cm listed wall across the path at z = 0, a sprint at 10 frames a second.
  {
    const ctl = rig(() => 0, [{ minX: -5, maxX: 5, minZ: -0.02, maxZ: 0.02 }]);
    const zs = walk(ctl, 3, 0.1);
    check(Math.min(...zs) > 0, `a sprint at 10 fps does not cross a 4 cm wall (closest ${Math.min(...zs).toFixed(2)} m)`);
  }

  // A drawn wall with no collider: the grid stops the player.
  {
    const scene = new THREE.Scene();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(10, 3, 0.05), new THREE.MeshStandardMaterial());
    wall.position.set(0, 1.5, 0);
    scene.add(wall);
    const grid = buildWalkGrid(scene, () => 0, BOUNDS);
    const ctl = rig(() => 0, [], grid);
    const zs = walk(ctl, 3, 1 / 60);
    check(Math.min(...zs) > 0, `a wall that is only drawn stops the walk (closest ${Math.min(...zs).toFixed(2)} m)`);
    const zs2 = walk(rig(() => 0, [], grid), 3, 0.1);
    check(Math.min(...zs2) > 0, 'and stops it at 10 fps too');
  }

  // A doorway: a wall with a 1.2 m gap under a header at 2.2 m; the player walks through the gap.
  {
    const scene = new THREE.Scene();
    const mat = new THREE.MeshStandardMaterial();
    for (const sx of [-1, 1]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 0.1), mat);
      side.position.set(sx * 2.6, 1.5, 0);
      scene.add(side);
    }
    const header = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.1), mat);
    header.position.set(0, 2.6, 0);
    scene.add(header);
    const grid = buildWalkGrid(scene, () => 0, BOUNDS);
    const zs = walk(rig(() => 0, [], grid), 3, 1 / 60);
    check(Math.min(...zs) < -2, `a doorway under a header is walked through (reached z ${Math.min(...zs).toFixed(2)})`);
  }

  // A 0.25 m pad: the feet stand on it, the eye rises with them.
  {
    const scene = new THREE.Scene();
    const pad = new THREE.Mesh(new THREE.BoxGeometry(6, 0.25, 6), new THREE.MeshStandardMaterial());
    pad.position.set(0, 0.125, -4);
    scene.add(pad);
    const grid = buildWalkGrid(scene, () => 0, BOUNDS);
    const ctl = rig(() => 0, [], grid);
    // About 6.7 m of walking (onto the middle of the pad), whatever the walking speed is.
    walk(ctl, 6.7 / ctl.walkSpeed, 1 / 60, false);
    for (let i = 0; i < 30; i++) ctl.update(1 / 60);
    const z = ctl.basePosition.z, eye = ctl.basePosition.y;
    check(z < -2 && Math.abs(eye - (0.25 + ctl.eyeHeight)) < 0.03,
      `a 25 cm pad is stepped onto, not sunk into (z ${z.toFixed(2)}, eye ${eye.toFixed(2)} m over bare ground)`);
  }

  // Already inside a drawn solid (a teleport, a world built while standing): put out of it.
  {
    const scene = new THREE.Scene();
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1, 1.2, 1), new THREE.MeshStandardMaterial());
    crate.position.set(0, 0.6, 2);
    scene.add(crate);
    const grid = buildWalkGrid(scene, () => 0, BOUNDS);
    const ctl = rig(() => 0, [], grid);
    ctl.update(1 / 60);
    check(!ctl.testCollision(ctl.basePosition.x, ctl.basePosition.z), 'a body found inside a drawn crate is put clear of it');
  }

  // Things a body does not meet: a canopy overhead, a kerb underfoot, a see-through haze.
  {
    const scene = new THREE.Scene();
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(4, 0.1, 4), new THREE.MeshStandardMaterial());
    canopy.position.set(0, 2.4, -3);
    const haze = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 0.2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.2 }));
    haze.position.set(0, 1.5, -6);
    scene.add(canopy, haze);
    const grid = buildWalkGrid(scene, () => 0, BOUNDS);
    check(grid.count === 0, `a canopy overhead and a haze are not solid (${grid.count} cells)`);
  }

  // A player standing still sees a still picture. An idle "breathing" sway once slid the view ~1.5 px up and down,
  // so thin edges landed on new pixels every frame and the world shimmered at rest (2026-12-16). Any drift at
  // all is more than gpu/post.js counts as standing still (0.1 mm, 10 µrad a frame), which keeps the jitter on.
  {
    const ctl = rig();
    ctl.reducedMotion = false;
    for (let i = 0; i < 120; i++) ctl.update(1 / 60); // settle onto the ground
    const p0 = ctl.camera.position.clone(), q0 = ctl.camera.quaternion.clone();
    let drift = 0, turn = 0;
    for (let i = 0; i < 600; i++) {
      ctl.update(1 / 60);
      drift = Math.max(drift, ctl.camera.position.distanceTo(p0));
      turn = Math.max(turn, ctl.camera.quaternion.angleTo(q0));
    }
    check(drift < 1e-4 && turn < 1e-5,
      `the view holds still while the player stands (10 s: ${(drift * 1000).toFixed(3)} mm, ${(turn * 1e6).toFixed(1)} µrad)`);
  }

  // A shortcut chord is not a step. Cmd+Shift+4 (a Mac screenshot) latched Shift as a held walk key, and the
  // bench let go of its view and dropped the camera. macOS sends no keyup for keys pressed under Cmd, so
  // letting go of Cmd must let go of everything.
  {
    const ctl = rig();
    ctl.enabled = true;
    const key = (code, mods = {}) => ({ code, key: code, preventDefault() {}, ...mods });
    ctl.onKeyDown(key('ShiftLeft', { metaKey: true }));
    ctl.onKeyDown(key('KeyS', { ctrlKey: true }));
    check(ctl.pressedKeys.size === 0, 'keys pressed with Cmd, Ctrl or Alt held are not walk keys');
    ctl.onKeyDown(key('KeyW'));
    ctl.onKeyUp({ code: 'MetaLeft', key: 'Meta' });
    check(ctl.pressedKeys.size === 0 && !ctl.moveForward, 'letting go of Cmd lets go of every held key');
    ctl.onKeyDown(key('ShiftLeft'));
    check(!ctl.isMoving(), 'Shift alone (sprint) does not count as moving, so a bench keeps its view');
    ctl.releaseKeys();
  }
}

// three gives every Sprite one shared quad; a teardown that disposes it frees it under every other sprite
// and the next draw fails ("writeBuffer ... parameter 1 is not of type 'GPUBuffer'").
{
  const { SPRITE_GEOMETRY } = await import('../src/three/gpu/renderer.js');
  let freed = false;
  const g = new THREE.Sprite().geometry;
  g.addEventListener('dispose', () => { freed = true; });
  g.dispose();
  check(g === SPRITE_GEOMETRY && !freed, 'the shared sprite quad survives a teardown that disposes it');
}

/* ------------------------------------------------------------------ 2. every place */

if (want('ship')) {
  console.log('\nThe ship\n');
  const { ShipInterior } = await import('../src/three/ship.js');
  const { SHIP_BOUNDS, SHIP_SPAWN, ROOMS } = await import('../src/three/ship-rooms.js');
  const { floodFill } = await import('./lib/reach.mjs');
  const ship = new ShipInterior(new THREE.Scene());
  const t0 = process.cpuUsage();
  const grid = walkGridOf(ship, { ship: true, bounds: SHIP_BOUNDS });
  const ms = cpuMs(t0);
  check(ms < 5000, `the collision map builds in ${ms.toFixed(0)} ms (${grid.count} solid cells)`);
  // Doors open as the player comes up to them, so reachability is against the ship without its doors.
  const blocked = blockedFor(ship.colliders, grid);
  check(!blocked(SHIP_SPAWN.pos[0], SHIP_SPAWN.pos[2]), 'the spawn is standable');
  // Flood at the walk's own resolution against the colliders and the grid together.
  const cells = new Set();
  const step = 0.15, key = (i, j) => `${i},${j}`;
  const si = Math.round(SHIP_SPAWN.pos[0] / step), sj = Math.round(SHIP_SPAWN.pos[2] / step);
  const queue = [[si, sj]];
  cells.add(key(si, sj));
  while (queue.length) {
    const [i, j] = queue.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di, nj = j + dj, x = ni * step, z = nj * step;
      if (cells.has(key(ni, nj)) || x < SHIP_BOUNDS.minX + BODY_R || x > SHIP_BOUNDS.maxX - BODY_R || z < SHIP_BOUNDS.minZ + BODY_R || z > SHIP_BOUNDS.maxZ - BODY_R) continue;
      if (blocked(x, z)) continue;
      cells.add(key(ni, nj));
      queue.push([ni, nj]);
    }
  }
  const reachable = (x, z, within = 0.6) => {
    for (const k of cells) {
      const [i, j] = k.split(',').map(Number);
      if (Math.hypot(i * step - x, j * step - z) <= within) return true;
    }
    return false;
  };
  void floodFill;
  // Every place the nav bar or a terminal puts the player (`SHIP_GRAPH`): standable and reachable.
  const { SHIP_GRAPH } = await import('../src/three/ship-graph.js');
  const nodes = SHIP_GRAPH.nodes || SHIP_GRAPH;
  for (const [key, node] of Object.entries(nodes)) {
    if (!node?.pos) continue;
    const [x, , z] = node.pos;
    check(!blocked(x, z) && reachable(x, z), `station ${key}: standable and reachable`);
  }
  for (const [id, r] of Object.entries(ROOMS)) {
    check(reachable(r.centre[0], r.centre[1], 1.2), `room ${id}: walkable to its middle`);
  }
  for (const t of ship.terminals || []) {
    const p = t.stand || t.standPos || null;
    if (p) check(reachable(p[0], p[p.length - 1]), `terminal ${t.id}: its standing spot is reachable`);
  }
}

for (const [name, cls] of Object.entries(WORLDS)) {
  if (!want(name)) continue;
  console.log(`\n${name}\n`);
  const mod = await import(`../src/three/${name}.js`);
  const w = new mod[cls](null);
  w.layForMap?.();
  // The stage reads the map from where the player comes in, when what is far off has been put away: nothing solid may be lost by it.
  {
    const solids = () => { let n = 0; const names = []; w.scene.traverse(o => { if (isBodyMesh(o)) { n++; names.push(o); } }); return { n, names }; };
    markStanding(w.scene);
    const all = solids(), s = Array.isArray(w.data.spawn) ? w.data.spawn : w.data.spawn.pos, p = new THREE.Vector3(...s), shown = [];
    w.scene.traverse(o => shown.push([o, o.visible]));
    try { w.showRooms?.(p); w.showSquares?.(p); } catch (e) { /* a world that needs its first frame before it can put things away */ }
    const left = new Set(solids().names), lost = all.names.filter(o => !left.has(o));
    for (const [o, v] of shown) o.visible = v;
    check(lost.length === 0, `what is put away by distance is still solid (${all.n} bodies)${lost.length ? `: ${lost.length} lost, ${lost.slice(0, 4).map(o => o.name || o.parent?.name).join(', ')}` : ''}`);
  }
  const t0 = process.cpuUsage();
  const grid = walkGridOf(w);
  const ms = cpuMs(t0);
  // Alone this takes 0.2-1.6 s. The bar is here for the blow-up class (a needle triangle once cost 15 s), not for milliseconds.
  check(ms < 10000, `the collision map builds in ${ms.toFixed(0)} ms (${grid.count} solid cells, ${grid.floorCount} raised-floor cells)`);
  const blocked = blockedFor(w.colliders, grid);
  const sp = Array.isArray(w.data.spawn) ? w.data.spawn : w.data.spawn.pos;
  check(!blocked(sp[0], sp[sp.length - 1]), 'the spawn is standable');
  const f = flood(w, { cell: 0.5, spawn: sp });
  const bad = [], cut = [];
  for (const s of w.data.sites) {
    const p = s.approachPos || s.pos;
    const x = p[0], z = p[p.length - 1];
    if (blocked(x, z)) bad.push(s.id);
    else if (!f.reachable(x, z, 0.75)) cut.push(s.id);
  }
  check(bad.length === 0, `every bench's approach mark is standable (${w.data.sites.length})${bad.length ? `: not ${bad.join(', ')}` : ''}`);
  check(cut.length === 0, `every approach mark is reachable on foot from the spawn${cut.length ? `: not ${cut.join(', ')}` : ''}`);
}

console.log(failed ? `\n${failed} walk check(s) failed\n` : '\nall walk checks passed\n');
process.exit(failed ? 1 : 0);
