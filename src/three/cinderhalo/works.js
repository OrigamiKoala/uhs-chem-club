/** cinderhalo/works.js — what `CinderHaloWorld.initWorks` builds, in order, and the ground each thing stands on. */
import { ARCH } from './arch.js';
import { YARDS } from './yards.js';
import { LANDING } from './field.js';
import { FAR } from './far.js';
import { CROSSINGS } from './crossings.js';

/** What stands on the ground and shuts the sky out beside it: [x, z, half width, half depth]. */
export const FOOTINGS = Object.freeze([
  [17.9, 58.6, 2, 3.3], [18.2, 70.6, 3.7, 2.3], [-18.2, 73.4, 1.6, 6], // the landing: cabins, tent, transporter
  [-56.8, 18.6, 2.7, 3.2], [-72.3, 13.1, 5, 2.3], [-58.5, -42.8, 3.1, 1.4], [-60.6, -38.6, 0.7, 2.2], [-58.3, -31.6, 1.4, 4.0], [-74.6, -47.2, 4, 1.7], // drums, blocks, flask, generator
  [-9.2, -78.4, 1, 0.8], [-18.4, -68.2, 2.8, 1.2], [38.9, -58.5, 5.1, 3.2], [51.1, -72.3, 2.1, 5.1], // the magnet's lorry, cylinders, cold traps
  [56.5, -11.3, 3.2, 6.2], [71, -0.8, 6, 1.8], [71.6, -22.8, 4.6, 1.5], [40.6, 17.6, 7.2, 2.1], [30.9, 26.4, 2.6, 2.6], // casks, modules, the cask lorry, coolers, the tower's foot
  [-19.6, -14.6, 1.3, 2.7], [18.4, -20.6, 1.5, 1.9] // the skip, the shielded cabin
]);
export const WORKS = Object.freeze([...LANDING, ...ARCH, ...YARDS, ...CROSSINGS, ...FAR]);
