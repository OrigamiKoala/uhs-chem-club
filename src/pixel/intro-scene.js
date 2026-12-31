/**
 * intro-scene.js — the quests' problems on the pixel map at 3D Off, and the scenes that open them: the pixel twins of
 * `three/mystery/site.js` and `three/mystery/director.js`, on the same data (`npc/intros/`), at the same spots
 * (`npc/intros/spots.js`), with the same shots, words and timing (`ui/scene-player.js`).
 *
 * `PixelDamage` stands every quest's event on the map as it ended until the quest is solved. `PixelIntro` plays a scene:
 * the view moves to the event and closer in, the player is left out of the picture, the speaker stands beside it, and
 * the Fifth's figure on its other side.
 */
import { introWorld, introFor, spotsFor } from '../npc/intros.js';
import { progressAt } from '../npc/intros/scene-plan.js';
import { session } from '../session.js';
import { ScenePlayer } from '../ui/scene-player.js';
import { Pen, pixelEvent, cloakFrame } from './intro-events.js';
import { faceOf } from './sprites.js';

/** Map pixels a metre: a picture's reach in pixels, over this, is how far it reaches on the ground. */
const PX = 4;
const MEND = 3, POLL = 1;
/** How fast people walk in a scene (m/s of map, which draws them twice their size). */
const PACE = 2.6;

export class PixelDamage {
  /** `ways`: where the player lands, then every place they must be able to walk to ([x, z] each). */
  constructor(key, place = null, ways = []) {
    this.def = introWorld(key);
    this.t = 0;
    this.timer = 0;
    this.held = null;
    this.pen = new Pen();
    this.items = new Map();
    const spots = spotsFor(key)?.quests || {};
    for (const [questId, scene] of Object.entries(this.def?.intros || {})) {
      const s = spots[questId];
      if (!s || !scene.event) continue;
      const ev = pixelEvent(scene.event);
      this.items.set(questId, { ev, scene, x: s.pos[0], z: s.pos[1], p: null, want: 1, r: Math.min(s.foot, ev.w / PX) * 0.85, solid: s.foot > 0 });
    }
    this.poll();
    this.leaveWays(place, ways);
  }

  /**
   * What lies there is as big a wall as it is in 3D. The baked walk is narrower than the 3D one in places (a deck, a dike), so
   * anything that would shut the player off from a bench or the ship is walked past in front instead.
   */
  leaveWays(place, ways) {
    if (!place || ways.length < 2) return;
    const [from, ...to] = ways.map(p => place.nearestWalkable(p[0], p[1])).filter(Boolean);
    const cut = items => {
      const shut = new Uint8Array(place.w * place.h);
      for (const e of items) for (let j = 0; j < place.h; j++) {
        const z = place.bounds.minZ + (j + 0.5) * place.cell;
        if (Math.abs(z - e.z) < e.r) for (let i = 0; i < place.w; i++) if (this.inside(e, place.bounds.minX + (i + 0.5) * place.cell, z)) shut[j * place.w + i] = 1;
      }
      // One flood from the landing reaches everything that can be reached.
      const s = place.cellAt(...from), seen = new Uint8Array(shut.length), queue = [s];
      seen[s] = 1;
      for (let h = 0; h < queue.length; h++) {
        const k = queue[h], i = k % place.w;
        for (const n of [i ? k - 1 : -1, i < place.w - 1 ? k + 1 : -1, k - place.w, k + place.w]) if (n >= 0 && n < seen.length && !seen[n] && place.walk[n] && !shut[n]) { seen[n] = 1; queue.push(n); }
      }
      return to.filter(p => !seen[place.cellAt(...p)]).length;
    };
    const solid = [...this.items.values()].filter(e => e.solid), free = cut([]);
    if (cut(solid) <= free) return;
    const kept = [];
    for (const e of solid) if (cut([...kept, e]) <= free) kept.push(e); else e.solid = false;
  }

  inside(e, x, z) { return Math.hypot(x - e.x, z - e.z) < e.r; }

  poll() {
    for (const [q, e] of this.items) e.want = session.getLearnQuest?.(this.def.worldId, q)?.completedAt ? 0 : 1;
  }

  show(questId, p = 1, run = null) {
    if (!questId && this.held) { const e = this.items.get(this.held.questId); if (e) e.p = null; }
    this.held = questId ? { questId, p, run } : null;
  }

  update(dt) {
    this.t += dt;
    this.timer -= dt;
    if (this.timer <= 0) { this.timer = POLL; this.poll(); }
    for (const e of this.items.values()) e.p = e.p === null ? e.want : e.p + Math.max(-dt / MEND, Math.min(dt / MEND, e.want - e.p));
  }

  /** True where something solid lies. */
  blocks(x, z) {
    for (const e of this.items.values()) if (e.solid && e.want && this.inside(e, x, z)) return true;
    return false;
  }

  sprites() {
    const out = [];
    for (const [q, e] of this.items) {
      const h = this.held?.questId === q ? this.held : null, p = h ? h.p : e.p ?? e.want, run = h ? h.run : null;
      // Put right: a quest that is solved leaves nothing behind, as in 3D it leaves only a sound tank or a full rack.
      const reach = { x: e.x, z: e.z, w: e.ev.w + 40, h: e.ev.h + 80 };
      out.push({ ...reach, layer: -2, paint: (ctx, x, y) => { e.ev.flat(this.pen.at(ctx, x, y), p, this.t); ctx.globalAlpha = 1; } });
      out.push({ ...reach, paint: (ctx, x, y) => { e.ev.up(this.pen.at(ctx, x, y), p, this.t, run); ctx.globalAlpha = 1; } });
    }
    return out;
  }
}

export class PixelIntro extends ScenePlayer {
  /** `game()` is the mounted game, once there is one. */
  constructor(place, crew, damage, worldId, game) {
    super();
    Object.assign(this, { place, crew, damage, worldId, game });
  }

  canPlay(questId) {
    const scene = introFor(this.worldId, questId);
    return Boolean(!this.active && scene?.event && this.damage.items.has(questId) && this.crew.members.some(m => m.id === scene.who));
  }

  play(questId) {
    const scene = introFor(this.worldId, questId);
    this.questId = questId;
    this.e = this.damage.items.get(questId);
    this.m = this.crew.members.find(m => m.id === scene.who);
    const { m, e } = this, was = { x: m.x, z: m.z, face: m.face };
    this.was = was;
    // Which side the speaker stands on: the one with more room to walk in from.
    // Nobody else in the picture: whoever stands close by goes to another of their posts, behind the black.
    this.hidden = [];
    this.others = () => {
      const far = p => Math.hypot(p.x - e.x, p.z - e.z);
      for (const o of this.crew.members) {
        if (o === m || far(o) > 14) continue;
        const i = o.def.schedule.map((s, k) => k).sort((a, b) => far(this.crew.posts[o.def.schedule[b].post]) - far(this.crew.posts[o.def.schedule[a].post]))[0], post = this.crew.posts[o.def.schedule[i].post];
        // With nowhere further off to be, they are left out of the picture until the player is back.
        if (far(post) <= 14) { o.away = o.scripted = true; this.hidden.push(o); } else Object.assign(o, { x: post.x, z: post.z, face: post.face, idx: i, state: 'act', wait: this.crew.stay(o.def.schedule[i]), path: null });
      }
    };
    const ice = scene.event.kind === 'freeze' && scene.event.boat, off = (ice ? 40 : e.ev.w + 9) / PX, z = e.z + (ice ? 14 : 2) / PX;
    const room = s => { let n = 0; for (let d = 0; d <= 6; d += 0.5) if (this.place.walkable(e.x + s * (off + d), z)) n++; else break; return n; };
    const s = room(1) > room(-1) ? 1 : -1;
    this.side = s;
    this.marks = {
      mark: [e.x + s * off, z], enter: [e.x + s * (off + 4.5), z + 1], deed: [e.x - s * ((e.ev.w + 9) / PX), e.z + 0.5], away: [e.x - s * ((e.ev.w + 9) / PX + 14), e.z + 0.5]
    };
    return this.playScene(scene, `${this.worldId}/${questId}`, m.def);
  }

  cut(shot) {
    const m = this.m, e = this.e, at = shot.cast.find(c => c.who.startsWith('npc:')), cloak = shot.cast.find(c => c.who === 'cloak');
    this.others?.();
    this.others = null;
    this.walk = null;
    this.figure = null;
    // In a flashback the speaker is not there: they are still on their round, out of the picture.
    m.scripted = true;
    m.away = !at;
    if (at) {
      const [x, z] = this.marks[at.at], to = at.to ? this.marks[at.to] : null;
      Object.assign(m, { x, z, state: 'act', talking: false, held: 0, face: faceOf(e.x - x, 0, 'left') });
      if (shot.cam === 'face') m.face = 'down';
      if (to) { this.walk = to; m.state = 'walk'; }
    }
    if (cloak) {
      const [x, z] = this.marks.deed, to = cloak.to ? this.marks[cloak.to] : null;
      this.figure = { x, z, to, step: 0, face: faceOf((to ? to[0] : e.x) - x, 0, 'right') };
    }
    const w = e.ev.w, h = e.ev.h, close = shot.cam === 'face' || shot.cam === 'close', mid = shot.cam === 'close' ? 0 : this.side * 7;
    // How much of the map the picture holds, in its own pixels, and where its middle is. A line card takes the lower part.
    this.frameOf = { x: e.x + mid / PX, z: e.z, up: h / 2 - 3, wide: w * 2 + (close ? 34 : 62), tall: Math.max(close ? 48 : 64, (h + 12) / 0.58), sink: close ? 0.44 : 0.52 };
    this.game()?.refit();
  }

  /** The view while a scene plays (`game.js`), or null. */
  view() { return this.active && this.shot ? this.frameOf : null; }

  frame(dt) {
    const shot = this.shot, m = this.m;
    if (!shot) return;
    this.damage.show(this.questId, shot.run ? progressAt(shot, this.t) : 1, shot.run ? this.t : null);
    if (this.walk && dt) {
      const dx = this.walk[0] - m.x, dz = this.walk[1] - m.z, d = Math.hypot(dx, dz), v = PACE * dt;
      if (d <= v) { [m.x, m.z] = this.walk; this.walk = null; m.state = 'act'; } else { m.x += dx / d * v; m.z += dz / d * v; m.step += v * 0.5; }
    }
    const f = this.figure;
    if (f?.to && dt) { f.x += Math.sign(f.to[0] - f.x) * PACE * dt; f.step += PACE * dt * 0.5; }
  }

  sprites() {
    const f = this.figure;
    return this.active && this.shot && f ? [{ x: f.x, z: f.z, img: cloakFrame(f.face, f.to ? 1 + (Math.floor(f.step / 0.45) % 2) : 0), person: true }] : [];
  }

  leave() {
    Object.assign(this.m, this.was, { scripted: false, away: false, talking: false, state: 'act', wait: 3, path: null });
    for (const o of this.hidden) o.away = o.scripted = false;
    this.figure = null;
    this.damage.show(null);
    this.shot = null;
    this.game()?.refit();
  }

  /** The map is being left, and its loop with it: the scene is run out here, so nothing of it stays on the screen. */
  dispose() {
    this.skip();
    const step = () => { if (!this.active) return; this.update(1 / 30); requestAnimationFrame(step); };
    step();
  }
}
