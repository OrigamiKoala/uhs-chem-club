/**
 * lodestone/wardrobe.js — Every material in Lodestone: which scanned skin it wears (`skin.js`), the colour it is painted, and how dusty it is.
 *
 * A row is [colour, skin, metalness, dust, skin options]. The colour is what the surface comes out as: it is divided by the skin's own mean, so a green mill and
 * a grey bridge are the same photographed paint under two tints. `dust` is how much of a face that looks up the red dust covers.
 */

import * as THREE from 'three';
import { wearSkin, SKIN_MEAN, applyWear, rockMaterial, groundMaterial, oreMaterial, applyPadPaint } from './skin.js';
import { PAD } from './canyon-plan.js';

/** How far each coat is drawn in toward its own mean. A row's own `soft` wins. */
const SOFT = { paint: 0.45, worn: 0.35, rust: 0.15, deck: 0.2, grey: 0.2 };
/** What has a direction is not turned to hide its repeat, only moved. */
const SHIFT = { deck: [0.5, 0.5], conc: [0.5, 0.3], grey: [0.5, 0.3], sheet: [0.5, 0.0] };
const dress = (m, skin, dust, { streaks = 0, drift = 0.12, ...o } = {}) => applyWear(wearSkin(m, skin, { drift: 0, upright: true, soft: SOFT[skin] || 0, ...(SHIFT[skin] ? { shift: SHIFT[skin] } : {}), ...o }), { drift, runs: streaks, dust });
const SKINS = {
  // Concrete and timber.
  concrete: [0x958a80, 'conc', 0, 0.8, { streaks: 0.3 }], granite: [0x857a70, 'conc', 0, 0.8, { streaks: 0.2 }], timber: [0x7d6a55, 'grey', 0, 0.55], timberDark: [0x4a3c30, 'grey', 0, 0.55], deck: [0x75675b, 'deck', 0, 0.6], sash: [0x8e8377, 'grey', 0, 0.3],
  // Bare, rusted and painted steel.
  steel: [0x827c78, 'worn', 0.45, 0.6], darkSteel: [0x3a3735, 'worn', 0.3, 0.55, { scale: 0.8, soft: 0.6 }], castIron: [0x46413e, 'worn', 0.35, 0.5, { scale: 0.7, soft: 0.6, bump: 1.3 }], bright: [0xa7a29c, 'worn', 0.8, 0.2, { scale: 0.5, soft: 0.75, rough: [0.55, 0] }],
  rusted: [0x6a4636, 'rust', 0.2, 0.6], rust: [0x5c3a2c, 'rust', 0.2, 0.5], girder: [0x6f4a3c, 'worn', 0.2, 0.6, { streaks: 0.35 }], frame: [0x4d5a5a, 'worn', 0.2, 0.6, { streaks: 0.3 }], bridge: [0x5e6a63, 'worn', 0.2, 0.6, { streaks: 0.35 }],
  sheet: [0x8a7a6c, 'sheet', 0.2, 0.7, { streaks: 0.25 }], sheetRust: [0x7d503a, 'sheet', 0.12, 0.7, { streaks: 0.3 }], sheetGreen: [0x66786a, 'sheet', 0.12, 0.7, { streaks: 0.3 }], sheetWhite: [0xa89c8c, 'sheet', 0.1, 0.7, { streaks: 0.35 }],
  plant: [0x5c6f62, 'paint', 0.12, 0.6, { streaks: 0.3, scale: 0.8 }], drill: [0xa9752c, 'worn', 0.12, 0.6, { scale: 0.7, streaks: 0.2 }], paintYellow: [0xb98427, 'worn', 0.1, 0.55, { streaks: 0.25 }], paintRed: [0x7a3f30, 'worn', 0.1, 0.55, { streaks: 0.2 }], paintGrey: [0x8b8a83, 'paint', 0.1, 0.5, { streaks: 0.25 }],
  paintWhite: [0xc4bcae, 'paint', 0.05, 0.5, { streaks: 0.3 }], tank: [0xaaa192, 'paint', 0.08, 0.6, { streaks: 0.4 }], drumBlue: [0x46657d, 'paint', 0.12, 0.5, { scale: 0.7, streaks: 0.2 }], drumGreen: [0x5c7355, 'paint', 0.12, 0.5, { scale: 0.7, streaks: 0.2 }], drumRed: [0x8a4433, 'paint', 0.12, 0.5, { scale: 0.7, streaks: 0.2 }],
  ironBox: [0x4c5550, 'paint', 0.2, 0.5, { scale: 0.6, streaks: 0.2 }], truck: [0xa98544, 'paint', 0.1, 0.6, { streaks: 0.3 }], cabin: [0x8f9a94, 'paint', 0.08, 0.55, { streaks: 0.35 }],
  copper: [0xb0683c, 'worn', 0.85, 0.15, { scale: 0.5, bump: 0.35, soft: 0.8, rough: [0.55, 0] }], brass: [0xae8a45, 'worn', 0.85, 0.2, { scale: 0.5, bump: 0.35, soft: 0.7, rough: [0.6, 0] }], magnetite: [0x2c2b2d, 'iron', 0.45, 0.2, { scale: 0.3, soft: 0.5, rough: [0.8, -0.05] }],
  coreJasper: [0x8a4030, 'iron', 0.02, 0, { scale: 0.12, soft: 0.4, rough: [0.7, 0] }], coreIron: [0x55565b, 'iron', 0.45, 0, { scale: 0.12, soft: 0.4, rough: [0.6, 0] }], cell: [0x1a2233, 'iron', 0.55, 0.12, { scale: 0.35, soft: 0.75, bump: 0.2, rough: [0.3, 0] }], sackcloth: [0x9a8464, 'conc', 0, 0.4, { scale: 0.3, bump: 1.3 }]
};
/** Loose ore: [colour, roughness, metalness, size]. */
const ORES = { ore: [0x6b3a2a, 0.88, 0.05, 1.1], oreFine: [0x74402d, 0.95, 0, 0.6], orePink: [0xb07c74, 0.88, 0, 0.7], oreBrown: [0x5a3b26, 0.88, 0.05, 0.7], oreBlack: [0x232122, 0.7, 0.3, 0.7], tailings: [0x9a7a62, 0.95, 0, 0.8] };

const mean = name => new THREE.Color(SKIN_MEAN[name]);
const tint = (hex, name) => { const c = new THREE.Color(hex), m = mean(name); return new THREE.Color(Math.min(c.r / m.r, 3), Math.min(c.g / m.g, 3), Math.min(c.b / m.b, 3)); };

export function lodestoneMaterials() {
  const M = {}, std = o => new THREE.MeshStandardMaterial(o);
  for (const [k, [hex, skin, metal, dust, o = {}]] of Object.entries(SKINS)) M[k] = dress(std({ color: tint(hex, skin), roughness: 1, metalness: metal }), skin, dust, o);
  for (const [k, [hex, rough, metal, scale]] of Object.entries(ORES)) M[k] = oreMaterial(hex, { rough, metal, scale });
  M.pad = applyPadPaint(dress(std({ color: tint(0x8b8177, 'conc'), roughness: 1, metalness: 0 }), 'conc', 0.5, {}), PAD);
  M.rock = rockMaterial(); M.block = rockMaterial({ loose: true }); M.ground = groundMaterial();
  // A scanned thing carries its own colours.
  M.props = applyWear(wearSkin(std({ color: 0xffffff, roughness: 1, metalness: 0 }), 'props', { box: false, mixing: 0, drift: 0 }), { drift: 0.06, dust: 0.45 });
  M.wild = applyWear(wearSkin(std({ color: 0xffffff, roughness: 1, metalness: 0 }), 'wild', { box: false, mixing: 0, drift: 0 }), { drift: 0.15, dust: 0.4 });
  for (const [k, hex, rough, dust] of [['rope', 0x6f5d44, 0.95, 0.2], ['canvas', 0x8a7a5c, 0.95, 0.5], ['rubber', 0x1f1d1c, 0.9, 0.5], ['tyre', 0x2a2623, 0.95, 0.6], ['insul', 0x9c9484, 0.85, 0.3]]) M[k] = applyWear(std({ color: hex, roughness: rough, metalness: 0 }), { drift: 0.15, dust });
  // Liquids are dark, opaque and lie level.
  M.water = std({ color: 0x141a18, roughness: 0.05, metalness: 0 }); M.leach = std({ color: 0x14246a, roughness: 0.07, metalness: 0 }); M.oil = std({ color: 0x100d0a, roughness: 0.08, metalness: 0 });
  for (const m of [M.water, M.leach]) m.envMapIntensity = 1.3;
  for (const [k, hex] of [['sampleGreen', 0x3f6a3a], ['sampleAmber', 0x9a6a1c], ['sampleViolet', 0x5a3a6a], ['samplePink', 0xb08a8a], ['sampleClear', 0xbfc4c0]]) M[k] = std({ color: hex, roughness: 0.12, metalness: 0 });
  // Glass. Transparent materials are decals to the overlap check and are left out of a bake.
  M.glass = std({ color: 0xd5dfe2, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.24, depthWrite: false });
  M.glassDark = std({ color: 0x0f1214, roughness: 0.14, metalness: 0.2 }); M.pane = std({ color: 0x14181a, roughness: 0.10, metalness: 0 }); M.pane.envMapIntensity = 1.4;
  // The cased instrument keeps its own bright paint and bare metal.
  M.case = std({ color: 0xe6e6e2, roughness: 0.48, metalness: 0.25 }); M.caseDark = std({ color: 0x2b2e33, roughness: 0.55, metalness: 0.4 });
  // The one warm thing: an amber filament behind glass.
  M.lantern = std({ color: 0x5c4a34, emissive: 0xffc57a, emissiveIntensity: 1.4, roughness: 0.6 });
  for (const [k, m] of Object.entries(M)) m.name = `ls:${k}`;
  // A heat lamp's bulb is ruby glass: nearly all it gives is infrared.
  M.heatLamp = std({ color: 0x4a0f09, roughness: 0.14, metalness: 0 }); M.heatLamp.envMapIntensity = 1.5; M.heatLamp.name = 'ls:heatLamp';
  return M;
}
/** The same surface laid by the mesh's own uvs, for a part that moves (one laid from the world would swim on it). */
export function movingCopy(key) {
  const row = SKINS[key]; if (!row) return null;
  const m = new THREE.MeshStandardMaterial({ color: tint(row[0], row[1]), roughness: 1, metalness: row[2] }); m.name = `ls:${key}:moving`;
  const { streaks, ...o } = row[4] || {};
  return wearSkin(m, row[1], { soft: SOFT[row[1]] || 0, ...o, box: false, mixing: 0 });
}
