/**
 * bellows.js — Bellows, Learn world 04, as a place you walk (T4).
 *
 * A gas works hung in thin air over a sea of cloud. There is no ground: the player lands on a steel stage
 * and walks railed catwalks and ramps between decks at seven heights, from 8 m under the stage to 12 m over
 * it, round the works' structures: the Compressor's tower on its plinth (the apron in front of it is the
 * boss's ground), a sphere on its skirt, a piston gasholder, a liquefier's cold box, a bladder moored over
 * its gondola and a bladder hauled down onto its cradle. The six benches are inside those structures
 * (`bellows/works-plan.js`).
 *
 * Public contract (identical across all walkable Learn worlds):
 *   scene, data, colliders, terrainMesh, hasFarTerrain, lampPool, cover,
 *   getTerrainHeight(x, z), benchAnchor(questId), setBenchDeployed(questId, on),
 *   setSiteComplete(questId, complete), routeTo(siteId, from, to), update(delta, cameraPos), dispose()
 *
 * WHERE EVERYTHING LIVES
 *   bellows/works-plan.js   the plan: levels, volumes, rooms, structures, the one height field (no THREE)
 *   bellows/parts.js        the sections and fittings everything is put together from: beams, tube, flanges, handrail
 *   bellows/skin.js         the photographed surfaces it is built in; pictures.js fetches them, props.js the scanned clutter
 *   bellows/decks.js        the decks, rails, legs, rooms, passages and structures
 *   bellows/stations.js     the six hosts in their rooms (host-plan.js is their footprints)
 *   bellows/plant.js        the Compressor, the pad's tie-downs
 *   bellows/yards.js        what the works has grown round the walk, a body each: lungs.js (the twin bellows and their beam), yard-west.js
 *                           (gasholder, tank farm, spheres), yard-east.js (columns, cooling cells, control tower, crane, freight ship, derrick),
 *                           air-lines.js (wind engines, the ropeway), outfit.js (deck gear, masts, the structures' fittings, the rooms' wall runs)
 *   bellows/frames.js       what the yards are framed in: lattice, trusses, platforms, stairs, columns, pumps; `stand` and `moving`
 *   bellows/vista.js        what stands in the far country
 *   bellows/atmosphere.js   the sky, the cloud sea, the sun, the environment
 *   bellows/effects.js      torn cloud on the wind, and the plumes
 * laid out by `tools/gen-bellows-layout.mjs`.
 *
 * THE RULES IT KEEPS: nothing occupies the same space as anything else; only lamps are lit, from a pool of
 * three lights; what never moves is baked; every roofed room is under the shared cover mask; every drop is
 * closed by the rails the plan declares.
 */

import * as THREE from 'three';
import bellowsData from './world-data/bellows.json' with { type: 'json' };
import { tierAtLeast } from './tier.js';
import { mergeStatic, consolidateStatic } from './materials/pbr-kit.js';
import { setBehind } from './materials/flush.js';
import {
  createBwSkyDome, createCloudSea, createBwLights, followBwShadow, createBwEnvironment, applyBwAir,
  bwSkyUniforms, followCamera, BWSKY, SUN_DIR
} from './bellows/atmosphere.js';
import { fetchSkins, prepare } from './bellows/pictures.js';
import { wearSkin, wearDeck } from './bellows/skin.js';
import { buildClutter } from './bellows/props.js';
import { makeWorksPlan, PLINTH } from './bellows/works-plan.js';
import { buildWorks, buildWorksLamps, buildDeckPlate } from './bellows/decks.js';
import { buildCompressorTower, buildLandingPad } from './bellows/plant.js';
import { buildVista } from './bellows/vista.js';
import { buildYards } from './bellows/yards.js';
import { HOST_BUILDERS, dialFace } from './bellows/stations.js';
import { registerFieldPoint } from './field-points.js';
import { createBellowsEffects } from './bellows/effects.js';
import { LampPool } from './lamp-pool.js';
import { makeCover } from './lib/cover.js';
import { kit, isLite } from './lib/lite.js';
import { buildShaft } from './lib/shafts.js';
import { paceShadow, holdShadowUntilAsked } from './shadow-pace.js';
import { attachCrew } from './npc/attach.js';

/** What the world must have in hand before it is built: its sky, its cloud, the shapes of its props (`stage.loadWorld`). */
export { prepare };

/** The filament every work lamp in the world burns, and the amber of a bench's one indicator. */
const FILAMENT = 0xffb45e, INDICATOR = 0xd99423;

/** How far off a room's machinery, and a cell of clutter, are still drawn (m). */
const HOST_SEEN = 55, CLUTTER_SEEN = 60;

/** How far the eye opens in a room (times the world's exposure). */
const ROOM_EYE = 1.65;

/** How far (m) the player walks before the sun's shadow box follows them. */
const SHADOW_FOLLOW_STEP = 2;

/** Where the Compressor stands on its plinth. */
const COMPRESSOR_AT = [0, PLINTH.top, -10];

export class BellowsWorld {
  constructor(renderer) {
    this.renderer = renderer;
    this.data = bellowsData;
    this.scene = new THREE.Scene();
    this.scene.name = 'bellows';

    this.colliders = [];
    this.siteMarkers = new Map();    // questId -> { site, group, indicator }
    this.benchAnchors = new Map();   // questId -> the physical frame of that site's working surface
    this.disposables = [];
    this.lamps = [];                 // lampMarks: where the pooled light comes from
    this.vents = [];                 // world-space plume mouths [x, y, z]
    this.movers = [];                // the Compressor's rod and wheel
    this.elapsed = 0;
    this.benchesOpen = 0;
    // The cloud sea runs to the horizon on its own; the voyage must not lay a ring over it.
    this.hasFarTerrain = true;
    this.t4 = tierAtLeast('T4');

    // On a phone, or without WebGPU, the same works in fewer triangles (`lib/lite.js`).
    this.lite = kit.lite = isLite(renderer);
    this.plan = makeWorksPlan();
    this.field = this.plan;

    this.initMaterials();
    this.initLighting();
    this.initSky();
    this.initWorks();
    this.initLandmarks();
    this.initHosts();
    this.initClutter();
    kit.lite = false;
    this.initEffects();
    this.initLampPool();
    this.initCover();
    this.bakeStatics();
    this.buildColliders();
    this.collectMovers();
    this.packsReady = fetchSkins(renderer);
    // The people who work here, walking their rounds (`npc/attach.js`, `src/npc/crews/bellows.js`).
    this.crew = attachCrew(this, 'bellows');
  }

  /** Track a texture/geometry/material so dispose() can actually free it. */
  own(...objs) {
    for (const o of objs) if (o && typeof o.dispose === 'function') this.disposables.push(o);
    return objs[0];
  }

  /** What the builders are handed: materials, `own`, the lamp list, the tier and the plan. */
  get ctx() {
    return { M: this.M, own: (...o) => this.own(...o), lamps: this.lamps, t4: this.t4, field: this.plan, plan: this.plan };
  }

  /* ======================================================================
     MATERIALS
     ====================================================================== */

  /** A stock material in a photographed skin (`skin.js`). Its colour is a tint over the picture. */
  skinned(name, { color = 0xffffff, metalness = 0, roughness = 1, side = THREE.FrontSide, ...skin } = {}) {
    return wearSkin(new THREE.MeshStandardMaterial({ color, metalness, roughness, side }), name, skin);
  }

  /**
   * Every surface in the works. What is laid from the world needs no uvs; the `box: false` ones run on round the body they are on (its own uvs,
   * in metres). A tint is all that tells one plate from another where the picture is the same.
   */
  initMaterials() {
    const S = (name, o) => this.skinned(name, { upright: ['paint', 'dark', 'clad', 'casing', 'concrete'].includes(name), ...o }), std = o => new THREE.MeshStandardMaterial(o), TWO = THREE.DoubleSide;
    const M = {
      // Tread plate, with the works' own dirt, wear and white lines over it.
      deck: wearDeck(S('tread', { metalness: 0.35, mixing: 0.35, drift: 0.1 })),
      hallFloor: S('floor', { metalness: 0.2, color: 0xe4e4e0, mixing: 0.6, drift: 0.2 }),
      floor: S('floor', { metalness: 0.2, mixing: 0.6, drift: 0.2 }),
      grating: S('dark', { color: 0x9aa0a6, metalness: 0.3, scale: 0.5 }),

      // Structural steel: painted light on what is plate, dark on what is a section.
      steel: S('paint', { color: 0xf2f4f5, metalness: 0.08, streaks: 0.14 }),
      darkSteel: S('dark', { metalness: 0.08, drift: 0.16 }),
      roofPlate: S('dark', { color: 0xc9cdd2, metalness: 0.08, drift: 0.2 }),
      rail: S('bare', { color: 0xb4b8ba, metalness: 0.7, mixing: 0.3, rough: [1, 0.12] }),
      bolt: S('bare', { color: 0x8d8b86, metalness: 0.6, mixing: 0, rough: [1, 0.2] }),
      bright: S('bare', { color: 0xdedfe0, metalness: 1, mixing: 0, rough: [0.7, 0] }),
      crane: S('paint', { color: 0xe0a93a, metalness: 0.06 }),
      paintRed: S('paint', { color: 0xb0402c, metalness: 0.06 }),

      // Plate with its seams: walls and bodies.
      cladding: S('clad', { metalness: 0.06, streaks: 0.1 }),
      plates: S('clad', { box: false, metalness: 0.06, streaks: 0.12, mixing: 0.3 }),
      drum: S('rivet', { box: false, metalness: 0.08, streaks: 0.16, mixing: 0.25 }),
      roofUv: S('rivet', { box: false, color: 0xc4c9cc, metalness: 0.08, mixing: 0.3 }),
      casing: S('casing', { metalness: 0.45, streaks: 0.12, mixing: 0 }),
      carSkin: S('clad', { color: 0xf4f5f3, metalness: 0.06, scale: 0.62, streaks: 0.08 }),
      machine: S('paint', { box: false, color: 0xaec2ba, metalness: 0.1, streaks: 0.18, scale: 1.0 }),
      machineFlat: S('paint', { color: 0xaec2ba, metalness: 0.1, streaks: 0.18 }),
      wheel: S('paint', { box: false, color: 0xa5513d, metalness: 0.08, mixing: 0.4 }),
      // The yards' paints: red lead on cast iron, cream on what must throw the sun back, works blue on motors, yellow on what lifts.
      oxide: S('paint', { color: 0x8f4433, metalness: 0.08, streaks: 0.16 }),
      oxideRound: S('paint', { box: false, color: 0x8f4433, metalness: 0.08, streaks: 0.16, mixing: 0.4 }),
      creamRound: S('clad', { box: false, color: 0xfff3d8, metalness: 0.04, streaks: 0.16, mixing: 0.4 }),
      cream: S('clad', { color: 0xfff3d8, metalness: 0.04, streaks: 0.16 }),
      concreteRound: S('concrete', { box: false, drift: 0.16, streaks: 0.2, mixing: 0.4 }),
      derrick: S('dark', { box: false, color: 0xc7887a, metalness: 0.08, mixing: 0.4 }),
      darkRound: S('dark', { box: false, metalness: 0.08, drift: 0.16, mixing: 0.4 }),
      navy: S('paint', { box: false, color: 0x4a6684, metalness: 0.08, mixing: 0.4 }),
      navyFlat: S('paint', { color: 0x4a6684, metalness: 0.08 }),
      crane2: S('paint', { box: false, color: 0xe0a93a, metalness: 0.06, mixing: 0.4 }),
      paintRound: S('paint', { box: false, color: 0xb0402c, metalness: 0.06, mixing: 0.4 }),
      bell: S('rivet', { box: false, color: 0x9fb0a4, metalness: 0.08, streaks: 0.2, mixing: 0.25 }),
      leather: S('canvas', { box: false, color: 0x7a4c34, rough: [0.85, 0], mixing: 0.4, drift: 0.3, bump: 0.7 }),
      concrete: S('concrete', { drift: 0.16, streaks: 0.16, mixing: 0.4 }),

      // Pipe: lagged in aluminium jacket, painted, copper, brass.
      lag: S('lag', { box: false, metalness: 0.72, mixing: 0 }),
      lagUv: S('lag', { box: false, metalness: 0.72, mixing: 0, streaks: 0.14 }),
      insul: S('lag', { metalness: 0.7, mixing: 0.4 }),
      pipePaint: S('paint', { box: false, color: 0xcdd6d8, metalness: 0.08, mixing: 0.5 }),
      brass: S('bare', { color: 0xc79a52, metalness: 0.95, mixing: 0.4 }),
      copper: S('bare', { color: 0xb8714a, metalness: 0.95, mixing: 0.4, rough: [1, 0.08] }),
      cable: std({ color: 0x5a5d60, roughness: 0.55, metalness: 0.7 }),

      // Cloth.
      skin: S('bag', { box: false, metalness: 0.32, color: 0xf4f4f2, mixing: 0.25, streaks: 0.1 }),
      strap: S('canvas', { box: false, color: 0xc9c2ae, side: TWO, mixing: 0 }),
      canvas: S('canvas', { box: false, color: 0xd8d0be }),
      curtain: S('canvas', { box: false, color: 0xe2d9c6, side: TWO, mixing: 0.4, drift: 0.2 }),
      rubber: S('rubber'),
      rime: S('frost', { roughness: 0.9 }),
      props: S('props', { box: false, mixing: 0, metalness: 0.12, drift: 0.1 }),

      // The bench: the plate a student works on, and the one clean thing on a weathered plant, the cased instrument.
      benchTop: S('bare', { color: 0x9a9ea2, metalness: 0.45, mixing: 0.5, drift: 0.08, rough: [1, 0.16] }),
      case: std({ color: 0xe4e5e2, roughness: 0.42, metalness: 0.04 }),
      caseDark: std({ color: 0x23272c, roughness: 0.5, metalness: 0.35 }),
      enamel: std({ color: 0x24443c, roughness: 0.32, metalness: 0.05 }),
      glassShade: std({ color: 0xe9e6dc, roughness: 0.45, metalness: 0 }),

      // Hazed panes and dark glass. Transparent materials are decals to the overlap check and are left out of a bake.
      glass: std({ color: 0xc9d6d6, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 1.6 }),
      glassDark: std({ color: 0x07090b, roughness: 0.07, metalness: 0, envMapIntensity: 1.4 }),
      dial: std({ color: 0xffffff, map: this.own(dialFace()), roughness: 0.5, metalness: 0 }),
      paint2: std({ color: 0x14171a, roughness: 0.6, metalness: 0 }),

      // The one warm thing: a filament behind glass.
      lantern: std({ color: 0x6a5a48, emissive: FILAMENT, emissiveIntensity: 5, roughness: 0.4 })
    };
    // What stands in the cloud goes down into it and is lost.
    setBehind(M.darkSteel); setBehind(M.floor); setBehind(M.casing, 2); // rime and the lift cars over steel and floors; rails over the cladding
    for (const [k, m] of Object.entries(M)) { m.name = `bw-${k}`; this.own(m); applyBwAir(m, { sink: ['darkSteel', 'lag', 'steel', 'concrete', 'concreteRound', 'derrick', 'pipePaint', 'copper'].includes(k) }); }
    // The legs hang in the open under the decks: a mesh of their own, which casts no shadow (nothing below them takes one).
    M.leg = M.darkSteel;
    this.M = M;
    this.lanternMat = M.lantern;
  }

  /* ======================================================================
     LIGHT AND SKY
     ====================================================================== */

  initLighting() {
    const { key, hemi } = createBwLights({ shadows: this.t4 });
    this.keyLight = key;
    this.scene.add(key, key.target, hemi);
    holdShadowUntilAsked(this.scene, key);

    const amb = this.data.ambience;
    this.scene.fog = new THREE.Fog(amb.fogColor, amb.fogNear, amb.fogFar);
    this.scene.background = BWSKY.horizon.clone();
  }

  initSky() {
    this.sky = createBwSkyDome(900);
    this.scene.add(this.sky);
    // The cloud: the world's ground to the horizon, and the thing the voyage reads as terrain.
    this.sea = createCloudSea();
    this.terrainMesh = this.sea.far;
    for (const m of [this.sea.far, this.sea.near, this.sea.heads]) { this.own(m.geometry, m.material); this.scene.add(m); }
    const env = createBwEnvironment(this.renderer, this.sea);
    if (env) {
      this.envTarget = env;
      this.scene.environment = env.texture;
      this.scene.environmentIntensity = 1;
    }
  }

  /* ======================================================================
     THE WORKS: DECKS, RAILS, LEGS, ROOMS AND STRUCTURES, AND THE SEA UNDER THEM
     ====================================================================== */

  /** The walking surface: a deck's floor where the plan declares one, and the cloud sea (a drop no one can reach) elsewhere. */
  getTerrainHeight(x, z) {
    return this.plan.height(x, z);
  }

  initWorks() {
    this.deckMesh = new THREE.Mesh(this.own(buildDeckPlate(this.plan)), this.M.deck);
    this.deckMesh.name = 'bellows-deck';
    this.deckMesh.frustumCulled = false;
    this.deckMesh.userData.phys = 'ground';
    this.deckMesh.userData.noWeather = true;
    this.deckMesh.receiveShadow = this.t4;
    this.scene.add(this.deckMesh);

    const works = buildWorks(this.ctx, this.plan);
    this.works = works.group;
    this.scene.add(this.works);
    this.scene.add(buildWorksLamps(this.ctx, works.lamps));

    this.vista = buildVista(this.ctx);
    this.scene.add(this.vista);

    // What the works has grown round itself: the yards out over the cloud, and what moves in them (`yards.js`).
    this.yards = buildYards(this.ctx);
    this.yardColliders = [];
    for (const g of this.yards) { this.scene.add(g); this.vents.push(...(g.userData.vents || [])); this.yardColliders.push(...(g.userData.colliders || [])); }
  }

  /* ======================================================================
     LANDMARKS: the pad, and the Compressor on its plinth
     ====================================================================== */

  initLandmarks() {
    const ctx = this.ctx;
    for (const lm of this.data.landmarks) {
      if (lm.asset !== 'landing-pad') continue;
      const node = buildLandingPad(ctx);
      node.position.set(lm.pos[0], this.getTerrainHeight(lm.pos[0], lm.pos[2]), lm.pos[2]);
      node.name = `landing-pad@${lm.pos[0]},${lm.pos[2]}`;
      node.userData.phys = 'ground';
      this.scene.add(node);
    }
    const tower = buildCompressorTower(ctx);
    tower.position.set(...COMPRESSOR_AT);
    tower.name = 'compressor-tower';
    for (const v of tower.userData.vents || []) this.vents.push([COMPRESSOR_AT[0] + v[0], COMPRESSOR_AT[1] + v[1], COMPRESSOR_AT[2] + v[2]]);
    this.scene.add(tower);
    this.compressor = tower;
  }

  /* ======================================================================
     THE SIX HOSTS
     ====================================================================== */

  /** What people have left standing about the decks (`props.js`). */
  initClutter() {
    const { group, colliders } = buildClutter(this);
    this.scene.add(group);
    this.clutter = group;
    this.clutterColliders = colliders;
  }

  /** Which way a site faces: toward the floor a player walks in from (derived from `approachPos`). */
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
        this.hostVents.push([x, g.position.y + v.ly, z]);
      }

      // The places the player is sent to for this bench (a field stage): real pieces of the host, in the world's frame.
      for (const fp of host.fieldPoints || []) {
        const [px, pz] = at(fp.lx, fp.lz);
        const [sx, sz] = at(fp.stand.lx, fp.stand.lz);
        registerFieldPoint(this, {
          id: fp.id, siteId: site.id, label: fp.label, host: site.id,
          pos: [px, g.position.y + fp.ly, pz], half: fp.half, rotY: g.rotation.y,
          stand: [sx, g.position.y, sz]
        });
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

  /** Case the bench instrument up, or open it. One object, two states. */
  setBenchDeployed(questId, deployed) {
    const anchor = this.benchAnchors.get(questId);
    if (anchor?.dormant) anchor.dormant.visible = !deployed;
    if (anchor) {
      if (deployed && !anchor.open) this.benchesOpen++;
      if (!deployed && anchor.open) this.benchesOpen--;
      anchor.open = deployed;
    }
    if (this.effects?.group) this.effects.group.visible = this.benchesOpen === 0;
  }

  benchAnchor(questId) {
    return this.benchAnchors.get(questId) || null;
  }

  /** Light a site's indicator when its quest is complete. The world reads state, it never keeps it. */
  setSiteComplete(questId, complete) {
    const marker = this.siteMarkers.get(questId);
    if (!marker || !marker.indicator) return;
    marker.indicator.material.emissiveIntensity = complete ? 1.7 : 0;
    marker.indicator.material.color.setHex(complete ? INDICATOR : 0x4a4038);
  }

  /** The way on foot to a bench: deck by deck, along the catwalks and ramps, door by door (`lib/workings.js`). */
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
    const vents = [...this.vents, ...this.hostVents, ...(this.data.vents || []).map(v => [v.x, v.y, v.z])];
    this.effects = createBellowsEffects({
      t4: this.t4,
      vents,
      renderer: this.renderer
    });
    this.scene.add(this.effects.group);
  }

  initLampPool() {
    this.lampPool = new LampPool(this.scene, 3, { renderer: this.renderer });
    this.scene.updateMatrixWorld(true);
    for (const mark of this.lamps) {
      this.lampPool.add({ ...mark.userData.lamp, position: mark.getWorldPosition(new THREE.Vector3()) });
    }
  }

  initCover() {
    const { boxes, openings } = this.plan.coverSpec(SUN_DIR);
    this.cover = makeCover({ sun: SUN_DIR, boxes, openings, soft: 0.06 });
    this.cover.applyTo(this.scene);
    // The sun in a room's dust, a box of air a room.
    this.roomAir = [...new Set(openings.map(o => o.reach))].map(reach => {
      const mesh = buildShaft(openings.filter(o => o.reach === reach), SUN_DIR, this.keyLight.color, 0.016);
      this.own(mesh.geometry, mesh.material);
      this.scene.add(mesh);
      return mesh;
    });
  }

  /**
   * WHAT IS TOO FAR OFF TO SEE. A room's machinery is behind its own walls from anywhere but its door, and a drum across the works is a few
   * pixels: a host is drawn within `HOST_SEEN` metres of its bench, a cell of clutter within `CLUTTER_SEEN` of its middle.
   */
  cullFar(p) {
    for (const m of this.fine) m.visible = m.userData.seenFrom.distanceTo(p) < m.userData.seen;
    for (const { site, group } of this.siteMarkers.values()) group.visible = Math.hypot(p.x - site.pos[0], p.z - site.pos[2]) < HOST_SEEN;
    for (const m of this.clutter.children) { const c = m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere); m.visible = c.center.distanceTo(p) - c.radius < CLUTTER_SEEN; }
  }

  /**
   * THE EYE. A plated room is a tenth as bright as the deck outside it, and an eye (or a camera) opens to it: `eye` multiplies the world's
   * exposure while the player is under a roof (stage.js `draw`), coming up over a second and closing faster going out.
   */
  adaptEye(delta, p) {
    const cv = this.cover.at(p.x, p.y, p.z), wide = this.lampPool?.clustered ? 1 : 1.3;
    const want = 1 + (ROOM_EYE * wide - 1) * Math.min(1, cv.sky / 0.6), jump = !this._eyeAt || this._eyeAt.distanceToSquared(p) > 9;
    (this._eyeAt = this._eyeAt || new THREE.Vector3()).copy(p);
    this.eye = jump ? want : this.eye + (want - this.eye) * (1 - Math.exp(-delta / (want > this.eye ? 0.8 : 0.4)));
  }

  /** WHAT NEVER MOVES IS BAKED. The cased instruments, the indicators and the Compressor's moving parts stay their own meshes. */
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
    this.staticMerge = this.renderer ? consolidateStatic(this.scene, { cell: 80 }) : null;
    const owned = new Set(this.disposables);
    this.scene.traverse(o => {
      const g = o.userData.ownGeometry;
      if (g && !owned.has(g)) { owned.add(g); this.own(g); }
    });
  }

  collectMovers() {
    this.scene.traverse(o => { if (o.userData.mover) this.movers.push(o); });
    // Bolts and small fittings, a cell at a time: drawn only from near by (`frames.js` `stand`).
    this.fine = [];
    this.scene.traverse(o => {
      if (!o.userData.fineSeen) return;
      for (const m of o.children) { m.geometry.computeBoundingSphere(); const b = m.geometry.boundingSphere; m.userData.seenFrom = b.center.clone(); m.userData.seen = o.userData.fineSeen + b.radius; this.fine.push(m); }
    });
  }

  /* ======================================================================
     COLLISION: the walls and rails the plan declares, the drum's ring, the hosts
     ====================================================================== */

  buildColliders() {
    for (const c of this.plan.wallColliders()) this.colliders.push(c);
    for (const c of this.plan.extraColliders()) this.colliders.push(c);
    for (const c of this.siteColliders) this.colliders.push(c);
    for (const c of this.clutterColliders) this.colliders.push(c);
    for (const c of this.yardColliders) this.colliders.push(c);
  }

  /* ======================================================================
     FRAME
     ====================================================================== */

  update(delta, cameraPos) {
    this.crew?.update(delta, cameraPos);
    this.elapsed += delta;
    bwSkyUniforms.uBwTime.value = this.elapsed;
    if (cameraPos) {
      followCamera(this.sky, cameraPos);
      const moved = followBwShadow(this.keyLight, cameraPos, SHADOW_FOLLOW_STEP);
      // The Compressor moves, so its shadow is re-drawn a little more often than a still world's.
      paceShadow(this.keyLight, moved, { live: this.benchesOpen > 0 && this.benchMoving !== false, every: 6 });
      this.adaptEye(delta, cameraPos);
      this.cullFar(cameraPos);
      // Through a doorway across the works the dust in a room is nothing.
      for (const m of this.roomAir) {
        const b = m.geometry.parameters, d = (v, c, h) => Math.max(0, Math.abs(v - c) - h / 2);
        m.visible = d(cameraPos.x, m.position.x, b.width) + d(cameraPos.z, m.position.z, b.depth) < 8;
      }
      this.effects?.update(delta, this.elapsed, cameraPos);
      this.lampPool?.update(cameraPos);
    }
    for (const o of this.movers) {
      const m = o.userData.mover;
      if (m.kind === 'stroke') o.position.y = m.base + Math.sin(this.elapsed * m.rate) * m.amp;
      else if (m.kind === 'spin') o.rotation.z += m.rate * delta;
      else if (m.kind === 'run') m.run(this.elapsed, delta);
    }
    // Work lamps are old, not alarming: a slow filament drift.
    this.lanternMat.emissiveIntensity = 5 + Math.sin(this.elapsed * 1.3) * 0.25;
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
