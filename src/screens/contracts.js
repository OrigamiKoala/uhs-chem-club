/**
 * contracts.js — Contract Board (Guild Requisitions & Side Expeditions).
 *
 * Diegetic job board posted by the Four Guilds.
 * Features Sector 01 (The Charge Gardens of Erebus) and future contracts.
 */

import { session, levelProgress, levelTitle } from '../session.js';
import { stage } from '../three/stage.js';
import { tierManager } from '../three/tier.js';
import { pageHeader, statRow, esc } from '../ui/layout.js';
import { TOTAL_STAGES, TOTAL_QUEST_XP } from '../quest3d/evaluator.js';
import { QUEST1_STORY } from '../story/quest1.js';

export function renderContracts(container) {
  if (stage.cameraRig && tierManager.currentTier !== 'T4') {
    stage.cameraRig.moveTo('starmap');
  }

  const isT4 = tierManager.currentTier === 'T4';
  const canPlay = Boolean(session.token && session.player);

  function stagesCleared() {
    const prog = (session.progress || []).find(p => p.quest_id === 'q1');
    let reached = prog && typeof prog.stage_reached === 'number' ? Number(prog.stage_reached) : 0;
    try {
      const local = parseInt(localStorage.getItem('avalon_q1_stage_reached'), 10);
      if (!isNaN(local)) reached = Math.max(reached, local);
    } catch (e) {}
    return Math.max(0, Math.min(reached, TOTAL_STAGES));
  }

  const cleared = stagesCleared();
  const isComplete = cleared >= TOTAL_STAGES;
  const currentPylon = Math.min(cleared + 1, TOTAL_STAGES);

  const CONTRACTS = [
    {
      id: 'contract_erebus_01',
      code: 'CON-01',
      title: 'The Charge Gardens of Erebus',
      type: 'Industrial Grid Restoration',
      issuer: 'Imperial Survey Board',
      status: isComplete ? 'complete' : cleared > 0 ? 'underway' : 'open',
      statusLabel: isComplete ? 'Complete' : cleared > 0 ? `${cleared}/${TOTAL_STAGES}` : 'Open',
      summary: 'Re-align 20 pylon resonance coils across the Charge Gardens.',
      payout: `${TOTAL_QUEST_XP} XP`,
      stages: TOTAL_STAGES,
      actionUrl: '#/quest',
      actionLabel: isComplete ? 'Replay' : cleared > 0 ? `Stage ${currentPylon}` : 'Start'
    },
    {
      id: 'contract_siphon_02',
      code: 'CON-02',
      title: 'The Siphon Drift',
      status: 'locked',
      statusLabel: 'Coming Soon',
      summary: '',
      payout: '',
      stages: 15,
      actionUrl: null,
      actionLabel: 'Coming soon'
    },
    {
      id: 'contract_cinder_03',
      code: 'CON-03',
      title: 'Cinder Gate Purge',
      status: 'locked',
      statusLabel: 'Coming Soon',
      summary: '',
      payout: '',
      stages: 18,
      actionUrl: null,
      actionLabel: 'Coming soon'
    },
    {
      id: 'contract_thalassa_04',
      code: 'CON-04',
      title: 'The Deep Vent Rig',
      status: 'locked',
      statusLabel: 'Coming Soon',
      summary: '',
      payout: '',
      stages: 20,
      actionUrl: null,
      actionLabel: 'Coming soon'
    }
  ];

  const headerMarkup = isT4 ? `
    <div class="terminal-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; border-bottom: 1px solid var(--border-durasteel); padding-bottom: 0.5rem;">
      <div>
        <h2 class="section-title" style="font-size: var(--fs-lead); margin: 0;">Contracts</h2>
      </div>
      <a href="#/bridge" class="terminal-close-btn" style="text-decoration: none; padding: 4px 10px; font-family: var(--font-mono); font-size: var(--fs-caption); border: 1px solid var(--border-durasteel); color: var(--text-muted);">CLOSE</a>
    </div>
  ` : pageHeader({
    art: '/art/starmap.jpg',
    title: 'Contracts'
  });

  container.innerHTML = `
    <div class="${isT4 ? 'in-world-terminal contracts-terminal' : 'screen-container'} m-screen m-contracts" style="max-width: 960px; margin: 0 auto; padding: 1.25rem;">
      ${headerMarkup}

      <div class="contracts-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem;">
        ${CONTRACTS.map(c => {
          const isLive = c.status !== 'locked';
          return `
            <article class="holo-card contract-card" style="padding: 1.15rem; border: 1px solid ${isLive ? 'var(--accent-gold)' : 'var(--border-durasteel)'}; background: ${isLive ? 'var(--plate-200)' : 'var(--plate-100)'}; opacity: ${isLive ? '1' : '0.6'}; display: flex; flex-direction: column;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                <span class="tag ${c.status === 'complete' ? 'live' : c.status === 'underway' ? 'warn' : 'locked'}" style="font-size: var(--fs-label);">${esc(c.statusLabel)}</span>
                ${c.payout ? `<span style="font-family: var(--font-mono); font-size: var(--fs-caption); color: var(--accent-gold);">${esc(c.payout)}</span>` : ''}
              </div>

              <h3 style="font-family: var(--font-imperial); font-size: var(--fs-lead); letter-spacing: 0.1em; text-transform: uppercase; color: ${isLive ? 'var(--text-bright)' : 'var(--text-muted)'}; margin: 0 0 0.5rem;">
                ${esc(c.title)}
              </h3>

              ${c.summary ? `
                <p style="font-size: var(--fs-small); line-height: 1.45; color: var(--text-secondary); margin-bottom: 0.85rem; flex: 1;">
                  ${esc(c.summary)}
                </p>
              ` : '<div style="flex: 1;"></div>'}

              <div style="margin-top: auto;">
                ${c.actionUrl && canPlay ? `
                  <a href="${c.actionUrl}" class="btn-primary quest-btn-sm" style="display: block; text-align: center; text-decoration: none; padding: 8px 14px; font-size: var(--fs-caption);">
                    ${esc(c.actionLabel)}
                  </a>
                ` : c.actionUrl && !canPlay ? `
                  <a href="#/register" class="btn-primary quest-btn-sm" style="display: block; text-align: center; text-decoration: none; padding: 8px 14px; font-size: var(--fs-caption);">
                    Sign In
                  </a>
                ` : `
                  <div style="text-align: center; padding: 8px; font-family: var(--font-mono); font-size: var(--fs-caption); color: var(--text-muted); border: 1px dashed var(--border-durasteel);">
                    ${esc(c.actionLabel)}
                  </div>
                `}
              </div>
            </article>
          `;
        }).join('')}
      </div>

      <div style="margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid var(--border-durasteel); display: flex; justify-content: space-between; align-items: center;">
        <a href="#/bridge" class="btn-secondary quest-btn-sm" style="text-decoration: none; font-size: var(--fs-caption);">Bridge</a>
        <a href="#/briefing" class="btn-secondary quest-btn-sm" style="text-decoration: none; font-size: var(--fs-caption);">Briefing</a>
      </div>
    </div>
  `;
}
