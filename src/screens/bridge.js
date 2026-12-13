/**
 * bridge.js — Command Bridge (2D two-road hub; 3D T4 uses the in-world helm)
 */

import { session, levelProgress, levelTitle } from "../session.js";
import { stage } from "../three/stage.js";
import { esc } from "../ui/layout.js";
import { TOTAL_STAGES, TOTAL_QUEST_XP } from "../quest3d/evaluator.js";
import { tierManager } from "../three/tier.js";
import { playCinematic } from "../ui/cinematic.js";
import { openCampaignStoryModal, openWorldStoryModal } from "../story/story-modal.js";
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

  function stagesCleared() {
    const prog = (session.progress || []).find(p => p.quest_id === "q1");
    let reached = prog && typeof prog.stage_reached === "number" ? Number(prog.stage_reached) : 0;
    try {
      const local = parseInt(localStorage.getItem("avalon_q1_stage_reached"), 10);
      if (!isNaN(local)) reached = Math.max(reached, local);
    } catch (e) { }
    return Math.max(0, Math.min(reached, TOTAL_STAGES));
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

    // Road 1: Learn (study track — no XP)
    const resumeWorld = currentWorld();
    const learnProg = worldProgress(resumeWorld);
    const resumeQuest = resumeWorld ? nextQuest(resumeWorld) : null;
    const liveQuests = resumeWorld ? resumeWorld.quests.filter(q => q.status === "live") : [];
    const learnCells = liveQuests.map(q => {
      const done = isQuestComplete(q);
      const active = !done && resumeQuest && resumeQuest.id === q.id;
      return {
        cls: done ? "is-done" : active ? "is-active" : "",
        title: `${q.title}${done ? " · Complete" : active ? " · Next" : ""}`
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

    // Road 2: The Charge Gardens (competition quest)
    const cleared = stagesCleared();
    const isComplete = cleared >= TOTAL_STAGES;
    const currentPylonNum = Math.min(cleared + 1, TOTAL_STAGES);
    const campaignCells = [];
    for (let i = 0; i < TOTAL_STAGES; i++) {
      const done = i < cleared;
      const active = !isComplete && i === cleared;
      const milestone = i === 6 || i === 9 || i === 19;
      campaignCells.push({
        cls: `${done ? "is-done" : active ? "is-active" : ""}${milestone ? " is-milestone" : ""}`.trim(),
        title: `Stage ${i + 1}${done ? " · Cleared" : active ? " · Next" : ""}`
      });
    }
    const campaignCta = isComplete ? "Replay" : cleared > 0 ? `Stage ${currentPylonNum}` : "Start";

    const condClass = activeEv?.polarity === "bad" ? "danger" : activeEv?.polarity === "good" ? "live" : "";

    panel.innerHTML = `
      <div class="screen-container m-screen m-bridge">
        <header class="bridge-head">
          <div class="bridge-identity">
            <h1 class="page-title bridge-title">${esc(p.display_name || "Explorer")}</h1>
            <p class="bridge-meta">${esc(guildName)} Guild · Level ${prog.level} ${esc(levelTitle(prog.level))}</p>
          </div>
          <div class="bridge-head-actions">
            <a href="#/leaderboard" class="btn-secondary m-tap">Standings</a>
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

          <section class="plate bridge-road">
            <div class="bridge-road-head">
              <h2 class="section-title">The Charge Gardens</h2>
              ${isComplete
                ? '<span class="tag live">Complete</span>'
                : `<span class="bridge-count">${cleared} / ${TOTAL_STAGES}</span>`}
            </div>
            <p class="bridge-road-sub">${TOTAL_QUEST_XP} XP · Competition</p>
            ${renderTrack(campaignCells, `${cleared} of ${TOTAL_STAGES} stages cleared`, "bridge-track-dense")}
            <div class="bridge-road-actions">
              <a href="#/quest" class="btn-secondary bridge-road-cta bridge-quest-cta m-tap">${campaignCta}</a>
            </div>
          </section>
        </div>
      </div>
    `;

    panel.querySelector(".bridge-quest-cta")?.addEventListener("click", async (e) => {
      e.preventDefault();
      if (!stage.canVoyage?.("erebus")) {
        openWorldStoryModal("erebus", {
          isPreLaunch: true,
          onLaunch: async () => {
            try {
              await playCinematic("launch");
            } catch (err) {}
            window.location.hash = "#/quest";
          }
        });
        return;
      }
      window.location.hash = "#/quest";
    });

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
