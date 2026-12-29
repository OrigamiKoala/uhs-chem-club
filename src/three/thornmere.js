/**
 * thornmere.js — Thornmere, Learn world 13 (organic chemistry), as a place you walk (T4).
 *
 * A drowned forest of stumps as wide as houses, standing on mounds of hardened pitch in a lake of tar. The walk is the mound tops and
 * the root ridges between them, a zigzag chain that climbs from the landing to the Fifth's gate; six of the mounds carry a room with a
 * Learn bench built into it. Everything lower than the shore is tar, closed by a chain of colliders. Ground, rooms and shore all come
 * from the one plan in `thornmere/site-plan.js`.
 *
 * Round the swamp stand the regions of sites 2 to 7, joined to it and to each other by tracks (`thornmere/map-plan.js`); they are built as
 * the player nears them (`thornmere/country.js`), and an ATV on the pad drives between them (`thornmere/atv.js`).
 *
 * Implements the walkable Learn world contract:
 *   scene, data, colliders, terrainMesh, hasFarTerrain, lampPool,
 *   getTerrainHeight(x, z), benchAnchor(questId), setBenchDeployed(questId, on),
 *   setSiteComplete(questId, complete), update(delta, cameraPos), dispose()
 * and, because it is larger than the others, what the stage asks of a world that has them:
 *   bounds, offLimits(x, z, r), vehicle, aimTargets(), settle(x, z)
 */

import * as THREE from 'three';
import thornmereData from './world-data/thornmere.json' with { type: 'json' };
import { tierAtLeast } from './tier.js';
import { platedMetal, buildMaterial, enableAO, texSize, mergeStatic, consolidateStatic, addWorldVariation } from './materials/pbr-kit.js';
import { loadTexturePack, dressFromPack, dropReplaced, packsAvailable } from './materials/texture-pack.js';
import { allArrived } from './arrivals.js';
import { depotConcrete, haulRoad } from './materials/lodestone-textures.js';
import { crackedPitch, ribbedBark, sailcloth, tarSkin } from './materials/thornmere-textures.js';
import { brickwork, ribbedSheet } from './materials/kettle-textures.js';
import { tarLine } from './thornmere/grime.js';
import { groundLook, groundPhoto, loadGround } from './thornmere/ground-look.js';
import { tarMaterial } from './thornmere/tar-look.js';
import { woodLook, loadWood } from './thornmere/wood-look.js';
import { mossLook, bracketLook } from './thornmere/growth-look.js';
import { burntLook, loadBare } from './thornmere/burnt.js';
import { wornLook, wearAll, padLook } from './thornmere/worn-look.js';
import { Sight } from './thornmere/cull.js';
import { Undergrowth } from './thornmere/undergrowth.js';
import { Forest, leafNoise, loadLeaves } from './thornmere/trees.js';
import { LevelMirror, StillMirror } from './gpu/mirror.js';
import { isWebGPUTier } from './gpu/renderer.js';
import {
  createTmSkyDome, createTmLights, followTmShadow, createTmEnvironment, tmSkyUniforms, followCamera, TMSKY, LAMPS_UP, loadSky, mistFog
} from './thornmere/atmosphere.js';
import { makeThornmereField, buildGround, mapGround } from './thornmere/terrain.js';
import { TAR_LEVEL, coverBoxes, HOST_PLAN, ROOM, hostToWorld, routeTo as swampRoute } from './thornmere/site-plan.js';
import { ARRIVAL, BOUNDS, shoreColliders, wayTo, regionAt, regionOf } from './thornmere/map-plan.js';
import { trackRuts } from './thornmere/ruts.js';
import { Country } from './thornmere/country.js';
import { Atv } from './thornmere/atv.js';
import { createCover } from './thornmere/cover.js';
import { buildLampPost, buildLandingPad, buildCarapaceGate, buildTar, buildPools, buildVista } from './thornmere/plant.js';
import { yawPoint, noise3 } from './ember/kit.js';
import { HOST_BUILDERS } from './thornmere/stations.js';
import { buildWorks, gatherWorks } from './thornmere/works/index.js';
import { LampPool } from './lamp-pool.js';
import { queueTextureUploads } from './gpu/renderer.js';
import { paceShadow, holdShadowUntilAsked } from './shadow-pace.js';
import { attachCrew } from './npc/attach.js';

const FILAMENT = 0xe8a440;
/** Coals: lumps with cold tops, and between them a glow from deep red to yellow. 64 by 64, tiling, half a metre across. */
function emberMap() {
  const N = 64, px = new Uint8Array(N * N * 4), pts = Array.from({ length: 44 }, (_, i) => { const h = k => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }; return [h(1) * N, h(2) * N, h(3)]; });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let a = 1e9, b = 1e9, heat = 0;
    for (const [u, v, h] of pts) { const dx = Math.min(Math.abs(x - u), N - Math.abs(x - u)), dy = Math.min(Math.abs(y - v), N - Math.abs(y - v)), d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; heat = h; } else if (d < b) b = d; }
    const lit = Math.max(0, Math.min(1, noise3(x * 0.11, y * 0.11, 5, 3) * 2.2 - 0.5)), gap = Math.max(0, 1 - (b - a) / 2.6), k = Math.min(1, (gap * gap * 0.75 + heat * heat * heat * 0.8) * lit * (0.7 + 0.6 * noise3(x * 0.6, y * 0.6, 8, 3))), i = (y * N + x) * 4;
    px.set([255 * Math.min(1, k * 1.25), 255 * Math.max(0, k - 0.18) * 0.62, 255 * Math.max(0, k - 0.62) * 0.35, 255], i);
  }
  const t = new THREE.DataTexture(px, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

/** Dirty glass with the sky behind it: 64 by 64, soot gathered at the edges and run down from the top. */
function paneMap() {
  const N = 64, px = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const n = noise3(x * 0.16, y * 0.05, 1, 7) * 0.5 + noise3(x * 0.45, y * 0.3, 2, 9) * 0.3 + noise3(x * 0.06, y * 0.07, 3, 5) * 0.4, k = 255 * Math.max(0.12, Math.min(1, 0.3 + n * 0.8));
    px.set([k * 0.97, k, k * 0.97, 255], (y * N + x) * 4);
  }
  const t = new THREE.DataTexture(px, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.6, 0.35); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

const SELF_TURNED = new Set(['lamp-post', 'landing-pad']);
const SHADOW_FOLLOW_STEP = 2;

/** What must be here before the world is built (`stage.loadWorld` waits for it). */
export const prepare = () => Promise.all([loadSky(), loadLeaves()]);

const BUILDERS = {
  'carapace-gate': buildCarapaceGate
};

export class ThornmereWorld {
  constructor(renderer = null) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.scene.name = 'thornmere';
    this.data = thornmereData;
    this.colliders = [];
    this.disposables = [];
    this.lamps = [];
    this.siteMarkers = new Map();
    this.benchAnchors = new Map();
    this.siteColliders = [];
    this.landmarkNodes = [];
    this.animated = [];
    /** What the tar's mirror leaves out: small things nobody would miss in it (undergrowth). */
    this.unmirrored = [];
    this.elapsed = 0;
    this.benchesOpen = 0;
    this.hasFarTerrain = true;
    this.t4 = tierAtLeast('T4');

    this.field = makeThornmereField();
    this.cover = createCover(14);
    this.coverBoxes = coverBoxes();
    // The realism pass: the round rooms' masks are round (cover.js `round`), a little inside their walls, so the outside of a stump
    // or a ring of piles is lit by the day and only the room within is dark. The fallen trunk and the plate works keep their boxes.
    const ROUND = { 'tapped-stump': 7.5, 'tar-still': 7.5, 'wood-acid-pit': 7.4, 'mirror-vault': 7.9 };
    this.swampCover = this.coverBoxes.map((b, i) => ({ ...b, round: ROUND[Object.values(HOST_PLAN)[i]?.structure] || 0 }));
    // Those two lie at the angle their door faces, so their masks are turned with them: square to the map, the corners stuck out into the day.
    Object.values(HOST_PLAN).forEach((p, i) => { if (!ROUND[p.structure]) this.swampCover[i].yaw = Math.atan2(p.face[0], p.face[1]); });
    this.cover.set(this.swampCover);
    this.siteDone = new Map();
    this.bounds = BOUNDS;

    this.initMaterials();
    this.initLighting();
    this.sky = createTmSkyDome(900);
    this.scene.add(this.sky);
    this.initTerrain();
    this.initLandmarks();
    this.initHosts();
    // The tar works round the six rooms (thornmere/works/).
    this.works = buildWorks(this);
    this.initVista();
    this.country = new Country(this);
    this.offLimits = this.country.blocks;
    this.initLampPool();
    this.bakeStatics();
    this.sight = new Sight();
    this.scene.updateMatrixWorld(true);
    this.scene.add(this.forest.plant());
    this.scene.userData.beforeDraw ||= (renderer, camera) => this.seen(camera);
    // What grows and lies on the ground (thornmere/undergrowth.js): fetched after the world stands, and left out of the tar's mirror.
    if (this.mirror) {
      this.undergrowth = new Undergrowth(this, { own: (...o) => this.own(...o), aniso: 4, onTexture: t => queueTextureUploads(this.renderer, [t]) });
      this.unmirrored.push(this.undergrowth.group);
    }
    this.buildColliders();
    this.enableAmbientOcclusion();
    this.initPacks();
    this.vehicle = new Atv(this);
    // A player who comes without a bench to stand at stands at the foot of the ship's ramp, the ATV in front of them (stage.enterLearnWorld).
    this.arrival = ARRIVAL;
    if (this.renderer) this.country.readyRooms();
    // The people who work here, walking their rounds (`npc/attach.js`, `src/npc/crews/thornmere.js`).
    this.crew = attachCrew(this, 'thornmere');
    // Too small to be made out in the tar.
    if (this.mirror) this.unmirrored.push(...this.scene.children.filter(o => /^works-.*-detail$/.test(o.name)), this.mystery?.group);
    // Plain paint gets its years (worn-look.js): the ATV here, the intro's props .
    if (this.mirror) { wearAll(this.vehicle.group, { mud: 0.8, chips: 0.45, low: 0.8 }); wearAll(this.mystery?.group, { mud: 0.6, chips: 0.5, low: 0.5 }); }
  }

  own(...objs) {
    for (const o of objs) if (o && typeof o.dispose === 'function') this.disposables.push(o);
    return objs[0];
  }

  get ctx() {
    return { M: this.M, own: (...o) => this.own(...o), lamps: this.lamps, t4: this.t4, field: this.field, forest: this.forest };
  }

  enableAmbientOcclusion() {
    const done = new Set();
    this.scene.traverse(o => {
      if (!o.geometry || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      if (!mats.some(m => m && m.aoMap) || done.has(o.geometry)) return;
      done.add(o.geometry);
      if (!o.geometry.attributes.uv1) enableAO(o.geometry);
    });
  }

  initMaterials() {
    const M = {};
    const std = o => new THREE.MeshStandardMaterial(o);
    // A copy of a material sharing its maps (`clone` would push the canvas maps listed in userData through JSON).
    const variant = (m, extra = {}) => { const ud = m.userData; m.userData = {}; const c = m.clone(); m.userData = ud; c.userData = { ...ud }; Object.assign(c, extra); return c; };
    // EVERY REPEAT IS METRIC (the realism pass): the rooms, the gate and the far country lay their uvs in metres
    // (stations.js / plant.js built shapes, trunk.js), so a material's repeat is 1 / its tile in metres and one texel
    // density holds across the world. The bench, the lamp posts and the landing pad keep stock uvs (0..1 a face) and wear
    // the `Stock` materials below at the old repeats.
    const metal = (paint, base, rust, seed, weather, panels = 2, size = 256, repeat = 1 / 1.6) => {
      const m = buildMaterial(platedMetal({ paint, metal: base, rust, panels, seed, weather, size: texSize(size) }), { repeat, roughness: 1.0 });
      m.normalScale.set(1.2, 1.2);
      m.aoMapIntensity = 0.85;
      return m;
    };

    const stone = depotConcrete({ size: texSize(512), seed: 29 });
    M.concrete = buildMaterial(stone, { repeat: 1 / 2.5, roughness: 1.0 });
    M.concreteStock = buildMaterial(stone, { repeat: 1, roughness: 1.0 });
    M.stone = M.concrete;
    M.catwalk = buildMaterial(haulRoad({ size: texSize(512), seed: 13 }), { repeat: 3, roughness: 1.0 });

    // Bark: a 2.15 m tile (the photographed willow's). The procedural ribs are its lower-tier look.
    // Where the photographs come (`initPacks`) nobody sees it, and it is painted at half the size: ten of them took a second and a half.
    const photographed = this.t4 && packsAvailable(this.renderer);
    const bark = (tint, seed, repeat = 1 / 2.15, standIn = photographed) => {
      const m = buildMaterial(ribbedBark({ size: texSize(512) / (standIn ? 2 : 1), seed, tint }), { repeat, roughness: 1.0 });
      m.normalScale.set(1.4, 1.4);
      m.aoMapIntensity = 0.9;
      return m;
    };
    M.bark = bark(['#1c1814', '#57483a', '#786852'], 7);
    M.barkDark = bark(['#141210', '#3a322a', '#55493c'], 11);
    M.root = bark(['#2a241c', '#6e5d48', '#917e62'], 17, 1);
    M.barkShell = bark(['#1a1612', '#4a3e32', '#66584a'], 19, 1);
    M.barkShell.side = THREE.DoubleSide;
    // The same bark on the shapes that bake their own colour (trunk.js): furrows, soaked feet, the dark inside of a hollow.
    M.barkV = variant(M.bark, { vertexColors: true });
    M.barkDarkV = variant(M.barkDark, { vertexColors: true });
    M.rootV = variant(M.root, { vertexColors: true });
    M.barkShellV = variant(M.barkShell, { vertexColors: true });
    // The bark of whole trees (trees.js): grey-brown, flaking, spotted with lichen.
    M.treeBark = bark(['#1f1b17', '#5a5046', '#7c7264'], 37, 1); M.treeBark.vertexColors = true;
    // The same bark for the trees too far off for moss and rain runs to be made out.
    M.treeBarkFar = variant(M.treeBark);
    // Timber (the pit's piles, deck and shelves): grey weathered wood, a 2 m tile; procedural ribs as the grain below 3D On.
    M.timber = bark(['#3a3128', '#6a5a46', '#7d6b55'], 23, 1 / 2);
    M.timberDark = bark(['#231d17', '#463b2f', '#5a4c3c'], 29, 1 / 2);

    // The Tapped Grove's own (regions/grove-*.js): fresh-cut wood and clay that carry their tone in the shape, turf, sailcloth, and resin,
    // which is a thick wet syrup: dark honey, glossy, with a little light in it.
    M.sapwood = variant(M.timber, { vertexColors: true });
    M.clay = variant(M.concrete); M.clay.color.setHex(0xa9714f);
    M.daub = variant(M.concrete, { vertexColors: true }); M.daub.color.setHex(0xcdb58f);
    M.turf = new THREE.MeshStandardMaterial({ map: M.root.map, bumpMap: M.root.map, bumpScale: 2.5, color: 0x8f9a5c, roughness: 1, metalness: 0, vertexColors: true });

    // Charcoal: wood still in its shape, dull black.
    M.char = bark(['#0b0a0a', '#1b1a19', '#2b2a29'], 31);
    // Wood that lightning has been through (burnt.js): the High Snags' trunks, and what is built of them. `burntV` for shapes that bake their
    // own shade, `burnt` for the rest.
    M.burntV = bark(['#15110e', '#4a4038', '#776a5c'], 47); M.burntV.vertexColors = true;
    M.burnt = variant(M.burntV, { vertexColors: false });
    M.steel = metal('#7d8792', '#646e78', '#5c4d3e', 101, 0.4, 2, 512);
    M.darkSteel = metal('#333942', '#444c57', '#4a3d33', 103, 0.5, 4);
    M.rusted = metal('#78523d', '#58483e', '#86482b', 107, 0.8, 3);
    M.benchTop = metal('#7c8c94', '#657680', '#485a64', 109, 0.35, 3, 256, 2);
    M.armour = metal('#8a8672', '#6c6a5e', '#4e4a40', 113, 0.3, 1, 512, 1 / 2);
    M.armourDark = metal('#5e5c50', '#4e4c44', '#3a362e', 117, 0.4, 1, 256, 1 / 2);
    // Stock-uv twins for the bench and the lamp posts and pad (ember/plant.js), at the repeats they always had.
    M.benchDark = metal('#333942', '#444c57', '#4a3d33', 103, 0.5, 4, 256, 2);
    M.steelStock = metal('#7d8792', '#646e78', '#5c4d3e', 101, 0.4, 2, 512, 2);
    M.darkSteelStock = M.benchDark;
    M.rustedStock = metal('#78523d', '#58483e', '#86482b', 107, 0.8, 3, 256, 2);
    // Copper and brass that have stood in the damp: brown over the metal, green where water sat. Metal all over, so no metalness map.
    const aged = (paint, base, green, seed) => { const m = metal(paint, base, green, seed, 0.45, 2, 256, 1 / 1.2); m.metalnessMap = null; m.metalness = 0.85; m.normalScale.set(0.7, 0.7); return m; };
    M.copper = aged('#5a4033', '#86583e', '#566c60', 121);
    M.brass = aged('#6d5a34', '#927845', '#5c5d42', 127);
    // The works' brick and sheet iron (works/): the brick a 1.5 m tile, old and soft-edged, the sheet a 1.8 m one, its ribs up the picture.
    M.brickwork = buildMaterial(brickwork({ size: texSize(512), seed: 61, brick: '#74503f', dark: '#3b2a24', mortar: '#6d675c', soot: 0.5 }), { repeat: 1 / 1.5, roughness: 1.0 });
    M.brick = M.brickwork;
    M.sheet = buildMaterial(ribbedSheet({ size: texSize(512), seed: 67, paint: '#77766e', rust: '#6e4630', weather: 0.7 }), { repeat: 1 / 1.8, roughness: 1.0 });
    // Rope and sacking: coarse, dry, no two lengths one tone.
    M.sack = bark(['#30291f', '#5d503c', '#786a51'], 37, 1 / 0.3, false);
    M.sack.normalScale.set(0.8, 0.8);
    M.canvas = buildMaterial(sailcloth({ size: texSize(512) }), { repeat: 14, roughness: 1.0, vertexColors: true });
    // Old panes seen from inside a hall, with the day behind them: soot-streaked, brighter in the middle of each.
    M.daylit = std({ color: 0x0c0d0d, roughness: 0.35, metalness: 0, emissive: 0xb4bab6, emissiveIntensity: 0.85 });
    M.daylit.emissiveMap = this.own(paneMap());
    // The tar: near black, glossy in its folds and dulled where dust and skin lie on it (thornmere-textures `tarSkin`, a 24 m tile
    // over a disc 1800 m across).
    const skin = this.tarSkin = tarSkin({ size: texSize(512), seed: 41 });
    M.tar = buildMaterial(skin, { repeat: 1800 / 24, roughness: 1.0 });
    M.tar.normalScale.set(0.22, 0.22);
    // Pitch that has set: cast in moulds, skinned over in a pan, spilt.
    M.pitch = buildMaterial(skin, { repeat: 1 / 2.2, roughness: 0.75 });
    M.pitch.normalScale.set(0.9, 0.9);
    M.pitch.envMapIntensity = 0.6;
    // A bed of coals: dark crust, the fire showing in the gaps (its own small map, so a fire is never one flat colour).
    M.ember = std({ color: 0x17110d, roughness: 1, metalness: 0, emissive: 0xffffff, emissiveIntensity: 2.2 });
    M.ember.emissiveMap = this.own(emberMap());
    M.tar.envMapIntensity = 1.1;
    // The same tar where it stands in a pond, and where it moves (regions/channels.js): smaller folds, drawn out along the flow, and maps of
    // its own so that they can slide.
    M.tarPond = buildMaterial(skin, { repeat: 1, roughness: 1.0 });
    M.flow = buildMaterial(skin, { repeat: 1, roughness: 0.85 });
    for (const t of M.flow.userData.surfaceMaps) t.repeat.set(2.4, 0.9);
    M.flow.normalScale.set(0.75, 0.55); M.tarPond.normalScale.set(0.3, 0.3);
    M.flow.envMapIntensity = M.tarPond.envMapIntensity = 1.25;
    // Hanging moss and the shelves of fungus of the green side; the pitch as rock, cut or dug (the ground's own crust, without its ruts).
    M.moss = std({ color: 0x4a4b30, roughness: 1, metalness: 0, side: THREE.DoubleSide });
    M.fungus = std({ color: 0x9a7c52, roughness: 0.8, metalness: 0 });
    // Moss as deep as a hand, and the great brackets (regions/moss.js, thornmere/growth-look.js).
    M.turf = mossLook(std({ color: 0xffffff, roughness: 1, metalness: 0, vertexColors: true })); M.turf.userData.onMap = 0x7d8a45;
    M.bracket = bracketLook(std({ color: 0xffffff, roughness: 0.6, metalness: 0, vertexColors: true }));
    // Rainwater lying in the hollows of the crust: dark, still, a mirror (thornmere/plant.js `buildPools`).
    // Its edge is feathered (vertex alpha), so the crust shows through the shallows.
    M.pool = std({ color: 0x1a1c1e, roughness: 0.03, metalness: 0.0, transparent: true, opacity: 0.8, vertexColors: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    M.pool.envMapIntensity = 2.0;
    M.mirror = std({ color: 0xc4c8cc, roughness: 0.06, metalness: 1.0, envMapIntensity: 0.4 });
    M.amber = std({ color: 0xd98a2b, roughness: 0.45, metalness: 0.25 });
    M.resin = std({ color: 0x68400e, roughness: 0.15, metalness: 0, emissive: 0x3a1c04, emissiveIntensity: 0.16, envMapIntensity: 1.3 });
    // Resin cast on still tar and set (regions/pools.js): deep amber, polished by what it lay on.
    M.pane = std({ color: 0x4c2807, roughness: 0.12, metalness: 0, envMapIntensity: 1.0, emissive: 0x1c0d02, emissiveIntensity: 0.6 });
    M.glass = std({ color: 0xd5dfe8, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.32, depthWrite: false });
    M.glassDark = std({ color: 0x0f1216, roughness: 0.18, metalness: 0.2 });
    M.case = wornLook(std({ color: 0xaeb0a8, roughness: 0.5, metalness: 0.15 }), { mud: 0.35, chips: 0.12, low: 0.2 });
    M.caseDark = wornLook(std({ color: 0x262b33, roughness: 0.55, metalness: 0.4 }), { mud: 0.35, chips: 0.5, low: 0.2 });
    M.lantern = std({ color: 0x5c4a34, emissive: FILAMENT, emissiveIntensity: 1.4, roughness: 0.6 });

    // YEARS OF RAIN (wood-look.js): moss on what faces up or away from the sun, a second bark, dark runs. Sawn timber carries less of it.
    if (this.t4) {
      loadWood(t => queueTextureUploads(this.renderer, [t]), this.renderer?.getMaxAnisotropy?.() || 8);
      for (const m of [M.bark, M.barkV, M.barkDark, M.barkDarkV, M.root, M.rootV]) woodLook(m, { moss: 1, patch: 0.6, wet: 0.4 });
      woodLook(M.treeBark, { moss: 0.9, patch: 0.4, wet: 0.35 });
      for (const m of [M.barkShell, M.barkShellV]) woodLook(m, { moss: 0.35, patch: 0.3, wet: 0.12 });
      for (const m of [M.timber, M.timberDark]) woodLook(m, { moss: 0.7, patch: 0, wet: 0.45 });
      loadBare(t => queueTextureUploads(this.renderer, [t]), this.renderer?.getMaxAnisotropy?.() || 8);
      burntLook(M.burntV, { burn: 0.5, drift: 0.5 }); burntLook(M.burnt, { burn: 0.62, drift: 0.5 });
    }
    // THE TAR LINE (thornmere/grime.js): whatever stands in the lake is black and glossy where the tar has crept up it.
    for (const m of [M.bark, M.barkDark, M.barkV, M.barkDarkV, M.treeBark]) tarLine(m, { reach: 1.1, dark: 0.75, gloss: 0.15 });
    // EVERY BIG SURFACE DRIFTS in tone and roughness (pbr-kit `addWorldVariation`), so no photographed tile reads twice. Bark and
    // plate take no anti-tile (its rotated second sample would cross their grain and seams); the tar does.
    for (const m of [M.bark, M.barkDark, M.barkV, M.barkDarkV, M.root, M.rootV, M.barkShell, M.barkShellV]) addWorldVariation(m, { scale: 6, strength: 0.14, roughShift: 0.08, antiTile: 0, streaks: 0.05 });
    for (const m of [M.timber, M.timberDark]) addWorldVariation(m, { scale: 5, strength: 0.12, roughShift: 0.1, antiTile: 0 });
    for (const m of [M.armour, M.armourDark, M.steel, M.darkSteel, M.rusted]) addWorldVariation(m, { scale: 5, strength: 0.12, roughShift: 0.12, antiTile: 0, streaks: 0.12 });
    for (const m of [M.copper, M.brass]) addWorldVariation(m, { scale: 2.4, strength: 0.2, roughShift: 0.16, antiTile: 0, streaks: 0.12 });
    addWorldVariation(M.brickwork, { scale: 5, strength: 0.2, roughShift: 0.08, antiTile: 0, streaks: 0.2 });
    addWorldVariation(M.sheet, { scale: 4, strength: 0.2, roughShift: 0.14, antiTile: 0, streaks: 0.24 });
    addWorldVariation(M.sack, { scale: 0.7, strength: 0.35, roughShift: 0.03, antiTile: 0 });
    addWorldVariation(M.pitch, { scale: 3, strength: 0.2, roughShift: 0.2, antiTile: 0 });
    for (const m of [M.brickwork, M.concrete, M.rusted, M.darkSteel, M.timber, M.timberDark]) tarLine(m, { reach: 1.1, dark: 0.75, gloss: 0.15 });
    addWorldVariation(M.concrete, { scale: 6, strength: 0.12, roughShift: 0.08, antiTile: 0.5 });
    for (const m of [M.flow, M.tarPond]) addWorldVariation(m, { scale: 14, strength: 0.2, roughShift: 0.14, antiTile: 0 });
    addWorldVariation(M.moss, { scale: 1.6, strength: 0.4, roughShift: 0.05, antiTile: 0 });
    addWorldVariation(M.tar, { scale: 60, strength: 0.25, roughShift: 0.16, antiTile: 0.9 });

    for (const m of new Set(Object.values(M))) {
      this.own(m);
      // Inside a room the sun and the sky do not reach: every lit material carries the cover mask.
      if (m !== M.lantern && m !== M.ember && m !== M.daylit && m !== M.mirror && m !== M.treeBarkFar) this.cover.apply(m);
      for (const t of m.userData?.surfaceMaps || []) this.own(t);
    }
    this.M = M;
    this.lanternMat = M.lantern;
  }

  /**
   * THE PHOTOGRAPHED SURFACES (CC0, `public/textures/thornmere/LICENSE.md`). At 3D On with a renderer, each pack is fetched after the
   * world is built and put into the slots its materials' procedural maps already hold (texture-pack.js), so no program changes and
   * each map is uploaded as it lands; until then, and below 3D On, the procedural maps stay. `scale` = (1 / the photo's tile in
   * metres) / the material's own repeat, so every photo lies at its real size. The grey after each is the material's colour once it
   * wears the photo.
   */
  initPacks() {
    if (!this.t4 || !packsAvailable(this.renderer)) return;
    const M = this.M;
    const sc = (photo, repeat) => (1 / photo) / repeat;
    const barkO = (rep, grey) => [{ scale: sc(2.15, rep), normalScale: 1.25, aoIntensity: 0.9 }, grey];
    const plan = {
      bark: [
        [M.bark, ...barkO(1 / 2.15, 0xe2d8cc)], [M.barkV, ...barkO(1 / 2.15, 0xe2d8cc)],
        [M.char, ...barkO(1 / 2.15, 0x2f2d2c)], [M.burntV, ...barkO(1 / 2.15, 0xffffff)], [M.burnt, ...barkO(1 / 2.15, 0xffffff)], [M.barkDark, ...barkO(1 / 2.15, 0xa69a8e)], [M.barkDarkV, ...barkO(1 / 2.15, 0xa69a8e)]
      ],
      root: [
        [M.root, { scale: [sc(1.0, 1), sc(2.0, 1)], normalScale: 1.2, aoIntensity: 0.9 }, 0xd8ccbc],
        [M.rootV, { scale: [sc(1.0, 1), sc(2.0, 1)], normalScale: 1.2, aoIntensity: 0.9 }, 0xd8ccbc],
        [M.barkShell, { scale: [sc(1.0, 1), sc(2.0, 1)], normalScale: 1.0, aoIntensity: 0.9 }, 0x9a8e80],
        [M.barkShellV, { scale: [sc(1.0, 1), sc(2.0, 1)], normalScale: 1.0, aoIntensity: 0.9 }, 0x9a8e80]
      ],
      plate: [
        [M.steel, { scale: sc(2.0, 1 / 1.6), normalScale: 1.0 }, 0xe4e8ec],
        [M.darkSteel, { scale: sc(2.0, 1 / 1.6), normalScale: 1.0 }, 0xb9bcc0],
        [M.copper, { scale: sc(2.0, 1 / 1.2), normalScale: 0.6, relief: true }],
        [M.brass, { scale: sc(2.0, 1 / 1.2), normalScale: 0.6, relief: true }]
      ],
      rust: [
        // (The photo is fresh orange rust; iron that has stood for years in tar smoke is browner.)
        [M.rusted, { scale: sc(2.2, 1 / 1.6), normalScale: 1.0 }, 0x808b98]
      ],
      planks: [
        [M.timber, { scale: sc(2.0, 1 / 2), normalScale: 1.0, aoIntensity: 0.8 }, 0xe6dccc],
        [M.timberDark, { scale: sc(2.0, 1 / 2), normalScale: 1.0, aoIntensity: 0.8 }, 0x9c9284],
        [M.sapwood, { scale: sc(2.0, 1 / 2), normalScale: 0.7, aoIntensity: 0.7 }, 0xfff4e4]
      ]
    };
    const aniso = this.renderer?.getMaxAnisotropy?.() || 8;
    // Photos other worlds already ship (their folders' LICENSE.md): old soft brick, worn corrugated iron, a worn concrete floor.
    const lent = {
      // The armour is cast: pale metal pitted all over with small spots of rust, no seam in it, so no two plates show the same mark.
      '/textures/lanternfall/plate': [[M.armour, { scale: sc(1.6, 1 / 2), normalScale: 1.1 }, 0x8f8f82], [M.armourDark, { scale: sc(1.6, 1 / 2), normalScale: 1.1 }, 0x5d5c55]],
      '/textures/thornmere/real/oak': [M.treeBark, M.treeBarkFar].map(m => [m, { scale: [1, 0.5], normalScale: 1.4, aoIntensity: 0.9 }, m === M.treeBark ? 0xc9c0b4 : 0xa39c8c]),
      '/textures/verdigris/brick': [[M.brickwork, { scale: 1, normalScale: 1.2, aoIntensity: 0.9 }, 0xb9a89c]],
      '/textures/brinewire/roof': [[M.sheet, { scale: 1, normalScale: 1.1, aoIntensity: 0.9 }, 0x9d9a92]],
      '/textures/kettle/concrete': [[M.concrete, { scale: sc(3.0, 1 / 2.5), normalScale: 1.0, aoIntensity: 0.8 }, 0xb4aea4], [M.daub, { scale: sc(3.0, 1 / 2.5), normalScale: 1.0, aoIntensity: 0.8 }, 0xe6cfa8], [M.clay, { scale: sc(3.0, 1 / 2.5), normalScale: 0.6 }, 0xb87a55]]
    };
    const replaced = new Set();
    Promise.all([...Object.entries(plan), ...Object.entries(lent)].map(([name, mats]) => {
      const cut = name.lastIndexOf('/');
      return loadTexturePack(cut < 0 ? '/textures/thornmere' : name.slice(0, cut), name.slice(cut + 1)).then(pack => {
        if (this._disposed || !pack) return;
        for (const [mat, opts, grey] of mats) {
          if (!mat) continue;
          // `relief`: the photo's dents and scratches only; the material keeps its own colour and shine.
          const made = dressFromPack(mat, opts.relief ? { nor: pack.nor } : pack, { ...opts, renderer: this.renderer, replaced });
          for (const t of made) t.anisotropy = aniso;
          this.own(...made);
          if (grey !== undefined) mat.color.setHex(grey);
        }
      });
    })).then(() => allArrived()).then(() => { if (!this._disposed) dropReplaced(replaced, this.scene, Object.values(this.M)); });
  }

  initLighting() {
    const { key, hemi } = createTmLights({ shadows: this.t4 });
    this.keyLight = key;
    this.scene.add(key, key.target, hemi);
    holdShadowUntilAsked(this.scene, key);
    const amb = this.data.ambience || { fogColor: 0x8f9087, fogNear: 60, fogFar: 420 };
    this.scene.fog = new THREE.Fog(amb.fogColor, amb.fogNear, amb.fogFar);
    if (this.renderer) this.scene.fogNode = mistFog();
    this.scene.background = TMSKY.horizon.clone();
    const env = createTmEnvironment(this.renderer);
    if (env) {
      this.envTarget = env;
      this.scene.environment = env.texture;
      this.scene.environmentIntensity = 1;
    }
  }

  getTerrainHeight(x, z) {
    return this.field.height(x, z);
  }

  initTerrain() {
    const aniso = this.renderer?.getMaxAnisotropy?.() || 8;
    const crust = crackedPitch({ size: texSize(512), seed: 23 });
    // With a renderer the ground is the photographs (ground-look.js), laid by world position; the drawn crust is for the phone and the checks.
    const real = Boolean(this.renderer) && this.t4;
    // The lake mirrors what stands round it: the scene drawn once more from under it, before each frame (stage.js `draw`).
    // A phone, or a browser without WebGPU, keeps the ground, sky and trees, but no mirror, no undergrowth, and full trees only close by.
    const rich = real && isWebGPUTier(this.renderer);
    if (rich) this.mirror = new LevelMirror({ y: TAR_LEVEL, scale: 0.42, every: 2, least: 0.012 });
    if (real) loadGround(t => queueTextureUploads(this.renderer, [t]), aniso)?.then(() => {
      if (this._disposed) return;
      const { turf } = this.M, moss = groundPhoto('moss').clone(); moss.repeat.set(0.6, 0.6); moss.needsUpdate = true; this.own(moss);
      turf.map = turf.bumpMap = moss; turf.color.setRGB(1.55, 1.6, 1.4);
    });
    const make = (coloured, scale, look) => {
      const m = real ? new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }) : buildMaterial(crust, { repeat: 1, roughness: 1.0 });
      m.vertexColors = coloured;
      if (real) { groundLook(m, look); this.cover.apply(m); return this.own(m); }
      m.normalScale.set(1.3, 1.3);
      m.envMapIntensity = 0.5;
      addWorldVariation(m, { scale, strength: 0.14, roughShift: 0.1, antiTile: 0.6 });
      this.cover.apply(m);
      for (const t of m.userData.surfaceMaps || []) { t.anisotropy = aniso; this.own(t); }
      return this.own(m);
    };
    // The foot of every mound is wet black pitch where the lake meets it; the crust drifts in tone over the mound tops; the tracks are
    // rolled into it (ruts.js).
    const pitch = this.groundMaterial = make(true, 9, { mirror: this.mirror });
    tarLine(pitch, { reach: 0.55, dark: 0.55, gloss: 0.1 });
    trackRuts(pitch);
    this.M.bank = make(true, 4, { lift: 3, moss: 0.5, rain: false });
    // Earth the roots of a fallen tree lifted out: no leaves lie on its face.
    this.M.earth = make(true, 4, { lift: 3, moss: 0.5, litter: 0, rain: false });
    this.M.pitchRock = make(false, 6, { rain: false });
    if (!real) this.M.pitchRock.color.setHex(0x5a5044);

    const geo = this.own(buildGround('swamp'));
    this.terrainMesh = new THREE.Mesh(geo, pitch);
    this.terrainMesh.name = 'thornmere-ground';
    this.terrainMesh.userData.phys = 'ground';
    this.terrainMesh.userData.noWeather = true;
    this.terrainMesh.receiveShadow = this.t4;
    this.scene.add(this.terrainMesh);
    const tar = buildTar(this.ctx);
    if (rich) {
      this.mirror.hide = () => [tar, ...this.unmirrored];
      tar.material = this.own(tarMaterial({ mirror: this.mirror, skin: this.tarSkin, still: regionOf('s4-stereo') }));
      this.scene.userData.beforeDraw = (renderer, camera, step = 0) => { leafNoise.value = 0; this.seen(camera); this.mirror.draw(renderer, this.scene, camera); if (!this.picturesWait) this.takePictures(renderer, camera); leafNoise.value = step; };
    }
    this.scene.add(tar);
    if (!real) this.scene.add(buildPools(this.ctx));
  }

  /** Which trees and plants are drawn this frame (thornmere/cull.js). */
  seen(camera) {
    const turned = this.sight.look(camera) || this.forest.stale;
    if (turned) { this.forest.update(this.sight); this.forest.stale = false; }
    this.undergrowth?.look(this.sight, turned);
  }

  /**
   * The polished plates in the mirror vault (site 3) show the place round them, photographed once, a face a call; true when it is done. The
   * stage takes it before the world is shown (`picturesWait`): taken as the player came near, the plates were seen to change, and taken as
   * the ship came down, the whole world was drawn a second time in the frames that had least to spare.
   */
  takePictures(renderer, camera) {
    if (!this.mirror || this.vault?.done) return true;
    if (!this.vault) this.warmPictures(renderer, camera);
    if (!this.vault.warmed) return false;
    // A face a frame, all six behind the loading plate.
    for (let faces = renderer.userData?.unseen?.() ? 6 : 1; faces > 0; faces--) if (this.photograph(renderer, camera)) return true;
    return false;
  }

  /** The shaders the photograph is drawn with (stage.js asks for them with the world's own). */
  warmPictures(renderer, camera, opts = {}) {
    if (!this.mirror || this.vault?.done) return null;
    if (!this.vault) {
      const plan = HOST_PLAN['site-3'];
      const [x, z] = hostToWorld(plan, 1.6, ROOM.cz - 4.2), panes = [];
      this.scene.traverse(o => { if (o.isMesh && o.material === this.M.mirror) panes.push(o); });
      this.vault = this.own(new StillMirror({ at: new THREE.Vector3(x, this.getTerrainHeight(x, z) + 1.9, z), hide: () => panes }));
    }
    return this.vault.warm(renderer, this.scene, camera, opts).finally(() => { this.vault.warmed = true; });
  }

  /** One face of it; true when it is done. */
  photograph(renderer, camera) {
    // It looks every way at once, so nothing may be left out while it does.
    this.sight.all = this.forest.stale = true;
    this.seen(camera);
    const done = this.vault.draw(renderer, this.scene);
    this.sight.all = false; this.forest.stale = true;
    if (!done) return false;
    Object.assign(this.M.mirror, { envMap: this.vault.texture, envMapIntensity: 1, roughness: 0.03 });
    this.M.mirror.needsUpdate = true;
    return true;
  }

  /** The far country: merged once, apart from the pump beams, which nod. */
  initVista() {
    // Every whole tree in Thornmere, near or far, is an instance of one of a few grown ones (trees.js).
    this.forest = new Forest({ wood: this.M.treeBark, woodFar: this.M.treeBarkFar, burnt: this.M.burntV, own: (...o) => this.own(...o), cast: Boolean(this.mirror), ...(this.mirror ? {} : { full: this.t4 && this.renderer ? 35 : 0 }), onTexture: this.renderer ? t => queueTextureUploads(this.renderer, [t]) : null });
    const { group, movers } = buildVista(this.ctx);
    mergeStatic(group, { keep: ['color'] });
    group.userData.noMerge = true;
    this.scene.add(group);
    this.vista = group;
    this.vistaMovers = movers;
  }

  initLandmarks() {
    const ctx = this.ctx;
    // The lamp posts and the pad are Ember's (stock uvs): they wear the stock-repeat twins of the metric materials.
    const M = this.M;
    const stock = { ...ctx, M: { ...M, steel: M.steelStock, darkSteel: M.darkSteelStock, rusted: M.rustedStock, concrete: M.concreteStock } };
    let seed = 1;
    let posts = 0;
    for (const lm of this.data.landmarks) {
      if (lm.minTier === 'T4' && !tierAtLeast('T4')) continue;
      const y = this.getTerrainHeight(lm.pos[0], lm.pos[2]);
      let node = null;
      if (lm.asset === 'lamp-post') node = buildLampPost(stock, posts++);
      else if (lm.asset === 'landing-pad') node = buildLandingPad(stock, this.field);
      else if (BUILDERS[lm.asset]) node = BUILDERS[lm.asset](ctx, lm, seed++);
      if (!node) continue;
      node.position.set(lm.pos[0], lm.asset === 'landing-pad' ? 0 : y, lm.pos[2]);
      if (!SELF_TURNED.has(lm.asset)) node.rotation.y = lm.rotY || 0;
      node.name = `${lm.asset}@${lm.pos[0]},${lm.pos[2]}`;
      if (lm.asset === 'landing-pad') { node.userData.phys = 'ground'; if (this.t4) node.traverse(o => { if (o.material?.map?.isCanvasTexture) padLook(o.material); }); }
      this.scene.add(node);
      this.landmarkNodes.push({ lm, node });
      if (node.userData.animate) this.animated.push(node);
    }
  }

  siteFacing(site) {
    const ax = (site.approachPos?.[0] ?? site.pos[0]) - site.pos[0];
    const az = (site.approachPos?.[2] ?? site.pos[2]) - site.pos[2];
    return Math.hypot(ax, az) < 0.01 ? 0 : Math.atan2(ax, az);
  }

  initHosts() {
    for (const site of this.data.sites.filter(s => !s.region)) {
      const build = HOST_BUILDERS[site.id];
      if (!build) continue;
      const host = build(this);
      const g = host.group;
      g.position.set(site.pos[0], this.getTerrainHeight(site.pos[0], site.pos[2]), site.pos[2]);
      g.rotation.y = this.siteFacing(site);
      this.scene.add(g);

      this.siteMarkers.set(site.questId, { site, group: g, indicator: host.bench.indicator });
      this.registerBenchAnchor(site, g, host.bench, host.benchLocal);

      const cos = Math.cos(g.rotation.y), sin = Math.sin(g.rotation.y);
      const at = (lx, lz) => [g.position.x + lx * cos + lz * sin, g.position.z - lx * sin + lz * cos];
      for (const c of host.colliders) {
        if (c.r !== undefined) {
          const [x, z] = at(c.lx, c.lz);
          this.siteColliders.push({ x, z, radius: c.r });
          continue;
        }
        const long = Math.max(c.hw, c.hd), short = Math.min(c.hw, c.hd);
        const n = Math.max(1, Math.ceil((long * 2) / (short * 1.3)));
        const step = n > 1 ? (long * 2 - short * 2) / (n - 1) : 0;
        for (let i = 0; i < n; i++) {
          const o = n > 1 ? -long + short + i * step : 0;
          const [x, z] = c.hw >= c.hd ? at(c.lx + o, c.lz) : at(c.lx, c.lz + o);
          this.siteColliders.push({ x, z, radius: short });
        }
      }
    }
  }

  registerBenchAnchor(site, group, bench, local) {
    const cos = Math.cos(group.rotation.y), sin = Math.sin(group.rotation.y);
    const [lx, ly, lz] = local;
    this.benchAnchors.set(site.questId, {
      siteId: site.id,
      position: [group.position.x + lx * cos + lz * sin, group.position.y + (ly || 0), group.position.z - lx * sin + lz * cos],
      rotationY: group.rotation.y,
      topY: group.position.y + (ly || 0) + bench.topY,
      dormant: bench.dormant,
    });
  }

  setBenchDeployed(questId, deployed) {
    if (deployed) this.vehicle?.halt();
    const anchor = this.benchAnchors.get(questId);
    if (anchor?.dormant) anchor.dormant.visible = !deployed;
    if (anchor) {
      if (deployed && !anchor.open) this.benchesOpen++;
      if (!deployed && anchor.open) this.benchesOpen--;
      anchor.open = deployed;
    }
  }

  benchAnchor(questId) {
    return this.benchAnchors.get(questId) || null;
  }

  /**
   * The guide's way to a bench from where the player stands. Inside the swamp it is the plan's route (ridge, round the mound's edge, in
   * through the door), joined at the point of it nearest the player, so the arrow never points across the tar or through a wall. To or
   * from anywhere else it is the shortest way along the paths and tracks (`map-plan.js` `wayTo`).
   */
  routeTo(siteId, fromPos, toPos = null) {
    const site = this.data.sites.find(s => s.id === siteId);
    if (!site) return null;
    const from = Array.isArray(fromPos) ? fromPos : [fromPos.x, fromPos.z];
    const end = way => { if (way && toPos) way[way.length - 1] = [toPos[0], toPos[toPos.length - 1]]; return way; };
    const R = site.region ? null : swampRoute(siteId);
    if (!R) return end(wayTo(siteId, from));
    let best = { d: Infinity, i: 0, p: R[0] };
    for (let i = 0; i < R.length - 1; i++) {
      const [ax, az] = R[i]; const [bx, bz] = R[i + 1];
      const L2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1;
      const t = Math.max(0, Math.min(1, ((from[0] - ax) * (bx - ax) + (from[1] - az) * (bz - az)) / L2));
      const p = [ax + (bx - ax) * t, az + (bz - az) * t];
      const d = Math.hypot(from[0] - p[0], from[1] - p[1]);
      if (d < best.d) best = { d, i, p };
    }
    // Off the swamp's own ground (a track, a region) the straight line to its path would cross tar.
    if (best.d > 26 || regionAt(from[0], from[1], 0)) return end(wayTo(siteId, from));
    return end([[from[0], from[1]], best.p, ...R.slice(best.i + 1)]);
  }

  /** What [E] can do out here besides the benches: a shut gate's notice, and the ATV. */
  aimTargets() { return [...this.country.aimTargets(), ...this.vehicle.aimTargets()]; }
  setGates(state) { this.country.setGates(state); }

  /** For the flat map's baker: every finished region laid and drawn, its gates open, and the ATV (which moves) taken off the ground. */
  layForMap() {
    this.vehicle.group.visible = false;
    for (const d of this.vehicle.discs) this.colliders.splice(this.colliders.indexOf(d), 1);
    this.setGates(Object.fromEntries([...this.country.regions.keys()].map(id => [id, { open: true, line: '' }])));
    for (const s of this.country.regions.values()) if (s.region.built) { for (const _ of this.country.lay(s)) void _; this.country.reveal(s, true); }
  }
  mapGround(x, z) { return mapGround(x, z); }
  /** Someone is about to be stood at (x, z): what is there must be there. */
  settle(x, z) { this.vehicle?.halt(); this.country.settle(x, z); }

  setSiteComplete(questId, complete) {
    // Kept for a region that is not built now: its lamps are set when it is.
    this.siteDone.set(questId, complete);
    const marker = this.siteMarkers.get(questId);
    if (!marker?.indicator) return;
    marker.indicator.material.emissiveIntensity = complete ? 1.7 : 0;
    marker.indicator.material.color.setHex(complete ? FILAMENT : 0x4a4038);
  }

  initLampPool() {
    this.lampPool = new LampPool(this.scene, 3, { renderer: this.renderer });
    this.scene.updateMatrixWorld(true);
    for (const mark of this.lamps) {
      this.lampPool.add({ ...mark.userData.lamp, intensity: mark.userData.lamp.intensity * LAMPS_UP, position: mark.getWorldPosition(new THREE.Vector3()) });
    }
    this.country.holdLamps(this.lampPool);
  }

  bakeStatics() {
    const bake = (group) => {
      group.traverse(o => { if (o !== group && (o.userData.phys || o.userData.openShell)) o.userData.noMerge = true; });
      // The bark's baked colour (trunk.js) rides through the merge.
      mergeStatic(group, { keep: ['color'] });
    };
    for (const anchor of this.benchAnchors.values()) {
      const dormant = anchor.dormant;
      if (!dormant) continue;
      dormant.userData.noMerge = false;
      bake(dormant);
      dormant.userData.noMerge = true;
    }
    // Twenty lamp posts are one thing to draw, not eighty.
    const posts = new THREE.Group();
    posts.name = 'lamp-posts';
    for (const { lm, node } of this.landmarkNodes) if (lm.asset === 'lamp-post') posts.add(node);
    this.scene.add(posts);
    this.worksDrawn = gatherWorks(this, this.works);
    for (const node of [...this.scene.children]) {
      if (!node.isGroup || node.userData.partBoxes || node.userData.noMerge || node.userData.phys) continue;
      bake(node);
    }
    this.staticMerge = this.renderer ? consolidateStatic(this.scene, { keep: ['color'] }) : null;
    const owned = new Set(this.disposables);
    this.scene.traverse(o => {
      const g = o.userData.ownGeometry;
      if (g && !owned.has(g)) { owned.add(g); this.own(g); }
    });
  }

  buildColliders() {
    for (const { lm, node } of this.landmarkNodes) {
      const rot = node.rotation.y;
      for (const c of node.userData.colliders || []) {
        const [dx, dz] = yawPoint(c.x, c.z, rot);
        this.colliders.push({ x: lm.pos[0] + dx, z: lm.pos[2] + dz, radius: c.r });
      }
    }
    for (const c of this.siteColliders) this.colliders.push(c);
    // The shore: a chain round every mound and ridge, so nobody walks into the tar.
    this.shore = shoreColliders();
    for (const c of this.shore) this.colliders.push(c);
  }

  update(delta, cameraPos) {
    this.crew?.update(delta, cameraPos);
    this.elapsed += delta;
    tmSkyUniforms.uTmTime.value = this.elapsed;
    for (const node of this.animated) node.userData.animate(this.elapsed);
    // The beam engine turns while someone is near enough to see it.
    const eng = this.works?.[1];
    if (eng && cameraPos && Math.hypot(cameraPos.x - eng.g.position.x, cameraPos.z - eng.g.position.z) < 60) eng.animate(this.elapsed);
    for (const b of this.vistaMovers || []) b.rotation.x = Math.sin(this.elapsed * 0.5 + b.userData.phase) * 0.22;
    if (cameraPos) {
      this.country.update(delta, cameraPos);
      this.undergrowth?.update(cameraPos);
      this.vehicle.update(delta, cameraPos);
      followCamera(this.sky, cameraPos);
      const moved = followTmShadow(this.keyLight, cameraPos, SHADOW_FOLLOW_STEP);
      paceShadow(this.keyLight, moved, { live: this.benchesOpen > 0 && this.benchMoving !== false, every: 30 });
      this.lampPool?.update(cameraPos);
    }
    this.lanternMat.emissiveIntensity = 1.35 + Math.sin(this.elapsed * 1.3) * 0.1;
  }

  dispose() {
    this._disposed = true;
    this.mirror?.dispose();
    this.vehicle.dispose();
    this.country.dispose();
    this.crew?.dispose();
    this.crew = null;
    this.envTarget?.dispose();
    for (const d of this.disposables) {
      try { d.dispose(); } catch (e) { /* already freed */ }
    }
    this.disposables = [];
    this.scene.clear();
    this.siteMarkers.clear();
    this.benchAnchors.clear();
    this.colliders = [];
    this.lamps = [];
    this.animated = [];
  }
}
