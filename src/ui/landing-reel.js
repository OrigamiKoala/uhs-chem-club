/**
 * landing-reel.js — the moving backdrop behind the landing, sign-in and create-account pages.
 *
 * It is what these pages are, so it comes first. index.html asks for the video's opening in its first lines, before the app's own files:
 * enough to begin on, and too little to slow them. The rest arrives while it plays. Until it is drawing, its own first frame
 * is up, a small picture (`landing-reel.jpg`); the video fades in over that, so the backdrop just begins to move. If the video is slow,
 * fails, or the browser will not play it, the picture stays.
 *
 * It is played as soon as it is on the page, under the loading plate, so it is already moving when the plate lifts. The plate never
 * waits for it. What these pages can do without (faces for the benches' canvases, the 3D stage) is asked for after it: `reelMoving`.
 *
 * Leaving these pages drops the download, so it does not compete with the next screen's files.
 * `tools/landing-media/make-reel.mjs` makes both files; `verify:landing` holds the order of events.
 */

import { session } from '../session.js';

const VIDEO = '/art/landing-reel.mp4';
const FIRST_FRAME = '/art/landing-reel.jpg';
/** Something waiting for the video is not kept longer than this: a refused or very slow video must not hold it for good. */
const MOVING_WAIT_MS = 8000;

/** The backdrop that is up: its element and its video. */
let up = null;
/** Waiting for the video to be moving (reelMoving). */
let waiting = [];
const release = () => { for (const go of waiting.splice(0)) go(); };

/** Reduced motion, or a visitor who has asked their browser to save data: the picture alone. */
function pictureOnly() {
  return Boolean(session.reduceMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData);
}

function play(video) {
  // Refused (a phone saving power): the video stays clear and the picture shows. Tried again on the next of these pages.
  video.play()?.catch?.(release);
}

/** Stop a video and its download. */
function drop(video) {
  video.pause();
  video.removeAttribute('src');
  video.load();
}

/** The video index.html began, if there is one; else a new one. */
function takeVideo() {
  const begun = window.__landingVideo;
  delete window.__landingVideo;
  if (pictureOnly()) { if (begun) drop(begun); return null; }
  if (begun && !begun.error) return begun;
  const video = document.createElement('video');
  video.muted = video.defaultMuted = video.loop = video.playsInline = true;
  video.src = VIDEO;
  return video;
}

function bringVideo(mine) {
  const video = takeVideo();
  if (!video) { release(); return; }
  mine.video = video;
  video.preload = 'auto';
  video.className = 'landing-reel landing-reel-video';
  video.disablePictureInPicture = true;
  const show = () => { video.classList.add('is-playing'); release(); };
  if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(show);
  else video.addEventListener('playing', show, { once: true });
  video.addEventListener('error', () => {
    if (mine.video !== video || up !== mine) return;
    console.warn('Landing video not loaded; its first frame stays up.');
    mine.video = null;
    video.remove();
    release();
  }, { once: true });
  mine.el.appendChild(video);
  play(video);
}

/** Resolves once the video is moving, or will not be. For downloads these pages can do without; at once where there is no backdrop. */
export function reelMoving() {
  const video = up?.video || window.__landingVideo;
  if (!video || video.classList.contains('is-playing')) return Promise.resolve();
  return new Promise(resolve => { waiting.push(resolve); setTimeout(resolve, MOVING_WAIT_MS); });
}

/** Put the backdrop up, or take it down. One backdrop is kept across the pages that share it, so going between them never restarts it. */
export function syncLandingReel(active) {
  document.body.classList.toggle('has-landing-reel', active);
  if (!active) {
    if (window.__landingVideo) { drop(window.__landingVideo); delete window.__landingVideo; }
    if (!up) return;
    const { el, video } = up;
    up = null;
    if (video) drop(video);
    el.remove();
    release();
    return;
  }
  if (up) {
    if (!up.video) bringVideo(up);
    else if (up.video.paused) play(up.video);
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
  up = { el, video: null };
  bringVideo(up);
}
