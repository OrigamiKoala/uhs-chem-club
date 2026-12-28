/**
 * ship/light-plan.js — what gives light aboard, and how much.
 *
 * ONE LIST FOR THE EYE AND FOR THE BAKE. A lamp's number is the radiance of its face, in the same units the picture is drawn in: a wall that
 * comes out mid-grey stands near 0.2, so a diffuser at 20 is a lamp and burns out to white on the glass, as it does in a photograph.
 * `lampMaterial` draws the face with it, and `tools/bake-ship.mjs` lights the ship from every triangle that wears one. Change a number here
 * and the light is stale until the bake is run again (`verify:ship` says so).
 *
 * `glows: false` marks indicators: a lens a centimetre wide is something to look at and lights nothing.
 */
import * as THREE from 'three';

/** name: [sRGB hex of the light's colour, radiance, lights the room] */
export const LAMPS = {
  // The deckhead troughs: tungsten behind an opal lens, the light nearly every room is seen by.
  troughMat: [0xffeedd, 42, true],
  luminaireMat: [0xfff0e2, 32, true],
  luminaireWarmMat: [0xffd3a2, 38, true],
  halogenMat: [0xffcf98, 32, true],
  // Lines and slits let into the structure: they mark an edge and wash the plate beside them.
  stripAmberMat: [0xffb666, 14, true],
  stripDimMat: [0xffa548, 0.8, false],
  underglowMat: [0xffb468, 18, true],
  emberMat: [0xff7a2c, 19, true],
  // The reactor's window and seam.
  fireMat: [0xff8238, 48, true],
  amberLampMat: [0xffa52e, 2.4, false],
  greenLampMat: [0x8fd050, 1.5, false],
  redLampMat: [0xff4530, 2.0, false]
};

/** What a lit screen gives, times the mean of its own picture. */
export const SCREEN_GAIN = 1.3;

/** The star the ship lies off, through the canopy and the ports: its direction (towards it), colour and irradiance square on. */
export const STAR = { from: [-8, 16, 26], color: 0xfff1de, irradiance: 9 };
/** The rest of the sky as the hull sees it: the lit face of the gas giant ahead, faint and warm, on black. */
export const SKY = { color: 0xd8c0a0, radiance: 0.05 };

export function lampMaterial(name) {
  const [hex, radiance, lights] = LAMPS[name];
  const m = new THREE.MeshBasicMaterial();
  m.color.set(hex).multiplyScalar(radiance);
  m.userData.lamp = { name, radiance, lights };
  return m;
}
