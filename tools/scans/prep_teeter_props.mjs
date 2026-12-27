/**
 * scans/prep_teeter_props.mjs — cut Teeter's scanned props (CC0, Poly Haven) down and pack their shapes into one file.
 *
 *   node tools/scans/prep_teeter_props.mjs <download dir> public/textures/teeter/real src/three/world-data/teeter-props.json
 */
import fs from 'node:fs';
import { packProps } from './pack-props.mjs';
const [dl, out, json] = process.argv.slice(2);
const list = fs.readFileSync(new URL('prep_teeter_props.txt', import.meta.url), 'utf8').split('\n').filter(l => l && l[0] !== '#').map(l => l.trim().split(/\s+/));
const piece = ([, a, t, nodes]) => [a.split('/')[0], nodes === '*' ? null : nodes.split('+'), +t], of = bare => Object.fromEntries(list.filter(r => (r[4] === 'bare') === bare).map(r => [r[0], piece(r)]));
packProps({ dl, out, json, grid: 8, rows: 6, pieces: of(false), bare: of(true) });
