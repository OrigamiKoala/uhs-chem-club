/**
 * quicklight/wardrobe.js — Every material in the refinery: which scanned skin it wears (`skin.js`), the colour it is painted, and how the storm has left it.
 *
 * A row is [colour, skin, metalness, skin and weather options]. The colour is what the surface comes out as: it is divided by the skin's own mean, so a red
 * hydrant line and a grey stanchion are the same photographed paint under two tints. `uv: true` lays the skin by the mesh's own uvs, which every builder
 * here lays in metres: what has courses, ribs or laps has to run round a vessel and along a pipe. The bench's plate, frame and tray are not here: no
 * photograph lies under a student's work (`quicklight.js`).
 */

import * as THREE from 'three';
import { wearSkin, SKIN_MEAN, applyWeather } from './skin.js';
import { attribute } from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { footGrimed } from './grime.js';

/** How far each coat is drawn in toward its own mean: a plant that is kept, not a wreck. A row's own `soft` wins. */
const SOFT = { paint: 0.78, worn: 0.74, rust: 0.2, jacket: 0.1, blocks: 0.2 };
/** What has a direction is not turned to hide its repeat, only moved. */
const SHIFT = { conc: [0.5, 0.3], blocks: [0.5, 0.5], brick: [0.5, 0.25], sheet: [0.5, 0], profile: [0.5, 0], jacket: [0.5, 0.25], chequer: [0.5, 0.5] };

const SKINS = {
  // Concrete, block, brick, rock.
  concrete: [0x9b9890, 'conc', 0, { runs: 0.32, grime: 0.4 }], face: [0x7d7a74, 'forms', 0, { runs: 0.4, grime: 0.4 }], coping: [0x99968d, 'floor', 0, { runs: 0.15, grime: 0.3 }],
  block: [0x9a958a, 'blocks', 0, { runs: 0.2, grime: 0.4 }], skirt: [0xa5a197, 'conc', 0, { runs: 0.35, grime: 0.4, uv: true }], floor: [0x6f6d68, 'floor', 0, { wet: 0 }], brick: [0x7c5846, 'brick', 0, { runs: 0.25 }],
  rock: [0x4a4949, 'rock', 0], rockBig: [0x474545, 'rock', 0, { scale: 2.6 }], clinker: [0x45403d, 'clink', 0], stackConc: [0xa19d94, 'forms', 0, { runs: 0.45, scale: 2.4, uv: true }],
  // Rooms: gloss paint on the walls to shoulder height, its line, the marks on the floors.
  dadoGreen: [0x56705f, 'conc', 0.05, { rough: [0.7, 0], soft: 0.35, wet: 0 }], dadoGrey: [0x66716f, 'conc', 0.05, { rough: [0.7, 0], soft: 0.35, wet: 0 }], dadoBlue: [0x4e6672, 'conc', 0.05, { rough: [0.7, 0], soft: 0.35, wet: 0 }], dadoOchre: [0x8a7446, 'conc', 0.05, { rough: [0.7, 0], soft: 0.35, wet: 0 }], dadoLine: [0x2f3634, 'conc', 0.05, { wet: 0 }],
  floorLine: [0xb08a34, 'floor', 0, { wet: 0 }], padLine: [0xcfc8b4, 'floor', 0, { wet: 0.4 }],
  // Steel: galvanised, painted, rusted.
  steel: [0x848c91, 'worn', 0.35, { soft: 0.84 }], darkSteel: [0x474e53, 'worn', 0.3, { soft: 0.9 }], galv: [0x9aa1a5, 'plate', 0.65, { rough: [0.8, 0.05] }], frame: [0x66757a, 'worn', 0.2, { soft: 0.87 }], rusted: [0x74503c, 'rust', 0.2],
  rail: [0xc09430, 'worn', 0.1, { soft: 0.84, wet: 0.4 }], chequer: [0x74797b, 'chequer', 0.55, { uv: true }], paintRed: [0x9c3527, 'paint', 0.1], hydrant: [0xa83224, 'paint', 0.05], pumpBlue: [0x33596e, 'worn', 0.15, { soft: 0.82 }], motorGreen: [0x40604f, 'worn', 0.15, { soft: 0.82 }],
  pipeGreen: [0x4d7560, 'worn', 0.1, { soft: 0.8 }], pipeOchre: [0xb08a3e, 'worn', 0.1, { soft: 0.8 }], pipeBlue: [0x4b7289, 'worn', 0.1, { soft: 0.8 }], cupboard: [0xc2c6c3, 'paint', 0.05, { soft: 0.96 }], pipeGrey: [0x8f9595, 'paint', 0.1, { runs: 0.2 }], pipeRed: [0x96392b, 'worn', 0.1, { soft: 0.8 }], pipeBare: [0x6b584c, 'rust', 0.3, { soft: 0.4 }],
  heaterRed: [0x7e4434, 'worn', 0.12, { soft: 0.55, runs: 0.35 }], tankWhite: [0xc9c9c2, 'paint', 0.05, { runs: 0.34 }], tankGrey: [0x9ba19f, 'paint', 0.08, { runs: 0.32 }], sphereWhite: [0xd0d0ca, 'paint', 0.05, { runs: 0.28 }], craneYellow: [0xc08f28, 'worn', 0.1, { soft: 0.66 }], craneRed: [0xa23c28, 'worn', 0.1, { soft: 0.66 }], truckWhite: [0xc6c8c6, 'paint', 0.1, { runs: 0.2 }], truckBlue: [0x2d4d66, 'paint', 0.15], wagonBlack: [0x34373a, 'worn', 0.2, { soft: 0.6 }],
  // Aluminium jacket over insulation; sheet.
  cladding: [0xb9bcbd, 'jacket', 0.72, { uv: true, rough: [0.92, 0.04], runs: 0.18 }], jacketDull: [0x9b9d9c, 'jacket', 0.5, { uv: true, runs: 0.3 }], corrugated: [0x8d9193, 'sheet', 0.4, { uv: true }], roof: [0x828a8e, 'profile', 0.35, { uv: true, runs: 0.2 }],
  shed: [0x7e9099, 'profile', 0.15, { uv: true, runs: 0.35 }], shedPale: [0xa9aca6, 'profile', 0.15, { uv: true, runs: 0.35 }], fins: [0x8a8f91, 'sheet', 0.6, { uv: true, scale: 0.16 }], tower: [0x8b8c80, 'sheet', 0.05, { uv: true, scale: 0.7, runs: 0.3 }]
};

const mean = name => new THREE.Color(SKIN_MEAN[name]);
const tint = (hex, name) => { const c = new THREE.Color(hex), m = mean(name); return new THREE.Color(Math.min(c.r / m.r, 3), Math.min(c.g / m.g, 3), Math.min(c.b / m.b, 3)); };
const dress = (m, skin, { runs = 0, drift = 0.12, wet = 0.8, uv = false, grime, ...o } = {}) =>
  applyWeather(wearSkin(m, skin, { box: !uv, drift: 0, upright: true, soft: SOFT[skin] || 0, ...(SHIFT[skin] ? { shift: SHIFT[skin] } : {}), ...o }), { drift, runs, wet });

export function quicklightMaterials() {
  const M = {}, std = o => new THREE.MeshStandardMaterial(o);
  for (const [k, [hex, skin, metal, o = {}]] of Object.entries(SKINS)) {
    M[k] = std({ color: tint(hex, skin), roughness: 1, metalness: metal });
    // A clone carries no patches, so the cast concrete's grimed twin is made of the bare material and both are dressed after.
    if (o.grime) dress(M[`${k}G`] = footGrimed(M[k], { damp: o.grime }), skin, o);
    dress(M[k], skin, o);
  }
  // A scanned thing carries its own colours.
  M.props = applyWeather(wearSkin(std({ color: 0xffffff, roughness: 1, metalness: 0 }), 'props', { box: false, mixing: 0, drift: 0 }), { drift: 0.06, wet: 0.5 });
  for (const [k, hex, rough, metal] of [
    ['copper', 0xa8673f, 0.42, 0.9], ['brass', 0xa88a4f, 0.4, 0.9], ['stainless', 0xb4b8ba, 0.3, 0.95], ['fuel', 0x6e5427, 0.25, 0.05], ['paint', 0xd2d4d6, 0.6, 0.05], ['rubber', 0x1c1b1b, 0.85, 0], ['paper', 0xe2ddd0, 0.9, 0], ['timber', 0x5e5244, 0.95, 0],
    ['void', 0x0b0c0d, 1, 0], ['porcelain', 0x5b3020, 0.16, 0], ['glassDark', 0x0f1216, 0.12, 0.2], ['pane', 0x10161a, 0.07, 0], ['insul', 0xb9b6ab, 0.92, 0], ['sash', 0xb9bab6, 0.6, 0.1], ['sack', 0xb3a98f, 0.98, 0]
  ]) M[k] = std({ color: hex, roughness: rough, metalness: metal });
  // The ozone house's joinery, cut out of single planks, and its worktops.
  M.joinery = dress(std({ color: tint(0x7d6a52, 'grey'), roughness: 1, metalness: 0 }), 'grey', { uv: true, wet: 0, mixing: 0, soft: 0.5, bump: 0.6 }); M.stone = dress(std({ color: tint(0x3a3d3e, 'conc'), roughness: 1, metalness: 0 }), 'conc', { wet: 0, rough: [0.75, 0] });
  M.catalyst = std({ color: 0x8c8a80, roughness: 0.95, metalness: 0, flatShading: true });
  M.glass = std({ color: 0xd5dfe8, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.32, depthWrite: false });
  // THE ONE CLEAN THING in a weathered works: the cased instrument keeps its own paint.
  M.case = std({ color: 0xe6e8ee, roughness: 0.48, metalness: 0.25 }); M.caseDark = std({ color: 0x262b33, roughness: 0.55, metalness: 0.4 });
  return M;
}

/**
 * THE COATS (`economy.js`): materials that are one skin under many tints, and the plain ones that wear none, each given one material whose colour the vertices
 * carry. A row's metalness and softness are its members', averaged; one whose wear is its own (the heater, the crane) is left out.
 */
const COATS = {
  worn: ['worn', 0.2, { soft: 0.84 }, ['steel', 'darkSteel', 'frame', 'rail', 'pumpBlue', 'motorGreen', 'pipeGreen', 'pipeOchre', 'pipeBlue', 'pipeRed', 'craneRed', 'truckBlue', 'wagonBlack', 'truckWhite']],
  cast: ['conc', 0, { runs: 0.3 }, ['concrete', 'coping']],
  painted: ['paint', 0.08, { runs: 0.28 }, ['paintRed', 'hydrant', 'pipeGrey', 'tankWhite', 'tankGrey', 'sphereWhite']],
  jackets: ['jacket', 0.66, { uv: true, rough: [0.92, 0.04], runs: 0.2 }, ['cladding', 'jacketDull']],
  rusty: ['rust', 0.25, { soft: 0.3 }, ['rusted', 'pipeBare']]
};
const PLAIN = ['copper', 'brass', 'stainless', 'fuel', 'paint', 'rubber', 'paper', 'timber', 'void', 'porcelain', 'glassDark', 'pane', 'insul', 'sash', 'sack', 'case', 'caseDark'];
/** Past `NEAR` a coat is only its colour and its shine under one weathered paint; the cast and the ribbed things keep a skin of their own. */
const FAR = { far: ['paint', { soft: 0.7, runs: 0.3 }, [...COATS.worn[3], ...COATS.painted[3], ...COATS.rusty[3], ...PLAIN, 'craneYellow', 'heaterRed', 'galv', 'chequer']], cast: ['conc', { runs: 0.35 }, ['concrete', 'coping', 'skirt', 'face', 'stackConc', 'clinker', 'floor', 'block']], sheet: ['profile', { uv: true, runs: 0.3 }, ['shed', 'shedPale', 'roof', 'corrugated', 'tower', 'fins']] };

const lineAttr = () => attribute('rm', 'vec2');
/** @returns {{ near: Map, far: Map, fine: Map }} what each material is drawn with at each range: `{ mat, c }`, the colour carrying `rm` where the coat reads it. */
export function makeCoats(M) {
  const near = new Map(), far = new Map(), fine = new Map(), blank = metal => new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: metal });
  const row = k => (SKINS[k] ? { hex: SKINS[k][0], rm: [0.62, SKINS[k][2]] } : { hex: M[k].color.getHex(), rm: [M[k].roughness, M[k].metalness] });
  const carried = (k, skin) => { const { hex, rm } = row(k), c = skin ? tint(hex, skin) : new THREE.Color(hex); c.rm = rm; return c; };
  for (const [name, [skin, metal, o, keys]] of Object.entries(COATS)) {
    // The tints run past 1 where a picture is darker than its paint; vertex colours are floats, so they may.
    const m = M[`coat_${name}`] = dress(blank(metal), skin, o); m.name = `coat-${name}`;
    for (const k of keys) near.set(M[k], { mat: m, c: tint(SKINS[k][0], skin) });
  }
  const shine = m => addPatch(m, { key: 'ql-shine', share: '', roughness: () => lineAttr().x, metalness: () => lineAttr().y }), p = M.coat_plain = shine(blank(1)); p.name = 'coat-plain';
  for (const k of PLAIN) near.set(M[k], { mat: p, c: carried(k) });
  for (const k of [...COATS.worn[3], ...COATS.painted[3], ...COATS.jackets[3], ...COATS.rusty[3], ...PLAIN, 'galv', 'craneYellow', 'heaterRed', 'chequer', 'stainless']) fine.set(M[k], { mat: p, c: carried(k) });
  for (const [name, [skin, o, keys]] of Object.entries(FAR)) {
    const m = M[`far_${name}`] = dress(blank(name === 'far' ? 1 : name === 'sheet' ? 0.2 : 0), skin, o); if (name === 'far') shine(m); m.name = `far-${name}`;
    for (const k of keys) { const c = carried(k, skin); if (name !== 'far') delete c.rm; far.set(M[k], { mat: m, c }); }
  }
  for (const k of COATS.jackets[3]) far.set(M[k], near.get(M[k]));
  return { near, far, fine };
}

/** A material for something that moves: the same coat laid by the mesh's own uvs. */
export function movingCopy(key) {
  const row = SKINS[key];
  if (!row) return null;
  const [hex, skin, metal, o = {}] = row, m = new THREE.MeshStandardMaterial({ color: tint(hex, skin), roughness: 1, metalness: metal });
  return dress(m, skin, { ...o, uv: true, wet: 0 });
}
