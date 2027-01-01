#!/usr/bin/env node
/**
 * verify-appear.mjs — nothing in a world switches on, off or over to a sharper copy in view.
 *
 *   1. What is shown by distance goes through `comesAt`/`standAt` (`src/three/ring.js`): no line under `src/three/` sets `visible` from a distance.
 *   2. A thing has one shader however it is shown: a circle round the player cuts the sharp copy off outside it and the plain one inside, in the graphics
 *      card, with a small overlap and no gap. Nothing is mixed dot by dot, nothing wears a second material, and the voyage draws through the same pass as
 *      the walk: each of these was a second build of every shader, and a first visit waited for them all (`tools/perf-shaders.mjs` counts them).
 *   3. Each world names its rings as it is built, so their shaders are built behind the loading plate: walked from its landing pad to every bench, it makes
 *      no more (but for a region of Thornmere, which is built as the player nears it and warmed before it shows).
 *   4. The sharp sun map fades by the distance from the player, inside what it always covers; the live shadow map fades out before its edge.
 *   5. The live shadow map is drawn again when a caster was left out of it, and the baked light is waited for by the loading plate.
 *
 * What it looks like is measured by `tools/pop-meter.mjs`.
 *
 *   node tools/verify-appear.mjs [world ...]   (all of them: three at a time)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { installDomShim } from './lib/dom-shim.mjs';
installDomShim({ tier: 'T4' });

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), fails = [];
const ok = (is, what) => { if (!is) fails.push(what); };
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const files = dir => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? files(`${dir}/${e.name}`) : e.name.endsWith('.js') ? [`${dir}/${e.name}`] : []));
const bare = s => s.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, '')).replace(/^[ \t]*\/\/.*$/gm, '');

/* ---------------------------------------------------------------- 1. the source */
// Each with the reason it may: a line that does not match any more is dropped from the list.
const MAY = [
  ['src/three/thornmere/country.js', 'FAR_HAZE', 'a whole region, where the haze has it']
];
const DISTANCE = /hypot\(|distanceTo(Squared|Point)?\(|\b(gap|away|far|dist|distance|d)\(/, SETS = /\.visible\s*=[^=]|\b(fadeTo|putAt)\(/;
for (const f of files('src/three')) {
  if (/ring\.js$|\/voyage|\/ship|\/npc\/|erebus/.test(f)) continue;
  const lines = bare(read(f)).split('\n');
  lines.forEach((line, i) => {
    if (!SETS.test(line)) return;
    // The distance may be worked out on the line before.
    const text = `${(lines[i - 1] || '').slice(-220)} ${line}`, at = text.length - line.length + line.search(SETS), before = text.slice(Math.max(0, at - 220), at + 160), measured = DISTANCE.test(before) && /[^=]>|<[^/]/.test(before);
    if (measured && !MAY.some(([g, word]) => g === f && line.includes(word))) fails.push(`${f}:${i + 1} shows something by its distance in one step; use comesAt/standAt (ring.js)`);
  });
}
for (const [f, word] of MAY) ok(read(f).includes(word), `${f} no longer has "${word}": take it off the list in verify-appear.mjs`);

/* ---------------------------------------------------------------- 2. a ring */
const THREE = await import('three'), D = await import('../src/three/ring.js'), { MeshStandardNodeMaterial } = await import('three/webgpu');
{
  const box = (x, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), m); o.position.set(x, 0, 0); return o; };
  const m = new MeshStandardNodeMaterial(), near = box(0, m), far = box(0, m), eye = d => new THREE.Vector3(d + 2, 0, 0), at = (o, r) => { const b = D.boundsOf(o, new THREE.Vector2()); return o.visible && r >= b.x && r <= b.y; };
  D.comesAt(near, { at: 40, band: 10 }); D.comesAt(far, { at: 40, band: 10, side: -1 });
  for (let d = 90; d > 0; d -= 0.5) {
    D.standAt(near, eye(d)); D.standAt(far, eye(d));
    // Every part of it, from its nearest side to its farthest corner, is drawn by one copy or by both within the lap; never by none.
    for (let r = d; r <= d + Math.hypot(4, 2); r += 0.1) {
      const n = at(near, r), p = at(far, r);
      ok(n || p, `at ${d} m the part of a thing ${r.toFixed(1)} m off is drawn by neither copy: a gap at the edge`);
      ok(!(n && p) || Math.abs(r - 50) <= D.LAP + 1e-6, `at ${d} m the part of a thing ${r.toFixed(1)} m off is drawn sharp and plain at once, ${Math.abs(r - 50).toFixed(1)} m from the edge`);
    }
    ok(near.material === m && far.material === m, 'a thing wears another material at its edge: that is a second shader for each');
    if (fails.length > 20) break;
  }
  ok(D.LAP <= 2, `the two copies overlap for ${D.LAP} m: wide enough to be seen`);
  D.standAt(near, eye(40)); D.standWhole(near); ok(near.visible && at(near, 500), 'standWhole leaves a thing cut');
  const dial = D.makeDial(D.SHUT), late = box(0, m), plain = box(0, m); D.comesAt(late, { band: 10, dial }); D.comesAt(plain, { band: 10, side: -1, dial });
  D.standAt(late, eye(5)); D.standAt(plain, eye(5)); ok(!late.visible && at(plain, 5), 'a thing whose dial is shut is drawn, or its plain copy is not');
  D.turnDial(dial, 80); D.standAt(late, eye(5)); D.standAt(plain, eye(5)); ok(at(late, 5) && !plain.visible, 'a thing whose dial has gone past it is not whole');
  const inner = box(0, m), outer = new THREE.Group(), other = box(6, m); outer.add(inner, other); D.comesAt(inner, { at: 12, band: 3 }); D.comesAt(outer, { at: 40, band: 10 });
  D.standAt(outer, eye(38)); ok(D.boundsOf(inner, new THREE.Vector2()).y === 15 && D.boundsOf(other, new THREE.Vector2()).y === 50, 'a thing with a ring of its own is cut by the ring round it');
  D.standAt(outer, eye(38), false); ok(!outer.visible, 'a thing hidden by a wall is drawn');
  // Lists of trees and plants: the copies a plant is on cover it, wherever it stands.
  const full = new THREE.InstancedMesh(new THREE.BoxGeometry(), m, 1), light = new THREE.InstancedMesh(new THREE.BoxGeometry(), m, 1); D.cutList(full, 0, 30); D.cutList(light, 30);
  for (let d = 5; d < 60; d += 0.25) { const on = D.copiesAt(d, 3, 30); for (let r = Math.max(0, d - 3); r <= d + 3; r += 0.25) ok((on.includes(0) && at(full, r)) || (on.includes(1) && at(light, r)), `a plant ${d} m off has a gap ${r} m off`); }
  // Where a card cannot cut, a thing changes whole: one copy, always.
  D.setCutting(false); for (let d = 90; d > 0; d -= 0.5) { D.standAt(near, eye(d)); D.standAt(far, eye(d)); ok(near.visible !== far.visible && D.copiesAt(d, 3, 50).length === 1, `without the cut, at ${d} m a thing is drawn twice or not at all`); }
  D.setCutting(true);

  // One shader each: what brought the second and the third build of every one back must stay out.
  for (const f of files('src/three')) { const src = bare(read(f)); if (/ditherOpacity|interleavedGradientNoise\([^)]*\)\s*\.\s*(lessThan|greaterThan)[\s\S]{0,80}discard|undissolved|\btwin\(/i.test(src)) fails.push(`${f} mixes two copies dot by dot: use the edge (ring.js)`); }
  const voyage = bare(read('src/three/voyage.js')), post = bare(read('src/three/gpu/post.js')), stage = bare(read('src/three/stage.js'));
  ok(/post\w*\??\.through\(/.test(voyage) && /enterScenePass\(r, c\.scenePass/.test(post), 'the voyage must draw through the post effects\' pass (PostEffects.through): drawn to the screen, every shader of the world is built a second time before the first flight');
  ok(!/screen: true|fading:/.test(stage + voyage), 'a world is built once more than it is drawn (warmCompile has no `screen` or `fading`)');
  ok(/installCut\(renderer\)/.test(bare(read('src/three/gpu/renderer.js'))), 'gpu/renderer.js must call installCut, or every ring changes whole');
}

/* What a doorway shows from inside, against every line of sight through it. */
{
  const { doorOf, seenThrough } = await import('../src/three/lib/doorway.js'); let seed = 5; const rnd = (a, b) => a + (b - a) * ((seed = seed * 16807 % 2147483647) / 2147483647); let hidden = 0, wrong = 0;
  for (let i = 0; i < 4000; i++) {
    const room = { minX: -5, maxX: 5, minZ: -4, maxZ: 4 }, side = ['minX', 'maxX', 'minZ', 'maxZ'][i % 4], lo = rnd(-3, 1), hi = lo + rnd(1, 2), d = doorOf(room, side, lo, hi), p = { x: rnd(-4.9, 4.9), z: rnd(-3.9, 3.9) };
    const x = rnd(-40, 40), z = rnd(-40, 40), r = { minX: x, maxX: x + rnd(1, 9), minZ: z, maxZ: z + rnd(1, 9) }; let sees = false;
    for (let a = 0; a <= 12 && !sees; a++) for (let b = 0; b <= 12; b++) { // a line to a point of `r`: does it leave by the door?
      const q = [r.minX + (r.maxX - r.minX) * a / 12, r.minZ + (r.maxZ - r.minZ) * b / 12], v = [q[0] - p.x, q[1] - p.z], k = d.nx ? (d.x - p.x) / v[0] : (d.z - p.z) / v[1], at = d.nx ? p.z + v[1] * k : p.x + v[0] * k;
      if (k > 0 && k < 1 && at > lo && at < hi) { sees = true; break; }
    }
    const says = seenThrough(p, d, r); if (sees && !says) wrong++; if (!says) hidden++;
  }
  ok(!wrong && hidden > 2000, `doorway.js hides ${wrong} things of 4,000 that can be seen through the door (and ${hidden} in all: over 2,000 should be)`);
  for (const f of files('src/three')) if (/standAt\([^;]*,\s*!(this|world)\.under\)/.test(bare(read(f)))) fails.push(`${f}: things outside are all hidden while the player is under a roof, so they come back in the open doorway: ask seenThrough (lib/doorway.js)`);
}

/* Touchstone's laboratories are put away by sight (touchstone/sight.js): no straight line may get into one it says is out of sight. */
{
  const { roomsSeen, FRONT, FRONT_HALF, CELLS } = await import('../src/three/touchstone/sight.js'), P = await import('../src/three/touchstone/site-plan.js');
  let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, walls = P.wallBoxes();
  // The walls are the walk's own, which know doors only; the windows are the ones the sun comes in by, on both sides, and the front's.
  const panes = [...P.openings().filter(o => o.axis === 'x').flatMap(o => [1, -1].map(s => ({ x0: s * P.FACE, z0: o.lo[1], z1: o.hi[1] }))), ...FRONT.flatMap(x => [x, -x]).map(x => ({ front: x }))];
  // Which window a point of a wall's thickness lies in, or -1: a line goes through one, not in by one and out by its neighbour.
  const pane = (x, z) => (z < P.BACK + 0.51 && Math.abs(x) < 2.1 ? panes.length : panes.findIndex(w => (w.front !== undefined ? z > -0.51 && z < 0.01 && Math.abs(x - w.front) < FRONT_HALF : Math.abs(Math.abs(x) - (P.OUTER + P.FACE) / 2) < 0.26 && Math.sign(x) === Math.sign(w.x0) && z > w.z0 && z < w.z1)));
  const clear = (ax, az, bx, bz) => walls.every(b => {
    let t0 = 0, t1 = 1; for (const [a, d, lo, hi] of [[ax, bx - ax, b.minX, b.maxX], [az, bz - az, b.minZ, b.maxZ]]) { if (Math.abs(d) < 1e-9) { if (a <= lo || a >= hi) return true; continue; } const p = (lo - a) / d, q = (hi - a) / d; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
    if (t1 - t0 < 1e-6) return true; const at = t => pane(ax + (bx - ax) * t, az + (bz - az) * t), by = at(t0 + 1e-4); return by >= 0 && by === at(t1 - 1e-4);
  });
  let wrong = 0, lines = 0, away = 0, asked = 0, first = '';
  for (let i = 0; i < 6000; i++) {
    const [x, z] = i % 3 ? [-38 + r() * 76, -80 + r() * 140] : (([x0, x1, z0, z1]) => [x0 + r() * (x1 - x0), z0 + r() * (z1 - z0)])(CELLS[i % 9]), says = roomsSeen(x, z);
    if (!P.walkable(x, z)) continue;
    for (let n = 0; n < 8; n++) { const [x0, x1, z0, z1] = CELLS[n]; asked++; if (!says[n]) away++; if (says[n]) continue; for (let k = 0; k < 12; k++) { lines++; if (clear(x, z, x0 + r() * (x1 - x0), z0 + r() * (z1 - z0))) { wrong++; first ||= `laboratory ${n} from ${x.toFixed(1)}, ${z.toFixed(1)}`; } } }
  }
  ok(!wrong, `touchstone/sight.js puts away rooms that can be seen: ${wrong} of ${lines} lines get in (${first})`);
  ok(away > asked * 0.4, `touchstone/sight.js puts away only ${away} of ${asked}: it should spare the drawing of over four in ten`);
}

/* ---------------------------------------------------------------- 3. the worlds */
const WORLDS = {
  tallow: 'TallowWorld', lanternfall: 'LanternfallWorld', ligar: 'LigarWorld', bellows: 'BellowsWorld', ember: 'EmberReachWorld', mirrowen: 'MirrowenWorld', kettle: 'KettleWorld', teeter: 'TeeterWorld',
  verdigris: 'VerdigrisWorld', brinewire: 'BrinewireWorld', quicklight: 'QuicklightWorld', lodestone: 'LodestoneWorld', thornmere: 'ThornmereWorld', cinderhalo: 'CinderHaloWorld', touchstone: 'TouchstoneWorld'
};
const pick = process.argv.slice(2).filter(a => !a.startsWith('-')), EYE = 1.7, said = [], all = Object.keys(WORLDS), JOBS = 3;
if (!pick.length) await Promise.all(Array.from({ length: JOBS }, (_, j) => new Promise(done => {
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), ...all.filter((_, i) => i % JOBS === j)], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = '';
  for (const s of [child.stdout, child.stderr]) s.on('data', d => { out += d; });
  child.on('close', code => { if (code) fails.push(out.trim()); else said.push(out.trim().split('by distance: ')[1].replace(/\.$/, '')); done(); });
})));
for (const [key, cls] of Object.entries(WORLDS)) {
  if (!pick.includes(key)) continue;
  const mod = await import(`../src/three/${key}.js`), world = new mod[cls](null, { drawn: true }), scene = world.scene, spawn = world.data.spawn.pos;
  if (world.country) world.country.readyRooms();
  const ringed = () => { const s = new Set(); scene.traverse(o => { let n = o, r = false; while (n) { if (D.hasRing(n)) r = true; if (n.userData.region) return; n = n.parent; } if (r && o.isMesh) s.add(o); }); return s; };
  const named = ringed(), crew = o => { for (let n = o; n; n = n.parent) if (n === world.crew?.group || n.name === 'crew') return true; return false; }, late = new Set();
  let steps = 0;
  const from = new THREE.Vector3(spawn[0], 0, spawn[2]), at = new THREE.Vector3(), stops = [...world.benchAnchors.values()].map(a => a.position);
  for (const s of stops) {
    const to = new THREE.Vector3(s.x ?? s[0], 0, s.z ?? s[2]), n = Math.max(1, Math.ceil(from.distanceTo(to) / 4));
    for (let i = 1; i <= n; i++) {
      at.lerpVectors(from, to, i / n); at.y = (world.getTerrainHeight?.(at.x, at.z) || 0) + EYE; world.update(1 / 60, at); steps++;
      if (world.thinWorks) world.thinWorks(at);
      if (i === n || i % 8 === 0) for (const o of ringed()) if (!named.has(o) && !crew(o)) late.add(o.name || o.parent?.name || o.type);
    }
    from.copy(to);
  }
  ok(!late.size, `${key}: ${late.size} things are only said to come by distance once the player walks, so their shaders come late: ${[...late].slice(0, 5).join(', ')}`);
  said.push(`${key} ${named.size}`);
  world.crew?.dispose?.();
}

/* Thornmere's areas are made ready long before they are reached, one after another, whichever is nearer as the player turns about. */
if (!process.argv[2]) {
  const { Country, NEAR } = await import('../src/three/thornmere/country.js'), spin = ms => { const t = performance.now(); while (performance.now() - t < ms); };
  const make = (key, x) => ({ region: { key, built: true, x, z: 0 }, near: null, steps: null, warming: false, ready: false });
  const run = (go, frames) => {
    const me = { world: { t4: true, whole: true }, regions: new Map(['west', 'east'].map((k, i) => [k, make(k, i ? NEAR + 30 : -NEAR - 30)])), away: s => Math.hypot(me.x - s.region.x), x: 0, most: 0,
      * lay(s) { for (let i = 0; i < 12; i++) { spin(1); s.near = {}; yield; } s.ready = true; s.warming = true; s.warm = 6; } };
    for (let f = 0; f < frames; f++) {
      me.x = go(f); Country.prototype.build.call(me);
      const all = [...me.regions.values()]; me.most = Math.max(me.most, all.filter(s => s.steps || s.warming).length);
      for (const s of all) if (s.warming && !--s.warm) s.warming = false;
    }
    return me;
  };
  const about = run(f => (f < 2 ? 5 : -5), 80);
  ok([...about.regions.values()].every(s => s.ready), `Thornmere: an area begun is never finished once another is nearer: ${[...about.regions.values()].filter(s => !s.ready).map(s => s.region.key)}`);
  ok(about.most === 1, 'Thornmere: two far areas are made ready at once');
  const dash = run(f => (f < 2 ? 5 : -NEAR), 20);
  ok(dash.regions.get('west').ready, 'Thornmere: the area the player is walking into waits for a far one');
}

/* ---------------------------------------------------------------- 4, 5. the shadows, and the light that is fetched */
{
  const R = bare(read('src/three/bake/runtime.js')), num = n => Number(R.match(new RegExp(`const ${n} = ([\\d.]+);`))?.[1]);
  ok(/sub\(NR\.eye\)/.test(R) && !/NR\.centre/.test(R) && /NR\.radius\.sub\(NEAR_STEP\)/.test(R), 'the sharp sun map must fade by the distance from the player, NEAR_STEP inside its edge: by its own middle, every redraw sharpens shadows in one frame');
  const follow = R.slice(R.indexOf('bake.follow = (pos')); ok(follow.indexOf('NR.eye.value.set') > 0 && follow.indexOf('NR.eye.value.set') < follow.indexOf('return;'), 'the sharp sun map must be told where the player is on every frame, not only when it is redrawn');
  ok(90 - num('NEAR_STEP') - num('NEAR_FADE') >= 40, `the sharp sun map is whole to only ${90 - num('NEAR_STEP') - num('NEAR_FADE')} m from the player`);
  ok(/shadow\.filterNode = softEdged/.test(R), 'the live shadow map must fade out before the edge of its box');
  ok((R.match(/expect\(/g) || []).length >= 4, 'the loading plate must wait for the baked light (arrivals.js `expect`)');
  const P = await import('../src/three/shadow-pace.js'), sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.map = {}; const scene = new THREE.Scene(); scene.add(sun);
  const again = () => { P.paceShadow(sun, false, { every: 1000 }); return sun.shadow.autoUpdate; }; again(); again(); ok(!again(), 'a shadow map with nothing new in it is drawn again');
  P.shadowMissed(); ok(again() && !again(), 'a shadow map a caster was left out of is not drawn again on the next frame, once');
  ok(/shadowMissed\(\)/.test(bare(read('src/three/gpu/renderer.js'))), 'gpu/renderer.js must say when it left a caster out of a shadow map');
}

if (fails.length) { console.error(`verify-appear: ${fails.length} problem(s)\n  ${fails.join('\n  ')}`); process.exit(1); }
console.log(`Nothing switches on in view: no distance switches in the source; things that come in by distance: ${said.join(', ')}.`);
process.exit(0);
