// gb-pokemon-audio.js - Normal Pokemon Game BGM, Battle BGM & Hover Blip SFX

(function () {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    let ctx = null;
    let muted = false;

    // Mode: "normal" (landing page) | "battle" (battle scene)
    let currentMode = "normal";
    let bgmTimer = null;
    let step = 0;

    // Note frequencies (Hz)
    const F = {
        REST: 0,
        G2: 98.00, A2: 110.00, Bb2: 116.54, B2: 123.47,
        C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
        C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
        C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00
    };

    // Classic upbeat Pokémon adventure / overworld loop (Landing Page)
    const NORMAL_LEAD = [
        F.C5, F.E5, F.G5, F.A5, F.G5, F.E5, F.D5, F.E5,
        F.C5, F.A4, F.C5, F.D5, F.E5, F.D5, F.C5, F.REST,
        F.F4, F.A4, F.C5, F.F5, F.E5, F.D5, F.C5, F.A4,
        F.G4, F.B4, F.D5, F.G5, F.F5, F.D5, F.B4, F.G4
    ];

    const NORMAL_BASS = [
        F.C3, F.G3, F.C3, F.G3, F.A2, F.E3, F.A2, F.E3,
        F.C3, F.G3, F.C3, F.G3, F.G2, F.D3, F.G2, F.D3,
        F.F2, F.C3, F.F2, F.C3, F.F2, F.C3, F.F2, F.C3,
        F.G2, F.D3, F.G2, F.D3, F.G2, F.D3, F.G2, F.REST
    ];

    // Fast, punchy retro Pokémon Battle BGM loop (Battle Scene)
    const BATTLE_LEAD = [
        F.E4, F.E4, F.G4, F.E4, F.Ab4, F.G4, F.E4, F.B4,
        F.A4, F.A4, F.C5, F.A4, F.E5, F.D5, F.C5, F.B4,
        F.E4, F.E4, F.G4, F.E4, F.A4, F.B4, F.C5, F.D5,
        F.E5, F.D5, F.C5, F.B4, F.A4, F.G4, F.F4, F.D4
    ];

    const BATTLE_BASS = [
        F.E3, F.E3, F.E3, F.E3, F.E3, F.E3, F.E3, F.E3,
        F.A2, F.A2, F.A2, F.A2, F.A2, F.A2, F.A2, F.A2,
        F.C3, F.C3, F.C3, F.C3, F.D3, F.D3, F.D3, F.D3,
        F.E3, F.E3, F.B2, F.B2, F.A2, F.A2, F.G2, F.G2
    ];

    function ensureAudio() {
        if (!ctx && AudioCtx) {
            ctx = new AudioCtx();
        }
        if (ctx && ctx.state === "suspended") {
            ctx.resume().catch(() => { });
        }
        return ctx;
    }

    function tone(freq, dur, wave, vol, when) {
        const audio = ensureAudio();
        if (!audio || muted || !freq) return;

        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, when);

        gain.gain.setValueAtTime(0.0001, when);
        gain.gain.linearRampToValueAtTime(vol, when + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.02, dur * 0.92));

        osc.connect(gain);
        gain.connect(audio.destination);
        osc.start(when);
        osc.stop(when + dur);
    }

    // Hover "blip" when moving across cards, LINKEDIN, GITHUB, RESUME, DATA BOY, TTAN
    function playHoverBlip() {
        const audio = ensureAudio();
        if (!audio || muted) return;
        const now = audio.currentTime;
        tone(880, 0.045, "square", 0.022, now);
        tone(1174.66, 0.05, "square", 0.018, now + 0.035);
    }

    // Confirm chime when clicking LINKEDIN / GITHUB / RESUME / DATA BOY / TTAN
    function playSelectChime() {
        const audio = ensureAudio();
        if (!audio || muted) return;
        const now = audio.currentTime;
        tone(523.25, 0.06, "square", 0.035, now);
        tone(783.99, 0.09, "square", 0.035, now + 0.055);
    }

    // Battle start fanfare when clicking any of the 4 cards
    function playBattleStartSfx() {
        const audio = ensureAudio();
        if (!audio || muted) return;
        const now = audio.currentTime;
        const notes = [261.63, 329.63, 392.0, 523.25, 392.0, 523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
            const t = now + idx * 0.045;
            tone(freq, 0.06, "square", 0.05, t);
            tone(freq * 0.5, 0.06, "triangle", 0.05, t);
        });
    }

    function stopLoop() {
        if (bgmTimer) {
            clearTimeout(bgmTimer);
            bgmTimer = null;
        }
    }

    function scheduleStep() {
        if (muted) return;
        const audio = ensureAudio();
        if (!audio) return;

        const isBattle = currentMode === "battle";
        const leadArr = isBattle ? BATTLE_LEAD : NORMAL_LEAD;
        const bassArr = isBattle ? BATTLE_BASS : NORMAL_BASS;
        const stepSec = isBattle ? 0.145 : 0.2;
        const now = audio.currentTime;

        tone(leadArr[step % leadArr.length], stepSec, "square", isBattle ? 0.032 : 0.026, now);
        tone(bassArr[step % bassArr.length], stepSec, "triangle", isBattle ? 0.05 : 0.042, now);

        step++;
        bgmTimer = setTimeout(scheduleStep, stepSec * 1000);
    }

    function setMode(mode) {
        currentMode = mode === "battle" ? "battle" : "normal";
        step = 0;
        stopLoop();
        if (!muted) {
            scheduleStep();
        }
    }

    function toggleMute() {
        muted = !muted;
        const btn = document.getElementById("gb-mute-btn");
        if (btn) {
            btn.textContent = muted ? "SOUND: OFF" : "SOUND: ON";
        }
        if (muted) {
            stopLoop();
        } else {
            ensureAudio();
            scheduleStep();
        }
    }

    // Unlock normal Pokémon BGM on first user interaction
    function unlockOnGesture() {
        ensureAudio();
        if (!muted && !bgmTimer) {
            scheduleStep();
        }
        document.removeEventListener("pointerdown", unlockOnGesture);
        document.removeEventListener("keydown", unlockOnGesture);
    }

    document.addEventListener("pointerdown", unlockOnGesture);
    document.addEventListener("keydown", unlockOnGesture);

    // Wire hover blip & click sounds across cards, links, DATA BOY, and TTAN
    document.addEventListener("DOMContentLoaded", () => {
        const interactiveSelectors = [
            ".gb-poke-card",
            ".landing-card",
            ".menu-card",
            ".mode-card",
            "[data-battle-card]",
            ".gb-cart-btn",
            ".gb-ttan-badge",
            ".gb-databoy-logo",
            "a[href*='linkedin.com']",
            "a[href*='github.com']",
            "a[href*='resume']"
        ];

        const targets = document.querySelectorAll(interactiveSelectors.join(","));
        targets.forEach((el) => {
            el.addEventListener("pointerenter", () => {
                playHoverBlip();
            });

            const isBattleCard =
                el.matches(".gb-poke-card, .landing-card, .menu-card, .mode-card, [data-battle-card]");

            if (isBattleCard) {
                el.addEventListener("click", (e) => {
                    const href = el.getAttribute("href") || el.getAttribute("data-href");
                    const flash = document.getElementById("gb-battle-flash");

                    playBattleStartSfx();
                    setMode("battle");

                    if (flash) {
                        flash.classList.add("flash-on");
                        setTimeout(() => flash.classList.remove("flash-on"), 180);
                    }

                    // If there is an in-page battle scene container, reveal it & play battle BGM
                    const battleScene = document.getElementById("battle-scene");
                    const landingView = document.getElementById("landing-view");
                    if (battleScene) {
                        if (href && !href.startsWith("#")) {
                            e.preventDefault();
                            setTimeout(() => {
                                if (landingView) landingView.style.display = "none";
                                battleScene.style.display = "block";
                            }, 350);
                        }
                    } else if (href && !href.startsWith("#")) {
                        e.preventDefault();
                        setTimeout(() => {
                            window.location.href = href;
                        }, 450);
                    }
                });
            } else {
                el.addEventListener("click", () => {
                    playSelectChime();
                });
            }
        });
    });

    // Expose helpers if your battle scene switches dynamically
    window.GBPokemonAudio = {
        setNormalBgm: () => setMode("normal"),
        setBattleBgm: () => setMode("battle"),
        playBattleStart: playBattleStartSfx,
        playBlip: playHoverBlip,
        toggleMute
    };
})();