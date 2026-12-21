/*
 * Discord's settings sidebar styled like macOS System Settings:
 * every entry gets a colored rounded-square icon, the selected one a blue pill.
 */

import { addStyle, onAdded } from "./util";

// label (lower case, start of the text) -> icon color
const COLORS: [RegExp, string][] = [
    [/^my account|^account/, "#0a84ff"],
    [/^profile/, "#5e5ce6"],
    [/^content|^privacy|^data|^messaging/, "#0a84ff"],
    [/^registered|^game overlay/, "#30d158"],
    [/^system/, "#8e8e93"],
    [/^phoenix/, "#ff9f0a"],
    [/^family/, "#30d158"],
    [/^authorized|^connections|^devices|^clips/, "#64d2ff"],
    [/^nitro|^server boost|^subscriptions|^gift|^billing|^shop/, "#ff375f"],
    [/^appearance|^accessibility/, "#3a3a3c"],
    [/^voice|^video/, "#ff453a"],
    [/^chat|^text/, "#30d158"],
    [/^notifications/, "#ff453a"],
    [/^keybinds/, "#8e8e93"],
    [/^language/, "#0a84ff"],
    [/^windows|^linux|^advanced|^streamer/, "#8e8e93"],
    [/^activity|^game/, "#30d158"],
    [/^applecord/, "#0a84ff"],
    [/^plugins/, "#bf5af2"],
    [/^themes/, "#ff9f0a"],
    [/^updater/, "#8e8e93"],
    [/^cloud/, "#64d2ff"],
    [/^backup/, "#30d158"],
    [/^what's new|^merch|^hypesquad/, "#ffd60a"],
    [/^log out/, "#ff453a"]
];

const CSS = `
.apple-settings-win {
    background: hsl(240 3% 8% / .78) !important;
    backdrop-filter: blur(28px) saturate(1.4) !important;
}

.apple-st {
    border-radius: 8px !important;
    transition: background .15s;
}
.apple-st svg:first-of-type {
    flex-shrink: 0;
    background: var(--apple-st, #8e8e93);
    color: #fff !important;
    border-radius: 6px;
    padding: 3px;
    box-sizing: content-box;
    width: 15px !important; height: 15px !important;
    box-shadow: inset 0 1px 0 hsl(0 0% 100% / .25);
}
.apple-st svg:first-of-type * { fill: #fff; }
.apple-st[aria-selected="true"], .apple-st[aria-current="page"], .apple-st[class*="selected"] {
    background: #0a84ff !important;
    color: #fff !important;
}
.apple-st[aria-selected="true"] *, .apple-st[aria-current="page"] *, .apple-st[class*="selected"] * { color: #fff !important; }
`;

function colorFor(label: string) {
    const l = label.trim().toLowerCase();
    for (const [re, c] of COLORS) if (re.test(l)) return c;
    return "#8e8e93";
}

/** finds the settings sidebar: the scroll area that holds our "AppleCord Settings" header */
function findSidebar(): HTMLElement | null {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: n => n.nodeValue?.trim() === "AppleCord Settings" ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP
    });
    const text = walker.nextNode();
    if (!text?.parentElement) return null;
    return text.parentElement.closest<HTMLElement>('[class*="scroller"], nav, [class*="sidebar"]');
}

/** the clickable row an icon belongs to (about 28-52 px tall and wide) */
function rowOf(svg: SVGElement, sidebar: HTMLElement): HTMLElement | null {
    let e: HTMLElement | null = svg.parentElement;
    while (e && e !== sidebar) {
        const r = e.getBoundingClientRect();
        if (r.height >= 26 && r.height <= 52 && r.width >= 140) return e;
        e = e.parentElement;
    }
    return null;
}

function scan() {
    const sidebar = findSidebar();
    if (!sidebar) return;
    // the settings window itself: frosted, so the chat behind it doesn't show through the text
    const win = sidebar.closest<HTMLElement>('[role="dialog"]') ?? sidebar.closest<HTMLElement>('[class*="layer_"]');
    win?.classList.add("apple-settings-win");
    sidebar.querySelectorAll<SVGElement>("svg").forEach(svg => {
        const row = rowOf(svg, sidebar);
        if (!row || row.classList.contains("apple-st") || row.querySelector("input")) return;
        // only the row's own first icon
        if (row.querySelector("svg") !== svg) return;
        const label = (row.textContent ?? "").trim();
        if (!label || label.length > 40) return;
        row.classList.add("apple-st");
        row.style.setProperty("--apple-st", colorFor(label));
    });
}

export function startSystemSettings() {
    const remove = addStyle(CSS);
    let timer: any = null;
    // only scan when something that looks like a settings screen changes
    const off = onAdded(nodes => {
        if (timer || !nodes.some(n => n.closest('[class*="layer"], [class*="sidebar"], [class*="standardSidebar"]'))) return;
        timer = setTimeout(() => { timer = null; scan(); }, 150);
    });
    scan();
    return () => { off(); clearTimeout(timer); remove(); };
}
