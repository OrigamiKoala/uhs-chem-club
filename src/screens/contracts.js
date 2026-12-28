/**
 * contracts.js — Contract Board (Guild Requisitions & Side Expeditions).
 *
 * Diegetic job board posted by the Four Guilds.
 * No side quest is open: the Charge Gardens is retired (`archive/2026-12-21/erebus-quest/`). To post one, add its card here with a status
 * other than 'locked' and an `actionUrl`.
 */

import { session } from '../session.js';
import { stage } from '../three/stage.js';
import { tierManager } from '../three/tier.js';
import { pageHeader, esc } from '../ui/layout.js';

export function renderContracts(container) {
  if (stage.cameraRig && tierManager.currentTier !== 'T4') {
    stage.cameraRig.moveTo('airlock');
  }

  const isT4 = tierManager.currentTier === 'T4';
  const canPlay = Boolean(session.token && session.player);

  const CONTRACTS = [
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
        <h2 class="section-title" style="font-size: var(--fs-heading); margin: 0;">Contracts</h2>
      </div>
      <a href="#/bridge" class="terminal-close-btn" style="text-decoration: none; padding: 4px 10px; font-family: var(--font-mono); font-size: var(--fs-caption); border: 1px solid var(--border-durasteel); color: var(--text-muted);">CLOSE</a>
    </div>
  ` : pageHeader({
    title: 'Contracts'
  });

  container.innerHTML = `
    <div class="${isT4 ? 'in-world-terminal contracts-terminal' : 'screen-container'} m-screen m-contracts"${isT4 ? '' : ' style="max-width: 960px;"'}>
      ${headerMarkup}

      <div class="contracts-grid" style="display: grid; grid-template-columns: ${isT4 ? 'minmax(0, 1fr)' : 'repeat(auto-fit, minmax(250px, 1fr))'}; gap: 1.1rem;">
        ${CONTRACTS.map(c => {
          const isLive = c.status !== 'locked';
          return `
            <article class="holo-card contract-card" style="${isT4 ? '' : `padding: 1.15rem; border-color: ${isLive ? 'var(--accent-gold)' : 'var(--border-durasteel)'}; background: ${isLive ? 'var(--plate-200)' : 'var(--plate-100)'}; `}display: flex; flex-direction: column;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                <span class="tag ${c.status === 'complete' ? 'live' : c.status === 'underway' ? 'warn' : 'locked'}" style="font-size: var(--fs-label);">${esc(c.statusLabel)}</span>
                ${c.payout ? `<span style="font-family: var(--font-mono); font-size: var(--fs-caption); color: var(--accent-gold);">${esc(c.payout)}</span>` : ''}
              </div>

              <h2 style="font-family: var(--font-imperial); font-size: var(--fs-lead); letter-spacing: 0.1em; text-transform: uppercase; color: ${isLive ? 'var(--text-bright)' : 'var(--text-secondary)'}; margin: 0;">
                ${esc(c.title)}
              </h2>

              ${c.summary ? `
                <p style="font-size: var(--fs-small); line-height: 1.45; color: var(--text-secondary); margin: 0.5rem 0 0.85rem; flex: 1;">
                  ${esc(c.summary)}
                </p>
              ` : ''}

              <div style="margin-top: auto;">
                ${c.actionUrl && canPlay ? `
                  <a href="${c.actionUrl}" class="btn-primary quest-btn-sm" style="display: block; text-align: center; text-decoration: none; padding: 8px 14px; font-size: var(--fs-caption);">
                    ${esc(c.actionLabel)}
                  </a>
                ` : c.actionUrl && !canPlay ? `
                  <a href="#/register" class="btn-primary quest-btn-sm" style="display: block; text-align: center; text-decoration: none; padding: 8px 14px; font-size: var(--fs-caption);">
                    Sign In
                  </a>
                ` : ''}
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
