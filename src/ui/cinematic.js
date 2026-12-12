/**
 * cinematic.js — Full-screen pixel-art cinematic player for Avalon story beats.
 *
 * Click / Esc / Space to skip. Handles reduced-motion fallback cleanly.
 */

import { MEDIA_MANIFEST } from '../media/manifest.js';
import { session } from '../session.js';
import { soundscape } from '../audio/soundscape.js';
import { mountPixelCanvas } from '../pixel/player.js';

let activeCinematicDismiss = null;

/**
 * Play a cinematic sequence. Returns a Promise that resolves when finished or skipped.
 * @param {string} id
 * @returns {Promise<void>}
 */
export function playCinematic(id) {
  return new Promise((resolve) => {
    if (activeCinematicDismiss) {
      activeCinematicDismiss(true);
    }

    const item = MEDIA_MANIFEST[id];
    if (!item) {
      console.warn(`Cinematic "${id}" not in manifest.`);
      resolve();
      return;
    }

    const isReducedMotion = session.reduceMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    soundscape.duckBed(true);

    const overlay = document.createElement('div');
    overlay.className = 'cinematic-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Cinematic sequence');

    overlay.innerHTML = `
      <div class="cinematic-frame">
        <canvas class="cinematic-canvas" aria-hidden="true"></canvas>
        <div class="cinematic-scanlines" aria-hidden="true"></div>
        <div class="cinematic-caption-bar" id="cinematic-caption"></div>
        <div class="cinematic-skip-cue">
          <span>CLICK / ESC TO SKIP</span>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const captionEl = overlay.querySelector('#cinematic-caption');
    const skipCue = overlay.querySelector('.cinematic-skip-cue');
    const canvas = overlay.querySelector('.cinematic-canvas');

    let cleanedUp = false;
    let reducedTimers = [];
    let fadeTimer = null;
    let playerHandle = null;

    function clearTimers() {
      for (const tid of reducedTimers) clearTimeout(tid);
      reducedTimers = [];
      if (fadeTimer) {
        clearTimeout(fadeTimer);
        fadeTimer = null;
      }
    }

    function cleanup(immediate = false) {
      if (cleanedUp) return;
      cleanedUp = true;
      activeCinematicDismiss = null;
      clearTimers();
      window.removeEventListener('keydown', onKey);
      overlay.removeEventListener('click', onClick);

      if (skipCue) skipCue.style.opacity = '0';

      if (immediate) {
        playerHandle?.stop();
        overlay.remove();
        soundscape.duckBed(false);
        resolve();
        return;
      }

      // Freeze on current / end frame immediately while fading out cleanly
      playerHandle?.freeze();
      overlay.classList.add('cinematic-fade-out');

      fadeTimer = setTimeout(() => {
        playerHandle?.stop();
        overlay.remove();
        soundscape.duckBed(false);
        resolve();
      }, 1150);
    }

    activeCinematicDismiss = cleanup;

    function onClick(e) {
      e.stopPropagation();
      cleanup(false);
    }

    function onKey(e) {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        cleanup(false);
      }
    }

    overlay.addEventListener('click', onClick);
    window.addEventListener('keydown', onKey);

    const captions = item.captions || [];
    function updateCaption(currentTime) {
      if (!captionEl) return;
      const current = captions.find(c => currentTime >= c.start && currentTime <= c.end);
      if (current) {
        captionEl.textContent = current.text;
        captionEl.classList.remove('hidden');
      } else {
        captionEl.textContent = '';
      }
    }

    const sceneId = item.scene || item.id;
    if (isReducedMotion) {
      playerHandle = mountPixelCanvas(canvas, sceneId, { reducedMotion: true, loop: false });
      if (captions.length > 0) {
        captionEl.textContent = captions[0].text;
        if (captions[1]) {
          reducedTimers.push(setTimeout(() => {
            if (!cleanedUp && captionEl) captionEl.textContent = captions[1].text;
          }, 1500));
        }
      }
      reducedTimers.push(setTimeout(() => cleanup(false), 3200));
      return;
    }

    updateCaption(0);
    playerHandle = mountPixelCanvas(canvas, sceneId, {
      loop: false,
      onFrame: (t) => updateCaption(t),
      onEnd: () => cleanup(false)
    });
  });
}
