/*
 * macOS menu bar in Discord's title bar:
 *   AppleCord  File  Edit  View  Window  Help            [Control Center]  Wed 16 Dec 09:46
 */

import { toggleControlCenter, toggleFocus } from "./controlCenter";
import { openLaunchpad } from "./launchpad";
import { toggleNotificationCenter } from "./notificationCenter";
import { settings } from "./settings";
import { addStyle, afterTrafficLights, closePopovers, hideUnderTrafficLights, el, native, onOutside, openExternal, shared, titleBarCenter } from "./util";

interface Item { label?: string; key?: string; action?: () => void; sep?: true; }

let bar: HTMLDivElement | null = null;
let right: HTMLDivElement | null = null;
let menuEl: HTMLDivElement | null = null;
let openTitle: HTMLElement | null = null;
let stopOutside: (() => void) | null = null;
let clockTimer: any = null;
let placeTimer: any = null;

const CSS = `
/* Discord's own back / forward arrows in the title bar sit under the traffic lights - hide them,
   AppleCord's top bar has its own */
[class*="bar_"] [aria-label="Back"], [class*="bar_"] [aria-label="Forward"],
[class*="titleBar"] [aria-label="Back"], [class*="titleBar"] [aria-label="Forward"],
[class*="leading_"] [aria-label="Back"], [class*="leading_"] [aria-label="Forward"] {
    display: none !important;
}
#apple-menubar, #apple-menuright {
    position: fixed; z-index: 100001; height: 22px;
    display: flex; align-items: center; gap: 2px;
    -webkit-app-region: no-drag;
    font: 13px var(--font-primary); color: hsl(0 0% 100% / .9);
    user-select: none;
}
#apple-menubar .mb-title, #apple-menuright .mb-btn {
    padding: 2px 9px; border-radius: 5px; cursor: default; line-height: 18px; white-space: nowrap;
}
#apple-menubar .mb-title.app { font-weight: 700; }
#apple-menubar .mb-title.open, #apple-menubar .mb-title:hover,
#apple-menuright .mb-btn:hover, #apple-menuright .mb-btn.open { background: hsl(0 0% 100% / .16); }
#apple-menuright .mb-cc { font-size: 14px; }
#apple-menu {
    position: fixed; z-index: 100006; min-width: 230px; padding: 5px; border-radius: 10px;
    background: hsl(0 0% 16% / .78); backdrop-filter: blur(30px) saturate(1.7);
    border: 1px solid hsl(0 0% 100% / .12);
    box-shadow: 0 14px 40px hsl(0 0% 0% / .5), inset 0 1px 0 hsl(0 0% 100% / .1);
    font: 13px var(--font-primary); color: #fff;
    animation: mbIn .12s ease-out;
}
@keyframes mbIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
#apple-menu .mb-item { display: flex; justify-content: space-between; gap: 24px; padding: 4px 10px; border-radius: 5px; cursor: default; }
#apple-menu .mb-item:hover { background: #0a84ff; }
#apple-menu .mb-key { opacity: .5; }
#apple-menu .mb-item:hover .mb-key { opacity: .85; }
#apple-menu .mb-sep { height: 1px; background: hsl(0 0% 100% / .12); margin: 5px 8px; }
`;

function key(combo: string, code?: string) {
    // fires a keyboard shortcut in Discord, e.g. Ctrl+K
    const parts = combo.split("+");
    const k = parts.pop()!;
    const opts: KeyboardEventInit = {
        key: k, code: code ?? (k.length === 1 ? "Key" + k.toUpperCase() : k),
        ctrlKey: parts.includes("Ctrl"), shiftKey: parts.includes("Shift"), altKey: parts.includes("Alt"),
        bubbles: true, cancelable: true
    };
    (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", opts));
}

function exec(cmd: string) {
    try { document.execCommand(cmd); } catch { }
}

function clickLabel(...labels: string[]) {
    for (const l of labels) {
        const b = document.querySelector<HTMLElement>(`[aria-label="${l}"]`);
        if (b) { b.click(); return; }
    }
}

function menus(): Record<string, Item[]> {
    const s = settings.store;
    return {
        AppleCord: [
            { label: "About AppleCord", action: () => openExternal("https://github.com/OnlyAndOneJosh/AppleCord") },
            { sep: true },
            { label: "Settings…", key: "Ctrl+,", action: () => clickLabel("User Settings") },
            { sep: true },
            { label: s.focus ? "Turn Off Focus" : "Turn On Focus", action: toggleFocus },
            { sep: true },
            { label: "Hide AppleCord", action: () => native()?.window?.minimize() },
            { label: "Quit AppleCord", action: () => native()?.window?.close() }
        ],
        File: [
            { label: "Quick Switcher…", key: "Ctrl+K", action: () => key("Ctrl+k") },
            { label: "Search in Channel…", key: "Ctrl+F", action: () => key("Ctrl+f") },
            { sep: true },
            { label: "Mark Server as Read", key: "Esc", action: () => key("Shift+Escape", "Escape") },
            { label: "Upload a File…", action: () => clickLabel("Upload a File", "Upload a file or send invites") }
        ],
        Edit: [
            { label: "Undo", key: "Ctrl+Z", action: () => exec("undo") },
            { label: "Redo", key: "Ctrl+Y", action: () => exec("redo") },
            { sep: true },
            { label: "Cut", key: "Ctrl+X", action: () => exec("cut") },
            { label: "Copy", key: "Ctrl+C", action: () => exec("copy") },
            { label: "Paste", key: "Ctrl+V", action: () => exec("paste") },
            { label: "Select All", key: "Ctrl+A", action: () => exec("selectAll") }
        ],
        View: [
            ...(s.launchpad ? [{ label: "Launchpad", key: "F4", action: openLaunchpad }] : []),
            ...(s.notificationCenter ? [{ label: "Notification Center", action: () => toggleNotificationCenter() }] : []),
            ...(s.controlCenter ? [{ label: "Control Center", action: () => toggleControlCenter() }] : []),
            { sep: true },
            { label: "Toggle Member List", action: () => clickLabel("Hide Member List", "Show Member List") },
            { label: "Reload", key: "Ctrl+R", action: () => location.reload() }
        ],
        Window: [
            { label: "Minimize", action: () => native()?.window?.minimize() },
            { label: "Zoom", action: () => native()?.window?.maximize() },
            { sep: true },
            { label: "Close Window", action: () => native()?.window?.close() }
        ],
        Help: [
            { label: "AppleCord on GitHub", action: () => openExternal("https://github.com/OnlyAndOneJosh/AppleCord") },
            { label: "AppleCord Discord Server", action: () => openExternal("https://discord.gg/V858sh8MnH") },
            { label: "Report a Problem", action: () => openExternal("https://discord.gg/V858sh8MnH") },
            { sep: true },
            { label: "Discord Support", action: () => openExternal("https://support.discord.com") }
        ]
    };
}

function closeMenu() {
    menuEl?.remove();
    menuEl = null;
    openTitle?.classList.remove("open");
    openTitle = null;
    stopOutside?.();
    stopOutside = null;
    shared.popovers.delete(closeMenu);
}

function showMenu(title: HTMLElement, name: string) {
    closeMenu();
    closePopovers(closeMenu);
    const items = menus()[name];
    menuEl = el("div");
    menuEl.id = "apple-menu";
    for (const it of items) {
        if (it.sep) { menuEl.appendChild(el("div", "mb-sep")); continue; }
        const row = el("div", "mb-item");
        row.append(el("span", undefined, it.label!), el("span", "mb-key", it.key ?? ""));
        row.onclick = () => { closeMenu(); it.action?.(); };
        menuEl.appendChild(row);
    }
    const r = title.getBoundingClientRect();
    menuEl.style.left = `${r.left}px`;
    menuEl.style.top = `${r.bottom + 4}px`;
    document.body.appendChild(menuEl);
    openTitle = title;
    title.classList.add("open");
    shared.popovers.add(closeMenu);
    stopOutside = onOutside(menuEl, closeMenu, bar ? [bar] : undefined);
}

function place() {
    if (!bar || !right) return;
    hideUnderTrafficLights();
    const top = Math.max(2, titleBarCenter() - 11);
    bar.style.top = right.style.top = `${top}px`;
    bar.style.left = `${afterTrafficLights(12)}px`;
    right.style.right = settings.store.trafficLights ? "12px" : "150px";
}

function updateClock(c: HTMLElement) {
    const d = new Date();
    c.textContent = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })
        + "  " + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function startMenuBar(showMenus = true) {
    const remove = addStyle(CSS);

    bar = el("div");
    bar.id = "apple-menubar";
    if (!showMenus) bar.style.display = "none";
    for (const name of Object.keys(menus())) {
        const t = el("div", "mb-title" + (name === "AppleCord" ? " app" : ""), name);
        t.onmousedown = e => { e.stopPropagation(); openTitle === t ? closeMenu() : showMenu(t, name); };
        t.onmouseenter = () => { if (menuEl && openTitle !== t) showMenu(t, name); };
        bar.appendChild(t);
    }

    right = el("div");
    right.id = "apple-menuright";
    if (settings.store.controlCenter) {
        const cc = el("div", "mb-btn mb-cc", "◐");
        cc.title = "Control Center";
        cc.onclick = () => toggleControlCenter(cc);
        right.appendChild(cc);
    }
    const clock = el("div", "mb-btn");
    clock.title = "Notification Center";
    if (settings.store.notificationCenter) clock.onclick = () => toggleNotificationCenter(clock);
    right.appendChild(clock);
    updateClock(clock);
    clockTimer = setInterval(() => updateClock(clock), 10000);

    document.body.append(bar, right);
    place();
    placeTimer = setInterval(place, 2000);
    window.addEventListener("resize", place);

    return () => {
        closeMenu();
        clearInterval(clockTimer);
        clearInterval(placeTimer);
        window.removeEventListener("resize", place);
        bar?.remove(); bar = null;
        right?.remove(); right = null;
        remove();
    };
}
