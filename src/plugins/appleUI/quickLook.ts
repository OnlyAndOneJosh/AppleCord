/*
 * Quick Look - hover an image or video in chat and press Space to preview it.
 */

import { playSound } from "./sounds";
import { addStyle, el, isTyping, shared } from "./util";

let hovered: HTMLImageElement | HTMLVideoElement | null = null;
let overlay: HTMLDivElement | null = null;

const CSS = `
#apple-ql {
    position: fixed; inset: 0; z-index: 100005;
    background: hsl(0 0% 0% / .45);
    display: flex; align-items: center; justify-content: center;
    animation: qlFade .2s ease-out;
}
#apple-ql.out { animation: qlFadeOut .18s ease-in forwards; }
@keyframes qlFade { from { opacity: 0; } to { opacity: 1; } }
@keyframes qlFadeOut { to { opacity: 0; } }
#apple-ql .ql-win {
    max-width: 88vw; max-height: 88vh; display: flex; flex-direction: column;
    border-radius: 14px; overflow: hidden;
    background: hsl(0 0% 12% / .85); backdrop-filter: blur(30px);
    border: 1px solid hsl(0 0% 100% / .1);
    box-shadow: 0 30px 80px hsl(0 0% 0% / .6);
    animation: qlZoom .28s cubic-bezier(.2,.9,.3,1.15);
}
@keyframes qlZoom { from { transform: scale(.8); opacity: 0; } to { transform: none; opacity: 1; } }
#apple-ql .ql-bar {
    height: 34px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; position: relative;
    color: #fff; font: 600 13px var(--font-primary); padding: 0 80px;
    background: hsl(0 0% 20% / .7); border-bottom: 1px solid hsl(0 0% 100% / .08);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
#apple-ql .ql-close {
    position: absolute; left: 12px; top: 10px; width: 13px; height: 13px; border-radius: 50%;
    background: #ff5f57; border: none; padding: 0; cursor: pointer;
}
#apple-ql .ql-media { max-width: 88vw; max-height: calc(88vh - 34px); object-fit: contain; display: block; }
`;

function fullUrl(src: string) {
    try {
        const u = new URL(src);
        ["width", "height", "quality"].forEach(p => u.searchParams.delete(p));
        if (u.searchParams.get("format") === "webp") u.searchParams.delete("format");
        return u.toString();
    } catch { return src; }
}

function fileName(url: string) {
    try { return decodeURIComponent(new URL(url).pathname.split("/").pop() || "Preview"); } catch { return "Preview"; }
}

function close() {
    if (!overlay) return;
    const o = overlay;
    overlay = null;
    shared.popovers.delete(close);
    o.classList.add("out");
    o.querySelector("video")?.pause();
    setTimeout(() => o.remove(), 180);
}

function open(media: HTMLImageElement | HTMLVideoElement) {
    const src = media instanceof HTMLVideoElement
        ? (media.currentSrc || media.src || media.querySelector("source")?.src || "")
        : fullUrl(media.currentSrc || media.src);
    if (!src) return;

    overlay = el("div");
    overlay.id = "apple-ql";
    const win = el("div", "ql-win");
    const bar = el("div", "ql-bar", fileName(src));
    const x = el("button", "ql-close");
    x.onclick = close;
    bar.appendChild(x);

    let m: HTMLElement;
    if (media instanceof HTMLVideoElement) {
        const v = el("video", "ql-media");
        v.src = src;
        v.controls = true;
        v.autoplay = true;
        m = v;
    } else {
        const i = el("img", "ql-media");
        i.src = src;
        i.onerror = () => { if (i.src !== media.src) i.src = media.src; };
        m = i;
    }
    win.append(bar, m);
    overlay.appendChild(win);
    overlay.onclick = e => { if (e.target === overlay) close(); };
    document.body.appendChild(overlay);
    shared.popovers.add(close);
    playSound("open");
}

const MEDIA = '[id^="message-accessories-"] img, [id^="message-accessories-"] video, [class*="imageWrapper"] img, [class*="mosaicItem"] img';

function onOver(e: MouseEvent) {
    const t = e.target as HTMLElement;
    const m = t?.closest?.(MEDIA) as HTMLImageElement | HTMLVideoElement | null;
    // small things like emoji and avatars are not worth a preview
    hovered = m && m.getBoundingClientRect().width >= 60 ? m : (t?.closest?.('[id^="message-accessories-"]') ? hovered : null);
}

function onKey(e: KeyboardEvent) {
    if (e.code !== "Space" || e.repeat) return;
    if (overlay) { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (!hovered || isTyping() || !document.contains(hovered)) return;
    e.preventDefault();
    e.stopPropagation();
    open(hovered);
}

function onEsc(e: KeyboardEvent) {
    if (e.key === "Escape" && overlay) { e.preventDefault(); e.stopPropagation(); close(); }
}

export function startQuickLook() {
    const remove = addStyle(CSS);
    document.addEventListener("mouseover", onOver, { passive: true });
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("keydown", onEsc, true);
    return () => {
        document.removeEventListener("mouseover", onOver);
        document.removeEventListener("keydown", onKey, true);
        document.removeEventListener("keydown", onEsc, true);
        close();
        remove();
    };
}
