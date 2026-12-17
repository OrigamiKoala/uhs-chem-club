/**
 * verify-split.mjs — what the first page load downloads.
 *
 * A first visit downloads and runs everything `src/main.js` reaches through static imports before the ship can
 * appear. It used to reach every world, every screen and the bench engine, about 7 MB of script, and a fresh visit
 * took up to 10 s. Worlds now load when the player first goes to one (`stage.loadWorld`, `WORLD_MODULES` in
 * `src/three/stage.js`) and screens load on demand (`screen()` in `src/router.js`). One static import can pull all of
 * that back in, so this walks the static import graph from `src/main.js` and fails if it reaches:
 *   - any world's module (the files `WORLD_MODULES` imports), Erebus included;
 *   - the bench engine or kits (`src/learn/engine/`, `src/learn/table/`), or a quest file;
 *   - the maths typesetter (KaTeX, `src/ui/math.js`), the story modal or the cutscene player;
 *   - any screen but the star map and the voyage HUD.
 * It also fails if the star map leaves the first load: it must open without waiting on the network.
 *
 * Dynamic `import()` is not followed: that is the point of it.
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
const check = (ok, msg) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) failed++; };

// `import x from '…'`, `import { a,\n b } from "…"`, `import '…'`, `export { a } from '…'`, `export * from '…'`.
const STATIC = /(?:^|[;\n}])\s*(?:import|export)\s*(?:[\w$*{}\s,]+?\s*from\s*)?['"]([^'"]+)['"]/g;
const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\'"])\/\/[^\n]*/g, '$1');

const graph = new Map(); // file (repo-relative) -> importer that first reached it
const bare = new Map();  // package name -> importer
const queue = ['src/main.js'];
graph.set('src/main.js', null);
while (queue.length) {
  const file = queue.shift();
  const src = stripComments(readFileSync(join(root, file), 'utf8'));
  for (const m of src.matchAll(STATIC)) {
    const spec = m[1];
    if (!spec.startsWith('.')) { if (!bare.has(spec)) bare.set(spec, file); continue; }
    let target = relative(root, resolve(root, dirname(file), spec));
    if (!/\.(m?js|json)$/.test(target) && existsSync(join(root, target + '.js'))) target += '.js';
    if (!target.endsWith('.js') && !target.endsWith('.mjs')) { graph.set(target, graph.get(target) ?? file); continue; }
    if (graph.has(target)) continue;
    graph.set(target, file);
    queue.push(target);
  }
}

/** The chain of imports from main.js to `file`, for the failure message. */
function chain(file) {
  const out = [file];
  for (let f = graph.get(file); f; f = graph.get(f)) out.push(f);
  return out.reverse().join(' → ');
}

console.log(`\nfirst load: ${graph.size} files reached from src/main.js by static import`);

const stageSrc = readFileSync(join(root, 'src/three/stage.js'), 'utf8');
const worldFiles = [...stageSrc.matchAll(/^\s*\w+:\s*\(\)\s*=>\s*import\(["']\.\/([\w-]+\.js)["']\)/gm)].map(m => `src/three/${m[1]}`);
check(worldFiles.length >= 15 && worldFiles.includes('src/three/world.js'), `stage.js WORLD_MODULES lists the ${worldFiles.length} worlds, Erebus included`);
for (const w of worldFiles) check(!graph.has(w), graph.has(w) ? `a world is in the first load: ${chain(w)}` : `${w} is not in the first load`);

// bench-host.js is a registry with no imports that main.js fills at boot: it is allowed.
const banned = [...graph.keys()].filter(f => f !== 'src/learn/engine/bench-host.js').filter(f =>
  f.startsWith('src/learn/engine/') || f.startsWith('src/learn/table/') || f.startsWith('src/learn/quests/') ||
  f === 'src/ui/math.js' || f === 'src/story/story-modal.js' || f === 'src/ui/cutscene-player.js');
check(banned.length === 0, banned.length ? `bench engine, kits, quests or typesetting in the first load:\n         ${banned.map(chain).join('\n         ')}` : 'no bench engine, kit, quest file, typesetter, story modal or cutscene player in the first load');

const katex = [...bare.keys()].filter(p => p === 'katex' || p.startsWith('katex/'));
check(katex.length === 0, katex.length ? `KaTeX is in the first load: ${chain(bare.get(katex[0]))} → ${katex[0]}` : 'KaTeX is not in the first load');

const ALLOWED_SCREENS = new Set(['src/screens/starmap.js', 'src/screens/voyage.js']);
const screens = [...graph.keys()].filter(f => f.startsWith('src/screens/') && !ALLOWED_SCREENS.has(f));
check(screens.length === 0, screens.length ? `screens in the first load (load them through screen() in router.js):\n         ${screens.map(chain).join('\n         ')}` : 'no screen but the star map and voyage HUD in the first load');
check(graph.has('src/screens/starmap.js'), 'the star map is in the first load, so it opens without a wait');

if (failed) { console.log(`\nSPLIT FAILED — ${failed} problem${failed === 1 ? '' : 's'}`); process.exit(1); }
console.log('\nSPLIT OK');
