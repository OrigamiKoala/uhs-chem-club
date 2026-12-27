/**
 * onboarding.js — Mission Briefing shown once after registration or guest start.
 */

import { session } from '../session.js';
import { stage } from '../three/stage.js';
import { esc } from '../ui/layout.js';
import { soundscape } from '../audio/soundscape.js';
import { CAMPAIGN_STORY } from '../story/saga.js';
import { campaignBriefingIds } from '../story/lore.js';
import { hasCutscene, playCutscene } from '../ui/cutscene-player.js';
import { beginLoading } from '../ui/loading-screen.js';

export async function renderOnboarding(container) {
  if (session.hasFlag('story_onboarding_completed')) {
    container.innerHTML = '';
    window.location.hash = '#/bridge';
    return;
  }

  if (stage.cameraRig) {
    stage.cameraRig.moveTo('cockpit');
  }

  const routeAtEntry = window.location.hash;
  const routeChanged = () => window.location.hash !== routeAtEntry;
  let committing = false;
  let scene4KeyDown = null;

  function commitLaunch() {
    if (committing) return;
    committing = true;

    const endLoading = beginLoading();

    session.setFlag('sessionZeroDone', true);
    session.setFlag('story_onboarding_completed', true);
    if (!session.hasFlag('siteTourDone')) {
      session.setFlag('siteTourPending', true);
    }

    container.innerHTML = '';
    if (window.location.hash === '#/bridge') {
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    } else {
      window.location.hash = '#/bridge';
    }
    endLoading();
  }

  function renderScene4() {

    session.recordNotebookMany(campaignBriefingIds());

    if (hasCutscene('intro')) {
      container.innerHTML = '';
      playCutscene('intro', { title: 'Mission Briefing', doneLabel: 'Acknowledge Orders & Disembark' }).then(() => {
        if (!routeChanged()) commitLaunch();
      });
      return;
    }

    let currentPara = 0;
    const PARAGRAPHS = [...CAMPAIGN_STORY];

    function renderSlideHtml() {
      const item = PARAGRAPHS[currentPara];
      const isLast = currentPara === PARAGRAPHS.length - 1;
      const total = PARAGRAPHS.length;

      return `
        <div class="screen-container m-screen m-onboarding m-storyline" style="max-width: 720px;">
          <div class="m-topbar" style="display: flex; justify-content: flex-end; align-items: center; margin-bottom: 0.8rem;">
            <button type="button" id="skip-to-bridge-btn-4" class="eyebrow m-skip" style="background: none; border: none; cursor: pointer; text-decoration: underline; color: var(--text-muted);">
              Skip to Bridge
            </button>
          </div>

          <div class="glass-panel" style="padding: 1.25rem;">
            <!-- Header -->
            <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.85rem; border-bottom: 1px solid var(--border-durasteel); padding-bottom: 0.5rem;">
              <h2 style="font-family: var(--font-display); font-size: var(--fs-headline); font-weight: 700; text-transform: uppercase; color: var(--text-bright); margin: 0;">
                The Avalon & The Rim
              </h2>
            </div>

            <!-- Novelistic Story Card (Paragraph Form) -->
            <div class="story-novel-box" id="onboarding-story-box-interactive" role="button" tabindex="0" title="Click or press Space to advance">
              <div>
                <div class="story-novel-header">
                  <div class="story-novel-speaker">
                    ${esc(item.speaker)}
                  </div>
                  <div class="story-novel-step-badge">
                    ${currentPara + 1} / ${total}
                  </div>
                </div>

                <p class="story-novel-text">
                  ${esc(item.text)}
                </p>
              </div>

              <div>
                <div class="story-novel-footer">
                  <div class="story-novel-dots">
                    ${Array.from({ length: total }, (_, i) => `
                      <span class="story-novel-dot ${i === currentPara ? 'active' : ''}"></span>
                    `).join('')}
                  </div>
                  <div class="story-novel-hint">
                    ${isLast ? '' : 'Click or press Space to continue'}
                  </div>
                </div>
              </div>
            </div>

            <!-- Navigation Footer -->
            <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-durasteel); padding-top: 0.85rem; margin-top: 1.15rem;">
              <div>
                ${currentPara > 0 ? `
                  <button type="button" id="story-slide-prev-btn" class="btn-secondary" style="padding: 7px 14px; font-size: var(--fs-small);">
                    Back
                  </button>
                ` : ''}
              </div>

              <div style="display: flex; gap: 0.5rem; align-items: center;">
                ${!isLast ? `
                  <button type="button" id="story-slide-next-btn" class="btn-primary" style="padding: 8px 18px; font-size: var(--fs-detail); letter-spacing: 0.08em;">
                    Continue
                  </button>
                ` : `
                  <button type="button" id="story-slide-next-btn" class="btn-primary" style="padding: 8px 20px; font-size: var(--fs-detail); letter-spacing: 0.08em; background: var(--accent-gold); color: #000; font-weight: 700;">
                    Continue to Bridge
                  </button>
                `}
              </div>
            </div>
          </div>
        </div>
      `;
    }

    function advance() {
      if (currentPara < PARAGRAPHS.length - 1) {
        currentPara++;
        soundscape.playToggleClack();
        updateSlide();
      } else {
        soundscape.playBondSnap();
        window.removeEventListener('keydown', handleKeyDown);
        commitLaunch();
      }
    }

    function regress() {
      if (currentPara > 0) {
        currentPara--;
        soundscape.playToggleClack();
        updateSlide();
      }
    }

    function handleKeyDown(e) {
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.code === 'Space' || e.code === 'ArrowRight' || e.code === 'Enter') {
        e.preventDefault();
        advance();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        regress();
      }
    }

    function updateSlide() {
      container.innerHTML = renderSlideHtml();
      bindSlideEvents();
    }

    function bindSlideEvents() {
      container.querySelector('#skip-to-bridge-btn-4')?.addEventListener('click', () => {
        soundscape.playToggleClack();
        window.removeEventListener('keydown', handleKeyDown);
        commitLaunch();
      });

      container.querySelector('#story-slide-prev-btn')?.addEventListener('click', () => {
        regress();
      });

      container.querySelector('#story-slide-next-btn')?.addEventListener('click', () => {
        advance();
      });

      container.querySelector('#onboarding-story-box-interactive')?.addEventListener('click', () => {
        advance();
      });
    }

    if (scene4KeyDown) window.removeEventListener('keydown', scene4KeyDown);
    scene4KeyDown = handleKeyDown;
    window.addEventListener('keydown', scene4KeyDown);
    updateSlide();
  }

  // Cleanup listeners when navigating away
  const onRouteCleanup = () => {
    if (scene4KeyDown) window.removeEventListener('keydown', scene4KeyDown);
    window.removeEventListener('hashchange', onRouteCleanup);
  };
  window.addEventListener('hashchange', onRouteCleanup);

  renderScene4();
}
