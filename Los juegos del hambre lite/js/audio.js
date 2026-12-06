/**
 * Loads and plays sound effects and background music.
 * Browsers block audio until the player interacts with the page, so music
 * that is requested too early starts on the first key press or click.
 */
export class AudioManager {
    static SFX_FOLDER = "assets/audio/sfx/";
    static MUSIC_FOLDER = "assets/audio/music/";
    static MUSIC_VOLUME = 0.3;

    // name -> [file, volume]
    static SOUNDS = {
        shot_pistol:     ["shot_pistol.wav", 0.5],
        shot_machinegun: ["shot_machinegun.wav", 0.4],
        shot_shotgun:    ["shot_shotgun.wav", 0.7],
        punch:           ["punch.wav", 0.8],
        hurt:            ["hurt.wav", 0.6],
        death:           ["death.wav", 0.7],
        jump:            ["jump.wav", 0.35],
        chest_open:      ["chest_open.wav", 0.7],
        medkit:          ["medkit.wav", 0.7],
        empty:           ["empty.wav", 0.5],
        fight_start:     ["fight_start.wav", 0.8],
        round_win:       ["round_win.wav", 0.7],
        match_win:       ["match_win.wav", 0.8],
        menu_move:       ["menu_move.wav", 0.5],
        menu_select:     ["menu_select.wav", 0.6]
    };

    static MUSIC = {
        menu: "menu.mp3",
        combat: "combat.mp3"
    };

    constructor() {
        this.sounds = {};
        this.tracks = {};
        this.wantedTrack = null;
        this.currentTrack = null;
        this.isUnlocked = false;
        this.isMuted = false;

        for (const [name, [file, volume]] of Object.entries(AudioManager.SOUNDS)) {
            const audio = new Audio(AudioManager.SFX_FOLDER + file);
            audio.volume = volume;
            audio.preload = "auto";
            this.sounds[name] = audio;
        }

        for (const [name, file] of Object.entries(AudioManager.MUSIC)) {
            const audio = new Audio(AudioManager.MUSIC_FOLDER + file);
            audio.loop = true;
            audio.volume = AudioManager.MUSIC_VOLUME;
            audio.preload = "auto";
            this.tracks[name] = audio;
        }

        const unlock = () => this.unlock();
        window.addEventListener("keydown", unlock, { once: true });
        window.addEventListener("pointerdown", unlock, { once: true });
    }

    /** Called on the first user interaction: starts the music that was waiting. */
    unlock() {
        this.isUnlocked = true;
        this.startWantedTrack();
    }

    /** Plays a sound effect. A copy is used so the same sound can overlap itself. */
    play(name) {
        const base = this.sounds[name];
        if (!base || this.isMuted) return;

        const copy = base.cloneNode();
        copy.volume = base.volume;
        copy.play().catch(() => {}); // Ignored when the browser still blocks audio
    }

    /** Switches the background music. Passing null stops it. */
    playMusic(name) {
        this.wantedTrack = name;
        if (name === this.currentTrack) return;

        this.stopCurrentTrack();
        this.startWantedTrack();
    }

    startWantedTrack() {
        if (!this.isUnlocked || !this.wantedTrack || this.currentTrack === this.wantedTrack) return;

        const track = this.tracks[this.wantedTrack];
        track.currentTime = 0;
        track.muted = this.isMuted;
        track.play().catch(() => {});
        this.currentTrack = this.wantedTrack;
    }

    stopCurrentTrack() {
        if (!this.currentTrack) return;

        this.tracks[this.currentTrack].pause();
        this.currentTrack = null;
    }

    toggleMute() {
        this.isMuted = !this.isMuted;
        Object.values(this.tracks).forEach((track) => { track.muted = this.isMuted; });
    }
}
