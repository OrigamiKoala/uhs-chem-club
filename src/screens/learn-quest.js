/**
 * learn-quest.js — Host for one Learn quest.
 *
 * The host does four things and nothing else: check the gating, load the quest's
 * game module, give it a container and a context, and record what it reports.
 * Everything a player sees inside the frame belongs to the quest module.
 *
 * The host is also the wall between the Learn track and the campaign's XP rails.
 * It records stages and completions through `learn/progress.js` and the learn
 * endpoints, which pay nothing and never reach Standings.
 */

import { api } from '../api.js';
import { stage } from '../three/stage.js';
import { tierManager } from '../three/tier.js';
import { esc } from '../ui/layout.js';
import { renderMath } from '../ui/math.js';
import { getWorld, getQuest, loadQuestModule, ARENAS } from '../learn/curriculum.js';
import {
  isWorldOpen, isQuestOpen, isQuestComplete, questProgress, questRecord,
  markStage, markQuestComplete
} from '../learn/progress.js';
import { parseKey, benchStatus, benchFor, isBenchComplete, stationStart } from '../learn/chamber/stations.js';
import { canWalk, world3dFor, worldKeyFor } from '../learn/worlds3d.js';
import { setBenchSite } from '../learn/engine/bench-host.js';
import { benchIsBuilt } from '../learn/engine/instruments.js';
import { BossArena, BOSS_ARENA_SPOTS, setActiveBossArena } from '../learn/engine/boss-arena.js';
import { FlatArena } from '../learn/fight/flat.js';
import { holdLoading, runWithLoading } from '../ui/loading-screen.js';
import { worldThemeStyle } from '../learn/world-themes.js';

/** The mounted game, so a navigation can tear it down. */
let active = null;

/** Called by the router whenever it leaves a learn quest route. */
export function disposeLearnQuest() {
  if (!active) return;
  try {
    active.unsubTier?.();
  } catch (err) {
    console.error('Learn quest tier unsubscribe failed:', err);
  }
  try {
    active.bossArena?.dispose?.();
  } catch (err) {
    console.error('Boss arena dispose failed:', err);
  }
  try {
    active.mounted?.dispose?.();
  } catch (err) {
    console.error('Learn quest dispose failed:', err);
  }
  // Each step is guarded and `active` is always cleared: a fault in one of them must never leave the quest
  // standing, because the router calls this before every navigation and would fault on every one after it.
  try {
    if (stage.mode === 'quest') stage.exitQuestScene();
  } catch (err) {
    console.error('Leaving the quest scene failed:', err);
  }
  try { stage.clearArenaBench?.(); } catch (err) { console.error('Taking the arena table down failed:', err); }
  document.body.classList.remove('bench-deployed');
  // Whatever stood the walk down, give it back. The router calls this on every
  // navigation away from a quest route, including back out onto the flat.
  try { stage.setWalkSuspended?.(false); } catch (err) { console.error('Restoring the walk failed:', err); }
  setBenchSite(null);
  active = null;
}

function shell({ world, quest, body, inWorld, overWorld }) {
  const mod = inWorld ? ' learn-quest-inworld' : (overWorld ? ' learn-quest-overworld' : ' learn-quest-2d');
  return `
    <div class="screen-container m-screen m-learn-quest${mod}" data-world="${esc(world.id)}" style="${esc(worldThemeStyle(world.id))}">
      <div class="learn-host-bar plate">
        <a href="#/learn/${esc(world.id)}" class="btn-secondary learn-host-back m-tap" style="text-decoration: none;">Leave Bench</a>
        <div class="learn-host-id">
          <span class="eyebrow">${esc(world.world)} · ${esc(world.unit)}</span>
          <span class="learn-host-title">${renderMath(quest.title)}</span>
          ${(quest.beyondAp || world.beyondAp) ? '<span class="tag tag-dim" style="font-size: var(--fs-label); padding: 1px 5px; margin-left: 0.5rem;">Beyond AP</span>' : ''}
        </div>
      </div>
      <div id="learn-quest-mount" class="learn-quest-mount">${body || ''}</div>
    </div>
  `;
}

/** Shown for a quest that is charted but has no game module yet. */
function buildPlate(world, quest) {
  return `
    <section class="glass-panel learn-build-plate">
      <h2 class="section-title">${renderMath(quest.title)}</h2>
      <p class="page-sub">${renderMath(quest.line)}</p>
      <div class="learn-build-note">
        <span>Coming soon.</span>
      </div>
    </section>
  `;
}

export function renderLearnQuest(container, params = {}) {
  disposeLearnQuest();

  const world = getWorld(params.worldId);
  if (!world) {
    window.location.hash = '#/learn';
    return;
  }

  // A chamber site is opened at one of its stations (`s1-basics@3`); its plain id means the station its next section is worked at.
  const key = parseKey(params.questId);
  const quest = getQuest(world.id, key.questId);
  const chamber = quest?.arena === 'chamber' || quest?.play === 'chamber';
  const lab = quest?.play === 'lab'; // a laboratory quest (`learn/lab/`) fills the glass with its own bench, as a chamber does with its molecule
  const own = chamber || lab;
  if (!quest || !isWorldOpen(world)) {
    window.location.hash = `#/learn/${world.id}`;
    return;
  }

  // A quest that is sealed behind the one before it is never mounted. The world
  // screen is the only place that decides what a player may open.
  if (!isQuestOpen(world, quest) && !isQuestComplete(quest)) {
    window.location.hash = `#/learn/${world.id}`;
    return;
  }
  const bench = chamber ? (key.station === null ? benchFor(quest) : params.questId) : quest.id; // a finale's is its plain id: it is one fight at one place
  if (chamber && !['open', 'complete'].includes(benchStatus(world, bench))) {
    window.location.hash = `#/learn/${world.id}`;
    return;
  }

  // On a world that is built as a place, the player is put in front of the site
  // either way. What differs is the instrument: a bench that is BUILT keeps the
  // world behind the frame and bolts its screens to the bench, while a bench
  // that is DRAWN — the sampler scope, which is a microscope — is worked as a
  // page, because there is nothing in the world to stand the picture against.
  // A quest charted on a walkable world before its site has been laid out is played
  // the way a quest on an unwalkable world is (Kettle's `q1-recipe`): its bench
  // builds its own room. Entering the world with nothing to stand at would leave a
  // built instrument with no plate to deploy onto.
  const walkable = canWalk(world.id);
  if (!walkable) setBenchSite(null);
  // Configure learn quest frame to use 2D overlay (`learn-quest-overworld`) in T4 rather than deploying into CSS3D in-world bench panels
  const inWorld = false;
  const isBoss = quest.arena === 'boss';
  const bossSpot = isBoss ? BOSS_ARENA_SPOTS[quest.id] : null;
  // A finale played in the chamber brings its own body (`learn/chamber/foe.js`), so its arena needs neither a table nor a boss of its own.
  const tableFight = bossSpot && !chamber;
  let bossArena = null;
  // At 3D Off there is no arena to stand in: the bench keeps its foe plate, and the assaults come as the pixel game (`learn/fight/flat.js`).
  if (!walkable && bossSpot && !chamber && quest.status === 'live') { bossArena = new FlatArena(bossSpot); setActiveBossArena(bossArena); }
  if (walkable) {
    stage.setWorldWaypoint(null);
    const w3d = world3dFor(world.id);
    if (bossSpot) w3d?.enter(stage, null, bossSpot.playerPos, bossSpot.lookAtPos); // leaving the fight finds the player here
    if (bossSpot && !tableFight) setBenchSite(null);
    else if (bossSpot) {
      // The fight is played over a table stood in the arena, between the player and the boss, so the boss is in the glass
      // while the table is worked (`three/arena-table.js`). It is registered as this quest's bench; the tabletop deploys onto it.
      stage.setArenaBench(quest.id, bossSpot);
      setBenchSite(quest.id);
      bossArena = new BossArena(stage, bossSpot);
    } else {
      const site = w3d?.siteForQuest(bench);
      if (site) {
        w3d.enter(stage, site.id);
        // A chamber or a laboratory fills the glass, so nothing is deployed onto the site's own bench.
        setBenchSite(own ? null : quest.id);
        // Remembered so that stepping back out of the bench returns the player to
        // the site rather than to the pad they landed on.
        try { sessionStorage.setItem('avalon_learn_last_site', site.id); } catch (e) {}
      } else {
        w3d?.enter(stage, null);
        setBenchSite(null);
      }
    }
    w3d.syncProgress(stage, k => isBenchComplete(world, k));
    // A DRAWN bench brings a page, not a scene: there is nothing in the world
    // to stand at, so the walk goes down or W would step off the bench. A BUILT
    // bench is a real object on real ground, and the player keeps their feet —
    // W/A/S/D repositions them at it, which is how they get a different angle
    // on a well instead of waiting for the camera to be adjusted for them.
    // A boss's table is a real bench on real ground like any other (`setArenaBench`), so its player keeps their feet too.
    stage.setWalkSuspended?.(!benchIsBuilt(quest.id));

    /* THE BRIEFING MUST NOT BLACK OUT THE BENCH.
       A modal on this product paints a near-opaque scrim over the whole glass,
       which is right for a dialog over a page and wrong over an instrument the
       player is being told to look at: the transmission that says "read the
       needle on all four" was itself hiding all four. With a bench standing in
       the world, the transmission docks down one side and lets the light
       through, and `fitDeployedAim` slides the bench out from behind it. */
    if (benchIsBuilt(quest.id)) document.body.classList.add('bench-deployed');
    else document.body.classList.remove('bench-deployed');
  }

  container.innerHTML = own && quest.status === 'live'
    ? `<div class="screen-container m-screen m-learn-quest ${lab ? 'm-lab' : 'm-chamber'}" data-world="${esc(world.id)}"><div id="learn-quest-mount"></div></div>`
    : shell({ world, quest, body: '', inWorld: false, overWorld: walkable });
  const mountPoint = container.querySelector('#learn-quest-mount');

  if (quest.status !== 'live') {
    mountPoint.innerHTML = buildPlate(world, quest);
    return;
  }

  const prog = questProgress(quest);

  const ctx = {
    world,
    quest,
    stage: walkable ? stage : null,
    bossArena,
    stagesCleared: prog.cleared,
    isComplete: prog.complete,
    initialStage: params.initialStage,
    skipCaseOpen: Boolean(params.skipCaseOpen),
    onStageChange(i) {
      if (active && active.token === token) active.stageIndex = i;
    },

    /** One stage cleared. Local first; the server call is telemetry. */
    reportStage(stageIndex) {
      if (typeof stageIndex !== 'number') return;
      markStage(world.id, quest.id, stageIndex);
      api.learnStage(world.id, quest.id, stageIndex).catch(() => {});
    },

    /** The quest is finished. Idempotent — a replay records nothing new. */
    reportComplete() {
      markQuestComplete(world.id, quest.id);
      api.learnComplete(world.id, quest.id).catch(() => {});
    },

    exit() {
      window.location.hash = `#/learn/${world.id}`;
    }
  };

  if (own) {
    ctx.stage = tierManager.is3D() && stage.canvas ? stage : null;
    ctx.done = new Set(prog.complete ? Array.from({ length: quest.stageCount }, (_, i) => i) : questRecord(world.id, quest.id).stages);
    if (chamber) ctx.initialStage = params.initialStage ?? stationStart(quest, parseKey(bench).station ?? 0);
    else ctx.initialStage = params.initialStage ?? Math.max(0, Array.from({ length: quest.stageCount }, (_, i) => i).findIndex(i => !ctx.done.has(i)));
  }

  const token = {};
  const was3D = tierManager.is3D();
  const unsubTier = tierManager.subscribe(() => {
    const again = () => {
      if (!active || active.token !== token || tierManager.is3D() === was3D) return;
      const keepStage = typeof active.stageIndex === 'number' ? active.stageIndex : params.initialStage;
      renderLearnQuest(container, { ...params, initialStage: keepStage, skipCaseOpen: true });
    };
    // 3D turned on for the first time builds the renderer and fetches the world. A bench built before they are there has nothing to
    // stand on, or is lit without its room: black metal and flat glass.
    if (!was3D && tierManager.is3D() && (!stage.renderer || (canWalk(world.id) && !stage.worldLoaded(worldKeyFor(world.id))))) {
      runWithLoading(async () => { await stage._setupWebGL(); if (canWalk(world.id)) await stage.loadWorld(worldKeyFor(world.id)); again(); });
      return;
    }
    again();
  });
  active = { world: world.id, quest: quest.id, token, mounted: null, bossArena, stageIndex: params.initialStage, unsubTier };

  // A module is fetched on first visit, which on a slow connection is long
  // enough to read as a broken page. Say what is happening until it arrives.
  mountPoint.innerHTML = '<p class="lq-loading" role="status">Loading bench</p>';

  const failed = () => `
    <section class="glass-panel learn-build-plate">
      <div class="stage-error-banner">
        <span class="banner-body">Could not load this bench. Try again, or pick another quest.</span>
      </div>
    </section>
  `;

  // The loading plate, if the router put it up, stays up until the bench is mounted.
  holdLoading(loadQuestModule(quest).then(mod => {
    // The player may have navigated away while the module was in flight.
    if (!active || active.token !== token) return;
    if (!mod) {
      mountPoint.innerHTML = buildPlate(world, quest);
      return;
    }
    mountPoint.innerHTML = '';
    // A quest may build on words another world earned. Worlds are open, so a
    // player can arrive in any order: one line, linked, and nothing is gated by it.
    const builds = (Array.isArray(mod.BUILDS_ON) ? mod.BUILDS_ON : [])
      .map(key => {
        const [wid, qid] = String(key).split('/');
        const w = getWorld(wid);
        const q = w && getQuest(wid, qid);
        return q ? `<a href="#/learn/${esc(wid)}/${esc(qid)}">${esc(w.world)} &middot; ${renderMath(q.title)}</a>` : '';
      })
      .filter(Boolean);
    if (builds.length) {
      container.querySelector('.learn-host-id')
        ?.insertAdjacentHTML('beforeend', `<span class="learn-host-builds">Builds on: ${builds.join(', ')}</span>`);
    }
    try {
      active.mounted = mod.mount(mountPoint, ctx) || null;
      const extra = bossArena?.monster?.group ? [bossArena.monster.group] : [];
      // A chamber or a laboratory fetches its 3D view after it is mounted; the loading plate waits for it.
      return Promise.all([active.mounted?.ready, bossArena?.ready]).then(() => stage.warmActiveQuest?.(extra));
    } catch (err) {
      console.error(`Learn quest "${quest.key}" failed to mount:`, err);
      mountPoint.innerHTML = failed();
    }
  }).catch(err => {
    // A module that would not load (offline, a stale chunk after a deploy) is
    // the same fault to the player as one that would not mount.
    if (!active || active.token !== token) return;
    console.error(`Learn quest "${quest.key}" failed to load:`, err);
    if (typeof window !== 'undefined') {
      const msg = String(err?.message || err);
      if (msg.includes('dynamically imported module') || msg.includes('MIME type')) {
        const last = sessionStorage.getItem('avalon_chunk_reload');
        const now = Date.now();
        if (!last || now - parseInt(last, 10) > 10000) {
          sessionStorage.setItem('avalon_chunk_reload', String(now));
          window.location.reload();
          return;
        }
      }
    }
    mountPoint.innerHTML = failed();
  }));
}
