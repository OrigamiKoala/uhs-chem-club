/**
 * gpu/patch.js — shader patches for stock materials, as TSL nodes.
 *
 * WHY THIS EXISTS. Under `WebGLRenderer` a world changed a stock material by
 * rewriting its GLSL in `onBeforeCompile`. `WebGPURenderer` builds every material
 * from nodes and never calls `onBeforeCompile`. It turns a stock material into a
 * node material at build time by copying every property across (`NodeLibrary.
 * fromMaterial`), so a stock material that carries `colorNode`, `roughnessNode`
 * and so on is drawn with them. This module puts those on, composed from every
 * patch a material has had, in the order they were added (the order the GLSL
 * replacements ran in).
 *
 * A patch is an object of optional hooks, each given the node so far:
 *   color(c)       vec4 diffuse colour (map and colour already in; vertex colour is multiplied in after,
 *                  as `color_fragment` came after `map_fragment`)
 *   roughness(r)   float, before three's own clamp
 *   metalness(m)   float
 *   emissive(e)    vec3
 *   normal(n)      vec3 VIEW-space shading normal (normal map already in)
 *   position(p)    vec3 local position (vertex stage)
 *   ao(a)          float ambient occlusion
 *   uv             (textureNode) => uv node for the map slots (`slots`), before each map's own transform
 *   direct(c, light)  light colour of one direct light (`light` is the three.js light): return the new colour
 *   indirect()        { diffuse, specular } float multipliers on the indirect light, applied after it is summed
 *   fog(builder)      a fog node for this material in place of the scene's (only when the scene has fog and
 *                     the material takes it, as GLSL's USE_FOG); mixed after tone mapping, like three's fog
 *   setup(builder)    run before the material builds (rarely needed)
 * and a `key` naming it. Every hook is called ONCE per material (the graph is memoised), and again only when
 * the material's version or the set of maps it carries changes, so a patch builds its nodes freely.
 *
 * SHARING A BUILD. `WebGPURenderer` turns a material's node graph into shader code in JavaScript, on the main
 * thread, once per program key (about 10 ms a material). Two materials with the same key share that build, and
 * so share its uniform NODES: each draw re-reads a node that follows the drawn material (`materialColor`,
 * `liveTexture`, `slotUv`, `onObjectUpdate`), but a plain `uniform()` or texture node is read as it is. So a
 * patch says what its nodes depend on in `share`, a string: two patches with the same `key` and `share` must
 * build the same code from the same plain uniform and texture nodes (given the same stock material settings,
 * which three keys by itself). A patch whose uniforms are made per call either caches them by its parameters
 * and names those in `share`, or leaves `share` out. A material with any patch that leaves it out keys on its
 * own uuid and is built alone, which is always correct and costs a build. Without sharing, Tallow's 150
 * materials were 150 builds of 25 distinct shaders. `verify:shaders` builds every pair of materials that share
 * a key and fails unless their code and plain uniforms are the same.
 * Material.clone does not carry patches (it never carried `onBeforeCompile` either): patch the clone too.
 */

import * as THREE from 'three';
import { TextureNode, NodeUpdateType } from 'three/webgpu';
import {
  materialColor, materialRoughness, materialMetalness, materialEmissive, materialNormal, materialAO,
  vec4, vec3, uv, uniform, attribute, positionLocal, nodeObject, normalMap, materialReference
} from 'three/tsl';

const SLOTS = ['colorNode', 'roughnessNode', 'metalnessNode', 'emissiveNode', 'normalNode', 'positionNode', 'aoNode'];
const MAP_SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'bumpMap', 'alphaMap', 'lightMap'];
const STATE = new WeakMap();

/**
 * A texture node that always samples what the material holds in `prop` NOW, so a texture pack swapped into
 * the slot after the build (`texture-pack.js`) is what a patch's extra samples read too, as a GLSL
 * `texture2D(map, ...)` did. Pass `uvNode` for a sample at a uv of your own (no map transform applied), or
 * leave it out for the slot's own uv (channel and transform, and a patch's `uv` hook if there is one).
 */
class MaterialTextureNode extends TextureNode {
  static get type() { return 'MaterialTextureNode'; }
  constructor(prop, fallback, uvNode = null) {
    super(fallback, uvNode);
    this.prop = prop;
    this.isMaterialTextureNode = true;
    this.updateType = NodeUpdateType.OBJECT;
  }
  update(frame) {
    const t = frame.material?.[this.prop];
    if (t && t.isTexture) this.value = t;
    if (this.updateMatrix) super.update(frame);
  }
}

const BLANK = new THREE.Texture();

/** Sample the material's live `prop` texture (see MaterialTextureNode). */
export function liveTexture(material, prop, uvNode = null) {
  return nodeObject(new MaterialTextureNode(prop, material[prop] || BLANK, uvNode));
}

const _I3 = new THREE.Matrix3();

/**
 * The uv a material's `prop` map is read at (its channel, through its transform), as GLSL `vMapUv`,
 * `vNormalMapUv`, ...: the transform is read live, so a texture swapped in later keeps its own.
 */
export function slotUv(material, prop) {
  const t = material[prop];
  const matrix = uniform(new THREE.Matrix3()).onObjectUpdate(({ material: m }) => (m[prop] ? m[prop].matrix : _I3));
  return matrix.mul(vec3(uv(t?.channel || 0), 1.0)).xy;
}

function signature(material) {
  let s = String(material.version);
  for (const k of MAP_SLOTS) s += material[k] ? '1' : '0';
  s += material.vertexColors ? 'v' : '';
  return s;
}

function compose(material, st) {
  const sig = signature(material);
  if (st.memo && st.sig === sig) return st.memo;
  const out = {};
  const run = (hook, start) => {
    let n = start;
    let touched = false;
    for (const p of st.list) {
      if (!p[hook]) continue;
      n = p[hook](n === null ? defaults[hook]() : n, material);
      touched = true;
    }
    return touched ? n : start;
  };
  out.colorNode = run('color', st.base.colorNode);
  out.roughnessNode = run('roughness', st.base.roughnessNode);
  out.metalnessNode = run('metalness', st.base.metalnessNode);
  out.emissiveNode = run('emissive', st.base.emissiveNode);
  // Three's own normal map reads its transform as a uniform set once for the first material (and outside the uv
  // hook): a shared build reads the drawn material's instead (liveNormal), unless the material sets its own.
  const shared = st.list.every(p => typeof p.share === 'string');
  const normalStart = st.base.normalNode ?? (shared ? liveNormal(material) : null);
  out.normalNode = run('normal', normalStart);
  out.positionNode = run('position', st.base.positionNode);
  out.aoNode = run('ao', st.base.aoNode);
  st.memo = out;
  st.sig = sig;
  return out;
}

/** The material's normal map as three draws it (MaterialNode.NORMAL), sampled live; null without one. */
function liveNormal(material) {
  if (!material.normalMap) return null;
  const n = normalMap(liveTexture(material, 'normalMap'), materialReference('normalScale', 'vec2'));
  n.normalMapType = material.normalMapType;
  return n;
}

const defaults = {
  color: () => vec4(materialColor),
  roughness: () => materialRoughness,
  metalness: () => materialMetalness,
  emissive: () => materialEmissive,
  normal: () => materialNormal,
  position: () => positionLocal,
  ao: () => materialAO
};

function install(material) {
  let st = STATE.get(material);
  if (st) return st;
  st = { list: [], memo: null, sig: '', base: {} };
  STATE.set(material, st);
  for (const slot of SLOTS) {
    st.base[slot] = material[slot] ?? null;
    Object.defineProperty(material, slot, {
      configurable: true,
      enumerable: true,
      get() { return compose(material, st)[slot]; },
      set(v) { st.base[slot] = v; st.memo = null; }
    });
  }
  // Program key: shared when every patch says what its nodes depend on, else this material's own (see the header).
  Object.defineProperty(material, 'customProgramCacheKey', {
    configurable: true,
    enumerable: true,
    writable: true,
    value: () => programKey(material, st)
  });

  // Lighting and uv hooks go in at build time, on the node material three makes from this one.
  Object.defineProperty(material, 'setup', {
    configurable: true,
    enumerable: true,
    writable: true,
    value: function (builder) {
      for (const p of st.list) p.setup?.(builder, material);
      if (this.fog && builder.fogNode) for (const p of st.list) if (p.fog) builder.fogNode = p.fog(builder, material);
      const uvPatch = [...st.list].reverse().find(p => p.uv);
      const uvSlots = uvPatch ? (uvPatch.slots || ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) : [];
      // Texture nodes are set up after this returns (NodeBuilder.build), so the hook stays on this builder's
      // context, which belongs to this one build. Every map of the material is read through it: at its patched uv
      // if a patch moves it, through its transform as the drawn material holds it (liveMatrix), so a build shared
      // by several materials reads each one's own transform.
      const ctx = builder.context;
      const prevGetUV = ctx.getUV;
      ctx.getUV = tex => {
        const slot = tex.isMaterialTextureNode ? tex.prop : MAP_SLOTS.find(k => material[k] && tex.value === material[k]);
        if (!slot) return prevGetUV ? prevGetUV(tex) : tex.getDefaultUV();
        const base = uvSlots.includes(slot) ? uvPatch.uv(tex, material)
          : prevGetUV ? prevGetUV(tex) : uv(material[slot].channel || 0);
        // A live sample transforms itself, per draw (MaterialTextureNode.update).
        if (tex.isMaterialTextureNode) return base;
        // Three's map node would apply its texture's matrix as a uniform set once: switched off (the node is
        // this material's own, cached by three, so it stays off), and applied here instead.
        tex.setUpdateMatrix(false);
        return liveMatrix(slot).mul(vec3(base, 1.0)).xy;
      };
      return Object.getPrototypeOf(this).setup.call(this, builder);
    }
  });

  Object.defineProperty(material, 'setupLightingModel', {
    configurable: true,
    enumerable: true,
    writable: true,
    value: function (builder) {
      const model = Object.getPrototypeOf(this).setupLightingModel.call(this, builder);
      const lit = st.list.filter(p => p.direct || p.indirect);
      if (!model || !lit.length) return model;
      const direct = model.direct?.bind(model);
      if (direct && lit.some(p => p.direct)) {
        model.direct = (data, b) => {
          let c = data.lightColor;
          const light = data.lightNode?.light;
          for (const p of lit) if (p.direct) c = p.direct(c, light, material);
          return direct({ ...data, lightColor: c }, b);
        };
      }
      const indirect = model.indirect?.bind(model);
      if (indirect && lit.some(p => p.indirect)) {
        model.indirect = b => {
          const r = indirect(b);
          const rl = b.context.reflectedLight;
          for (const p of lit) {
            if (!p.indirect) continue;
            const k = p.indirect(material);
            if (k.diffuse) rl.indirectDiffuse.mulAssign(k.diffuse);
            if (k.specular) rl.indirectSpecular.mulAssign(k.specular);
          }
          return r;
        };
      }
      return model;
    }
  });
  return st;
}

/**
 * A map's uv transform, read from the material being drawn (and brought up to date, as three's texture node did).
 * Three's own texture node holds its texture's matrix in a uniform set once, which is right only for the material
 * the build was made for; a shared build reads this instead.
 */
function liveMatrix(slot) {
  return uniform(new THREE.Matrix3()).onObjectUpdate(({ material: m }) => {
    const t = m[slot];
    if (!t) return _I3;
    if (t.matrixAutoUpdate) t.updateMatrix();
    return t.matrix;
  });
}

function programKey(material, st) {
  const shared = st.list.every(p => typeof p.share === 'string');
  const parts = st.list.map(p => (shared ? `${p.key}@${p.share}` : p.key)).join('|');
  if (!shared) return `gpu-patch:${material.uuid}:${parts}`;
  // Which slots hold the same texture: a texture node is matched to its slot by the texture it holds at build time.
  let same = '';
  for (let i = 0; i < MAP_SLOTS.length; i++) {
    const t = material[MAP_SLOTS[i]];
    if (!t) continue;
    const j = MAP_SLOTS.findIndex(k => material[k] === t);
    if (j !== i) same += `${i}=${j},`;
  }
  return `gpu-patch:${parts}:${same}`;
}

/**
 * Per-call uniforms made once per set of parameters, so every material patched with the same ones holds the
 * same nodes and can share a build: `sharedUniforms('tallow-salt', [ground.uuid, creep], () => ({ ... }))`.
 * Returns `{ U, share }`; pass `share` as the patch's `share`. Never write a value into these per material.
 */
const UNIFORM_SETS = new Map();
export function sharedUniforms(name, params, make) {
  const share = params.map(v => (v && v.isTexture ? v.uuid : Array.isArray(v) ? v.join(',') : v && typeof v.toArray === 'function' ? v.toArray().join(',') : String(v))).join(':');
  const k = `${name}|${share}`;
  if (!UNIFORM_SETS.has(k)) UNIFORM_SETS.set(k, make());
  return { U: UNIFORM_SETS.get(k), share };
}

/** True when `material` would share its build with others (every patch on it names `share`; for checks). */
export function sharesBuild(material) {
  const st = STATE.get(material);
  return !st || st.list.every(p => typeof p.share === 'string');
}

/**
 * Add a patch to a stock (or node) material. Returns the material.
 * Usually guarded by a `userData` flag by the caller, as the GLSL patches were.
 */
export function addPatch(material, patch) {
  if (!material) return material;
  const st = install(material);
  st.list.push(patch);
  st.memo = null;
  material.needsUpdate = true;
  return material;
}

/** True when `material` carries a patch with this key (for checks). */
export function hasPatch(material, key) {
  const st = STATE.get(material);
  return Boolean(st && st.list.some(p => p.key === key || p.key.startsWith(`${key}:`)));
}

/** The keys of every patch on `material`, in order (for checks). */
export function patchKeys(material) {
  return (STATE.get(material)?.list || []).map(p => p.key);
}

/**
 * A GLSL vertex patch that moved `transformed` BEFORE the instance matrix (and read `instanceMatrix[3]` for an
 * instance's root) cannot be written as a TSL position node, which three applies after instancing. So the
 * instance matrices are copied once into per-instance attributes (`iCol0..3`, the matrix's columns), and the
 * patch adds `mat3(instanceMatrix) * offset` to the instanced position itself: the same point. Call after the
 * instances are placed (and again if they move).
 */
export function instanceColumns(mesh) {
  const n = mesh.count;
  const cols = [0, 1, 2, 3].map(() => new Float32Array(Math.max(n, 1) * 3));
  const e = mesh.instanceMatrix.array;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 4; c++) {
      cols[c][i * 3] = e[i * 16 + c * 4];
      cols[c][i * 3 + 1] = e[i * 16 + c * 4 + 1];
      cols[c][i * 3 + 2] = e[i * 16 + c * 4 + 2];
    }
  }
  cols.forEach((a, c) => mesh.geometry.setAttribute(`iCol${c}`, new THREE.InstancedBufferAttribute(a, 3)));
}

/** An instance's root (`instanceMatrix[3].xyz`); needs `instanceColumns`. */
export const instanceRoot = () => attribute('iCol3', 'vec3');

/** `mat3(instanceMatrix) * v`; needs `instanceColumns`. */
export const instanceDir = v => attribute('iCol0', 'vec3').mul(v.x).add(attribute('iCol1', 'vec3').mul(v.y)).add(attribute('iCol2', 'vec3').mul(v.z));

/** `{ key: [hook names] }` for every patch on `material`, in order (for checks: which parts of a patch landed). */
export function patchHooks(material) {
  const out = {};
  for (const p of STATE.get(material)?.list || []) {
    out[p.key] = Object.keys(p).filter(k => typeof p[k] === 'function' && k !== 'setup');
  }
  return out;
}
