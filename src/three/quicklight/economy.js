/**
 * quicklight/economy.js — How a refinery of three million triangles is drawn at the cost of one.
 *
 *   ONE COAT  A pipe's green and a stanchion's grey are the same photographed paint under two tints, so they are one material here, the tint carried by the
 *             vertices. What was a draw for every colour in a square is a draw for every skin.
 *   NEAR      Within `NEAR` metres a square is drawn as it was built, but for what is slight: handrails, flanges and valves come in at `MID`, bolts, rungs and
 *             gauge pins at `FINE`, each where it has grown to a pixel or two. They are drawn in one plain coat, a draw a square.
 *   FAR       Past it the square changes to a plainer copy of itself: every rod and pipe few-sided, vessels at half their facets, boxes square-edged, and what is
 *             thinner than a hand left out.
 *
 * It runs once, when the world has been built, over what `structure()` made (`forge.js` keeps each part's cut in its merged mesh when `ctx.keepParts` is set).
 * What is hidden as one object (a room's fittings) or lies past the plant stays one object and only has its coats joined.
 */

import * as THREE from 'three';
import { Pile, spender } from '../scan/pile.js';
import { fadeTo, putAt, willFade } from '../dissolve.js';

export const NEAR = 40, MID = 31, FINE = 21;
const SMALL = 20;

const V = new THREE.Vector3();

const apart = (a, b) => Math.hypot(Math.max(a.minX - b.maxX, 0, b.minX - a.maxX), Math.max(a.minZ - b.maxZ, 0, b.minZ - a.maxZ));

/** Join the coats and cut the plant into squares. Leaves `world.squares` for `showSquares`. */
export function economise(world) {
  const { scene, coats, t4, lite } = world, CELL = lite ? 60 : 40, own = g => world.own(g), squares = new Map(), small = new Map(), gone = [], nm = new THREE.Matrix3();
  const coatOf = (m, range = 'near') => coats[range].get(m) || coats.near.get(m) || { mat: m, c: null };
  scene.updateMatrixWorld(true);
  const spend = spender(scene);
  const pile = (map, x, z, size, set, mat, cast) => {
    const i = Math.floor(x / size), j = Math.floor(z / size), k = `${i},${j}`; let q = map.get(k); if (!q) map.set(k, q = { rect: { minX: i * size, maxX: (i + 1) * size, minZ: j * size, maxZ: (j + 1) * size }, sets: { near: new Map(), far: new Map(), mid: new Map(), fine: new Map() }, box: new THREE.Box3() });
    const id = `${mat.uuid}|${cast ? 1 : 0}`; let p = q.sets[set].get(id); if (!p) q.sets[set].set(id, p = { mat, cast, pile: new Pile() }); return p.pile;
  };
  const joinInPlace = group => {
    const piles = new Map(), inv = group.matrixWorld.clone().invert(), took = [];
    for (const o of group.children) {
      if (!o.isMesh || !o.geometry.userData.parts || o.userData.moves || o.children.length) continue;
      const { mat, c } = coatOf(o.material); if (!c) continue;
      const m = inv.clone().multiply(o.matrixWorld), g = o.geometry, id = `${mat.uuid}|${o.castShadow}|${o.receiveShadow}`; nm.getNormalMatrix(m); if (!piles.has(id)) piles.set(id, { mat, like: o, pile: new Pile() });
      piles.get(id).pile.take(g, 0, g.attributes.position.count, 0, g.index ? g.index.count : 0, m, nm, c); took.push(o);
    }
    for (const { mat, like, pile: p } of piles.values()) { const m = p.mesh(mat, `${group.name}:${mat.name}`, own); m.castShadow = like.castShadow; m.receiveShadow = like.receiveShadow; if (like.userData.phys) m.userData.phys = like.userData.phys; if (like.userData.probed) m.userData.probed = true; group.add(m); }
    for (const o of took) spend(o.geometry);
    gone.push(...took);
  };

  const groups = []; scene.traverse(o => { if (o.isGroup && o.children.some(m => m.isMesh && m.geometry.userData.parts)) groups.push(o); });
  for (const group of groups) {
    let whole = false; for (let n = group; n && n !== scene; n = n.parent) if (n.userData.noMerge || n.userData.phys) whole = true;
    if (whole) { joinInPlace(group); continue; }
    for (const o of group.children) {
      const g = o.geometry, parts = g?.userData.parts; if (!o.isMesh || !parts || o.material.transparent || o.userData.moves) continue;
      const near = coatOf(o.material), off = coatOf(o.material, 'far'), close = coatOf(o.material, 'fine'), m = o.matrixWorld, cast = o.castShadow || Boolean(near.c); nm.getNormalMatrix(m); let v = 0, i = 0;
      for (const p of parts) {
        const disc = p.line && p.long < p.line[2] * 1.2, wide = disc ? p.thin : p.long;
        const fine = p.thin < 0.035 || wide < 0.13, slight = p.thin < 0.09 || wide < 0.3 || (disc && wide < 0.55), k = v + (p.v >> 1);
        V.fromBufferAttribute(g.attributes.position, k).applyMatrix4(m); const x = V.x, z = V.z;
        const little = slight && close.c, to = little ? pile(small, x, z, SMALL, fine ? 'fine' : 'mid', close.mat, cast && !fine) : pile(squares, x, z, CELL, 'near', near.mat, cast), c = little ? close.c : near.c;
        // A flange or a jacket's lap is a disc: its edge is what is seen, and a dozen sides are enough for it.
        if (disc && p.i > 120) to.rod(p.line[0], p.line[1], p.line[2], m, nm, c, p.thin > 0.7 ? 20 : 12); else to.take(g, v, p.v, i, p.i, m, nm, c);
        if (!slight && (!lite || p.thin > 0.15)) { const f = pile(squares, x, z, CELL, 'far', off.mat, cast); if (p.line) f.rod(p.line[0], p.line[1], p.line[2], m, nm, off.c, !lite ? undefined : p.line[2] > 0.24 ? 7 : p.line[2] > 0.11 ? 5 : 4); else if (p.grid && Math.max(p.grid[0], p.grid[1]) > 8) f.sparse(g, v, p.grid, m, nm, off.c);
          // A box with eased edges is its six faces, which are laid first.
          else if (p.v === 96 && p.i === 132) f.take(g, v, 24, i, 36, m, nm, off.c); else f.take(g, v, p.v, i, p.i, m, nm, off.c); }
        v += p.v; i += p.i;
      }
      spend(g); gone.push(o);
    }
  }
  // The kerbs' rails and the steel of the refinery's own shells, laid a square at a time already.
  for (const o of [...(scene.getObjectByName('refinery')?.children || [])]) {
    const near = coats.near.get(o.material), g = o.geometry; if (!near || !g.attributes.uv || o.children.length) continue;
    g.computeBoundingBox(); g.boundingBox.getCenter(V).applyMatrix4(o.matrixWorld); const x = V.x, z = V.z; nm.getNormalMatrix(o.matrixWorld);
    for (const [set, k] of [['near', near], ['far', coatOf(o.material, 'far')]]) pile(squares, x, z, CELL, set, k.mat, true).take(g, 0, g.attributes.position.count, 0, g.index ? g.index.count : 0, o.matrixWorld, nm, k.c);
    spend(g); gone.push(o);
  }
  // What is too small to see past its range is never drawn where nobody comes that close.
  for (const [k, q] of small) for (const [set, reach] of [['mid', MID], ['fine', FINE]]) if (!world.plan.openVols.some(v => apart(v.rect, q.rect) < reach + 2)) q.sets[set].clear();
  for (const o of gone) o.parent.remove(o);

  const lay = (map, out, small = false) => { for (const [k, q] of map) { const e = { rect: q.rect }; for (const set of ['near', 'far', 'mid', 'fine']) { if (!q.sets[set].size) continue; const g = new THREE.Group(); g.name = `works-${set}@${k}`; g.userData.noMerge = true; if (set === 'far') g.userData.phys = 'ambient'; else if (set !== 'fine') g.userData.baked = true; if (small) g.userData.walkThrough = true; for (const { mat, cast, pile: p } of q.sets[set].values()) { const m = p.mesh(mat, `${set}@${k}:${mat.name}`, own); m.castShadow = m.userData.cast = Boolean(t4 && cast); m.receiveShadow = Boolean(t4); if (set === 'far') m.userData.phys = 'ambient'; else if (set !== 'fine') m.userData.baked = true; g.add(m); } g.visible = set !== 'far'; scene.add(willFade(g)); e[set] = g; } out.push(e); } return out; };
  world.squares = lay(squares, []); world.smallSquares = lay(small, [], true);
}

const gap = (r, p) => Math.hypot(Math.max(r.minX - p.x, 0, p.x - r.maxX), Math.max(r.minZ - p.z, 0, p.z - r.maxZ));

/** Which copy of each square is drawn from `p`. A square already near stays so for another three metres, so standing on the line does not flicker. */
export function showSquares(world, p) {
  const reach = world.lite ? 0.35 : world.t4 ? 1 : 0.7;
  // Once the still scenery's shadow is in the baked sun map, the plain copies must not cast it a second time.
  if (world.bake && !world.squaresQuiet && world.squares?.some(q => q.near?.children.some(m => m.userData.cast && !m.castShadow))) { world.squaresQuiet = true; for (const q of world.squares) for (const m of q.far?.children || []) m.castShadow = false; }
  for (const q of world.squares || []) { const on = gap(q.rect, p) < NEAR * reach + (q.on ? 3 : 0); q.on = on; if (q.near) fadeTo(q.near, on || !q.far); if (q.far) fadeTo(q.far, !on); }
  for (const q of world.smallSquares || []) for (const [set, r] of [['mid', MID], ['fine', FINE]]) if (q[set]) { const on = q[`${set}On`] = gap(q.rect, p) < r * reach + (q[`${set}On`] ? 2 : 0); if (world.under) putAt(q[set], false); else fadeTo(q[set], on); }
}

/** Every square at its plain copy, for the puddles' picture; returns what puts them back. */
export function plainSquares(world) {
  const swapped = (world.squares || []).filter(q => q.near?.visible && q.far);
  const was = swapped.map(q => q.far.visible);
  for (const q of swapped) { q.near.visible = false; q.far.visible = true; }
  return () => swapped.forEach((q, i) => { q.near.visible = true; q.far.visible = was[i]; });
}
