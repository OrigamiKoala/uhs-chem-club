/**
 * story-modal.js — Storyline onboarding and sector briefing modals.
 *
 * Provides:
 *   - openWorldStoryModal(world, opts): a world's briefing — its arrival cutscene (`ui/cutscene-player.js`), or the
 *     text card when the world has none.
 *   - openCampaignStoryModal(opts): the campaign briefing — the opening cutscene, or the text card as a fallback.
 */

import { showModal, closeModal } from '../ui/modal.js';
import { soundscape } from '../audio/soundscape.js';
import { getEpisode, CAMPAIGN_STORY } from './saga.js';
import { worldBriefingIds, campaignBriefingIds } from './lore.js';
import { session } from '../session.js';
import { esc } from '../ui/layout.js';
import { hasCutscene, playCutscene } from '../ui/cutscene-player.js';

/**
 * Open the mission briefing modal for a specific world.
 * @param {object|string} worldOrId
 * @param {{ isPreLaunch?: boolean, onLaunch?: Function, onClose?: Function }} opts
 */
export function openWorldStoryModal(worldOrId, opts = {}) {
  const worldId = typeof worldOrId === 'string' ? worldOrId : worldOrId?.id;
  const episode = getEpisode(worldId) || {
    worldId,
    worldName: typeof worldOrId === 'object' ? worldOrId.world : worldId,
    act: 'act1',
    arrival: 'Fifth Guild activity detected in this sector.',
    objective: 'Inspect the damaged stations and find what they left behind.',
    closing: 'Sector secured.',
    spoilFamily: 'Fifth Guild gear'
  };

  const paragraphs = (episode.paragraphs && episode.paragraphs.length > 0)
    ? episode.paragraphs
    : [episode.arrival, episode.objective].filter(Boolean);

  const worldName = episode.worldName || (typeof worldOrId === 'object' ? worldOrId.world : worldId);
  const worldTitle = typeof worldOrId === 'object' ? worldOrId.title : 'Tactical Mission';
  const worldUnit = typeof worldOrId === 'object' ? worldOrId.unit : 'Sector';
  const isPreLaunch = Boolean(opts.isPreLaunch || opts.onLaunch);

  session.setFlag(`story_world_seen_${worldId}`, true);
  // The whole briefing is filed the moment it opens, so skipping it never costs
  // the player the lore: the notebook is where they catch up.
  session.recordNotebookMany(worldBriefingIds(worldId));

  // A world with an arrival cutscene shows it in place of the text card; the lines are the same.
  if (hasCutscene(worldId)) {
    playCutscene(worldId, { title: worldName, doneLabel: isPreLaunch ? 'Take Off' : 'Done' }).then(result => {
      if (result === 'done' && opts.onLaunch) opts.onLaunch();
      else opts.onClose?.();
    });
    return;
  }

  let currentIdx = 0;

  function getSpeaker() {
    return 'Vess';
  }

  function renderModalBody() {
    const currentText = paragraphs[currentIdx] || '';
    const currentSpeaker = getSpeaker();
    const total = paragraphs.length;
    const isLast = currentIdx === total - 1;

    return `
      <div class="story-briefing-modal" style="max-width: 660px; margin: 0 auto; text-align: left;">
        <!-- Header -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.85rem; border-bottom: 1px solid var(--border-durasteel); padding-bottom: 0.6rem;">
          <div>
            <h2 style="font-family: var(--font-imperial); font-size: var(--fs-heading); font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--text-bright); margin: 0;">
              ${esc(worldName)}
            </h2>
          </div>
          <div style="display: flex; align-items: center; gap: 0.6rem;">
            <button type="button" id="story-modal-close-x" class="terminal-close-btn" aria-label="Close briefing" style="padding: 4px 10px; font-family: var(--font-mono); font-size: var(--fs-caption); border: 1px solid var(--border-durasteel); background: transparent; color: var(--text-muted); cursor: pointer;">
              ✕
            </button>
          </div>
        </div>

        <!-- Novelistic Story Card (Paragraph Form) -->
        <div class="story-novel-box" style="cursor: default;">
          <div>
            <div class="story-novel-header">
              <div class="story-novel-speaker">
                ${esc(currentSpeaker)}
              </div>
              <div class="story-novel-step-badge">
                ${currentIdx + 1} / ${total}
              </div>
            </div>

            <p class="story-novel-text">
              ${esc(currentText)}
            </p>
          </div>

          <div>
            <div class="story-novel-footer">
              <div class="story-novel-dots">
                ${Array.from({ length: total }, (_, i) => `
                  <span class="story-novel-dot ${i === currentIdx ? 'active' : ''}"></span>
                `).join('')}
              </div>
            </div>
          </div>
        </div>

        <!-- Footer Actions -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 1.15rem; padding-top: 0.75rem; border-top: 1px solid var(--border-durasteel);">
          <div>
            ${currentIdx > 0 ? `
              <button type="button" id="story-prev-btn" class="btn-secondary" style="padding: 7px 14px; font-size: var(--fs-small);">
                ◀ Back
              </button>
            ` : ''}
          </div>

          <div style="display: flex; gap: 0.5rem; align-items: center;">
            <button type="button" id="story-footer-skip-btn" class="btn-secondary" style="padding: 7px 12px; font-size: var(--fs-small); color: var(--text-muted);" title="Skip">
              Skip
            </button>
            ${!isLast ? `
              <button type="button" id="story-next-btn" class="btn-primary" style="padding: 8px 18px; font-size: var(--fs-detail); letter-spacing: 0.08em;">
                Continue
              </button>
            ` : `
              <button type="button" id="story-modal-dismiss-btn" class="btn-primary" style="padding: 8px 20px; font-size: var(--fs-detail); letter-spacing: 0.08em; background: var(--accent-gold); color: #000; font-weight: 700;">
                ${isPreLaunch ? 'Take Off' : 'Enter Sector'}
              </button>
            `}
          </div>
        </div>
      </div>
    `;
  }

  function advance() {
    if (currentIdx < paragraphs.length - 1) {
      currentIdx++;
      soundscape.playToggleClack();
      refreshModal();
    } else {
      soundscape.playBondSnap();
      cleanupAndClose(true);
    }
  }

  function regress() {
    if (currentIdx > 0) {
      currentIdx--;
      soundscape.playToggleClack();
      refreshModal();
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

  function bindEvents() {
    const modalEl = document.getElementById('modal-container');
    if (!modalEl) return;

    modalEl.querySelector('#story-modal-close-x')?.addEventListener('click', () => {
      soundscape.playToggleClack();
      cleanupAndClose(false);
    });

    modalEl.querySelector('#story-footer-skip-btn')?.addEventListener('click', () => {
      soundscape.playToggleClack();
      cleanupAndClose(true);
    });

    modalEl.querySelector('#story-prev-btn')?.addEventListener('click', () => {
      regress();
    });

    modalEl.querySelector('#story-next-btn')?.addEventListener('click', () => {
      advance();
    });

    modalEl.querySelector('#story-modal-dismiss-btn')?.addEventListener('click', () => {
      soundscape.playBondSnap();
      cleanupAndClose(true);
    });
  }

  function cleanupAndClose(triggerLaunch = false) {
    window.removeEventListener('keydown', handleKeyDown);
    closeModal(() => {
      if (triggerLaunch && opts.onLaunch) {
        opts.onLaunch();
      } else if (opts.onClose) {
        opts.onClose();
      }
    });
  }

  function refreshModal() {
    const modalEl = document.getElementById('modal-container');
    if (!modalEl) return;
    const card = modalEl.querySelector('.modal-card');
    if (card) {
      card.innerHTML = renderModalBody();
      bindEvents();
    }
  }

  showModal(renderModalBody(), {
    dismissible: true,
    onClose: () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (opts.onClose) opts.onClose();
    }
  });

  window.addEventListener('keydown', handleKeyDown);
  bindEvents();
}

/**
 * Open the campaign storyline modal.
 * @param {{ onComplete?: Function, onClose?: Function }} opts
 */
export function openCampaignStoryModal(opts = {}) {
  session.recordNotebookMany(campaignBriefingIds());
  if (hasCutscene('intro')) {
    playCutscene('intro', { title: 'Prologue' }).then(result => {
      session.setFlag('story_onboarding_completed', true);
      if (result === 'done' && opts.onComplete) opts.onComplete();
      else opts.onClose?.();
    });
    return;
  }
  let currentIdx = 0;
  const total = CAMPAIGN_STORY.length;

  function renderModalBody() {
    const item = CAMPAIGN_STORY[currentIdx];
    const isLast = currentIdx === total - 1;

    return `
      <div class="campaign-story-modal" style="max-width: 660px; margin: 0 auto; text-align: left;">
        <!-- Topbar -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem; border-bottom: 1px solid var(--border-durasteel); padding-bottom: 0.5rem;">
          <div style="display: flex; align-items: baseline; gap: 0.6rem;">
            <span class="eyebrow lit" style="color: var(--accent-gold); font-size: var(--fs-label); letter-spacing: 0.12em;">Prologue</span>
          </div>
        </div>

        <!-- Novelistic Story Card (Paragraph Form) -->
        <div class="story-novel-box" id="campaign-story-box-interactive" role="button" tabindex="0" title="Click or press Space to advance">
          <div>
            <div class="story-novel-header">
              <div class="story-novel-speaker">
                <span style="display: inline-block; width: 6px; height: 6px; background: var(--accent-gold); border-radius: 50%;"></span>
                ${esc(item.speaker)}
              </div>
              <div class="story-novel-step-badge">
                ${currentIdx + 1} / ${total}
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
                  <span class="story-novel-dot ${i === currentIdx ? 'active' : ''}"></span>
                `).join('')}
              </div>
              <div class="story-novel-hint">
                ${isLast ? '' : 'Press space or click to advance'}
              </div>
            </div>
          </div>
        </div>

        <!-- Navigation Footer -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 1.15rem; padding-top: 0.75rem; border-top: 1px solid var(--border-durasteel);">
          <div>
            ${currentIdx > 0 ? `
              <button type="button" id="campaign-slide-prev" class="btn-secondary" style="padding: 7px 14px; font-size: var(--fs-small);">
                ◀ Back
              </button>
            ` : `
              <div style="font-family: var(--font-mono); font-size: var(--fs-label); color: var(--text-muted);">
                HAULER AVALON // VESS DIRECT LINK
              </div>
            `}
          </div>

          <div style="display: flex; gap: 0.5rem; align-items: center;">
            <button type="button" id="campaign-footer-skip-btn" class="btn-secondary" style="padding: 7px 12px; font-size: var(--fs-small); color: var(--text-muted);" title="Skip">
              Skip ⏭
            </button>
            ${!isLast ? `
              <button type="button" id="campaign-slide-next" class="btn-primary" style="padding: 8px 18px; font-size: var(--fs-detail); letter-spacing: 0.08em;">
                Continue ▶
              </button>
            ` : `
              <button type="button" id="campaign-slide-finish" class="btn-primary" style="padding: 8px 20px; font-size: var(--fs-detail); letter-spacing: 0.08em; background: var(--accent-gold); color: #000; font-weight: 700;">
                Acknowledge Orders & Disembark ▶
              </button>
            `}
          </div>
        </div>
      </div>
    `;
  }

  function advance() {
    if (currentIdx < total - 1) {
      currentIdx++;
      soundscape.playToggleClack();
      refresh();
    } else {
      soundscape.playBondSnap();
      finish();
    }
  }

  function regress() {
    if (currentIdx > 0) {
      currentIdx--;
      soundscape.playToggleClack();
      refresh();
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

  function bindEvents() {
    const modalEl = document.getElementById('modal-container');
    if (!modalEl) return;

    modalEl.querySelector('#campaign-footer-skip-btn')?.addEventListener('click', () => {
      soundscape.playToggleClack();
      finish();
    });

    modalEl.querySelector('#campaign-slide-prev')?.addEventListener('click', () => {
      regress();
    });

    modalEl.querySelector('#campaign-slide-next')?.addEventListener('click', () => {
      advance();
    });

    modalEl.querySelector('#campaign-story-box-interactive')?.addEventListener('click', () => {
      advance();
    });

    modalEl.querySelector('#campaign-slide-finish')?.addEventListener('click', () => {
      soundscape.playBondSnap();
      finish();
    });
  }

  function refresh() {
    const modalEl = document.getElementById('modal-container');
    if (!modalEl) return;
    const card = modalEl.querySelector('.modal-card');
    if (card) {
      card.innerHTML = renderModalBody();
      bindEvents();
    }
  }

  function finish() {
    window.removeEventListener('keydown', handleKeyDown);
    session.setFlag('story_onboarding_completed', true);
    closeModal(() => {
      if (opts.onComplete) opts.onComplete();
      else if (opts.onClose) opts.onClose();
    });
  }

  showModal(renderModalBody(), {
    dismissible: true,
    onClose: () => {
      window.removeEventListener('keydown', handleKeyDown);
      session.setFlag('story_onboarding_completed', true);
      if (opts.onClose) opts.onClose();
    }
  });

  window.addEventListener('keydown', handleKeyDown);
  bindEvents();
}
