import { definePluginSettings } from "@api/Settings";
import { OptionType } from "@utils/types";

export const settings = definePluginSettings({
    trafficLights: {
        type: OptionType.BOOLEAN,
        description: "🔴🟡🟢 window buttons on the left, like macOS",
        default: true,
        restartNeeded: true
    },
    dock: {
        type: OptionType.BOOLEAN,
        description: "Dock magnification for the server list (neighbors grow too)",
        default: true,
        restartNeeded: true
    },
    spotlight: {
        type: OptionType.BOOLEAN,
        description: "Ctrl+K quick switcher styled like macOS Spotlight",
        default: true,
        restartNeeded: true
    },
    delivered: {
        type: OptionType.BOOLEAN,
        description: "Show \"Delivered\" under your last message in DMs",
        default: true,
        restartNeeded: true
    },
    typingBubble: {
        type: OptionType.BOOLEAN,
        description: "iMessage-style typing bubble",
        default: true,
        restartNeeded: true
    },
    rightAlign: {
        type: OptionType.BOOLEAN,
        description: "Show your own messages on the right (requires the ThemeAttributes plugin)",
        default: true,
        restartNeeded: true
    },
    banners: {
        type: OptionType.BOOLEAN,
        description: "macOS-style notification banners for DMs and mentions (top right)",
        default: true
    },
    bannerSound: {
        type: OptionType.BOOLEAN,
        description: "Play a sound when a banner appears",
        default: true
    },
    messageAnim: {
        type: OptionType.BOOLEAN,
        description: "New messages slide in from the bottom like iMessage",
        default: true,
        restartNeeded: true
    },
    island: {
        type: OptionType.BOOLEAN,
        description: "Dynamic Island at the top (typing, voice, mute, Spotify)",
        default: true,
        restartNeeded: true
    },
    islandAlwaysVisible: {
        type: OptionType.BOOLEAN,
        description: "Always show the Dynamic Island, even when nothing is going on (calls and music always stay)",
        default: false,
        restartNeeded: true
    },
    smoothMigrated: {
        type: OptionType.BOOLEAN,
        description: "internal",
        default: false,
        hidden: true
    },
    liquidGlass: {
        type: OptionType.BOOLEAN,
        description: "Liquid Glass hover: a light reflection follows your cursor over buttons",
        default: true,
        restartNeeded: true
    },
    customSoundUrl: {
        type: OptionType.STRING,
        description: "Custom banner sound (link to an .mp3/.wav). Empty = built-in Mac-style \"pop\"",
        default: ""
    },
    appleSounds: {
        type: OptionType.BOOLEAN,
        description: "AppleCord sounds (more options in Settings → Sounds)",
        default: true
    },
    focus: {
        type: OptionType.BOOLEAN,
        description: "Focus mode: no banners, no sounds, a 🌙 in the Dynamic Island (toggle it in Control Center)",
        default: false
    },
    tapbacks: {
        type: OptionType.BOOLEAN,
        description: "iMessage tapbacks: double-click a message to react with ❤️ 👍 👎 😂 ‼️ ❓",
        default: true,
        restartNeeded: true
    },
    quickReply: {
        type: OptionType.BOOLEAN,
        description: "Reply straight from notification banners",
        default: true
    },
    effects: {
        type: OptionType.BOOLEAN,
        description: "Message effects: confetti for 🎉/congrats/happy birthday, Slam for messages with !!!",
        default: true,
        restartNeeded: true
    },
    menuBar: {
        type: OptionType.BOOLEAN,
        description: "Top bar next to the traffic lights (with Control Center and clock on the right)",
        default: true,
        restartNeeded: true
    },
    menuBarStyle: {
        type: OptionType.SELECT,
        description: "What the top bar shows on the left",
        options: [
            { label: "Tabs like Discord for Mac (back, forward, search, tabs)", value: "tabs", default: true },
            { label: "macOS menus (AppleCord, File, Edit, View, Window, Help)", value: "menus" }
        ],
        restartNeeded: true
    },
    launchpad: {
        type: OptionType.BOOLEAN,
        description: "Launchpad: press F4 to see all your servers in a big grid",
        default: true,
        restartNeeded: true
    },
    notificationCenter: {
        type: OptionType.BOOLEAN,
        description: "Notification Center: click the clock to see past notifications and widgets",
        default: true,
        restartNeeded: true
    },
    controlCenter: {
        type: OptionType.BOOLEAN,
        description: "Control Center: mute, deafen, volume, status and Focus in one glass panel",
        default: true,
        restartNeeded: true
    },
    quickLook: {
        type: OptionType.BOOLEAN,
        description: "Quick Look: hover an image or video and press Space to preview it",
        default: true,
        restartNeeded: true
    },
    systemSettings: {
        type: OptionType.BOOLEAN,
        description: "Settings sidebar styled like macOS System Settings (colored icons)",
        default: true,
        restartNeeded: true
    },
    iosIcons: {
        type: OptionType.BOOLEAN,
        description: "Server icons as iOS app icons (squircle) with a red iOS badge",
        default: true,
        restartNeeded: true
    },
    macTooltips: {
        type: OptionType.BOOLEAN,
        description: "macOS-style tooltips",
        default: true,
        restartNeeded: true
    },
    sheets: {
        type: OptionType.BOOLEAN,
        description: "Small dialogs slide down from the top like macOS sheets",
        default: true,
        restartNeeded: true
    },
    contactCards: {
        type: OptionType.BOOLEAN,
        description: "Profiles look like iOS contact cards (glass, grouped sections)",
        default: true,
        restartNeeded: true
    },
    performanceMode: {
        type: OptionType.BOOLEAN,
        description: "Performance mode: turns off blur, animations, Liquid Glass, Dock and message effects so Discord uses less CPU/GPU",
        default: false,
        restartNeeded: true
    },
    desktopBanners: {
        type: OptionType.BOOLEAN,
        description: "When Discord is in the background, show macOS-style banners in the screen corner instead of Windows notifications",
        default: true
    },
    imessageInput: {
        type: OptionType.BOOLEAN,
        description: "Message box looks like iMessage (round field, \"iMessage\" hint, blue send button)",
        default: true,
        restartNeeded: true
    },
    homeLogo: {
        type: OptionType.BOOLEAN,
        description: "Show the AppleCord logo instead of the Discord logo on the Home button",
        default: true,
        restartNeeded: true
    },
    userCard: {
        type: OptionType.BOOLEAN,
        description: "Your account panel (bottom left) becomes a 3D glass card that tilts towards your mouse",
        default: true,
        restartNeeded: true
    },
    /* ---- Sounds tab (hidden here, shown in Settings → Sounds) ---- */
    soundVolume: {
        type: OptionType.SLIDER,
        description: "AppleCord sound volume",
        markers: [0, 25, 50, 75, 100],
        default: 70,
        stickToMarkers: false,
        hidden: true
    },
    replaceDiscordSounds: {
        type: OptionType.BOOLEAN,
        description: "Replace Discord's own sounds with AppleCord's",
        default: true,
        hidden: true
    },
    notificationSound: {
        type: OptionType.SELECT,
        description: "Notification sound",
        options: [
            { label: "Pop", value: "pop", default: true },
            { label: "Glass", value: "glass" },
            { label: "Chime", value: "chime" },
            { label: "Bubble", value: "bubble" },
            { label: "Ding", value: "ding" },
            { label: "Tri-Tone", value: "tritone" }
        ],
        hidden: true
    },
    ringtone: {
        type: OptionType.SELECT,
        description: "Incoming call ringtone",
        options: [
            { label: "Marimba", value: "marimba", default: true },
            { label: "Ripple", value: "ripple" },
            { label: "Chimes", value: "chimes" },
            { label: "Radar", value: "radar" },
            { label: "Discord default", value: "discord" }
        ],
        hidden: true
    },
    outgoingTone: {
        type: OptionType.SELECT,
        description: "Outgoing call sound",
        options: [
            { label: "Soft", value: "soft", default: true },
            { label: "Pulse", value: "pulse" },
            { label: "Discord default", value: "discord" }
        ],
        hidden: true
    },
    soundSent: { type: OptionType.BOOLEAN, description: "Sent message sound", default: true, hidden: true },
    soundVoice: { type: OptionType.BOOLEAN, description: "Join / leave voice sounds", default: true, hidden: true },
    soundMute: { type: OptionType.BOOLEAN, description: "Mute / deafen sounds", default: true, hidden: true },
    soundUi: { type: OptionType.BOOLEAN, description: "Small UI sounds (tapbacks, opening panels)", default: true, hidden: true }
});
