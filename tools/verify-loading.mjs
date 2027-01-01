#!/usr/bin/env node
/**
 * verify-loading.mjs — Nothing that builds a 3D scene runs without the loading plate.
 *
 * Building a world, a bench or the Charge Gardens chamber blocks the page. The
 * player must see the loading plate (src/ui/loading-screen.js) instead of a
 * screen that ignores their click. This check fails when:
 *
 *   1. A new place in the code builds or enters a 3D scene that is not in the
 *      ledger below. Cover it with the plate (runWithLoading, or a route the
 *      router already covers), then add it to the ledger with the reason it is covered.
 *   2. The wiring that puts the plate up is missing (boot, router, stage frame count).
 *   3. The plate's own timing is wrong (simulated with a stand-in DOM).
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');
const fails = [];
const fail = msg => fails.push(msg);

/* ------------------------------------------------------- 1. call-site ledger */

// Calls that build or enter a 3D scene.
const HEAVY = /new QuestViewer\(|\.worldFor\(|\.enter[A-Z][A-Za-z]*Scene\(|\.enterWorldScene\(|\.enter\(stage\b|_setupWebGL\(\)|new BossArena\(/g;

// file -> [count, why it is covered]. Definitions inside stage.js are not calls.
const LEDGER = {
  'src/router.js': [2, 'enterShipScene: tryVoyage boarding (cheap, ship is built) and _drawRoute (deferred behind the plate by handleRoute)'],
  'src/learn/worlds3d.js': [15, 'w3d.enter wrappers; only called from route renders listed here'],
  'src/screens/learn-world.js': [3, 'route render (router plate) and the Quests list jump on the world already in view'],
  'src/screens/learn-quest.js': [5, 'route render: router plate; bench module held with holdLoading; 3D turned on at a bench (runWithLoading)'],
  'src/learn/fight/lab/lab.js': [1, 'a page of its own for the dev server (lab.html); no route opens it and the build leaves it out'],
  'src/three/voyage.js': [1, '_prepare: reached from router onLaunch (runWithLoading) or the queued request (runWithLoading)'],
  'src/three/stage.js': [18, 'enter*Scene bodies call worldFor; builtWorld only reads; _setupWebGL at boot (boot plate) and on 3D On (runWithLoading)']
};

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith('.js')) out.push(p);
  }
  return out;
}

const seen = {};
for (const file of walk(src)) {
  const rel = relative(root, file).split('\\').join('/');
  const code = readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
  const lines = code.split('\n');
  let n = 0;
  for (const line of lines) {
    // A method definition (`enterTallowScene(a, b) {`) is not a call.
    if (/^\s*(async\s+)?[A-Za-z_]+\([^)]*\)\s*\{\s*$/.test(line)) continue;
    n += (line.match(HEAVY) || []).length;
  }
  if (n) seen[rel] = n;
}
for (const [rel, n] of Object.entries(seen)) {
  const entry = LEDGER[rel];
  if (!entry) fail(`${rel}: ${n} call(s) that build a 3D scene, not in the ledger. Put them under the loading plate, then list them in tools/verify-loading.mjs.`);
  else if (entry[0] !== n) fail(`${rel}: ${n} scene-building call(s), ledger says ${entry[0]}. Check the new or removed one is under the loading plate, then update the ledger.`);
}
for (const rel of Object.keys(LEDGER)) if (!seen[rel]) fail(`${rel}: listed in the ledger but has no scene-building calls; remove it from the ledger.`);

/* ------------------------------------------------------------- 2. wiring */

const read = rel => readFileSync(join(root, rel), 'utf8');
const html = read('index.html');
if (!/id="loading-screen"[^>]*class="loading-screen is-active is-first\b[^"]*"/.test(html)) fail('index.html: the loading plate must be in the page and up from the first paint.');

const main = read('src/main.js');
const iBegin = main.indexOf('beginLoading()');
const iPaint = main.indexOf('await afterPaint()');
const iInit = main.indexOf('stage.init()');
const iEnd = main.indexOf('endBootLoading()', main.indexOf('router.init()'));
if (!(iBegin >= 0 && iPaint > iBegin && iInit > iPaint && iEnd > iInit)) fail('src/main.js: boot must hold the plate, wait for it to paint, build the stage, and release it after router.init().');

const router = read('src/router.js');
if (!/routeNeedsLoading\(raw\)[\s\S]{0,600}beginLoading\(\)[\s\S]{0,200}afterPaint\(\)[\s\S]{0,300}_drawRoute\(/.test(router)) fail('src/router.js: a route that builds a scene must put the plate up and wait for a paint before _drawRoute.');
if (!/onLaunch:[\s\S]{0,300}runWithLoading/.test(router)) fail('src/router.js: launching a voyage to an unbuilt world must run under the plate.');

const stage = read('src/three/stage.js');
if (!/skipRefresh\(now(?:,\s*[^)]+)?\)\) return;[\s\S]{0,80}noteStageFrame\(drawsSettled\(this\.renderer\)\);/.test(stage)) fail('src/three/stage.js: render() must count frames (noteStageFrame) so the plate lifts after the new scene is drawn.');
if (!/if \(!flown\) holdLoading\(world\.madeWhole\);/.test(stage)) fail('src/three/stage.js: warmWorld must hold the plate until a world walked onto is whole.');
if (/this\.camera\.add\(\s*this\.cameraLight\s*\)/.test(stage)) fail('src/three/stage.js: cameraLight must live on shipScene, never on this.camera, or disembarking carries a PointLight into world.scene and recompiles every shader.');

const learnQuest = read('src/screens/learn-quest.js');
if (!/holdLoading\(loadQuestModule\(quest\)[\s\S]{0,1400}warmActiveQuest/.test(learnQuest)) fail('src/screens/learn-quest.js: mounted bench must warm its shaders via stage.warmActiveQuest() inside holdLoading().');

const voyage = read('src/three/voyage.js');
if (!/this\.state === 'flight'[\s\S]{0,60}!isLoading\(\)/.test(voyage)) fail('src/three/voyage.js: update() must hold the flight timeline while the loading plate is up so takeoff never plays behind it.');

if ((voyage.match(/this\._readyAll\(\);/g) || []).length !== 3 || !/_readyAll\(\) \{[\s\S]{0,900}to\.madeWhole\);[\s\S]{0,600}beginLoading\(\);\s*Promise\.all\(waits\)\.then\(end, end\)/.test(voyage) || !/name: 'spool'[\s\S]{0,120}enter\(\) \{ self\._makeAhead\(\);/.test(voyage)) fail('src/three/voyage.js: every flight, first, onward or turned round in the jump, must hold the plate until the world ahead is whole (_readyAll; tools/verify-voyage-load.mjs).');

/* ----------------------------------------------------- 3. plate timing */

let rafQ = [];
let clock = 0;
const timers = [];
const classes = new Set();
const fakeEl = {
  isConnected: true,
  classList: {
    add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c)
  },
  setAttribute() {}, removeAttribute() {}
};
globalThis.window = {};
globalThis.document = { getElementById: () => fakeEl, body: { appendChild() {} } };
globalThis.requestAnimationFrame = fn => { rafQ.push(fn); return rafQ.length; };
const realSetTimeout = globalThis.setTimeout;
globalThis.setTimeout = (fn, ms) => { timers.push({ fn, at: clock + ms }); return timers.length; };
globalThis.clearTimeout = () => {};
Object.defineProperty(globalThis, 'performance', { value: { now: () => clock }, configurable: true });

const L = await import('../src/ui/loading-screen.js');
const tick = (ms = 16, frame = true) => {
  clock += ms;
  if (frame) L.noteStageFrame();
  const q = rafQ; rafQ = [];
  q.forEach(f => f());
  for (const t of timers.splice(0)) { if (t.at <= clock) t.fn(); else timers.push(t); }
};
const up = () => L.isLoading();

// Begin shows the plate at once.
const end = L.beginLoading();
if (!up()) fail('plate: beginLoading must show the plate synchronously.');
// A hold while up keeps it up after the first end.
let release;
L.holdLoading(new Promise(r => { release = r; }));
end();
for (let i = 0; i < 30; i++) tick();
if (!up()) fail('plate: lifted while a hold was still open.');
release();
await new Promise(r => realSetTimeout(r, 0));
tick(); tick();
if (!up()) fail('plate: lifted before the new scene had drawn a few frames.');
for (let i = 0; i < 10; i++) tick();
if (up()) fail('plate: did not lift after the holds ended and frames were drawn.');

// A quick change still stays up the minimum time, so it reads as a load and not a flicker.
const end2 = L.beginLoading();
end2();
for (let i = 0; i < 4; i++) tick(16);
if (!up()) fail('plate: lifted before its minimum time.');
for (let i = 0; i < 30; i++) tick(16);
if (up()) fail('plate: stayed up after its minimum time.');

// With the 3D loop not running (3D Off), it still lifts.
const end3 = L.beginLoading();
end3();
for (let i = 0; i < 40; i++) tick(16, false);
if (up()) fail('plate: never lifted when the stage draws no frames.');

// Frames still filling in (something waiting for its shader, gpu/renderer.js installSmoothDraws) do not lift it.
const end4 = L.beginLoading();
end4();
for (let i = 0; i < 40; i++) { clock += 16; L.noteStageFrame(false); const q = rafQ; rafQ = []; q.forEach(f => f()); for (const t of timers.splice(0)) { if (t.at <= clock) t.fn(); else timers.push(t); } }
if (!up()) fail('plate: lifted while the scene was still filling in (frames not drawn whole).');
for (let i = 0; i < 30; i++) tick(16);
if (up()) fail('plate: did not lift once frames were drawn whole.');

// A hold with no plate up does not put one up (a world built during a flight).
L.holdLoading(new Promise(() => {}));
if (up()) fail('plate: holdLoading must not show the plate by itself.');

if (fails.length) {
  console.error(`verify-loading: ${fails.length} problem(s)`);
  for (const f of fails) console.error('  - ' + f);
  process.exit(1);
}
console.log(`verify-loading: OK (${Object.values(seen).reduce((a, b) => a + b, 0)} scene-building calls across ${Object.keys(seen).length} files, all covered)`);
