/*
 * Replaces Discord's own sounds (message, ringtone, join/leave, mute...) with AppleCord's.
 *
 * Discord plays its sounds with <audio> elements whose files come from a webpack
 * "context" module ("./message1.mp3", "./call_ringing.mp3", ...). We read that module
 * once to know which file is which, then catch play() on those elements: the Discord
 * sound is muted and the AppleCord one is played instead.
 */

import { cache } from "@webpack";

import { settings } from "./settings";
import { OUTGOING, playNotification, playSound, RINGTONES, SoundName, startLoop, stopLoop } from "./sounds";

const urlToName = new Map<string, string>();
let mapped = false;
let originalPlay: typeof HTMLMediaElement.prototype.play | null = null;
let ringingEl: HTMLMediaElement | null = null;

function norm(url: string) {
    try { return new URL(url, location.href).pathname; } catch { return url; }
}

function buildMap() {
    if (mapped) return;
    try {
        for (const mod of Object.values(cache) as any[]) {
            const ctx = mod?.exports;
            if (typeof ctx !== "function" || typeof ctx.keys !== "function") continue;
            let keys: string[];
            try { keys = ctx.keys(); } catch { continue; }
            if (!Array.isArray(keys) || !keys.some(k => /call_ringing|message1/.test(k))) continue;
            for (const k of keys) {
                if (!k.endsWith(".mp3")) continue;
                try {
                    const v = ctx(k);
                    const url = typeof v === "string" ? v : v?.default;
                    if (typeof url === "string") urlToName.set(norm(url), k.replace(/^\.\//, "").replace(/\.mp3$/, ""));
                } catch { }
            }
            if (urlToName.size) { mapped = true; return; }
        }
    } catch { }
}

const SIMPLE: Record<string, SoundName> = {
    user_join: "join", user_leave: "leave", user_moved: "join", disconnect: "leave",
    mute: "mute", unmute: "unmute", deafen: "deafen", undeafen: "undeafen"
};

/** returns true if AppleCord handled the sound (so Discord's should stay silent) */
function handle(name: string, el: HTMLMediaElement) {
    const s = settings.store;
    if (/^message\d*$/.test(name)) {
        if (s.focus) return true;
        playNotification();
        return true;
    }
    if (name.startsWith("call_ringing")) {
        if (s.ringtone === "discord") return false;
        if (s.focus) return true;
        startLoop(RINGTONES[s.ringtone ?? "marimba"] ?? RINGTONES.marimba);
        watchStop(el);
        return true;
    }
    if (name === "call_calling") {
        if (s.outgoingTone === "discord") return false;
        startLoop(OUTGOING[s.outgoingTone ?? "soft"] ?? OUTGOING.soft);
        watchStop(el);
        return true;
    }
    const simple = SIMPLE[name];
    if (simple) {
        playSound(simple);
        return true;
    }
    return false;
}

// Discord stops its looping ringtone by pausing the element - stop ours too
function watchStop(el: HTMLMediaElement) {
    ringingEl = el;
    const stop = () => {
        if (ringingEl === el) { stopLoop(); ringingEl = null; }
        el.removeEventListener("pause", stop);
        el.removeEventListener("ended", stop);
        el.removeEventListener("emptied", stop);
    };
    el.addEventListener("pause", stop);
    el.addEventListener("ended", stop);
    el.addEventListener("emptied", stop);
}

export function startDiscordSounds() {
    if (originalPlay) return () => { };
    const orig = originalPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
        try {
            if (settings.store.replaceDiscordSounds && settings.store.appleSounds && this.src) {
                buildMap();
                const name = urlToName.get(norm(this.src));
                if (name) this.muted = handle(name, this);
            }
        } catch { }
        return orig.apply(this);
    };
    return () => {
        if (originalPlay) HTMLMediaElement.prototype.play = originalPlay;
        originalPlay = null;
        stopLoop();
    };
}
