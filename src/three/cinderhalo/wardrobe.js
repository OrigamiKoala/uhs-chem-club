/**
 * cinderhalo/wardrobe.js — Every material in Cinder Halo: which scanned skin it wears (`skin.js`), the colour it is painted, and how much ash lies on it.
 *
 * A row is [colour, skin, metalness, ash, skin options]. The colour is what the surface comes out as: it is divided by the skin's own mean, so a red crane and a
 * grey bridge are the same photographed paint under two tints.
 */

import * as THREE from 'three';
import { wearSkin, SKIN_MEAN, applyWear, groundMaterial, stoneMaterial, applyPadPaint } from './skin.js';
import { PAD } from './site-plan.js';
import { addPatch } from '../gpu/patch.js';
import { attribute } from 'three/tsl';

/** How far each coat is drawn in toward its own mean. A row's own `soft` wins. */
const SOFT = { paint: 0.45, worn: 0.35, rust: 0.15, plate: 0.2, clad: 0.2 };
/** What has a direction is not turned to hide its repeat, only moved. */
const SHIFT = { cast: [0.5, 0.5], forms: [0.5, 0], sheet: [0.5, 0], profile: [0.5, 0], clad: [0.5, 0.5], lead: [0, 0], tiles: [0.5, 0.5], plate: [0.5, 0.5], tread: [0, 0], 'quicklight:jacket': [0.5, 0] };
const dress = (m, skin, dust, { streaks = 0, drift = 0.12, ...o } = {}) => applyWear(wearSkin(m, skin, { drift: 0, upright: true, soft: SOFT[skin] || 0, ...(SHIFT[skin] ? { shift: SHIFT[skin] } : {}), ...o }), { drift, runs: streaks, dust });
const SKINS = {
  // Concrete.
  concrete: [0xa3a199, 'cast', 0, 0.75, { streaks: 0.42, drift: 0.16 }], concreteDark: [0x86847e, 'forms', 0, 0.75, { streaks: 0.38, drift: 0.16 }], concreteFloor: [0x7f7d78, 'floor', 0, 0.35], slab: [0x7a7873, 'floor', 0, 0.8], spall: [0x7b7770, 'spall', 0, 0.45, { bump: 1.3 }],
  caskShell: [0xb0ada4, 'floor', 0, 0.7, { streaks: 0.45, soft: 0.2 }], tiles: [0xb9b9b0, 'tiles', 0, 0.12, { rough: [1, 0] }],
  // Bare, rusted and galvanized steel.
  steel: [0x85878a, 'worn', 0.45, 0.5], darkSteel: [0x3b3d40, 'worn', 0.3, 0.5, { scale: 0.8, soft: 0.6 }], castIron: [0x45454a, 'worn', 0.35, 0.45, { scale: 0.7, soft: 0.6, bump: 1.3 }], bright: [0xa9abac, 'worn', 0.85, 0.15, { scale: 0.5, soft: 0.8, bump: 0.4, rough: [0.45, 0.02] }],
  stainless: [0xb4b6b7, 'plate', 0.85, 0.3, { scale: 1.1, soft: 0.75, bump: 0.35, rough: [0.5, 0.05] }], galv: [0x9a9d9e, 'plate', 0.55, 0.5, { scale: 0.7, soft: 0.45, bump: 0.5 }], rusted: [0x66493c, 'rust', 0.2, 0.55], rust: [0x573a2d, 'rust', 0.2, 0.45], tread: [0x5f6264, 'tread', 0.4, 0.45],
  plate: [0x7d8183, 'plate', 0.35, 0.5, { streaks: 0.25 }], vessel: [0x5c5a58, 'rust', 0.4, 0.4, { scale: 1.3, soft: 0.45, drift: 0.2 }], liner: [0x8f8a80, 'worn', 0.25, 0.4, { scale: 1.4, streaks: 0.45, soft: 0.15 }],
  // Structural paint.
  girder: [0x8e9497, 'worn', 0.12, 0.5, { streaks: 0.3, soft: 0.5 }], frame: [0x54605f, 'worn', 0.15, 0.5, { streaks: 0.3 }], arch: [0xa4a8a8, 'paint', 0.15, 0.5, { streaks: 0.35, soft: 0.3 }], rail: [0xb58a2e, 'worn', 0.08, 0.4, { soft: 0.45 }], bridge: [0x66706e, 'worn', 0.15, 0.55, { streaks: 0.35 }],
  // Sheet and cladding.
  cladding: [0xa9abab, 'clad', 0.3, 0.5, { streaks: 0.3 }], cladIn: [0x7f7d79, 'clad', 0.2, 0.3, { streaks: 0.3 }], sheet: [0x9a9c9b, 'profile', 0.3, 0.5, { streaks: 0.3 }], sheetRust: [0x84715f, 'sheet', 0.15, 0.55, { streaks: 0.35 }], sheetBlue: [0x5a6d7a, 'profile', 0.12, 0.5, { streaks: 0.35 }], sheetWhite: [0xb6b6b0, 'profile', 0.1, 0.55, { streaks: 0.4 }],
  // Painted plant.
  paint: [0xa8aba8, 'paint', 0.1, 0.5, { streaks: 0.3 }], paintWhite: [0xc6c5be, 'paint', 0.05, 0.45, { streaks: 0.35 }], paintYellow: [0xb88a26, 'worn', 0.08, 0.45, { streaks: 0.25, soft: 0.3 }], paintRed: [0x8c3f30, 'worn', 0.08, 0.45, { streaks: 0.25 }], paintGrey: [0x83878a, 'paint', 0.1, 0.45, { streaks: 0.25 }], paintGreen: [0x5d7468, 'paint', 0.1, 0.4, { streaks: 0.25 }],
  tank: [0xb2b1aa, 'paint', 0.08, 0.55, { streaks: 0.45 }], pipeGrey: [0x8b9093, 'paint', 0.15, 0.45, { scale: 0.8, streaks: 0.2 }], motorGreen: [0x4f6a5c, 'paint', 0.12, 0.45, { scale: 0.7 }], pumpBlue: [0x496579, 'paint', 0.12, 0.45, { scale: 0.7 }], magnet: [0x9a4a32, 'paint', 0.15, 0.15, { scale: 0.7, soft: 0.6 }], coil: [0xa8683c, 'worn', 0.7, 0.1, { scale: 0.35, soft: 0.8, bump: 0.5, rough: [0.6, 0] }],
  drum: [0x4e5c56, 'paint', 0.12, 0.4, { scale: 0.7, streaks: 0.25 }], drumYellow: [0xb0862a, 'paint', 0.12, 0.4, { scale: 0.7, streaks: 0.25 }], drumBlue: [0x46627a, 'paint', 0.12, 0.4, { scale: 0.7, streaks: 0.2 }],
  container: [0x7d4634, 'profile', 0.1, 0.5, { scale: 0.6, streaks: 0.4 }], containerGreen: [0x57695b, 'profile', 0.1, 0.5, { scale: 0.6, streaks: 0.4 }], containerGrey: [0x7e8588, 'profile', 0.1, 0.5, { scale: 0.6, streaks: 0.4 }],
  copper: [0xb0683c, 'worn', 0.85, 0.1, { scale: 0.5, bump: 0.35, soft: 0.8, rough: [0.5, 0] }], brass: [0xae8a45, 'worn', 0.85, 0.15, { scale: 0.5, bump: 0.35, soft: 0.75, rough: [0.55, 0] }], lead: [0x6a6e74, 'lead', 0.35, 0.3, { rough: [0.9, 0] }], leadPlain: [0x64686e, 'floor', 0.45, 0.3, { scale: 0.5, soft: 0.5, rough: [0.8, 0] }],
  jacket: [0xb4b6b6, 'quicklight:jacket', 0.75, 0.4, { rough: [0.8, 0.05] }], timber: [0x7a6a57, 'forms', 0, 0.5, { scale: 0.4 }], timberDark: [0x4a4036, 'forms', 0, 0.5, { scale: 0.4 }], sash: [0x5a5f60, 'worn', 0.1, 0.3], ore: [0x5a5754, 'spall', 0, 0.3, { bump: 1.4 }]
};

const mean = name => new THREE.Color(SKIN_MEAN[name]);
const tint = (hex, name) => { const c = new THREE.Color(hex), m = mean(name); return new THREE.Color(Math.min(c.r / m.r, 3), Math.min(c.g / m.g, 3), Math.min(c.b / m.b, 3)); };

/** `grate`, `link`: the canvases of a floor grating and of chain-link (`lib/open-mesh.js`); `mirror`: what the glass floor shows. */
export function cinderhaloMaterials({ grate, link, mirror = null }) {
  const M = {}, std = o => new THREE.MeshStandardMaterial(o);
  for (const [k, [hex, skin, metal, dust, o = {}]] of Object.entries(SKINS)) M[k] = dress(std({ color: tint(hex, skin), roughness: 1, metalness: metal }), skin, dust, o);
  M.pad = applyPadPaint(dress(std({ color: tint(0x8c8a84, 'floor'), roughness: 1, metalness: 0 }), 'floor', 0.35, {}), PAD);
  M.ground = groundMaterial({ mirror }); M.stone = stoneMaterial(0.85); M.stonePale = stoneMaterial(1.55); M.stoneDark = stoneMaterial(0.5);
  // A scanned thing carries its own colours.
  M.props = applyWear(wearSkin(std({ color: 0xffffff, roughness: 1, metalness: 0 }), 'props', { box: false, mixing: 0, drift: 0 }), { drift: 0.06, dust: 0.32 });
  for (const [k, hex, rough, dust] of [['rope', 0x6b6760, 0.9, 0.2], ['canvas', 0x8b8a78, 0.95, 0.4], ['canvasWhite', 0xc9c8c0, 0.9, 0.4], ['rubber', 0x1f1e1d, 0.9, 0.4], ['tyre', 0x282725, 0.95, 0.5], ['insul', 0xb9b2a2, 0.45, 0.3], ['insulBrown', 0x5a3426, 0.3, 0.3], ['paper', 0xcfc8b4, 0.95, 0.1], ['cable', 0x232326, 0.75, 0.2]]) M[k] = applyWear(std({ color: hex, roughness: rough, metalness: 0 }), { drift: 0.15, dust });
  for (const k of ['canvas', 'canvasWhite']) M[k].side = THREE.DoubleSide;
  M.fence = std({ color: 0x9aa0a3, map: link, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.6 });
  M.grating = std({ color: 0x858a8c, map: grate, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.6 });
  // Liquids are dark, opaque and lie level. The fuel's pool gives a little blue: light from what crosses the water faster than light does in it.
  M.water = std({ color: 0x141a1c, roughness: 0.05, metalness: 0 }); M.pool = std({ color: 0x0a2230, emissive: 0x0f4f9a, emissiveIntensity: 0.34, roughness: 0.04, metalness: 0 });
  // Glass. Transparent materials are decals to the overlap check and are left out of a bake.
  M.glass = std({ color: 0xd5dfe2, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false });
  M.leadGlass = std({ color: 0x3a3512, roughness: 0.05, metalness: 0 }); M.leadGlass.envMapIntensity = 1.5;
  M.glassDark = std({ color: 0x0f1214, roughness: 0.14, metalness: 0.2 }); M.pane = std({ color: 0x14181a, roughness: 0.10, metalness: 0 }); M.pane.envMapIntensity = 1.4;
  // The cased instrument keeps its own bright paint and bare metal.
  M.case = std({ color: 0xe6e6e2, roughness: 0.48, metalness: 0.25 }); M.caseDark = std({ color: 0x2b2e33, roughness: 0.55, metalness: 0.4 });
  // The one warm thing: an amber filament behind glass.
  M.lantern = std({ color: 0x5c4a34, emissive: 0xffc57a, emissiveIntensity: 1.4, roughness: 0.6 });
  for (const [k, m] of Object.entries(M)) m.name = `ch:${k}`;
  return M;
}
/** The same surface laid by the mesh's own uvs, for a part that moves (one laid from the world would swim on it). */
export function movingCopy(key) {
  const row = SKINS[key]; if (!row) return null;
  const m = new THREE.MeshStandardMaterial({ color: tint(row[0], row[1]), roughness: 1, metalness: row[2] }); m.name = `ch:${key}:moving`;
  const { streaks: _s, drift: _d, ...o } = row[4] || {};
  return wearSkin(m, row[1], { soft: SOFT[row[1]] || 0, ...o, box: false, mixing: 0 });
}

/**
 * THE COATS (`economy.js`): materials that are one skin under many tints, and the plain ones that wear none, each given one material whose colour the vertices
 * carry. A row's metalness, softness and scale are its members', averaged; one whose picture is its own (a deck, a liner, a scan) is left out.
 */
const COATS = {
  worn: ['worn', 0.2, 0.45, { soft: 0.5, streaks: 0.22 }, ['steel', 'darkSteel', 'castIron', 'girder', 'frame', 'bridge', 'rail', 'paintYellow', 'paintRed', 'sash']],
  painted: ['paint', 0.1, 0.45, { streaks: 0.28 }, ['arch', 'paint', 'paintWhite', 'paintGrey', 'paintGreen', 'tank', 'pipeGrey', 'motorGreen', 'pumpBlue', 'magnet', 'drum', 'drumYellow', 'drumBlue']],
  sheets: ['profile', 0.2, 0.5, { streaks: 0.33 }, ['sheet', 'sheetBlue', 'sheetWhite']],
  boxes: ['profile', 0.1, 0.5, { scale: 0.6, streaks: 0.4 }, ['container', 'containerGreen', 'containerGrey']],
  rusty: ['rust', 0.2, 0.5, {}, ['rusted', 'rust']],
  wood: ['forms', 0, 0.5, { scale: 0.4 }, ['timber', 'timberDark']]
};
const PLAIN = ['rope', 'canvasWhite', 'canvas', 'rubber', 'tyre', 'insul', 'insulBrown', 'paper', 'cable', 'glassDark', 'case', 'caseDark', 'bright', 'copper', 'brass', 'coil'], CLOTH = ['canvas', 'canvasWhite'], STONES = ['stone', 'stonePale', 'stoneDark'];
/** Far off a coat is its colour and its shine under one weathered paint; the cast and the ribbed keep a skin of their own. */
const FAR = { far: ['paint', { soft: 0.7, streaks: 0.3 }, [...COATS.worn[4], ...COATS.painted[4], ...COATS.rusty[4], ...COATS.wood[4], ...PLAIN.filter(k => !CLOTH.includes(k)), 'galv', 'stainless', 'plate', 'vessel', 'jacket', 'tread', 'lead', 'leadPlain', 'leadGlass', 'pane']], cast: ['cast', { streaks: 0.4 }, ['concrete', 'concreteDark', 'concreteFloor', 'slab', 'spall', 'caskShell', 'tiles', 'ore']], sheet: ['profile', { streaks: 0.35 }, [...COATS.sheets[4], ...COATS.boxes[4], 'sheetRust', 'cladding', 'cladIn']] };

/** @returns {{ near: Map, far: Map, fine: Map }} what each material is drawn with at each range: `{ mat, c }`, the colour carrying `rm` where the coat reads it. */
export function makeCoats(M) {
  const near = new Map(), far = new Map(), fine = new Map(), made = [], blank = metal => { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: metal }); made.push(m); return m; };
  const carried = (k, skin) => { const r = SKINS[k], hex = r ? r[0] : M[k].color.getHex(), c = skin ? tint(hex, skin) : new THREE.Color(hex), o = r?.[4]; c.rm = r ? [o?.rough ? Math.min(0.9, o.rough[0] * 0.7 + 0.05) : 0.66, r[2]] : [M[k].roughness, M[k].metalness]; return c; };
  const bare = c => c.clone(), shine = m => addPatch(m, { key: 'ch-shine', share: '', roughness: () => attribute('rm', 'vec2').x, metalness: () => attribute('rm', 'vec2').y });
  for (const [name, [skin, metal, dust, o, keys]] of Object.entries(COATS)) { const m = dress(blank(metal), skin, dust, o); m.name = `ch:coat-${name}`; for (const k of keys) near.set(M[k], { mat: m, c: bare(carried(k, skin)) }); }
  const plain = applyWear(shine(blank(1)), { drift: 0.04, dust: 0.25 }), cloth = applyWear(shine(blank(1)), { drift: 0.08, dust: 0.4 }); plain.name = 'ch:coat-plain'; cloth.name = 'ch:coat-cloth'; cloth.side = THREE.DoubleSide;
  for (const k of PLAIN) { const c = carried(k); near.set(M[k], { mat: CLOTH.includes(k) ? cloth : plain, c }); if (CLOTH.includes(k)) far.set(M[k], { mat: cloth, c }); }
  const rock = stoneMaterial(1); rock.vertexColors = true; rock.name = 'ch:coat-stone'; made.push(rock); [0.85, 1.55, 0.5].forEach((t, i) => near.set(M[STONES[i]], { mat: rock, c: new THREE.Color(t, t, t) }));
  for (const k of [...COATS.worn[4], ...COATS.painted[4], ...COATS.rusty[4], ...COATS.wood[4], ...PLAIN, 'galv', 'stainless', 'plate', 'jacket', 'sheet', 'sheetRust', 'tread']) if (!CLOTH.includes(k)) fine.set(M[k], { mat: plain, c: carried(k) });
  for (const [name, [skin, o, keys]] of Object.entries(FAR)) { const m = dress(blank(name === 'far' ? 1 : name === 'sheet' ? 0.2 : 0), skin, 0.5, o); if (name === 'far') shine(m); m.name = `ch:far-${name}`; for (const k of keys) { const c = carried(k, skin); far.set(M[k], { mat: m, c: name === 'far' ? c : bare(c) }); } }
  return { near, far, fine, made };
}
