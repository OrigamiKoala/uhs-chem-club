#!/usr/bin/env node
/**
 * verify-voyage-load.mjs — the wait for a world is spent behind the loading plate, and the flight that follows waits for nothing.
 *
 * Every measuring script skips the flight, so nothing noticed when a change to the loading made it stop: the plate waited for the world
 * ahead, the voyage's clock waited for the plate, and the world's pictures waited for the ship to leave the other world. Then the jump was
 * made to last until the world was built, and the ship hung in its tunnel. And because the world was built for the ground's way of drawing
 * only, the ship came down over a white one that filled in piece by piece. (The voyage now draws in the ground's way: PostEffects.through.)
 *
 * This flies the real voyage (src/three/voyage.js) through the real stage (stage.js, loading-screen.js, arrivals.js, gpu/renderer.js
 * warmCompile) on a clock of its own, to small stand-in worlds, with a renderer that notes what is built and what is drawn. It fails if:
 *   1. the plate lifts before what plays next is whole (from space the world ahead; from a world, the lift-off, and the world ahead once the
 *      ship is out in space), or never lifts by itself;
 *   2. once it has lifted the ship stands still at any moment, the jump is held, or any shader is built before the landing;
 *   3. anything is drawn that has not been built for that way of drawing, on the way down, landed, walking off or boarding again;
 *   4. what a world photographs of itself is taken after the world is first seen;
 *   5. on a trip from one world to another the second one's pictures never come in, or come in while the first still stands: two worlds
 *      together are 2 to 2.7 GB of graphics memory, and the browser closes the tab.
 */
import { installDomShim } from './lib/dom-shim.mjs';
installDomShim({ tier: 'T4' });

const fails = [];
const check = (ok, msg) => { if (!ok && !fails.includes(msg)) fails.push(msg); };
const realWait = globalThis.setTimeout, breathe = () => new Promise(r => setImmediate(r));
process.on('unhandledRejection', e => { console.error(e); process.exit(1); });

/* ---- a clock of its own */
let clock = 1000, rafs = [], timers = [], ids = 0;
Object.defineProperty(globalThis, 'performance', { value: { now: () => clock, mark() {}, measure() {} }, configurable: true });
globalThis.requestAnimationFrame = fn => { rafs.push(fn); return ++ids; };
globalThis.setTimeout = (fn, ms = 0) => { timers.push({ id: ++ids, fn, at: clock + ms }); return ids; };
globalThis.clearTimeout = id => { timers = timers.filter(t => t.id !== id); };
globalThis.setInterval = (fn, ms) => { const id = ++ids; const go = () => { fn(); if (timers.live?.has(id)) timers.push({ id, fn: go, at: clock + ms }); }; (timers.live ??= new Set()).add(id); timers.push({ id, fn: go, at: clock + ms }); return id; };
globalThis.clearInterval = id => { timers.live?.delete(id); const live = timers.live; timers = timers.filter(t => t.id !== id); timers.live = live; };

/* ---- the plate */
const classes = new Set();
const plate = { isConnected: true, classList: { add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c) }, setAttribute() {}, removeAttribute() {}, querySelector: () => null };
window.dispatchEvent ??= () => true;
globalThis.createImageBitmap = async () => ({ width: 1, height: 1 });
globalThis.fetch = async url => { throw Object.assign(new Error(`${url}: not here`), { final: true }); }; // the ship's own pictures: gone without
const getById = document.getElementById?.bind(document);
document.getElementById = id => (id === 'loading-screen' ? plate : getById?.(id) ?? null);

const THREE = await import('three');
const L = await import('../src/ui/loading-screen.js');
const { expect, decodeInTurn, expected } = await import('../src/three/arrivals.js');
const { warmCompile } = await import('../src/three/gpu/renderer.js');
const { stage } = await import('../src/three/stage.js');
const { Voyage } = await import('../src/three/voyage.js');
const { ShipInterior } = await import('../src/three/ship.js');

/* ---- a renderer that notes what it builds and what it draws */
const built = { pass: new WeakSet(), screen: new WeakSet() }, unbuilt = new Map(), firstDrawn = new Map();
let look = 'screen', into = 'screen', drawing = true, builds = 0;
const shown = (scene, fn) => { const walk = o => { if (!o.visible) return; if (o.isMesh) fn(o); for (const c of o.children) walk(c); }; walk(scene); };
const renderer = {
  _initialized: true, autoClear: true, toneMappingExposure: 1, shadowMap: {}, info: { render: {}, memory: {} }, domElement: { width: 100, height: 100, style: {} },
  userData: { enterPostPass: () => { look = 'pass'; return () => { look = 'screen'; }; } },
  getRenderTarget: () => null, getMRT: () => null, setRenderTarget() {}, setMRT() {}, clear() {}, clearDepth() {}, getPixelRatio: () => 1, setPixelRatio() {}, getSize: v => v.set(100, 100), getDrawingBufferSize: v => v.set(100, 100),
  // Forty milliseconds a slice: about what it is on a laptop.
  compileAsync(scene) { if (stage.voyage?.state === 'flight' && !L.isLoading()) builds++; const now = [], as = look; shown(scene, o => now.push(o)); return new Promise(done => setTimeout(() => { for (const o of now) built[as].add(o); done(); }, 40)); },
  render(scene) { if (drawing && !L.isLoading()) see(scene, into); }
};
const nameOf = o => { const l = []; for (let a = o; a && l.length < 4; a = a.parent) if (a.name || a === o) l.push(a.name || `${a.type} ${a.geometry?.type || ''} ${a.material?.name || a.material?.type || ''}`.trim()); return l.join(' in '); };
function see(scene, as) {
  const w = scene.userData.standIn;
  if (w && !firstDrawn.has(w)) { firstDrawn.set(w, clock); check(w.whole && w.photographed, `${w.name} was seen before it was whole and had taken its photographs.`); }
  shown(scene, o => { if (!built[as].has(o)) unbuilt.set(`${scene.userData.standIn?.name || (scene === stage.shipScene ? 'the ship' : 'space')}, drawn ${as === 'pass' ? 'through the pass' : 'plainly to the screen'}: ${nameOf(o)}`, clock); });
}

/* ---- two small worlds */
const standing = [];
class StandIn {
  constructor(name) {
    this.name = name; standing.push(this); this.scene = new THREE.Scene(); this.scene.userData.standIn = this; this.scene.fog = new THREE.Fog(0x888888, 1, 100);
    this.colliders = []; this.bounds = { minX: -100, maxX: 100, minZ: -100, maxZ: 100 }; this.disposables = []; this.sites = []; this.shots = 0;
    const part = n => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()); m.name = n; return m; };
    for (let i = 0; i < 60; i++) this.scene.add(part(`thing ${i}`));
    // Its pictures, one of which makes something new; and a body that comes late.
    for (let i = 0; i < 12; i++) expect(decodeInTurn(() => new Promise(done => setTimeout(() => { this.pictures = (this.pictures || 0) + 1; check(standing.every(w => w === this || w.gone), `${this.name}'s pictures came in while another world stood.`); done(); }, 60))));
    expect(new Promise(done => setTimeout(() => { this.scene.add(part('a body that came late')); done(); }, 1500)));
  }
  getTerrainHeight() { return 0; }
  update() {}
  takePictures() { if (++this.shots < 6) return false; this.photographed = true; return true; }
  dispose() { this.gone = true; }
}

/* ---- the real stage and voyage round them */
stage.renderer = renderer;
stage.post = { enabled: true, failed: false, forget() {}, crispFor: () => false, render(scene) { if (drawing && !L.isLoading()) see(scene, 'pass'); return true; }, through(draw) { into = 'pass'; try { draw(); } finally { into = 'screen'; } return true; } };
stage.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
stage.shipScene = new THREE.Scene();
stage.shipInterior = new ShipInterior(stage.shipScene);
stage.fpsControls = null; stage.cameraRig = null; stage.mode = 'ship';
stage.voyage = new Voyage(stage);
stage.voyage._showAirlockGuide = () => {};
stage.syncTouchControls = stage.syncCrew = stage.paceResolution = () => {};
stage.isLearnWorld = w => w instanceof StandIn;
stage.worldLoaded = () => true;
stage.worldClass = key => class extends StandIn { constructor() { super(key); } };
warmCompile(renderer, stage.shipScene, stage.camera);

let still = 0, stood = 0, last = '';
async function frame() {
  clock += 17;
  const q = rafs; rafs = []; for (const f of q) f(clock);
  const due = timers.filter(t => t.at <= clock), live = timers.live; timers = timers.filter(t => t.at > clock); timers.live = live; for (const t of due) t.fn();
  stage.render(clock);
  await breathe();
  // Standing still with the plate down: the ship held in the jump.
  const v = stage.voyage, now = `${v.state} ${v.phaseIdx} ${v.phaseT.toFixed(3)}`;
  still = now === last && v.state === 'flight' && !L.isLoading() ? still + 17 : 0; last = now; stood = Math.max(stood, still);
}
async function until(what, done, seconds) { const end = clock + seconds * 1000; while (!done()) { if (clock > end) { check(false, `${what} did not happen within ${seconds} s (${stage.voyage.state}, ${stage.voyage.phases[stage.voyage.phaseIdx]?.name}, plate ${L.isLoading() ? 'up' : 'down'}, ${expected()} things still to come).`); return false; } await frame(); } return true; }
const phase = () => stage.voyage.phases[stage.voyage.phaseIdx]?.name;

async function fly(key, from) {
  const say = from ? `from ${from} to ${key}` : `the first flight, to ${key}`;
  stood = builds = 0;
  const started = clock;
  L.runWithLoading(async () => { stage.voyage.request({ key }); });
  await until(`${say}: the start`, () => stage.voyage.state === 'flight', 2);
  if (!await until(`${say}: the plate lifting`, () => !L.isLoading(), 30)) return false;
  const launched = clock;
  let wait = launched - started;
  if (from) {
    check(!stage.voyage.dest.world, `${say}: the world ahead was made while the one it leaves was still outside.`);
    if (!await until(`${say}: the second plate`, () => L.isLoading(), 60)) return false;
    check(phase() === 'spool' && stage.voyage.exterior === 'space', `${say}: the second plate came down ${phase()}, not out in space.`);
    const at = clock;
    if (!await until(`${say}: the second plate lifting`, () => !L.isLoading(), 30)) return false;
    wait += clock - at;
  }
  const w = stage.voyage.dest.world;
  check(w.whole && w.pictures === 12, `${say}: the plate lifted before the world ahead was whole.`);
  if (!await until(`${say}: the jump`, () => phase() === 'warp', 60)) return false;
  if (!await until(`${say}: the end of the jump`, () => phase() === 'dropout', 60)) return false;
  if (!await until(`${say}: the landing`, () => stage.voyage.state === 'landed', 90)) return false;
  see(w.scene, 'pass'); // as it is drawn from the foot of the ramp
  check(stood < 200, `${say}: the ship stood still for ${(stood / 1000).toFixed(1)} s on the way.`);
  check(!builds, `${say}: shaders were built during the flight (${builds} times).`);
  return { wait: wait / 1000, trip: (clock - started - wait) / 1000 };
}

drawing = false;
for (let i = 0; i < 120; i++) await frame();
drawing = true;
const first = await fly('tallow', null);
const old = stage.tallowWorld;
const second = first && await fly('ligar', 'tallow');
check(!second || (old.gone && !stage.tallowWorld), 'the world left behind was not taken down on the way.');

/* ---- a world walked onto (a page opened on it), then boarded and looked at from inside the ship */
if (second) {
  stage.voyage.reset(); stage.voyage.state = 'idle';
  const end = L.beginLoading(), w = stage.worldFor('ember');
  stage.activeWorld = w; stage.mode = 'world';
  stage.voyage.ensureParkedOnWorld('ember', w); end();
  await until('opening a page on a world', () => !L.isLoading(), 30);
  check(w.whole, 'the plate lifted on a world walked onto before it was whole.');
  for (let i = 0; i < 30; i++) await frame();
  L.runWithLoading(async () => stage.enterShipScene('bridge'));
  await frame(); await frame(); await frame();
  await until('boarding again', () => !L.isLoading(), 15);
  for (let i = 0; i < 30; i++) await frame();
  await fly('kettle', 'ember');
}

for (const [what] of [...unbuilt].slice(0, 6)) check(false, `not built before it was drawn: ${what}${unbuilt.size > 6 ? ` (one of ${unbuilt.size})` : ''}.`);
if (fails.length) {
  console.error(`verify-voyage-load: ${fails.length} problem(s)`);
  for (const f of fails) console.error('  - ' + f);
  process.exit(1);
}
console.log(`verify-voyage-load: OK (flights of ${first.trip.toFixed(0)} s and ${second.trip.toFixed(0)} s, after ${first.wait.toFixed(1)} s and ${second.wait.toFixed(1)} s behind the plate, never still, nothing built on the way, nothing drawn before it was built)`);
process.exit(0);
