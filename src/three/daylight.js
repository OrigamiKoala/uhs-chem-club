/**
 * daylight.js — each world's sun and sky set to the balance a real sky gives, from what its sky actually sends.
 *
 * WHAT WAS WRONG. Every world lit its scenery from the sky twice: once by its environment map (the world's own sky
 * dome, rendered into a cube: blue above, bright round the sun, the ground below the horizon) and again by a
 * HemisphereLight whose sky colour stood for the same sky. Together the sky gave a face in shade nearly as much
 * light as the sun gave a face turned to it (a sun-to-sky ratio of 1.3 to 2), where a clear day outdoors is about
 * 5: a face in shade is several times darker than one in sun, and a shadow on the ground is a clear, cool shape.
 * Hand "realism passes" kept nudging single numbers (sun up a little, fill down a little) without the sum ever
 * changing much, so faces in sun and in shade read as one flat tone, which is the first thing that makes a render
 * look like a render.
 *
 * WHAT THIS DOES, once per world when it is built (stage.warmWorld):
 *   1. MEASURE. A white, matte, upward-facing square is drawn lit by the world's environment map alone into a tiny
 *      linear target and read back: the light the sky (map) gives the ground. The hemisphere light's share is
 *      worked out from its colour and intensity, the sun's from its own.
 *   2. TAKE OUT THE SKY'S DOUBLE. The hemisphere's SKY colour is cut so the sky's total meets the world's ratio
 *      (`RATIO`, by its weather). Its GROUND colour is kept: that half stands for light bounced up off the sunlit
 *      ground, which the environment map does not carry at its true strength, and it keeps undersides readable.
 *   3. IF THE MAP ALONE IS STILL TOO BRIGHT for the ratio, the sun is raised (at most `SUN_MAX` times) rather than the
 *      map dimmed, so a metal surface still reflects the sky the player can see.
 *   4. EXPOSURE. Shade is meant to come out darker, but the scene as a whole should not: the world's exposure is
 *      raised by part of what the sky lost on a face in shade, and lowered where a raised sun would otherwise make a
 *      sunlit face more than 10% brighter than before (`world.daylight.gain`, read by stage.exposureFor).
 * Every change is to a light's intensity or colour (uniforms): nothing is rebuilt.
 *
 * Nothing here runs without a renderer (the Node checks build worlds with none), and nothing fails dark: if the
 * measurement cannot be made, the world keeps its lights as they were.
 */

import * as THREE from 'three';
import { RenderTarget } from 'three/webgpu';

/** Sun-to-sky ratio by world: a face square to the sun against a face looking straight up at the sky alone. */
export const RATIO = Object.freeze({
  // Clear air, a strong sun.
  bellows: 5.0,      // above the cloud sea, high white sun, deep sky
  quicklight: 4.5,
  teeter: 4.0,
  brinewire: 4.0,
  cinderhalo: 4.0,
  // Haze, dust or a veil over the sun: softer shade.
  erebus: 3.5,       // dust-reddened low sun
  ligar: 1.5,        // the sun is 11 degrees up, dimmed by its long way through the dust, under a sky still bright
  mirrowen: 3.5,     // low morning sun through pale haze
  kettle: 3.5,
  ember: 1.7,        // high cloud and the caldera's own fume over the sun
  tallow: 4.2,       // the veil softens the sun
  verdigris: 3.0,    // damp sky
  lodestone: 3.0,    // late afternoon sun through dust
  touchstone: 2.7,   // mid-morning, a sky full of bright fair-weather cloud, pale gravel and stone throwing light back
  // Overcast: most of the light is the cloud itself.
  thornmere: 1.9
  // lanternfall: no sun, an aurora sky; left as built.
});

/**
 * How far the sun may be raised (step 3), the least of the hemisphere's intensity that is kept (step 2),
 * the lowest fraction of the built environmentIntensity kept (so metals still reflect the sky cleanly),
 * and the maximum ground-to-sky luminance ratio on the hemisphere light (so undersides are never brighter
 * from below than from the sky above).
 */
const SUN_MAX = 1.25;
const HEMI_MIN = 0.22;
const ENV_MIN_SCALE = 0.6;
const ENV_FLOOR = 0.3;
const GROUND_SKY_MAX = 0.72;
/** Share of the sky lost on a face in shade that the exposure gives back (step 4), and its bounds. */
const GIVE_BACK = 0.28;
const SUNLIT_MAX = 1.05;
const GAIN_MIN = 0.85;
const GAIN_MAX = 1.18;

const LUM = c => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

/** The world's sun (its shadow-casting directional light, else its brightest) and hemisphere light. */
function findLights(scene) {
  let sun = null, hemi = null;
  scene.traverse(o => {
    if (o.isDirectionalLight && (!sun || (o.castShadow && !sun.castShadow) || (o.castShadow === sun.castShadow && o.intensity > sun.intensity))) sun = o;
    if (o.isHemisphereLight && !hemi) hemi = o;
  });
  return { sun, hemi };
}

/**
 * The light an environment map gives a white matte face looking up, in the units a light of intensity I gives a
 * face square to it (I / pi): drawn and read back. Resolves to a number, or null.
 */
let probe = null;
async function measureSky(renderer, envTexture) {
  if (!probe) {
    const scene = new THREE.Scene();
    // No specular at all: only the diffuse light from the map is wanted.
    const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, metalness: 0, specularIntensity: 0 });
    mat.name = 'daylight-probe';
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    quad.rotation.x = -Math.PI / 2;
    quad.frustumCulled = false;
    scene.add(quad);
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    cam.position.set(0, 5, 0);
    cam.up.set(0, 0, -1);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld(true);
    const rt = new RenderTarget(4, 4, { type: THREE.FloatType, depthBuffer: true });
    probe = { scene, cam, rt };
  }
  const { scene, cam, rt } = probe;
  scene.environment = envTexture;
  scene.environmentIntensity = 1;
  const prevTarget = renderer.getRenderTarget(), prevMrt = renderer.getMRT();
  const prevCtx = renderer.contextNode, prevAuto = renderer.autoClear, prevShadows = renderer.shadowMap?.enabled;
  try {
    renderer.setMRT(null);
    if (renderer.userData?.defaultContextNode) renderer.contextNode = renderer.userData.defaultContextNode;
    renderer.autoClear = true;
    if (renderer.shadowMap) renderer.shadowMap.enabled = false;
    renderer.setRenderTarget(rt);
    renderer.render(scene, cam);
  } finally {
    renderer.setRenderTarget(prevTarget);
    renderer.setMRT(prevMrt);
    if (prevCtx !== undefined) renderer.contextNode = prevCtx;
    if (prevAuto !== undefined) renderer.autoClear = prevAuto;
    if (renderer.shadowMap && prevShadows !== undefined) renderer.shadowMap.enabled = prevShadows;
  }
  const px = await renderer.readRenderTargetPixelsAsync(rt, 0, 0, 4, 4);
  scene.environment = null;
  if (!px || !px.length) return null;
  let sum = 0;
  for (let i = 0; i < 16; i++) sum += 0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2];
  const v = sum / 16;
  return Number.isFinite(v) && v > 0 ? v : null;
}

/**
 * Balance `world`'s daylight (see the header). Resolves to `world.daylight` ({ ratioWas, ratio, sunScale,
 * hemiSky, gain }), or null when the world is left as built.
 */
export async function balanceDaylight(world, renderer, key) {
  const scene = world?.scene;
  const target = RATIO[key];
  if (!scene || !renderer || !target || world.daylight) return world?.daylight || null;
  const { sun, hemi } = findLights(scene);
  if (!sun || !scene.environment) return null;
  let skyMap;
  try {
    skyMap = await measureSky(renderer, scene.environment);
  } catch (e) {
    console.warn(`daylight for ${key} not measured; lights stay as built:`, e?.message || e);
    return null;
  }
  if (skyMap === null) return null;

  // All in the units of I / pi on a white face.
  const PI = Math.PI;
  const D = sun.intensity * LUM(sun.color) / PI;
  const envI0 = scene.environmentIntensity ?? 1;
  const envPart0 = skyMap * envI0;
  const hemiPart0 = hemi ? hemi.intensity * LUM(hemi.color) / PI : 0;
  const S = envPart0 + hemiPart0;
  const ratioWas = D / S;
  // Never let a hemisphere light be brighter from below than from above: the probe grid and ground lightmap
  // already carry physically ray-traced ground bounce, so an inverted groundColor turns undersides into uplights.
  if (hemi) {
    const skyL = LUM(hemi.color), gndL = LUM(hemi.groundColor);
    if (skyL > 1e-4 && gndL > skyL * GROUND_SKY_MAX) {
      hemi.groundColor.multiplyScalar((skyL * GROUND_SKY_MAX) / gndL);
    }
  }
  if (ratioWas >= target) {
    world.daylight = { ratioWas, ratio: ratioWas, sunScale: 1, hemiScale: 1, envScale: 1, gain: 1 };
    return world.daylight;
  }

  // Step 2a: scale the hemisphere's INTENSITY down (sky and ground together, never crushing only sky) so the
  // hemisphere acts as gentle secondary fill rather than doubling the sky dome's PMREM.
  let hemiScale = 1;
  const want = D / target;
  if (hemiPart0 > 0) hemiScale = THREE.MathUtils.clamp((want - envPart0) / hemiPart0, HEMI_MIN, 1);
  const hemiPart = hemiPart0 * hemiScale;

  // Step 2b: if the environment map alone still overwhelms shadows (the sky dome's bright sun disc is blurred into
  // the PMREM diffuse irradiance), gently trim environmentIntensity before boosting the sun, keeping metals crisp.
  let envScale = 1;
  if (envPart0 + hemiPart > want && envPart0 > 0) {
    const minScale = Math.max(ENV_MIN_SCALE, Math.min(1, ENV_FLOOR / Math.max(envI0, 1e-4)));
    envScale = THREE.MathUtils.clamp((want - hemiPart) / envPart0, minScale, 1);
  }
  const envPart = envPart0 * envScale;
  const S2 = envPart + hemiPart;

  // Step 3: close any remaining gap with a modest sun boost (capped at SUN_MAX so ACES highlights never bleach).
  const sunScale = THREE.MathUtils.clamp((target * S2) / D, 1, SUN_MAX);
  if (hemi) hemi.intensity *= hemiScale;
  scene.environmentIntensity = envI0 * envScale;
  sun.intensity *= sunScale;

  // Step 4: a face in shade lost S - S2 of S; give a small part back through exposure without bleaching sunlit faces.
  const sunlitCap = SUNLIT_MAX * (D + S) / (D * sunScale + S2);
  const gain = THREE.MathUtils.clamp(Math.min(Math.pow(S / S2, GIVE_BACK), sunlitCap), GAIN_MIN, GAIN_MAX);
  world.daylight = { ratioWas, ratio: (D * sunScale) / S2, sunScale, hemiScale, envScale, gain };
  return world.daylight;
}
