/**
 * scans/prep_bellows_props.mjs — cut Bellows' scanned props (CC0, Poly Haven) down and pack them into one file.
 *
 *   node tools/scans/prep_bellows_props.mjs <download dir> public/textures/bellows/real src/three/world-data/bellows-props.json
 *
 * Also writes <download dir>/props.json, the order in which `prep_bellows.py`'s part `props` lays their pictures in the 5 x 5 sheet: run this
 * first. How they are packed: pack-props.mjs.
 */
import fs from 'node:fs';
import { packProps } from './pack-props.mjs';
const [dl, out, json] = process.argv.slice(2);
/** name: [asset, nodes (null: all), triangles], in the order of the sheet's squares, left to right from the top. */
export const PIECES = {
  drum: ['barrel_03', null, 1473], keg: ['Barrel_02', null, 1900], crate: ['wooden_crate_02', null, 2400], truck: ['hand_truck', null, 3200], pendant: ['hanging_industrial_lamp', ['hanging_industrial_lamp'], 2600],
  walllamp: ['industrial_wall_lamp', null, 1500], extinguisher: ['korean_fire_extinguisher_01', null, 2200], lifebuoy: ['lifebuoy', null, 1800], toolbox: ['metal_toolbox', null, 2200], chest: ['metal_tool_chest', null, 3000],
  cart: ['tool_cart', null, 3600], trolley: ['industrial_storage_cart', null, 3600], welder: ['portable_welding_cart', null, 5200], bottle: ['propane_tank', null, 1500], tank: ['small_lpg_tank', null, 2000],
  compressor: ['old_military_compressor', null, 6000], can: ['metal_jerrycan', null, 1800], stool: ['metal_stool_01', null, 1800], rack: ['worn_metal_rack', null, 2600], vice: ['bench_vice_01', null, 1600],
  drill: ['drill_press_01', null, 5200], locker: ['utility_box_01', null, 2200], cabinet: ['utility_box_02', null, 2400], switchbox: ['power_box_01', null, 1400], flood: ['security_light', ['security_light'], 1900]
};
fs.writeFileSync(`${dl}/props.json`, JSON.stringify(Object.values(PIECES).map(([a]) => [a, a === 'korean_fire_extinguisher_01' ? `${a}_body` : a])));
packProps({ dl, out, json, grid: 5, pieces: PIECES });
