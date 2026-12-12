/**
 * player.js — Lightweight runner for code-based pixel-art canvases (`src/pixel/scenes.js`).
 *
 * Mounts a pixel scene onto any `<canvas>`, enforces crisp pixel scaling (`imageSmoothingEnabled = false`),
 * caps frame rate to the scene's target fps, pauses when hidden, and stops automatically when detached.
 * Also auto-hydrates any `<canvas data-pixel-scene="...">` added to the DOM (e.g. via `pageHeader()`).
 */

import { PIXEL_SCENES, resolvePixelSceneId } from './scenes.js';

const ACTIVE = new WeakMap();

/**
 * Mount a pixel animation onto `canvas`.
 * @param {HTMLCanvasElement} canvas
 * @param {string} sceneId
 * @param {{ reducedMotion?: boolean, getOpts?: () => object, onFrame?: (t: number) => void, onEnd?: () => void, loop?: boolean }} [opts]
 * @returns {{ stop: () => void, freeze: () => void }}
 */
export function mountPixelCanvas(canvas, sceneId, opts = {}) {
  if (!canvas) return { stop() {}, freeze() {} };
  const id = resolvePixelSceneId(sceneId);
  const scene = id ? PIXEL_SCENES[id] : null;
  if (!scene) return { stop() {}, freeze() {} };

  const prev = ACTIVE.get(canvas);
  if (prev) prev.stop();

  canvas.width = scene.width;
  canvas.height = scene.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { stop() {}, freeze() {} };
  ctx.imageSmoothingEnabled = false;

  const loop = opts.loop !== false;
  const duration = scene.duration || 0;
  const frameInterval = 1000 / (scene.fps || 20);
  const reduced = Boolean(
    opts.reducedMotion ||
    (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );

  let rafId = 0;
  let stopped = false;
  let frozen = false;
  let startTs = 0;
  let lastDraw = 0;

  function drawAt(t) {
    ctx.imageSmoothingEnabled = false;
    scene.paint(ctx, scene.width, scene.height, t, opts.getOpts ? opts.getOpts() : undefined);
  }

  // Always draw a crisp initial frame immediately so there is no blank flash.
  const stillT = duration ? duration * 0.55 : 2.2;
  drawAt(reduced ? stillT : 0);

  if (reduced) {
    const handle = { stop() { stopped = true; }, freeze() { frozen = true; } };
    ACTIVE.set(canvas, handle);
    return handle;
  }

  function tick(now) {
    if (stopped || frozen) return;
    if (!canvas.isConnected) {
      stop();
      return;
    }
    if (typeof document !== 'undefined' && document.hidden) {
      rafId = requestAnimationFrame(tick);
      return;
    }
    if (!startTs) startTs = now;
    if (now - lastDraw >= frameInterval) {
      lastDraw = now;
      const elapsed = (now - startTs) / 1000;
      if (!loop && duration > 0 && elapsed >= duration) {
        drawAt(duration);
        if (opts.onFrame) opts.onFrame(duration);
        frozen = true;
        if (opts.onEnd) opts.onEnd();
        return;
      }
      drawAt(elapsed);
      if (opts.onFrame) opts.onFrame(elapsed);
    }
    rafId = requestAnimationFrame(tick);
  }

  rafId = requestAnimationFrame(tick);

  function stop() {
    if (stopped) return;
    stopped = true;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    ACTIVE.delete(canvas);
  }

  function freeze() {
    frozen = true;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  const handle = { stop, freeze };
  ACTIVE.set(canvas, handle);
  return handle;
}

/** Hydrate any unmounted `[data-pixel-scene]` canvases inside `root`. */
export function hydratePixelCanvases(root = typeof document !== 'undefined' ? document : null) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll('canvas[data-pixel-scene]').forEach((canvas) => {
    if (ACTIVE.has(canvas)) return;
    const id = canvas.getAttribute('data-pixel-scene');
    if (id) mountPixelCanvas(canvas, id, { loop: true });
  });
}

// Install one lightweight observer in the browser so HTML-template banners auto-start and auto-clean.
if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
  const startObserver = () => {
    hydratePixelCanvases(document);
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches?.('canvas[data-pixel-scene]')) {
            if (!ACTIVE.has(node)) {
              mountPixelCanvas(node, node.getAttribute('data-pixel-scene'), { loop: true });
            }
          } else if (node.querySelectorAll) {
            hydratePixelCanvases(node);
          }
        }
      }
    });
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startObserver, { once: true });
  } else {
    startObserver();
  }
}
