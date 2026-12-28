/**
 * scans/prep_ship_props.mjs — cut the Avalon's scanned props (CC0, Poly Haven) down and pack their shapes into one file.
 *
 *   node tools/scans/prep_ship_props.mjs <download dir> public/textures/ship/real src/three/world-data/ship-props.json
 *
 * Their pictures: python3 -I tools/scans/prep_ship_real.py <download dir> public/textures/ship/real props
 */
import fs from 'node:fs';
import { packProps } from './pack-props.mjs';
const [dl, out, json] = process.argv.slice(2);
const list = fs.readFileSync(new URL('prep_ship_props.txt', import.meta.url), 'utf8').split('\n').filter(l => l && l[0] !== '#').map(l => l.trim().split(/\s+/));
packProps({ dl, out, json, grid: 6, rows: 4, pieces: Object.fromEntries(list.map(([n, a, t, nodes]) => [n, [a, nodes === '*' ? null : nodes.split('+'), +t]])) });
