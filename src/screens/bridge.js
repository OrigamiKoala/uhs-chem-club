/**
 * bridge.js — Command Bridge (the 2D hub; 3D T4 uses the in-world helm)
 */

import { session, levelProgress, levelTitle } from "../session.js";
import { stage } from "../three/stage.js";
import { esc } from "../ui/layout.js";
import { stripMath } from "../ui/math-strip.js";
import { tierManager } from "../three/tier.js";
import { openCampaignStoryModal } from "../story/story-modal.js";
import { currentWorld, worldProgress, nextQuest, isQuestComplete } from "../learn/progress.js";
import { mountShipDeck } from "../pixel/ship-deck.js";
import { startSiteTour } from "../ui/site-tour.js";

let unsubscribeBridge = null;

function renderTrack(cells, label, extraClass = "") {
  return `
    <div class="bridge-track ${extraClass}" role="img" aria-label="${esc(label)}">
      ${cells.map(c => `<span class="bridge-pip ${c.cls}" title="${esc(c.title)}"></span>`).join("")}
    </div>
  `;
}

export function renderBridge(container) {
  if (unsubscribeBridge) {
    unsubscribeBridge();
    unsubscribeBridge = null;
  }

  if (stage.cameraRig && tierManager.currentTier !== "T4") {
    stage.cameraRig.moveTo("bridge");
  }

  // 3D Off: the Avalon is walked as a pixel deck (`src/pixel/ship-deck.js`); this panel opens from the
  // bridge console on it. `panel` is where the panel is drawn: the console's dialog, or the page itself.
  let panel = container;
  if (tierManager.currentTier !== "T4") {
    container.innerHTML = `
      <div class="px-screen px-ship">
        <div class="px-host"></div>
        <div class="px-hud">
          <span class="px-hud-place">The Avalon</span>
          <span class="px-hud-room"></span>
          <p class="px-controls">${matchMedia("(pointer: coarse)").matches ? "Drag the stick to walk. Tap a console to use it." : "Walk with WASD or the arrow keys. Press E at a console to use it."}</p>
        </div>
        <div class="px-dialog" hidden role="dialog" aria-modal="true" aria-label="Bridge console">
          <div class="px-dialog-card">
            <div class="px-dialog-head"><button type="button" class="terminal-close-btn px-dialog-close">Close</button></div>
            <div class="px-dialog-body"></div>
          </div>
        </div>
      </div>
    `;
    const dialog = container.querySelector(".px-dialog");
    panel = dialog.querySelector(".px-dialog-body");
    const roomEl = container.querySelector(".px-hud-room");
    const closeConsole = () => {
      dialog.hidden = true;
      dialog.classList.remove("px-dialog-open");
      container.querySelector(".px-canvas")?.focus({ preventScroll: true });
    };
    const openConsole = () => {
      dialog.hidden = false;
      dialog.classList.add("px-dialog-open");
      dialog.querySelector(".px-dialog-close")?.focus();
    };
    dialog.querySelector(".px-dialog-close").addEventListener("click", closeConsole);
    dialog.addEventListener("click", e => { if (e.target === dialog) closeConsole(); });
    dialog.addEventListener("keydown", e => { if (e.key === "Escape") closeConsole(); });
    mountShipDeck(container.querySelector(".px-host"), {
      openConsole,
      onRoom: name => { roomEl.textContent = name ? name.toLowerCase() : ""; }
    });
  }

  function render() {
    const isT4 = tierManager.currentTier === "T4";
    if (isT4) {
      container.innerHTML = "";
      return;
    }
    if (!panel.isConnected) return;

    const p = session.player || {};
    const t = session.team || {};
    const activeEv = session.events ? session.events[session.teamId] : null;
    const prog = levelProgress(session.xp || 0);
    const guildName = t.name || t.team_id || "Unassigned";

    const resumeWorld = currentWorld();
    const learnProg = worldProgress(resumeWorld);
    const resumeQuest = resumeWorld ? nextQuest(resumeWorld) : null;
    const liveQuests = resumeWorld ? resumeWorld.quests.filter(q => q.status === "live") : [];
    const learnCells = liveQuests.map(q => {
      const done = isQuestComplete(q);
      const active = !done && resumeQuest && resumeQuest.id === q.id;
      return {
        cls: done ? "is-done" : active ? "is-active" : "",
        title: `${stripMath(q.title)}${done ? " · Complete" : active ? " · Next" : ""}`
      };
    });
    const learnHref = resumeWorld ? `#/learn/${esc(resumeWorld.id)}` : "#/learn";
    const learnCta = !resumeWorld
      ? "Open"
      : learnProg.complete
        ? "Review"
        : learnProg.questsComplete > 0
          ? "Continue"
          : "Start";
    const learnSub = resumeWorld
      ? `Unit ${resumeWorld.code} · ${resumeQuest ? resumeQuest.title : resumeWorld.title}`
      : "AP Chemistry worlds";

    const condClass = activeEv?.polarity === "bad" ? "danger" : activeEv?.polarity === "good" ? "live" : "";

    panel.innerHTML = `
      <div class="screen-container m-screen m-bridge">
        <header class="bridge-head">
          <div class="bridge-identity">
            <h1 class="page-title bridge-title">${esc(p.display_name || "Explorer")}</h1>
            <p class="bridge-meta">${esc(guildName)} Guild · Level ${prog.level} ${esc(levelTitle(prog.level))}</p>
          </div>
          <div class="bridge-head-actions">
            <button type="button" id="bridge-story-dossier-btn" class="btn-secondary m-tap">Prologue</button>
          </div>
        </header>

        ${activeEv ? `
          <div class="bridge-condition" role="status">
            <span class="tag ${condClass}">${esc(String(activeEv.polarity || "neutral").toUpperCase())}</span>
            <strong class="bridge-condition-name">${esc(activeEv.name)}</strong>
            ${activeEv.description ? `<span class="bridge-condition-desc">${esc(activeEv.description)}</span>` : ""}
          </div>
        ` : ""}

        <div class="bridge-roads">
          <section class="plate bridge-road">
            <div class="bridge-road-head">
              <h2 class="section-title">${esc(resumeWorld ? resumeWorld.world : "Learn")}</h2>
              ${learnProg.complete
                ? '<span class="tag live">Complete</span>'
                : `<span class="bridge-count">${learnProg.questsComplete} / ${learnProg.liveTotal}</span>`}
            </div>
            <p class="bridge-road-sub">${esc(learnSub)}</p>
            ${learnCells.length ? renderTrack(learnCells, `${learnProg.questsComplete} of ${learnProg.liveTotal} quests completed`) : ""}
            <div class="bridge-road-actions">
              <a href="${learnHref}" class="btn-primary bridge-road-cta m-tap">${learnCta}</a>
              <a href="#/learn" class="btn-secondary m-tap">All Worlds</a>
            </div>
          </section>
        </div>
      </div>
    `;

    panel.querySelector("#bridge-story-dossier-btn")?.addEventListener("click", () => {
      openCampaignStoryModal();
    });
  }

  render();

  if (session.hasFlag("siteTourPending") && !session.hasFlag("siteTourDone")) {
    requestAnimationFrame(() => {
      if (window.location.hash === "#/bridge" && session.hasFlag("siteTourPending") && !session.hasFlag("siteTourDone")) {
        startSiteTour();
      }
    });
  }

  unsubscribeBridge = session.subscribe(() => {
    if (!window.location.hash.includes("bridge")) {
      if (unsubscribeBridge) unsubscribeBridge();
      unsubscribeBridge = null;
      return;
    }
    render();
  });
}
