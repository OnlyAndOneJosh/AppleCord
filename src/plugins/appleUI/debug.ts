/*
 * "Save debug info": writes a description of Discord's layout (no messages) to a file
 * so the AppleCord developer can see Discord's current class names.
 * Shortcut: Ctrl+Alt+Shift+D (works while the search window is open too).
 */

import { PluginNative } from "@utils/types";
import { showToast } from "@webpack/common";

function describe(el: Element, depth = 0, maxDepth = 6, out: string[] = []) {
    if (depth > maxDepth || out.length > 4000) return out;
    const h = el as HTMLElement;
    const cs = getComputedStyle(h);
    const r = h.getBoundingClientRect();
    const attrs = ["id", "role", "aria-label", "data-list-item-id", "type"]
        .map(a => h.getAttribute?.(a) ? `${a}="${h.getAttribute(a)!.slice(0, 60)}"` : "").filter(Boolean).join(" ");
    out.push(`${"  ".repeat(depth)}<${el.tagName.toLowerCase()} class="${(h.getAttribute("class") ?? "").slice(0, 200)}" ${attrs}> ` +
        `[${Math.round(r.width)}x${Math.round(r.height)} bg=${cs.backgroundColor} radius=${cs.borderRadius} pos=${cs.position} anim=${cs.animationName} trans=${cs.transitionProperty}]`);
    for (const c of Array.from(el.children)) describe(c, depth + 1, maxDepth, out);
    return out;
}

function ancestors(el: Element | null) {
    const out: string[] = [];
    while (el && el !== document.body) {
        const h = el as HTMLElement; const cs = getComputedStyle(h); const r = h.getBoundingClientRect();
        out.push(`<${el.tagName.toLowerCase()} class="${(h.getAttribute("class") ?? "").slice(0, 200)}" role="${h.getAttribute("role") ?? ""}"> [${Math.round(r.width)}x${Math.round(r.height)} bg=${cs.backgroundColor} shadow=${cs.boxShadow.slice(0, 60)} border=${cs.border}]`);
        el = el.parentElement;
    }
    return out;
}

export async function saveDebug() {
    const parts: string[] = [`AppleCord debug ${new Date().toISOString()}  ${location.pathname.replace(/\d{6,}/g, "ID")}`];

    const bar = document.querySelector('[class*="bar_"]:has([class*="winButton"])') ?? document.querySelector('[class*="bar_"]');
    parts.push("\n===== TITLE BAR =====", ...(bar ? describe(bar, 0, 8).slice(0, 300) : ["not found"]));

    const nav = document.querySelector('[data-list-item-id^="guildsnav___"]')?.closest("nav");
    parts.push("\n===== SERVER LIST (first part) =====", ...(nav ? describe(nav, 0, 9).slice(0, 600) : ["not found"]));

    const qs = document.querySelector('[class*="quickswitcher"]');
    parts.push("\n===== SEARCH WINDOW: parents =====", ...(qs ? ancestors(qs) : ["not open"]));
    if (qs) parts.push("\n===== SEARCH WINDOW: inside =====", ...describe(qs, 0, 4).slice(0, 150));

    const ta = document.querySelector('[class*="channelTextArea"]');
    parts.push("\n===== MESSAGE BOX =====", ...(ta ? describe(ta, 0, 8).slice(0, 200) : ["not found"]));

    const panel = document.querySelector('section[aria-label="User area"], section[class*="panels"]');
    parts.push("\n===== ACCOUNT PANEL =====", ...(panel ? describe(panel, 0, 7).slice(0, 200) : ["not found"]));

    // no message text, names or ids beyond what is in class names / labels
    const text = parts.join("\n").replace(/\d{15,}/g, "ID");

    try {
        const Native = (VencordNative as any).pluginHelpers.AppleUI as PluginNative<typeof import("./native")>;
        const file = await Native.saveDebugSnapshot(text);
        showToast({ text: "AppleCord debug info saved: " + file });
    } catch {
        try { await navigator.clipboard.writeText(text); showToast({ text: "AppleCord debug info copied to clipboard" }); } catch { }
    }
}

function onKey(e: KeyboardEvent) {
    if (e.ctrlKey && e.altKey && e.shiftKey && e.code === "KeyD") {
        e.preventDefault();
        e.stopPropagation();
        saveDebug();
    }
}

export function startDebugShortcut() {
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
}
