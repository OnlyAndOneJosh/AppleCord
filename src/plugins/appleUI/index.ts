/*
 * AppleUI - AppleCord plugin
 * macOS / iMessage style tweaks for Discord:
 *  - red/yellow/green window buttons on the left
 *  - real Dock magnification for the server list
 *  - Spotlight-style Ctrl+K search
 *  - "Delivered" under your last message in DMs
 *  - iMessage typing bubble
 *  - your messages on the right (needs the ThemeAttributes plugin)
 *  - macOS-style notification banners with sound
 *  - iMessage-style message animation
 *  - Dynamic Island
 *  - Liquid Glass hover (light reflection that follows the cursor)
 *
 * Part of AppleCord
 */

import SettingsPlugin from "@plugins/_core/settings";
import definePlugin from "@utils/types";
import { refreshControlCenter, startControlCenter, toggleFocus, onFocusChange } from "./controlCenter";
import { startIMessageInput } from "./imessageInput";
import { startContactCards, startHomeLogo, startIosIcons, startMacTooltips, startSheets } from "./iosLook";
import { startLaunchpad } from "./launchpad";
import { startMenuBar } from "./menuBar";
import { loadTabs, onTabNavigate, startTabBar } from "./tabBar";
import { confetti, isConfetti, isSlam, slam, startEffects, startTapbacks } from "./messageExtras";
import { pushNotification, startNotificationCenter } from "./notificationCenter";
import { startDesktopNotifications } from "./desktopNotifications";
import { startDiscordSounds } from "./discordSounds";
import { startDebugShortcut } from "./debug";
import { startQuickLook } from "./quickLook";
import { startUserCard } from "./userCard";
import SoundsTab, { SpeakerIcon } from "./SoundsTab";
import { settings } from "./settings";
import { playBannerSound, playSound } from "./sounds";
import { startSystemSettings } from "./systemSettings";
import { addStyle, avatarUrl, isShopPage, onAdded, shared, every } from "./util";
import { sendMessage } from "@utils/discord";
import { ChannelStore, GuildStore, MessageStore, NavigationRouter, SelectedChannelStore, UserStore, VoiceStateStore } from "@webpack/common";


/* ---------------------------------- CSS ---------------------------------- */

const CSS_TRAFFIC = `
[class*="winButton"] { visibility: hidden !important; pointer-events: none !important; }
#apple-traffic {
    position: fixed; left: 14px; z-index: 100000;
    display: flex; gap: 8px; -webkit-app-region: no-drag;
}
#apple-traffic button {
    width: 13px; height: 13px; border-radius: 50%; border: none; padding: 0; cursor: default;
    display: flex; align-items: center; justify-content: center;
    font: 700 9px/1 -apple-system, "Segoe UI", sans-serif; color: rgba(0,0,0,0);
    box-shadow: inset 0 -2px 3px rgba(0,0,0,.25), inset 0 1px 1px rgba(255,255,255,.6), 0 1px 3px rgba(0,0,0,.4);
    transition: filter .15s, color .15s;
}
#apple-traffic:hover button { color: rgba(0,0,0,.6); }
#apple-traffic button:active { filter: brightness(.8); }
#apple-traffic .close { background: radial-gradient(circle at 35% 30%, #fff8 0 15%, transparent 45%), radial-gradient(circle, #ff7b74, #e0443c); }
#apple-traffic .min   { background: radial-gradient(circle at 35% 30%, #fff8 0 15%, transparent 45%), radial-gradient(circle, #ffd06a, #e09a12); }
#apple-traffic .max   { background: radial-gradient(circle at 35% 30%, #fff8 0 15%, transparent 45%), radial-gradient(circle, #5ce07a, #1ea83a); }
`;

const CSS_DOCK = `
[data-list-item-id^="guildsnav___"] {
    transition: transform .12s ease-out !important;
    transform-origin: center center;
}
`;

const CSS_SPOTLIGHT = `
[class*="quickswitcher_"] {
    width: 640px !important;
    max-width: 90vw !important;
    border-radius: 16px !important;
    background: hsl(0 0% 12% / .72) !important;
    backdrop-filter: blur(30px) saturate(1.6) !important;
    border: 1px solid hsl(0 0% 100% / .1) !important;
    box-shadow: 0 30px 80px hsl(0 0% 0% / .55), inset 0 1px 0 hsl(0 0% 100% / .15) !important;
    padding: 10px !important;
    animation: appleSpot .18s cubic-bezier(.2,.9,.3,1.2);
}
[class*="quickswitcher_"] input {
    font-size: 22px !important;
    height: 52px !important;
    background: transparent !important;
    border: none !important;
    box-shadow: none !important;
}
[class*="quickswitcher_"] [class*="protip"] { display: none !important; }
/* our floating layers repaint on their own, without making Discord repaint behind them */
#apple-glass, #apple-island, #apple-traffic, #apple-tabbar, #apple-menu, .apple-banner { contain: layout style; }
/* Discord's own window behind the search box: make it invisible, so only our Spotlight box shows */
[role="dialog"]:has([class*="quickswitcher_"]),
*:has(> [class*="quickswitcher_"]) {
    background: transparent !important;
    border: none !important;
    box-shadow: none !important;
    backdrop-filter: none !important;
}
@keyframes appleSpot { from { opacity: 0; transform: scale(.96); } to { opacity: 1; transform: scale(1); } }
`;

const CSS_DELIVERED = `
.apple-delivered {
    text-align: right;
    font-size: 11px;
    font-weight: 500;
    color: var(--text-muted);
    padding: 2px 20px 6px;
    animation: appleFade .25s ease-out;
}
@keyframes appleFade { from { opacity: 0; } to { opacity: 1; } }
`;

const CSS_TYPING = `
[class*="typingDots_"] {
    display: inline-flex !important;
    align-items: center;
    gap: 6px;
}
[class*="typingDots_"] > svg,
[class*="typingDots_"] [class*="ellipsis"] {
    box-sizing: content-box;
    background: hsl(240 3% 26% / .9);
    border-radius: 14px;
    padding: 6px 10px;
    transform: scale(1.25);
    transform-origin: left center;
    margin-right: 6px;
}
[class*="typingDots_"] [class*="text_"] {
    font-size: 11px !important;
    opacity: .7;
}
`;

const CSS_RIGHT = `
[data-is-self="true"] [class*="avatar_"]:not([class*="replyAvatar"]),
[data-is-self="true"] h3[class*="header_"] {
    display: none !important;
}
[data-is-self="true"][class*="cozy"],
[data-is-self="true"] [class*="cozy"] {
    padding-left: 16px !important;
}
[data-is-self="true"] [class*="contents_"] {
    display: flex !important;
    flex-direction: column;
    align-items: flex-end;
    padding-right: 8px;
}
[data-is-self="true"] [id^="message-content-"] {
    text-align: left;
}
[data-is-self="true"] [id^="message-accessories-"] {
    display: flex !important;
    flex-direction: column;
    align-items: flex-end;
    padding-right: 8px;
}
`;

const CSS_BANNER = `
#apple-banners {
    position: fixed; top: 44px; right: 14px; z-index: 100001;
    display: flex; flex-direction: column; gap: 8px; pointer-events: none;
}
.apple-banner {
    pointer-events: auto; cursor: pointer;
    width: 340px; display: flex; gap: 10px; align-items: flex-start;
    padding: 10px 12px; border-radius: 16px;
    background: hsl(0 0% 14% / .75);
    backdrop-filter: blur(28px) saturate(1.6);
    border: 1px solid hsl(0 0% 100% / .1);
    box-shadow: 0 12px 30px hsl(0 0% 0% / .45), inset 0 1px 0 hsl(0 0% 100% / .12);
    color: #fff; font-family: var(--font-primary);
    animation: appleIn .35s cubic-bezier(.2,.9,.3,1.15);
}
.apple-banner.out { animation: appleOut .3s ease-in forwards; }
.apple-banner img { width: 36px; height: 36px; border-radius: 30%; flex-shrink: 0; }
.apple-banner .ab-text { min-width: 0; flex: 1; }
.apple-banner .ab-top { display: flex; justify-content: space-between; gap: 8px; }
.apple-banner .ab-name { font-weight: 600; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.apple-banner .ab-time { font-size: 11px; opacity: .55; flex-shrink: 0; }
.apple-banner .ab-where { font-size: 11px; opacity: .6; }
.apple-banner .ab-msg {
    font-size: 13px; opacity: .9; margin-top: 2px;
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    word-break: break-word;
}
.apple-banner .ab-reply {
    margin-left: auto; margin-right: 6px; border: none; border-radius: 8px; padding: 1px 8px;
    background: hsl(0 0% 100% / .14); color: #fff; font-size: 11px; cursor: pointer; transition: background .15s;
}
.apple-banner .ab-reply:hover { background: #0a84ff; }
.apple-banner .ab-reply-row { display: flex; gap: 6px; margin-top: 8px; }
.apple-banner .ab-reply-row input {
    flex: 1; min-width: 0; border-radius: 14px; border: 1px solid hsl(0 0% 100% / .15);
    background: hsl(0 0% 100% / .1); color: #fff; padding: 5px 10px; font-size: 13px; outline: none;
}
.apple-banner .ab-reply-row button {
    width: 28px; height: 28px; border-radius: 50%; border: none; background: #0a84ff; color: #fff; font-weight: 700; cursor: pointer;
}
.apple-banner .ab-reply-row span { font-size: 12px; color: #30d158; }
@keyframes appleIn { from { opacity: 0; transform: translateX(40px) scale(.96); } to { opacity: 1; transform: none; } }
@keyframes appleOut { to { opacity: 0; transform: translateX(40px) scale(.96); } }
`;

const CSS_MSG_ANIM = `
li.apple-new {
    animation: appleMsgIn .42s cubic-bezier(.2,.9,.3,1.25) both;
    transform-origin: left bottom;
}
li.apple-new.apple-mine { transform-origin: right bottom; }
@keyframes appleMsgIn {
    from { opacity: 0; transform: translateY(22px) scale(.92); }
    60%  { opacity: 1; }
    to   { opacity: 1; transform: none; }
}
`;

const CSS_ISLAND = `
#apple-island {
    position: fixed; top: 4px; left: 50%; z-index: 100002;
    transform: translateX(-50%);
    width: 96px; height: 24px; border-radius: 14px;
    background: #000;
    box-shadow: 0 6px 20px hsl(0 0% 0% / .45), inset 0 0 0 1px hsl(0 0% 100% / .06);
    color: #fff; font-family: var(--font-primary);
    display: flex; align-items: center; gap: 10px; padding: 0 8px;
    overflow: hidden; -webkit-app-region: no-drag; pointer-events: none;
    transition: width .5s cubic-bezier(.3,1.35,.5,1), height .5s cubic-bezier(.3,1.35,.5,1),
                border-radius .5s, opacity .3s, transform .5s cubic-bezier(.3,1.35,.5,1);
}
#apple-island.hidden { opacity: 0; transform: translateX(-50%) scale(.4); }
#apple-island.open { width: 340px; height: 44px; border-radius: 24px; pointer-events: auto; }
#apple-island.open.live { width: 290px; height: 36px; border-radius: 20px; cursor: pointer; }
#apple-island.live .ai-left { width: 24px; height: 24px; font-size: 14px; }
#apple-island.live .ai-title { font-size: 12px; }
#apple-island.live .ai-sub { font-size: 10px; }
#apple-island .ai-timer { font: 600 12px var(--font-primary); color: #30d158; font-variant-numeric: tabular-nums; }
#apple-island .ai-left { width: 30px; height: 30px; border-radius: 50%; flex-shrink: 0; object-fit: cover;
    display: flex; align-items: center; justify-content: center; font-size: 16px; }
#apple-island .ai-left.square { border-radius: 7px; }
#apple-island .ai-text { flex: 1; min-width: 0; line-height: 1.2; }
#apple-island .ai-title { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#apple-island .ai-sub { font-size: 11px; opacity: .6; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#apple-island .ai-right { flex-shrink: 0; display: flex; align-items: center; gap: 3px; padding-right: 6px; }
#apple-island > * { opacity: 0; transition: opacity .2s; }
#apple-island.open > * { opacity: 1; transition: opacity .25s .18s; }
/* typing dots */
#apple-island .dots i { width: 6px; height: 6px; border-radius: 50%; background: #fff; display: block;
    animation: aiDot 1.2s infinite ease-in-out; }
#apple-island .dots i:nth-child(2) { animation-delay: .15s; }
#apple-island .dots i:nth-child(3) { animation-delay: .3s; }
@keyframes aiDot { 0%, 60%, 100% { opacity: .3; transform: none; } 30% { opacity: 1; transform: translateY(-3px); } }
/* music bars */
#apple-island .wave i { width: 3px; border-radius: 2px; background: #30d158; display: block; height: 14px;
    animation: aiWave .9s infinite ease-in-out; }
#apple-island .wave i:nth-child(2) { animation-delay: .2s; }
#apple-island .wave i:nth-child(3) { animation-delay: .4s; }
#apple-island .wave i:nth-child(4) { animation-delay: .1s; }
@keyframes aiWave { 0%, 100% { transform: scaleY(.3); } 50% { transform: scaleY(1); } }
#apple-island .dot { width: 8px; height: 8px; border-radius: 50%; }
#apple-island.focus { pointer-events: auto; cursor: pointer; justify-content: center; }
#apple-island.focus > .ai-focus { opacity: 1; font-size: 13px; }
`;

const CSS_GLASS = `
#apple-glass {
    position: fixed; left: 0; top: 0; width: 0; height: 0;
    z-index: 99998; pointer-events: none;
    opacity: 0;
    transition: opacity .25s ease, left .12s ease-out, top .12s ease-out, width .12s ease-out, height .12s ease-out;
    --x: 50%; --y: 50%;
    background:
        radial-gradient(120px circle at var(--x) var(--y), hsl(0 0% 100% / .30), hsl(0 0% 100% / .10) 35%, transparent 70%),
        linear-gradient(180deg, hsl(0 0% 100% / .10), transparent 45%);
    box-shadow:
        inset 0 1px 0 hsl(0 0% 100% / .45),
        inset 0 -1px 1px hsl(0 0% 0% / .25),
        inset 0 0 0 1px hsl(0 0% 100% / .10);
    mix-blend-mode: screen;
}
#apple-glass.on { opacity: 1; }
#apple-glass.press { transition: opacity .1s; opacity: .6; }
`;

const CSS_PERF = `
body.apple-perf *, body.apple-perf *::before, body.apple-perf *::after {
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
    animation-duration: 0.001s !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0s !important;
}
/* glass panels get a solid dark background instead of blur */
body.apple-perf #apple-nc, body.apple-perf #apple-cc, body.apple-perf #apple-menu,
body.apple-perf .apple-banner, body.apple-perf .apple-contact, body.apple-perf #apple-lp {
    background: hsl(0 0% 12% / .96) !important;
}
`;

/* -------------------------------- Helpers -------------------------------- */

let styleEl: HTMLStyleElement | null = null;
let trafficEl: HTMLDivElement | null = null;
let bannerBox: HTMLDivElement | null = null;
const cleanups: (() => void)[] = [];

function native(): any {
    return (window as any).DiscordNative;
}

/* ---------------------------- Traffic lights ---------------------------- */

function placeTraffic() {
    if (!trafficEl) return;
    const win = document.querySelector<HTMLElement>('[class*="winButton"]');
    const r = win?.getBoundingClientRect();
    const barCenter = r && r.height ? r.top + r.height / 2 : 16;
    trafficEl.style.top = `${Math.max(4, barCenter - 6.5)}px`;
}

function startTraffic() {
    trafficEl = document.createElement("div");
    trafficEl.id = "apple-traffic";
    const mk = (cls: string, sym: string, title: string, fn: () => void) => {
        const b = document.createElement("button");
        b.className = cls;
        b.textContent = sym;
        b.title = title;
        b.addEventListener("click", e => { e.stopPropagation(); fn(); });
        trafficEl!.appendChild(b);
    };
    mk("close", "×", "Close", () => native()?.window?.close());
    mk("min", "−", "Minimize", () => native()?.window?.minimize());
    mk("max", "+", "Zoom", () => native()?.window?.maximize());
    document.body.appendChild(trafficEl);

    placeTraffic();
    const t = every(placeTraffic, 2000);
    window.addEventListener("resize", placeTraffic);
    cleanups.push(() => { clearInterval(t); window.removeEventListener("resize", placeTraffic); });
}

/* --------------------------------- Dock --------------------------------- */

let dockFrame = 0;
let lastMouse: MouseEvent | null = null;
let dockActive = false;

function resetDock() {
    document.querySelectorAll<HTMLElement>('[data-list-item-id^="guildsnav___"]').forEach(el => { el.style.transform = ""; delete el.dataset.appleScale; });
}

function updateDock() {
    dockFrame = 0;
    const e = lastMouse;
    if (!e) return;
    const items = document.querySelectorAll<HTMLElement>('[data-list-item-id^="guildsnav___"]');
    if (!items.length) return;

    const nav = items[0].closest("nav") ?? items[0].parentElement!;
    const navRect = nav.getBoundingClientRect();
    const inside = e.clientX >= navRect.left && e.clientX <= navRect.right + 10
        && e.clientY >= navRect.top && e.clientY <= navRect.bottom;

    if (!inside) {
        if (dockActive) { resetDock(); dockActive = false; }
        return;
    }
    dockActive = true;

    if (performance.now() < dockPausedUntil) return;

    const RANGE = 110;   // how many pixels above/below the cursor are affected
    const MAX = 0.32;    // maximum growth (0.32 = +32%)
    // read every position first, then write: mixing reads and writes made the browser
    // recalculate the whole layout for every icon (that was the lag)
    const list = Array.from(items);
    // scaling happens around the center, so the measured center stays where it is
    const centers = list.map(el => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; });
    list.forEach((el, i) => {
        const d = Math.abs(e.clientY - centers[i]);
        const k = d > RANGE ? 0 : 1 - d / RANGE;
        const sc = 1 + MAX * k * k * (3 - 2 * k); // smoothstep for a soft falloff
        const v = sc > 1.001 ? sc.toFixed(3) : "1";
        if (el.dataset.appleScale === v) return;
        el.dataset.appleScale = v;
        el.style.transform = v === "1" ? "" : `scale(${v})`;
    });
}

let dockPausedUntil = 0;
// while a folder opens or closes, Discord animates the list; the Dock steps aside for a moment
function pauseDockForFolder(e: MouseEvent) {
    const t = e.target as Element | null;
    if (!t?.closest?.('[data-list-item-id^="guildsnav___"]')) return;
    dockPausedUntil = performance.now() + 450;
    resetDock();
}

/** Discord wraps the search box in its own window; make every layer between the box and that window invisible */
function clearSpotlightFrame(node: HTMLElement) {
    const qs = node.matches('[class*="quickswitcher_"]') ? node : node.querySelector<HTMLElement>('[class*="quickswitcher_"]');
    if (!qs) return;
    let el = qs.parentElement;
    for (let i = 0; el && i < 6 && el !== document.body; i++, el = el.parentElement) {
        if (el.matches('[class*="layerContainer"], [class*="layers_"], #app-mount')) break;
        el.style.setProperty("background", "transparent", "important");
        el.style.setProperty("border", "none", "important");
        el.style.setProperty("box-shadow", "none", "important");
        el.style.setProperty("backdrop-filter", "none", "important");
        if (el.getAttribute("role") === "dialog") break;
    }
}

function onDockMove(e: MouseEvent) {
    lastMouse = e;
    if (!dockFrame) dockFrame = requestAnimationFrame(updateDock);
}

function startDock() {
    document.addEventListener("mousemove", onDockMove, { passive: true });
    document.addEventListener("mousedown", pauseDockForFolder, true);
    const leave = () => { resetDock(); dockActive = false; };
    document.addEventListener("mouseleave", leave);
    cleanups.push(() => {
        document.removeEventListener("mousemove", onDockMove);
        document.removeEventListener("mousedown", pauseDockForFolder, true);
        document.removeEventListener("mouseleave", leave);
        if (dockFrame) cancelAnimationFrame(dockFrame);
        resetDock();
    });
}

/* ------------------------------ Delivered ------------------------------ */

function updateDelivered() {
    const existing = Array.from(document.querySelectorAll<HTMLElement>(".apple-delivered"));
    let target: HTMLElement | null = null;

    if (location.pathname.startsWith("/channels/@me/")) {
        const items = document.querySelectorAll<HTMLElement>('li[id^="chat-messages-"]');
        const last = items[items.length - 1];
        if (last) {
            const parts = last.id.split("-"); // chat-messages-<channel>-<message>
            const msg = MessageStore.getMessage(parts[2], parts[3]);
            const me = UserStore.getCurrentUser()?.id;
            if (msg && me && msg.author?.id === me) target = last;
        }
    }

    // do nothing if already correct (otherwise we would loop forever)
    if (target && existing.length === 1 && existing[0].parentElement === target) return;
    if (!target && !existing.length) return;

    existing.forEach(el => el.remove());
    if (target) {
        const el = document.createElement("div");
        el.className = "apple-delivered";
        el.textContent = "Delivered";
        target.appendChild(el);
    }
}

function startDelivered() {
    const off = onAdded(() => updateDelivered());
    updateDelivered();
    cleanups.push(() => {
        off();
        document.querySelectorAll(".apple-delivered").forEach(el => el.remove());
    });
}

/* -------------------------------- Banners -------------------------------- */

/** turns <@123>, <#123>, <:emoji:123> into readable text */
function readable(text: string) {
    return text
        .replace(/<@!?(\d+)>/g, (_m, id) => {
            const u: any = UserStore.getUser(id);
            return "@" + (u?.globalName ?? u?.global_name ?? u?.username ?? "someone");
        })
        .replace(/<#(\d+)>/g, (_m, id) => "#" + ((ChannelStore.getChannel(id) as any)?.name ?? "channel"))
        .replace(/<@&(\d+)>/g, "@role")
        .replace(/<a?:(\w+):\d+>/g, ":$1:")
        .replace(/<t:(\d+)(?::\w)?>/g, (_m, t) => new Date(Number(t) * 1000).toLocaleString());
}

function bannerContent(message: any) {
    let content: string = readable(message.content || "");
    if (!content && message.attachments?.length) content = "📎 Attachment";
    if (!content && message.sticker_items?.length) content = "🏷️ Sticker";
    if (!content && message.embeds?.length) content = "🔗 Link";
    return content;
}

function showBanner(message: any, channel: any) {
    const author = message.author;
    const path = `/channels/${channel?.guild_id ?? "@me"}/${channel?.id ?? message.channel_id}`;

    // every notification goes to the Notification Center, even in Focus
    pushNotification({
        authorId: author.id,
        name: author.globalName ?? author.global_name ?? author.username,
        avatar: avatarUrl(author),
        where: channel?.guild_id && channel?.name ? `#${channel.name}` : "Direct Message",
        content: bannerContent(message),
        path,
        time: Date.now()
    });
    if (settings.store.focus) return;

    if (!bannerBox) {
        bannerBox = document.createElement("div");
        bannerBox.id = "apple-banners";
        document.body.appendChild(bannerBox);
    }

    const b = document.createElement("div");
    b.className = "apple-banner";

    const img = document.createElement("img");
    img.src = avatarUrl(author);

    const text = document.createElement("div");
    text.className = "ab-text";

    const top = document.createElement("div");
    top.className = "ab-top";
    const name = document.createElement("div");
    name.className = "ab-name";
    name.textContent = author.globalName ?? author.global_name ?? author.username;
    const time = document.createElement("div");
    time.className = "ab-time";
    time.textContent = "now";
    top.append(name, time);
    text.appendChild(top);

    if (channel?.guild_id && channel?.name) {
        const where = document.createElement("div");
        where.className = "ab-where";
        where.textContent = `#${channel.name}`;
        text.appendChild(where);
    }

    const msg = document.createElement("div");
    msg.className = "ab-msg";
    const content = bannerContent(message);
    msg.textContent = content.length > 160 ? content.slice(0, 160) + "…" : content;
    text.appendChild(msg);

    b.append(img, text);

    let closeTimer: any;
    const close = () => {
        if (b.classList.contains("out")) return;
        b.classList.add("out");
        setTimeout(() => b.remove(), 300);
    };
    b.addEventListener("click", e => {
        if ((e.target as HTMLElement).closest(".ab-reply-row, .ab-reply")) return;
        NavigationRouter.transitionTo(path);
        close();
    });
    closeTimer = setTimeout(close, 5500);

    // Quick Reply, like macOS notifications
    if (settings.store.quickReply) {
        const replyBtn = document.createElement("button");
        replyBtn.className = "ab-reply";
        replyBtn.textContent = "Reply";
        top.insertBefore(replyBtn, time);
        replyBtn.addEventListener("click", e => {
            e.stopPropagation();
            clearTimeout(closeTimer);
            if (b.querySelector(".ab-reply-row")) return;
            const row = document.createElement("div");
            row.className = "ab-reply-row";
            const input = document.createElement("input");
            input.placeholder = "Reply…";
            const send = document.createElement("button");
            send.textContent = "↑";
            const doSend = () => {
                const textValue = input.value.trim();
                if (!textValue) return;
                sendMessage(channel?.id ?? message.channel_id, { content: textValue }, false);
                playSound("sent");
                row.replaceChildren(Object.assign(document.createElement("span"), { textContent: "Sent ✓" }));
                setTimeout(close, 900);
            };
            send.onclick = ev => { ev.stopPropagation(); doSend(); };
            input.onkeydown = ev => {
                ev.stopPropagation();
                if (ev.key === "Enter") doSend();
                if (ev.key === "Escape") close();
            };
            row.append(input, send);
            text.appendChild(row);
            setTimeout(() => input.focus(), 20);
        });
    }

    bannerBox.prepend(b);
    // at most 3 at a time
    while (bannerBox.children.length > 3) bannerBox.lastElementChild?.remove();

    playBannerSound();
}

function onMessageCreate({ message, channelId, optimistic }: any) {
    if (optimistic || !settings.store.banners || !message?.author) return;
    const me = UserStore.getCurrentUser();
    if (!me || message.author.id === me.id) return;

    const channel = ChannelStore.getChannel(channelId);
    const isDM = channel && (channel.type === 1 || channel.type === 3);
    const mentioned = message.mentions?.some((u: any) => (u?.id ?? u) === me.id);
    if (!isDM && !mentioned) return;

    // skip if you are already looking at that channel
    if (SelectedChannelStore.getChannelId() === channelId && document.hasFocus()) return;

    showBanner(message, channel);
}

/* --------------------------- Message animation --------------------------- */

const freshIds = new Map<string, { mine: boolean; content: string; }>(); // message id -> info

function rememberFresh(message: any) {
    if (!message?.id) return;
    const me = UserStore.getCurrentUser()?.id;
    const info = { mine: message.author?.id === me, content: String(message.content ?? "") };
    freshIds.set(String(message.id), info);
    if (message.nonce) freshIds.set(String(message.nonce), info);
    setTimeout(() => { freshIds.delete(String(message.id)); if (message.nonce) freshIds.delete(String(message.nonce)); }, 4000);
}

const confettiDone = new Set<string>();

function animateIfFresh(li: HTMLElement) {
    const id = li.id.split("-")[3];
    const info = id ? freshIds.get(id) : undefined;
    if (!info || li.classList.contains("apple-new") || li.classList.contains("apple-slam")) return;
    freshIds.delete(id);

    if (settings.store.effects && isSlam(info.content)) {
        slam(li);
    } else if (settings.store.messageAnim) {
        li.classList.add("apple-new");
        if (info.mine) li.classList.add("apple-mine");
    }
    if (settings.store.effects && isConfetti(info.content) && !confettiDone.has(info.content + id)) {
        confettiDone.add(info.content + id);
        confetti();
    }
}

function startMsgAnim() {
    cleanups.push(onAdded(nodes => {
        if (!freshIds.size) return;
        for (const n of nodes) {
            if (n.matches('li[id^="chat-messages-"]')) animateIfFresh(n);
            else n.querySelectorAll?.<HTMLElement>('li[id^="chat-messages-"]').forEach(animateIfFresh);
        }
    }));
}

/* ----------------------------- Dynamic Island ----------------------------- */

let islandEl: HTMLDivElement | null = null;
let islandTimer: any = null;
const typingShown = new Map<string, number>();

interface IslandContent {
    left: string;            // image URL or emoji
    square?: boolean;        // square (album cover)
    title: string;
    sub?: string;
    right?: "dots" | "wave" | { color: string; } | { timer: number; };
    time?: number;
    onClick?: () => void;
}

function islandIdle() {
    if (!islandEl) return;
    islandEl.classList.remove("open");
    islandEl.onclick = null;
    if (settings.store.focus) {
        // small pill with a moon while Focus is on
        islandEl.replaceChildren(Object.assign(document.createElement("div"), { className: "ai-focus", textContent: "🌙" }));
        islandEl.classList.remove("hidden");
        islandEl.classList.add("focus");
        islandEl.onclick = () => toggleFocus();
        return;
    }
    islandEl.classList.remove("focus");

    // something still going on (call, music)? keep showing it
    const live = liveActivity();
    if (live) {
        renderIsland(live);
        islandEl.classList.add("live");
        requestAnimationFrame(() => islandEl?.classList.add("open"));
        return;
    }
    islandEl.classList.remove("live");
    islandEl.replaceChildren();
    if (!settings.store.islandAlwaysVisible) islandEl.classList.add("hidden");
    else islandEl.classList.remove("hidden");
}

/* ---- live activities: what stays in the island while it is happening ---- */

let callStart: number | null = null;
let musicPlaying = false;
let liveTimer: any = null;

function formatDuration(ms: number) {
    const sec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, ss = sec % 60;
    return (h ? h + ":" + String(m).padStart(2, "0") : String(m)) + ":" + String(ss).padStart(2, "0");
}

function liveActivity(): IslandContent | null {
    const vc = SelectedChannelStore.getVoiceChannelId();
    if (vc) {
        callStart ??= Date.now();
        const ch: any = ChannelStore.getChannel(vc);
        const guild = ch?.guild_id ? (GuildStore.getGuild(ch.guild_id) as any)?.name : null;
        const isDmCall = ch && (ch.type === 1 || ch.type === 3);
        const who = isDmCall && ch.type === 1 ? userName(ch.recipients?.[0]) : null;
        return {
            left: "📞",
            title: who ?? (ch?.name || "Voice"),
            sub: isDmCall ? "Call" : (guild ?? "Voice channel"),
            right: { timer: callStart },
            onClick: () => ch && NavigationRouter.transitionTo(`/channels/${ch.guild_id ?? "@me"}/${ch.id}`)
        };
    }
    callStart = null;
    const t = shared.lastTrack;
    if (musicPlaying && t) {
        return { left: t.art ?? "🎵", square: !!t.art, title: t.name, sub: t.artists, right: "wave" };
    }
    return null;
}

/** call this when a call or the music starts/stops */
function refreshLive() {
    if (!islandEl) return;
    // don't cut a short notice that is still on screen
    if (islandEl.classList.contains("open") && !islandEl.classList.contains("live")) return;
    islandIdle();
}

function renderIsland(c: IslandContent) {
    if (!islandEl) return;
    islandEl.classList.remove("focus");
    islandEl.replaceChildren();

    let left: HTMLElement;
    if (/^https?:/.test(c.left)) {
        const img = document.createElement("img");
        img.src = c.left;
        left = img;
    } else {
        left = document.createElement("div");
        left.textContent = c.left;
    }
    left.className = "ai-left" + (c.square ? " square" : "");

    const text = document.createElement("div");
    text.className = "ai-text";
    const t = document.createElement("div");
    t.className = "ai-title";
    t.textContent = c.title;
    text.appendChild(t);
    if (c.sub) {
        const sEl = document.createElement("div");
        sEl.className = "ai-sub";
        sEl.textContent = c.sub;
        text.appendChild(sEl);
    }

    const right = document.createElement("div");
    right.className = "ai-right";
    if (c.right === "dots" || c.right === "wave") {
        right.classList.add(c.right);
        for (let i = 0; i < (c.right === "wave" ? 4 : 3); i++) right.appendChild(document.createElement("i"));
    } else if (c.right && "timer" in c.right) {
        const tm = document.createElement("span");
        tm.className = "ai-timer";
        tm.dataset.start = String(c.right.timer);
        tm.textContent = formatDuration(Date.now() - c.right.timer);
        right.appendChild(tm);
    } else if (c.right) {
        const d = document.createElement("span");
        d.className = "dot";
        d.style.background = c.right.color;
        right.appendChild(d);
    }

    islandEl.append(left, text, right);
    islandEl.onclick = c.onClick ? () => { c.onClick!(); islandIdle(); } : null;
    islandEl.classList.remove("hidden");
}

function showIsland(c: IslandContent, evenInFocus = false) {
    if (!islandEl) return;
    if (settings.store.focus && !evenInFocus) return;
    islandEl.classList.remove("live");
    renderIsland(c);
    // next frame, so the expand animation plays
    requestAnimationFrame(() => islandEl?.classList.add("open"));

    clearTimeout(islandTimer);
    islandTimer = setTimeout(islandIdle, c.time ?? 3500);
}

function userName(id: string) {
    const u: any = UserStore.getUser(id);
    return u?.globalName ?? u?.global_name ?? u?.username ?? "Someone";
}

function startIsland() {
    islandEl = document.createElement("div");
    islandEl.id = "apple-island";
    liveTimer = every(() => {
        islandEl?.querySelectorAll<HTMLElement>(".ai-timer").forEach(tm => {
            tm.textContent = formatDuration(Date.now() - Number(tm.dataset.start));
        });
    }, 1000);
    cleanups.push(() => clearInterval(liveTimer));
    document.body.appendChild(islandEl);
    islandIdle(); // shows a call or music that is already going on
    cleanups.push(() => clearTimeout(islandTimer));
}

const islandFlux = {
    TYPING_START({ channelId, userId }: any) {
        if (!islandEl) return;
        const me = UserStore.getCurrentUser()?.id;
        if (!userId || userId === me) return;
        const ch: any = ChannelStore.getChannel(channelId);
        const isDM = ch && (ch.type === 1 || ch.type === 3);
        if (!isDM && SelectedChannelStore.getChannelId() !== channelId) return;
        // show the same person at most once every 10 s
        const now = Date.now();
        if ((typingShown.get(userId) ?? 0) > now - 10000) return;
        typingShown.set(userId, now);
        const u: any = UserStore.getUser(userId);
        showIsland({
            left: u ? avatarUrl(u) : "💬",
            title: userName(userId),
            sub: isDM ? "is typing…" : `is typing in #${ch?.name ?? ""}`,
            right: "dots",
            onClick: () => NavigationRouter.transitionTo(`/channels/${ch?.guild_id ?? "@me"}/${channelId}`)
        });
    },

    VOICE_STATE_UPDATES({ voiceStates }: any) {
        if (!islandEl || !Array.isArray(voiceStates)) return;
        const me = UserStore.getCurrentUser()?.id;
        const myVc = SelectedChannelStore.getVoiceChannelId();
        for (const vs of voiceStates) {
            const { userId, channelId, oldChannelId } = vs;
            if (userId === me) {
                if (channelId && channelId !== oldChannelId) {
                    if (!settings.store.replaceDiscordSounds) playSound("join");
                    const ch: any = ChannelStore.getChannel(channelId);
                    showIsland({ left: "🔊", title: "Connected", sub: ch?.name ?? "", right: { color: "#30d158" } });
                } else if (!channelId && oldChannelId) {
                    if (!settings.store.replaceDiscordSounds) playSound("leave");
                    showIsland({ left: "📴", title: "Disconnected", right: { color: "#ff453a" } });
                }
                continue;
            }
            if (!myVc || channelId === oldChannelId) continue;
            const u: any = UserStore.getUser(userId);
            if (channelId === myVc) {
                if (!settings.store.replaceDiscordSounds) playSound("join");
                showIsland({ left: u ? avatarUrl(u) : "🔊", title: userName(userId), sub: "joined the call", right: { color: "#30d158" } });
            } else if (oldChannelId === myVc) {
                if (!settings.store.replaceDiscordSounds) playSound("leave");
                showIsland({ left: u ? avatarUrl(u) : "🔇", title: userName(userId), sub: "left the call", right: { color: "#ff453a" } });
            }
        }
    },

    AUDIO_TOGGLE_SELF_MUTE() {
        if (!islandEl) return;
        const chanId = SelectedChannelStore.getVoiceChannelId();
        const s: any = chanId && VoiceStateStore.getVoiceStateForChannel(chanId);
        if (!s) return;
        const willMute = !(s.mute || s.selfMute);
        showIsland({
            left: willMute ? "🎙️" : "🎤",
            title: willMute ? "Microphone muted" : "Microphone unmuted",
            right: { color: willMute ? "#ff453a" : "#30d158" },
            time: 1800
        });
    },

    AUDIO_TOGGLE_SELF_DEAF() {
        if (!islandEl) return;
        const chanId = SelectedChannelStore.getVoiceChannelId();
        const s: any = chanId && VoiceStateStore.getVoiceStateForChannel(chanId);
        if (!s) return;
        const willDeaf = !(s.deaf || s.selfDeaf);
        showIsland({
            left: willDeaf ? "🔇" : "🎧",
            title: willDeaf ? "Deafened" : "Undeafened",
            right: { color: willDeaf ? "#ff453a" : "#30d158" },
            time: 1800
        });
    }
};

let lastTrackId: string | null = null;
function onSpotify(e: any) {
    const track = e?.track;
    const wasPlaying = musicPlaying;
    musicPlaying = !!(track && e?.isPlaying);
    if (track && e.isPlaying) shared.lastTrack = { name: track.name ?? "Spotify", artists: track.artists?.map((a: any) => a.name).join(", ") ?? "", art: track.album?.image?.url ?? track.album?.images?.[0]?.url };
    if (!islandEl) return;
    if (!track || !e.isPlaying) {
        if (wasPlaying) refreshLive(); // paused or stopped
        return;
    }
    if (track.id === lastTrackId) {
        if (!wasPlaying) refreshLive(); // resumed
        return;
    }
    lastTrackId = track.id;
    const art = track.album?.image?.url ?? track.album?.images?.[0]?.url;
    shared.lastTrack = { name: track.name ?? "Spotify", artists: track.artists?.map((a: any) => a.name).join(", ") ?? "", art };
    showIsland({
        left: art ?? "🎵",
        square: !!art,
        title: track.name ?? "Spotify",
        sub: track.artists?.map((a: any) => a.name).join(", ") ?? "",
        right: "wave",
        time: 5000
    });
}

/* ------------------------------ Liquid Glass ------------------------------ */

const GLASS_TARGETS = 'button, [role="button"], [role="tab"], [role="menuitem"], a[href], [data-list-item-id], [class*="button_"]';
let glassEl: HTMLDivElement | null = null;
let glassTarget: HTMLElement | null = null;
let glassFrame = 0;
let glassMouse: { x: number; y: number; t: EventTarget | null; } | null = null;

function glassUpdate() {
    glassFrame = 0;
    if (!glassEl || !glassMouse) return;

    const from = glassMouse.t instanceof Element ? glassMouse.t : null;
    let el = from?.closest<HTMLElement>(GLASS_TARGETS) ?? null;
    if (el?.closest('#apple-glass, #apple-island, #apple-traffic, .apple-banner, [class*="channelTextArea"], [data-list-item-id^="guildsnav___"]')) el = null;
    // no Liquid Glass on the Shop or in purchase windows (they animate a lot by themselves)
    if (el && (isShopPage() || el.closest('[class*="collectible"], [class*="shop"], [class*="premium"], [class*="purchase"], [class*="checkout"]'))) el = null;

    const r = el?.getBoundingClientRect();
    // skip tiny things and big areas (whole messages, panels)
    if (!el || !r || r.width < 18 || r.height < 14 || r.width > 520 || r.height > 140) {
        glassEl.classList.remove("on");
        glassTarget = null;
        return;
    }

    if (el !== glassTarget) {
        glassTarget = el;
        const cs = getComputedStyle(el);
        glassEl.style.borderRadius = cs.borderRadius !== "0px" ? cs.borderRadius : "10px";
    }
    glassEl.style.left = `${r.left}px`;
    glassEl.style.top = `${r.top}px`;
    glassEl.style.width = `${r.width}px`;
    glassEl.style.height = `${r.height}px`;
    glassEl.style.setProperty("--x", `${glassMouse.x - r.left}px`);
    glassEl.style.setProperty("--y", `${glassMouse.y - r.top}px`);
    glassEl.classList.add("on");
}

function glassMove(e: PointerEvent) {
    glassMouse = { x: e.clientX, y: e.clientY, t: e.target };
    if (!glassFrame) glassFrame = requestAnimationFrame(glassUpdate);
}

function startGlass() {
    glassEl = document.createElement("div");
    glassEl.id = "apple-glass";
    document.body.appendChild(glassEl);

    const down = () => glassEl?.classList.add("press");
    const up = () => glassEl?.classList.remove("press");
    const hide = () => { glassEl?.classList.remove("on"); glassTarget = null; };
    const onScroll = () => { if (glassMouse && !glassFrame) glassFrame = requestAnimationFrame(glassUpdate); };

    document.addEventListener("pointermove", glassMove, { passive: true });
    document.addEventListener("pointerdown", down, { passive: true });
    document.addEventListener("pointerup", up, { passive: true });
    document.addEventListener("pointerleave", hide);
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    cleanups.push(() => {
        document.removeEventListener("pointermove", glassMove);
        document.removeEventListener("pointerdown", down);
        document.removeEventListener("pointerup", up);
        document.removeEventListener("pointerleave", hide);
        document.removeEventListener("scroll", onScroll, { capture: true });
        if (glassFrame) cancelAnimationFrame(glassFrame);
        glassEl?.remove(); glassEl = null;
    });
}

/* --------------------------------- Plugin --------------------------------- */

export default definePlugin({
    name: "AppleUI",
    description: "macOS / iMessage style: traffic lights on the left, Dock, Spotlight, Delivered, typing bubble, right-aligned messages, banners, message animation, Dynamic Island, Liquid Glass hover",
    authors: [{ name: "OnlyAndOneJosh", id: 0n }],
    dependencies: ["ThemeAttributes"],
    enabledByDefault: true,
    settings,

    flux: {
        // switching accounts: load that account's own tabs
        CONNECTION_OPEN() { if (settings.store.menuBarStyle !== "menus") setTimeout(loadTabs, 300); },
        MESSAGE_CREATE(e: any) {
            if ((settings.store.messageAnim || settings.store.effects) && e?.channelId === SelectedChannelStore.getChannelId()) rememberFresh(e.message);
            if (e?.optimistic && e.message?.author?.id === UserStore.getCurrentUser()?.id) playSound("sent");
            onMessageCreate(e);
        },
        TYPING_START(e: any) { islandFlux.TYPING_START(e); },
        VOICE_STATE_UPDATES(e: any) {
            islandFlux.VOICE_STATE_UPDATES(e);
            const me = UserStore.getCurrentUser()?.id;
            if (e?.voiceStates?.some((v: any) => v.userId === me)) setTimeout(refreshLive, 50);
        },
        AUDIO_TOGGLE_SELF_MUTE() {
            const chanId = SelectedChannelStore.getVoiceChannelId();
            const st: any = chanId && VoiceStateStore.getVoiceStateForChannel(chanId);
            if (st && !settings.store.replaceDiscordSounds) playSound(st.mute || st.selfMute ? "unmute" : "mute");
            islandFlux.AUDIO_TOGGLE_SELF_MUTE();
            refreshControlCenter();
        },
        AUDIO_TOGGLE_SELF_DEAF() { islandFlux.AUDIO_TOGGLE_SELF_DEAF(); refreshControlCenter(); },
        SPOTIFY_PLAYER_STATE(e: any) { onSpotify(e); },
        CHANNEL_SELECT() { setTimeout(onTabNavigate, 0); }
    },

    start() {
        // one-time "make it smooth" update: Liquid Glass (a blur that follows the mouse) is the heaviest effect,
        // so it is turned off once; you can turn it back on in AppleUI settings
        if (!settings.store.smoothMigrated) {
            settings.store.smoothMigrated = true;
            settings.store.liquidGlass = false;
        }
        const s = settings.store;
        const perf = !!s.performanceMode;
        let css = CSS_BANNER;
        if (s.trafficLights) css += CSS_TRAFFIC;
        if (s.dock) css += CSS_DOCK;
        if (s.spotlight) css += CSS_SPOTLIGHT;
        if (s.delivered) css += CSS_DELIVERED;
        if (s.typingBubble) css += CSS_TYPING;
        if (s.rightAlign) css += CSS_RIGHT;
        if (s.messageAnim) css += CSS_MSG_ANIM;
        if (s.island) css += CSS_ISLAND;
        if (s.liquidGlass) css += CSS_GLASS;

        styleEl = document.createElement("style");
        styleEl.id = "apple-ui-css";
        styleEl.textContent = css;
        document.head.appendChild(styleEl);

        if (s.trafficLights) startTraffic();
        if (s.dock && !perf) startDock();
        if (s.delivered) startDelivered();
        if ((s.messageAnim || s.effects) && !perf) startMsgAnim();
        if (s.island) startIsland();
        if (s.liquidGlass && !perf) startGlass();

        // On the Shop, turn off blur (it has dozens of animated cards, blur behind each one makes it stutter)
        cleanups.push(addStyle(`body.apple-shop * { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }`));
        const shopTimer = every(() => document.body.classList.toggle("apple-shop", isShopPage()), 1000);
        cleanups.push(() => { clearInterval(shopTimer); document.body.classList.remove("apple-shop"); });

        // Performance mode: no blur and no animations anywhere
        if (perf) {
            document.body.classList.add("apple-perf");
            cleanups.push(addStyle(CSS_PERF));
            cleanups.push(() => document.body.classList.remove("apple-perf"));
        }

        // Settings → Sounds tab
        if (!SettingsPlugin.customEntries.some(e => e.key === "applecord_sounds")) {
            SettingsPlugin.customEntries.push({ key: "applecord_sounds", title: "Sounds", Component: SoundsTab, Icon: SpeakerIcon });
        }
        cleanups.push(() => {
            const i = SettingsPlugin.customEntries.findIndex(e => e.key === "applecord_sounds");
            if (i !== -1) SettingsPlugin.customEntries.splice(i, 1);
        });
        cleanups.push(startDiscordSounds());
        cleanups.push(startDebugShortcut());
        cleanups.push(onAdded(nodes => nodes.forEach(clearSpotlightFrame)));
        startDesktopNotifications(); // normally already done by AppleBoot at startup

        // macOS / iMessage extras
        cleanups.push(startControlCenter());
        onFocusChange(() => islandIdle());
        if (s.focus) islandIdle();
        if (s.notificationCenter) cleanups.push(startNotificationCenter());
        if (s.launchpad) cleanups.push(startLaunchpad());
        if (s.menuBar) {
            const tabsMode = s.menuBarStyle !== "menus";
            cleanups.push(startMenuBar(!tabsMode));
            if (tabsMode) cleanups.push(startTabBar());
        }
        if (s.quickLook) cleanups.push(startQuickLook());
        if (s.tapbacks) cleanups.push(startTapbacks());
        if (s.effects && !perf) cleanups.push(startEffects());
        if (s.systemSettings) cleanups.push(startSystemSettings());
        if (s.iosIcons) cleanups.push(startIosIcons());
        if (s.macTooltips) cleanups.push(startMacTooltips());
        if (s.sheets) cleanups.push(startSheets());
        if (s.contactCards) cleanups.push(startContactCards());
        if (s.imessageInput) cleanups.push(startIMessageInput());
        if (s.homeLogo) cleanups.push(startHomeLogo());
        if (s.userCard && !perf) cleanups.push(startUserCard());
    },

    stop() {
        cleanups.splice(0).forEach(fn => { try { fn(); } catch { } });
        styleEl?.remove(); styleEl = null;
        trafficEl?.remove(); trafficEl = null;
        bannerBox?.remove(); bannerBox = null;
        islandEl?.remove(); islandEl = null;
    }
});
