/**
 * bake/runtime.js — a world's fixed scenery lit from what was baked, so the sun's live shadow map only has to hold
 * what moves.
 *
 * Before: one live shadow map followed the player and every caster in the world (hundreds of thousands of
 * triangles) was re-drawn into it whenever its box moved, and on a slow tick even when nothing did. Now:
 *
 *   1. THE STATIC SUN MAP. Once, when the world is built (`warmWorld`, during the flight), the static scenery
 *      (`static-set.js`) is drawn from the sun into its own depth map over the whole walked square. It is never
 *      drawn again: the scenery never moves. Every lit material in the world (scenery, benches, crew, instruments)
 *      reads it, so a bench under an awning is still in the awning's shadow, exactly as before.
 *   2. THE LIVE SUN MAP keeps only what can move (benches, crew, the player, movers, doors, effects): the static
 *      meshes stop casting into it. Re-drawing it is now cheap.
 *   3. THE GROUND LIGHTMAP (`public/lightmaps/<world>/ground.png`, from `tools/bake-lightmaps.mjs`) dims the sky's
 *      light on the ground by how much sky each patch sees, and adds what nearby surfaces bounce onto it. Where
 *      there are no shadow maps (below desktop T4) its ray-traced soft shadow shades the ground as well. The sun's direction, colour and strength
 *      and the sky's colour stay live, so the ground and a bench standing on it are lit by the same light.
 *   4. THE PROBE GRID (`public/lightmaps/<world>/probes.png`, Learn worlds; `probes.js`) does for everything else
 *      what the lightmap does for the ground: every lit material but the ground's scales its indirect light (sky,
 *      environment) by the grid's ratio where it stands, for the way it faces. An alcove, an overhang's underside
 *      and the foot of a wall come out darker than an open face; a wall over sunlit ground takes some of its colour.
 *      It is data, read at every tier (no shadow map needed). Benches and crew read it too, so they sit in the same
 *      light as the scenery round them; they are never baked INTO it.
 *
 * Nothing here runs without a renderer (the Node checks), and nothing fails dark: until the lightmap has loaded,
 * or if it never does, the ground reads a neutral texel (fully lit, full sky, no bounce), which is the live
 * lighting it had before; the probe grid reads 1 (the live light unchanged) until it has loaded, and outside its
 * square; if the static map cannot be drawn, the scenery keeps casting live.
 */

import * as THREE from 'three';
import { RenderTarget, MeshBasicNodeMaterial } from 'three/webgpu';
import {
  Fn, float, vec2, vec3, vec4, uniform, texture, positionWorld, select, clamp, max, min, floor, sqrt, mix, dot, faceDirection
} from 'three/tsl';
import { addPatch, hasPatch } from '../gpu/patch.js';
import { surfaceNormalWorld } from '../gpu/tsl-lib.js';
import { staticMeshes, isGround, BAKE_SQUARE } from './static-set.js';
import {
  PROBE_WORLDS, PROBE_N, PROBE_LAYERS, PROBE_BIAS, PROBE_EDGE_FADE, PROBE_TOP, PROBE_TOP_FADE, PROBE_VERSION, LUM
} from './probes.js';

const LIT = m => m && !m.isNodeMaterial && (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial) && !m.userData.noBake;

/** The world's sun: its shadow-casting directional light, else its brightest one. */
function findSun(scene) {
  let sun = null;
  scene.traverse(o => {
    if (o.isDirectionalLight && (!sun || (o.castShadow && !sun.castShadow) || (o.castShadow === sun.castShadow && o.intensity > sun.intensity))) sun = o;
  });
  return sun;
}

/** A neutral lightmap texel: sun 1, sky 1, bounce 0 (what the ground reads until the real map arrives). */
function neutralTexture(rgba = [255, 255, 0, 255]) {
  const t = new THREE.DataTexture(new Uint8Array(rgba), 1, 1, THREE.RGBAFormat);
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

/**
 * Light `world` from its bake. Returns the bake's handle (`world.bake`), or null when there is nothing to do.
 * @param {object} world a built world (`scene`)
 * @param {THREE.WebGPURenderer} renderer
 * @param {string} key the world's name (its lightmap folder)
 * @param {{ mapSize?: number, check?: boolean }} [opts] the static sun map's size; `check` (tools/verify-shaders.mjs)
 *   patches every material as the game would with a static map, without drawing it or fetching the lightmap
 */
let bakeCount = 0;
export function installBake(world, renderer, key, { mapSize = 2048, check = false } = {}) {
  const scene = world?.scene;
  if (!scene || !renderer || world.bake) return world?.bake || null;
  scene.updateMatrixWorld(true);
  const sun = findSun(scene);
  if (!sun) return null;
  const statics = staticMeshes(scene);
  const groundMeshes = statics.filter(isGround);
  const groundMats = new Set(groundMeshes.flatMap(o => [].concat(o.material)));

  // ---------------------------------------------------------------- the static sun map
  const S = BAKE_SQUARE;
  const sq = S.maxX - S.minX;
  const bakeId = String(++bakeCount); // every material lit by this bake reads these same nodes (gpu/patch.js, share)
  const U = {
    matrix: uniform(new THREE.Matrix4()),
    on: uniform(0),           // 1 once the static map is drawn
    zFlip: uniform(renderer.coordinateSystem === THREE.WebGPUCoordinateSystem ? 1 : 0),
    texel: uniform(sq / mapSize),
    lmScale: uniform(new THREE.Vector2(1 / sq, 1 / (S.maxZ - S.minZ))),
    lmOrigin: uniform(new THREE.Vector2(S.minX, S.minZ))
  };
  const rt = new RenderTarget(mapSize, mapSize, { depthBuffer: true });
  rt.depthTexture = new THREE.DepthTexture(mapSize, mapSize);
  rt.depthTexture.compareFunction = THREE.LessCompare;
  const depthNode = texture(rt.depthTexture);
  const lmTexture = texture(neutralTexture());
  // The probe grid: until it loads (`P.on` 0) every material reads 1.
  const hasProbes = PROBE_WORLDS.includes(key);
  const P = {
    on: uniform(0),
    origin: uniform(new THREE.Vector2(S.minX, S.minZ)),
    size: uniform(new THREE.Vector2(sq, S.maxZ - S.minZ)),
    hMin: uniform(0),
    hRange: uniform(1)
  };
  const probeTexture = texture(neutralTexture([128, 128, 128, 255]));

  // Shadow maps run only where the renderer has them on (desktop T4); elsewhere only the ground lightmap applies.
  const casters = sun.castShadow && renderer.shadowMap?.enabled ? statics.filter(o => o.castShadow) : [];
  let drawn = check;
  if (casters.length && !check) {
    try {
      drawn = drawStaticMap(renderer, scene, sun, casters, rt, U);
    } catch (e) {
      console.warn('static sun map not drawn; the scenery keeps casting live:', e?.message || e);
    }
  }
  if (drawn && !check) {
    for (const o of casters) o.castShadow = false;
    U.on.value = 1;
  }

  // ---------------------------------------------------------------- the lighting patch
  // Visibility of the sun through the static scenery, from the static map: five compares round the point, lifted
  // off its surface by a texel and a half so a face never shadows itself.
  const staticVisibility = () => Fn(() => {
    const p = positionWorld.add(surfaceNormalWorld().mul(U.texel.mul(1.5)));
    const c = U.matrix.mul(vec4(p, 1.0)).toVar();
    const z = select(U.zFlip.greaterThan(0.5), c.z.mul(2.0).sub(1.0), c.z).sub(0.0004);
    const uv = vec2(c.x, c.y.oneMinus()).toVar();
    const d = U.texel.div(sq).mul(0.75);
    const at = (dx, dy) => depthNode.sample(uv.add(vec2(dx, dy))).compare(z);
    const v = at(0, 0).add(at(d, d)).add(at(d.negate(), d)).add(at(d, d.negate())).add(at(d.negate(), d.negate())).mul(0.2);
    const inside = uv.x.greaterThan(0.0).and(uv.x.lessThan(1.0)).and(uv.y.greaterThan(0.0)).and(uv.y.lessThan(1.0)).and(z.lessThan(1.0));
    return select(U.on.greaterThan(0.5).and(inside), v, float(1.0));
  })();

  // The ground's baked texel where the fragment is ground facing up inside the square, else null.
  const lightmap = () => Fn(() => {
    const uv = positionWorld.xz.sub(U.lmOrigin).mul(U.lmScale).toVar();
    const inside = uv.x.greaterThan(0.0).and(uv.x.lessThan(1.0)).and(uv.y.greaterThan(0.0)).and(uv.y.lessThan(1.0))
      .and(surfaceNormalWorld().y.greaterThan(0.6));
    const t = lmTexture.sample(uv);
    return select(inside, vec4(t.rgb, 1.0), vec4(1.0, 1.0, 0.0, 0.0));
  })();

  // The probe grid's RGB ratio for this fragment (`probes.js`; `sampleProbes` there is the same reading on the CPU):
  // read PROBE_BIAS off the surface along its normal, bilinear over the columns, linear between the two layers round
  // its height above the column's ground, the six axis ratios blended by the normal's squared components, times the
  // probe's tint. 1 until the grid loads, and fading to 1 at the square's edge and above the top layer.
  const N = PROBE_N, K = PROBE_LAYERS, COLS = 3, ROWS = K + 1;
  const probeRatio = () => Fn(() => {
    // The side being drawn: a two-sided sheet's back face reads the air on its own side, as the cover mask does.
    const n = surfaceNormalWorld().mul(faceDirection).toVar();
    const q = positionWorld.add(n.mul(PROBE_BIAS)).toVar();
    const t = q.xz.sub(P.origin).div(P.size).toVar();
    // Texel coordinates in a tile, held to its texel centres so a sample never reads the next tile.
    const cu = clamp(t.mul(N), 0.5, N - 0.5).toVar();
    const at = (col, row) => probeTexture.sample(vec2(cu.x.add(col * N).div(COLS * N), cu.y.add(row.mul(N)).div(ROWS * N)));
    const ground = at(0, float(K)).r.mul(P.hRange).add(P.hMin);
    const h = q.y.sub(ground).toVar();
    const k = clamp(sqrt(max(h.sub(0.4).mul(0.48).add(0.36), 0.0)).sub(0.6).div(0.24), 0.0, K - 1).toVar();
    const k0 = min(floor(k), K - 2).toVar();
    const fk = k.sub(k0).toVar();
    const lay = col => mix(at(col, k0), at(col, k0.add(1.0)), fk).mul(255 / 128);
    const a = lay(0).toVar(), b = lay(1).toVar(), tint = lay(2).toVar();
    const f = vec3(
      select(n.x.greaterThan(0.0), a.r, a.g),
      select(n.y.greaterThan(0.0), a.b, b.r),
      select(n.z.greaterThan(0.0), b.g, b.b)
    );
    const L = dot(n.mul(n), f);
    // The tint is the colour of what comes from the sides and below: none on a face looking straight up.
    const tw = clamp(n.y.oneMinus(), 0.0, 1.0);
    const tr = mix(float(1.0), tint.r, tw), tb = mix(float(1.0), tint.g, tw);
    const tg = float(1.0).sub(tr.mul(LUM[0])).sub(tb.mul(LUM[2])).div(LUM[1]);
    const W = P.size;
    const edge = min(min(t.x, t.x.oneMinus()).mul(W.x), min(t.y, t.y.oneMinus()).mul(W.y)).div(PROBE_EDGE_FADE);
    const top = float(1.0).sub(h.sub(PROBE_TOP).div(PROBE_TOP_FADE));
    const fade = clamp(min(edge, top), 0.0, 1.0).mul(P.on);
    return mix(vec3(1.0), vec3(tr, tg, tb).mul(L), fade);
  })();

  function patch(m) {
    if (!LIT(m) || hasPatch(m, 'bake') || hasPatch(m, 'bake:ground')) return;
    const ground = groundMats.has(m);
    // Without a static map or a probe grid only the ground has anything to read.
    if (!ground && !drawn && !hasProbes) return;
    let lm = null, sv = null, pr = null;
    const LM = () => lm || (lm = lightmap().toVar());
    const SV = () => sv || (sv = staticVisibility().toVar());
    const PR = () => pr || (pr = probeRatio().toVar());
    addPatch(m, {
      key: ground ? 'bake:ground' : 'bake',
      share: bakeId,
      setup() { lm = null; sv = null; pr = null; },
      ...(ground || drawn ? {
        direct: (c, light) => {
          if (light !== sun) return c;
          // The static map's shadow where it was drawn (its texels are half the lightmap's); without one (tiers with
          // no shadow maps) the ground takes the lightmap's soft shadow, and nothing else is shadowed, as before.
          const vis = drawn ? SV() : select(LM().a.greaterThan(0.5), LM().r, float(1.0));
          return c.mul(vis);
        }
      } : {}),
      ...(ground ? {
        indirect: () => ({
          // Capped at open ground's own level: the live sky light already carries some bounce from the ground, so
          // bounce only fills in where nearby walls and hills hide the sky.
          diffuse: clamp(LM().g.add(LM().b), 0.0, 1.0),
          specular: max(LM().g, 0.0)
        })
      } : hasProbes ? {
        // The scenery's own share of the sky and its bounce, from the probe grid. The ground keeps its lightmap
        // (above) and never reads the grid, so no surface is darkened by both. Reflections dim with the light's
        // luminance, never above the live level.
        indirect: () => ({
          diffuse: PR(),
          specular: clamp(dot(PR(), vec3(LUM[0], LUM[1], LUM[2])), 0.0, 1.0)
        })
      } : {})
    });
  }

  const seen = new WeakSet();
  function applyTo(root) {
    root.traverse(o => {
      if (!o.material) return;
      for (const m of [].concat(o.material)) {
        if (!m || seen.has(m)) continue;
        seen.add(m);
        patch(m);
      }
    });
  }
  applyTo(scene);

  if (check) return (world.bake = { key, sun, statics, applyTo });

  // A material that arrives later (a deployed instrument, a boss) gets the patch too, checked every second or so.
  let frame = 0;
  const prev = scene.onBeforeRender;
  scene.onBeforeRender = function (...a) {
    if (++frame % 60 === 0) applyTo(scene);
    return prev.apply(this, a);
  };

  // The ground lightmap and the probe grid, when they come.
  const base = `${import.meta.env?.BASE_URL || '/'}lightmaps/${key}/`;
  const bake = { key, sun, statics, casters: drawn ? casters : [], lightmap: null, probes: null, staticMap: drawn ? rt : null, applyTo };
  const loadData = file => new Promise((resolve, reject) => {
    new THREE.TextureLoader().load(base + file, t => {
      t.colorSpace = THREE.NoColorSpace;
      t.flipY = false;
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      t.needsUpdate = true;
      resolve(t);
    }, undefined, reject);
  });
  if (groundMeshes.length || hasProbes) {
    const manifest = fetch(base + 'manifest.json').then(r => (r.ok ? r.json() : Promise.reject(new Error(`no bake for ${key}`))));
    if (groundMeshes.length) {
      manifest
        .then(man => loadData('ground.png').then(t => ({ t, man })))
        .then(({ t, man }) => {
          const sqm = man.square || S;
          U.lmOrigin.value.set(sqm.minX, sqm.minZ);
          U.lmScale.value.set(1 / (sqm.maxX - sqm.minX), 1 / (sqm.maxZ - sqm.minZ));
          lmTexture.value = t;
          bake.lightmap = t;
          bake.manifest = man;
        })
        .catch(e => console.warn(`ground lightmap for ${key} not loaded; the ground keeps live lighting:`, e?.message || e));
    }
    if (hasProbes) {
      manifest
        .then(man => {
          const pm = man.probes;
          if (!pm || pm.version !== PROBE_VERSION || pm.n !== PROBE_N || pm.layers !== PROBE_LAYERS) throw new Error('no probe grid of this layout');
          return loadData(pm.file || 'probes.png').then(t => ({ t, man, pm }));
        })
        .then(({ t, man, pm }) => {
          const sqm = man.square || S;
          P.origin.value.set(sqm.minX, sqm.minZ);
          P.size.value.set(sqm.maxX - sqm.minX, sqm.maxZ - sqm.minZ);
          P.hMin.value = pm.hMin;
          P.hRange.value = pm.hMax - pm.hMin;
          probeTexture.value = t;
          P.on.value = 1;
          bake.probes = t;
        })
        .catch(e => console.warn(`probe grid for ${key} not loaded; the scenery keeps live lighting:`, e?.message || e));
    }
  }
  world.bake = bake;
  return bake;
}

/**
 * Draw the static casters' depth from the sun into `rt`, once. Everything else is hidden for the one draw.
 * Returns true when drawn.
 */
function drawStaticMap(renderer, scene, sun, casters, rt, U) {
  const S = BAKE_SQUARE;
  const L = new THREE.Vector3().setFromMatrixPosition(sun.matrixWorld)
    .sub(new THREE.Vector3().setFromMatrixPosition(sun.target.matrixWorld)).normalize();
  // Height range of the casters over the square.
  let yMin = Infinity, yMax = -Infinity;
  const box = new THREE.Box3();
  for (const o of casters) {
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    if (box.max.x < S.minX - 150 || box.min.x > S.maxX + 150 || box.max.z < S.minZ - 150 || box.min.z > S.maxZ + 150) continue;
    yMin = Math.min(yMin, box.min.y);
    yMax = Math.max(yMax, box.max.y);
  }
  if (!isFinite(yMin)) return false;
  yMin = Math.max(yMin, -60);
  yMax = Math.min(yMax, 200);
  const centre = new THREE.Vector3((S.minX + S.maxX) / 2, (yMin + yMax) / 2, (S.minZ + S.maxZ) / 2);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  cam.up.set(0, 1, 0);
  if (Math.abs(L.y) > 0.99) cam.up.set(0, 0, 1);
  cam.position.copy(centre).addScaledVector(L, 600);
  cam.lookAt(centre);
  cam.updateMatrixWorld(true);
  const inv = cam.matrixWorldInverse;
  let l = Infinity, r = -Infinity, b = Infinity, t = -Infinity, n = Infinity, f = -Infinity;
  const p = new THREE.Vector3();
  // The square's ground footprint sets the sides; the casters' height range (and what stands up to 150 m out toward
  // the sun) sets the depth.
  for (const x of [S.minX, S.maxX]) for (const z of [S.minZ, S.maxZ]) for (const y of [yMin, yMax]) {
    p.set(x, y, z).applyMatrix4(inv);
    l = Math.min(l, p.x); r = Math.max(r, p.x); b = Math.min(b, p.y); t = Math.max(t, p.y);
    n = Math.min(n, -p.z); f = Math.max(f, -p.z);
  }
  Object.assign(cam, { left: l, right: r, bottom: b, top: t, near: Math.max(0.1, n - 200), far: f + 10 });
  cam.updateProjectionMatrix();

  const keep = new Set(casters);
  const hidden = [];
  scene.traverse(o => {
    if ((o.isMesh || o.isLine || o.isPoints || o.isSprite) && o.visible && !keep.has(o)) { o.visible = false; hidden.push(o); }
  });
  const override = new MeshBasicNodeMaterial({ side: THREE.DoubleSide, colorWrite: false });
  const prevOverride = scene.overrideMaterial, prevBg = scene.background, prevTarget = renderer.getRenderTarget();
  const prevAuto = renderer.autoClear;
  scene.overrideMaterial = override;
  scene.background = null;
  try {
    renderer.autoClear = true;
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(scene, cam);
  } finally {
    renderer.setRenderTarget(prevTarget);
    renderer.autoClear = prevAuto;
    scene.overrideMaterial = prevOverride;
    scene.background = prevBg;
    for (const o of hidden) o.visible = true;
    override.dispose();
  }
  // The same matrix three's shadow node uses: bias (to 0..1) x projection x view, in the renderer's own convention
  // (its render just set the camera's coordinate system).
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  U.matrix.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
  U.texel.value = (r - l) / rt.width;
  return true;
}
