/**
 * director.js — a quest's opening scene, played in the world with the player's controls off (like the voyage).
 *
 * A scene is a list of shots (`shotsOf`, `src/npc/intros/scene-plan.js`): what happened, what it left, the person it
 * happened to, and the damage again while Vess puts the quest's question. Shots are cut together. The camera never
 * travels between them: each one is already where it can see (`src/npc/intros/spots.js`), and only drifts in a little.
 * People are put on their marks while the picture is black, and stay in the picture until the next cut, so nobody is
 * seen to appear or vanish. What happened stays in the world afterwards (`site.js`).
 *
 * The shots' order, the cuts through black, the caption, the line card and the keys are `ui/scene-player.js`, which the
 * pixel game's scenes share. The scene always ends the same way: a fade, the player back at the bench, and the bench
 * opening. Nothing here pays XP or gates anything.
 */
import * as THREE from 'three';
import { introFor } from '../../npc/intros.js';
import { progressAt } from '../../npc/intros/scene-plan.js';
import { ScenePlayer } from '../../ui/scene-player.js';

const EYE = 1.6;
/** The fastest one of the crew walks in a scene (m/s): the walk clip can show no faster without the feet sliding. */
const NPC_PACE = 1.6;
/** How far a shot drifts in, at most (m), and how slowly. */
const DRIFT = 0.35, DRIFT_SECS = 6;
/** The view across, in degrees, that a shot was laid out for; a narrow screen opens up until it has this much. */
const ACROSS = 58;
/** How near what happened anyone but the speaker may stand while a scene plays (m). */
const APART = 9;

export class Director extends ScenePlayer {
  constructor(stage) {
    super();
    this.stage = stage;
  }

  /** True when this quest opens on a scene in this world right now. */
  canPlay(world, worldId, questId) {
    const intro = introFor(worldId, questId);
    if (!intro?.event || !world?.mystery?.quests?.has(questId) || !world.crew?.sim) return false;
    const id = intro.who;
    return Boolean(world.mystery.spotFor(questId)?.cams && world.crew.sim.member(id) && world.crew.bodies.get(id)?.ready);
  }

  /** Play the scene. Resolves once the player is back at the bench. */
  play(world, site, worldId, questId) {
    const intro = introFor(worldId, questId), cam = this.stage.camera;
    Object.assign(this, { world, questId, site: world.mystery, spot: world.mystery.spotFor(questId), siteDef: site });
    this.m = world.crew.sim.member(intro.who);
    this.wasFov = cam.fov;
    // The view is held where it is while it goes dark.
    this.cleared = false;
    this.past = Boolean(intro.when);   // in a flashback the speaker is not there either
    this.home = { p: cam.position.clone(), q: cam.quaternion.clone() };
    return this.playScene(intro, `${worldId}/${questId}`, this.m.def);
  }

  /**
   * Nobody else walks through the picture. Whoever is on their round close by is put at another of their posts before the
   * first shot, behind the black, and is still there after the scene; whoever comes near while it plays waits (`frame`).
   */
  clear() {
    this.cleared = true;
    const sim = this.world.crew.sim, [x, z] = this.spot.pos, far = p => Math.hypot(p[0] - x, p[1] - z);
    for (const m of sim.members) {
      if ((m === this.m && !this.past) || far([m.x, m.z]) > APART) continue;
      const legs = m.def.schedule.map((s, i) => [i, sim.posts[s.post]]).sort((a, b) => far(b[1].pos) - far(a[1].pos)), [leg, post] = legs[0];
      if (far(post.pos) <= APART) continue;
      Object.assign(m, { x: post.pos[0], z: post.pos[1], leg, state: 'act', act: m.def.schedule[leg].act || 'idle', timer: sim.dwell(m.def.schedule[leg]), path: null, pi: 0, speed: 0, wait: 0 });
      if (post.face !== undefined) m.yaw = post.face;
    }
  }

  /** Everything a shot needs, set at once while the picture is black. */
  cut(shot) {
    if (!this.cleared) this.clear();
    const S = this.spot, at = shot.cast.find(c => c.who.startsWith('npc:')), cloak = shot.cast.find(c => c.who === 'cloak');
    const c = S.cams[shot.cam];
    this.from = new THREE.Vector3(c[0], c[1], c[2]);
    this.look = new THREE.Vector3(c[3], c[4], c[5]);
    // The card with the question lies over the foot of the picture, so what it is about is lifted clear of it.
    if (shot.cam === 'close') this.look.y -= this.from.distanceTo(this.look) * 0.1;
    this.site.light(this.from, this.look);
    // The speaker: only the one the shot shows is moved. In a flashback they are not there, and are still on their round.
    this.walk = null;
    const m = this.m;
    if (at) {
      m.scripted = true;
      Object.assign(m, { path: null, hold: 0, speed: 0, state: 'act', act: at.act === 'look' ? 'look' : 'idle', talking: at.act === 'talk' });
      const [x, z] = S[at.at], to = at.to ? S[at.to] : null, f = shot.cam === 'face' ? [c[0], c[2]] : S.pos;
      m.x = x; m.z = z;
      m.yaw = Math.atan2((to || f)[0] - x, (to || f)[1] - z);
      if (to) this.walk = { from: [x, z], to, face: f, len: Math.hypot(to[0] - x, to[1] - z), s: 0 };
    }
    const C = this.site.cloak;
    this.figure = null;
    if (cloak && C && S.deed) {
      const [x, z] = S.deed, to = cloak.to ? S[cloak.to] : null;
      this.figure = { x, z, to, len: to ? Math.hypot(to[0] - x, to[1] - z) : 0, s: 0, face: to ? Math.atan2(to[0] - x, to[1] - z) : Math.atan2(S.pos[0] - x, S.pos[1] - z) };
    } else C?.park();
  }

  /** The frame: the camera, the event at its moment, and anyone walking. */
  frame(dt) {
    const cam = this.stage.camera, shot = this.shot;
    if (!shot) { cam.position.copy(this.home.p); cam.quaternion.copy(this.home.q); return; }
    this.site.show(this.questId, shot.run ? progressAt(shot, this.t) : 1, shot.run ? this.t : null);
    const fov = Math.max(this.wasFov, Math.min(86, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(ACROSS / 2)) / cam.aspect))));
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    const in_ = Math.min(DRIFT, this.from.distanceTo(this.look) * 0.08) * (1 - Math.exp(-this.t / DRIFT_SECS));
    cam.position.copy(this.look).sub(this.from).normalize().multiplyScalar(in_).add(this.from);
    cam.lookAt(this.look);
    cam.updateMatrixWorld(true);
    const w = this.walk, m = this.m;
    for (const o of this.world.crew.sim.members) if (o !== m && o.state === 'walk' && Math.hypot(o.x - this.spot.pos[0], o.z - this.spot.pos[1]) < APART + 2) o.hold = Math.max(o.hold, 0.3);
    if (w && dt) {
      // In step from the first frame of the shot, easing into the stop.
      const left = w.len - w.s, v = Math.min(NPC_PACE, Math.max(0.35, Math.sqrt(2 * 1.6 * left)));
      w.s = Math.min(w.len, w.s + v * dt);
      const k = w.s / w.len;
      m.x = w.from[0] + (w.to[0] - w.from[0]) * k; m.z = w.from[1] + (w.to[1] - w.from[1]) * k;
      if (k < 1) { m.state = 'walk'; m.speed = v; } else {
        m.state = 'act'; m.act = 'idle'; m.speed = 0;
        const want = Math.atan2(w.face[0] - m.x, w.face[1] - m.z), off = Math.atan2(Math.sin(want - m.yaw), Math.cos(want - m.yaw));
        m.yaw += off * Math.min(1, dt * 4);
      }
    }
    const f = this.figure;
    if (f) {
      const H = (x, z) => this.world.getTerrainHeight(x, z);
      if (f.to) {
        // Already on its way when the shot opens, and still going when it cuts.
        const v = f.len / (shot.secs + 0.6);
        f.s = Math.min(f.len, f.s + v * dt);
        const k = f.s / f.len, x = f.x + (f.to[0] - f.x) * k, z = f.z + (f.to[1] - f.z) * k;
        this.site.cloak.pose(x, H(x, z), z, f.face, f.s, 1, 1, this.t);
      } else this.site.cloak.pose(f.x, H(f.x, f.z), f.z, f.face, 0, 0, 0, this.t);
    }
  }

  /** Everyone back: the speaker to their round from where they stand, the figure under the ground, the player at the bench. */
  leave() {
    const m = this.m, S = this.spot;
    // Skipped before they came into it, the speaker is still on their round and is left there.
    if (m.scripted) Object.assign(m, { scripted: false, talking: false, state: 'act', act: 'idle', timer: 2, path: null, speed: 0, x: S.mark[0], z: S.mark[1] });
    this.site.cloak?.park();
    this.site.show(null);
    this.site.light(null);
    const s = this.siteDef, p = s.approachPos || s.pos, cam = this.stage.camera;
    const y = this.world.getTerrainHeight(p[0], p[2]) + (this.stage.fpsControls?.eyeHeight || EYE);
    cam.fov = this.wasFov;
    cam.updateProjectionMatrix();
    cam.position.set(p[0], y, p[2]);
    cam.lookAt(s.pos[0], y - 0.4, s.pos[2]);
    cam.updateMatrixWorld(true);
    this.stage.fpsControls?.syncFromCamera?.();
  }
}
