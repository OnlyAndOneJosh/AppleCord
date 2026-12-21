/*
 * Your account panel (bottom left: avatar, name, mic, headphones, settings)
 * becomes a floating 3D glass card that tilts towards your mouse, with a light
 * reflection that follows the cursor. Something no other Discord mod has.
 */

import { addStyle } from "./util";

const CSS = `
.apple-card {
    position: relative;
    margin: 8px !important;
    border-radius: 18px !important;
    background:
        linear-gradient(160deg, hsl(0 0% 100% / .14), hsl(0 0% 100% / .03) 45%, hsl(0 0% 0% / .18)) !important;
    backdrop-filter: blur(22px) saturate(1.6);
    border: 1px solid hsl(0 0% 100% / .14) !important;
    box-shadow:
        0 18px 40px hsl(0 0% 0% / .55),
        0 4px 10px hsl(0 0% 0% / .35),
        inset 0 1px 0 hsl(0 0% 100% / .28),
        inset 0 -3px 8px hsl(0 0% 0% / .35) !important;
    transform: perspective(700px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) translateZ(0);
    transform-style: preserve-3d;
    transition: transform .5s cubic-bezier(.2,.9,.3,1), box-shadow .3s;
    will-change: transform;
}
.apple-card.tilting { transition: transform .08s linear, box-shadow .3s; }
.apple-card:hover {
    box-shadow:
        0 24px 50px hsl(0 0% 0% / .6),
        0 6px 14px hsl(0 0% 0% / .4),
        inset 0 1px 0 hsl(0 0% 100% / .35),
        inset 0 -3px 8px hsl(0 0% 0% / .35) !important;
}
/* light reflection that follows the mouse */
.apple-card::after {
    content: "";
    position: absolute; inset: 0;
    border-radius: inherit;
    pointer-events: none;
    background: radial-gradient(180px circle at var(--mx, 50%) var(--my, 0%), hsl(0 0% 100% / .22), transparent 60%);
    opacity: 0;
    transition: opacity .3s;
    mix-blend-mode: screen;
}
.apple-card:hover::after { opacity: 1; }
/* the parts inside float a little above the card */
.apple-card > * { transform: translateZ(14px); }
/* the panel around it should not draw its own box */
.apple-card-parent { background: transparent !important; border: none !important; box-shadow: none !important; }
`;

let card: HTMLElement | null = null;
let timer: any = null;

/** the account row in the bottom-left panel */
function findCard(): HTMLElement | null {
    const area = document.querySelector<HTMLElement>('section[aria-label="User area"], section[class*="panels"]');
    if (!area) return null;
    // the row that holds your avatar and the mic / headphones / settings buttons
    const settingsBtn = area.querySelector<HTMLElement>('button[aria-label="User Settings"], [aria-label="User Settings"]');
    let row = settingsBtn?.parentElement ?? null;
    while (row && row.parentElement && row.parentElement !== area && row.offsetHeight < 44) row = row.parentElement;
    return row ?? (area.lastElementChild as HTMLElement | null);
}

function onMove(e: MouseEvent) {
    if (!card) return;
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;   // 0..1
    const y = (e.clientY - r.top) / r.height;   // 0..1
    card.classList.add("tilting");
    card.style.setProperty("--ry", `${(x - 0.5) * 14}deg`);
    card.style.setProperty("--rx", `${(0.5 - y) * 18}deg`);
    card.style.setProperty("--mx", `${x * 100}%`);
    card.style.setProperty("--my", `${y * 100}%`);
}

function onLeave() {
    if (!card) return;
    card.classList.remove("tilting");
    card.style.setProperty("--rx", "0deg");
    card.style.setProperty("--ry", "0deg");
}

function attach() {
    const found = findCard();
    if (!found || found === card) return;
    detach();
    card = found;
    card.classList.add("apple-card");
    card.parentElement?.classList.add("apple-card-parent");
    card.addEventListener("mousemove", onMove);
    card.addEventListener("mouseleave", onLeave);
}

function detach() {
    if (!card) return;
    card.removeEventListener("mousemove", onMove);
    card.removeEventListener("mouseleave", onLeave);
    card.classList.remove("apple-card", "tilting");
    card.parentElement?.classList.remove("apple-card-parent");
    card = null;
}

export function startUserCard() {
    const remove = addStyle(CSS);
    attach();
    // Discord sometimes rebuilds the panel (switching servers, joining voice) - re-attach
    timer = setInterval(() => { if (!card || !document.contains(card)) attach(); }, 1500);
    return () => {
        clearInterval(timer);
        detach();
        remove();
    };
}
