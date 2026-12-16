/*
 * AppleUI sound pack - soft Mac-style tones made on the fly with the Web Audio API
 * (no Apple sound files are used).
 */

import { settings } from "./settings";

let ctx: AudioContext | null = null;

// [frequency, start delay (s), length (s), volume, wave]
type Note = [number, number, number, number?, OscillatorType?];

function play(notes: Note[]) {
    try {
        ctx ??= new AudioContext();
        const t = ctx.currentTime;
        for (const [f, d, len, vol = 0.16, type = "sine"] of notes) {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = type;
            o.frequency.setValueAtTime(f, t + d);
            g.gain.setValueAtTime(0, t + d);
            g.gain.linearRampToValueAtTime(vol, t + d + 0.01);
            g.gain.exponentialRampToValueAtTime(0.001, t + d + len);
            o.connect(g).connect(ctx.destination);
            o.start(t + d);
            o.stop(t + d + len + 0.05);
        }
    } catch { }
}

const tones = {
    message: [[1046.5, 0, 0.35], [1568, 0.07, 0.35]] as Note[],
    sent: [[1174.7, 0, 0.12, 0.07], [1567.98, 0.045, 0.16, 0.06]] as Note[],
    join: [[659.3, 0, 0.25], [987.8, 0.09, 0.4]] as Note[],
    leave: [[987.8, 0, 0.25], [659.3, 0.09, 0.4]] as Note[],
    mute: [[392, 0, 0.12, 0.12, "triangle"]] as Note[],
    unmute: [[784, 0, 0.12, 0.12, "triangle"]] as Note[],
    focusOn: [[784, 0, 0.5, 0.1], [659.3, 0.12, 0.5, 0.1], [523.3, 0.24, 0.7, 0.1]] as Note[],
    focusOff: [[523.3, 0, 0.5, 0.1], [659.3, 0.12, 0.5, 0.1], [784, 0.24, 0.7, 0.1]] as Note[],
    tapback: [[1318.5, 0, 0.15, 0.1]] as Note[],
    open: [[880, 0, 0.08, 0.05]] as Note[]
};

export type SoundName = keyof typeof tones;

/** plays a sound unless sounds are off or Focus is on (Focus sounds always play) */
export function playSound(name: SoundName) {
    if (name !== "focusOn" && name !== "focusOff") {
        if (!settings.store.appleSounds || settings.store.focus) return;
    }
    play(tones[name]);
}

/** banner sound: custom file if set, otherwise the Mac-style pop */
export function playBannerSound() {
    if (settings.store.focus || !settings.store.bannerSound) return;
    const url = settings.store.customSoundUrl?.trim();
    if (url) {
        const a = new Audio(url);
        a.volume = 0.6;
        a.play().catch(() => { });
        return;
    }
    play(tones.message);
}
