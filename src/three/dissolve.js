/**
 * dissolve.js — one thing gives way to another without a jump.
 *
 * WHY. Every world draws what is far off as a plainer copy, or not at all, and changes it for the full one as the player comes near. The change
 * was made in one frame, and it showed: leaves sharpened, a tree became another tree, bolts and rails appeared (tools/pop-meter.mjs measures it).
 * Now the two are mixed pixel by pixel: a pattern of dots says which of the two a pixel shows, and the share of dots goes over from one to the
 * other. With TRAA the pattern turns each frame and is averaged away; without it, it is a fine grain for the moment the change lasts.
 *
 * Three ways, by what is changed:
 *   `comesAt(object, { at, band, side })` and `standAt(object, eye)`  for whatever is shown or put away BY DISTANCE (a square of the works, its bolts, a
 *                           bench): the share follows the distance of each point, over `band` metres either side of `at`. The change moves with the player and
 *                           takes as long as the walk through the band, and the object itself is only switched where none of it shows. Never `visible = d < 40`.
 *   `dissolveAt(material, …)`  the same for lists of instances (trees, plants), which list both copies in the band themselves.
 *   `fadeTo(object, show)`  over half a second, for what changes at a moment and not at a distance: a room whose door comes into view.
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
/* ------------------------------------------------------------------ over a walk */

const RINGS = new WeakMap(); // object -> its ring
const mixed = new Map(); // what stands in its band now -> its ring
const ringOf = m => { for (let n = m; n; n = n.parent) { const r = RINGS.get(n); if (r) return r; } return null; };
const ringable = m => m.isMesh && ![].concat(m.material).some(q => !q || q.isShaderMaterial);
const ringTwins = new WeakMap(); // material -> which band -> its twin
function ringDress(m, r) {
  if (Array.isArray(m)) return m.map(q => ringDress(q, r));
  if (!ringTwins.has(m)) ringTwins.set(m, new Map());
  const mine = ringTwins.get(m), k = r.dial ? `${r.dial.id}|${r.side}` : `${r.at}|${r.band}|${r.side}`;
  if (!mine.has(k)) { const t = dissolveAt(m, r); r.dial?.twins.add(t); m.addEventListener('dispose', () => { t.dispose(); r.dial?.twins.delete(t); mine.delete(k); }); mine.set(k, t); }
  return mine.get(k);
}
/**
 * `o` is there by its distance from the player: `side` 1 comes in as they near (all of it within `at - band`), -1 is the plainer copy that goes. Say so
 * when the world is built, once `o` stands where it will: its shaders are built with the world's. Returns `o`.
 */
export function comesAt(o, { at, band, side = 1, dial = null }) {
  o.updateWorldMatrix(true, true);
  RINGS.set(o, { get at() { return dial ? dial.at : at; }, band, side, dial, box: new THREE.Box3().setFromObject(o), worn: null });
  return o;
}
/**
 * A distance that is turned while the player looks on, for what is only ready after they could have seen it (a region of Thornmere still being built): the
 * plain copy stands whole at `SHUT`, and the change then runs out from the player to its place. Both copies are given the same dial.
 */
export const SHUT = -1e4;
let dials = 0;
export const makeDial = (band, at = SHUT) => ({ id: `dial-${++dials}`, at, band, twins: new Set() });
export function turnDial(dial, at) { if (dial.at === at) return; dial.at = at; for (const t of dial.twins) ownNumbers(t, 'dissolve-at', { from: at - dial.band, wide: 2 * dial.band }); }
/** Has `o` been given a ring (for checks and callers that have two kinds)? */
export const hasRing = o => RINGS.get(o) || null;
/** Is `o` put away for its distance alone, and will it stand there when the player is near? (Not a region that is still being laid.) */
export const comesNear = o => { const r = RINGS.get(o); return Boolean(r && r.side > 0 && r.at > 0); };
function wearRing(r, o, on) {
  if (Boolean(r.worn) === on) return;
  if (on) {
    r.worn = []; mixed.set(o, r);
    o.traverse(m => { if (!ringable(m) || ringOf(m) !== r || going.has(m) || m.userData.dissolve !== undefined) return; const real = m.material, t = ringDress(real, r); r.worn.push([m, real, t]); m.material = t; });
  } else { undressRing(r); r.worn = null; mixed.delete(o); }
}
/** (What was given another material meanwhile keeps it.) */
function undressRing(r) { for (const [m, real, t] of r.worn) if (m.material === t) m.material = real; }
/** A caller may look again only once the player has gone this far (m). */
export const SLACK = 1;
/** Each frame, or whenever the player has moved `SLACK`: how much of `o` is there for an eye at `p`. `seen` false: a wall hides it, and it is put away whole. */
export function standAt(o, p, seen = true) {
  const r = RINGS.get(o), b = r.box, near = Math.hypot(Math.max(b.min.x - p.x, 0, p.x - b.max.x), Math.max(b.min.z - p.z, 0, p.z - b.max.z)),
    far = Math.hypot(Math.max(p.x - b.min.x, b.max.x - p.x), Math.max(p.z - b.min.z, b.max.z - p.z));
  const inside = far <= r.at - r.band - SLACK, outside = near >= r.at + r.band + SLACK, show = seen && !(r.side > 0 ? outside : inside);
  wearRing(r, o, show && !inside && !outside);
  if (o.visible !== show) o.visible = show;
  return show;
}
/** For what walks about: where it stands now, `r` metres round (x, z). Before `standAt`. */
export function ringAt(o, x, z, r) { const b = RINGS.get(o).box; b.min.set(x - r, b.min.y, z - r); b.max.set(x + r, b.max.y, z + r); }
/** `o` there whole, whatever its distance. */
export function standWhole(o) { const r = RINGS.get(o); if (r) wearRing(r, o, false); if (!o.visible) o.visible = true; }
/** `o` whole, for a picture that shows its plain copies only (a world's `plainSquares`); returns what puts it back. */
export function whole(o) {
  const r = RINGS.get(o), worn = r?.worn;
  if (!worn) return () => {};
  undressRing(r); r.worn = null; mixed.delete(o);
  return () => { r.worn = worn; mixed.set(o, r); for (const [m, real, t] of worn) if (m.material === real) m.material = t; };
}
/**
 * For a mirror's picture, small and rippled: what is in its band is shown whole and its plainer copy not at all, so the water needs no shaders of its
 * own for it. Returns what puts all back.
 */
export function undissolved() {
  const back = [];
  for (const [o, r] of [...mixed]) { back.push(whole(o)); if (r.side < 0 && o.visible) { o.visible = false; back.push(() => { o.visible = true; }); } }
  return () => { for (const f of back.reverse()) f(); };
}
/**
 * A square of a world's plant (`economy.js`): its full copy and its plain one take turns at `at.near`, its small parts come in at `at.mid` and `at.fine`.
 * `reach` shortens it all on a lesser machine. A square with one copy only is always there.
 */
export function ringSquare(q, at, band, reach = 1) {
  for (const set of ['near', 'far', 'mid', 'fine']) {
    if (!q[set] || (set === 'near' && !q.far) || (set === 'far' && !q.near)) continue;
    const shown = q[set].visible; q[set].visible = true;
    comesAt(q[set], { at: at[set] * reach, band: band[set] * reach, side: set === 'far' ? -1 : 1 }); q[set].visible = shown;
  }
}
/** Both copies of a square, and what is hidden is hidden whole. */
export function standSquare(q, p, seen = true) {
  for (const set of ['near', 'far', 'mid', 'fine']) { const o = q[set]; if (!o) continue; if (RINGS.has(o)) standAt(o, p, seen); else if (o.visible !== seen) o.visible = seen; }
}
/** Every square of `list` at its plain copy, whole, for a mirror's picture; returns what puts them back. */
export function plainCopies(list) {
  const back = [];
  for (const { near, far } of list) { if (!near?.visible || !far) continue; const was = far.visible, dress = whole(far); near.visible = false; far.visible = true; back.push(() => { near.visible = true; far.visible = was; dress(); }); }
  return () => { for (const f of back) f(); };
}
/** For the warm-up: dress those of `meshes` that stand in a ring, whatever they wear now; returns what undresses them, or null. */
export function warmRinged(meshes) {
  const mine = meshes.filter(m => ringable(m) && ringOf(m) && !ringOf(m).worn && !going.has(m));
  if (!mine.length) return null;
  const was = mine.map(m => m.material);
  for (const m of mine) m.material = ringDress(m.material, ringOf(m));
  return () => mine.forEach((m, i) => { m.material = was[i]; });
}
export const inRing = m => Boolean(ringOf(m));
/** A world is being taken down: nothing of it is held here. */
export function forgetRings(scene) { for (const [o, r] of [...mixed]) { let n = o; while (n.parent) n = n.parent; if (n === scene || n === o) wearRing(r, o, false); } }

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
