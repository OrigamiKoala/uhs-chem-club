/**
 * dissolve.js — one thing gives way to another without a jump.
 *
 * WHY. Every world draws what is far off as a plainer copy, or not at all, and changes it for the full one as the player comes near. The change
 * was made in one frame, and it showed: leaves sharpened, a tree became another tree, bolts and rails appeared (tools/pop-meter.mjs measures it).
 * Now the two are mixed pixel by pixel: a pattern of dots says which of the two a pixel shows, and the share of dots goes over from one to the
 * other. With TRAA the pattern turns each frame and is averaged away; without it, it is a fine grain for the moment the change lasts.
 *
 * Two ways, by what is changed:
 *   `fadeTo(object, show)`  in place of `object.visible = show`: over half a second. For what is one object: a square of the works, a room.
 *   `dissolveAt(material, …)`  for lists of instances (trees, plants), where each thing stands at its own distance: a band of metres in which both
 *                           copies are listed, and the share follows the distance itself.
 *
 * A pixel thrown away costs the graphics card its early depth test, so neither is on a material all the time: both make a twin of it
 * (gpu/patch.js `twin`), worn only by what is changing. The twins are built with the world (`warmDressed`), so no change waits for a shader.
 */

import * as THREE from 'three';
import { uniform, renderGroup, screenCoordinate, positionWorld, vec2, fract, dot, clamp, length, select, Discard } from 'three/tsl';
import { twin, ownNumbers } from './gpu/patch.js';

/** Turned by the stage each frame while TRAA is there to average it (stage.js `draw`), still otherwise. */
export const dots = uniform(0).setGroup(renderGroup);
/** Where the player stands, for `dissolveAt`: a mirror's camera and the sun's are somewhere else. */
export const eyeAt = uniform(new THREE.Vector2()).setGroup(renderGroup);
const noise = () => fract(fract(dot(screenCoordinate.xy.add(dots.mul(5.588238)), vec2(0.06711056, 0.00583715))).mul(52.9829189));

/* ------------------------------------------------------------------ over a moment */

const SECONDS = 0.5;
/** 0 to 1: how much of a thing coming in is there; 1 to 2: the same for its partner going out, which shows the other dots. */
const share = uniform(1).onObjectUpdate(({ object }) => object?.userData.dissolve ?? 1);
const twins = new WeakMap();
const patch = {
  key: 'dissolve', share: 'moment',
  color: c => { const n = noise(); Discard(select(share.greaterThan(1), n.lessThan(share.sub(1)), n.greaterThanEqual(share))); return c; }
};
const dressed = m => { if (Array.isArray(m)) return m.map(dressed); if (!twins.has(m)) twins.set(m, twin(m, patch)); return twins.get(m); };

const going = new Map();
let instant = true;
/** The stage says each frame whether the player is walking about in the world (changes dissolve) or was just put there (they are made at once). */
export function dissolving(on) { instant = !on; if (instant) for (const [o, g] of [...going]) finish(o, g); }

function finish(o, g) {
  for (const [mesh, was] of g.meshes) { if (was.twin === mesh.material) mesh.material = was.real; delete mesh.userData.dissolve; }
  o.visible = g.show;
  going.delete(o);
}
function twinsBuilt(o) {
  let all = true;
  o.traverse(m => { if (m.isMesh && m.userData.willFade && !m.userData.fadeBuilt && ![].concat(m.material).some(q => !q || q.transparent)) all = false; });
  return all;
}
/** `object.visible = show`, over a moment. Call it as often as you like. */
export function fadeTo(o, show) {
  const g = going.get(o);
  if (g ? g.show === show : o.visible === show) return;
  // Its twins are built after the world is up (stage.js): until they are, it changes at once, since a twin without its shader draws nothing.
  if (instant || typeof document === 'undefined' || !twinsBuilt(o)) { if (g) finish(o, g); o.visible = show; return; }
  if (g) { g.show = show; g.k = 1 - g.k; return; }
  const meshes = new Map();
  o.traverse(m => {
    if (!m.isMesh || going.has(m) || m.userData.dissolve !== undefined || [].concat(m.material).some(q => !q || q.transparent || q.isShaderMaterial)) return;
    const real = m.material, t = dressed(real);
    meshes.set(m, { real, twin: t }); m.material = t;
  });
  const n = { show, k: 0, meshes };
  going.set(o, n); lay(n); o.visible = true;
}
/** `object.visible = show`, at once, whatever it was doing (it is out of sight, or the player has just been put there). */
export function putAt(o, show) { const g = going.get(o); if (g) { g.show = show; finish(o, g); } else o.visible = show; }
function lay(g) { for (const m of g.meshes.keys()) m.userData.dissolve = g.show ? g.k : 1 + g.k; }
/** Each frame. */
export function stepDissolves(dt) {
  for (const [o, g] of going) { g.k += Math.min(dt, 0.05) / SECONDS; if (g.k >= 1) finish(o, g); else lay(g); }
}
/** A thing that will be faded: say so when it is made, and its twins' shaders are built with the world's. Returns it. */
export function willFade(o) { o.traverse(m => { if (m.isMesh) m.userData.willFade = true; }); return o; }
/** For the warm-up (gpu/renderer.js): dress those of `meshes` that will be faded; returns what undresses them, or null when none will. */
export function warmDressed(meshes) {
  const mine = meshes.filter(m => m.userData.willFade && m.isMesh && !going.has(m) && m.userData.dissolve === undefined && ![].concat(m.material).some(q => !q || q.transparent));
  if (!mine.length) return null;
  const was = mine.map(m => m.material);
  for (const m of mine) m.material = dressed(m.material);
  return () => mine.forEach((m, i) => { m.material = was[i]; });
}

/* ------------------------------------------------------------------ over a band of distance */

/**
 * The twin of `material` for the near copy (`side` 1) or the far one (-1) of what changes over `at` metres from the player, give or take
 * `band`: together the two cover every pixel once. Both have to be listed for whatever reaches into the band (`inBand`).
 */
export function dissolveAt(material, { at, band, side }) {
  let own = null;
  const t = twin(material, {
    key: 'dissolve-at', share: `${side}`,
    color: c => {
      const gone = clamp(length(positionWorld.xz.sub(eyeAt)).sub(own.from).div(own.wide), 0, 1), n = noise();
      Discard(side > 0 ? n.lessThan(gone) : n.greaterThanEqual(gone));
      return c;
    }
  });
  own = ownNumbers(t, 'dissolve-at', { from: at - band, wide: 2 * band });
  return t;
}
/** Which copies of a thing `r` metres wide each way at `d` are drawn: 0 near alone, 1 far alone, 2 both, each dressed for the band. */
export const inBand = (d, r, at, band) => (d + r < at - band ? 0 : d - r > at + band ? 1 : 2);
