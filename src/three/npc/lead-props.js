/**
 * lead-props.js — the things a side lead has the player look at, choose between or work at (`src/npc/leads/`),
 * standing in the world. Built by `attach.js` (3D On with a renderer only) before the crew's walk grid, so each
 * prop's footprint is a wall to the crew and the player alike, as the mystery props are (`mystery/site.js`).
 *
 * Every look is built from primitives with the problem props' shared PBR materials (`mystery/props.js`
 * `makeKit`): no textures, so nothing uploads on the frame it first appears, and no light (`lamp-pool.js` is the
 * only light). What never moves is baked with `mergeStatic`.
 *
 * A look is `(kit) => { group, radius, height }`: built facing +z at the origin, `radius` its footprint (collider
 * and spot picker), `height` where [E] aims. Looks are listed in `LEAD_LOOKS` (read by `verify:leads`). World
 * builders add a look here only through their progress file ("For phase 3"); a world may also reuse one.
 */
import * as THREE from 'three';
import { mergeStatic } from '../materials/pbr-kit.js';
import { makeKit } from '../mystery/props.js';
import { leadsFor } from '../../npc/leads.js';

function box(g, kit, mat, [w, h, d], [x, y, z], rot = null) {
  const m = new THREE.Mesh(kit.own(new THREE.BoxGeometry(w, h, d)), mat);
  m.position.set(x, y, z);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return m;
}

function cyl(g, kit, mat, [rt, rb, h, seg], [x, y, z], rot = null) {
  const m = new THREE.Mesh(kit.own(new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
  m.position.set(x, y, z);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return m;
}

/**
 * A Guild register on its records cabinet: a riveted steel cabinet with a sloped reading top, a heavy ledger lying
 * open on it (leather boards, two page blocks, a cloth bookmark), and the cabinet's drawer pulls and corner guards.
 */
function ledger(kit) {
  const g = new THREE.Group();
  const steel = kit.paint(0x3d4440);
  const edge = kit.darkSteel();
  const leather = kit.mat('leather', () => new THREE.MeshStandardMaterial({ color: 0x4a2a1c, roughness: 0.75, metalness: 0 }));
  const paper = kit.mat('ledgerPaper', () => new THREE.MeshStandardMaterial({ color: 0xd8cfb4, roughness: 0.95, metalness: 0 }));
  const ribbon = kit.mat('ribbon', () => new THREE.MeshStandardMaterial({ color: 0x6e1f1a, roughness: 0.8, metalness: 0 }));
  // Cabinet: body on a plinth, two drawers with pulls, steel corner guards.
  box(g, kit, edge, [0.66, 0.06, 0.5], [0, 0.03, 0]);
  box(g, kit, steel, [0.62, 0.92, 0.46], [0, 0.52, 0]);
  for (const y of [0.32, 0.68]) {
    box(g, kit, edge, [0.54, 0.3, 0.012], [0, y, 0.236]);
    box(g, kit, kit.steel(), [0.14, 0.02, 0.03], [0, y + 0.06, 0.255]);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, kit, edge, [0.03, 0.92, 0.03], [sx * 0.305, 0.52, sz * 0.225]);
  // Sloped reading top, tipped toward the reader (+z).
  const tilt = -0.22;
  const top = new THREE.Group();
  top.position.set(0, 1.0, 0.02);
  top.rotation.x = -tilt;
  g.add(top);
  box(top, kit, steel, [0.66, 0.04, 0.5], [0, 0, 0]);
  box(top, kit, edge, [0.66, 0.05, 0.02], [0, 0.02, 0.25]);   // the lip the book rests on
  // The ledger, open: two boards, two page blocks bowed a little at the spine, a bookmark.
  box(top, kit, leather, [0.6, 0.012, 0.4], [0, 0.026, -0.01]);
  for (const sx of [-1, 1]) {
    box(top, kit, paper, [0.27, 0.035, 0.37], [sx * 0.145, 0.05, -0.01], [0, 0, sx * -0.05]);
  }
  box(top, kit, leather, [0.03, 0.05, 0.4], [0, 0.04, -0.01]);
  box(top, kit, ribbon, [0.012, 0.002, 0.22], [0.02, 0.07, 0.12]);
  mergeStatic(g);
  return { group: g, radius: 0.5, height: 1.0 };
}

/**
 * A platform scale at the stores with a ration crate on its deck: a steel deck on a low frame, a column with a
 * round dial head at the back, and a slatted wooden crate, lid pried off and leaning on it, foil packs inside.
 */
function rationScale(kit) {
  const g = new THREE.Group();
  const frame = kit.darkSteel();
  const deck = kit.steel();
  const wood = kit.wood();
  const slat = kit.mat('crateSlat', () => new THREE.MeshStandardMaterial({ color: 0x7a5b3a, roughness: 0.88, metalness: 0 }));
  const foil = kit.mat('ration', () => new THREE.MeshStandardMaterial({ color: 0x4d5236, roughness: 0.45, metalness: 0.35 }));
  const face = kit.mat('dialFace', () => new THREE.MeshStandardMaterial({ color: 0xd9d2bf, roughness: 0.6, metalness: 0 }));
  const stencil = kit.paint(0x1a1a18);
  // Scale: frame, deck with a raised rim, column and dial head.
  box(g, kit, frame, [1.1, 0.1, 0.9], [0, 0.05, 0]);
  box(g, kit, deck, [1.0, 0.03, 0.8], [0, 0.115, 0.02]);
  for (const sx of [-1, 1]) box(g, kit, frame, [0.03, 0.04, 0.8], [sx * 0.5, 0.15, 0.02]);
  box(g, kit, frame, [0.08, 1.05, 0.08], [0, 0.62, -0.42]);
  cyl(g, kit, frame, [0.17, 0.17, 0.07, 28], [0, 1.2, -0.42], [Math.PI / 2, 0, 0]);
  cyl(g, kit, face, [0.145, 0.145, 0.01, 28], [0, 1.2, -0.38], [Math.PI / 2, 0, 0]);
  box(g, kit, stencil, [0.01, 0.12, 0.006], [0.03, 1.22, -0.372], [0, 0, -0.6]);   // the needle
  // Crate on the deck: corner posts, side slats with gaps, a floor.
  const cw = 0.7, cd = 0.5, ch = 0.42, y0 = 0.13;
  const crate = new THREE.Group();
  crate.position.set(0, y0, 0.04);
  g.add(crate);
  box(crate, kit, wood, [cw, 0.02, cd], [0, 0.01, 0]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(crate, kit, wood, [0.04, ch, 0.04], [sx * (cw / 2 - 0.02), ch / 2, sz * (cd / 2 - 0.02)]);
  for (let i = 0; i < 3; i++) {
    const y = 0.07 + i * 0.13;
    for (const sz of [-1, 1]) box(crate, kit, slat, [cw, 0.1, 0.016], [0, y, sz * (cd / 2)]);
    for (const sx of [-1, 1]) box(crate, kit, slat, [0.016, 0.1, cd], [sx * (cw / 2), y, 0]);
  }
  // A painted band on the front slats where the stores stencil runs.
  box(crate, kit, stencil, [0.42, 0.05, 0.004], [0, 0.2, cd / 2 + 0.01]);
  // What is left inside: a few foil packs lying in the bottom.
  const packs = [[-0.2, -0.1, 0.2], [0.02, -0.08, -0.1], [0.2, 0.08, 0.35], [-0.08, 0.1, 1.1]];
  for (const [x, z, r] of packs) box(crate, kit, foil, [0.2, 0.05, 0.13], [x, 0.045, z], [0, r, 0]);
  // The lid, pried off, leaning against the crate's side on the deck.
  const lid = new THREE.Group();
  lid.position.set(cw / 2 + 0.1, 0.13, 0.04);
  lid.rotation.z = 0.32;
  g.add(lid);
  for (let i = 0; i < 4; i++) box(lid, kit, slat, [0.016, 0.5, 0.11], [0, 0.25, -0.18 + i * 0.12]);
  box(lid, kit, wood, [0.03, 0.04, 0.5], [0.012, 0.42, 0]);
  mergeStatic(g);
  return { group: g, radius: 0.75, height: 0.6 };
}

/** Every look a lead prop may have. */
export const LEAD_LOOKS = Object.freeze({ ledger, 'ration-scale': rationScale });

/** Footprints by look, for the checks and the spot picker (which have no renderer). */
export const LEAD_LOOK_RADIUS = Object.freeze({ ledger: 0.5, 'ration-scale': 0.75 });

/** A world's lead props, standing: `colliders` for the walk, `at(leadId, propId)` for [E]. */
export class LeadProps {
  constructor(world, key) {
    this.kit = makeKit(o => (typeof world.own === 'function' ? world.own(o) : o));
    this.group = new THREE.Group();
    this.group.name = 'lead-props';
    this.colliders = [];
    this.spots = new Map();   // `${leadId}/${propId}` -> { x, y, z, height }
    for (const lead of leadsFor(key)) {
      for (const [propId, p] of Object.entries(lead.props || {})) {
        const build = LEAD_LOOKS[p.look];
        if (!build) { console.error(`Lead prop ${lead.id}/${propId}: no look "${p.look}"`); continue; }
        const { group, radius, height } = build(this.kit);
        const [x, z] = p.pos;
        const y = world.getTerrainHeight(x, z);
        group.position.set(x, y, z);
        group.rotation.y = p.yaw || 0;
        group.name = `lead-prop:${lead.id}/${propId}`;
        this.group.add(group);
        this.colliders.push({ x, z, radius });
        this.spots.set(`${lead.id}/${propId}`, { x, y, z, height });
      }
    }
    world.scene.add(this.group);
  }

  at(leadId, propId) {
    return this.spots.get(`${leadId}/${propId}`) || null;
  }

  dispose() {
    this.group.removeFromParent();
  }
}
