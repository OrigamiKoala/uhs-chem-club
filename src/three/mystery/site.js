/**
 * site.js — a world's problems, standing in the world: what happened at each walk-up quest (`events.js`), left as it
 * ended up until that quest is solved, and the world's own trouble (Lanternfall's lamps dark, Brinewire's grid browning
 * out) until its boss is beaten.
 *
 * Built by `attachMystery` (three/npc/attach.js) in 3D On only, before the crew's walk grid, so the solid parts are walls
 * to the crew and the player alike. Data: `src/npc/intros.js` (what happens) and `src/npc/intros/spots.js` (where, from
 * `tools/npc/pick-spots.mjs`, held by `verify:intros`).
 *
 * An opening scene (`director.js`) shows its quest's event at whatever moment the scene has got to (`show`), a solved
 * quest's too, and lets go of it after. Solving a quest puts things right over a few seconds, not between two frames.
 */
import * as THREE from 'three';
import { session } from '../../session.js';
import { mergeStatic } from '../materials/pbr-kit.js';
import { introWorld, spotsFor, bossOf } from '../../npc/intros.js';
import { eyeAt } from '../dissolve.js';
import { makeKit, buildProp } from './props.js';
import { coatsOf } from './coats.js';
import { makeEffect } from './effects.js';
import { buildEvent } from './events.js';
import { buildCloak } from './cloak.js';

const POLL = 1.0;   // seconds between progress reads
const MEND = 3;     // seconds a solved quest's damage takes to go
const KEY = 9;      // how strong a scene's own light is (cd)
const NEAR = 75;    // metres within which smoke, water and the rest keep moving

/** A quest's event standing at its spot, and every part of it given its real bounds, so what is out of view is not drawn. */
function standing(kit, w, spot, world) {
  const [x, z] = spot.pos, face = spot.face || 0, c = Math.cos(face), s = Math.sin(face);
  const y = spot.y ?? world.getTerrainHeight(x, z);
  const ev = buildEvent(kit, w.event, spot.y !== undefined ? () => 0 : (a, b) => world.getTerrainHeight(x + a * c + b * s, z - a * s + b * c) - y);
  ev.group.position.set(x, y, z);
  ev.group.rotation.y = face;
  const R = Math.max(ev.size * 1.8, ev.height * 1.5, 4);
  ev.group.traverse(o => {
    if (!o.isMesh || o.frustumCulled) return;
    const ball = new THREE.Sphere(new THREE.Vector3(), R + 2);
    if (o.isInstancedMesh) o.boundingSphere = ball; else o.geometry.boundingSphere = ball;
    o.frustumCulled = true;
  });
  return ev;
}

function placed(kit, def, spot, world) {
  const prop = buildProp(kit, def.kind, def.opts || {});
  const g = prop.group;
  const [x, z] = spot.pos;
  g.position.set(x, world.getTerrainHeight(x, z), z);
  g.rotation.y = spot.face || 0;
  // What never moves is baked into one mesh a material; the parts an effect drives stay apart.
  mergeStatic(g);
  const effects = (def.effects || []).map(e => makeEffect(kit, prop, e));
  return { prop, effects };
}

export class MysterySite {
  constructor(world, key) {
    this.world = world;
    this.key = key;
    this.def = introWorld(key);
    this.spots = spotsFor(key);
    this.kit = makeKit(o => (typeof world.own === 'function' ? world.own(o) : o), coatsOf(world));
    this.group = new THREE.Group();
    this.group.name = 'mystery-site';
    this.quests = new Map();     // questId -> { ev, x, z, p: how far it is shown, want }
    this.worldProps = [];        // { prop, effects }
    this.held = null;
    this.colliders = [];
    this.timer = 0;
    this.t = 0;
    this.worldOn = true;
    if (!this.def) return;

    for (const [questId, w] of Object.entries(this.def.intros || {})) {
      const spot = this.spots?.quests?.[questId];
      if (!spot || !w.event) continue;
      const ev = standing(this.kit, w, spot, world);
      this.group.add(ev.group);
      this.quests.set(questId, { ev, x: spot.pos[0], z: spot.pos[1], p: null, want: 1 });
      if (spot.foot > 0) this.colliders.push({ x: spot.pos[0], z: spot.pos[1], radius: spot.foot });
    }
    (this.def.symptom?.props || []).forEach((d, i) => {
      const spot = this.spots?.world?.[i];
      if (!spot) return;
      const p = placed(this.kit, d, spot, world);
      this.group.add(p.prop.group);
      this.worldProps.push(p);
      this.colliders.push({ x: spot.pos[0], z: spot.pos[1], radius: p.prop.radius });
    });
    // The Fifth's figure, for a world whose scenes use one.
    if (Object.values(this.def.intros || {}).some(w => w.deed)) {
      this.cloak = buildCloak(this.kit);
      this.group.add(this.cloak.group);
    }
    // Here until the mystery is solved; its props carry their own discs, so the world's map of drawn
    // solids (`walk-grid.js`) must not bake them in.
    this.group.userData.walkThrough = true;
    world.scene.add(this.group);

    // The world's lamps, as the world built them, so they can be put back.
    const lamps = this.def.symptom?.lamps;
    if (lamps && world.lampPool) {
      this.lamps = {
        mode: lamps,
        sources: world.lampPool.sources.map(s => ({ s, base: s.intensity, phase: Math.random() * 10, level: 1, next: 0 })),
        glass: world.M?.lantern?.emissive ? { m: world.M.lantern, base: world.M.lantern.emissiveIntensity } : null
      };
    }
    // The scenes' own light, off but for them (`light`). Declared after the world's lamps are counted, so its trouble never dims it.
    this.lamp = world.lampPool?.add({ position: new THREE.Vector3(), color: 0xffead0, intensity: 0, distance: 13, decay: 1.4, on: false }) || null;
    this.poll();
  }

  /**
   * A light for the shot being played, so that what happened can be seen in a dark hall or against the sun: above and to one
   * side of the camera, part of the way in. It only ever moves while the picture is black. `light(null)` puts it out.
   */
  light(from, look) {
    const L = this.lamp;
    if (!L) return;
    L.on = Boolean(from);
    L.intensity = from ? KEY : 0;
    if (!from) return;
    const dx = look.x - from.x, dz = look.z - from.z, d = Math.hypot(dx, dz) || 1, k = Math.max(0.15, 1 - 2.9 / d);
    L.position.set(from.x + dx * k + dz / d * 1.1, Math.max(from.y, look.y) + 0.9, from.z + dz * k - dx / d * 1.1);
  }

  /** The world's boss beaten, each bench cleared: read from the session now and then. */
  poll() {
    const id = this.def?.worldId;
    if (!id) return;
    const done = q => Boolean(session.getLearnQuest?.(id, q)?.completedAt);
    const boss = bossOf(id);
    this.worldOn = !(boss && done(boss));
    for (const [q, e] of this.quests) e.want = done(q) ? 0 : 1;
  }

  /**
   * While a scene plays: its quest's event at the moment `p` (0 before it happened, 1 done), `run` seconds into the shot
   * it happens in, or null when it is over. `show(null)` lets go: it stands as the quest's progress says.
   */
  show(questId, p = 1, run = null) {
    if (!questId && this.held) { const e = this.quests.get(this.held.questId); if (e) e.p = null; }
    this.held = questId ? { questId, p, run } : null;
  }

  /** Where the scene stands, its marks and its cameras. */
  spotFor(questId) { return this.spots?.quests?.[questId] || null; }

  update(dt) {
    if (!this.def) return;
    this.t += dt;
    this.timer -= dt;
    if (this.timer <= 0) { this.timer = POLL; this.poll(); }
    for (const [q, e] of this.quests) {
      if (this.held?.questId === q) { e.ev.set(this.held.p, this.t, this.held.run); continue; }
      const near = Math.hypot(e.x - eyeAt.value.x, e.z - eyeAt.value.y) < NEAR;
      if (e.p === e.want && !near) continue;
      if (e.p === null || !near) e.p = e.want;
      else if (e.p !== e.want) e.p += Math.max(-dt / MEND, Math.min(dt / MEND, e.want - e.p));
      e.ev.set(e.p, this.t, null);
    }
    for (const p of this.worldProps) for (const fx of p.effects) fx.update(dt, this.t, this.worldOn);
    this.updateLamps(dt);
  }

  updateLamps(dt) {
    const L = this.lamps;
    if (!L) return;
    if (!this.worldOn) {
      if (L.restored) return;
      for (const e of L.sources) e.s.intensity = e.base;
      if (L.glass) L.glass.m.emissiveIntensity = L.glass.base;
      L.restored = true;
      return;
    }
    L.restored = false;
    if (L.mode === 'dim') {
      // A grid browning out: every lamp at a third, sagging and recovering together.
      const k = 0.33 + 0.07 * Math.sin(this.t * 0.9) + 0.03 * Math.sin(this.t * 7.3);
      for (const e of L.sources) e.s.intensity = e.base * k;
      if (L.glass) L.glass.m.emissiveIntensity = L.glass.base * k;
      return;
    }
    // 'sputter': the lamps are out, each catching for a moment now and then, out of step with the rest.
    let lit = 0;
    for (const e of L.sources) {
      e.next -= dt;
      if (e.next <= 0) {
        const catches = Math.random() < 0.18;
        e.level = catches ? 0.35 + Math.random() * 0.5 : 0.002;
        e.next = catches ? 0.06 + Math.random() * 0.2 : 1.5 + Math.random() * 5;
      }
      e.s.intensity = e.base * e.level;
      lit += e.level;
    }
    // The glass is one material for every lantern, so it follows how many are catching at once.
    if (L.glass) L.glass.m.emissiveIntensity = L.glass.base * Math.min(1, 0.05 + lit / Math.max(1, L.sources.length) * 2);
  }

  dispose() {
    this.group.parent?.remove(this.group);
  }
}
