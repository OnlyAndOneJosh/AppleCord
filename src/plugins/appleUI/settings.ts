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
        description: "Always show the Dynamic Island (otherwise it only appears when something happens)",
        default: false,
        restartNeeded: true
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
        description: "Mac-style sounds for sending messages, joining/leaving voice and mute",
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
        description: "macOS menu bar at the top (AppleCord, File, Edit, View, Window, Help + clock)",
        default: true,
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
    }
});
