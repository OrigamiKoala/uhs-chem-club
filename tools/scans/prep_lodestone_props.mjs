/**
 * scans/prep_lodestone_props.mjs — cut Lodestone's scanned things (CC0, Poly Haven) down and pack them (pack-props.mjs).
 *
 *   node tools/scans/prep_lodestone_props.mjs <dir of glTF folders> <props|wild> public/textures/lodestone/real src/three/world-data
 *
 * `props` (what people left about) shares one 6 x 6 sheet, `wild` (rocks and what grows) one 4 x 4, their pictures laid in this order by
 * prep_lodestone_real.py, which reads the lists below. A scan with more than one material is given as asset/material.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { packProps } from './pack-props.mjs';

export const SETS = {
  props: { grid: 6, pieces: {
    drum: ['barrel_03', 900], comp: ['old_military_compressor/old_military_compressor', 4200], gen: ['portable_generator/portable_generator', 3400], weld: ['portable_welding_cart/portable_welding_cart', 3400], press: ['old_drill_press', 3000], ubox: ['utility_box_01', 800],
    ubox2: ['utility_box_02', 900], pbox: ['power_box_01', 1500], rack: ['worn_metal_rack', 1500], scart: ['industrial_storage_cart', 2200], tcart: ['tool_cart', 2400], chest: ['metal_tool_chest', 1700],
    search: ['portable_searchlight/portable_searchlight', 2200], scope: ['industrial_microscope', 3600], vice: ['bench_vice_01', 1500], desk: ['metal_office_desk', 1500], stool: ['metal_stool_01', 900], radio: ['vintage_radio_transceiver/vintage_radio_transceiver', 3800],
    toolbox: ['metal_toolbox', 900], can: ['metal_jerrycan', 900], crate: ['wooden_crate_01', 800], crateb: ['wooden_crate_02', 1200], case: ['old_military_crate', 900], truck: ['hand_truck', 2200],
    ladder: ['wooden_ladder', 1100], spade: ['rusted_spade_01', 700], pick: ['picke_dirty_01', 700], sledge: ['sledgehammer_01', 600], tyre: ['old_tyre', 900], barrier: ['concrete_road_barrier', 700],
    gas: ['small_lpg_tank', 1000], lantern: ['Lantern_01/Lantern_01_brass', 2200], hoist: ['overhead_crane/overhead_crane', 5200], sack: ['cement_bag', 844]
  } },
  wild: { grid: 4, pieces: {
    ra: ['namaqualand_boulder_02', 1100], rb: ['namaqualand_boulder_03', 900], rc: ['namaqualand_boulder_04', 900], rd: ['namaqualand_boulder_06', 800], re: ['rock_07', 700], rf: ['rock_09', 700], rg: ['namaqualand_boulder_05', 900],
    trunk: ['quiver_tree_01/quiver_tree_01_trunk', 1800], leaf: ['quiver_tree_01/quiver_tree_01_leaf', 5200], quiver: ['quiver_tree_02', 5200], deadtrunk: ['dead_quiver_trunk', 900], deadbranch: ['dead_quiver_branch_01', 900], branches: ['dry_branches_medium_01', 1500]
  } }
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [dl, set, out, data] = process.argv.slice(2), { grid, pieces } = SETS[set], work = `${dl}/.pack-${set}`;
  const list = {};
  for (const [name, [asset, tris]] of Object.entries(pieces)) {
    const [dir, mat] = asset.split('/');
    if (!mat) { list[name] = [dir, null, tris]; continue; }
    // A copy of the glTF that holds only the one material's faces, reading the same buffers.
    const g = JSON.parse(fs.readFileSync(`${dl}/${dir}/${dir}.gltf`)), k = g.materials.findIndex(m => m.name === mat); if (k < 0) throw new Error(`${asset}: no such material`);
    for (const m of g.meshes) m.primitives = m.primitives.filter(p => p.material === k);
    g.materials[k].alphaMode = 'OPAQUE';
    for (const b of g.buffers) b.uri = `../${dir}/${b.uri}`;
    const as = `${dir}~${mat}`; fs.mkdirSync(`${dl}/${as}`, { recursive: true }); fs.writeFileSync(`${dl}/${as}/${as}.gltf`, JSON.stringify(g)); list[name] = [as, null, tris];
  }
  fs.mkdirSync(work, { recursive: true }); fs.mkdirSync(out, { recursive: true });
  packProps({ dl, out: work, json: `${work}/man.json`, grid, pieces: list });
  fs.copyFileSync(`${work}/props.bin`, path.join(out, `${set}.bin`)); fs.copyFileSync(`${work}/man.json`, path.join(data, `lodestone-${set}.json`));
}
