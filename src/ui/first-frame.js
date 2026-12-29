/**
 * first-frame.js — a video is never shown before it has a picture.
 *
 * A video element is black (or clear) until its first frame has been fetched and decoded, and its `poster` does not cover that: the poster
 * is itself fetched only when the element is made, and the browser takes it down as soon as the video is told to play or to jump, which is
 * before there is a frame to put in its place. So every video here lies over an ordinary picture of its own first frame (`stillHtml`), clear
 * until it has really drawn (`showWhenDrawn`), and the pictures are fetched and decoded ahead (`readyStills`).
 *
 * Used by the briefing films (`cutscene-player.js`), the page loops and Vess's portrait (`loop-video.js`). The landing backdrop does the
 * same with a slow fade of its own (`landing-reel.js`). `verify:media` fails on a video that can be seen before it has drawn.
 */

/** Pictures already asked for: kept, so the browser holds them decoded and the next element that wears one paints it at once. */
const kept = new Map();

/** Fetch and decode pictures before they are wanted. Resolves when they can be painted (or cannot be had). */
export function readyStills(urls) {
  if (typeof Image === 'undefined') return Promise.resolve();
  return Promise.all(urls.map(url => {
    if (!kept.has(url)) {
      const img = new Image();
      img.src = url;
      kept.set(url, (img.decode ? img.decode() : Promise.resolve()).then(() => img, () => { kept.delete(url); }));
    }
    return kept.get(url);
  }));
}

/** The picture that stands under a video, in the same place and size (`cls` is the video's own class). */
export const stillHtml = (url, cls = '') => `<img class="${cls} video-still" src="${url}" alt="" decoding="sync" aria-hidden="true" />`;

/** Keep `video` clear until it has drawn a frame. The stylesheet does the hiding (`.waits-for-frame`, main.css). */
export function showWhenDrawn(video) {
  if (!video || video.dataset.frameWatched) return;
  video.dataset.frameWatched = '1';
  const show = () => { video.removeEventListener('timeupdate', drawn); video.classList.remove('waits-for-frame'); };
  const drawn = () => { if (video.readyState >= 2 && !video.seeking && (video.currentTime > 0 || video.paused)) show(); };
  // The first fires when a frame has been put on the screen, not merely decoded; the second is for browsers without it.
  video.requestVideoFrameCallback?.(show);
  video.addEventListener('timeupdate', drawn);
}
