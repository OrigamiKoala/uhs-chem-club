/**
 * lead-spots.mjs — where a side lead's props and items may stand, shared by the picker
 * (`tools/npc/pick-lead-spots.mjs`) and the check (`tools/verify-leads.mjs`).
 *
 * A spot is good when it is clear walkable ground by the prop's footprint plus 0.3 m (the crew's walk grid:
 * colliders, every bench bay, ground off the walkable floor), reachable from the landing, off the boss arena,
 * clear of the Avalon's hull and ramp, 6 m or more from every bench approach, 2.5 m or more from every crew
 * post, clear of every problem prop (`intros/spots.js`) and every other lead prop or item by both footprints
 * plus 1 m (`tools/lib/overlap.mjs`'s 0.06 m tolerance is far inside that), and 12 m or more from the spawn so
 * it does not crowd the first view.
 *
 * Call `installDomShim` before importing this module.
 */
const { CREW_WORLDS, walkFor, keepOffFor } = await import('../../src/npc/crews.js');
const { introWorld, spotsFor } = await import('../../src/npc/intros.js');
const { makeKit, buildProp } = await import('../../src/three/mystery/props.js');
const { leadsFor } = await import('../../src/npc/leads.js');
const { LEAD_LOOK_RADIUS } = await import('../../src/three/npc/lead-props.js');
// The worlds are imported before the bench bay, as pick-posts does: the other order trips an import cycle.
await import(`../../src/three/${CREW_WORLDS[0].module}.js`);
const { bayBoxes } = await import('../../src/three/bench-bay.js');
const { WalkGrid, bayRects } = await import('../../src/npc/crew-sim.js');
const X = await import('../../src/three/ship-exterior.js');

export const ITEM_RADIUS = 0.4;
const kit = makeKit();

/** Everything that stands on a lead's ground, by footprint: each prop and each find item. */
export function leadThings(lead) {
  const out = [];
  for (const [id, p] of Object.entries(lead.props || {})) out.push({ lead: lead.id, id, kind: 'prop', near: p.near || null, pos: p.pos, r: LEAD_LOOK_RADIUS[p.look] ?? 0.8, look: p.look });
  for (const s of lead.steps) if (s.do === 'find') out.push({ lead: lead.id, id: s.item.id, kind: 'item', near: s.item.near || null, pos: s.item.pos, r: ITEM_RADIUS });
  return out;
}

/** The world built headless, its walk grid, and everything a lead spot must keep clear of. */
export async function leadWorld(key) {
  const cfg = CREW_WORLDS.find(w => w.key === key);
  const mod = await import(`../../src/three/${cfg.module}.js`);
  const world = new mod[cfg.className](null);
  const grid = new WalkGrid(world, bayRects(world, bayBoxes), walkFor(cfg.key, world));
  const sp = world.data.spawn.pos || world.data.spawn;
  const spawn = [sp[0], sp[2]];
  const posts = Object.entries(cfg.posts).map(([id, p]) => ({ id, pos: p.pos }));
  const sites = world.data.sites.map(s => { const p = s.approachPos || s.pos; return { q: s.questId, a: [p[0], p[2]] }; });
  const keepOff = keepOffFor(world);
  const landing = X.solveLanding(world, X.landingPrefsFor(world));
  const standClear = { minX: X.RAMP_FOOT.x - 1.4, maxX: X.RAMP_FOOT.x + 4.5, minZ: X.RAMP_FOOT.z - 2.2, maxZ: X.RAMP_FOOT.z + 2.2 };
  const shipRects = [X.SHIP_FOOTPRINT.body, X.SHIP_FOOTPRINT.ramp, standClear].map(r => X.localRectToWorld(landing, r));
  // Problem props from the opening scenes and the world's trouble.
  const iw = introWorld(key);
  const sp2 = spotsFor(key) || {};
  const mystery = [];
  for (const [q, spot] of Object.entries(sp2.quests || {})) {
    const def = iw?.intros?.[q]?.prop;
    if (def && spot?.pos) mystery.push({ id: `intro:${q}`, x: spot.pos[0], z: spot.pos[1], r: buildProp(kit, def.kind, def.opts || {}).radius });
  }
  (iw?.symptom?.props || []).forEach((def, i) => {
    const spot = sp2.world?.[i];
    if (spot?.pos) mystery.push({ id: `symptom:${i}`, x: spot.pos[0], z: spot.pos[1], r: buildProp(kit, def.kind, def.opts || {}).radius });
  });
  const things = leadsFor(key).filter(l => !l.legacy).flatMap(leadThings);
  return { key, cfg, world, grid, spawn, posts, sites, keepOff, shipRects, mystery, things };
}

/**
 * What is wrong with standing a thing of footprint `r` at (x, z), as a list of reasons (empty when it is good).
 * `self` is the thing's own `${lead}/${id}`, so it is not counted against itself.
 */
export function spotProblems(W, x, z, r, self = null, { item = false } = {}) {
  const bad = [];
  if (W.grid.blockedAt(x, z, r + 0.3)) bad.push('not clear walkable ground');
  if (!W.grid.path(W.spawn, [x, z])) bad.push('cannot be reached from the landing');
  if (W.keepOff.some(k => Math.hypot(x - k.x, z - k.z) < k.radius + r + 1)) bad.push('on the boss arena');
  const offShip = W.shipRects.every(b => Math.hypot(Math.max(b.minX, Math.min(x, b.maxX)) - x, Math.max(b.minZ, Math.min(z, b.maxZ)) - z) > r + 0.8);
  if (!offShip) bad.push('on the Avalon\'s landing');
  const site = W.sites.find(s => Math.hypot(s.a[0] - x, s.a[1] - z) < 6);
  if (site) bad.push(`within 6 m of the ${site.q} bench`);
  // An item lies flat on the ground: crew may walk round it, so only props keep off the posts.
  const post = !item && W.posts.find(p => Math.hypot(p.pos[0] - x, p.pos[1] - z) < 2.5);
  if (post) bad.push(`within 2.5 m of the post ${post.id}`);
  const m = W.mystery.find(o => Math.hypot(o.x - x, o.z - z) < o.r + r + 1);
  if (m) bad.push(`overlaps the problem prop ${m.id}`);
  const other = W.things.find(t => `${t.lead}/${t.id}` !== self && Math.hypot(t.pos[0] - x, t.pos[1] - z) < t.r + r + 1);
  if (other) bad.push(`overlaps ${other.lead}/${other.id}`);
  if (Math.hypot(W.spawn[0] - x, W.spawn[1] - z) < 12) bad.push('within 12 m of the landing, crowding the first view');
  return bad;
}
