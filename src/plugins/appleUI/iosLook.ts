/*
 * iOS / macOS look for small things:
 *  - server icons as iOS app icons (squircle) with a red iOS badge for mentions
 *  - macOS-style tooltips
 *  - dialogs ("Are you sure?") slide down from the top like macOS sheets
 */

import { LOGO } from "./logo";
import { addStyle, onAdded } from "./util";

const ICONS_CSS = `
/* squircle app icons (iOS uses ~22% corner radius) */
/* Discord cuts a hole in the icon for the badge with an SVG mask - remove it,
   the badge now sits on top of the icon instead */
[class*="guilds"] svg [mask],
[class*="guilds"] foreignObject,
[data-list-item-id^="guildsnav___"] foreignObject {
    mask: none !important;
    -webkit-mask: none !important;
    /* cut the whole icon (and anything dark behind it) to the squircle shape */
    clip-path: inset(0 round 11.5px) !important;
}
[class*="guilds"] foreignObject > div,
[class*="guilds"] foreignObject img,
[data-list-item-id^="guildsnav___"] img,
[data-list-item-id^="guildsnav___"] [class*="childWrapper"],
[data-list-item-id^="guildsnav___"] [class*="icon_"],
[data-list-item-id^="guildsnav___"] [class*="wrapper_"] {
    border-radius: 24% !important;
    transition: none !important; /* Discord animates folders opening; extra transitions here made it stutter */
}
[data-list-item-id^="guildsnav___"] img {
    box-shadow: inset 0 0 0 1px hsl(0 0% 100% / .08);
}
/* folders look like iOS app folders */
/* folders keep the color you picked, just with the iOS shape */
[class*="folderIconWrapper"], [class*="expandedFolderBackground"], [class*="folder_"] [class*="icon_"] {
    border-radius: 24% !important;
}

/* red iOS badge in the top-right corner */
[class*="listItem"] [class*="lowerBadge"],
[class*="listItem"] [class*="upperBadge"]:has([class*="numberBadge"]) {
    top: -3px !important;
    right: -3px !important;
    bottom: auto !important;
    left: auto !important;
    pointer-events: none;
}
[class*="listItem"] [class*="numberBadge"],
[class*="listItem"] [class*="lowerBadge"] [class*="badge"] {
    background: linear-gradient(#ff5a4f, #ff3b30) !important;
    color: #fff !important;
    min-width: 15px !important;
    height: 15px !important;
    border-radius: 8px !important;
    padding: 0 4px !important;
    font: 700 10px/15px var(--font-primary) !important;
    box-shadow: 0 1px 3px hsl(0 0% 0% / .4) !important;
    animation: iosBadge .35s cubic-bezier(.2,.9,.3,1.5);
}
@keyframes iosBadge { from { transform: scale(0); } to { transform: scale(1); } }
`;

const TOOLTIP_CSS = `
[class*="tooltip_"]:not([class*="tooltipPointer"]) {
    background: hsl(0 0% 18% / .9) !important;
    backdrop-filter: blur(20px) saturate(1.6);
    color: #fff !important;
    border: 1px solid hsl(0 0% 100% / .12) !important;
    border-radius: 6px !important;
    padding: 4px 8px !important;
    font: 500 12px/1.3 var(--font-primary) !important;
    box-shadow: 0 6px 18px hsl(0 0% 0% / .35) !important;
    animation: macTip .15s ease-out;
}
[class*="tooltip_"] [class*="tooltipContent"], [class*="tooltip_"] * { font-size: 12px !important; }
[class*="tooltipPointer"] { display: none !important; }
@keyframes macTip { from { opacity: 0; } to { opacity: 1; } }
`;

const SHEET_CSS = `
.apple-sheet {
    position: fixed !important;
    top: 34px !important;
    left: 50% !important;
    margin: 0 !important;
    transform: translateX(-50%);
    border-radius: 0 0 14px 14px !important;
    box-shadow: 0 24px 60px hsl(0 0% 0% / .55), inset 0 1px 0 hsl(0 0% 100% / .08) !important;
    animation: appleSheet .38s cubic-bezier(.2,.9,.3,1) both !important;
}
@keyframes appleSheet {
    from { transform: translate(-50%, -110%); opacity: .4; }
    to   { transform: translate(-50%, 0); opacity: 1; }
}
`;

/** small dialogs (confirmations, prompts) become sheets; big ones and image viewers stay as they are */
function markSheets(root: ParentNode) {
    root.querySelectorAll<HTMLElement>('[role="dialog"]:not(.apple-sheet), [role="alertdialog"]:not(.apple-sheet)').forEach(d => {
        if (d.dataset.appleChecked) return;
        const r = d.getBoundingClientRect();
        if (r.width === 0) return; // not laid out yet, try again on the next change
        d.dataset.appleChecked = "1";
        if (d.querySelector("video, canvas, [class*='imageWrapper'], [class*='carousel'], [class*='mediaViewer'], [class*='collectible'], [class*='shop'], [class*='premium'], [class*='purchase'], [class*='checkout'], [class*='lottie'], [class*='quickswitcher']")) return;
        if (d.closest('[class*="popout"], [id^="popout_"]')) return;
        if (r.width > 620 || r.height > window.innerHeight * 0.8) return;
        d.classList.add("apple-sheet");
    });
}

export function startIosIcons() {
    return addStyle(ICONS_CSS);
}

export function startMacTooltips() {
    return addStyle(TOOLTIP_CSS);
}

export function startSheets() {
    const remove = addStyle(SHEET_CSS);
    const off = onAdded(nodes => {
        for (const n of nodes) if (n.closest('[class*="layerContainer"]')) markSheets(n.parentElement ?? n);
    });
    return () => { off(); remove(); };
}

/* ------------------------- profiles as iOS contact cards ------------------------- */

const CONTACT_CSS = `
.apple-contact {
    /* turn the custom profile colors into Apple glass */
    --profile-gradient-primary-color: hsl(0 0% 13% / .55) !important;
    --profile-gradient-secondary-color: hsl(0 0% 9% / .55) !important;
    --profile-gradient-overlay-color: transparent !important;
    --profile-gradient-button-color: #0a84ff !important;
    --profile-avatar-border-color: hsl(0 0% 12%) !important;
    --profile-body-background-color: transparent !important;
    --profile-body-background-hover: hsl(0 0% 100% / .08) !important;
    --profile-body-divider-color: hsl(0 0% 100% / .08) !important;
    --profile-body-border-color: transparent !important;
    --profile-role-pill-background-color: hsl(0 0% 100% / .1) !important;
    --profile-role-pill-border-color: transparent !important;
    --profile-note-background-color: hsl(0 0% 100% / .07) !important;
    --profile-message-input-border-color: hsl(0 0% 100% / .15) !important;

    background: hsl(0 0% 11% / .72) !important;
    backdrop-filter: blur(40px) saturate(1.8) !important;
    border: 1px solid hsl(0 0% 100% / .1) !important;
    border-radius: 22px !important;
    box-shadow: 0 24px 60px hsl(0 0% 0% / .55), inset 0 1px 0 hsl(0 0% 100% / .12) !important;
    overflow: hidden !important;
    animation: appleContact .3s cubic-bezier(.2,.9,.3,1.15);
}
@keyframes appleContact { from { opacity: 0; transform: scale(.94) translateY(6px); } to { opacity: 1; transform: none; } }

/* no theme colors underneath the glass */
.apple-contact [class*="custom-theme-background"],
.apple-contact [class*="custom-profile-theme"],
.apple-contact [class*="overlay_"],
.apple-contact [class*="inner_"] {
    background: transparent !important;
    border: none !important;
}

/* the banner fades into the glass */
.apple-contact [class*="banner"] {
    -webkit-mask-image: linear-gradient(#000 55%, transparent);
    mask-image: linear-gradient(#000 55%, transparent);
}

/* sections look like grouped iOS cells */
.apple-contact [class*="card_"],
.apple-contact [class*="activity_"],
.apple-contact [class*="section_"][class*="box"],
.apple-contact [class*="collection"] {
    background: hsl(0 0% 100% / .07) !important;
    border: none !important;
    border-radius: 14px !important;
}
.apple-contact [class*="card_"]:hover { background: hsl(0 0% 100% / .11) !important; }

/* role pills as small capsules */
.apple-contact [class*="role_"], .apple-contact [class*="rolePill"] {
    border-radius: 10px !important;
    border: none !important;
    background: hsl(0 0% 100% / .1) !important;
}

/* buttons */
.apple-contact button[class*="primary"], .apple-contact [class*="button"][class*="filled"] {
    border-radius: 12px !important;
    background: #0a84ff !important;
}
.apple-contact button { border-radius: 12px !important; }

/* Spotify / progress bars in Apple style */
.apple-contact [class*="bar_"], .apple-contact [class*="progress"] {
    border-radius: 3px !important;
}
`;

/** profile popouts: the card is the first rounded element that holds a banner and an avatar */
function markContacts(root: ParentNode) {
    root.querySelectorAll<HTMLElement>('[id^="popout_"], [class*="layerContainer"] [role="dialog"]').forEach(p => {
        if (p.querySelector(".apple-contact")) return;
        if (!p.querySelector('[class*="banner"]') || !p.querySelector('[class*="avatar"]')) return;
        let card: HTMLElement | null = p;
        for (let i = 0; i < 6 && card; i++) {
            const cs = getComputedStyle(card);
            if (cs.borderRadius !== "0px" && card.offsetWidth > 200) break;
            card = card.firstElementChild as HTMLElement | null;
        }
        if (card && card.offsetWidth > 200) card.classList.add("apple-contact");
    });
}

export function startContactCards() {
    const remove = addStyle(CONTACT_CSS);
    const off = onAdded(nodes => {
        const layers = new Set<HTMLElement>();
        for (const n of nodes) {
            const l = n.closest<HTMLElement>('[class*="layerContainer"]');
            if (l) layers.add(l);
        }
        layers.forEach(markContacts);
    });
    return () => {
        off();
        document.querySelectorAll(".apple-contact").forEach(e => e.classList.remove("apple-contact"));
        remove();
    };
}

/* ------------------------- AppleCord logo on the Home button ------------------------- */

export function startHomeLogo() {
    return addStyle(`
[data-list-item-id="guildsnav___home"] svg:not([class*="badge"]),
[data-list-item-id="guildsnav___home"] [class*="childWrapper"] > svg {
    opacity: 0 !important;
}
[data-list-item-id="guildsnav___home"] [class*="childWrapper"] {
    background: url("${LOGO}") center / cover no-repeat !important;
    border-radius: 24% !important;
}
`);
}
