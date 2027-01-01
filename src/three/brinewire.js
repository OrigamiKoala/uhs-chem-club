/**
 * brinewire.js — Brinewire, Learn world 10 (electrochemistry), as a place you walk (T4).
 *
 * Brinewire is A TIDAL BARRAGE ACROSS THE COPPER MARSH. One concrete wall runs north and south between two headlands: on its west
 * the LAGOON, the marsh's brine impounded 10 m up against it, the cell frames and the pylons standing in it; on its east a 12 m
 * DROP to the tailrace basin and the tidal flats. The Avalon sets down on the north abutment; from there the CREST ROAD runs south
 * along the top of the wall between two parapets, past two GATE HOUSES standing off it over the lagoon on piers, to the south
 * abutment; ONE RAMP then goes down the wall's east face in two flights, with a LANDING half way from which an adit runs into the
 * wall to the CELL GALLERY and its three chambers; at the foot, the SWITCHYARD and its rectifier CAGE against the wall. The benches
 * are in those six rooms. The Clamp is fought on the apron at the foot. `docs/plans/brinewire-world.md` section 9 is the spec.
 *
 * It is built behind the SAME contract as every walkable Learn world, so the stage, the voyage, the walk HUD and the bench
 * dispatcher treat it as just another place:
 *
 *   scene, data, colliders, terrainMesh, hasFarTerrain, lampPool,
 *   getTerrainHeight(x, z), benchAnchor(questId), setBenchDeployed(questId, on),
 *   setSiteComplete(questId, complete), routeTo(siteId, from, to), update(delta, cameraPos), dispose()
 *
 * WHERE EVERYTHING LIVES (`src/three/brinewire/`)
 *   barrage-plan.js            the wall, the walks, the rooms, the hall, the tower, the pier, the cover, the way: pure data
 *   terrain.js                 the wall's concrete, the walks' paving, the six rooms' shells
 *   land.js, land-grid.js      the weathered country round it, and the sheets of water
 *   hall.js, tower.js, pier.js the turbine hall, the control tower, the lagoon pier: walked into, no bench in them
 *   deck.js, spillway.js, dredger.js, lines.js, far.js, road.js, clutter.js, growth.js   what is seen from the walk
 *   stations.js                the six hosts (host-plan.js says which room each furnishes)
 *   plant.js                   the ramp's and the gallery's lamps, and the list of everything above
 *   atmosphere.js, water.js    the photographed sky and its light; the two waters and the falls
 *   pictures.js, skin.js       the photographs (CC0, `public/textures/brinewire/LICENSE.md`) and how they are worn
 * laid out by `tools/gen-brinewire-layout.mjs`. (Two earlier builds: `archive/2026-11-17/site-brinewire/`, and the painted one this
 * replaced, `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-26/brinewire-before-photoreal/`.)
 *
 * THE RULES IT KEEPS: nothing occupies the same space as anything else; a site faces the door the player walks in by; there is
 * one floor (the deck over the gallery is a body, never walked); ONLY LAMPS ARE LIT (a lamp is a `lampMark` in the lamp pool);
 * what never moves is baked. INSIDE A ROOM THE SUN IS TAKEN AWAY: the cover mask (`lib/cover.js`) covers every room, passage, the
 * adit, the gallery, the hall and the control room, on a phone too; the sun comes in only by the openings the plan lists.
 */

import * as THREE from 'three';
import brinewireData from './world-data/brinewire.json' with { type: 'json' };
import { tierAtLeast } from './tier.js';
import { texSize, mergeStatic, consolidateStatic, canvas2d } from './materials/pbr-kit.js';
import { setBehind } from './materials/flush.js';
import {
  createBwSkyDome, createBwLights, followBwShadow, createBwEnvironment, bwSkyUniforms, bwFogNode, followCamera, BWSKY, BRINEWIRE_SUN
} from './brinewire/atmosphere.js';
import { wearSkin, applyWear, SKIN_MEAN } from './brinewire/skin.js';
import { fetchSkins } from './brinewire/pictures.js';
import { barrageWater, whiteWater } from './brinewire/water.js';
import { buildLandGeometry, landMaterial, buildWaterGeometry } from './brinewire/land.js';
import { LevelMirror } from './gpu/mirror.js';
import { makeBarragePlan, LAGOON, BASIN, WALL, GALLERY, DECK, ADIT, HALL } from './brinewire/barrage-plan.js';
import { gather } from './brinewire/build.js';
import { makeBrinewireField, buildPaving, buildBarrage, mergeList } from './brinewire/terrain.js';
import * as PLANT from './brinewire/plant.js';
import { labMaterials } from './labware.js';
import { olympiadMaterials } from './olympiad-rooms.js';
import { HOST_BUILDERS } from './brinewire/stations.js';
import { FILAMENT } from './kettle/kit.js';
import { makeCover } from './lib/cover.js';
import { kit, isLite } from './lib/lite.js';
import { yawPoint } from './ember/kit.js';
import { LampPool } from './lamp-pool.js';
import { paceShadow, holdShadowUntilAsked } from './shadow-pace.js';
import { attachCrew } from './npc/attach.js';
import { comesAt, standAt, hasRing } from './ring.js';

const _eye = new THREE.Vector3();

/** Landmarks that are round, or turn themselves: their group is never turned. */
const SELF_TURNED = new Set(['lamp-post', 'landing-pad']);

/** How far (m) the player walks before the sun's shadow box follows them. */
const SHADOW_FOLLOW_STEP = 2;

/** The barrage is merged by material over squares this size, so frustum culling still has pieces to cull. */
const SQUARE = 40;

/** Expanded metal: a diamond mesh, strands opaque and holes cut (alpha), for the cage's walls. */
function expandedMetal(S = 128) {
  const c = canvas2d(S, S);
  const x = c.getContext('2d');
  const img = x.createImageData(S, S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    // Four diamonds across the tile: a strand where the distance to a diamond's edge is small.
    const u = (i / S) * 4, v = (j / S) * 2;
    const fu = Math.abs((u % 1) - 0.5), fv = Math.abs((v % 1) - 0.5);
    const d = fu + fv;
    const strand = Math.abs(d - 0.5) < 0.09;
    const k = (j * S + i) * 4;
    const shade = 120 + ((i * 7 + j * 3) % 17);
    img.data[k] = shade; img.data[k + 1] = shade + 4; img.data[k + 2] = shade + 6;
    img.data[k + 3] = strand ? 255 : 0;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The sky and the scanned shapes, which the world is built from: `stage.loadWorld` waits for them. */
export { prepare } from './brinewire/pictures.js';

export class BrinewireWorld {
  constructor(renderer = null) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.scene.name = 'brinewire';
    this.data = brinewireData;
    this.colliders = [];
    this.disposables = [];
    this.lamps = [];
    this.siteMarkers = new Map();
    this.benchAnchors = new Map();
    this.siteColliders = [];
    this.landmarkNodes = [];
    this.movers = [];
    this.works = [];
    this.elapsed = 0;
    this.scene.userData.beforeDraw = (renderer, camera) => this.mirrorWater(renderer, camera);
    this.benchesOpen = 0;
    // The lagoon, the flats and the headlands run to the horizon on their own; the voyage must not lay a ring over them.
    this.hasFarTerrain = true;
    this.t4 = tierAtLeast('T4');
    // A phone, or a browser without WebGPU, gets the same barrage made lighter (`lib/lite.js`).
    this.lite = kit.lite = isLite(renderer);
    // BUILT SHAPES (the realism pass, `docs/plans/realism-brinewire.md`): Kettle's kit chamfers and bevels every host and
    // plant part and lays its uvs in metres, so every material below is tiled in metres (repeat = 1 / its tile).
    this.builtKit = true;

    // THE BARRAGE, AS A PLAN. The height field, the walk, the colliders, the light mask and the guide all stand on it.
    this.plan = makeBarragePlan();
    const pad = this.data.landmarks.find(l => l.asset === 'landing-pad');
    this.field = makeBrinewireField(this.plan, pad ? [pad.pos[0], pad.pos[2]] : null);

    this.initMaterials();
    this.initLighting();
    this.sky = createBwSkyDome(900);
    this.scene.add(this.sky);
    this.initTerrain();
    this.initPlant();
    this.initLandmarks();
    this.initHosts();
    this.initLampPool();
    this.bakeStatics();
    // What is shown by distance (ring.js), known now so that its shaders are built with the world's.
    for (const { id, parts } of this.rooms || []) { const at = this.roomSeen(id); if (at) for (const o of parts) comesAt(o, { at, band: at * 0.16 }); }
    this.buildColliders();
    this.initCover();
    // The people who work here, walking their rounds (`npc/attach.js`, `src/npc/crews/brinewire.js`).
    this.crew = attachCrew(this, 'brinewire');
    // The rest of the photographs, into the textures every shader already holds.
    this.eye = 1;
    this.skinsReady = fetchSkins(this.renderer);
    kit.lite = false;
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
   * THE BARRAGE'S SURFACES are photographed ones (`brinewire/skin.js`), each lying at its true size. A material's `color` is a tint over its
   * picture, so `like` gives the tint that brings a picture's mean to a wanted colour. `applyWear` is what brine, rain and copper have left on it.
   */
  initMaterials() {
    const M = {};
    const std = o => new THREE.MeshStandardMaterial(o);
    const wear = (skin, o = {}, m = {}) => wearSkin(std({ roughness: 1, metalness: 0, ...m }), skin, o);
    const like = (hex, skin, k = 1) => { const c = new THREE.Color(hex), m = new THREE.Color(SKIN_MEAN[skin]); return new THREE.Color(c.r / m.r, c.g / m.g, c.b / m.b).multiplyScalar(k); };
    M.ground = landMaterial();
    // CONCRETE: the great faces cast against boards in lifts; poured walls and piers; smoother casting indoors and on the walks.
    M.face = applyWear(wear('board', { mixing: 0.6, shift: [0.37, 0.5], drift: 0.22, bump: 1.2 }, { color: 0xe2ddd2 }), { tide: 1, runs: 0.85, green: 0.55 });
    M.concrete = applyWear(wear('pour', { mixing: 0.6, drift: 0.2 }, { color: 0xe4ded4 }), { tide: 1, runs: 0.75, green: 0.4 });
    M.coping = applyWear(wear('cast', { drift: 0.18 }, { color: 0xdcd6ca }), { runs: 0.3, green: 0.15, top: 0.5 });
    M.deck = applyWear(wear('cast', { drift: 0.22 }, { color: 0xd6d3cc }), { top: 0.85 });
    M.vault = applyWear(wear('pour', { drift: 0.2 }, { color: 0xd8d2c6 }), { runs: 0.6, green: 0.25 });
    M.block = applyWear(wear('brick', { mixing: 0.6, shift: [0.5, 0], drift: 0.2 }, { color: 0xeef2f0 }), { runs: 0.3, green: 0.3 });
    M.ashlar = applyWear(wear('ashlar', { shift: [0.5, 0], drift: 0.18, scale: 1.2 }, { color: 0xd8d2c6 }), { runs: 0.55, green: 0.35 });
    setBehind(M.block); setBehind(M.ashlar, 2); setBehind(M.vault, 3); // copings, piers and the barrage's face are flush with them
    M.cast = applyWear(wear('cast', { drift: 0.18 }, { color: 0xf0e8d8 }), { runs: 0.5, green: 0.3 });
    M.floor = applyWear(wear('tallow:floor', { drift: 0.25 }, { color: 0xc4beb2 }), { top: 0.6 });
    M.concreteDark = applyWear(wear('pour', {}, { color: 0xb0aca4 }), { runs: 0.5, green: 0.2 });
    M.paving = applyWear(wear('cast', { drift: 0.22 }, { vertexColors: true }), { top: 0.75 });
    M.brick = applyWear(wear('brick', { mixing: 0.6, shift: [0.5, 0] }, { color: 0xe6eef0 }), { runs: 0.22, green: 0.2 });
    M.brickDark = applyWear(wear('brick', { mixing: 0.6, shift: [0.5, 0] }, { color: 0xa89c92 }), { runs: 0.6 });
    M.slag = wear('rock', { scale: 0.7 }, { color: like(0x47604f, 'rock') });
    M.tiles = wear('tiles', { mixing: 0, drift: 0.12, rough: [0.6, 0] });
    M.marble = wear('marble', { mixing: 0, drift: 0.1, rough: [0.7, 0] });
    M.glazed = wear('glazed', { mixing: 0, drift: 0.1, bump: 0.8, rough: [0.8, 0] });
    for (const [k, n, t] of [['cliffa', 'ember:cliffa', 1.5], ['cliffb', 'ember:cliffb', 1.75], ['boulder', 'ember:boulder', 1.45]]) { M[k] = wear(n, { box: false, mixing: 0, drift: 0.3, bump: 1.1 }); M[k].color.setRGB(t * 0.97, t * 1.02, t * 1.04); }
    M.rocks = wear('rock', { drift: 0.2, bump: 1.3 });
    // METAL. Copper gone green on the roofs; rolled steel; painted plate; cast iron; bare metal where it is worked or carries current.
    const metal = (skin, color, o = {}, metalness = 0.35) => wear(skin, { drift: 0.14, ...o }, { color, metalness });
    M.copperRoof = metal('verdigris:copper', 0xe8f2ec, { box: false, mixing: 0.4 }, 0.25);
    M.copperRoof.side = THREE.DoubleSide;
    M.copperBox = metal('verdigris:copper', 0xe8f2ec, {}, 0.25);
    M.patina = metal('verdigris:copper', 0xffffff, { scale: 0.7 });
    M.patinaDark = metal('verdigris:copper', 0x8f988f, { scale: 0.7 });
    M.copperClad = metal('bellows:bare', like(0x9a6a48, 'bellows:bare', 1.1), { scale: 0.8, rough: [1.2, 0.1] }, 0.8);
    M.steel = metal('bellows:paint', like(0x7b7e76, 'bellows:paint'), { scale: 0.8 }, 0.2);
    M.panel = metal('bellows:paint', like(0x59655f, 'bellows:paint'), { scale: 1.2, bump: 0.6 }, 0.15);
    M.darkSteel = metal('bellows:dark', 0xd8dad8, { scale: 0.7 }, 0.45);
    M.castIron = metal('verdigris:iron', 0xffffff, { scale: 0.7 }, 0.5);
    M.rusted = metal('verdigris:rust', 0xffffff, { scale: 0.7 }, 0.3);
    M.rust = metal('verdigris:rust', 0xf0d8c8, { scale: 0.5 }, 0.15);
    M.gateLeaf = applyWear(metal('bellows:rivet', like(0x55666a, 'bellows:rivet'), { scale: 0.8 }, 0.35), { runs: 0.8, green: 0.2 });
    M.roofSheet = metal('ember:sheet', 0xe2e6e4, { box: false, mixing: 0.4 }, 0.35);
    M.roofSheet.side = THREE.DoubleSide;
    M.rivet = metal('bellows:rivet', like(0x64655e, 'bellows:rivet'), { scale: 1 }, 0.35);
    M.rail = metal('bellows:dark', 0xc8ccc8, { scale: 0.4 }, 0.4);
    M.bolt = M.darkSteel;
    M.tread = metal('bellows:tread', 0xb4b8b4, {}, 0.5);
    M.machined = metal('bellows:bare', 0xc8ccd0, { scale: 0.7, rough: [0.8, 0.05] }, 0.92);
    M.bronze = metal('bellows:bare', like(0x9a7c4c, 'bellows:bare'), { scale: 0.9, rough: [0.9, 0.12] }, 0.92);
    M.winding = metal('bellows:bare', like(0x93603f, 'bellows:bare'), { scale: 0.35, rough: [0.9, 0.16] }, 0.85)
    // Copper just out of the cell: dull, nodular, brown-pink.
    M.cathode = metal('verdigris:iron', like(0x7c5747, 'verdigris:iron'), { scale: 0.35, bump: 1.6, rough: [0.8, 0.1] }, 0.55);
    M.slate = metal('tallow:floor', like(0x34393a, 'tallow:floor'), { bump: 0.4, rough: [0.5, 0.05], scale: 0.7 }, 0);
    // Painted things: grey enamel over plate, tinted to each colour.
    const paint = (hex, o = {}, metalness = 0.05) => metal('bellows:paint', like(hex, 'bellows:paint'), { scale: 0.9, ...o }, metalness);
    M.enamel = paint(0x2f4a3e, { rough: [0.62, 0], bump: 0.7 });
    M.enamelDark = paint(0x24322e, { rough: [0.62, 0], bump: 0.7 });
    M.enamelGrey = paint(0x8a9290, { rough: [0.7, 0], bump: 0.7 });
    M.paintYellow = paint(0xa5803c);
    M.hull = applyWear(paint(0x7c3a2a, { scale: 1.3 }), { tide: 0.5, runs: 0.3, green: 0 });
    M.hullDark = applyWear(paint(0x2c3436, { scale: 1.3 }), { tide: 0.5, runs: 0.25, green: 0 });
    M.drumB = paint(0x7a3426);
    M.paintBlue = paint(0x34566a);
    M.paintRed = paint(0x74382e);
    M.paint2 = paint(0xcfcfc2);
    M.board = paint(0x23282a);
    M.lead = metal('bellows:bare', 0x5d6168, { scale: 0.5, rough: [1, 0.25] }, 0.7);
    M.zinc = metal('bellows:bare', 0x9d9d97, { scale: 0.5, rough: [1, 0.3] }, 0.45);
    M.zincSpent = metal('bellows:bare', 0x7f847c, { scale: 0.4, rough: [1.1, 0.4], bump: 2 }, 0.3);
    M.brass = metal('bellows:bare', like(0xb08d4c, 'bellows:bare', 1.1), { scale: 0.4, rough: [0.8, 0.05] }, 0.95);
    M.copper = metal('bellows:bare', like(0xb0693f, 'bellows:bare', 1.1), { scale: 0.4, rough: [0.8, 0.08] }, 0.92);
    M.benchTop = metal('bellows:bare', 0x8d9692, { scale: 0.7, rough: [1, 0.12] }, 0.6);
    M.benchDark = metal('bellows:dark', 0xb8bcb8, { scale: 0.6 }, 0.4);
    // Timber, stuff, glass, glaze.
    const boards = { mixing: 0.6, shift: [0.5, 0.0769 * 4], drift: 0.2 };
    M.timber = wear('tallow:timber', { scale: 0.7, ...boards }, { color: 0xd2c6b2 });
    M.timberDark = wear('tallow:timber', { scale: 0.7, ...boards }, { color: 0x776a5a });
    // The same, on members laid out along their own grain (`build.js`).
    const member = { box: false, mixing: 0, drift: 0.22 };
    M.plank = wear('tallow:timber', member, { color: 0xd2c8b8 });
    M.plankDark = wear('tallow:timber', member, { color: 0x7d7062 });
    M.pile = applyWear(wear('tallow:timber', member, { color: 0x968a78 }), { tide: 0.35, runs: 0.3, green: 0 });
    M.rubber = wear('tallow:rubber', {}, { color: 0xd0d0d0 });
    M.rope = wear('tallow:sacking', { scale: 0.5 }, { color: like(0x8a7a58, 'tallow:sacking') });
    M.canvas = wear('tallow:sacking', { scale: 2 }, { color: like(0x6d7264, 'tallow:sacking') });
    M.paper = std({ color: 0xe0d9c6, roughness: 0.9 });
    M.void = std({ color: 0x070808, roughness: 1 });
    M.porcelain = std({ color: 0x4c2716, roughness: 0.16 });
    M.porcelainW = std({ color: 0xcfcdc2, roughness: 0.2 });
    M.props = wear('props', { box: false, mixing: 0, drift: 0.08 });
    M.propsB = wear('bellows:props', { box: false, mixing: 0, drift: 0.08 });
    M.propsE = wear('ember:props', { box: false, mixing: 0, drift: 0.08 });
    // The cage's expanded metal: strands kept, holes cut (alpha test, so it still writes depth).
    const mesh = this.own(expandedMetal(texSize(128)));
    M.mesh = std({ color: 0x9aa09a, map: mesh, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.6 });
    // WATER: the lagoon and the tideway, each a mirror while the player stands over it; brine in a tank; the falls (`brinewire/water.js`).
    const mirror = y => (this.t4 && this.renderer && !this.lite ? new LevelMirror({ y, scale: 0.5, every: 2, least: 0.012, hide: () => this.unmirrored }) : null);
    this.mirrors = { lagoon: mirror(LAGOON.water), tail: mirror(BASIN.water) };
    for (const m of Object.values(this.mirrors)) if (m) this.own(m);
    M.lagoon = barrageWater({ mirror: this.mirrors.lagoon });
    M.tail = barrageWater({ mirror: this.mirrors.tail, tide: true });
    M.water = std({ color: 0x0d5a56, roughness: 0.05, metalness: 0 });
    M.fall = whiteWater();
    M.glass = std({ color: 0xd5dfe2, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.24, depthWrite: false });
    M.glazing = std({ color: 0x8fa39c, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.3, depthWrite: false });
    M.glassDark = std({ color: 0x0f1214, roughness: 0.08, metalness: 0.2 });
    // Coloured solutions behind glass: each vessel's own colour is in its vertices.
    M.dye = std({ color: 0xffffff, roughness: 0.05, metalness: 0, vertexColors: true, transparent: true, opacity: 0.84, depthWrite: false });
    // THE ONE CLEAN THING in a weathered works: the cased instrument keeps its own bright paint and bare metal.
    M.case = std({ color: 0xd2d3c6, roughness: 0.42, metalness: 0.05 });
    M.caseDark = std({ color: 0x23282a, roughness: 0.5, metalness: 0.4 });
    // The one warm thing: a filament behind glass.
    M.lantern = std({ color: 0x5a4a38, emissive: 0xffb060, emissiveIntensity: 9, roughness: 0.6 });

    for (const m of new Set(Object.values(M))) this.own(m);
    this.M = M;
    // The glass, china, metal and salts of the four laboratories on the crest (`labware.js`, `olympiad-rooms.js`).
    this.lab = labMaterials(); this.labMore = olympiadMaterials(); for (const m of [...Object.values(this.lab), ...Object.values(this.labMore)]) this.own(m);
    this.lampColor = 0xffe0bc;
    this.lanternMat = M.lantern;
  }

  /** What the water does not show: itself, the falls' spray, the dust in the hall. */
  get unmirrored() { return this.unseen || []; }

  /* ------------------------------------------------------------ light and sky */

  initLighting() {
    const { key, hemi } = createBwLights({ shadows: this.t4 });
    this.keyLight = key;
    this.scene.add(key, key.target, hemi);
    holdShadowUntilAsked(this.scene, key);
    // The air (`atmosphere.js` `bwFogNode`): haze by these two distances, in the colour of the sky behind it.
    const amb = this.data.ambience;
    this.scene.fog = new THREE.Fog(amb.fogColor, amb.fogNear, amb.fogFar * 1.9);
    if (this.renderer) this.scene.fogNode = bwFogNode(this.scene);
    this.scene.background = BWSKY.horizon.clone();
    const env = createBwEnvironment(this.renderer);
    if (env) {
      this.envTarget = env;
      this.scene.environment = env.texture;
      this.scene.environmentIntensity = 1.3;
    }
  }

  /* ------------------------------------------------------------ the ground */

  getTerrainHeight(x, z) {
    return this.field.height(x, z);
  }

  /** What the 3D Off map paints where no mesh stands: the lagoon, the tideway, the marsh and the headlands, each its own colour. */
  mapGround(x, z) {
    if (this.plan.onWalk(x, z)) return null;
    const y = this.plan.land(x, z), lagoon = x < WALL.west;
    if (y < (lagoon ? LAGOON.water : BASIN.water)) return lagoon ? [58, 146, 142] : [92, 108, 116];
    return y < BASIN.water + 1.2 ? [146, 122, 82] : [124, 116, 92];
  }

  /** The ground mesh, the barrage, the paving and the water. The ground, the barrage and the paving are GROUND; the water is ambient. */
  initTerrain() {
    const ground = this.own(buildLandGeometry(this.field, this.plan));
    this.terrainMesh = new THREE.Mesh(ground, this.M.ground);
    this.terrainMesh.name = 'brinewire-ground';
    this.terrainMesh.frustumCulled = false;
    this.terrainMesh.userData.phys = 'ground';
    this.terrainMesh.userData.noWeather = true;
    this.terrainMesh.receiveShadow = this.t4;
    this.scene.add(this.terrainMesh);

    // THE BARRAGE, merged by material over 40 m squares: faces, deck, parapets, gate houses, rooms, gallery, the cage.
    const lists = buildBarrage(this.plan);
    const mat = {
      concrete: this.M.concrete, face: this.M.face, coping: this.M.coping, deck: this.M.deck, block: this.M.block, vault: this.M.vault,
      brick: this.M.brick, floor: this.M.floor, steel: this.M.darkSteel, roof: this.M.copperRoof, sheet: this.M.roofSheet, gable: this.M.block, tiles: this.M.tiles, glazed: this.M.glazed, rail: this.M.rail, timber: this.M.timber, mesh: this.M.mesh, glazing: this.M.glazing
    };
    const barrage = new THREE.Group();
    barrage.name = 'barrage';
    barrage.userData.phys = 'ground';
    barrage.userData.noMerge = true;
    for (const [key, list] of Object.entries(lists)) {
      const squares = new Map();
      for (const g of list) {
        g.computeBoundingBox();
        const c = g.boundingBox.getCenter(new THREE.Vector3());
        const sk = `${Math.floor(c.x / SQUARE)},${Math.floor(c.z / SQUARE)}`;
        if (!squares.has(sk)) squares.set(sk, []);
        squares.get(sk).push(g);
      }
      for (const [sk, gs] of squares) {
        const geo = mergeList(gs);
        if (!geo) continue;
        const m = new THREE.Mesh(this.own(geo), mat[key]);
        m.name = `barrage:${key}@${sk}`;
        m.castShadow = this.t4 && !['floor', 'tiles', 'glazed', 'mesh'].includes(key);
        m.receiveShadow = this.t4;
        barrage.add(m);
      }
    }
    // The walks' paving, one mesh.
    const paving = new THREE.Mesh(this.own(buildPaving(this.plan)), this.M.paving);
    paving.name = 'barrage:paving';
    paving.receiveShadow = this.t4;
    barrage.add(paving);
    this.scene.add(barrage);
    this.barrage = barrage;

    // The lagoon and the tailwater: two sheets, ambience (nothing stands on them).
    const water = buildWaterGeometry(this.plan);
    for (const [key, geo, m] of [['lagoon', water.lagoon, this.M.lagoon], ['tail', water.tail, this.M.tail]]) {
      const sheet = new THREE.Mesh(this.own(geo), m);
      sheet.name = `brinewire-${key}`;
      sheet.renderOrder = 2;
      sheet.frustumCulled = false;
      sheet.userData.phys = 'ambient';
      sheet.userData.noMerge = true;
      sheet.userData.noWeather = true;
      this.scene.add(sheet);
      (this.unseen = this.unseen || []).push(sheet);
      this[`${key}Sheet`] = sheet;
    }
  }

  /** The ramp's and gallery's lamps, the outfalls, the deck, the switchyard, the far country. */
  initPlant() {
    this.plantColliders = [];
    for (const build of PLANT.PLANT_BUILDERS) {
      const node = build(this);
      if (!node) continue;
      this.scene.add(node);
      this.works.push(node);
      for (const m of node.userData.movers || []) this.movers.push(m);
      for (const c of node.userData.colliders || []) this.plantColliders.push(c.minX !== undefined ? { ...c } : { x: c.x, z: c.z, radius: c.r });
    }
  }

  /** The north yard's pad and the lamp posts on the open walk. */
  initLandmarks() {
    const ctx = this.ctx;
    let posts = 0;
    for (const lm of this.data.landmarks) {
      if (lm.minTier === 'T4' && !tierAtLeast('T4')) continue;
      let node = null;
      if (lm.asset === 'lamp-post') node = PLANT.buildLampPost(ctx, posts++);
      else if (lm.asset === 'landing-pad') node = PLANT.buildLandingPad(ctx, this.field);
      if (!node) continue;
      const y = lm.asset === 'landing-pad' ? this.plan.height(lm.pos[0], lm.pos[2]) : this.getTerrainHeight(lm.pos[0], lm.pos[2]);
      node.position.set(lm.pos[0], y, lm.pos[2]);
      if (!SELF_TURNED.has(lm.asset)) node.rotation.y = lm.rotY || 0;
      node.name = `${lm.asset}@${lm.pos[0]},${lm.pos[2]}`;
      if (lm.asset === 'landing-pad') node.userData.phys = 'ground';
      this.scene.add(node);
      this.landmarkNodes.push({ lm, node });
    }
  }

  /**
   * The way on foot from where the player stands to a site's approach mark, as a list of [x, z]: along the crest road, in at a
   * gate house's door; or down the ramp, through the adit and along the gallery to a chamber's door; or on down to the foot.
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
      g.position.set(site.pos[0], this.getTerrainHeight(site.pos[0], site.pos[2]), site.pos[2]);
      g.rotation.y = this.siteFacing(site);
      this.scene.add(g);
      for (const m of host.movers || []) this.movers.push(m);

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
    for (const mark of this.lamps) {
      // Tungsten under an enamel shade; indoors, where there is little else, a lamp big enough for the room.
      const position = mark.getWorldPosition(new THREE.Vector3()), l = mark.userData.lamp, indoors = Boolean(this.plan.inRoofed(position.x, position.z));
      this.lampPool.add({ ...l, color: indoors ? 0xffe6cc : 0xffd2a0, intensity: l.intensity * (indoors ? 1.6 : 1.1), distance: l.distance * (indoors ? 1.4 : 1), position });
    }
  }

  /** WHAT NEVER MOVES IS BAKED. The cased instruments, the indicators and the outfalls' water stay their own. */
  bakeStatics() {
    const bake = (group) => {
      group.traverse(o => { if (o !== group && (o.userData.phys || o.userData.openShell)) o.userData.noMerge = true; });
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
      bake(node);
    }
    // The far country is the horizon's own, and it is baked the same way.
    for (const node of this.scene.children) {
      if (node.name !== 'far-country') continue;
      mergeStatic(node);
      node.traverse(o => { if (o.isMesh) o.userData.phys = 'ambient'; });
    }
    // A host's machinery stays its room's own, so it can be put away with the room; it never moves, so it casts once.
    this.rooms = [];
    for (const { site, group } of this.siteMarkers.values()) {
      group.userData.noMerge = true;
      const parts = group.children.filter(o => o.isMesh && !o.userData.bench);
      for (const o of parts) o.userData.fixed = true;
      this.rooms.push({ id: this.plan.rooms.find(r => r.site === site.id).id, parts });
    }
    this.scene.traverse(o => { if (o.userData.zone) this.rooms.push({ id: o.userData.zone, parts: [o] }); });
    if (this.renderer) this.mergeWorks();
    const owned = new Set(this.disposables);
    this.scene.traverse(o => {
      const g = o.userData.ownGeometry;
      if (g && !owned.has(g)) { owned.add(g); this.own(g); }
    });
  }

  /** One mesh per material a square over the whole works (`build.js`, `gather`), then the baked scenery's own. The checks count this too. */
  mergeWorks() {
    const own = this.unseen || [];
    this.staticMerge = { works: gather(this.scene, [...this.works, this.scene.getObjectByName('barrage')], { keep: new Set(own), cell: this.lite ? 110 : 64 }), baked: consolidateStatic(this.scene, { cell: this.lite ? 110 : 84 }) };
  }

  /**
   * WHAT CANNOT BE SEEN IS PUT AWAY. The chambers and the gallery are inside the wall: from anywhere but the gallery itself, and the ground before
   * the adit's mouth, there is only concrete to see. The gate houses, the cage and the turbine hall are seen into from round them.
   */
  showRooms(p) {
    const plan = this.plan, v = plan.volumeAt(p.x, p.z), under = p.y < DECK && (v?.floor.y0 === GALLERY || (p.x > WALL.east - 1 && Math.hypot(p.x - WALL.east, p.z - (ADIT.minZ + ADIT.maxZ) / 2) < 40));
    const away = r => Math.hypot(Math.max(r.minX - p.x, 0, p.x - r.maxX), Math.max(r.minZ - p.z, 0, p.z - r.maxZ));
    for (const { id, parts } of this.rooms) {
      const room = plan.roomById.get(id);
      // By sight inside the wall, by distance outside it (ring.js).
      const seen = id === 'gallery' || room?.onto === 'gallery' ? under : true;
      for (const o of parts) { if (hasRing(o)) standAt(o, p, seen); else if (o.visible !== seen) o.visible = seen; }
    }
  }

  /** How far off a room is seen (m), or null for one that is only ever in sight or not. */
  roomSeen(id) { return id === 'gallery' ? null : id === 'hall' ? 84 : this.plan.roomById.get(id)?.onto === 'gallery' ? 44 : ['slab', 'barrel', 'bow', 'lantern'].includes(this.plan.roomById.get(id)?.shell) ? 30 : 66; }

  /** The walk's walls (every closed side of every volume), the plant, the posts and every host's machinery. */
  buildColliders() {
    for (const { lm, node } of this.landmarkNodes) {
      const rot = node.rotation.y;
      for (const c of node.userData.colliders || []) {
        const [dx, dz] = yawPoint(c.x, c.z, rot);
        this.colliders.push({ x: lm.pos[0] + dx, z: lm.pos[2] + dz, radius: c.r });
      }
    }
    this.edgeColliders = this.plan.colliders();
    for (const c of this.edgeColliders) this.colliders.push(c);
    for (const c of this.plantColliders) this.colliders.push(c);
    for (const c of this.siteColliders) this.colliders.push(c);
  }

  /**
   * INSIDE A ROOM THE SUN IS TAKEN AWAY. The mask takes the sun and most of the sky out of every room, passage, the adit, the gallery, the
   * hall and the control room, and lets the sun back in by the openings the plan lists. A deployed instrument arrives later with materials of
   * its own; `update` covers it. The land and the water are never under a roof.
   */
  initCover() {
    this.cover = makeCover({ sun: BRINEWIRE_SUN, ...this.plan.coverSpec() });
    for (const m of [this.M.ground, this.M.lagoon, this.M.tail]) m.userData.noWorldCover = true;
    this.cover.applyTo(this.scene);
  }

  /** The cover on every material, the crew's and a bench's too, which come later. */
  dressLate(root = this.scene) { this.cover.applyTo(root); }

  /** The eye opens as it comes in under a roof, and closes again outside. */
  adaptEye(delta, p) {
    const v = this.plan.volumeAt(p.x, p.z);
    const want = !v || this.plan.openVols.includes(v) ? 1 : v.kind === 'hall' ? 1.35 : v.kind === 'tower' ? 1.25 : v.kind === 'passage' ? 1.2 : v.kind === 'room' && v.floor.y0 !== GALLERY ? 1.45 : 1.75;
    const jump = !this._eyeAt || this._eyeAt.distanceToSquared(p) > 9;
    (this._eyeAt = this._eyeAt || new THREE.Vector3()).copy(p);
    this.eye = jump ? want : this.eye + (want - this.eye) * (1 - Math.exp(-delta / (want > this.eye ? 0.9 : 0.4)));
  }

  /** Before the frame: the water the player stands over is drawn as a mirror; the other shows the sky's own picture. */
  mirrorWater(renderer, camera) {
    const p = camera.getWorldPosition(_eye), v = this.plan.volumeAt(p.x, p.z);
    // Down the ramp and at the foot the tideway is the nearer water; on the crest, the lagoon. Under a roof with no window on either, neither.
    const near = v && !this.plan.openVols.includes(v) && v.kind !== 'hall' && v.kind !== 'tower' && v.floor.y0 === GALLERY ? null : p.x > WALL.roadE ? 'tail' : 'lagoon';
    for (const [key, m] of Object.entries(this.mirrors)) {
      if (!m) continue;
      m.on.value = key === near ? 1 : 0;
      if (key === near) m.draw(renderer, this.scene, camera);
    }
  }

  /* ------------------------------------------------------------ frame */

  update(delta, cameraPos) {
    this.crew?.update(delta, cameraPos);
    this.elapsed += delta;
    bwSkyUniforms.uBwTime.value = this.elapsed;
    if (cameraPos) {
      followCamera(this.sky, cameraPos);
      const moved = followBwShadow(this.keyLight, cameraPos, SHADOW_FOLLOW_STEP);
      paceShadow(this.keyLight, moved, { live: this.benchesOpen > 0 && this.benchMoving !== false, every: 30 });
      this.lampPool?.update(cameraPos);
    }
    if ((this._coverTick = ((this._coverTick ?? 0) + 1) % 10) === 0) this.dressLate();
    for (const m of this.movers) m.update(this.elapsed);
    if (cameraPos) { this.adaptEye(delta, cameraPos); this.showRooms(cameraPos); }
    this.M.fall.userData.slide.value = this.elapsed * 5.5;
    this.lanternMat.emissiveIntensity = 9 + Math.sin(this.elapsed * 1.3) * 0.4;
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
    this.movers = [];
  }
}
