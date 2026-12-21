/*
 * Control Center - glass panel with Focus, microphone, headphones,
 * output volume and your status.
 */

import { getUserSettingLazy } from "@api/UserSettings";
import { findByPropsLazy } from "@webpack";
import { MediaEngineStore } from "@webpack/common";

import { settings } from "./settings";
import { playSound } from "./sounds";
import { addStyle, closePopovers, el, GLASS, onOutside, shared } from "./util";

const AudioActions = findByPropsLazy("toggleSelfMute", "toggleSelfDeaf");
const StatusSetting = getUserSettingLazy<string>("status", "status");

let panel: HTMLDivElement | null = null;
let stopOutside: (() => void) | null = null;
let focusListeners: (() => void)[] = [];

const CSS = `
#apple-cc {
    position: fixed; top: 38px; right: 8px; width: 320px; z-index: 100003;
    border-radius: 22px; padding: 12px; ${GLASS}
    background: hsl(240 3% 10% / .74) !important; backdrop-filter: blur(40px) saturate(1.6) !important;
    display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
    animation: ccIn .28s cubic-bezier(.2,.9,.3,1.2); transform-origin: top right;
}
#apple-cc.out { animation: ccOut .18s ease-in forwards; }
@keyframes ccIn { from { opacity: 0; transform: scale(.9); } to { opacity: 1; transform: none; } }
@keyframes ccOut { to { opacity: 0; transform: scale(.92); } }
#apple-cc .cc-tile { background: hsl(0 0% 100% / .08); border-radius: 18px; padding: 12px; }
#apple-cc .cc-wide { grid-column: span 2; }
#apple-cc .cc-toggle { display: flex; align-items: center; gap: 10px; cursor: pointer; user-select: none; transition: transform .1s; }
#apple-cc .cc-toggle:active { transform: scale(.96); }
#apple-cc .cc-icon { width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
    font-size: 16px; background: hsl(0 0% 100% / .15); flex-shrink: 0; transition: background .2s; }
#apple-cc .cc-toggle.on .cc-icon { background: #0a84ff; }
#apple-cc .cc-toggle.on.red .cc-icon { background: #ff453a; }
#apple-cc .cc-toggle.on.purple .cc-icon { background: #5e5ce6; }
#apple-cc .cc-label { font-size: 13px; font-weight: 600; line-height: 1.2; }
#apple-cc .cc-sub { font-size: 11px; opacity: .6; }
#apple-cc .cc-title { font-size: 12px; font-weight: 600; opacity: .7; margin-bottom: 8px; }
#apple-cc input[type=range] { width: 100%; accent-color: #fff; }
#apple-cc .cc-status { display: flex; justify-content: space-between; }
#apple-cc .cc-st { display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 10px; opacity: .75; cursor: pointer; padding: 4px; border-radius: 10px; }
#apple-cc .cc-st:hover { background: hsl(0 0% 100% / .08); }
#apple-cc .cc-st.on { opacity: 1; background: hsl(0 0% 100% / .14); }
#apple-cc .cc-dot { width: 16px; height: 16px; border-radius: 50%; }
`;

/** Focus mode on/off, used by the Control Center and the menu bar */
export function toggleFocus() {
    settings.store.focus = !settings.store.focus;
    document.body.classList.toggle("apple-focus", settings.store.focus);
    playSound(settings.store.focus ? "focusOn" : "focusOff");
    focusListeners.forEach(fn => fn());
    if (panel) render();
}

export function onFocusChange(fn: () => void) {
    focusListeners.push(fn);
}

function clickDiscordButton(labels: string[]) {
    for (const l of labels) {
        const b = document.querySelector<HTMLElement>(`[aria-label="${l}"]`);
        if (b) { b.click(); return true; }
    }
    return false;
}

function isMuted() { try { return MediaEngineStore.isSelfMute(); } catch { return false; } }
function isDeaf() { try { return MediaEngineStore.isSelfDeaf(); } catch { return false; } }

function toggleMute() {
    try { AudioActions.toggleSelfMute(); } catch { clickDiscordButton(["Mute", "Unmute"]); }
}
function toggleDeaf() {
    try { AudioActions.toggleSelfDeaf(); } catch { clickDiscordButton(["Deafen", "Undeafen"]); }
}

function toggleTile(icon: string, label: string, sub: string, on: boolean, cls: string, onClick: () => void, wide = false) {
    const t = el("div", `cc-tile cc-toggle ${cls}${on ? " on" : ""}${wide ? " cc-wide" : ""}`);
    const i = el("div", "cc-icon", icon);
    const txt = el("div");
    txt.append(el("div", "cc-label", label), el("div", "cc-sub", sub));
    t.append(i, txt);
    t.onclick = () => { onClick(); setTimeout(render, 120); };
    return t;
}

function render() {
    if (!panel) return;
    panel.replaceChildren();

    const focus = settings.store.focus;
    panel.appendChild(toggleTile("🌙", "Focus", focus ? "On" : "Off", focus, "purple", toggleFocus, true));

    const muted = isMuted();
    panel.appendChild(toggleTile(muted ? "🎙️" : "🎤", "Microphone", muted ? "Muted" : "On", muted, "red", toggleMute));
    const deaf = isDeaf();
    panel.appendChild(toggleTile(deaf ? "🔇" : "🎧", "Sound", deaf ? "Deafened" : "On", deaf, "red", toggleDeaf));

    // output volume
    try {
        const vol = el("div", "cc-tile cc-wide");
        vol.appendChild(el("div", "cc-title", "🔊  Volume"));
        const r = el("input");
        r.type = "range";
        r.min = "0";
        r.max = "200";
        r.value = String(Math.round(MediaEngineStore.getOutputVolume()));
        r.oninput = () => { try { AudioActions.setOutputVolume?.(Number(r.value)); } catch { } };
        vol.appendChild(r);
        panel.appendChild(vol);
    } catch { }

    // status
    const st = el("div", "cc-tile cc-wide");
    st.appendChild(el("div", "cc-title", "Status"));
    const row = el("div", "cc-status");
    let current = "online";
    try { current = StatusSetting?.getSetting() ?? "online"; } catch { }
    const opts: [string, string, string][] = [
        ["online", "Online", "#30d158"], ["idle", "Idle", "#ffd60a"],
        ["dnd", "Do Not Disturb", "#ff453a"], ["invisible", "Invisible", "#8e8e93"]
    ];
    for (const [id, label, color] of opts) {
        const b = el("div", "cc-st" + (current === id ? " on" : ""));
        const dot = el("div", "cc-dot");
        dot.style.background = color;
        b.append(dot, el("span", undefined, label));
        b.onclick = () => { try { StatusSetting?.updateSetting(id); } catch { } setTimeout(render, 150); };
        row.appendChild(b);
    }
    st.appendChild(row);
    panel.appendChild(st);
}

export function closeControlCenter() {
    if (!panel) return;
    const p = panel;
    panel = null;
    stopOutside?.();
    stopOutside = null;
    shared.popovers.delete(closeControlCenter);
    p.classList.add("out");
    setTimeout(() => p.remove(), 180);
}

export function toggleControlCenter(anchor?: HTMLElement) {
    if (panel) return closeControlCenter();
    closePopovers();
    panel = el("div");
    panel.id = "apple-cc";
    document.body.appendChild(panel);
    render();
    playSound("open");
    shared.popovers.add(closeControlCenter);
    stopOutside = onOutside(panel, closeControlCenter, anchor ? [anchor] : undefined);
}

/** keep the panel in sync when mute/deafen changes elsewhere */
export function refreshControlCenter() {
    if (panel) setTimeout(render, 50);
}

export function startControlCenter() {
    const remove = addStyle(CSS);
    document.body.classList.toggle("apple-focus", !!settings.store.focus);
    return () => {
        closeControlCenter();
        remove();
        focusListeners = [];
    };
}
