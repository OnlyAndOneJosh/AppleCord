/*
 * AppleTheme - part of AppleCord
 * Built-in Apple / macOS look by Josh (built on top of the Translucence base by CapnKitten):
 * Apple blue accent, iMessage bubbles, glass panels, Apple-style mentions and more.
 *
 * Everything about the look can be changed in Settings → AppleCord → Appearance:
 * how see-through it is, or turning the AppleCord theme off to use your own.
 */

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
import { Slider } from "@webpack/common";

import style from "./style.css?managed";

const settings = definePluginSettings({
    useAppleTheme: {
        type: OptionType.BOOLEAN,
        description: "Use the AppleCord theme (turn off to use your own theme from the Themes tab)",
        default: true,
        onChange: v => v ? enableStyle(style) : disableStyle(style)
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
function applyVars() {
    const t = Math.max(0, Math.min(100, settings.store.solidity ?? 0)) / 100;
    varsEl ??= document.head.appendChild(document.createElement("style"));
    varsEl.id = "apple-theme-vars";
    varsEl.textContent = t === 0 ? "" : `
:root:root, :root:root .theme-dark {
    --app-bg: hsl(240, 3%, ${mix(0, 7, t)}%, ${mix(0.18, 1, t)}) !important;
    --sidebar-color: hsl(240, 3%, ${mix(0, 9, t)}%, ${mix(0.22, 1, t)}) !important;
    --main-content-color: hsl(240, 3%, ${mix(0, 11, t)}%, ${mix(0.12, 1, t)}) !important;
}`;
}

/* ------------------------------ the tab ------------------------------ */

function AppearanceTab() {
    const s = settings.use(["useAppleTheme", "solidity"]);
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

            <FormSwitch
                title="See the desktop behind Discord"
                description="Makes the whole window transparent. Needs a full Discord restart (Quit from the tray and open it again)."
                value={!!general.transparent}
                onChange={v => general.transparent = v}
            />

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
                onClick={() => { s.solidity = 0; s.useAppleTheme = true; }}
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

    start() {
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
