/*
 * Mac Discord style toolbar next to the traffic lights:
 *   ← →  🔍  [ (avatar) Josh  ✕ ] [ # general ] +
 * Tabs work like in a browser: the active tab follows where you go,
 * "+" opens a new tab on Friends, ✕ closes a tab.
 */

import * as DataStore from "@api/DataStore";
import { ChannelStore, FluxDispatcher, GuildStore, IconUtils, NavigationRouter, SelectedChannelStore, SelectedGuildStore, UserStore } from "@webpack/common";

import { addStyle, afterTrafficLights, avatarUrl, el, hideUnderTrafficLights, titleBarCenter, every } from "./util";

interface Tab { path: string; }

const STORE_KEY = "AppleCord_tabs";
/** every account keeps its own tabs (another account can't open the first one's DMs) */
const storeKey = () => `${STORE_KEY}_${UserStore.getCurrentUser()?.id ?? "x"}`;
let loadedFor = "";
let tabs: Tab[] = [];
let active = 0;
let root: HTMLDivElement | null = null;
let tabsEl: HTMLDivElement | null = null;
let placeTimer: any = null;
let switching = false; // true while we move to another tab ourselves

const CSS = `
/* Discord's own title bar content (some accounts get Discord's native tabs, back/forward, search and title there):
   AppleCord's tab bar replaces all of it, so it is hidden; the window buttons stay */
[class*="bar_"]:has([class*="winButton"]) > :not([class*="winButton"]):not(:has([class*="winButton"])) { visibility: hidden !important; }
[class*="bar_"] [class*="leading_"], [class*="bar_"] [class*="title_"], [class*="bar_"] [role="tablist"] { visibility: hidden !important; }

#apple-tabbar {
    position: fixed; z-index: 100001; height: 30px;
    display: flex; align-items: center; gap: 6px;
    -webkit-app-region: no-drag; user-select: none;
    font: 14px var(--font-primary); color: hsl(0 0% 100% / .9);
    max-width: calc(50vw - 40px);
}
#apple-tabbar .tb-btn {
    width: 30px; height: 30px; border-radius: 8px; border: none; background: transparent; color: hsl(0 0% 100% / .85);
    display: flex; align-items: center; justify-content: center; cursor: default; flex-shrink: 0;
}
#apple-tabbar .tb-btn:hover { background: hsl(0 0% 100% / .1); }
#apple-tabbar .tb-btn:active { background: hsl(0 0% 100% / .16); }
#apple-tabbar .tb-btn svg { width: 18px; height: 18px; }
#apple-tabbar .tb-tabs { display: flex; gap: 6px; min-width: 0; overflow: hidden; margin-left: 6px; }
#apple-tabbar .tb-tab {
    display: flex; align-items: center; gap: 9px; height: 30px; padding: 0 10px 0 7px;
    min-width: 90px; max-width: 230px; flex: 0 1 230px;
    border-radius: 9px; background: hsl(0 0% 100% / .045); border: 1px solid transparent;
    cursor: default; position: relative; transition: background .15s, border-color .15s;
}
#apple-tabbar .tb-tab.new { animation: tbTabIn .25s cubic-bezier(.2,.9,.3,1.1); }
@keyframes tbTabIn { from { opacity: 0; transform: scale(.9); } to { opacity: 1; transform: none; } }
#apple-tabbar .tb-tab:hover { background: hsl(0 0% 100% / .08); }
#apple-tabbar .tb-tab.active { background: hsl(0 0% 100% / .1); border-color: hsl(0 0% 100% / .06); }
#apple-tabbar .tb-ic { width: 20px; height: 20px; border-radius: 50%; object-fit: cover; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center; font-size: 13px; color: hsl(0 0% 100% / .7); }
#apple-tabbar .tb-ic.sq { border-radius: 6px; }
#apple-tabbar .tb-name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1; font-weight: 500; }
#apple-tabbar .tb-x {
    width: 18px; height: 18px; border-radius: 5px; display: flex; align-items: center; justify-content: center;
    font-size: 11px; opacity: 0; flex-shrink: 0; color: hsl(0 0% 100% / .7);
}
#apple-tabbar .tb-tab:hover .tb-x { opacity: 1; }
#apple-tabbar .tb-x:hover { background: hsl(0 0% 100% / .15); }
`;

const ICONS = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>',
    fwd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>'
};

/** where you are right now - Discord keeps this in the address, like a website */
function currentPath() {
    const p = location.pathname;
    if (p && p !== "/" && !p.startsWith("/login")) return p;
    const ch = SelectedChannelStore.getChannelId();
    const g = SelectedGuildStore.getGuildId();
    if (!ch) return g ? `/channels/${g}` : "/channels/@me";
    return `/channels/${g ?? "@me"}/${ch}`;
}

const PAGES: Record<string, [string, string]> = {
    "message-requests": ["Message Requests", "✉️"],
    "shop": ["Shop", "🛍️"],
    "store": ["Nitro", "✨"],
    "discovery": ["Discover", "🧭"],
    "guild-discovery": ["Discover", "🧭"],
    "quest-home": ["Quests", "🎯"],
    "activities": ["Activities", "🎮"],
    "library": ["Library", "📚"]
};

/** name + icon for a path */
function describe(path: string): { name: string; icon: string; square?: boolean; } {
    const parts = path.split("/");
    if (parts[1] !== "channels") {
        const [name, icon] = PAGES[parts[1]] ?? [parts[1] ? parts[1][0].toUpperCase() + parts[1].slice(1).replace(/-/g, " ") : "Discord", "💬"];
        return { name, icon };
    }
    const [, , g, ch] = parts;
    if (!ch) {
        if (g === "@me") return { name: "Friends", icon: "👋" };
        const guild: any = GuildStore.getGuild(g);
        return { name: guild?.name ?? "Server", icon: guild?.icon ? IconUtils.getGuildIconURL({ id: guild.id, icon: guild.icon, size: 32 }) ?? "#" : "#", square: true };
    }
    const channel: any = ChannelStore.getChannel(ch);
    if (!channel) return { name: "Chat", icon: "💬" };
    if (channel.type === 1) {
        const u: any = UserStore.getUser(channel.recipients?.[0] ?? channel.rawRecipients?.[0]?.id);
        return { name: u?.globalName ?? u?.global_name ?? u?.username ?? "Direct Message", icon: u ? avatarUrl(u) : "💬" };
    }
    if (channel.type === 3) {
        const names = (channel.recipients ?? []).map((id: string) => (UserStore.getUser(id) as any)?.username).filter(Boolean);
        return { name: channel.name || names.join(", ") || "Group", icon: "👥" };
    }
    const guild: any = GuildStore.getGuild(channel.guild_id);
    const icon = guild?.icon ? IconUtils.getGuildIconURL({ id: guild.id, icon: guild.icon, size: 32 }) : null;
    return { name: (channel.type === 2 ? "🔊 " : "# ") + channel.name, icon: icon ?? "#", square: true };
}

function save() {
    if (loadedFor !== storeKey()) return; // account just changed; never write one account's tabs into another's
    DataStore.set(storeKey(), { tabs, active }).catch(() => { });
}

function go(i: number) {
    active = i;
    const t = tabs[i];
    if (t && t.path !== currentPath()) {
        switching = true;
        NavigationRouter.transitionTo(t.path);
        setTimeout(() => { switching = false; }, 150);
    }
    render();
    save();
}

function closeTab(i: number) {
    if (tabs.length <= 1) return;
    tabs.splice(i, 1);
    if (active >= tabs.length) active = tabs.length - 1;
    else if (i < active) active--;
    go(active);
}

/** "+" opens a new tab on the Friends page, like Discord for Mac; where you go next stays in that tab */
function newTab() {
    tabs.splice(active + 1, 0, { path: "/channels/@me" });
    go(active + 1);
}

/**
 * Updates the tabs in place: only what changed is touched, so switching servers doesn't
 * rebuild every tab (that replayed the pop-in animation and reloaded the icons = flicker).
 */
function render() {
    if (!tabsEl) return;
    const nodes = tabsEl.children as HTMLCollectionOf<HTMLElement>;
    while (nodes.length > tabs.length) nodes[nodes.length - 1].remove();

    tabs.forEach((t, i) => {
        let tab = nodes[i];
        if (!tab) {
            tab = el("div", "tb-tab new");
            const x = el("div", "tb-x", "✕");
            x.title = "Close Tab";
            tab.append(el("div", "tb-ic"), el("div", "tb-name"), x);
            tab.addEventListener("animationend", () => tab.classList.remove("new"), { once: true });
            tabsEl!.appendChild(tab);
        }
        // handlers use the current index
        const x = tab.lastElementChild as HTMLElement;
        x.onclick = e => { e.stopPropagation(); closeTab(i); };
        x.style.display = tabs.length <= 1 ? "none" : "";
        tab.onclick = () => go(i);
        tab.onauxclick = e => { if (e.button === 1) closeTab(i); };
        tab.classList.toggle("active", i === active);

        if (tab.dataset.path === t.path) return;   // nothing else changed
        tab.dataset.path = t.path;
        const d = describe(t.path);
        const oldIc = tab.firstElementChild as HTMLElement;
        const isImg = /^https?:/.test(d.icon);
        if (isImg && oldIc instanceof HTMLImageElement) {
            if (oldIc.src !== d.icon) oldIc.src = d.icon;
            oldIc.className = "tb-ic" + (d.square ? " sq" : "");
        } else {
            let ic: HTMLElement;
            if (isImg) { const img = el("img", "tb-ic" + (d.square ? " sq" : "")); img.decoding = "async"; img.src = d.icon; ic = img; }
            else ic = el("div", "tb-ic", d.icon);
            oldIc.replaceWith(ic);
        }
        const name = tab.children[1] as HTMLElement;
        if (name.textContent !== d.name) name.textContent = d.name;
        tab.title = d.name;
    });
}

/** called when you navigate somewhere: the active tab follows */
export function onTabNavigate() {
    if (!root || switching) return;
    if (loadedFor !== storeKey()) { loadTabs(); return; }
    const p = currentPath();
    // the tab you are on follows you (it never jumps to another tab with the same chat)
    if (tabs[active]) tabs[active].path = p;
    else { tabs.push({ path: p }); active = tabs.length - 1; }
    render();
    save();
}

/** opens Discord's "Find or start a conversation" box (the same as Ctrl+K) */
function openQuickSwitcher() {
    try { FluxDispatcher.dispatch({ type: "QUICKSWITCHER_SHOW", query: "", queryMode: null } as any); } catch { }
    // if that didn't open it, press Ctrl+K for the user
    setTimeout(() => {
        if (document.querySelector('[class*="quickswitcher"]')) return;
        const opts: KeyboardEventInit = { key: "k", code: "KeyK", keyCode: 75, which: 75, ctrlKey: true, bubbles: true, cancelable: true };
        (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", opts));
        window.dispatchEvent(new KeyboardEvent("keydown", opts));
    }, 150);
}

/** loads this account's tabs; called at start and when you switch accounts */
export function loadTabs() {
    const key = storeKey();
    if (key === loadedFor) return;
    loadedFor = key;
    tabsEl?.replaceChildren();
    DataStore.get(key).then((saved: any) => {
        if (saved?.tabs?.length) {
            tabs = saved.tabs;
            active = Math.min(saved.active ?? 0, tabs.length - 1);
        } else {
            tabs = [{ path: currentPath() }];
            active = 0;
        }
        onTabNavigate();
        place();
    }).catch(() => { tabs = [{ path: currentPath() }]; onTabNavigate(); });
}

function place() {
    if (!root) return;
    hideUnderTrafficLights(root);
    root.style.top = `${Math.max(1, titleBarCenter() - 15)}px`;
    root.style.left = `${afterTrafficLights()}px`;
}

function btn(svg: string, title: string, fn: () => void) {
    const b = el("button", "tb-btn");
    b.innerHTML = svg; // fixed SVG icons defined above
    b.title = title;
    b.onclick = fn;
    return b;
}

function onKey(e: KeyboardEvent) {
    if (!e.ctrlKey || e.altKey) return;
    if (e.key === "t" && !e.shiftKey) { e.preventDefault(); newTab(); }
    else if (e.key === "w" && !e.shiftKey && tabs.length > 1) { e.preventDefault(); closeTab(active); }
    else if (e.key === "Tab") {
        e.preventDefault();
        go((active + (e.shiftKey ? tabs.length - 1 : 1)) % tabs.length);
    }
}

export function startTabBar() {
    const remove = addStyle(CSS);
    root = el("div");
    root.id = "apple-tabbar";
    tabsEl = el("div", "tb-tabs");
    root.append(
        btn(ICONS.back, "Back", () => history.back()),
        btn(ICONS.fwd, "Forward", () => history.forward()),
        btn(ICONS.search, "Find or start a conversation (Ctrl+K)", openQuickSwitcher),
        tabsEl,
        btn(ICONS.plus, "New Tab (Ctrl+T)", newTab)
    );
    document.body.appendChild(root);

    loadTabs();

    place();
    placeTimer = every(place, 2000);
    let lastPath = location.pathname;
    const pathTimer = every(() => {
        if (location.pathname !== lastPath) { lastPath = location.pathname; onTabNavigate(); }
    }, 400);
    window.addEventListener("resize", place);
    document.addEventListener("keydown", onKey, true);

    return () => {
        clearInterval(placeTimer);
        clearInterval(pathTimer);
        window.removeEventListener("resize", place);
        document.removeEventListener("keydown", onKey, true);
        root?.remove(); root = null; tabsEl = null;
        remove();
    };
}
