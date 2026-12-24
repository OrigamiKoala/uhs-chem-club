/**
 * scans/prep_tallow_props.mjs — cut Tallow's scanned props (CC0, Poly Haven) down and pack them into one file.
 *
 *   node tools/scans/prep_tallow_props.mjs <download dir> public/textures/tallow/real src/three/world-data/tallow-props.json
 *
 * Every piece shares one picture (`prep_tallow.py` part `props` lays the sixteen of them in a 4 x 4 sheet in this order), so its uvs are moved
 * into its own square here, and the whole yard's clutter is one material. Positions are 16-bit inside the piece's own box, normals 8-bit, uvs
 * 16-bit over the sheet. A piece stands with its middle over the origin and its foot at y 0; the JSON gives its size (the walk's colliders, the
 * overlap checks and Node's stand-ins read it) and where its numbers lie in props.bin.
 */
import { packProps } from './pack-props.mjs';
const [dl, out, json] = process.argv.slice(2);
/** name: [asset, nodes (null: all), triangles], in the order of the sheet's squares, left to right from the top. */
export const PIECES = {
  drum: ['barrel_03', null, 1473], crate: ['wooden_crate_02', null, 2400], tyre: ['old_tyre', null, 1500], rim: ['rusted_wheel_rim_01', null, 2200],
  truck: ['hand_truck', null, 3200], lamp: ['hanging_industrial_lamp', ['hanging_industrial_lamp'], 2600], can: ['metal_jerrycan', null, 1800], stool: ['metal_stool_01', null, 1800],
  chest: ['metal_tool_chest', null, 3000], bin: ['metal_trash_can', ['metal_trash_can_rust', 'metal_trash_can_rust_handle_left', 'metal_trash_can_rust_handle_right', 'metal_trash_can_rust_lid'], 2600], compressor: ['old_military_compressor', null, 6000], spade: ['rusted_spade_01', null, 900],
  cabinet: ['utility_box_02', null, 2400], cart: ['tool_cart', null, 3600], rack: ['worn_metal_rack', null, 2600], barrier: ['concrete_road_barrier', null, 2200]
};
/** Only their shape is used: they wear Tallow's own skins (sacking; rock). */
const BARE = { sack: ['cement_bag', null, 844], stonea: ['namaqualand_boulder_04', null, 1400], stoneb: ['namaqualand_boulder_05', null, 1200], stonec: ['namaqualand_boulder_02', null, 1400] };

packProps({ dl, out, json, pieces: PIECES, bare: BARE });
