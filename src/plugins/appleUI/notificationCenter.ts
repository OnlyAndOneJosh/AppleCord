/*
 * Notification Center - a glass panel that slides in from the right with
 * a clock widget, Now Playing, friends online and every past notification.
 */

import { NavigationRouter, PresenceStore, RelationshipStore, UserStore } from "@webpack/common";

import { addStyle, avatarUrl, closePopovers, el, GLASS, onOutside, shared } from "./util";

export interface PastNotification {
    authorId: string;
    name: string;
    avatar: string;
    where: string;       // "#channel" or "Direct Message"
    content: string;
    path: string;        // where clicking takes you
    time: number;
}

const history: PastNotification[] = [];
let panel: HTMLDivElement | null = null;
let stopOutside: (() => void) | null = null;
let removeStyle: (() => void) | null = null;

export function pushNotification(n: PastNotification) {
    history.unshift(n);
    if (history.length > 50) history.pop();
    if (panel) render();
}

const CSS = `
#apple-nc {
    position: fixed; top: 38px; right: 8px; bottom: 8px; width: 360px; z-index: 100003;
    border-radius: 22px; padding: 16px; overflow-y: auto; ${GLASS}
    /* thicker glass: what's behind (chat, member list) must not show through the text */
    background: hsl(240 3% 10% / .74) !important;
    backdrop-filter: blur(40px) saturate(1.6) !important;
    animation: ncIn .35s cubic-bezier(.2,.9,.3,1.1);
}
#apple-nc.out { animation: ncOut .25s ease-in forwards; }
@keyframes ncIn { from { opacity: 0; transform: translateX(380px); } to { opacity: 1; transform: none; } }
@keyframes ncOut { to { opacity: 0; transform: translateX(380px); } }
#apple-nc::-webkit-scrollbar { width: 0 !important; }
#apple-nc .nc-clock { text-align: center; margin: 6px 0 16px; }
#apple-nc .nc-time { font-size: 46px; font-weight: 300; letter-spacing: -1px; line-height: 1; }
#apple-nc .nc-date { font-size: 14px; opacity: .65; margin-top: 6px; }
#apple-nc .nc-widget { background: hsl(0 0% 100% / .08); border-radius: 18px; padding: 12px; margin-bottom: 10px; }
#apple-nc .nc-wtitle { font-size: 11px; font-weight: 600; text-transform: uppercase; opacity: .5; margin-bottom: 8px; letter-spacing: .04em; }
#apple-nc .nc-music { display: flex; gap: 10px; align-items: center; }
#apple-nc .nc-music img, #apple-nc .nc-music .nc-art { width: 48px; height: 48px; border-radius: 9px; object-fit: cover;
    background: linear-gradient(135deg,#fc3c44,#a63cfa); display: flex; align-items: center; justify-content: center; font-size: 22px; }
#apple-nc .nc-mname { font-weight: 600; font-size: 14px; }
#apple-nc .nc-msub { font-size: 12px; opacity: .6; }
#apple-nc .nc-friends { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
#apple-nc .nc-friends img { width: 30px; height: 30px; border-radius: 50%; box-shadow: 0 0 0 2px #30d158; }
#apple-nc .nc-count { font-size: 13px; opacity: .8; margin-left: 4px; }
#apple-nc .nc-head { display: flex; justify-content: space-between; align-items: center; margin: 14px 2px 8px; }
#apple-nc .nc-head b { font-size: 15px; }
#apple-nc .nc-clear { background: hsl(0 0% 100% / .12); border: none; color: #fff; border-radius: 10px; padding: 3px 10px; font-size: 12px; cursor: pointer; }
#apple-nc .nc-item { display: flex; gap: 10px; padding: 10px; border-radius: 16px; background: hsl(0 0% 100% / .06); margin-bottom: 8px; cursor: pointer; transition: background .15s; }
#apple-nc .nc-item:hover { background: hsl(0 0% 100% / .12); }
#apple-nc .nc-item img { width: 34px; height: 34px; border-radius: 30%; flex-shrink: 0; }
#apple-nc .nc-itext { min-width: 0; flex: 1; }
#apple-nc .nc-itop { display: flex; justify-content: space-between; gap: 8px; font-size: 13px; }
#apple-nc .nc-itop b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#apple-nc .nc-itop span { opacity: .5; font-size: 11px; flex-shrink: 0; }
#apple-nc .nc-where { font-size: 11px; opacity: .55; }
#apple-nc .nc-msg { font-size: 13px; opacity: .9; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; word-break: break-word; }
#apple-nc .nc-empty { text-align: center; opacity: .45; font-size: 13px; padding: 20px 0; }
`;

function ago(t: number) {
    const s = Math.floor((Date.now() - t) / 1000);
    if (s < 60) return "now";
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return new Date(t).toLocaleDateString();
}

function render() {
    if (!panel) return;
    panel.replaceChildren();
    const now = new Date();

    const clock = el("div", "nc-clock");
    clock.append(
        el("div", "nc-time", now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })),
        el("div", "nc-date", now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }))
    );
    panel.appendChild(clock);

    // Now Playing
    const t = shared.lastTrack;
    if (t) {
        const w = el("div", "nc-widget");
        w.appendChild(el("div", "nc-wtitle", "Now Playing"));
        const m = el("div", "nc-music");
        if (t.art) {
            const img = el("img");
            img.src = t.art;
            m.appendChild(img);
        } else m.appendChild(el("div", "nc-art", "🎵"));
        const txt = el("div");
        txt.append(el("div", "nc-mname", t.name), el("div", "nc-msub", t.artists));
        m.appendChild(txt);
        w.appendChild(m);
        panel.appendChild(w);
    }

    // Friends online
    try {
        const online = (RelationshipStore.getFriendIDs() as string[])
            .filter(id => { const s = PresenceStore.getStatus(id); return s && s !== "offline" && s !== "invisible"; });
        const w = el("div", "nc-widget");
        w.appendChild(el("div", "nc-wtitle", "Friends Online"));
        const row = el("div", "nc-friends");
        online.slice(0, 8).forEach(id => {
            const u = UserStore.getUser(id);
            if (!u) return;
            const img = el("img");
            img.src = avatarUrl(u);
            img.title = (u as any).globalName ?? u.username;
            row.appendChild(img);
        });
        row.appendChild(el("span", "nc-count", online.length ? `${online.length} online` : "Nobody online right now"));
        w.appendChild(row);
        panel.appendChild(w);
    } catch { }

    // Notifications
    const head = el("div", "nc-head");
    head.appendChild(el("b", undefined, "Notifications"));
    if (history.length) {
        const clear = el("button", "nc-clear", "Clear");
        clear.onclick = () => { history.length = 0; render(); };
        head.appendChild(clear);
    }
    panel.appendChild(head);

    if (!history.length) panel.appendChild(el("div", "nc-empty", "No Notifications"));
    for (const n of history) {
        const item = el("div", "nc-item");
        const img = el("img");
        img.src = n.avatar;
        const txt = el("div", "nc-itext");
        const top = el("div", "nc-itop");
        top.append(el("b", undefined, n.name), el("span", undefined, ago(n.time)));
        txt.append(top, el("div", "nc-where", n.where), el("div", "nc-msg", n.content));
        item.append(img, txt);
        item.onclick = () => { NavigationRouter.transitionTo(n.path); closeNotificationCenter(); };
        panel.appendChild(item);
    }
}

export function closeNotificationCenter() {
    if (!panel) return;
    const p = panel;
    panel = null;
    stopOutside?.();
    stopOutside = null;
    shared.popovers.delete(closeNotificationCenter);
    p.classList.add("out");
    setTimeout(() => p.remove(), 250);
}

export function toggleNotificationCenter(anchor?: HTMLElement) {
    if (panel) return closeNotificationCenter();
    closePopovers();
    panel = el("div");
    panel.id = "apple-nc";
    document.body.appendChild(panel);
    render();
    shared.popovers.add(closeNotificationCenter);
    stopOutside = onOutside(panel, closeNotificationCenter, anchor ? [anchor] : undefined);
}

export function startNotificationCenter() {
    removeStyle = addStyle(CSS);
    return () => {
        closeNotificationCenter();
        removeStyle?.();
    };
}
