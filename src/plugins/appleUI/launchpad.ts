/*
 * Launchpad - press F4 to see every server in a big grid, like on iPhone/macOS.
 */

import { GuildStore, IconUtils, NavigationRouter, SortedGuildStore } from "@webpack/common";

import { playSound } from "./sounds";
import { addStyle, closePopovers, el, shared } from "./util";

let overlay: HTMLDivElement | null = null;

const CSS = `
#apple-lp {
    position: fixed; inset: 0; z-index: 100004;
    background: hsl(0 0% 0% / .35);
    backdrop-filter: blur(40px) saturate(1.5);
    display: flex; flex-direction: column; align-items: center;
    padding: 60px 8vw 40px; overflow-y: auto;
    animation: lpIn .3s ease-out;
    font-family: var(--font-primary);
}
#apple-lp.out { animation: lpOut .22s ease-in forwards; }
@keyframes lpIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes lpOut { to { opacity: 0; } }
#apple-lp::-webkit-scrollbar { width: 0 !important; }
#apple-lp input {
    width: 260px; padding: 7px 14px; border-radius: 10px; border: 1px solid hsl(0 0% 100% / .15);
    background: hsl(0 0% 100% / .12); color: #fff; font-size: 14px; outline: none; text-align: center; margin-bottom: 40px;
}
#apple-lp input::placeholder { color: hsl(0 0% 100% / .5); }
#apple-lp .lp-grid {
    display: grid; grid-template-columns: repeat(auto-fill, 112px); gap: 34px 26px;
    justify-content: center; width: 100%;
    animation: lpGrid .38s cubic-bezier(.2,.9,.3,1.1);
}
@keyframes lpGrid { from { transform: scale(1.12); opacity: 0; } to { transform: none; opacity: 1; } }
#apple-lp .lp-app { display: flex; flex-direction: column; align-items: center; gap: 8px; cursor: pointer; }
#apple-lp .lp-icon {
    width: 76px; height: 76px; border-radius: 22%; object-fit: cover;
    box-shadow: 0 8px 20px hsl(0 0% 0% / .35);
    transition: transform .15s ease-out, filter .15s;
    display: flex; align-items: center; justify-content: center;
    background: linear-gradient(135deg, #5e5ce6, #0a84ff); color: #fff; font-size: 26px; font-weight: 600;
}
#apple-lp .lp-app:hover .lp-icon { transform: scale(1.08); }
#apple-lp .lp-app:active .lp-icon { filter: brightness(.7); }
#apple-lp .lp-name {
    color: #fff; font-size: 12.5px; text-align: center; max-width: 112px;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 1px 3px hsl(0 0% 0% / .6);
}
`;

function initials(name: string) {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase();
}

function guilds() {
    let ids: string[] = [];
    try { ids = SortedGuildStore.getFlattenedGuildIds(); } catch { }
    if (!ids?.length) ids = Object.keys(GuildStore.getGuilds() ?? {});
    return ids.map(id => GuildStore.getGuild(id)).filter(Boolean) as any[];
}

function openGuild(id: string) {
    try { (NavigationRouter as any).transitionToGuild(id); } catch { NavigationRouter.transitionTo(`/channels/${id}`); }
}

export function closeLaunchpad() {
    if (!overlay) return;
    const o = overlay;
    overlay = null;
    shared.popovers.delete(closeLaunchpad);
    o.classList.add("out");
    setTimeout(() => o.remove(), 220);
}

export function openLaunchpad() {
    if (overlay) return closeLaunchpad();
    closePopovers();
    overlay = el("div");
    overlay.id = "apple-lp";

    const search = el("input");
    search.placeholder = "Search";
    const grid = el("div", "lp-grid");

    const all = guilds();
    const items = all.map(g => {
        const app = el("div", "lp-app");
        const url = g.icon ? IconUtils.getGuildIconURL({ id: g.id, icon: g.icon, size: 128, canAnimate: false }) : null;
        let icon: HTMLElement;
        if (url) {
            const img = el("img", "lp-icon");
            img.src = url;
            icon = img;
        } else icon = el("div", "lp-icon", initials(g.name));
        app.append(icon, el("div", "lp-name", g.name));
        app.onclick = e => { e.stopPropagation(); openGuild(g.id); closeLaunchpad(); };
        grid.appendChild(app);
        return { app, name: (g.name as string).toLowerCase() };
    });

    search.oninput = () => {
        const q = search.value.toLowerCase().trim();
        items.forEach(i => i.app.style.display = !q || i.name.includes(q) ? "" : "none");
    };
    search.onkeydown = e => {
        if (e.key === "Enter") {
            const first = items.find(i => i.app.style.display !== "none");
            first?.app.click();
        }
    };

    overlay.append(search, grid);
    overlay.onclick = e => { if (e.target === overlay || e.target === grid) closeLaunchpad(); };
    document.body.appendChild(overlay);
    shared.popovers.add(closeLaunchpad);
    playSound("open");
    setTimeout(() => search.focus(), 50);
}

function onKey(e: KeyboardEvent) {
    if (e.key === "F4") {
        e.preventDefault();
        openLaunchpad();
    } else if (e.key === "Escape" && overlay) {
        e.preventDefault();
        e.stopPropagation();
        closeLaunchpad();
    }
}

export function startLaunchpad() {
    const remove = addStyle(CSS);
    document.addEventListener("keydown", onKey, true);
    return () => {
        document.removeEventListener("keydown", onKey, true);
        closeLaunchpad();
        remove();
    };
}

