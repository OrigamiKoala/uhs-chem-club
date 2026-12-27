/**
 * lanternfall/works/index.js — Lanternfall's big works, all of them: built once, added to the scene, moved each frame.
 *
 * Each builder takes the world and hands back `{ groups, update?, light? }`. Where each stands and why: `docs/plans/lanternfall-grand-works.md`.
 */

import * as THREE from 'three';
import { buildLighthouse } from './lighthouse.js';
import { buildRopeway } from './ropeway.js';
import { buildPower } from './power.js';
import { buildWreck } from './wreck.js';
import { buildCamp } from './camp.js';
import { buildLake } from './lake.js';
import { buildSummit } from './summit.js';
import { buildDish } from './dish.js';

const BUILDERS = [buildLighthouse, buildRopeway, buildPower, buildWreck, buildDish, buildCamp, buildLake, buildSummit];

/**
 * The works' own materials, outdoors. `look` is the colour the finished surface has on average: the tint is worked out from it and from the mean
 * of the scan the material wears (`initSurfaces`), because white paint on a dark scan needs a tint above one.
 */
export const WORK_MATERIALS = {
  // Painted iron, boards and logs.
  ironRed: { look: 0xa04a36, metalness: 0.15, skin: 'plate', bump: 0.9, streaks: 0.3 },
  ironWhite: { look: 0xd6d4c8, metalness: 0.05, skin: 'plate', bump: 0.8, streaks: 0.35 },
  ironBlack: { look: 0x3a4044, metalness: 0.3, skin: 'plate', bump: 0.8 },
  ironGrey: { look: 0x8d979c, metalness: 0.4, skin: 'plate', bump: 0.8 },
  rustOut: { look: 0x7a5038, metalness: 0.2, skin: 'pipe', bump: 1 },
  boardWhite: { look: 0xc9c5b8, skin: 'timber', bump: 0.8, side: 2 },
  trimWhite: { look: 0xe2dfd4, skin: 'timber', bump: 0.4 },
  paintRedOut: { look: 0x8e4234, skin: 'timber', bump: 0.7 },
  paintGreenOut: { look: 0x54705f, skin: 'timber', bump: 0.7 },
  logOut: { look: 0x776c62, skin: 'timber', bump: 1.1 },
  verdigris: { look: 0x7fa896, metalness: 0.15, skin: 'plate', bump: 0.9, streaks: 0.4, side: 2 },
  brassOut: { look: 0xc29a4c, metalness: 0.75, skin: 'floor', bump: 0.25 },
  // The airship's fabric: doped cotton, silvered. Flags.
  envelope: { look: 0xb4b6b0, metalness: 0.1, skin: 'sacking', scale: 1.8, bump: 0.35, side: 2 },
  duralumin: { look: 0xa3aaac, metalness: 0.5, skin: 'floor', bump: 0.25 },
  insulator: { look: 0x7d4a34, skin: 'plate', bump: 0.2 },
  dishWhite: { look: 0xd9dad4, metalness: 0.05, skin: 'plate', bump: 0.35, scale: 1.4, side: 2 },
  sackOut: { look: 0x9a8a68, skin: 'sacking', scale: 0.8, bump: 0.8 },
  rubberOut: { look: 0x23272a, skin: 'rubber', bump: 0.6 },
  flagCloth: { look: 0xc4502c, skin: 'sacking', scale: 0.9, bump: 0.4, side: 2 }
};
/** What moves cannot wear a skin laid from the world (it would slide over it): these read the parts' own uvs. Also what stands in a room. */
export const MOVING_MATERIALS = {
  gearRed: { look: 0xa84a34, metalness: 0.15 }, gearSteel: { look: 0x9aa3a8, metalness: 0.45 }, gearWhite: { look: 0xd2d0c6, metalness: 0.05 },
  gearDark: { look: 0x363c40, metalness: 0.35 }, brass: { look: 0xd0a24e, metalness: 0.85, skin: 'floor' }
};

/** Set a dressed material's tint so that its surface comes out `look` on average. */
export function tintTo(mat, look) {
  const mean = new THREE.Color(mat.userData.skinMean ?? 0xffffff), want = new THREE.Color(look);
  mat.color.setRGB(want.r / Math.max(mean.r, 0.02), want.g / Math.max(mean.g, 0.02), want.b / Math.max(mean.b, 0.02));
}

export function buildWorks(w) {
  const all = [];
  for (const make of BUILDERS) {
    const got = make(w);
    for (const g of got.groups) w.scene.add(g);
    all.push(got);
  }
  const movers = all.filter(a => a.update), lights = all.filter(a => a.light);
  return {
    all,
    update(t, dt, eye) { for (const m of movers) m.update(t, dt, eye); },
    light(on) { for (const l of lights) l.light(on); }
  };
}
