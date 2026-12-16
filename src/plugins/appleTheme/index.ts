/*
 * AppleTheme - part of AppleCord
 * Built-in Apple / macOS look (based on the Translucence theme by CapnKitten):
 * Apple blue accent, iMessage bubbles, glass panels, Apple-style mentions and more.
 */

import definePlugin from "@utils/types";

import managedStyle from "./style.css?managed";

export default definePlugin({
    name: "AppleTheme",
    description: "AppleCord's built-in Apple / macOS theme (iMessage bubbles, glass, Apple colors). Turn on window transparency in AppleCord settings for the see-through effect.",
    authors: [{ name: "OnlyAndOneJosh", id: 0n }],
    dependencies: ["ThemeAttributes"],
    enabledByDefault: true,
    managedStyle
});
