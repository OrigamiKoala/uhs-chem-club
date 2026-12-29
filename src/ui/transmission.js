/**
 * transmission.js — Diegetic comms transmission component.
 *
 * Displays an inset of Vess at the comms station (a rendered video at 3D On, a pixel portrait at 3D Off),
 * with typewriter-printed transmission copy and subtle radio murmur audio.
 * Clicking/tapping skips typing immediately.
 */

import { soundscape } from '../audio/soundscape.js';
import { mountPixelCanvas } from '../pixel/player.js';
import { loopHtml, readyLoops } from './loop-video.js';
import { afterLoading } from './loading-screen.js';
import { tierManager } from '../three/tier.js';
import { hasMath, renderMath, stripMath } from './math.js';

// Every debrief opens on Vess, and each step of one makes the portrait afresh: its first picture is here before the first of them.
if (typeof document !== 'undefined') afterLoading().then(() => { if (tierManager.is3D()) readyLoops(['vess-idle', 'vess-talk']); });

export function createTransmissionElement(opts = {}) {
  const {
    speaker = 'Vess',
    text = '',
    badge = '',
    subtitle = '',
    accentColor = '',
    variant = '',
    speed = 'normal',
    onComplete = null
  } = opts;

  let currentSpeaker = speaker;
  let currentText = text;
  let currentBadge = badge;
  let currentSubtitle = subtitle;
  let currentOnComplete = onComplete;

  const container = document.createElement('div');
  container.className = `transmission-card ${variant ? `transmission-${variant}` : ''}`.trim();
  container.setAttribute('role', 'status');
  container.setAttribute('aria-live', 'polite');
  if (accentColor) {
    container.style.borderLeftColor = accentColor;
  }

  // The two videos lie on each other; the stylesheet shows the speaking one until the line has finished printing.
  const film = tierManager.is3D();
  container.innerHTML = `
    <div class="transmission-crt">
      ${film ? loopHtml('vess-idle', 'transmission-video') + loopHtml('vess-talk', 'transmission-video transmission-talk') : '<canvas class="transmission-canvas" width="64" height="48" aria-hidden="true"></canvas>'}
    </div>
    <div class="transmission-body">
      <div class="transmission-header-row" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.2rem;">
        <div class="transmission-speaker eyebrow lit">${currentSpeaker}</div>
        <span class="transmission-badge tag live ${currentBadge ? '' : 'hidden'}" style="font-size: var(--fs-label); padding: 1px 6px;">${currentBadge}</span>
      </div>
      <div class="transmission-subtitle eyebrow ${currentSubtitle ? '' : 'hidden'}" style="font-size: var(--fs-label); color: var(--text-muted); margin-bottom: 0.25rem;">${currentSubtitle}</div>
      <div class="transmission-text" id="typewriter-text"></div>
      <div class="transmission-skip-hint">Skip</div>
    </div>
  `;

  const crtCanvas = container.querySelector('.transmission-canvas');
  let crtPlayer = null;

  const textEl = container.querySelector('#typewriter-text');
  const speakerEl = container.querySelector('.transmission-speaker');
  const badgeEl = container.querySelector('.transmission-badge');
  const subtitleEl = container.querySelector('.transmission-subtitle');

  let charIndex = 0;
  let timer = null;
  let isDone = false;

  function finish() {
    if (isDone) return;
    isDone = true;
    if (timer) clearInterval(timer);
    timer = null;
    soundscape.stopMurmur();
    if (hasMath(currentText)) textEl.innerHTML = renderMath(currentText);
    else textEl.textContent = currentText;
    container.classList.add('finished');
    if (currentOnComplete) currentOnComplete();
  }

  container.addEventListener('click', () => {
    if (!isDone) finish();
  });

  function startTyping() {
    if (timer) clearInterval(timer);
    charIndex = 0;
    isDone = false;
    container.classList.remove('finished');
    textEl.textContent = '';

    soundscape.startMurmur();

    const isSlow = speed === 'slow';
    const step = isSlow ? 1 : 2;
    const interval = isSlow ? 38 : 28;
    const tickMod = isSlow ? 3 : 6;

    const plainPreview = hasMath(currentText) ? stripMath(currentText) : currentText;
    timer = setInterval(() => {
      charIndex += step;
      if (charIndex >= plainPreview.length) {
        charIndex = plainPreview.length;
        finish();
      } else {
        textEl.textContent = plainPreview.slice(0, charIndex);
        if (charIndex % tickMod === 0) {
          soundscape.playCrtTick();
        }
      }
    }, interval);
  }

  if (crtCanvas) crtPlayer = mountPixelCanvas(crtCanvas, 'vess_transmission', { loop: true, getOpts: () => ({ speaking: !isDone }) });
  startTyping();

  function update(newOpts = {}) {
    if (newOpts.speaker !== undefined) {
      currentSpeaker = newOpts.speaker;
      if (speakerEl) speakerEl.textContent = currentSpeaker;
    }
    if (newOpts.badge !== undefined) {
      currentBadge = newOpts.badge;
      if (badgeEl) {
        badgeEl.textContent = currentBadge;
        badgeEl.classList.toggle('hidden', !currentBadge);
      }
    }
    if (newOpts.subtitle !== undefined) {
      currentSubtitle = newOpts.subtitle;
      if (subtitleEl) {
        subtitleEl.textContent = currentSubtitle;
        subtitleEl.classList.toggle('hidden', !currentSubtitle);
      }
    }
    if (newOpts.accentColor !== undefined) {
      container.style.borderLeftColor = newOpts.accentColor;
    }
    if (newOpts.onComplete !== undefined) {
      currentOnComplete = newOpts.onComplete;
    }
    if (newOpts.text !== undefined && newOpts.text !== currentText) {
      currentText = newOpts.text;
      startTyping();
    }
  }

  return {
    element: container,
    finish,
    update,
    destroy: () => {
      if (timer) clearInterval(timer);
      timer = null;
      soundscape.stopMurmur();
      crtPlayer?.stop();
    }
  };
}
