/**
 * brinewire/plant.js — The ramp's, the adit's and the gallery's lamps, and `PLANT_BUILDERS`: everything on the barrage besides its walls and its rooms'
 * machinery, one module to a structure.
 *
 * Each builder takes the world and returns a Group in the WORLD frame (or null), with `userData.colliders` in the world frame where a player could touch
 * it (discs `{ x, z, r }`, boxes `{ minX, maxX, minZ, maxZ }`). What moves is `noMerge` and handed back as a mover (`userData.movers`:
 * `{ update(t) }`). The far country is `phys: 'ambient'`: it is the horizon, not a place.
 *
 * ONLY LAMPS ARE LIT: a lamp is a `lampMark` (kettle/kit.js) the world pools; nothing here owns a light.
 * NO SIGN STANDS ON THE BARRAGE: nothing here carries lettering.
 */

import * as THREE from 'three';
import { kitFor } from '../kettle/kit.js';
import { buildDeck, buildSwitchyard } from './deck.js';
import { buildDredger } from './dredger.js';
import { buildRoad } from './road.js';
import { buildHall } from './hall.js';
import { buildRooms } from './rooms.js';
import { buildGrowth } from './growth.js';
import { buildLines } from './lines.js';
import { buildFar } from './far.js';
import { buildTower } from './tower.js';
import { buildPier } from './pier.js';
import { buildSpillway } from './spillway.js';
import { GALLERY, FOOT, DECK, RAMP, ADIT, GALLERY_RECT, OUTFALLS } from './barrage-plan.js';

export { buildLampPost, buildLandingPad } from '../ember/plant.js';

/** The ramp's floor at z (both flights and the landing). */
export function rampFloor(z) {
  if (z >= RAMP.landS) return GALLERY + (DECK - 0.6 - GALLERY) * Math.min(1, (z - RAMP.landS) / (RAMP.top - RAMP.landS));
  if (z >= RAMP.landN) return GALLERY;
  return FOOT + (GALLERY - FOOT) * Math.max(0, (z - RAMP.foot) / (RAMP.landN - RAMP.foot));
}

/* ================================================================== lamps */

/**
 * The ramp's lamps on standards fixed to the kerb along its east edge, leaning out over the ramp; the adit's and the gallery's
 * pendants from their roofs. The kerb is built in 4 m lengths, each a hand's height over its own higher end.
 */
function buildWallLamps(w) {
  const k = kitFor(w), M = w.M;
  const g = new THREE.Group();
  g.name = 'wall-lamps';
  const pieceTop = (z) => {
    const from = z >= RAMP.landS ? RAMP.landS : z >= RAMP.landN ? RAMP.landN : RAMP.foot;
    const end = z >= RAMP.landN && z < RAMP.landS ? RAMP.landS : from + 4 * Math.ceil((z - from) / 4 + 1e-9);
    return rampFloor(Math.min(end, RAMP.top) - 1e-6) + 0.25;
  };
  for (const z of [56, 44, 32, 20, 8, -4, -16, -28, -40]) {
    const base = pieceTop(z), x = RAMP.maxX + 0.3;
    k.box(g, [0.24, 0.1, 0.24], M.darkSteel, [x, base + 0.05, z], null, false);
    k.box(g, [0.08, 3.1, 0.08], M.darkSteel, [x, base + 1.6, z]);
    k.bracketLamp(g, x, base + 2.95, z, [-0.7, 0], { intensity: 7, distance: 12 });
  }
  // The adit, and the gallery every 8 m, hung from the roof.
  const roofG = GALLERY + 4.4, roofA = GALLERY + 3.6;
  k.pendant(g, (ADIT.minX + ADIT.maxX) / 2, GALLERY + 2.9, (ADIT.minZ + ADIT.maxZ) / 2, roofA - 0.02, { intensity: 7, distance: 11 });
  const gx = (GALLERY_RECT.minX + GALLERY_RECT.maxX) / 2;
  for (let z = GALLERY_RECT.minZ + 3; z < GALLERY_RECT.maxZ - 1; z += 8) k.pendant(g, gx, GALLERY + 3.3, z, roofG - 0.02, { intensity: 7, distance: 11 });
  g.userData.colliders = [];
  return g;
}

/** Where the sluices and the turbines discharge, through the ramp's wall (z): `spillway.js`. */
export { OUTFALLS };

export const PLANT_BUILDERS = [buildWallLamps, buildDeck, buildSwitchyard, buildLines, buildFar, buildDredger, buildRoad, buildHall, buildTower, buildPier, buildSpillway, buildRooms, buildGrowth];

