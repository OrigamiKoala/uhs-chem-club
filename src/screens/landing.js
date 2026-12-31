/**
 * landing.js — the landing page: the name, one line, and the ways in, over a night sky that the Avalon flies through as the page is
 * scrolled. The sky, the flight and the page's styles are in src/landing/, which index.html carries, so on a first visit the page is up
 * before this file is; this draws it on every later one.
 *
 * index.html holds the same markup: change both together (`verify:seo`, `verify:landing`).
 */

import { session } from '../session.js';
import { stage } from '../three/stage.js';
import { esc } from '../ui/layout.js';
import { syncLandingSky } from '../ui/landing-sky.js';

export function renderLanding(container) {
  if (stage.cameraRig) {
    stage.cameraRig.moveTo('cockpit');
  }

  const isAuthed = session.token && session.player;
  const p = session.player || {};
  const t = session.team || {};

  container.innerHTML = `
    <div class="screen-container m-screen m-landing">
      <div class="landing-stage">
        <div class="landing-title-group">
          <h1 class="landing-wordmark">AVALON</h1>
          <p class="landing-tagline">A video game to teach chemistry</p>
        </div>
        ${isAuthed ? `
          <p class="page-sub landing-crew">
            ${esc(p.display_name || 'Crew')} — ${esc(t.name || t.team_id || 'unassigned')}
          </p>
          <div class="landing-actions">
            <button type="button" id="landing-signout-btn" class="landing-btn landing-btn-secondary">Sign Out</button>
            <a href="#/bridge" class="landing-btn landing-btn-primary">Bridge</a>
          </div>
        ` : `
          <div class="landing-actions">
            <a href="#/demo" class="landing-btn landing-btn-secondary">Try Demo</a>
            <a href="#/register" class="landing-btn landing-btn-primary" id="sign-on-cta">Play</a>
          </div>
        `}
        <p class="landing-said">Explore the mysteries. Learn chemistry. Dismantle the guardians. Practice what you learn.</p>
        <span class="landing-cue" aria-hidden="true"></span>
      </div>
    </div>
  `;

  container.querySelector('#landing-signout-btn')?.addEventListener('click', () => {
    session.clear();
    renderLanding(container);
    syncLandingSky('/landing');
  });
}
