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
 * A patched material gets a program key with its own uuid in it: nodes hold per-material uniforms, and two
 * materials whose graphs merely look alike must never share one built program (and so one set of uniforms).
 * Material.clone does not carry patches (it never carried `onBeforeCompile` either): patch the clone too.
 */

import * as THREE from 'three';
import { TextureNode, NodeUpdateType } from 'three/webgpu';
import {
  materialColor, materialRoughness, materialMetalness, materialEmissive, materialNormal, materialAO,
  vec4, vec3, uv, uniform, attribute, positionLocal, nodeObject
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
  out.normalNode = run('normal', st.base.normalNode);
  out.positionNode = run('position', st.base.positionNode);
  out.aoNode = run('ao', st.base.aoNode);
  st.memo = out;
  st.sig = sig;
  return out;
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
  // Program key: this material's own (see the header).
  Object.defineProperty(material, 'customProgramCacheKey', {
    configurable: true,
    enumerable: true,
    writable: true,
    value: () => `gpu-patch:${material.uuid}:${st.list.map(p => p.key).join('|')}`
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
      if (uvPatch) {
        // Texture nodes are set up after this returns (NodeBuilder.build), so the hook stays on this
        // builder's context, which belongs to this one build.
        const ctx = builder.context;
        const prevGetUV = ctx.getUV;
        const slots = uvPatch.slots || ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap'];
        ctx.getUV = tex => {
          const v = tex.value;
          if (tex.isMaterialTextureNode ? slots.includes(tex.prop) : slots.some(k => material[k] && v === material[k])) {
            return uvPatch.uv(tex, material);
          }
          return prevGetUV ? prevGetUV(tex) : tex.getDefaultUV();
        };
      }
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
