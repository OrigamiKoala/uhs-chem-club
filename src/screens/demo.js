/**
 * demo.js — Two stages to work without an account, in the same chamber Thornmere's sites use (`learn/chamber/demo-site.js`).
 * Nothing is saved.
 */
import { stage } from '../three/stage.js';
import { session } from '../session.js';
import { tierManager } from '../three/tier.js';
import { mount, CHART } from '../learn/chamber/demo-site.js';

let mounted = null;
function close() {
  window.removeEventListener('hashchange', close); if (!mounted) return;
  mounted.dispose(); mounted = null;
  // Give the 3D view back. The router may already have moved the stage on to the next place, so that is left as it is.
  if (stage.activeQuestViewer) { const next = stage.mode; stage.exitQuestScene(); if (next !== 'quest') stage.mode = next; }
}

export function renderDemo(container) {
  close();
  container.innerHTML = '<div class="screen-container m-screen m-chamber"><div id="demo-mount"></div></div>';
  const signedIn = Boolean(session.token && session.player);
  const exit = () => { window.location.hash = '#/'; };
  mounted = mount(container.querySelector('#demo-mount'), {
    quest: CHART,
    stage: tierManager.is3D() && stage.canvas ? stage : null,
    done: new Set(),
    reportStage() {}, reportComplete() {}, exit,
    finish: signedIn ? { label: 'Leave', go: exit } : { label: 'Create Account', go: () => { window.location.hash = '#/register'; } }
  });
  window.addEventListener('hashchange', close);
  return mounted.ready;
}
