/**
 * verdigris.js — Verdigris, Learn world 09 (acids and bases), as a place you walk (T4).
 *
 * Verdigris is A DROWNED FORT IN A REED SWAMP. A masonry enceinte stands in the swamp with its ward flooded; its curtain
 * is broken in places, towers stand at its corners and on its north wall, the keep stands on a plinth in the ward, and
 * the fort's cisterns are low masonry heads out of the water. The Avalon sets down on a timber landing stage in the reeds
 * south-east of the fort; from there BOARDWALKS on piles turn and branch through the reeds, over the moat bridge, through
 * the gatehouse and between the towers. The benches are INSIDE THE FORT: in the gatehouse's winch chamber, in tower
 * chambers up ramps from the boardwalk, in the keep's hall, and down vaulted stairs in three cisterns sunk below the
 * water. The Leach is fought on the pump stage in the ward's north-east corner. `docs/plans/verdigris-world.md` section 8
 * is the site's spec.
 *
 * It is built behind the SAME contract as every walkable Learn world, so the stage, the voyage, the walk HUD and the bench
 * dispatcher treat it as just another place:
 *
 *   scene, data, colliders, terrainMesh, hasFarTerrain, lampPool,
 *   getTerrainHeight(x, z), benchAnchor(questId), setBenchDeployed(questId, on),
 *   setSiteComplete(questId, complete), routeTo(siteId, from, to), update(delta, cameraPos), dispose()
 *
 * WHERE EVERYTHING LIVES
 *   verdigris/fort-plan.js    the fort, the boardwalks, the rooms, the structures, the cover, the way: pure data
 *   verdigris/terrain.js      the swamp's bed, the water, the decks, the masonry and every room's shell
 *   verdigris/stations.js     the eight hosts (host-plan.js says which room each furnishes)
 *   verdigris/plant.js        the lamps, the gate's sluices, the pump stage, the drift, the far country
 *   verdigris/growth.js       the reeds, the ivy, the grass, the dead leaves, the trees
 *   verdigris/water.js        the swamp's surface, a mirror; the falling water
 *   verdigris/atmosphere.js   the photographed sky, the sun, the air
 *   verdigris/pictures.js     the photographs, and when they are fetched; verdigris/skin.js lays them on a material
 *   verdigris/props.js        the scanned objects
 *   verdigris/works/          the great works: what stands on the fort, in its ward, in the marsh and in its rooms (works/index.js)
 * laid out by `tools/gen-verdigris-layout.mjs`. (The first build, two columns of hosts either side of a plank spine over
 * a field of pools, is in `archive/2026-11-16/site-verdigris/`.)
 *
 * THE RULES IT KEEPS: nothing occupies the same space as anything else; a site faces the door the player walks in by;
 * there is one floor (a tower's storeys and a cistern's earth bank are bodies, never walked); ONLY LAMPS ARE LIT (a lamp is
 * a `lampMark` in the lamp pool); what never moves is baked. INSIDE A ROOM THE SUN IS TAKEN AWAY: the cover mask
 * (`lib/cover.js`) covers every room, door, stair and the gate passage, on a phone too.
 */

import * as THREE from 'three';
import verdigrisData from './world-data/verdigris.json' with { type: 'json' };
import { tierAtLeast } from './tier.js';
import { mergeStatic, consolidateStatic } from './materials/pbr-kit.js';
import { setBehind } from './materials/flush.js';
import { LevelMirror, wayInView } from './gpu/mirror.js';
import { seenThrough } from './lib/doorway.js';
import { Sight } from './thornmere/cull.js';
import { fetchSkins } from './verdigris/pictures.js';
import { wearSkin, SKIN_MEAN, skinDetail } from './verdigris/skin.js';
import { swampWater, fallingWater } from './verdigris/water.js';
import { leafMaterial, Reeds, buildGrowth, buildTrees, thinGrowth, ringGrowth } from './verdigris/growth.js';
import { grainTimber } from './verdigris/props.js';
import {
  createVdSkyDome, createVdLights, followVdShadow, createVdEnvironment, vdFogNode, vdSkyUniforms, followCamera, VDSKY, VERDIGRIS_SUN
} from './verdigris/atmosphere.js';
import { makeFortPlan, WATER } from './verdigris/fort-plan.js';
import { makeVerdigrisField, buildGroundGeometry, buildWaterGeometry, buildDecks, buildMasonry, mergeList } from './verdigris/terrain.js';
import * as PLANT from './verdigris/plant.js';
import { HOST_BUILDERS } from './verdigris/stations.js';
import { FILAMENT } from './kettle/kit.js';
import { makeCover } from './lib/cover.js';
import { LampPool } from './lamp-pool.js';
import { paceShadow, holdShadowUntilAsked } from './shadow-pace.js';
import { labMaterials } from './labware.js';
import { attachCrew } from './npc/attach.js';
import { buildWorks, fitRoom, workMaterials, REACH, FINE_ORDER } from './verdigris/works/index.js';
import { comesAt, standAt, standWhole } from './ring.js';

/** How far (m) the player walks before the sun's shadow box follows them. */
const SHADOW_FOLLOW_STEP = 2;

/** The masonry and the decks are merged by material over squares this size, so frustum culling has pieces to cull. */
const SQUARE = 40;

/** The sky and the scanned shapes, which the world is built from: `stage.loadWorld` waits for them. */
export { prepare } from './verdigris/pictures.js';

/** How its props are baked together: the scans' own shade (`color`) goes with them; squares of 60 m, as wide as its open swamp wants. The check counts by the same. */
export const STATIC_MERGE = { keep: ['color', 'vdOut'], cell: 90 };

export class VerdigrisWorld {
  constructor(renderer = null) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.scene.name = 'verdigris';
    this.data = verdigrisData;
    this.colliders = [];
    this.disposables = [];
    this.lamps = [];
    this.hosts = [];
    this.siteMarkers = new Map();
    this.benchAnchors = new Map();
    this.siteColliders = [];
    this.landmarkNodes = [];
    this.movers = [];
    this.elapsed = 0;
    this.benchesOpen = 0;
    // The swamp runs to the horizon on its own; the voyage must not lay a ring over it.
    this.hasFarTerrain = true;
    this.t4 = tierAtLeast('T4');
    // Kettle's built kit (kettle/kit.js): the hosts' and the plant's boxes chamfered, cylinders bevelled, uvs in metres.
    this.builtKit = true;

    // THE FORT, AS A PLAN. The height field, the walk, the colliders, the light mask and the guide all stand on it.
    this.plan = makeFortPlan();
    const pad = this.data.landmarks.find(l => l.asset === 'landing-pad');
    this.field = makeVerdigrisField(this.plan, pad ? [pad.pos[0], pad.pos[2]] : null);

    this.initMaterials();
    this.initLighting();
    this.sky = createVdSkyDome(900);
    this.scene.add(this.sky);
    this.initTerrain();
    this.initPlant();
    this.initWorks();
    this.initLandmarks();
    this.initHosts();
    this.initLampPool();
    this.bakeStatics();
    // What is shown by distance (ring.js), known now so that its shaders are built with the world's.
    for (const h of this.hosts) comesAt(h.group, { at: h.reach + 18, band: 10 });
    this.buildColliders();
    this.initCover();
    // The people who work here, walking their rounds (`npc/attach.js`, `src/npc/crews/verdigris.js`).
    this.crew = attachCrew(this, 'verdigris');
    // The rest of the photographs, into the textures every shader already holds.
    this.eye = 1;
    this.skinsReady = fetchSkins(this.renderer);
  }

  own(...objs) {
    for (const o of objs) if (o && typeof o.dispose === 'function') this.disposables.push(o);
    return objs[0];
  }

  /** What the builders are handed: materials, `own`, the lamp list, the tier, the field and the plan. */
  get ctx() {
    return { M: this.M, own: (...o) => this.own(...o), lamps: this.lamps, t4: this.t4, field: this.field, plan: this.plan, builtKit: this.builtKit };
  }

  /* ---------------------------------------------------------------- materials */

  /**
   * THE FORT'S SURFACES are photographed ones (`verdigris/skin.js`; CC0, `public/textures/verdigris/LICENSE.md`), each lying at its true size.
   * A material's `color` is a tint over its picture, so `like` gives the tint that brings a picture's mean to a wanted colour.
   */
  initMaterials() {
    const M = {};
    const std = o => new THREE.MeshStandardMaterial(o);
    const wear = (skin, opts = {}, o = {}) => wearSkin(std({ roughness: 1, metalness: 0, ...o }), skin, opts);
    const like = (hex, skin, k = 1) => { const c = new THREE.Color(hex), m = new THREE.Color(SKIN_MEAN[skin]); return new THREE.Color(c.r / m.r, c.g / m.g, c.b / m.b).multiplyScalar(k); };
    // THE SWAMP'S BED: mud, and turf on what stands clear of the water; the vertex colours darken it with depth and under the far woods.
    M.ground = wear('mud', { mend: 'turf', dry: true, drift: 0.25 }, { vertexColors: true });
    // THE FORT'S MASONRY: rubble walls patched with other rubble, dressed stone at the foot and round the openings, lichened copings, brick
    // vaults, worn flags. What looks out over the water wears its marks (`marsh`, `moss`).
    const WALL = { mend: 'mend', relief: 0.055, drift: 0.2 };
    M.stone = wear('wall', WALL);
    M.stoneG = wear('wall', { ...WALL, marsh: 1, moss: 0.95 });
    M.stoneSalt = wear('wall', { ...WALL, salt: WATER });
    M.saltedG = wear('wall', { ...WALL, marsh: 1, moss: 0.95, salt: WATER });
    M.coping = wear('dressed', { relief: 0.025, drift: 0.16, mixing: 0 });
    M.copingG = wear('dressed', { mixing: 0, relief: 0.025, drift: 0.16, marsh: 1, moss: 0.95 });
    M.capG = wear('cap', { relief: 0.02, drift: 0.2, marsh: 0.8, moss: 1.05 });
    M.flags = wear('flags', { mixing: 0, relief: 0.022, drift: 0.2, marsh: 0.5, moss: 0.5 });
    M.brick = wear('brick', { mixing: 0, relief: 0.022, drift: 0.22 });
    M.earth = wear('turf', { bump: 1.3, drift: 0.3 });
    M.slit = std({ color: 0x050605, roughness: 1.0, metalness: 0 });
    M.concrete = M.stone;
    // THE BOARDWALKS: weathered boards (each board of the deck is one of the sheet's sixteen), and oak for everything squared or driven.
    const oak = (tint, o = {}) => wear('oak', { box: false, scale: 1.7, mixing: 0.6, drift: 0.2, rough: [0.9, 0.16], ...o }, { color: tint, vertexColors: true });
    M.plank = wear('boards', { box: false, mixing: 0, drift: 0.2, moss: 0.52 }, { vertexColors: true });
    M.plank.userData.onMap = 0x7b6d55;   // From above (the 3D Off map) dry boards have to stand out from the swamp.
    M.deckTimber = oak(0xb8a890);
    M.timberG = oak(0xe6e2d8, { marsh: 1, moss: 0.7 });
    M.rail = oak(0xf2eee6, { moss: 0.6 });
    M.pile = oak(0xa8a294);
    M.pileG = oak(0xa8a294, { marsh: 1, moss: 0.75 });
    M.timber = oak(0xd8c6a6);
    M.timberDark = oak(0x8a7c68);
    M.staves = oak(0xa59680);
    M.deadwood = wear('bark', { box: false }, { color: 0xcfcac0 });
    // Copper gone green, on the roofs and the fittings; painted plate worn through to rust; cast iron; plain rust.
    const metal = (skin, tint, o = {}, metalness = 0.35) => wear(skin, { drift: 0.14, ...o }, { color: tint, metalness });
    M.roof = metal('copper', 0xffffff, { box: false, marsh: 0 }, 0.25);
    M.roof.side = THREE.DoubleSide;
    M.patina = metal('copper', 0xf2f6f2, { scale: 0.7 });
    M.patinaDark = metal('copper', 0x8f988f, { scale: 0.7 });
    M.copperClad = metal('copper', 0xe9e2d6, { scale: 0.8 });
    M.steel = metal('chipped', 0xf0f2f0, { scale: 0.8 }, 0.45);
    M.darkSteel = metal('iron', 0xa8adab, { scale: 0.6 }, 0.6);
    M.castIron = metal('iron', 0xd2d2ce, { scale: 0.7 }, 0.55);
    M.rusted = metal('rust', 0xffffff, { scale: 0.7 }, 0.3);
    M.shade = metal('paint', like(0x3c4a40, 'paint'), { scale: 0.5 }, 0.2);
    M.shade.side = THREE.DoubleSide;
    M.benchTop = metal('copper', 0xa2a69c, { scale: 0.6 }, 0.35);
    M.bloom = wear('salt', {}, { color: like(0xb9ccb9, 'salt') });
    M.salt = wear('salt', { bump: 1.6, relief: 0.03 });
    M.silt = wear('mud', { drift: 0.2 });
    M.rubble = M.stone;
    M.brass = metal('iron', like(0xb5924e, 'iron', 0.8), { scale: 0.35, rough: [0.55, 0] }, 0.95);
    M.copper = metal('iron', like(0xa8683f, 'iron', 0.8), { scale: 0.35, rough: [0.6, 0] }, 0.95);
    // Painted things: grey chipped paint tinted to each colour.
    const paint = (hex, o = {}, metalness = 0.05) => metal('paint', like(hex, 'paint'), { scale: 0.8, ...o }, metalness);
    M.drumB = paint(0x6e3226);
    M.paintBlue = paint(0x34586e);
    M.paintYellow = paint(0xa88238);
    M.paintRed = paint(0x7a2c22);
    M.paint2 = paint(0xc9cabb);
    M.board = paint(0x23282a);
    M.wicker = wear('sacking', { box: false, scale: 2.4, bump: 2.4, mixing: 0 }, { color: like(0x5e5344, 'sacking', 0.95) });
    M.sacks = wear('sacking', { scale: 1.2, bump: 1.2 }, { color: like(0xb5aa90, 'sacking') });
    M.rope = wear('sacking', { scale: 0.5 }, { color: like(0x8a7a58, 'sacking') });
    M.rubber = std({ color: 0x141312, roughness: 0.72, metalness: 0 });
    M.props = wear('props', { box: false, mixing: 0, drift: 0.1 });
    // WATER: the swamp's, a mirror (`verdigris/water.js`); what stands in the vats and the twin cell has only the light over it.
    this.mirror = this.t4 && this.renderer ? new LevelMirror({ y: WATER, scale: 0.5, every: 2, least: 0.012, hide: () => this.unmirrored }) : null;
    M.swamp = swampWater({ mirror: this.mirror });
    M.water = std({ color: 0x0c0d08, roughness: 0.04, metalness: 0 });
    M.fall = fallingWater();
    M.glass = std({ color: 0xdfe8e2, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false });
    M.glassCarboy = std({ color: 0x1d3022, roughness: 0.06, metalness: 0 });
    M.glassAmber = std({ color: 0x3a1c08, roughness: 0.06, metalness: 0 });
    M.cork = wear('sacking', { scale: 0.4 }, { color: like(0x8f6d48, 'sacking') });
    M.steelBright = std({ color: 0xb4b6b4, roughness: 0.35, metalness: 0.9 });
    M.glassDark = std({ color: 0x0f1214, roughness: 0.08, metalness: 0.2 });
    // Coloured water: each vessel's own colour is in its vertices. Seen through in glass; in a tank only its surface shows.
    M.dye = std({ color: 0xffffff, roughness: 0.05, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false });
    M.dyeTank = std({ color: 0xffffff, roughness: 0.05, vertexColors: true });
    M.leadSheet = metal('iron', like(0x4d5156, 'iron'), { scale: 0.9, rough: [0.8, 0.2] }, 0.5);
    // THE ONE CLEAN THING in a weathered fort: the cased instrument keeps its own bright paint and bare metal.
    M.case = metal('paint', like(0xcdcdbd, 'paint'), { scale: 1.6, bump: 0.5, rough: [0.7, 0], mixing: 0 }, 0.05);
    M.caseDark = std({ color: 0x23282a, roughness: 0.5, metalness: 0.4 });
    // The one warm thing: an amber filament behind glass.
    M.lantern = std({ color: 0x5a4a38, emissive: 0xffa850, emissiveIntensity: 9, roughness: 0.6 });
    // What grows.
    M.reed = leafMaterial('plants', { sway: 0.10, up: 0.5 });
    M.leaf = leafMaterial('plants', { up: 0.3 });
    M.grass = leafMaterial('plants', { up: 0.9 });

    // The great works' own: round masonry, turning iron, sailcloth (`works/materials.js`).
    Object.assign(M, workMaterials());
    // A copper roof is only ever seen from outside: the rooms' darkness (`initCover`) must not reach up through it.
    M.roof.userData.noWorldCover = true;

    // The sun's map is drawn from the walls' lit faces: from their backs, light leaked round a tower's corner onto what clings to its shaded side.
    setBehind(M.stoneG); setBehind(M.brick, 2); // dressed corners and lintels are flush with the walls
    for (const m of [M.stoneG, M.saltedG, M.copingG, M.capG, M.earth, M.timberG, M.plank]) m.shadowSide = THREE.FrontSide;

    // The laboratory glass, china and metal of the two benches' work tables (`labware.js`).
    this.lab = labMaterials();
    for (const m of new Set([...Object.values(M), ...Object.values(this.lab)])) this.own(m);
    this.M = M;
    this.lanternMat = M.lantern;
  }

  /* ------------------------------------------------------------ light and sky */

  initLighting() {
    const { key, hemi } = createVdLights({ shadows: this.t4 });
    this.keyLight = key;
    this.scene.add(key, key.target, hemi);
    holdShadowUntilAsked(this.scene, key);
    // The air (`atmosphere.js` `vdFogNode`): haze by these two distances, in the colour of the sky behind it, and the mist on the water.
    const amb = this.data.ambience;
    this.scene.fog = new THREE.Fog(amb.fogColor, Math.max(amb.fogNear, 12), amb.fogFar * 1.9);
    if (this.renderer) this.scene.fogNode = vdFogNode(this.scene);
    this.scene.background = VDSKY.horizon.clone();
    const env = createVdEnvironment(this.renderer);
    if (env) {
      this.envTarget = env;
      this.scene.environment = env.texture;
      this.scene.environmentIntensity = 0.9;
    }
  }

  /* ------------------------------------------------------------ the ground */

  getTerrainHeight(x, z) {
    return this.field.height(x, z);
  }

  /** Merge lists of geometries by material over squares, into one group of `phys` meshes. */
  mergedGroup(name, lists, mats, { phys = 'ground', noShadow = [], square = SQUARE } = {}) {
    const group = new THREE.Group();
    group.name = name;
    group.userData.phys = phys;
    group.userData.noMerge = true;
    for (const [key, list] of Object.entries(lists)) {
      const squares = new Map();
      for (const g of list) {
        g.computeBoundingBox();
        const c = g.boundingBox.getCenter(new THREE.Vector3());
        const sk = `${Math.floor(c.x / square)},${Math.floor(c.z / square)}`;
        if (!squares.has(sk)) squares.set(sk, []);
        squares.get(sk).push(g);
      }
      for (const [sk, gs] of squares) {
        const geo = mergeList(gs);
        if (!geo) continue;
        const m = new THREE.Mesh(this.own(geo), mats[key]);
        m.name = `${name}:${key}@${sk}`;
        m.castShadow = this.t4 && !noShadow.includes(key);
        m.receiveShadow = this.t4;
        group.add(m);
      }
    }
    this.scene.add(group);
    return group;
  }

  /** The bed, the water, the boardwalks and the masonry. The bed, the decks and the masonry are GROUND; the water is ambient. */
  initTerrain() {
    const ground = this.own(buildGroundGeometry(this.plan));
    this.terrainMesh = new THREE.Mesh(ground, this.M.ground);
    this.terrainMesh.name = 'verdigris-ground';
    this.terrainMesh.frustumCulled = false;
    this.terrainMesh.userData.phys = 'ground';
    this.terrainMesh.userData.noWeather = true;
    this.terrainMesh.receiveShadow = this.t4;
    this.scene.add(this.terrainMesh);

    const M = this.M;
    this.decks = this.mergedGroup('boardwalks', buildDecks(this.plan), { plank: M.plank, timber: M.timberG, pile: M.pileG, rail: M.rail });
    this.masonry = this.mergedGroup('fort', buildMasonry(this.plan),
      { stone: M.stoneG, salted: M.saltedG, coping: M.copingG, cap: M.capG, brick: M.brick, flags: M.flags, earth: M.earth, timber: M.deckTimber, roof: M.roof, slit: M.slit, rubble: M.props, iron: M.rusted }, { noShadow: ['flags', 'slit'] });

    // The water over the swamp, the moat and the ward: one sheet, ambience (nothing stands on it).
    const water = new THREE.Mesh(this.own(buildWaterGeometry(this.plan)), M.swamp);
    water.name = 'verdigris-water';
    water.renderOrder = 2;
    water.frustumCulled = false;
    water.userData.phys = 'ambient';
    water.userData.noMerge = true;
    water.userData.noWeather = true;
    this.waterMesh = water;
    this.scene.add(water);
    // The twin cell's water stands at a level of its own, which the swamp's mirror does not show.
    const twin = new THREE.Mesh(this.own(buildWaterGeometry(this.plan, { inner: true })), M.water);
    twin.name = 'twin-water';
    Object.assign(twin.userData, { phys: 'ambient', noMerge: true, noWeather: true });
    this.scene.add(twin);
  }

  /** The lamps along the boardwalks, the reeds, the gate's sluices, the far country. */
  initPlant() {
    this.plantColliders = [];
    for (const build of PLANT.PLANT_BUILDERS) {
      const node = build(this);
      if (!node) continue;
      this.scene.add(node);
      for (const m of node.userData.movers || []) this.movers.push(m);
      for (const c of node.userData.colliders || []) this.plantColliders.push(c.minX !== undefined ? { ...c } : { x: c.x, z: c.z, radius: c.r });
    }
    // What grows: the reeds are listed afresh as the player turns; the water shows them too, so a thing counts as seen with its image.
    this.reeds = new Reeds(this);
    this.sight = new Sight(WATER);
    this.growth = ringGrowth(buildGrowth(this));
    this.scene.add(this.reeds.group, this.growth, buildTrees(this));
    this.scene.userData.beforeDraw = (renderer, camera) => {
      if (this.sight.look(camera)) { this.reeds.fill(this.sight); thinGrowth(this.growth, this.sight.at); this.thinWorks(this.sight.at); }
      // In a chamber or down a stair the swamp's water is in sight only through the way out.
      if (!this.mirror || (this.under && !wayInView(camera, this.waysOut))) return;
      skinDetail.value = 0;
      this.mirror.draw(renderer, this.scene, camera);
      skinDetail.value = 1;
    };
  }

  /** THE GREAT WORKS (`verdigris/works/`): the gate's towers, the crowns, the engine, the wheel, the mill, the giant. All of it off the walk. */
  initWorks() {
    this.works = buildWorks(this);
  }

  /** The works' bolts, links and crockets are drawn from near by only, and what turns inside a building from where it can be made out. */
  thinWorks(eye) {
    for (const o of this.fineWorks || []) standAt(o, eye);
  }

  /** The landing stage's pad. */
  initLandmarks() {
    for (const lm of this.data.landmarks) {
      if (lm.minTier === 'T4' && !tierAtLeast('T4')) continue;
      if (lm.asset !== 'landing-pad') continue;
      const node = PLANT.buildLandingPad(this.ctx, this.field);
      node.position.set(lm.pos[0], this.plan.height(lm.pos[0], lm.pos[2]), lm.pos[2]);
      // Its painted marks lie on poured stone that has weathered as the copings have.
      node.traverse(o => {
        if (!o.isMesh || !o.material.map || o.material.userData.skin) return;
        const m = new THREE.Color(SKIN_MEAN.cap);
        o.material.color.setRGB(0.9 / m.r, 0.9 / m.g, 0.9 / m.b);
        wearSkin(o.material, 'cap', { relief: 0.012, drift: 0.35, moss: 0.52 });
        o.material.userData.onMap = 0x857f75;
      });
      node.name = `${lm.asset}@${lm.pos[0]},${lm.pos[2]}`;
      node.userData.phys = 'ground';
      this.scene.add(node);
      this.landmarkNodes.push({ lm, node });
    }
  }

  /**
   * The way on foot from where the player stands to a site's approach mark, as a list of [x, z]: door by door along the
   * boardwalks, up a ramp or down a stair, in at the room's door. The guide follows it.
   */
  routeTo(siteId, fromPos, toPos = null) {
    const site = this.data.sites.find(s => s.id === siteId);
    if (!site) return null;
    const from = Array.isArray(fromPos) ? fromPos : [fromPos.x, fromPos.z];
    const to = toPos ? [toPos[0], 0, toPos[1]] : site.approachPos;
    return this.plan.routeTo(from[0], from[from.length === 3 ? 2 : 1], to[0], to[2]);
  }

  /* ------------------------------------------------------------ the sites */

  /** Which way a site faces: toward the door a player walks in by, derived from `approachPos`. */
  siteFacing(site) {
    const ax = (site.approachPos?.[0] ?? site.pos[0]) - site.pos[0];
    const az = (site.approachPos?.[2] ?? site.pos[2]) - site.pos[2];
    return Math.hypot(ax, az) < 0.01 ? 0 : Math.atan2(ax, az);
  }

  /** Build every host in its room, turned to face its door. The bench is a part of its host, one object. */
  initHosts() {
    for (const site of this.data.sites) {
      const build = HOST_BUILDERS[site.id];
      if (!build) continue;
      const host = build(this);
      const g = host.group;
      const fit = fitRoom(this, site.id, host.room);
      if (fit) { g.add(fit.group); host.colliders.push(...fit.colliders); }
      g.position.set(site.pos[0], this.getTerrainHeight(site.pos[0], site.pos[2]), site.pos[2]);
      g.rotation.y = this.siteFacing(site);
      this.scene.add(g);
      for (const m of host.movers || []) this.movers.push(m);
      // No sun comes into a chamber for its things to stand in the way of.
      g.traverse(o => { if (o.isMesh) o.castShadow = false; });
      this.hosts.push(this.wayTo(site, g));

      this.siteMarkers.set(site.questId, { site, group: g, indicator: host.bench.indicator });
      this.registerBenchAnchor(site, g, host.bench, host.benchLocal);

      const cos = Math.cos(g.rotation.y), sin = Math.sin(g.rotation.y);
      const at = (lx, lz) => [g.position.x + lx * cos + lz * sin, g.position.z - lx * sin + lz * cos];
      // Every room faces along an axis, so a host turns by a quarter turn and its box colliders stay boxes, exactly.
      for (const c of host.colliders) {
        if (c.r !== undefined) { const [x, z] = at(c.lx, c.lz); this.siteColliders.push({ x, z, radius: c.r }); continue; }
        const pts = [[c.lx - c.hw, c.lz - c.hd], [c.lx + c.hw, c.lz + c.hd]].map(([a, b]) => at(a, b));
        this.siteColliders.push({ minX: Math.min(pts[0][0], pts[1][0]), maxX: Math.max(pts[0][0], pts[1][0]), minZ: Math.min(pts[0][1], pts[1][1]), maxZ: Math.max(pts[0][1], pts[1][1]) });
      }
    }
  }

  /**
   * WHAT STANDS IN A CHAMBER IS DRAWN WHEN IT CAN BE SEEN: from inside it, from its door or stair, or from outside through the doorway (as far
   * as its lamps show; a cistern only from by its stair's head).
   */
  showRooms(p) {
    const here = this.plan.volumeAt(p.x, p.z);
    this.under = here?.kind === 'room' || here?.kind === 'stair';
    if (this.under) this.waysOut = this.hosts.filter(h => h.mouth && h.ways.has(here.id)).map(({ mouth: m }) => ({ minX: m.x - 2.5, maxX: m.x + 2.5, minY: WATER - 1, maxY: WATER + 7, minZ: m.z - 2.5, maxZ: m.z + 2.5 }));
    // From inside a chamber another is seen only through both their mouths.
    const out = this.under ? this.hosts.filter(h => h.mouth && h.ways.has(here.id)).map(h => ({ ...h.mouth, half: 2.5 })) : null;
    for (const h of this.hosts) {
      const mine = here && h.ways.has(here.id);
      if (mine) standWhole(h.group); else standAt(h.group, p, Boolean(h.mouth && (!out || out.some(m => seenThrough(p, m, { minX: h.mouth.x - 2.5, maxX: h.mouth.x + 2.5, minZ: h.mouth.z - 2.5, maxZ: h.mouth.z + 2.5 }))) && (p.x - h.mouth.x) * h.mouth.nx + (p.z - h.mouth.z) * h.mouth.nz > -0.5));
    }
  }

  /** A host with the volumes it is seen from inside, and the mouth it is seen into from outdoors: its middle, and the way it looks. */
  wayTo(site, group) {
    const room = this.plan.rooms.find(r => r.site === site.id), ways = new Set([room.id]);
    let at = room.vol, way = null, mouth = null;
    for (let i = 0; i < 4 && !mouth; i++) {
      const o = at.openings.find(q => !ways.has(q.to));
      if (!o) break;
      const next = this.plan.byId.get(o.to), t = at.rect, mid = (o.lo + o.hi) / 2;
      if (next.kind === 'door' || next.kind === 'stair') { ways.add(next.id); way = way || next.kind; at = next; continue; }
      mouth = { minX: [t.minX, mid, -1, 0], maxX: [t.maxX, mid, 1, 0], minZ: [mid, t.minZ, 0, -1], maxZ: [mid, t.maxZ, 0, 1] }[o.side];
      mouth = { x: mouth[0], z: mouth[1], nx: mouth[2], nz: mouth[3] };
    }
    return { group, ways, mouth, reach: way === 'stair' ? 13 : 36 };
  }

  /** For the 3D Off map, which is cut above the player's head: a cell inside a wall shows its cut stone, not the swamp. */
  mapGround(x, z) { return this.plan.structureAt(x, z) ? [54, 55, 49] : null; }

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
    if (!marker?.indicator) return;
    marker.indicator.material.emissiveIntensity = complete ? 1.7 : 0;
    marker.indicator.material.color.setHex(complete ? FILAMENT : 0x4a4038);
  }

  /* ------------------------------------------------------------ lamps, bake, walls */

  /** Every lamp is declared to the pool (lamp-pool.js): where it is and whether it is on. */
  initLampPool() {
    this.lampPool = new LampPool(this.scene, 3, { renderer: this.renderer });
    this.scene.updateMatrixWorld(true);
    for (const mark of this.lamps) this.lampPool.add({ ...mark.userData.lamp, position: mark.getWorldPosition(new THREE.Vector3()) });
  }

  /** WHAT NEVER MOVES IS BAKED. The cased instruments, the indicators and what moves stay their own. */
  bakeStatics() {
    // The kit's timber takes its grain before it is merged.
    const oak = new Set([this.M.timber, this.M.timberDark, this.M.staves]);
    grainTimber(this.scene, oak);
    const bake = (group) => {
      group.traverse(o => { if (o !== group && (o.userData.phys || o.userData.openShell)) o.userData.noMerge = true; });
      mergeStatic(group, { keep: ['color'] });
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
    // A chamber's things stay its own, to be left out with it.
    for (const h of this.hosts) h.group.userData.noMerge = true;
    this.staticMerge = this.renderer ? consolidateStatic(this.scene, STATIC_MERGE) : null;
    // What is told by distance comes in over a band (ring.js).
    this.fineWorks = []; this.scene.traverse(o => {
      if (o.isMesh ? o.renderOrder === FINE_ORDER : o.userData.reach && o.userData.mover) this.fineWorks.push(o);
    });
    for (const o of this.fineWorks) comesAt(o, o.isGroup ? { at: o.userData.reach, band: 12 } : { at: REACH, band: 10 });
    const owned = new Set(this.disposables);
    this.scene.traverse(o => {
      const g = o.userData.ownGeometry;
      if (g && !owned.has(g)) { owned.add(g); this.own(g); }
    });
  }

  /** The walk's walls (every closed side of every volume), the plant and every host's machinery. */
  buildColliders() {
    this.edgeColliders = this.plan.colliders();
    for (const c of this.edgeColliders) this.colliders.push(c);
    for (const c of this.plantColliders) this.colliders.push(c);
    for (const c of this.siteColliders) this.colliders.push(c);
  }

  /**
   * INSIDE IS COVERED. The mask takes the sun and most of the sky out of every room, door, stair and the gate passage;
   * the sun reaches the floor inside a door that faces it. A deployed instrument arrives later with materials of its own;
   * `update` covers it.
   */
  initCover() {
    this.cover = makeCover({ sun: VERDIGRIS_SUN, ...this.plan.coverSpec([VERDIGRIS_SUN.x, VERDIGRIS_SUN.y, VERDIGRIS_SUN.z]) });
    this.cover.applyTo(this.scene);
  }

  /** The cover on every material, the crew's and a bench's too, which come later. */
  dressLate(root = this.scene) { this.cover.applyTo(root); }

  /* ------------------------------------------------------------ frame */

  /** What the water's picture leaves out: the water, its bed, the boards' faces, whatever stands in a chamber. */
  get unmirrored() {
    if (!this._unmirrored) {
      this._unmirrored = [this.waterMesh, this.terrainMesh, ...this.hosts.map(h => h.group)];
      this.scene.traverse(o => { if (/^(boardwalks:plank|dead-leaves|fort:(flags|slit))/.test(o.name)) this._unmirrored.push(o); });
      // Nor bolts, links and crockets, which the ripples would lose.
      this.scene.traverse(o => { if (o.isMesh && o.renderOrder === FINE_ORDER) this._unmirrored.push(o); });
    }
    return this._unmirrored;
  }

  /**
   * THE EYE. A chamber lit by two oil lamps is a twentieth as bright as the marsh, and an eye (or a camera) opens to it: `eye` multiplies the
   * world's exposure under a roof (stage.js `draw`), coming up over a second and a half and closing faster going out.
   */
  adaptEye(delta, p) {
    const kind = this.plan.volumeAt(p.x, p.z)?.kind, wide = this.lampPool?.clustered ? 1 : 1.2;
    const want = kind === 'room' ? 2.3 * wide : kind === 'stair' ? 1.9 * wide : kind === 'door' ? 1.6 : kind === 'gate' ? 1.35 : 1;
    const jump = !this._eyeAt || this._eyeAt.distanceToSquared(p) > 9;
    (this._eyeAt = this._eyeAt || new THREE.Vector3()).copy(p);
    this.eye = jump ? want : this.eye + (want - this.eye) * (1 - Math.exp(-delta / (want > this.eye ? 0.9 : 0.4)));
  }

  update(delta, cameraPos) {
    this.crew?.update(delta, cameraPos);
    this.elapsed += delta;
    vdSkyUniforms.uVdTime.value = this.elapsed;
    if (cameraPos) {
      followCamera(this.sky, cameraPos);
      const moved = followVdShadow(this.keyLight, cameraPos, SHADOW_FOLLOW_STEP);
      paceShadow(this.keyLight, moved, { live: this.benchesOpen > 0 && this.benchMoving !== false, every: 30 });
      this.lampPool?.update(cameraPos);
      this.adaptEye(delta, cameraPos);
      this.showRooms(cameraPos);
    }
    if ((this._coverTick = ((this._coverTick ?? 0) + 1) % 10) === 0) this.dressLate();
    for (const m of this.movers) m.update(this.elapsed);
    this.works.update(this.elapsed, delta);
    this.lanternMat.emissiveIntensity = 9 + Math.sin(this.elapsed * 1.3) * 0.5;
  }

  dispose() {
    this._disposed = true;
    this.crew?.dispose();
    this.crew = null;
    this.envTarget?.dispose();
    this.mirror?.dispose();
    this.reeds?.dispose();
    for (const d of this.disposables) {
      try { d.dispose(); } catch (e) { /* already freed */ }
    }
    this.disposables = [];
    this.scene.clear();
    this.siteMarkers.clear();
    this.benchAnchors.clear();
    this.colliders = [];
    this.lamps = [];
    this.movers = [];
  }
}
