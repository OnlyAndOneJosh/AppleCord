/*
 * AppleUI shared helpers
 */

export function addStyle(css: string) {
    const s = document.createElement("style");
    s.textContent = css;
    document.head.appendChild(s);
    return () => s.remove();
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
}

export function native(): any {
    return (window as any).DiscordNative;
}

export function openExternal(url: string) {
    try { (window as any).VencordNative.native.openExternal(url); } catch { window.open(url, "_blank"); }
}

/** true while the user is typing in a text box */
export function isTyping() {
    const a = document.activeElement as HTMLElement | null;
    if (!a) return false;
    return a.isContentEditable || a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.getAttribute("role") === "textbox";
}

export function avatarUrl(user: any) {
    if (user?.avatar) return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=64`;
    let i = 0;
    try { i = Number((BigInt(user.id) >> 22n) % 6n); } catch { }
    return `https://cdn.discordapp.com/embed/avatars/${i}.png`;
}

/** vertical center of Discord's title bar (taken from its window buttons) */
export function titleBarCenter() {
    const win = document.querySelector<HTMLElement>('[class*="winButton"]');
    let r = win?.getBoundingClientRect();
    if (!r?.height) {
        // some accounts/layouts have no window buttons in the page: use Discord's title bar itself
        const bar = Array.from(document.querySelectorAll<HTMLElement>('[class*="bar_"]'))
            .find(b => { const br = b.getBoundingClientRect(); return br.top < 4 && br.height > 16 && br.height < 60 && br.width > 300; });
        r = bar?.getBoundingClientRect();
    }
    return r && r.height ? r.top + r.height / 2 : 18;
}

/** x position right after the traffic lights (or the window edge if they are off) */
export function afterTrafficLights(fallback = 10) {
    const t = document.getElementById("apple-traffic");
    if (!t) return fallback;
    const r = t.getBoundingClientRect();
    return r.width ? Math.round(r.right + 14) : fallback;
}

/**
 * Hides whatever Discord puts under the traffic lights (its own back / forward arrows).
 * Looks at what is drawn under that spot instead of guessing Discord's class names.
 */
export function hideUnderTrafficLights(extra?: HTMLElement | null) {
    const t = document.getElementById("apple-traffic");
    if (!t) return;
    const r = t.getBoundingClientRect();
    if (!r.width) return;
    const y = r.top + r.height / 2;
    // everything Discord puts in the title bar under our traffic lights AND under our tab bar
    // (some accounts get Discord's own back/forward, search and title there)
    const right = Math.max(r.right + 12, extra?.getBoundingClientRect().right ?? 0);
    const seen = new Set<Element>();
    for (let x = r.left; x <= right; x += 6) {
        for (const e of document.elementsFromPoint(x, y)) {
            if (seen.has(e) || !(e instanceof HTMLElement || e instanceof SVGElement)) continue;
            seen.add(e);
            if (e.closest("#apple-traffic, #apple-tabbar, #apple-menubar, #apple-menuright, #apple-island")) continue;
            // climb to the biggest piece that is still a small thing inside the title bar
            let target: HTMLElement | null = e.closest<HTMLElement>('button, [role="button"], a') ?? (e instanceof HTMLElement ? e : e.parentElement);
            while (target?.parentElement) {
                const pr = target.parentElement.getBoundingClientRect();
                if (pr.top > 6 && pr.top < 60 && pr.height <= 44 && pr.width < 400) target = target.parentElement;
                else break;
            }
            if (!target) continue;
            const cr = target.getBoundingClientRect();
            if (cr.top > 60 || cr.height > 44 || cr.width > 400 || cr.width < 4) continue; // only small things in the title bar
            target.style.setProperty("visibility", "hidden", "important");
            target.style.setProperty("pointer-events", "none", "important");
        }
    }
}

/** small shared state between features */
export const shared = {
    lastTrack: null as null | { name: string; artists: string; art?: string; },
    popovers: new Set<() => void>()
};

/** close every open popover (menus, Control Center, Notification Center...) */
export function closePopovers(except?: () => void) {
    shared.popovers.forEach(fn => { if (fn !== except) fn(); });
}

/** close on Escape or a click outside `root` */
export function onOutside(root: HTMLElement, close: () => void, ignore?: HTMLElement[]) {
    const down = (e: MouseEvent) => {
        const t = e.target as Node;
        if (root.contains(t) || ignore?.some(i => i.contains(t))) return;
        close();
    };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    setTimeout(() => {
        document.addEventListener("mousedown", down, true);
        document.addEventListener("keydown", key, true);
    });
    return () => {
        document.removeEventListener("mousedown", down, true);
        document.removeEventListener("keydown", key, true);
    };
}

export const GLASS = `
    background: hsl(0 0% 14% / .72);
    backdrop-filter: blur(30px) saturate(1.7);
    border: 1px solid hsl(0 0% 100% / .1);
    box-shadow: 0 20px 50px hsl(0 0% 0% / .5), inset 0 1px 0 hsl(0 0% 100% / .12);
    color: #fff;
    font-family: var(--font-primary);
`;

/* ---------------------------------------------------------------------------
 * One shared MutationObserver for every feature.
 * Instead of 5 observers each scanning every DOM change, added elements are
 * collected and handed to all features once per frame.
 * ------------------------------------------------------------------------- */

type AddedListener = (nodes: HTMLElement[]) => void;
const addedListeners = new Set<AddedListener>();
let hub: MutationObserver | null = null;
let pending: HTMLElement[] = [];
let flushQueued = false;

/** Discord's Shop / Nitro pages are full of animations: AppleCord stays out of their way there */
export function isShopPage() {
    return /^\/(shop|store|collectibles|nitro|quest-home)/.test(location.pathname);
}

function flushAdded() {
    flushQueued = false;
    const nodes = pending;
    pending = [];
    if (!nodes.length || isShopPage()) return;
    addedListeners.forEach(fn => { try { fn(nodes); } catch { } });
}

export function onAdded(fn: AddedListener) {
    addedListeners.add(fn);
    if (!hub) {
        hub = new MutationObserver(muts => {
            if (isShopPage()) return; // nothing for us to do there, and it changes constantly
            for (const m of muts) m.addedNodes.forEach(n => { if (n instanceof HTMLElement) pending.push(n); });
            if (pending.length > 2000) pending = pending.slice(-2000); // never let it pile up
            if (pending.length && !flushQueued) {
                flushQueued = true;
                requestAnimationFrame(flushAdded);
            }
        });
        hub.observe(document.body, { childList: true, subtree: true });
    }
    return () => {
        addedListeners.delete(fn);
        if (!addedListeners.size && hub) {
            hub.disconnect();
            hub = null;
            pending = [];
        }
    };
}

/** like setInterval, but does nothing while Discord is minimized or hidden (saves CPU/GPU) */
export function every(fn: () => void, ms: number) {
    return setInterval(() => { if (!document.hidden) fn(); }, ms);
}
