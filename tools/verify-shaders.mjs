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
const { PROBE_WORLDS } = await import('../src/three/bake/probes.js');
const { patchHooks } = await import('../src/three/gpu/patch.js');
const { ClusteredLighting } = await import('three/addons/lighting/ClusteredLighting.js');
const { LampPool, CLUSTERED_LIMITS } = await import('../src/three/lamp-pool.js');
const { stepAirFieldCPU, stepPlumesCPU, stepVortexCPU, stepBallisticCPU } = await import('../src/three/gpu/compute-particles.js');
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
          // A DataTexture is nearest-filtered by default, and WebGPU builds a nearest texture without a sampler. One that
          // is later swapped for (or shares a slot with) a filtered texture leaves shaders built in slices across the
          // swap declaring a binding their layout lacks ("Binding doesn't exist", the object never draws), and every
          // shader built before it reading the real map unfiltered. Each must say its filters within a few lines.
          const dt = code.match(/new\s+(?:THREE\.)?DataTexture\s*\(/);
          if (dt) {
            const near = lines.slice(i, i + 8).join('\n');
            const has = f => new RegExp(`\\b${f}\\s*=`).test(near);
            const linear = has('magFilter') && has('minFilter') && !/Filter\s*=\s*THREE\.Nearest/.test(near);
            if (!linear) fail(`${path.relative(ROOT, p)}:${i + 1} makes a DataTexture without setting magFilter and minFilter to a linear filter (nearest by default: see verify-shaders.mjs)`);
          }
          // three r176 renamed the normals: `normalView`/`normalWorld` became the normal AFTER the normal map (r174's
          // `transformedNormalView/World`), and the geometry's normal became `normalViewGeometry`/`normalWorldGeometry`.
          // Every patch was written for the old names, so a bare `normalView` in src is a silent change of meaning:
          // name the one meant. (`normalWorld`, the mapped normal, is fine where that is what is meant.)
          // A line that means the mapped normal says so with `mapped normal` in a comment on it.
          if (/\bnormalView\b/.test(code) && !/mapped normal/.test(l)) {
            fail(`${path.relative(ROOT, p)}:${i + 1} reads normalView: since r176 that is the normal after the normal map; use normalViewGeometry for the surface's own, or mark the line \`// mapped normal\``);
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
  // As createRenderer does: each material tone maps and encodes its own output (gpu/renderer.js).
  installMaterialOutput(); installOneShadow();
  const r = new W.WebGPURenderer({ forceWebGL });
  r.userData = { inlineOutput: { toneMapping: THREE.ACESFilmicToneMapping } };
  r.toneMapping = THREE.NoToneMapping;
  r.outputColorSpace = THREE.LinearSRGBColorSpace;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  // No GPU in Node, so the renderer never starts. Since r18x its builders ask a started renderer for optional device
  // features (none assumed here), compatibility flags (shadow compare), and its shared bind groups (undefined: each
  // build keeps its own).
  r.hasFeature = () => false;
  r.hasCompatibility = () => true;
  r._bindings = undefined;
  // An instanced mesh's matrices go in a uniform buffer when they fit and in vertex buffers when not (Instance.js),
  // decided by the device's limit: WebGPU's default (and what this Mac reports), WebGL 2's guaranteed minimum.
  // (A WebGL 2 without clip distances, as many phones are: the ring then changes things whole, and no shader has the cut.)
  if (forceWebGL) r.backend.extensions ??= { has: () => false, get: () => null };
  r.backend.capabilities ??= {};
  r.backend.capabilities.getUniformBufferLimit = () => (forceWebGL ? 16384 : 65536);
  if (!forceWebGL) {
    r.setSize(1280, 720, false);
    r.lighting = new ClusteredLighting(
      CLUSTERED_LIMITS.maxLights,
      CLUSTERED_LIMITS.tileSize,
      CLUSTERED_LIMITS.zSlices,
      CLUSTERED_LIMITS.maxLightsPerCluster
    );
  }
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
const { installMaterialOutput, installOneShadow, installCalmShadow } = await import('../src/three/gpu/renderer.js');
const gpu = makeRenderer(false);
const gl = args.includes('--wgsl-only') ? null : makeRenderer(true);

const TSL = await import('three/tsl');
const fogNodes = new WeakMap();
function fogNodeOf(f) {
  if (!f) return null;
  if (!fogNodes.has(f)) {
    const { reference, renderGroup, fog, rangeFogFactor, densityFogFactor } = TSL;
    const color = reference('color', 'color', f).setGroup(renderGroup);
    fogNodes.set(f, f.isFogExp2
      ? fog(color, densityFogFactor(reference('density', 'float', f).setGroup(renderGroup)))
      : fog(color, rangeFogFactor(reference('near', 'float', f).setGroup(renderGroup), reference('far', 'float', f).setGroup(renderGroup))));
  }
  return fogNodes.get(f);
}
const envNodes = new WeakMap();
function envNodeOf(e) {
  if (!e) return null;
  if (!envNodes.has(e)) envNodes.set(e, TSL.pmremTexture(e));
  return envNodes.get(e);
}

let built = 0;
let compiled = 0;

/**
 * How many vertex buffers a built object binds, counted as RenderObject.getAttributes does (an interleaved buffer
 * once). WebGPU allows 8 (maxVertexBuffers on every adapter seen); past that the pipeline is rejected and three skips
 * the object silently every frame. The post pass's motion output adds the previous instance matrices to an instanced
 * mesh, so Ligar's scrub (8 buffers) vanished only with the effects on.
 */
const MAX_VERTEX_BUFFERS = 8;
/**
 * WebGPU's guaranteed per-stage defaults (maxSampledTexturesPerShaderStage / maxSamplersPerShaderStage). Exceeding
 * either fails CreateBindGroupLayout on every device unless a higher limit is requested, and 16 is also WebGL 2's
 * guaranteed minimum. Ligar's ground hit 17 with shadow maps, bake maps, environment and GTAO all bound together.
 */
const MAX_SAMPLED_TEXTURES = 16;
const MAX_SAMPLERS = 16;
const MAX_UNIFORM_BUFFERS = 12;
const MAX_STORAGE_BUFFERS = 8;
function wgslBindingCounts(code) {
  return {
    textures: (code.match(/:\s*texture_/g) || []).length,
    samplers: (code.match(/:\s*sampler\b|:\s*sampler_comparison\b/g) || []).length,
    uniforms: (code.match(/\bvar<uniform>/g) || []).length,
    storage: (code.match(/\bvar<storage\b/g) || []).length
  };
}
function checkWgslSyntax(code, label, stage) {
  // WGSL identifiers cannot contain hyphens (e.g. `.setName('tallow-salt-motes_pos')` -> `struct tallow-salt-motes_posStruct`).
  const bad = code.match(/\b(struct|fn)\s+([A-Za-z_][A-Za-z0-9_]*-[A-Za-z0-9_-]*)/);
  if (bad) fail(`${label} (${stage}) has invalid WGSL identifier "${bad[2]}" in \`${bad[0]}\` (hyphens are illegal in WGSL identifiers)`);
}
function checkWgslLimits(b, label) {
  for (const [stage, code] of [['vertex', b.vertexShader], ['fragment', b.fragmentShader]]) {
    const { textures, samplers, uniforms, storage } = wgslBindingCounts(code);
    if (textures > MAX_SAMPLED_TEXTURES) fail(`${label} binds ${textures} sampled textures in ${stage} (WebGPU default limit is ${MAX_SAMPLED_TEXTURES}): pack scalar/normal maps together`);
    if (samplers > MAX_SAMPLERS) fail(`${label} binds ${samplers} samplers in ${stage} (WebGPU default limit is ${MAX_SAMPLERS}): pack scalar/normal maps together`);
    if (uniforms > MAX_UNIFORM_BUFFERS) fail(`${label} binds ${uniforms} uniform buffers in ${stage} (WebGPU default limit is ${MAX_UNIFORM_BUFFERS}): pack uniformArray buffers together`);
    if (storage > MAX_STORAGE_BUFFERS) fail(`${label} binds ${storage} storage buffers in ${stage} (WebGPU default limit is ${MAX_STORAGE_BUFFERS})`);
    checkWgslSyntax(code, label, stage);
  }
}
function vertexBuffers(b, object) {
  const bufs = new Set();
  for (const na of b.getAttributesArray()) {
    let a;
    if (na.node && na.node.attribute) a = na.node.getObjectAttribute ? na.node.getObjectAttribute(object) : na.node.attribute;
    else a = object.geometry?.getAttribute(na.name);
    if (!a) continue;
    bufs.add(a.isInterleavedBufferAttribute ? a.data : a);
  }
  return bufs.size;
}
const sceneLightsCache = new WeakMap();
function lightsFor(renderer, scene, camera) {
  let byScene = sceneLightsCache.get(renderer);
  if (!byScene) { byScene = new WeakMap(); sceneLightsCache.set(renderer, byScene); }
  let node = byScene.get(scene);
  if (!node) {
    const lights = [];
    scene.traverse(o => { if (o.isLight) lights.push(o); });
    node = renderer.lighting.getNode(scene, camera);
    node.setLights(lights);
    byScene.set(scene, node);
  }
  return node;
}
function buildOne(renderer, object, scene, camera, label, { withLights = false, env = null } = {}) {
  const b = renderer.backend.createNodeBuilder(object, renderer);
  b.scene = scene;
  b.camera = camera;
  b.lightsNode = withLights ? lightsFor(renderer, scene, camera) : renderer.lighting.getNode(scene, camera);
  // Pre-initialize ClusteredLightsNode's grid before the first material build so function-cache emission order
  // stays deterministic across the first and subsequent builds of shared materials.
  if (b.lightsNode?.isClusteredLightsNode && b.lightsNode._compute === null) b.lightsNode._initGrid(renderer);
  // As the renderer feeds its builder (renderers/common/nodes/Nodes.js), so fog and the environment are compiled too.
  b.environmentNode = scene.environmentNode || envNodeOf(scene.environment || env);
  b.fogNode = scene.fogNode || fogNodeOf(scene.fog);
  b.build();
  built++;
  checkBindingLayout(b, label);
  return b;
}

/*
 * The pipeline layout is made from the builder's bind groups (WebGPUBindingUtils._createLayoutEntries numbers each
 * group's bindings 0..n-1). A shader that declares a binding past the end of its group fails at pipeline creation
 * ("Binding doesn't exist in [BindGroupLayout]") and the object never draws.
 */
function checkBindingLayout(b, label) {
  if (!b.getBindings) return;
  const groups = b.getBindings();
  for (const [stage, code] of [['vertex', b.vertexShader], ['fragment', b.fragmentShader]]) {
    for (const m of (code || '').matchAll(/@binding\(\s*(\d+)\s*\)\s*@group\(\s*(\d+)\s*\)/g)) {
      const i = +m[1], g = +m[2];
      const n = groups[g]?.bindings?.length ?? 0;
      if (i >= n) { fail(`${label} (${stage}) declares @group(${g}) @binding(${i}) but its bind group has ${n} bindings`); return; }
    }
  }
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

/*
 * SHARED BUILDS. The renderer builds one shader per program key (RenderObject.getMaterialCacheKey) and every
 * material with that key draws with the first one's build, uniform nodes included (gpu/patch.js, "Sharing a
 * build"). For each pair that would share, both must build the same code, and every uniform that does not follow
 * the drawn material (a plain `uniform()` or texture node) must be the same node. Otherwise the second material
 * would draw with the first one's values.
 */
const { default: RenderObject } = await import('three/src/renderers/common/RenderObject.js');
const NodeUpdateType = W.NodeUpdateType;
function threeKey(object, material) {
  const fake = { object, material, geometry: object.geometry, clippingContextCacheKey: '', renderer: gpu, scene: null, context: { stateKey: '' },
    _nodes: { getCustomProgramCacheKey: m => m.customProgramCacheKey() } };
  fake.getGeometryCacheKey = RenderObject.prototype.getGeometryCacheKey;
  return RenderObject.prototype.getMaterialCacheKey.call(fake) + (object.isInstancedMesh ? 'i' : '') + kindOf(object);
}
const nodeIds = new WeakMap();
let nodeIdNext = 0;
const nodeId = n => { if (!nodeIds.has(n)) nodeIds.set(n, ++nodeIdNext); return nodeIds.get(n); };
function buildFingerprint(b) {
  // By node id: three hands nodes around wrapped in proxies, so the same node is not always the same object.
  const follows = new Set();
  // A map transform refreshed once per render (three's own map node) holds the matrix of the texture the drawn
  // material had first: two materials may share it only when they hold the same texture.
  const staleMatrix = new Map();
  const add = n => { if (n && n.isNode) follows.add(n.id); };
  for (const n of b.updateNodes) {
    const t = n.getUpdateType ? n.getUpdateType() : n.updateType;
    // OBJECT: re-read from the drawn object/material. RENDER/FRAME: three's own camera and time uniforms, re-read
    // from the frame each draw (src/ has none of its own: the check below the builds keeps it so).
    if (t !== NodeUpdateType.OBJECT && t !== NodeUpdateType.RENDER && t !== NodeUpdateType.FRAME) continue;
    // A texture node refreshed per render only refreshes its matrix; the texture it holds is checked by identity.
    if (t !== NodeUpdateType.OBJECT && n.isTextureNode) { if (n._matrixUniform) staleMatrix.set(n._matrixUniform.id, n.value); continue; }
    add(n);
    add(n.node);
    // A texture node re-read per object carries its transform in its own matrix uniform, which it refreshes then.
    // (One refreshed per render, three's own map node, holds the first material's matrix: not trusted.)
    if (t === NodeUpdateType.OBJECT) add(n._matrixUniform);
    else for (const tn of [n, n.node]) if (tn?._matrixUniform) staleMatrix.set(tn._matrixUniform.id, tn.value);
  }
  const ids = [];
  for (const stage of ['vertex', 'fragment']) {
    for (const u of b.uniforms[stage]) {
      let n = u.node;
      if (follows.has(n.id)) { ids.push('obj'); continue; }
      if (staleMatrix.has(n.id)) { ids.push(`${u.name}:transform of texture #${nodeId(staleMatrix.get(n.id))}`); continue; }
      while (n.referenceNode) n = n.referenceNode;
      if (follows.has(n.id)) { ids.push('obj'); continue; }
      // A uniform holding an object (a vector, a matrix, a texture) reads that object when it is bound: two
      // nodes holding the same object are the same input.
      const v = n.value;
      ids.push(v && typeof v === 'object' ? `${u.name}:${v.constructor?.name}#${nodeId(v)}` : `${u.name}#${nodeId(n)}`);
    }
  }
  return { code: b.vertexShader + '\n' + b.fragmentShader, ids: ids.join(',') };
}
let sharedPairs = 0;
const firstDiff = (a, b) => { const x = a.split(','), y = b.split(','); const i = x.findIndex((v, j) => v !== y[j]); return `${x[i]} vs ${y[i]}`; };
let buildsTotal = 0;

function checkScene(place, scene, camera) {
  const seen = new Set();
  const shared = new Map();
  const probes = [];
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
      probes.push({ probe, m, label });
      n++;
    }
  });
  // Every WGSL build first, then every GLSL build: since r18x a WebGL build gives texture nodes WebGL-only uniforms
  // (the y-flip), which a WGSL build made after it would carry too. The game runs one backend, never both.
  for (const r of [gpu, gl]) {
    if (!r) continue;
    for (const { probe, m, label } of probes) {
        let b;
        try {
          b = buildOne(r, probe, scene, camera, label);
        } catch (e) {
          fail(`${label} (${r === gpu ? 'WGSL' : 'GLSL'}): ${String(e.message || e).split('\n')[0]}`);
          if (verbose) console.error(e.stack);
          continue;
        }
        if (r === gpu) {
          checkWgslLimits(b, label);
          if (scene.fog) {
            for (const un of b.updateNodes) {
              if (un.object === scene.fog && !un.group?.shared) {
                fail(`${label}: fog reference "${un.property}" is not in renderGroup (static meshes freeze at descent fog during voyage)`);
              }
            }
          }
          const k = threeKey(probe, m);
          const fp = buildFingerprint(b);
          const first = shared.get(k);
          if (!first) shared.set(k, { fp, label });
          else {
            sharedPairs++;
            if (first.fp.code !== fp.code) fail(`${label} shares a build with ${first.label} but builds different code: give its patch a different \`share\` (gpu/patch.js)`);
            else if (first.fp.ids !== fp.ids) fail(`${label} shares a build with ${first.label} but holds its own uniform or texture nodes (${firstDiff(first.fp.ids, fp.ids)}): make them with sharedUniforms or leave \`share\` out (gpu/patch.js)`);
          }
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
  }
  buildsTotal += shared.size;
  if (verbose) console.log(`${place}: ${n} material/object kinds, ${shared.size} builds`);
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
  touchstone: ['../src/three/touchstone.js', 'TouchstoneWorld'],
  erebus: ['../src/three/world.js', 'WorldScene']
};

/*
 * WARM-UP REACHES EVERYTHING. stage.warmWorld builds a world's shaders through warmCompile (gpu/renderer.js), which
 * must build every visible object whatever the camera faces (three's compileAsync frustum-culls), a slice at a
 * time, and put the scene back exactly. Checked with a stand-in renderer that records what each call would build.
 *
 * It must also never run two compiles at once (each keeps up to 16 GPU pipelines compiling: 18 side by side held 40
 * in flight and froze the whole computer while a world loaded), even when two warm-ups are asked for together.
 */
const { warmCompile, releaseLeftoverTarget, shouldForceWebGLSync, isWeakWebGPUAdapter, isWebGPUTier } = await import('../src/three/gpu/renderer.js');
let warmChecked = false;
async function checkWarm(place, scene) {
  const drawn = o => o.isMesh || o.isPoints || o.isLine || o.isSprite;
  const snap = () => { const a = []; scene.traverse(o => a.push(`${o.visible}${o.frustumCulled}${o.parent?.id}`)); return a.join(','); };
  const want = new Set();
  const walk = o => { if (!o.visible) return; if (drawn(o)) want.add(o); o.children.forEach(walk); };
  walk(scene);
  const before = snap();
  const got = new Set();
  let culled = 0;
  let active = 0, maxActive = 0;
  const fake = {
    _initialized: true,
    compileAsync(s) {
      const vis = o => { if (!o.visible) return; if (drawn(o)) { if (o.frustumCulled) culled++; got.add(o); } o.children.forEach(vis); };
      vis(s);
      active++;
      maxActive = Math.max(maxActive, active);
      return new Promise(r => setTimeout(r, 1)).then(() => { active--; });
    }
  };
  // Two warm-ups asked for together (a world and the ship's shell on it, say).
  await Promise.all([warmCompile(fake, scene, camera), warmCompile(fake, scene, camera)]);
  if (maxActive > 1) fail(`${place}: warmCompile ran ${maxActive} compileAsync calls at once (one at a time, or the GPU process floods)`);
  const missing = [...want].filter(o => !got.has(o)).length;
  if (missing) fail(`${place}: warmCompile left ${missing} of ${want.size} objects unbuilt`);
  if (culled) fail(`${place}: warmCompile handed ${culled} objects to compileAsync with frustum culling on (they would be skipped)`);
  if (snap() !== before) fail(`${place}: warmCompile did not put the scene back as it was`);
}

/*
 * NO FRAME WAITS FOR A SHADER (gpu/renderer.js installSmoothDraws). Something new on screen used to build its shaders
 * and create its GPU pipelines inside the frame, blocking, and on WebGPU the GPU process (which on a Mac draws every
 * window) stopped until they compiled: the whole computer froze. Checked on a stand-in renderer: draws to the screen
 * create pipelines asynchronously, a frame's shader builds stop at the budget and the rest wait a frame, and draws
 * into a render target (a shadow map, a sun map: drawn once and kept) are never skipped.
 * Planted faults: the async wrap removed (pipelines created blocking), the budget removed (all five built in one frame).
 */
{
  const { installSmoothDraws, markDisplayTarget } = await import('../src/three/gpu/renderer.js');
  const spin = ms => { const t = performance.now(); while (performance.now() - t < ms) { /* a build */ } };
  const made = [], drawn = [];
  let target = null;
  const fake = {
    userData: {}, _compilationPromises: null, _currentRenderContext: {},
    getRenderTarget() { return target; },
    _nodes: { nodeBuilderCache: new Map(), getForRender() { spin(2.2); return {}; } },
    _pipelines: { get(ro) { return ro.pd; } },
    _objects: { get(object) { return object.ro; } },
    backend: { isWebGPUBackend: true, draw() {}, createRenderPipeline(ro, promises) { made.push(promises); if (promises) promises.push(Promise.resolve()); } },
    _renderObjectDirect(object) {
      if (object.beforeDraw) object.beforeDraw();
      const ro = object.ro;
      if (!ro._nodeBuilderState) ro._nodeBuilderState = this._nodes.getForRender(ro);
      if (ro.pd.pipeline === undefined) { ro.pd.pipeline = {}; this.backend.createRenderPipeline(ro, null); }
      ro.object = object;
      this.backend.draw(ro);
      drawn.push(object);
    }
  };
  const st = installSmoothDraws(fake);
  const obj = () => ({ ro: { _nodeBuilderState: null, initialCacheKey: Math.random(), pd: {} } });
  const frame = (objs) => { st.buildMs = 0; st.inFrame = true; try { for (const o of objs) fake._renderObjectDirect(o); } finally { st.inFrame = false; } };
  const five = [obj(), obj(), obj(), obj(), obj()];
  frame(five);
  if (made.some(p => p === null)) fail('installSmoothDraws: a pipeline for a draw to the screen was created blocking (createRenderPipeline without promises): the GPU process stalls the whole machine');
  if (drawn.length >= five.length) fail(`installSmoothDraws: ${drawn.length} new shaders were built in one frame (over the per-frame budget): a bench or a crowd appearing freezes the frame`);
  if (drawn.length === 0) fail('installSmoothDraws: nothing new was drawn in a frame (the budget skipped everything)');
  for (let i = 0; i < 6 && drawn.length < five.length; i++) { await Promise.resolve(); frame(five.filter(o => !drawn.includes(o))); }
  if (drawn.length !== five.length) fail('installSmoothDraws: objects that waited for a later frame were never drawn');
  // Something already on screen whose material changed (a rebuild) is drawn in the frame, never held back: it would
  // blink out. Planted fault: the shown-before guard removed.
  for (const o of five) { o.ro._nodeBuilderState = null; o.ro.pd = {}; }
  made.length = 0; drawn.length = 0;
  frame(five);
  if (drawn.length !== five.length) fail('installSmoothDraws held back an object that was already on screen (its rebuild would make it blink out)');
  if (made.some(p => p !== null)) fail('installSmoothDraws rebuilt an on-screen object\'s pipeline asynchronously (it would blink out until compiled)');
  made.length = 0; drawn.length = 0; target = { shadowMap: true };
  const kept = [obj(), obj(), obj(), obj()];
  frame(kept);
  if (drawn.length !== kept.length) fail('installSmoothDraws skipped an object drawn into a render target (a shadow or sun map is drawn once and kept: it would stay missing)');
  if (made.some(p => p !== null)) fail('installSmoothDraws made a render-target pipeline asynchronously (the one-off draw would miss it)');
  // Drain any in-flight async pipeline promises from the budget test above so st.inFlight starts at 0.
  await new Promise(r => setTimeout(r, 0));
  // Nested render passes (PostEffects output quad -> scenePass, shown world mesh -> ShadowNode live shadow map):
  // drawingShown from the outer already-shown object must NOT leak into unshown inner objects or shadow casters.
  target = null;
  const passRt = {}; markDisplayTarget(passRt);
  const shadowRt = { texture: { name: 'ShadowMap' } };
  const innerScreen = obj(), innerShadow = obj();
  const outer = five[0];
  for (const [rt, inner, label] of [[passRt, innerScreen, 'scenePass'], [shadowRt, innerShadow, 'ShadowMap']]) {
    made.length = 0; drawn.length = 0;
    outer.beforeDraw = () => { const prev = target; target = rt; fake._renderObjectDirect(inner); target = prev; };
    frame([outer]);
    delete outer.beforeDraw;
    await Promise.resolve();
    if (made.length !== 1 || made.some(p => p === null)) {
      fail(`installSmoothDraws: drawingShown leaked from an already-shown outer object into a nested ${label} draw, building inner pipelines blocking`);
    }
  }

  const stage = fs.readFileSync(path.join(ROOT, 'src/three/stage.js'), 'utf8');
  if (!/installSmoothDraws\(this\.renderer\)/.test(stage)) fail('src/three/stage.js no longer installs installSmoothDraws on the stage renderer: first sight of anything new freezes the frame again');
  if (!/new ClusteredLighting\(/.test(stage)) fail('src/three/stage.js no longer installs ClusteredLighting on the desktop WebGPU tier');
  if (!/this\.post\?\.warm\(/.test(stage)) fail('src/three/stage.js no longer warms PostEffects under the loading plate before starting the animation loop');
  if (/this\.post\.enabled\s*=\s*false/.test(stage)) fail('src/three/stage.js switches TRAA + GTAO off: they are why the WebGPU port exists. Make what is slow cheaper (gpu/post.js) instead');
  if (!/questViewer\?\.scene && r\?\.compileAsync[\s\S]{0,240}warmCompile\(/.test(stage)) fail('src/three/stage.js setQuestScene no longer warms a bench\'s shaders when it opens');
  // One WebGPU device: only the stage's renderer. A viewer that made its own opened a second device beside it.
  const rsrc = fs.readFileSync(path.join(ROOT, 'src/three/gpu/renderer.js'), 'utf8');
  if (!/typeof forceWebGL === 'boolean' \? forceWebGL : hasWebGL2\(\)/.test(rsrc)) fail('gpu/renderer.js createRendererNow: explainer viewers must default to the WebGL 2 backend (a second WebGPU device per viewer)');
  const { blendsInto } = await import('../src/three/gpu/post.js');
  if (blendsInto({ blending: THREE.NormalBlending, transparent: false }) || !blendsInto({ blending: THREE.NormalBlending, transparent: true }) ||
      !blendsInto({ blending: THREE.AdditiveBlending, transparent: false }) || blendsInto({ blending: THREE.NoBlending, transparent: true })) {
    fail('gpu/post.js blendsInto no longer matches three\'s test for a blended pipeline: smoke or glass would overwrite the normal and motion behind it, or a solid would not write them');
  }
  {
    const { Blobs } = await import('../src/three/gpu/blobs.js');
    const m = new Blobs(12, new THREE.MeshStandardMaterial(), false, false, 2000); m.reset(); m.addBall(0.5, 0.5, 0.5, 0.6, 12); m.update();
    if (!(m.geometry.drawRange.count > 0) || m.count !== undefined) fail(`gpu/blobs.js: a surface of ${m.geometry.drawRange.count} corners would be drawn ${m.count} times`);
  }
  const walkSrc = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walkSrc(path.join(d, e.name)) : /\.js$/.test(e.name) ? [path.join(d, e.name)] : []);
  for (const f of walkSrc(path.join(ROOT, 'src'))) {
    if (f.endsWith(path.join('gpu', 'renderer.js'))) continue;
    const code = fs.readFileSync(f, 'utf8');
    // The post pass keeps the normal and motion behind a blended material only for blends that add to what is there.
    if (/\b(MultiplyBlending|SubtractiveBlending|CustomBlending)\b/.test(code)) fail(`${path.relative(ROOT, f)} uses multiply, subtractive or custom blending: the post pass would zero the normal and motion behind it (gpu/post.js blendsInto). Use normal or additive blending`);
    // Its `count` of corners would be read as a number of copies (gpu/blobs.js): 97 million triangles for one charge map.
    if (/\bMarchingCubes\b/.test(code.replace(/\/\*[\s\S]*?\*\//g, '')) && !f.endsWith(path.join('gpu', 'blobs.js'))) fail(`${path.relative(ROOT, f)} uses MarchingCubes: use Blobs (gpu/blobs.js), or the renderer draws a copy for every corner`);
    if (/new\s+WebGPURenderer\s*\(/.test(code)) fail(`${path.relative(ROOT, f)} makes its own WebGPURenderer: use createRendererNow / createRenderer (gpu/renderer.js)`);
  }
}

/*
 * NO TARGET LEFT BOUND AT THE START OF A FRAME. r187's compileAsync, given a compile started with a render target bound
 * (warmCompile binds the post pass's), re-binds it after each later slice. Left bound, every draw went offscreen and the
 * screen froze on its last frame (the voyage stuck on the helm). createRendererNow wraps the animation loop with
 * releaseLeftoverTarget; this checks that function and that the wrap is there.
 */
{
  const calls = [];
  const fakeR = {
    _precompilationState: null, rt: { leaked: true }, mrt: { leaked: true },
    getRenderTarget() { return this.rt; }, getMRT() { return this.mrt; },
    setRenderTarget(t) { calls.push('rt'); this.rt = t; }, setMRT(m) { calls.push('mrt'); this.mrt = m; }
  };
  releaseLeftoverTarget(fakeR);
  if (fakeR.rt !== null || fakeR.mrt !== null) fail('releaseLeftoverTarget did not unbind a leftover render target and MRT');
  fakeR.rt = { slice: true }; fakeR._precompilationState = {};
  releaseLeftoverTarget(fakeR);
  if (fakeR.rt === null) fail('releaseLeftoverTarget unbound the target of a compile slice that is still open');
  const src = fs.readFileSync(path.join(ROOT, 'src/three/gpu/renderer.js'), 'utf8');
  if (!/renderer\.setAnimationLoop = [\s\S]{0,80}releaseLeftoverTarget\(renderer\)/.test(src)) {
    fail('createRendererNow no longer releases a leftover render target at the start of each frame (gpu/renderer.js)');
  }
  const R = fs.readFileSync(path.join(ROOT, 'node_modules/three/src/renderers/common/Renderer.js'), 'utf8');
  if (!/_precompilationState/.test(R)) fail('three no longer has _precompilationState: re-check releaseLeftoverTarget (gpu/renderer.js)');
  // Regression check: releaseLeftoverTarget must restore defaultContextNode and NEVER null renderer.contextNode
  // (r187 RenderObject.getDynamicCacheKey reads renderer.contextNode.id unconditionally).
  const defCtx = { id: 1, version: 0 };
  const fakeRenderer = {
    _precompilationState: null,
    _rt: {}, _mrt: {},
    contextNode: { id: 2, version: 0 },
    userData: { defaultContextNode: defCtx },
    getRenderTarget() { return this._rt; },
    setRenderTarget(v) { this._rt = v; },
    getMRT() { return this._mrt; },
    setMRT(v) { this._mrt = v; }
  };
  releaseLeftoverTarget(fakeRenderer);
  if (fakeRenderer.contextNode !== defCtx || !fakeRenderer.contextNode?.id) {
    fail('releaseLeftoverTarget nulled or failed to restore renderer.contextNode (causes RenderObject.getDynamicCacheKey crash)');
  }
}

/*
 * WEBGPU VS WEBGL 2 TIER ROUTING (gpu/renderer.js). Chromebooks, <= 4 GB laptops,
 * touch devices, software fallbacks and weak/legacy iGPUs stay on WebGL 2; capable
 * desktops/laptops take native WebGPU.
 */
{
  const goodLimits = {
    maxVertexBuffers: 8,
    maxStorageBuffersPerShaderStage: 8,
    maxComputeWorkgroupStorageSize: 16384,
    maxTextureDimension2D: 8192
  };
  if (shouldForceWebGLSync({ gpu: {}, touchPrimary: false, userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', deviceMemory: 8 })) {
    fail('shouldForceWebGLSync forced WebGL 2 on a capable desktop Mac');
  }
  if (!shouldForceWebGLSync({ gpu: {}, touchPrimary: false, userAgent: 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36', deviceMemory: 8 })) {
    fail('shouldForceWebGLSync did not route a Chromebook (CrOS) to the WebGL 2 tier');
  }
  if (!shouldForceWebGLSync({ gpu: {}, touchPrimary: false, userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', deviceMemory: 4 })) {
    fail('shouldForceWebGLSync did not route a 4 GB laptop to the WebGL 2 tier');
  }
  if (!shouldForceWebGLSync({ gpu: {}, touchPrimary: true, userAgent: 'Mozilla/5.0 (iPhone)', deviceMemory: 8 })) {
    fail('shouldForceWebGLSync did not route a touch-primary device to the WebGL 2 tier');
  }
  if (!shouldForceWebGLSync({ gpu: null, touchPrimary: false, userAgent: 'Mozilla/5.0 (Windows NT 10.0)', deviceMemory: 16 })) {
    fail('shouldForceWebGLSync did not route a browser without navigator.gpu to WebGL 2');
  }
  if (isWeakWebGPUAdapter({ isFallbackAdapter: false, info: { vendor: 'apple', architecture: 'metal-3', description: 'Apple M3' }, limits: goodLimits })) {
    fail('isWeakWebGPUAdapter rejected Apple M3');
  }
  if (isWeakWebGPUAdapter({ isFallbackAdapter: false, info: { vendor: 'intel', description: 'Intel(R) Iris(R) Xe Graphics' }, limits: goodLimits })) {
    fail('isWeakWebGPUAdapter rejected Intel Iris Xe');
  }
  if (isWeakWebGPUAdapter({ isFallbackAdapter: false, info: { vendor: 'nvidia', description: 'NVIDIA GeForce RTX 4060' }, limits: goodLimits })) {
    fail('isWeakWebGPUAdapter rejected NVIDIA RTX');
  }
  if (!isWeakWebGPUAdapter({ isFallbackAdapter: true, info: { vendor: 'google', description: 'SwiftShader' }, limits: goodLimits })) {
    fail('isWeakWebGPUAdapter did not reject a fallback/software adapter');
  }
  if (!isWeakWebGPUAdapter({ isFallbackAdapter: false, info: { vendor: 'intel', description: 'Intel(R) UHD Graphics 620' }, limits: goodLimits })) {
    fail('isWeakWebGPUAdapter did not reject Intel UHD Graphics 620');
  }
  if (!isWeakWebGPUAdapter({ isFallbackAdapter: false, info: { vendor: 'arm', description: 'Mali-G57' }, limits: goodLimits })) {
    fail('isWeakWebGPUAdapter did not reject Mali-G57');
  }
  if (!isWeakWebGPUAdapter({ isFallbackAdapter: false, info: { vendor: 'amd', description: 'Radeon' }, limits: { ...goodLimits, maxVertexBuffers: 4 } })) {
    fail('isWeakWebGPUAdapter did not reject an adapter with maxVertexBuffers < 8');
  }
  if (!isWebGPUTier({ backend: { isWebGPUBackend: true } }) || isWebGPUTier({ backend: { isWebGPUBackend: false } })) {
    fail('isWebGPUTier did not reflect backendOf(renderer)');
  }
}

/*
 * The post effects (gpu/post.js) draw the scene into one pass with three targets: colour, normal, motion. Every
 * material must build for that pass on both backends and write all three (a fragment shader that writes fewer
 * targets than the pass has is a WebGPU validation error: the object would not draw), and the last full-screen draw
 * must copy the finished picture without tone mapping it a second time.
 */
const { PostEffects, enterScenePass, JITTER_SETTLE_FRAMES } = await import('../src/three/gpu/post.js');
// Regression check: keepHistoryHonest must follow drawn-frame cadence (not renderer.info.frame, which skips on 120 Hz
// skipRefresh and increments inside compileAsync), must reset on real cuts, must disable AO on a buffer resize, and
// must settle TRAA jitter to zero once the camera is stationary so edges do not flicker while standing still.
{
  let w = 1280, h = 720, resets = 0;
  const fakeR = {
    info: { frame: 1 }, userData: {},
    getDrawingBufferSize(out) { out.set(w, h); return out; }
  };
  const post = new PostEffects(fakeR);
  const c = {
    camera: new THREE.PerspectiveCamera(),
    aoOn: { value: 0 },
    aa: { _historyRenderTarget: { setSize() { resets++; } } },
    lastFrame: -10, lastW: 0, lastH: 0, stillFrames: 0,
    lastPos: new THREE.Vector3(), lastQuat: new THREE.Quaternion()
  };
  c.camera.updateMatrixWorld(true);
  // The occlusion comes up over a moment after a plain picture: this clock is well past it from the second frame on.
  const clock = performance.now; let ms = 1e6; performance.now = () => ms;
  post.keepHistoryHonest(c, 1); // first frame: cut
  if (c.aoOn.value !== 0 || resets !== 1 || c.stillFrames !== 0) fail('keepHistoryHonest did not treat first frame as a cut');
  ms += 400; post.keepHistoryHonest(c, 2); const risen = c.aoOn.value; if (!(risen > 0 && risen < 0.5)) fail(`on landing the occlusion must come up over a moment (after 0.4 s it is ${risen})`);
  c.lastFrame = 1; c.stillFrames = 0; ms += 1e5;
  fakeR.info.frame = 3; // 120 Hz skipRefresh jumped info.frame by 2, but drawFrame advanced by 1
  c.camera.position.set(0.1, 0, 0); c.camera.updateMatrixWorld(true);
  post.keepHistoryHonest(c, 2);
  if (c.aoOn.value !== 1 || resets !== 1 || c.stillFrames !== 0) fail('keepHistoryHonest falsely cut TRAA/GTAO when renderer.info.frame jumped (120 Hz skipRefresh)');
  w = 1024; h = 576; // paceResolution / resize
  post.keepHistoryHonest(c, 3);
  if (c.aoOn.value !== 0 || resets !== 1 || c.stillFrames !== 0) fail('keepHistoryHonest did not disable AO on buffer resize');
  post.keepHistoryHonest(c, 4);
  if (c.aoOn.value !== 1 || c.stillFrames !== 1) fail('keepHistoryHonest did not re-enable AO and advance stillFrames after resize');
  for (let f = 5; f < 5 + JITTER_SETTLE_FRAMES; f++) post.keepHistoryHonest(c, f);
  if (c.stillFrames !== JITTER_SETTLE_FRAMES) fail('keepHistoryHonest did not settle stillFrames while standing still');
  c.camera.position.set(0.2, 0, 0); c.camera.updateMatrixWorld(true);
  post.keepHistoryHonest(c, 5 + JITTER_SETTLE_FRAMES);
  if (c.stillFrames !== 0) fail('keepHistoryHonest did not reset stillFrames when camera moved');
  post.keepHistoryHonest(c, 7 + JITTER_SETTLE_FRAMES); // skipped drawFrame (voyage plain draw)
  if (c.aoOn.value !== 0 || resets !== 2 || c.stillFrames !== 0) fail('keepHistoryHonest did not cut after a plain-draw interruption');
  performance.now = clock;
  // Verify the real chain's setViewOffset jitters within +-0.25 px when moving and stops jittering once settled.
  const chain = post.chainFor(new THREE.Scene());
  if (chain) {
    chain.aa._velocityNode = { setProjectionMatrix() {} };
    chain.stillFrames = 0;
    chain.aa._jitterIndex = 1;
    chain.aa.setViewOffset(1280, 720);
    if (!chain.camera.view || Math.abs(chain.camera.view.offsetX) > 0.251 || Math.abs(chain.camera.view.offsetY) > 0.251) {
      fail('PostEffects TRAA setViewOffset exceeded +-0.25 px jitter while moving');
    }
    chain.aa.clearViewOffset();
    chain.stillFrames = JITTER_SETTLE_FRAMES;
    chain.aa.setViewOffset(1280, 720);
    if (chain.camera.view !== null && chain.camera.view.enabled) {
      fail('PostEffects TRAA setViewOffset kept jittering after camera settled (causes standing-still edge flicker)');
    }
    chain.aa.clearViewOffset();
    // A camera that looks off centre (the chamber, beside its card) keeps its shift: moving, settled, and after the frame.
    const off = new THREE.PerspectiveCamera(34, 1280 / 720, 0.1, 200); off.setViewOffset(1280, 720, -210, 60, 1280, 720); off.updateMatrixWorld();
    const wide = () => Math.max(...chain.camera.projectionMatrix.elements.map((v, i) => Math.abs(v - off.projectionMatrix.elements[i])));
    const draw = chain.pipeline.render; const seen = [];
    chain.pipeline.render = () => { chain.aa.setViewOffset(2560, 1440); seen.push(wide()); chain.aa.clearViewOffset(); seen.push(wide()); };
    post.enabled = true; for (let k = 1; k < JITTER_SETTLE_FRAMES + 4; k++) post.render(chain.scene, off, k); chain.pipeline.render = draw;
    if (seen.some(d => d > 0.001)) fail(`gpu/post.js drops or bends a camera's own view offset (off by ${Math.max(...seen).toFixed(3)}): the chamber's 3D molecule would stand apart from its letters and touch places`);
    post.dispose();
  }
}
let postBuilt = 0;
/** How many colour targets a WGSL fragment shader writes: the @location fields of the struct its main returns. */
function wgslOutputs(code) {
  const ret = /fn main\s*\((?:[^()]|\([^()]*\))*\)\s*->\s*(\w+)/.exec(code)?.[1];
  const body = ret && new RegExp(`struct ${ret} \\{([^}]*)\\}`).exec(code)?.[1];
  return body ? (body.match(/@location\(/g) || []).length : 1;
}
const postChecked = new Set();
function checkPost(place, scene, camera) {
  for (const r of [gpu, gl]) {
    if (!r) continue;
    const api = r === gpu ? 'WGSL' : 'GLSL';
    const post = new PostEffects(r);
    post.enabled = true;
    const chain = post.chainFor(scene, camera);
    if (!chain) { fail(`${place}: post effects could not be made (${api})`); continue; }
    // Bound as a draw of the pass binds it (target, MRT, the occlusion context): gpu/post.js enterScenePass.
    // One draw of the scene a frame: the normal and motion targets follow each material's blending, and a material
    // that blends writes zero to them (keeps what is behind). Planted faults: a second draw of the scene put back
    // (an own updateBefore on the pass), or the targets overwritten by blended things (NoBlending).
    if (Object.prototype.hasOwnProperty.call(chain.scenePass, 'updateBefore')) fail(`${place}: the post scene pass draws the scene more than once a frame (gpu/post.js)`);
    for (const ch of ['normal', 'velocity']) {
      if (chain.scenePass.getMRT().getBlendMode(ch).blending !== THREE.MaterialBlending) fail(`${place}: post pass target "${ch}" does not follow the material's blending, so smoke and glass overwrite the surface behind them (gpu/post.js)`);
    }
    const seen = new Set();
    {
      const leave = enterScenePass(r, chain.scenePass, null);
      if (!r.contextNode?.value?.getAO) fail(`${place}: the post pass does not give its materials the occlusion context (getAO, gpu/post.js)`);
      try {
        scene.traverse(o => {
          if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material) return;
          for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
            if (!m || seen.has(m.uuid + kindOf(o))) continue;
            seen.add(m.uuid + kindOf(o));
            const probe = Array.isArray(o.material) ? Object.assign(Object.create(Object.getPrototypeOf(o)), o, { material: m }) : o;
            const label = `${place} (post pass, ${api}): ${m.type} "${m.name || ''}" on ${o.name || o.type}`;
            let b;
            try { b = buildOne(r, probe, scene, camera, label, { withLights: r === gpu, env: r === gpu ? dummyEnv : null }); } catch (e) { fail(`${label}: ${String(e.message || e).split('\n')[0]}`); continue; }
            postBuilt++;
            const nBuf = vertexBuffers(b, probe);
            if (nBuf > MAX_VERTEX_BUFFERS) fail(`${label} binds ${nBuf} vertex buffers (WebGPU allows ${MAX_VERTEX_BUFFERS}): the object is never drawn with the effects on. Interleave per-instance data (instanceColumns, gpu/patch.js)`);
            if (r === gpu) checkWgslLimits(b, label);
            const writesAll = r === gpu ? wgslOutputs(b.fragmentShader) >= 3 : /location\s*=\s*2\s*\)\s*out/.test(b.fragmentShader);
            if (!writesAll && verbose) console.log(label, b.fragmentShader);
            if (!writesAll) fail(`${label} writes fewer than the pass's three targets (colour, normal, motion): see the MRT step in gpu/renderer.js setupOutput`);
            if (r === gl && glslang) {
              const base = path.join(tmp, `p${postBuilt}`);
              fs.writeFileSync(base + '.vert', b.vertexShader);
              fs.writeFileSync(base + '.frag', b.fragmentShader);
              try { execFileSync('glslangValidator', [base + '.vert', base + '.frag'], { stdio: 'pipe' }); compiled++; } catch (e) {
                const out = (e.stdout?.toString() || '') + (e.stderr?.toString() || '');
                fail(`${label} (GLSL compile): ${out.split('\n').filter(l => /ERROR/.test(l)).slice(0, 3).join(' | ')} [${base}]`);
              }
            }
          }
        });
      } finally {
        leave();
      }
    }
    // A blended material writes zero (alpha zero) to normal and motion; a solid one writes the real values. Two
    // otherwise equal materials: the blended one's shader must not compute the packed normal (n * 0.5 + 0.5).
    // Planted fault: unlessBlended returning v for both.
    if (r === gpu) {
      const leave3 = enterScenePass(r, chain.scenePass, null);
      try {
        const geo = new THREE.PlaneGeometry(1, 1);
        const solid = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x808080 }));
        const glass = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x808080, transparent: true, opacity: 0.5 }));
        const packs = code => (code.match(/\*\s*(vec3<f32>\(\s*)?0\.5\s*\)?\s*\)?\s*\+\s*(vec3<f32>\(\s*)?0\.5/g) || []).length;
        const a = buildOne(r, solid, scene, camera, 'solid probe').fragmentShader;
        const b = buildOne(r, glass, scene, camera, 'blended probe').fragmentShader;
        if (a === b || packs(b) >= packs(a)) fail(`${place}: a blended material writes the same normal and motion as a solid one in the post pass, so it overwrites the surface behind it (gpu/post.js unlessBlended)`);
      } catch (e) { fail(`${place}: blended/solid probe could not build (${String(e.message || e).split('\n')[0]})`); } finally { leave3(); }
    }
    // The occlusion reaches a lit material's ambient light: its pass build samples one texture more than the same
    // build without the pass's context (the GTAO result). Planted fault: `scenePass.contextNode` left null.
    if (r === gpu) {
      let lit = null;
      scene.traverse(o => { if (!lit && o.isMesh && !o.isInstancedMesh && o.material?.isMeshStandardMaterial && !o.material.transparent) lit = o; });
      if (lit) {
        const count = code => (code.match(/textureSample/g) || []).length;
        const leave2 = enterScenePass(r, chain.scenePass, null);
        let withAo, without;
        try {
          withAo = count(buildOne(r, lit, scene, camera, 'ao probe').fragmentShader);
          const ctx = r.contextNode;
          r.contextNode = W.context ? W.context() : TSL.context();
          try { without = count(buildOne(r, lit, scene, camera, 'ao probe (no context)').fragmentShader); } finally { r.contextNode = ctx; }
        } finally { leave2(); }
        if (!(withAo > without)) fail(`${place}: a lit material in the post pass does not read the occlusion (${withAo} samples with the pass's context, ${without} without): gpu/post.js builtinAOContext`);
      }
    }
    if (r === gpu) {
      try {
        chain.pipeline._update();
        const b = buildOne(r, chain.pipeline._quadMesh, scene, camera, 'post output');
        if (/0\.0031308|12\.92|toneMapping|ACES/i.test(b.fragmentShader)) /* sRGB encode's constants (functions are renamed fnN) */ fail(`${place}: the post effects' last draw tone maps or encodes the picture again (rawOutput on its quad, gpu/post.js)`);
        if (!/textureSample/.test(b.fragmentShader)) fail(`${place}: the post effects' last draw does not read the anti-aliased picture`);
      } catch (e) { fail(`${place}: post output could not build (${String(e.message || e).split('\n')[0]})`); }
    }
    post.forget(scene);
    r.userData.postPass = undefined;
  }
}

/**
 * In a world with a probe grid (`bake/probes.js`), every lit stock material except the ground's reads it: its bake
 * patch has an `indirect` hook (benches and crew included: they sit in the same light as the scenery round them).
 */
function checkProbePatch(name, scene) {
  if (!PROBE_WORLDS.includes(name)) return;
  const groundMats = new Set();
  scene.traverse(o => { if (o.isMesh && o.userData.phys === 'ground') for (const m of [].concat(o.material)) groundMats.add(m); });
  const missing = new Set();
  scene.traverse(o => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      if (!m || m.isNodeMaterial || m.userData.noBake || groundMats.has(m)) continue;
      if (!(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) continue;
      if (!(patchHooks(m).bake || []).includes('indirect')) missing.add(m.name || o.name || m.type);
    }
  });
  if (missing.size) fail(`${name}: ${missing.size} lit materials do not read the probe grid (bake/runtime.js): ${[...missing].slice(0, 5).join(', ')}`);
}

const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 1000);
// Headless worlds constructed with `renderer = null` skip PMREM environment creation; give them a stand-in PMREM
// texture so every lit shader compiles with its environment binding, matching the browser's texture budget.
const dummyEnv = new THREE.DataTexture(new Uint8Array(4), 1, 1);
dummyEnv.mapping = THREE.CubeUVReflectionMapping;
dummyEnv.isPMREMTexture = true;
dummyEnv.mipmaps = [{ width: 256, height: 256 }];
let total = 0;
let computeBuilt = 0;
const want = name => !pick.length || pick.includes(name);
const gpuStub = { backend: { isWebGPUBackend: true }, _initialized: false };

/** Verify clustered lighting limits + zero-rebuild lamp toggling for a world. */
function checkClusteredLights(name, world) {
  const sources = world.lampPool?.sources || [];
  if (sources.length > CLUSTERED_LIMITS.maxLights) {
    fail(`${name}: ${sources.length} lamps exceed CLUSTERED_LIMITS.maxLights (${CLUSTERED_LIMITS.maxLights})`);
  }
  // Densest-spot overlap check
  let maxOverlap = 0;
  for (const a of sources) {
    let c = 0;
    for (const b of sources) if (a.position.distanceTo(b.position) <= b.distance) c++;
    if (c > maxOverlap) maxOverlap = c;
  }
  // A region built as the player nears it hangs its own lamps in the pool's spare places.
  for (const s of world.country?.regions.values() || []) {
    if (!s.region.built) continue;
    world.country.settle(s.region.x, s.region.z);
    for (const a of sources) maxOverlap = Math.max(maxOverlap, sources.filter(b => a.position.distanceTo(b.position) <= b.distance).length);
    if (s.shop.lamps.length > world.country.slots.length) fail(`${name}: ${s.region.name} has ${s.shop.lamps.length} lamps for ${world.country.slots.length} places`);
  }
  if (maxOverlap > CLUSTERED_LIMITS.maxLightsPerCluster) {
    fail(`${name}: ${maxOverlap} overlapping lamps at densest spot exceed maxLightsPerCluster (${CLUSTERED_LIMITS.maxLightsPerCluster})`);
  }
  // WebGL 2 fallback stays pooled
  const glPool = new LampPool(new THREE.Scene(), 3, { renderer: gl || { backend: { isWebGPUBackend: false } } });
  if (glPool.clustered || glPool.lights.length !== 3) fail(`${name}: WebGL 2 fallback LampPool did not stay pooled`);

  // Desktop WebGPU tier gives every lamp a real unshadowed PointLight and toggling rebuilds nothing
  const probeScene = new THREE.Scene();
  probeScene.add(new THREE.HemisphereLight(), new THREE.DirectionalLight());
  const cPool = new LampPool(probeScene, 3, { renderer: gpuStub });
  if (!cPool.clustered) { fail(`${name}: desktop WebGPU LampPool did not enable clustered mode`); return; }
  const added = sources.map(s => cPool.add({ position: s.position, color: s.color, intensity: s.intensity, distance: s.distance, decay: s.decay, on: s.on }));
  for (const l of cPool.lights) {
    if (l.castShadow) fail(`${name}: clustered lamp "${l.name}" casts shadows (shadow-pace rule)`);
    if (!(l.distance > 0)) fail(`${name}: clustered lamp "${l.name}" has distance <= 0 (unbounded in ClusteredLightsNode)`);
  }
  const collectVisibleLights = () => {
    const out = [];
    probeScene.traverse(o => { if (o.isLight && o.visible) out.push(o); });
    return out;
  };
  const lnode = gpu.lighting.getNode(probeScene, camera);
  lnode.setLights(collectVisibleLights());
  const keyBefore = lnode.customCacheKey();
  // Toggle half the lamps off and check cache key is unchanged (zero shader rebuilds)
  for (let i = 0; i < added.length; i += 2) added[i].on = !added[i].on;
  cPool.update(new THREE.Vector3());
  lnode.setLights(collectVisibleLights());
  const keyAfterToggle = lnode.customCacheKey();
  if (keyAfterToggle !== keyBefore) {
    fail(`${name}: toggling clustered lamps changed LightsNode.customCacheKey (${keyBefore} -> ${keyAfterToggle}), which recompiles every material`);
  }
  // Toggle back and verify again
  for (let i = 0; i < added.length; i += 2) added[i].on = !added[i].on;
  cPool.update(new THREE.Vector3());
  lnode.setLights(collectVisibleLights());
  if (lnode.customCacheKey() !== keyBefore) {
    fail(`${name}: restoring clustered lamps changed LightsNode.customCacheKey`);
  }
}

/** Compile every GPU compute particle shader & MRT render material for the 7 particle worlds. */
const PARTICLE_WORLDS = {
  erebus: async () => (await import('../src/three/erebus/effects.js')).createEffects({ heightAt: () => 0, t4: true, renderer: gpuStub }),
  lanternfall: async () => (await import('../src/three/lanternfall/effects.js')).createLanternfallEffects({ heightAt: () => 0, t4: true, renderer: gpuStub }),
  tallow: async () => (await import('../src/three/tallow/effects.js')).createTallowEffects({ heightAt: () => 0, t4: true, plumes: [{ x: 0, y: 12, z: 0, rate: 1, size: 1 }], renderer: gpuStub }),
  ligar: async () => (await import('../src/three/ligar/effects.js')).createLigarEffects({ heightAt: () => 0, t4: true, vents: [{ x: 0, y: 12, z: 0, rate: 1, size: 1 }], hearth: new THREE.Vector3(0, 1, 0), forge: { x: 0, y: 6, z: 0 }, renderer: gpuStub }),
  bellows: async () => (await import('../src/three/bellows/effects.js')).createBellowsEffects({ heightAt: () => 0, t4: true, vents: [[0, 10, 0]], renderer: gpuStub }),
  ember: async () => (await import('../src/three/ember/effects.js')).createEmberEffects({ heightAt: () => 0, t4: true, vents: [{ x: 0, y: 5, z: 0, size: 1, rate: 1, tint: 0.4 }], geyser: { x: 8, y: 0, z: 0 }, spring: { x: -8, y: 0, z: 0, radius: 4 }, renderer: gpuStub }),
  mirrowen: async () => (await import('../src/three/mirrowen/effects.js')).createMirrowenEffects({ heightAt: () => 0, t4: true, vents: [{ x: 0, y: 8, z: 0, size: 1, rate: 1 }], mist: [{ x: 4, y: 0, z: 4, r: 5 }], renderer: gpuStub }),
  quicklight: async () => (await import('../src/three/quicklight/effects.js')).createQuicklightEffects({ heightAt: () => 0, t4: true, vents: [{ x: 0, y: 1, z: 0, size: 1, rate: 1 }], flames: [{ x: 0, y: 12, z: 0, size: 5, rise: 12 }], renderer: gpuStub })
};

async function checkComputeEffects(name) {
  if (!PARTICLE_WORLDS[name]) return;
  const fx = await PARTICLE_WORLDS[name]();
  const scene = new THREE.Scene();
  scene.add(fx.group);
  fx.update(1 / 60, 15.0, new THREE.Vector3(0, 1.7, 0));
  fx.setViewportHeight?.(720);
  let foundCompute = 0;
  const post = new PostEffects(gpu);
  post.enabled = true;
  const chain = post.chainFor(scene, camera);
  const leave = enterScenePass(gpu, chain.scenePass, null);
  try {
    scene.traverse(o => {
      const cNodes = o.userData?.computeNodes;
      if (!cNodes?.length) return;
      for (const cn of cNodes) {
        const cb = gpu.backend.createNodeBuilder(null, gpu);
        cb.compute = cn;
        cb.build();
        if (!cb.computeShader || !/@compute/.test(cb.computeShader)) {
          fail(`${name}: compute node "${cn.name}" produced no @compute WGSL`);
        } else {
          const { uniforms, storage } = wgslBindingCounts(cb.computeShader);
          if (uniforms > MAX_UNIFORM_BUFFERS) fail(`${name}: compute "${cn.name}" binds ${uniforms} uniform buffers (limit ${MAX_UNIFORM_BUFFERS})`);
          if (storage > MAX_STORAGE_BUFFERS) fail(`${name}: compute "${cn.name}" binds ${storage} storage buffers (limit ${MAX_STORAGE_BUFFERS})`);
          checkWgslSyntax(cb.computeShader, `${name}: compute "${cn.name}"`, 'compute');
        }
        computeBuilt++;
        foundCompute++;
      }
      const label = `${name} (compute particle, WGSL): ${o.name}`;
      const rb = buildOne(gpu, o, scene, camera, label);
      const nBuf = vertexBuffers(rb, o);
      if (nBuf > MAX_VERTEX_BUFFERS) fail(`${label} binds ${nBuf} vertex buffers (limit ${MAX_VERTEX_BUFFERS})`);
      checkWgslLimits(rb, label);
      if (wgslOutputs(rb.fragmentShader) < 3) fail(`${label} writes fewer than 3 MRT outputs`);
    });
  } finally {
    leave();
    post.forget(scene);
    gpu.userData.postPass = undefined;
  }
  if (foundCompute === 0) fail(`${name}: desktop WebGPU effects created no compute shaders`);
  fx.dispose?.();
}

// 300-frame CPU reference simulations of all 4 GPU compute particle kernels (bounds, drift, wake parting, bounce/settle)
{
  // 1. Air field: stays in box around moving camera, drifts downwind, parts around player
  const n = 64;
  const air = { pos: new Float32Array(n * 4), vel: new Float32Array(n * 4), count: n };
  for (let i = 0; i < n; i++) {
    air.pos[i * 4] = (i % 8 - 3.5) * 4;
    air.pos[i * 4 + 1] = (i / n) * 10;
    air.pos[i * 4 + 2] = (Math.floor(i / 8) - 3.5) * 4;
    air.pos[i * 4 + 3] = i * 1.3;
    air.vel[i * 4 + 3] = 1.0;
  }
  // Place particle 0 right beside the player to verify outward wake impulse
  air.pos[0] = 0.5; air.pos[1] = 1.2; air.pos[2] = 0.0; air.vel[0] = 0; air.vel[1] = 0; air.vel[2] = 0;
  stepAirFieldCPU(air, { dt: 1 / 60, time: 0.1, camX: 0, camY: 1.7, camZ: 0, groundY: 0, boxX: 40, boxY: 12, boxZ: 40, windX: 0, windZ: 0, windSpeed: 0, swirl: 0, fallSpeed: 0 });
  if (!(air.vel[0] > 0.01)) fail('compute-particles air field: player wake did not push nearby particle outward');
  for (let f = 0; f < 300; f++) {
    const camX = f * 0.05, camZ = f * 0.02;
    stepAirFieldCPU(air, { dt: 1 / 60, time: f / 60, camX, camY: 1.7, camZ, groundY: 0, boxX: 40, boxY: 12, boxZ: 40, windX: 0.8, windZ: 0.6, windSpeed: 1.6, swirl: 0.25, fallSpeed: 0.15 });
    for (let i = 0; i < n; i++) {
      const px = air.pos[i * 4], py = air.pos[i * 4 + 1], pz = air.pos[i * 4 + 2];
      if (!Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(pz)) { fail('compute-particles air field produced NaN/Inf'); break; }
      if (Math.abs(px - camX) > 20.01 || Math.abs(pz - camZ) > 20.01 || py < -0.01 || py > 12.01) { fail('compute-particles air field escaped wrap box'); break; }
    }
  }

  // 2. Plumes: rise, drift downwind, stay finite and recycle age in [0, 1)
  const pl = { pos: new Float32Array(n * 4), vel: new Float32Array(n * 4), origin: new Float32Array(n * 4), meta: new Float32Array(n * 4), count: n };
  for (let i = 0; i < n; i++) {
    pl.pos[i * 4 + 1] = 10;
    pl.pos[i * 4 + 3] = i / n;
    pl.vel[i * 4 + 3] = (i + 0.5) / n;
    pl.origin[i * 4 + 1] = 10; pl.origin[i * 4 + 3] = 8;
    pl.meta[i * 4] = 5; pl.meta[i * 4 + 1] = 2.5; pl.meta[i * 4 + 2] = 1.2; pl.meta[i * 4 + 3] = 0.3;
  }
  for (let f = 0; f < 300; f++) {
    stepPlumesCPU(pl, { dt: 1 / 60, time: f / 60, windX: 1, windZ: 0, windSpeed: 3.0, turb: 0.6 });
  }
  for (let i = 0; i < n; i++) {
    const px = pl.pos[i * 4], py = pl.pos[i * 4 + 1], age = pl.pos[i * 4 + 3];
    if (!Number.isFinite(px) || !Number.isFinite(py) || age < 0 || age >= 1.001) { fail('compute-particles plumes produced invalid state'); break; }
    if (py < 8 || py > 80) { fail(`compute-particles plumes height out of envelope (${py.toFixed(1)})`); break; }
  }

  // 3. Vortex: stays within [gy, gy + height] and finite radius
  const vx = { pos: new Float32Array(n * 4), seed: new Float32Array(n * 4), count: n };
  for (let i = 0; i < n; i++) { vx.pos[i * 4 + 3] = i / n; vx.seed[i * 4 + 1] = i / n; vx.seed[i * 4 + 2] = 0.5; vx.seed[i * 4 + 3] = 0.12; }
  for (let f = 0; f < 300; f++) {
    stepVortexCPU(vx, { dt: 1 / 60, time: f / 60, cx: 50, gy: 2, cz: -30, height: 30, spin: 1.5, windX: 0.8, windZ: 0.6 });
  }
  for (let i = 0; i < n; i++) {
    const py = vx.pos[i * 4 + 1];
    if (!Number.isFinite(py) || py < 1.99 || py > 32.01) { fail(`compute-particles vortex height out of bounds (${py})`); break; }
  }

  // 4. Ballistic spray: bounces off floorY, never falls below floorY while active, hides when inactive
  const ba = { pos: new Float32Array(n * 4), vel: new Float32Array(n * 4), seed: new Float32Array(n * 4), count: n };
  for (let i = 0; i < n; i++) {
    ba.pos[i * 4 + 1] = 0.05; ba.pos[i * 4 + 3] = i / n;
    ba.vel[i * 4 + 1] = 10; ba.vel[i * 4 + 3] = 1.6;
    ba.seed[i * 4] = i / n; ba.seed[i * 4 + 1] = (i % 7) / 7; ba.seed[i * 4 + 2] = (i % 5) / 5;
  }
  for (let f = 0; f < 300; f++) {
    stepBallisticCPU(ba, { dt: 1 / 60, time: f / 60, originX: 0, originY: 0, originZ: 0, floorY: 0, windX: 0.9, windZ: -0.4, gravity: -9.8, active: 1.0 });
    for (let i = 0; i < n; i++) {
      const py = ba.pos[i * 4 + 1];
      if (!Number.isFinite(py) || py < -0.001 || py > 40) { fail(`compute-particles ballistic height out of bounds (${py})`); break; }
    }
  }
}

for (const [name, [file, cls]] of Object.entries(WORLDS)) {
  if (!want(name)) continue;
  try {
    const mod = await import(file);
    const world = new mod[cls](null, { drawn: true }); // Ligar sorts itself for drawing only when asked (`ligar/economy.js`)
    consolidateStatic(world.scene);
    // As the stage lights it (stage.warmWorld): baked ground, static sun map read by every lit material.
    installBake(world, gpu, name, { check: true });
    checkProbePatch(name, world.scene);
    checkClusteredLights(name, world);
    await checkComputeEffects(name);
    total += checkScene(name, world.scene, camera);
    if (!warmChecked) { warmChecked = true; await checkWarm(name, world.scene); }
    // Every world: a pipeline that builds for the screen can still be rejected in the pass (vertex buffers).
    postChecked.add(name); checkPost(name, world.scene, camera);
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
    checkPost('ship', scene, camera);
  } catch (e) {
    fail(`ship: could not build (${String(e.message || e).split('\n')[0]})`);
    if (verbose) console.error(e.stack);
  }
}

if (want('shadow')) {
  // One shader whether a thing takes the live shadow or not (gpu/renderer.js installOneShadow), and none of it on WebGL 2, whose shaders have 16 texture slots.
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(), m = new THREE.MeshStandardMaterial(), g = new THREE.BoxGeometry(); sun.castShadow = true; scene.add(sun, sun.target);
  const make = takes => { const o = new THREE.Mesh(g, m); o.receiveShadow = takes; scene.add(o); return o; }, yes = make(true), no = make(false);
  for (const gl of [false, true]) {
    const r = makeRenderer(gl); buildOne(r, yes, scene, camera, 'shadow', { withLights: true }); // the first build of all writes its functions in another order
    const a = buildOne(r, yes, scene, camera, 'shadow', { withLights: true }), b = buildOne(r, no, scene, camera, 'shadow', { withLights: true });
    const reads = /textureSampleCompare|sampler2DShadow/, same = a.fragmentShader === b.fragmentShader && a.vertexShader === b.vertexShader;
    if (!reads.test(a.fragmentShader)) fail('shadow: a thing that takes the shadow does not read its map, so this check sees nothing');
    if (same === gl) fail(gl ? 'shadow: on WebGL 2 a thing that takes no shadow holds the map too' : 'shadow: a thing that takes the live shadow and one that does not are two shaders again (installOneShadow)');
    if (no.receiveShadow) fail('shadow: building a shader left receiveShadow changed');
  }
  // The shadow map is drawn in the plain context, whoever asks for it: in the asker's, a mirror and the pass threw away each other's shaders every frame.
  // (three asks for the kind of shadow first: by then the context has to be the plain one, and it has to be put back whatever happens.)
  installCalmShadow(); const seen = [], plain = {}, pass = {}, r = { contextNode: pass, userData: { defaultContextNode: plain }, get shadowMap() { seen.push(this.contextNode); throw new Error('seen'); } };
  try { W.ShadowNode.prototype.updateShadow.call({ shadow: {} }, { renderer: r }); } catch (e) { /* as meant */ }
  if (seen[0] !== plain || r.contextNode !== pass) fail('shadow: the live shadow map is drawn in the context of whichever picture asks for it (installCalmShadow)');
  if (!/^  installCalmShadow\(\);$/m.test(fs.readFileSync(path.join(ROOT, 'src/three/gpu/renderer.js'), 'utf8'))) fail('shadow: installSmoothDraws no longer installs installCalmShadow');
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

if (want('lanternfall')) {
  // The aurora is drawn into a picture of its own, so no scene holds its material.
  try {
    const { AuroraMap } = await import('../src/three/lanternfall/aurora.js');
    const map = new AuroraMap(TSL.uniform(0));
    const scene = new THREE.Scene();
    scene.add(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), map.material), { name: 'aurora' }));
    total += checkScene('lanternfall aurora', scene, camera);
  } catch (e) {
    fail(`lanternfall aurora: could not build (${String(e.message || e).split('\n')[0]})`);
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
  const rank = f => (f.includes(' still uses ') || f.includes(' reads normalView') ? 2 : f.includes(' sets onBeforeCompile') || f.includes(' draws with a ShaderMaterial') ? 1 : 0);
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
console.log(`verify:shaders OK: ${total} material/object kinds in ${buildsTotal} renderer builds (${sharedPairs} shared), ${built} shaders built (${computeBuilt} compute WGSL, ${postBuilt} for the post-effects pass in ${[...postChecked, want('ship') ? 'ship' : null].filter(Boolean).join(', ')})${glslang ? `, ${compiled} GLSL pairs compiled by glslangValidator` : ' (glslangValidator not installed: GLSL built, not compiled)'}`);
