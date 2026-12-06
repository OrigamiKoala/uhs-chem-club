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
import { soundscape } from '../audio/soundscape.js';

export function renderLanding(container) {
  if (stage.cameraRig) {
    stage.cameraRig.moveTo('cockpit');
  }

  const isAuthed = session.token && session.player;
  const p = session.player || {};
  const t = session.team || {};
  const isMuted = session.sound?.muted;

  container.innerHTML = `
    <div class="screen-container m-screen m-landing" style="max-width: 560px;">
      <div class="glass-panel" style="padding: 0;">

        <div class="panel-banner tall" style="margin-bottom: 0; border: none; border-bottom: 1px solid var(--border-durasteel);">
          <video class="banner-video" poster="/art/cockpit.jpg" playsinline autoplay loop muted preload="auto">
            <source src="/video/cockpit_loop.webm" type="video/webm">
            <source src="/video/cockpit_loop.mp4" type="video/mp4">
            <img src="/art/cockpit.jpg" alt="" />
          </video>
        </div>

        <div class="landing-body" style="padding: 1.8rem 1.8rem 2rem; text-align: center;">
          <h1 class="landing-title" style="font-family: var(--font-imperial); font-size: var(--fs-hero); letter-spacing: 0.12em; font-weight: 700; margin: 0.4rem 0 0; color: var(--text-bright);">
            AVALON
          </h1>
          <div style="height: 1px; background: linear-gradient(90deg, transparent, var(--border-durasteel) 25%, var(--border-durasteel) 75%, transparent); margin: 0.9rem 0 0.85rem;"></div>

          ${isAuthed ? `
            <p class="page-sub" style="margin: 0 auto 1.75rem; max-width: 34ch;">
              ${esc(p.display_name || 'Crew')} — ${esc(t.name || t.team_id || 'unassigned')}
            </p>

            <div class="m-cta-stack" style="display: flex; flex-direction: column; gap: 0.65rem; max-width: 280px; margin: 0 auto;">
              <a href="${session.teamId ? '#/bridge' : '#/onboarding'}" class="btn-primary" style="text-decoration: none;">
                ${session.teamId ? 'Bridge' : 'Choose Guild'}
              </a>
              <a href="#/leaderboard" class="btn-secondary" style="text-decoration: none;">Standings</a>
              <button type="button" id="landing-signout-btn" class="btn-secondary" style="color: var(--text-muted); border-style: dashed;">
                Sign Out
              </button>
            </div>
          ` : `
            <div class="m-cta-stack" style="display: flex; flex-direction: column; gap: 0.65rem; max-width: 280px; margin: 0 auto;">
              <a href="#/register" class="btn-primary" id="sign-on-cta" style="text-decoration: none;">
                Create Account
              </a>
              <a href="#/demo" class="btn-secondary" style="text-decoration: none;">
                Try Demo
              </a>
              <button type="button" id="landing-guest-btn" class="btn-secondary">
                Continue as Guest
              </button>
              <div class="m-foot" style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.8rem; font-family: var(--font-mono); font-size: var(--fs-caption);">
                <a href="#/login" class="link-accent">Sign in</a>
                <button type="button" id="landing-sound-btn" class="btn-chip" style="font-size: var(--fs-label);">
                  ${isMuted ? 'Sound off' : 'Sound on'}
                </button>
              </div>
            </div>
          `}
        </div>

      </div>
    </div>
  `;

  const guestBtn = container.querySelector('#landing-guest-btn');
  if (guestBtn) {
    guestBtn.addEventListener('click', () => {
      gameMode.autoEnter();
      session.startGuest();
      window.location.hash = session.teamId ? '#/bridge' : '#/onboarding';
    });
  }

  const signoutBtn = container.querySelector('#landing-signout-btn');
  if (signoutBtn) {
    signoutBtn.addEventListener('click', () => {
      session.clear();
      renderLanding(container);
    });
  }

  const landingSoundBtn = container.querySelector('#landing-sound-btn');
  if (landingSoundBtn) {
    landingSoundBtn.addEventListener('click', () => {
      const nextMuted = !session.sound?.muted;
      session.setSound({ muted: nextMuted });
      landingSoundBtn.textContent = nextMuted ? 'Sound off' : 'Sound on';
      landingSoundBtn.classList.toggle('warn', nextMuted);
      if (!nextMuted) soundscape.playToggleClack();
    });
  }
}
