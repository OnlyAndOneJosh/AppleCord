/*
 * AppleCord sound pack - soft Mac-style tones made on the fly with the Web Audio API
 * (no Apple sound files are used). Also has ringtones for calls.
 */

import { settings } from "./settings";

let ctx: AudioContext | null = null;

// [frequency, start delay (s), length (s), volume, wave]
type Note = [number, number, number, number?, OscillatorType?];

function volume() {
    return Math.max(0, Math.min(1, (settings.store.soundVolume ?? 70) / 100));
}

function play(notes: Note[]) {
    try {
        ctx ??= new AudioContext();
        if (ctx.state === "suspended") ctx.resume();
        const t = ctx.currentTime;
        const master = volume();
        for (const [f, d, len, vol = 0.16, type = "sine"] of notes) {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = type;
            o.frequency.setValueAtTime(f, t + d);
            g.gain.setValueAtTime(0, t + d);
            g.gain.linearRampToValueAtTime(vol * master * 1.4, t + d + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, t + d + len);
            o.connect(g).connect(ctx.destination);
            o.start(t + d);
            o.stop(t + d + len + 0.05);
        }
    } catch { }
}

/* ----------------------------- notification sounds ----------------------------- */

export const NOTIFICATION_PRESETS: Record<string, { label: string; notes: Note[]; }> = {
    pop: { label: "Pop", notes: [[1046.5, 0, 0.35], [1568, 0.07, 0.35]] },
    glass: { label: "Glass", notes: [[2093, 0, 0.6, 0.08], [3136, 0, 0.5, 0.04], [2637, 0.04, 0.55, 0.05]] },
    chime: { label: "Chime", notes: [[784, 0, 0.5, 0.1], [1046.5, 0.1, 0.5, 0.1], [1318.5, 0.2, 0.7, 0.1]] },
    bubble: { label: "Bubble", notes: [[600, 0, 0.09, 0.14], [900, 0.05, 0.09, 0.12], [1350, 0.1, 0.14, 0.1]] },
    ding: { label: "Ding", notes: [[1760, 0, 0.9, 0.09, "triangle"], [3520, 0, 0.4, 0.02]] },
    tritone: { label: "Tri-Tone", notes: [[1174.7, 0, 0.18, 0.12], [1480, 0.16, 0.18, 0.12], [1760, 0.32, 0.4, 0.12]] }
};

/* ---------------------------------- ringtones ---------------------------------- */

// one "bar" of each ringtone; it repeats every `every` seconds while the call rings
export const RINGTONES: Record<string, { label: string; every: number; notes: Note[]; }> = {
    ripple: {
        label: "Ripple", every: 2.2,
        notes: [[1318.5, 0, 0.25, 0.12], [1568, 0.15, 0.25, 0.12], [1975.5, 0.3, 0.25, 0.12], [1568, 0.45, 0.25, 0.12], [1318.5, 0.6, 0.4, 0.12]]
    },
    marimba: {
        label: "Marimba", every: 1.9,
        notes: [[659.3, 0, 0.3, 0.16, "triangle"], [784, 0.14, 0.3, 0.16, "triangle"], [987.8, 0.28, 0.3, 0.16, "triangle"],
        [784, 0.56, 0.3, 0.16, "triangle"], [987.8, 0.7, 0.45, 0.16, "triangle"]]
    },
    chimes: {
        label: "Chimes", every: 2.6,
        notes: [[1046.5, 0, 0.9, 0.1], [1318.5, 0.25, 0.9, 0.1], [1568, 0.5, 0.9, 0.1], [2093, 0.75, 1.2, 0.08]]
    },
    radar: {
        label: "Radar", every: 1.4,
        notes: [[1760, 0, 0.08, 0.1], [1760, 0.12, 0.08, 0.1], [1760, 0.24, 0.08, 0.1], [1760, 0.36, 0.08, 0.1]]
    }
};

export const OUTGOING: Record<string, { label: string; every: number; notes: Note[]; }> = {
    soft: { label: "Soft", every: 3, notes: [[440, 0, 0.9, 0.06], [554.4, 0, 0.9, 0.05]] },
    pulse: { label: "Pulse", every: 2, notes: [[523.3, 0, 0.25, 0.08], [523.3, 0.35, 0.25, 0.08]] }
};

let loopTimer: any = null;

export function startLoop(pattern: { every: number; notes: Note[]; }) {
    stopLoop();
    play(pattern.notes);
    loopTimer = setInterval(() => play(pattern.notes), pattern.every * 1000);
}

export function stopLoop() {
    clearInterval(loopTimer);
    loopTimer = null;
}

/** preview helpers for the Sounds tab */
export function previewNotification(id: string) { play((NOTIFICATION_PRESETS[id] ?? NOTIFICATION_PRESETS.pop).notes); }
export function previewRingtone(id: string, outgoing = false) {
    const p = (outgoing ? OUTGOING : RINGTONES)[id];
    if (!p) return;
    startLoop(p);
    setTimeout(stopLoop, p.every * 1000 * 1.5);
}

/* ------------------------------- small UI sounds ------------------------------- */

const tones = {
    sent: [[1174.7, 0, 0.12, 0.07], [1567.98, 0.045, 0.16, 0.06]] as Note[],
    join: [[659.3, 0, 0.25], [987.8, 0.09, 0.4]] as Note[],
    leave: [[987.8, 0, 0.25], [659.3, 0.09, 0.4]] as Note[],
    mute: [[392, 0, 0.12, 0.12, "triangle"]] as Note[],
    unmute: [[784, 0, 0.12, 0.12, "triangle"]] as Note[],
    deafen: [[523.3, 0, 0.12, 0.12, "triangle"], [392, 0.08, 0.14, 0.12, "triangle"]] as Note[],
    undeafen: [[392, 0, 0.12, 0.12, "triangle"], [523.3, 0.08, 0.14, 0.12, "triangle"]] as Note[],
    focusOn: [[784, 0, 0.5, 0.1], [659.3, 0.12, 0.5, 0.1], [523.3, 0.24, 0.7, 0.1]] as Note[],
    focusOff: [[523.3, 0, 0.5, 0.1], [659.3, 0.12, 0.5, 0.1], [784, 0.24, 0.7, 0.1]] as Note[],
    tapback: [[1318.5, 0, 0.15, 0.1]] as Note[],
    open: [[880, 0, 0.08, 0.05]] as Note[]
};

export type SoundName = keyof typeof tones;

// which sounds can be turned on/off one by one in the Sounds tab
const toggleKey: Partial<Record<SoundName, keyof typeof settings.store>> = {
    sent: "soundSent",
    join: "soundVoice", leave: "soundVoice",
    mute: "soundMute", unmute: "soundMute", deafen: "soundMute", undeafen: "soundMute",
    tapback: "soundUi", open: "soundUi"
};

export function soundEnabled(name: SoundName) {
    const k = toggleKey[name];
    return !k || settings.store[k] !== false;
}

/** plays a sound unless sounds are off or Focus is on (Focus sounds always play) */
export function playSound(name: SoundName, force = false) {
    if (!force && name !== "focusOn" && name !== "focusOff") {
        if (!settings.store.appleSounds || settings.store.focus || !soundEnabled(name)) return;
    }
    play(tones[name]);
}

/** the notification sound: custom file if set, otherwise the chosen preset */
export function playNotification(force = false) {
    if (!force && (settings.store.focus || !settings.store.appleSounds)) return;
    const url = settings.store.customSoundUrl?.trim();
    if (url) {
        const a = new Audio(url);
        a.volume = volume();
        a.play().catch(() => { });
        return;
    }
    previewNotification(settings.store.notificationSound ?? "pop");
}

/** banner sound - only used when Discord's own message sound is not being replaced */
export function playBannerSound() {
    if (!settings.store.bannerSound || settings.store.replaceDiscordSounds) return;
    playNotification();
}
