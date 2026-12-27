/**
 * scans/prep_ligar_props.mjs — cut Ligar's scanned stones (CC0, Poly Haven) down and pack them into one file.
 *
 *   node tools/scans/prep_ligar_props.mjs <download dir> public/textures/ligar/real src/three/world-data/ligar-props.json
 */
import fs from 'node:fs';
import { packProps } from './pack-props.mjs';
const [dl, out, json] = process.argv.slice(2);
const rows = fs.readFileSync(new URL('prep_ligar_props.txt', import.meta.url), 'utf8').split('\n').filter(l => l && l[0] !== '#').map(l => l.trim().split(/\s+/));
packProps({ dl, out, json, pieces: {}, bare: Object.fromEntries(rows.map(([n, a, node, t]) => [n, [a, node === '*' ? null : [node], +t]])) });
