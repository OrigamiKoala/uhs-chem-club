/**
 * lodestone.js — Lodestone, Learn world 12 (the transition metals), as a place you walk (T4).
 *
 * Lodestone is A SLOT CANYON CUT DOWN THROUGH BANDED IRON. The Avalon sets down in a scoured hollow on the tableland at
 * the canyon's head; a cleft opens in the hollow's west wall and the floor drops into it. From there there is one way:
 * down the canyon, run after run, bend after bend, the walls rising from 4 m at the head to over 30 m at the foot, to a
 * round pothole where the Fifth's sorting magnet, the Coil, stands. At the outside of seven bends, where the water undercut
 * the wall beneath a hard bed, the Fifth used the hollow left behind: each ALCOVE is the room of one bench (a core
 * store, a manganese face, a seep, a drum gallery, a chimney, a magnetite pocket). `docs/plans/lodestone-world.md`
 * section 7 is the site's spec.
 *
 * It is built behind the SAME contract as every walkable Learn world, so the stage, the voyage, the walk HUD and the
 * bench dispatcher treat it as just another place:
 *
 *   scene, data, colliders, terrainMesh, hasFarTerrain, lampPool,
 *   getTerrainHeight(x, z), benchAnchor(questId), setBenchDeployed(questId, on),
 *   setSiteComplete(questId, complete), routeTo(siteId, from, to), update(delta, cameraPos), dispose()
 *
 * WHERE EVERYTHING LIVES
 *   lodestone/canyon-plan.js  the canyon, its floor, its alcoves, the walk's edge, the cover, the way: pure data
 *   lodestone/terrain.js      the one height field, the ground, the carved rock, the scree, the pad
 *   lodestone/skin.js, wardrobe.js, pictures.js   the photographed surfaces, and which of them everything is made of
 *   lodestone/build.js        the forge everything is built with
 *   lodestone/stations.js     the nine hosts (host-plan.js says which alcove each stands in)
 *   lodestone/plant.js        the lamps, the Coil's cable, what runs down the walls and hangs over the runs
 *   lodestone/works.js        the railway and its train, the headframe, the mill, the ropeway
 *   lodestone/pothole.js      the ring crane, the separators and the galleries round the Coil
 *   lodestone/camp.js, far.js, growth.js   the camp in the hollow, the diggings beyond, grass and trees
 *   lodestone/atmosphere.js   the photographed sky, the sun, the environment, the dust in the air
 * laid out by `tools/gen-lodestone-layout.mjs`.
 *
 * THE RULES IT KEEPS: nothing occupies the same space as anything else; a site faces the floor the player walks in on;
 * there is one floor (a roof over an alcove is a body); ONLY LAMPS ARE LIT (a lamp is a `lampMark` pooled into three
 * real lights); what never moves is baked. THE SUN REACHES ONLY THE TOP OF THE WALLS: the cover mask (`lib/cover.js`)
 * takes it out of the canyon, the pothole and the alcoves below their rims, on a phone too.
 */

import * as THREE from 'three';
import lodestoneData from './world-data/lodestone.json' with { type: 'json' };
import { tierAtLeast } from './tier.js';
import { platedMetal, buildMaterial, enableAO, texSize, mergeStatic, consolidateStatic } from './materials/pbr-kit.js';
import {
  createLsSkyDome, createLsLights, followLsShadow, createLsEnvironment, lsSkyUniforms, followCamera, applyLsAir, LSSKY, LODESTONE_SUN, setLsGlow } from './lodestone/atmosphere.js';
import { makeCanyonPlan, POTHOLE } from './lodestone/canyon-plan.js';
import { makeLodestoneField, buildGroundGeometry, buildRock, buildScree, buildPad } from './lodestone/terrain.js';
import { rockProbe } from './lodestone/rock-mesh.js';
import { labMaterials } from './labware.js';
import { lodestoneMaterials, movingCopy } from './lodestone/wardrobe.js';
import { fetchSkins } from './lodestone/pictures.js';
import * as PLANT from './lodestone/plant.js';
import { buildWorks } from './lodestone/works.js';
import { buildPothole } from './lodestone/pothole.js';
import { gather } from './lib/gather.js';
import { kit, isLite } from './lib/lite.js';
import { buildCamp } from './lodestone/camp.js';
import { buildFar } from './lodestone/far.js';
import { buildGrowth } from './lodestone/growth.js';
import { olympiadMaterials } from './olympiad-rooms.js';
import { HOST_BUILDERS } from './lodestone/stations.js';
import { FILAMENT } from './kettle/kit.js';
import { makeCover } from './lib/cover.js';
import { yawPoint } from './ember/kit.js';
import { LampPool } from './lamp-pool.js';
import { paceShadow, holdShadowUntilAsked } from './shadow-pace.js';
import { attachCrew } from './npc/attach.js';

export { prepare } from './lodestone/pictures.js';

/** Landmarks that are round, or turn themselves: their group is never turned. */
const SELF_TURNED = new Set(['lamp-post', 'landing-pad']);

/** How far (m) the player walks before the sun's shadow box follows them. */
const SHADOW_FOLLOW_STEP = 2;

export class LodestoneWorld {
  constructor(renderer = null) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.scene.name = 'lodestone';
    this.data = lodestoneData;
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
    // The tableland runs to the horizon on its own; the voyage must not lay a ring over it.
    this.hasFarTerrain = true;
    this.t4 = tierAtLeast('T4');
    // A phone, or a browser without WebGPU, gets the same canyon made lighter (`lib/lite.js`).
    this.lite = kit.lite = isLite(renderer);
    // Kettle's built kit (opt-in): every box and bar chamfered, every cylinder bevelled, uvs in metres.
    this.builtKit = true;

    // THE CANYON, AS A PLAN. The height field, the walk, the colliders, the light mask and the guide all stand on it.
    this.plan = makeCanyonPlan();
    const pad = this.data.landmarks.find(l => l.asset === 'landing-pad');
    this.field = makeLodestoneField(this.plan, pad ? [pad.pos[0], pad.pos[2]] : null);

    this.initMaterials();
    this.initLighting();
    this.sky = createLsSkyDome(900);
    this.scene.add(this.sky);
    this.initTerrain();
    this.initPlant();
    this.initLandmarks();
    this.initHosts();
    this.dressMovers();
    this.initLampPool();
    this.bakeStatics();
    this.buildColliders();
    this.enableAmbientOcclusion();
    this.initCover();
    // The people who work here, walking their rounds (`npc/attach.js`, `src/npc/crews/lodestone.js`).
    this.crew = attachCrew(this, 'lodestone');
    this.skinsReady = fetchSkins(this.renderer);
    kit.lite = false;
  }

  own(...objs) {
    for (const o of objs) if (o && typeof o.dispose === 'function') this.disposables.push(o);
    return objs[0];
  }

  /** What the builders are handed: materials, `own`, the lamp list, the tier, the field and the plan. */
  get ctx() {
    return { M: this.M, own: (...o) => this.own(...o), lamps: this.lamps, t4: this.t4, field: this.field, plan: this.plan, builtKit: this.builtKit, probe: this.probe };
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
    const M = lodestoneMaterials();
    // The bench's plate keeps the procedural plated steel it has always had: no photograph under a student's work.
    M.benchTop = buildMaterial(platedMetal({ paint: '#8d9296', metal: '#6f767a', rust: '#5f5148', panels: 3, seed: 109, weather: 0.35, size: texSize(256) }), { repeat: 2, roughness: 1.0 });
    M.benchTop.normalScale.set(1.2, 1.2);
    M.benchTop.aoMapIntensity = 0.85;
    for (const m of Object.values(M)) {
      this.own(m);
      for (const t of m.userData?.surfaceMaps || []) this.own(t);
    }
    this.M = M;
    // The three laboratories' glass, china and salts (`labware.js`, `olympiad-rooms.js`), and the lamp pocket's silicon: sawn, and polished.
    this.lab = labMaterials(); this.labMore = olympiadMaterials();
    this.lab.silicon = new THREE.MeshStandardMaterial({ color: 0x5d6168, roughness: 0.42, metalness: 0.75 });
    this.lab.wafer = new THREE.MeshStandardMaterial({ color: 0x777d8c, roughness: 0.12, metalness: 0.9 });
    for (const m of [...Object.values(this.lab), ...Object.values(this.labMore)]) this.own(m);
    this.lanternMat = M.lantern;
  }

  /** What moves wears its skin by its own uvs: one laid from the world would swim over it. */
  dressMovers() {
    const copies = new Map(), keyOf = new Map(Object.entries(this.M).map(([k, m]) => [m, k]));
    this.scene.traverse(o => {
      if (!o.userData.mover) return;
      this.movers.push(...(o.userData.mover.parts || [o.userData.mover]).map(m => ({ update: (t, d) => m.move(o, t, d) })));
      o.traverse(c => {
        if (!c.isMesh || Array.isArray(c.material)) return;
        if (!copies.has(c.material)) copies.set(c.material, this.own(movingCopy(keyOf.get(c.material)) || c.material));
        c.material = copies.get(c.material);
      });
    });
  }

  /* ------------------------------------------------------------ light and sky */

  initLighting() {
    const { key, hemi } = createLsLights({ shadows: this.t4 });
    this.keyLight = key;
    this.scene.add(key, key.target, hemi);
    holdShadowUntilAsked(this.scene, key);
    const amb = this.data.ambience;
    this.scene.fog = new THREE.Fog(amb.fogColor, amb.fogNear, amb.fogFar);
    this.scene.background = LSSKY.horizon.clone();
    const env = createLsEnvironment(this.renderer);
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

  /** The ground, the carved rock and the scree: all GROUND. */
  initTerrain() {
    this.rock = buildRock(this.ctx);
    const ground = this.own(buildGroundGeometry(this.field, this.plan, { carved: Boolean(this.rock) }));
    this.terrainMesh = new THREE.Mesh(ground, this.M.ground);
    this.terrainMesh.name = 'lodestone-ground';
    this.terrainMesh.frustumCulled = false;
    this.terrainMesh.userData.phys = 'ground';
    this.terrainMesh.userData.noWeather = true;
    this.terrainMesh.receiveShadow = this.t4;
    this.scene.add(this.terrainMesh);
    if (this.rock) this.scene.add(this.rock);
    // How far it is to the rock from a point: what hangs on the walls and from the alcoves' roofs is bolted to it.
    this.probe = rockProbe(this.rock, this.plan);
    const keepOff = [[66, 74, 10.4], ...this.data.landmarks.filter(l => l.asset === 'lamp-post').map(l => [l.pos[0], l.pos[2], 0.6])];
    this.scene.add(buildScree(this.ctx, this.field, this.plan, keepOff));
  }

  /** The lamps, the Coil's cable and yard, the rockfall, the far country. */
  initPlant() {
    this.plantColliders = [];
    this.works = []; this.potholeWorks = [];
    for (const build of [...PLANT.PLANT_BUILDERS, buildWorks, buildPothole, buildCamp, buildFar, buildGrowth]) {
      const made = build(this);
      for (const node of Array.isArray(made) ? made : [made]) {
        if (!node) continue;
        this.scene.add(node);
        (build === buildPothole ? this.potholeWorks : this.works).push(node);
        for (const c of node.userData.colliders || []) this.plantColliders.push(c.minX !== undefined ? { ...c } : { x: c.x, z: c.z, radius: c.r });
      }
    }
  }

  /** The hollow: the pad and the lamps from the spawn to the cleft. */
  initLandmarks() {
    const ctx = this.ctx;
    let posts = 0;
    for (const lm of this.data.landmarks) {
      if (lm.minTier === 'T4' && !tierAtLeast('T4')) continue;
      const y = this.getTerrainHeight(lm.pos[0], lm.pos[2]);
      let node = null;
      if (lm.asset === 'lamp-post') node = PLANT.buildLampPost(ctx, posts++);
      else if (lm.asset === 'landing-pad') node = buildPad(ctx, this.field);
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
   * The way on foot from where the player stands to a site's approach mark, as a list of [x, z]: down (or up) the
   * canyon along its centre line, bend by bend, and in at the alcove's mouth. The guide arrow follows it.
   */
  routeTo(siteId, fromPos, toPos = null) {
    const site = this.data.sites.find(s => s.id === siteId);
    if (!site) return null;
    const from = Array.isArray(fromPos) ? fromPos : [fromPos.x, fromPos.z];
    const to = toPos ? [toPos[0], 0, toPos[1]] : site.approachPos;
    return this.plan.routeTo(from[0], from[from.length === 3 ? 2 : 1], to[0], to[2]);
  }

  /* ------------------------------------------------------------ the sites */

  /** Which way a site faces: toward the floor a player walks in on, derived from `approachPos`. */
  siteFacing(site) {
    const ax = (site.approachPos?.[0] ?? site.pos[0]) - site.pos[0];
    const az = (site.approachPos?.[2] ?? site.pos[2]) - site.pos[2];
    return Math.hypot(ax, az) < 0.01 ? 0 : Math.atan2(ax, az);
  }

  /** Build every host in its alcove, turned to face its approach. The bench is a part of its host, one object. */
  initHosts() {
    for (const site of this.data.sites) {
      const build = HOST_BUILDERS[site.id];
      if (!build) continue;
      const host = build(this);
      const g = host.group;
      g.position.set(site.pos[0], this.getTerrainHeight(site.pos[0], site.pos[2]), site.pos[2]);
      g.rotation.y = this.siteFacing(site);
      this.scene.add(g);
      // What is bolted into the rock is the rock's: a group of its own in the same place.
      host.walls.position.copy(g.position); host.walls.rotation.copy(g.rotation); this.scene.add(host.walls);

      this.siteMarkers.set(site.questId, { site, group: g, indicator: host.bench.indicator });
      this.registerBenchAnchor(site, g, host.bench, host.benchLocal);

      const cos = Math.cos(g.rotation.y), sin = Math.sin(g.rotation.y);
      const at = (lx, lz) => [g.position.x + lx * cos + lz * sin, g.position.z - lx * sin + lz * cos];
      // Every alcove faces along an axis, so a host turns by a quarter turn and its box colliders stay boxes, exactly.
      const quarter = Math.abs(Math.round(g.rotation.y / (Math.PI / 2)) * (Math.PI / 2) - g.rotation.y) < 1e-6;
      for (const c of host.colliders) {
        if (c.r !== undefined) { const [x, z] = at(c.lx, c.lz); this.siteColliders.push({ x, z, radius: c.r }); continue; }
        if (quarter) {
          const pts = [[c.lx - c.hw, c.lz - c.hd], [c.lx + c.hw, c.lz + c.hd]].map(([a, b]) => at(a, b));
          this.siteColliders.push({ minX: Math.min(pts[0][0], pts[1][0]), maxX: Math.max(pts[0][0], pts[1][0]), minZ: Math.min(pts[0][1], pts[1][1]), maxZ: Math.max(pts[0][1], pts[1][1]) });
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

  /** THE WORK LAMPS SHARE THREE LIGHTS: only the lamps round the player need a real light at all (lamp-pool.js). */
  initLampPool() {
    this.lampPool = new LampPool(this.scene, 3, { renderer: this.renderer });
    this.scene.updateMatrixWorld(true);
    for (const mark of this.lamps) this.lampPool.add({ ...mark.userData.lamp, position: mark.getWorldPosition(new THREE.Vector3()) });
  }

  /** WHAT NEVER MOVES IS BAKED. The cased instruments, the indicators and the drip stay their own meshes. */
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
    // What the works, the camp and the far country made of one material in one square is one draw; the pothole's is its own, put away with it.
    if (this.renderer) {
      const cell = this.lite ? 110 : 64;
      const pit = new THREE.Group(); pit.name = 'pothole-works'; pit.userData.zone = true; this.scene.add(pit); for (const n of this.potholeWorks) pit.add(n);
      this.staticMerge = { works: gather(this.scene, [...this.works, pit], { cell }), baked: consolidateStatic(this.scene) };
      this.initSight(pit);
    }
    const owned = new Set(this.disposables);
    this.scene.traverse(o => {
      const g = o.userData.ownGeometry;
      if (g && !owned.has(g)) { owned.add(g); this.own(g); }
    });
  }

  /** The walk's edge (every cell along it), the pad's lamps, the plant and every host's machinery. */
  buildColliders() {
    for (const { lm, node } of this.landmarkNodes) {
      const rot = node.rotation.y;
      for (const c of node.userData.colliders || []) {
        const [dx, dz] = yawPoint(c.x, c.z, rot);
        this.colliders.push({ x: lm.pos[0] + dx, z: lm.pos[2] + dz, radius: c.r });
      }
    }
    this.edgeColliders = this.plan.edgeColliders();
    for (const c of this.edgeColliders) this.colliders.push(c);
    for (const c of this.plantColliders) this.colliders.push(c);
    for (const c of this.siteColliders) this.colliders.push(c);
  }

  /**
   * THE SUN ONLY ON THE UPPER WALLS. The mask takes the sun and part of the sky out of the canyon, the pothole and the
   * alcoves below their rims. A deployed instrument arrives later with materials of its own; `update` covers it.
   */
  initCover() {
    const spec = this.plan.coverSpec();
    this.cover = makeCover({ sun: LODESTONE_SUN, ...spec });
    setLsGlow(this.renderer && !this.lampPool.clustered ? spec.boxes.filter(b => this.plan.alcoveById.has(b.id)) : null);
    this.dressLate();
  }

  /** The cover and the canyon's air on every material, the crew's and a bench's too, which come later. */
  dressLate(root = this.scene) {
    this.cover.applyTo(root);
    root.traverse(o => { if (o.isMesh && o !== this.sky) for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m?.isMeshStandardMaterial) applyLsAir(m); });
  }

  /* ------------------------------------------------------------ frame */

  /**
   * THE EYE. The floor of a slot canyon is a tenth as bright as the tableland, and an eye opens to it: `eye` multiplies the world's exposure
   * (stage.js `draw`) by how deep under its rims the player stands, and a little more under an alcove's roof.
   */
  adaptEye(delta, p) {
    const s = this.plan.sample(p.x, p.z), wide = this.lampPool?.clustered ? 1 : 1.15, deep = Math.min(1, Math.max(0, (this.plan.tableland(p.x, p.z) - p.y - 1.5) / 7));
    const want = s.shape === 'hollow' ? 1 : s.shape === 'pothole' ? 1.35 * wide : this.plan.alcoveById.has(s.shape) ? 2.3 * wide : 1 + (this.lampPool?.clustered ? 0.75 : 1.15) * deep;
    const jump = !this._eyeAt || this._eyeAt.distanceToSquared(p) > 9;
    (this._eyeAt = this._eyeAt || new THREE.Vector3()).copy(p);
    this.eye = jump ? want : this.eye + (want - this.eye) * (1 - Math.exp(-delta / (want > this.eye ? 0.9 : 0.4)));
  }

  /**
   * WHAT CANNOT BE SEEN IS PUT AWAY. Rock stands between most of the canyon and every alcove and the pothole: a room is drawn where any point of it can be seen
   * from the player's square metre of floor, over the plan (rock is wherever the plan is not open). From above the rims everything is drawn.
   */
  initSight(pit) {
    const rooms = this.plan.alcoves.map(al => {
      const site = this.data.sites.find(s => s.id === al.site), r = al.rect, pts = [];
      for (let i = 0; i <= 3; i++) for (let j = 0; j <= 3; j++) pts.push([r.minX + 0.4 + (r.maxX - r.minX - 0.8) * i / 3, r.minZ + 0.4 + (r.maxZ - r.minZ - 0.8) * j / 3]);
      const group = this.siteMarkers.get(site.questId).group; return { pts, parts: [group, this.scene.getObjectByName(`${group.name}-walls`)] };
    });
    const ring = []; for (let i = 0; i < 16; i++) for (const k of [0.45, 0.95]) ring.push([POTHOLE.x + Math.cos(i * Math.PI / 8) * POTHOLE.r * k, POTHOLE.z + Math.sin(i * Math.PI / 8) * POTHOLE.r * k]);
    rooms.push({ pts: ring, parts: [pit] }); this.sight = { rooms, at: new Map(), key: '' };
  }

  /** Which rooms can be seen from (x, z), as bits; worked out once a square metre. */
  seenFrom(x, z) {
    const key = `${Math.round(x)},${Math.round(z)}`, { rooms, at } = this.sight; if (at.has(key)) return at.get(key);
    let bits = 0; const x0 = Math.round(x), z0 = Math.round(z);
    rooms.forEach((room, n) => {
      if (room.pts.some(([px, pz]) => { const L = Math.hypot(px - x0, pz - z0), k = Math.ceil(L / 0.9); for (let i = 1; i < k; i++) if (this.plan.sample(x0 + (px - x0) * i / k, z0 + (pz - z0) * i / k).depth < -1.2) return false; return true; })) bits |= 1 << n;
    });
    at.set(key, bits); return bits;
  }

  showRooms(p) {
    const up = p.y > this.plan.sample(p.x, p.z).floor + 7 || this.plan.sample(p.x, p.z).depth < -1; let bits = ~0;
    if (!up) { bits = 0; for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) bits |= this.seenFrom(p.x + dx, p.z + dz); }
    if (bits !== this.sight.bits) { this.sight.bits = bits; this.sight.rooms.forEach((r, n) => { const on = Boolean(bits & (1 << n)); for (const o of r.parts) o.visible = on; }); }
  }

  update(delta, cameraPos) {
    this.crew?.update(delta, cameraPos);
    this.elapsed += delta;
    lsSkyUniforms.uLsTime.value = this.elapsed;
    if (cameraPos) {
      followCamera(this.sky, cameraPos);
      const moved = followLsShadow(this.keyLight, cameraPos, SHADOW_FOLLOW_STEP);
      paceShadow(this.keyLight, moved, { live: this.benchesOpen > 0 && this.benchMoving !== false, every: 30 });
      this.lampPool?.update(cameraPos);
      this.adaptEye(delta, cameraPos);
      if (this.sight) this.showRooms(cameraPos);
    }
    if ((this._coverTick = ((this._coverTick ?? 0) + 1) % 10) === 0) this.dressLate();
    for (const m of this.movers) m.update(this.elapsed, delta);
    this.lanternMat.emissiveIntensity = 2.6 + Math.sin(this.elapsed * 1.3) * 0.2;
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
