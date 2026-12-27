/**
 * scans/prep_brinewire_props.mjs — cut Brinewire's own scanned props (CC0, Poly Haven) down and pack them into one file (pack-props.mjs).
 *
 *   node tools/scans/prep_brinewire_props.mjs <dir of glTF folders> public/textures/brinewire/real src/three/world-data/brinewire-props.json
 *
 * Their pictures are laid in a 3 x 3 sheet in this order by prep_brinewire.py's part `props`. The rest of the clutter is Bellows' and Ember Reach's.
 */
import { packProps } from './pack-props.mjs';
const [dl, out, json] = process.argv.slice(2);
packProps({ dl, out, json, grid: 3, pieces: {
  buoy: ['ocean_buoy', null, 2600], marker: ['lateral_sea_marker', null, 3200], radio: ['vintage_radio_transceiver', ['vintage_radio_transceiver', 'vintage_radio_transceiver_dial', 'vintage_radio_transceiver_microphone', 'vintage_radio_transceiver_morse_key_arm'], 5200],
  clock: ['wall_clock', null, 1400], chair: ['SchoolChair_01', null, 1800], jacket: ['life_jacket', null, 1600], sconce: ['industrial_wall_sconce', null, 1600], tyre: ['old_tyre', null, 900], barrel: ['wooden_barrels_01', ['wooden_barrels_01_barrel01'], 1600]
} });
