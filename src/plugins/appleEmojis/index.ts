/*
 * AppleEmojis - AppleCord plugin
 * Replaces Discord's default emoji (Twemoji) with Apple emoji
 * in messages, reactions, autocomplete and the emoji picker.
 *
 * Part of AppleCord
 */

import definePlugin from "@utils/types";
import { findByPropsLazy } from "@webpack";

// Apple emoji from the emoji-datasource-apple package
const BASE = "https://cdn.jsdelivr.net/npm/emoji-datasource-apple@16.0.0/img/apple/64/";

const EmojiUtils = findByPropsLazy("convertNameToSurrogate");

// emoji -> Apple image URL (or null if Apple has none)
const cache = new Map<string, Promise<string | null>>();

function codes(emoji: string, keepFe0f: boolean) {
    return [...emoji]
        .map(c => c.codePointAt(0)!.toString(16))
        .filter(c => keepFe0f || c !== "fe0f")
        .join("-");
}

function tryLoad(url: string) {
    return new Promise<boolean>(resolve => {
        const img = new Image();
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = url;
    });
}

// emoji-datasource sometimes keeps fe0f in file names and sometimes not, so try both
function appleUrl(emoji: string): Promise<string | null> {
    let p = cache.get(emoji);
    if (p) return p;
    p = (async () => {
        const candidates = [...new Set([codes(emoji, true), codes(emoji, false)])];
        for (const c of candidates) {
            const url = `${BASE}${c}.png`;
            if (await tryLoad(url)) return url;
        }
        return null;
    })();
    cache.set(emoji, p);
    return p;
}

// --- messages, reactions, autocomplete: <img src="/assets/....svg" alt="😂"> ---
// some places (like the emoji info popout) use ":japanese_goblin:" instead of the emoji itself
function emojiOf(img: HTMLImageElement): string | null {
    const raw = img.alt || img.getAttribute("aria-label") || img.dataset.name || "";
    if (!raw) return null;
    const m = raw.match(/^:([\w+-]+?)(?:::skin-tone-\d)?:$/);
    if (m) {
        try { return EmojiUtils.convertNameToSurrogate(m[1]) || null; } catch { return null; }
    }
    // otherwise only real emoji characters (not plain text like "Nitro")
    return /[^\x00-\x7F]/.test(raw) ? raw : null;
}

async function fixImg(img: HTMLImageElement) {
    if (!img.src.includes("/assets/")) return;
    if (img.dataset.appleFailed === img.src) return;
    const emoji = emojiOf(img);
    if (!emoji) return;
    const original = img.src;
    const url = await appleUrl(emoji);
    if (!url) {
        img.dataset.appleFailed = original;
        return;
    }
    if (img.src === original) img.src = url;
}

// --- emoji picker: button [data-type="emoji"][data-name="joy"] with a sprite inside ---
async function fixPickerItem(btn: HTMLElement) {
    const name = btn.dataset.name;
    if (!name || btn.dataset.appleDone === name) return;

    let emoji: string | undefined;
    try {
        emoji = EmojiUtils.convertNameToSurrogate(name);
    } catch {
        return;
    }
    if (!emoji) return; // custom server emoji - leave alone

    const sprite = btn.querySelector<HTMLElement>('[class*="emojiSpriteImage"], [class*="sprite"]');
    if (!sprite) return;

    const url = await appleUrl(emoji);
    if (!url || btn.dataset.name !== name) return;

    sprite.style.setProperty("background-image", `url("${url}")`, "important");
    sprite.style.setProperty("background-size", "contain", "important");
    sprite.style.setProperty("background-position", "center", "important");
    sprite.style.setProperty("background-repeat", "no-repeat", "important");
    btn.dataset.appleDone = name;
}

function scan(root: ParentNode) {
    root.querySelectorAll<HTMLImageElement>('img[src*="/assets/"]').forEach(fixImg);
    root.querySelectorAll<HTMLElement>('[data-type="emoji"][data-name]').forEach(fixPickerItem);
}

let observer: MutationObserver | null = null;

export default definePlugin({
    name: "AppleEmojis",
    description: "Replaces Discord emoji with Apple emoji (messages, reactions and the emoji picker)",
    authors: [{ name: "OnlyAndOneJosh", id: 0n }],
    enabledByDefault: true,

    start() {
        scan(document);
        observer = new MutationObserver(mutations => {
            for (const m of mutations) {
                if (m.type === "attributes") {
                    const el = m.target as HTMLElement;
                    if (el instanceof HTMLImageElement) fixImg(el);
                    else if (el.dataset?.type === "emoji") {
                        delete el.dataset.appleDone;
                        fixPickerItem(el);
                    }
                    continue;
                }
                m.addedNodes.forEach(n => {
                    if (!(n instanceof HTMLElement)) return;
                    if (n instanceof HTMLImageElement) fixImg(n);
                    else if (n.dataset.type === "emoji") fixPickerItem(n);
                    scan(n);
                });
            }
        });
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["src", "data-name"]
        });
    },

    stop() {
        observer?.disconnect();
        observer = null;
    }
});
