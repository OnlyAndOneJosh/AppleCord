/*
 * AppleTheme - part of AppleCord
 * Built-in Apple / macOS look by Josh (built on top of the Translucence base by CapnKitten):
 * Apple blue accent, iMessage bubbles, glass panels, Apple-style mentions and more.
 *
 * Everything about the look can be changed in Settings → AppleCord → Appearance:
 * how see-through it is, or turning the AppleCord theme off to use your own.
 */

import { NavContextMenuPatchCallback } from "@api/ContextMenu";
import { definePluginSettings, Settings } from "@api/Settings";
import { disableStyle, enableStyle } from "@api/Styles";
import { Button } from "@components/Button";
import { Divider } from "@components/Divider";
import { FormSwitch } from "@components/FormSwitch";
import { Heading } from "@components/Heading";
import { Margins } from "@components/margins";
import { Paragraph } from "@components/Paragraph";
import { SettingsTab, wrapTab } from "@components/settings/tabs/BaseTab";
import SettingsPlugin from "@plugins/_core/settings";
import definePlugin, { OptionType } from "@utils/types";
import { GuildStore, Menu, Slider, SortedGuildStore, useState, UserSettingsActionCreators } from "@webpack/common";

import style from "./style.css?managed";

const settings = definePluginSettings({
    useAppleTheme: {
        type: OptionType.BOOLEAN,
        description: "Use the AppleCord theme (turn off to use your own theme from the Themes tab)",
        default: true,
        onChange: v => v ? enableStyle(style) : disableStyle(style)
    },
    accentColor: {
        type: OptionType.STRING,
        description: "Accent color (buttons, links, the round server buttons). Hex like #0A84FF",
        default: "#0A84FF",
        onChange: () => applyVars()
    },
    sidebarColors: {
        type: OptionType.STRING,
        description: "Colors of single buttons in the server list (set in Settings → Appearance)",
        default: "{}",
        hidden: true,
        onChange: () => applyVars()
    },
    solidity: {
        type: OptionType.SLIDER,
        description: "Background: 0 = see-through glass, 100 = solid dark",
        markers: [0, 25, 50, 75, 100],
        default: 0,
        stickToMarkers: false,
        onChange: () => applyVars()
    }
});

/* ------------------------- see-through amount ------------------------- */

let varsEl: HTMLStyleElement | null = null;

function mix(from: number, to: number, t: number) {
    return (from + (to - from) * t).toFixed(3);
}

/** 0 = the glass look, 100 = a normal solid dark Discord */
function hexToHsl(hex: string): [number, number, number] | null {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
    if (!m) return null;
    const n = parseInt(m[1], 16);
    const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
        h *= 60;
    }
    return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

function accentCss() {
    const hex = (settings.store.accentColor || "#0A84FF").trim();
    const hsl = hexToHsl(hex);
    if (!hsl || hex.toUpperCase() === "#0A84FF") return "";
    const [h, s, l] = hsl;
    return `
:root:root, :root:root .theme-dark, :root:root .theme-light {
    --accent-hue: ${h} !important;
    --accent-saturation: ${s}% !important;
    --accent-lightness: ${l}% !important;
    --brand-500: ${hex} !important;
    --brand-560: ${hex} !important;
    --brand-experiment: ${hex} !important;
    --background-brand: ${hex} !important;
    --button-filled-brand-background: ${hex} !important;
    --text-brand: ${hex} !important;
    --text-link: ${hex} !important;
}
/* the round buttons in the server list (Add a Server, Discover, servers without a picture) */
[class*="guilds"] [class*="circleIconButton"],
[class*="guilds"] [data-list-item-id^="guildsnav___"] [class*="acronym"],
[class*="guilds"] [data-list-item-id="guildsnav___create-join-button"] [class*="childWrapper"],
[class*="guilds"] [data-list-item-id="guildsnav___guild-discover-button"] [class*="childWrapper"] {
    background-color: ${hex} !important;
}`;
}

function getSidebarColors(): Record<string, string> {
    try { return JSON.parse(settings.store.sidebarColors || "{}"); } catch { return {}; }
}

function setSidebarColor(id: string, hex: string | null) {
    const map = getSidebarColors();
    if (hex) map[id] = hex; else delete map[id];
    settings.store.sidebarColors = JSON.stringify(map);
}

function sidebarCss() {
    return Object.entries(getSidebarColors())
        .filter(([id, hex]) => /^[\w-]+$/.test(id) && /^#[0-9a-f]{6}$/i.test(hex))
        .map(([id, hex]) => `
html body [data-list-item-id="${id}"]:is([class*="circleIconButton"], [class*="childWrapper"]),
html body [data-list-item-id="${id}"] :is([class*="circleIconButton"], [class*="childWrapper"], [class*="acronym"]),
html body [data-list-item-id="${id}"]:hover :is([class*="circleIconButton"], [class*="childWrapper"]) {
    background: ${hex} !important;
    --brand-500: ${hex}; --green-360: ${hex};
}`).join("");
}

function applyVars() {
    const t = Math.max(0, Math.min(100, settings.store.solidity ?? 0)) / 100;
    varsEl ??= document.head.appendChild(document.createElement("style"));
    varsEl.id = "apple-theme-vars";
    varsEl.textContent = accentCss() + sidebarCss() + (t === 0 ? "" : `
:root:root, :root:root .theme-dark {
    --app-bg: hsl(240, 3%, ${mix(0, 7, t)}%, ${mix(0.18, 1, t)}) !important;
    --sidebar-color: hsl(240, 3%, ${mix(0, 9, t)}%, ${mix(0.22, 1, t)}) !important;
    --main-content-color: hsl(240, 3%, ${mix(0, 11, t)}%, ${mix(0.12, 1, t)}) !important;
}`);
}

/* ----------------------------- folder colors ----------------------------- */

const APPLE_COLORS: [string, string][] = [
    ["Red", "#FF3B30"], ["Orange", "#FF9500"], ["Yellow", "#FFCC00"], ["Green", "#34C759"],
    ["Teal", "#5AC8FA"], ["Blue", "#007AFF"], ["Purple", "#AF52DE"], ["Pink", "#FF2D55"], ["Grey", "#8E8E93"]
];
const RAINBOW = APPLE_COLORS.slice(0, 8).map(c => c[1]);

function hexToInt(hex: string) { return parseInt(hex.slice(1), 16); }
function intToHex(n?: number | null) { return n == null ? null : "#" + Number(n).toString(16).padStart(6, "0").toUpperCase(); }

/** your folders, in the order they are in the server list */
function getFolders(): { id: string; name: string; color: string | null; guilds: string[]; }[] {
    try {
        return (SortedGuildStore.getGuildFolders() as any[])
            .filter(f => f.folderId != null)
            .map(f => ({ id: String(f.folderId), name: f.folderName || "", color: intToHex(f.folderColor), guilds: f.guildIds ?? [] }));
    } catch { return []; }
}

function folderLabel(f: { name: string; guilds: string[]; }) {
    if (f.name) return f.name;
    const names = f.guilds.slice(0, 2).map(id => (GuildStore.getGuild(id) as any)?.name).filter(Boolean);
    return names.join(", ") + (f.guilds.length > 2 ? "…" : "") || "Folder";
}

/**
 * Changes folder colors in your Discord settings (the same thing as right-click → Folder Settings → Color,
 * just for many folders at once). `pick` gets the folder's position and id and returns a hex color.
 */
function setFolderColors(pick: (index: number, id: string) => string | null) {
    UserSettingsActionCreators.PreloadedUserSettingsActionCreators.updateAsync("guildFolders", (s: any) => {
        const folders: any[] = s?.folders ?? [];
        // keep the same number type Discord already uses for colors
        const sample = folders.find(f => f.color?.value != null)?.color?.value;
        const wrap = (n: number) => typeof sample === "string" ? String(n) : typeof sample === "number" ? n : BigInt(n);
        let i = 0;
        for (const f of folders) {
            if (f.id?.value == null) continue; // a single server, not a folder
            const hex = pick(i++, String(f.id.value));
            if (hex) f.color = { value: wrap(hexToInt(hex)) };
        }
    }, 0);
}

function Swatch({ color, title, selected, onClick, size = 22 }: { color: string; title: string; selected?: boolean; onClick(): void; size?: number; }) {
    return (
        <div
            title={title}
            onClick={onClick}
            style={{
                width: size, height: size, borderRadius: "28%", background: color, cursor: "pointer", flexShrink: 0,
                boxShadow: selected ? "0 0 0 2px var(--background-primary, #000), 0 0 0 4px #fff" : "inset 0 1px 0 rgba(255,255,255,.3)",
                transition: "transform .12s"
            }}
            onMouseEnter={e => (e.currentTarget.style.transform = "scale(1.12)")}
            onMouseLeave={e => (e.currentTarget.style.transform = "")}
        />
    );
}

/** a small round button that opens the system color picker, for any color you like */
function CustomColor({ value, title, onPick, size = 22, showCurrent = false }: { value: string | null; title: string; onPick(hex: string): void; size?: number; showCurrent?: boolean; }) {
    return (
        <label title={title} style={{
            width: size, height: size, borderRadius: "28%", cursor: "pointer", flexShrink: 0, position: "relative", overflow: "hidden",
            background: showCurrent ? (value ?? "#5865F2") : "conic-gradient(#FF3B30, #FFCC00, #34C759, #5AC8FA, #007AFF, #AF52DE, #FF2D55, #FF3B30)",
            boxShadow: showCurrent ? "inset 0 0 0 1px rgba(255,255,255,.25), 0 1px 3px rgba(0,0,0,.4)" : undefined,
            transition: "transform .12s"
        }}
            onMouseEnter={e => (e.currentTarget.style.transform = "scale(1.12)")}
            onMouseLeave={e => (e.currentTarget.style.transform = "")}
        >
            <input
                type="color"
                defaultValue={value ?? "#007AFF"}
                onChange={e => {
                    // wait until you stop dragging in the picker, then save once
                    const v = e.currentTarget.value.toUpperCase();
                    clearTimeout((CustomColor as any).t);
                    (CustomColor as any).t = setTimeout(() => onPick(v), 500);
                }}
                style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer", width: "100%", height: "100%" }}
            />
        </label>
    );
}

function FolderColors() {
    const [folders, setFolders] = useState(getFolders);
    const refresh = () => setTimeout(() => setFolders(getFolders()), 600);

    if (!folders.length) {
        return <Paragraph style={{ color: "var(--text-muted)" }}>You don't have any server folders yet.</Paragraph>;
    }

    const applyAll = (pick: (i: number, id: string) => string | null) => { setFolderColors(pick); refresh(); };

    return (
        <>
            <Paragraph className={Margins.bottom8} style={{ color: "var(--text-muted)" }}>
                Color all {folders.length} folders at once, pick a color for each one, or click a folder's own square to choose any color you like.
            </Paragraph>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
                <Button size="small" onClick={() => applyAll(i => RAINBOW[i % RAINBOW.length])}>🌈 Rainbow</Button>
                {APPLE_COLORS.map(([name, hex]) => (
                    <Swatch key={hex} color={hex} title={`All folders ${name}`} onClick={() => applyAll(() => hex)} size={28} />
                ))}
                <CustomColor value={null} title="All folders: pick your own color" size={28} onPick={hex => applyAll(() => hex)} />
            </div>

            {folders.map(f => (
                <div key={f.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0", borderTop: "1px solid var(--background-modifier-accent)" }}>
                    <CustomColor value={f.color} showCurrent size={20} title="Click to pick any color for this folder" onPick={hex => applyAll((_i, id) => id === f.id ? hex : null)} />
                    <div style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--text-normal)" }}>
                        {folderLabel(f)}
                    </div>
                    <div style={{ display: "flex", gap: 5 }}>
                        {APPLE_COLORS.map(([name, hex]) => (
                            <Swatch
                                key={hex} color={hex} title={name} size={18}
                                selected={f.color === hex}
                                onClick={() => applyAll((_i, id) => id === f.id ? hex : null)}
                            />
                        ))}
                    </div>
                </div>
            ))}
        </>
    );
}

/* ------------- right-click a folder → Folder Color → pick a color ------------- */

function ColorDot(color: string) {
    return () => <div style={{ width: 14, height: 14, borderRadius: 4, background: color, boxShadow: "inset 0 1px 0 rgba(255,255,255,.3)" }} />;
}

const folderMenuPatch: NavContextMenuPatchCallback = (children, props: any) => {
    const folderId = props?.folderId;
    if (folderId == null) return; // only folders, not single servers
    const id = String(folderId);
    const current = intToHex(props?.folderColor);
    children.push(
        <Menu.MenuGroup>
            <Menu.MenuItem id="applecord-folder-color" label="Folder Color">
                {APPLE_COLORS.map(([name, hex]) => (
                    <Menu.MenuItem
                        key={hex}
                        id={"applecord-folder-color-" + name.toLowerCase()}
                        label={current === hex ? `${name}  ✓` : name}
                        icon={ColorDot(hex)}
                        action={() => setFolderColors((_i, fid) => fid === id ? hex : null)}
                    />
                ))}
            </Menu.MenuItem>
        </Menu.MenuGroup>
    );
};

/* --------------------- single buttons in the server list --------------------- */

/** round buttons without a picture: Add a Server, Discover, servers with only letters, other Discord buttons */
function sidebarButtons(): { id: string; label: string; }[] {
    const out: { id: string; label: string; }[] = [];
    document.querySelectorAll<HTMLElement>('[data-list-item-id^="guildsnav___"]').forEach(el => {
        const id = el.dataset.listItemId!;
        if (id === "guildsnav___home" || out.some(o => o.id === id)) return;
        if (el.querySelector("img")) return;                                  // servers with a picture
        if (el.querySelector('[class*="folder" i]')) return;                   // folders have their own colors
        const label = el.getAttribute("aria-label") || el.textContent?.trim() || id.replace("guildsnav___", "");
        out.push({ id, label: label.replace(/\s+/g, " ").slice(0, 40) });
    });
    return out;
}

function SidebarColors() {
    const [map, setMap] = useState(getSidebarColors);
    const items = sidebarButtons();
    if (!items.length) return <Paragraph style={{ color: "var(--text-muted)" }}>No round buttons found in your server list.</Paragraph>;

    const set = (id: string, hex: string | null) => { setSidebarColor(id, hex); setMap(getSidebarColors()); };

    return (
        <>
            {items.map(it => (
                <div key={it.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0", borderTop: "1px solid var(--background-modifier-accent)" }}>
                    <CustomColor value={map[it.id] ?? null} showCurrent size={20} title="Click to pick any color" onPick={hex => set(it.id, hex)} />
                    <div style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--text-normal)" }}>
                        {it.label}
                    </div>
                    <div style={{ display: "flex", gap: 5 }}>
                        {APPLE_COLORS.map(([name, hex]) => (
                            <Swatch key={hex} color={hex} title={name} size={18} selected={map[it.id] === hex} onClick={() => set(it.id, hex)} />
                        ))}
                        <div title="Back to the accent color" onClick={() => set(it.id, null)}
                            style={{ width: 18, height: 18, borderRadius: "28%", border: "1px dashed var(--text-muted)", cursor: "pointer", fontSize: 11, lineHeight: "16px", textAlign: "center", color: "var(--text-muted)" }}>
                            ✕
                        </div>
                    </div>
                </div>
            ))}
        </>
    );
}

/* ------------------------------ the tab ------------------------------ */

function AppearanceTab() {
    const s = settings.use(["useAppleTheme", "solidity", "accentColor"]);
    const general = Settings as any;

    return (
        <SettingsTab>
            <Heading className={Margins.bottom8}>Appearance</Heading>
            <Paragraph className={Margins.bottom16} style={{ color: "var(--text-muted)" }}>
                Make AppleCord look the way you like.
            </Paragraph>

            <FormSwitch
                title="AppleCord theme"
                description="Glass, Apple blue and iMessage bubbles. Turn it off to use your own theme from the Themes tab instead."
                value={s.useAppleTheme}
                onChange={v => s.useAppleTheme = v}
            />

            <Heading className={Margins.top16 + " " + Margins.bottom8}>How see-through</Heading>
            <Paragraph className={Margins.bottom8} style={{ color: "var(--text-muted)" }}>
                Left is clear glass, right is a normal solid dark Discord.
            </Paragraph>
            <Slider
                markers={[0, 25, 50, 75, 100]}
                minValue={0}
                maxValue={100}
                initialValue={s.solidity ?? 0}
                onValueChange={(v: number) => s.solidity = Math.round(v)}
                onValueRender={(v: number) => v < 5 ? "Glass" : v > 95 ? "Solid" : `${Math.round(v)}%`}
                stickToMarkers={false}
                disabled={!s.useAppleTheme}
            />

            <Divider className={Margins.top16 + " " + Margins.bottom16} />

            <Heading className={Margins.bottom8}>🎨 Accent color</Heading>
            <Paragraph className={Margins.bottom8} style={{ color: "var(--text-muted)" }}>
                The color of buttons, links and the round buttons in the server list (Add a Server, Discover, servers without a picture).
            </Paragraph>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                {APPLE_COLORS.map(([name, hex]) => (
                    <Swatch key={hex} color={hex === "#007AFF" ? "#0A84FF" : hex} title={name} size={28}
                        selected={(s.accentColor || "#0A84FF").toUpperCase() === (hex === "#007AFF" ? "#0A84FF" : hex)}
                        onClick={() => s.accentColor = hex === "#007AFF" ? "#0A84FF" : hex} />
                ))}
                <CustomColor value={s.accentColor || "#0A84FF"} title="Pick any accent color" size={28} onPick={hex => s.accentColor = hex} />
            </div>

            <Divider className={Margins.top16 + " " + Margins.bottom16} />

            <FormSwitch
                title="See the desktop behind Discord"
                description="Makes the whole window transparent. Needs a full Discord restart (Quit from the tray and open it again)."
                value={!!general.transparent}
                onChange={v => general.transparent = v}
            />

            <Divider className={Margins.top16 + " " + Margins.bottom16} />

            <Heading className={Margins.bottom8}>🔘 Server list buttons</Heading>
            <Paragraph className={Margins.bottom8} style={{ color: "var(--text-muted)" }}>
                Give each round button its own color. ✕ puts it back to the accent color.
            </Paragraph>
            <SidebarColors />

            <Divider className={Margins.top16 + " " + Margins.bottom16} />

            <Heading className={Margins.bottom8}>📁 Folder colors</Heading>
            <FolderColors />

            <Divider className={Margins.top16 + " " + Margins.bottom16} />

            <Heading className={Margins.bottom8}>Want something else?</Heading>
            <Paragraph style={{ color: "var(--text-muted)" }}>
                Turn off the AppleCord theme above, then pick or add any theme in the Themes tab. All the Mac features
                (Dynamic Island, Control Center, tabs...) keep working with any theme.
            </Paragraph>
            <Button
                className={Margins.top8}
                size="small"
                variant="secondary"
                onClick={() => { s.solidity = 0; s.useAppleTheme = true; s.accentColor = "#0A84FF"; settings.store.sidebarColors = "{}"; }}
            >
                Reset to AppleCord default
            </Button>
        </SettingsTab>
    );
}

const AppearanceTabWrapped = wrapTab(AppearanceTab, "Appearance");

function PaletteIcon({ width = 24, height = 24, className }: { width?: number | string; height?: number | string; className?: string; }) {
    return (
        <svg width={width} height={height} viewBox="0 0 24 24" className={className} role="img">
            <path fill="currentColor" d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4A4.6 4.6 0 0 0 22 10.8C22 5.9 17.5 2 12 2Zm-5.5 10a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z" />
        </svg>
    );
}

export default definePlugin({
    name: "AppleTheme",
    description: "AppleCord's built-in Apple / macOS theme (iMessage bubbles, glass, Apple colors). Change it in Settings → Appearance.",
    authors: [{ name: "OnlyAndOneJosh", id: 0n }],
    dependencies: ["ThemeAttributes"],
    enabledByDefault: true,
    settings,

    contextMenus: {
        "guild-context": folderMenuPatch,
        "guild-folder-context": folderMenuPatch
    },

    start() {
        // the old Translucence theme does the same job as AppleCord's theme; running both (sometimes twice)
        // stacks every blur and makes Discord lag, so it is switched off while the AppleCord theme is on
        if (settings.store.useAppleTheme) {
            const themes = Settings.enabledThemes ?? [];
            const kept = themes.filter(t => !/translucence/i.test(t));
            if (kept.length !== themes.length) Settings.enabledThemes = kept;
        }
        if (settings.store.useAppleTheme !== false) enableStyle(style);
        applyVars();
        if (!SettingsPlugin.customEntries.some(e => e.key === "applecord_appearance")) {
            SettingsPlugin.customEntries.unshift({ key: "applecord_appearance", title: "Appearance", Component: AppearanceTabWrapped, Icon: PaletteIcon });
        }
    },

    stop() {
        disableStyle(style);
        varsEl?.remove();
        varsEl = null;
        const i = SettingsPlugin.customEntries.findIndex(e => e.key === "applecord_appearance");
        if (i !== -1) SettingsPlugin.customEntries.splice(i, 1);
    }
});
