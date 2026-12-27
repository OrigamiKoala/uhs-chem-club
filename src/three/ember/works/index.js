/**
 * ember/works/index.js — Ember Reach's great works, all of them: one plant, laid out the way the steam goes through it. Built once, added to the
 * scene, moved each frame.
 *
 * Drilled (`rig.js`), gathered down the terraces (`gather.js`), dried and quieted (`separators.js`), spent in the turbine hall, condensed
 * (`condenser.js`), cooled (`towers.js`), and the power sent out by the switchyard (in `yards.js`, with the garden, the exchangers and the other
 * yards). Round it: the station over the lava lake (`station.js`), the ropeway (`ropeway.js`), the sulphur works (`sulphur.js`), what the walk goes
 * past (`outfit.js`, `rooms.js`), the land's own structures (`stone.js`, `lava.js`), and the older landmarks made again (`landmarks.js`). Where each stands and why: `docs/plans/ember-grand-works.md`.
 *
 * A builder takes the works' own view of the world (`view` below) and hands back `{ groups, vents?, colliders?, update? }`.
 */

import * as THREE from 'three';
import { attribute, cameraViewMatrix, normalize, vec4 } from 'three/tsl';
import { addPatch } from '../../gpu/patch.js';
import { kit } from '../../lib/lite.js';
import { farHeight } from '../land-grid.js';
import { signMaterial } from './signs.js';
import { picture } from '../pictures.js';
import { buildTowers } from './towers.js';
import { buildRig } from './rig.js';
import { buildStation } from './station.js';
import { buildCondenser } from './condenser.js';
import { buildGather } from './gather.js';
import { buildStone } from './stone.js';
import { buildSulphur } from './sulphur.js';
import { buildYards } from './yards.js';
import { buildRopeway } from './ropeway.js';
import { buildOutfit } from './outfit.js';
import { buildRooms } from './rooms.js';
import { lavaRiverMaterial } from './lava.js';
import { buildSeparators } from './separators.js';

const BUILDERS = [buildRig, buildGather, buildSeparators, buildCondenser, buildTowers, buildStation, buildStone, buildSulphur, buildYards, buildRopeway, buildOutfit, buildRooms];

/**
 * The works' own materials. `look` is the colour the finished surface has on average; the tint is worked out from it and the mean of the scan the
 * material wears. `box: false` for what moves or is wound round: the skin follows the part and not the world.
 */
export const WORK_MATERIALS = {
  // Paint on steel, chipped and rusted through where the scan is.
  whiteP: { look: 0xcfcabc, skin: 'tallow:plate', metalness: 0.05, streaks: 0.3, ash: 0.45 },
  creamP: { look: 0xb9ad90, skin: 'tallow:plate', metalness: 0.05, streaks: 0.35, ash: 0.5 },
  greyP: { look: 0x868a88, skin: 'tallow:plate', metalness: 0.15, streaks: 0.3, ash: 0.5 },
  blackP: { look: 0x2c2d2d, skin: 'tallow:plate', metalness: 0.2, ash: 0.4 },
  greenP: { look: 0x55685a, skin: 'tallow:plate', metalness: 0.08, streaks: 0.25, ash: 0.35 },
  blueP: { look: 0x4a6377, skin: 'tallow:plate', metalness: 0.08, streaks: 0.3, ash: 0.4 },
  redP: { look: 0x95402c, skin: 'tallow:plate', metalness: 0.05, streaks: 0.35, ash: 0.35 },
  orangeP: { look: 0xb8662c, skin: 'tallow:plate', metalness: 0.05, streaks: 0.3, ash: 0.35 },
  yellowP: { look: 0xc49a35, skin: 'tallow:plate', metalness: 0.05, streaks: 0.3, ash: 0.3 },
  sheetR: { look: 0x8a8578, skin: 'sheet', mixing: 0, panels: 2, metalness: 0.25, streaks: 0.25, side: 2, ash: 0.35 },
  pipeSteel: { look: 0x6e5f54, skin: 'tallow:steel', metalness: 0.45, ash: 0.2 },
  // Zinc, lagging, finned tube.
  galv: { look: 0x9a9d9b, skin: 'panel', metalness: 0.45, rough: [0.8, 0.1], scale: 0.7, streaks: 0.2, ash: 0.45 },
  lagging: { look: 0xaeadA6, skin: 'clad', metalness: 0.55, rough: [0.9, 0], streaks: 0.14, ash: 0.4 },
  fins: { look: 0x777a78, skin: 'sheet', metalness: 0.4, scale: 0.35, ash: 0.4 },
  chequer: { look: 0x5b574f, skin: 'tallow:tread', metalness: 0.4, ash: 0.35 },
  // Concrete that has stood in steam for forty years, and the stone.
  tower: { look: 0x9a948a, skin: 'poured', scale: 2.4, bump: 0.9, streaks: 0.42, drift: 0.22, side: 2, ash: 0.15 },
  towerIn: { look: 0x54504a, skin: 'poured', scale: 2.4, bump: 0.9, streaks: 0.5, side: 2, ash: 0 },
  basalt: { look: 0x5d5751, skin: 'rock', scale: 0.7, bump: 1.4, rough: [0.3, 0.6], streaks: 0.2, ash: 0.5 },
  basaltR: { look: 0x4a423d, skin: 'boulder', scale: 6, bump: 1.6, rough: [0.4, 0.5], ash: 0.5 },
  slag: { look: 0x2f2b2a, skin: 'boulder', scale: 2.2, bump: 1.5, ash: 0.2 },
  terracotta: { look: 0x9a5a3c, skin: 'poured', scale: 0.8, bump: 0.7, streaks: 0.3, ash: 0.3 },
  insulator: { look: 0x6c3b28, skin: 'panel', metalness: 0, rough: [0.5, 0.08], ash: 0.2 },
  cable: { look: 0x35332f, skin: 'tallow:rubber', metalness: 0.3, ash: 0.1 },
  cuke: { look: 0x3c5524, skin: 'mud', scale: 0.12, rough: [0.45, 0.1], bump: 0.4, box: false, ash: 0 },
  leaf: { look: 0x47602f, skin: 'mud', scale: 0.3, side: 2, ash: 0 },
  canvasT: { look: 0x8c8064, skin: 'mud', scale: 0.5, bump: 0.4, side: 2, ash: 0.4 },
  blade: { look: 0x9a9c98, skin: 'tallow:steel', metalness: 0.6, box: false, side: 2, ash: 0.1 },
  // What moves.
  gearSteel: { look: 0x8f938f, skin: 'tallow:steel', metalness: 0.4, box: false, ash: 0 }, gearDark: { look: 0x35332f, skin: 'tallow:steel', metalness: 0.35, box: false, ash: 0 },
  gearYellow: { look: 0xc49a35, skin: 'tallow:plate', metalness: 0.05, box: false, ash: 0 }, gearRed: { look: 0x95402c, skin: 'tallow:plate', metalness: 0.05, box: false, ash: 0 },
  gearWhite: { look: 0xcfcabc, skin: 'tallow:plate', metalness: 0.05, box: false, ash: 0 }
};

/** Set a dressed material's tint so that its surface comes out `look` on average. */
function tintTo(mat, look) {
  const mean = new THREE.Color(mat.userData.skinMean ?? 0xffffff), want = new THREE.Color(look);
  mat.color.setRGB(want.r / Math.max(mean.r, 0.02), want.g / Math.max(mean.g, 0.02), want.b / Math.max(mean.b, 0.02));
}

/** The works' materials, for the world's own list (`initMaterials`). */
export function workMaterials(world) {
  const M = {};
  for (const [k, { look, skin, bump = 0.9, ...o }] of Object.entries(WORK_MATERIALS)) {
    M[k] = world.skinned(skin, { bump, mixing: 0.4, drift: 0.16, ...o });
    tintTo(M[k], look);
  }
  M.signs = signMaterial(); M.signs.userData.ashWanted = 0.3;
  M.lavaRun = lavaRiverMaterial();
  // Photographed leaves, cut out of their sheet (`EmberWorks.vine`); `onMap` is what they look like from above.
  M.vine = new THREE.MeshStandardMaterial({ map: picture('vine_c'), color: 0xfff6d8, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.62, metalness: 0, vertexColors: true });
  M.vine.userData.onMap = 0x47602f;
  // A leaf is thin enough that the light on one face comes through to the other: both are lit by the one normal.
  addPatch(M.vine, { key: 'em-vine', share: '', normal: () => normalize(cameraViewMatrix.mul(vec4(attribute('normal', 'vec3'), 0)).xyz) });
  M.pane = new THREE.MeshStandardMaterial({ color: 0xc9d2c8, roughness: 0.28, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.3 });
  return M;
}

/** The ground the works stand on, for whatever is strewn over the land to keep off (`scarps.js`). */
export const FOOTPRINTS = [
  [-98, -70, 78, 106], [-108, -86, -8, 74], [-137, -84, -26, -4], [-153, -86, -76, -22], [-200, -153, -76, -28], [-90, -52, -51, -34], [78, 124, -30, -4], [44, 82, -26, -16],
  [57, 73, -76, -59], [-26, -4, 22.5, 32], [-5, 44, 25, 32], [-19, -1, -1, 9.5], [23, 58, -1, 9.5], [-22, 16, -25, -14], [-64, -27, -27, -14.5], [-86, -63, 25, 44], [44, 60, 47, 57],
  [98, 133, 24, 45], [111, 143, 40, 50], [98, 111, 17, 28], [-69, -57, 13, 30], [67, 73, 19, 25], [21, 27, 19, 25], [-23, -17, 19, 25], [-52, -46, 19, 25], [52, 57, 26, 31], [9, 15, 19, 25], [30, 36, 46, 52], [-32, 28, -79, -72]
].map(([minX, maxX, minZ, maxZ]) => ({ minX, maxX, minZ, maxZ }));

/** The shared builder's names for Ember Reach's own materials. */
const ALIAS = { steelOut: 'darkSteel', paintRedOut: 'paintRed', trimWhite: 'whiteP' };

/** What a builder is handed: the world's materials, its ground as it is drawn, and where to leave lamps and things to free. */
export function worksView(w) {
  const M = { ...w.M };
  for (const [k, v] of Object.entries(ALIAS)) M[k] = w.M[v];
  // The ground as it is drawn: beyond the walk the land is the weathered grid's, not the plan's.
  const plan = { ...w.plan, landHeight: (x, z) => farHeight(x, z, w.plan.landHeight(x, z)) };
  return { M, plan, data: w.data, renderer: w.renderer, t4: w.t4, lamps: w.lamps, own: (...o) => w.own(...o) };
}
/** Build with the light kit on where the world is a light one, and leave it as it was. */
export function lightly(w, fn) { const was = kit.lite; kit.lite = Boolean(w.lite); try { return fn(); } finally { kit.lite = was; } }

export function buildWorks(w) {
  const view = worksView(w), all = lightly(w, () => BUILDERS.map(make => make(view)));
  for (const got of all) for (const g of got.groups) w.scene.add(g);
  const movers = all.filter(a => a.update);
  return {
    all,
    vents: all.flatMap(a => a.vents || []),
    colliders: all.flatMap(a => a.colliders || []),
    update(t, dt, eye) { for (const m of movers) m.update(t, dt, eye); }
  };
}
