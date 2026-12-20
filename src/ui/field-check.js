/**
 * field-check.js — a side lead's field check, worked where the player stands (`src/npc/checks/<id>.js`).
 *
 * A field check is one tabletop stage built from a bench's own kit. It opens over the world the way a drawn
 * bench does (the `learn-quest-overworld` frame, the walk stood down), with no route of its own: the player
 * never leaves the world, and leaving the check puts them back where they were. It records no stage, no
 * completion and no XP; passing it calls `onPass`, which files the lead's step (`three/npc/crew.js`).
 */
import { stage } from '../three/stage.js';
import { getWorld } from '../learn/curriculum.js';
import { closeLineCard } from './npc-card.js';
import { esc } from './layout.js';
import { renderMath } from './math.js';

let open = null;   // { root, mounted, onHash }

/** Close the open field check, if any. */
export function closeFieldCheck() {
  if (!open) return;
  const o = open;
  open = null;
  window.removeEventListener('hashchange', o.onHash);
  try { o.mounted?.dispose?.(); } catch (err) { console.error('Field check dispose failed:', err); }
  o.root.remove();
  try { stage.setWalkSuspended?.(false); } catch (err) { console.error('Restoring the walk failed:', err); }
}

export function isFieldCheckOpen() {
  return Boolean(open);
}

/**
 * @param {{ checkId: string, worldId: string, title: string, onPass: () => void }} spec
 */
export async function openFieldCheck({ checkId, worldId, title, onPass }) {
  if (open) return;
  closeLineCard();
  const world = getWorld(worldId);
  const mod = await import(`../npc/checks/${checkId}.js`);
  if (open) return;
  const root = document.createElement('div');
  root.className = 'screen-container m-screen m-learn-quest learn-quest-overworld field-check';
  root.innerHTML = `
    <div class="learn-host-bar plate">
      <button type="button" class="btn-secondary learn-host-back m-tap" data-leave>Leave</button>
      <div class="learn-host-id">
        <span class="eyebrow">${esc(world?.world || '')}</span>
        <span class="learn-host-title">${renderMath(title)}</span>
      </div>
    </div>
    <div class="learn-quest-mount"></div>
  `;
  document.body.appendChild(root);
  stage.setWalkSuspended?.(true);
  let passed = false;
  const ctx = {
    world: world || { id: worldId },
    quest: { id: `field-${checkId}`, title },
    stage: null,
    stagesCleared: 0,
    isComplete: false,
    skipCaseOpen: true,
    reportStage() {},
    reportComplete() {
      if (passed) return;
      passed = true;
      onPass?.();
    },
    exit: closeFieldCheck
  };
  // Leaving the world (the pad, the bridge, a bench) closes the check with it.
  const onHash = () => closeFieldCheck();
  open = { root, mounted: null, onHash };
  window.addEventListener('hashchange', onHash);
  root.querySelector('[data-leave]').addEventListener('click', closeFieldCheck);
  try {
    open.mounted = mod.mount(root.querySelector('.learn-quest-mount'), ctx, { onFinish: closeFieldCheck }) || null;
  } catch (err) {
    console.error(`Field check "${checkId}" failed to mount:`, err);
    closeFieldCheck();
  }
}
