/**
 * world-walk.js — A world on foot at 3D Off: the Learn worlds and Erebus (the Charge Gardens).
 *
 * The ground is the world's baked map (`places.js`, `tools/gen-pixel-maps.mjs`); where things stand is the
 * world's own JSON, the same file the 3D world is built from. Benches are worked by walking up to them, as
 * in 3D ("Work at Bench 3 - ..."); a lamp stands over the next one, a tick over each finished one and a lock
 * over each that is still sealed, and an amber chevron at the screen's edge points to the next one while it
 * is out of view. The Avalon stands where it lands in 3D: walk to the foot of its stair, or tap it, to go back aboard.
 */
import { mountPixelGame } from './game.js';
import { placeForWorld } from './places.js';
import { PixelCrew } from './crew.js';
import { PixelDamage, PixelIntro } from './intro-scene.js';
import { marker } from './sprites.js';
import { shipOn, standShip, shipStanding } from './avalon.js';
import { placeLabels } from './font.js';
import { world3dFor, thornmereGates } from '../learn/worlds3d.js';
import { isQuestComplete } from '../learn/progress.js';
import { benchKeys, benchFor, benchStatus, nextBench, sealedLine } from '../learn/chamber/stations.js';
import { openLineCard } from '../ui/npc-card.js';
import erebusData from '../three/world-data/erebus.json' with { type: 'json' };
import { stripMath } from '../ui/math-strip.js';
import { thornmereMap } from './thornmere.js';

/** True when this Learn world (or 'erebus') has a baked map to walk. */
export function hasPixelWorld(worldId) {
  return Boolean(placeForWorld(worldId));
}

const LAST_SITE = 'avalon_learn_last_site';

const toBridge = () => { window.location.hash = '#/bridge'; };

const xz = p => [p[0], p[p.length - 1]];

/** A walk mount that waits for its map, and gives up quietly if the player left first. */
async function mountWhenLoaded(host, key, build) {
  let place;
  try {
    place = await (await import('./map-load.js')).loadPlace(key);
  } catch (err) {
    console.error('Pixel map failed to load:', err);
    host.innerHTML = '<p class="px-error">This map could not be loaded. Reload the page to try again.</p>';
    return null;
  }
  if (!host.isConnected) return null;
  return build(place);
}

/** Going back aboard: from the foot of the stair, or by tapping any of the ship. */
const boarding = ship => ({ x: ship.foot[0], z: ship.foot[1], reach: 3.5, covers: ship.covers, label: 'Board the Avalon', act: toBridge });
const shipLabel = ship => ({ x: ship.x, z: ship.box.minZ, text: 'Avalon', lift: 4 });

/** What a bench is called on the map: 'Bench 7 - Photoelectron Spectroscopy' -> 'Bench 7' (the prompt gives the rest). */
export function shortName(label) {
  return String(label).split(/\s+[-–]\s+/)[0];
}

/**
 * Walk a Learn world. `host` is the element the game fills; `openBench(questId)` opens a bench (the caller
 * routes to it).
 */
export function mountLearnWorldWalk(host, world, { openBench }) {
  const key = placeForWorld(world.id);
  const w3d = world3dFor(world.id);
  const data = w3d?.data || {};
  let fromSite = null;
  try { fromSite = sessionStorage.getItem(LAST_SITE); sessionStorage.removeItem(LAST_SITE); } catch (e) { /* private mode */ }

  return mountWhenLoaded(host, key, place => {
    const benches = [];
    for (const q of world.quests) for (const bench of benchKeys(q)) {
      const site = w3d?.siteForQuest(bench);
      if (site && site.built !== false) {
        benches.push({ quest: q, key: bench, site, at: xz(site.approachPos || site.pos), plate: xz(site.pos), label: stripMath(site.label) });
      } else if (q.arena === 'boss' && data.arena?.player) {
        const p = xz(data.arena.player);
        benches.push({ quest: q, key: bench, site: null, at: p, plate: p, label: stripMath(q.title) });
      }
    }

    let spawn = xz(data.spawn?.pos || data.spawn || place.spawn);
    let face = 'up';
    const back = fromSite && benches.find(b => b.site?.id === fromSite);
    const ship = shipOn(key);
    const country = key === 'thornmere' ? thornmereMap(place, thornmereGates()) : null;
    if (country) spawn = country.arrival;
    standShip(place, ship);
    if (!place.walkable(...spawn)) spawn = ship.foot;   // arriving where the ship now stands is arriving down its stair
    if (back) { spawn = back.at; face = 'up'; }
    const damage = new PixelDamage(key, place, [xz(data.spawn?.pos || data.spawn || place.spawn), ...benches.map(b => b.at), ship.foot]);
    const crew = new PixelCrew(place, key, data, [...damage.items.values()].filter(e => e.solid).map(e => ({ x: e.x, z: e.z, radius: e.r })));
    crew.syncCarry();
    let game = null;
    const intro = new PixelIntro(place, crew, damage, world.id, () => game);

    const shutLine = b => {
      const station = sealedLine(world, b.key);
      if (station) return station;
      if (b.quest.arena === 'boss') return `Opens once every bench on ${world.world} is finished.`;
      const prev = world.quests.slice(0, b.quest.index).reverse().find(q => q.status === 'live' && !q.optional && !isQuestComplete(q));
      const prevBench = prev && benches.find(x => x.quest.id === prev.id);
      return prevBench ? `Opens once ${prevBench.label} is finished.` : 'Opens once the bench before it is finished.';
    };

    const open = b => {
      if (!['open', 'complete'].includes(benchStatus(world, b.key))) {
        openLineCard({ name: b.label, role: 'Sealed', lines: [shutLine(b)] });
        return;
      }
      if (b.site) { try { sessionStorage.setItem(LAST_SITE, b.site.id); } catch (e) { /* private mode */ } }
      // What happened here comes first, then the bench.
      if (intro.canPlay(b.key)) intro.play(b.key).then(() => { if (!gone) openBench(b.key); });
      else if (!intro.active) openBench(b.key);
    };
    let gone = false;

    const benchTargets = benches.map(b => ({
      x: b.at[0], z: b.at[1], hitX: b.plate[0], hitZ: b.plate[1], reach: 2.6,
      label: `Work at ${b.label}`, act: () => open(b)
    }));
    const aboard = boarding(ship);

    // Bench names over the benches (the prompt gives the full name), and the ship's above it; 4 px a metre.
    const names = placeLabels([
      ...benches.map(b => ({ x: b.plate[0], z: b.plate[1], text: shortName(b.label), lift: 22, b })),
      shipLabel(ship),
      ...(country ? country.names : [])
    ], 4);

    game = mountPixelGame(host, {
      place, cellPx: 2, spawn, face, speed: 6.75, runSpeed: 11.25,
      ariaLabel: `${world.world}. Arrow keys or WASD walk, E works at the bench in front of you.`,
      ride: country?.ride,
      targets: () => [...benchTargets, aboard, ...crew.targets(), ...(country ? country.targets() : [])],
      sprites: t => {
        const out = [...damage.sprites(), ...crew.sprites(), ...intro.sprites()];
        if (country) out.push(...country.sprites());
        out.push(shipStanding(ship));
        if (intro.view()) return out;
        const next = nextBench(world);
        for (const b of benches) {
          const st = benchStatus(world, b.key);
          let img = null;
          if (st === 'complete') img = marker('tick');
          else if (next && b.key === next) { if (Math.floor(t / 700) % 2 === 0) img = marker('lamp'); }
          else if (st === 'locked') img = marker('lock');
          if (img) out.push({ x: b.plate[0], z: b.plate[1], img, lift: 10, layer: 2 });
        }
        return out;
      },
      labels: () => {
        const next = nextBench(world);
        return names.map(l => ({ ...l, color: l.b ? (next && l.b.key === next ? '#f5b742' : '#dcd6cc') : '#cca56e' }));
      },
      guide: () => {
        const next = nextBench(world);
        const b = next && benches.find(x => x.key === next);
        if (b?.site && country) return country.toward(b.site.id, country.ride.player);
        return b ? { x: b.plate[0], z: b.plate[1] } : null;
      },
      blocked: (x, z) => damage.blocks(x, z),
      view: () => intro.view(),
      update: (dt, player) => { damage.update(dt); crew.update(dt, player); intro.update(dt); },
      onDispose: () => { gone = true; intro.dispose(); crew.dispose(); }
    });
    // For `tools/intro-shots.mjs --flat`.
    if (import.meta.env?.DEV) { window.__pixelIntro = intro; window.__pixelPlayIntro = q => intro.play(q); }

    /** Stand the player at a bench (for the Quests list) and open it. */
    game.openFromList = questId => {
      const q = world.quests.find(x => x.id === questId);
      const b = benches.find(x => x.key === (q ? benchFor(q) : questId));
      if (!b) return false;
      if (!country?.shutIn(b.site)) game.teleport(b.at[0], b.at[1], 'up');
      open(b);
      return true;
    };
    return game;
  });
}

/* ------------------------------------------------------------------ Erebus */

let lastPylon = null;

/**
 * Walk the Charge Gardens. `cleared()` is how many pylons are lit; `nextIdx()` the stage the next pylon
 * opens (the tutorial is -1); `deploy(idx)` opens a stage.
 */
export function mountErebusWalk(host, { cleared, nextIdx, deploy }) {
  const sites = erebusData.sites || [];
  const lander = (erebusData.landmarks || []).find(l => l.asset === 'lander');
  return mountWhenLoaded(host, 'erebus', place => {
    const ship = shipOn('erebus');
    standShip(place, ship);
    const spawn = lastPylon != null && sites[lastPylon] ? xz(sites[lastPylon].approachPos || sites[lastPylon].pos) : xz(erebusData.spawn.pos);
    const targets = sites.map((s, i) => {
      const at = xz(s.approachPos || s.pos), plate = xz(s.pos);
      return {
        x: at[0], z: at[1], hitX: plate[0], hitZ: plate[1], reach: 2.6,
        label: `Deploy chamber at ${s.label}`,
        act: () => {
          const lit = cleared();
          if (i > lit) {
            openLineCard({ name: s.label, role: 'Dark', lines: [`This pylon lights once pylon ${lit + 1} is lit.`] });
            return;
          }
          lastPylon = i;
          deploy(i < lit ? i : nextIdx());
        }
      };
    });
    targets.push(boarding(ship));
    // The survey lander by the first pylon goes back up to the ship, as in 3D.
    if (lander) {
      const p = xz(lander.pos);
      targets.push({ x: p[0], z: p[1], reach: 8, label: 'Board the survey lander', act: toBridge });
    }
    const names = placeLabels([
      ...sites.map((s, i) => ({ x: s.pos[0], z: s.pos[2], text: String(i + 1), lift: 24, i })),
      shipLabel(ship),
      ...(lander ? [{ x: lander.pos[0], z: lander.pos[2], text: 'Survey lander', lift: 30 }] : [])
    ], 4);
    return mountPixelGame(host, {
      place, cellPx: 2, spawn, face: 'up', speed: 6.75, runSpeed: 11.25,
      ariaLabel: 'The Charge Gardens. Arrow keys or WASD walk, E deploys the chamber at the pylon in front of you.',
      targets: () => targets,
      sprites: t => {
        const lit = cleared();
        const out = [shipStanding(ship)];
        sites.forEach((s, i) => {
          const p = xz(s.pos);
          let img = null;
          if (i < lit) img = marker('tick');
          else if (i === lit && Math.floor(t / 700) % 2 === 0) img = marker('lamp');
          if (img) out.push({ x: p[0], z: p[1], img, lift: 12, layer: 2 });
        });
        return out;
      },
      labels: () => {
        const lit = cleared();
        return names.map(l => ({ ...l, color: l.i == null ? '#cca56e' : l.i === lit ? '#f5b742' : l.i < lit ? '#97bd58' : '#8c8376' }));
      },
      guide: () => {
        const lit = cleared();
        const s = sites[Math.min(lit, sites.length - 1)];
        return lit < sites.length && s ? { x: s.pos[0], z: s.pos[2] } : null;
      }
    });
  });
}
