/**
 * cutscene-player.js — plays a briefing film (`cutscene/index.js`): the video, with Vess's lines as subtitles under it.
 *
 * The film runs on its own. When it reaches the end of a shot that has a line, it holds on that shot's last frame until
 * the player goes on, so nobody has to read against the clock. Shots without a line play straight through.
 *   Next / Enter / Space / right arrow: finish the line that is printing, else go on to the next shot.
 *   Back / left arrow: back to the previous line.
 *   Skip: end it now (as if it had played out).  Esc / Close: leave without going on.
 * With reduced motion, only the shots with a line are shown, each as its last frame.
 * If the video cannot be loaded, the poster stands in and the lines keep their timing, so the briefing is never lost.
 *
 * Resolves 'done' when it plays out or is skipped, and 'closed' when it is closed.
 */

import { cutsceneFor } from './cutscene/index.js';
import { soundscape } from '../audio/soundscape.js';
import { session } from '../session.js';
import { readyStills, showWhenDrawn, stillHtml } from './first-frame.js';

const CHAR_MS = 24;
/** A shot is held this long before its end: later, and the first frame of the next shot could already be up. */
const HOLD_EPS = 0.05;
/** The name of the world stands over the first shot between these times. */
const NAME_FROM = 0.4;
const NAME_TO = 4.2;

/** True when `id` has a cutscene. */
export function hasCutscene(id) {
  return Boolean(cutsceneFor(id));
}

/** What was on screen stays there until the film's first picture is here, or this long at most. */
const POSTER_WAIT_MS = 1500;

/**
 * @param {string} id
 * @param {{ doneLabel?: string, title?: string }} opts
 * @returns {Promise<'done' | 'closed'>}
 */
export function playCutscene(id, opts = {}) {
  return new Promise(resolve => {
    const scene = cutsceneFor(id);
    if (!scene || typeof document === 'undefined') { resolve('done'); return; }
    if (document.pointerLockElement && document.exitPointerLock) {
      try { document.exitPointerLock(); } catch (e) {}
    }

    const still = Boolean(session.reduceMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const beats = scene.beats;
    const starts = [];
    beats.reduce((t, b) => { starts.push(t); return t + b.dur; }, 0);
    const endOf = i => starts[i] + beats[i].dur;
    const spoken = beats.map((b, i) => (b.say ? i : -1)).filter(i => i >= 0);
    const lastBeat = beats.length - 1;

    const overlay = document.createElement('div');
    overlay.className = 'cutscene is-opening';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', opts.title || 'Briefing');
    overlay.innerHTML = `
      <div class="cutscene-frame">
        <div class="cutscene-stage">
          ${stillHtml(scene.poster, 'cutscene-video')}
          <video class="cutscene-video waits-for-frame" width="1280" height="720" muted playsinline disablepictureinpicture preload="auto" src="${scene.video}" aria-hidden="true" tabindex="-1"></video>
          ${scene.name ? `<div class="cutscene-name"><strong>${scene.name}</strong><span>${scene.place}</span></div>` : ''}
          <button type="button" class="cutscene-close" data-act="close" aria-label="Close">Close</button>
        </div>
        <div class="cutscene-sub" aria-live="polite">
          <span class="cutscene-speaker"></span>
          <p class="cutscene-line"><span class="cutscene-line-shown"></span><span class="cutscene-line-rest" aria-hidden="true"></span></p>
        </div>
        <div class="cutscene-keys">
          <span class="cutscene-pips" aria-hidden="true">${spoken.map(() => '<i></i>').join('')}</span>
          <button type="button" class="btn-secondary quest-btn-sm" data-act="back">Back</button>
          <button type="button" class="btn-secondary quest-btn-sm" data-act="skip">Skip</button>
          <button type="button" class="btn-primary quest-btn-sm" data-act="next">Next</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    Promise.race([readyStills([scene.poster]), new Promise(done => setTimeout(done, POSTER_WAIT_MS))]).then(() => overlay.classList.remove('is-opening'));
    const video = overlay.querySelector('video');
    // The attribute alone does not mute a video made from markup in every browser, and an unmuted one may not start itself.
    video.muted = true;
    showWhenDrawn(video);
    const nameEl = overlay.querySelector('.cutscene-name');
    const speakerEl = overlay.querySelector('.cutscene-speaker');
    const shownEl = overlay.querySelector('.cutscene-line-shown');
    const restEl = overlay.querySelector('.cutscene-line-rest');
    const pips = [...overlay.querySelectorAll('.cutscene-pips i')];
    const backBtn = overlay.querySelector('[data-act="back"]');
    const nextBtn = overlay.querySelector('[data-act="next"]');
    try { soundscape.duckBed?.(true); } catch (err) { /* sound is never worth a failed scene */ }

    let T = 0;
    let beat = 0;
    let holding = false;
    let closed = false;
    let raf = 0;
    let last = performance.now();
    // The video would not load: the poster stays up and the clock below keeps time.
    let broken = false;
    // Where the video still has to jump to, once it knows its own length.
    let seekTo = null;
    let lastTry = 0;
    // The line on screen and when it began printing.
    let say = '';
    let sayStart = 0;
    let typed = true;
    let shownChars = 0;

    const seek = t => {
      if (broken) return;
      if (video.readyState < 1) { seekTo = t; return; }
      seekTo = null;
      try { video.currentTime = t; } catch (err) { /* it stays where it is */ }
    };
    const run = () => {
      if (broken || still) return;
      lastTry = performance.now();
      // Refused (a phone saving power): the shot stands still, and the next press asks again.
      video.play()?.catch?.(() => {});
    };
    video.addEventListener('loadedmetadata', () => { if (seekTo != null) seek(seekTo); });
    video.addEventListener('error', () => { broken = true; });

    const renderLine = n => {
      const k = Math.max(0, Math.min(say.length, n));
      shownChars = k;
      shownEl.textContent = say.slice(0, k);
      restEl.textContent = say.slice(k);
    };

    const setLine = (text, speaker, now) => {
      say = text || '';
      sayStart = now;
      typed = !say || still;
      speakerEl.textContent = say ? (speaker || 'Vess') : '';
      renderLine(typed ? say.length : 0);
      overlay.classList.toggle('cutscene-quiet', !say);
    };

    const refreshKeys = () => {
      const cur = spoken.filter(i => i <= beat).length - 1;
      const speaking = Boolean(beats[beat].say);
      pips.forEach((p, i) => { p.className = i < cur || (i === cur && !speaking) ? 'done' : i === cur ? 'on' : ''; });
      backBtn.disabled = !spoken.some(i => i < beat) && !(speaking && (holding || !still));
      nextBtn.textContent = beat === lastBeat && holding ? (opts.doneLabel || 'Done') : 'Next';
    };

    const enter = (i, now, jump = true) => {
      beat = i;
      holding = false;
      setLine(beats[i].say, beats[i].speaker, now);
      if (still) { T = endOf(i); holding = true; seek(T - HOLD_EPS); }
      else {
        T = starts[i];
        // Rolling on from the shot before needs no jump; a held or skipped shot does.
        if (jump) seek(T + 0.01);
        run();
      }
      refreshKeys();
    };

    const close = result => {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey, true);
      try { soundscape.duckBed?.(false); } catch (err) { /* ignore */ }
      video.pause();
      // Letting go of the file stops a download that is still running.
      video.removeAttribute('src');
      video.load();
      overlay.remove();
      resolve(result);
    };

    const next = () => {
      const now = performance.now();
      if (!typed) { typed = true; renderLine(say.length); if (!holding && video.paused) run(); return; }
      soundscape.playToggleClack?.();
      if (holding || beats[beat].say) {
        if (beat === lastBeat) { close('done'); return; }
        // Still: step to the next spoken beat. Moving: on to the next beat, which plays from its start.
        if (still) { const n = spoken.find(i => i > beat); if (n == null) close('done'); else enter(n, now); return; }
        enter(beat + 1, now);
        return;
      }
      // A beat with no line: jump to the next one that has one.
      const n = spoken.find(i => i > beat);
      if (n == null) { close('done'); return; }
      enter(n, now);
    };

    const back = () => {
      const now = performance.now();
      // A line that has been up a moment starts over; otherwise go to the line before it.
      const restart = !still && beats[beat].say && (holding || T > starts[beat] + 0.6);
      const to = restart ? beat : [...spoken].reverse().find(i => i < beat);
      if (to == null) return;
      soundscape.playToggleClack?.();
      enter(to, now);
    };

    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close('closed'); return; }
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); next(); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); back(); }
    };
    window.addEventListener('keydown', onKey, true);
    overlay.querySelector('[data-act="close"]').addEventListener('click', e => { e.stopPropagation(); close('closed'); });
    overlay.querySelector('[data-act="skip"]').addEventListener('click', e => { e.stopPropagation(); close('done'); });
    backBtn.addEventListener('click', e => { e.stopPropagation(); back(); });
    nextBtn.addEventListener('click', e => { e.stopPropagation(); next(); });
    video.addEventListener('click', () => next());

    // The film is at its start already: a jump there would throw away the frame it has.
    enter(still ? spoken[0] : 0, last, still);
    nextBtn.focus();
    if (still) { nameEl?.classList.add('on'); return; }

    const frame = now => {
      if (closed) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!holding) {
        if (broken) T += dt;
        else if (seekTo == null && !video.seeking) {
          T = Math.max(starts[beat], video.currentTime);
          // A tab that was put away comes back paused.
          if (video.paused && now - lastTry > 700) run();
        }
        const holds = Boolean(beats[beat].say) || beat === lastBeat;
        if (T >= endOf(beat) - (holds ? HOLD_EPS : 0) || (!broken && video.ended)) {
          if (holds) {
            video.pause();
            if (!broken && video.currentTime >= endOf(beat)) seek(endOf(beat) - HOLD_EPS);
            holding = true;
            refreshKeys();
          } else enter(beat + 1, now, false);
        }
      }
      nameEl?.classList.toggle('on', beat === 0 && T >= NAME_FROM && T <= NAME_TO);
      if (!typed) {
        const n = Math.floor((now - sayStart) / CHAR_MS);
        if (n >= say.length) { typed = true; renderLine(say.length); }
        else if (n !== shownChars) renderLine(n);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  });
}
