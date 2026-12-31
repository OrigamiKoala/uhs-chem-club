/**
 * crew.js — A Learn world's crew on the pixel map: the same people, posts, schedules, lines and side leads
 * as the 3D world (`src/npc/crews.js`, `src/npc/talk.js`, `src/npc/leads/`), walked on the baked ground.
 *
 * Each member loops their schedule: walk to the post (a path on the baked walk, kept off the benches and the
 * boss's ground as in 3D), face the way the post looks, stay for the post's time, walk on. A member waits
 * while the player stands in their way, and stops and turns to the player while being talked to.
 *
 * Talking and leads are decided by the 3D game's own pure modules; this file only stores the results
 * (`session` flags, notebook entries) as `three/npc/crew.js` does. Lead props and items are drawn as small
 * markers at the spots the lead names.
 */
import { session } from '../session.js';
import { crewWorld, keepOffFor } from '../npc/crews.js';
import { leadsFor, leadLoreId } from '../npc/leads.js';
import { talkFor } from '../npc/talk.js';
import {
  LEAD_FLAG, isOffered, currentStep, meets, carrying, leadTargets, targetAction, advance, migrateTask, stepsDone
} from '../npc/lead-state.js';
import { openLineCard, closeLineCard, isLineCardOpen, setCrewCarry } from '../ui/npc-card.js';
import { findPath } from './path.js';
import { personFrame, crewLook, faceOf, marker } from './sprites.js';

const WALK = 1.0;          // m/s, as in 3D
const TALK_REACH = 2.6;
const TALK_LEAVE = 4;
const BENCH_KEEP = 2.8;    // the crew's distance from a bench's plate

function rand(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export class PixelCrew {
  /**
   * @param {object} place  the decoded place
   * @param {string} key    crew world key ('tallow')
   * @param {object} data   the world's JSON (sites, arena)
   * @param {{x:number,z:number,radius:number}[]} [around]  more they walk round: what the quests' events left lying
   */
  constructor(place, key, data, around = []) {
    this.place = place;
    const w = crewWorld(key);
    this.worldId = w?.worldId || null;
    this.leads = w ? leadsFor(key) : [];
    this.turns = new Map();
    this.talking = null;
    this.paths = new Map();
    const r = rand(Math.floor(Math.random() * 1e9));
    this.rnd = r;

    // Cells the crew keep off: around each bench plate, and the boss's ground.
    const discs = (data.sites || []).map(s => ({ x: s.pos[0], z: s.pos[s.pos.length - 1], radius: BENCH_KEEP }));
    for (const d of keepOffFor({ data })) discs.push(d);
    const shut = new Uint8Array(place.w * place.h);
    for (const d of discs) {
      const i0 = Math.floor((d.x - d.radius - place.bounds.minX) / place.cell), i1 = Math.ceil((d.x + d.radius - place.bounds.minX) / place.cell);
      const j0 = Math.floor((d.z - d.radius - place.bounds.minZ) / place.cell), j1 = Math.ceil((d.z + d.radius - place.bounds.minZ) / place.cell);
      for (let j = Math.max(0, j0); j <= Math.min(place.h - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(place.w - 1, i1); i++) {
        const x = place.bounds.minX + (i + 0.5) * place.cell, z = place.bounds.minZ + (j + 0.5) * place.cell;
        if (Math.hypot(x - d.x, z - d.z) < d.radius) shut[j * place.w + i] = 1;
      }
    }
    const open = shut.slice();
    this.closedAt = open;
    for (const d of around) for (let j = 0; j < place.h; j++) {
      const z = place.bounds.minZ + (j + 0.5) * place.cell;
      if (Math.abs(z - d.z) >= d.radius) continue;
      for (let i = 0; i < place.w; i++) if (Math.hypot(place.bounds.minX + (i + 0.5) * place.cell - d.x, z - d.z) < d.radius) shut[j * place.w + i] = 1;
    }
    this.closed = k => shut[k] === 1;

    this.posts = {};
    for (const [id, p] of Object.entries(w?.posts || {})) {
      const at = place.nearestWalkable(p.pos[0], p.pos[1], 3) || p.pos;
      this.posts[id] = { x: at[0], z: at[1], face: faceOf(p.look[0] - p.pos[0], p.look[1] - p.pos[1], 'down') };
    }

    this.members = (w?.crew || []).filter(def => def.schedule?.length && def.schedule.every(s => this.posts[s.post])).map(def => {
      const idx = Math.floor(r() * def.schedule.length);
      const post = this.posts[def.schedule[idx].post];
      return {
        id: def.id, def, x: post.x, z: post.z, face: post.face, idx,
        state: 'act', wait: this.stay(def.schedule[idx]), path: null, step: 0, talking: false, held: 0
      };
    });
  }

  stay(entry) {
    const [a, b] = entry.for || [15, 25];
    return a + this.rnd() * (b - a);
  }

  leg(member, fromPost, toPost) {
    const key = `${fromPost}>${toPost}`;
    if (!this.paths.has(key)) {
      const a = this.posts[fromPost], b = this.posts[toPost];
      this.paths.set(key, findPath(this.place, a.x, a.z, b.x, b.z, { closed: this.closed }) || findPath(this.place, a.x, a.z, b.x, b.z, { closed: k => this.closedAt[k] === 1 }) || null);
    }
    const p = this.paths.get(key);
    return p ? p.map(q => q.slice()) : null;
  }

  update(dt, player) {
    for (const m of this.members) {
      if (m.scripted) continue;   // in a scene, which moves them (`intro-scene.js`)
      if (m.talking) {
        m.face = faceOf(player.x - m.x, player.z - m.z, m.face);
        continue;
      }
      if (m.state === 'act') {
        m.wait -= dt;
        if (m.wait > 0) continue;
        const from = m.def.schedule[m.idx].post;
        m.idx = (m.idx + 1) % m.def.schedule.length;
        const to = m.def.schedule[m.idx].post;
        m.path = this.leg(m, from, to);
        if (!m.path) {
          // No way there on the baked ground: arrive without the walk rather than stand stuck.
          const p = this.posts[to];
          m.x = p.x; m.z = p.z;
        }
        m.state = 'walk';
        m.held = 0;
      }
      if (m.state === 'walk') {
        if (!m.path || !m.path.length) {
          const p = this.posts[m.def.schedule[m.idx].post];
          m.face = p.face;
          m.state = 'act';
          m.wait = this.stay(m.def.schedule[m.idx]);
          continue;
        }
        const [tx, tz] = m.path[0];
        const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz);
        // Someone in the way: wait for them, as the 3D crew do.
        const ux = dx / (d || 1), uz = dz / (d || 1);
        const ax = m.x + ux * 0.9, az = m.z + uz * 0.9;
        if (Math.hypot(player.x - ax, player.z - az) < 0.75) { m.held += dt; m.face = faceOf(dx, dz, m.face); continue; }
        const v = WALK * dt;
        if (d <= v) { m.x = tx; m.z = tz; m.path.shift(); }
        else { m.x += ux * v; m.z += uz * v; }
        m.step += Math.min(v, d);
        m.face = faceOf(dx, dz, m.face);
      }
    }
    if (this.talking) {
      const m = this.members.find(x => x.id === this.talking);
      if (!isLineCardOpen() || (m && Math.hypot(m.x - player.x, m.z - player.z) > TALK_LEAVE)) closeLineCard();
    }
  }

  /* ---------------------------------------------------------------- leads (as `three/npc/crew.js`) */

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

  leadCtx() {
    const now = performance.now();
    if (this._ctx && now - this._ctxAt < 500) return this._ctx;
    const cleared = new Set();
    for (const [k, v] of Object.entries(session.learn || {})) if (k !== 'saga' && v?.completedAt) cleared.add(k);
    const saga = session.getSaga ? session.getSaga() : { clues: [] };
    this._ctx = { cleared, clues: new Set(saga.clues || []) };
    this._ctxAt = now;
    return this._ctx;
  }

  setLead(lead, next) {
    const before = stepsDone(lead, this.leadRaw(lead));
    session.setFlag(LEAD_FLAG(lead.id), next);
    const after = stepsDone(lead, next);
    if (lead.fromTask && lead.taskNote && before < 3 && after >= 3) session.recordNotebook?.(`crew:${lead.fromTask}`);
    if (next === 'done' && lead.note) session.recordNotebook?.(leadLoreId(lead));
    this._ctx = null;
    this.syncCarry();
  }

  syncCarry() {
    let label = null;
    for (const lead of this.leads) label = carrying(lead, this.leadRaw(lead)) || label;
    setCrewCarry(label);
  }

  /** Where a lead's prop or item stands, from the lead's own data. */
  spotOf(lead, target) {
    if (target.kind === 'find') {
      for (const step of lead.steps) if (step.do === 'find' && step.item?.id === target.ref) return step.item.pos;
      return null;
    }
    return lead.props?.[target.ref]?.pos || null;
  }

  /* ---------------------------------------------------------------- what the game asks */

  targets() {
    const out = [];
    for (const m of this.members) {
      out.push({
        x: m.x, z: m.z, reach: TALK_REACH,
        label: `Talk to ${m.def.name}`,
        act: () => this.talk(m)
      });
    }
    const lctx = this.leadCtx();
    for (const lead of this.leads) {
      const raw = this.leadRaw(lead);
      for (const t of leadTargets(lead, raw, lctx)) {
        const at = this.spotOf(lead, t);
        if (!at) continue;
        const step = currentStep(lead, raw)?.step;
        const verb = step?.verb || { find: 'Take', inspect: 'Look at', choose: 'Choose', check: 'Work at' }[t.kind] || 'Use';
        out.push({ x: at[0], z: at[1], reach: 2.6, label: `${verb[0].toUpperCase()}${verb.slice(1).toLowerCase()} ${t.label}`, act: () => this.workLead(lead, t) });
      }
    }
    return out;
  }

  sprites() {
    const out = [];
    for (const m of this.members) {
      if (m.away) continue;
      const moving = m.state === 'walk' && !m.talking && m.held === 0;
      const frame = moving ? 1 + (Math.floor(m.step / 0.45) % 2) : 0;
      out.push({ x: m.x, z: m.z, img: personFrame(m.id, crewLook(m.def.model || m.id), m.face, frame), person: true });
    }
    const lctx = this.leadCtx();
    for (const lead of this.leads) {
      const raw = this.leadRaw(lead);
      if (!isOffered(lead, raw, lctx)) continue;
      const cur = currentStep(lead, raw);
      for (const step of lead.steps) {
        if (step.do !== 'find' || !step.item?.pos) continue;
        const open = cur && cur.step === step && meets(step.requires, lctx);
        if (open) out.push({ x: step.item.pos[0], z: step.item.pos[1], img: marker('item'), layer: -1 });
      }
      for (const p of Object.values(lead.props || {})) {
        if (p.pos) out.push({ x: p.pos[0], z: p.pos[1], img: marker('crate'), layer: -1 });
      }
    }
    return out;
  }

  talk(m) {
    const def = m.def;
    const saga = session.getSaga ? session.getSaga() : { clues: [] };
    const cleared = new Set();
    const prefix = `${this.worldId}/`;
    for (const [k, v] of Object.entries(session.learn || {})) {
      if (k.startsWith(prefix) && v?.completedAt) cleared.add(k.slice(prefix.length));
    }
    const turn = this.turns.get(m.id) || 0;
    const res = talkFor(def, {
      cleared, clues: new Set(saga.clues || []), turn,
      leads: this.leads.map(lead => ({ lead, raw: this.leadRaw(lead) })), leadCtx: this.leadCtx()
    });
    if (!res.lines?.length) return;
    if (res.lead) {
      const lead = this.leads.find(l => l.id === res.lead.id);
      if (lead) this.setLead(lead, res.lead.next);
    } else {
      this.turns.set(m.id, turn + 1);
    }
    m.talking = true;
    this.talking = m.id;
    openLineCard({
      name: def.name, role: def.role, lines: res.lines,
      topics: res.topics,
      askedIds: session.getNpcTopics(def.id),
      onTopic: topicId => session.recordNpcTopic(def.id, topicId),
      onClose: () => {
        m.talking = false;
        if (this.talking === m.id) this.talking = null;
      }
    });
  }

  workLead(lead, target) {
    const raw = this.leadRaw(lead);
    const res = targetAction(lead, raw, target.ref, this.leadCtx());
    if (!res) return;
    if (res.openCheck) {
      const next = advance(lead, raw);
      import('../ui/field-check.js')
        .then(mod => mod.openFieldCheck({ checkId: res.openCheck, worldId: this.worldId, title: target.label, onPass: () => this.setLead(lead, next) }))
        .catch(err => console.error('Field check failed to open:', err));
      return;
    }
    if (res.next !== undefined) this.setLead(lead, res.next);
    if (res.lines?.length) openLineCard({ name: target.label, role: res.miss ? 'Not this one' : '', lines: res.lines });
  }

  dispose() {
    if (this.talking) closeLineCard();
    setCrewCarry(null);
  }
}
