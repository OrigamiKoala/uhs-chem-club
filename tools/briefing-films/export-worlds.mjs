#!/usr/bin/env node
/**
 * export-worlds.mjs — write the game's own 3D worlds, lander and freighter as .glb files for the briefing films.
 *
 *   node tools/briefing-films/export-worlds.mjs <outdir> [world ...]      (no world named: all sixteen, and the craft)
 *
 * The films (`README.md`) are shot in Blender on the real worlds, so a briefing shows the place the player then walks
 * into. Each world is built in a headless browser (dev server on :3013, the `avalon-nohmr` launch entry; BASE to change)
 * so its photographed textures are on it, then written with three's GLTFExporter. Left out: skies, particles and any
 * other shader-only mesh, which Blender lights or simulates itself. An instanced mesh is written as plain copies.
 * What a world paints in shaders goes beside the .glb: `<world>.looks.json` and its pictures (`looks.js`), finest near where the films' cameras stand
 * (`cameras.json`, which make.mjs keeps).
 * A world that draws its trees and plants only where the player looks (Thornmere) is asked for all its trees, and for the
 * plants round the spots in SPOTS: where that world's film stands. Move a shot far, and its spot has to move with it.
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { setPriority } from 'node:os';

try { setPriority(10); } catch (e) { /* not permitted */ }

const ALL = ['erebus', 'tallow', 'lanternfall', 'ligar', 'bellows', 'ember', 'mirrowen', 'kettle', 'teeter', 'verdigris',
  'brinewire', 'quicklight', 'lodestone', 'thornmere', 'cinderhalo', 'touchstone', 'craft'];
const LOOKS = fs.readFileSync(new URL('./looks.js', import.meta.url), 'utf8');
/** Where every shot's camera stands: film -> shot -> [world, x, y, z]. */
const CAMERAS = JSON.parse(fs.readFileSync(new URL('./cameras.json', import.meta.url), 'utf8'));
const eyesIn = key => Object.values(CAMERAS).flatMap(shots => Object.values(shots).flat()).filter(c => c[0] === key).map(c => c.slice(1));
/** [x, z] in the game's metres, the most important first: full trees stand round it. */
const SPOTS = { thornmere: [[3, 63], [-32, 56]] };
const [out, ...named] = process.argv.slice(2);
if (!out) { console.error('usage: node tools/briefing-films/export-worlds.mjs <outdir> [world ...]'); process.exit(1); }
for (const n of named) if (!ALL.includes(n)) { console.error(`unknown world "${n}" (${ALL.join(', ')})`); process.exit(1); }
const BASE = (process.env.BASE || 'http://localhost:3013/').replace(/\/?$/, '/');
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] });
const context = await browser.newContext({ viewport: { width: 640, height: 360 }, acceptDownloads: true });
let failed = 0;
for (const key of named.length ? named : ALL) {
  const t0 = Date.now();
  const page = await context.newPage();
  page.on('pageerror', e => console.log(`  ${key}: ${String(e).slice(0, 200)}`));
  try {
    await page.goto(BASE);
    await page.waitForTimeout(800);
    await page.evaluate(async () => {
      const { session } = await import('/src/session.js');
      session.startGuest();
      session.setGfxTier?.('T4', true);
      // No words in the picture: the world's signs are drawn without their lettering.
      for (const C of [CanvasRenderingContext2D, OffscreenCanvasRenderingContext2D]) C.prototype.fillText = C.prototype.strokeText = () => {};
    });
    // Painted pictures come out one by one, and the world last.
    await page.exposeBinding('keepFile', (_, name, b64) => fs.writeFileSync(path.join(out, name), Buffer.from(b64, 'base64')));
    // With SAY=1, each thing painted is named as it starts, with the time: the way to find a slow one.
    await page.exposeBinding('sayFilm', (_, line) => { if (process.env.SAY) console.log(`  ${((Date.now() - t0) / 1000).toFixed(0)} s ${line}`); });
    for (const f of fs.readdirSync(out)) if (f.startsWith(`${key}.`)) fs.unlinkSync(path.join(out, f));
    const wait = page.waitForEvent('download', { timeout: 240000 });
    const info = page.evaluate(async ([key, spots, eyes, looksText]) => {
      performance.setResourceTimingBufferSize(20000);
      // looks.js comes along as text (the dev server serves no tools), its imports pointed at the very copies of three the game has loaded.
      const loaded = performance.getEntriesByType('resource').map(e => e.name), three = n => loaded.find(u => new RegExp(`/deps/${n}\\.js\\?`).test(u)) || `${location.origin}/node_modules/.vite/deps/${n}.js`;
      const at = { three: three('three'), 'three/webgpu': three('three_webgpu'), 'three/tsl': three('three_tsl') };
      const text = looksText.replace(/from '([^']+)'/g, (_, k) => `from '${at[k] || location.origin + k}'`);
      const { lookOf, paint, fetched } = await import(URL.createObjectURL(new Blob([text], { type: 'text/javascript' })));
      const { stage } = await import('/src/three/stage.js');
      const THREE = await import('/node_modules/.vite/deps/three.js').catch(() => import('three'));
      const { GLTFExporter } = await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js');
      let scene;
      let meta = {};
      // Plants, gathered spot by spot: mesh -> its places.
      const planted = new Map();
      if (key === 'craft') {
        const { buildLander } = await import('/src/three/erebus/lander.js');
        const { buildShipExterior } = await import('/src/three/ship-exterior.js');
        scene = new THREE.Group();
        const l = buildLander({});
        const lander = l.group || l;
        lander.name = 'LANDER';
        const s = buildShipExterior(null);
        s.fitToGround?.(() => -2.2);
        s.group.name = 'AVALON';
        // Filmed in flight: the legs and the stair have a name of their own, so a film can fold them away, and the hatch is shut.
        s.group.traverse(o => { if (o.name === 'avalon-rig') o.userData.part = 'legs'; });
        const { AIRLOCK_HATCH: H } = await import('/src/three/ship-rooms.js'), { OUT_X } = await import('/src/shared/avalon-shape.js');
        let plate = null; s.group.traverse(o => { if (o.isMesh && o.material.name === 'avalon-plate') plate = o.material; });
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.1, H.h, H.w), plate); leaf.position.set(OUT_X + 0.01, H.y, H.z); leaf.userData.part = 'hatch'; s.group.add(leaf);
        scene.add(lander, s.group);
      } else {
        // The landing page holds the 3D stage back until the player leaves it, so ask for it here.
        if (!stage.renderer) stage.init();
        for (let i = 0; i < 100 && !stage.renderer; i++) await new Promise(r => setTimeout(r, 200));
        if (!stage.renderer) throw new Error('the stage has no renderer');
        await stage.loadWorld(key);
        const world = stage.worldFor(key);
        scene = world.scene;
        // The photographed maps land one by one after the build.
        await new Promise(r => setTimeout(r, 9000));
        const eye = spots.map(([x, z]) => new THREE.Vector3(x, 0, z));
        if (world.forest?.update && eye.length) world.forest.update({ at: eye[0], sees: () => true });
        await world.undergrowth?.loaded;
        if (world.undergrowth?.ready) for (const at of eye) {
          const u = world.undergrowth;
          // Squares are worked out a few at a time; ask until the ring round this spot is full.
          for (let i = 0; i < 4000 && !(u.cx === Math.floor(at.x / 6) && u.next >= u.ring?.length); i++) u.update(at);
          u.fill(at, { sees: () => true });
          for (const set of u.sets) for (const mesh of set.lods) {
            if (mesh.userData.mixedFar) continue;
            if (!planted.has(mesh)) planted.set(mesh, new Map());
            for (let i = 0; i < mesh.count; i++) { const m = mesh.instanceMatrix.array.slice(i * 16, i * 16 + 16); const k = `${m[12].toFixed(2)},${m[14].toFixed(2)}`; if (!planted.get(mesh).has(k)) planted.get(mesh).set(k, m); }
          }
        }
        // Rooms the walk hides while nobody can see into them.
        for (const g of world.rooms || []) if (g?.isObject3D) g.visible = true;
        scene.updateMatrixWorld(true);
        let sun = null;
        scene.traverse(o => { if (o.isDirectionalLight && (!sun || o.intensity > sun.intensity)) sun = o; });
        if (sun) {
          const a = new THREE.Vector3().setFromMatrixPosition(sun.matrixWorld);
          const b = new THREE.Vector3().setFromMatrixPosition(sun.target.matrixWorld);
          meta.sun = a.sub(b).normalize().toArray();
          meta.sunColor = '#' + sun.color.getHexString();
        }
        meta.spawn = world.spawn?.toArray?.() || world.spawnPoint?.toArray?.() || world.spawn || null;
        meta.stations = (world.stations || world.benches || []).map?.(s => ({ id: s.id || s.key || s.name, pos: s.position?.toArray?.() || s.pos || [s.x, s.y, s.z] })) || [];
      }
      scene.updateMatrixWorld(true);

      const root = new THREE.Scene();
      const skipped = {};
      const looks = {}, files = fetched(), painted = new Map();
      const mats = new Map();
      const drawable = i => i.data || [HTMLImageElement, HTMLCanvasElement, ImageBitmap, OffscreenCanvas].some(T => i instanceof T);
      const plain = m => {
        if (mats.has(m)) return mats.get(m);
        const c = new THREE.MeshStandardMaterial();
        const look = lookOf(m, key, files);
        // A look is found again by its material's name, so no two of those share one.
        c.name = look ? `${m.name || 'm'}~${mats.size}` : m.name || `m${mats.size}`;
        if (look && !look.paint) looks[c.name] = { ...look, ...(m.vertexColors || look.carried || look.skin?.carried ? { tinted: true } : {}) };
        if (m.color) c.color.copy(m.color);
        for (const k of ['map', 'normalMap', 'emissiveMap']) if (m[k]?.image) { if (drawable(m[k].image)) c[k] = m[k]; else window.sayFilm(`no picture for ${m.name || m.type} ${k}: ${m[k].image.constructor?.name} ${JSON.stringify(Object.keys(m[k].image)).slice(0, 80)} ${m[k].name}`); }
        if (m.roughnessMap?.image && m.roughnessMap.image === m.metalnessMap?.image) { c.roughnessMap = m.roughnessMap; c.metalnessMap = m.metalnessMap; }
        c.roughness = m.roughness ?? 0.9;
        c.metalness = m.metalness ?? 0;
        if (m.normalScale) c.normalScale.copy(m.normalScale);
        if (m.emissive) { c.emissive.copy(m.emissive); c.emissiveIntensity = Math.min(1, m.emissiveIntensity ?? 1); }
        if (m.isMeshBasicMaterial) { c.emissive.copy(m.color); c.color.set(0); c.name = `glow_${c.name}`; }
        c.transparent = m.transparent; c.opacity = m.opacity; c.alphaTest = m.alphaTest; c.side = m.side; c.vertexColors = m.vertexColors;
        mats.set(m, c);
        return c;
      };
      const seen = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
      let tris = 0;
      // Only what Blender reads, each with the number of components it expects (a world's shaders use odd ones of their own).
      const SIZE = { position: [3], normal: [3], uv: [2], color: [3, 4], wear: [4] };
      const geos = new Map();
      const clean = g => {
        if (geos.has(g)) return geos.get(g);
        const c = new THREE.BufferGeometry();
        for (const [k, sizes] of Object.entries(SIZE)) if (sizes.includes(g.attributes[k]?.itemSize)) c.setAttribute(k, g.attributes[k]);
        // Painted steel carries its colour and its shine (roughness, metal) on its corners.
        if (!c.attributes.color && g.attributes.tint?.itemSize === 3) c.setAttribute('color', g.attributes.tint);
        if (g.attributes.rm?.itemSize === 2) c.setAttribute('_rm', g.attributes.rm);
        if (g.index) c.setIndex(g.index);
        if (Array.isArray(g.groups)) for (const q of g.groups) c.addGroup(q.start, q.count, q.materialIndex);
        geos.set(g, c);
        return c;
      };
      const add = (o, name, matrix) => {
        const src = Array.isArray(o.material) ? o.material : [o.material];
        const mesh = new THREE.Mesh(clean(o.geometry), Array.isArray(o.material) ? src.map(plain) : plain(src[0]));
        mesh.name = name;
        mesh.matrixAutoUpdate = false;
        mesh.matrix.copy(matrix);
        mesh.matrix.decompose(mesh.position, mesh.quaternion, mesh.scale);
        root.add(mesh);
      };
      let n = 0;
      // Tufts by the thousand go out as one mesh, as the planted ones do.
      scene.traverse(o => { if (o.isInstancedMesh && o.count > 1000 && !planted.has(o) && seen(o)) planted.set(o, new Map(Array.from({ length: o.count }, (_, i) => [i, o.instanceMatrix.array.slice(i * 16, i * 16 + 16)]))); });
      scene.traverse(o => {
        if (o.userData.unseen) return;
        // Cards that turn to the eye (Touchstone's trees): where each stands, how big it is and which part of the picture it wears. `Kit.cards` turns them to a shot's camera.
        if (o.isMesh && o.geometry?.attributes?.corner && seen(o)) {
          const { position: P, corner: C, uv: U, color: K } = o.geometry.attributes, list = [];
          for (let i = 0; i < P.count; i += 4) list.push([P.getX(i), P.getY(i), P.getZ(i), C.getX(i + 1), C.getY(i + 2), U.getX(i), U.getY(i), U.getX(i + 3), U.getY(i + 3), K.getX(i)].map(v => +v.toFixed(4)));
          const src = o.material.map?.image?.src || o.material.map?.source?.data?.src || '';
          meta.cards = { picture: src ? new URL(src).pathname : null, list }; return;
        }
        if (!o.isMesh || !o.geometry?.attributes?.position || !(seen(o) || planted.has(o))) return;
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        const why = !m ? 'no material' : /NodeMaterial|ShaderMaterial/.test(m.type) && !/Standard|Physical|Basic/.test(m.type) ? m.type : m.blending === THREE.AdditiveBlending ? 'additive' : m.colorWrite === false || /shadow-caster/.test(o.name) ? 'shadow only' : m.isMeshBasicMaterial && m.transparent && !m.map ? 'smoke card' : null;
        if (why) { skipped[why] = (skipped[why] || 0) + 1; return; }
        let top = o;
        while (top.parent && top.parent !== scene && top.parent.name !== '') top = top.parent;
        const owner = key === 'craft' ? (() => { let p = o; while (p.parent && p.parent !== scene) p = p.parent; return o.userData.part ? `${p.name}-${o.userData.part}` : p.name; })() : (o.name || top.name || 'part');
        const name = `${owner}#${n++}`;
        if (!Array.isArray(o.material) && !planted.has(o) && lookOf(m, key, files)?.paint) {
          // Kept for the brush below: everything one material covers is painted together. Copies of one shape share the first one's paint.
          if (!painted.has(m)) painted.set(m, []);
          painted.get(m).push({ o, name }); tris += o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3;
          return;
        }
        tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
        if (planted.has(o)) {
          // Thousands of small plants: one mesh a kind, or Blender would spend minutes on them.
          const M = [...planted.get(o).values()]; if (!M.length) return;
          const g = clean(o.geometry), v = g.attributes.position.count, ix = g.index?.array || Uint32Array.from({ length: v }, (_, i) => i), P = new Float32Array(v * 3 * M.length), N = new Float32Array(v * 3 * M.length), U = new Float32Array(v * 2 * M.length), I = new Uint32Array(ix.length * M.length);
          const im = new THREE.Matrix4(), nm = new THREE.Matrix3(), a = new THREE.Vector3();
          M.forEach((m, q) => {
            im.fromArray(m); nm.getNormalMatrix(im);
            for (let i = 0; i < v; i++) { a.fromBufferAttribute(g.attributes.position, i).applyMatrix4(im).toArray(P, (q * v + i) * 3); a.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize().toArray(N, (q * v + i) * 3); }
            U.set(g.attributes.uv.array, q * v * 2);
            for (let i = 0; i < ix.length; i++) I[q * ix.length + i] = ix[i] + q * v;
          });
          const all = new THREE.BufferGeometry(); all.setAttribute('position', new THREE.BufferAttribute(P, 3)); all.setAttribute('normal', new THREE.BufferAttribute(N, 3)); all.setAttribute('uv', new THREE.BufferAttribute(U, 2)); all.setIndex(new THREE.BufferAttribute(I, 1));
          add({ geometry: all, material: o.material }, name, o.matrixWorld);
        } else if (o.isInstancedMesh) {
          const im = new THREE.Matrix4();
          for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, im); add(o, `${name}.${i}`, im.clone().premultiply(o.matrixWorld)); }
        } else add(o, name, o.matrixWorld);
      });
      const b64 = async blob => { const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
      const brush = [];
      let q = 0;
      for (const [m, list] of painted) {
        const im = new THREE.Matrix4(), solid = list.filter(l => !l.o.isInstancedMesh), take = solid.map(l => ({ mesh: l.o, matrix: l.o.matrixWorld })), copies = [];
        const count = o => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
        for (const { o } of list) if (o.isInstancedMesh) {
          if (count(o) * o.count < 300000) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, im); take.push({ mesh: o, matrix: im.clone().premultiply(o.matrixWorld) }); }
          else copies.push(o);
        }
        for (const set of [take, ...copies.map(o => [{ mesh: o, matrix: o.matrixWorld }])]) {
          if (!set.length) continue;
          window.sayFilm(`${list[0].name} ${m.name} ${lookOf(m, key, files).paint} x${set.length} ${Math.round(set.reduce((n, t) => n + count(t.mesh), 0))} tris`); const ground = set.some(t => /ground|terrain|yard|land/.test(t.mesh.name)), made = await paint(stage.renderer, m, set, eyes.length ? eyes : [[0, 2, 0]], ground ? 8192 : 4096);
          const id = `${key}.paint${q++}`, c = new THREE.MeshStandardMaterial({ side: m.side }); c.name = `${m.name || list[0].name.replace(/#.*/, '')}~painted${q}`;
          for (const k of ['col', 'orm', 'nor']) await window.keepFile(`${id}_${k}.jpg`, await b64(made[k]));
          looks[c.name] = { painted: id, ...(m.transparent || m.alphaTest ? { clear: true } : {}) };
          const mesh = new THREE.Mesh(made.geometry, c); mesh.name = `${list[0].name}`;
          if (set !== take) { const o = set[0].mesh, back = new THREE.Matrix4().copy(o.matrixWorld).invert(); made.geometry.applyMatrix4(back); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, im); add(mesh, `${list[0].name}.${i}`, im.clone().premultiply(o.matrixWorld)); } }
          else root.add(mesh);
          brush.push(`${lookOf(m, key, files).paint.slice(0, 40)} ${made.tris} tris at ${made.size}`);
        }
      }
      await window.keepFile(`${key}.looks.json`, btoa(unescape(encodeURIComponent(JSON.stringify(looks, null, 1)))));
      window.sayFilm(`writing ${Math.round(tris)} triangles`);
      const buf = await new Promise((res, rej) => new GLTFExporter().parse(root, res, rej, { binary: true, maxTextureSize: 1024, onlyVisible: false }));
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([buf]));
      a.download = `${key}.glb`;
      a.click();
      return { ...meta, painted: brush, meshes: n, tris: Math.round(tris), skipped, mb: +(buf.byteLength / 1e6).toFixed(1) };
    }, [key, SPOTS[key] || [], eyesIn(key), LOOKS]);
    const [dl, meta] = await Promise.all([wait, info]);
    await dl.saveAs(path.join(out, `${key}.glb`));
    fs.writeFileSync(path.join(out, `${key}.json`), JSON.stringify(meta, null, 1));
    console.log(`${key}: ${meta.meshes} meshes, ${meta.tris} triangles, ${meta.mb} MB, ${((Date.now() - t0) / 1000).toFixed(0)} s, left out ${JSON.stringify(meta.skipped)}${meta.painted.length ? `\n  painted: ${meta.painted.join('; ')}` : ''}`);
  } catch (err) {
    failed++;
    console.log(`${key}: FAILED ${String(err).slice(0, 400)}`);
  }
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
