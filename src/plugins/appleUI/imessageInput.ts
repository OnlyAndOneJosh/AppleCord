/*
 * The message box looks like iMessage:
 *   (+)  ( iMessage                         (↑) )
 * a round grey "+" on the left, a thin rounded field with "iMessage" as the hint,
 * and a blue ↑ send button that pops in once you type something.
 */

import { addStyle, onAdded } from "./util";

const CSS = `
/* the field itself: only ONE element gets the rounded border, everything around it is cleared
   (otherwise the theme's own box and ours sit on top of each other and you see two edges) */
[class*="channelTextArea"],
[class*="channelTextArea"] > [class*="inner"],
[class*="channelTextArea"] [class*="scrollableContainer"] > [class*="inner"] {
    background: transparent !important;
    border: none !important;
    box-shadow: none !important;
    outline: none !important;
}
[class*="channelTextArea"] [class*="scrollableContainer"] {
    border-radius: 20px !important;
    background: hsl(0 0% 100% / .06) !important;
    border: 1px solid hsl(0 0% 100% / .18) !important;
    box-shadow: none !important;
    overflow: hidden !important;
    transition: border-color .2s, background .2s;
}
[class*="channelTextArea"]:focus-within [class*="scrollableContainer"] {
    border-color: hsl(0 0% 100% / .3) !important;
    background: hsl(0 0% 100% / .08) !important;
}
/* room on both sides so nothing touches the edge */
[class*="channelTextArea"] [class*="buttons_"] { padding-right: 8px !important; }
[class*="channelTextArea"] [class*="textArea"] { padding-left: 4px !important; }
[class*="channelTextArea"] [role="textbox"] {
    font-size: 15px !important;
    line-height: 20px !important;
}

/* "iMessage" instead of "Message #channel" */
[class*="channelTextArea"] [class*="placeholder"] {
    font-size: 0 !important;
}
[class*="channelTextArea"] [class*="placeholder"]::before {
    content: "iMessage";
    font-size: 15px;
    color: hsl(0 0% 100% / .38);
}

/* round grey "+", centred next to the text */
[class*="channelTextArea"] [class*="attachWrapper"] {
    position: relative !important;
    top: auto !important;
    height: auto !important;
    align-self: center !important;
    display: flex !important; align-items: center;
    margin: 0 4px 0 10px !important;
    padding: 0 !important;
}
[class*="channelTextArea"] [class*="attachButton"],
[class*="channelTextArea"] [class*="attachWrapper"] button {
    position: static !important;
    width: 28px !important; height: 28px !important;
    min-height: 0 !important;
    border-radius: 50% !important;
    background: hsl(0 0% 100% / .14) !important;
    display: flex !important; align-items: center; justify-content: center;
    margin: 0 !important;
    padding: 0 !important;
    transition: background .15s;
}
[class*="channelTextArea"] [class*="attachButton"]:hover { background: hsl(0 0% 100% / .22) !important; }
[class*="channelTextArea"] [class*="attachButton"] svg { width: 18px !important; height: 18px !important; color: hsl(0 0% 100% / .8) !important; }

/* the small buttons on the right look quieter, like iMessage */
[class*="channelTextArea"] [class*="buttons_"] button,
[class*="channelTextArea"] [class*="buttons_"] [role="button"] {
    opacity: .6;
    transition: opacity .15s;
}
[class*="channelTextArea"] [class*="buttons_"] button:hover,
[class*="channelTextArea"] [class*="buttons_"] [role="button"]:hover { opacity: 1; }

/* blue send button */
.apple-send {
    width: 28px; height: 28px; border-radius: 50%; border: none; flex-shrink: 0;
    background: #0a84ff; color: #fff; cursor: pointer;
    display: none; align-items: center; justify-content: center;
    margin: auto 6px auto 2px; padding: 0;
    box-shadow: 0 2px 6px hsl(211 100% 40% / .4);
}
.apple-send svg { width: 16px; height: 16px; }
.apple-has-text .apple-send { display: flex; animation: appleSendIn .25s cubic-bezier(.2,.9,.3,1.6); }
.apple-send:active { transform: scale(.9); }
@keyframes appleSendIn { from { transform: scale(0); } to { transform: scale(1); } }
/* while typing, the quiet buttons step aside a bit */
.apple-has-text [class*="buttons_"] { opacity: .5; }
`;

const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';

function textOf(area: HTMLElement) {
    const tb = area.querySelector<HTMLElement>('[role="textbox"]');
    return (tb?.textContent ?? "").replace(/\uFEFF/g, "").trim();
}

function update(area: HTMLElement) {
    area.classList.toggle("apple-has-text", textOf(area).length > 0);
}

function send(area: HTMLElement) {
    const tb = area.querySelector<HTMLElement>('[role="textbox"]');
    if (!tb) return;
    tb.focus();
    // Discord sends when Enter is pressed in the box
    tb.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
    setTimeout(() => update(area), 50);
}

function setup(area: HTMLElement) {
    if (area.dataset.appleInput) return;
    const inner = area.querySelector<HTMLElement>('[class*="buttons_"]')?.parentElement
        ?? area.querySelector<HTMLElement>('[class*="inner"]');
    if (!inner) return;
    area.dataset.appleInput = "1";
    const btn = document.createElement("button");
    btn.className = "apple-send";
    btn.type = "button";
    btn.title = "Send";
    btn.innerHTML = ARROW; // fixed icon defined above
    btn.addEventListener("mousedown", e => e.preventDefault()); // keep the focus in the box
    btn.addEventListener("click", () => send(area));
    inner.appendChild(btn);
    update(area);
}

function scan(root: ParentNode) {
    root.querySelectorAll<HTMLElement>('[class*="channelTextArea"]:not([data-apple-input])').forEach(a => {
        // only the main box, not the little ones inside other boxes
        if (a.parentElement?.closest('[class*="channelTextArea"]')) return;
        setup(a);
    });
}

function onInput(e: Event) {
    const t = e.target as HTMLElement | null;
    const area = t?.closest?.<HTMLElement>('[class*="channelTextArea"]');
    if (area) requestAnimationFrame(() => update(area));
}

export function startIMessageInput() {
    const remove = addStyle(CSS);
    scan(document);
    const off = onAdded(nodes => {
        for (const n of nodes) {
            if (n.matches?.('[class*="channelTextArea"]')) setup(n);
            else if (n.querySelector?.('[class*="channelTextArea"]')) scan(n);
            // the text box re-renders while you type: keep the state right
            const area = n.closest?.<HTMLElement>('[class*="channelTextArea"]');
            if (area) update(area);
        }
    });
    document.addEventListener("input", onInput, true);
    document.addEventListener("keyup", onInput, true);
    return () => {
        off();
        document.removeEventListener("input", onInput, true);
        document.removeEventListener("keyup", onInput, true);
        document.querySelectorAll(".apple-send").forEach(b => b.remove());
        document.querySelectorAll<HTMLElement>("[data-apple-input]").forEach(a => { delete a.dataset.appleInput; a.classList.remove("apple-has-text"); });
        remove();
    };
}
