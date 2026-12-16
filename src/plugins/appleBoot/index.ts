/*
 * AppleBoot - part of AppleCord
 * Replaces Discord's loading spinner with an Apple-style boot screen:
 * the AppleCord icon on a dark glass background with a thin progress bar.
 */

import definePlugin, { StartAt } from "@utils/types";

import { startDesktopNotifications } from "../appleUI/desktopNotifications";
import { ICON } from "./icon";

const CSS = `
#apple-boot {
    position: fixed; inset: 0; z-index: 2147483647;
    background: radial-gradient(ellipse at center, #1c1c1e 0%, #000 75%);
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 46px;
    transition: opacity .5s ease;
}
#apple-boot.done { opacity: 0; pointer-events: none; }
#apple-boot img {
    width: 96px; height: 96px; border-radius: 22%;
    box-shadow: 0 20px 60px rgba(10,132,255,.35);
    animation: bootIcon 1s cubic-bezier(.2,.9,.3,1.2);
}
@keyframes bootIcon { from { opacity: 0; transform: scale(.85); } to { opacity: 1; transform: none; } }
#apple-boot .bar { width: 190px; height: 5px; border-radius: 3px; background: rgba(255,255,255,.18); overflow: hidden; }
#apple-boot .fill { height: 100%; width: 0; border-radius: 3px; background: #fff; transition: width .4s ease-out; }
`;

let root: HTMLDivElement | null = null;
let style: HTMLStyleElement | null = null;
let timer: any = null;

function finish() {
    clearInterval(timer);
    if (!root) return;
    const r = root;
    root = null;
    (r.querySelector(".fill") as HTMLElement).style.width = "100%";
    setTimeout(() => r.classList.add("done"), 350);
    setTimeout(() => { r.remove(); style?.remove(); style = null; }, 900);
}

export default definePlugin({
    name: "AppleBoot",
    description: "Apple-style boot screen instead of Discord's loading spinner",
    authors: [{ name: "OnlyAndOneJosh", id: 0n }],
    enabledByDefault: true,
    startAt: StartAt.Init,

    start() {
        // swap Windows notifications for macOS banners before Discord's code loads
        try { startDesktopNotifications(); } catch { }

        style = document.createElement("style");
        style.textContent = CSS;
        document.documentElement.appendChild(style);

        root = document.createElement("div");
        root.id = "apple-boot";
        const img = document.createElement("img");
        img.src = ICON;
        const bar = document.createElement("div");
        bar.className = "bar";
        const fill = document.createElement("div");
        fill.className = "fill";
        bar.appendChild(fill);
        root.append(img, bar);
        document.documentElement.appendChild(root);

        // the bar creeps towards 90 % while Discord loads, then finishes
        let progress = 5;
        const started = Date.now();
        timer = setInterval(() => {
            progress += (90 - progress) * 0.06;
            fill.style.width = `${progress}%`;
            const ready = document.querySelector('[data-list-item-id^="guildsnav___"], [class*="privateChannels"], [class*="authBox"]');
            if (ready || Date.now() - started > 25000) finish();
        }, 150);
    },

    stop() {
        finish();
    }
});
