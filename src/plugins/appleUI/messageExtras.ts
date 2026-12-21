/*
 * iMessage extras:
 *  - Tapbacks: double-click a message to react with ❤️ 👍 👎 😂 ‼️ ❓
 *    (reactions are also drawn as small bubbles tucked under the message)
 *  - Effects: confetti for 🎉 / congrats / happy birthday, Slam for messages with !!!
 */

import { RestAPI } from "@webpack/common";

import { playSound } from "./sounds";
import { addStyle, el, shared } from "./util";

const TAPBACKS = ["❤️", "👍", "👎", "😂", "‼️", "❓"];

/* ------------------------------- Tapbacks ------------------------------- */

const TAPBACK_CSS = `
#apple-tapback {
    position: fixed; z-index: 100005; display: flex; gap: 4px; padding: 6px 8px;
    border-radius: 24px;
    background: hsl(0 0% 18% / .82); backdrop-filter: blur(24px) saturate(1.6);
    border: 1px solid hsl(0 0% 100% / .1);
    box-shadow: 0 10px 30px hsl(0 0% 0% / .45);
    animation: tbIn .25s cubic-bezier(.2,.9,.3,1.4); transform-origin: bottom center;
}
@keyframes tbIn { from { opacity: 0; transform: scale(.5) translateY(10px); } to { opacity: 1; transform: none; } }
#apple-tapback button {
    width: 34px; height: 34px; border-radius: 50%; border: none; background: transparent;
    font-size: 20px; cursor: pointer; transition: transform .12s, background .12s;
}
#apple-tapback button:hover { transform: scale(1.25); background: hsl(0 0% 100% / .1); }

/* existing reactions look like tapback bubbles under the message */
[id^="message-reactions-"] { margin-top: -6px !important; position: relative; z-index: 1; padding-left: 4px; }
[id^="message-reactions-"] [class*="reaction_"] {
    border-radius: 14px !important;
    background: hsl(240 3% 30% / .95) !important;
    border: none !important;
    box-shadow: 0 0 0 2px hsl(0 0% 0% / .25) !important;
    transition: transform .15s;
}
[id^="message-reactions-"] [class*="reaction_"]:hover { transform: scale(1.08); }
[id^="message-reactions-"] [class*="reactionMe"],
[id^="message-reactions-"] [class*="reaction_"][class*="Me"] { background: #0a84ff !important; }
/* the number next to the emoji stays readable: white on your blue reactions, light grey on others */
[id^="message-reactions-"] [class*="reactionCount"],
[id^="message-reactions-"] [class*="reaction_"] [class*="count"] { color: hsl(0 0% 100% / .85) !important; font-weight: 600 !important; }
[id^="message-reactions-"] [class*="reactionMe"] [class*="reactionCount"],
[id^="message-reactions-"] [class*="reactionMe"] [class*="count"],
[id^="message-reactions-"] [class*="reaction_"][class*="Me"] [class*="count"] { color: #fff !important; }
`;

let bubble: HTMLDivElement | null = null;

function closeTapback() {
    bubble?.remove();
    bubble = null;
    shared.popovers.delete(closeTapback);
}

function react(channelId: string, messageId: string, emoji: string) {
    RestAPI.put({ url: `/channels/${channelId}/messages/${messageId}/reactions/${encodeURIComponent(emoji)}/@me` })
        .catch(() => { });
    playSound("tapback");
}

function onDblClick(e: MouseEvent) {
    const t = e.target as HTMLElement;
    if (t.closest("a, button, input, textarea, [contenteditable=true], img, video")) return;
    const li = t.closest<HTMLElement>('li[id^="chat-messages-"]');
    if (!li) return;
    const [, , channelId, messageId] = li.id.split("-");
    if (!channelId || !messageId) return;

    window.getSelection()?.removeAllRanges();
    closeTapback();
    bubble = el("div");
    bubble.id = "apple-tapback";
    for (const emoji of TAPBACKS) {
        const b = el("button", undefined, emoji);
        b.onclick = ev => { ev.stopPropagation(); react(channelId, messageId, emoji); closeTapback(); };
        bubble.appendChild(b);
    }
    document.body.appendChild(bubble);
    const content = li.querySelector<HTMLElement>('[id^="message-content-"]') ?? li;
    const r = content.getBoundingClientRect();
    const w = bubble.offsetWidth;
    const left = Math.min(window.innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2));
    bubble.style.left = `${left}px`;
    bubble.style.top = `${Math.max(40, r.top - bubble.offsetHeight - 8)}px`;
    shared.popovers.add(closeTapback);
}

function onDown(e: MouseEvent) {
    if (bubble && !bubble.contains(e.target as Node)) closeTapback();
}

export function startTapbacks() {
    const remove = addStyle(TAPBACK_CSS);
    document.addEventListener("dblclick", onDblClick);
    document.addEventListener("mousedown", onDown, true);
    document.addEventListener("scroll", closeTapback, true);
    return () => {
        document.removeEventListener("dblclick", onDblClick);
        document.removeEventListener("mousedown", onDown, true);
        document.removeEventListener("scroll", closeTapback, true);
        closeTapback();
        remove();
    };
}

/* -------------------------------- Effects -------------------------------- */

const EFFECT_CSS = `
li.apple-slam {
    animation: appleSlam .45s cubic-bezier(.3,1.5,.6,1) both !important;
    transform-origin: center;
}
@keyframes appleSlam {
    0%   { opacity: 0; transform: scale(2.4); filter: blur(2px); }
    60%  { opacity: 1; transform: scale(.94); filter: none; }
    100% { opacity: 1; transform: none; }
}
.apple-shake { animation: appleShake .4s ease-in-out .25s; }
@keyframes appleShake {
    0%, 100% { transform: none; }
    20% { transform: translate(-6px, 3px); }
    40% { transform: translate(5px, -4px); }
    60% { transform: translate(-4px, 2px); }
    80% { transform: translate(3px, -1px); }
}
#apple-confetti { position: fixed; inset: 0; z-index: 100007; pointer-events: none; }
`;

const CONFETTI_RE = /🎉|🥳|🎊|\bcongrats\b|\bcongratulations\b|happy birthday|su gimtadieniu|sveikinu/i;

export function isConfetti(content: string) { return CONFETTI_RE.test(content ?? ""); }
export function isSlam(content: string) { return /!!!/.test(content ?? ""); }

let confettiRunning = false;

export function confetti() {
    if (confettiRunning) return;
    confettiRunning = true;
    const c = el("canvas");
    c.id = "apple-confetti";
    c.width = window.innerWidth;
    c.height = window.innerHeight;
    document.body.appendChild(c);
    const g = c.getContext("2d")!;
    const colors = ["#ff453a", "#ff9f0a", "#ffd60a", "#30d158", "#64d2ff", "#0a84ff", "#bf5af2", "#ff375f"];
    const parts = Array.from({ length: 170 }, () => ({
        x: Math.random() * c.width,
        y: -20 - Math.random() * c.height * 0.5,
        vx: (Math.random() - 0.5) * 3,
        vy: 2 + Math.random() * 4,
        r: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        w: 6 + Math.random() * 6,
        h: 8 + Math.random() * 8,
        color: colors[Math.floor(Math.random() * colors.length)]
    }));
    const start = performance.now();
    const frame = (now: number) => {
        const t = now - start;
        g.clearRect(0, 0, c.width, c.height);
        for (const p of parts) {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.05;
            p.r += p.vr;
            g.save();
            g.translate(p.x, p.y);
            g.rotate(p.r);
            g.globalAlpha = t > 3000 ? Math.max(0, 1 - (t - 3000) / 800) : 1;
            g.fillStyle = p.color;
            g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)));
            g.restore();
        }
        if (t < 3800) requestAnimationFrame(frame);
        else { c.remove(); confettiRunning = false; }
    };
    requestAnimationFrame(frame);
}

export function slam(li: HTMLElement) {
    li.classList.add("apple-slam");
    const scroller = li.closest<HTMLElement>('[class*="scroller"]');
    if (scroller) {
        scroller.classList.remove("apple-shake");
        void scroller.offsetWidth; // restart the animation
        scroller.classList.add("apple-shake");
        setTimeout(() => scroller.classList.remove("apple-shake"), 800);
    }
}

export function startEffects() {
    return addStyle(EFFECT_CSS);
}
