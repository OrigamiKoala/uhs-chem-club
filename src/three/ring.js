/**
 * ring.js — sharp near the player, plain beyond, and never the two in one place.
 *
 * WHY. Every world draws what is far off as a plainer copy, or not at all. Changing one for the other in one frame showed (a tree became another tree, bolts
 * appeared), so for a while the two were mixed, dot by dot, over a band of distance: then both were seen at once, one through the other, everything that
 * could change needed a second shader, which a first visit waited for, and the band was drawn twice. Now there is an edge: a circle round the player, that
 * goes where they go. Inside it the full copy is drawn, outside it the plain one, and a thing the edge runs across is part one and part the other.
 *
 * The graphics card does the cutting, from one number a corner of each triangle ("clip distance"): nothing is thrown away pixel by pixel, and the shader is
 * the same whether a thing is being cut, whole, or was never given a ring (its bounds are then wide open). So there is ONE shader for a material.
 * Where a card cannot do it (some phones), a thing changes whole as the edge reaches it.
 *
 *   `comesAt(object, { at, band, side })` when the world is built, `standAt(object, eye)` as the player moves: for whatever is shown or put away BY
 *                           DISTANCE. Never `visible = d < 40`.
 *   `cutList(mesh, lo, hi)`  for a list of instances (trees, plants), which is drawn between two distances; `copiesAt` says which lists a plant is on.
 */

import * as THREE from 'three';
import { NodeMaterial } from 'three/webgpu';
import { uniform, renderGroup, positionWorld, vec2, length, min, builtin, Fn } from 'three/tsl';
import { addPatch, hasPatch } from './gpu/patch.js';

/** Where the player stands (a mirror's camera and the sun's are somewhere else). Set by the stage before each draw. */
export const eyeAt = uniform(new THREE.Vector2()).setGroup(renderGroup);
/** The plain copy goes on this far inside the full one's edge (m): the corners the edge is worked out from are not the same on both, and no gap may show. */
export const LAP = 1.5;
const OPEN = new THREE.Vector2(-1e6, 1e6), _b = new THREE.Vector2();

const RINGS = new WeakMap(); // object -> its ring
const LISTS = new WeakMap(); // a list of instances -> the distances it is drawn between
const ringOf = m => { for (let n = m; n; n = n.parent) { const r = RINGS.get(n); if (r) return r; } return null; };

/** Between which distances `object` is drawn. */
export function boundsOf(object, out = _b) {
  const list = LISTS.get(object); if (list) return out.copy(list);
  const r = object && ringOf(object); if (!r || r.whole) return out.copy(OPEN);
  return r.side > 0 ? out.set(-1e6, r.at) : out.set(r.at - LAP, 1e6);
}
const bounds = uniform(new THREE.Vector2(-1e6, 1e6)).onObjectUpdate(({ object }) => boundsOf(object));

/* ------------------------------------------------------------------ the cut, in the shader */

let cutting = true;
/** What the stage's renderer can do (false: things change whole). */
export function setCutting(on) { cutting = on; }
const CUT = new WeakSet(); // builders at work on a material that is cut
const patch = { key: 'ring', share: '', setup(builder) { CUT.add(builder); } };
const clip = NodeMaterial.prototype.setupHardwareClipping;
NodeMaterial.prototype.setupHardwareClipping = function (builder) {
  clip.call(this, builder);
  if (!CUT.has(builder) || builder.hardwareClipping || !builder.isAvailable('clipDistance')) return;
  // (three asks for it while it is writing the vertex shader; here nothing is being written yet, and it would be put down to no shader.)
  const stage = builder.shaderStage; builder.shaderStage = 'vertex';
  try { builder.enableHardwareClipping(1); } finally { builder.shaderStage = stage; }
  builder.stack.addToStack(Fn(() => {
    const d = length(positionWorld.xz.sub(eyeAt));
    builtin(builder.getClipDistance()).element(0).assign(min(d.sub(bounds.x), bounds.y.sub(d)));
  })());
};
/** WebGL has to be told, for each thing drawn, that its shader gives a clip distance. */
export function installCut(renderer) {
  const backend = renderer?.backend;
  if (!backend) return;
  if (backend.isWebGPUBackend) { setCutting(Boolean(renderer.hasFeature?.('clip-distances'))); return; }
  setCutting(Boolean(backend.extensions?.get?.('WEBGL_clip_cull_distance')));
  const { state } = backend; if (!state?.setMaterial || state._cuts) return;
  state._cuts = true;
  const set = state.setMaterial.bind(state);
  state.setMaterial = (material, front, planes) => set(material, front, planes || (cutting && hasPatch(material, 'ring') ? 1 : 0));
}
const cuttable = m => m && !m.isShaderMaterial;
/** `material` can be cut by the ring. Before its shader is built: afterwards it is built again. */
export function cut(material) { for (const m of [].concat(material)) if (cuttable(m) && !hasPatch(m, 'ring')) addPatch(m, patch); return material; }
/** For the warm-up (gpu/renderer.js): what came late to a ring (a body, a bench's part) gets its cut before its shader. */
export function dressRinged(meshes) { for (const m of meshes) if (m.isMesh && ringOf(m)) cut(m.material); }

/* ------------------------------------------------------------------ things */

/**
 * `o` is there by its distance from the player: `side` 1 comes in as they near, -1 is the plainer copy that goes. The edge lies at `at + band`: `at` is where the
 * full one is wanted, `band` how much sooner it stands, so that what changes is smaller. Say so when the world is built, once `o` stands where it will.
 */
export function comesAt(o, { at, band = 0, side = 1, dial = null }) {
  o.updateWorldMatrix(true, true);
  RINGS.set(o, { get at() { return dial ? dial.at : at + band; }, side, dial, box: new THREE.Box3().setFromObject(o), whole: false });
  o.traverse(m => { if (m.isMesh) cut(m.material); });
  return o;
}
/**
 * A distance that is turned while the player looks on, for what is only ready after they could have seen it (a region of Thornmere still being built): the
 * plain copy stands whole at `SHUT`, and the edge then runs out from the player to its place. Both copies are given the same dial.
 */
export const SHUT = -1e4;
export const makeDial = (at = SHUT) => ({ at });
export function turnDial(dial, at) { dial.at = at; }
/** Has `o` been given a ring (for checks and callers that have two kinds)? */
export const hasRing = o => RINGS.get(o) || null;
export const inRing = m => Boolean(ringOf(m));
/** Is `o` put away for its distance alone, and will it stand there when the player is near? (Not a region that is still being laid.) */
export const comesNear = o => { const r = RINGS.get(o); return Boolean(r && r.side > 0 && r.at > 0); };
/** A caller may look again only once the player has gone this far (m). */
export const SLACK = 1;
/** Each frame, or whenever the player has moved `SLACK`: is any of `o` there for an eye at `p`? `seen` false: a wall hides it. */
export function standAt(o, p, seen = true) {
  const r = RINGS.get(o), b = r.box, near = Math.hypot(Math.max(b.min.x - p.x, 0, p.x - b.max.x), Math.max(b.min.z - p.z, 0, p.z - b.max.z));
  r.whole = false;
  let show = seen;
  if (show && !cutting) show = r.side > 0 ? near < r.at : near >= r.at;
  else if (show && r.side > 0) show = near < r.at + SLACK;
  else if (show) show = Math.hypot(Math.max(p.x - b.min.x, b.max.x - p.x), Math.max(p.z - b.min.z, b.max.z - p.z)) > r.at - LAP - SLACK;
  if (o.visible !== show) o.visible = show;
  return show;
}
/** For what walks about: where it stands now, `r` metres round (x, z). Before `standAt`. */
export function ringAt(o, x, z, r) { const b = RINGS.get(o).box; b.min.set(x - r, b.min.y, z - r); b.max.set(x + r, b.max.y, z + r); }
/** `o` there whole, whatever its distance. */
export function standWhole(o) { const r = RINGS.get(o); if (r) r.whole = true; if (!o.visible) o.visible = true; }

/**
 * A square of a world's plant (`economy.js`): its full copy and its plain one take turns at `at.near`, its small parts come in at `at.mid` and `at.fine`.
 * `reach` shortens it all on a lesser machine. A square with one copy only is always there.
 */
export function ringSquare(q, at, band, reach = 1) {
  for (const set of ['near', 'far', 'mid', 'fine']) {
    if (!q[set] || (set === 'near' && !q.far) || (set === 'far' && !q.near)) continue;
    const shown = q[set].visible; q[set].visible = true;
    // (Two copies share one edge.)
    comesAt(q[set], { at: at[set === 'far' ? 'near' : set] * reach, band: band[set === 'far' ? 'near' : set] * reach, side: set === 'far' ? -1 : 1 }); q[set].visible = shown;
  }
}
/** Both copies of a square, and what is hidden is hidden whole. */
export function standSquare(q, p, seen = true) {
  for (const set of ['near', 'far', 'mid', 'fine']) { const o = q[set]; if (!o) continue; if (RINGS.has(o)) standAt(o, p, seen); else if (o.visible !== seen) o.visible = seen; }
}
/** Every square of `list` at its plain copy, whole, for a mirror's picture; returns what puts them back. */
export function plainCopies(list) {
  const back = [];
  for (const { near, far } of list) {
    if (!near?.visible || !far) continue;
    const was = far.visible, r = RINGS.get(far), whole = r?.whole; near.visible = false; far.visible = true; if (r) r.whole = true;
    back.push(() => { near.visible = true; far.visible = was; if (r) r.whole = whole; });
  }
  return () => { for (const f of back) f(); };
}

/* ------------------------------------------------------------------ lists of instances */

/** `mesh`, a list of instances, is drawn between `lo` and `hi` metres from the player: a full copy to its edge, a plain one from it. */
export function cutList(mesh, lo = 0, hi = Infinity) { LISTS.set(mesh, new THREE.Vector2(lo > 0 ? lo - LAP : -1e6, Math.min(hi, 1e6))); cut(mesh.material); return mesh; }
const NEAR = [0], FAR = [1], BOTH = [0, 1];
/** Which copies of a thing `r` metres wide each way at `d` metres are to be on their lists, for an edge at `at`: 0 the full one, 1 the plain one. */
export const copiesAt = (d, r, at) => (!cutting ? (d < at ? NEAR : FAR) : d + r < at - LAP ? NEAR : d - r > at ? FAR : BOTH);
