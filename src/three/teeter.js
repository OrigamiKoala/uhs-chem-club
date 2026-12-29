/**
 * teeter.js — Teeter, Learn world 08 (equilibrium), as a place you walk (T4).
 *
 * Teeter is A HILLSIDE OF SALT TERRACES. The hill faces west; it is cut into five level terraces 5.5 m apart, each a band
 * of brine pans held up by a masonry wall. The Avalon sets down on the top shelf by the spring house; from there ONE STAIR
 * runs straight down the fall line at the south edge, four ramps cut down through four walls, and at the foot of each a
 * level DIKE branches north along the wall above it. The benches are in ROOMS DUG INTO THE TERRACE WALLS under the pans
 * above them (two are weir houses whose upper storey stands up among those pans), entered from the dike through a
 * passage in the wall. The Tipper is fought on the drying floor at the bottom, over the great pan.
 * `docs/plans/teeter-world.md` section 9 is the site's spec.
 *
 * It is built behind the SAME contract as every walkable Learn world, so the stage, the voyage, the walk HUD and the bench
 * dispatcher treat it as just another place:
 *
 *   scene, data, colliders, terrainMesh, hasFarTerrain, lampPool,
 *   getTerrainHeight(x, z), benchAnchor(questId), setBenchDeployed(questId, on),
 *   setSiteComplete(questId, complete), routeTo(siteId, from, to), update(delta, cameraPos), dispose()
 *
 * WHERE EVERYTHING LIVES
 *   teeter/terrace-plan.js  the terraces, the stair, the dikes, the rooms, the pans, the cover, the way: pure data
 *   teeter/terrain.js       the ground mesh, the masonry (walls, kerbs, the stair, every room's shell), the brine
 *   teeter/stations.js      the eight hosts (host-plan.js says which room each furnishes)
 *   teeter/plant.js         the pumps, the spring house, the stair's lamps, the falls; the list of builders
 *   teeter/aqueduct.js      the brine aqueduct (z -50) and its head tower        teeter/thornworks.js  the thorn works, its wheel
 *   teeter/incline.js       the water-balance incline (z 52), winding house, salt barn      teeter/mills.js  the sail mills
 *   teeter/cascade.js       the flowstone pools above the shelf                  teeter/valley.js      the ponds, the horizon
 *   teeter/dressing.js      portals, buttresses, sluices, launders, carts, stores, the drying salt
 *   teeter/assembly.js      the builder those share: hundreds of parts, one mesh per material per square
 *   teeter/atmosphere.js    the sky, the sun, the environment
 *   teeter/pictures.js      the photographs, scans and surveyed heights; skin.js, wardrobe.js, ground.js, water.js: what everything wears
 *   teeter/pans.js, salt.js, things.js   the pans' banks and brine; heaps and curtains of salt; the scanned props
 *   teeter/far.js           the mountains; teeter/land-grid.js the weathered hill
 *   teeter/economy.js       how it is laid out for drawing: near and plain copies, what a door shows
 * `docs/plans/teeter-photoreal.md` is the record of how it was photographed.
 * laid out by `tools/gen-teeter-layout.mjs`. (The first build, two columns of hosts either side of a causeway on a flat
 * field of pans, is in `archive/2026-11-16/site-teeter/`.)
 *
 * THE RULES IT KEEPS: nothing occupies the same space as anything else; a site faces the door the player walks in by;
 * there is one floor (a roof over a room is a body, and the pans over it are not walked); ONLY LAMPS ARE LIT (a lamp is a
 * `lampMark` in the lamp pool); what never moves is baked. INSIDE A ROOM THE SUN IS TAKEN AWAY: the cover mask
 * (`lib/cover.js`) covers every room and passage, on a phone too; the sun reaches only the first metres inside each door.
 */

import * as THREE from 'three';
import teeterData from './world-data/teeter.json' with { type: 'json' };
import { tierAtLeast } from './tier.js';
import { platedMetal, buildMaterial, enableAO, texSize, mergeStatic, consolidateStatic } from './materials/pbr-kit.js';
import { teeterMaterials, makeCoats, movingCopy } from './teeter/wardrobe.js';
import { fetchSkins, pieceSize, pieceGeometry } from './teeter/pictures.js';
import { setRooms, roomU } from './teeter/skin.js';
import { economise, sortOutdoors, showSquares, plainSquares } from './teeter/economy.js';
import { buildFar } from './teeter/far.js';
import {
  createTtSkyDome, createTtLights, followTtShadow, createTtEnvironment, ttSkyUniforms, followCamera, applyTtAir, TTSKY, TEETER_SUN
} from './teeter/atmosphere.js';
import { makeTerracePlan, LEVEL, PAN, SHELF, FLOOR4 } from './teeter/terrace-plan.js';
import { makeTeeterField, buildGroundGeometry, buildMasonry, buildBrineGeometry, mergeList } from './teeter/terrain.js';
import * as PLANT from './teeter/plant.js';
import { HOST_BUILDERS } from './teeter/stations.js';
import { FILAMENT } from './kettle/kit.js';
import { makeCover } from './lib/cover.js';
import { kit, isLite } from './lib/lite.js';
import { LevelMirror, wayInView } from './gpu/mirror.js';
import { yawPoint } from './ember/kit.js';
import { LampPool } from './lamp-pool.js';
import { paceShadow, holdShadowUntilAsked } from './shadow-pace.js';
import { attachCrew } from './npc/attach.js';

export { prepare } from './teeter/pictures.js';

/** Masonry too light to be worth cutting into small squares: one mesh covers a wider one. */
const COARSE = new Set(['salt', 'bund', 'rail', 'timber', 'brick', 'steel', 'roof', 'vault']);

/** Landmarks that are round, or turn themselves: their group is never turned. */
const SELF_TURNED = new Set(['lamp-post', 'landing-pad']);

/** How far (m) the player walks before the sun's shadow box follows them. */
const SHADOW_FOLLOW_STEP = 2;

/** The brine of a terrace is drawn in lengths of this many metres along the walk, and one more past each end. */
const BRINE_LENGTH = 54;

/** The masonry is merged by material over squares this size, so frustum culling still has pieces to cull. */
const MASONRY_SQUARE = 64;

export class TeeterWorld {
  /** `drawn`: laid out for drawing, as it is with a renderer; a check may ask for it without one. */
  constructor(renderer = null, { drawn = Boolean(renderer) } = {}) {
    this.renderer = renderer;
    // `loose`: the builders leave their parts unmerged for `teeter/economy.js`, which lays them out for drawing.
    this.drawn = this.loose = drawn;
    this.scene = new THREE.Scene();
    this.scene.name = 'teeter';
    this.data = teeterData;
    this.colliders = [];
    this.disposables = [];
    this.lamps = [];
    this.siteMarkers = new Map();
    this.benchAnchors = new Map();
    this.siteColliders = [];
    this.landmarkNodes = [];
    this.movers = [];
    this.elapsed = 0;
    this.benchesOpen = 0;
    this.eye = 1;
    // The hill, the spurs and the valley run to the horizon on their own; the voyage must not lay a ring over them.
    this.hasFarTerrain = true;
    this.t4 = tierAtLeast('T4');
    // A phone, or a browser without WebGPU, gets the same terraces made lighter (`lib/lite.js`).
    this.lite = kit.lite = isLite(renderer);
    // BUILT SHAPES (the realism pass, `docs/plans/realism-teeter.md`): the shared kit chamfers every box and bevels every
    // cylinder, its uvs in metres (kettle/kit.js), so every material below is tiled in metres.
    this.builtKit = true;

    // THE TERRACES, AS A PLAN. The height field, the walk, the colliders, the light mask and the guide all stand on it.
    this.plan = makeTerracePlan();
    const pad = this.data.landmarks.find(l => l.asset === 'landing-pad');
    this.field = makeTeeterField(this.plan, pad ? [pad.pos[0], pad.pos[2]] : null);

    // The pans the player looks over show what stands round them; the rest show the sky.
    if (this.t4 && renderer && !this.lite) {
      this.mirror = new LevelMirror({ y: LEVEL[1] + PAN.water, scale: 0.5, every: 2, least: 0.012, hide: () => [this.brine, this.terrainMesh, this.scene.getObjectByName('avalon-exterior')].filter(Boolean) });
      this.scene.userData.beforeDraw = (r, camera) => this.drawMirror(r, camera);
    }

    // The lamps burn a warm white, not the shared kit's amber.
    this.lampColor = 0xffe0bd;
    this.initMaterials();
    this.initLighting();
    this.sky = createTtSkyDome(900);
    this.scene.add(this.sky);
    this.initTerrain();
    this.initPlant();
    this.initLandmarks();
    this.initHosts();
    this.dressMovers();
    this.initLampPool();
    if (this.drawn) economise(this);
    this.bakeStatics();
    if (this.drawn) sortOutdoors(this);
    this.buildColliders();
    this.enableAmbientOcclusion();
    this.initCover();
    // The people who work here, walking their rounds (`npc/attach.js`, `src/npc/crews/teeter.js`).
    this.crew = attachCrew(this, 'teeter');
    this.skinsReady = fetchSkins(this.renderer);
    kit.lite = false;
  }

  own(...objs) {
    for (const o of objs) if (o && typeof o.dispose === 'function') this.disposables.push(o);
    return objs[0];
  }

  /** What the builders are handed: materials, `own`, the lamp list, the tier, the field and the plan. */
  get ctx() {
    return { M: this.M, own: (...o) => this.own(...o), lamps: this.lamps, t4: this.t4, field: this.field, plan: this.plan, builtKit: this.builtKit, lite: this.lite, loose: this.loose };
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
    const M = teeterMaterials({ mirror: this.mirror || null });
    // The bench's plate keeps the procedural plated steel it has always had: no photograph under a student's work.
    const plate = (paint, base, rust, seed, weather, panels) => { const m = buildMaterial(platedMetal({ paint, metal: base, rust, panels, seed, weather, size: texSize(256) }), { repeat: 2, roughness: 1.0 }); m.normalScale.set(1.2, 1.2); m.aoMapIntensity = 0.85; return m; };
    M.benchTop = plate('#a9aeaa', '#8d938f', '#8a7358', 105, 0.4, 3);
    M.benchDark = plate('#43484a', '#585d5c', '#76604c', 85, 0.5, 4);
    M.benchTray = new THREE.MeshStandardMaterial({ color: 0x8a7658, roughness: 0.95, metalness: 0 });
    for (const m of new Set(Object.values(M))) {
      this.own(m);
      for (const t of m.userData?.surfaceMaps || []) this.own(t);
    }
    this.M = M;
    this.lanternMat = M.lantern;
    if (this.drawn) { const { of, far, made } = makeCoats(M); this.coats = of; this.farCoats = far; this.own(...made); }
  }

  /** What moves wears its skin by its own uvs: one laid from the world would swim over it. */
  dressMovers() {
    const copies = new Map(), keyOf = new Map(Object.entries(this.M).map(([k, m]) => [m, k]));
    this.scene.traverse(o => {
      if (!o.userData.mover) return;
      o.traverse(c => {
        if (!c.isMesh || Array.isArray(c.material)) return;
        if (!copies.has(c.material)) copies.set(c.material, this.own(movingCopy(keyOf.get(c.material)) || c.material));
        c.material = copies.get(c.material);
      });
    });
  }

  /** What the story leaves lying about wears this world's coats (`mystery/props.js` `makeKit`). */
  propCoats() {
    const M = this.M, rocks = ['boulder', 'boulderb', 'boulderc'];
    let n = 0;
    return {
      steel: M.steel, darkSteel: M.darkSteel, rust: M.rusted, copper: M.copper, wood: M.timber, canvas: M.sack, rubber: M.rubber, concrete: M.masonry, rock: M.stone, props: M.props,
      boulder: r => { const name = rocks[n++ % rocks.length], [a, b, c] = pieceSize(name), k = r * 2.1 / Math.cbrt(a * b * c); return pieceGeometry(name).translate(0, -b / 2, 0).scale(k, k, k); }
    };
  }

  /* ------------------------------------------------------------ light and sky */

  initLighting() {
    const { key, hemi } = createTtLights({ shadows: this.t4 });
    this.keyLight = key;
    this.scene.add(key, key.target, hemi);
    holdShadowUntilAsked(this.scene, key);
    const amb = this.data.ambience;
    // The haze gives depth without burying the land: it starts and closes a little further out than the layout's
    // ambience (the realism pass; the layout keeps its numbers for the lower tiers' reference).
    this.scene.fog = new THREE.Fog(amb.fogColor, amb.fogNear * 1.3, amb.fogFar * 2.2);
    this.scene.background = TTSKY.horizon.clone();
    const env = createTtEnvironment(this.renderer);
    if (env) {
      this.envTarget = env;
      this.scene.environment = env.texture;
      this.scene.environmentIntensity = 1.0;
    }
  }

  /* ------------------------------------------------------------ the ground */

  getTerrainHeight(x, z) {
    return this.field.height(x, z);
  }

  /** The ground mesh, the masonry and the brine. The ground and the masonry are GROUND; the brine is ambient. */
  initTerrain() {
    const ground = this.own(buildGroundGeometry(this.field, this.plan));
    this.terrainMesh = new THREE.Mesh(ground, this.M.ground);
    this.terrainMesh.name = 'teeter-ground';
    this.terrainMesh.frustumCulled = false;
    this.terrainMesh.userData.phys = 'ground';
    this.terrainMesh.userData.noWeather = true;
    this.terrainMesh.receiveShadow = this.t4;
    this.scene.add(this.terrainMesh);
    // The stair's ramps: the same ground, laid in setts.
    const stairGeo = this.own(ground.userData.stair);
    delete ground.userData.stair;
    this.stairMesh = new THREE.Mesh(stairGeo, this.M.stair);
    this.stairMesh.name = 'teeter-stair';
    this.stairMesh.userData.phys = 'ground';
    this.stairMesh.userData.noMerge = true;
    this.stairMesh.userData.noWeather = true;
    this.stairMesh.receiveShadow = this.t4;
    this.scene.add(this.stairMesh);

    // The hill, and past it the country it stands in (`teeter/far.js`).
    const hill = this.own(ground.userData.hill);
    delete ground.userData.hill;
    this.hillMesh = new THREE.Mesh(hill, this.M.hill);
    this.hillMesh.name = 'teeter-hill';
    this.hillMesh.userData.phys = 'ground';
    this.hillMesh.userData.noMerge = true;
    this.hillMesh.userData.noWeather = true;
    this.hillMesh.receiveShadow = this.t4;
    this.scene.add(this.hillMesh);
    for (const g of buildFar()) {
      const m = new THREE.Mesh(this.own(g), this.M.far);
      m.name = 'teeter-far'; m.userData.phys = 'ambient'; m.userData.noMerge = true; m.userData.noWeather = true;
      this.scene.add(m);
    }

    // THE MASONRY, merged by material over 40 m squares: walls, kerbs, the stair, the rooms' shells, the pans' bunds.
    const lists = buildMasonry(this.plan);
    const mat = { wall: this.M.wallG, coping: this.M.coping, kerb: this.M.kerbG, bund: this.M.ground, flags: this.M.flags, vault: this.M.vaultG, timber: this.M.timber, steel: this.M.darkSteel, brick: this.M.brick, roof: this.M.boardsDark, rail: this.M.timberDark, salt: this.M.saltPile };
    const keyOf = new Map(Object.entries(this.M).map(([k, m]) => [m, k]));
    const masonry = new THREE.Group();
    masonry.name = 'terraces';
    masonry.userData.phys = 'ground';
    masonry.userData.noMerge = true;
    for (const [key, list] of Object.entries(lists)) {
      if (this.drawn) { for (const g of list) { g.computeBoundingBox(); (this.looseMasonry = this.looseMasonry || []).push({ key: keyOf.get(mat[key]), g, size: g.boundingBox.getSize(new THREE.Vector3()).toArray().sort((a, b) => a - b), far: g.userData.plain }); } continue; }
      const squares = new Map();
      for (const g of list) {
        g.computeBoundingBox();
        const c = g.boundingBox.getCenter(new THREE.Vector3());
        const sq = COARSE.has(key) ? MASONRY_SQUARE * 2.5 : MASONRY_SQUARE;
        const sk = `${Math.floor(c.x / sq)},${Math.floor(c.z / sq)}`;
        if (!squares.has(sk)) squares.set(sk, []);
        squares.get(sk).push(g);
      }
      for (const [sk, gs] of squares) {
        const geo = mergeList(gs);
        if (!geo) continue;
        const m = new THREE.Mesh(this.own(geo), mat[key]);
        m.name = `masonry:${key}@${sk}`;
        m.castShadow = this.t4 && key !== 'bund' && key !== 'flags';
        m.receiveShadow = this.t4;
        masonry.add(m);
      }
    }
    this.scene.add(masonry);
    this.masonry = masonry;

    // The brine: a sheet to each terrace (ambient: nothing stands on it).
    this.brineSquares = [];
    this.brine = new THREE.Group();
    this.brine.name = 'teeter-brine';
    this.brine.userData.noMerge = true;
    this.brine.userData.phys = 'ambient';
    this.brine.userData.onMap = true; // the 3D Off map draws it
    for (let k = 0; k < LEVEL.length; k++) {
      const lay = (of, lite) => {
        const g = buildBrineGeometry(this.plan, p => p.terrace === k && of(p), lite);
        if (!g) return null;
        const m = new THREE.Mesh(this.own(g), this.M.panWater);
        m.name = `brine@${k}`; m.renderOrder = 2; m.receiveShadow = this.t4;
        Object.assign(m.userData, { phys: 'ambient', onMap: true, noMerge: true, noWeather: true });
        this.brine.add(m);
        return m;
      };
      if (!this.drawn) { lay(() => true, false); continue; }
      // Laid out for drawing: in lengths of the terrace, each fine or plain by how near it is (`teeter/economy.js`).
      for (let j = -2; j <= 1; j++) { const of = p => Math.max(-2, Math.min(1, Math.floor((p.minZ + p.maxZ) / 2 / BRINE_LENGTH))) === j, near = lay(of, false), far = near && j > -2 && j < 1 ? lay(of, true) : null; if (near) this.brineSquares.push({ near: [near], far: far ? [far] : [] }); }
    }
    this.scene.add(this.brine);
  }

  /** The pumps, the spring house, the stair's lamps, the falls, the drying floor, the far country. */
  initPlant() {
    this.plantColliders = [];
    for (const build of PLANT.PLANT_BUILDERS) {
      const node = build(this);
      if (!node) continue;
      this.scene.add(node);
      for (const m of node.userData.movers || []) this.movers.push(m);
      for (const c of node.userData.colliders || []) this.plantColliders.push(c.minX !== undefined ? { ...c } : { x: c.x, z: c.z, radius: c.r });
    }
  }

  /** The shelf's pad and the lamp posts along the dikes. */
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
   * The way on foot from where the player stands to a site's approach mark, as a list of [x, z]: out of a room by its
   * door, along the dike to the stair, down (or up) the stair, along the next dike, in at the door. The guide follows it.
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
      g.userData.room = true;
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
    for (const mark of this.lamps) this.lampPool.add({ ...mark.userData.lamp, color: this.lampColor, position: mark.getWorldPosition(new THREE.Vector3()) });
  }

  /** WHAT NEVER MOVES IS BAKED. The cased instruments, the indicators, the pumps' beams and rods and the falls stay their own. */
  bakeStatics() {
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
    // The far country is the horizon's own, and it is baked the same way.
    for (const node of this.scene.children) {
      if (node.name !== 'far-country') continue;
      mergeStatic(node, { keep: ['color'] });
      node.traverse(o => { if (o.isMesh) o.userData.phys = 'ambient'; });
    }
    // A room is shown and put away as one: its parts stay its own.
    if (this.drawn) for (const { group } of this.siteMarkers.values()) group.userData.noMerge = group.userData.baked = true;
    this.staticMerge = this.drawn ? consolidateStatic(this.scene, { keep: ['color'] }) : null;
    const owned = new Set(this.disposables);
    this.scene.traverse(o => {
      const g = o.userData.ownGeometry;
      if (g && !owned.has(g)) { owned.add(g); this.own(g); }
    });
  }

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
   * INSIDE A ROOM THE SUN IS TAKEN AWAY. The mask takes the sun and 0.7 of the sky out of every room and passage; the sun
   * still reaches the first metres inside each door. A deployed instrument arrives later with
   * materials of its own; `update` covers it.
   */
  initCover() {
    const spec = this.plan.coverSpec();
    this.cover = makeCover({ sun: TEETER_SUN, ...spec });
    this.rooms = spec.boxes.filter(b => /^room-\d+$/.test(b.id));
    this.roofs = spec.boxes;
    setRooms(this.rooms);
    this.dressLate();
  }

  /** The cover and the air on every material, the crew's and a bench's too, which come later. */
  dressLate(root = this.scene) {
    this.cover.applyTo(root);
    root.traverse(o => { if (o.isMesh && o !== this.sky) for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m?.isMeshStandardMaterial) applyTtAir(m); });
  }

  /* ------------------------------------------------------------ frame */

  /** How far under a roof (x, y, z) is: 0 outside, 1 a few metres in. */
  indoors(p) {
    let k = 0;
    for (const b of this.roofs) if (p.x > b.min[0] && p.x < b.max[0] && p.z > b.min[2] && p.z < b.max[2] && p.y > b.min[1] && p.y < b.max[1]) k = Math.max(k, /^room-\d+$/.test(b.id) ? 1 : 0.35);
    return k;
  }

  /** THE EYE. A room is a tenth as bright as the terraces, and an eye opens to it: `eye` multiplies the world's exposure (stage.js `draw`). */
  adaptEye(delta, p) {
    const k = this.indoors(p), want = 1 + k * 0.75, jump = !this._eyeAt || this._eyeAt.distanceToSquared(p) > 9;
    (this._eyeAt = this._eyeAt || new THREE.Vector3()).copy(p);
    const rate = jump ? 1 : 1 - Math.exp(-delta / (want > this.eye ? 0.9 : 0.4));
    this.eye += (want - this.eye) * rate;
    roomU.value += (k - roomU.value) * rate;
  }

  /** The pans on the player's own terrace, or on the next one down when they stand at its edge, show what stands round them. */
  drawMirror(renderer, camera) {
    const p = camera.position;
    if (this.indoors(p) >= 1) { const d = this.doors?.find(({ rect: r }) => p.x > r.minX && p.x < r.maxX && p.z > r.minZ && p.z < r.maxZ); if (d && !wayInView(camera, [{ minX: d.at, maxX: d.inner, minY: d.floor, maxY: d.top, minZ: d.lo, maxZ: d.hi }])) return; }
    let k = 0; while (k < LEVEL.length - 1 && LEVEL[k] + PAN.water > p.y - 0.4) k++;
    this.mirror.y = LEVEL[k] + PAN.water; this.mirror.level.value = this.mirror.y; this.mirror.on.value = 1;
    const back = plainSquares(this);   // it is half the size and rippled: the plain copies are enough
    try { this.mirror.draw(renderer, this.scene, camera); } finally { back(); }
  }

  /** Which copy of each square is drawn; the bake asks for it too. */
  showSquares(p) { showSquares(this, p); }

  update(delta, cameraPos) {
    this.crew?.update(delta, cameraPos);
    this.elapsed += delta;
    ttSkyUniforms.uTtTime.value = this.elapsed;
    if (cameraPos) {
      followCamera(this.sky, cameraPos);
      const moved = followTtShadow(this.keyLight, cameraPos, SHADOW_FOLLOW_STEP);
      paceShadow(this.keyLight, moved, { live: this.benchesOpen > 0 && this.benchMoving !== false, every: 30 });
      this.lampPool?.update(cameraPos);
      this.adaptEye(delta, cameraPos);
      showSquares(this, cameraPos);
    }
    if ((this._coverTick = ((this._coverTick ?? 0) + 1) % 10) === 0) this.dressLate();
    for (const m of this.movers) m.update(this.elapsed);
    this.lanternMat.emissiveIntensity = 2.4 + Math.sin(this.elapsed * 1.3) * 0.15;
  }

  dispose() {
    this._disposed = true;
    this.crew?.dispose();
    this.crew = null;
    this.envTarget?.dispose();
    this.mirror?.dispose();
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
