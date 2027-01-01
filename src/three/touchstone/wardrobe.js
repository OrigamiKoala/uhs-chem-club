/**
 * touchstone/wardrobe.js — what everything at the old laboratory is made of: each material a photographed skin (`scan/skin.js`) under a tint. Nothing here is
 * painted by a program. The laboratory glass and metal are `labware.js`'s own (`labMaterials`).
 */

import * as THREE from 'three';
import { wardrobe } from '../scan/skin.js';
import { picture } from './pictures.js';

/** What one tile of each picture covers, in metres, and its mean colour (sRGB). */
const SKINS = {
  turf: [2, 0x5d583f], gravel: [2, 0xa39a86], plaster: [2, 0xcdc7b9],
  'brinewire:ashlar': [2, 0x9a958a], 'brinewire:tiles': [2, 0x70685d], 'brinewire:marble': [3, 0x7d7b78], 'brinewire:glazed': [1.27, 0xc8c6bd], 'brinewire:rock': [2, 0x6d6962],
  'teeter:dressed': [2, 0xa89e8e], 'teeter:oak': [1.4, 0x766d63], 'mirrowen:slate': [3, 0x4e5257], 'mirrowen:plaster': [2, 0xc6c5c5], 'mirrowen:brick': [2, 0x62433a], 'mirrowen:paint': [2.2, 0xc3c1c0],
  'mirrowen:setts': [2, 0x787877], 'mirrowen:grey': [1.5, 0x706c68], 'mirrowen:props': [1, 0x5a524a], 'verdigris:copper': [2, 0x6f877c], 'verdigris:iron': [2.2, 0x45413c], 'tallow:steel': [2.2, 0x5e4f44], 'quicklight:plate': [2, 0x767778]
};
const metres = Object.fromEntries(Object.entries(SKINS).map(([k, v]) => [k, v[0]])), mean = Object.fromEntries(Object.entries(SKINS).map(([k, v]) => [k, v[1]]));
export const wearSkin = wardrobe({ key: 'ts-skin', picture, metres, mean });

/** Every material by its key. */
export function touchstoneMaterials() {
  const M = {};
  // `shine` under 1: a stuff of blades or crumbs, which has no face to shine. As one smooth sheet it goes white toward the sun, as if it were varnished.
  const put = (key, skin, color, { shine = 1, ...o } = {}, metalness = 0) => { const m = shine < 1 ? new THREE.MeshPhysicalMaterial({ color, roughness: 1, metalness, specularIntensity: shine }) : new THREE.MeshStandardMaterial({ color, roughness: 1, metalness }); m.name = key; M[key] = wearSkin(m, skin, o); return m; };
  // Outside.
  put('turf', 'turf', 0xf6f4cf, { mixing: 0.7, drift: 0.3, bump: 0.9, soft: 0.55, shine: 0.16 }); put('gravel', 'gravel', 0xe6dac4, { mixing: 0.6, drift: 0.2, shine: 0.3 }); put('setts', 'mirrowen:setts', 0xe6dfd2, { shift: [0.5, 0], mixing: 0.4 });
  put('moor', 'turf', 0xc9cfa2, { scale: 4, mixing: 0.8, drift: 0.5, shine: 0.08 });
  put('ashlar', 'brinewire:ashlar', 0xfff4e2, { shift: [0.5, 0.5], mixing: 0.35, drift: 0.14, streaks: 0.16 }); put('dressed', 'teeter:dressed', 0xfff6ea, { mixing: 0.3, streaks: 0.12 });
  put('slate', 'mirrowen:slate', 0xe8ecf2, { shift: [0.5, 0], mixing: 0.4, drift: 0.16, box: false }); put('brick', 'mirrowen:brick', 0xffe9dc, { shift: [0.5, 0], mixing: 0.4, streaks: 0.14 });
  put('lead', 'mirrowen:grey', 0xa9b0b8, { mixing: 0.5 }, 0.25); put('copper', 'verdigris:copper', 0xffffff, { streaks: 0.1 }, 0.2); put('rock', 'brinewire:rock', 0xe9e4d8, {});
  // Joinery: painted outside, oak within.
  put('joinery', 'mirrowen:paint', 0xf2eee2, { mixing: 0.3, drift: 0.05, rough: [0.7, 0], soft: 0.45 }); put('doorGreen', 'mirrowen:paint', 0x2f4238, { drift: 0.08, rough: [0.6, 0], soft: 0.5 });
  put('oak', 'teeter:oak', 0xc98f5c, { mixing: 0.3, rough: [0.72, 0] }); put('oakDark', 'teeter:oak', 0x7a5233, { mixing: 0.3, rough: [0.66, 0] });
  // Inside.
  put('plaster', 'plaster', 0xf0e9d8, { bump: 0.7, drift: 0.07, mixing: 0.4 }); put('ceiling', 'plaster', 0xfaf7f0, { bump: 0.4, drift: 0.04, mixing: 0.4 });
  put('glazed', 'brinewire:glazed', 0xffffff, { mixing: 0.25, drift: 0.05, rough: [0.8, 0], shift: [0.5, 0.25] }); put('floor', 'brinewire:tiles', 0xe9d3c0, { mixing: 0.3, shift: [0.5, 0.5], rough: [0.75, 0] });
  put('marble', 'brinewire:marble', 0xffffff, { mixing: 0.25, shift: [0.5, 0.5], rough: [0.62, 0] }); put('benchTop', 'mirrowen:grey', 0x4d4f52, { mixing: 0.4, drift: 0.05, rough: [0.45, 0.05], bump: 0.35, soft: 0.4 });
  // Metal.
  put('castIron', 'verdigris:iron', 0xb9b6b2, { scale: 0.7, soft: 0.3 }, 0.5); put('steel', 'quicklight:plate', 0xd9dde0, { mixing: 0.3, soft: 0.3 }, 0.6); put('darkSteel', 'tallow:steel', 0x6f737a, { soft: 0.35 }, 0.5);
  put('paintGreen', 'mirrowen:paint', 0x5f7566, { soft: 0.3 }); put('paintRed', 'mirrowen:paint', 0x8c3a2c, { soft: 0.3 }); put('paintBlue', 'mirrowen:paint', 0x44586c, { soft: 0.3 }); put('paintGrey', 'mirrowen:paint', 0x8b8f8e, { soft: 0.3 });
  put('props', 'mirrowen:props', 0xffffff, { box: false, mixing: 0, drift: 0 }, 0.1);
  const plain = (key, color, roughness, metalness = 0, more = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more }); m.name = key; M[key] = m; };
  plain('brass', 0xa9843f, 0.32, 0.9); plain('bright', 0xb4b6b6, 0.24, 0.95); plain('rubber', 0x1b1a19, 0.84); plain('enamel', 0x24382f, 0.28); plain('enamelWhite', 0xe4dfd2, 0.3); plain('paper', 0xd6ceb9, 0.94); plain('ink', 0x22201d, 0.9);
  plain('touch', 0x0d0e10, 0.16, 0.05); plain('gold', 0xc99b3c, 0.3, 1); plain('soil', 0x2f2720, 1); plain('rope', 0x8a6f4e, 0.95);
  plain('pane', 0xcfdcdc, 0.05, 0, { transparent: true, opacity: 0.16, depthWrite: false }); plain('roofGlass', 0xdfe8e8, 0.12, 0, { transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide });
  plain('lantern', 0xffe3b0, 0.5, 0, { emissive: 0xffcf8a, emissiveIntensity: 2.4 });
  return M;
}
/** The same coat on a thing that moves: laid by its own uvs. */
export const plainOf = M => ({ wood: M.oak, stone: M.benchTop, steel: M.steel, dark: M.darkSteel, bright: M.bright });
