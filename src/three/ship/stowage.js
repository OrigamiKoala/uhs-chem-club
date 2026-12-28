/**
 * ship/stowage.js — where the crew's things are lying: every scanned prop aboard, by room, in the ship's own metres.
 *
 * One baked group a room, so a room's things are one draw and are not drawn from the next room. `verify:ship` holds them clear of the
 * fittings, and the walk goes round whatever stands on the deck.
 */

import * as THREE from 'three';
import { prop } from './props.js';

const Q = Math.PI / 2;
/** [name, x, y, z, turn, options] */
const STOWED = {
  bridge: [
    ['extinguisher', -1.72, 0, 0.84, 0],
    ['thermos', 5.08, 1.034, 2.16, 0.6], ['cassette', 5.1, 1.034, 1.7, -Q + 0.2]
  ],
  quarters: [
    ['alarm', -5.4, 0.762, -0.42, Q - 0.3], ['binder', -5.14, 0.764, -0.24, 0.35], ['cassette', -5.42, 0.762, -0.2, Q + 0.2],
    ['suitcase', -2.3, 0, -1.94, 0.04], ['boots', -2.78, 0, -1.92, Math.PI + 0.15]
  ],
  berth_b: [
    ['thermos', -5.38, 0.762, -3.32, 0.4], ['binder', -5.1, 0.764, -3.24, -0.3], ['alarm', -5.4, 0.762, -2.62, Q],
    ['carton', -2.3, 0, -4.6, Q + 0.05], ['boots', -2.8, 0, -4.7, Math.PI - 0.2]
  ],
  cargo: [
    ['truck', 3.92, 0, -0.02, Math.PI], ['extinguisher', 1.68, 0, 0.1, Math.PI], ['can', 1.78, 0, -2.6, 0.05], ['can', 1.82, 0, -2.38, -0.12],
    ['case', 3.25, 1.945, -2.12, 0.08], ['carton', 5.1, 1.815, -1.98, 0.12], ['tote', 5.12, 1.815, -2.38, Q]
  ],
  stairwell: [
    ['extinguisher', 1.72, 0, -3.36, Math.PI], ['cabinet', 1.72, 0, -4.93, 0], ['medic', 1.72, 1.122, -4.95, 0.1]
  ],
  comms: [
    // The flask and the radio on the desk are comms.js's: the console's body is one section, whose box reaches over its own desk.
    ['toolbox', -2.3, 0, -5.56, Math.PI + 0.1], ['meter', -1.92, 0, -5.56, Math.PI - 0.2]
  ],
  airlock: [
    ['gloves', 2.62, 0.525, -7.36, 0.5], ['torch', 3.0, 0.525, -7.3, 1.2], ['jacket', 1.8, 0.95, -7.5, 0]
  ],
  furnace: [
    ['welder', 4.86, 0, -8.74, 0], ['chest', -5.14, 0, -8.34, Q], ['toolbox', -5.14, 0.653, -8.22, Q + 0.12], ['spanner', -5.12, 0.654, -8.54, 1.2],
    ['can', 1.66, 0, -8.14, 0.1], ['stool', 0.62, 0, -9.86, 0.4]
  ]
};

export function stow(ship) {
  for (const [room, things] of Object.entries(STOWED)) {
    const g = new THREE.Group();
    g.name = `stowage-${room}`;
    ship.group.add(g);
    ship.bake(g);
    for (const [name, x, y, z, ry = 0, o] of things) prop(ship, g, name, x, y, z, ry, o);
  }
}
