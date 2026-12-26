/**
 * scans/render_trees.mjs — photograph scanned trees (CC0, Poly Haven glTF) from their sides, for Verdigris's far woods and swamp willows.
 *
 *   AVALON_CHROME=... node tools/scans/render_trees.mjs <download dir> <out png dir>
 *
 * Each tree is drawn orthographically from three sides with no sun, only a sky over dark ground, on nothing, and once with its leaves off.
 * `prep_verdigris.py` part `trees` lays them in one sheet; the world's own sun lights them (verdigris/growth.js).
 */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [dl, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const three = path.resolve('node_modules/three');
const TREES = ['tree_small_02', 'island_tree_02'];
const page0 = `<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><script type="module">
import * as THREE from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
window.shoot = async (name) => {
  const { scene: tree } = await new GLTFLoader().loadAsync('/dl/' + name + '/' + name + '.gltf');
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(1024, 1024); r.setClearColor(0, 0);
  const s = new THREE.Scene(); s.add(tree); s.add(new THREE.HemisphereLight(0xffffff, 0x2a2a24, 3.2)); s.add(new THREE.AmbientLight(0xffffff, .35));
  const b = new THREE.Box3().setFromObject(tree), c = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3()), w = Math.max(z.x, z.z, z.y) * 1.02;
  const parts = []; tree.traverse(o => { if (o.isMesh) { o.material.side = THREE.DoubleSide; o.material.transparent = false; o.material.alphaTest = 0; o.material.metalness = 0; parts.push([o, o.material]); } });
  const cam = new THREE.OrthographicCamera(-w / 2, w / 2, w, 0, .01, 100), shots = {};
  for (const [i, a] of [0.3, 2.4, 4.5, 2.4].entries()) {
    cam.position.set(c.x + Math.sin(a) * 20, b.min.y, c.z + Math.cos(a) * 20); cam.lookAt(c.x, b.min.y, c.z);
    for (const [o, m] of parts) o.visible = i < 3 || !/leaves/.test(m.name);
    r.render(s, cam); shots[i < 3 ? 'c' + i : 'bare'] = r.domElement.toDataURL();
  }
  return { shots, size: z.toArray(), w };
};window.ready = 1;</script>`;
const types = { '.js': 'text/javascript', '.jpg': 'image/jpeg', '.gltf': 'application/json' };
const srv = http.createServer((q, s) => {
  if (q.url === '/') { s.setHeader('content-type', 'text/html'); return s.end(page0); }
  const [, root, ...rest] = decodeURIComponent(q.url).split('/'), base = root === 'three' ? three : path.resolve(dl), f = path.join(base, ...rest);
  if (!f.startsWith(base) || !fs.statSync(f, { throwIfNoEntry: false })?.isFile()) { s.statusCode = 404; return s.end(); }
  s.setHeader('content-type', types[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(s);
}).listen(0);
await new Promise(d => srv.on('listening', d));
const url = `http://127.0.0.1:${srv.address().port}/`;
const br = await chromium.launch({ executablePath: process.env.AVALON_CHROME, args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] });
await Promise.all(TREES.map(async t => {
  const p = await br.newPage(); p.on('pageerror', e => console.log(t, e.message)); await p.goto(url); await p.waitForFunction('window.ready');
  const r = await p.evaluate(n => window.shoot(n), t); console.log(t, r.size, r.w);
  for (const [k, v] of Object.entries(r.shots)) fs.writeFileSync(`${out}/${t}_${k}.png`, Buffer.from(v.split(',')[1], 'base64'));
}));
await br.close(); srv.close();
