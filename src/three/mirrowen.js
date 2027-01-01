/**
 * mirrowen.js — Mirrowen, Learn world 06, as a place you walk (T4).
 *
 * A working harbour on a cold morning. The player lands on the town terrace and walks down the stair in
 * the quay wall to the main quay. Round the basin run the quays: the main quay, a mole north to a head
 * on the frozen sea, the north quay, the west shore. Two gates join them over water: the dry dock's gate
 * and the canal's lock gate. An ice-breaker and a tanker lie moored with their gangways out; a freighter
 * lies frozen into the canal behind the lock, where the Fifth froze the water at its ordinary
 * temperature. The benches are inside the harbour: aboard the three ships, in two boathouses on piles,
 * and in the pump well at the floor of the dry dock (`mirrowen/harbour-plan.js`).
 *
 * Public contract (identical across all walkable Learn worlds):
 *   scene, data, colliders, terrainMesh, hasFarTerrain, lampPool, cover,
 *   getTerrainHeight(x, z), benchAnchor(questId), setBenchDeployed(questId, on),
 *   setSiteComplete(questId, complete), routeTo(siteId, from, to), update(delta, cameraPos), dispose()
 *
 * WHERE EVERYTHING LIVES
 *   mirrowen/harbour-plan.js   the plan: levels, volumes, rooms, hulls, the one height field (no THREE)
 *   mirrowen/terrain.js        the ground, the water, the quay walls, the dock, the hulls, the rooms, the far country
 *   mirrowen/stations.js       the eleven hosts in their rooms (host-plan.js is their footprints)
 *   mirrowen/water-lab.js      one of them, the water laboratory, and what stands beside every bench's cased instrument
 *   mirrowen/plant.js          the landmarks: lamp posts, bollards, warehouses, the crane, the pad, the Fifth's ice
 *   mirrowen/ships.js          the hulls and all that stands on them, the tug in the dock, the windjammer
 *   mirrowen/works.js          the cranes, the railway, the transit shed, the square, the pump house, the bergs
 *   mirrowen/town.js           the warehouses, the clock tower, the church, the streets, the lighthouse
 *   mirrowen/props.js          the scanned things that lie about, by a table
 *   mirrowen/forge.js          the kit all of it is built with
 *   mirrowen/wardrobe.js       every material: its scanned skin, its paint, its snow (`skin.js`, `pictures.js`)
 *   mirrowen/water.js          the basin's mirror, the ice, the snow on the setts
 *   mirrowen/atmosphere.js     the photographed sky, the sun, the environment, the air
 *   mirrowen/effects.js        steam, sea smoke, diamond dust
 * laid out by `tools/gen-mirrowen-layout.mjs`. How it came to look as it does: `docs/plans/mirrowen-photoreal.md`.
 *
 * THE RULES IT KEEPS: nothing occupies the same space as anything else; only lamps are lit, from a pool of
 * three lights; what never moves is baked; every roofed room is under the shared cover mask; the water,
 * the ice and every drop are closed by the walls and railings the plan declares.
 */

import * as THREE from 'three';
import mirrowenData from './world-data/mirrowen.json' with { type: 'json' };
import { tierAtLeast } from './tier.js';
import { platedMetal, buildMaterial, enableAO, texSize, mergeStatic, consolidateStatic } from './materials/pbr-kit.js';
import { setBehind } from './materials/flush.js';
import { fetchSkins } from './mirrowen/pictures.js';
import { setShelter } from './mirrowen/skin.js';
import { olympiadMaterials } from './olympiad-rooms.js';
import { labMaterials } from './labware.js';
import { mirrowenMaterials, movingCopy } from './mirrowen/wardrobe.js';
import { harbourWater, pavingMaterial, landMaterial, dockMaterial, siteMap } from './mirrowen/water.js';
import { iceBreaker, tanker, freighter } from './mirrowen/ships.js';
import { buildQuayside } from './mirrowen/works.js';
import { buildProps } from './mirrowen/props.js';
import { structure } from './mirrowen/forge.js';
import { LevelMirror, wayInView } from './gpu/mirror.js';
import { doorOf, seenThrough } from './lib/doorway.js';
import {
  createMwSkyDome, createMwLights, followMwShadow, createMwEnvironment, mwSkyUniforms, followCamera, MWSKY, MIRROWEN_SUN, applyMwAir
} from './mirrowen/atmosphere.js';
import { makeHarbourPlan, WATER, TERRACE } from './mirrowen/harbour-plan.js';
import { buildMirrowenTerrainGeometry, buildWaterGeometry, buildHarbourShells, buildFloes, contactShader } from './mirrowen/terrain.js';
import { buildLampPost, buildBollard, buildLandingPad, buildIceWall, buildShed, buildGantryCrane } from './mirrowen/plant.js';
import { yawPoint } from './mirrowen/kit.js';
import { HOST_BUILDERS } from './mirrowen/stations.js';
import { createMirrowenEffects } from './mirrowen/effects.js';
import { LampPool } from './lamp-pool.js';
import { makeCover } from './lib/cover.js';
import { kit, isLite } from './lib/lite.js';
import { paceShadow, holdShadowUntilAsked } from './shadow-pace.js';
import { attachCrew } from './npc/attach.js';
import { comesAt, standAt, standWhole } from './ring.js';

export { prepare } from './mirrowen/pictures.js';

/** The amber filament every work lamp in the world burns. */
const FILAMENT = 0xd99423;

/** Landmarks that are round, or turn themselves: their group is never turned. */
const SELF_TURNED = new Set(['lamp-post', 'bollard', 'ice-wall']);

/** How far (m) the player walks before the sun's shadow box follows them. */
const SHADOW_FOLLOW_STEP = 2;

export class MirrowenWorld {
  constructor(renderer) {
    this.renderer = renderer;
    this.data = mirrowenData;
    this.scene = new THREE.Scene();
    this.scene.name = 'mirrowen';

    this.colliders = [];
    this.siteMarkers = new Map();
    this.benchAnchors = new Map();
    this.disposables = [];
    this.lamps = [];
    this.vents = [];
    this.movers = [];
    this.landmarkNodes = [];
    this.elapsed = 0;
    this.benchesOpen = 0;
    this.eye = 1;
    // The harbour, the hills and the sea ice run to the horizon on their own.
    this.hasFarTerrain = true;
    this.t4 = tierAtLeast('T4');
    // A phone, or a browser without WebGPU, gets the same harbour made lighter (`lib/lite.js`).
    this.lite = kit.lite = isLite(renderer);

    this.plan = makeHarbourPlan();
    this.field = this.plan;

    this.initMaterials();
    this.initLighting();
    this.initSky();
    this.initTerrain();
    this.initLandmarks();
    this.initHosts();
    this.initStructures();
    this.dressMovers();
    this.initEffects();
    this.initLampPool();
    this.initCover();
    this.bakeStatics();
    // What is shown by distance (ring.js), known now so that its shaders are built with the world's.
    for (const i of this.interiors) for (const g of i.groups) comesAt(g, { at: i.reach, band: i.reach * 0.2 });
    this.buildColliders();
    this.collectMovers();
    this.enableAmbientOcclusion();
    // The people who work here, walking their rounds (`npc/attach.js`, `src/npc/crews/mirrowen.js`).
    this.crew = attachCrew(this, 'mirrowen');
    this.skinsReady = fetchSkins(this.renderer);
    kit.lite = false;
  }

  own(...objs) {
    for (const o of objs) if (o && typeof o.dispose === 'function') this.disposables.push(o);
    return objs[0];
  }

  get ctx() {
    return { M: this.M, lab: this.lab, own: (...o) => this.own(...o), lamps: this.lamps, t4: this.t4, field: this.plan, plan: this.plan };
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

  initMaterials() {
    const M = mirrowenMaterials();
    this.lab = labMaterials(); this.labMore = olympiadMaterials();
    setBehind(M.shipWhite); setBehind(M.concrete); // a deckhouse's walls end in the plane of its roof, the quay's concrete in that of its granite
    // The bench's plate keeps the procedural plated steel it has always had: no photograph under a student's work.
    M.benchTop = buildMaterial(platedMetal({ paint: '#8d979a', metal: '#737d80', rust: '#7d5f45', panels: 2, seed: 83, weather: 0.45, size: texSize(256) }), { repeat: 2, roughness: 1.0 });
    M.benchTop.normalScale.set(1.2, 1.2);
    M.benchTop.aoMapIntensity = 0.85;

    // THE GROUND, in three surfaces (`terrain.js` groundSurface): the open land and the ice, the paved quays, the dock's floor.
    const shade = contactShader(this.plan);
    this.site = this.own(siteMap(this.plan, {
      paths: this.data.paths, shade: (x, z) => shade(x, z, this.plan.surfaceHeight(x, z)),
      ruts: [{ a: [-62, 37.2], b: [38, 37.2], gauge: 1.5 }, { a: [44.4, 34], b: [44.4, -60], gauge: 1.5 }, { a: [44.4, 34], b: [-10, 34], gauge: 1.5 }, { a: [-68, -66.6], b: [28, -66.6], gauge: 1.5 }, { a: [-48, 24], b: [-48, -34], gauge: 1.5 }, { a: [12, 54.5], b: [90, 54.5], gauge: 1.5 }, { a: [54, 88], b: [90, 88], gauge: 1.5 }]
    }));
    M.ground = landMaterial(this.site);
    M.setts = pavingMaterial(this.site);
    M.dockFloor = dockMaterial(this.site);
    this.mirror = this.t4 && this.renderer && !this.lite ? new LevelMirror({ y: WATER, scale: 0.5, every: 2, least: 0.012, hide: () => this.unmirrored }) : null;
    M.water = harbourWater({ mirror: this.mirror, site: this.site });

    for (const m of new Set([...Object.values(M), ...Object.values(this.lab), ...Object.values(this.labMore)])) {
      this.own(m);
      for (const t of m.userData?.surfaceMaps || []) this.own(t);
    }
    this.M = M;
    this.lanternMat = M.lantern;
    // No snow has fallen where there is a roof: the rooms, the ways down, the shed on the north quay.
    setShelter([...this.plan.coverSpec().boxes.filter(b => !b.loft).map(b => ({ min: b.min, max: b.max })), this.plan.gasLoft, { min: [-38.6, 0.02, -92.2], max: [-7.4, 8.4, -79.8] }]);
  }

  /** What moves wears its skin by its own uvs: one laid from the world would swim over it. */
  dressMovers() {
    const copies = new Map();
    const keyOf = new Map(Object.entries(this.M).map(([k, m]) => [m, k]));
    this.scene.traverse(o => {
      if (!o.userData.mover) return;
      o.traverse(c => {
        if (!c.isMesh || Array.isArray(c.material)) return;
        const key = keyOf.get(c.material);
        if (!copies.has(c.material)) copies.set(c.material, this.own(movingCopy(key) || c.material));
        c.material = copies.get(c.material);
      });
    });
  }

  /* ======================================================================
     LIGHT AND SKY
     ====================================================================== */

  initLighting() {
    const { key, hemi } = createMwLights({ shadows: this.t4 });
    this.keyLight = key;
    this.scene.add(key, key.target, hemi);
    holdShadowUntilAsked(this.scene, key);

    const amb = this.data.ambience;
    this.scene.fog = new THREE.Fog(amb.fogColor, amb.fogNear, amb.fogFar);
    this.scene.background = MWSKY.horizon.clone();

    const env = createMwEnvironment(this.renderer);
    if (env) {
      this.envTarget = env;
      this.scene.environment = env.texture;
      this.scene.environmentIntensity = 1.0;
    }
  }

  initSky() {
    this.sky = createMwSkyDome(900);
    this.scene.add(this.sky);
  }

  /* ======================================================================
     THE GROUND, THE WATER AND WHAT IS BUILT OF STONE AND STEEL
     ====================================================================== */

  getTerrainHeight(x, z) {
    return this.plan.height(x, z);
  }

  /** What the 3D Off map paints where no mesh stands: the ships, the water, the sea ice and the land off the walk, each its own colour. */
  mapGround(x, z) { return this.plan.mapGround(x, z); }

  initTerrain() {
    const geo = this.own(buildMirrowenTerrainGeometry(this.plan));
    this.terrainMesh = new THREE.Mesh(geo, [this.M.ground, this.M.setts, this.M.dockFloor]);
    this.terrainMesh.name = 'mirrowen-ground';
    this.terrainMesh.frustumCulled = false;
    this.terrainMesh.userData.phys = 'ground';
    this.terrainMesh.userData.noWeather = true;
    this.terrainMesh.receiveShadow = this.t4;
    this.scene.add(this.terrainMesh);

    const water = new THREE.Mesh(this.own(buildWaterGeometry(this.plan)), this.M.water);
    water.name = 'mirrowen-water';
    water.position.y = WATER;
    water.frustumCulled = false;
    water.userData.phys = 'ground';
    water.userData.noWeather = true;
    water.receiveShadow = this.t4;
    this.scene.add(water);
    this.waterMesh = water;

    this.shells = buildHarbourShells(this.ctx, this.plan);
    this.scene.add(this.shells);

    this.floes = buildFloes(this.ctx, this.plan);
    this.scene.add(this.floes);
    this.scene.userData.beforeDraw = (renderer, camera) => { if (this.mirror && (!this.under || wayInView(camera, [this.wayOut(camera.position)]))) this.mirror.draw(renderer, this.scene, camera); };
  }

  /** The ships, the quays' works, the town, and what lies about: `solids` is the ground they keep a walker off. */
  initStructures() {
    const ctx = this.ctx;
    this.solids = [];
    // A ship's hull is part of what the walk stands on, as its decks and rooms are.
    for (const [name, build] of [['ship-icebreaker', iceBreaker], ['ship-tanker', tanker], ['ship-freighter', freighter]]) this.scene.add(structure(ctx, name, build, { phys: 'ground', seed: 7 }));
    const q = buildQuayside(ctx, this.plan), p = buildProps(ctx, this.plan, { sites: this.data.sites, facing: s => this.siteFacing(s), height: (x, z) => this.getTerrainHeight(x, z) });
    for (const g of [...q.groups, ...p.groups]) this.scene.add(g);
    this.solids.push(...q.solids, ...p.solids);
    this.smoke = q.smoke;
    // A room's things, with how it is entered: drawn only where they can be seen from.
    this.interiors = this.data.sites.map(site => {
      const v = this.plan.volumeAt(site.pos[0], site.pos[2]), sunk = v.room.floor < -1.5;
      return { rect: v.rect, id: v.id, reach: sunk ? 30 : 66, groups: [this.siteMarkers.get(site.questId)?.group, ...p.groups.filter(g => g.name === `props-${site.id}` || g.name === `props-${site.id}-walls`)].filter(Boolean) };
    });
  }

  /** The doorway of the room `p` is in: from under a roof the water is seen only through it. */
  wayOut(p) {
    const v = this.plan.volumeAt(p.x, p.z), d = v?.room?.door; if (!d) return { minX: p.x - 1, maxX: p.x + 1, minY: p.y - 1, maxY: p.y + 1, minZ: p.z - 1, maxZ: p.z + 1 };
    const at = v.rect[d.side], y = v.room.floor;
    return { minY: y, maxY: y + 3, ...(d.side.endsWith('X') ? { minX: at, maxX: at, minZ: d.lo, maxZ: d.hi } : { minX: d.lo, maxX: d.hi, minZ: at, maxZ: at }) };
  }

  /** What the water's picture leaves out: itself, its bed, the insides of the rooms. */
  get unmirrored() {
    if (!this._unmirrored) {
      this._unmirrored = [this.waterMesh, this.terrainMesh, this.floes, ...[...this.siteMarkers.values()].map(m => m.group)];
      this.scene.traverse(o => { if (/^(props-site|rails|crane-rails|fountain|square|snow-banks|pressure-ice|tug|town-[12]|canal-ice)/.test(o.name)) this._unmirrored.push(o); });
    }
    return this._unmirrored;
  }

  /* ======================================================================
     LANDMARKS
     ====================================================================== */

  initLandmarks() {
    const ctx = this.ctx;
    let seed = 1;
    let posts = 0;
    let sheds = 0;
    for (const lm of this.data.landmarks) {
      if (lm.minTier === 'T4' && !tierAtLeast('T4')) continue;
      const y = this.getTerrainHeight(lm.pos[0], lm.pos[2]);
      let node = null;
      switch (lm.asset) {
        case 'lamp-post': node = buildLampPost(ctx, posts++); break;
        case 'bollard': node = buildBollard(ctx); break;
        case 'landing-pad': node = buildLandingPad(ctx, this.plan); break;
        case 'ice-wall': node = buildIceWall(ctx, lm, seed++); break;
        case 'shed': node = buildShed(ctx, lm, sheds++); break;
        case 'gantry-crane': node = buildGantryCrane(ctx); break;
        default: node = null;
      }
      if (!node) continue;
      node.position.set(lm.pos[0], lm.asset === 'landing-pad' ? TERRACE : y, lm.pos[2]);
      if (!SELF_TURNED.has(lm.asset)) node.rotation.y = lm.rotY || 0;
      node.name = `${lm.asset}@${lm.pos[0]},${lm.pos[2]}`;
      if (lm.asset === 'landing-pad') node.userData.phys = 'ground';
      this.scene.add(node);
      this.landmarkNodes.push({ lm, node });
      const rot = node.rotation.y;
      for (const v of node.userData.vents || []) {
        const [dx, dz] = yawPoint(v.x, v.z, rot);
        this.vents.push({ ...v, x: lm.pos[0] + dx, y: y + v.y, z: lm.pos[2] + dz });
      }
    }
  }

  /* ======================================================================
     THE NINE HOSTS
     ====================================================================== */

  siteFacing(site) {
    const ax = (site.approachPos?.[0] ?? site.pos[0]) - site.pos[0];
    const az = (site.approachPos?.[2] ?? site.pos[2]) - site.pos[2];
    if (Math.hypot(ax, az) < 0.01) return 0;
    return Math.atan2(ax, az);
  }

  initHosts() {
    this.siteColliders = [];
    this.hostVents = [];
    for (const site of this.data.sites) {
      const build = HOST_BUILDERS[site.id];
      if (!build || !site.built) continue;
      const host = build(this);
      const g = host.group;
      g.position.set(site.pos[0], this.getTerrainHeight(site.pos[0], site.pos[2]), site.pos[2]);
      g.rotation.y = this.siteFacing(site);
      this.scene.add(g);

      this.siteMarkers.set(site.questId, { site, group: g, indicator: host.bench.indicator });
      this.registerBenchAnchor(site, g, host.bench, host.benchLocal);

      const cos = Math.cos(g.rotation.y), sin = Math.sin(g.rotation.y);
      const at = (lx, lz) => [g.position.x + lx * cos + lz * sin, g.position.z - lx * sin + lz * cos];

      for (const v of host.vents || []) {
        const [x, z] = at(v.lx, v.lz);
        const { lx, lz, ly, ...rest } = v;
        this.hostVents.push({ ...rest, x, y: g.position.y + (ly ?? v.y), z });
      }

      // Every host faces along an axis, so a box stays an exact box in the world's frame.
      for (const c of host.colliders) {
        if (c.r !== undefined) {
          const [x, z] = at(c.lx, c.lz);
          this.siteColliders.push({ x, z, radius: c.r });
          continue;
        }
        const [p0x, p0z] = at(c.lx - c.hw, c.lz - c.hd);
        const [p1x, p1z] = at(c.lx + c.hw, c.lz + c.hd);
        this.siteColliders.push({ minX: Math.min(p0x, p1x), maxX: Math.max(p0x, p1x), minZ: Math.min(p0z, p1z), maxZ: Math.max(p0z, p1z) });
      }
    }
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
    if (!marker || !marker.indicator) return;
    marker.indicator.material.emissiveIntensity = complete ? 1.7 : 0;
    marker.indicator.material.color.setHex(complete ? FILAMENT : 0x4a4038);
  }

  /** The way on foot to a bench: quay by quay, over the gates and up the gangways, door by door (`lib/workings.js`). */
  routeTo(siteId, fromPos, toPos = null) {
    const from = Array.isArray(fromPos) ? fromPos : [fromPos.x, fromPos.y, fromPos.z];
    const site = this.data.sites.find(s => s.id === siteId || s.questId === siteId);
    const to = toPos ? (Array.isArray(toPos) ? toPos : [toPos.x, toPos.y, toPos.z]) : site?.approachPos;
    if (!to) return [[from[0], from[from.length - 1]]];
    return this.plan.routeTo(from[0], from[from.length - 1], to[0], to[to.length - 1]);
  }

  /* ======================================================================
     AIR, LAMPS, COVER MASK AND BAKE
     ====================================================================== */

  initEffects() {
    // Sea smoke lifts off the open water: the basin and the outer harbour.
    const mist = [];
    for (const [x, z, r] of [[0, -40, 14], [-20, -20, 12], [10, -10, 10], [20, -50, 10], [-24, -54, 10], [62, -30, 9], [84, 0, 10], [80, -50, 10]]) mist.push({ x, z, y: WATER, r });
    this.effects = createMirrowenEffects({
      heightAt: (x, z) => this.getTerrainHeight(x, z),
      t4: this.t4,
      vents: [...this.vents, ...this.hostVents, ...(this.data.vents || []), ...this.smoke],
      mist,
      renderer: this.renderer
    });
    this.scene.add(this.effects.group);
  }

  initLampPool() {
    this.lampPool = new LampPool(this.scene, 4, { renderer: this.renderer });   // a room has up to four lamps
    this.scene.updateMatrixWorld(true);
    for (const mark of this.lamps) {
      this.lampPool.add({ ...mark.userData.lamp, position: mark.getWorldPosition(new THREE.Vector3()) });
    }
  }

  initCover() {
    const spec = this.plan.coverSpec();
    // The transit shed's roof: open on every side, so dim under it and no more.
    spec.boxes.push({ id: 'transit-shed', min: [-38.2, -0.2, -91.8], max: [-7.8, 6.2, -80.2], sky: 0.55 });
    this.cover = makeCover({ sun: MIRROWEN_SUN, ...spec });
    this.dressLate();
  }

  /** The cover and the harbour's air on every material, the crew's and a bench's too, which come later. */
  dressLate(root = this.scene) {
    this.cover.applyTo(root);
    root.traverse(o => { if (o.isMesh && o !== this.sky) for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m?.isMeshStandardMaterial) applyMwAir(m); });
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
    this.staticMerge = this.renderer ? consolidateStatic(this.scene, { cell: this.lite ? 90 : 40 }) : null;
    const owned = new Set(this.disposables);
    this.scene.traverse(o => {
      const g = o.userData.ownGeometry;
      if (g && !owned.has(g)) { owned.add(g); this.own(g); }
    });
  }

  collectMovers() {
    this.scene.traverse(o => { if (o.userData.mover) this.movers.push(o); });
  }

  /* ======================================================================
     COLLISION
     ====================================================================== */

  buildColliders() {
    // Every wall, kerb, railing and bulwark the plan declares, and the tug in the dock.
    for (const c of this.plan.wallColliders()) this.colliders.push(c);
    for (const c of this.plan.extraColliders()) this.colliders.push(c);
    for (const { lm, node } of this.landmarkNodes) {
      const rot = node.rotation.y;
      for (const c of node.userData.colliders || []) {
        const [dx, dz] = yawPoint(c.x, c.z, rot);
        this.colliders.push({ x: lm.pos[0] + dx, z: lm.pos[2] + dz, radius: c.r });
      }
    }
    for (const c of this.siteColliders) this.colliders.push(c);
    for (const c of this.solids) this.colliders.push(c);
  }

  /* ======================================================================
     FRAME
     ====================================================================== */

  /** The machinery and fittings of a room nobody could see into are not drawn. */
  showRooms(p) {
    const far = (r, q) => Math.hypot(Math.max(r.minX - q.x, 0, q.x - r.maxX), Math.max(r.minZ - q.z, 0, q.z - r.maxZ));
    const v = this.under && this.plan.volumeAt(p.x, p.z), d = v?.room?.door, way = d && doorOf(v.rect, d.side, d.lo, d.hi);
    for (const i of this.interiors) { const mine = far(i.rect, p) < 0.5; for (const g of i.groups) { if (mine) standWhole(g); else standAt(g, p, !way || seenThrough(p, way, i.rect)); } }
  }

  /**
   * THE EYE. A cabin lit by oil lamps is a tenth as bright as snow in the sun, and an eye opens to it: `eye` multiplies the world's exposure under a roof
   * (stage.js `draw`), coming up over a second and a half and closing faster going out.
   */
  adaptEye(delta, p) {
    const v = this.plan.volumeAt(p.x, p.z), kind = v?.kind, wide = this.lampPool?.clustered ? 1 : 1.2;
    this.under = kind === 'room' && !v.room.windows && !v.room.bay;
    const want = kind === 'room' ? (this.under ? 3.0 : 2.2) * wide : kind === 'passage' ? 1.6 : kind === 'dock' ? 1.1 : 1;
    const jump = !this._eyeAt || this._eyeAt.distanceToSquared(p) > 9;
    (this._eyeAt = this._eyeAt || new THREE.Vector3()).copy(p);
    this.eye = jump ? want : this.eye + (want - this.eye) * (1 - Math.exp(-delta / (want > this.eye ? 0.9 : 0.4)));
  }

  update(delta, cameraPos) {
    this.crew?.update(delta, cameraPos);
    this.elapsed += delta;
    mwSkyUniforms.uMwTime.value = this.elapsed;
    if (cameraPos) {
      followCamera(this.sky, cameraPos);
      const moved = followMwShadow(this.keyLight, cameraPos, SHADOW_FOLLOW_STEP);
      paceShadow(this.keyLight, moved, { live: this.benchesOpen > 0 && this.benchMoving !== false, every: 30 });
      if (this.renderer?.getDrawingBufferSize) {
        this._buf = this._buf || new THREE.Vector2();
        this.effects?.setViewportHeight(this.renderer.getDrawingBufferSize(this._buf).y);
      }
      this.effects?.update(delta, this.elapsed, cameraPos);
      this.lampPool?.update(cameraPos);
      this.adaptEye(delta, cameraPos);
      this.showRooms(cameraPos);
    }
    if ((this._lateTick = ((this._lateTick ?? 0) + 1) % 10) === 0) this.dressLate();
    for (const o of this.movers) {
      const m = o.userData.mover;
      if (m.kind === 'yaw') o.rotation.y += m.rate * delta;
      else if (m.kind === 'swing') o.rotation.z = Math.sin(this.elapsed * m.rate + (m.phase || 0)) * m.amp;
    }
    this.lanternMat.emissiveIntensity = 3.0 + Math.sin(this.elapsed * 1.3) * 0.2;
  }

  dispose() {
    this._disposed = true;
    this.crew?.dispose();
    this.crew = null;
    this.effects?.dispose();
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
