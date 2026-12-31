/**
 * shadow-pace.js — a sun that never moves re-draws its shadow only when it must.
 *
 * Both walkable desert worlds keep one 2048 shadow map in a box that follows
 * the player, snapped to whole texels. Re-drawing every caster into it every
 * frame is paid for even while the player stands still and looks about, which
 * is most of the time spent at a pylon or a bench.
 */

/** A caster whose shader was not ready was left out of the last map (gpu/renderer.js): the map is drawn again until none is. */
let missed = false;
export function shadowMissed() { missed = true; }

/**
 * THE SUN DOES NOT MOVE, SO ITS SHADOWS ONLY CHANGE WHEN SOMETHING DOES.
 * Called once a frame by the world: the map is re-drawn when the shadow box
 * has moved (the player walked) or when the world says something that casts
 * is moving (`live`); otherwise it is re-drawn one frame in `every`, which
 * keeps a turning windsock or a player's own swinging view honest at a
 * fraction of the cost. A scene rendered WITHOUT this having run first — the
 * voyage draws the world from outside — always gets a fresh map, because the
 * flag is put back after every render (`holdShadowUntilAsked`).
 */
export function paceShadow(sun, moved, { live = false, every = 3 } = {}) {
  if (!sun.castShadow) return;
  sun.userData.shadowTick = ((sun.userData.shadowTick || 0) + 1) % every;
  const again = missed; missed = false;
  sun.shadow.autoUpdate = again || moved || live || !sun.shadow.map || sun.userData.shadowTick === 0 || castersMoved(sun);
}

/*
 * A CREW MEMBER'S SHADOW MOVES WITH THEM, NOT TWICE A SECOND.
 * Most worlds re-draw the map one frame in 30 while the player stands still, because it once held every caster in
 * the world. Since the bake (bake/runtime.js) the fixed scenery casts from its own map and the live one holds only
 * what can move: crew, movers, doors, bench parts. So a crew member walking past a standing player had a shadow that
 * jumped every half second (the flicker), while re-drawing the few live casters costs little. Now the map is re-drawn
 * on any frame where a live caster moved, appeared or went, and every other frame while an animated body (a skinned
 * mesh) casts; the list of live casters is re-read every LIST_EVERY frames.
 *
 * ONLY CASTERS IN OR NEAR THE MAP'S BOX COUNT. The map covers a box round the player; a crew member breathing or
 * walking 80 m away casts nothing into it, but counted all the same, so on a world with crew the map was redrawn every
 * other frame wherever the player stood (a steady GPU load for nothing). A caster counts while its bounding sphere is
 * within BOX_MARGIN of the box's sides as the map was last drawn; one walking out of it changes the sum once more, so
 * its shadow is cleared.
 */
const BOX_MARGIN = 4;
function nearBox(o, cam) {
  if (!cam?.isOrthographicCamera) return true;
  const v = cam.matrixWorldInverse.elements, e = o.matrixWorld.elements;
  // Identity: the map has never been drawn, so its box is not known yet.
  if (v[12] === 0 && v[13] === 0 && v[14] === 0 && v[0] === 1 && v[5] === 1) return true;
  const x = e[12], y = e[13], z = e[14];
  const lx = v[0] * x + v[4] * y + v[8] * z + v[12];
  const ly = v[1] * x + v[5] * y + v[9] * z + v[13];
  const g = o.geometry;
  const s = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]));
  const sph = g?.boundingSphere;
  const r = (sph ? sph.radius + Math.hypot(sph.center.x, sph.center.y, sph.center.z) : 2) * s + BOX_MARGIN;
  return lx > cam.left - r && lx < cam.right + r && ly > cam.bottom - r && ly < cam.top + r;
}
const LIST_EVERY = 180;
function sceneOf(o) { while (o.parent) o = o.parent; return o; }
function shown(o) { for (let n = o; n; n = n.parent) if (!n.visible) return false; return true; }
export function castersMoved(sun) {
  const scene = sceneOf(sun);
  if (!scene.isScene) return false;
  const st = sun.userData.casterPace || (sun.userData.casterPace = { list: [], age: LIST_EVERY, nKids: -1, h: NaN });
  if (++st.age >= LIST_EVERY || scene.children.length !== st.nKids) {
    st.age = 0;
    st.nKids = scene.children.length;
    st.list = [];
    scene.traverse(o => { if (o.castShadow && (o.isMesh || o.isLine || o.isPoints)) st.list.push(o); });
  }
  if (!st.list.length) return false;
  const cam = sun.shadow?.camera;
  let h = 0, animated = false;
  for (let i = 0; i < st.list.length; i++) {
    const o = st.list[i];
    if (!o.castShadow || !o.parent || !shown(o)) continue;
    // An instanced mesh's own position says nothing of where its instances stand: it always counts.
    if (!o.isInstancedMesh && !nearBox(o, cam)) continue;
    if (o.isSkinnedMesh) animated = true;
    const e = o.matrixWorld.elements;
    h += (i + 1.5) * (e[0] * 1.3 + e[2] * 2.1 + e[5] * 2.9 + e[8] * 3.7 + e[12] * 5.3 + e[13] * 7.1 + e[14] * 9.7);
    if (o.isInstancedMesh) h += (i + 1) * (o.count * 1.37 + o.instanceMatrix.version * 0.71);
  }
  const changed = h !== st.h;
  st.h = h;
  // A body standing still and only breathing or gesturing: every other frame is enough to follow it.
  st.tick = (st.tick || 0) + 1;
  return changed || (animated && st.tick % 2 === 0);
}

/** Re-arm the shadow after each render of `scene`, so pacing only lasts one frame. */
export function holdShadowUntilAsked(scene, sun) {
  const prev = scene.onAfterRender;
  scene.onAfterRender = function (...args) {
    prev?.apply(this, args);
    sun.shadow.autoUpdate = true;
  };
}

/* --------------------------------------------------------------------------
   AN OPEN BENCH ONLY NEEDS A FRESH SHADOW WHILE SOMETHING ON IT MOVES.

   A deployed instrument used to hold the sun's map live for as long as it was
   open, which re-drew every caster in the world sixty times a second while the
   player read a prompt. What a bench adds to a world is everything in the scene
   the world did not put there itself: the instrument, the panel hardware, a
   boss. Those are fingerprinted once a frame (the pose of every node with a
   visible shadow caster under it, and the caster's geometry), and the map is
   held live only while the fingerprint is changing and for a moment after.
   -------------------------------------------------------------------------- */

/** Call once the world is built: everything in the scene now is the world's own. */
export function markWorldOwn(scene) {
  scene.userData.worldOwn = new WeakSet(scene.children);
}

let _h = 0;
let _n = 0;

function fingerprint(o) {
  if (!o.visible) return false;
  let has = false;
  const kids = o.children;
  for (let i = 0; i < kids.length; i++) if (fingerprint(kids[i])) has = true;
  if (o.castShadow && (o.isMesh || o.isLine || o.isPoints) && o.geometry) {
    has = true;
    const g = o.geometry;
    const pos = g.attributes.position;
    _h += g.id * 0.618 + (pos ? pos.version * 0.37 : 0) + (g.drawRange.count === Infinity ? 0 : g.drawRange.count * 0.11);
    if (o.isInstancedMesh) _h += o.count * 1.37 + o.instanceMatrix.version * 0.71;
  }
  if (!has) return false;
  const k = ++_n;
  if (o.matrixAutoUpdate) {
    const p = o.position, q = o.quaternion, s = o.scale;
    _h += k * (p.x * 1.13 + p.y * 2.29 + p.z * 3.71 + q.x * 5.03 + q.y * 7.19 + q.z * 11.3 + q.w * 13.7 + s.x * 17.9 + s.y * 19.1 + s.z * 23.3);
  } else {
    const e = o.matrix.elements;
    for (let i = 0; i < 16; i++) _h += k * (i + 1.5) * e[i];
  }
  return true;
}

/**
 * True while anything a bench brought into `scene` that casts a shadow is
 * moving, appearing or leaving, and for `hold` seconds after it stops. A scene
 * never marked with `markWorldOwn` always answers true.
 */
export function visitorsMoving(scene, delta, hold = 0.3) {
  const own = scene.userData.worldOwn;
  if (!own) return true;
  _h = 0;
  _n = 0;
  const kids = scene.children;
  for (let i = 0; i < kids.length; i++) {
    const o = kids[i];
    if (own.has(o) || o.isCamera) continue;
    fingerprint(o);
  }
  const pace = scene.userData.visitorPace || (scene.userData.visitorPace = { h: NaN, rest: 0 });
  if (_h !== pace.h) {
    pace.h = _h;
    pace.rest = 0;
    return true;
  }
  pace.rest += delta > 0 ? delta : 0;
  return pace.rest < hold;
}
