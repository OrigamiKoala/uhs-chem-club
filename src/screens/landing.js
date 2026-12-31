/**
 * landing.js — Front door & Scene 0 Cold Open.
 *
 * An unauthenticated visitor lands directly into the Avalon cold open:
 * CRT powers on, Vess speaks over comms:
 * "Signal's weak out here. If you can read this, the Avalon's still hiring."
 * Two switches: Sign On (#/register) and Try a Pylon (#/demo).
 *
 * The links under them lead to the plain pages (build/pages.mjs). index.html holds the same title, tagline and links
 * for readers that run no scripts: change both together (`verify:seo`).
 */

import { session } from '../session.js';
import { stage } from '../three/stage.js';
import { esc } from '../ui/layout.js';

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
            <a href="#/bridge" class="landing-btn landing-btn-primary">
              Bridge
            </a>
            <button type="button" id="landing-signout-btn" class="landing-btn landing-btn-secondary">
              Sign Out
            </button>
          </div>
        ` : `
          <div class="landing-actions">
            <a href="#/demo" class="landing-btn landing-btn-secondary">
              Try Demo
            </a>
            <a href="#/register" class="landing-btn landing-btn-primary" id="sign-on-cta">
              Play
            </a>
          </div>
        `}

        <nav class="landing-links" aria-label="More">
          <a href="/topics">Chemistry Topics</a>
          <a href="/about">About</a>
        </nav>

      </div>
    </div>
  `;

  const signoutBtn = container.querySelector('#landing-signout-btn');
  if (signoutBtn) {
    signoutBtn.addEventListener('click', () => {
      session.clear();
      renderLanding(container);
    });
  }
}
