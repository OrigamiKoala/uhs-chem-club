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
 *   3. THE GROUND LIGHTMAP (`public/lightmaps/<world>/ground.webp`, from `tools/bake-lightmaps.mjs`) dims the sky's
 *      light on the ground by how much sky each patch sees, and adds what nearby surfaces bounce onto it. Where
 *      there are no shadow maps (below desktop T4) its ray-traced soft shadow shades the ground as well. The sun's direction, colour and strength
 *      and the sky's colour stay live, so the ground and a bench standing on it are lit by the same light.
 *   4. THE PROBE GRID (`public/lightmaps/<world>/probes.webp`, Learn worlds; `probes.js`) does for everything else
 *      what the lightmap does for the ground: every lit material but the ground's scales its indirect light (sky,
 *      environment) by the grid's ratio where it stands, for the way it faces. An alcove, an overhang's underside
 *      and the foot of a wall come out darker than an open face; a wall over sunlit ground takes some of its colour.
 *      It is data, read at every tier (no shadow map needed). Benches and crew read it too, so they sit in the same
 *      light as the scenery round them; they are never baked INTO it.
 *
 *   5. A SECOND PAGE, for a world whose far parts are built as the player nears them (`world.country`, Thornmere). The
 *      world's own bake covers its square; the part being visited has a bake of its own over its own square
 *      (`public/lightmaps/<world>-<part>/`), and every fragment reads whichever square it lies deeper in, blending over
 *      8 m where they meet. `bake.page` brings a part's page in and out, `bake.laid`/`dropped` give the near sun map its
 *      casters. A world without parts compiles without any of it.
 *
 * Nothing here runs without a renderer (the Node checks), and nothing fails dark: until the lightmap has loaded,
 * or if it never does, the ground reads a neutral texel (fully lit, full sky, no bounce), which is the live
 * lighting it had before; the probe grid reads 1 (the live light unchanged) until it has loaded, and outside its
 * square; if the static map cannot be drawn, the scenery keeps casting live.
 */

import * as THREE from 'three';
import { loadImageTexture } from '../materials/image-texture.js';
import { RenderTarget, MeshBasicNodeMaterial } from 'three/webgpu';
import {
  Fn, If, float, vec2, vec3, vec4, uniform, renderGroup, texture, positionWorld, select, clamp, max, min, floor, sqrt, mix, dot, faceDirection,
  screenCoordinate, fract, cos, sin, PCFShadowFilter
} from 'three/tsl';
import { addPatch, hasPatch } from '../gpu/patch.js';
import { surfaceNormalWorld } from '../gpu/tsl-lib.js';
import { comesNear } from '../ring.js';
import { expect } from '../arrivals.js';
import { noteHitchCause } from '../hitch-log.js';
import { staticMeshes, fixedCasters, isGround, BAKE_SQUARE, SHADE_LAYER } from './static-set.js';
import {
  PROBE_WORLDS, PROBE_N, PROBE_LAYERS, PROBE_BIAS, PROBE_EDGE_FADE, PROBE_TOP, PROBE_TOP_FADE, PROBE_VERSION, LUM
} from './probes.js';

/**
 * The turn of the sun maps' taps: x is 1 while TRAA is drawing (the stage sets it each frame, `setSunNoise`), y the
 * frame's step. One node for every bake, so it never splits a shared build.
 */
const SUN_NOISE = uniform(new THREE.Vector2(0, 0)).setGroup(renderGroup);
export function setSunNoise(/* on, frame */) {
  // Keep the 4-tap 2x2 hardware PCF diamond at a fixed angle (zero per-frame rotation noise):
  // rotating the shadow taps per frame shimmered along shadow edges during camera motion under TRAA.
  SUN_NOISE.value.set(0, 0);
}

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
  // Filtered like the map that replaces it (DataTexture defaults to nearest, which WebGPU builds without a sampler):
  // a shader built in slices while the swap lands would otherwise declare a binding its layout lacks.
  t.magFilter = t.minFilter = THREE.LinearFilter;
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
    matrix: uniform(new THREE.Matrix4()).setGroup(renderGroup),
    on: uniform(0).setGroup(renderGroup), // 1 once the static map is drawn
    zFlip: uniform(renderer.coordinateSystem === THREE.WebGPUCoordinateSystem ? 1 : 0).setGroup(renderGroup),
    texel: uniform(sq / mapSize).setGroup(renderGroup),
    lmScale: uniform(new THREE.Vector2(1 / sq, 1 / (S.maxZ - S.minZ))).setGroup(renderGroup),
    lmOrigin: uniform(new THREE.Vector2(S.minX, S.minZ)).setGroup(renderGroup)
  };
  const rt = depthTarget(renderer, mapSize);
  const depthNode = texture(rt.depthTexture);
  // The near map: the same static casters, sharp, in a disc round the player (see `followNear`).
  const NR = {
    matrix: uniform(new THREE.Matrix4()).setGroup(renderGroup),
    on: uniform(0).setGroup(renderGroup),
    texel: uniform(0.1).setGroup(renderGroup),
    eye: uniform(new THREE.Vector2()).setGroup(renderGroup),
    radius: uniform(0).setGroup(renderGroup)
  };
  const nearRt = depthTarget(renderer, mapSize);
  const nearDepthNode = texture(nearRt.depthTexture);
  const lmTexture = texture(neutralTexture());
  // The probe grid: until it loads (`P.on` 0) every material reads 1.
  const hasProbes = PROBE_WORLDS.includes(key);
  const P = {
    on: uniform(0).setGroup(renderGroup),
    origin: uniform(new THREE.Vector2(S.minX, S.minZ)).setGroup(renderGroup),
    size: uniform(new THREE.Vector2(sq, S.maxZ - S.minZ)).setGroup(renderGroup),
    hMin: uniform(0).setGroup(renderGroup),
    hRange: uniform(1).setGroup(renderGroup),
    tiltCap: uniform(-1).setGroup(renderGroup) // under 0: no cap, unless the manifest names one (probes.js, PROBE_TILT_CAP)
  };
  const probeTexture = texture(neutralTexture([128, 128, 128, 255]));
  // The second page: its square, how far it is brought in (0..1), and the same readings as the first.
  const paged = Boolean(world.country);
  const B = paged ? {
    on: uniform(0).setGroup(renderGroup),
    lmTexture: texture(neutralTexture()),
    probeTexture: texture(neutralTexture([128, 128, 128, 255])),
    P: {
      on: uniform(0).setGroup(renderGroup),
      origin: uniform(new THREE.Vector2(S.minX, S.minZ)).setGroup(renderGroup),
      size: uniform(new THREE.Vector2(sq, sq)).setGroup(renderGroup),
      hMin: uniform(0).setGroup(renderGroup),
      hRange: uniform(1).setGroup(renderGroup),
      tiltCap: uniform(-1).setGroup(renderGroup)
    }
  } : null;
  /** How much of the second page a point at world xz reads: all of it where it lies deeper in that square than in the first. */
  const pageWeight = xz => {
    const inset = (origin, size) => { const t = xz.sub(origin); return min(min(t.x, size.x.sub(t.x)), min(t.y, size.y.sub(t.y))); };
    const b = inset(B.P.origin, B.P.size);
    return clamp(b.sub(max(inset(P.origin, P.size), 0.0)).div(8.0).add(0.5), 0.0, 1.0).mul(select(b.greaterThan(0.0), float(1.0), float(0.0))).mul(B.on);
  };

  if (sun.shadow) sun.shadow.filterNode = softEdged;
  // Shadow maps run only where the renderer has them on (desktop T4); elsewhere only the ground lightmap applies.
  const casters = sun.castShadow && renderer.shadowMap?.enabled ? [...statics.filter(o => o.castShadow), ...fixedCasters(scene)] : [];
  let drawn = check;
  let frame0 = null;
  if (casters.length && !check) {
    try {
      frame0 = drawStaticMap(renderer, scene, sun, casters, rt, U);
      drawn = Boolean(frame0);
    } catch (e) {
      console.warn('static sun map not drawn; the scenery keeps casting live:', e?.message || e);
    }
  }
  if (drawn && !check) {
    for (const o of casters) o.castShadow = false;
    U.on.value = 1;
  }

  // ---------------------------------------------------------------- the lighting patch
  // Visibility of the sun through the static scenery: five filtered compares (three in the far map) round the point (each one a 2x2
  // hardware PCF where the device has compare filtering, so an edge is a ramp, not a staircase of texels), lifted
  // off its surface by two texels so a face never shadows itself (the taps and the filter reach 2 texels out).
  // Near the player the near map is read (texels of 4-8 cm); further out, the whole-square map (15-20 cm); the two
  // blend over the NEAR_FADE metres before the shortest reach the near disc ever has round the player.
  //
  // SOFT, AND STILL UNDER TRAA. The four outer taps sit on a circle (`spread` texels) turned by a different angle
  // at every pixel and every frame (interleaved gradient noise). With TRAA on, the frames average to a smooth
  // penumbra about as wide as the sun's own over a metre or two of shade; a fixed pattern left a stepped edge that
  // TRAA's sub-pixel jitter made crawl (the flicker along every shadow edge). Without TRAA the pattern is not
  // turned (`SUN_NOISE.x` 0), so no noise is left on screen.
  const mapVisibility = (map, matrix, texel, spread, taps) => {
    const p = positionWorld.add(surfaceNormalWorld().mul(texel.mul(1.4)));
    const c = matrix.mul(vec4(p, 1.0)).toVar();
    const z = select(U.zFlip.greaterThan(0.5), c.z.mul(2.0).sub(1.0), c.z).sub(0.00035).toVar();
    const uv = vec2(c.x, c.y.oneMinus()).toVar();
    const at = (o) => map.sample(o ? uv.add(o) : uv).compare(z);
    let v;
    if (taps === 1) {
      // Far map (>30-70m): single hardware 2x2 PCF compare is smooth and saves 2 texture fetches per pixel.
      v = at(null);
    } else {
      const px = screenCoordinate.xy.add(SUN_NOISE.y.mul(5.588238));
      const a = fract(fract(dot(px, vec2(0.06711056, 0.00583715))).mul(52.9829189)).mul(SUN_NOISE.x).mul(Math.PI / 2).add(Math.PI / 4);
      const r = spread / mapSize;
      const d1 = vec2(cos(a), sin(a)).mul(r).toVar();
      const d2 = vec2(d1.y.negate(), d1.x);
      // 4-tap rotated diamond of hardware 2x2 PCF compares: smooth 16-sample effective penumbra, zero noise when static.
      v = at(d1).add(at(d1.negate())).add(at(d2)).add(at(d2.negate())).mul(0.25);
    }
    const inside = uv.x.greaterThan(0.0).and(uv.x.lessThan(1.0)).and(uv.y.greaterThan(0.0)).and(uv.y.lessThan(1.0)).and(z.lessThan(1.0));
    return { v, inside };
  };
  const staticVisibility = () => Fn(() => {
    // Both maps stay in uniform control flow (WGSL requires it for textureSampleCompare): 4 near + 1 far = 5 taps.
    const far = mapVisibility(depthNode, U.matrix, U.texel, 1.0, 1);
    const near = mapVisibility(nearDepthNode, NR.matrix, NR.texel, 1.25, 4);
    const farV = select(U.on.greaterThan(0.5).and(far.inside), far.v, float(1.0));
    // By the distance from the player and not from where the map was drawn: a redraw, which moves it on by NEAR_STEP, then changes nothing in view.
    const dist = positionWorld.xz.sub(NR.eye).length();
    const w = clamp(NR.radius.sub(NEAR_STEP).sub(dist).div(NEAR_FADE), 0.0, 1.0).mul(NR.on).mul(select(near.inside, float(1.0), float(0.0)));
    return mix(farV, near.v, w);
  })();

  // The ground's baked texel where the fragment is ground facing up inside the square, else null.
  const lightmap = () => Fn(() => {
    const uv = positionWorld.xz.sub(U.lmOrigin).mul(U.lmScale).toVar();
    const inside = uv.x.greaterThan(0.0).and(uv.x.lessThan(1.0)).and(uv.y.greaterThan(0.0)).and(uv.y.lessThan(1.0))
      .and(surfaceNormalWorld().y.greaterThan(0.6));
    const t = lmTexture.sample(uv);
    const own = select(inside, vec4(t.rgb, 1.0), vec4(1.0, 1.0, 0.0, 0.0));
    if (!B) return own;
    const other = B.lmTexture.sample(positionWorld.xz.sub(B.P.origin).div(B.P.size));
    return mix(own, vec4(other.rgb, 1.0), pageWeight(positionWorld.xz).mul(select(surfaceNormalWorld().y.greaterThan(0.6), float(1.0), float(0.0))));
  })();

  // The probe grid's RGB ratio for this fragment (`probes.js`; `sampleProbes` there is the same reading on the CPU):
  // read PROBE_BIAS off the surface along its normal, bilinear over the columns, linear between the two layers round
  // its height above the column's ground, the six axis ratios blended by the normal's squared components, times the
  // probe's tint. 1 until the grid loads, and fading to 1 at the square's edge and above the top layer.
  const N = PROBE_N, K = PROBE_LAYERS, COLS = 3, ROWS = K + 1;
  const readGrid = (P, probeTexture) => {
    const out = vec3(1.0).toVar();
    // The side being drawn: a two-sided sheet's back face reads the air on its own side, as the cover mask does.
    const n = surfaceNormalWorld().mul(faceDirection).toVar();
    const q = positionWorld.add(n.mul(PROBE_BIAS)).toVar();
    const t = q.xz.sub(P.origin).div(P.size).toVar();
    const W = P.size;
    const edge = min(min(t.x, t.x.oneMinus()).mul(W.x), min(t.y, t.y.oneMinus()).mul(W.y)).div(PROBE_EDGE_FADE).toVar();
    // Skip all 7 probe atlas reads when the grid is not loaded or the fragment is outside the walked square.
    If(P.on.greaterThan(0.5).and(edge.greaterThan(0.0)), () => {
      // Texel coordinates in a tile, held to its texel centres so a sample never reads the next tile.
      const cu = clamp(t.mul(N), 0.5, N - 0.5).toVar();
      const at = (col, row) => probeTexture.sample(vec2(cu.x.add(col * N).div(COLS * N), cu.y.add(row.mul(N)).div(ROWS * N))).level(0);
      const ground = at(0, float(K)).r.mul(P.hRange).add(P.hMin);
      const h = q.y.sub(ground).toVar();
      const top = float(1.0).sub(h.sub(PROBE_TOP).div(PROBE_TOP_FADE));
      const fade = clamp(min(edge, top), 0.0, 1.0);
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
      const L0 = dot(n.mul(n), f);
      const L = select(P.tiltCap.lessThan(0.0), L0, min(L0, P.tiltCap.mul(max(n.y.oneMinus(), 0.0)).add(1.0)));
      // The tint is the colour of what comes from the sides and below: none on a face looking straight up.
      const tw = clamp(n.y.oneMinus(), 0.0, 1.0);
      const tr = mix(float(1.0), tint.r, tw), tb = mix(float(1.0), tint.g, tw);
      const tg = float(1.0).sub(tr.mul(LUM[0])).sub(tb.mul(LUM[2])).div(LUM[1]);
      out.assign(mix(vec3(1.0), vec3(tr, tg, tb).mul(L), fade));
    });
    return out;
  };
  const probeRatio = () => Fn(() => {
    if (!B) return readGrid(P, probeTexture);
    const w = pageWeight(positionWorld.xz).toVar(), out = vec3(1.0).toVar();
    If(w.lessThan(1.0), () => { out.assign(readGrid(P, probeTexture)); });
    If(w.greaterThan(0.0), () => { out.assign(mix(out, readGrid(B.P, B.probeTexture), w)); });
    return out;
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

  // A material that arrives later (a deployed instrument, a boss) gets the patch too, only when children change.
  let lastChildren = scene.children.length;
  const prev = scene.onBeforeRender;
  scene.onBeforeRender = function (...a) {
    if (scene.children.length !== lastChildren) {
      lastChildren = scene.children.length;
      applyTo(scene);
    }
    return prev.apply(this, a);
  };

  // The ground lightmap and the probe grid, when they come.
  const base = `${import.meta.env?.BASE_URL || '/'}lightmaps/${key}/`;
  const bake = { key, sun, statics, casters: drawn ? casters : [], lightmap: null, probes: null, staticMap: drawn ? rt : null, applyTo };

  // The near map follows the player: redrawn (the static casters only, from the sun, once) when they have walked
  // NEAR_STEP from where it was last drawn, so it always reaches at least the live map's box round them. A redraw
  // is the far map's one draw cut down to the disc; between redraws nothing is drawn.
  if (drawn && nearRt && frame0) {
    const shadowCam = sun.shadow?.camera;
    const liveHalf = shadowCam ? Math.max(shadowCam.right - shadowCam.left, shadowCam.top - shadowCam.bottom) / 2 : 50;
    const near = nearFrame(frame0, Math.min(90, Math.max(48, liveHalf + NEAR_STEP + 10)), mapSize);
    const casterSet = new Set(casters);
    NR.radius.value = near.radius;
    NR.texel.value = near.texel;
    bake.nearMap = nearRt;
    bake.nearDraws = 0;
    let at = null;
    let warmRaf = null;
    const cancelWarm = () => {
      if (warmRaf !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(warmRaf);
      warmRaf = null;
    };
    bake.follow = (pos, { quiet = false } = {}) => {
      if (pos) NR.eye.value.set(pos.x, pos.z);
      if (!pos || (at && Math.hypot(pos.x - at.x, pos.z - at.z) < NEAR_STEP)) return;
      cancelWarm();
      try {
        if (!quiet) noteHitchCause('near sun map redraw');
        drawNearMap(renderer, scene, casterSet, nearRt, near, pos, NR, paged);
        at = { x: pos.x, z: pos.z };
        NR.on.value = 1;
        bake.nearDraws++;
      } catch (e) {
        bake.follow = null;
        NR.on.value = 0;
        console.warn('near static sun map not drawn; the whole-square map stays:', e?.message || e);
      }
    };
    // Warm the near map on the next animation frame instead of stacking a second 2048x2048 depth draw
    // onto world construction + drawStaticMap in the same turn. A voyage retargets this to the landing pad
    // (`warmNear`) so worlds whose pad is >= NEAR_STEP from spawn.pos do not redraw again on disembark.
    bake.warmNear = pos => {
      if (!pos) return;
      cancelWarm();
      const run = () => { warmRaf = null; bake.follow?.(pos, { quiet: true }); };
      if (typeof requestAnimationFrame === 'function') warmRaf = requestAnimationFrame(run);
      else run();
    };
    const sp = world.data?.spawn?.pos;
    bake.warmNear(sp ? { x: sp[0], z: sp[2] } : { x: 0, z: 0 });
    scene.userData.bakeFollow = camera => bake.follow?.(camera.getWorldPosition(_eye));
    if (paged) {
      // A part laid later: its still scenery casts into the near map like the rest, and no longer live.
      bake.laid = root => { const add = staticMeshes(root, root).filter(o => o.castShadow); for (const o of add) { o.castShadow = false; casterSet.add(o); } root.userData.bakeCasters = add; };
      bake.dropped = root => { for (const o of root.userData.bakeCasters || []) casterSet.delete(o); root.userData.bakeCasters = null; };
      bake.redraw = () => { at = null; };
    }
  }
  const loadData = (file, dir = base) => new Promise((resolve, reject) => {
    loadImageTexture(dir + file, t => {
      t.colorSpace = THREE.NoColorSpace;
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      t.needsUpdate = true;
      resolve(t);
    }, reject, { flipY: false });
  });
  if (B) {
    const PAGE_FADE = 1.5; // seconds
    const pages = new Map(); let shown = null, wanted = null;
    const fetchPage = k => {
      const dir = `${import.meta.env?.BASE_URL || '/'}lightmaps/${k}/`;
      const page = { ready: null };
      pages.set(k, page);
      page.came = expect(fetch(dir + 'manifest.json').then(r => (r.ok ? r.json() : Promise.reject(new Error(`no bake for ${k}`)))).then(async man => {
        if (hasProbes && (man.probes?.version !== PROBE_VERSION || man.probes.n !== PROBE_N || man.probes.layers !== PROBE_LAYERS)) throw new Error('no probe grid of this layout');
        const [ground, probes] = await Promise.all([loadData('ground.webp', dir), hasProbes ? loadData(man.probes.file, dir) : null]);
        page.ready = { man, ground, probes };
      }).catch(e => console.warn(`baked light for ${k} not loaded; that part keeps live lighting:`, e?.message || e)), `baked light of ${k}`);
      return page;
    };
    /** Ask for a part's page before the part is shown; resolves when it is here (or is not coming). */
    bake.fetchPage = k => (pages.get(k) || fetchPage(k)).came;
    /** Each frame: the part whose page should be read (null: none). One page goes out before the next comes in. False while it is on its way. */
    bake.page = (k, dt) => {
      wanted = k;
      if (k && !pages.has(k)) fetchPage(k);
      if (shown !== wanted) {
        B.on.value = Math.max(0, B.on.value - dt / PAGE_FADE);
        const next = wanted ? pages.get(wanted).ready : null;
        if (B.on.value > 0 || (wanted && !next)) return false;
        shown = wanted;
        if (!next) return true;
        const q = next.man.square, pm = next.man.probes;
        B.P.origin.value.set(q.minX, q.minZ); B.P.size.value.set(q.maxX - q.minX, q.maxZ - q.minZ);
        B.lmTexture.value = next.ground;
        if (next.probes) { B.P.hMin.value = pm.hMin; B.P.hRange.value = pm.hMax - pm.hMin; B.P.tiltCap.value = pm.tiltCap ?? -1; B.probeTexture.value = next.probes; B.P.on.value = 1; }
      } else if (shown && B.on.value < 1) B.on.value = Math.min(1, B.on.value + dt / PAGE_FADE);
      return shown === wanted && (!shown || B.on.value === 1);
    };
  }
  if (groundMeshes.length || hasProbes) {
    const manifest = expect(fetch(base + 'manifest.json').then(r => (r.ok ? r.json() : Promise.reject(new Error(`no bake for ${key}`)))), `baked light of ${key}`);
    if (groundMeshes.length) {
      expect(manifest
        .then(man => loadData('ground.webp').then(t => ({ t, man })))
        .then(({ t, man }) => {
          const sqm = man.square || S;
          U.lmOrigin.value.set(sqm.minX, sqm.minZ);
          U.lmScale.value.set(1 / (sqm.maxX - sqm.minX), 1 / (sqm.maxZ - sqm.minZ));
          lmTexture.value = t;
          bake.lightmap = t;
          bake.manifest = man;
        })
        .catch(e => console.warn(`ground lightmap for ${key} not loaded; the ground keeps live lighting:`, e?.message || e)), `ground light of ${key}`);
    }
    if (hasProbes) {
      expect(manifest
        .then(man => {
          const pm = man.probes;
          if (!pm || pm.version !== PROBE_VERSION || pm.n !== PROBE_N || pm.layers !== PROBE_LAYERS) throw new Error('no probe grid of this layout');
          return loadData(pm.file || 'probes.webp').then(t => ({ t, man, pm }));
        })
        .then(({ t, man, pm }) => {
          const sqm = man.square || S;
          P.origin.value.set(sqm.minX, sqm.minZ);
          P.size.value.set(sqm.maxX - sqm.minX, sqm.maxZ - sqm.minZ);
          P.hMin.value = pm.hMin;
          P.hRange.value = pm.hMax - pm.hMin;
          P.tiltCap.value = pm.tiltCap ?? -1;
          probeTexture.value = t;
          P.on.value = 1;
          bake.probes = t;
        })
        .catch(e => console.warn(`probe grid for ${key} not loaded; the scenery keeps live lighting:`, e?.message || e)), `probes of ${key}`);
    }
  }
  world.bake = bake;
  // With the world (free-scene.js): its sun maps, and its pages of light.
  scene.userData.dropBake = () => { bake.follow = null; rt?.dispose(); rt?.depthTexture?.dispose(); nearRt?.dispose(); nearRt?.depthTexture?.dispose(); };
  return bake;
}

/**
 * The live map's box follows the player, and a shadow used to begin where the box did: a bench's came on whole as the player walked up. It now eases
 * in over the box's outer `EDGE` (a share of its width: 14 m of 120).
 */
const EDGE = 0.12;
const softEdged = inputs => {
  const c = inputs.shadowCoord, edge = min(min(c.x, c.x.oneMinus()), min(c.y, c.y.oneMinus()));
  return mix(float(1.0), PCFShadowFilter(inputs), clamp(edge.div(EDGE), 0.0, 1.0));
};

/** How far the player walks before the near map is redrawn, and how wide its edge blends into the far map (m). */
const NEAR_STEP = 20;
const NEAR_FADE = 24;
const _eye = new THREE.Vector3();

/**
 * A depth target the sun maps are drawn into. Filtered compares (hardware 2x2 PCF, as three's own PCF shadow map)
 * where the device has them, so a shadow edge is a ramp rather than a texel staircase; nearest otherwise.
 */
function depthTarget(renderer, size) {
  // A target must have a colour, and nothing reads this one: a byte a texel, not four.
  const rt = new RenderTarget(size, size, { depthBuffer: true, format: THREE.RedFormat });
  rt.depthTexture = new THREE.DepthTexture(size, size);
  rt.depthTexture.compareFunction = THREE.LessEqualCompare;
  let pcf = true;
  try { pcf = renderer.hasCompatibility ? renderer.hasCompatibility(THREE.Compatibility.TEXTURE_COMPARE) !== false : true; } catch (e) { pcf = true; }
  rt.depthTexture.minFilter = rt.depthTexture.magFilter = pcf ? THREE.LinearFilter : THREE.NearestFilter;
  return rt;
}

/**
 * The one material the sun maps are drawn with. It was made new (and disposed) for every draw, so each near-map
 * redraw, every 20 m of walking, built its shader and a pipeline per kind of mesh again on the main thread: the
 * hitch every few seconds of a walk. One per renderer, kept, builds once.
 */
const depthMaterials = new WeakMap();
function depthMaterial(renderer) {
  let m = depthMaterials.get(renderer);
  if (!m) {
    m = new MeshBasicNodeMaterial({ side: THREE.DoubleSide, colorWrite: false, blending: THREE.NoBlending });
    m.name = 'bake-sun-depth';
    depthMaterials.set(renderer, m);
  }
  return m;
}

const _noop = () => {};

/** Draw only `casters`' depth from `cam` into `rt`; everything else is hidden for the one draw. */
function drawDepth(renderer, scene, casters, rt, cam) {
  const keep = casters instanceof Set ? casters : new Set(casters);
  const hidden = [];
  // A square put away for its plain copy still stands between the sun and the ground.
  const woken = new Set(); for (const o of keep) if (o.userData.baked && o.parent && !o.parent.visible) woken.add(o.parent);
  // What is drawn by distance (ring.js) casts whether it is drawn or not: its shadow is there before the player is near enough to see it come.
  for (const o of keep) for (let n = o; n; n = n.parent) if (!n.visible && comesNear(n)) woken.add(n);
  for (const g of woken) g.visible = true;
  scene.traverse(o => {
    if ((o.isMesh || o.isLine || o.isPoints || o.isSprite) && o.visible && !keep.has(o)) { o.visible = false; hidden.push(o); }
  });
  const override = depthMaterial(renderer);
  cam.layers.enable(SHADE_LAYER);
  const prevOverride = scene.overrideMaterial, prevBg = scene.background, prevTarget = renderer.getRenderTarget();
  const prevMrt = renderer.getMRT?.() ?? null, prevCtx = renderer.contextNode;
  const prevAuto = renderer.autoClear, prevShadows = renderer.shadowMap.enabled;
  const prevBefore = scene.onBeforeRender, prevAfter = scene.onAfterRender;
  scene.overrideMaterial = override;
  scene.background = null;
  scene.onBeforeRender = _noop;
  scene.onAfterRender = _noop;
  try {
    renderer.autoClear = true;
    renderer.shadowMap.enabled = false;
    renderer.setMRT?.(null);
    if (renderer.userData?.defaultContextNode) renderer.contextNode = renderer.userData.defaultContextNode;
    renderer.setRenderTarget(rt);
    renderer.render(scene, cam);
  } finally {
    for (const g of woken) g.visible = false;
    renderer.setRenderTarget(prevTarget);
    renderer.setMRT?.(prevMrt);
    renderer.contextNode = prevCtx;
    renderer.autoClear = prevAuto;
    renderer.shadowMap.enabled = prevShadows;
    scene.overrideMaterial = prevOverride;
    scene.background = prevBg;
    scene.onBeforeRender = prevBefore;
    scene.onAfterRender = prevAfter;
    for (const o of hidden) o.visible = true;
  }
}

/** The same matrix three's shadow node uses: bias (to 0..1) x projection x view, in the renderer's own convention. */
const SHADOW_BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const shadowMatrix = (cam, out) => out.copy(SHADOW_BIAS).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);

/**
 * Draw the static casters' depth from the sun into `rt`, once, over the whole square. Returns the frame it was drawn
 * in (the sun's camera, the casters' height range), which the near map reuses, or null when there was nothing.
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
  if (!isFinite(yMin)) return null;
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
  drawDepth(renderer, scene, casters, rt, cam);
  // Its render just set the camera's coordinate system, so the matrix is in the renderer's own convention.
  shadowMatrix(cam, U.matrix.value);
  U.texel.value = Math.max(r - l, t - b) / rt.width;
  return { cam, yMin, yMax };
}

/**
 * The near map's frame: the far map's camera pose and depth range, its sides cut to a disc of `radius` metres round
 * a point (at every height the casters reach). The sides keep one size; only their centre moves, in whole texels,
 * so a redraw never shifts a shadow edge.
 */
function nearFrame(frame0, radius, size) {
  const cam = frame0.cam.clone();
  const inv = frame0.cam.matrixWorldInverse;
  const p = new THREE.Vector3();
  let hw = 0, hh = 0;
  const o = new THREE.Vector3(0, (frame0.yMin + frame0.yMax) / 2, 0).applyMatrix4(inv);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    for (const y of [frame0.yMin, frame0.yMax]) {
      p.set(Math.cos(a) * radius, y, Math.sin(a) * radius).applyMatrix4(inv);
      hw = Math.max(hw, Math.abs(p.x - o.x));
      hh = Math.max(hh, Math.abs(p.y - o.y));
    }
  }
  const tx = (2 * hw) / size, ty = (2 * hh) / size;
  return { cam, radius, hw, hh, tx, ty, texel: Math.max(tx, ty), yMid: (frame0.yMin + frame0.yMax) / 2, near: cam.near, far: cam.far, depth: -o.z };
}

/** Redraw the near map round `pos`. */
function drawNearMap(renderer, scene, casters, rt, near, pos, NR, roams = false) {
  const { cam, hw, hh, tx, ty } = near;
  const c = new THREE.Vector3(pos.x, near.yMid, pos.z).applyMatrix4(cam.matrixWorldInverse);
  const cx = Math.round(c.x / tx) * tx, cy = Math.round(c.y / ty) * ty;
  Object.assign(cam, { left: cx - hw, right: cx + hw, bottom: cy - hh, top: cy + hh });
  // A world that runs on past the square: the same depth range, moved to where the player is.
  if (roams) { const d = -c.z - near.depth; cam.near = near.near + d; cam.far = near.far + d; }
  cam.updateProjectionMatrix();
  drawDepth(renderer, scene, casters, rt, cam);
  shadowMatrix(cam, NR.matrix.value);
}
