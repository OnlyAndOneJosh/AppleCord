<div align="center">

<img src="assets/icon.png" width="110" alt="AppleCord icon">

# AppleCord

**Discord, but it feels like a Mac.**
An Apple / macOS style Discord client mod, based on [Vencord](https://github.com/Vendicated/Vencord).

[![Download](https://img.shields.io/badge/Download-Installer-0A84FF?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/OnlyAndOneJosh/AppleCord/releases/latest)
[![Discord](https://img.shields.io/badge/Discord-Join%20us-5865F2?style=for-the-badge&logo=discord&logoColor=white)](https://discord.gg/V858sh8MnH)
[![Build](https://img.shields.io/github/actions/workflow/status/OnlyAndOneJosh/AppleCord/build.yml?style=for-the-badge&label=Build&color=30D158)](https://github.com/OnlyAndOneJosh/AppleCord/actions)
[![License](https://img.shields.io/badge/License-GPL--3.0-8E8E93?style=for-the-badge)](LICENSE)

</div>

---

## ⬇️ Install (Windows)

| Step | What to do |
|:---:|---|
| **1** | Download **AppleCord-Installer.exe** from the [latest release](https://github.com/OnlyAndOneJosh/AppleCord/releases/latest) |
| **2** | Run it and press **Install** – it finds Discord, closes it, installs AppleCord and starts Discord again |
| **3** | *(optional)* For the see-through window: **Settings → AppleCord → Enable window transparency**, then restart Discord |

> [!TIP]
> AppleCord updates itself. The same installer can also **Update / Repair** or **Uninstall** it.
> If you already use Vencord, your settings, themes and plugins carry over.

> [!NOTE]
> Windows may show *"Windows protected your PC"* because the installer is not code-signed. Click **More info → Run anyway**.

---

## ✨ Features

### 🎨 Look

| Feature | What it does |
|---|---|
| 🪟 **Glass theme** | Apple blue accent, SF-style font, glass panels and thin macOS scrollbars |
| 💬 **iMessage bubbles** | Your messages are green, everyone else's are grey, yours sit on the right |
| 📱 **iOS app icons** | Servers are squircles with a red iOS badge for pings |
| 👤 **Contact cards** | Profiles look like iOS contact cards |
| ⚙️ **System Settings** | The settings sidebar gets colored macOS-style icons |
| 🍎 **Apple emoji** | Apple emoji in messages, reactions, autocomplete and the emoji picker |
| 🚀 **Boot screen** | Apple-style loading screen instead of Discord's spinner |
| ❗ **Mentions** | A red shouting **!** badge instead of a full-width highlight |

### 🖥️ macOS

| Feature | How to use it |
|---|---|
| 🔴🟡🟢 **Traffic lights** | Window buttons on the left, like macOS |
| 🗂️ **Tabs** | Back, forward, search and tabs like Discord for Mac – `Ctrl+T` new tab, `Ctrl+W` close, `Ctrl+Tab` switch |
| 🏝️ **Dynamic Island** | Shows who is typing, voice joins/leaves, mute/deafen and Spotify |
| 🎛️ **Control Center** | Click **◐** – Focus, microphone, sound, volume and status |
| 🔔 **Notification Center** | Click the clock – past notifications, Now Playing, friends online |
| 🚀 **Launchpad** | Press **F4** – all your servers in a big grid |
| 👁️ **Quick Look** | Hover an image or video and press **Space** |
| 🔍 **Spotlight** | `Ctrl+K` search, Spotlight style |
| 🧲 **Dock** | The server list magnifies under your cursor |
| ✨ **Liquid Glass** | A light reflection follows your cursor over buttons |
| 📋 **Sheets & tooltips** | Small dialogs slide down from the top, tooltips look like macOS |

### 💬 iMessage

| Feature | How to use it |
|---|---|
| ❤️ **Tapbacks** | Double-click a message → ❤️ 👍 👎 😂 ‼️ ❓ |
| ↩️ **Quick Reply** | Press **Reply** on a notification banner |
| ✅ **Delivered** | Shown under your last message in DMs |
| ⌨️ **Typing bubble** | The grey bubble with bouncing dots |
| ✍️ **iMessage box** | Round message field with an "iMessage" hint and a blue ↑ send button |
| 🎉 **Effects** | Confetti for 🎉 / congrats / happy birthday, **Slam** for `!!!` |
| 📲 **Banners** | macOS-style notification banners in the app and in the screen corner |

### 🔊 Sounds

| Sound | Options |
|---|---|
| 🔔 **Notifications** | Pop · Glass · Chime · Bubble · Ding · Tri-Tone |
| 📞 **Incoming call** | Marimba · Ripple · Chimes · Radar · Discord default |
| 📤 **Outgoing call** | Soft · Pulse · Discord default |
| 🎧 **Other** | Sent message, join/leave voice, mute/deafen, UI sounds – each can be turned off |

Everything is in **Settings → AppleCord → Sounds**. All sounds are made by AppleCord itself (no Apple sound files).

### ⚡ Modes

| Mode | What it does |
|---|---|
| 🌙 **Focus** | No banners and no sounds – a 🌙 sits in the Dynamic Island |
| 🐢 **Performance** | Turns off blur, animations and effects for slower PCs |

---

## 🧩 Plugins turned on by default

| Plugin | From | What it does |
|---|:---:|---|
| **AppleUI** | AppleCord | All the macOS / iMessage features above |
| **AppleTheme** | AppleCord | The Apple look |
| **AppleEmojis** | AppleCord | Apple emoji everywhere |
| **AppleBoot** | AppleCord | Boot screen |
| BetterFolders · PlainFolderIcon | Vencord | Nicer server folders |
| ExpressionManager | Vencord | Clone and manage emojis and stickers |
| GameActivityToggle | Vencord | Quick button to hide your game activity |
| ReadAllNotificationsButton | Vencord | Mark every server as read in one click |
| TypingTweaks | Vencord | Avatars and role colors in the typing indicator |
| VoiceMessages · VoiceDownload | Vencord | Send and download voice messages |
| CrashHandler · ThemeAttributes | Vencord | Stability and theming helpers |

Every feature can be turned off in **Settings → AppleCord → Plugins**.

> [!TIP]
> **All other Vencord plugins are included too** (about 150) – they are just off by default.
> Coming from Vencord? The plugins you had turned on stay on. Turn on more in **Settings → AppleCord → Plugins**.

---

## 🛡️ "My antivirus says it's a virus"

A few antivirus engines flag the installer. These are **false positives**:

| | |
|---|---|
| **What they say** | Generic machine-learning guesses like `MachineLearning/Anomalous`, `ML:MSIL/Generic`, `Suspicious.low.ml.score` – not a known virus |
| **Why** | The installer is small, unsigned, downloads files and changes Discord's files – every Discord mod installer (Vencord, BetterDiscord, Equicord) does this and gets the same warnings |
| **Scan** | [VirusTotal report](https://www.virustotal.com/gui/file/0e159efc3d994100a6303ea07b5bb863c9a721498f5c031b47043510c1a11cc5) – most antivirus engines find nothing |
| **Source** | The full installer code is in [`installer/AppleCordInstaller.cs`](installer/AppleCordInstaller.cs) and is built by GitHub Actions from this repository |

---

## 💬 Help and bug reports

Found a bug or have an idea? Join the **[AppleCord Discord](https://discord.gg/V858sh8MnH)** and post it there.

---

## 📌 Good to know

> [!WARNING]
> Client mods are against Discord's Terms of Service. Bans for using them are very rare, but use AppleCord at your own risk.

- AppleCord does **not** work with Discord's new Rust client (Phoenix) – it only works with the normal Discord app.
- AppleCord is not affiliated with or endorsed by Apple Inc. or Discord Inc.
- Emoji images come from the [emoji-datasource-apple](https://github.com/iamcal/emoji-data) package.
- The theme is made by Josh (OnlyAndOneJosh). It started from [Translucence](https://github.com/CapnKitten/BetterDiscord) by CapnKitten and still loads its base styles.

## 📄 License

AppleCord is a fork of [Vencord](https://github.com/Vendicated/Vencord) and is licensed under the [GNU General Public License v3.0](LICENSE), like Vencord itself. Huge thanks to Vendicated and all Vencord contributors.
