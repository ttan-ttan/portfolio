// Web Audio API 8-Bit Retro Sound Engine + MP3 BGM Player
const AudioEngine = {
    ctx: null,
    muted: false,
    bgmMode: null, // 'landing' | 'normal' | 'battle' | string
    bgmTimer: null,
    bgmStep: 0,
    bgmAudio: null,
    currentTrack: null,

    NOTES: {
        REST: 0,
        C2: 65.41, Cs2: 69.30, D2: 73.42, Ds2: 77.78, E2: 82.41, F2: 87.31, Fs2: 92.50,
        G2: 98.00, Gs2: 103.83, A2: 110.00, As2: 116.54, Bb2: 116.54, B2: 123.47,
        C3: 130.81, Cs3: 138.59, D3: 146.83, Ds3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.00,
        G3: 196.00, Gs3: 207.65, A3: 220.00, As3: 233.08, Bb3: 233.08, B3: 246.94,
        C4: 261.63, Cs4: 277.18, D4: 293.66, Ds4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99,
        G4: 392.00, Gs4: 415.30, Ab4: 415.30, A4: 440.00, As4: 466.16, Bb4: 466.16, B4: 493.88,
        C5: 523.25, Cs5: 554.37, D5: 587.33, Ds5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99,
        G5: 783.99, Gs5: 830.61, Ab5: 830.61, A5: 880.00, As5: 932.33, B5: 987.77, C6: 1046.50
    },

    TRACKS: {
        landing: 'landing.mp3',
        normal: 'main.mp3',
        battle: 'battle.mp3',
        pivot: 'pivot.mp3',
        structural: 'structural.mp3',
        project: 'project.mp3',
        readiness: 'readiness.mp3'
    },

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => { });
        }
        return this.ctx;
    },

    _ensureAudioElement() {
        if (!this.bgmAudio) {
            this.bgmAudio = new Audio();
            this.bgmAudio.loop = true;
            this.bgmAudio.preload = 'auto';
            this.bgmAudio.volume = 0.4;
        }
        return this.bgmAudio;
    },

    playTrack(src, mode = 'custom') {
        this.init();
        this.stopSynthBgm();
        this.bgmMode = mode;

        const audio = this._ensureAudioElement();
        if (!src) return;

        if (this.currentTrack !== src) {
            this.currentTrack = src;
            audio.src = src;
            audio.currentTime = 0;
        }

        if (!this.muted) {
            audio.play().catch(() => { });
        }
    },

    playToneAt(freq, duration = 0.08, type = 'square', volume = 0.06, startTime = null) {
        if (this.muted || !freq) return;
        const ctx = this.init();
        if (!ctx) return;

        const t0 = startTime !== null ? startTime : ctx.currentTime;
        const safeDur = Math.max(0.02, duration);
        const safeVol = Math.max(0.0005, volume);

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);

        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(safeVol, t0 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + safeDur * 0.92);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + safeDur);
    },

    playBlip(freq = 440, type = 'square', duration = 0.05) {
        if (this.muted) return;
        this.playToneAt(freq, duration, type, 0.08, null);
    },

    playSelect() {
        this.playBlip(587.33, 'square', 0.06);
    },

    playEnter() {
        this.playBlip(523.25, 'square', 0.05);
        setTimeout(() => this.playBlip(659.25, 'square', 0.08), 55);
    },

    playBack() {
        this.playBlip(293.66, 'triangle', 0.08);
    },

    playBump() {
        this.playBlip(150, 'sawtooth', 0.07);
    },

    playBattleStart() {
        if (this.muted) return;
        const ctx = this.init();
        if (!ctx) return;
        const now = ctx.currentTime + 0.01;
        const seq = [
            196.00, 261.63, 329.63, 392.00, 523.25, 392.00, 523.25, 659.25,
            783.99, 659.25, 783.99, 1046.50
        ];
        seq.forEach((f, idx) => {
            this.playToneAt(f, 0.05, 'square', 0.075, now + idx * 0.038);
            this.playToneAt(f * 0.5, 0.05, 'triangle', 0.065, now + idx * 0.038);
        });
    },

    stopSynthBgm() {
        if (this.bgmTimer) {
            clearTimeout(this.bgmTimer);
            this.bgmTimer = null;
        }
    },

    stopBgm() {
        this.stopSynthBgm();
        if (this.bgmAudio) {
            this.bgmAudio.pause();
        }
    },

    playLandingBgm() {
        this.playTrack(this.TRACKS.landing, 'landing');
    },

    playNormalBgm() {
        this.playTrack(this.TRACKS.normal, 'normal');
    },

    playBattleBgm() {
        this.playTrack(this.TRACKS.battle, 'battle');
    },

    switchToBattle(withSting = true) {
        this.init();
        if (withSting) {
            this.playBattleStart();
            setTimeout(() => this.playBattleBgm(), 180);
        } else {
            this.playBattleBgm();
        }
    },

    switchToNormal() {
        this.playNormalBgm();
    },

    toggleMute() {
        this.muted = !this.muted;
        if (this.muted) {
            this.stopBgm();
        } else if (this.bgmAudio && this.currentTrack) {
            this.init();
            this.bgmAudio.play().catch(() => { });
        }
        return this.muted;
    },

    bindAutoUnlock(defaultTrack = null, defaultMode = 'normal') {
        const unlock = () => {
            this.init();
            if (!this.muted) {
                if (this.bgmAudio && this.currentTrack) {
                    this.bgmAudio.play().catch(() => { });
                } else if (defaultTrack) {
                    this.playTrack(defaultTrack, defaultMode);
                }
            }
            document.removeEventListener('pointerdown', unlock);
            document.removeEventListener('keydown', unlock);
        };
        document.addEventListener('pointerdown', unlock);
        document.addEventListener('keydown', unlock);
    },

    bindUiSounds(selector = 'a, button, .option-card, .gb-poke-card') {
        document.addEventListener('DOMContentLoaded', () => {
            document.querySelectorAll(selector).forEach((el) => {
                if (el.dataset.gbSoundBound) return;
                el.dataset.gbSoundBound = '1';
                el.addEventListener('mouseenter', () => {
                    this.playSelect();
                });
            });
        });
    }
};

AudioEngine.bindAutoUnlock(AudioEngine.TRACKS.normal, 'normal');
AudioEngine.bindUiSounds();