/**
 * main.js — Application entry point and HUD synchronization
 */

import { api } from './api.js';
import { session, levelProgress } from './session.js';
import { stage } from './three/stage.js';
import { tierManager } from './three/tier.js';
import { Router, isWalkableLearnRoute } from './router.js';
import { soundscape } from './audio/soundscape.js';
import { setBenchHost } from './learn/engine/bench-host.js';
import { gameMode } from './game-mode.js';
import { showToast } from './ui/toast.js';
import { progressionFeed } from './progression/feed.js';
import { initPwa } from './pwa-install.js';
import { sync } from './sync.js';
import { initAnalytics } from './analytics.js';
import { beginLoading, afterPaint } from './ui/loading-screen.js';
import { skyDrawn, landingIsUp } from './ui/landing-sky.js';
import { unreadInboxCount, inboxMetaForQuest } from './npc/inbox-index.js';

/** Guild liveries, keyed by team id. Legacy ids are aliased in session.js. */
const TEAM_LIVERY = {
  earth: 'var(--team-earth)',
  air: 'var(--team-air)',
  fire: 'var(--team-fire)',
  water: 'var(--team-water)',
  terra: 'var(--team-earth)',
  zephyr: 'var(--team-air)',
  ignis: 'var(--team-fire)',
  thalassa: 'var(--team-water)'
};

async function bootstrapApp() {
  const appContainer = document.getElementById('app');
  // index.html carries the landing page whole, and it is already up on a first visit there: keep it, and load behind it with no plate.
  const landed = landingIsUp((window.location.hash || '#/').slice(1).split('?')[0] || '/');
  if (!landed) appContainer.replaceChildren();

  // The loading plate is up from the first paint (index.html). Hold it through
  // building the ship and the first route, and make sure it has been drawn
  // before that work blocks the page.
  const endBootLoading = landed ? () => {} : beginLoading();
  await afterPaint();

  // Initialize Vercel Analytics
  initAnalytics();

  // 0. Full-screen play. Installed to a Home Screen there is no chrome to
  //    hide, so this reports game mode as already on from the first frame.
  gameMode.init();

  // Initialize PWA installation prompts
  initPwa();

  // Canvas text (bench cards, plaques, the mat's words) is painted once into a texture and kept: a face that is not loaded
  // yet is painted in the browser's fallback and stays that way. A canvas never asks for a font, so ask for them here. The landing
  // and sign-in pages have no canvas text: there, the sky behind them comes first.
  skyDrawn().then(() => {
    for (const f of ['400 16px "Quantico"', '700 16px "Quantico"', '400 16px "JetBrains Mono"', '500 16px "JetBrains Mono"', '700 16px "JetBrains Mono"']) document.fonts?.load(f);
  }).catch(() => { /* no FontFaceSet: the fallback face */ });

  // 1. Initialize 3D Engine (deferred on signed-out landing so the page is interactive immediately;
  //    #webgl-canvas is hidden on .m-landing anyway, and the router starts the stage when leaving it).
  const initialHash = (window.location.hash || '#/').split('?')[0];
  const isSignedOutLanding = !session.token && (initialHash === '#/' || initialHash === '#' || initialHash === '#/landing');
  // Opened on a world: the ship's shaders come after the world's (stage.js _buildStage).
  stage.shipLater = Boolean(session.token) && isWalkableLearnRoute(initialHash.slice(1));
  if (isSignedOutLanding) stage.init({ defer: true });
  else stage.init();

  // The Learn track's 3D benches render through the same loop the campaign's
  // containment chamber does. Registered here rather than imported there, so a
  // quest module stays loadable in plain Node for `npm run verify:learn`.
  setBenchHost({
    mount: viewer => stage.setQuestScene(viewer),
    unmount: viewer => {
      if (stage.activeQuestViewer === viewer) stage.exitQuestScene();
    },
    // A table made out of sight is shown when it can be drawn whole.
    warm: (viewer, roots) => stage.warmBench(viewer, roots),
    // Where that quest's bench physically stands, when the player walked to it.
    deployment: questId => stage.benchDeployment(questId),
    // A field stage points the way to where it sends the player (the chevron the voyage already draws).
    guide: wp => stage.setWorldWaypoint(wp)
  });

  // Background reconciliation of localStorage with the Sheet. The game plays
  // from localStorage; this never blocks a screen.
  sync.init();

  // The lore notebook fills itself; say so once per burst of entries, and not
  // while the player is already reading it.
  let notebookToastTimer = null;
  window.addEventListener('notebook:added', () => {
    clearTimeout(notebookToastTimer);
    notebookToastTimer = setTimeout(() => {
      if (!session.token || /^#\/(casefile|briefing)/.test(window.location.hash)) return;
      showToast('Notebook updated. New entries are in Briefing.', 'info');
    }, 1200);
  });

  // Notify when a crew member sends a message after a quest is finished.
  let inboxToastTimer = null;
  window.addEventListener('inbox:quest-complete', (e) => {
    const meta = inboxMetaForQuest(e.detail?.questKey);
    if (!meta) return;
    clearTimeout(inboxToastTimer);
    inboxToastTimer = setTimeout(() => {
      if (!session.token || /^#\/inbox/.test(window.location.hash)) return;
      showToast(`New message from ${meta.fromName} in Inbox.`, 'info');
    }, 900);
  });

  // 2. Setup HUD & Navigation immediately
  setupHud();

  // 3. Start Client Router immediately (foreground displays with zero network delay)
  const router = new Router(appContainer);
  router.init();
  // Switching 3D on or off redraws the screen in the other form: the walked ship, star map and worlds are
  // pixel maps at 3D Off (`src/pixel/`) and the 3D scene at 3D On, and the ship's terminals are pages at 3D Off. A bench redraws
  // itself (`learn-quest.js`); Learn and Practice only trade their banner (`ui/layout.js`), so a round in progress is kept.
  // Turning 3D on builds the renderer under the loading plate first, so wait for it.
  tierManager.subscribe(tier => {
    const hash = window.location.hash;
    if (/^#\/learn\/[^/]+\/[^/]+/.test(hash)) return;
    if (!/^#\/(bridge|starmap|demo|quarters|cargo|inventory|inbox|casefile|briefing|contracts|learn\/[^/]+)\/?$/.test(hash)) return;
    if (tier === 'T1') { router.handleRoute(); return; }
    const t0 = performance.now();
    const wait = () => {
      if (window.location.hash !== hash) return;
      if (stage.renderer) router.handleRoute();
      else if (performance.now() - t0 < 15000) requestAnimationFrame(wait);
    };
    requestAnimationFrame(wait);
  });
  // Wait for any non-blocking app stylesheet (prod build) before lifting the loading plate.
  const pendingCss = Array.from(document.querySelectorAll('link[data-app-css]')).filter(
    l => l.media !== 'all' && l.dataset.loaded !== '1'
  );
  if (pendingCss.length) {
    await Promise.race([
      Promise.all(pendingCss.map(l => new Promise(resolve => {
        l.addEventListener('load', resolve, { once: true });
        l.addEventListener('error', resolve, { once: true });
      }))),
      new Promise(resolve => setTimeout(resolve, 4000))
    ]);
  }
  document.documentElement.classList.add('app-in');
  endBootLoading();

  // 4. Fetch Initial Bootstrap Config & User State asynchronously
  let bootstrapStarted = false;
  const runBootstrap = async () => {
    if (bootstrapStarted) return;
    bootstrapStarted = true;
    // Who the answer is about. Leaving the landing page asks while nobody is signed in, and the visitor can sign in or
    // carry on as a guest before it comes back: what it says about the player is then about somebody else.
    const askedAs = session.token;
    try {
      const raw = await api.bootstrap();
      const samePlayer = session.token === askedAs;
      const boot = (raw && typeof raw === 'object') ? raw : {};

      if (boot.config || boot.teams) {
        session.setConfigAndTeams(boot.config || {}, boot.teams || []);
      }
      if (boot.events) session.events = boot.events;
      if (boot.activeQuest) session.activeQuest = boot.activeQuest;

      if (!samePlayer) return;

      if (boot.player) {
        session.setUserData(boot.player);
        // Learn-track rows ride along on the bootstrap payload but are merged
        // separately: they carry no XP and must never go through setUserData.
        if (Array.isArray(boot.player.learn)) session.setLearnState(boot.player.learn);
      } else if (session.token && boot.player === null && !boot.degraded) {
        // `degraded` means the proxy could not reach the backend and answered
        // with public config only. It does not know who is signed in, so a
        // missing player there is no evidence the token is dead — clearing on it
        // logged students out every time Apps Script hiccupped.
        session.clear();
        if (window.location.hash !== '#/' && window.location.hash !== '#/demo' && window.location.hash !== '#/info') {
          window.location.hash = '#/login';
        }
      } else if (boot.degraded) {
        console.warn('Bootstrap served from fallback; keeping cached session.');
      }
    } catch (err) {
      console.error('Bootstrap call failed, continuing with cached session:', err);
    }
  };

  if (isSignedOutLanding) {
    // Defer the backend wake-up until the visitor actually leaves the landing screen or starts a session.
    const onLeaveLanding = () => {
      const h = (window.location.hash || '#/').split('?')[0];
      if (session.token || (h !== '#/' && h !== '#' && h !== '#/landing')) {
        window.removeEventListener('hashchange', onLeaveLanding);
        runBootstrap();
      }
    };
    window.addEventListener('hashchange', onLeaveLanding);
  } else {
    await runBootstrap();
  }
}

function setupHud() {
  const navEl = document.getElementById('hud-nav');
  const statsEl = document.getElementById('hud-stats');
  const xpVal = document.getElementById('hud-xp-val');
  const xpFill = document.getElementById('hud-xp-fill');
  const inboxBtn = document.getElementById('hud-inbox-btn');
  const inboxBadge = document.getElementById('hud-inbox-badge');
  const mobileInboxBadge = document.getElementById('mobile-inbox-badge');
  const mobileMenuUnread = document.getElementById('mobile-menu-unread');

  const userBtn = document.getElementById('user-btn');
  const signinBtn = document.getElementById('hud-signin-btn');
  const userMenu = document.getElementById('user-dropdown');
  const userName = document.getElementById('user-display-name');
  const settingsBtn = document.getElementById('hud-settings-btn');
  const logoutBtn = document.getElementById('logout-btn');

  const tierToggle = document.getElementById('gfx-tier-toggle');
  const soundToggle = document.getElementById('sound-toggle');
  const fullscreenToggle = document.getElementById('fullscreen-toggle');

  // 3D / 2D toggle button
  const sync3DBtn = () => {
    const label = document.getElementById('gfx-tier-label');
    if (label) label.textContent = tierManager.is3D() ? '3D' : '2D';
    const dot = tierToggle?.querySelector('.gfx-dot');
    if (dot) dot.classList.toggle('is-off', !tierManager.is3D());
  };
  tierToggle?.addEventListener('click', () => {
    tierManager.toggle3D();
    const is3D = tierManager.is3D();
    showToast(is3D ? 'Graphics: 3D' : 'Graphics: 2D', 'info');
    sync3DBtn();
  });
  tierManager.subscribe(() => sync3DBtn());
  sync3DBtn();

  // Full-screen key. Only shown on a touch device (CSS in mobile-game.css)
  // where element fullscreen is actually supported.
  if (fullscreenToggle) {
    const syncFullscreenBtn = (active) => {
      fullscreenToggle.textContent = active ? 'WINDOW' : 'FULL';
      fullscreenToggle.classList.toggle('active', Boolean(active));
    };
    // If standalone or unable to element-fullscreen, full-screen key is hidden;
    // PWA installation is handled prominently by the flaunted install button.
    if (gameMode.isStandalone() || !gameMode.canFullscreen()) {
      fullscreenToggle.classList.add('hidden');
    } else {
      syncFullscreenBtn(gameMode.active);
      gameMode.subscribe(syncFullscreenBtn);
      fullscreenToggle.addEventListener('click', () => { gameMode.toggle(); });
    }
  }

  // Sound toggle (compact icon)
  const SOUND_ON_ICON = '<svg class="hud-sound-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
  const SOUND_OFF_ICON = '<svg class="hud-sound-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"></polygon><line x1="22" y1="9" x2="16" y2="15"></line><line x1="16" y1="9" x2="22" y2="15"></line></svg>';

  const updateSoundBtn = () => {
    if (!soundToggle) return;
    const isMuted = Boolean(session.sound?.muted);
    soundToggle.innerHTML = isMuted ? SOUND_OFF_ICON : SOUND_ON_ICON;
    soundToggle.title = isMuted ? 'Sound: Muted (click to unmute)' : 'Sound: Enabled (click to mute)';
    soundToggle.setAttribute('aria-label', isMuted ? 'Sound muted, click to unmute' : 'Sound active, click to mute');
    soundToggle.classList.toggle('warn', isMuted);
    soundToggle.classList.toggle('is-muted', isMuted);
  };
  updateSoundBtn();
  // Settings can mute too; keep the header key's icon honest about it.
  session.subscribe?.(updateSoundBtn);

  soundToggle?.addEventListener('click', () => {
    const nextMuted = !session.sound?.muted;
    session.setSound({ muted: nextMuted });
    updateSoundBtn();
    if (!nextMuted) soundscape.playToggleClack();
  });

  // Delegated UI foley listeners across entire application
  document.addEventListener('click', (e) => {
    const target = e.target;
    if (!target) return;

    if (target.closest('.btn-primary')) {
      soundscape.playKeyCapThunk();
    } else if (target.closest('.nav-btn')) {
      soundscape.playNavRelayClick();
    } else if (target.closest('.choice-option') || target.closest('[role="tab"]') || target.closest('.btn-secondary') || target.closest('.btn-chip')) {
      soundscape.playToggleClack();
    }
  });

  // User menu toggle
  userBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    userMenu?.classList.toggle('hidden');
    stage.syncTouchControls?.(performance.now(), true);
  });

  document.addEventListener('click', () => {
    if (userMenu && !userMenu.classList.contains('hidden')) {
      userMenu.classList.add('hidden');
      stage.syncTouchControls?.(performance.now(), true);
    }
  });

  logoutBtn?.addEventListener('click', () => {
    session.clear();
    window.location.hash = '#/';
  });

  // Mobile menu and sidebar
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileSidebar = document.getElementById('mobile-sidebar');
  const mobileBackdrop = document.getElementById('mobile-sidebar-backdrop');
  const mobileSidebarClose = document.getElementById('mobile-sidebar-close');
  const mobileSidebarBrand = document.getElementById('mobile-sidebar-brand');
  const mobileSidebarProfile = document.getElementById('mobile-sidebar-profile');
  const mobileSidebarName = document.getElementById('mobile-sidebar-name');
  const mobileSidebarAvatar = document.getElementById('mobile-sidebar-avatar-glyph');
  const mobileSidebarTeam = document.getElementById('mobile-sidebar-team');
  const mobileSidebarXp = document.getElementById('mobile-sidebar-xp');
  const mobileSidebarXpFill = document.getElementById('mobile-sidebar-xp-fill');
  const mobileSidebarAdmin = document.getElementById('mobile-sidebar-admin-link');
  const mobileSidebarLogout = document.getElementById('mobile-sidebar-logout-btn');
  const mobileSidebarLogin = document.getElementById('mobile-sidebar-login-btn');

  const openMobileSidebar = () => {
    mobileSidebar?.classList.add('open');
    mobileBackdrop?.classList.add('open');
    mobileSidebar?.setAttribute('aria-hidden', 'false');
    mobileMenuBtn?.classList.add('is-open');
    mobileMenuBtn?.setAttribute('aria-expanded', 'true');
    soundscape.playToggleClack();
    stage.syncTouchControls?.(performance.now(), true);
  };

  const closeMobileSidebar = () => {
    mobileSidebar?.classList.remove('open');
    mobileBackdrop?.classList.remove('open');
    mobileSidebar?.setAttribute('aria-hidden', 'true');
    mobileMenuBtn?.classList.remove('is-open');
    mobileMenuBtn?.setAttribute('aria-expanded', 'false');
    stage.syncTouchControls?.(performance.now(), true);
  };

  mobileMenuBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (mobileSidebar?.classList.contains('open')) {
      closeMobileSidebar();
    } else {
      openMobileSidebar();
    }
  });

  mobileSidebarClose?.addEventListener('click', closeMobileSidebar);
  mobileBackdrop?.addEventListener('click', closeMobileSidebar);
  mobileSidebarBrand?.addEventListener('click', () => {
    closeMobileSidebar();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileSidebar?.classList.contains('open')) {
      closeMobileSidebar();
    }
  });

  // Close sidebar on any nav button or link click inside it
  mobileSidebar?.querySelectorAll('.nav-btn, .sidebar-link-btn, #mobile-sidebar-login-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      closeMobileSidebar();
    });
  });

  mobileSidebarLogout?.addEventListener('click', () => {
    session.clear();
    closeMobileSidebar();
    window.location.hash = '#/';
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 768 && mobileSidebar?.classList.contains('open')) {
      closeMobileSidebar();
    }
  });

  // Navigation buttons — data-target is the route name itself
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-target');
      if (target) window.location.hash = `#/${target}`;
    });
  });

  inboxBtn?.addEventListener('click', () => {
    soundscape.playNavRelayClick();
    window.location.hash = '#/inbox';
  });

  // Subscribe to session changes to update HUD
  session.subscribe((s) => {
    updateSoundBtn();
    signinBtn?.classList.toggle('hidden', !s.isGuest);
    settingsBtn?.classList.toggle('hidden', !s.player);
    if (s.player) {
      navEl?.classList.remove('hidden');
      statsEl?.classList.remove('hidden');
      userBtn?.classList.toggle('hidden', s.isGuest);
      if (userName) userName.textContent = (s.player.display_name || 'CREW').toUpperCase();

      const totalXp = s.xp || 0;
      const prog = levelProgress(totalXp);

      // Sync mobile sidebar profile
      mobileSidebarProfile?.classList.remove('hidden');
      mobileSidebarLogout?.classList.remove('hidden');
      mobileSidebarLogin?.classList.toggle('hidden', !s.isGuest);
      const displayName = s.player.display_name || 'CREW';
      if (mobileSidebarName) mobileSidebarName.textContent = displayName.toUpperCase();
      if (mobileSidebarAvatar) mobileSidebarAvatar.textContent = (displayName[0] || 'C').toUpperCase();
      if (mobileSidebarXp) mobileSidebarXp.textContent = `${totalXp} XP`;
      if (mobileSidebarXpFill) mobileSidebarXpFill.style.width = `${prog.pct}%`;
      if (mobileSidebarTeam && s.team) {
        const tid = String(s.team.team_id || '').toLowerCase();
        const livery = TEAM_LIVERY[tid] || 'var(--accent-bronze)';
        mobileSidebarTeam.textContent = (s.team.name || s.team.team_id || '').toUpperCase();
        mobileSidebarTeam.style.borderColor = livery;
        mobileSidebarTeam.style.color = livery;
      }
      if (mobileSidebarAdmin) {
        if (s.isAdmin) mobileSidebarAdmin.classList.remove('hidden');
        else mobileSidebarAdmin.classList.add('hidden');
      }

      // Smooth count-up unless reduced-motion is requested
      if (xpVal) {
        const targetXp = totalXp;
        const startXp = Number(xpVal.getAttribute('data-val') || xpVal.textContent || '0');
        xpVal.setAttribute('data-val', String(targetXp));

        if (s.reduceMotion || Math.abs(targetXp - startXp) <= 1) {
          xpVal.textContent = String(targetXp);
        } else {
          const duration = 600;
          const startTime = performance.now();
          const step = (now) => {
            const progress = Math.min(1, (now - startTime) / duration);
            const current = Math.round(startXp + (targetXp - startXp) * progress);
            xpVal.textContent = String(current);
            if (progress < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }
      }

      if (xpFill) xpFill.style.width = `${prog.pct}%`;

      const unread = unreadInboxCount(s.learn, s.inboxRead);
      const badgeText = unread > 99 ? '99+' : String(unread);
      if (inboxBtn) {
        inboxBtn.classList.toggle('has-unread', unread > 0);
        const label = unread > 0 ? `Inbox (${unread} unread)` : 'Inbox';
        inboxBtn.title = label;
        inboxBtn.setAttribute('aria-label', label);
      }
      if (inboxBadge) {
        inboxBadge.textContent = badgeText;
        inboxBadge.classList.toggle('hidden', unread === 0);
      }
      if (mobileInboxBadge) {
        mobileInboxBadge.textContent = badgeText;
        mobileInboxBadge.classList.toggle('hidden', unread === 0);
      }
      if (mobileMenuUnread) {
        mobileMenuUnread.classList.toggle('hidden', unread === 0);
      }
    } else {
      navEl?.classList.add('hidden');
      statsEl?.classList.add('hidden');
      userBtn?.classList.add('hidden');
      mobileSidebarProfile?.classList.add('hidden');
      mobileSidebarLogout?.classList.add('hidden');
      mobileSidebarLogin?.classList.remove('hidden');
      mobileSidebarAdmin?.classList.add('hidden');
      inboxBtn?.classList.remove('has-unread');
      inboxBadge?.classList.add('hidden');
      mobileInboxBadge?.classList.add('hidden');
      mobileMenuUnread?.classList.add('hidden');
    }
  });

  session.notify();

  window.addEventListener('hashchange', () => {
    closeMobileSidebar();
    progressionFeed.setSafe(true);
    progressionFeed.flush();
  });
}

window.addEventListener('DOMContentLoaded', bootstrapApp);
