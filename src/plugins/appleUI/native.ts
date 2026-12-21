/*
 * AppleUI native side (runs in Discord's main process).
 * Shows macOS-style notification banners in the corner of the screen
 * instead of Windows toasts, even when Discord is minimized.
 */

import { RendererSettings } from "@main/settings";
import { BrowserWindow, IpcMainInvokeEvent, nativeImage, Notification, screen } from "electron";

const W = 372;
const H = 92;
const GAP = 8;
const open: BrowserWindow[] = [];

function esc(s: string) {
    return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

function page(title: string, body: string, icon: string) {
    const img = /^(https:\/\/|data:image\/)/.test(icon) ? `<img class="av" src="${esc(icon)}">` : `<div class="av ph">💬</div>`;
    return `<!doctype html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<style>
html,body{margin:0;background:transparent;overflow:hidden;font-family:-apple-system,"SF Pro Text","Inter","Segoe UI",sans-serif;-webkit-user-select:none;user-select:none}
.b{position:absolute;inset:4px;border-radius:18px;background:rgba(36,36,38,.94);border:1px solid rgba(255,255,255,.12);
box-shadow:inset 0 1px 0 rgba(255,255,255,.12);color:#fff;display:flex;gap:11px;padding:11px 13px;box-sizing:border-box;cursor:default;
animation:in .4s cubic-bezier(.2,.9,.3,1.15)}
.b.out{animation:out .3s ease-in forwards}
@keyframes in{from{opacity:0;transform:translateX(60px)}to{opacity:1;transform:none}}
@keyframes out{to{opacity:0;transform:translateX(60px)}}
.av{width:40px;height:40px;border-radius:30%;flex-shrink:0;object-fit:cover}
.ph{background:linear-gradient(#5e5ce6,#0a84ff);display:flex;align-items:center;justify-content:center;font-size:20px}
.t{min-width:0;flex:1}
.top{display:flex;justify-content:space-between;font-size:11px;opacity:.55;margin-bottom:2px;letter-spacing:.02em}
.ti{font-weight:600;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bo{font-size:13px;opacity:.85;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}
.x{position:absolute;left:-2px;top:-2px;width:18px;height:18px;border-radius:50%;background:rgba(80,80,84,.95);color:#fff;border:1px solid rgba(255,255,255,.15);
font-size:11px;line-height:16px;text-align:center;opacity:0;transition:opacity .15s;cursor:default}
body:hover .x{opacity:1}
</style></head><body>
<div class="b" id="b">${img}<div class="t"><div class="top"><span>DISCORD</span><span>now</span></div>
<div class="ti">${esc(title)}</div><div class="bo">${esc(body)}</div></div></div>
<div class="x" id="x">✕</div>
<script>
document.getElementById("b").onclick=()=>{document.title="click"};
document.getElementById("x").onclick=e=>{e.stopPropagation();document.title="close"};
</script></body></html>`;
}

function layout() {
    const area = screen.getPrimaryDisplay().workArea;
    open.forEach((w, i) => {
        if (w.isDestroyed()) return;
        w.setBounds({ x: area.x + area.width - W - 10, y: area.y + 10 + i * (H + GAP), width: W, height: H });
    });
}

export function showMacNotification(e: IpcMainInvokeEvent, title: string, body: string, icon: string) {
    return showBanner(title, body, icon, BrowserWindow.fromWebContents(e.sender));
}

function showBanner(title: string, body: string, icon: string, main: BrowserWindow | null): Promise<"click" | "close" | "timeout"> {
    return new Promise(resolve => {
        const win = new BrowserWindow({
            width: W, height: H, frame: false, transparent: true, resizable: false, movable: false,
            alwaysOnTop: true, skipTaskbar: true, focusable: false, show: false, hasShadow: false,
            webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false }
        });
        win.setAlwaysOnTop(true, "screen-saver");
        open.unshift(win);
        while (open.length > 3) open.pop()?.destroy();
        layout();

        let done = false;
        const finish = (r: "click" | "close" | "timeout") => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            if (r === "click") {
                if (main && !main.isDestroyed()) { if (main.isMinimized()) main.restore(); main.show(); main.focus(); }
            }
            win.webContents.executeJavaScript('document.getElementById("b").classList.add("out")').catch(() => { });
            setTimeout(() => {
                const i = open.indexOf(win);
                if (i !== -1) open.splice(i, 1);
                if (!win.isDestroyed()) win.destroy();
                layout();
            }, 300);
            resolve(r);
        };

        win.webContents.on("page-title-updated", (_ev, t) => {
            if (t === "click" || t === "close") finish(t);
        });
        win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
        win.webContents.on("will-navigate", ev => ev.preventDefault());

        win.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(page(title, body, icon)));
        win.once("ready-to-show", () => win.showInactive());
        const timer = setTimeout(() => finish("timeout"), 6500);
        win.on("closed", () => finish("close"));
    });
}

/* ---------------------------------------------------------------------------
 * Discord's own Windows notifications are made with Electron's Notification in
 * this process. When "desktopBanners" is on we show our banner instead and pass
 * the click back to Discord, so it still opens the right chat.
 * ------------------------------------------------------------------------- */

function discordWindow() {
    return BrowserWindow.getAllWindows().find(w => !w.isDestroyed() && w.webContents && !w.webContents.getURL().startsWith("data:")) ?? null;
}

function decode(t: string) {
    return t.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
        .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&")
        .trim();
}

/** image path/URL from the toast -> something our banner page can show */
function toImage(src: string) {
    if (!src) return "";
    if (/^https:\/\//.test(src)) return src;
    try {
        const path = decodeURIComponent(src.replace(/^file:\/\/\/?/, ""));
        const img = nativeImage.createFromPath(path);
        if (!img.isEmpty()) return img.resize({ width: 80, height: 80 }).toDataURL();
    } catch { }
    return "";
}

/**
 * Discord builds its Windows notifications as "toast XML", so title and body are
 * empty and the real text (and avatar) are inside the XML.
 */
function readNotification(n: Notification) {
    let title = n.title || "";
    let body = n.body || "";
    let icon = "";
    try {
        const xml: string = (n as any).toastXml || "";
        if (xml) {
            const texts = [...xml.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)].map(m => decode(m[1])).filter(Boolean);
            if (!title && texts[0]) title = texts[0];
            if (!body && texts.length > 1) body = texts.slice(1).join("\n");
            const img = xml.match(/<image[^>]*src="([^"]+)"/);
            if (img) icon = toImage(decode(img[1]));
        }
    } catch { }
    return { title: title || "Discord", body, icon };
}

const originalShow = Notification.prototype.show;
Notification.prototype.show = function (this: Notification) {
    let s: any;
    try { s = RendererSettings.store.plugins?.AppleUI; } catch { }
    const enabled = s?.enabled !== false && s?.desktopBanners !== false;
    if (!enabled) return originalShow.call(this);
    if (s?.focus) return; // Focus mode: no banners

    const n = this;
    const { title, body, icon } = readNotification(n);
    showBanner(title, body, icon, discordWindow()).then(r => {
        if (r === "click") n.emit("click", {});
        n.emit("close", {});
    });
};

/* ------------------------------------------------------------------
 * Debug snapshot: saves what Discord's UI is made of (class names, sizes)
 * to %APPDATA%\Vencord\applecord-debug.txt, so AppleCord's look can be
 * fixed for the current Discord version. Only written when you ask for it.
 * ---------------------------------------------------------------- */
import { writeFileSync } from "fs";
import { join } from "path";

export function saveDebugSnapshot(_e: IpcMainInvokeEvent, text: string) {
    const file = join(process.env.APPDATA ?? "", "Vencord", "applecord-debug.txt");
    writeFileSync(file, String(text).slice(0, 2_000_000), "utf8");
    return file;
}
