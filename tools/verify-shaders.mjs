/**
 * verify-shaders.mjs — every material the game draws builds into a shader for both of WebGPURenderer's backends.
 *
 * WHY. The stage draws through `WebGPURenderer` (src/three/gpu/renderer.js), which builds each material from TSL
 * nodes when it is first drawn. A node graph with a type error, a missing input or an unsupported material
 * (a `ShaderMaterial`, which WebGPURenderer cannot draw) fails only then, on the player's machine. This builds
 * each world, the ship and the voyage's own scenes headlessly, and for every distinct material on every kind of
 * object it carries (plain mesh, instanced mesh, points, lines, with or without vertex colour) runs three's own
 * node builders: WGSL (WebGPU) and GLSL ES 3.00 (the WebGL 2 fallback). Where `glslangValidator` is installed,
 * each GLSL pair is compiled by it too, so a fallback shader that would not link fails here.
 *
 * It also fails on any live `ShaderMaterial`, `RawShaderMaterial`, `onBeforeCompile` or `WebGLRenderer` in src/.
 *
 * What it cannot see: a shader that builds and draws the wrong picture. That needs eyes on a device.
 *
 *   node tools/verify-shaders.mjs [place ...] [--wgsl-only] [-v]
 */
import { installDomShim } from './lib/dom-shim.mjs';
installDomShim({ tier: 'T4' });
globalThis.ImageBitmap ??= class {};
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync, execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const THREE = await import('three');
const W = await import('three/webgpu');
const { consolidateStatic } = await import('../src/three/materials/pbr-kit.js');
const { installBake } = await import('../src/three/bake/runtime.js');
await import('../src/three/gpu/renderer.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const pick = args.filter(a => !a.startsWith('-'));
const verbose = args.includes('-v');
const failures = [];
const fail = msg => failures.push(msg);

/* ---------- 1. nothing left that WebGPURenderer cannot draw ---------- */
{
  const banned = /\b(ShaderMaterial|RawShaderMaterial|onBeforeCompile|WebGLRenderer)\b/;
  const walk = dir => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(js|mjs)$/.test(e.name)) {
        const lines = fs.readFileSync(p, 'utf8').split('\n');
        lines.forEach((l, i) => {
          const code = l.replace(/\/\/.*$/, '');
          if (/^\s*(\*|\/\*)/.test(l)) return;
          if (banned.test(code)) fail(`${path.relative(ROOT, p)}:${i + 1} still uses ${code.match(banned)[1]}`);
          // three's `normalWorld` is a varying of `normalView`, which on a flatShading material is the derivative
          // normal: the vertex stage cannot compile it. Patches use `surfaceNormalWorld()` (gpu/tsl-lib.js).
          if (/\bnormalWorld\b/.test(code) && !p.endsWith(path.join('gpu', 'tsl-lib.js'))) {
            fail(`${path.relative(ROOT, p)}:${i + 1} reads normalWorld: use surfaceNormalWorld() from gpu/tsl-lib.js`);
          }
        });
      }
    }
  };
  walk(path.join(ROOT, 'src'));
}

/* ---------- 2. build every material ---------- */
const glslang = (() => { try { execSync('command -v glslangValidator', { stdio: 'pipe' }); return true; } catch (e) { return false; } })();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'avalon-shaders-'));

function makeRenderer(forceWebGL) {
  const r = new W.WebGPURenderer({ forceWebGL });
  r.userData = { inlineOutput: { toneMapping: THREE.ACESFilmicToneMapping } };
  r.toneMapping = THREE.NoToneMapping;
  r.outputColorSpace = THREE.LinearSRGBColorSpace;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  return r;
}
/*
 * A TSL function given a layout (`Fn(...).setLayout(...)`) is compiled ONCE per builder class and its code string
 * reused in every later shader (TSLCore.js, nodeBuilderFunctionsCacheMap). A uniform, texture, buffer, attribute
 * or varying it reads is declared only in the first shader that compiled it: every other shader names something it
 * never declared, or someone else's uniform. So a layout function must read only its parameters. Caught here: any
 * declaration made while one is being compiled.
 */
{
  const NB = W.NodeBuilder;
  const seen = new Set();
  const orig = NB.prototype.buildFunctionNode;
  NB.prototype.buildFunctionNode = function (shaderNode) {
    const u = this.uniforms.index;
    const att = this.attributes.length;
    const vary = this.varyings.length;
    const fn = orig.call(this, shaderNode);
    const name = shaderNode.layout?.name;
    if ((this.uniforms.index !== u || this.attributes.length !== att || this.varyings.length !== vary) && !seen.has(name)) {
      seen.add(name);
      fail(`layout function "${shaderNode.layout?.name}" reads a uniform, texture, attribute or varying: pass it in as a parameter or drop the layout`);
    }
    return fn;
  };
}
const gpu = makeRenderer(false);
const gl = args.includes('--wgsl-only') ? null : makeRenderer(true);

const TSL = await import('three/tsl');
const fogNodes = new WeakMap();
function fogNodeOf(f) {
  if (!f) return null;
  if (!fogNodes.has(f)) {
    const { reference, fog, rangeFogFactor, densityFogFactor } = TSL;
    const color = reference('color', 'color', f);
    fogNodes.set(f, f.isFogExp2 ? fog(color, densityFogFactor(reference('density', 'float', f)))
      : fog(color, rangeFogFactor(reference('near', 'float', f), reference('far', 'float', f))));
  }
  return fogNodes.get(f);
}

let built = 0;
let compiled = 0;
function buildOne(renderer, object, scene, camera, label) {
  const b = renderer.backend.createNodeBuilder(object, renderer);
  b.scene = scene;
  b.camera = camera;
  b.lightsNode = renderer.lighting.getNode(scene, camera);
  // As the renderer feeds its builder (renderers/common/nodes/Nodes.js), so fog and the environment are compiled too.
  b.environmentNode = scene.environmentNode || (scene.environment ? TSL.pmremTexture(scene.environment) : null);
  b.fogNode = scene.fogNode || fogNodeOf(scene.fog);
  b.build();
  built++;
  return b;
}

function kindOf(o) {
  const g = o.geometry;
  return [
    o.isInstancedMesh ? 'inst' : o.isPoints ? 'pts' : o.isLineSegments ? 'segs' : o.isLine ? 'line' : o.isSprite ? 'sprite' : 'mesh',
    g?.attributes?.color ? 'vc' : '',
    g?.attributes?.uv1 || g?.attributes?.uv2 ? 'uv1' : '',
    o.receiveShadow ? 'rs' : '',
    g?.attributes?.tangent ? 'tan' : ''
  ].join('.');
}

function checkScene(place, scene, camera) {
  const seen = new Set();
  let n = 0;
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m) continue;
      if (m.isShaderMaterial || m.isRawShaderMaterial) { fail(`${place}: "${o.name || o.type}" draws with a ${m.type}`); continue; }
      if (Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')) { fail(`${place}: material "${m.name || m.type}" on "${o.name || o.type}" sets onBeforeCompile${verbose ? ": " + String(m.onBeforeCompile).slice(0, 160).replace(/\s+/g, " ") : ""}`); continue; }
      const key = m.uuid + '|' + kindOf(o);
      if (seen.has(key)) continue;
      seen.add(key);
      // Multi-material meshes are built one material at a time.
      const probe = Array.isArray(o.material) ? Object.assign(Object.create(Object.getPrototypeOf(o)), o, { material: m }) : o;
      const label = `${place}: ${m.type} "${m.name || ''}" on ${o.name || o.type} [${kindOf(o)}]`;
      for (const r of [gpu, gl]) {
        if (!r) continue;
        let b;
        try {
          b = buildOne(r, probe, scene, camera, label);
        } catch (e) {
          fail(`${label} (${r === gpu ? 'WGSL' : 'GLSL'}): ${String(e.message || e).split('\n')[0]}`);
          if (verbose) console.error(e.stack);
          continue;
        }
        if (r === gl && glslang) {
          const base = path.join(tmp, `s${built}`);
          fs.writeFileSync(base + '.vert', b.vertexShader);
          fs.writeFileSync(base + '.frag', b.fragmentShader);
          try {
            execFileSync('glslangValidator', [base + '.vert', base + '.frag'], { stdio: 'pipe' });
            compiled++;
          } catch (e) {
            const out = (e.stdout?.toString() || '') + (e.stderr?.toString() || '');
            fail(`${label} (GLSL compile): ${out.split('\n').filter(l => /ERROR/.test(l)).slice(0, 3).join(' | ')} [${base}]`);
          }
        }
      }
      n++;
    }
  });
  if (verbose) console.log(`${place}: ${n} material/object kinds`);
  return n;
}

const WORLDS = {
  tallow: ['../src/three/tallow.js', 'TallowWorld'],
  lanternfall: ['../src/three/lanternfall.js', 'LanternfallWorld'],
  ligar: ['../src/three/ligar.js', 'LigarWorld'],
  bellows: ['../src/three/bellows.js', 'BellowsWorld'],
  ember: ['../src/three/ember.js', 'EmberReachWorld'],
  mirrowen: ['../src/three/mirrowen.js', 'MirrowenWorld'],
  kettle: ['../src/three/kettle.js', 'KettleWorld'],
  teeter: ['../src/three/teeter.js', 'TeeterWorld'],
  verdigris: ['../src/three/verdigris.js', 'VerdigrisWorld'],
  brinewire: ['../src/three/brinewire.js', 'BrinewireWorld'],
  quicklight: ['../src/three/quicklight.js', 'QuicklightWorld'],
  lodestone: ['../src/three/lodestone.js', 'LodestoneWorld'],
  thornmere: ['../src/three/thornmere.js', 'ThornmereWorld'],
  cinderhalo: ['../src/three/cinderhalo.js', 'CinderHaloWorld'],
  erebus: ['../src/three/world.js', 'WorldScene']
};

const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 1000);
let total = 0;
const want = name => !pick.length || pick.includes(name);
for (const [name, [file, cls]] of Object.entries(WORLDS)) {
  if (!want(name)) continue;
  try {
    const mod = await import(file);
    const world = new mod[cls](null);
    consolidateStatic(world.scene);
    // As the stage lights it (stage.warmWorld): baked ground, static sun map read by every lit material.
    installBake(world, gpu, name, { check: true });
    total += checkScene(name, world.scene, camera);
  } catch (e) {
    fail(`${name}: could not build (${String(e.message || e).split('\n')[0]})`);
    if (verbose) console.error(e.stack);
  }
}
if (want('ship')) {
  try {
    const { ShipInterior } = await import('../src/three/ship.js');
    const { createStarfield } = await import('../src/three/materials/starfield.js');
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(), new THREE.DirectionalLight());
    new ShipInterior(scene);
    scene.add(createStarfield(400, 600));
    total += checkScene('ship', scene, camera);
  } catch (e) {
    fail(`ship: could not build (${String(e.message || e).split('\n')[0]})`);
    if (verbose) console.error(e.stack);
  }
}

if (want('voyage')) {
  try {
    const { makeVeil, makeTunnel } = await import('../src/three/voyage.js');
    const veil = makeVeil();
    total += checkScene('voyage-veil', veil.scene, veil.camera);
    const scene = new THREE.Scene();
    scene.add(makeTunnel().mesh);
    total += checkScene('voyage', scene, camera);
  } catch (e) {
    fail(`voyage: could not build (${String(e.message || e).split('\n')[0]})`);
    if (verbose) console.error(e.stack);
  }
}

if (want('ui')) {
  // The explainer viewers' one custom shader (the bond-overlap density volume); their other materials are stock.
  try {
    const { volumeMaterial } = await import('../src/ui/bond-overlap-animator.js');
    const { uniform } = TSL;
    const U = { uCam: uniform(new THREE.Vector3()), uBox: uniform(new THREE.Vector3(1, 1, 1)), uH: uniform(1), uMode: uniform(2), uSoft: uniform(1) };
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), volumeMaterial(U)));
    total += checkScene('ui', scene, camera);
  } catch (e) {
    fail(`ui: could not build (${String(e.message || e).split('\n')[0]})`);
    if (verbose) console.error(e.stack);
  }
}

if (!process.argv.includes('--keep')) fs.rmSync(tmp, { recursive: true, force: true });
if (failures.length) {
  console.error(`verify:shaders FAILED (${failures.length})`);
  // Errors that stop a shader building first, then unported materials (one line per material and place), then
  // source lines still to port.
  const rank = f => (f.includes(' still uses ') || f.includes(' reads normalWorld') ? 2 : f.includes(' sets onBeforeCompile') || f.includes(' draws with a ShaderMaterial') ? 1 : 0);
  const seen = new Set();
  const shown = [...failures].sort((a, b) => rank(a) - rank(b)).filter(f => {
    const key = f.replace(/ on "[^"]*"/, '');
    if (rank(f) === 1 && seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const limit = args.includes('--all') ? Infinity : 80;
  for (const f of shown.slice(0, limit)) console.error('  - ' + f);
  if (shown.length > limit) console.error(`  ... and ${shown.length - limit} more (--all lists them)`);
  process.exit(1);
}
console.log(`verify:shaders OK: ${total} material/object kinds, ${built} shaders built${glslang ? `, ${compiled} GLSL pairs compiled by glslangValidator` : ' (glslangValidator not installed: GLSL built, not compiled)'}`);
