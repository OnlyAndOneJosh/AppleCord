# AppleCord

An Apple / macOS style Discord client mod, based on [Vencord](https://github.com/Vendicated/Vencord).

**💬 [Join the AppleCord Discord](https://discord.gg/V858sh8MnH)** - get help, report bugs and suggest features.

AppleCord is Vencord with an Apple look and a few extra plugins built in and turned on by default.

## Features

**AppleTheme** – the built-in look
- Apple blue accent, SF-style font, thin macOS scrollbars
- iMessage bubbles: your messages are green, everyone else's are grey
- Glass panels, soft "pop" animations, macOS-style selected channel
- Mentions get a red shouting **!** badge instead of a full-width highlight

**AppleUI**
- 🔴🟡🟢 window buttons on the left, like macOS
- Real Dock magnification for the server list
- Spotlight-style `Ctrl+K` quick switcher
- "Delivered" under your last message in DMs
- iMessage typing bubble and message slide-in animation
- Your messages on the right side
- macOS-style notification banners for DMs and mentions
- Dynamic Island for typing, voice joins/leaves, mute/deafen and Spotify
- Liquid Glass hover: a light reflection follows your cursor
- Top bar like Discord for Mac: back, forward, search and tabs (Ctrl+T new tab, Ctrl+W close, Ctrl+Tab switch) - or classic macOS menus - with a clock
- Control Center: Focus, microphone, sound, volume and status
- Notification Center: past notifications, Now Playing and friends online (click the clock)
- Launchpad: press **F4** to see all your servers in a big grid
- Quick Look: hover an image or video and press **Space**
- Settings sidebar styled like macOS System Settings
- iOS app icon look for servers (squircle + red badge), macOS tooltips and sheet-style dialogs
- Profiles look like iOS contact cards (glass, grouped sections)
- iMessage tapbacks: double-click a message to react with ❤️ 👍 👎 😂 ‼️ ❓
- Quick Reply straight from notification banners
- Message effects: confetti for 🎉 / congrats / happy birthday, Slam for !!!
- **Sounds tab** in settings: notification sounds (Pop, Glass, Chime, Bubble, Ding, Tri-Tone), call ringtones (Marimba, Ripple, Chimes, Radar), outgoing call sound, volume, and AppleCord sounds replacing Discord's
- macOS-style desktop banners in the screen corner instead of Windows notifications
- Focus mode
- Performance mode: no blur or animations, for slower PCs

**AppleBoot**
- Apple-style boot screen instead of Discord's loading spinner

**AppleEmojis**
- Apple emoji everywhere: messages, reactions, autocomplete and the emoji picker

**Also included (from Vencord)**
- BetterFolders, PlainFolderIcon – nicer server folders
- ExpressionManager – clone and manage emojis and stickers
- GameActivityToggle – quick button to hide your game activity
- ReadAllNotificationsButton – mark every server as read in one click
- TypingTweaks – avatars and role colors in the typing indicator
- VoiceMessages, VoiceDownload – send and download voice messages
- CrashHandler, ThemeAttributes – stability and theming helpers

Every feature can be turned off in **Settings → AppleCord → Plugins**.

## Install (Windows)

1. Download **AppleCord-Installer.exe** from the [latest release](https://github.com/OnlyAndOneJosh/AppleCord/releases/latest).
2. Run it and press **Install**. It finds Discord, closes it, installs AppleCord and starts Discord again.
3. For the see-through window, turn on **Settings → AppleCord → Enable window transparency** and restart Discord.

AppleCord updates itself from this repository. The same installer can also **Update / Repair** or **Uninstall** AppleCord.

Windows may show "Windows protected your PC" because the installer is not code-signed. Click **More info → Run anyway**.

### "My antivirus says it's a virus"

A few antivirus engines flag the installer. These are **false positives**: the detections are generic machine-learning guesses (names like `MachineLearning/Anomalous`, `ML:MSIL/Generic`, `Suspicious.low.ml.score`), not a known virus. The installer is a small, unsigned program that downloads files and changes Discord's files - which is exactly what every Discord mod installer (Vencord, BetterDiscord, Equicord) has to do, and they get the same warnings.

- VirusTotal scan of the installer: [view report](https://www.virustotal.com/gui/file/0e159efc3d994100a6303ea07b5bb863c9a721498f5c031b47043510c1a11cc5) - most antivirus engines find nothing.
- The installer's full source code is in [`installer/AppleCordInstaller.cs`](installer/AppleCordInstaller.cs), and it is built by GitHub Actions from this repository, so you can check exactly what it does.

If you already use Vencord, your settings, themes and plugins carry over.

## Help and bug reports

Found a bug or have an idea? Join the **[AppleCord Discord](https://discord.gg/V858sh8MnH)** and post it there.

## Good to know

- Client mods are against Discord's Terms of Service. Bans for using them are very rare, but use AppleCord at your own risk.
- AppleCord is not affiliated with or endorsed by Apple Inc. or Discord Inc.
- Emoji images come from the [emoji-datasource-apple](https://github.com/iamcal/emoji-data) package.
- The theme is made by Josh (OnlyAndOneJosh). It started from [Translucence](https://github.com/CapnKitten/BetterDiscord) by CapnKitten and still loads its base styles.

## License

AppleCord is a fork of Vencord and is licensed under the [GNU General Public License v3.0](LICENSE), like Vencord itself.
