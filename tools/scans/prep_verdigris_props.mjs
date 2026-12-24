/**
 * scans/prep_verdigris_props.mjs — cut Verdigris's scanned props (CC0, Poly Haven) down and pack them into one file.
 *
 *   node tools/scans/prep_verdigris_props.mjs <download dir> public/textures/verdigris/real src/three/world-data/verdigris-props.json
 *
 * Every piece shares one picture: `prep_verdigris.py` part `props` lays them in a 4 x 4 sheet by the square given here (`pack-props.mjs`).
 */
import { packProps } from './pack-props.mjs';
const [dl, out, json] = process.argv.slice(2);
export const PIECES = {
  barrel: ['wooden_barrels_01', ['wooden_barrels_01_barrel01'], 2600, 0], cask: ['wine_barrel_01', null, 2200, 1], bucket: ['wooden_bucket_01', null, 1500, 2], tub: ['wooden_bucket_02', null, 1500, 3],
  lantern: ['Lantern_01', ['Lantern_01'], 2600, 4], crate: ['wooden_crate_01', null, 1800, 5], jug: ['metal_jug', null, 1100, 6], pot: ['brass_pot_01', null, 1000, 7],
  stool: ['wooden_stool_01', null, 1400, 8], table: ['wooden_table_02', null, 196, 9], stump: ['tree_stump_02', null, 2600, 10], trunk: ['dead_tree_trunk_02', null, 4200, 11],
  rocka: ['rock_moss_set_02', ['rock_moss_set_02_rock09'], 900, 12], rockb: ['rock_moss_set_02', ['rock_moss_set_02_rock12'], 900, 12], rockc: ['rock_moss_set_02', ['rock_moss_set_02_rock13'], 1100, 12],
  sconce: ['industrial_wall_lamp', null, 1500, 13], ladder: ['wooden_ladder', null, 1600, 14], log: ['dead_tree_trunk', null, 1600, 15]
};
/** Only its shape is used: it wears Verdigris's own sacking. */
const BARE = { sack: ['cement_bag', null, 844] };
packProps({ dl, out, json, pieces: PIECES, bare: BARE });
