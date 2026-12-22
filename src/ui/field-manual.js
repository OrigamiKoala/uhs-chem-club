/**
 * field-manual.js — The Field Manual: vocabulary as a collection.
 * Pure data registry of earned terms, status computation, and 2D overlay component.
 */

import { esc } from './layout.js';
import { renderMath } from './math.js';

export { FIELD_MANUAL_TERMS, manualTermsFor, isTermEarned, getFieldManualStats } from './field-manual-terms.js';
import { manualTermsFor, isTermEarned, getFieldManualStats } from './field-manual-terms.js';

/**
 * Renders the Field Manual overlay HTML markup.
 */
export function renderFieldManualModal(sessionState = {}, activeFilter = 'all') {
  const stats = getFieldManualStats(sessionState);

  const filtered = manualTermsFor(sessionState).filter(t => {
    if (activeFilter === 'all') return true;
    return t.road === activeFilter;
  });

  return `
    <div class="field-manual-overlay">
      <div class="field-manual-header">
        <div>
          <h2 class="section-title" style="margin: 0;">Field Manual</h2>
        </div>
        <div class="stat-tile" style="text-align: right;">
          <div class="stat-label">Terms</div>
          <div class="stat-value">${stats.earned} / ${stats.total}</div>
        </div>
      </div>

      <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
        <button type="button" class="btn-chip fm-filter-btn ${activeFilter === 'all' ? 'active' : ''}" data-filter="all">All (${stats.earned}/${stats.total})</button>
${stats.byRoad.campaign.total ? `<button type="button" class="btn-chip fm-filter-btn ${activeFilter === 'campaign' ? 'active' : ''}" data-filter="campaign">Campaign (${stats.byRoad.campaign.earned}/${stats.byRoad.campaign.total})</button>` : ''}
        <button type="button" class="btn-chip fm-filter-btn ${activeFilter === 'unit01' ? 'active' : ''}" data-filter="unit01">Tallow (${stats.byRoad.unit01.earned}/${stats.byRoad.unit01.total})</button>
        <button type="button" class="btn-chip fm-filter-btn ${activeFilter === 'unit02' ? 'active' : ''}" data-filter="unit02">Lanternfall (${stats.byRoad.unit02.earned}/${stats.byRoad.unit02.total})</button>
        <button type="button" class="btn-chip fm-filter-btn ${activeFilter === 'unit03' ? 'active' : ''}" data-filter="unit03">Ligar (${stats.byRoad.unit03.earned}/${stats.byRoad.unit03.total})</button>
        <button type="button" class="btn-chip fm-filter-btn ${activeFilter === 'unit04' ? 'active' : ''}" data-filter="unit04">Bellows (${stats.byRoad.unit04.earned}/${stats.byRoad.unit04.total})</button>
        <button type="button" class="btn-chip fm-filter-btn ${activeFilter === 'unit05' ? 'active' : ''}" data-filter="unit05">Ember Reach (${stats.byRoad.unit05.earned}/${stats.byRoad.unit05.total})</button>
        <button type="button" class="btn-chip fm-filter-btn ${activeFilter === 'unit06' ? 'active' : ''}" data-filter="unit06">Mirrowen (${stats.byRoad.unit06.earned}/${stats.byRoad.unit06.total})</button>
      </div>

      <div class="field-manual-grid">
        ${filtered.map(t => {
          const earned = isTermEarned(t, sessionState);
          if (!earned) {
            return `
              <div class="field-manual-term-card unearned">
                <div style="display: flex; justify-content: space-between; margin-bottom: 0.4rem;">
                  <span class="term-blank"></span>
                  <span class="tag" style="font-size: var(--fs-label);">${renderMath(t.stageLabel)}</span>
                </div>
                <div style="font-family: var(--font-mono); font-size: var(--fs-caption); color: var(--text-muted); font-style: italic;">
                  Complete this stage to unlock.
                </div>
              </div>
            `;
          }

          return `
            <div class="field-manual-term-card">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.35rem;">
                <span style="font-family: var(--font-display); font-size: var(--fs-body-sm); font-weight: 700; color: var(--accent-amber); letter-spacing: 0.08em; text-transform: uppercase;">
                  ${renderMath(t.term)}
                </span>
                <span class="tag live" style="font-size: var(--fs-label);">${renderMath(t.stageLabel)}</span>
              </div>
              <div style="font-family: var(--font-mono); font-size: var(--fs-caption); font-weight: 600; color: var(--text-bright); margin-bottom: 0.3rem;">
                ${renderMath(t.title)}
              </div>
              <div style="font-family: var(--font-mono); font-size: var(--fs-caption); color: var(--text-secondary); line-height: 1.45; margin-bottom: 0.75rem;">
                ${renderMath(t.body)}
              </div>
              ${t.route ? `<div style="text-align: right;">
                <a href="${t.route}" class="btn-secondary fm-revisit-link" style="font-size: var(--fs-label); padding: 4px 10px; text-decoration: none;">
                  Revisit Stage
                </a>
              </div>` : ''}
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

/**
 * Opens the Field Manual inside the shared modal dialog with live filter tabs.
 */
export async function openFieldManualModal(sessionState = {}, initialFilter = 'all') {
  const { showModal, closeModal } = await import('./modal.js');
  const mount = (filter) => {
    const html = `
      <div style="display: flex; justify-content: flex-end; margin-bottom: 0.5rem;">
        <button type="button" class="btn-secondary fm-close-btn" style="font-size: var(--fs-caption); padding: 4px 10px;">Close</button>
      </div>
      ${renderFieldManualModal(sessionState, filter)}
    `;
    const modal = showModal(html, { dismissible: true });
    if (!modal) return;
    modal.querySelector('.fm-close-btn')?.addEventListener('click', () => closeModal());
    modal.querySelectorAll('.fm-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => mount(btn.dataset.filter || 'all'));
    });
    modal.querySelectorAll('.fm-revisit-link').forEach(link => {
      link.addEventListener('click', () => closeModal());
    });
  };
  mount(initialFilter);
}
