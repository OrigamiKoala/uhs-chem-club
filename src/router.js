/**
 * router.js — Hash-based client router for Avalon
 */

import { session } from './session.js';
import { stage } from './three/stage.js';
import { closeModal } from './ui/modal.js';
import { canWalk, world3dFor } from './learn/worlds3d.js';
import { getWorld, getQuest } from './learn/curriculum.js';
import { nextQuest } from './learn/progress.js';
import { benchStatus, parseKey } from './learn/chamber/stations.js';
import { soundscape } from './audio/soundscape.js';
import { gameMode } from './game-mode.js';

import { renderVoyageHud } from './screens/voyage.js';
import { renderStarMap as renderStarMapNow } from './screens/starmap.js';
import { trackPageView } from './analytics.js';
import { beginLoading, afterPaint, runWithLoading, isLoading } from './ui/loading-screen.js';
import { tierManager } from './three/tier.js';

/**
 * EVERY SCREEN'S CODE IS FETCHED WHEN IT IS FIRST SHOWN. The router used to import all of them, and with them the
 * bench engine, every bench kit and the cutscenes: most of the script a first visit downloaded
 * and compiled before anything was drawn. A screen here is a loader; `_drawRoute` waits for it (under the loading
 * plate) the first time, and the screens a signed-in player is likely to open next are fetched once the page is idle
 * (`prefetchScreens`).
 */
function screen(load, name) {
  const s = { fn: null, promise: null };
  s.load = () => s.promise || (s.promise = load().then(m => { s.fn = m[name]; return m; }, e => { s.promise = null; throw e; }));
  return s;
}
const renderLanding = screen(() => import('./screens/landing.js'), 'renderLanding');
const renderRegister = screen(() => import('./screens/register.js'), 'renderRegister');
const renderLogin = screen(() => import('./screens/login.js'), 'renderLogin');
const renderOnboarding = screen(() => import('./screens/onboarding.js'), 'renderOnboarding');
const renderBridge = screen(() => import('./screens/bridge.js'), 'renderBridge');
// The star map is in the first script: the ship's screens open from it, and it must never wait on the network.
const renderStarMap = { fn: renderStarMapNow, promise: Promise.resolve(), load: () => Promise.resolve() };
const renderLearn = screen(() => import('./screens/learn.js'), 'renderLearn');
const renderLearnWorld = screen(() => import('./screens/learn-world.js'), 'renderLearnWorld');
const renderDemo = screen(() => import('./screens/demo.js'), 'renderDemo');
const renderInventory = screen(() => import('./screens/inventory.js'), 'renderInventory');
const renderQuarters = screen(() => import('./screens/quarters.js'), 'renderQuarters');
const renderSettings = screen(() => import('./screens/settings.js'), 'renderSettings');
const renderAdmin = screen(() => import('./screens/admin.js'), 'renderAdmin');
const renderCaseFile = screen(() => import('./screens/casefile.js'), 'renderCaseFile');
const renderInbox = screen(() => import('./screens/inbox.js'), 'renderInbox');
const renderDrills = screen(() => import('./screens/drills.js'), 'renderDrills');
const renderContracts = screen(() => import('./screens/contracts.js'), 'renderContracts');
const renderInfo = screen(() => import('./screens/info.js'), 'renderInfo');
const renderLearnQuest = screen(() => import('./screens/learn-quest.js'), 'renderLearnQuest');
const renderNotFound = screen(() => import('./screens/not-found.js'), 'renderNotFound');

/** The mounted bench's teardown, once its screen's code has been fetched (nothing can be mounted before that). */
function disposeLearnQuest() {
  renderLearnQuest.promise?.then(m => m.disposeLearnQuest()).catch(() => {});
}

/** The world briefing, fetched when a flight is first asked for. */
function openWorldStoryModal(...args) {
  return import('./story/story-modal.js').then(m => m.openWorldStoryModal(...args));
}

const DEFER_STAGE_ROUTES = new Set(['/', '/landing', '/login', '/register', '/info']);
const REEL_ROUTES = new Set(['/', '/landing', '/login', '/register']);

/** Keep one persistent showcase reel mounted across landing and auth routes so navigating never restarts it. */
function syncLandingReel(active) {
  let el = document.getElementById('landing-backdrop');
  if (active) {
    document.body.classList.add('has-landing-reel');
    if (!el) {
      el = document.createElement('div');
      el.id = 'landing-backdrop';
      el.className = 'landing-backdrop';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<video class="landing-reel" src="/art/landing-reel.mp4" poster="/art/landing-reel.jpg" autoplay muted loop playsinline preload="metadata" aria-hidden="true"></video>';
      document.body.insertBefore(el, document.body.firstChild);
    }
    const video = el.querySelector('video');
    if (video) {
      video.muted = true;
      if (video.paused) video.play().catch(() => {});
    }
  } else {
    document.body.classList.remove('has-landing-reel');
    if (el) el.remove();
  }
}

const ROUTE_ROOM = {
  '/': 'cockpit',
  '/login': 'cockpit',
  '/register': 'cockpit',
  '/onboarding': 'cockpit',
  '/bridge': 'bridge',
  '/starmap': 'starmap',
  '/demo': 'quest',
  '/learn': 'starmap',
  '/drills': 'starmap',
  '/practice': 'starmap',
  '/inventory': 'cargo',
  '/cargo': 'cargo',
  '/quarters': 'quarters',
  '/settings': 'quarters',
  '/casefile': 'comms',
  '/briefing': 'comms',
  '/inbox': 'comms',
  '/contracts': 'airlock',
  '/info': 'bridge',
  '/admin': 'bridge'
};

const ROUTE_BACKDROPS = {
  '/': '/art/landing-bg.jpg',
  '/landing': '/art/landing-bg.jpg',
  '/login': '/art/landing-bg.jpg',
  '/register': '/art/landing-bg.jpg',
  '/onboarding': '/art/landing-bg.jpg',
  '/bridge': '/art/bridge.jpg',
  '/starmap': '/art/starmap.jpg',
  '/demo': '/art/crucible.jpg',
  '/learn': '/art/starmap.jpg',
  '/drills': '/art/starmap.jpg',
  '/practice': '/art/starmap.jpg',
  '/cargo': '/art/cargo.jpg',
  '/inventory': '/art/cargo.jpg',
  '/quarters': '/art/quarters.jpg',
  '/settings': '/art/quarters.jpg',
  '/casefile': '/art/comms.jpg',
  '/briefing': '/art/comms.jpg',
  '/inbox': '/art/comms.jpg',
  '/contracts': '/art/starmap.jpg',
  '/info': '/art/landing-bg.jpg',
  '/admin': '/art/airlock.jpg'
};

const ROUTE_NAV = {
  '/bridge': 'bridge',
  '/starmap': 'starmap',
  '/contracts': 'starmap',
  '/learn': 'learn',
  '/drills': 'drills',
  '/practice': 'drills',
  '/casefile': 'casefile',
  '/briefing': 'casefile',
  '/inbox': 'inbox',
  '/inventory': 'inventory',
  '/cargo': 'inventory',
  '/quarters': 'quarters',
  '/settings': 'quarters',
  '/info': 'info'
};

const ROUTES = {
  '/': { screen: renderLanding, auth: false },
  '/landing': { screen: renderLanding, auth: false },
  '/cold-open': { screen: renderOnboarding, auth: true },
  '/register': { screen: renderRegister, auth: false },
  '/login': { screen: renderLogin, auth: false },
  '/demo': { screen: renderDemo, auth: false },
  '/onboarding': { screen: renderOnboarding, auth: true },
  '/bridge': { screen: renderBridge, auth: true },
  '/starmap': { screen: renderStarMap, auth: false },
  '/contracts': { screen: renderContracts, auth: false },
  '/casefile': { screen: renderCaseFile, auth: false },
  '/briefing': { screen: renderCaseFile, auth: false },
  '/inbox': { screen: renderInbox, auth: true },
  // The Charge Gardens quest is retired (`archive/2026-12-21/erebus-quest/`); an old link lands on the board side quests are posted on.
  '/quest': { render: () => { window.location.hash = '#/contracts'; }, auth: false },
  '/learn': { screen: renderLearn, auth: true },
  '/drills': { screen: renderDrills, auth: true },
  '/practice': { screen: renderDrills, auth: true },
  '/leaderboard': { render: () => { window.location.hash = '#/bridge'; }, auth: false },
  '/comms': { render: () => { window.location.hash = '#/casefile'; }, auth: false },
  '/cargo': { screen: renderInventory, auth: true },
  '/inventory': { screen: renderInventory, auth: true },
  '/quarters': { screen: renderQuarters, auth: true },
  '/settings': { screen: renderSettings, auth: true },
  '/info': { screen: renderInfo, auth: false },
  '/admin': { screen: renderAdmin, auth: true, admin: true }
};

/**
 * Routes with a path parameter. Matched only after an exact hit fails, in order,
 * so a literal route can always shadow a pattern. Every segment that starts with
 * ":" is captured into `params` and handed to the render function.
 */
const PARAM_ROUTES = [
  { pattern: ['crew', ':playerId'], render: () => { window.location.hash = '#/bridge'; }, auth: false, nav: 'bridge', room: 'bridge', backdrop: '/art/bridge.jpg' },
  { pattern: ['drills', ':worldId'], screen: renderDrills, auth: true, nav: 'drills', room: 'starmap', backdrop: '/art/starmap.jpg' },
  { pattern: ['practice', ':worldId'], screen: renderDrills, auth: true, nav: 'drills', room: 'starmap', backdrop: '/art/starmap.jpg' },
  { pattern: ['learn', ':worldId'], screen: renderLearnWorld, auth: true, nav: 'learn', room: 'starmap', backdrop: '/art/crucible.jpg' },
  { pattern: ['learn', ':worldId', ':questId'], screen: renderLearnQuest, auth: true, nav: 'learn', room: 'quest', backdrop: '/art/crucible.jpg' }
];

function matchParamRoute(raw) {
  const parts = raw.replace(/^\/+/, '').split('/').filter(Boolean);
  for (const def of PARAM_ROUTES) {
    if (def.pattern.length !== parts.length) continue;
    const params = {};
    let hit = true;
    for (let i = 0; i < def.pattern.length; i++) {
      const seg = def.pattern[i];
      if (seg.startsWith(':')) params[seg.slice(1)] = decodeURIComponent(parts[i]);
      else if (seg !== parts[i]) { hit = false; break; }
    }
    if (hit) return { def, params };
  }
  return null;
}

/** True for any route that mounts a Learn quest game module. */
function isLearnQuestRoute(raw) {
  const m = matchParamRoute(raw);
  return Boolean(m && m.def.screen === renderLearnQuest);
}

/**
 * True for a route that is standing on a Learn world's ground.
 *
 * Walking from the yard into a bench and back out again must not pass through
 * the ship: both routes live on the same planet, so the world scene is kept and
 * only the camera moves.
 */
function isWalkableLearnRoute(raw) {
  const m = matchParamRoute(raw);
  if (!m) return false;
  return canWalk(m.params.worldId);
}

/**
 * Where a route would put the player, as a voyage target, or null for a route
 * that stays aboard: a Learn world that is
 * built as a place for its world route and every quest route in it. A quest
 * route lands the ship on that world and leads the player to the quest's
 * bench — the bench is a place on the ground, and they walk to it.
 */
function voyageTargetFor(raw) {
  const m = matchParamRoute(raw);
  if (!m || m.def.pattern[0] !== 'learn' || !m.params.worldId) return null;
  if (!canWalk(m.params.worldId)) return null;
  const w3d = world3dFor(m.params.worldId);
  if (!w3d) return null;
  const key = w3d.key || String(w3d.worldName).toLowerCase();
  const hash = `#/learn/${m.params.worldId}`;
  if (m.params.questId) {
    // Lead to the bench only if the quest there is one the player may open;
    // the world screen, not a chevron, is where a sealed quest says so.
    const world = getWorld(m.params.worldId);
    const quest = getQuest(m.params.worldId, parseKey(m.params.questId).questId);
    const open = world && quest && ['open', 'complete'].includes(benchStatus(world, m.params.questId));
    if (!open) return { key, hash };
    const site = w3d.siteForQuest(m.params.questId);
    const at = site && (site.approachPos || site.pos);
    return {
      key, hash,
      waypoint: at ? { x: at[0], z: at[2], label: site.label, siteId: site.id } : null
    };
  }
  // Leading to the next uncompleted stage (or first stage if world complete)
  const world = getWorld(m.params.worldId);
  if (world) {
    const next = nextQuest(world) || world.quests[0];
    if (next) {
      const site = w3d.siteForQuest(next.id);
      const at = site && (site.approachPos || site.pos);
      if (at) {
        return {
          key, hash,
          waypoint: { x: at[0], z: at[2], label: site.label, siteId: site.id }
        };
      }
    }
  }
  return { key, hash };
}

/** The voyage key of the Learn world a route stands on, or null. */
function worldKeyFor(worldId) {
  const w3d = world3dFor(worldId);
  return w3d ? (w3d.key || String(w3d.worldName).toLowerCase()) : null;
}

/**
 * Will drawing this route build or swap a 3D scene? Those are the routes that
 * block the page long enough to look frozen, so they get the loading plate.
 * Called after the voyage has had its chance: a flight brings its own film.
 */
function routeNeedsLoading(raw) {
  if (!stage.renderer || tierManager.currentTier === 'T1') return false;
  // Walked down the ramp onto the world: it is already built and in view.
  if (stage.arrivedByVoyage) return false;
  if (raw === '/demo') return true;
  // A bench builds its own instrument, and its world if the player is not on it.
  if (isLearnQuestRoute(raw)) return true;
  if (isWalkableLearnRoute(raw)) {
    const world = stage.builtWorld(worldKeyFor(matchParamRoute(raw).params.worldId));
    return !(world && stage.activeWorld === world);
  }
  // Every other route is aboard the ship: only leaving a world or a bench swaps the scene.
  return stage.mode === 'world' || stage.mode === 'quest';
}

export class Router {
  constructor(appContainer) {
    this.appContainer = appContainer;
    this.booted = false;
    // Bumped on every navigation, so a draw deferred behind the loading plate
    // is dropped if the player has already gone somewhere else.
    this.routeToken = 0;
    this.currentHash = window.location.hash || '#/';
    window.addEventListener('hashchange', () => this.handleRoute());
    // The ship is down and the player has walked off it: draw the route they
    // flew for, now that they are standing on its ground.
    window.addEventListener('voyage:arrived', (e) => {
      const hash = e.detail?.hash;
      if (!hash || window.location.hash === hash) this.handleRoute();
      else window.location.hash = hash;
    });
  }

  init() {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('direct') === '1') window.__skipVoyage = true;
      if (import.meta.env?.DEV || (typeof navigator !== 'undefined' && navigator.webdriver)) {
        window.__goDirect = target => {
          window.__skipVoyage = true;
          let h = String(target || '').trim();
          if (/^unit\d+\//.test(h)) h = `#/learn/${h}`;
          else if (h.startsWith('/')) h = `#${h}`;
          else if (!h.startsWith('#')) h = `#/${h}`;
          if (window.location.hash === h) this.handleRoute();
          else window.location.hash = h;
        };
      }
    }
    // At 3D On the first route waits for the renderer to find its device (stage.ready). Its screen's code (and its
    // world's) is fetched meanwhile, not after.
    const go = () => { this.handleRoute(); this.booted = true; this.prefetchScreens(); };
    this.prefetchRoute(window.location.hash.slice(1) || '/');
    if (stage.ready && !stage.renderer) stage.ready.then(go, go);
    else go();
  }

  /** Start fetching what `raw` will need, without drawing anything. */
  prefetchRoute(raw) {
    let def = ROUTES[raw], params = {};
    if (!def) { const m = matchParamRoute(raw); if (m) { def = m.def; params = m.params; } }
    def?.screen?.load().catch(() => {});
    if (tierManager.is3D() && params.worldId && def?.pattern?.[0] === 'learn' && canWalk(params.worldId)) {
      stage.loadWorld(worldKeyFor(params.worldId)).catch(() => {});
    }
  }

  /**
   * Soon after the first screen is up, fetch every ship screen a signed-in player can open, one per idle moment, so
   * moving between them never shows the loading plate. The bench screen comes last (it carries the bench engine).
   * Worlds are not fetched ahead: each is large, only one is visited at a time, and the flight covers its load.
   */
  prefetchScreens() {
    if (!session.token) return;
    const idle = window.requestIdleCallback || (fn => setTimeout(fn, 1));
    const queue = [renderBridge, renderLearn, renderLearnWorld, renderContracts, renderDrills, renderQuarters,
      renderInventory, renderSettings, renderInfo, renderCaseFile, renderInbox, renderLearnQuest];
    const next = () => {
      // Never while the plate is up: a world or bench is being built, and the download would compete with it.
      if (isLoading()) { setTimeout(() => idle(next, { timeout: 4000 }), 1000); return; }
      const s = queue.shift();
      if (s) s.load().catch(() => {}).finally(() => idle(next, { timeout: 4000 }));
    };
    setTimeout(() => idle(next, { timeout: 4000 }), 1500);
  }

  /**
   * AT T4, GOING TO A WORLD IS A FLIGHT. A player aboard the Avalon who asks
   * for a world (the star map, a Learn road key) is
   * not put on the ground: the ship flies there and lands, and the route is
   * drawn once they have walked off it (`voyage:arrived`). Never on the first
   * route of a page load — a reload onto a world is standing on it.
   */
  tryVoyage(raw) {
    if (!this.booted) return false;
    if (typeof window !== 'undefined' && window.__skipVoyage) return false;
    const target = voyageTargetFor(raw);
    if (!target) return false;
    // Standing on a world the ship is parked on, bound for another: go
    // aboard first, and it lifts off from here.
    const v = stage.voyage;
    if (stage.mode === 'world' && v?.parked && v.parked.world === stage.activeWorld && v.parked.key !== target.key) {
      stage.enterShipScene('bridge');
    }
    if (!stage.canVoyage(target.key)) return false;

    // Show storyline briefing BEFORE take off and before travel/landing animation
    const m = matchParamRoute(raw);
    const worldId = m?.params?.worldId || target.key;
    // The briefing goes with a flight to a world, not with every bench on it: aboard the ship parked on the
    // destination, or standing on it, there is no flight to brief.
    const isAlreadyOnDest = v?.parked?.key === target.key;

    if (!isAlreadyOnDest) {
      const prevHash = this.currentHash || '#/starmap';
      // Start fetching the destination's code while the briefing is read; launching then only waits for the rest.
      stage.loadWorld(target.key).catch(() => {});
      openWorldStoryModal(worldId, {
        isPreLaunch: true,
        onLaunch: () => {
          // Fetching and building the destination is the slow part of launching: do it under the loading plate.
          if (stage.hasWorld(target.key)) this._executeVoyage(target, raw);
          else runWithLoading(() => stage.loadWorld(target.key).then(() => this._executeVoyage(target, raw)));
        },
        onClose: () => {
          try { history.replaceState(null, '', prevHash); } catch (e) {}
        }
      });
      return true;
    }

    return this._executeVoyage(target, raw);
  }

  _executeVoyage(target, raw) {
    const res = stage.requestVoyage(target);
    if (!res) return false;
    if (`#${raw}` !== target.hash) {
      try { history.replaceState(null, '', target.hash); } catch (e) {}
    }
    this.currentHash = target.hash;
    soundscape.setRoom('bridge');
    this.appContainer.innerHTML = '';
    renderVoyageHud(this.appContainer);
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    trackPageView('/voyage', '/voyage');
    return true;
  }

  handleRoute() {
    let raw = window.location.hash.slice(1);
    if (!raw || raw === '') raw = '/';

    let params = {};
    let routeDef = ROUTES[raw];

    if (!routeDef) {
      const matched = matchParamRoute(raw);
      if (matched) {
        routeDef = matched.def;
        params = matched.params;
      }
    }

    if (!routeDef) {
      routeDef = { screen: renderNotFound, auth: false, room: 'cockpit', backdrop: '/art/landing-bg.jpg' };
      params = { path: raw };
    }

    // Auth gating
    if (routeDef.auth && !session.token) {
      window.location.hash = '#/login';
      return;
    }

    // A signed-in player on a phone should be playing full screen. The gesture
    // that got them here may already have been spent (a sign-in awaits the
    // network; a returning player with a stored token made no gesture at all),
    // so this arms their next tap instead. Once per page load, and never after
    // they have taken the screen back with the FULL key.
    if (routeDef.auth && session.token) gameMode.armOnNextGesture();

    // Already signed in: redirect guest auth routes (/login, /register) to bridge
    if (session.token && session.player && (raw === '/login' || raw === '/register')) {
      window.location.hash = '#/bridge';
      return;
    }

    // Already signed in: redirect landing page (/) to bridge
    if (session.token && session.player && raw === '/') {
      window.location.hash = '#/bridge';
      return;
    }

    // Admin gating
    if (routeDef.admin && !session.isAdmin) {
      window.location.hash = '#/bridge';
      return;
    }

    const token = ++this.routeToken;

    // A dialog must never survive a navigation
    closeModal();

    // A mounted Learn quest owns 3D resources and listeners of its own, so it is
    // torn down on every navigation that is not back into the same quest.
    if (!isLearnQuestRoute(raw)) disposeLearnQuest();

    if (this.tryVoyage(raw)) return;

    // Building or swapping a 3D scene blocks the page. Put the loading plate up,
    // let the browser draw it, and only then do the work, so the click that got
    // here visibly did something. Not on the first route of a page load: the
    // boot plate is already up (main.js).
    if (this.booted && routeNeedsLoading(raw)) {
      // Full screen is granted only inside the gesture that navigated here, and
      // the wait for a paint could outlast it, so ask now (see stage.enterTallowScene).
      if (stage.isTouch && isWalkableLearnRoute(raw)) gameMode.enterWorld();
      const end = beginLoading();
      afterPaint().then(() => {
        try {
          if (token === this.routeToken) this._drawRoute(raw, routeDef, params);
        } catch (err) {
          console.error('Route failed to draw:', err);
        } finally {
          end();
        }
      });
      return;
    }

    this._drawRoute(raw, routeDef, params);
  }

  /**
   * What must be fetched before `raw` can be drawn: its screen's code, and at 3D On the code of the world it stands on.
   * Null when everything is here.
   */
  _routeNeeds(raw, routeDef, params) {
    const waits = [];
    if (routeDef.screen && !routeDef.screen.fn) waits.push(routeDef.screen.load());
    // If boot deferred the 3D stage on a signed-out landing screen, start it now under the loading plate.
    if (tierManager.is3D() && !stage.renderer && (session.token || !DEFER_STAGE_ROUTES.has(raw))) {
      stage.init();
      if (stage.ready) waits.push(stage.ready);
    }
    if (stage.renderer && tierManager.is3D()) {
      let key = null;
      if (params?.worldId && routeDef.pattern?.[0] === 'learn' && canWalk(params.worldId)) key = worldKeyFor(params.worldId);
      if (key && !stage.worldLoaded(key)) waits.push(stage.loadWorld(key));
    }
    return waits.length ? Promise.all(waits) : null;
  }

  /** Swap the 3D scene for `raw` and draw its screen. */
  _drawRoute(raw, routeDef, params) {
    const needs = this._routeNeeds(raw, routeDef, params);
    if (needs) {
      // Fetched under the loading plate (already up for a 3D route or the first route); drawn if still wanted.
      const token = this.routeToken;
      const end = beginLoading();
      needs.then(
        () => setTimeout(() => {
          try { if (token === this.routeToken) this._drawRoute(raw, routeDef, params); }
          finally { end(); }
        }, 0),
        err => { console.error('Route could not be fetched:', err); end(); }
      );
      return;
    }
    // If leaving quest scene or navigating to ship compartments
    if (raw !== '/demo' && !isLearnQuestRoute(raw) && !isWalkableLearnRoute(raw)) {
      if (stage.mode === 'quest' || stage.mode === 'world') {
        stage.enterShipScene(ROUTE_ROOM[raw] || 'bridge');
      } else if (stage.mode === 'ship' && stage.cameraRig) {
        stage.cameraRig.moveTo(ROUTE_ROOM[raw] || 'bridge');
      }
    }


    // Crossfade soundscape room ambient bed
    soundscape.setRoom(ROUTE_ROOM[raw] || routeDef.room || 'bridge');

    // Update fallback backdrop for T1
    const backdropEl = document.getElementById('fallback-backdrop');
    if (backdropEl) {
      const bg = ROUTE_BACKDROPS[raw] || routeDef.backdrop || '/art/landing-bg.jpg';
      backdropEl.style.backgroundImage = `url("${bg}")`;
    }

    // Persistent showcase reel shared across landing, login, and create account
    syncLandingReel(REEL_ROUTES.has(raw));

    // Render screen
    this.appContainer.innerHTML = '';
    (routeDef.screen ? routeDef.screen.fn : routeDef.render)(this.appContainer, params);

    // Ensure all muted banner & inline videos play reliably after innerHTML mount
    this.appContainer.querySelectorAll('video:not([data-loop])').forEach(v => {
      v.muted = true;
      v.play().catch(() => {});
    });

    // Update active nav button
    const activeNav = ROUTE_NAV[raw] || routeDef.nav || null;
    document.querySelectorAll('.nav-btn').forEach(btn => {
      const target = btn.getAttribute('data-target');
      const isActive = Boolean(target) && target === activeNav;
      btn.classList.toggle('active', isActive);
      if (isActive) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    const inboxHudBtn = document.getElementById('hud-inbox-btn');
    if (inboxHudBtn) {
      const onInbox = activeNav === 'inbox';
      inboxHudBtn.classList.toggle('active', onInbox);
      if (onInbox) inboxHudBtn.setAttribute('aria-current', 'page');
      else inboxHudBtn.removeAttribute('aria-current');
    }

    window.scrollTo(0, 0);

    this.currentHash = window.location.hash || '#/';

    const routePattern = routeDef.pattern
      ? '/' + routeDef.pattern.map(p => p.startsWith(':') ? `[${p.slice(1)}]` : p).join('/')
      : raw;
    trackPageView(raw, routePattern);
  }
}
