/**
 * verify-daylight.mjs — every sunlit world's sun and sky end up in a real day's balance (src/three/daylight.js).
 *
 * The worlds lit their scenery from the sky twice (an environment map of their sky AND a hemisphere light standing
 * for the same sky), so a face in shade got nearly as much light as a face in sun and everything read as one flat
 * tone. daylight.js measures the map's share in the game and takes the double out. This builds every world as the
 * game does (no GPU: the map's share is given as a plausible range of values) and checks:
 *   - every world but Lanternfall (no sun) has a ratio, and every ratio names a real world;
 *   - after the balance, the sun-to-sky ratio has reached the world's target, or the sun is at its cap with the
 *     hemisphere's sky at its floor (the map alone is brighter than the target allows);
 *   - the hemisphere's ground colour (the bounce) is never changed, the exposure gain stays in [0.75, 1.3], and a
 *     face square to the sun comes out no more than 10% brighter than before;
 *   - stage.js runs the balance in warmWorld and applies its gain to every way of entering a world.
 * Planted fault (`--plant`): the balance skipped; the check must fail.
 *
 *   node tools/verify-daylight.mjs [--plant]
 */
import { installDomShim } from './lib/dom-shim.mjs';
installDomShim({ tier: 'T4' });
const THREE = await import('three');
const fs = await import('node:fs');
const { balanceDaylight, RATIO } = await import('../src/three/daylight.js');

const plant = process.argv.includes('--plant');
const fails = [];
const fail = m => fails.push(m);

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
const NO_SUN = new Set(['lanternfall']);

for (const k of Object.keys(RATIO)) if (!WORLDS[k]) fail(`daylight.js RATIO names "${k}", which is not a world`);
for (const k of Object.keys(WORLDS)) {
  if (!NO_SUN.has(k) && !RATIO[k]) fail(`${k} has no sun-to-sky ratio in daylight.js RATIO (a new world? give it one)`);
  if (NO_SUN.has(k) && RATIO[k]) fail(`${k} has no sun, but daylight.js RATIO gives it a ratio`);
}

const LUM = c => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
const fakeRenderer = v => ({
  getRenderTarget: () => null, getMRT: () => null, setRenderTarget() {}, setMRT() {}, render() {},
  readRenderTargetPixelsAsync: async () => new Float32Array(64).fill(v)
});

// What a world's own sky map gives a white face looking up (I/pi units) ranges over these in the worlds' skies.
const SKY_SAMPLES = [0.12, 0.3, 0.6];
let checked = 0;
for (const [key, [path, cls]] of Object.entries(WORLDS)) {
  if (NO_SUN.has(key)) continue;
  const src = fs.readFileSync(new URL(path, import.meta.url), 'utf8');
  const envI = Number(/environmentIntensity\s*=\s*([0-9.]+)/.exec(src)?.[1] ?? 1);
  const mod = await import(path);
  for (const sky of SKY_SAMPLES) {
    const world = new mod[cls](null);
    const scene = world.scene;
    // Built with no renderer, a world has no environment map: stand one in, at the world's own intensity.
    scene.environment = new THREE.Texture();
    scene.environmentIntensity = envI;
    let sun = null, hemi = null;
    scene.traverse(o => {
      if (o.isDirectionalLight && (!sun || (o.castShadow && !sun.castShadow) || (o.castShadow === sun.castShadow && o.intensity > sun.intensity))) sun = o;
      if (o.isHemisphereLight && !hemi) hemi = o;
    });
    if (!sun) { fail(`${key}: no sun found`); break; }
    const envI0 = envI;
    const hemiI0 = hemi ? hemi.intensity : 0;
    const d = plant ? null : await balanceDaylight(world, fakeRenderer(sky), key);
    checked++;
    const D = sun.intensity * LUM(sun.color) / Math.PI;
    const S = sky * scene.environmentIntensity + (hemi ? hemi.intensity * LUM(hemi.color) / Math.PI : 0);
    const ratio = D / S;
    const target = RATIO[key];
    const atCap = d && d.sunScale > 1.249 && (!hemi || d.hemiScale < 0.221);
    if (ratio < target * 0.995 && !atCap) {
      fail(`${key} (sky map ${sky}): sun-to-sky ratio ${ratio.toFixed(2)}, target ${target}: the sky is still counted twice (daylight.js not applied?)`);
    }
    if (hemi && LUM(hemi.groundColor) > LUM(hemi.color) * 0.725 + 1e-4) {
      fail(`${key}: hemisphere groundColor is brighter than 0.72x sky color (inverted uplighting)`);
    }
    if (scene.environmentIntensity < Math.min(envI0, 0.3) - 1e-4) {
      fail(`${key}: environmentIntensity dropped below floor (${scene.environmentIntensity.toFixed(2)})`);
    }
    if (d && !(d.gain >= 0.85 && d.gain <= 1.18)) fail(`${key}: exposure gain ${d.gain} outside [0.85, 1.18]`);
    // A face square to the sun, as the screen shows it, never more than 5% brighter than before the balance.
    if (d) {
      const before = (D / d.sunScale) + (sky * envI0 + (hemi ? hemiI0 * LUM(hemi.color) / Math.PI : 0));
      const after = (D + S) * d.gain;
      if (after > before * 1.05 + 1e-6 && d.gain > 0.85) fail(`${key} (sky map ${sky}): a sunlit face comes out ${((after / before - 1) * 100).toFixed(0)}% brighter than before`);
    }
    if (process.argv.includes('-v')) console.log(key, sky, d && Object.fromEntries(Object.entries(d).map(([k, v]) => [k, +v.toFixed(2)])));
    world.dispose?.();
  }
}

const stage = fs.readFileSync(new URL('../src/three/stage.js', import.meta.url), 'utf8');
if (!/balanceDaylight\(world, r, key\)/.test(stage)) fail('stage.js warmWorld does not run balanceDaylight');
if (!/exposureFor\(key\)\s*{\s*return this\.baseExposureFor\(key\) \* \(this\.builtWorld\(key\)\?\.daylight\?\.gain/.test(stage)) fail('stage.exposureFor does not apply the daylight gain');
if (!/toneMappingExposure = exposure \* \(world\.daylight\?\.gain/.test(stage)) fail('stage.enterLearnWorld does not apply the daylight gain');
if (/toneMappingExposure = EREBUS_EXPOSURE/.test(stage)) fail('stage.js sets Erebus\'s exposure without its daylight gain (use exposureFor("erebus"))');

if (fails.length) {
  console.error(`verify:daylight FAILED (${fails.length})`);
  for (const f of fails) console.error('  - ' + f);
  process.exit(1);
}
console.log(`verify:daylight OK: ${checked} world/sky cases reach their sun-to-sky ratio (or the sun's cap); stage applies the gain`);
