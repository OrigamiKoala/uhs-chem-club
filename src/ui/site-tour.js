/**
 * site-tour.js — Guided multi-screen walkthrough of Avalon.
 *
 * Plays automatically once after a new recruit (account or guest) completes
 * onboarding and the opening storyline, and can be replayed anytime from
 * Settings. Walks across Bridge → Star Map → Learn → Practice → Briefing
 * before returning to Bridge, with amber spotlight boxes and animated
 * pointer demonstrations modelled on the tabletop bench tour.
 */

import { session } from '../session.js';
import { stage } from '../three/stage.js';
import { tierManager, isTouchPrimary } from '../three/tier.js';
import { soundscape } from '../audio/soundscape.js';
import { esc } from './layout.js';

export const SITE_TOUR_SECTIONS = Object.freeze([
  { id: 'bridge', label: 'Bridge' },
  { id: 'starmap', label: 'Star Map' },
  { id: 'learn', label: 'Learn' },
  { id: 'drills', label: 'Practice' },
  { id: 'casefile', label: 'Briefing' }
]);

const isTouch = () => isTouchPrimary?.() || (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches);
const isMobileNav = () => (typeof window !== 'undefined' ? window.innerWidth <= 768 : false);

function isVisibleEl(el) {
  if (!el || !el.isConnected) return false;
  const style = getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
  const r = el.getBoundingClientRect();
  return r.width > 4 && r.height > 4;
}

function firstVisible(selectors) {
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (isVisibleEl(el)) return el;
  }
  return null;
}

/**
 * Steps of the guided site tour. Each step specifies:
 * - section: id in SITE_TOUR_SECTIONS
 * - route: hash route to navigate to
 * - title: short heading
 * - text: Quartermaster Vess's concise explanation (string or () => string)
 * - prepare?: optional hook run once the route is mounted (e.g. switching a tab)
 * - target: () => Element | DOMRect | null (what the spotlight box frames)
 * - pointerPath: (rect) => Array<{ x, y, press?: boolean }> waypoints for the animated pointer
 */
export const SITE_TOUR_STEPS = [
  {
    id: 'bridge-deck',
    section: 'bridge',
    route: '#/bridge',
    title: 'The Ship Deck',
    text: () => isTouch()
      ? 'Welcome aboard the Avalon. Drag the stick to walk the deck and tap any console to open it.'
      : 'Welcome aboard the Avalon. Walk the deck with WASD or the arrow keys, and press E at any console to open it.',
    target: () => {
      if (!tierManager.is3D()) {
        const px = firstVisible(['.px-canvas', '.px-ship']);
        if (px) return px;
      }
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      const w = Math.min(440, vw - 48);
      const h = Math.min(240, vh - 220);
      return {
        left: Math.round((vw - w) / 2),
        top: Math.round(Math.max(84, (vh - h) / 2 - 20)),
        width: w,
        height: h,
        right: Math.round((vw + w) / 2),
        bottom: Math.round(Math.max(84, (vh - h) / 2 - 20) + h)
      };
    },
    pointerPath: rect => [
      { x: rect.left + rect.width * 0.25, y: rect.top + rect.height * 0.65 },
      { x: rect.left + rect.width * 0.52, y: rect.top + rect.height * 0.46, press: true },
      { x: rect.left + rect.width * 0.72, y: rect.top + rect.height * 0.56 }
    ]
  },
  {
    id: 'bridge-nav',
    section: 'bridge',
    route: '#/bridge',
    title: 'Ship Navigation',
    text: () => isMobileNav()
      ? 'You do not have to walk everywhere. Open this menu to jump straight to any station on the ship.'
      : 'You do not have to walk everywhere. Use this top bar to jump straight to any station on the ship.',
    target: () => isMobileNav()
      ? firstVisible(['#mobile-menu-btn', '#hud'])
      : firstVisible(['#hud-nav', '#mobile-menu-btn']),
    pointerPath: rect => {
      if (isMobileNav()) {
        return [
          { x: rect.left + rect.width * 0.8, y: rect.bottom + 24 },
          { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.55, press: true }
        ];
      }
      return [
        { x: rect.left + rect.width * 0.12, y: rect.top + rect.height * 0.55 },
        { x: rect.left + rect.width * 0.42, y: rect.top + rect.height * 0.55, press: true },
        { x: rect.left + rect.width * 0.74, y: rect.top + rect.height * 0.55, press: true }
      ];
    }
  },
  {
    id: 'bridge-controls',
    section: 'bridge',
    route: '#/bridge',
    title: 'Rank, 3D & Settings',
    text: 'Competition XP and your guild rank show up here. Flip 3D On or Off if your device slows down, and open your name menu for Crew and Settings.',
    target: () => firstVisible(['.hud-right', '.hud-controls', '#gfx-tier-toggle']),
    pointerPath: rect => {
      const gfx = firstVisible(['#gfx-tier-toggle']);
      const user = firstVisible(['#user-btn']);
      const pts = [];
      if (gfx) {
        const r = gfx.getBoundingClientRect();
        pts.push({ x: r.left + r.width * 0.5, y: r.top + r.height * 0.55, press: true });
      }
      if (user) {
        const r = user.getBoundingClientRect();
        pts.push({ x: r.left + r.width * 0.5, y: r.top + r.height * 0.55, press: true });
      }
      if (pts.length >= 2) return pts;
      return [
        { x: rect.left + rect.width * 0.25, y: rect.top + rect.height * 0.55 },
        { x: rect.left + rect.width * 0.78, y: rect.top + rect.height * 0.55, press: true }
      ];
    }
  },
  {
    id: 'starmap-story',
    section: 'starmap',
    route: '#/starmap',
    title: 'Star Map: Story Worlds',
    text: 'This is the Star Map. Under Story, pick any of the fourteen chemistry worlds to fly there and work its lab benches.',
    prepare: () => {
      const term = document.querySelector('.starmap-terminal');
      if (term) term.style.display = '';
      document.querySelector('[data-map-tab="learn"]')?.click();
    },
    target: () => firstVisible([
      '[data-map-panel="learn"] .galaxy-canvas',
      '[data-map-panel="learn"] .px-starmap',
      '[data-map-panel="learn"] .map-learn-row',
      '[data-map-panel="learn"]',
      '.map-tabs'
    ]),
    pointerPath: rect => [
      { x: rect.left + rect.width * 0.28, y: rect.top + rect.height * 0.55 },
      { x: rect.left + rect.width * 0.54, y: rect.top + rect.height * 0.42, press: true },
      { x: rect.left + rect.width * 0.74, y: rect.top + rect.height * 0.58 }
    ]
  },
  {
    id: 'starmap-contracts',
    section: 'starmap',
    route: '#/starmap',
    title: 'Star Map: Contracts',
    text: 'Switch to Contracts for The Charge Gardens. It is built for beginners and pays XP toward your guild Standings.',
    prepare: () => {
      const term = document.querySelector('.starmap-terminal');
      if (term) term.style.display = '';
      document.querySelector('[data-map-tab="sectors"]')?.click();
    },
    target: () => firstVisible([
      '[data-map-panel="sectors"] .glass-panel',
      '[data-map-panel="sectors"] .sector-card',
      '[data-map-panel="sectors"]',
      '.map-tabs'
    ]),
    pointerPath: rect => {
      const btn = firstVisible(['#launch-sector1-btn', '[data-map-panel="sectors"] .btn-primary']);
      if (btn) {
        const b = btn.getBoundingClientRect();
        return [
          { x: rect.left + rect.width * 0.35, y: rect.top + rect.height * 0.35 },
          { x: b.left + b.width * 0.5, y: b.top + b.height * 0.5, press: true }
        ];
      }
      return [
        { x: rect.left + rect.width * 0.3, y: rect.top + rect.height * 0.4 },
        { x: rect.left + rect.width * 0.55, y: rect.top + rect.height * 0.72, press: true }
      ];
    }
  },
  {
    id: 'learn-road',
    section: 'learn',
    route: '#/learn',
    title: 'The Study Road',
    text: 'Learn lists every chemistry world in order, all open from day one. Each world is a set of hands-on lab benches—no XP and no leaderboard pressure.',
    target: () => firstVisible(['.learn-world-row.is-resume', '.learn-world-row', '.learn-road']),
    pointerPath: rect => {
      const row = firstVisible(['.learn-world-row.is-resume', '.learn-world-row']);
      const meter = row?.querySelector('.learn-meter');
      const enter = row?.querySelector('.learn-enter-btn');
      if (meter && enter && isVisibleEl(meter) && isVisibleEl(enter)) {
        const m = meter.getBoundingClientRect();
        const e = enter.getBoundingClientRect();
        return [
          { x: m.left + m.width * 0.25, y: m.top + m.height * 0.5 },
          { x: e.left + e.width * 0.5, y: e.top + e.height * 0.5, press: true }
        ];
      }
      return [
        { x: rect.left + rect.width * 0.25, y: rect.top + rect.height * 0.5 },
        { x: rect.left + rect.width * 0.85, y: rect.top + rect.height * 0.55, press: true }
      ];
    }
  },
  {
    id: 'practice-drills',
    section: 'drills',
    route: '#/drills',
    title: 'Practice & Mastery',
    text: 'Finish any bench in Learn and its questions unlock here for Quick Runs, timed drills, and missed-question review. The bars below track your mastery.',
    target: () => firstVisible(['.drill-modes', '.m-drills']),
    pointerPath: rect => {
      const cards = [...document.querySelectorAll('.drill-card')].filter(isVisibleEl);
      if (cards.length >= 2) {
        return cards.slice(0, 3).map((c, idx) => {
          const r = c.getBoundingClientRect();
          return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.55, press: idx === 0 };
        });
      }
      return [
        { x: rect.left + rect.width * 0.2, y: rect.top + rect.height * 0.5, press: true },
        { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 },
        { x: rect.left + rect.width * 0.8, y: rect.top + rect.height * 0.5 }
      ];
    }
  },
  {
    id: 'briefing-case',
    section: 'casefile',
    route: '#/casefile',
    title: 'Briefing & Case Board',
    text: 'Every clue, message, and bench note from the Fifth Guild investigation files itself here. Hit Prologue anytime if you want to replay the opening story.',
    target: () => firstVisible(['.case-act', '.case-board', '.m-casefile']),
    pointerPath: rect => {
      const clue = firstVisible(['.case-clue']);
      const prologue = firstVisible(['#caseboard-briefing-btn']);
      const pts = [];
      if (clue) {
        const c = clue.getBoundingClientRect();
        pts.push({ x: c.left + c.width * 0.5, y: c.top + c.height * 0.5, press: true });
      } else {
        pts.push({ x: rect.left + rect.width * 0.35, y: rect.top + rect.height * 0.45, press: true });
      }
      if (prologue) {
        const p = prologue.getBoundingClientRect();
        pts.push({ x: p.left + p.width * 0.5, y: p.top + p.height * 0.5, press: true });
      }
      return pts;
    }
  }
];

let activeCleanup = null;

export function isSiteTourActive() {
  return Boolean(activeCleanup);
}

export function closeSiteTour() {
  activeCleanup?.();
}

function normalizeRect(target) {
  if (!target) return null;
  const r = typeof target.getBoundingClientRect === 'function' ? target.getBoundingClientRect() : target;
  if (!r || !(r.width > 4 && r.height > 4)) return null;
  const vw = window.innerWidth || 1280;
  const vh = window.innerHeight || 720;
  const left = Math.max(4, Math.min(vw - 12, r.left));
  const top = Math.max(4, Math.min(vh - 12, r.top));
  const right = Math.max(left + 8, Math.min(vw - 4, r.left + r.width));
  const bottom = Math.max(top + 8, Math.min(vh - 4, r.top + r.height));
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}

function waitFrames(n = 2) {
  return new Promise(resolve => {
    const step = left => {
      if (left <= 0) resolve();
      else requestAnimationFrame(() => step(left - 1));
    };
    step(n);
  });
}

async function navigateToRoute(hash) {
  if (window.location.hash !== hash) {
    window.location.hash = hash;
    await waitFrames(3);
  } else {
    await waitFrames(1);
  }
}

async function resolveStepTarget(step, guard) {
  // Poll briefly so async/afterPaint route renders finish mounting before we measure.
  const deadline = performance.now() + 700;
  while (performance.now() < deadline) {
    if (guard()) return null;
    step.prepare?.();
    const target = step.target?.();
    if (target) return target;
    await waitFrames(2);
  }
  if (guard()) return null;
  step.prepare?.();
  return step.target?.() || null;
}

function startPointerAnimation(ptrEl, pulseEl, pathEl, waypoints) {
  if (!waypoints || waypoints.length === 0) {
    ptrEl.style.opacity = '0';
    return () => {};
  }

  const reduced = Boolean(session.reduceMotion) ||
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

  const place = (x, y, pressing) => {
    ptrEl.style.opacity = '1';
    ptrEl.style.transform = `translate3d(${Math.round(x - 3)}px, ${Math.round(y - 2)}px, 0)`;
    if (pathEl) pathEl.setAttribute('fill', pressing ? '#e59b24' : '#dcd6cc');
    if (pulseEl) pulseEl.setAttribute('opacity', pressing ? '0.9' : '0');
  };

  if (reduced || waypoints.length === 1) {
    const p = waypoints[waypoints.length - 1];
    place(p.x, p.y, Boolean(p.press));
    return () => { ptrEl.style.opacity = '0'; };
  }

  // Smooth loop across waypoints with a brief amber press pulse at marked points.
  const SEG_MS = 900;
  const HOLD_MS = 450;
  const slotMs = SEG_MS + HOLD_MS;
  const cycleMs = waypoints.length * slotMs;
  const t0 = performance.now();
  let raf = 0;
  let stopped = false;

  const ease = u => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);

  const tick = now => {
    if (stopped) return;
    const elapsed = (now - t0) % cycleMs;
    const idx = Math.floor(elapsed / slotMs);
    const local = elapsed - idx * slotMs;
    const from = waypoints[idx];
    const to = waypoints[(idx + 1) % waypoints.length];

    if (local < SEG_MS) {
      const k = ease(local / SEG_MS);
      place(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k, false);
    } else {
      const holdU = (local - SEG_MS) / HOLD_MS;
      const pressing = Boolean(to.press) && holdU < 0.72;
      place(to.x, to.y, pressing);
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    ptrEl.style.opacity = '0';
  };
}

/**
 * Launch the multi-screen guided site tour.
 * @param {{ force?: boolean, returnTo?: string }} opts
 */
export function startSiteTour({ force = false, returnTo = '#/bridge' } = {}) {
  if (activeCleanup) return;
  if (!force && session.hasFlag('siteTourDone')) return;

  session.setFlag('siteTourPending', false);

  let stepIdx = 0;
  let renderSeq = 0;
  let stopPointer = null;
  let closed = false;

  const overlay = document.createElement('div');
  overlay.id = 'site-tour-overlay';
  overlay.className = 'site-tour-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'site-tour-title');
  overlay.innerHTML = `
    <div class="site-tour-spotlight" aria-hidden="true"></div>
    <div class="site-tour-pointer" aria-hidden="true">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
        <circle class="site-tour-pulse" cx="4" cy="4" r="9" stroke="#e59b24" stroke-width="2" opacity="0"/>
        <path d="M3 2 L14 15 L8.5 14 L5.5 21 Z" fill="#dcd6cc" stroke="#080708" stroke-width="1.6" stroke-linejoin="round"/>
      </svg>
    </div>
    <div class="site-tour-card"></div>
  `;
  document.body.appendChild(overlay);
  stage.syncTouchControls?.(performance.now(), true);

  const spot = overlay.querySelector('.site-tour-spotlight');
  const ptr = overlay.querySelector('.site-tour-pointer');
  const pulse = overlay.querySelector('.site-tour-pulse');
  const ptrPath = overlay.querySelector('.site-tour-pointer path');
  const card = overlay.querySelector('.site-tour-card');

  const positionCardAndSpot = rect => {
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const pad = 8;
    const cw = card.offsetWidth || 340;
    const ch = card.offsetHeight || 200;

    if (!rect) {
      spot.style.display = 'none';
      card.style.left = `${Math.round(Math.max(8, (vw - cw) / 2))}px`;
      card.style.top = `${Math.round(Math.max(68, vh - ch - 24))}px`;
      return;
    }

    spot.style.display = 'block';
    const sx = Math.max(4, rect.left - pad);
    const sy = Math.max(4, rect.top - pad);
    const sw = Math.min(vw - sx - 4, rect.width + pad * 2);
    const sh = Math.min(vh - sy - 4, rect.height + pad * 2);
    spot.style.left = `${Math.round(sx)}px`;
    spot.style.top = `${Math.round(sy)}px`;
    spot.style.width = `${Math.round(sw)}px`;
    spot.style.height = `${Math.round(sh)}px`;

    // Candidate placements: below spotlight, above spotlight, right, left, or docked bottom/top.
    const margin = 14;
    const hudSafeTop = 64;
    const clampX = x => Math.max(8, Math.min(vw - cw - 8, x));
    const clampY = y => Math.max(hudSafeTop, Math.min(vh - ch - 12, y));
    const overlaps = (x, y) => !(x + cw + 6 < sx || x > sx + sw + 6 || y + ch + 6 < sy || y > sy + sh + 6);

    const candidates = [
      [clampX(sx + sw / 2 - cw / 2), sy + sh + margin],
      [clampX(sx + sw / 2 - cw / 2), sy - ch - margin],
      [sx + sw + margin, clampY(sy)],
      [sx - cw - margin, clampY(sy)],
      [clampX(vw - cw - 16), vh - ch - 16],
      [clampX(vw - cw - 16), hudSafeTop],
      [8, vh - ch - 16]
    ];

    const fits = ([x, y]) =>
      x >= 8 && y >= 8 && x + cw <= vw - 8 && y + ch <= vh - 8 && !overlaps(x, y);

    const chosen = candidates.find(fits) || [
      clampX(vw - cw - 16),
      sy > vh / 2 ? hudSafeTop : Math.max(hudSafeTop, vh - ch - 16)
    ];

    card.style.left = `${Math.round(chosen[0])}px`;
    card.style.top = `${Math.round(chosen[1])}px`;
  };

  let currentTarget = null;

  const reposition = () => {
    if (closed) return;
    const st = SITE_TOUR_STEPS[stepIdx];
    const target = (currentTarget && typeof currentTarget.getBoundingClientRect === 'function' && currentTarget.isConnected)
      ? currentTarget
      : st.target?.();
    const rect = normalizeRect(target);
    positionCardAndSpot(rect);
  };

  const finish = () => {
    if (closed) return;
    closed = true;
    renderSeq++;
    stopPointer?.();
    stopPointer = null;
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', reposition);
    window.removeEventListener('scroll', reposition, true);
    overlay.remove();
    activeCleanup = null;
    session.setFlag('siteTourDone', true);
    stage.syncTouchControls?.(performance.now(), true);
    soundscape.playNavRelayClick?.();
    if (returnTo && window.location.hash !== returnTo) {
      window.location.hash = returnTo;
    }
  };
  activeCleanup = finish;

  const onKey = e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      finish();
    } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
      e.preventDefault();
      if (stepIdx >= SITE_TOUR_STEPS.length - 1) finish();
      else { stepIdx++; soundscape.playCrtTick?.(); showStep(); }
    } else if (e.key === 'ArrowLeft' && stepIdx > 0) {
      e.preventDefault();
      stepIdx--;
      soundscape.playCrtTick?.();
      showStep();
    }
  };

  window.addEventListener('keydown', onKey);
  window.addEventListener('resize', reposition);
  window.addEventListener('scroll', reposition, true);

  async function showStep() {
    const mySeq = ++renderSeq;
    const guard = () => closed || mySeq !== renderSeq;
    stopPointer?.();
    stopPointer = null;
    ptr.style.opacity = '0';

    const st = SITE_TOUR_STEPS[stepIdx];
    const isLast = stepIdx === SITE_TOUR_STEPS.length - 1;
    const activeSecIdx = SITE_TOUR_SECTIONS.findIndex(s => s.id === st.section);
    const bodyText = typeof st.text === 'function' ? st.text() : st.text;

    card.innerHTML = `
      <div class="site-tour-sections" aria-label="Tour sections">
        ${SITE_TOUR_SECTIONS.map((sec, idx) => {
          const cls = idx < activeSecIdx ? 'is-done' : idx === activeSecIdx ? 'is-active' : '';
          return `
            <div class="site-tour-sec ${cls}">
              <span class="site-tour-sec-bar" aria-hidden="true"></span>
              <span class="site-tour-sec-label">${esc(sec.label)}</span>
            </div>
          `;
        }).join('')}
      </div>
      <div class="site-tour-head">
        <div class="site-tour-speaker">
          <span class="site-tour-dot" aria-hidden="true"></span>
          <h2 class="site-tour-title" id="site-tour-title">${esc(st.title)}</h2>
        </div>
        <span class="tag live">${stepIdx + 1} / ${SITE_TOUR_STEPS.length}</span>
      </div>
      <div class="site-tour-byline">Quartermaster Vess</div>
      <p class="site-tour-text">${esc(bodyText)}</p>
      <div class="site-tour-actions">
        ${stepIdx > 0 ? '<button type="button" class="btn-secondary" data-stour="back">Back</button>' : '<span></span>'}
        <div class="site-tour-actions-right">
          ${isLast ? '' : '<button type="button" class="btn-secondary" data-stour="skip">Skip</button>'}
          <button type="button" class="btn-primary" data-stour="${isLast ? 'done' : 'next'}">${isLast ? 'Done' : 'Next'}</button>
        </div>
      </div>
    `;

    card.querySelectorAll('[data-stour]').forEach(btn => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.stour;
        if (act === 'skip' || act === 'done') { finish(); return; }
        stepIdx = Math.max(0, Math.min(SITE_TOUR_STEPS.length - 1, stepIdx + (act === 'next' ? 1 : -1)));
        soundscape.playCrtTick?.();
        showStep();
      });
    });

    await navigateToRoute(st.route);
    if (guard()) return;

    const target = await resolveStepTarget(st, guard);
    if (guard()) return;

    currentTarget = target;
    if (target && typeof target.scrollIntoView === 'function') {
      const r = target.getBoundingClientRect();
      if (r.top < 64 || r.bottom > (window.innerHeight || 720) - 24) {
        target.scrollIntoView({ block: 'center', behavior: 'auto' });
        await waitFrames(2);
        if (guard()) return;
      }
    }

    const rect = normalizeRect(target);
    positionCardAndSpot(rect);
    card.querySelector('[data-stour="next"], [data-stour="done"]')?.focus({ preventScroll: true });

    if (rect && typeof st.pointerPath === 'function') {
      const pts = st.pointerPath(rect);
      stopPointer = startPointerAnimation(ptr, pulse, ptrPath, pts);
    }
  }

  showStep();
}
