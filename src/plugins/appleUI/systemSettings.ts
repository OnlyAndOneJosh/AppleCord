/*
 * Discord's settings sidebar styled like macOS System Settings:
 * every entry gets a colored rounded-square icon, the selected one a blue pill.
 */

import { addStyle } from "./util";

// label (lower case, start of the text) -> icon color
const COLORS: [RegExp, string][] = [
    [/^my account|^account/, "#0a84ff"],
    [/^profile/, "#5e5ce6"],
    [/^content|^privacy|^data/, "#0a84ff"],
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
.apple-st {
    border-radius: 8px !important;
    transition: background .15s;
}
.apple-st svg:first-of-type {
    background: var(--apple-st, #8e8e93);
    color: #fff !important;
    border-radius: 6px;
    padding: 3px;
    box-sizing: content-box;
    width: 15px !important; height: 15px !important;
    box-shadow: inset 0 1px 0 hsl(0 0% 100% / .25);
}
.apple-st svg:first-of-type * { fill: #fff; }
.apple-st[aria-selected="true"], .apple-st[class*="selected"] {
    background: #0a84ff !important;
    color: #fff !important;
}
.apple-st[aria-selected="true"] *, .apple-st[class*="selected"] * { color: #fff !important; }
`;

function colorFor(label: string) {
    const l = label.trim().toLowerCase();
    for (const [re, c] of COLORS) if (re.test(l)) return c;
    return "#8e8e93";
}

function scan() {
    // settings sidebars are lists with many tabs
    document.querySelectorAll<HTMLElement>('[role="tab"]:not(.apple-st)').forEach(tab => {
        const list = tab.closest('[role="tablist"], nav, [class*="sidebar"]');
        if (!list || list.querySelectorAll('[role="tab"]').length < 6) return;
        tab.classList.add("apple-st");
        tab.style.setProperty("--apple-st", colorFor(tab.textContent ?? ""));
    });
}

export function startSystemSettings() {
    const remove = addStyle(CSS);
    let queued = false;
    const obs = new MutationObserver(() => {
        if (queued) return;
        queued = true;
        setTimeout(() => { queued = false; scan(); }, 150);
    });
    obs.observe(document.body, { childList: true, subtree: true });
    scan();
    return () => { obs.disconnect(); remove(); };
}
