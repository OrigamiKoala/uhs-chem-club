/**
 * verify-pixel.mjs — The 3D Off pixel game (`src/pixel/`) against the 3D game it stands in for.
 *
 *   1. MAPS ARE CURRENT. Every place has a baked map, and the map was baked from the files as they are now
 *      (a moved prop or bench in 3D without a re-bake would leave the pixel world walking the old layout).
 *      Re-bake with `node tools/gen-pixel-maps.mjs`.
 *   2. EVERYTHING IS WITHIN REACH ON THE BAKED WALK: on each world every bench, the boss's ground, the
 *      Avalon's stair, every crew post and every side lead's spot; on Erebus every pylon and the lander; aboard,
 *      every station. The walk cells are the 3D walk's own flood from the spawn, so "within reach of a walk
 *      cell" is "reachable on foot".
 *   3. THE CREW WALK THEIR WHOLE SCHEDULE: every leg between two posts has a path on the baked walk that
 *      keeps off the benches (a missing leg would make someone jump between posts).
 *   4. THE SHIP'S STATIONS ARE THE 3D SHIP'S TERMINALS, at the same spots and opening the same routes.
 *   5. THE STAR MAP: a fixed layout (it must not reshuffle between visits) whose planets do not touch at the
 *      smallest chart a phone draws; every world name is in the bitmap font.
 *   6. CHEAP BY CONSTRUCTION: nothing `src/pixel/` imports (statically) reaches three.js, and every sprite
 *      grid is rectangular.
 *      Thornmere's tracks, gates and ATV: every station of every finished region is reached on foot and all but the last steps by ATV
 *      with the gates open, none with them shut; the ATV waits and is brought back where it fits; the way there keeps to the walk.
 *   7. WIRED: the four screens that become the pixel game at 3D Off still mount it.
 *
 *   npm run verify:pixel
 */
import { installDomShim } from './lib/dom-shim.mjs';
installDomShim({ tier: 'T4' });
const { readFileSync, existsSync, readdirSync } = await import('node:fs');
const THREE = await import('three');

let failed = 0;
const check = (ok, msg) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) failed++; };
const src = p => new URL(`../src/${p}`, import.meta.url);

const { PLACES } = await import('../src/pixel/places.js');
const { decodePlace, paintPixels } = await import('../src/pixel/map-data.js');
const { findPath } = await import('../src/pixel/path.js');
const { PixelCrew } = await import('../src/pixel/crew.js');
const { STATIONS, STATION_REACH, DECK_LABELS, CONSOLES } = await import('../src/pixel/ship-deck.js');
const { shortName } = await import('../src/pixel/world-walk.js');
const { SPRITE_GRIDS } = await import('../src/pixel/sprites.js');
const { AVALON, shipOn, standShip, turnedRows } = await import('../src/pixel/avalon.js');
const { textWidth, GLYPH_SET, placeLabels, labelBox, spriteBox } = await import('../src/pixel/font.js');
const { crewWorld } = await import('../src/npc/crews.js');
const { leadsFor } = await import('../src/npc/leads.js');
const { WORLDS, getWorld } = await import('../src/learn/curriculum.js');
const { world3dFor } = await import('../src/learn/worlds3d.js');

const { placeSourceFiles, placeSourceHash } = await import('./lib/pixel-source.mjs');

const xz = p => [p[0], p[p.length - 1]];
/** True when some walk cell lies within `r` metres of (x, z). */
function withinReach(place, x, z, r) {
  const n = Math.ceil(r / place.cell);
  const ci = Math.floor((x - place.bounds.minX) / place.cell), cj = Math.floor((z - place.bounds.minZ) / place.cell);
  for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) {
    if (i < 0 || j < 0 || i >= place.w || j >= place.h || !place.walk[j * place.w + i]) continue;
    const cx = place.bounds.minX + (i + 0.5) * place.cell, cz = place.bounds.minZ + (j + 0.5) * place.cell;
    if (Math.hypot(cx - x, cz - z) <= r) return true;
  }
  return false;
}

/* ------------------------------------------------------------------ 1 + 2 + 3 */
const places = {};
for (const [key, p] of Object.entries(PLACES)) {
  console.log(`\n${key}\n`);
  const file = src(`pixel/maps/${key}.json`);
  if (!existsSync(file)) { check(false, `a baked map exists (run node tools/gen-pixel-maps.mjs ${key})`); continue; }
  const raw = JSON.parse(readFileSync(file, 'utf8'));
  const fresh = raw.source === placeSourceHash(p);
  check(fresh, `the map is baked from the current 3D code (${placeSourceFiles(p).length} files under src/three/)${fresh ? '' : ' (re-bake: node tools/gen-pixel-maps.mjs ' + key + ')'}`);
  const place = decodePlace(raw);
  places[key] = place;
  const walkN = place.walk.reduce((s, v) => s + v, 0);
  check(walkN > 100, `the walk has ground (${walkN} cells)`);
  check(place.walkable(place.spawn[0], place.spawn[1]) || withinReach(place, place.spawn[0], place.spawn[1], 1), 'the spawn is on the walk');

  if (p.kind === 'ship') continue;
  // The Avalon stands where it lands in 3D, and everything below is asked of the ground that is left: what can be walked to from its stair.
  const ship = shipOn(key);
  check(Boolean(ship), 'the Avalon has a landing spot (node tools/gen-avalon-sprites.mjs)');
  if (!ship) continue;
  const before = place.walk.reduce((s, v) => s + v, 0);
  standShip(place, ship);
  check(withinReach(place, ...ship.foot, 1), "the foot of the ship's stair is on the walk");
  {
    const from = place.nearestWalkable(...ship.foot, 3), been = new Uint8Array(place.w * place.h), todo = from ? [place.cellAt(...from)] : [];
    for (const k of todo) been[k] = 1;
    while (todo.length) { const k = todo.pop(), i = k % place.w; for (const n of [i > 0 ? k - 1 : -1, i < place.w - 1 ? k + 1 : -1, k - place.w, k + place.w]) if (n >= 0 && n < been.length && place.walk[n] && !been[n]) { been[n] = 1; todo.push(n); } }
    const left = been.reduce((s, v) => s + v, 0);
    check(left > before * 0.9, `the ship shuts nothing off (${(left / before * 100).toFixed(1)} % of the walk left)`);
    place.walk.set(been);
  }
  const data = key === 'erebus'
    ? JSON.parse(readFileSync(src('three/world-data/erebus.json'), 'utf8'))
    : world3dFor(p.worldId)?.data;
  if (key === 'erebus') {
    const miss = data.sites.filter(s => !withinReach(place, ...xz(s.approachPos || s.pos), 2.6)).map(s => s.id);
    check(!miss.length, `every pylon is within reach (${data.sites.length})${miss.length ? ': not ' + miss.join(', ') : ''}`);
    const lander = data.landmarks.find(l => l.asset === 'lander');
    check(lander && withinReach(place, ...xz(lander.pos), 8), 'the lander is within reach');
    continue;
  }
  const world = getWorld(p.worldId);
  const w3d = world3dFor(p.worldId);
  const benchMiss = [];
  for (const q of world.quests) {
    const site = w3d.siteForQuest(q.id);
    if (site && site.built !== false) { if (!withinReach(place, ...xz(site.approachPos || site.pos), 2.6)) benchMiss.push(site.id); }
    else if (q.arena === 'boss' && data.arena?.player) { if (!withinReach(place, ...xz(data.arena.player), 2.6)) benchMiss.push(`boss ${q.id}`); }
  }
  check(!benchMiss.length, `every bench is within reach${benchMiss.length ? ': not ' + benchMiss.join(', ') : ''}`);
  const cw = crewWorld(key);
  if (cw) {
    const postMiss = Object.entries(cw.posts).filter(([, q]) => !withinReach(place, q.pos[0], q.pos[1], 3)).map(([id]) => id);
    check(!postMiss.length, `every crew post is on the walk (${Object.keys(cw.posts).length})${postMiss.length ? ': not ' + postMiss.join(', ') : ''}`);
    const crew = new PixelCrew(place, key, data);
    let legs = 0;
    const broken = [];
    for (const m of crew.members) {
      const sch = m.def.schedule;
      for (let i = 0; i < sch.length; i++) {
        const a = sch[i].post, b = sch[(i + 1) % sch.length].post;
        if (a === b) continue;
        legs++;
        if (!crew.leg(m, a, b)) broken.push(`${m.id} ${a}>${b}`);
      }
    }
    check(crew.members.length === cw.crew.filter(d => d.schedule?.length).length, `every crew member is on the map (${crew.members.length})`);
    check(!broken.length, `every crew leg has a path that keeps off the benches (${legs})${broken.length ? ': not ' + broken.slice(0, 6).join('; ') : ''}`);
    const spots = [];
    for (const lead of leadsFor(key)) {
      for (const step of lead.steps) if (step.do === 'find' && step.item?.pos) spots.push([`${lead.id}/${step.item.id}`, step.item.pos]);
      for (const [id, pr] of Object.entries(lead.props || {})) if (pr.pos) spots.push([`${lead.id}/${id}`, pr.pos]);
    }
    const spotMiss = spots.filter(([, q]) => !withinReach(place, q[0], q[1], 2.6)).map(([id]) => id);
    check(!spotMiss.length, `every side-lead item and prop is within reach (${spots.length})${spotMiss.length ? ': not ' + spotMiss.join(', ') : ''}`);
  }
}
for (const w of WORLDS) check(Object.values(PLACES).some(p => p.worldId === w.id), `${w.world} has a pixel map`);

/* ------------------------------------------------------------------ 4. the ship */
console.log('\nthe ship\n');
{
  const { ShipInterior } = await import('../src/three/ship.js');
  const ship = new ShipInterior(new THREE.Scene());
  const terms = ship.interactiveTerminals || [];
  for (const t of terms) {
    const s = STATIONS.find(x => x.id === t.id);
    if (!s) { check(false, `station ${t.id} is on the pixel deck`); continue; }
    const near = Math.hypot(s.at[0] - t.pos[0], s.at[1] - t.pos[2]) < 0.05;
    const route = s.route === null ? t.route === '#/bridge' : s.route === t.route;
    check(near && route, `station ${t.id}: same spot and same screen as the 3D terminal`);
  }
  check(STATIONS.length === terms.length, `the deck has the 3D ship's ${terms.length} stations, no more`);
  const deck = places.ship;
  if (deck) {
    for (const s of STATIONS) {
      // Floor within reach less 0.4 m, so [E] lights up a step before the player is pressed against the console.
      const r = STATION_REACH - 0.4;
      const ok = withinReach(deck, s.at[0], s.at[1], r) && findPath(deck, deck.spawn[0], deck.spawn[1], ...(deck.nearestWalkable(s.at[0], s.at[1], r) || [1e3, 1e3]));
      check(Boolean(ok), `station ${s.id} can be walked to, with floor ${r.toFixed(1)} m from its console`);
    }
  }
  ship.dispose?.();
}

/* ------------------------------------------------------------------ 5. the star map */
console.log('\nthe star map\n');
{
  const G = await import('../src/ui/galaxy-map.js');
  const { EPISODES } = await import('../src/story/saga.js');
  const list = WORLDS.map(w => ({ id: w.id, act: EPISODES[w.id]?.act || 'act1', name: w.world }));
  const a = G.layoutSystems(list, 'avalon-pixel'), b = G.layoutSystems(list, 'avalon-pixel');
  check(a.every((n, i) => n.x === b[i].x && n.y === b[i].y), 'the layout is the same on every visit');
  for (const W of [320, 360, 480]) {
    const H = Math.round(W * 0.7);
    const k = Math.min((W - 12) / G.GALAXY_W, (H - 12) / G.GALAXY_H);
    const r = Math.max(3, Math.round(16 * k));
    let min = Infinity;
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) min = Math.min(min, Math.hypot(a[i].x - a[j].x, a[i].y - a[j].y) * k);
    check(min >= 2 * r + 3, `at ${W} px across no two planets touch (closest ${min.toFixed(1)} px, planets ${2 * r} px)`);
    const off = a.filter(n => n.x * k < r + 2 || n.y * k < r + 2 || n.x * k > G.GALAXY_W * k - r - 2 || n.y * k > G.GALAXY_H * k - r - 2);
    check(!off.length, `at ${W} px every planet is fully on the chart`);
    const wide = list.filter(n => textWidth(n.name) > W - 4);
    check(!wide.length, `at ${W} px every world's name fits across the chart`);
  }
  const fontSrc = readFileSync(src('pixel/font.js'), 'utf8');
  const glyphs = new Set([...fontSrc.matchAll(/^\s+(?:([A-Z0-9])|'(.)'): '/gm)].map(m => m[1] || m[2]));
  for (const m of fontSrc.matchAll(/\b([A-Z0-9]): '\d{15}'/g)) glyphs.add(m[1]);
  for (const m of fontSrc.matchAll(/'(.)': '\d{15}'/g)) glyphs.add(m[1]);
  const missing = new Set();
  for (const n of list) for (const ch of n.name.toUpperCase()) if (!glyphs.has(ch)) missing.add(ch);
  check(!missing.size, `every world name is in the bitmap font${missing.size ? ': missing ' + [...missing].join(' ') : ''}`);
}

/* ------------------------------------------------------------------ 6. cheap by construction */
console.log('\ncost\n');
{
  const seen = new Set();
  const reachesThree = [];
  const walk = (file, from) => {
    if (seen.has(file.href)) return;
    seen.add(file.href);
    let text;
    try { text = readFileSync(file, 'utf8'); } catch { return; }
    for (const m of text.matchAll(/^\s*import\s+(?:[^'";]+\s+from\s+)?['"]([^'"]+)['"]/gm)) {
      const spec = m[1];
      const here = file.pathname.split('/src/')[1];
      if (spec === 'three' || spec.startsWith('three/')) { reachesThree.push(`${from} -> ${here} -> three`); continue; }
      if (!spec.startsWith('.')) continue;
      const next = new URL(spec, file);
      const rel = next.pathname.split('/src/')[1] || '';
      // The app shell (session, modal, ...) already carries the 3D stage in the main bundle; only the pixel code,
      // the crew data and the 3D world data it reads are held to this.
      if (/^(pixel|npc|three)\//.test(rel) && !rel.endsWith('.json')) walk(next, from);
    }
  };
  const dir = src('pixel/');
  for (const f of readdirSync(dir)) if (f.endsWith('.js')) walk(new URL(f, dir), f);
  check(!reachesThree.length, `nothing the pixel code reads imports three.js${reachesThree.length ? ': ' + reachesThree.slice(0, 4).join('; ') : ''}`);
  const grids = [];
  for (const [face, rows] of Object.entries(SPRITE_GRIDS.BODY)) grids.push([`body ${face}`, rows]);
  for (const [face, frames] of Object.entries(SPRITE_GRIDS.STRIDE)) frames.forEach((rows, i) => grids.push([`stride ${face} ${i}`, rows, SPRITE_GRIDS.BODY[face][0].length]));
  for (const [face, rows] of Object.entries(SPRITE_GRIDS.ATV)) grids.push([`ATV ${face}`, rows]);
  for (const [name, rows] of Object.entries(SPRITE_GRIDS.MARK)) grids.push([`marker ${name}`, rows]);
  for (const name of ['top', 'chart', 'chartDiagonal', 'side']) grids.push([`the Avalon, ${name}`, AVALON[name].rows]);
  grids.push(['the Avalon, turned', turnedRows(AVALON.top, 1).rows]);
  const ragged = grids.filter(([, rows, w]) => rows.some(r => r.length !== (w || rows[0].length))).map(([n]) => n);
  check(!ragged.length, `every sprite grid is rectangular (${grids.length})${ragged.length ? ': not ' + ragged.join(', ') : ''}`);
}

/* ------------------------------------------------------------------ Thornmere's country */
console.log('\nThornmere: tracks, gates and the ATV\n');
if (places.thornmere) {
  const { thornmereMap } = await import('../src/pixel/thornmere.js');
  const { GATES, REGIONS, RIDE, trackAt } = await import('../src/three/thornmere/map-plan.js');
  const raw = readFileSync(src('pixel/maps/thornmere.json'), 'utf8');
  const { data } = world3dFor('unit13');
  const gatesAt = open => Object.fromEntries(REGIONS.map(r => [r.id, { open, line: 'SHUT' }]));
  const wide = decodePlace(JSON.parse(raw)), shut = decodePlace(JSON.parse(raw));
  const on = thornmereMap(wide, gatesAt(true)), off = thornmereMap(shut, gatesAt(false));
  for (const place of [wide, shut]) standShip(place, shipOn('thornmere'));
  const spawn = xz(data.spawn.pos);
  const out = data.sites.filter(s => s.region), at = s => xz(s.approachPos);
  const due = REGIONS.filter(r => r.built).reduce((n, r) => n + r.plan.STATIONS.length, 0);
  check(out.length === due, `every finished region has all its stations on the map (${out.length} of ${due})`);
  const walks = (place, s, from = spawn) => { const g = place.nearestWalkable(...at(s), 2.6); return g && findPath(place, ...from, ...g); };
  const lost = data.sites.filter(s => !walks(wide, s)).map(s => s.id);
  check(!lost.length, `every station (${data.sites.length}) is reached on foot with the gates open${lost.length ? ': not ' + lost.join(', ') : ''}`);
  const loose = out.filter(s => walks(shut, s)).map(s => s.id);
  check(!loose.length, `no region station is reached with its gate shut${loose.length ? ': ' + loose.join(', ') : ''}`);
  const { ride } = on;
  const from = on.arrival, ahead = from[1] - ride.z;
  check(wide.walkable(...from) && Math.hypot(from[0] - spawn[0], from[1] - spawn[1]) < 20 && findPath(wide, ...from, ...spawn), 'a player arrives at the foot of the ship\'s ramp, on the walk');
  check(ride.fits(ride.x, ride.z) && ahead > 4 && ahead < 9 && Math.abs(ride.x - from[0]) < 2.5, `the ATV waits just ahead of them (${ahead.toFixed(1)} m), where it fits`);
  const been = new Uint8Array(wide.w * wide.h), todo = [wide.cellAt(ride.x, ride.z)]; been[todo[0]] = 1;
  while (todo.length) { const k = todo.pop(); for (const n of [k + 1, k - 1, k + wide.w, k - wide.w]) if (!been[n] && !ride.closed(n)) { been[n] = 1; todo.push(n); } }
  const drives = s => { const [x, z] = at(s); for (let u = -24; u <= 24; u += wide.cell) for (let v = -24; v <= 24; v += wide.cell) if (Math.hypot(u, v) <= 24 && been[wide.cellAt(x + u, z + v)]) return true; return false; };
  const stuck = out.filter(s => !drives(s)).map(s => s.id);
  check(!stuck.length, `the ATV gets within a short walk of every region station${stuck.length ? ': not ' + stuck.join(', ') : ''}`);
  // Driven by the clock the game drives it by: up to speed on the track, a walk's pace off it.
  const p = { x: GATES[0].x, z: GATES[0].z, face: 'up' };
  let v = 0; for (let i = 0; i < 180; i++) v = ride.speed(1 / 60, true, p);
  const track = v; for (let i = 0; i < 180; i++) v = ride.speed(1 / 60, true, { x: 0, z: 46 });
  check(track === RIDE.track && (trackAt(0, 46)?.d < 3.4 || v === RIDE.off), `it goes at the 3D ATV's speeds (${track} m/s on a track, ${v} off)`);
  const alone = { x: out[0].approachPos[0], z: out[0].approachPos[2] }; ride.on = false; ride.update(0, alone);
  const d = Math.hypot(ride.x - alone.x, ride.z - alone.z);
  check(d > 40 && d < 90 && ride.fits(ride.x, ride.z), `left far behind, it is brought to a track near the player, out of view (${d.toFixed(0)} m off)`);
  const adrift = data.sites.filter(s => { const g = on.toward(s.id, { x: spawn[0], z: spawn[1] }); return !g || !withinReach(wide, g.x, g.z, 1.5); }).map(s => s.id);
  check(!adrift.length, `the chevron points along the walk to every station${adrift.length ? ': not ' + adrift.join(', ') : ''}`);
  check(off.targets().filter(t => !t.act && t.label === 'SHUT').length === GATES.length, `every shut gate says what opens it (${GATES.length})`);
  // Painted in pieces it is the same picture as painted whole.
  const a = paintPixels(wide, 2, { i0: 128, j0: 700, i1: 256, j1: 828 }), b = paintPixels(wide, 2, { i0: 100, j0: 690, i1: 300, j1: 840 });
  let odd = 0; for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) if (a.data[(y * a.width + x) * 4] !== b.data[((y + 20) * b.width + x + 56) * 4]) odd++;
  check(odd === 0, 'a piece of the map is painted the same whichever piece it is part of');
}

/* ------------------------------------------------------------------ 7. readable and quick */
console.log('\nreadable and quick\n');
{
  // The floor must stand out from what blocks it, or the player cannot see where to go.
  const lum = (d, p) => 0.2126 * d[p] + 0.7152 * d[p + 1] + 0.0722 * d[p + 2];
  for (const [key, place] of Object.entries(places)) {
    const cp = key === 'ship' ? 4 : 2;
    const { data, width } = paintPixels(place, cp);
    let fl = 0, fn = 0, bl = 0, bn = 0;
    for (let j = 0; j < place.h; j++) for (let i = 0; i < place.w; i++) {
      const p = ((j * cp + (cp >> 1)) * width + i * cp + (cp >> 1)) * 4;
      if (place.walk[j * place.w + i]) { fl += lum(data, p); fn++; } else { bl += lum(data, p); bn++; }
    }
    const ratio = (fl / fn + 5) / (bl / bn + 5);
    check(ratio >= 1.4, `${key}: the floor is lighter than what blocks it (${ratio.toFixed(2)} times; at least 1.4)`);
  }

  // Every name drawn on a map is in the font, and no two on one map overlap.
  const missingIn = texts => [...new Set(texts.join('').toUpperCase())].filter(c => !GLYPH_SET.has(c));
  const overlaps = (labels, pxPerM, sprites = []) => {
    const boxes = [...labels.map(l => ({ t: l.text, ...labelBox(l, pxPerM) })), ...sprites.map((sp, i) => ({ t: `sprite ${i}`, ...spriteBox(sp, pxPerM) }))];
    const hits = [];
    for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) {
      const A = boxes[a], B = boxes[b];
      if (a >= labels.length && b >= labels.length) continue;
      if (A.x0 < B.x1 && B.x0 < A.x1 && A.y0 < B.y1 && B.y0 < A.y1) hits.push(`${A.t} / ${B.t}`);
    }
    return hits;
  };
  const deckLabels = DECK_LABELS;
  const deckMiss = missingIn(deckLabels.map(l => l.text));
  check(!deckMiss.length, `every room and station name aboard is in the font${deckMiss.length ? ': missing ' + deckMiss.join(' ') : ''}`);
  const deckHits = overlaps(deckLabels, 16, CONSOLES);
  check(!deckHits.length, `no name on the deck overlaps another or a console${deckHits.length ? ': ' + deckHits.join('; ') : ''}`);

  for (const w of WORLDS) {
    const w3d = world3dFor(w.id);
    if (!w3d) continue;
    const raw = [];
    for (const q of w.quests) {
      const site = w3d.siteForQuest(q.id);
      if (site && site.built !== false) raw.push({ x: site.pos[0], z: site.pos[2], text: shortName(site.label), lift: 22 });
      else if (q.arena === 'boss' && w3d.data?.arena?.player) { const p = xz(w3d.data.arena.player); raw.push({ x: p[0], z: p[1], text: shortName(q.title), lift: 22 }); }
    }
    // Thornmere's stations are held to it before they open, with the names its gates carry.
    if (w.id === 'unit13') {
      raw.length = 0;
      for (const s of w3d.data.sites) raw.push({ x: s.pos[0], z: s.pos[2], text: shortName(s.label), lift: 22 });
      const { GATES, regionOf } = await import('../src/three/thornmere/map-plan.js');
      for (const g of GATES) raw.push({ x: g.x, z: g.z, text: regionOf(g.region).name, lift: 16 });
    }
    const labels = placeLabels(raw, 4);
    const miss = missingIn(labels.map(l => l.text));
    const hits = overlaps(labels, 4);
    const far = labels.filter((l, i) => Math.abs(l.lift - raw[i].lift) > 21).map(l => l.text);
    check(!miss.length && !hits.length && !far.length, `${w.world}: bench names are in the font, do not overlap and stay over their benches${miss.length ? '; missing ' + miss.join(' ') : ''}${hits.length ? '; ' + hits.join('; ') : ''}${far.length ? '; moved too far: ' + far.join(', ') : ''}`);
  }
  {
    const er = JSON.parse(readFileSync(src('three/world-data/erebus.json'), 'utf8'));
    const hits = overlaps(placeLabels(er.sites.map((s, i) => ({ x: s.pos[0], z: s.pos[2], text: String(i + 1), lift: 24 })), 4), 4);
    check(!hits.length, `Erebus: no two pylon numbers overlap${hits.length ? ': ' + hits.join('; ') : ''}`);
  }

  // Walking speed: slowed to three quarters on 2026-12-27, when the owner found it much too fast. Neither faster nor slower than that again.
  const num = (file, re) => Number((readFileSync(src(file), 'utf8').match(re) || [])[1]);
  const fps3d = num('three/fps-controls.js', /this\.walkSpeed = ([\d.]+)/);
  const deck = num('pixel/ship-deck.js', /speed: ([\d.]+)/);
  const world = num('pixel/world-walk.js', /speed: ([\d.]+)/);
  const near = (a, b) => Math.abs(a - b) <= b * 0.1;
  check(near(fps3d, 5.7), `3D walking speed is about 5.7 m/s (${fps3d})`);
  check(near(deck, 3.2) && near(world, 6.75), `pixel walking speeds are about 3.2 m/s aboard and 6.75 m/s on a world (${deck}, ${world})`);
  const { RIDE } = await import('../src/three/thornmere/map-plan.js');
  const run3d = num('three/fps-controls.js', /this\.sprintSpeed = ([\d.]+)/) * 0.8, runFlat = num('pixel/world-walk.js', /runSpeed: ([\d.]+)/);
  check(RIDE.off >= 1.9 * run3d && RIDE.off >= 1.3 * runFlat && RIDE.track >= 2 * runFlat, `the ATV is much faster than running, on a track and off it (${RIDE.track}, ${RIDE.off} m/s; running ${run3d.toFixed(1)} in 3D, ${runFlat} on the pixel map)`);
  // The walking avatar must not blur: it holds one screen pixel while the map scrolls under it, every game
  // pixel is a whole number of device pixels, and the legs change pose slowly enough to read.
  const { cameraFor, pixelScale, STRIDE_MS } = await import('../src/pixel/game.js');
  let rocks = 0;
  for (let px = 200; px < 260; px += 0.137) {
    const [cx, cy] = cameraFor(px, px * 0.7, 321, 241, 800, 800);
    if (Math.round(px) - cx !== 160 || Math.round(px * 0.7) - cy !== 120) rocks++;
  }
  check(!rocks, `the avatar holds its screen pixel while walking (${rocks} frames off)`);
  const uneven = [];
  for (const dpr of [1, 1.25, 1.5, 1.75, 2, 2.25, 3]) for (const fit of [1.3, 2.7, 4.2, 5.9]) {
    const sc = pixelScale(fit, dpr);
    if (Math.abs(sc * dpr - Math.round(sc * dpr)) > 1e-9 || sc > fit + 1e-9 && sc * dpr > 1) uneven.push(`${dpr}x/${fit}`);
  }
  check(!uneven.length, `a game pixel is a whole number of device pixels at every common display scaling${uneven.length ? ': not ' + uneven.join(', ') : ''}`);
  check(STRIDE_MS.walk >= 100 && STRIDE_MS.run >= 100, `the legs change pose at most 10 times a second (${STRIDE_MS.walk} / ${STRIDE_MS.run} ms)`);
  const frameMs = readFileSync(src('pixel/game.js'), 'utf8').match(/const FRAME_MS = 1000 \/ (\d+)/);
  check(frameMs && Number(frameMs[1]) >= 60, `the walk draws at 60 frames a second (${frameMs ? frameMs[1] : '?'})`);
}

/* ------------------------------------------------------------------ 8. wired */
console.log('\nwiring\n');
{
  const wired = [
    ['screens/bridge.js', 'mountShipDeck'],
    ['screens/starmap.js', 'mountPixelStarMap'],
    ['screens/learn-world.js', 'mountLearnWorldWalk'],
    ['three/tier.js', "'pixel-mode'"]
  ];
  for (const [file, name] of wired) check(readFileSync(src(file), 'utf8').includes(name), `${file} uses ${name}`);
  check(readFileSync(new URL('../index.html', import.meta.url), 'utf8').includes('pixel.css'), 'index.html links pixel.css');
  const stageSrc = readFileSync(src('three/stage.js'), 'utf8');
  const t1Block = stageSrc.match(/applyTierSettings\(tier\)\s*\{\s*if \(tier === "T1"\)\s*\{([\s\S]*?)return;\s*\}/);
  check(Boolean(t1Block && t1Block[1].includes('this.fpsControls.enabled = false')), 'stage.js disables 3D fpsControls when switching to 3D Off (T1)');
  const onInteractBlock = stageSrc.match(/this\.fpsControls\.onInteract\s*=\s*\(\)\s*=>\s*\{([\s\S]*?)\};/);
  check(Boolean(onInteractBlock && onInteractBlock[1].includes('tierManager.is3D()')), 'stage.js guards 3D [E] onInteract when 3D is Off');
  const gameSrc = readFileSync(src('pixel/game.js'), 'utf8');
  const onKeyDownBlock = gameSrc.match(/function onKeyDown\(e\)\s*\{([\s\S]*?)if \(dialogOpen\(\)\)/);
  check(Boolean(onKeyDownBlock && onKeyDownBlock[1].includes('canvas.isConnected')), 'pixel/game.js ignores keys once its canvas is disconnected');
}

console.log(failed ? `\n${failed} pixel check(s) failed\n` : '\nall pixel checks passed\n');
process.exit(failed ? 1 : 0);
