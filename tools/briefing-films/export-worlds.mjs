#!/usr/bin/env node
/**
 * export-worlds.mjs — write the game's own 3D worlds, lander and freighter as .glb files for the briefing films.
 *
 *   node tools/briefing-films/export-worlds.mjs <outdir> [world ...]      (no world named: all fifteen, and the craft)
 *
 * The films (`README.md`) are shot in Blender on the real worlds, so a briefing shows the place the player then walks
 * into. Each world is built in a headless browser (dev server on :3013, the `avalon-nohmr` launch entry; BASE to change)
 * so its photographed textures are on it, then written with three's GLTFExporter. Left out: skies, particles and any
 * other shader-only mesh, which Blender lights or simulates itself. An instanced mesh is written as plain copies.
 * A world that draws its trees and plants only where the player looks (Thornmere) is asked for all its trees, and for the
 * plants round the spots in SPOTS: where that world's film stands. Move a shot far, and its spot has to move with it.
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { setPriority } from 'node:os';

try { setPriority(10); } catch (e) { /* not permitted */ }

const ALL = ['erebus', 'tallow', 'lanternfall', 'ligar', 'bellows', 'ember', 'mirrowen', 'kettle', 'teeter', 'verdigris',
  'brinewire', 'quicklight', 'lodestone', 'thornmere', 'cinderhalo', 'craft'];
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
    });
    const wait = page.waitForEvent('download', { timeout: 110000 });
    const info = page.evaluate(async ([key, spots]) => {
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
        scene.add(lander, s.group);
      } else {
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
          for (let i = 0; i < 4000 && !(u.cx === Math.floor(at.x / 6) && u.next >= u.ring.l.length); i++) u.update(at);
          u.fill(at, { sees: () => true });
          for (const set of u.sets) for (const mesh of set.lods) {
            if (!planted.has(mesh)) planted.set(mesh, new Map());
            for (let i = 0; i < mesh.count; i++) { const m = mesh.instanceMatrix.array.slice(i * 16, i * 16 + 16); const k = `${m[12].toFixed(2)},${m[14].toFixed(2)}`; if (!planted.get(mesh).has(k)) planted.get(mesh).set(k, m); }
          }
        }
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
      const mats = new Map();
      const plain = m => {
        if (mats.has(m)) return mats.get(m);
        const c = new THREE.MeshStandardMaterial();
        c.name = m.name || `m${mats.size}`;
        if (m.color) c.color.copy(m.color);
        for (const k of ['map', 'normalMap', 'emissiveMap']) if (m[k]?.image) c[k] = m[k];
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
      scene.traverse(o => {
        if (!o.isMesh || !o.geometry?.attributes?.position || !(seen(o) || planted.has(o))) return;
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        const why = !m ? 'no material' : /NodeMaterial|ShaderMaterial/.test(m.type) && !/Standard|Physical|Basic/.test(m.type) ? m.type : m.blending === THREE.AdditiveBlending ? 'additive' : null;
        if (why) { skipped[why] = (skipped[why] || 0) + 1; return; }
        let top = o;
        while (top.parent && top.parent !== scene && top.parent.name !== '') top = top.parent;
        const owner = key === 'craft' ? (() => { let p = o; while (p.parent && p.parent !== scene) p = p.parent; return p.name; })() : (o.name || top.name || 'part');
        const name = `${owner}#${n++}`;
        tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
        if (planted.has(o)) {
          // Thousands of small plants: one mesh a kind, or Blender would spend minutes on them.
          const M = [...planted.get(o).values()]; if (!M.length) return;
          const g = clean(o.geometry), v = g.attributes.position.count, ix = g.index?.array, P = new Float32Array(v * 3 * M.length), N = new Float32Array(v * 3 * M.length), U = new Float32Array(v * 2 * M.length), I = new Uint32Array(ix.length * M.length);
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
      const buf = await new Promise((res, rej) => new GLTFExporter().parse(root, res, rej, { binary: true, maxTextureSize: 1024, onlyVisible: false }));
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([buf]));
      a.download = `${key}.glb`;
      a.click();
      return { ...meta, meshes: n, tris: Math.round(tris), skipped, mb: +(buf.byteLength / 1e6).toFixed(1) };
    }, [key, SPOTS[key] || []]);
    const [dl, meta] = await Promise.all([wait, info]);
    await dl.saveAs(path.join(out, `${key}.glb`));
    fs.writeFileSync(path.join(out, `${key}.json`), JSON.stringify(meta, null, 1));
    console.log(`${key}: ${meta.meshes} meshes, ${meta.tris} triangles, ${meta.mb} MB, ${((Date.now() - t0) / 1000).toFixed(0)} s, left out ${JSON.stringify(meta.skipped)}`);
  } catch (err) {
    failed++;
    console.log(`${key}: FAILED ${String(err).slice(0, 400)}`);
  }
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
