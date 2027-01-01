/**
 * quicklight.js — Quicklight, Learn world 11 (kinetics), as a place you walk (T4).
 *
 * Quicklight is A REFINERY PACKED ONTO A BLACK LAVA FIELD UNDER A STANDING STORM. Two flows lie one on the other; the upper
 * one's front crosses the site from west to east. On the LOWER FLOW: the laydown yard where the Avalon sets down, a grid of
 * alleys under pipe racks, the analyser bunker sunk under a heap of earth, the control block, and the tank bund sunk four
 * metres with the pump cellar in its wall. ONE RAMP goes up through the flow's front in a cutting to the REACTOR PLOT: the
 * cracking reactor on its skirt, the reactor train on its table, the catalyst bunker under its heap, and the fenced flare yard
 * where the Flare is fought. The benches are in the refinery's nine rooms. `docs/plans/quicklight-world.md` section 7 is the spec.
 *
 * It is built behind the SAME contract as every walkable Learn world, so the stage, the voyage, the walk HUD and the bench
 * dispatcher treat it as just another place:
 *
 *   scene, data, colliders, terrainMesh, hasFarTerrain, lampPool,
 *   getTerrainHeight(x, z), benchAnchor(questId), setBenchDeployed(questId, on),
 *   setSiteComplete(questId, complete), routeTo(siteId, from, to), update(delta, cameraPos), dispose()
 *
 * WHERE EVERYTHING LIVES
 *   quicklight/refinery-plan.js  the alleys, the ramps, the rooms, the land, the cover, the way: pure data
 *   quicklight/terrain.js        the lava and the hardstanding, the paving, the kerbs and walls, every room's shell and the
 *                                structures over them (the cracking reactor, the reactor train, the control block)
 *   quicklight/stations.js       the nine hosts (host-plan.js says which room each furnishes)
 *   quicklight/plant.js          the pipe racks and their lamps, the plots packed between the alleys, the rod pylons, the flare, the far country
 *   quicklight/units.js          the nine kinds of process unit the packer stands on those plots; quicklight/parts.js what they are made of
 *   quicklight/works.js          the named structures: reactor, fractionator, reactor train, cooling tower, power house, spheres, tanks, siding, crane...
 *   quicklight/props.js          the scanned things that stand about, the landing pad, the yard lamps, what is fixed to the rooms' walls
 *   quicklight/pictures.js, skin.js, wardrobe.js, ground.js    the photographs, how they are worn, every material, the lava and the wet paving
 *   quicklight/effects.js        steam, smoke, drizzle and the flares' flames
 *   quicklight/economy.js        how it is all drawn cheaply: joined coats, squares near and far
 *   quicklight/atmosphere.js     the storm sky, the sun, the environment, the lightning
 * laid out by `tools/gen-quicklight-layout.mjs`. (The first build, two columns of rigs either side of a spine road on a flat
 * plate, is in `archive/2026-11-17/site-quicklight/`.)
 *
 * THE RULES IT KEEPS: nothing occupies the same space as anything else; a site faces the door the player walks in by; there is
 * one floor (the racks, the reactor and the table are bodies, never walked); ONLY LAMPS ARE LIT (a lamp is a `lampMark` in the
 * lamp pool), and the lightning is the one declared weather source; what never moves is baked. INSIDE A ROOM THE SUN IS TAKEN
 * AWAY: the cover mask (`lib/cover.js`) covers every room and passage, on a phone too.
 */

import * as THREE from 'three';
import quicklightData from './world-data/quicklight.json' with { type: 'json' };
import { tierAtLeast } from './tier.js';
import { platedMetal, buildMaterial, enableAO, texSize, mergeStatic, consolidateStatic } from './materials/pbr-kit.js';
import { setBehind } from './materials/flush.js';
import { fetchSkins } from './quicklight/pictures.js';
import { quicklightMaterials, makeCoats, movingCopy } from './quicklight/wardrobe.js';
import { economise, showSquares, plainSquares } from './quicklight/economy.js';
import { setShelter, roomU } from './quicklight/skin.js';
import { lavaMaterial, yardMaterial, pavingMaterial } from './quicklight/ground.js';
import { LevelMirror, wayInView } from './gpu/mirror.js';
import { doorOf, facedDoor, seenThrough } from './lib/doorway.js';
import {
  createQlSkyDome, createQlLights, followQlShadow, createQlEnvironment, qlSkyUniforms, followCamera, QLSKY, QUICKLIGHT_SUN,
  buildLightning, applyQlAir
} from './quicklight/atmosphere.js';
import { makeRefineryPlan, doorSpan, GRADE, PLOT, STACK, OPEN_KINDS } from './quicklight/refinery-plan.js';
import { makeQuicklightField, buildGroundGeometry, buildPaving, buildRefinery, mergeList } from './quicklight/terrain.js';
import * as PLANT from './quicklight/plant.js';
import { HOST_BUILDERS } from './quicklight/stations.js';
import { labMaterials } from './labware.js';
import { olympiadMaterials } from './olympiad-rooms.js';
import { buildProps, buildPad, buildPost } from './quicklight/props.js';
import { createQuicklightEffects } from './quicklight/effects.js';
import { FILAMENT } from './kettle/kit.js';
import { makeCover } from './lib/cover.js';
import { yawPoint } from './ember/kit.js';
import { LampPool } from './lamp-pool.js';
import { openMesh } from './lib/open-mesh.js';
import { kit, isLite } from './lib/lite.js';
import { paceShadow, holdShadowUntilAsked } from './shadow-pace.js';
import { attachCrew } from './npc/attach.js';
import { comesAt, standAt, standWhole } from './ring.js';

export { prepare } from './quicklight/pictures.js';

/** Landmarks that are round, or turn themselves: their group is never turned. */
const SELF_TURNED = new Set(['lamp-post', 'landing-pad']);

/** How far (m) the player walks before the sun's shadow box follows them. */
const SHADOW_FOLLOW_STEP = 2;

/** The refinery is merged by material over squares this size, so frustum culling still has pieces to cull. */
const SQUARE = 40;

export class QuicklightWorld {
  constructor(renderer = null) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.scene.name = 'quicklight';
    this.data = quicklightData;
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
    // The lava field runs to the horizon on its own; the voyage must not lay a ring over it.
    this.hasFarTerrain = true;
    this.t4 = tierAtLeast('T4');
    // A phone, or a browser without WebGPU, gets the same refinery made lighter (`lib/lite.js`).
    this.lite = kit.lite = isLite(renderer);
    // BUILT SHAPES (the realism pass, `docs/plans/realism-quicklight.md`): the kit's boxes chamfered and its cylinders
    // bevelled, uvs in metres (`kettle/kit.js`). The process units far from the walk use the plain metric kit (`plant.js`).
    this.builtKit = true;

    // THE REFINERY, AS A PLAN. The height field, the walk, the colliders, the light mask and the guide all stand on it.
    this.plan = makeRefineryPlan();
    const pad = this.data.landmarks.find(l => l.asset === 'landing-pad');
    this.field = makeQuicklightField(this.plan, pad ? [pad.pos[0], pad.pos[2]] : null);

    this.initMaterials();
    this.initLighting();
    this.sky = createQlSkyDome(900);
    this.scene.add(this.sky);
    this.initTerrain();
    this.initPlant();
    this.initLandmarks();
    this.initHosts();
    this.initProps();
    this.initEffects();
    this.dressMovers();
    this.initLampPool();
    this.bakeStatics();
    // What is shown by distance (ring.js), known now so that its shaders are built with the world's.
    for (const i of this.interiors) for (const g of i.groups) comesAt(g, { at: i.room.seen ?? 48, band: i.room.seen ? 5 : 10 });
    kit.lite = false;
    this.buildColliders();
    this.enableAmbientOcclusion();
    this.initCover();
    // The people who work here, walking their rounds (`npc/attach.js`, `src/npc/crews/quicklight.js`).
    this.crew = attachCrew(this, 'quicklight');
    this.skinsReady = fetchSkins(this.renderer);
  }

  own(...objs) {
    for (const o of objs) if (o && typeof o.dispose === 'function') this.disposables.push(o);
    return objs[0];
  }

  /** What the builders are handed: materials, `own`, the lamp list, the tier, the field and the plan. */
  get ctx() {
    return { M: this.M, own: (...o) => this.own(...o), lamps: this.lamps, t4: this.t4, field: this.field, plan: this.plan, builtKit: this.builtKit, keepParts: true };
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
    const M = quicklightMaterials();
    setBehind(M.concreteG); // facings and copings are flush with it
    const std = o => new THREE.MeshStandardMaterial(o);
    // THE BENCH keeps its look: its parts are stock boxes (`bench-bay.js`, one tile a face), and no photograph lies under a student's work.
    const metal = (paint, base, rust, seed, weather, panels) => {
      const m = buildMaterial(platedMetal({ paint, metal: base, rust, panels, seed, weather, size: texSize(256) }), { repeat: 2, roughness: 1.0 });
      m.normalScale.set(1.2, 1.2);
      m.aoMapIntensity = 0.85;
      return m;
    };
    M.benchTop = metal('#7c8c94', '#657680', '#485a64', 109, 0.35, 3);
    M.benchDark = metal('#30353b', '#40464d', '#4a3d33', 103, 0.5, 4);
    // Chain-link and grating: strands kept, holes cut (alpha test, so it still writes depth).
    const link = this.own(openMesh(texSize(512), 'diamond'));
    link.repeat.set(2.4, 2.4);
    link.anisotropy = 8;
    M.fence = std({ color: 0x9aa0a3, map: link, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.6 });
    const grate = this.own(openMesh(texSize(128), 'bars'));
    M.grating = std({ color: 0x7d8387, map: grate, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.6 });
    M.benchTray = std({ color: 0x6c7176, map: grate, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7, metalness: 0.6 });
    // The one warm thing: an amber filament behind glass.
    M.lantern = std({ color: 0x5c4a34, emissive: FILAMENT, emissiveIntensity: 2.6, roughness: 0.6 });

    // THE GROUND (`quicklight/ground.js`). Its standing water shows the plant, from under whichever level the player is on.
    this.mirror = this.t4 && this.renderer && !this.lite ? new LevelMirror({ y: 0, scale: 0.5, every: 2, least: 0.02, hide: () => this.unmirrored }) : null;
    M.ground = lavaMaterial({ mirror: this.mirror });
    M.gravel = yardMaterial({ mirror: this.mirror });
    M.paving = pavingMaterial({ mirror: this.mirror });

    this.coats = makeCoats(M);
    for (const m of Object.values(M)) {
      this.own(m);
      for (const t of m.userData?.surfaceMaps || []) this.own(t);
    }
    // The ozone house's glass, china and salts.
    this.lab = labMaterials(); this.labMore = olympiadMaterials(); for (const m of [...Object.values(this.lab), ...Object.values(this.labMore)]) this.own(m);
    this.M = M;
    this.lanternMat = M.lantern;
    setShelter(this.plan.coverSpec().boxes.map(b => ({ min: b.min, max: b.max })));
  }

  /** What moves wears its skin by its own uvs: one laid from the world would swim over it. */
  dressMovers() {
    const copies = new Map(), keyOf = new Map(Object.entries(this.M).map(([k, m]) => [m, k]));
    this.scene.traverse(o => {
      if (!o.userData.moves) return;
      o.traverse(c => {
        if (!c.isMesh || Array.isArray(c.material)) return;
        if (!copies.has(c.material)) copies.set(c.material, this.own(movingCopy(keyOf.get(c.material)) || c.material));
        c.material = copies.get(c.material);
      });
    });
  }

  /** What the puddles' picture leaves out: the ground, the insides of the rooms, the horizon's small things. */
  get unmirrored() {
    if (!this._unmirrored) this._unmirrored = [this.terrainMesh, ...[...this.siteMarkers.values()].map(m => m.group), ...this.scene.children.filter(o => /^(quicklight-yard|props-site|far-small|landing-pad|works-fine|works-mid)/.test(o.name))];
    return this._unmirrored;
  }

  /* ------------------------------------------------------------ light and sky */

  initLighting() {
    const { key, hemi } = createQlLights({ shadows: this.t4 });
    this.keyLight = key;
    this.hemi = hemi;
    this.scene.add(key, key.target, hemi);
    holdShadowUntilAsked(this.scene, key);
    const amb = this.data.ambience;
    // Haze gives depth without burying the far country: it closes further out than the layout's ambience, whose numbers the layout check holds.
    this.scene.fog = new THREE.Fog(amb.fogColor, amb.fogNear * 0.5, amb.fogFar * 1.6);
    this.scene.background = QLSKY.horizon.clone();
    const env = createQlEnvironment(this.renderer);
    if (env) {
      this.envTarget = env;
      this.scene.environment = env.texture;
      this.scene.environmentIntensity = 1.45;
    }
  }

  /* ------------------------------------------------------------ the ground */

  getTerrainHeight(x, z) {
    return this.field.height(x, z);
  }

  /** The ground mesh, the paving, and every built body. The ground, the paving and the built bodies are GROUND. */
  initTerrain() {
    const ground = buildGroundGeometry(this.field, this.plan);
    this.terrainMesh = new THREE.Mesh(this.own(ground.lava), this.M.ground);
    this.terrainMesh.name = 'quicklight-ground';
    this.terrainMesh.frustumCulled = false;
    this.terrainMesh.userData.phys = 'ground';
    this.terrainMesh.userData.noWeather = true;
    this.terrainMesh.receiveShadow = this.t4;
    this.scene.add(this.terrainMesh);
    // Inside the plant's fence the ground is the yard's crushed basalt, not the flow's own rock (the realism pass).
    const yard = new THREE.Mesh(this.own(ground.yard), this.M.gravel);
    yard.name = 'quicklight-yard';
    yard.frustumCulled = false;
    yard.userData.phys = 'ground';
    yard.userData.noWeather = true;
    yard.receiveShadow = this.t4;
    this.scene.add(yard);

    // THE REFINERY'S BUILT BODIES, merged by material over 40 m squares.
    const lists = buildRefinery(this.plan);
    // What only one or two rooms are built of is a few boxes: one mesh each, whichever squares it crosses. So is the little concrete east of the first flow's end.
    const ONE_PLACE = new Set(['brick', 'shed', 'corrugated', 'block', 'skirt', 'floor']);
    const built = new THREE.Group();
    built.name = 'refinery';
    built.userData.phys = 'ground';
    built.userData.noMerge = true;
    for (const [key, list] of Object.entries(lists)) {
      const squares = new Map();
      for (const g of list) {
        g.computeBoundingBox();
        const c = g.boundingBox.getCenter(new THREE.Vector3());
        const sk = ONE_PLACE.has(key) ? 'all' : key === 'concrete' && c.x > 0 ? 'east' : `${Math.floor(c.x / SQUARE)},${Math.floor(c.z / SQUARE)}`;
        if (!squares.has(sk)) squares.set(sk, []);
        squares.get(sk).push(g);
      }
      for (const [sk, gs] of squares) {
        const geo = mergeList(gs);
        if (!geo) continue;
        // The cast concrete wears its grimed clone (its geometry carries `ttFoot`).
        const m = new THREE.Mesh(this.own(geo), this.M[`${key}G`] || this.M[key]);
        m.name = `refinery:${key}@${sk}`;
        m.castShadow = this.t4 && !['floor', 'fence', 'grating', 'rail'].includes(key);
        m.receiveShadow = this.t4;
        built.add(m);
      }
    }
    const surfaces = buildPaving(this.plan);
    const paving = new THREE.Mesh(this.own(surfaces.paving), this.M.paving);
    paving.name = 'refinery:paving';
    paving.receiveShadow = this.t4;
    built.add(paving);
    if (surfaces.gravel) {
      const gravel = new THREE.Mesh(this.own(surfaces.gravel), this.M.gravel);
      gravel.name = 'refinery:gravel';
      gravel.receiveShadow = this.t4;
      built.add(gravel);
    }
    this.scene.add(built);
    this.built = built;
    this.scene.userData.beforeDraw = (renderer, camera) => this.drawMirror(renderer, camera);
  }

  /** The racks and their lamps, the units, the bund's tanks, the flare stack, the rod pylons, the far country. */
  initPlant() {
    this.plantColliders = [];
    for (const build of PLANT.PLANT_BUILDERS) {
      for (const node of [build(this)].flat()) {
        if (!node) continue;
        this.scene.add(node);
        for (const m of node.userData.movers || []) this.movers.push(m);
        for (const c of node.userData.colliders || []) this.plantColliders.push(c.minX !== undefined ? { ...c } : { x: c.x, z: c.z, radius: c.r });
      }
    }
    // THE WEATHER: lightning to the rod pylons, now and then. The one source that is not a lamp.
    this.lightning = buildLightning(this, PLANT.ROD_TIPS);
    this.scene.add(this.lightning.group);
    this.movers.push(this.lightning);
  }

  /** What stands about, and what is fixed to the rooms' walls. */
  initProps() {
    const { groups, solids } = buildProps(this);
    for (const g of groups) this.scene.add(g);
    this.plantColliders.push(...solids);
    // A room's things, with how it is entered: drawn only where they can be seen from.
    this.interiors = this.data.sites.map(site => {
      const v = this.plan.volumeAt(site.pos[0], site.pos[2]);
      return { rect: v.rect, id: v.id, room: v.room, groups: [this.siteMarkers.get(site.questId)?.group, ...groups.filter(g => g.name === `props-${site.id}` || g.name === `props-${site.id}-walls`)].filter(Boolean) };
    });
  }

  /** Steam, smoke, the flares' flames. Steam comes out of the lava's front too, past the plant's edge. */
  initEffects() {
    const vents = [...(this.vents || [])];
    for (const x of [-128, -112, -96, 112, 126, 140]) for (let z = -90; z < 90; z += 2) if (this.plan.land(x, z + 2) - this.plan.land(x, z) > 1.2) { vents.push({ x, y: this.plan.land(x, z) + 0.4, z, size: 0.8, rate: 0.35, rise: 9, life: 9, alpha: 0.24, lean: 1.4 }); break; }
    this.effects = createQuicklightEffects({
      heightAt: (x, z) => this.getTerrainHeight(x, z), t4: this.t4, renderer: this.renderer, vents,
      flames: [{ x: STACK.x, y: PLOT + STACK.h + 1.4, z: STACK.z, size: 5.6, rise: 15 }, { x: PLANT.FAR_FLARE[0], y: PLANT.FAR_FLARE[1], z: PLANT.FAR_FLARE[2], size: 7, rise: 20 }]
    });
    this.scene.add(this.effects.group);
  }

  /** The machinery and fittings of a room nobody could see into are not drawn: from inside another, only what its doorway shows. */
  showRooms(p) {
    const far = r => Math.hypot(Math.max(r.minX - p.x, 0, p.x - r.maxX), Math.max(r.minZ - p.z, 0, p.z - r.maxZ));
    for (const i of this.interiors) { const mine = far(i.rect) < 0.5, sees = !mine && this.seesOut(p, i.rect) && this.seesIn(p, i.room); for (const g of i.groups) { if (mine) standWhole(g); else standAt(g, p, sees); } }
  }

  showSquares(p) { showSquares(this, p); }

  /** The laydown yard's pad and the lamp posts on the two yards. */
  initLandmarks() {
    const ctx = this.ctx;
    let posts = 0;
    for (const lm of this.data.landmarks) {
      if (lm.minTier === 'T4' && !tierAtLeast('T4')) continue;
      let node = null;
      if (lm.asset === 'lamp-post') node = buildPost(ctx, posts++);
      else if (lm.asset === 'landing-pad') node = buildPad(ctx, this.field);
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

  /** The way on foot from where the player stands to a site's approach mark, door by door through the grid. */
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
    for (const mark of this.lamps) this.lampPool.add({ ...mark.userData.lamp, position: mark.getWorldPosition(new THREE.Vector3()) });
  }

  /** WHAT NEVER MOVES IS BAKED. The cased instruments, the indicators and the lightning stay their own. */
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
    economise(this);
    this.staticMerge = this.renderer ? consolidateStatic(this.scene, { cell: this.lite ? 90 : 40 }) : null;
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
   * INSIDE A ROOM THE SUN IS TAKEN AWAY. The mask takes the sun and most of the sky out of every room and passage. A deployed
   * instrument arrives later with materials of its own; `update` covers it.
   */
  initCover() {
    this.cover = makeCover({ sun: QUICKLIGHT_SUN, ...this.plan.coverSpec() });
    this.dressLate();
  }

  /** The cover and the refinery's air on every material, the crew's and a bench's too, which come later. */
  dressLate(root = this.scene) {
    this.cover.applyTo(root);
    root.traverse(o => { if (o.isMesh && o !== this.sky) for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m?.isMeshStandardMaterial) applyQlAir(m); });
  }

  /* ------------------------------------------------------------ frame */

  /**
   * THE EYE. A room lit by filament lamps is a tenth as bright as a wet yard under the evening, and an eye opens to it: `eye` multiplies the world's
   * exposure under a roof (stage.js `draw`), coming up over a second and a half and closing faster going out.
   */
  adaptEye(delta, p) {
    const v = this.plan.volumeAt(p.x, p.z), kind = v?.kind;
    this.under = kind === 'room';
    const want = kind === 'room' ? (this.lampPool?.clustered ? 1.7 : 2.0) : kind === 'passage' ? 1.35 : 1;
    const room = kind === 'room' || kind === 'passage' ? 1 : 0;
    const jump = !this._eyeAt || this._eyeAt.distanceToSquared(p) > 9;
    (this._eyeAt = this._eyeAt || new THREE.Vector3()).copy(p);
    this.eye = jump ? want : this.eye + (want - this.eye) * (1 - Math.exp(-delta / (want > this.eye ? 0.9 : 0.4)));
    roomU.value = jump ? room : roomU.value + (room - roomU.value) * (1 - Math.exp(-delta / 0.35));
  }

  /** Can `rect` be seen from `p`: anywhere from out of doors, through the doorway from inside a room. */
  seesOut(p, rect) {
    const v = this.under && this.plan.volumeAt(p.x, p.z); if (v?.kind !== 'room') return true;
    const ways = this._ways ||= new Map(), r = v.room; if (!ways.has(r)) ways.set(r, doorOf(r.rect, r.door, ...doorSpan(r)));
    return seenThrough(p, ways.get(r), rect);
  }

  /** Can anything in room `r` be seen from `p`, out on the walk: only through its doorway, and only from in front of the wall that is in. */
  seesIn(p, r) {
    if (!OPEN_KINDS.includes(this.plan.volumeAt(p.x, p.z)?.kind)) return true;
    const doors = this._doors ||= new Map(); if (!doors.has(r)) doors.set(r, facedDoor(doorOf(r.rect, r.door, ...doorSpan(r)), r.doorT));
    const d = doors.get(r); return (d.x - p.x) * d.nx + (d.z - p.z) * d.nz > 0 && seenThrough(p, d, r.rect);
  }

  /** The wall of a room that its door is in. */
  wayOut(r) {
    const box = { ...r.rect, minY: r.floor, maxY: r.floor + r.top }, side = r.door, was = r.rect[side];
    return Object.assign(box, side.endsWith('X') ? { minX: was, maxX: was } : { minZ: was, maxZ: was });
  }

  /** The mirror lies at the level the player walks on; under a roof there is one to see only through the door. */
  drawMirror(renderer, camera) {
    if (!this.mirror) return;
    const v = this.plan.volumeAt(camera.position.x, camera.position.z);
    if (this.under && !(v?.kind === 'room' && wayInView(camera, [this.wayOut(v.room)]))) return;
    this.mirror.y = this.mirror.level.value = camera.position.y > PLOT + 0.5 ? PLOT : GRADE;
    if (v?.kind === 'ramp') return;
    // A puddle's picture is half the size and ruffled: it is drawn from the plain copies.
    const back = plainSquares(this);
    try { this.mirror.draw(renderer, this.scene, camera); } finally { back(); }
  }

  update(delta, cameraPos) {
    this.crew?.update(delta, cameraPos);
    this.elapsed += delta;
    qlSkyUniforms.uQlTime.value = this.elapsed;
    if (cameraPos) {
      followCamera(this.sky, cameraPos);
      const moved = followQlShadow(this.keyLight, cameraPos, SHADOW_FOLLOW_STEP);
      paceShadow(this.keyLight, moved, { live: this.benchesOpen > 0 && this.benchMoving !== false, every: 30 });
      this.lampPool?.update(cameraPos);
      this.adaptEye(delta, cameraPos);
      this.showRooms(cameraPos);
      showSquares(this, cameraPos);
    }
    if (this.renderer?.getDrawingBufferSize) this.effects?.setViewportHeight(this.renderer.getDrawingBufferSize(this._buf ??= new THREE.Vector2()).y);
    this.effects?.update(delta, this.elapsed, cameraPos);
    if ((this._coverTick = ((this._coverTick ?? 0) + 1) % 10) === 0) this.dressLate();
    for (const m of this.movers) m.update(this.elapsed);
    this.lanternMat.emissiveIntensity = 2.6 + Math.sin(this.elapsed * 1.3) * 0.18;
  }

  dispose() {
    this._disposed = true;
    this.crew?.dispose();
    this.crew = null;
    this.envTarget?.dispose();
    this.effects?.dispose();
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
