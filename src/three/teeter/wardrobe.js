/**
 * teeter/wardrobe.js — every material in Teeter: which scanned skin it wears (`skin.js`), the colour it comes out as, and what brine has done to it.
 *
 * A row is [colour, skin, metalness, options]. The colour is divided by the skin's own mean, so weathered boards and dark ones are the same photograph under two
 * tints. Options of the skin: `scale`, `bump`, `rough`, `soft`, `shift`; of the wear: `drift`, `runs`, `salt`, `foot`, `damp`, `joints`, `dust`.
 */

import * as THREE from 'three';
import { attribute, vec4 } from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { wearSkin, SKIN_MEAN, SKIN_METRES, applyWear } from './skin.js';
import { terraceMaterial, hillMaterial, stoneMaterial } from './ground.js';
import { farMaterial } from './far.js';
import { brineWater, fallWater } from './water.js';

const SHIFT = { wall: [0.37, 0], brick: [0.5, 0], tile: [0.5, 0], boards: [0, 0.5], oak: [0, 0.5], dressed: [0.5, 0.5], flags: [0.5, 0.5], setts: [0.5, 0.5], 'cinderhalo:plate': [0.5, 0.5] };
const WEAR = ['drift', 'runs', 'salt', 'foot', 'damp', 'joints', 'metres', 'dust'];
const dress = (m, skin, o = {}) => {
  const worn = {}, coat = {}; for (const [k, v] of Object.entries(o)) (WEAR.includes(k) ? worn : coat)[k] = v;
  return applyWear(wearSkin(m, skin, { drift: 0, upright: true, ...(SHIFT[skin] ? { shift: SHIFT[skin] } : {}), ...coat }), worn);
};
const WALL = { joints: 'wall_h', metres: SKIN_METRES.wall };
const SKINS = {
  // Stone. The terrace walls hold brine up, so they weep; what stands clear of it does not.
  wallG: [0x9f917b, 'wall', 0, { ...WALL, foot: true, salt: 0.12, runs: 0.3, drift: 0.24, dust: 0.4 }], masonry: [0x9f917b, 'wall', 0, { ...WALL, salt: 0.05, runs: 0.3, drift: 0.24, dust: 0.4 }],
  vaultG: [0x978e7e, 'wall', 0, { ...WALL, foot: true, salt: 0.05, runs: 0.15, drift: 0.2, damp: 0.3, dust: 0.2 }], vault: [0x978e7e, 'wall', 0, { ...WALL, salt: 0.02, runs: 0.15, drift: 0.2, dust: 0.2 }],
  coping: [0xa2977f, 'dressed', 0, { runs: 0.3, drift: 0.2, salt: 0.1, dust: 0.55 }], kerbG: [0x9c907b, 'dressed', 0, { foot: true, salt: 0.2, drift: 0.24, damp: 0.3, dust: 0.6 }], kerb: [0x9c907b, 'dressed', 0, { salt: 0.15, drift: 0.24, dust: 0.6 }],
  flags: [0x716859, 'flags', 0, { drift: 0.3, dust: 0.04, bump: 1.5, damp: 0.15 }], brick: [0x86705f, 'brick', 0, { drift: 0.3, scale: 1.5, runs: 0.2, salt: 0.3, dust: 0.25 }], lime: [0xcfc6b6, 'lime', 0, { runs: 0.35, drift: 0.14, salt: 0.1, dust: 0.2 }],
  tileRoof: [0x9c6e54, 'tile', 0, { drift: 0.16, dust: 0.3, tinted: true, both: true, box: false, mixing: 0, bump: 0.6 }],
  // Wood and what is woven.
  timber: [0x8a7b67, 'oak', 0, { drift: 0.18, runs: 0.2, dust: 0.3 }], timberDark: [0x5c4f41, 'oak', 0, { drift: 0.2, runs: 0.2, dust: 0.25 }], boards: [0x857868, 'boards', 0, { drift: 0.18, runs: 0.2, dust: 0.3 }], boardsDark: [0x5e5347, 'boards', 0, { drift: 0.18, dust: 0.25 }],
  thorn: [0x6b5f50, 'twigs', 0, { drift: 0.2, dust: 0.5, tinted: true, both: true, bump: 1.4 }], canvas: [0xb9ab92, 'linen', 0, { drift: 0.12, runs: 0.2, dust: 0.1, tinted: true, both: true, box: false, mixing: 0 }], sack: [0xa89a80, 'linen', 0, { drift: 0.14, dust: 0.4, scale: 0.6, bump: 1.4 }],
  // Salt.
  saltPile: [0xdad5ca, 'salt', 0, { drift: 0.08, dust: 0, both: true, bump: 0.8 }], salt: [0xd2ccc0, 'salt', 0, { drift: 0.1, dust: 0, scale: 0.8 }], saltWhite: [0xdedad0, 'salt', 0, { drift: 0.05, dust: 0, scale: 0.5 }],
  flowstone: [0xd6cebd, 'salt', 0, { drift: 0.14, dust: 0, tinted: true, both: true, scale: 1.3, bump: 0.8, rough: [0.7, 0] }],
  // Metal and paint.
  steel: [0x7d7f7e, 'cinderhalo:worn', 0.45, { dust: 0.25, drift: 0.14 }], darkSteel: [0x3f3d3b, 'cinderhalo:worn', 0.3, { scale: 0.8, soft: 0.5, dust: 0.25 }], castIron: [0x46423e, 'cinderhalo:worn', 0.3, { scale: 0.7, soft: 0.5, bump: 1.3, dust: 0.3 }],
  rusted: [0x6b4a37, 'cinderhalo:rust', 0.15, { dust: 0.35 }], clad: [0xa3a5a1, 'cinderhalo:plate', 0.5, { scale: 0.7, soft: 0.4, bump: 0.5, dust: 0.25, runs: 0.2 }], roofSheet: [0x838683, 'cinderhalo:plate', 0.4, { dust: 0.4, runs: 0.3 }],
  redLead: [0x80503f, 'cinderhalo:worn', 0.08, { runs: 0.3, dust: 0.3, soft: 0.25 }], paintGrey: [0x84867f, 'cinderhalo:paint', 0.08, { runs: 0.25, dust: 0.25 }], paint2: [0xc9c3b4, 'cinderhalo:paint', 0.04, { dust: 0.15, runs: 0.15 }],
  paintBlue: [0x5c6c70, 'cinderhalo:worn', 0.08, { dust: 0.25, runs: 0.2, soft: 0.3 }], paintYellow: [0xb08a3e, 'cinderhalo:worn', 0.08, { dust: 0.25, runs: 0.2, soft: 0.3 }], paintRed: [0x74443a, 'cinderhalo:worn', 0.08, { dust: 0.2, runs: 0.2, soft: 0.3 }], drumB: [0x7d3f2e, 'cinderhalo:paint', 0.12, { scale: 0.7, runs: 0.25, dust: 0.3 }],
  brass: [0xa9874a, 'cinderhalo:worn', 0.85, { scale: 0.5, bump: 0.35, soft: 0.75, rough: [0.55, 0], dust: 0.1 }], copper: [0x916450, 'cinderhalo:worn', 0.85, { scale: 0.5, bump: 0.35, soft: 0.8, rough: [0.5, 0], dust: 0.1 }]
};

const mean = name => new THREE.Color(SKIN_MEAN[name]);
const tint = (hex, name) => { const c = new THREE.Color(hex), m = mean(name); return new THREE.Color(Math.min(c.r / m.r, 3), Math.min(c.g / m.g, 3), Math.min(c.b / m.b, 3)); };
const std = o => new THREE.MeshStandardMaterial(o);
const row = (hex, skin, metal, { tinted = false, both = false, ...o } = {}, over = {}) => dress(std({ color: tint(hex, skin), roughness: 1, metalness: metal, vertexColors: tinted, side: both ? THREE.DoubleSide : THREE.FrontSide }), skin, { ...o, ...over });

/** `mirror`: what the pans under the player show. */
export function teeterMaterials({ mirror = null } = {}) {
  const M = {};
  for (const [k, [hex, skin, metal, o]] of Object.entries(SKINS)) M[k] = row(hex, skin, metal, o);
  M.concrete = M.slab = M.masonry; M.flowstoneTooth = M.saltPile;
  M.ground = terraceMaterial(); M.ground.userData.skinMean = 0x7f7566; M.hill = hillMaterial(); M.hill.userData.skinMean = 0x978875; M.far = farMaterial();
  // The stair's setts carry the ground's shade in their vertices.
  M.stair = dress(std({ color: tint(0x8f8676, 'setts'), roughness: 1, metalness: 0, vertexColors: true }), 'setts', { drift: 0.2, dust: 0.35 });
  M.crag = stoneMaterial([1.0, 0.93, 0.82]); M.crag.vertexColors = true; M.stone = stoneMaterial([1.06, 1.0, 0.9]);
  // A scanned thing carries its own colours.
  M.props = applyWear(wearSkin(std({ color: 0xdfe8ec, roughness: 1, metalness: 0 }), 'props', { box: false, mixing: 0, drift: 0 }), { drift: 0.06, dust: 0.22 });
  M.scrub = std({ color: 0xffffff, roughness: 1, metalness: 0, vertexColors: true, side: THREE.DoubleSide }); M.scrub.envMapIntensity = 0.7;
  // Brine in a jar or a gauge glass, indoors: its own colour, no sky in it.
  M.liquor = std({ color: 0xa2a2a2, roughness: 0.12, metalness: 0, vertexColors: true }); M.liquor.envMapIntensity = 0.5;
  M.pond = brineWater(); M.panWater = brineWater({ mirror }); M.poolWater = brineWater();
  M.fall = fallWater();
  // Brine in a trough, a tank or a culvert: dark, opaque, level.
  M.brine = std({ color: 0x4c5a50, roughness: 0.07, metalness: 0 }); M.brine.envMapIntensity = 1.1;
  for (const [k, hex, rough, dust] of [['rubber', 0x24211f, 0.9, 0.3], ['paper', 0xcfc6b0, 0.95, 0.05], ['board', 0x2a2e2c, 0.85, 0.12]]) M[k] = applyWear(std({ color: hex, roughness: rough, metalness: 0 }), { drift: 0.08, dust });
  M.glass = std({ color: 0xd5dfe2, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false }); M.jarBrine = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.42, depthWrite: false }); M.mercury = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughness: 0.12, metalness: 1 }); M.glassDark = std({ color: 0x11140f, roughness: 0.14, metalness: 0.1 });
  // The one clean thing in a weathered works: the cased instrument keeps its own bright paint and bare metal.
  M.case = std({ color: 0xe9e4d6, roughness: 0.5, metalness: 0.25 }); M.caseDark = std({ color: 0x2f333a, roughness: 0.55, metalness: 0.4 });
  // The one warm thing: an amber filament behind glass.
  M.lantern = std({ color: 0x5a4a38, emissive: 0xffc98a, emissiveIntensity: 2.4, roughness: 0.6 });
  for (const [k, m] of Object.entries(M)) m.name = m.name || `tt:${k}`;
  return M;
}

/** Rows of `SKINS` that are one photograph under several tints: [skin, options, keys]. `metal`: how much metal shows, and how smooth it is worn, go with the tint. */
const COATS = {
  worn: ['cinderhalo:worn', { scale: 0.75, soft: 0.45, runs: 0.15, dust: 0.25, metal: true }, ['steel', 'darkSteel', 'castIron', 'redLead', 'paintBlue', 'paintYellow', 'paintRed', 'brass', 'copper']],
  painted: ['cinderhalo:paint', { scale: 0.85, dust: 0.2, runs: 0.2, metal: true }, ['paintGrey', 'paint2', 'drumB']],
  sheet: ['cinderhalo:plate', { scale: 0.8, soft: 0.3, bump: 0.7, dust: 0.3, runs: 0.25, metal: true }, ['clad', 'roofSheet']],
  oak: ['oak', { drift: 0.19, runs: 0.2, dust: 0.28 }, ['timber', 'timberDark']],
  boards: ['boards', { drift: 0.18, runs: 0.1, dust: 0.28 }, ['boards', 'boardsDark']],
  dressed: ['dressed', { foot: true, salt: 0.15, runs: 0.2, drift: 0.22, damp: 0.3, dust: 0.57 }, ['coping', 'kerb', 'kerbG']],
  vault: ['wall', { ...WALL, foot: true, salt: 0.05, runs: 0.15, drift: 0.2, damp: 0.3, dust: 0.2 }, ['vault', 'vaultG']],
  salt: ['salt', { drift: 0.09, dust: 0, both: true, bump: 0.8 }, ['saltPile', 'salt', 'saltWhite']]
};
/** Material -> { mat, tint, rm, foot }: the coat it is drawn in where the works are laid out for drawing (`economy.js`), and what its vertices carry. */
export function makeCoats(M) {
  const of = new Map(), far = new Map(), made = [];
  const sew = (name, [skin, { metal, both, ...o }, keys], to) => {
    const m = std({ color: 0xffffff, roughness: 1, metalness: metal ? 1 : 0, side: both ? THREE.DoubleSide : THREE.FrontSide }), worn = {}, coat = {};
    for (const [k, v] of Object.entries(o)) (WEAR.includes(k) ? worn : coat)[k] = v;
    wearSkin(m, skin, { drift: 0, upright: true, ...(SHIFT[skin] ? { shift: SHIFT[skin] } : {}), ...coat });
    // The tint goes on under the salt and the dust, as each material's own colour does.
    addPatch(m, { key: `tt-coat:${metal ? 1 : 0}`, share: '', color: c => vec4(c.rgb.mul(attribute('tint', 'vec3')), c.a), ...(metal ? { roughness: r => r.mul(attribute('rm', 'vec2').x), metalness: q => q.mul(attribute('rm', 'vec2').y) } : {}) });
    applyWear(m, worn); m.name = `tt:coat-${name}`; made.push(m);
    for (const k of keys) { const [hex, , metalness, p] = SKINS[k]; to.set(M[k], { mat: m, tint: tint(hex, skin), foot: Boolean(o.foot), ...(metal ? { rm: [p?.rough?.[0] ?? 1, metalness] } : {}) }); }
  };
  for (const [name, row] of Object.entries(COATS)) sew(name, row, of);
  // Past thirty metres wood, metal, paint and cloth are their colours and how they shine.
  for (const [m, c] of of) far.set(m, c);
  sew('stone', ['wall', { ...WALL, foot: true, salt: 0.08, runs: 0.25, drift: 0.22, damp: 0.3, dust: 0.35 }, ['wallG', 'masonry', 'vault', 'vaultG']], far);
  const plain = addPatch(std({ color: 0xffffff, roughness: 1, metalness: 1, side: THREE.DoubleSide }), { key: 'tt-plain', share: '', color: c => vec4(c.rgb.mul(attribute('tint', 'vec3')), c.a), roughness: () => attribute('rm', 'vec2').x, metalness: () => attribute('rm', 'vec2').y });
  applyWear(plain, { drift: 0.18, dust: 0.28 }); plain.name = 'tt:coat-plain'; made.push(plain);
  for (const k of ['worn', 'painted', 'sheet', 'oak', 'boards'].flatMap(n => COATS[n][2]).concat('rusted', 'sack', 'canvas', 'lime')) far.set(M[k], { mat: plain, tint: new THREE.Color(SKINS[k][0]), rm: [k === 'brass' || k === 'copper' ? 0.45 : SKINS[k][2] > 0.2 ? 0.62 : 0.85, SKINS[k][2]] });
  for (const k of ['rubber', 'paper', 'board', 'brine']) far.set(M[k], { mat: plain, tint: M[k].color.clone(), rm: [M[k].roughness, 0] });
  return { of, far, made };
}

/** The same surface laid by the mesh's own uvs, for a part that moves (one laid from the world would swim on it). */
export function movingCopy(key) {
  const r = SKINS[key]; if (!r) return null;
  const { runs: _r, salt: _s, foot: _f, joints: _j, metres: _m, dust: _d, drift: _t, ...o } = r[3], m = row(r[0], r[1], r[2], o, { box: false, mixing: 0, drift: 0, dust: 0 });
  m.name = `tt:${key}:moving`; return m;
}
