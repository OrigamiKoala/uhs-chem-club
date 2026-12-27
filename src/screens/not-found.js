/**
 * not-found.js — In-app 404 screen for unknown hash routes.
 */

import { session } from '../session.js';
import { stage } from '../three/stage.js';
import { mountNotFound } from '../ui/not-found-view.js';

export function renderNotFound(container, params = {}) {
  if (stage.cameraRig) {
    stage.cameraRig.moveTo('cockpit');
  }

  container.innerHTML = '<div class="m-screen nf-inapp-wrap" data-nf-host></div>';
  const host = container.querySelector('[data-nf-host]');
  mountNotFound(host, {
    path: params?.path ? `#${params.path}` : window.location.hash,
    standalone: false,
    isAuthed: Boolean(session.token && session.player)
  });
}
