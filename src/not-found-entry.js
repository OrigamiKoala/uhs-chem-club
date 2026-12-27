/**
 * not-found-entry.js — Minimal entry point for standalone `404.html`.
 * Never imports Three.js, KaTeX, or the main app bundle.
 */

import './styles/tokens.css';
import './styles/not-found.css';
import { mountNotFound } from './ui/not-found-view.js';

try {
  const tier = localStorage.getItem('avalon_gfx_tier');
  if (tier === 'T1' || tier === 'off') {
    document.body.classList.add('pixel-mode');
  }
} catch (e) {
  /* storage unavailable */
}

const root = document.getElementById('not-found-root');
if (root) {
  const path = window.location.pathname + (window.location.hash || '');
  mountNotFound(root, { path, standalone: true });
}
