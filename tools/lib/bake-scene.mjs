/**
 * bake-scene.mjs — a world as the lightmap bake sees it: built headlessly, split into static and live
 * (`src/three/bake/static-set.js`), with its static triangles, the ground's, and the sun and sky it is lit by.
 * Shared by `tools/bake-lightmaps.mjs` and `tools/verify-bake.mjs`, so the fingerprint each computes is the same.
 */
import { installDomShim } from './dom-shim.mjs';
installDomShim({ tier: 'T4' });
const THREE = await import('three');
const { staticMeshes, isGround, worldTriangles, triangleHash, BAKE_SQUARE, partSquare } = await import('../../src/three/bake/static-set.js');

export const BAKE_WORLDS = {
  erebus: ['../../src/three/world.js', 'WorldScene'],
  tallow: ['../../src/three/tallow.js', 'TallowWorld'],
  lanternfall: ['../../src/three/lanternfall.js', 'LanternfallWorld'],
  ligar: ['../../src/three/ligar.js', 'LigarWorld'],
  bellows: ['../../src/three/bellows.js', 'BellowsWorld'],
  ember: ['../../src/three/ember.js', 'EmberReachWorld'],
  mirrowen: ['../../src/three/mirrowen.js', 'MirrowenWorld'],
  kettle: ['../../src/three/kettle.js', 'KettleWorld'],
  teeter: ['../../src/three/teeter.js', 'TeeterWorld'],
  verdigris: ['../../src/three/verdigris.js', 'VerdigrisWorld'],
  brinewire: ['../../src/three/brinewire.js', 'BrinewireWorld'],
  quicklight: ['../../src/three/quicklight.js', 'QuicklightWorld'],
  lodestone: ['../../src/three/lodestone.js', 'LodestoneWorld'],
  thornmere: ['../../src/three/thornmere.js', 'ThornmereWorld'],
  cinderhalo: ['../../src/three/cinderhalo.js', 'CinderHaloWorld'],
  touchstone: ['../../src/three/touchstone.js', 'TouchstoneWorld'],
  // A region of Thornmere, laid as the game lays it and baked over its own square: one entry for each that is built.
  'thornmere-channels': ['../../src/three/thornmere.js', 'ThornmereWorld', 's2-nucleophiles'],
  'thornmere-grove': ['../../src/three/thornmere.js', 'ThornmereWorld', 's3-groups'],
  'thornmere-pools': ['../../src/three/thornmere.js', 'ThornmereWorld', 's4-stereo'],
  'thornmere-rings': ['../../src/three/thornmere.js', 'ThornmereWorld', 's5-rings'],
  'thornmere-snags': ['../../src/three/thornmere.js', 'ThornmereWorld', 's6-spectra'],
  'thornmere-mire': ['../../src/three/thornmere.js', 'ThornmereWorld', 's7-biochem']
};

/** Bump when the bake's method or the manifest's meaning changes, so old bakes are reported stale. */
export const BAKE_VERSION = 2;

/** Occluders reach this far outside the square: a hill that far off still shades the ground at a low sun. */
export const OCCLUDER_MARGIN = 150;

const lum = c => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

/**
 * A material's own colour, linear. One in a scanned skin (`src/three/tallow/skin.js`) keeps only a tint in `color` and says the mean of its
 * picture (`userData.skinMean`, sRGB hex); any other map is taken to darken its colour, as a painted texture's mean is well under it.
 */
function ownColour(mat) {
  const c = mat?.color ? mat.color.clone() : new THREE.Color().setRGB(0.5, 0.5, 0.5);
  if (mat?.userData?.skinMean !== undefined) c.multiply(new THREE.Color(mat.userData.skinMean));
  return [c.r, c.g, c.b];
}
const darkening = mat => (mat?.map && mat.userData?.skinMean === undefined ? 0.6 : 1);

/**
 * A static mesh's diffuse colour for the probes' bounce (linear RGB): the material's colour, times the mean of its
 * vertex colours, darker under a map (a painted texture's mean is well under its colour's; textures are drawn on a
 * canvas and cannot be read headlessly), each channel held to what real surfaces reflect. Ground (`ground`) is held
 * to a luminance of at least GROUND_FLOOR: terrain is coloured by its shader, and a near-black material colour there
 * would make every bounce off anything paler look several times too bright against the open plain's.
 */
export const GROUND_FLOOR = 0.12;
export function albedoRGB(mesh, ground = false) {
  const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  const c = ownColour(mat);
  const vc = mat?.vertexColors && mesh.geometry.attributes.color;
  if (vc) {
    const s = [0, 0, 0];
    const step = Math.max(1, Math.floor(vc.count / 4096));
    let k = 0;
    for (let i = 0; i < vc.count; i += step, k++) { s[0] += vc.getX(i); s[1] += vc.getY(i); s[2] += vc.getZ(i); }
    for (let j = 0; j < 3; j++) c[j] *= s[j] / Math.max(1, k);
  }
  const m = darkening(mat);
  let out = c.map(v => Math.min(0.85, Math.max(0.03, v * m)));
  const l = lum({ r: out[0], g: out[1], b: out[2] });
  if (ground && l < GROUND_FLOOR) out = out.map(v => Math.min(0.85, v * GROUND_FLOOR / Math.max(1e-4, l)));
  return out;
}
const fillRGB = (n, [r, g, b]) => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = r; a[i * 3 + 1] = g; a[i * 3 + 2] = b; } return a; };

/** The world's sun (its shadow-casting directional light, else its brightest one) and its sky (hemisphere). */
export function lightsOf(scene) {
  let sun = null, hemi = null;
  scene.traverse(o => {
    if (o.isDirectionalLight && (!sun || (o.castShadow && !sun.castShadow) || (o.castShadow === sun.castShadow && o.intensity > sun.intensity))) sun = o;
    if (o.isHemisphereLight && (!hemi || o.intensity > hemi.intensity)) hemi = o;
  });
  return { sun, hemi };
}

/** Build `name` headlessly and take what the bake needs. */
export async function bakeScene(name) {
  const [file, cls, part] = BAKE_WORLDS[name];
  const mod = await import(file);
  const world = new mod[cls](null);
  const scene = world.scene;
  let square = BAKE_SQUARE, laid = null;
  if (part) {
    const s = world.country.regions.get(part);
    for (const _ of world.country.lay(s)) void _;
    world.country.reveal(s, true);
    laid = s.near; square = partSquare(s.region);
  }
  scene.updateMatrixWorld(true);
  const meshes = part ? [...staticMeshes(scene), ...staticMeshes(laid, laid)] : staticMeshes(scene);
  const ground = meshes.filter(isGround);
  // Occluders, mesh by mesh, with an albedo per triangle for the bounce: the material's colour, darker under a map
  // (a painted texture's mean is well under its colour's), held to what real surfaces reflect.
  const parts = [], albedos = [], colours = [];
  for (const m of meshes) {
    const t = worldTriangles([m], { square, margin: OCCLUDER_MARGIN });
    if (!t.length) continue;
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    const a = Math.min(0.85, Math.max(0.05, lum(new THREE.Color(...ownColour(mat))) * darkening(mat)));
    parts.push(t);
    albedos.push(new Float32Array(t.length / 9).fill(a));
    colours.push(fillRGB(t.length / 9, albedoRGB(m, isGround(m))));
  }
  const occ = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  const albedo = new Float32Array(occ.length / 9);
  const albedoRgb = new Float32Array(occ.length / 3);
  let o = 0, q = 0;
  parts.forEach((p, i) => {
    occ.set(p, o); albedoRgb.set(colours[i], o / 3); o += p.length;
    albedo.set(albedos[i], q); q += albedos[i].length;
  });
  const groundTris = worldTriangles(ground, { square, margin: 2 });
  // The ground's colour per triangle, for the probes' open-plain reference (what a lone wall on this ground gets).
  const groundParts = ground.map(m => fillRGB(worldTriangles([m], { square, margin: 2 }).length / 9, albedoRGB(m, true)));
  const groundAlbedo = new Float32Array(groundTris.length / 3);
  groundParts.reduce((at, c) => (groundAlbedo.set(c, at), at + c.length), 0);
  const { sun, hemi } = lightsOf(scene);
  return {
    world, scene, square, meshes, ground, occ, albedo, albedoRgb, groundTris, groundAlbedo, sun, hemi, cover: part ? coverBoxesOf({ coverBoxes: world.country.coverFor(part) }) : coverBoxesOf(world),
    hash: triangleHash(occ),
    groundHash: triangleHash(groundTris)
  };
}

/**
 * The world's cover boxes (`lib/cover.js`, `thornmere/cover.js`, Ligar's workings): inside one, the cover mask
 * already takes the sun and the sky away, so the bake leaves those texels neutral rather than darken them twice.
 */
export function coverBoxesOf(world) {
  const raw = world.cover?.boxes ?? world.coverBoxes ?? world.mine?.coverBoxes?.() ?? [];
  return raw.filter(b => b?.min && b?.max).map(b => ({ min: [...b.min], max: [...b.max] }));
}

/** Toward the sun, unit. */
export function sunDirection(sun) {
  sun.updateMatrixWorld(true);
  sun.target.updateMatrixWorld(true);
  const a = new THREE.Vector3().setFromMatrixPosition(sun.matrixWorld);
  const b = new THREE.Vector3().setFromMatrixPosition(sun.target.matrixWorld);
  return a.sub(b).normalize();
}

/** The sun's irradiance over the sky's, as the shaders add them (both are `intensity * color`). */
export function sunToSky(sun, hemi) {
  if (!hemi) return 3;
  return (sun.intensity * lum(sun.color)) / Math.max(1e-3, hemi.intensity * lum(hemi.color));
}

export { BAKE_SQUARE };
