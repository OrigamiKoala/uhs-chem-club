/**
 * landing.js — Front door & Scene 0 Cold Open.
 *
 * An unauthenticated visitor lands directly into the Avalon cold open:
 * CRT powers on, Vess speaks over comms:
 * "Signal's weak out here. If you can read this, the Avalon's still hiring."
 * Two switches: Sign On (#/register) and Try a Pylon (#/demo).
 */

import { session } from '../session.js';
import { stage } from '../three/stage.js';
import { gameMode } from '../game-mode.js';
import { esc } from '../ui/layout.js';

export function renderLanding(container) {
  if (stage.cameraRig) {
    stage.cameraRig.moveTo('cockpit');
  }

  const isAuthed = session.token && session.player;
  const p = session.player || {};
  const t = session.team || {};

  container.innerHTML = `
    <div class="landing-backdrop" aria-hidden="true"></div>
    <div class="screen-container m-screen m-landing" style="max-width: 560px;">
      <div class="glass-panel" style="padding: 0;">

        <div class="panel-banner tall" style="margin-bottom: 0; border: none; border-bottom: 1px solid var(--border-durasteel);">
          <video class="landing-reel" src="/art/landing-reel.mp4" poster="/art/landing-reel.jpg" autoplay muted loop playsinline preload="auto" aria-hidden="true"></video>
        </div>

        <div class="landing-body" style="padding: 1.8rem 1.8rem 2rem; text-align: center;">
          <h1 class="landing-title" style="font-family: var(--font-imperial); font-size: var(--fs-hero); letter-spacing: 0.12em; font-weight: 700; margin: 0.4rem 0 0; color: var(--text-bright);">
            AVALON
          </h1>
          <p class="landing-tagline">A video game to teach chemistry</p>
          <div class="landing-divider"></div>

          ${isAuthed ? `
            <p class="page-sub" style="margin: 0 auto 1.75rem; max-width: 34ch;">
              ${esc(p.display_name || 'Crew')} — ${esc(t.name || t.team_id || 'unassigned')}
            </p>

            <div class="m-cta-stack" style="display: flex; flex-direction: column; gap: 0.65rem; max-width: 280px; margin: 0 auto;">
              <a href="#/bridge" class="btn-primary" style="text-decoration: none;">
                Bridge
              </a>
              <button type="button" id="landing-signout-btn" class="btn-secondary" style="color: var(--text-muted); border-style: dashed;">
                Sign Out
              </button>
            </div>
          ` : `
            <div class="m-cta-stack" style="display: flex; flex-direction: column; gap: 0.65rem; max-width: 280px; margin: 0 auto;">
              <a href="#/register" class="btn-primary" id="sign-on-cta" style="text-decoration: none;">
                Create Account
              </a>
              <a href="#/login" class="btn-secondary" style="text-decoration: none;">
                Sign In
              </a>
              <a href="#/demo" class="btn-secondary" style="text-decoration: none;">
                Try Demo
              </a>
              <button type="button" id="landing-guest-btn" class="btn-secondary">
                Continue as Guest
              </button>
            </div>
          `}
        </div>

      </div>
    </div>
  `;

  const reel = container.querySelector('.landing-reel');
  if (reel) {
    reel.muted = true;
    reel.play().catch(() => {});
  }

  const guestBtn = container.querySelector('#landing-guest-btn');
  if (guestBtn) {
    guestBtn.addEventListener('click', () => {
      gameMode.autoEnter();
      session.startGuest();
      window.location.hash = session.hasFlag('story_onboarding_completed') ? '#/bridge' : '#/onboarding';
    });
  }

  const signoutBtn = container.querySelector('#landing-signout-btn');
  if (signoutBtn) {
    signoutBtn.addEventListener('click', () => {
      session.clear();
      renderLanding(container);
    });
  }
}
