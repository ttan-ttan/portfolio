const BATTLE_PROJECTS = [
    {
        name: "Two Manufacturing Factory",
        scale: "7mil",
        level: "Lv 1",
        nextLevel: "Lv 2",
        role: "Site Engineer",
        period: "Oct 2014 - Sep 2015",
        image: "photo1.jpg",
        desc: "In charge of constructing two factory buildings from piling to roof completion while liaising with inspectors and subcontractors. Managed site progress reporting, material procurement, and manpower allocation records.",
        moves: ["site coordination", "deal with client", "site inspection", "Design and built"]
    },
    {
        name: "Blast proof chemical hub",
        scale: "24mil",
        level: "Lv 2",
        nextLevel: "Lv 3",
        role: "Project Engineer",
        period: "Sep 2015 - Apr 2017",
        image: "photo2.jpg",
        desc: "Managed technical documentation, risk assessments, and site inspections while liaising with subcontractors, suppliers, and BCA officers. Reviewed steel structure drawings to comply with blast-proof requirements.",
        moves: ["risk assessment", "method of statement", "as built drawing", "handle authority inspection"]
    },
    {
        name: "German School at Dairy Farm",
        scale: "94+mil",
        level: "Lv 3",
        nextLevel: "Lv 4",
        role: "Engineer",
        period: "Apr 2017 - Dec 2018",
        image: "photo3.jpg",
        desc: "Handled structural trade drawings and site inspection records. Coordinated complex steel structure roof drawings and managed on-site installation sequences.",
        moves: ["detail drawing check", "complex steel structure drawing", "steel roof workflow", "tight schedule site construction"]
    },
    {
        name: "Cleantech3 9block industrial building",
        scale: "180+mil",
        level: "Lv 4",
        nextLevel: "Lv 5",
        role: "Engineer",
        period: "Apr 2017 - Dec 2018",
        image: "photo4.jpg",
        desc: "Oversee offsite precast unit fabrication and joint details. Resolved drawing discrepancies and structural clash issues across architectural and MEP disciplines.",
        moves: ["offsite prefabricate concrete panel", "installation detail in drawing approval", "steel composite concrete", "crash detection across trades"]
    },
    {
        name: "Bidadari c10-12 hdb development",
        scale: "214+mil",
        level: "Lv 5",
        nextLevel: "Lv 6",
        role: "Project Manager",
        period: "Dec 2018 - Nov 2021",
        image: "photo5.jpg",
        desc: "Executed HDB Bidadari C10-12 public housing developments. Ensured structural works strictly complied with target schedules, project budgets, and BCA safety standards.",
        moves: ["documentation", "budget control", "schedule matetrial", "detail work schedule"]
    },
    {
        name: "REVV commercial building development",
        scale: "150+ mil",
        level: "Lv 6",
        nextLevel: "Lv 7",
        role: "Project Manager",
        period: "Dec 2018 - Nov 2021",
        image: "photo6.jpg",
        desc: "Managed overall structural operations for industrial office building developments. Led material ordering, worker payroll processing, daily site scheduling, and drawing approvals.",
        moves: ["documentation", "budget control", "zero incident", "contract scope of work"]
    },
    {
        name: "Khatib polyclinic",
        scale: "40mil",
        level: "Lv 7",
        nextLevel: "Lv 8",
        role: "Engineer",
        period: "Nov 2021 - Apr 2022",
        image: "photo7.jpg",
        desc: "In charge of structural trade site coordination, technical issue resolution, and progress tracking. Coordinated complex precast panel fabrication and prepared trade contract specifications.",
        moves: ["regulation compliance", "multi stakeholder management", "technical coordination", "host progress and technical meeting"]
    },
    {
        name: "yishun yn3c27 hdb development",
        scale: "239mil",
        level: "Lv 8",
        nextLevel: "MAX",
        role: "Senior Engineer",
        period: "Apr 2022 - Jun 2023",
        image: "photo8.jpg",
        desc: "Overall technical in-charge for structural trade matters at Yishun HDB YN3C27. Managed geotechnical, piling, reinforced concrete, structural steel, and offsite precast delivery logistics.",
        moves: ["technical lead", "off site PPVC fabrication", "multi logistic planning & set up", "trade demo for clients"]
    }
];

const BattleEngine = (() => {
    const DRAIN_DURATION_MS = 3000;
    const SLIDE_OUT_DURATION_MS = 400;

    let timers = [];
    let onBattleStart = null;
    let onBattleEnd = null;
    let onBattleExit = null;
    let activeProjects = BATTLE_PROJECTS;
    let activeEndTitle = "ALL PROJECTS CLEARED!";
    let hideEndOverlayOnFinish = false;

    let currentIdx = 0;
    let isPaused = false;
    let phase = "idle"; // "sliding-in" | "draining" | "sliding-out" | "video-fullscreen" | "idle"
    let drainStartTime = 0;
    let remainingDrainMs = DRAIN_DURATION_MS;
    let activeVideoEndedHandler = null;

    function clearTimers() {
        timers.forEach(id => clearTimeout(id));
        timers = [];
    }

    function cleanupVideoListener() {
        const vidEl = document.getElementById("battle-project-video");
        if (vidEl && activeVideoEndedHandler) {
            vidEl.removeEventListener("ended", activeVideoEndedHandler);
            activeVideoEndedHandler = null;
        }
    }

    function resetVisualSlotFullscreen() {
        const visualSlot = document.getElementById("battle-visual-slot");
        const vidEl = document.getElementById("battle-project-video");
        cleanupVideoListener();
        if (visualSlot) {
            visualSlot.classList.remove("expanding-fullscreen");
        }
        if (vidEl) {
            vidEl.pause();
            vidEl.loop = true;
            vidEl.style.display = "none";
        }
    }

    function syncPauseButton() {
        const btn = document.getElementById("controller-pause-btn");
        if (!btn) return;
        btn.textContent = isPaused ? "RESUME" : "PAUSE";
        btn.classList.toggle("paused", isPaused);
    }

    function renderStageHTML() {
        return `
      <div class="battle-stage" id="battle-stage" style="background-image: url('battle.jpg');">
        <div class="battle-arena">
          <div class="enemy-hud" id="battle-enemy-hud">
            <div class="enemy-hud-top">
              <span id="battle-project-name"></span>
              <span id="battle-project-scale"></span>
            </div>
            <div class="hp-bar-row">
              <span class="hp-tag">HP</span>
              <div class="hp-track">
                <div class="hp-fill" id="battle-hp-fill"></div>
              </div>
            </div>
          </div>

          <div class="enemy-visual-slot" id="battle-visual-slot">
            <img src="photo1.jpg" id="battle-project-img" class="enemy-visual-img" alt="Project preview">
            <video id="battle-project-video" class="enemy-visual-video" autoplay loop muted playsinline style="display:none;"></video>
          </div>

          <div class="project-hud-card" id="battle-info-card">
            <div class="project-hud-header">
              <span id="battle-role"></span>
              <span id="battle-level"></span>
            </div>
            <div class="project-hud-meta">
              <span id="battle-period"></span>
              <span id="battle-exp-label">EXP</span>
            </div>
            <div class="project-mini-bar">
              <div class="project-mini-fill" id="battle-mini-fill"></div>
            </div>
          </div>
        </div>

        <div class="battle-bottom-panel" id="battle-bottom-panel">
          <div class="battle-desc-box" id="battle-desc"></div>
          <div class="battle-moves-grid">
            <div class="battle-move-pill move-red" id="move-0"></div>
            <div class="battle-move-pill move-amber" id="move-1"></div>
            <div class="battle-move-pill move-green" id="move-2"></div>
            <div class="battle-move-pill move-blue" id="move-3"></div>
          </div>
        </div>

        <div class="battle-end-overlay" id="battle-end-overlay">
          <img src="duck.gif" class="duck-finish-img" alt="End animation">
          <div id="battle-end-title" style="font-family:'Press Start 2P', monospace; font-size:11px; color:#e0f8d0;">
            ALL PROJECTS CLEARED!
          </div>
          <button type="button" class="repeat-battle-btn" onclick="BattleEngine.replay()">REPEAT</button>
        </div>
      </div>
    `;
    }

    function mount(lcdEl, hooks = {}) {
        if (!lcdEl) return;
        onBattleStart = hooks.onStart || null;
        onBattleEnd = hooks.onEnd || null;
        onBattleExit = hooks.onExit || null;
        activeProjects = Array.isArray(hooks.projects) && hooks.projects.length
            ? hooks.projects
            : BATTLE_PROJECTS;
        activeEndTitle = hooks.endTitle || "ALL PROJECTS CLEARED!";
        hideEndOverlayOnFinish = Boolean(hooks.hideEndOverlayOnFinish);

        if (!document.getElementById("battle-stage")) {
            lcdEl.insertAdjacentHTML("beforeend", renderStageHTML());
        }

        const titleEl = document.getElementById("battle-end-title");
        if (titleEl) titleEl.textContent = activeEndTitle;

        const endOverlay = document.getElementById("battle-end-overlay");
        if (endOverlay) {
            endOverlay.classList.toggle("hidden-for-pivot", hideEndOverlayOnFinish);
        }
    }

    function getMovableBoxes() {
        return [
            document.getElementById("battle-enemy-hud"),
            document.getElementById("battle-visual-slot"),
            document.getElementById("battle-info-card"),
            document.getElementById("battle-bottom-panel")
        ].filter(Boolean);
    }

    function finishProjectAndAdvance() {
        const p = activeProjects[currentIdx];
        const levelEl = document.getElementById("battle-level");
        const expLabel = document.getElementById("battle-exp-label");
        const movableBoxes = getMovableBoxes();

        phase = "sliding-out";
        if (p && levelEl) levelEl.textContent = p.nextLevel;
        if (expLabel) expLabel.textContent = "LEVEL UP!";
        if (typeof AudioEngine !== "undefined") AudioEngine.playSelect();
        movableBoxes.forEach(el => el.classList.add("slide-out"));

        const tNext = setTimeout(() => {
            runProject(currentIdx + 1);
        }, SLIDE_OUT_DURATION_MS);

        timers.push(tNext);
    }

    function scheduleDrainSegment(durationMs) {
        const hpFill = document.getElementById("battle-hp-fill");
        const expFill = document.getElementById("battle-mini-fill");
        if (!hpFill || !expFill) return;

        const seconds = (durationMs / 1000).toFixed(3);
        hpFill.style.transition = `width ${seconds}s linear, background-color 1s linear`;
        expFill.style.transition = `width ${seconds}s linear`;

        void hpFill.offsetWidth;

        drainStartTime = performance.now();
        remainingDrainMs = durationMs;
        hpFill.style.width = "0%";
        hpFill.style.backgroundColor = "#ef4444";
        expFill.style.width = "100%";

        const tFinish = setTimeout(() => {
            finishProjectAndAdvance();
        }, durationMs);

        timers.push(tFinish);
    }

    function startFullscreenPivotVideo(p) {
        clearTimers();
        cleanupVideoListener();
        phase = "video-fullscreen";

        const enemyHud = document.getElementById("battle-enemy-hud");
        const visualSlot = document.getElementById("battle-visual-slot");
        const infoCard = document.getElementById("battle-info-card");
        const bottomPanel = document.getElementById("battle-bottom-panel");
        const imgEl = document.getElementById("battle-project-img");
        const vidEl = document.getElementById("battle-project-video");

        [enemyHud, infoCard, bottomPanel].filter(Boolean).forEach(el => {
            el.classList.add("slide-out");
        });

        if (imgEl) imgEl.style.display = "none";

        if (visualSlot && vidEl) {
            visualSlot.classList.remove("slide-out");
            vidEl.style.display = "block";
            vidEl.loop = false;
            vidEl.muted = true;
            vidEl.playsInline = true;
            vidEl.preload = "auto";
            vidEl.src = p.video;
            vidEl.load();
            vidEl.currentTime = 0;

            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    visualSlot.classList.add("expanding-fullscreen");
                });
            });

            const finishToIntro = () => {
                cleanupVideoListener();
                resetVisualSlotFullscreen();
                const introOverlay = document.getElementById("pivot-intro-overlay");
                exit(introOverlay);
            };

            activeVideoEndedHandler = finishToIntro;
            vidEl.addEventListener("ended", finishToIntro, { once: true });
            vidEl.addEventListener("error", finishToIntro, { once: true });

            vidEl.play().catch(() => {
                // Keep visible even if autoplay is paused by browser policy
            });
        }
    }

    function runProject(idx) {
        clearTimers();
        isPaused = false;
        syncPauseButton();

        if (idx >= activeProjects.length) {
            phase = "idle";
            if (hideEndOverlayOnFinish || pSkipEnd()) {
                const introOverlay = document.getElementById("pivot-intro-overlay");
                exit(introOverlay);
            } else {
                document.getElementById("battle-end-overlay")?.classList.add("active");
                if (onBattleEnd) onBattleEnd();
            }
            return;
        }

        function pSkipEnd() {
            const prev = activeProjects[idx - 1];
            return Boolean(prev && prev.skipEndScreen);
        }

        currentIdx = idx;
        const p = activeProjects[idx];

        if (p.video && p.fullscreenVideo) {
            startFullscreenPivotVideo(p);
            return;
        }

        resetVisualSlotFullscreen();

        const hpFill = document.getElementById("battle-hp-fill");
        const expFill = document.getElementById("battle-mini-fill");
        const levelEl = document.getElementById("battle-level");
        const expLabel = document.getElementById("battle-exp-label");
        const imgEl = document.getElementById("battle-project-img");
        const vidEl = document.getElementById("battle-project-video");
        const movableBoxes = getMovableBoxes();

        phase = "sliding-in";
        remainingDrainMs = DRAIN_DURATION_MS;

        movableBoxes.forEach(el => el.classList.add("slide-out"));

        document.getElementById("battle-project-name").textContent = p.name;
        document.getElementById("battle-project-scale").textContent = p.scale;
        document.getElementById("battle-role").textContent = p.role;
        levelEl.textContent = p.level;
        document.getElementById("battle-period").textContent = p.period;
        expLabel.textContent = "EXP +";
        document.getElementById("battle-desc").textContent = p.desc;

        if (p.video) {
            if (imgEl) imgEl.style.display = "none";
            if (vidEl) {
                vidEl.style.display = "block";
                vidEl.loop = true;
                vidEl.src = p.video;
                vidEl.currentTime = 0;
                vidEl.play().catch(() => { });
            }
        } else {
            if (vidEl) {
                vidEl.pause();
                vidEl.style.display = "none";
            }
            if (imgEl) {
                imgEl.style.display = "block";
                imgEl.src = p.image;
                imgEl.alt = p.name;
            }
        }

        p.moves.forEach((m, i) => {
            const el = document.getElementById(`move-${i}`);
            if (el) el.textContent = m;
        });

        hpFill.style.transition = "none";
        expFill.style.transition = "none";
        hpFill.style.width = "100%";
        hpFill.style.backgroundColor = "#4ade80";
        expFill.style.width = "0%";

        void hpFill.offsetWidth;

        const tSlideIn = setTimeout(() => {
            movableBoxes.forEach(el => el.classList.remove("slide-out"));
        }, 50);

        const tStartDrain = setTimeout(() => {
            phase = "draining";
            scheduleDrainSegment(remainingDrainMs);
        }, 420);

        timers.push(tSlideIn, tStartDrain);
    }

    function pause() {
        if (!isActive() || isPaused || phase === "idle") return;
        isPaused = true;
        syncPauseButton();
        clearTimers();

        const vidEl = document.getElementById("battle-project-video");
        if (vidEl && vidEl.style.display !== "none") {
            vidEl.pause();
        }

        if (phase === "draining") {
            const hpFill = document.getElementById("battle-hp-fill");
            const expFill = document.getElementById("battle-mini-fill");
            const elapsed = performance.now() - drainStartTime;
            remainingDrainMs = Math.max(0, remainingDrainMs - elapsed);

            if (hpFill && expFill) {
                const computedHpWidth = getComputedStyle(hpFill).width;
                const computedExpWidth = getComputedStyle(expFill).width;
                const computedHpColor = getComputedStyle(hpFill).backgroundColor;

                hpFill.style.transition = "none";
                expFill.style.transition = "none";
                hpFill.style.width = computedHpWidth;
                hpFill.style.backgroundColor = computedHpColor;
                expFill.style.width = computedExpWidth;
            }
        }
    }

    function resume() {
        if (!isActive() || !isPaused || phase === "idle") return;
        isPaused = false;
        syncPauseButton();

        const vidEl = document.getElementById("battle-project-video");
        if (vidEl && vidEl.style.display !== "none") {
            vidEl.play().catch(() => { });
        }

        if (phase === "video-fullscreen") {
            return;
        }

        if (phase === "sliding-in") {
            const movableBoxes = getMovableBoxes();
            movableBoxes.forEach(el => el.classList.remove("slide-out"));
            phase = "draining";
            scheduleDrainSegment(remainingDrainMs);
        } else if (phase === "draining") {
            if (remainingDrainMs <= 20) {
                finishProjectAndAdvance();
            } else {
                scheduleDrainSegment(remainingDrainMs);
            }
        } else if (phase === "sliding-out") {
            const tNext = setTimeout(() => {
                runProject(currentIdx + 1);
            }, SLIDE_OUT_DURATION_MS);
            timers.push(tNext);
        }
    }

    function togglePause() {
        if (isPaused) {
            if (typeof AudioEngine !== "undefined") AudioEngine.playSelect();
            resume();
        } else {
            if (typeof AudioEngine !== "undefined") AudioEngine.playBack();
            pause();
        }
    }

    function start(startIndex = 0) {
        clearTimers();
        isPaused = false;
        syncPauseButton();
        document.getElementById("battle-end-overlay")?.classList.remove("active");
        runProject(startIndex);
    }

    function triggerWithFlash(lcdEl, hideEl, startIndex = 0) {
        if (!lcdEl) return;
        if (typeof AudioEngine !== "undefined") AudioEngine.playEnter();

        clearTimers();
        isPaused = false;
        syncPauseButton();
        lcdEl.classList.remove("battle-flash-active");
        void lcdEl.offsetWidth;
        lcdEl.classList.add("battle-flash-active");

        const t1 = setTimeout(() => {
            lcdEl.classList.remove("battle-flash-active");
            if (hideEl) hideEl.style.display = "none";
            document.getElementById("battle-stage")?.classList.add("active");
            if (onBattleStart) onBattleStart();
            start(startIndex);
        }, 600);

        timers.push(t1);
    }

    function replay() {
        if (typeof AudioEngine !== "undefined") AudioEngine.playEnter();
        start(0);
    }

    function exit(showEl) {
        clearTimers();
        resetVisualSlotFullscreen();
        isPaused = false;
        phase = "idle";
        syncPauseButton();
        document.getElementById("battle-stage")?.classList.remove("active");
        document.getElementById("battle-end-overlay")?.classList.remove("active");
        if (showEl) showEl.style.display = "flex";
        if (onBattleExit) onBattleExit();
    }

    function isActive() {
        return Boolean(document.getElementById("battle-stage")?.classList.contains("active"));
    }

    return { mount, triggerWithFlash, start, pause, resume, togglePause, replay, exit, isActive };
})();