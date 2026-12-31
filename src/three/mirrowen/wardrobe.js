/**
 * mirrowen/wardrobe.js — Every material in Mirrowen: which scanned skin it wears (`skin.js`), the colour it is painted, and how much snow lies on it.
 *
 * A row is [colour, skin, metalness, snow, skin options]. The colour is what the surface comes out as: it is divided by the skin's own mean, so a red hull and
 * a white deckhouse are the same photographed paint under two tints. `snow` is how much of a face that looks up is covered (0 none; nothing under a roof is).
 */

import * as THREE from 'three';
import { wearSkin, SKIN_MEAN, applySnow, applyWeather, snowMaterial, applyHull, crystalMaterial } from './skin.js';

const HULL = { box: true, mixing: 0.4, drift: 0, bump: 0.45, soft: 0.8, upright: true };
/** How far each coat is drawn in toward its own mean: a harbour that is kept, not a wreck. A row's own `soft` wins. */
const SOFT = { paint: 0.72, worn: 0.66, rust: 0.3, deck: 0.35, plaster: 0.35, siding: 0.45, grey: 0.3 };
/** What has a direction is not turned to hide its repeat, only moved. */
const SHIFT = { deck: [0.5, 0.5], conc: [0.5, 0.3], ashlar: [0.5, 0.0] };
const dress = (m, skin, { streaks = 0, drift = 0.12, ...o } = {}) => applyWeather(wearSkin(m, skin, { drift: 0, upright: true, soft: SOFT[skin] || 0, ...(SHIFT[skin] ? { shift: SHIFT[skin] } : {}), ...o }), { drift, runs: streaks });
const SKINS = {
  // Stone, brick, plaster.
  granite: [0x8f8f8c, 'ashlar', 0, 0.95, { streaks: 0.25 }], ashlar: [0x7d7d7a, 'ashlar', 0, 0.9], concrete: [0x8d8d8a, 'conc', 0, 0.9, { streaks: 0.3 }], brick: [0x7a4638, 'brick', 0, 0.9, { shift: [0.5, 0.25], streaks: 0.2 }],
  brickDark: [0x553430, 'brick', 0, 0.9, { shift: [0.5, 0.25], streaks: 0.2 }], brickYellow: [0x94785a, 'brick', 0, 0.9, { shift: [0.5, 0.25], streaks: 0.25 }], rock: [0x5c5e60, 'rock', 0, 1], pot: [0x8c5038, 'plaster', 0, 1],
  plasterWhite: [0xc4c2b8, 'plaster', 0, 0.9, { streaks: 0.22 }], plasterOchre: [0xb48c4e, 'plaster', 0, 0.9, { streaks: 0.25 }], plasterRed: [0x8e4a38, 'plaster', 0, 0.9, { streaks: 0.25 }], plasterGrey: [0x8f938f, 'plaster', 0, 0.9, { streaks: 0.25 }], plasterBlue: [0x738893, 'plaster', 0, 0.9, { streaks: 0.25 }],
  slate: [0x454b50, 'slate', 0, 1, { shift: [0.5, 0.5] }],
  // Timber.
  timber: [0x7a6a56, 'grey', 0, 0.8, { shift: [0.5, 0.3] }], timberDark: [0x40362e, 'grey', 0, 0.8, { shift: [0.5, 0.3] }], boards: [0x82776a, 'siding', 0, 0.8, { shift: [0.5, 0.5], streaks: 0.2 }], siding: [0x7c5a3c, 'siding', 0, 0.8, { shift: [0.5, 0.5] }], grey: [0x7c7770, 'grey', 0, 0.85, { shift: [0.5, 0.3] }],
  sidingRed: [0x7c3428, 'siding', 0, 0.9, { shift: [0.5, 0.5] }], sidingOchre: [0xa8803f, 'siding', 0, 0.9, { shift: [0.5, 0.5] }], sash: [0xcfccc2, 'plaster', 0, 0.8, { bump: 0.4 }], doorRed: [0x6e2c22, 'grey', 0, 0.6, { shift: [0.5, 0.3] }], doorGreen: [0x33493f, 'grey', 0, 0.6, { shift: [0.5, 0.3] }],
  spar: [0x9a7444, 'grey', 0, 0.8, { bump: 0.4 }], log: [0x75604a, 'grey', 0, 0.9], bark: [0x3c3733, 'rock', 0, 0.35, { scale: 0.25 }], boat: [0xb5b7b0, 'siding', 0, 0.8, { shift: [0.5, 0.5], scale: 0.7 }],
  // Steel: painted, worn, rusted.
  steel: [0x868e90, 'worn', 0.45, 0.7], darkSteel: [0x33383b, 'worn', 0.3, 0.7, { scale: 0.8, soft: 0.85, rough: [0.35, 0.45] }], worn: [0x5c6367, 'worn', 0.4, 0.7], rusted: [0x674636, 'rust', 0.25, 0.7], holdSteel: [0x665244, 'rust', 0.2, 0.7], shipRust: [0x7a4c38, 'rust', 0.15, 0.7],
  shipWhite: [0xc6c9c4, 'paint', 0.05, 0.8, { streaks: 0.22 }], hullPlate: [0x7b8386, 'paint', 0.1, 0.8, { streaks: 0.3 }], deckPlate: [0x585c58, 'deck', 0.2, 0.92], grating: [0x5c6264, 'deck', 0.35, 0.8], tankSteel: [0x7f8c86, 'paint', 0.15, 0.7, { streaks: 0.25 }], hatch: [0x43525a, 'worn', 0.15, 0.95, { soft: 0.85, rough: [0.3, 0.5] }], railTop: [0xa3a6a6, 'plate', 0.8, 0.1],
  tankWhite: [0xc4c9c7, 'paint', 0.08, 0.8, { streaks: 0.2 }], tankGreen: [0x4a6a62, 'paint', 0.1, 0.8, { streaks: 0.25 }], ironGreen: [0x2e443d, 'worn', 0.2, 0.75], craneGreen: [0x4a6e60, 'worn', 0.15, 0.85], craneGrey: [0x6c7a82, 'worn', 0.2, 0.85], craneYellow: [0xb98a30, 'worn', 0.1, 0.85],
  mastPaint: [0xb89058, 'paint', 0.05, 0.6], railWhite: [0xc2c5c1, 'paint', 0.05, 0.6], funnelRed: [0x96352a, 'paint', 0.05, 0.7, { streaks: 0.3 }], soot: [0x1d1d1d, 'worn', 0.1, 0.5], hullPaintRed: [0x8c2f25, 'worn', 0.1, 0.8], hullPaintBlack: [0x2a2e31, 'worn', 0.1, 0.8], hullPaintRust: [0x6e4736, 'rust', 0.1, 0.8],
  sheet: [0x76837f, 'sheet', 0.25, 0.95, { shift: [0.5, 0.0], streaks: 0.2 }], roofSheet: [0x69767a, 'sheet', 0.25, 1, { shift: [0.5, 0.0], streaks: 0.25 }], zinc: [0x7f878a, 'worn', 0.4, 1], locoBlack: [0x24272a, 'worn', 0.2, 0.75], locoGreen: [0x2d4d3c, 'worn', 0.1, 0.8], wagonRed: [0x743629, 'grey', 0, 0.8, { shift: [0.5, 0.3] }], wagonGrey: [0x5f6668, 'grey', 0, 0.8, { shift: [0.5, 0.3] }],
  verdigris: [0x6d9c8a, 'worn', 0.1, 0.7, { streaks: 0.35 }], paintRed: [0x8e2f22, 'paint', 0.1, 0.7], paintYellow: [0xc09540, 'worn', 0.1, 0.4], paint2: [0xdadad2, 'paint', 0, 0.7], brass: [0xb08d4c, 'worn', 0.85, 0.3, { scale: 0.5, bump: 0.35, rough: [0.65, 0] }], copper: [0xb5714a, 'worn', 0.85, 0.3, { scale: 0.5, bump: 0.35, rough: [0.65, 0] }],
  // Cargo.
  coal: [0x202124, 'rock', 0, 0.25, { scale: 0.35 }], sackcloth: [0x9a8868, 'plaster', 0, 0.8, { scale: 0.4, bump: 1.3 }]
};
/** The ships' sides: [paint, foot, how the ship lies, options]. */
const HULLS = {
  hullRed: [0x9a3226, 'worn', { foot: 0x1d2022, along: 'x', rust: 0.5 }], hullBlack: [0x30363a, 'worn', { foot: 0x74281e, along: 'z', rust: 0.7 }], hullRust: [0x4c5a58, 'worn', { foot: 0x5a2e22, along: 'x', water: -2.3, ice: 1.5, rust: 1.35 }],
  hullTug: [0x2f3c42, 'worn', { foot: 0x7a2f24, along: 'z', water: -3.6, dock: true, ice: 0, rust: 0.7 }], hullJammer: [0x34403c, 'worn', { foot: 0x6e3024, along: 'z', rust: 0.45 }], hullFar: [0x3a4246, 'worn', { foot: 0x5a2e22, along: 'x', water: -2.3, rust: 0.9 }]
};

const mean = name => new THREE.Color(SKIN_MEAN[name]);
const tint = (hex, name) => { const c = new THREE.Color(hex), m = mean(name); return new THREE.Color(Math.min(c.r / m.r, 3), Math.min(c.g / m.g, 3), Math.min(c.b / m.b, 3)); };

export function mirrowenMaterials() {
  const M = {}, std = o => new THREE.MeshStandardMaterial(o);
  for (const [k, [hex, skin, metal, snow, o = {}]] of Object.entries(SKINS)) { M[k] = dress(std({ color: tint(hex, skin), roughness: 1, metalness: metal }), skin, o); if (snow) applySnow(M[k], snow); }
  for (const [k, [hex, skin, o]] of Object.entries(HULLS)) M[k] = applyHull(wearSkin(std({ color: tint(hex, skin), roughness: 0.95, metalness: 0.05 }), skin, HULL), o);
  // A scanned thing carries its own colours.
  M.props = applySnow(wearSkin(std({ color: 0xffffff, roughness: 1, metalness: 0 }), 'props', { box: false, mixing: 0, drift: 0 }), 0.85);
  for (const [k, hex, rough, snow] of [['rope', 0x94805c, 0.95, 0.3], ['canvas', 0x6f6a58, 0.95, 0.4], ['sail', 0xb3a88e, 0.95, 0.4], ['rubber', 0x1c1d1e, 0.9, 0.7], ['insul', 0xc9c9c0, 0.82, 0], ['sack', 0xb9ab8a, 0.98, 0], ['salt', 0xdededa, 0.9, 0]]) { M[k] = std({ color: hex, roughness: rough, metalness: 0 }); if (snow) applySnow(M[k], snow); }
  M.drift = snowMaterial(); M.floe = snowMaterial({ dirt: 0.12 });
  M.ice = crystalMaterial({ deep: 0.25, snow: 0.9 }); M.iceDeep = crystalMaterial({ deep: 0.9, snow: 0.9 }); M.berg = crystalMaterial({ deep: 0.05, snow: 1 }); M.icicle = std({ color: 0xa9c6cf, roughness: 0.12, metalness: 0 }); M.icicle.envMapIntensity = 1.5;
  // Glass. Transparent materials are decals to the overlap check and are left out of a bake.
  M.glass = std({ color: 0xd5dfe2, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false });
  // What stands in the water laboratory's glass: water, and one blue copper solution let down further each time.
  for (const [k, hex, opacity] of [['testClear', 0xbfd0d4, 0.3], ['testFaint', 0xb9d6e0, 0.5], ['testPale', 0x9cc4d6, 0.6], ['testMid', 0x4f97bd, 0.78], ['testFull', 0x3479a8, 0.85], ['testDeep', 0x1f5f94, 0.9]]) M[k] = std({ color: hex, roughness: 0.1, metalness: 0, transparent: true, opacity, depthWrite: false });
  M.gaugeLiquid = std({ color: 0x9c5a1c, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.88, depthWrite: false }); M.leather = std({ color: 0x4a3423, roughness: 0.62, metalness: 0 });
  M.glassDark = std({ color: 0x0f1416, roughness: 0.16, metalness: 0.2 }); M.pane = std({ color: 0x12181b, roughness: 0.07, metalness: 0 }); M.pane.envMapIntensity = 1.4;
  M.case = std({ color: 0xe9ebe6, roughness: 0.5, metalness: 0.25 }); M.caseDark = std({ color: 0x2f353a, roughness: 0.55, metalness: 0.4 });
  // The laboratory's own: painted cupboards, a dark stone top, glazed tile, cloth, what has been spilt.
  M.joinery = dress(std({ color: tint(0x8f9c94, 'grey'), roughness: 1, metalness: 0 }), 'grey', { box: false, mixing: 0, soft: 0.86, bump: 0.6 }); M.oiled = dress(std({ color: tint(0x6b4a30, 'grey'), roughness: 1, metalness: 0 }), 'grey', { box: false, mixing: 0 });
  M.stone = dress(std({ color: tint(0x3a3d40, 'conc'), roughness: 1, metalness: 0 }), 'conc', { rough: [0.75, 0] });
  M.tile = std({ color: 0xb9bab2, roughness: 0.2, metalness: 0, vertexColors: true }); M.cloth = std({ color: 0x8d8878, roughness: 0.96, metalness: 0, side: THREE.DoubleSide }); M.steelBright = std({ color: 0xa9adae, roughness: 0.34, metalness: 0.9 });
  for (const [k, hex, rough, opacity] of [['spillBlue', 0x35607a, 0.85, 0.5], ['spillDark', 0x17150f, 0.22, 0.45]]) M[k] = std({ color: hex, roughness: rough, metalness: 0, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  // The one warm thing: an amber filament behind glass.
  M.lantern = std({ color: 0x5a4a38, emissive: 0xd99423, emissiveIntensity: 1.4, roughness: 0.6 });
  for (const [k, m] of Object.entries(M)) m.name = `mw:${k}`;
  return M;
}
/** The same surface laid by the mesh's own uvs, for a part that moves (one laid from the world would swim on it). */
export function movingCopy(key) {
  const row = SKINS[key]; if (!row) return null;
  const m = new THREE.MeshStandardMaterial({ color: tint(row[0], row[1]), roughness: 1, metalness: row[2] }); m.name = `mw:${key}:moving`;
  const { streaks, ...o } = row[4] || {};
  return wearSkin(m, row[1], { soft: SOFT[row[1]] || 0, ...o, box: false, mixing: 0 });
}
