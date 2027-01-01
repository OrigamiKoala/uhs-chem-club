#!/usr/bin/env node
/**
 * verify-residency.mjs — what stands in memory, what is sent to the graphics card, and what is ready before it is shown.
 *
 *   1. One picture has one place on the graphics card, however many textures wear it; it is freed with the last of them; its decoded copy is let go
 *      once sent and brought back when wanted (`gpu/shared-textures.js`, on a stand-in for three's backend).
 *   2. A list marked dynamic is sent when it has changed and not otherwise, and solid things are drawn from near to far (`gpu/renderer.js`).
 *   3. Number arrays the whole world shares are sent once a pass, not once an object.
 *   4. The stage knows whose pictures each world wears (`BORROWS`): one left out is freed while it is still on screen.
 *   5. A phone's half-size copy lies beside every picture it is sent to.
 *   6. Pictures come through `materials/image-texture.js`, which counts them for the loading plate and decodes them off the main thread.
 *   7. What a world lays on materials that come late (a bench's, the crew's) is laid before their shaders are built (`dressLate`), and a bench's next
 *      table is made ready before the one on show is put away.
 *   8. Only what can be seen is kept: the ship's pictures go while the player is on foot and are back before the ship is seen, but not those its hull wears; a
 *      crew member's skin goes when they are far, comes back well before they are drawn, and they are not drawn without it.
 *
 * What only a picture can show is measured by `tools/pop-meter.mjs` (what changes at once as a player walks; `--flush`, surfaces in one plane),
 * `tools/perf-arrive.mjs` (arrival; `--stages`, benches) and `tools/perf-frame.mjs` (a frame's cost).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { installDomShim } from './lib/dom-shim.mjs';
installDomShim({ tier: 'T4' });

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), fails = [];
const ok = (is, what) => { if (!is) fails.push(what); };
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const files = dir => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? files(`${dir}/${e.name}`) : e.name.endsWith('.js') ? [`${dir}/${e.name}`] : []));
const bare = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/* ---------------------------------------------------------------- 1. one picture, one place */
globalThis.createImageBitmap = async () => ({ width: 8, height: 8, close() { this.shut = true; } });
globalThis.fetch = async () => ({ ok: true, blob: async () => ({}) });
const THREE = await import('three');
const { installSharedTextures } = await import('../src/three/gpu/shared-textures.js');
const { decodePicture } = await import('../src/three/materials/image-texture.js');
const G = await import('../src/three/gpu/renderer.js');
{
  const data = new Map(), n = { made: 0, sent: 0, mips: 0, freed: 0 };
  const backend = {
    isWebGPUBackend: true, get: t => { if (!data.has(t)) data.set(t, {}); return data.get(t); }, delete: t => data.delete(t),
    createTexture(t) { n.made++; this.get(t).place = n.made; }, updateTexture() { n.sent++; }, generateMipmaps() { n.mips++; }, destroyTexture(t) { n.freed++; data.delete(t); }
  };
  const renderer = { backend, userData: {}, info: {}, _textures: { _tracked: new Set() } }, pics = installSharedTextures(renderer), o = { width: 8, height: 8, levels: 4 };
  const show = t => { backend.createTexture(t, o); backend.updateTexture(t, o); backend.generateMipmaps(t); };
  const bitmap = await decodePicture('/textures/tallow/x.jpg'), a = new THREE.Texture(bitmap), b = a.clone(), c = a.clone(); b.repeat.set(3, 3); c.colorSpace = THREE.SRGBColorSpace;
  show(a); show(b);
  ok(n.made === 1 && n.sent === 1 && n.mips === 1, `two textures of one picture were made ${n.made} times and sent ${n.sent} times`);
  ok(backend.get(a).place === backend.get(b).place, 'two textures of one picture stand in two places');
  show(c); ok(n.made === 2, 'a picture read as colour and as numbers must have two places');
  const kept = pics.letGo(); ok(kept > 0 && bitmap.shut && a.source.data.closed, 'the decoded copy of a sent picture is kept');
  backend.updateTexture(b, o); ok(n.sent === 2, 'a picture whose decoded copy was let go is sent again, with nothing in it');
  backend.destroyTexture(a); ok(n.freed === 0, 'a place is freed while a texture still wears it');
  backend.destroyTexture(b); backend.destroyTexture(c); ok(n.freed === 2 && pics.stats().places === 0, 'places stay after the last texture has gone');
  const d = a.clone(); backend.createTexture(d, o); backend.updateTexture(d, o); await new Promise(r => setTimeout(r, 20));
  ok(!a.source.data.closed, 'a picture wanted again after its decoded copy was let go is not brought back');
}

/* ---------------------------------------------------------------- 2. sent when changed; near things first */
{
  const seen = new Map(); let sent = 0;
  const attributes = { has: a => seen.has(a), get: a => { if (!seen.has(a)) seen.set(a, {}); return seen.get(a); }, update(a) { const d = this.get(a); if (d.version === undefined || d.version < a.version || a.usage === THREE.DynamicDrawUsage) { sent++; d.version = a.version; } } };
  G.installSendOnChange({ _attributes: attributes });
  const list = new THREE.InstancedBufferAttribute(new Float32Array(16), 16).setUsage(THREE.DynamicDrawUsage); list.needsUpdate = true;
  for (let i = 0; i < 5; i++) attributes.update(list); ok(sent === 1, `a list that did not change was sent ${sent} times in five draws`);
  list.needsUpdate = true; attributes.update(list); ok(sent === 2, 'a list that changed was not sent');
  const never = new THREE.InstancedBufferAttribute(new Float32Array(16), 16).setUsage(THREE.DynamicDrawUsage); sent = 0; for (let i = 0; i < 3; i++) attributes.update(never);
  ok(sent === 3, 'a dynamic list nobody marks must keep being sent');
  const out = [], P = { begin() {}, pushRenderItem(l, o, g, m, go, z) { out.push(z); } }; G.installNearFirst({ drawingPipeline: P });
  const cam = new THREE.PerspectiveCamera(), at = z => { const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); m.position.z = z; m.updateMatrixWorld(); m.geometry.computeBoundingSphere(); return m; };
  P.begin(cam); for (const [o, t] of [[at(3), false], [at(-9), false], [at(-5), true]]) { o.material.transparent = t; P.pushRenderItem([], o, o.geometry, o.material, 0, 0.5); }
  ok(Math.abs(out[0] - 3) < 1e-6 && Math.abs(out[1] - 9) < 1e-6 && out[2] === 0.5, `solid things are not ordered by their distance (${out.join(', ')})`);
  const src = bare(read('src/three/gpu/renderer.js')); for (const f of ['installNearFirst(renderer)', 'installSendOnChange(renderer)']) ok(src.split(f).length > 2, `the stage's renderer does not call ${f}`);
}

/* ---------------------------------------------------------------- 3, 6, 7. what the source must and must not say */
const three = files('src/three');
for (const f of three) {
  const s = bare(read(f));
  for (let i = s.indexOf('uniformArray('); i >= 0; i = s.indexOf('uniformArray(', i + 1)) {
    let k = i + 13, d = 1; while (d && k < s.length) { d += { '(': 1, ')': -1 }[s[k]] || 0; k++; }
    ok(s.startsWith('.setGroup(renderGroup)', k), `${f}: a uniformArray without .setGroup(renderGroup) is sent again for every object`);
  }
  if (s.includes('TextureLoader(') && !/image-texture\.js$|pbr-kit\.js$/.test(f)) fails.push(`${f}: loads a picture with THREE.TextureLoader; use loadImageTexture (materials/image-texture.js)`);
  if (/^src\/three\/[a-z]+\.js$/.test(f) && /coverNewMaterials|dressNew/.test(s)) fails.push(`${f}: lays something on late materials by its own name; call it dressLate(root), which the warm-up runs first`);
}
ok(/userData\.dressLate/.test(read('src/three/gpu/renderer.js')) && /userData\.dressLate/.test(read('src/three/stage.js')), 'warmCompile no longer dresses late materials before it builds them (dressLate)');
ok(/warmBench/.test(read('src/main.js')) && /setAside\(/.test(read('src/learn/engine/table3d.js')) && /whenShown\(/.test(read('src/learn/engine/table3d.js')), 'a bench\'s next table is no longer made ready behind the one on show (table3d.js setAside, main.js warmBench)');

/* ---------------------------------------------------------------- 4. whose pictures a world wears */
{
  const stage = read('src/three/stage.js'), BORROWS = new Function(`return ${stage.match(/export const BORROWS = (\{[\s\S]*?\n\});/)[1]}`)();
  const { SHARED } = await import('../src/three/scan/shared-pictures.js');
  const worlds = [...stage.match(/const WORLD_PROPS = \{([\s\S]*?)\n\}/)[1].matchAll(/(\w+): "/g)].map(m => m[1]).filter(k => k !== 'erebus');
  ok(worlds.length === 15, `expected 15 worlds in WORLD_PROPS, found ${worlds.length}`);
  for (const w of worlds) {
    const wears = new Set(Object.values(SHARED[w] || {}));
    for (const f of three.filter(f => f === `src/three/${w}.js` || f.startsWith(`src/three/${w}/`))) for (const m of bare(read(f)).matchAll(/\/textures\/([a-z]+)|['"`]([a-z]+):[A-Za-z0-9_]+['"`]/g)) wears.add(m[1] || m[2]);
    for (const other of wears) if (other !== w && worlds.includes(other)) ok(BORROWS[w]?.includes(other), `${w} wears pictures of ${other}, which BORROWS (stage.js) does not say: they would be freed while it stands`);
  }
}

/* ---------------------------------------------------------------- 5. half-size copies */
let halves = 0;
for (const folder of JSON.parse(read('src/three/materials/halved.json'))) {
  const dir = path.join(ROOT, 'public', folder);
  for (const f of fs.readdirSync(dir).filter(f => /\.(jpg|webp)$/.test(f))) {
    halves++; const small = path.join(dir, 'small', f);
    ok(fs.existsSync(small) && fs.statSync(small).size > 0, `${folder}/${f} has no half-size copy: python3 tools/scans/half_pictures.py`);
  }
}

/* ---------------------------------------------------------------- 8. only what can be seen */
globalThis.requestAnimationFrame ??= f => setTimeout(f, 1);
{
  const data = new Map(), tracked = new Set(), sent = [];
  const backend = { isWebGPUBackend: true, get: t => { if (!data.has(t)) data.set(t, {}); return data.get(t); }, delete: t => data.delete(t), createTexture() {}, updateTexture(t) { sent.push(t); }, generateMipmaps() {}, destroyTexture(t) { data.delete(t); } };
  const renderer = { backend, userData: {}, info: {}, _textures: { _tracked: tracked } }, pics = installSharedTextures(renderer), o = { width: 8, height: 8, levels: 4 };
  const show = t => { if (!t.watched) { t.watched = true; tracked.add({ deref: () => t }); t.addEventListener('dispose', () => { if (data.has(t)) backend.destroyTexture(t); }); } backend.createTexture(t, o); backend.updateTexture(t, o); };
  renderer.initTexture = show;
  const tex = async url => { const t = new THREE.Texture(await decodePicture(url)); show(t); return t; }, there = t => data.has(t);
  const room = await tex('/textures/ship/real/a.jpg'), hull = await tex('/textures/ship/real/b.jpg'), rock = await tex('/textures/tallow/c.jpg'); pics.letGo();

  // The stage's own steps, on a stage that has only what they ask for.
  const { stage } = await import('../src/three/stage.js'), S = Object.create(Object.getPrototypeOf(stage)), wear = t => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ map: t }));
  const outside = new THREE.Group(); outside.add(wear(hull)); Object.assign(S, { renderer, shipScene: new THREE.Scene(), mode: 'ship', activeWorld: null, voyage: { aboard: true, exteriorModel: { group: outside } } }); S.shipScene.add(wear(room));
  S.stowShip(); ok(there(room), 'the ship\'s pictures are freed while the player is aboard');
  S.mode = 'world'; S.activeWorld = {}; S.stowShip(); ok(there(room), 'the ship\'s pictures are freed while its door is still open behind the player');
  S.voyage.aboard = false; S.stowShip(); ok(!there(room) && there(rock), 'the ship\'s pictures are kept while the player is on foot (or the world\'s went with them)');
  ok(there(hull), 'a picture the ship\'s hull wears is freed while the hull stands in view');
  S.unstowShip(); await new Promise(r => setTimeout(r, 60)); ok(!room.source.data.closed, 'the ship\'s pictures are not brought back as the player boards');
  const src = bare(read('src/three/stage.js')), board = src.slice(src.indexOf('  enterShipScene('), src.indexOf('  benchDeployment(')), back = src.slice(src.indexOf('  unstowShip()'), src.indexOf('  freeWorld('));
  ok(/this\.unstowShip\(\)/.test(board) && /beginLoading\(\)/.test(back) && /letGo\(\); this\.stowShip\(\);/.test(src), 'stage.js must free the ship\'s pictures on foot and bring them back behind the plate (enterShipScene)');

  // A crew of two who wear a body each, and one who shares the first one's.
  const { Crew } = await import('../src/three/npc/crew.js');
  const skin = async n => { const t = new THREE.Texture(await decodePicture(`crew/${n}`, { flipY: false, load: async () => ({}) })); return t; }, one = await skin('one'), two = await skin('two');
  const body = t => ({ textures: [t], dressed: true, compiled: true, ready: false }), C = Object.create(Crew.prototype);
  Object.assign(C, { renderer, uploads: [one, two], disposed: false, bodies: new Map([['a', body(one)], ['b', body(two)], ['c', body(one)]]), sim: { members: [{ id: 'a', x: 0, z: 0 }, { id: 'b', x: 300, z: 0 }, { id: 'c', x: 300, z: 0 }] } });
  const settle = async () => { for (let i = 0; i < 6; i++) { C.warm(); await new Promise(r => setTimeout(r, 5)); } };
  await settle(); pics.letGo(); ok([...C.bodies.values()].every(b => b.ready), 'a crew does not become ready once its skins are sent');
  await C.dressNear({ x: 0, z: 0 }); ok(there(one) && !there(two), 'a far crew member\'s skin is kept, or one that somebody near shares is freed'); ok(!C.bodies.get('b').ready, 'a crew member without a skin is drawn');
  ok(two.source.data.closed, 'a crew skin\'s decoded copy is kept');
  await C.dressNear({ x: 300 - 111, z: 0 }); ok(!there(two), 'a skin is fetched for someone out of reach');
  await C.dressNear({ x: 300 - 105, z: 0 }); await settle(); ok(there(two) && C.bodies.get('b').ready, 'a skin is not back as the player comes near');
  const far = Number(read('src/three/npc/crew.js').match(/const DRAW_FAR = (\d+)/)[1]); ok(far + 30 <= 105, 'a skin is asked for too late: it must come well before its body is drawn (SKIN_COMES)');
  ok(/rememberPicture\(/.test(read('src/three/npc/figures.js')), 'figures.js no longer says where a skin came from, so its decoded copy stays');
  ok(/format: THREE\.RedFormat/.test(read('src/three/bake/runtime.js')), 'the sun maps\' colour targets, which nothing reads, take four bytes a texel again');
}

if (fails.length) { console.error(`verify:residency FAILED (${fails.length})`); for (const f of [...new Set(fails)]) console.error('  - ' + f); process.exit(1); }
console.log(`verify:residency OK: one place a picture, only what can be seen kept, lists sent when they change, ${halves} half-size copies, 15 worlds' borrowed pictures known`);
process.exit(0);
