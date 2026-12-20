/**
 * learn.js — The Learn road: every AP Chemistry unit as a world, in order.
 *
 * This screen is a map, not a syllabus. It shows where a world is, what it is
 * called, the one line that says what it teaches, and whether it is open. The
 * teaching happens inside the quests, which are games.
 *
 * Nothing here mentions XP, because the Learn track pays none and never appears
 * in Standings.
 */

import { stage } from '../three/stage.js';
import { pageHeader, esc } from '../ui/layout.js';
import { renderMath, stripMath } from '../ui/math.js';
import { WORLDS } from '../learn/curriculum.js';
import { worldStatus, worldProgress, isQuestComplete, nextQuest, currentWorld, trackProgress } from '../learn/progress.js';
import { practiceKey, bindPracticeKeys } from './learn-world.js';
import { openCampaignStoryModal } from '../story/story-modal.js';

const STATUS_TAG = {
  open: { label: 'Open', cls: 'live' },
  complete: { label: 'Complete', cls: 'live' },
  locked: { label: 'Locked', cls: 'warn' },
  charted: { label: 'Coming soon', cls: 'locked' }
};

export function renderLearn(container) {
  if (stage.cameraRig) {
    stage.cameraRig.moveTo('starmap');
  }

  const resume = currentWorld();
  const resumeStatus = resume ? worldStatus(resume) : 'charted';
  const resumeQuest = resumeStatus === 'open' ? nextQuest(resume) : null;

  container.innerHTML = `
    <div class="screen-container m-screen m-learn">
      ${pageHeader({
        art: '/art/starmap.jpg',
        scene: 'starmap_loop',
        artAlt: '',
        title: 'Learn',
        actions: `
          <a href="#/briefing" class="btn-secondary m-tap learn-head-link">Briefing</a>
          <button type="button" class="btn-secondary m-tap learn-head-link" id="learn-campaign-story-btn">Prologue</button>
          ${resumeQuest
            ? `<a href="#/learn/${esc(resume.id)}" class="btn-primary learn-continue">Continue · ${esc(resume.world)}</a>`
            : ''}
        `
      })}

      <div class="learn-road">
        ${WORLDS.map(w => {
          const st = worldStatus(w);
          const tag = STATUS_TAG[st] || STATUS_TAG.charted;
          const prog = worldProgress(w);
          const enterable = st === 'open' || st === 'complete';
          const isResume = enterable && resume && resume.id === w.id;
          return `
            <article class="plate learn-world-row learn-${st}${isResume ? ' is-resume' : ''}">
              <div class="learn-world-code">
                <span class="eyebrow">Unit</span>
                <span class="learn-code-num">${esc(w.code)}</span>
              </div>

              <div class="learn-world-body">
                <div class="learn-world-head">
                  <h2 class="learn-world-name">${esc(w.world)}</h2>
                  <span class="learn-world-topic">${renderMath(w.title)}</span>
                  ${w.beyondAp || st === 'complete' ? `
                    <div class="learn-world-tags">
                      ${w.beyondAp ? '<span class="tag tag-dim">Beyond AP</span>' : ''}
                      ${st === 'complete' ? `<span class="tag ${tag.cls}">${tag.label}</span>` : ''}
                    </div>` : ''}
                </div>
                <p class="learn-world-line">${renderMath(w.line)}</p>
              </div>

              <div class="learn-world-meta">
                <div class="learn-meter" aria-hidden="true">
                  ${w.quests.map(q => {
                    const built = q.status === 'live';
                    const done = built && isQuestComplete(q);
                    return `<span class="learn-pip ${done ? 'done' : built ? 'built' : ''}" title="${esc(stripMath(q.title))}${q.beyondAp ? ' (Beyond AP)' : ''}"></span>`;
                  }).join('')}
                </div>
                <div class="eyebrow learn-world-count">
                  ${prog.liveTotal ? `${prog.questsComplete} / ${prog.liveTotal}` : `${w.questCount}`}
                </div>
                <div class="learn-world-keys">
                  ${enterable
                    ? `<a href="#/learn/${esc(w.id)}" class="${isResume ? 'btn-primary' : 'btn-secondary'} learn-enter m-tap learn-enter-btn" data-world-id="${esc(w.id)}">Enter</a>`
                    : `<span class="eyebrow learn-world-blocked">${st === 'locked' ? 'Locked' : 'Coming soon'}</span>`}
                  ${practiceKey(w)}
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    </div>
  `;

  bindPracticeKeys(container);

  container.querySelector('#learn-campaign-story-btn')?.addEventListener('click', () => {
    openCampaignStoryModal();
  });
}
