/**
 * layout.js — Shared page furniture.
 *
 * Every screen builds its header, stat readouts and empty states from here so the
 * site reads as one continuous machine instead of seven separately-styled pages.
 */

import { resolvePixelSceneId } from '../pixel/scenes.js';
import '../pixel/player.js';
import { loopHtml } from './loop-video.js';
import { tierManager } from '../three/tier.js';

/** What stands in the banner: the rendered video at 3D On, the pixel scene at 3D Off. Neither ever shows in the other's place. */
function bannerInner(scene, loop) {
  if (tierManager.is3D()) return loopHtml(loop, 'banner-loop');
  const id = resolvePixelSceneId(scene);
  return id ? `<canvas class="banner-pixel-canvas" data-pixel-scene="${id}" aria-hidden="true"></canvas>` : '';
}

// A page that stays up when 3D is switched on or off (Learn, Practice) trades its banner where it stands. Asked for with the first
// banner rather than as this file loads: `tier.js` can reach this file while it is still loading itself.
let watching = false;
function watchTier() {
  if (watching || typeof document === 'undefined') return;
  watching = true;
  tierManager.subscribe(() => {
    document.querySelectorAll('.panel-banner[data-scene]').forEach(el => { el.innerHTML = bannerInner(el.dataset.scene, el.dataset.loopId); });
  });
}

/** The picture at the top of a page. `scene` is its pixel scene (`src/pixel/scenes.js`), `loop` its video (`loops.json`). */
function banner({ scene = '', loop = '' }) {
  if (scene || loop) watchTier();
  const inner = bannerInner(scene, loop);
  return inner ? `<div class="panel-banner" data-scene="${scene}" data-loop-id="${loop}">${inner}</div>` : '';
}

/**
 * Standard screen header: the banner, kicker, title, one-line subtitle, actions.
 * @param {{scene?: string, loop?: string, eyebrow?: string, title: string, subtitle?: string, actions?: string}} opts
 */
export function pageHeader(opts = {}) {
  const { eyebrow, title, subtitle, actions } = opts;
  return `
    <header class="glass-panel page-header">
      ${banner(opts)}
      <div class="page-header-body">
        <div>
          ${eyebrow ? `<div class="eyebrow">${eyebrow}</div>` : ''}
          <h1 class="page-title">${title}</h1>
          ${subtitle ? `<p class="page-sub">${subtitle}</p>` : ''}
        </div>
        ${actions ? `<div class="page-actions">${actions}</div>` : ''}
      </div>
    </header>
  `;
}

/**
 * Readout strip of label/value pairs.
 * @param {Array<{label: string, value: string|number, plain?: boolean}>} tiles
 */
export function statRow(tiles = []) {
  return `
    <div class="stat-row">
      ${tiles.map(t => `
        <div class="stat-tile">
          <div class="stat-label">${t.label}</div>
          <div class="stat-value ${t.plain ? 'plain' : ''}">${t.value}</div>
        </div>
      `).join('')}
    </div>
  `;
}

/**
 * The three-step signup journey rail, shared by register / onboarding.
 * @param {number} current 1 = account, 2 = team, 3 = bridge
 */
export function stepRail(current = 1, customSteps = null) {
  const steps = customSteps || [
    { n: 1, label: 'Account' },
    { n: 2, label: 'Guild' },
    { n: 3, label: 'Oath' },
    { n: 4, label: 'Storyline' }
  ];
  return `
    <nav class="step-rail" aria-label="Sign-up progress">
      ${steps.map((s, i) => `
        ${i > 0 ? '<span class="step-sep" aria-hidden="true">────</span>' : ''}
        <span class="step-node ${s.n === current ? 'active' : ''} ${s.n < current ? 'done' : ''}"
              ${s.n === current ? 'aria-current="step"' : ''}>
          <span class="step-num">${s.n < current ? '\u00b7' : s.n}</span>
          ${s.label}
        </span>
      `).join('')}
    </nav>
  `;
}

/**
 * Empty-state block for screens with nothing to show yet.
 */
export function emptyState({ icon = '', title, body, action = '' }) {
  return `
    <div class="glass-panel empty-state">
      ${icon ? `<div class="empty-icon" aria-hidden="true">${icon}</div>` : ''}
      <h2 class="section-title">${title}</h2>
      ${body ? `<p class="page-sub" style="margin: 0 auto 1.5rem;">${body}</p>` : ''}
      ${action}
    </div>
  `;
}

export { esc } from './escape.js';
