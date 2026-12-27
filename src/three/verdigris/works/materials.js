/**
 * verdigris/works/materials.js — What the great works are made of besides the fort's own stone, oak, copper and iron.
 *
 * Two kinds. ROUND work (a drum tower, a kiln, a boiler) reads the part's own uvs, laid in metres: a skin laid from the world would change axis
 * round the drum and show a seam at every quarter. What MOVES reads them too, or its surface would slide over it as it turned.
 */

import * as THREE from 'three';
import { wearSkin, SKIN_MEAN } from '../skin.js';

export function workMaterials() {
  const std = o => new THREE.MeshStandardMaterial(o), two = THREE.DoubleSide;
  const like = (hex, skin, k = 1) => { const c = new THREE.Color(hex), m = new THREE.Color(SKIN_MEAN[skin]); return new THREE.Color(c.r / m.r, c.g / m.g, c.b / m.b).multiplyScalar(k); };
  const wear = (skin, opts, o = {}) => wearSkin(std({ roughness: 1, metalness: 0, ...o }), skin, opts);
  const M = {
    // Round masonry.
    drum: wear('wall', { box: false, bump: 1.5, mixing: 0.55, drift: 0.22, marsh: 1, moss: 0.8 }),
    // Turned stone: shafts, bases, basins.
    shaft: wear('dressed', { box: false, bump: 1.1, scale: 0.8, mixing: 0.4, drift: 0.24, marsh: 1, moss: 0.7 }),
    drumBrick: wear('brick', { box: false, bump: 1.4, mixing: 0.4, drift: 0.3, marsh: 0.8, moss: 0.6 }),
    brickG: wear('brick', { mixing: 0, relief: 0.022, drift: 0.26, marsh: 1, moss: 0.8 }),
    // Copper beaten round a former, and copper kept bright by use.
    sheetCopper: wear('copper', { box: false, scale: 0.9, drift: 0.2 }, { metalness: 0.35, side: two }),
    // The browned copper of a still: the scan is of green copper, so this one is tinted iron, as the fort's bright copper is.
    stillCopper: wear('iron', { box: false, scale: 0.5, rough: [0.55, 0], drift: 0.3 }, { color: like(0x9c5a36, 'iron', 0.85), metalness: 0.9, side: two }),
    // Iron that turns, iron that is painted, iron that has rusted through.
    gearIron: wear('iron', { box: false, scale: 0.6 }, { color: 0xb9bcba, metalness: 0.55 }),
    gearRust: wear('rust', { box: false, scale: 0.7 }, { color: 0xe8e2dc, metalness: 0.3, side: two }),
    gearRed: wear('chipped', { box: false, scale: 0.7, drift: 0.35 }, { color: like(0x5c2a22, 'chipped'), metalness: 0.15 }),
    gearGreen: wear('chipped', { box: false, scale: 0.7, drift: 0.35 }, { color: like(0x3d433d, 'chipped'), metalness: 0.15 }),
    // The giant's plates: green, streaked, open to the sky from behind.
    statue: wear('copper', { scale: 1.25, bump: 1.2, drift: 0.4, marsh: 1.2, moss: 0.45 }, { metalness: 0.3, side: two }),
    // Barked canvas, old rope nets, lime.
    sail: wear('sacking', { box: false, scale: 2.2, bump: 0.9, drift: 0.35 }, { color: like(0x553426, 'sacking', 0.9), side: two }),
    canvas: wear('sacking', { box: false, scale: 2.2, bump: 1.2, drift: 0.55 }, { color: like(0x857a62, 'sacking'), side: two }),
    lime: wear('salt', { bump: 1.2, drift: 0.2 }, { color: 0xf4f1e8 }),
    // Old glass: thin, green at its edge, silvered with dirt.
    pane: std({ color: 0x9db8a4, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.3, depthWrite: false, side: two })
  };
  // None of it stands in a room: the rooms' darkness (`lib/cover.js`) has nothing to say to it.
  for (const m of Object.values(M)) m.userData.noWorldCover = true;
  return M;
}
