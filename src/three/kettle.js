/**
 * kettle.js — Kettle, Learn world 07, as a place you walk (T4).
 *
 * Kettle is ONE IRONWORKS BUILDING. The Avalon sets down in the yard at its charge end; one tall door stands in the end
 * wall, the furnace top and its stoves over the roof at the far end, a slag tip to the west. Inside, a crane aisle (the
 * nave) runs the length of the works to the cast house in front of the furnace, and the bays open off it on five
 * levels: the stores, the scale bay, the control cabin on its plinth, the sump cellar down a ramp, the charge bank up a
 * ramp, the tapping pit, the pickling hall with the laboratory beyond it, the filter house and the refining bay. Each bay is the host of one bench. The Recipe Golem is
 * fought on the cast house floor (`docs/plans/kettle-world.md` section 11).
 *
 * It is built behind the SAME contract as every walkable Learn world, so the stage, the voyage, the walk HUD and the
 * bench dispatcher treat it as just another place:
 *
 *   scene, data, colliders, terrainMesh, hasFarTerrain, lampPool,
 *   getTerrainHeight(x, z), benchAnchor(questId), setBenchDeployed(questId, on),
 *   setSiteComplete(questId, complete), routeTo(siteId, from, to), update(delta, cameraPos), dispose()
 *
 * WHERE EVERYTHING LIVES
 *   kettle/works-plan.js   the rooms, the doors between them and the heaps outside: pure data, on `lib/workings.js`
 *   kettle/terrain.js      the one height field: a room's floor inside, the soda flat and the heaps outside
 *   kettle/works.js        the building built from the plan: floors, walls, roofs, the halls' steel, the crane
 *   kettle/stations.js     the fourteen hosts, each the machinery of one bay (host-plan.js says which, and where)
 *   kettle/chemists.js     three of them: the acid stand, the filter house, the laboratory; `bay-parts.js` is what every bay is put together from
 *   kettle/ion-rooms.js    four more, of the optional benches: the flame room, the analysis room, the metal store, the gas room
 *   kettle/plant.js        the furnace, its runner and stoves, the yard, the smoke
 *   kettle/grand/          the great works: the engine house, the works line, the ore bridge, the yards, the walls' fittings, the horizon
 *                          (index.js sets them down, kit.js is what they are made of; `docs/plans/kettle-grand-works.md`)
 *   kettle/sight.js        what can be seen through the doorways from where the player stands; the rest is not drawn
 *   kettle/props.js        the scanned clutter, and where each piece stands
 *   kettle/atmosphere.js   the photographed sky, the sun, the works' air, the environment
 *   kettle/skin.js, pictures.js   the scanned surfaces, how large each is, and how they are fetched; molten.js the running iron
 *   kettle/grime.js        what forty years of smoke did to them; roof-plan.js the gables and the windows
 *   kettle/kit.js          the parts kit (shared with six other worlds); gear.js machinery made of it
 * laid out by `tools/gen-kettle-layout.mjs`.
 *
 * THE RULES IT KEEPS, as the other worlds do: nothing occupies the same space as anything else; a site faces the ground
 * the player walks in from; there is one floor; ONLY LAMPS ARE LIT (a lamp is a `lampMark` pooled into three real
 * lights; nothing owns a PointLight; the furnace's tap hole is one declared source in that pool); what never moves is
 * baked. INSIDE IS DARK: the cover mask (`lib/cover.js`) takes the sun and the sky out of every room, on a phone too,
 * and lets the sun in only through the charge door and the louvred bands high in the west walls.
 */

import * as THREE from 'three';
import kettleData from './world-data/kettle.json' with { type: 'json' };
import { tierAtLeast } from './tier.js';
import { platedMetal, buildMaterial, enableAO, texSize, mergeStatic } from './materials/pbr-kit.js';
import {
  createKtSkyDome, createKtLights, followKtShadow, createKtEnvironment, ktSkyUniforms, followCamera, applyKettleAir, KTSKY, KETTLE_SUN
} from './kettle/atmosphere.js';
import { makeKettleField, mapGround, buildKettleTerrainGeometry, createKettleGround } from './kettle/terrain.js';
import { makeWorksPlan, CLERESTORY } from './kettle/works-plan.js';
import { Sight } from './kettle/sight.js';
import { buildWorks, buildShafts } from './kettle/works.js';
import { showShaft } from './lib/shafts.js';
import { buildClutter } from './kettle/props.js';
import { buildGrand, grandMaterials } from './kettle/grand/index.js';
import { kit as build, isLite } from './lib/lite.js';
import * as PLANT from './kettle/plant.js';
import { KETTLE_LAMP } from './kettle/plant.js';
import { makeCover } from './lib/cover.js';
import { yawPoint } from './ember/kit.js';
import { HOST_BUILDERS } from './kettle/stations.js';
import { labMaterials } from './labware.js';
import { buildContactMap, addContact, wallMaterial, wornFloor, scummed, windowGlass } from './kettle/grime.js';
import { molten, setMoltenTime } from './kettle/molten.js';
import { wearSkin } from './kettle/skin.js';
import { fetchSkins } from './kettle/pictures.js';
export { prepare } from './kettle/pictures.js';
import { LampPool } from './lamp-pool.js';
import { paceShadow, holdShadowUntilAsked } from './shadow-pace.js';
import { attachCrew } from './npc/attach.js';

/** Landmarks that are round, or turn themselves: their group is never turned. */
const SELF_TURNED = new Set(['lamp-post']);

/** How far (m) the player walks before the sun's shadow box follows them. */
const SHADOW_FOLLOW_STEP = 2;

const SUNLIT = new Set(['charge', 'pit']);

export class KettleWorld {
  /** `drawn`: baked and sorted by room for drawing, as it is with a renderer; a check may ask for it without one. */
  constructor(renderer = null, { drawn = Boolean(renderer) } = {}) {
    this.renderer = renderer;
    this.drawn = drawn;
    this.data = kettleData;
    this.scene = new THREE.Scene();
    this.scene.name = 'kettle';

    this.colliders = [];
    this.siteMarkers = new Map();    // questId -> { site, group, indicator }
    this.benchAnchors = new Map();   // questId -> the physical frame of that site's working surface
    this.disposables = [];
    this.lamps = [];                 // lampMarks: where the pooled light comes from
    this.landmarkNodes = [];         // [{ lm, node }] for colliders
    this.siteColliders = [];
    this.elapsed = 0;
    this.benchesOpen = 0;
    // The flat and the mesas run to the horizon on their own; the voyage must not lay a ring over them.
    this.hasFarTerrain = true;
    this.t4 = tierAtLeast('T4');
    // Built shapes: the kit chamfers its boxes, bevels its cylinders and lays every part's uvs in metres (`kettle/kit.js`).
    this.builtKit = true;
    this.lampColor = KETTLE_LAMP;

    // THE WORKS, AS A PLAN. The height field, the walk, the colliders, the light mask and the guide all stand on it.
    this.plan = makeWorksPlan(this.data);
    this.field = makeKettleField(this.data, this.plan);

    // A phone gets the same places with fewer triangles in them (`lib/lite.js`).
    this.lite = build.lite = isLite(renderer);
    this.initMaterials();
    this.initLighting();
    this.sky = createKtSkyDome(900);
    this.scene.add(this.sky);
    this.initTerrain();
    this.initWorks();
    this.initPlant();
    this.initLandmarks();
    this.initHosts();
    buildClutter(this);
    this.bakeCell = 100;   // metres to a side of a baked patch of the yard: the great works put every metal in every corner, so smaller squares cost more draws than they cull
    this.grand = buildGrand(this);
    build.lite = false;
    this.initLampPool();
    this.sight = new Sight(this, CLERESTORY);
    this.bakeStatics();
    if (this.drawn) { this.grand.pool(this.sight); this.sight.watchLoose(['works-front', 'works-gate', 'gatehouse']); }
    this.buildColliders();
    this.initGrime();
    this.enableAmbientOcclusion();
    this.initCover();
    this.initPacks();
    // The people who work here, walking their rounds (`npc/attach.js`, `src/npc/crews/kettle.js`).
    this.crew = attachCrew(this, 'kettle');
  }

  own(...objs) {
    for (const o of objs) if (o && typeof o.dispose === 'function') this.disposables.push(o);
    return objs[0];
  }

  /** What the builders are handed: materials, `own`, the lamp list and the tier. */
  get ctx() {
    return { M: this.M, lab: this.lab, own: (...o) => this.own(...o), lamps: this.lamps, t4: this.t4, field: this.field, plan: this.plan };
  }

  /** `aoMap` samples the SECOND uv set, which a primitive geometry does not have: reuse the first. */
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

  /* ---------------------------------------------------------------- materials */

  initMaterials() {
    const M = {};
    const std = o => new THREE.MeshStandardMaterial(o);
    const skin = (name, o) => this.skinned(name, o);
    // THE BUILDING. Every surface is a photograph at its true size (`kettle/skin.js`), laid from the world, so a wall's courses run level with
    // every other wall's. Coursed brick and lapped sheet are read once (`mixing: 0`): a second reading would cross its own joints.
    const coursed = { mixing: 0, drift: 0.22 };
    M.brick = skin('brick', { ...coursed });
    M.firebrickWall = skin('firebrick', { ...coursed });
    M.farBrick = skin('brick', { color: 0xb8aca4, mixing: 0.85, drift: 0.3, scale: 4.6 });   // a course cannot be told out there; the soot can
    M.farSheet = skin('sheet', { color: 0xa8a4a0, metalness: 0.1, mixing: 0.6, drift: 0.5, scale: 3.4 });
    M.sheet = skin('sheet', { metalness: 0.25, mixing: 0, drift: 0.2 });
    M.wallConcrete = skin('concrete', { mixing: 0.35, drift: 0.2 });
    M.panel = skin('plate', { color: 0xa8a48c, metalness: 0.15, drift: 0.16 });
    M.slab = M.concrete = skin('concrete', { drift: 0.18 });
    // Roof sheets run down their slope, which the builder says in the mesh's own uvs.
    M.roofSheet = skin('sheet', { color: 0xa8a29c, metalness: 0.2, box: false, mixing: 0, drift: 0.35 });
    M.hallRoof = M.roofSheet;
    // Floors: worn, oiled, wet in their low places (`kettle/grime.js` `wornFloor`).
    M.floorSlab = wornFloor(skin('floor', { mixing: 0.6, drift: 0.3 }));
    M.floorPaver = wornFloor(skin('paver', { mixing: 0, drift: 0.35 }), { wet: 0.35 });
    M.floorDeck = wornFloor(skin('tread', { metalness: 0.45, mixing: 0, drift: 0.25 }), { wet: 0 });
    M.paver = M.floorPaver;
    M.deckPlate = skin('tread', { metalness: 0.45, mixing: 0, drift: 0.2 });
    // STEEL AND IRON, by how they have weathered.
    M.steel = skin('steel', { metalness: 0.35, drift: 0.2 });
    M.darkSteel = skin('iron', { metalness: 0.5, drift: 0.2 });
    M.rusted = skin('rust', { color: 0xc4c0be, metalness: 0.2, drift: 0.25 });
    M.shell = skin('shell', { color: 0xc6c2c0, metalness: 0.3, mixing: 0, box: false, drift: 0.35 });
    M.clad = skin('plate', { metalness: 0.2, drift: 0.2 });
    M.oldIron = skin('iron', { color: 0xb0aaa4, metalness: 0.45, drift: 0.2 });
    M.paintYellow = skin('plate', { color: 0xb0884a, metalness: 0.1, drift: 0.2 });
    M.paintRed = skin('plate', { color: 0x9a4030, metalness: 0.1, drift: 0.2 });
    M.drumB = skin('plate', { color: 0x8c4a38, metalness: 0.15, drift: 0.2 });
    M.crate = skin('timber', { drift: 0.2 });
    M.crateB = skin('timber', { color: 0xd8c4a8, drift: 0.2 });
    M.timber = skin('timber', { color: 0xc4b8a8, drift: 0.25 });
    // WHAT LIES IN HEAPS, and the scanned lumps of it.
    M.ore = skin('ore', { drift: 0.2 });
    M.slagRock = skin('clinker', { drift: 0.2 });
    M.lime = skin('rock', { color: 0xf0ece2, drift: 0.15 });
    M.sand = skin('concrete', { color: 0xe6d2ac, bump: 0.4, rough: [0, 1], drift: 0.2 });
    M.burntSand = skin('concrete', { color: 0x7d6a58, bump: 1.6, rough: [0, 0.95], drift: 0.4 });
    M.props = skin('props', { box: false, mixing: 0, drift: 0.08 });
    M.props.vertexColors = true;
    M.oreB = std({ color: 0x3f4a50, roughness: 0.9, metalness: 0.15 });
    M.ingot = skin('steel', { color: 0xffffff, metalness: 0.75, rough: [0.7, 0], drift: 0.15 });
    M.ingot.color.setRGB(2.6, 2.7, 2.8);
    M.brass = std({ color: 0x9a7a40, roughness: 0.42, metalness: 0.9 });
    M.copper = std({ color: 0x74503f, roughness: 0.52, metalness: 0.85 });
    M.rubber = std({ color: 0x1c1a1a, roughness: 0.9, metalness: 0 });
    M.paint2 = std({ color: 0xcfc8b8, roughness: 0.7, metalness: 0 });
    // The bench is cast iron with blackened rims, its trays firebrick: the student works on it, so it keeps its own quiet iron.
    const metal = (paint, base, rust, seed, weather, panels) => {
      const m = buildMaterial(platedMetal({ paint, metal: base, rust, panels, seed, weather, size: texSize(256) }), { repeat: 0.75, roughness: 1.0 });
      m.normalScale.set(1.2, 1.2);
      m.aoMapIntensity = 0.85;
      return m;
    };
    M.castIron = metal('#5a544b', '#4a453e', '#6a4a30', 105, 0.55, 3);
    M.darkIron = metal('#2e2a26', '#3a3530', '#5a4030', 107, 0.5, 4);
    M.firebrick = std({ color: 0x7d5644, roughness: 1.0, metalness: 0 });
    // THE CHEMISTS' ROOMS: joinery cut from single planks of the scanned timber, a stone bench top, glazed tiles (their tones in vertex colour), washed cloths.
    M.joinery = skin('timber', { color: 0xb08a62, box: false, mixing: 0, drift: 0.12 });
    M.stone = skin('floor', { color: 0x67645f, mixing: 0.5, drift: 0.2, rough: [0.8, 0] });
    M.fireclay = skin('concrete', { color: 0xc08a66, drift: 0.35 });
    M.tile = std({ color: 0xaea690, roughness: 0.2, metalness: 0, vertexColors: true });
    M.cloth = std({ color: 0x6d7d84, roughness: 0.96, metalness: 0, side: THREE.DoubleSide });
    M.steelBright = std({ color: 0x8b8a86, roughness: 0.34, metalness: 0.9 });
    M.spillBlue = std({ color: 0x35607a, roughness: 0.85, metalness: 0, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    M.apron = std({ color: 0x2c2825, roughness: 0.62, metalness: 0, side: THREE.DoubleSide }); M.coatCloth = std({ color: 0x4a4031, roughness: 0.97, metalness: 0, side: THREE.DoubleSide });
    M.scorch = std({ color: 0x0b0907, roughness: 1, metalness: 0, transparent: true, opacity: 0.17, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });   // laid over itself, size on size, so it has no edge
    M.silver = std({ color: 0xb4b5b2, roughness: 0.46, metalness: 0.85 });   // aluminum and magnesium, cast
    M.spillDark = std({ color: 0x17150f, roughness: 0.22, metalness: 0, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    // Liquids are dark, opaque and still, with a scum on them.
    M.pool = scummed(std({ color: 0x3a3d34, roughness: 0.08, metalness: 0, envMapIntensity: 1.2 }), 0x7a7462);
    M.acid = scummed(std({ color: 0x3f4a2e, roughness: 0.07, metalness: 0, envMapIntensity: 1.2 }), 0x7d7a50);
    // The filter house's: a blue metal hydroxide wet from the press and dried in its trays, the liquid that came through, and a glass of it.
    M.cake = skin('concrete', { bump: 0.5, rough: [0, 0.7], drift: 0.15 }); M.cake.color.setRGB(0.95, 2.7, 4.5);
    M.cakeDry = skin('concrete', { drift: 0.2 }); M.cakeDry.color.setRGB(2.1, 3.5, 4.6);
    M.rinse = std({ color: 0x5d7a80, roughness: 0.08, metalness: 0, envMapIntensity: 1.2 });
    M.liquor = std({ color: 0xb4d2d8, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.4, depthWrite: false });
    // Solutions and gases with a color of their own: nickel, cobalt, chromate, permanganate; chlorine, nitrogen dioxide.
    const clear = (color, opacity) => std({ color, roughness: 0.06, metalness: 0, transparent: true, opacity, depthWrite: false });
    M.solGreen = clear(0x10381f, 0.8); M.solPink = clear(0x6a1c2b, 0.74); M.solYellow = clear(0x8a5e06, 0.8); M.solPurple = clear(0x3a1240, 0.9); M.gasGreen = clear(0x84862a, 0.42); M.gasBrown = clear(0x4a1f06, 0.56);
    M.glass = std({ color: 0xd5dfe2, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false });
    M.glassDark = std({ color: 0x0b100e, roughness: 0.12, metalness: 0.1 });
    // A window from the yard: a century of soot on old glass, the sky in what is left of its shine.
    M.window = windowGlass(std({ color: 0x15181a, roughness: 0.16, metalness: 0 }));
    // The same window from inside: the sky behind the soot. It is daylight, not a lamp: as bright as the dirt lets through.
    M.pane = windowGlass(std({ color: 0x101010, roughness: 0.5, metalness: 0, emissive: 0xb9c2c8, emissiveIntensity: 0.55 }), true);
    M.mesh = std({ color: 0x2f302d, roughness: 0.8, metalness: 0.5, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
    // THE ONE CLEAN THING in a weathered works: the cased instrument keeps its own bright paint and bare metal.
    M.case = std({ color: 0xd6d1c3, roughness: 0.5, metalness: 0.25 });
    M.caseDark = std({ color: 0x2f333a, roughness: 0.55, metalness: 0.4 });
    // A lamp's filament behind frosted glass.
    M.lantern = std({ color: 0x5a4a38, emissive: KETTLE_LAMP, emissiveIntensity: 1.9, roughness: 0.6 });
    // THE ONE FIRE: iron running from the furnace's tap hole, skinning over as it goes (`kettle/molten.js`). It does not bloom.
    M.iron = molten(std({ color: 0x1a1210, emissive: 0xffffff, emissiveIntensity: 1, roughness: 0.75 }));

    this.lab = labMaterials();
    for (const m of new Set([...Object.values(M), ...Object.values(this.lab)])) {
      this.own(m);
      for (const t of m.userData?.surfaceMaps || []) this.own(t);
    }
    for (const m of [M.brick, M.firebrickWall, M.wallConcrete, M.sheet, M.panel]) wallMaterial(m, w => { this.own(w); });
    this.M = M;
    grandMaterials(this);
    this.lanternMat = M.lantern;
  }

  /** A stock material in a skin; `color` only tints the picture. */
  skinned(name, { color = 0xffffff, metalness = 0, roughness = 1, side = THREE.FrontSide, ...o } = {}) {
    const m = new THREE.MeshStandardMaterial({ color, metalness, roughness, side });
    m.name = name;
    m.userData.skinSpec = [name, o];
    return wearSkin(m, name, o);
  }

  /* ------------------------------------------------------------ light and sky */

  initLighting() {
    const { key, hemi } = createKtLights({ shadows: this.t4 });
    this.keyLight = key;
    this.scene.add(key, key.target, hemi);
    holdShadowUntilAsked(this.scene, key);
    // The haze is the horizon's own colour; near and far are what the voyage reads.
    const amb = this.data.ambience;
    this.scene.fog = new THREE.Fog(amb.fogColor, amb.fogNear, amb.fogFar);
    this.scene.background = KTSKY.horizon.clone();
    const env = createKtEnvironment(this.renderer);
    if (env) {
      this.envTarget = env;
      this.scene.environment = env.texture;
      this.scene.environmentIntensity = 1;
    }
  }

  /* ------------------------------------------------------------ the ground */

  getTerrainHeight(x, z) {
    return this.field.height(x, z);
  }

  initTerrain() {
    const mat = this.own(createKettleGround(this.field, this.data, this.plan));
    this.own(mat.userData.groundMap);
    const geo = this.own(buildKettleTerrainGeometry(this.field, this.data, this.plan));
    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.terrainMesh.name = 'kettle-ground';
    this.terrainMesh.frustumCulled = false;
    this.terrainMesh.userData.phys = 'ground';
    this.terrainMesh.userData.noWeather = true;
    this.terrainMesh.receiveShadow = this.t4;
    this.scene.add(this.terrainMesh);
  }

  /* ------------------------------------------------------------ the works */

  /** The building, from the plan: its shell is ground (everything stands in it), its fittings are bodies. */
  initWorks() {
    const built = buildWorks(this);
    this.worksShell = built.shell;
    this.worksColliders = built.colliders;
    this.scene.add(built.shell, built.fittings);
    this.shafts = buildShafts(this, KETTLE_SUN);
    this.scene.add(this.shafts);
  }

  /** The furnace and its stoves behind the cast house, the yard's track, the smoke, what has slid off the heaps. */
  initPlant() {
    this.plantColliders = [];
    for (const build of PLANT.PLANT_BUILDERS || []) {
      const node = build(this);
      if (!node) continue;
      this.scene.add(node);
      for (const c of node.userData.colliders || []) this.plantColliders.push({ x: node.position.x + c.x, z: node.position.z + c.z, radius: c.r });
      if (node.userData.advance) this.smoke = node;
    }
  }

  /** The yard: the pad and the lamps on the way to the charge door. */
  initLandmarks() {
    const ctx = this.ctx;
    let posts = 0;
    for (const lm of this.data.landmarks) {
      if (lm.minTier === 'T4' && !tierAtLeast('T4')) continue;
      const y = this.getTerrainHeight(lm.pos[0], lm.pos[2]);
      let node = null;
      if (lm.asset === 'lamp-post') node = PLANT.buildLampPost(ctx, posts++);
      else if (lm.asset === 'landing-pad') node = PLANT.buildLandingPad(ctx, this.field);
      if (!node) continue;
      node.position.set(lm.pos[0], lm.asset === 'landing-pad' ? 0 : y, lm.pos[2]);
      if (!SELF_TURNED.has(lm.asset)) node.rotation.y = lm.rotY || 0;
      node.name = `${lm.asset}@${lm.pos[0]},${lm.pos[2]}`;
      if (lm.asset === 'landing-pad') node.userData.phys = 'ground';
      this.scene.add(node);
      this.landmarkNodes.push({ lm, node });
    }
  }

  /**
   * The way on foot from where the player stands to a site's approach mark, as a list of [x, z]: across the yard to the
   * charge door, then doorway by doorway through the works. The guide arrow follows it (`three/guide-arrow.js`).
   */
  routeTo(siteId, fromPos, toPos = null) {
    const site = this.data.sites.find(s => s.id === siteId);
    if (!site) return null;
    const from = Array.isArray(fromPos) ? fromPos : [fromPos.x, fromPos.z];
    const to = toPos ? [toPos[0], 0, toPos[1]] : site.approachPos;
    return this.plan.routeTo(from[0], from[1], to[0], to[2]);
  }

  /* ------------------------------------------------------------ the sites */

  /** Which way a site faces: toward the ground a player walks in from, derived from `approachPos`. */
  siteFacing(site) {
    const ax = (site.approachPos?.[0] ?? site.pos[0]) - site.pos[0];
    const az = (site.approachPos?.[2] ?? site.pos[2]) - site.pos[2];
    return Math.hypot(ax, az) < 0.01 ? 0 : Math.atan2(ax, az);
  }

  /**
   * Build every host: the piece of the works a bench belongs to (stations.js), placed at its site and turned to
   * face its approach. A site is built whether or not its quest is live yet, so a bench lands in its host the day
   * it goes live. The bench is a part of its host, one object.
   */
  initHosts() {
    for (const site of this.data.sites) {
      const build = HOST_BUILDERS[site.id];
      if (!build || !site.built) continue;
      const host = build(this);
      const g = host.group;
      g.position.set(site.pos[0], this.getTerrainHeight(site.pos[0], site.pos[2]), site.pos[2]);
      g.rotation.y = this.siteFacing(site);
      this.scene.add(g);
      // The sun reaches two of the bays (`CLERESTORY` reach): what stands in the others is under a roof that already shades it.
      if (!SUNLIT.has(site.room)) g.traverse(o => { if (o.isMesh) o.castShadow = false; });

      this.siteMarkers.set(site.questId, { site, group: g, indicator: host.bench.indicator });
      this.registerBenchAnchor(site, g, host.bench, host.benchLocal);

      const cos = Math.cos(g.rotation.y), sin = Math.sin(g.rotation.y);
      const at = (lx, lz) => [g.position.x + lx * cos + lz * sin, g.position.z - lx * sin + lz * cos];
      // The host's colliders are in its own frame; the walk wants them in the world's. A host is turned to face its approach, and
      // a turned box would collide as the larger box that holds it, so a box is laid as a row of discs along its long side.
      for (const c of host.colliders) {
        if (c.r !== undefined) { const [x, z] = at(c.lx, c.lz); this.siteColliders.push({ x, z, radius: c.r }); continue; }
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

  /** Record where a bench's working surface is, in world terms. */
  registerBenchAnchor(site, group, bench, local) {
    const cos = Math.cos(group.rotation.y), sin = Math.sin(group.rotation.y);
    const [lx, ly, lz] = local;
    this.benchAnchors.set(site.questId, {
      siteId: site.id,
      position: [group.position.x + lx * cos + lz * sin, group.position.y + (ly || 0), group.position.z - lx * sin + lz * cos],
      rotationY: group.rotation.y,
      topY: group.position.y + (ly || 0) + bench.topY,
      dormant: bench.dormant
    });
  }

  /** Case the bench instrument up, or open it. One object, two states. */
  setBenchDeployed(questId, deployed) {
    const anchor = this.benchAnchors.get(questId);
    if (anchor?.dormant) anchor.dormant.visible = !deployed;
    if (anchor) {
      if (deployed && !anchor.open) this.benchesOpen++;
      if (!deployed && anchor.open) this.benchesOpen--;
      anchor.open = deployed;
    }
  }

  /** The working surface for a quest's site, or null if it has no bench. */
  benchAnchor(questId) {
    return this.benchAnchors.get(questId) || null;
  }

  /** Light a site's indicator when its quest is complete: the world reads state, it never keeps it. */
  setSiteComplete(questId, complete) {
    const marker = this.siteMarkers.get(questId);
    if (!marker?.indicator) return;
    marker.indicator.material.emissiveIntensity = complete ? 1.7 : 0;
    marker.indicator.material.color.setHex(complete ? KETTLE_LAMP : 0x4a4038);
  }

  /* ------------------------------------------------------------ lamps, bake, walls */

  /** THE WORK LAMPS SHARE THREE LIGHTS: only the lamps round the player need a real light at all (lamp-pool.js). */
  initLampPool() {
    this.lampPool = new LampPool(this.scene, 3, { renderer: this.renderer });
    this.scene.updateMatrixWorld(true);
    for (const mark of this.lamps) {
      this.lampPool.add({ ...mark.userData.lamp, position: mark.getWorldPosition(new THREE.Vector3()) });
    }
  }

  /** WHAT NEVER MOVES IS BAKED. The cased instruments and the indicators stay their own meshes. */
  bakeStatics() {
    // The walls carry their grime in vertex colour (`kettle/grime.js`): the bake keeps it.
    const keep = this.builtKit ? ['color'] : [];
    const bake = (group) => {
      group.traverse(o => { if (o !== group && (o.userData.phys || o.userData.openShell)) o.userData.noMerge = true; });
      // A room's small things are merged apart from its great ones, to be put away sooner (`sight.js`).
      const near = []; group.traverse(o => { if (o.isMesh && o.userData.near && !o.material.transparent) near.push(o); });
      const small = new THREE.Group();
      if (near.length) { group.add(small); group.updateMatrixWorld(true); for (const o of near) small.attach(o); mergeStatic(small, { keep }); small.traverse(o => { if (o.isMesh) o.userData.near = true; }); small.userData.noMerge = true; }
      mergeStatic(group, { keep });
      if (near.length) { small.userData.noMerge = false; group.userData.partBoxes = [...(group.userData.partBoxes || []), ...(small.userData.partBoxes || [])]; delete small.userData.partBoxes; }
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
      bake(node);
    }
    // The building's shell is ground, and it is baked too: one mesh per material, each still tagged as ground.
    mergeStatic(this.worksShell, { keep });
    this.worksShell.traverse(o => { if (o.isMesh) o.userData.phys = 'ground'; });
    // Then, where the world is going to be drawn, the props are baked together, a material at a time, by room, and in the yard by patch of
    // ground (kettle/sight.js). The checks build a world with no renderer and read it prop by prop, as it was laid out.
    this.staticMerge = this.drawn ? this.sight.bake({ keep, cell: this.bakeCell }) : null;
    const owned = new Set(this.disposables);
    this.scene.traverse(o => {
      const g = o.userData.ownGeometry;
      if (g && !owned.has(g)) { owned.add(g); this.own(g); }
    });
  }

  /**
   * The colliders the walk is held against: every wall and railing of the works (boxes, from the plan), the rings round
   * the two heaps, the halls' stanchions, the furnace and its stoves, the yard's lamp posts, and every host's machinery.
   */
  buildColliders() {
    for (const { lm, node } of this.landmarkNodes) {
      const rot = node.rotation.y;
      for (const c of node.userData.colliders || []) {
        const [dx, dz] = yawPoint(c.x, c.z, rot);
        this.colliders.push({ x: lm.pos[0] + dx, z: lm.pos[2] + dz, radius: c.r });
      }
    }
    for (const c of this.plan.wallColliders()) this.colliders.push(c);
    for (const c of this.plan.ringColliders()) this.colliders.push(c);
    for (const c of this.worksColliders) this.colliders.push(c);
    for (const c of this.plantColliders) this.colliders.push(c);
    for (const c of this.siteColliders) this.colliders.push(c);
    for (const c of this.clutterColliders) this.colliders.push(c);
    for (const c of this.grand.colliders) this.colliders.push(c);
  }

  /**
   * CONTACT (built kit only): one map of where things stand on the floor, at a quarter metre, blurred, read by every
   * floor and by the yard's ground in world x, z (`kettle/grime.js`). It is what seats a machine on the floor in rooms
   * the sun never reaches. Built from the colliders the walk already has, so it is exactly what stands there.
   */
  initGrime() {
    if (!this.builtKit) return;
    const boxes = [...this.plan.wallColliders(), ...this.grand.colliders];
    const discs = [...this.worksColliders, ...this.siteColliders, ...this.plantColliders, ...this.clutterColliders];
    const b = { ...this.plan.bounds };
    for (const d of this.plantColliders) {
      b.minX = Math.min(b.minX, d.x - d.radius); b.maxX = Math.max(b.maxX, d.x + d.radius);
      b.minZ = Math.min(b.minZ, d.z - d.radius); b.maxZ = Math.max(b.maxZ, d.z + d.radius);
    }
    // The great works stand all over the yard.
    for (const c of this.grand.colliders) { b.minX = Math.min(b.minX, c.minX); b.maxX = Math.max(b.maxX, c.maxX); b.minZ = Math.min(b.minZ, c.minZ); b.maxZ = Math.max(b.maxZ, c.maxZ); }
    this.contact = buildContactMap(b, boxes, discs);
    this.own(this.contact.texture);
    for (const m of [this.M.floorSlab, this.M.floorPaver, this.M.floorDeck]) addContact(m, this.contact, { strength: 1 });
    addContact(this.terrainMesh.material, this.contact, { strength: 0.95 });
  }

  /**
   * THE SCANNED SURFACES. The world is complete with plain stand-ins; every picture its materials wear is fetched here and lands during the
   * flight, each into the texture its shaders already hold. Nothing is fetched in Node.
   */
  initPacks() {
    this.packsReady = fetchSkins(this.renderer);
  }

  /** The works' air on every material: one that arrives later (a deployed bench) gets it from `update`. */
  hangAir(root = this.scene) {
    root.traverse(o => {
      if (!o.isMesh || o === this.sky) return;
      for (const m of [].concat(o.material)) applyKettleAir(m);
    });
  }

  /**
   * INSIDE IS DARK. The mask takes the sun and the sky out of every room and lets the sun through the charge door and
   * the louvred bands. A deployed instrument is built after the world with materials of its own, so `update` puts the
   * mask on whatever has arrived since (as Ligar's `dressLate`).
   */
  initCover() {
    this.cover = makeCover({ sun: KETTLE_SUN, ...this.plan.coverSpec() });
    this.dressLate();
  }

  /** The mask and the air on everything under `root`: a bench's instrument and the crew come later than the works. */
  dressLate(root = this.scene) { this.cover.applyTo(root); this.hangAir(root); }

  /* ------------------------------------------------------------ frame */

  mapGround(x, z) { return mapGround(x, z, this.data, this.plan); }

  update(delta, cameraPos) {
    this.crew?.update(delta, cameraPos);
    this.elapsed += delta;
    ktSkyUniforms.uKtTime.value = this.elapsed;
    if (cameraPos) {
      followCamera(this.sky, cameraPos);
      const moved = followKtShadow(this.keyLight, cameraPos, SHADOW_FOLLOW_STEP);
      paceShadow(this.keyLight, moved, { live: this.benchesOpen > 0 && this.benchMoving !== false, every: 30 });
      this.lampPool?.update(cameraPos);
    }
    if ((this._coverTick = ((this._coverTick ?? 0) + 1) % 10) === 0) this.dressLate();
    if (cameraPos) this.adaptEye(delta, cameraPos);
    this.smoke?.userData.advance(this.elapsed, cameraPos);
    // The dust in a hall is not drawn from across the yard, where it is a pixel or two of the gate. (At 14 m it was seen to switch on in the gate.)
    if (cameraPos) for (const m of this.shafts.children) showShaft(m, cameraPos, 46, 14);
    this.sight.update(cameraPos);
    this.grand.update(this.elapsed, cameraPos);
    // The iron runs down its channel under a skin that forms and tears.
    setMoltenTime(this.elapsed);
  }

  /**
   * THE EYE. A works lit by its lamps is a tenth as bright as the yard, and an eye (or a camera) opens to it: `eye` multiplies the world's
   * exposure while the player is under a roof (stage.js `draw`), coming up over a second and a half and closing faster going out.
   */
  adaptEye(delta, p) {
    const v = this.plan.volumeAt(p.x, p.z);
    const wide = this.lampPool?.clustered ? 1 : 1.25;
    const want = v ? (v.kind === 'hall' ? 1.45 : 1.6) * wide : 1;
    const jump = !this._eyeAt || this._eyeAt.distanceToSquared(p) > 9;
    (this._eyeAt = this._eyeAt || new THREE.Vector3()).copy(p);
    this.eye = jump ? want : this.eye + (want - this.eye) * (1 - Math.exp(-delta / (want > this.eye ? 0.9 : 0.4)));
  }

  dispose() {
    this._disposed = true;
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
  }
}
