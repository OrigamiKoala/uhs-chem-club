/**
 * ember.js — Ember Reach, Learn world 05, as a place you walk (T4).
 *
 * The inside wall of a volcanic caldera stepping down 20 m in a four-ramp switchback toward a
 * crusted lava lake 20 m below the lowest terrace. Six geothermal workings are hollowed into the
 * cliff face behind the switchback legs with their north side open to the caldera drop; the
 * turbine hall stands at the foot beside the Crucible's arena and the railed caldera overlook.
 *
 * Public contract (identical across all walkable Learn worlds):
 *   scene, data, colliders, terrainMesh, hasFarTerrain, lampPool, cover,
 *   getTerrainHeight(x, z), benchAnchor(questId), setBenchDeployed(questId, on),
 *   setSiteComplete(questId, complete), routeTo(siteId, from, to), update(delta, cameraPos), dispose()
 */

import * as THREE from 'three';
import emberData from './world-data/ember.json' with { type: 'json' };
import { tierAtLeast } from './tier.js';
import { buildMaterial, texSize, mergeStatic, consolidateStatic } from './materials/pbr-kit.js';
import { springRipple } from './materials/ember-textures.js';
import { followErShadow, followCamera, EMBER_SUN } from './ember/atmosphere.js';
import { createEmberSkyDome, createEmberLights, createEmberEnvironment, applyEmberAir, emberAirUniforms } from './ember/air.js';
import { prepare, fetchSkins } from './ember/pictures.js';
import { wearSkin, applyAsh } from './ember/skin.js';
import { makeCalderaPlan, LAKE_Y, LEVEL } from './ember/caldera-plan.js';
import { buildCalderaShells } from './ember/terrain.js';
import { buildEmberLand } from './ember/land.js';
import { emberGroundMaterial } from './ember/ground-real.js';
import { buildScarps } from './ember/scarps.js';
import { buildEmberClutter } from './ember/clutter.js';
import { applyDoorLight, aimDoorLight } from './ember/door-light.js';
import { emberLakeMaterial, buildLakeSheet } from './ember/lake.js';
import {
  buildFumarole, buildSulphurMound, buildMudPot, buildGeyser, buildSinterTerrace, buildLavaLobe,
  buildProbeStake
} from './ember/field.js';
import { buildSeparator, buildSilencerPair, buildLandingPad, buildSiphonManifold, buildPowerLines } from './ember/plant.js';
import { buildWorks, workMaterials, worksView, lightly, FOOTPRINTS } from './ember/works/index.js';
import { buildLandmarks, buildMains, UPGRADED } from './ember/works/landmarks.js';
import { yawPoint, rockGeometry } from './ember/kit.js';
import { labMaterials } from './labware.js';
import { olympiadMaterials } from './olympiad-rooms.js';
import { HOST_BUILDERS } from './ember/stations.js';
import { createEmberEffects } from './ember/effects.js';
import { LampPool } from './lamp-pool.js';
import { makeCover } from './lib/cover.js';
import { paceShadow, holdShadowUntilAsked } from './shadow-pace.js';
import { attachCrew } from './npc/attach.js';
import { isLite } from './lib/lite.js';

export { prepare };

/** The amber filament every work lamp in the world burns. */
const FILAMENT = 0xd99423;

/** Landmarks that are round, or turn themselves: their group is never turned. */
const SELF_TURNED = new Set(['lamp-post', 'fumarole', 'sulfur-mound', 'mud-pot', 'geyser', 'sinter-terrace', 'lava-lobe', 'probe-stake']);

/** How far (m) the player walks before the sun's shadow box follows them. */
const SHADOW_FOLLOW_STEP = 2;

export class EmberReachWorld {
  constructor(renderer) {
    this.renderer = renderer;
    this.data = emberData;
    this.scene = new THREE.Scene();
    this.scene.name = 'ember';

    this.colliders = [];
    this.siteMarkers = new Map();
    this.benchAnchors = new Map();
    this.disposables = [];
    this.lamps = [];
    this.vents = [];
    this.movers = [];
    this.landmarkNodes = [];
    this.geyserVent = null;
    this.elapsed = 0;
    this.benchesOpen = 0;
    this.hasFarTerrain = true;
    this.t4 = tierAtLeast('T4');
    // Drawn where every triangle costs (a phone, WebGL 2): the works leave out what is only seen from beside it.
    this.lite = isLite(renderer);

    this.plan = makeCalderaPlan();
    this.field = this.plan;

    this.initMaterials();
    this.initLighting();
    this.initSky();
    this.initTerrain();
    this.initLandmarks();
    this.initPlant();
    this.initHosts();
    buildEmberClutter(this);
    this.works = buildWorks(this);
    this.initEffects();
    this.initLampPool();
    this.initCover();
    this.bakeStatics();
    this.buildColliders();
    this.collectMovers();
    this.weatherTheWorld();
    // The people who work here, walking their rounds (`npc/attach.js`, `src/npc/crews/ember.js`).
    this.crew = attachCrew(this, 'ember');
    this.initPacks();
  }

  /** What the story leaves lying about (`mystery/props.js`) is made of what the place is made of. */
  propCoats() {
    const M = this.M;
    return { steel: M.lagging, darkSteel: M.darkSteel, rust: M.rusted, copper: M.copper, zinc: M.galv, wood: M.timber, canvas: M.canvasT, rubber: M.rubber, concrete: M.concrete, rock: M.basaltR, salt: M.rime, frost: M.rime, [`paint:${0x8c2a1e}`]: M.paintRed, boulder: r => rockGeometry(r, Math.round(r * 1000)) };
  }

  own(...objs) {
    for (const o of objs) if (o && typeof o.dispose === 'function') this.disposables.push(o);
    return objs[0];
  }

  get ctx() {
    return { M: this.M, own: (...o) => this.own(...o), lamps: this.lamps, t4: this.t4, field: this.plan, plan: this.plan };
  }

  /* ======================================================================
     MATERIALS
     ====================================================================== */

  /** A stock material in a scanned skin (`ember/skin.js`): `color` tints the picture, `ash` is how much of it has settled there. */
  skinned(name, { color = 0xffffff, metalness = 0, roughness = 1, side = THREE.FrontSide, ash = 0.6, ...skin } = {}) {
    const m = new THREE.MeshStandardMaterial({ color, metalness, roughness, side });
    wearSkin(m, name, skin);
    m.userData.ashWanted = ash;
    return m;
  }

  initMaterials() {
    const M = {};
    const std = o => new THREE.MeshStandardMaterial(o);
    const skin = (name, o) => this.skinned(name, o);

    // Mineral. The salts' and the rock's pictures hold a height where a made surface's holds its roughness, so theirs runs over a narrow band.
    M.sinter = skin('crust', { rough: [0.25, 0.65], bump: 1.2, scale: 0.6, ash: 0.15 });
    M.sinterWarm = skin('crust', { color: 0xe6cfae, rough: [0.25, 0.65], bump: 1.2, scale: 0.6, ash: 0.15 });
    M.sinterWet = skin('crust', { color: 0x978b7c, rough: [0.3, 0.16], bump: 1.2, scale: 0.6, ash: 0 });
    M.sulphur = skin('crust', { color: 0xffe05a, rough: [0.25, 0.6], bump: 1.6, scale: 0.3, ash: 0 });
    M.sulphurPale = skin('crust', { color: 0xfff0a0, rough: [0.25, 0.55], bump: 1.4, scale: 0.25, ash: 0 });
    M.rock = skin('rock', { rough: [0.3, 0.62], bump: 1.5, scale: 0.55, ash: 0.7 });
    M.mud = skin('mud', { color: 0xb8b0a6, rough: [0.4, 0.12], ash: 0 });
    M.clay = skin('mud', { color: 0xf2e8da, bump: 1.3, ash: 0.1 });

    // Made things.
    M.concrete = skin('poured', { streaks: 0.22, drift: 0.2 });
    M.clad = skin('clad', { shift: [0.5, 0.31], metalness: 0.55, roughness: 0.95, streaks: 0.16, drift: 0.1, ash: 0.5 });
    M.steel = skin('tallow:steel', { color: 0xf2ece2, metalness: 0.35, ash: 0.5 });
    M.darkSteel = skin('tallow:steel', { color: 0xc6beb4, metalness: 0.35, ash: 0.5 });
    M.rusted = skin('tallow:drum', { color: 0xf0d8c4, metalness: 0.2, ash: 0.5 });
    M.livery = skin('panel', { color: 0x4d5654, rough: [0.5, 0.35], streaks: 0.5, ash: 0.5 });
    M.hallWall = skin('sheet', { mixing: 0, panels: 2, color: 0xf4ead8, metalness: 0.25, streaks: 0.25, ash: 0.4 });
    M.hallRoof = skin('sheet', { mixing: 0, panels: 2, color: 0xcdbfae, metalness: 0.2, streaks: 0.2, ash: 0.9 });
    M.roofSheet = skin('sheet', { mixing: 0, panels: 2, color: 0xd8c8b4, metalness: 0.2, streaks: 0.2, ash: 0.6 });
    M.perf = skin('grate', { mixing: 0, metalness: 0.3 });
    M.habShell = skin('panel', { shift: [0, 0.37], color: 0xd9cfba, metalness: 0.05, scale: 1.6, ash: 0.7 });
    M.crate = skin('panel', { shift: [0, 0.37], color: 0x77805f, scale: 0.7, ash: 0.6 });
    M.crateB = skin('panel', { shift: [0, 0.37], color: 0x9a7a4a, scale: 0.7, ash: 0.6 });
    M.brass = skin('tallow:plate', { color: 0xe0a848, metalness: 0.85, rough: [0.5, 0.12], scale: 0.3, ash: 0.15 });
    M.copper = skin('tallow:plate', { color: 0xd8784c, metalness: 0.85, rough: [0.5, 0.14], scale: 0.3, ash: 0.15 });
    M.rubber = skin('tallow:rubber', { ash: 0.4 });
    M.insul = skin('tallow:sacking', { color: 0xb9b1a2, ash: 0.6, streaks: 0.2 });
    M.timber = skin('tallow:timber', { shift: [0.4, 0.3], color: 0xc8b8a4, ash: 0.4 });
    M.brick = skin('brick', { shift: [0.5, 0.5], streaks: 0.25, ash: 0.4 });
    M.drum = skin('paint', { color: 0x4a5c66, metalness: 0.1, scale: 1 });
    M.drumB = skin('paint', { color: 0x843f2e, metalness: 0.1, scale: 1 });
    M.paintYellow = skin('paint', { color: 0xd9a63a, metalness: 0.05, scale: 1, ash: 0.3 });
    M.paintRed = skin('paint', { color: 0x86301f, metalness: 0.05, scale: 1, ash: 0.3 });
    M.paint2 = skin('paint', { color: 0xf4efe2, scale: 1, ash: 0.3 });
    M.case = skin('paint', { color: 0xe4ddcc, metalness: 0.05, scale: 1, ash: 0.2 });
    M.caseDark = skin('paint', { color: 0x42464c, metalness: 0.1, scale: 1, ash: 0.2 });

    M.props = skin('props', { box: false, ash: 0.45, mixing: 0, drift: 0.05 });

    M.rime = skin('crust', { color: 0xeef4fa, rough: [0.3, 0.3], scale: 0.4, ash: 0 });
    M.glass = std({ color: 0xd5dfe2, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.3, depthWrite: false });
    M.glassDark = std({ color: 0x0f1214, roughness: 0.12, metalness: 0.2 });
    M.mesh = std({ color: 0x2f302d, roughness: 0.8, metalness: 0.5, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
    M.lantern = std({ color: 0x5a4a38, emissive: 0xffd2a0, emissiveIntensity: 3, roughness: 0.6 });

    M.pool = std({ color: 0x33605e, roughness: 0.06, metalness: 0, envMapIntensity: 1.4 });
    const ripple = buildMaterial(springRipple({ size: texSize(256), seed: 17 }), { repeat: 3, roughness: 0.06 });
    ripple.map?.dispose();
    ripple.map = null;
    ripple.userData.surfaceMaps = [ripple.normalMap].filter(Boolean);
    ripple.color = new THREE.Color(0x2c6264);
    ripple.metalness = 0;
    ripple.envMapIntensity = 1.4;
    ripple.normalScale.set(0.35, 0.35);
    M.water = ripple;
    M.magma = emberLakeMaterial(this.data.lake);

    // The room shells: hewn galleries, poured walls, brick, sheet.
    M.shellConcrete = skin('poured', { streaks: 0.3, drift: 0.2, ash: 0.45 });
    M.shellFloor = skin('slab', { drift: 0.16, ash: 0 });
    M.shellRock = skin('rock', { rough: [0.3, 0.62], bump: 1.8, mixing: 0.6, drift: 0.25, ash: 0.5 });
    M.shellBrick = skin('brick', { shift: [0.5, 0.5], streaks: 0.3, drift: 0.2, ash: 0.35 });
    M.shellSheet = skin('sheet', { mixing: 0, panels: 2, color: 0xf4ead8, metalness: 0.25, streaks: 0.28, ash: 0.3 });
    M.shellRoof = skin('sheet', { mixing: 0, panels: 2, color: 0xcdbfae, metalness: 0.2, streaks: 0.2, ash: 0.9 });
    M.shellSinter = skin('crust', { color: 0xe0c9a8, rough: [0.25, 0.65], bump: 1.4, drift: 0.2, ash: 0.2 });
    M.shellSteel = skin('tallow:steel', { color: 0x9a948c, metalness: 0.35, ash: 0.4 });
    M.shellRusted = skin('tallow:drum', { color: 0xf0d8c4, metalness: 0.2, ash: 0.4 });

    // The great works' (`ember/works/index.js`).
    Object.assign(M, workMaterials(this));

    for (const m of Object.values(M)) {
      this.own(m);
      for (const t of m.userData?.surfaceMaps || []) this.own(t);
    }
    // The engine house's and the crystal store's glass, china and salts.
    this.lab = labMaterials(); this.labMore = olympiadMaterials(); for (const m of [...Object.values(this.lab), ...Object.values(this.labMore)]) this.own(m);
    this.M = M;
    this.lanternMat = M.lantern;
  }

  /** Every surface that is drawn takes the world's air (`ember/air.js`) and, out of doors, its ash. */
  weatherTheWorld() {
    const seen = new Set();
    this.scene.traverse(o => {
      if (!o.isMesh && !o.isInstancedMesh) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m || seen.has(m)) continue;
        seen.add(m);
        if (m.userData.ashWanted) applyAsh(m, m.userData.ashWanted);
        applyDoorLight(m);
        applyEmberAir(m);
      }
    });
  }

  /** Fetch the pictures the surfaces wear (`ember/pictures.js`): the world is complete with stand-ins, and they land during the flight. */
  initPacks() {
    this.packsReady = fetchSkins(this.renderer);
  }

  /* ======================================================================
     LIGHT AND SKY
     ====================================================================== */

  initLighting() {
    const { key, hemi, glow } = createEmberLights({ shadows: this.t4 });
    this.keyLight = key;
    this.scene.add(key, key.target, hemi, glow);
    holdShadowUntilAsked(this.scene, key);

    const amb = this.data.ambience;
    this.scene.fog = new THREE.Fog(amb.fogColor, amb.fogNear, amb.fogFar);
    this.scene.background = new THREE.Color(amb.fogColor);

    const env = createEmberEnvironment(this.renderer);
    if (env) {
      this.envTarget = env;
      this.scene.environment = env.texture;
      this.scene.environmentIntensity = 1.0;
    }
  }

  initSky() {
    this.sky = createEmberSkyDome(900);
    this.scene.add(this.sky);
  }

  /* ======================================================================
     TERRAIN, SHELLS AND LAVA LAKE
     ====================================================================== */

  getTerrainHeight(x, z) {
    return this.plan.height(x, z);
  }

  initTerrain() {
    const geo = this.own(buildEmberLand(this.plan, this.data));
    this.terrainMesh = new THREE.Mesh(geo, this.own(emberGroundMaterial()));
    this.terrainMesh.name = 'ember-ground';
    this.terrainMesh.frustumCulled = false;
    this.terrainMesh.userData.phys = 'ground';
    this.terrainMesh.userData.noWeather = true;
    this.terrainMesh.receiveShadow = this.t4;
    this.scene.add(this.terrainMesh);

    // Room shells, retaining walls, kerbs and lake-facing railings.
    this.shells = buildCalderaShells(this.ctx, this.plan);
    this.scene.add(this.shells);

    // The rock: scanned faces in the scarps, and what has fallen from them.
    this.scarps = buildScarps(this.ctx, this.plan, this.data, { keepOff: [...this.data.sites.map(k => ({ x: k.pos[0], z: k.pos[2], radius: 4 })), ...FOOTPRINTS] });
    this.scene.add(this.scarps);

    // The lava lake in the caldera floor, 20 m below the plant terrace.
    const L = this.data.lake;
    const lake = new THREE.Mesh(this.own(buildLakeSheet(L)), this.M.magma);
    lake.name = 'ember-lava-lake';
    lake.position.set(L.x, LAKE_Y, L.z);
    lake.userData.phys = 'ground';
    lake.userData.noWeather = true;
    this.scene.add(lake);
    this.lakeMesh = lake;
  }

  /* ======================================================================
     LANDMARKS & PLANT
     ====================================================================== */

  /** The landmarks that are great works' own (`ember/works/landmarks.js`): their bodies are added here, one group a kind; the empty at each place is returned. */
  landmarkWorks() {
    const list = this.data.landmarks.filter(lm => UPGRADED.has(lm.asset) && (lm.minTier !== 'T4' || tierAtLeast('T4'))).map(lm => ({ lm, y: this.getTerrainHeight(lm.pos[0], lm.pos[2]) }));
    const { groups, nodes } = lightly(this, () => buildLandmarks(worksView(this), list));
    for (const g of groups) this.scene.add(g);
    return new Map(nodes.map(({ lm, node }) => [lm, node]));
  }

  initLandmarks() {
    const ctx = this.ctx;
    let seed = 1;
    const built = this.landmarkWorks();
    for (const lm of this.data.landmarks) {
      if (lm.minTier === 'T4' && !tierAtLeast('T4')) continue;
      const y = this.getTerrainHeight(lm.pos[0], lm.pos[2]);
      let node = null;
      switch (lm.asset) {
        case 'fumarole': node = buildFumarole(ctx, lm, seed++); break;
        case 'sulfur-mound': node = buildSulphurMound(ctx, lm, seed++); break;
        case 'mud-pot': node = buildMudPot(ctx, lm, seed++); break;
        case 'geyser': node = buildGeyser(ctx, lm, seed++); break;
        case 'sinter-terrace': node = buildSinterTerrace(ctx, lm, seed++); break;
        case 'lava-lobe': node = buildLavaLobe(ctx, lm, seed++); break;
        case 'probe-stake': node = buildProbeStake(ctx, lm, seed++); break;
        case 'separator': node = buildSeparator(ctx); break;
        case 'silencer-pair': node = buildSilencerPair(ctx); break;
        case 'landing-pad': node = buildLandingPad(ctx, this.plan); break;
        case 'siphon-manifold': node = buildSiphonManifold(ctx); break;
        default: node = built.get(lm) || null;
      }
      if (!node) continue;
      // Landing pad sits on Level 0 (its geometry adds PAD_TOP on top of its y origin).
      const py = lm.asset === 'landing-pad' ? LEVEL[0] : y;
      node.position.set(lm.pos[0], py, lm.pos[2]);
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
      if (node.userData.geyser) {
        const v = node.userData.geyser;
        const [dx, dz] = yawPoint(v.x, v.z, rot);
        this.geyserVent = { x: lm.pos[0] + dx, y: y + v.y, z: lm.pos[2] + dz };
      }
    }
  }

  initPlant() {
    const pipes = lightly(this, () => buildMains(worksView(this), this.data.pipes));
    this.scene.add(pipes.group);
    this.pipeColliders = pipes.colliders;

    this.scene.updateMatrixWorld(true);
    const attachOf = name => this.landmarkNodes.filter(e => e.lm.asset === name);
    const toWorld = (node, pts) => pts.map(p => new THREE.Vector3(...p).applyMatrix4(node.matrixWorld));
    const chain = [];
    const tx = attachOf('transformer')[0];
    if (tx) chain.push(toWorld(tx.node, tx.node.userData.attach));
    for (const e of attachOf('pylon').sort((a, b) => (a.lm.line ?? 0) - (b.lm.line ?? 0))) {
      chain.push(toWorld(e.node, e.node.userData.attach));
    }
    if (chain.length >= 2) this.scene.add(buildPowerLines(this.ctx, chain));
  }

  /* ======================================================================
     THE SEVEN HOSTS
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

      for (const c of host.colliders) {
        if (c.r !== undefined) {
          const [x, z] = at(c.lx, c.lz);
          this.siteColliders.push({ x, z, radius: c.r });
          continue;
        }
        // Axis-aligned host facing N/S/E/W: emit exact AABB collider!
        const [p0x, p0z] = at(c.lx - c.hw, c.lz - c.hd);
        const [p1x, p1z] = at(c.lx + c.hw, c.lz + c.hd);
        this.siteColliders.push({
          minX: Math.min(p0x, p1x), maxX: Math.max(p0x, p1x),
          minZ: Math.min(p0z, p1z), maxZ: Math.max(p0z, p1z)
        });
      }
    }
  }

  registerBenchAnchor(site, group, bench, local) {
    const cos = Math.cos(group.rotation.y);
    const sin = Math.sin(group.rotation.y);
    const [lx, ly, lz] = local;
    this.benchAnchors.set(site.questId, {
      siteId: site.id,
      position: [
        group.position.x + lx * cos + lz * sin,
        group.position.y + (ly || 0),
        group.position.z - lx * sin + lz * cos
      ],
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

  /** Door-by-door guide route down the switchback and into any gallery (`lib/workings.js`). */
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
    const D = this.data;
    const fume = [];
    const L = D.lake;
    for (const [fx, fz] of [[0, 0], [0.45, 0.2], [-0.45, -0.1], [0.2, -0.5], [-0.25, 0.45]]) {
      const x = L.x + fx * L.rx, z = L.z + fz * L.rz;
      fume.push({ x, y: D.floor.level + 0.5, z, size: 7, rise: 75, life: 34, rate: 0.9, tint: 0.6, alpha: 0.2, lean: 0.8 });
    }
    const C = D.cone;
    fume.push({ x: C.x, y: this.plan.height(C.x, C.z) + 26, z: C.z, size: 24, rise: 360, life: 70, rate: 1.4, tint: 0.2, alpha: 0.3, lean: 1.1 });
    this.effects = createEmberEffects({
      heightAt: (x, z) => this.getTerrainHeight(x, z),
      t4: this.t4,
      vents: [...this.vents, ...this.hostVents, ...this.works.vents, ...fume],
      geyser: this.geyserVent,
      spring: null,
      renderer: this.renderer
    });
    this.scene.add(this.effects.group);
  }

  initLampPool() {
    this.lampPool = new LampPool(this.scene, 3, { renderer: this.renderer });
    this.scene.updateMatrixWorld(true);
    for (const mark of this.lamps) {
      const position = mark.getWorldPosition(new THREE.Vector3()), l = mark.userData.lamp;
      // Tungsten under an enamel shade; indoors, where there is little else, a lamp big enough for the room.
      const indoors = this.plan.volumeAt(position.x, position.z)?.kind === 'room';
      this.lampPool.add({ ...l, color: 0xffc48a, intensity: l.intensity * (indoors ? 1.7 : 1.2), distance: l.distance * (indoors ? 1.5 : 1), position });
    }
  }

  initCover() {
    this.cover = makeCover({ sun: EMBER_SUN, ...this.plan.coverSpec() });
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
    this.staticMerge = this.renderer ? consolidateStatic(this.scene, { cell: this.lite ? 200 : 110 }) : null;
    const owned = new Set(this.disposables);
    this.scene.traverse(o => {
      const g = o.userData.ownGeometry;
      if (g && !owned.has(g)) { owned.add(g); this.own(g); }
    });
  }

  collectMovers() {
    this.scene.traverse(o => { if (o.userData.mover) this.movers.push(o); });
  }

  buildColliders() {
    // 1. Every wall, retaining edge and lake-facing railing from `caldera-plan.js` (`lib/workings.js`).
    for (const c of this.plan.wallColliders()) this.colliders.push(c);

    // 2. Landmark colliders.
    for (const { lm, node } of this.landmarkNodes) {
      const rot = node.rotation.y;
      for (const c of node.userData.colliders || []) {
        if (c.minX !== undefined) {
          this.colliders.push({
            minX: lm.pos[0] + c.minX, maxX: lm.pos[0] + c.maxX,
            minZ: lm.pos[2] + c.minZ, maxZ: lm.pos[2] + c.maxZ
          });
          continue;
        }
        const [dx, dz] = yawPoint(c.x, c.z, rot);
        this.colliders.push({ x: lm.pos[0] + dx, z: lm.pos[2] + dz, radius: c.r });
      }
    }

    // 3. Host machinery & bench colliders, plus pipe supports.
    for (const c of this.siteColliders) this.colliders.push(c);
    for (const c of this.clutterColliders || []) this.colliders.push(c);
    for (const c of this.pipeColliders) this.colliders.push(c);
    for (const c of this.works.colliders) this.colliders.push(c);
  }

  /* ======================================================================
     FRAME
     ====================================================================== */

  /** The eye opens in a gallery (`world.eye`, stage.js draw), over a second or so; stood elsewhere at once, it is already open. */
  adaptEye(delta, p) {
    const r = this.plan.volumeAt(p.x, p.z);
    const deep = r?.kind === 'room' ? Math.min(1, (p.z - r.rect.minZ + 0.5) / 4) : 0;
    const want = 1 + deep * (this.lampPool?.clustered ? 0.45 : 0.6);
    const jump = !this._eyeAt || this._eyeAt.distanceToSquared(p) > 9;
    (this._eyeAt = this._eyeAt || new THREE.Vector3()).copy(p);
    this.eye = jump ? want : this.eye + (want - this.eye) * (1 - Math.exp(-delta / (want > this.eye ? 0.9 : 0.4)));
  }

  update(delta, cameraPos) {
    this.crew?.update(delta, cameraPos);
    this.elapsed += delta;
    emberAirUniforms.uEmTime.value = this.elapsed;
    if (cameraPos) {
      followCamera(this.sky, cameraPos);
      const moved = followErShadow(this.keyLight, cameraPos, SHADOW_FOLLOW_STEP);
      paceShadow(this.keyLight, moved, { live: this.benchesOpen > 0 && this.benchMoving !== false, every: 30 });
      if (this.renderer?.getDrawingBufferSize) {
        this._buf = this._buf || new THREE.Vector2();
        this.effects?.setViewportHeight(this.renderer.getDrawingBufferSize(this._buf).y);
      }
      this.effects?.update(delta, this.elapsed, cameraPos);
      this.lampPool?.update(cameraPos);
      aimDoorLight(this.plan.rooms, cameraPos);
      this.adaptEye(delta, cameraPos);
    }
    for (const o of this.movers) {
      const m = o.userData.mover;
      if (m.kind === 'yaw') o.rotation.y += m.rate * delta;
      else if (m.kind === 'bubble') {
        const t = (this.elapsed * m.rate + m.phase) % 1;
        const s = t < 0.8 ? t / 0.8 : 0.01;
        o.scale.set(Math.max(0.01, s), Math.max(0.01, s * 0.8), Math.max(0.01, s));
      }
    }
    this.works.update(this.elapsed, delta, cameraPos);
    if (this.M.water.normalMap) this.M.water.normalMap.offset.set(this.elapsed * 0.006, this.elapsed * 0.004);
    this.M.magma.userData.time.value = this.elapsed;
    this.lanternMat.emissiveIntensity = 3 + Math.sin(this.elapsed * 1.3) * 0.15;
  }

  dispose() {
    this._disposed = true;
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
    this.movers = [];
  }
}
