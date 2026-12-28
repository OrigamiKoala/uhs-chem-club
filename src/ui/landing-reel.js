/**
 * landing-reel.js — the moving backdrop behind the landing, sign-in and create-account pages.
 *
 * What is up from the start is the video's own first frame, a small picture (`landing-reel.jpg`). The video itself is megabytes, so
 * nothing waits for it and it waits for everything: it is fetched, at low priority, only once the loading plate has lifted, and it is
 * played only when all of it has arrived, so it never stops to buffer. It fades in over the picture once it is drawing, from the same
 * frame, so the backdrop just begins to move. If it is slow, fails, or the browser will not play it, the picture stays.
 *
 * Leaving these pages part-way drops the download, so it does not compete with the next screen's files.
 * `tools/landing-media/make-reel.mjs` makes both files; `verify:landing` holds the order of events.
 */

import { session } from '../session.js';
import { afterLoading } from './loading-screen.js';

const VIDEO = '/art/landing-reel.mp4';
const FIRST_FRAME = '/art/landing-reel.jpg';

/** The backdrop that is up: its element, the download's stop switch, and the video once it has arrived. */
let up = null;

/** Reduced motion, or a visitor who has asked their browser to save data: the picture alone. */
function pictureOnly() {
  return Boolean(session.reduceMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData);
}

function play(video) {
  // Refused (a phone saving power): the video stays clear and the picture shows. Tried again on the next of these pages.
  video.play()?.catch?.(() => {});
}

async function bringVideo(mine) {
  mine.fetching = true;
  try {
    await afterLoading();
    if (up !== mine || pictureOnly()) return;
    const res = await fetch(VIDEO, { signal: mine.stop.signal, priority: 'low' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    if (up !== mine) return;
    mine.url = URL.createObjectURL(blob);
    const video = document.createElement('video');
    video.className = 'landing-reel landing-reel-video';
    video.muted = video.loop = video.playsInline = true;
    video.disablePictureInPicture = true;
    video.preload = 'auto';
    const show = () => video.classList.add('is-playing');
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(show);
    else video.addEventListener('playing', show, { once: true });
    video.src = mine.url;
    mine.el.appendChild(video);
    mine.video = video;
    play(video);
  } catch (err) {
    if (err?.name !== 'AbortError') console.warn('Landing video not loaded; its first frame stays up.', err);
  } finally {
    mine.fetching = false;
  }
}

/** Put the backdrop up, or take it down. One backdrop is kept across the pages that share it, so going between them never restarts it. */
export function syncLandingReel(active) {
  document.body.classList.toggle('has-landing-reel', active);
  if (!active) {
    if (!up) return;
    const { el, stop, url, video } = up;
    up = null;
    stop.abort();
    video?.pause();
    el.remove();
    if (url) URL.revokeObjectURL(url);
    return;
  }
  if (up) {
    if (up.video) { if (up.video.paused) play(up.video); }
    else if (!up.fetching) bringVideo(up);
    return;
  }
  const el = document.createElement('div');
  el.id = 'landing-backdrop';
  el.className = 'landing-backdrop';
  el.setAttribute('aria-hidden', 'true');
  const still = document.createElement('img');
  still.className = 'landing-reel';
  still.alt = '';
  still.src = FIRST_FRAME;
  el.appendChild(still);
  document.body.insertBefore(el, document.body.firstChild);
  up = { el, stop: new AbortController(), fetching: false, url: null, video: null };
  bringVideo(up);
}
