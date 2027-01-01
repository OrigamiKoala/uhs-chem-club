/**
 * lanternfall.js — Lanternfall, Learn world 02, as a place you walk (T4).
 *
 * A glacier tongue ends in an ice cliff on a frozen lake under a permanent aurora. The expedition works round the lake's
 * shore and over the glacier: a walk climbs the east ablation valley between the moraine and the ice, crosses the
 * glacier above the snout, and comes down the west valley past a nunatak and an erratic to the south shore and the pad.
 * The twelve benches of "Light and Electrons" are in rooms off that walk: two caves under the shore's pressure ridges on
 * the lake ice, a vault in the moraine under an aurora mast, a meltwater cave in the glacier's margin, the drilling
 * crawler's hall, the records tent at the bottom of a crevasse and its annexe cut into the ice, a chamber in the
 * nunatak under its tower, a room under the erratic, the observatory's dome, and two laboratories
 * past AP (`lanternfall/lab-rooms.js`): a vault of spectrum lamps and a store of the elements.
 *
 * Public contract (identical across all walkable Learn worlds):
 *   scene, data, colliders, terrainMesh, hasFarTerrain, lampPool, cover,
 *   getTerrainHeight(x, z), benchAnchor(questId), setBenchDeployed(questId, on),
 *   setSiteComplete(questId, complete), routeTo(siteId, from, to), update(delta, cameraPos), dispose()
 *
 * The plan (`lanternfall/glacier-plan.js`) is the one declaration the layout generator, this world, the walk and
 * `verify:lanternfall` stand on. The rules it keeps: nothing occupies the same space as anything else; a site faces its
 * approach; only lamps are lit, pooled into three lights; a roofed room is under the cover mask; what never moves is
 * baked.
 */

import * as THREE from 'three';
import lanternfallData from './world-data/lanternfall.json' with { type: 'json' };
import { tierAtLeast } from './tier.js';
import { platedMetal, buildMaterial, enableAO, texSize, mergeStatic, consolidateStatic } from './materials/pbr-kit.js';
import {
  createLfSkyDome, createAuroraMap, createLfLights, followLfShadow, createLfEnvironment, lfSkyUniforms, followCamera, LFSKY, LF_KEY
} from './lanternfall/atmosphere.js';
import { prepare } from './lanternfall/pictures.js';
import { wearSkin, wearSnow, fetchSkins } from './lanternfall/skin.js';
import { groundLook, lakeLook, iceLook, crevasseLook, vistaLook, padLook, lanternLook } from './lanternfall/surfaces.js';
import { buildFarGeometry } from './lanternfall/vista.js';
import { isWebGPUTier } from './gpu/renderer.js';
import { LevelMirror } from './gpu/mirror.js';
import { makeGlacierPlan, YARD, LAKE } from './lanternfall/glacier-plan.js';
import {
  buildTerrainGeometry, buildLakeGeometry, buildCutFaces, buildShoreRidges, buildSnout, buildCrevasses, buildDrifts, buildStones, buildTower, bakeContactShade
} from './lanternfall/ground.js';
import { buildAuroraMast, buildCommsMast, buildLanternPost, buildCamp, buildSled, buildLandingPad } from './lanternfall/props.js';
import { labMaterials } from './labware.js';
import { HOST_BUILDERS } from './lanternfall/stations.js';
import { buildWorks, tintTo, WORK_MATERIALS, MOVING_MATERIALS } from './lanternfall/works/index.js';
import { createLanternfallEffects } from './lanternfall/effects.js';
import { LampPool } from './lamp-pool.js';
import { makeCover } from './lib/cover.js';
import { paceShadow, holdShadowUntilAsked } from './shadow-pace.js';
import { attachCrew } from './npc/attach.js';
import { comesAt, standAt, standWhole } from './ring.js';

/** What the world must have in hand before it is built (`stage.loadWorld` waits for it). */
export { prepare };

/** The amber filament every lantern in the world burns. A lamp is a lamp. */
const FILAMENT = 0xd99423;

/** Toward the key light (the aurora's glow) in the world's frame: what the cover mask takes out of a roofed room. */
export const LF_SUN = new THREE.Vector3(-40, 120, -90).normalize();

/** Behind the glacier on foot (the crossing, the crevasse ramp), the lake is hidden by the ice: nothing is seen in it. */
const behindIce = p => p.z < -38 && p.x > -48 && p.x < 36 && p.y < 17.5;
/** How far (m) the player walks before the key light's shadow box follows them. */
const SHADOW_FOLLOW_STEP = 2;
const GEAR_SEEN = 56;

/** The rooms cut in ice: a lamp goes further in them, and the eye opens less. */
const WHITE_ROOMS = new Set(['room-1', 'room-3', 'room-6', 'room-9']);

export class LanternfallWorld {
  constructor(renderer) {
    this.renderer = renderer;
    this.data = lanternfallData;
    this.scene = new THREE.Scene();
    this.scene.name = 'lanternfall';

    this.colliders = [];
    this.siteMarkers = new Map();
    this.siteColliders = [];
    this.benchAnchors = new Map();
    this.disposables = [];
    this.lamps = [];
    this.landmarkNodes = [];
    this.elapsed = 0;
    this.benchesOpen = 0;
    this.hasFarTerrain = true;
    this.t4 = tierAtLeast('T4');

    this.plan = makeGlacierPlan();
    this.field = this.plan;

    this.initMaterials();
    this.initLighting();
    this.initSky();
    this.initTerrain();
    this.initLandmarks();
    this.initHosts();
    this.initWorks();
    this.initSurfaces();
    this.initContacts();
    this.initEffects();
    this.initLampPool();
    this.initCover();
    this.bakeStatics();
    // What is shown by distance (ring.js), known now so that its shaders are built with the world's.
    for (const q of this.interiors) for (const o of q.gear) comesAt(o, { at: GEAR_SEEN, band: 12 });
    this.buildColliders();
    this.enableAmbientOcclusion();
    // The people who work here, walking their rounds (`npc/attach.js`, `src/npc/crews/lanternfall.js`).
    this.crew = attachCrew(this, 'lanternfall');
    // The skins' pictures follow while the ship is in flight.
    this.packsReady = fetchSkins(this.renderer);
  }

  own(...objs) {
    for (const o of objs) if (o && typeof o.dispose === 'function') this.disposables.push(o);
    return objs[0];
  }

  get ctx() {
    return { M: this.M, own: (...o) => this.own(...o), lamps: this.lamps, t4: this.t4, field: this.plan, plan: this.plan };
  }

  enableAmbientOcclusion() {
    const done = new Set();
    this.scene.traverse(o => {
      if (!o.geometry || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      if (!mats.some(m => m && m.aoMap)) return;
      if (done.has(o.geometry)) return;
      done.add(o.geometry);
      if (o.geometry.attributes.uv1) return;
      enableAO(o.geometry);
    });
  }

  /* ======================================================================
     MATERIALS
     ====================================================================== */

  /**
   * THE SURFACES are scans (`lanternfall/skin.js`: rock, steel, sheet, timber, canvas) or shaders fed by scans (`lanternfall/surfaces.js`: snow and
   * ice). Here each is only a tint, a gloss and a name; the looks go on in `initSurfaces`, once everything is built, so that the vertex-coloured
   * twins the kit makes take them too (a clone does not carry a shader patch).
   */
  initMaterials() {
    const M = {};
    const std = o => new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, ...o });
    const both = THREE.DoubleSide;
    // Ice: `surfaces.js` iceLook. The land in section is painted per vertex, the plates of lake ice are clearer and greener.
    M.faceIce = std({ side: both });
    M.snoutIce = std({ side: both });
    M.roomIce = std({ side: both });
    M.slab = std({ color: 0xc3dbe0 });
    M.roomSlab = std({ color: 0xc8dde0, side: both });
    M.carved = std({ color: 0xb4d2da });
    M.snow = std({ color: 0xe7ecef, side: both });
    M.snowBridge = std({ color: 0xc9d6df, side: both });
    // Rock.
    M.faceTill = std({ side: both });
    M.rockWall = std({ side: both }); M.rockWall.color.setRGB(1.2, 1.2, 1.22);
    M.rockFloor = std({ color: 0xd2d2d4 });
    M.boulder = std({ color: 0xe2ded8 });
    M.stack = std({ side: both }); M.stack.color.setRGB(1.55, 1.52, 1.46);
    M.stackOut = std({ side: both }); M.stackOut.color.copy(M.stack.color);
    M.roomTill = std({ side: both });
    M.cragWall = std({ side: both }); M.cragWall.color.setRGB(1.35, 1.35, 1.38);
    M.boulderIn = std({ color: 0xe2ded8, side: both });
    M.footing = std({ color: 0xc8ccd0 });
    // Metal, timber, cloth.
    M.steel = std({ color: 0xc3ccd2, metalness: 0.35 });
    M.darkSteel = std({ color: 0x87929a, metalness: 0.4 });
    M.mastSteel = std({ color: 0xaeb6ba, metalness: 0.45 });
    M.clad = std({ color: 0xc9cdcc, metalness: 0.1 });
    // The crawler's paint, faded; steel that stands outdoors; enamel.
    M.hull = std({ color: 0xc65b38, metalness: 0.15 });
    M.steelOut = std({ color: 0xb4bcc0, metalness: 0.4 });
    M.enamel = std({ color: 0x3f5247, roughness: 0.32, metalness: 0.1, side: both });
    M.propsOut = std({ color: 0xffffff, metalness: 0.1 });
    M.panel = std({ color: 0xd4dadd, metalness: 0.15, side: both });
    M.paintRed = std({ color: 0xb8432e, metalness: 0.15 });
    M.timber = std({ color: 0xe0cbb0 });
    M.canvas = std({ color: 0xc7b68e, side: both });
    // Outdoors: the pyramid tents, faded, and the sled's ash.
    M.tentOut = std({ color: 0xc98a4c, side: both });
    M.tarpOut = std({ color: 0x7f8a78, side: both });
    M.timberOut = std({ color: 0xcdbb9f });
    M.cladOut = std({ color: 0xc9cdcc, metalness: 0.1 });
    M.domeOut = std({ color: 0xd6dad6, metalness: 0.15 });
    M.deck = std({ color: 0x9aa3a6, metalness: 0.25 });
    M.tarp = std({ color: 0x7f8a78, side: both });
    M.rubber = std({ color: 0xffffff });
    M.props = std({ color: 0xffffff, metalness: 0.1 });
    M.rope = std({ color: 0xb09a72, roughness: 0.95 });
    // The two laboratories: limewashed boards, a bench top of dressed slate, squared stone, bright copper.
    M.limed = std({ color: 0xffffff });
    M.benchStone = std({ color: 0xffffff, roughness: 0.7 });
    M.cutStone = std({ color: 0xffffff });
    M.copperIn = std({ color: 0xa8603c, roughness: 0.38, metalness: 0.9 });
    M.brassIn = std({ color: 0x9d7a3a, roughness: 0.34, metalness: 0.9 });

    M.frost = std({ color: 0xd7eaf2, roughness: 0.42, transparent: true, opacity: 0.42, depthWrite: false, side: both });
    M.glass = std({ color: 0xbfe0ea, roughness: 0.08, transparent: true, opacity: 0.32, depthWrite: false });
    M.glassDark = std({ color: 0x0b1219, roughness: 0.16, metalness: 0.2 });
    M.lantern = std({ color: 0x5a4a38, emissive: FILAMENT, emissiveIntensity: 1.4, roughness: 0.6 });
    M.paper = std({ color: 0xcfd3cc, roughness: 0.95 });
    M.case = std({ roughness: 0.8, metalness: 0.3 }); M.case.color.setRGB(1.05, 1.15, 1.18);
    M.caseDark = std({ color: 0x74848c, roughness: 0.8, metalness: 0.3 });
    // Lake water seen down a hole: black and still, a mirror.
    M.water = std({ color: 0x03090c, roughness: 0.03, envMapIntensity: 1.4 });
    M.crevasse = std({ color: 0xffffff });
    // The big works (`lanternfall/works/`): painted iron and boards, brass, the lighthouse's glass, icicles.
    for (const [k, { look, metalness = 0, side = 0 }] of Object.entries({ ...WORK_MATERIALS, ...MOVING_MATERIALS })) M[k] = std({ color: look, metalness, side });
    M.lensGlass = std({ color: 0xbfe6da, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.62, envMapIntensity: 1.6, emissive: 0xffb45c, emissiveIntensity: 0 });
    M.paneOut = std({ color: 0xcfe2e4, roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false, side: both, envMapIntensity: 1.5 });
    M.icicle = std({ color: 0xcbe2ea, roughness: 0.12, envMapIntensity: 1.3 });
    // The lighthouse's burner: dark until the keeper's bench is done (`setSiteComplete`).
    M.beacon = std({ color: 0x5a4a38, emissive: 0xffc070, emissiveIntensity: 0, roughness: 0.5 });
    // The 3D Off map is drawn by night, not by day: what snow and ice look like on it (`tools/gen-pixel-maps.mjs`).
    for (const [k, c] of [['faceIce', 0x516674], ['snoutIce', 0x61747f], ['roomIce', 0xc6d8e2], ['roomSlab', 0x9dbccb], ['slab', 0x667f92], ['snow', 0x2b3b4c], ['crevasse', 0x4a6070]]) M[k].userData.onMap = c;

    // The bench's plate keeps the plated steel it has always had: the surface a student works on.
    M.benchTop = buildMaterial(
      platedMetal({ paint: '#9fb0b8', metal: '#7f8f98', rust: '#8a6f58', panels: 2, seed: 41, weather: 0.42, size: texSize(512) }), { repeat: 2, roughness: 1.0 });
    M.benchTop.normalScale.set(1.2, 1.2);
    M.benchTop.aoMapIntensity = 0.85;

    for (const m of Object.values(M)) {
      this.own(m);
      for (const t of m.userData?.surfaceMaps || []) this.own(t);
    }
    this.M = M;
    // The laboratories' glass, china and metalware (`labware.js`).
    this.lab = labMaterials();
    for (const m of Object.values(this.lab)) this.own(m);
    this.lanternMat = M.lantern;
  }

  /** A material and its vertex-coloured twin (`kit.js` makes the twin the first time a painted piece needs it). */
  matsOf(key) {
    return [this.M[key], this.M[`${key}__vc`]].filter(Boolean);
  }

  /** Dress every material, its vertex-coloured twin with it. */
  initSurfaces() {
    const each = (keys, look) => { for (const k of keys.split(' ')) for (const m of this.matsOf(k)) look(m); };
    each('faceIce', m => iceLook(m, { snow: 0.9, bump: 1.1 }));
    each('snoutIce', m => iceLook(m, { metres: 7, snow: 0.95, bump: 1.2 }));
    each('roomIce', m => iceLook(m, { metres: 4.2, clear: 0.55, gloss: 1.1 }));
    each('slab', m => iceLook(m, { metres: 3.4, snow: 1, clear: 0.55, gloss: 0.7, bump: 0.45 }));
    each('roomSlab', m => iceLook(m, { metres: 3.4, clear: 0.45, gloss: 1.0, bump: 0.5 }));
    each('carved', m => iceLook(m, { metres: 2.2, clear: 0.6, gloss: 0.7, bump: 0.5 }));
    each('snow snowBridge', m => iceLook(m, { metres: 6, snow: 1, clear: 0.12, gloss: 2.2, bump: 0.35 }));
    each('faceTill', m => { wearSkin(m, 'till', { bump: 1.6, drift: 0.25 }); wearSnow(m, { snow: 1, rime: 0.6 }); });
    each('roomTill', m => wearSkin(m, 'till', { bump: 1.5, drift: 0.25 }));
    each('cragWall', m => { wearSkin(m, 'bedrock', { bump: 1.5, drift: 0.25 }); wearSnow(m, { snow: 1, rime: 0.45 }); });
    each('boulderIn', m => wearSkin(m, 'boulder', { bump: 1.3, drift: 0.2 }));
    each('hull steelOut domeOut', m => { wearSkin(m, 'plate', { bump: 0.9, mixing: 0, streaks: 0.25 }); wearSnow(m, { snow: 1, rime: 0.35 }); });
    each('case caseDark enamel', m => wearSkin(m, 'plate', { bump: 0.35, mixing: 0, scale: 0.7 }));
    each('propsOut', m => { wearSkin(m, 'props', { box: false, mixing: 0, drift: 0 }); wearSnow(m, { snow: 1, rime: 0.3 }); });
    each('rockWall rockFloor', m => wearSkin(m, 'bedrock', { bump: 1.5, drift: 0.25 }));
    each('boulder', m => { wearSkin(m, 'boulder', { bump: 1.3, drift: 0.2 }); wearSnow(m, { snow: 1, rime: 0.3 }); });
    each('stack', m => wearSkin(m, 'stack', { bump: 1.5, mixing: 0 }));
    each('stackOut', m => { wearSkin(m, 'stack', { bump: 1.5, mixing: 0 }); wearSnow(m, { snow: 0.9, rime: 0.4 }); });
    each('footing', m => wearSkin(m, 'till', { bump: 0.8 }));
    each('limed', m => tintTo(wearSkin(m, 'timber', { bump: 0.7, mixing: 0, drift: 0.2 }), 0xa39e8f));
    each('benchStone', m => tintTo(wearSkin(m, 'bedrock', { bump: 0.25, scale: 0.8 }), 0x2f3538));
    each('cutStone', m => tintTo(wearSkin(m, 'bedrock', { bump: 1.3, drift: 0.25 }), 0x6f6d68));
    each('steel', m => wearSkin(m, 'plate', { bump: 0.8, mixing: 0 }));
    each('darkSteel', m => wearSkin(m, 'plate', { bump: 0.8, mixing: 0 }));
    each('mastSteel', m => { wearSkin(m, 'pipe', { bump: 0.8 }); wearSnow(m, { snow: 0.7, rime: 0.8 }); });
    each('clad cladOut', m => { wearSkin(m, 'wall', { bump: 1.1, streaks: 0.2, mixing: 0 }); wearSnow(m, { snow: 1, rime: 0.12 }); });
    each('panel', m => wearSkin(m, 'plate', { bump: 0.5, scale: 1.4, mixing: 0 }));
    each('paintRed', m => wearSkin(m, 'plate', { bump: 0.8, mixing: 0 }));
    each('timber', m => wearSkin(m, 'timber', { bump: 1.0, mixing: 0 }));
    each('canvas tarp', m => wearSkin(m, 'sacking', { scale: 1.6, bump: 0.7, drift: 0.3, mixing: 0 }));
    each('tentOut tarpOut', m => { wearSkin(m, 'sacking', { scale: 1.3, bump: 0.6, drift: 0.35, mixing: 0 }); wearSnow(m, { snow: 0.45, rime: 0.35 }); });
    each('timberOut', m => { wearSkin(m, 'timber', { bump: 1.0, mixing: 0 }); wearSnow(m, { snow: 0.7, rime: 0.3 }); });
    each('deck', m => padLook(wearSkin(m, 'tread', { bump: 0.9, mixing: 0, drift: 0.3 })));
    lanternLook(this.M.lantern);
    for (const [k, { look, skin, bump = 1, streaks = 0, scale = 1 }] of Object.entries(WORK_MATERIALS)) each(k, m => { wearSkin(m, skin, { bump, streaks, scale, mixing: 0, drift: 0.25 }); tintTo(m, look); wearSnow(m, { snow: 1, rime: 0.3 }); });
    for (const [k, { look, skin = 'plate' }] of Object.entries(MOVING_MATERIALS)) each(k, m => { wearSkin(m, skin, { box: false, bump: 0.6, mixing: 0 }); tintTo(m, look); });
    each('rubber', m => wearSkin(m, 'rubber', { bump: 1.0 }));
    each('props', m => wearSkin(m, 'props', { box: false, mixing: 0, drift: 0 }));
    crevasseLook(this.M.crevasse);
  }

  /**
   * CONTACT SHADE. The foot of every cut face, the snow round every room that stands on the land and the ice round
   * the caves on the lake are a little darker, as the sky cannot reach them; baked into the vertex colour of the
   * ground and the lake (`ground.js` bakeContactShade), so it costs nothing per frame.
   */
  initContacts() {
    const boxes = this.plan.holes()
      .filter(h => (h.maxX - h.minX) * (h.maxZ - h.minZ) > 20)
      .map(h => [h.minX, h.minZ, h.maxX, h.maxZ]);
    const circles = [];
    for (const { lm } of this.landmarkNodes) {
      if (lm.asset === 'aurora-mast') circles.push([lm.pos[0], lm.pos[2], 0.9]);
      else if (lm.asset === 'camp') circles.push([lm.pos[0], lm.pos[2], 1.8]);
      else if (lm.asset === 'sled') circles.push([lm.pos[0], lm.pos[2], 0.7]);
    }
    bakeContactShade(this.terrainMesh.geometry, { faces: this.plan.cutFaces(), boxes, circles });
    bakeContactShade(this.lakeMesh.geometry, { boxes, strength: 0.3 });
  }

  /** Materials made after `initMaterials` (the kit's vertex-coloured twins) are owned once building is done. */
  ownMadeMaterials() {
    for (const m of this.M.__made || []) this.own(m);
    this.M.__made = [];
  }

  /* ======================================================================
     LIGHT AND SKY
     ====================================================================== */

  initLighting() {
    const { key, hemi } = createLfLights({ shadows: this.t4 });
    this.keyLight = key;
    this.scene.add(key, key.target, hemi);
    holdShadowUntilAsked(this.scene, key);
    const amb = this.data.ambience;
    this.scene.fog = new THREE.Fog(amb.fogColor, amb.fogNear, amb.fogFar);
    this.scene.background = LFSKY.horizon.clone();
    const env = createLfEnvironment(this.renderer);
    if (env) {
      this.envTarget = env;
      this.scene.environment = env.texture;
      this.scene.environmentIntensity = 1.0;
    }
  }

  initSky() {
    this.aurora = this.renderer ? createAuroraMap({ size: this.t4 ? 1024 : 512 }) : null;
    this.sky = createLfSkyDome(900, this.aurora);
    this.scene.add(this.sky);
    this.scene.userData.beforeDraw = (renderer, camera) => { this.aurora?.draw(renderer); if (!behindIce(camera.position)) this.mirror?.draw(renderer, this.scene, camera); };
  }

  /* ======================================================================
     THE LAND
     ====================================================================== */

  /** The walking surface: the ONE height field (`glacier-plan.js`). */
  getTerrainHeight(x, z) {
    return this.plan.height(x, z);
  }

  initTerrain() {
    const std = () => this.own(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true }));
    const lie = (geo, mat, name) => {
      const m = new THREE.Mesh(this.own(geo), mat);
      m.name = name;
      Object.assign(m.userData, { phys: 'ground', noWeather: true });
      m.receiveShadow = this.t4;
      this.scene.add(m);
      return m;
    };
    this.terrainMesh = lie(buildTerrainGeometry(this.plan, { step: this.t4 ? 1.5 : 3 }), groundLook(std(), { t4: this.t4 }), 'lanternfall-ground');
    this.terrainMesh.frustumCulled = false;
    // On the desktop WebGPU tier the lake shows what stands round it: the scene drawn once more from under the ice.
    if (this.t4 && this.renderer && isWebGPUTier(this.renderer)) {
      this.mirror = new LevelMirror({ y: LAKE.ice, scale: 0.5, least: 0.022, hide: () => [this.lakeMesh, ...this.interiors.flatMap(q => [...q.inside, ...q.gear])] });
    }
    this.lakeMesh = lie(buildLakeGeometry(this.plan), lakeLook(std(), { mirror: this.mirror || null, t4: this.t4 }), 'lanternfall-lake');
    this.lakeMesh.material.userData.onMap = 0x1d2f3f;
    this.lakeMesh.geometry.computeBoundingBox();
    if (this.mirror) this.mirror.within = this.lakeMesh.geometry.boundingBox;
    // The country beyond, as it was surveyed.
    const far = std(); far.vertexColors = false; far.color.set(0xd8dde2);
    const country = this.own(buildFarGeometry(this.plan, { every: this.t4 ? 2 : 4 }));
    vistaLook(far);
    this.vistaMesh = new THREE.Group();
    this.vistaMesh.name = 'lanternfall-country';
    this.vistaMesh.userData.box = country.boundingBox;
    this.vistaMesh.userData.noMerge = true;
    for (const geo of country.userData.sectors) {
      const m = new THREE.Mesh(this.own(geo), far);
      m.name = 'lanternfall-country';
      Object.assign(m.userData, { phys: 'ambient', noBake: true, noWeather: true });
      this.vistaMesh.add(m);
    }
    this.vistaMat = far;
    this.scene.add(this.vistaMesh);

    const ctx = this.ctx;
    this.scene.add(buildCutFaces(ctx, this.plan));
    this.scene.add(buildShoreRidges(ctx, this.plan));
    this.drifts = buildDrifts(ctx, this.plan);
    this.scene.add(this.drifts.group);
    this.scene.add(buildSnout(ctx, this.plan));
    this.scene.add(buildCrevasses(ctx, this.plan));
    this.scene.add(buildStones(ctx, this.plan));
    this.scene.add(buildTower(ctx, this.plan));
    this.ownMadeMaterials();
  }

  /* ======================================================================
     LANDMARKS
     ====================================================================== */

  initLandmarks() {
    const ctx = this.ctx;
    let seed = 1;
    let posts = 0;
    for (const lm of this.data.landmarks) {
      if (lm.minTier === 'T4' && !tierAtLeast('T4')) continue;
      const y = this.getTerrainHeight(lm.pos[0], lm.pos[2]);
      let node = null;
      switch (lm.asset) {
        case 'aurora-mast': node = buildAuroraMast(ctx); break;
        case 'comms-mast': node = buildCommsMast(ctx); break;
        case 'lantern-post': node = buildLanternPost(ctx, posts++); break;
        case 'camp': node = buildCamp(ctx, lm.rotY || 0, seed++); break;
        case 'sled': node = buildSled(ctx, lm.rotY || 0); break;
        case 'landing-pad': node = buildLandingPad(ctx, this.plan); break;
        default: node = null;
      }
      if (!node) continue;
      node.position.set(lm.pos[0], lm.asset === 'landing-pad' ? YARD : y, lm.pos[2]);
      node.name = `${lm.asset}@${lm.pos[0]},${lm.pos[2]}`;
      if (lm.asset === 'landing-pad') node.userData.phys = 'ground';
      this.scene.add(node);
      this.landmarkNodes.push({ lm, node });
    }
  }

  /* ======================================================================
     THE TWELVE HOSTS
     ====================================================================== */

  siteFacing(site) {
    const ax = (site.approachPos?.[0] ?? site.pos[0]) - site.pos[0];
    const az = (site.approachPos?.[2] ?? site.pos[2]) - site.pos[2];
    if (Math.hypot(ax, az) < 0.01) return 0;
    return Math.atan2(ax, az);
  }

  initHosts() {
    this.siteColliders = [];
    this.interiors = [];
    for (const site of this.data.sites) {
      const build = HOST_BUILDERS[site.id];
      if (!build || !site.built) continue;
      const host = build(this, this.plan);
      const g = host.group;
      g.position.set(site.pos[0], site.pos[1], site.pos[2]);
      g.rotation.y = this.siteFacing(site);
      this.scene.add(g);
      this.interiors.push({ room: this.plan.byId.get(host.room), group: g, inside: host.inside, gear: [], on: 2 });
      this.siteMarkers.set(site.questId, { site, group: g, indicator: host.bench.indicator, shell: host.shell });
      this.registerBenchAnchor(site, g, host.bench, host.benchLocal);

      const cos = Math.cos(g.rotation.y), sin = Math.sin(g.rotation.y);
      const at = (lx, lz) => [g.position.x + lx * cos + lz * sin, g.position.z - lx * sin + lz * cos];
      for (const c of host.colliders) {
        if (c.r !== undefined) {
          const [x, z] = at(c.lx, c.lz);
          this.siteColliders.push({ x, z, radius: c.r });
          continue;
        }
        // Every host faces along an axis: a box stays a box.
        const [p0x, p0z] = at(c.lx - c.hw, c.lz - c.hd);
        const [p1x, p1z] = at(c.lx + c.hw, c.lz + c.hd);
        this.siteColliders.push({ minX: Math.min(p0x, p1x), maxX: Math.max(p0x, p1x), minZ: Math.min(p0z, p1z), maxZ: Math.max(p0z, p1z) });
      }
    }
    this.ownMadeMaterials();
  }

  /** The big works: the lighthouse and the rest (`lanternfall/works/`). */
  initWorks() {
    this.works = buildWorks(this);
    this.ownMadeMaterials();
  }

  registerBenchAnchor(site, group, bench, local) {
    const cos = Math.cos(group.rotation.y);
    const sin = Math.sin(group.rotation.y);
    const [lx, ly, lz] = local;
    this.benchAnchors.set(site.questId, {
      siteId: site.id,
      position: [group.position.x + lx * cos + lz * sin, group.position.y + (ly || 0), group.position.z - lx * sin + lz * cos],
      rotationY: group.rotation.y,
      topY: group.position.y + (ly || 0) + bench.topY,
      dormant: bench.dormant
    });
  }

  setBenchDeployed(questId, deployed) {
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

  setSiteComplete(questId, complete) {
    const marker = this.siteMarkers.get(questId);
    // The keeper's bench lights the great light again.
    if (questId === 'q2-photon') this.works?.light(Boolean(complete));
    if (!marker || !marker.indicator) return;
    marker.indicator.material.emissiveIntensity = complete ? 1.7 : 0;
    marker.indicator.material.color.setHex(complete ? FILAMENT : 0x4a4038);
  }

  /** The way on foot to a bench, door by door (`lib/workings.js`). */
  routeTo(siteId, fromPos, toPos = null) {
    const from = Array.isArray(fromPos) ? fromPos : [fromPos.x, fromPos.y, fromPos.z];
    const site = this.data.sites.find(s => s.id === siteId || s.questId === siteId);
    const to = toPos ? (Array.isArray(toPos) ? toPos : [toPos.x, toPos.y, toPos.z]) : site?.approachPos;
    if (!to) return [[from[0], from[from.length - 1]]];
    return this.plan.routeTo(from[0], from[from.length - 1], to[0], to[to.length - 1]);
  }

  /* ======================================================================
     AIR, LAMPS, COVER AND THE FRAME BUDGET
     ====================================================================== */

  initEffects() {
    this.effects = createLanternfallEffects({ heightAt: (x, z) => this.getTerrainHeight(x, z), t4: this.t4, renderer: this.renderer });
    this.scene.add(this.effects.group);
  }

  /** THE LANTERNS SHARE THREE LIGHTS: only the lamps round the player need a real light (`lamp-pool.js`). */
  initLampPool() {
    this.lampPool = new LampPool(this.scene, 3, { renderer: this.renderer });
    this.scene.updateMatrixWorld(true);
    for (const mark of this.lamps) {
      this.lampPool.add({ ...mark.userData.lamp, position: mark.getWorldPosition(new THREE.Vector3()) });
    }
  }

  /** The cover mask: inside every room the key light and the sky are taken out; what is left is the lamps. */
  initCover() {
    this.cover = makeCover({ sun: LF_SUN, ...this.plan.coverSpec() });
    // What is only ever outdoors has no use for it, and a headwall set back into its own thickness must not take it for indoors.
    const outdoors = ['faceIce', 'snoutIce', 'slab', 'snow', 'faceTill', 'cragWall', 'boulder', 'stackOut', 'hull', 'steelOut', 'mastSteel', 'propsOut', 'crevasse', 'tentOut', 'tarpOut', 'timberOut', 'deck', 'domeOut', 'cladOut', 'paneOut', 'icicle', ...Object.keys(WORK_MATERIALS)].flatMap(k => this.matsOf(k));
    for (const m of [...outdoors, this.terrainMesh.material, this.lakeMesh.material, this.vistaMat]) m.userData.noWorldCover = true;
    this.cover.applyTo(this.scene);
  }

  bakeStatics() {
    const bake = (group) => {
      group.traverse(o => {
        if (o !== group && (o.userData.phys || o.userData.openShell)) o.userData.noMerge = true;
      });
      mergeStatic(group);
    };
    for (const anchor of this.benchAnchors.values()) {
      const dormant = anchor.dormant;
      if (!dormant) continue;
      dormant.userData.noMerge = false;
      bake(dormant);
      dormant.userData.noMerge = true;
    }
    for (const node of [...this.scene.children]) {
      if (!node.isGroup || node.userData.partBoxes || node.userData.noMerge || node.userData.phys) continue;
      if (node === this.effects?.group) continue;
      bake(node);
    }
    // What is in a room stays in its room's own meshes, to be drawn or not with it.
    for (const q of this.interiors) {
      q.group.userData.noMerge = true;
      q.gear = q.group.children.filter(o => o !== this.siteMarkers.get(q.room.room.questId)?.shell && !o.userData.noMerge);
      for (const o of [...q.inside, ...q.gear]) o.traverse(m => { m.castShadow = false; });
    }
    this.staticMerge = this.renderer ? consolidateStatic(this.scene, { cell: 72 }) : null;
    const owned = new Set(this.disposables);
    this.scene.traverse(o => {
      const g = o.userData.ownGeometry;
      if (g && !owned.has(g)) { owned.add(g); this.own(g); }
    });
  }

  /* ======================================================================
     COLLISION
     ====================================================================== */

  buildColliders() {
    // 1. Every side of every walk volume and room that is not a doorway (`lib/workings.js`).
    for (const c of this.plan.wallColliders()) this.colliders.push(c);
    // 2. What stands on the walk.
    const push = (x, z, radius) => this.colliders.push({ x, z, radius });
    for (const { lm } of this.landmarkNodes) {
      switch (lm.asset) {
        case 'lantern-post': push(lm.pos[0], lm.pos[2], 0.3); break;
        case 'aurora-mast': push(lm.pos[0], lm.pos[2], 1.0); break;
        case 'comms-mast': push(lm.pos[0], lm.pos[2], 0.5); break;
        case 'camp': {
          const c = Math.cos(lm.rotY || 0), s = Math.sin(lm.rotY || 0);
          for (const [lx, lz, r] of [[-1.15, -0.4, 1.2], [1.05, 0.5, 1.0], [0.2, -1.25, 0.4]]) push(lm.pos[0] + lx * c + lz * s, lm.pos[2] - lx * s + lz * c, r);
          break;
        }
        case 'sled': push(lm.pos[0], lm.pos[2], 0.95); break;
        default: break;
      }
    }
    for (const c of this.drifts.colliders) this.colliders.push(c);
    // 3. The hosts' machinery and benches.
    for (const c of this.siteColliders) this.colliders.push(c);
  }

  /* ======================================================================
     FRAME
     ====================================================================== */

  update(delta, cameraPos) {
    this.crew?.update(delta, cameraPos);
    this.elapsed += delta;
    lfSkyUniforms.uLfTime.value = this.elapsed;
    this.works?.update(this.elapsed, delta, cameraPos);
    if (cameraPos) {
      followCamera(this.sky, cameraPos);
      const moved = followLfShadow(this.keyLight, cameraPos, SHADOW_FOLLOW_STEP);
      paceShadow(this.keyLight, moved, { live: this.benchesOpen > 0 && this.benchMoving !== false, every: 30 });
      this.effects?.update(delta, this.elapsed, cameraPos);
      this.lampPool?.update(cameraPos);
      this.adaptEye(delta, cameraPos);
      this.lookIn(cameraPos);
    }
    // The key light breathes with the aurora: a slow green drift, never a flash.
    this.keyLight.intensity = LF_KEY * (1 + Math.sin(this.elapsed * 0.21) * 0.08);
    this.lanternMat.emissiveIntensity = 1.35 + Math.sin(this.elapsed * 1.3) * 0.1;
  }

  /**
   * A room is drawn only while its inside could be seen: from in it, or from in front of its door, not too far to the side. (Through walls of rock
   * and ice nothing shows, so nothing is ever seen to come or go.) Room 6 opens off room 5 and goes with it.
   */
  lookIn(p) {
    const seen = q => {
      const { rect: r, room: rm } = q.room, d = rm.door, k = d.side, out = k.startsWith('min') ? -1 : 1, alongX = k.endsWith('Z');
      if (p.x > r.minX - 1.2 && p.x < r.maxX + 1.2 && p.z > r.minZ - 1.2 && p.z < r.maxZ + 1.2) return 2;
      const front = ((alongX ? p.z : p.x) - r[k]) * out, aside = Math.max(d.lo - (alongX ? p.x : p.z), 0, (alongX ? p.x : p.z) - d.hi);
      // (Only where the opening is a sliver may it go: at five to one a dark doorway two metres wide still came on in view.)
      return front > 0 && aside < 4 + front * 18 ? 1 : 0;
    };
    const by = new Map(this.interiors.map(q => [q.room.id, seen(q)]));
    const both = this.plan.volumeAt(p.x, p.z)?.room;
    if ((both?.id || both) === 'room-6') by.set('room-5', 2); else by.set('room-6', by.get('room-5'));
    for (const q of this.interiors) {
      const on = by.get(q.room.id);
      // What stands in it is too far off to make out in the dark from `GEAR_SEEN`.
      for (const o of q.gear) { if (on > 1) standWhole(o); else standAt(o, p, on > 0); }
      if (on === q.on) continue;
      q.on = on;
      for (const o of q.inside) o.visible = on > 0;
    }
  }

  /** An eye opens in a dark room: the world's exposure is multiplied by `eye` under a roof (stage.js `draw`). */
  adaptEye(delta, p) {
    const v = this.plan.volumeAt(p.x, p.z), want = v && (v.kind === 'room' || v.kind === 'door') ? (WHITE_ROOMS.has(v.room?.id || v.room) ? 1.35 : 1.9) : 1;
    const jump = !this._eyeAt || this._eyeAt.distanceToSquared(p) > 9;
    (this._eyeAt = this._eyeAt || new THREE.Vector3()).copy(p);
    this.eye = jump ? want : this.eye + (want - this.eye) * (1 - Math.exp(-delta / (want > this.eye ? 0.9 : 0.4)));
  }

  dispose() {
    this._disposed = true;
    this.aurora?.dispose();
    this.mirror?.dispose();
    this.sky.material.dispose();
    this.sky.stars?.geometry.dispose();
    this.sky.stars?.material.dispose();
    this.crew?.dispose();
    this.crew = null;
    this.effects?.dispose();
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
  }
}
