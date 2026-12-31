/**
 * crew.js — a world's crew, alive: the simulation (`src/npc/crew-sim.js`) moving the bodies
 * (`figures.js`), [E] TALK targets, the talk card (`ui/npc-card.js`), and the world's side leads (`src/npc/leads/`):
 * the item a lead has the player find, the props it has them look at, choose between or work at (`lead-props.js`),
 * and the field check it opens (`ui/field-check.js`).
 *
 * A world builds one in its constructor (3D On with a renderer only, through `attach.js`) and calls
 * `update(delta, cameraPos)` every frame. The walk grid fills a few milliseconds a frame on the first
 * frames the world is shown; the crew appear at their first posts once it is done. The stage reads `aimTargets()` for [E], `discs` for the walk's colliders (the player cannot
 * walk through a person), and switches the crew on and off as the player arrives and leaves
 * (`setActive`), and hides it while a boss is fought on the world (`setHidden`).
 *
 * WARMING. A body is never shown on the frame its shaders would compile or its textures upload: a desktop body
 * carries fifteen textures (two at 2048²), and six of them arriving at once froze the first second on a world.
 * Each body is compiled with `compileAsync` as it loads, and its textures go up to the GPU a few a frame
 * (`warm`); it is shown once both are done. The stage calls `warm()` on the voyage's destination while the
 * ship is still flying down, so the walk grid and the bodies are ready before the ramp opens.
 *
 * COST. Bodies further than 70 m are not drawn; past 30 m their animation steps at 10 Hz. A body casts a
 * real shadow only within 40 m (and only where the renderer draws shadows at all); otherwise a soft blob
 * under the feet stands in. A handset draws at most the four nearest.
 */
import * as THREE from 'three';
import { session } from '../../session.js';
import { isTouchPrimary } from '../tier.js';
import { aimBox } from '../aim-target.js';
import { bayBoxes } from '../bench-bay.js';
import { WalkGrid, CrewSim, bayRects, CREW_RADIUS } from '../../npc/crew-sim.js';
import { talkFor } from '../../npc/talk.js';
import {
  LEAD_FLAG, isOffered, currentStep, meets, carrying, leadTargets, targetAction, advance, migrateTask, stepsDone
} from '../../npc/lead-state.js';
import { leadLoreId } from '../../npc/leads.js';
import { makeFigure, preloadCrew } from './figures.js';
import { Gait, isWalkClip } from '../../npc/gait.js';
import { warmCompile } from '../gpu/renderer.js';
import { expect } from '../arrivals.js';
import { comesAt, standAt, standWhole, ringAt, makeDial } from '../ring.js';
import { openLineCard, closeLineCard, isLineCardOpen, setCrewCarry } from '../../ui/npc-card.js';

const DRAW_FAR = 70;
const ANIM_NEAR = 30;
/** From here in a body casts a real shadow; the soft disc under it, which stands in for one, is gone by `BLOB_GONE`. */
const SHADOW_NEAR = 40;
const BLOB_GONE = 28;
/** A body comes in this many metres before `DRAW_FAR` (ring.js). */
const DRAW_BAND = 9;
/**
 * A person's skin (two 2048 pictures and what goes with them: up to 60 MB) is on the graphics card only while they are near: it is fetched again from this
 * far off, well before they are drawn, and freed once they are farther than `SKIN_GOES`.
 */
const SKIN_COMES = DRAW_FAR + 40;
const SKIN_GOES = DRAW_FAR + 70;
const SKIN_EVERY = 0.5;
const TALK_REACH = 2.6;
const TALK_LEAVE = 4;
const HANDSET_MAX = 4;
/** Texture pixels sent to the GPU a frame while bodies warm (at least one texture a frame). */
const UPLOAD_PX = 2.2e6;
/** Textures already on the GPU: a model's clones share them. */
let uploaded = new WeakSet();
let warmCamera = null;

let blobTexture = null;
function blob() {
  if (blobTexture) return blobTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(0,0,0,0.5)');
  grad.addColorStop(0.6, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  blobTexture = new THREE.CanvasTexture(c);
  return blobTexture;
}

/** Tallow's item on the ground: a scrap of canvas tarp, one edge burnt black. */
function buildTarpScrap() {
  const geo = new THREE.PlaneGeometry(0.72, 0.5, 18, 12);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const canvas = new THREE.Color(0x8a7c5e), char = new THREE.Color(0x14110e), singe = new THREE.Color(0x4a3a26);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    // Folds and wrinkles, lying on the crust.
    pos.setY(i, 0.012 + 0.018 * Math.sin(x * 11 + z * 4) * Math.cos(z * 13) + 0.02 * Math.max(0, Math.sin(x * 5 - 0.6)));
    // The burnt edge runs along +x, ragged.
    const burn = THREE.MathUtils.smoothstep(x + 0.04 * Math.sin(z * 40), 0.12, 0.34);
    c.copy(canvas).lerp(singe, Math.min(1, burn * 1.6)).lerp(char, Math.max(0, burn * 1.4 - 0.4));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0, side: THREE.DoubleSide });
  return new THREE.Mesh(geo, mat);
}

/** A soft thing lying crumpled: cloth, a glove, a page. Folds come from a few sines; `w`/`d` its size. */
function buildCrumple(w, d, color, { rough = 0.9, folds = 1 } = {}) {
  const geo = new THREE.PlaneGeometry(w, d, 14, 10);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, 0.008 + folds * (0.014 * Math.sin(x * 17 + z * 5) * Math.cos(z * 19) + 0.012 * Math.max(0, Math.sin(x * 9 - 0.4))));
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, side: THREE.DoubleSide }));
}

/**
 * A lead's found item, by `item.kind`: tarp (Tallow's scrap), cloth, glove, paper, glass (a dark shard),
 * metal (a small stamped plate: a tag, a badge, a clamp jaw) or bolt (a short steel cylinder: a bolt, a seal,
 * a filter, a flare casing). Every item lies flat on the ground and casts its own small shadow.
 */
function buildItem(kind) {
  let mesh;
  if (kind === 'cloth') mesh = buildCrumple(0.34, 0.22, 0x2b2c30, { folds: 1.4 });
  else if (kind === 'glove') mesh = buildCrumple(0.26, 0.13, 0x6b5a2e, { rough: 0.7, folds: 0.8 });
  else if (kind === 'paper') mesh = buildCrumple(0.24, 0.3, 0xcfc6ad, { rough: 0.95, folds: 1.2 });
  else if (kind === 'glass') {
    const geo = new THREE.CylinderGeometry(0.11, 0.13, 0.02, 5, 1);
    geo.translate(0, 0.012, 0);
    mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x1b1d28, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.85 }));
  } else if (kind === 'metal') {
    const geo = new THREE.BoxGeometry(0.16, 0.012, 0.09);
    geo.translate(0, 0.008, 0);
    mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x9a8a62, roughness: 0.38, metalness: 0.85 }));
  } else if (kind === 'bolt') {
    const geo = new THREE.CylinderGeometry(0.035, 0.035, 0.18, 10, 1);
    geo.rotateZ(Math.PI / 2);
    geo.translate(0, 0.035, 0);
    mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x5a5b5e, roughness: 0.45, metalness: 0.9 }));
  } else mesh = buildTarpScrap();
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = `npc-item:${kind || 'tarp'}`;
  return mesh;
}

export class Crew {
  /**
   * @param {object} world   the world (colliders, getTerrainHeight, benchAnchor, data, scene, cover?)
   * @param {object} spec    { worldId, crew, posts (with `face`), leads, leadProps, walk (WalkGrid options), renderer }
   */
  constructor(world, { worldId, crew, posts, leads = [], leadProps = null, walk = {}, renderer = null }) {
    this.world = world;
    this.worldId = worldId;
    this.leads = leads;
    this.leadProps = leadProps;
    this.lite = isTouchPrimary();
    this.renderer = renderer;
    this.uploads = [];             // textures waiting to go to the GPU
    this.shadows = Boolean(renderer?.shadowMap?.enabled);
    this.group = new THREE.Group();
    this.group.name = 'crew';
    this.group.userData.noMerge = true;
    world.scene.add(this.group);
    // The walk grid fills a few milliseconds a frame (`update`); the crew step out once it is done.
    this.grid = new WalkGrid(world, bayRects(world, bayBoxes), { ...walk, defer: true });
    this.sim = null;
    this.simArgs = { crew, posts };
    this.edge = makeDial(DRAW_FAR);
    this.bodies = new Map();       // member id -> { fig, meshes, blob, shadowOn, animAcc, gait }
    this.discs = crew.map(() => ({ x: 1e6, z: 1e6, radius: CREW_RADIUS }));
    this.turns = new Map();
    this.talking = null;
    this.active = false;
    this.hidden = false;
    this._blobGeo = new THREE.PlaneGeometry(0.9, 0.9).rotateX(-Math.PI / 2);
    this._blobMat = new THREE.MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false, toneMapped: false });
    this.items = new Map();        // `${lead id}/${item id}` -> { mesh, lead, index }
    for (const lead of this.leads) {
      lead.steps.forEach((step, index) => {
        if (step.do !== 'find') return;
        const mesh = buildItem(step.item.kind);
        const [x, z] = step.item.pos;
        mesh.position.set(x, world.getTerrainHeight(x, z), z);
        mesh.rotation.y = 0.7;
        mesh.visible = false;
        this.group.add(mesh);
        this.items.set(`${lead.id}/${step.item.id}`, { mesh, lead, index });
      });
    }
    this._leadCtx = null;
    this._leadCtxAt = -1;
    this.models = crew.map(c => c.model);
    preloadCrew(this.models, { lite: this.lite });
    // Whoever shows the world waits for its people too, so nobody steps out of thin air.
    expect(this.load(crew));
  }

  async load(crew) {
    for (const def of crew) {
      try {
        const fig = await makeFigure(def.model, { lite: this.lite });
        if (this.disposed) { fig.dispose(); return; }
        const meshes = [];
        fig.root.traverse(o => { if (o.isMesh) meshes.push(o); });
        const shade = new THREE.Mesh(this._blobGeo, this._blobMat.clone());
        shade.position.y = 0.02;
        shade.renderOrder = 1;
        fig.root.add(shade);
        fig.root.visible = false;
        this.group.add(fig.root);
        // On a handset the nearest few are drawn: the edge then lies where the next one stands (`update`).
        comesAt(fig.root, this.lite ? { dial: this.edge } : { at: DRAW_FAR, band: DRAW_BAND });
        this.world.cover?.applyTo?.(fig.root);
        fig.play('idle', 0);
        const body = { fig, meshes, blob: shade, shadowOn: true, animAcc: 0, ready: false, textures: [], dressed: true, compiled: !this.renderer, gait: new Gait('idle') };
        this.queueTextures(body);
        if (this.renderer?.compileAsync && this.world.whole === false && this.world.madeWhole) {
          // The world is still being built, and builds whoever has come as it finishes (stage.js), all together: one after another, each
          // waited for the graphics card by itself.
          this.world.madeWhole.then(() => { body.compiled = true; });
        } else if (this.renderer?.compileAsync) {
          warmCamera ||= new THREE.PerspectiveCamera();
          warmCompile(this.renderer, this.world.scene, warmCamera, fig.root)
            .catch(() => {})
            .then(() => { body.compiled = true; });
        } else {
          body.compiled = true;
        }
        this.bodies.set(def.id, body);
      } catch (err) {
        console.error(`Crew body ${def.model} failed to load:`, err);
      }
    }
  }

  /** Put a body's textures that are not on the GPU yet in the upload queue. */
  queueTextures(body) {
    if (!this.renderer?.initTexture) return;
    const seen = new Set();
    for (const mesh of body.meshes) {
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        for (const key in m) {
          const t = m[key];
          if (!t || !t.isTexture || seen.has(t) || uploaded.has(t)) continue;
          seen.add(t);
          body.textures.push(t);
          if (!this.uploads.includes(t)) this.uploads.push(t);
        }
      }
    }
  }

  /**
   * Work that must be done before anyone is shown, a slice a frame: the walk grid, then texture uploads.
   * Safe to call every frame; `update` calls it, and the stage calls it on the voyage's destination.
   */
  warm() {
    if (this.disposed) return;
    if (!this.sim) {
      if (!this.grid.fill(3)) return;
      this.sim = new CrewSim(this.grid, this.simArgs.crew, this.simArgs.posts, { seed: Math.floor(Math.random() * 1e6) });
    }
    let px = 0;
    while (this.uploads.length && (px === 0 || px < UPLOAD_PX)) {
      const t = this.uploads.shift();
      if (uploaded.has(t)) continue;
      const img = t.image;
      if (!img || !(img.width > 0)) continue;   // not decoded: it uploads when first drawn
      if (img.closed) { this.fetchAgain(t); continue; }
      this.renderer.initTexture(t);
      uploaded.add(t);
      px += img.width * img.height;
    }
    for (const body of this.bodies.values()) {
      if (body.ready || !body.compiled) continue;
      body.ready = body.textures.every(t => uploaded.has(t) || !(t.image?.width > 0));
    }
  }

  /** A skin whose decoded copy was let go: to the queue again when it is back; asked for again if it did not come. */
  fetchAgain(t) {
    const again = () => { if (!this.disposed && !uploaded.has(t) && !this.uploads.includes(t)) this.uploads.push(t); };
    this.renderer.userData.pictures.wake([t.source]).then(() => (t.source.data?.closed ? setTimeout(again, 4000) : again()));
  }

  /**
   * Skins for whoever is near `player`, none for whoever is far. Someone whose skin is on its way is not drawn until it is there (`warm`), and they
   * stand `SKIN_COMES` off then, out of sight. Resolves when what was asked for has come.
   */
  dressNear(player) {
    const pictures = this.renderer?.userData?.pictures;
    if (!pictures?.wake || !this.sim) return Promise.resolve();
    const worn = new Set(), come = [], far = [];
    for (const m of this.sim.members) {
      const body = this.bodies.get(m.id);
      if (!body) continue;
      const near = m.scripted || Math.hypot(m.x - player.x, m.z - player.z) < (body.dressed ? SKIN_GOES : SKIN_COMES);
      if (near) for (const t of body.textures) worn.add(t);
      if (near && !body.dressed) come.push(body);
      if (!near) far.push(body);
      body.dressed = near;
    }
    for (const body of far) {
      // Only a picture that can be had again: its decoded copy has been let go, and where it came from is known.
      const go = body.textures.filter(t => !worn.has(t) && uploaded.has(t) && t.source?.data?.closed);
      if (!go.length) continue;
      body.ready = false;
      for (const t of go) { uploaded.delete(t); t.dispose(); }
    }
    const back = [...new Set(come.flatMap(body => body.textures))].filter(t => !uploaded.has(t));
    for (const t of back) if (!this.uploads.includes(t)) this.uploads.push(t);
    return pictures.wake(back.map(t => t.source));
  }

  /** A lead's flag value. A lead grown from an old side task picks up that task's progress the first time it is read. */
  leadRaw(lead) {
    const raw = session.getFlag(LEAD_FLAG(lead.id));
    if (raw != null) return raw;
    if (lead.fromTask) {
      const moved = migrateTask(lead, session.getFlag(`npc_task_${lead.fromTask}`));
      if (moved != null) {
        session.setFlag(LEAD_FLAG(lead.id), moved);
        return moved;
      }
    }
    return null;
  }

  /** What the leads' `requires` are read against: every cleared bench ('unitNN/qid') and every clue held. Re-read twice a second at most. */
  leadCtx() {
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    if (this._leadCtx && now - this._leadCtxAt < 500) return this._leadCtx;
    const cleared = new Set();
    for (const [k, v] of Object.entries(session.learn || {})) if (k !== 'saga' && v?.completedAt) cleared.add(k);
    const saga = session.getSaga ? session.getSaga() : { clues: [] };
    this._leadCtx = { cleared, clues: new Set(saga.clues || []) };
    this._leadCtxAt = now;
    return this._leadCtx;
  }

  /** Store a lead's new flag value and file what it earned: the old task's note at its third step, the lead's note when done. */
  setLead(lead, next) {
    const before = stepsDone(lead, this.leadRaw(lead));
    session.setFlag(LEAD_FLAG(lead.id), next);
    const after = stepsDone(lead, next);
    if (lead.fromTask && lead.taskNote && before < 3 && after >= 3) session.recordNotebook?.(`crew:${lead.fromTask}`);
    if (next === 'done' && lead.note) session.recordNotebook?.(leadLoreId(lead));
    this._leadCtx = null;
    this.syncCarry();
  }

  /** The player arrived on this world (true) or left it (false). */
  setActive(on) {
    this.active = Boolean(on);
    if (!this.active) {
      if (this.talking) closeLineCard();
      setCrewCarry(null);
    } else {
      this.syncCarry();
    }
  }

  /** Off while a boss is fought here: nobody stands on the arena, nothing to talk to. */
  setHidden(hidden) {
    this.hidden = Boolean(hidden);
    this.group.visible = !this.hidden;
    if (this.hidden && this.talking) closeLineCard();
    if (this.hidden) for (const d of this.discs) { d.x = 1e6; d.z = 1e6; }
  }

  syncCarry() {
    let label = null;
    for (const lead of this.leads) label = carrying(lead, this.leadRaw(lead)) || label;
    setCrewCarry(label);
  }

  update(delta, cameraPos) {
    if (this.hidden || !cameraPos) return;
    this.warm();
    if (!this.sim) return;
    const dt = Math.min(delta, 0.1);
    const player = { x: cameraPos.x, z: cameraPos.z };
    this.sim.update(dt, this.active ? player : null);

    this.skinAcc = (this.skinAcc || 0) + dt;
    if (this.skinAcc > SKIN_EVERY && this.world.whole !== false) { this.skinAcc = 0; this.dressNear(player); }

    // Who is drawn: within reach, and on a handset only the nearest few.
    const order = this.sim.members
      .map((m, i) => ({ m, i, d: Math.hypot(m.x - player.x, m.z - player.z) }))
      .sort((a, b) => a.d - b.d);
    this.edge.at = Math.min(DRAW_FAR, (order[HANDSET_MAX]?.d ?? DRAW_FAR) - 0.6);
    order.forEach(({ m, i, d }) => {
      const disc = this.discs[i];
      disc.x = m.x;
      disc.z = m.z;
      const body = this.bodies.get(m.id);
      if (!body) return;
      const { fig } = body;
      // The clip is chosen every frame, drawn or not, so a body that comes into view is already in step.
      this.pose(body, m, dt);
      body.animAcc = Math.min(1, body.animAcc + dt);
      let show = body.ready;
      // An actor in an opening scene (`scripted`) is there at any distance.
      if (show && m.scripted) standWhole(fig.root);
      else { ringAt(fig.root, m.x, m.z, 1.2); show = standAt(fig.root, player, show); }
      if (!show) return;
      fig.root.position.set(m.x, this.world.getTerrainHeight(m.x, m.z), m.z);
      fig.root.rotation.y = m.yaw;
      const cast = this.shadows && d < SHADOW_NEAR;
      if (cast !== body.shadowOn) {
        for (const mesh of body.meshes) mesh.castShadow = cast;
        body.shadowOn = cast;
      }
      const soft = this.shadows ? Math.min(1, Math.max(0, (d - BLOB_GONE) / (SHADOW_NEAR - BLOB_GONE))) : 1;
      body.blob.visible = soft > 0;
      body.blob.material.opacity = soft;
      const step = d < ANIM_NEAR ? 0 : 0.1;
      if (body.animAcc >= step) {
        fig.tick(body.animAcc);
        body.animAcc = 0;
      }
    });

    // An item lies where it is while its find step is the one open.
    const lctx = this.leadCtx();
    for (const it of this.items.values()) {
      const raw = this.leadRaw(it.lead);
      const cur = currentStep(it.lead, raw);
      it.mesh.visible = Boolean(cur && cur.index === it.index && isOffered(it.lead, raw, lctx) && meets(cur.step.requires, lctx));
    }

    // Walking off ends a talk.
    if (this.talking) {
      const m = this.sim.member(this.talking);
      if (!isLineCardOpen() || (m && Math.hypot(m.x - player.x, m.z - player.z) > TALK_LEAVE)) closeLineCard();
    }
  }

  /** Pick the body's clip (`gait.js`): it only leaves a walk once it has stood still a moment, and fades every change. */
  pose(body, m, dt) {
    const { fig, gait } = body;
    const g = gait.step(m, dt, fig.has);
    if (!fig.play(g.clip, g.fade)) fig.play('idle', g.fade);
    if (isWalkClip(g.clip)) fig.setScale(g.clip, gait.timeScale(fig.speedOf(g.clip)));
  }

  /** [E] targets: each person within talking reach, a lead's item lying in the world, and a lead prop its open step answers at. */
  aimTargets(eye) {
    if (!this.active || this.hidden || !this.sim) return [];
    const out = [];
    for (const m of this.sim.members) {
      const body = this.bodies.get(m.id);
      if (!body?.fig.root.visible) continue;
      if (Math.hypot(m.x - eye.x, m.z - eye.z) > TALK_REACH + 1) continue;
      const y = body.fig.root.position.y;
      out.push({
        kind: 'npc', member: m, reach: TALK_REACH,
        boxes: [aimBox([m.x, y + 0.92, m.z], [0.32, 0.92, 0.28], m.yaw)]
      });
    }
    const lctx = this.leadCtx();
    for (const lead of this.leads) {
      const raw = this.leadRaw(lead);
      for (const t of leadTargets(lead, raw, lctx)) {
        if (t.kind === 'find') {
          const it = this.items.get(`${lead.id}/${t.ref}`);
          if (!it?.mesh.visible) continue;
          const p = it.mesh.position;
          out.push({ kind: 'npc-lead', lead, target: t, reach: 2.6, boxes: [aimBox([p.x, p.y + 0.15, p.z], [0.45, 0.25, 0.45])] });
          continue;
        }
        const at = this.leadProps?.at(lead.id, t.ref);
        if (!at) continue;
        out.push({ kind: 'npc-lead', lead, target: t, reach: 2.8, boxes: [aimBox([at.x, at.y + at.height / 2 + 0.1, at.z], [0.6, at.height / 2 + 0.15, 0.6])] });
      }
    }
    return out;
  }

  /** What [E] says and does for a hit from `aimTargets`. */
  interaction(hit) {
    if (hit.kind === 'npc') {
      const def = hit.member.def;
      return { prompt: `[E] TALK TO ${def.name.toUpperCase()}`, act: () => this.talk(hit.member.id) };
    }
    if (hit.kind === 'npc-lead') {
      const { lead, target } = hit;
      const step = currentStep(lead, this.leadRaw(lead))?.step;
      const verb = step?.verb || { find: 'TAKE', inspect: 'LOOK AT', choose: 'CHOOSE', check: 'WORK AT' }[target.kind];
      return { prompt: `[E] ${verb} ${target.label.toUpperCase()}`, act: () => this.workLead(lead, target) };
    }
    return null;
  }

  talk(memberId) {
    const m = this.sim?.member(memberId);
    if (!m) return;
    const def = m.def;
    const saga = session.getSaga ? session.getSaga() : { clues: [] };
    const cleared = new Set();
    const prefix = `${this.worldId}/`;
    for (const [k, v] of Object.entries(session.learn || {})) {
      if (k.startsWith(prefix) && v?.completedAt) cleared.add(k.slice(prefix.length));
    }
    const turn = this.turns.get(memberId) || 0;
    const res = talkFor(def, {
      cleared, clues: new Set(saga.clues || []), turn,
      leads: this.leads.map(lead => ({ lead, raw: this.leadRaw(lead) })), leadCtx: this.leadCtx()
    });
    if (!res.lines?.length) return;
    if (res.lead) {
      const lead = this.leads.find(l => l.id === res.lead.id);
      if (lead) this.setLead(lead, res.lead.next);
    } else {
      this.turns.set(memberId, turn + 1);
    }
    this.sim.startTalk(memberId);
    this.talking = memberId;
    openLineCard({
      name: def.name, role: def.role, lines: res.lines,
      topics: res.topics,
      askedIds: session.getNpcTopics(def.id),
      onTopic: topicId => session.recordNpcTopic(def.id, topicId),
      onClose: () => {
        this.sim.endTalk(memberId);
        if (this.talking === memberId) this.talking = null;
      }
    });
  }

  /** [E] on a lead's item or prop: take it, read it, choose it, or open its field check. */
  workLead(lead, target) {
    const raw = this.leadRaw(lead);
    const res = targetAction(lead, raw, target.ref, this.leadCtx());
    if (!res) return;
    if (res.openCheck) {
      const next = advance(lead, raw);
      import('../../ui/field-check.js')
        .then(m => m.openFieldCheck({ checkId: res.openCheck, worldId: this.worldId, title: target.label, onPass: () => this.setLead(lead, next) }))
        .catch(err => console.error('Field check failed to open:', err));
      return;
    }
    if (res.next !== undefined) this.setLead(lead, res.next);
    if (res.lines?.length) openLineCard({ name: target.label, role: res.miss ? 'Not this one' : '', lines: res.lines });
  }

  dispose() {
    this.disposed = true;
    // The bodies' pictures are freed with the world (stage.freeWorld): the next crew sends its own.
    uploaded = new WeakSet();
    if (this.talking) closeLineCard();
    setCrewCarry(null);
    for (const b of this.bodies.values()) { b.blob.material.dispose(); b.fig.dispose(); }
    this.bodies.clear();
    for (const { mesh } of this.items.values()) { mesh.geometry.dispose(); mesh.material.dispose(); }
    this.leadProps?.dispose();
    this._blobGeo.dispose();
    this._blobMat.dispose();
    this.group.removeFromParent();
  }
}
