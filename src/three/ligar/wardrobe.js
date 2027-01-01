/**
 * ligar/wardrobe.js — Every material in the quarry: which scan it wears (`skin.js`) and the colour it is painted.
 *
 * A row is [colour, skin, metalness, options]. The colour is what the surface comes out as: it is divided by the skin's own mean, so a yellow boom and a
 * grey stanchion are one photographed paint under two tints. `uv: true` lays the skin by the mesh's own uvs, laid in metres by its builder (what has ribs
 * or courses, and what turns); everything else is laid from the world. `weather` is what `surfaces.js` does to it.
 *
 * THE PAINT IS THE QUARRY'S OWN: machines in a dulled safety yellow, plant in grey-green, doors and buffers in oxide red, sheet left galvanised. Stone is
 * never tinted a colour it does not have.
 */

import * as THREE from 'three';
import { attribute, float } from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { wearSkin, SKIN_MEAN } from './skin.js';

/** How far each coat is drawn in toward its own mean. A row's own `soft` wins. */
const SOFT = { paint: 0.78, worn: 0.8, rust: 0.4 };
/** What has a direction is moved, not turned, to hide its repeat. */
const SHIFT = { conc: [0.5, 0.3], sheet: [0.5, 0], profile: [0.5, 0], chequer: [0.5, 0.5], timber: [0.37, 0.5] };

const STEEL = { ash: 0.10, damp: 0.25, weep: 0.45, wet: 0.7 }, CAST = { ash: 0.2, damp: 0.45, weep: 0.5, wet: 0.8 };

export const SKINS = {
  // Stone that is not columns: cut blocks, the mine's roof, the crushed heaps.
  basalt: [0x4d4e4e, 'face', 0, { weather: { ash: 0.1, damp: 0.4, lichen: 0.30, weep: 0.3 } }], sawn: [0x68696a, 'lid', 0, { soft: 0.55, bump: 0.35, rough: [0.62, 0.05], weather: { ash: 0.05, damp: 0.2, weep: 0.2 } }],
  basaltIn: [0x4d4e4e, 'face', 0, { weather: { ash: 0, damp: 0.6, weep: 0.4, wet: 0 } }],
  tube: [0x494745, 'talus', 0, { bump: 1.3, weather: { ash: 0, damp: 0.3, weep: 0.5 } }], scoria: [0x4c4a48, 'gravel', 0, { bump: 1.4, weather: { ash: 0, damp: 0.5, weep: 0 } }],
  gravel: [0x504f4d, 'gravel', 0, { bump: 1.4, weather: { ash: 0, damp: 0.5, weep: 0 } }], talus: [0x4e4d4c, 'talus', 0, { bump: 1.5, weather: { ash: 0, damp: 0.5, weep: 0, lichen: 0.18 } }],
  // Cast things.
  concrete: [0x8d8c86, 'conc', 0, { weather: CAST }], forms: [0x7f7e79, 'forms', 0, { weather: CAST }], floor: [0x6d6c68, 'floor', 0, { weather: { ...CAST, weep: 0 } }],
  // Steel.
  steel: [0x7d8483, 'worn', 0.3, { weather: STEEL }], darkSteel: [0x474c4e, 'worn', 0.3, { soft: 0.88, weather: STEEL }], galv: [0x959b9d, 'plate', 0.6, { rough: [0.85, 0.05], weather: STEEL }], bare: [0x8a8c8c, 'plate', 0.85, { rough: [0.6, 0.02], weather: { ...STEEL, weep: 0.2 } }],
  rusted: [0x5f4738, 'rust', 0.2, { weather: STEEL }], drum: [0x5a4c40, 'worn', 0.2, { soft: 0.35, weather: STEEL }], rail: [0xb08a34, 'worn', 0.1, { weather: STEEL }],
  chequer: [0x6d7274, 'chequer', 0.5, { weather: { ...STEEL, weep: 0 } }], grating: [0x6b7072, 'chequer', 0.5, { weather: { ...STEEL, weep: 0 } }],
  // Paint.
  plate: [0x68726b, 'paint', 0.1, { weather: STEEL }], pipe: [0x7c8280, 'worn', 0.25, { soft: 0.6, weather: STEEL }], yellow: [0xb98a2c, 'worn', 0.1, { soft: 0.8, weather: STEEL }], yellowClean: [0xbf9234, 'worn', 0.1, { weather: STEEL }],
  green: [0x4d6354, 'worn', 0.12, { soft: 0.88, weather: STEEL }], red: [0x7a4232, 'worn', 0.12, { soft: 0.82, weather: STEEL }], white: [0xb9bab4, 'paint', 0.05, { weather: { ...STEEL, weep: 0.6 } }], blue: [0x44606e, 'worn', 0.12, { weather: STEEL }],
  // Sheet.
  sheet: [0x868c8c, 'sheet', 0.4, { uv: true, weather: STEEL }], roof: [0x747a7a, 'profile', 0.3, { uv: true, weather: STEEL }], cladding: [0x6e7a74, 'profile', 0.15, { uv: true, weather: STEEL }], claddingRed: [0x7c4334, 'profile', 0.12, { uv: true, weather: STEEL }],
  rustSheet: [0x6e5240, 'sheet', 0.2, { uv: true, weather: STEEL }],
  timber: [0x6a5c4b, 'timber', 0, { weather: { ash: 0.08, damp: 0.4, weep: 0.4 } }]
};

export const tint = (hex, name) => { const c = new THREE.Color(hex), m = new THREE.Color(SKIN_MEAN[name]); return new THREE.Color(Math.min(c.r / m.r, 3), Math.min(c.g / m.g, 3), Math.min(c.b / m.b, 3)); };

function make([hex, skin, metal, { uv = false, weather = {}, ...o } = {}], extra = {}) {
  const m = new THREE.MeshStandardMaterial({ color: tint(hex, skin), roughness: 1, metalness: metal });
  wearSkin(m, skin, { box: !uv, drift: 0, upright: true, soft: SOFT[skin] || 0, ...(SHIFT[skin] ? { shift: SHIFT[skin] } : {}), ...o, ...extra });
  m.userData.weather = weather;
  return m;
}

/** Grown crystals: wet-looking faces with the light going some way into them, and the lit plate that films are read on. */
export function crystalMaterials() {
  const grown = (color, opacity, name) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.07, metalness: 0, transparent: opacity < 1, opacity }); m.name = `lg-${name}`; m.userData.weather = { ash: 0, damp: 0, weep: 0, wet: 0 }; return m; };
  const lightPlate = new THREE.MeshStandardMaterial({ color: 0xb9b6a8, emissive: 0xffe2b4, emissiveIntensity: 0.75, roughness: 0.6 }); lightPlate.name = 'lg-lightPlate'; lightPlate.userData.weather = { ash: 0, damp: 0, weep: 0, wet: 0 };
  return { vitriol: grown(0x0d3f96, 0.94, 'vitriol'), alum: grown(0xd7dedb, 0.55, 'alum'), spar: grown(0xcfcabd, 0.66, 'spar'), garnet: grown(0x2c080c, 1, 'garnet'), fluor: grown(0x2c5244, 0.8, 'fluor'), smoke: grown(0x4c4036, 0.84, 'smoke'), lightPlate };
}

/** Everything but the columns, by key: the names the `forge` toolkit asks for are among them. */
export function ligarMaterials() {
  const M = {}, std = o => new THREE.MeshStandardMaterial(o);
  for (const [k, row] of Object.entries(SKINS)) { M[k] = make(row); M[k].name = `lg-${k}`; }
  Object.assign(M, { frame: M.darkSteel, cap: M.concrete });
  // A scanned thing carries its own colours.
  M.props = wearSkin(std({ color: 0xffffff, roughness: 1, metalness: 0 }), 'props', { box: false, mixing: 0, drift: 0 });
  M.props.userData.weather = { ash: 0.05, damp: 0.12, weep: 0, wet: 0.4 };
  for (const [k, hex, rough, metal] of [
    ['copper', 0x9c6440, 0.45, 0.85], ['brass', 0x9a8048, 0.42, 0.85], ['stainless', 0xaeb2b4, 0.3, 0.95], ['rubber', 0x1d1c1c, 0.82, 0], ['belt', 0x201f1f, 0.72, 0], ['void', 0x0a0b0b, 1, 0], ['porcelain', 0x5a3524, 0.2, 0],
    ['pane', 0x11171a, 0.06, 0], ['sash', 0xa9aaa5, 0.6, 0.1], ['rope', 0x3a3a39, 0.6, 0.6], ['hemp', 0x8a7a5a, 0.95, 0], ['paper', 0xd8d4c6, 0.9, 0], ['cloth', 0x8c3f30, 0.95, 0], ['tarp', 0x46503f, 0.9, 0], ['soot', 0x1b1a19, 1, 0], ['oil', 0x14110d, 0.15, 0]
  ]) { M[k] = std({ color: hex, roughness: rough, metalness: metal }); M[k].name = `lg-${k}`; M[k].userData.weather = { ash: 0.06, damp: 0.12, weep: 0, wet: 0.5 }; }
  M.cloth.side = M.tarp.side = THREE.DoubleSide;
  M.pane.userData.weather = { ash: 0, damp: 0, weep: 0.15, wet: 0 };
  return M;
}

/** The columns' two materials, faces and heads. The builder tones each column by its vertices and lays its uvs in half metres. */
export function rockMaterials() {
  const one = (skin, weather, o) => {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: 0 });
    wearSkin(m, skin, { box: false, uvMetres: 2, mixing: 0, drift: 0.2, ...o });
    m.userData.weather = weather;
    m.name = `lg-column-${skin}`;
    return m;
  };
  const out = [one('face', { ash: 0.1, damp: 0.6, lichen: 0.55, weep: 0.5, wet: 0.6 }, { bump: 1.25 }), one('lid', { ash: 0.12, damp: 0.3, lichen: 0.75, weep: 0.1, wet: 0.9 }, { bump: 1.2 })];
  // Wet columns stand close and light each other's shaded sides, which the probe grid is too coarse to carry: without it the shade is black.
  addPatch(out[0], { key: 'lg-column-shade', share: '', indirect: () => ({ diffuse: float(1.55) }) });
  // The same rock underground: no moss, no rain, and the damp of a mine at its foot.
  out.inner = [one('face', { ash: 0, damp: 0.8, weep: 0.5, wet: 0 }, { bump: 1.35 }), one('lid', { ash: 0, damp: 0.3, weep: 0, wet: 0 }, { bump: 1.2 })];
  return out;
}

/** A material for something that moves: the same coat laid by the mesh's own uvs, so it goes with it. `metres` is what one uv unit covers. */
export function movingCopy(key, metres = 1) {
  const m = make([...SKINS[key].slice(0, 3), { ...SKINS[key][3], uv: true }], { uvMetres: metres });
  m.userData.weather = { ash: 0, damp: 0, weep: 0, wet: 0 };
  m.name = `lg-moving-${key}`;
  return m;
}

/* ------------------------------------------------ the coats: many colours, one material (`economy.js`) */

/** Coats worn by more than one key: name: [skin, metalness, options, keys]. The tint goes in the vertices. */
const COATS = {
  worn: ['worn', 0.2, { soft: 0.82, weather: STEEL }, ['steel', 'darkSteel', 'pipe', 'yellow', 'yellowClean', 'green', 'red', 'blue', 'rail', 'drum']],
  paint: ['paint', 0.08, { weather: STEEL }, ['plate', 'white']],
  metal: ['plate', 0.7, { rough: [0.75, 0.04], weather: STEEL }, ['galv', 'bare']],
  ribbed: ['profile', 0.2, { uv: true, weather: STEEL }, ['roof', 'cladding', 'claddingRed']],
  sheet: ['sheet', 0.3, { uv: true, weather: STEEL }, ['sheet', 'rustSheet']],
  loose: ['gravel', 0, { bump: 1.4, weather: { ash: 0, damp: 0.5, weep: 0 } }, ['gravel', 'scoria']]
};
/** What has no picture: one plain coat, its roughness and metalness carried by the vertices too. */
const PLAIN = ['copper', 'brass', 'stainless', 'rubber', 'belt', 'void', 'porcelain', 'sash', 'rope', 'hemp', 'paper', 'soot', 'oil'];
/** Past the near squares all of these are one weathered paint. */
const FAR = [...COATS.worn[3], ...COATS.paint[3], ...COATS.metal[3], ...PLAIN, 'chequer', 'grating', 'rusted', 'timber', 'forms', 'floor', 'tube', 'sawn'];

/** @returns {{ near: Map, far: Map, fine: Map }} what each material is drawn with at each range: `{ mat, c }`, the colour carrying `rm` where the coat reads it. */
export function makeCoats(M) {
  const near = new Map(), far = new Map(), fine = new Map(), rm = () => attribute('rm', 'vec2');
  const shine = m => addPatch(m, { key: 'lg-shine', share: '', roughness: () => rm().x, metalness: () => rm().y });
  const white = m => { m.color.set(0xffffff); m.vertexColors = true; return m; };
  const carried = (k, skin) => { const row = SKINS[k], hex = row ? row[0] : M[k].color.getHex(), c = skin ? tint(hex, skin) : new THREE.Color(hex); c.rm = row ? [0.66, row[2]] : [M[k].roughness, M[k].metalness]; return c; };
  for (const [name, [skin, metal, o, keys]] of Object.entries(COATS)) {
    const m = M[`coat_${name}`] = white(make([0xffffff, skin, metal, o])); m.name = `lg-coat-${name}`;
    for (const k of keys) near.set(M[k], { mat: m, c: tint(SKINS[k][0], skin) });
  }
  const plain = M.coat_plain = shine(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: 1 })); plain.name = 'lg-coat-plain'; plain.userData.weather = { ash: 0.06, damp: 0.12, weep: 0, wet: 0.5 };
  for (const k of PLAIN) near.set(M[k], { mat: plain, c: carried(k) });
  for (const k of FAR) if (k !== 'tube') fine.set(M[k], { mat: plain, c: carried(k) });
  const off = M.coat_far = shine(white(make([0xffffff, 'worn', 1, { soft: 0.9, weather: STEEL }]))); off.name = 'lg-coat-far';
  for (const k of FAR) far.set(M[k], { mat: off, c: carried(k, 'worn') });
  return { near, far, fine };
}
