/*
 * Settings → AppleCord → Sounds
 * Notification and call sounds, ringtones, volume and which small sounds play.
 */

import { Button } from "@components/Button";
import { Divider } from "@components/Divider";
import { Flex } from "@components/Flex";
import { FormSwitch } from "@components/FormSwitch";
import { Heading } from "@components/Heading";
import { Margins } from "@components/margins";
import { Paragraph } from "@components/Paragraph";
import { SettingsTab, wrapTab } from "@components/settings/tabs/BaseTab";
import { identity } from "@utils/misc";
import { Select, Slider } from "@webpack/common";

import { settings } from "./settings";
import { NOTIFICATION_PRESETS, OUTGOING, playSound, previewNotification, previewRingtone, RINGTONES, stopLoop } from "./sounds";

function Picker({ value, options, onChange, onPreview }: {
    value: string;
    options: { label: string; value: string; }[];
    onChange(v: string): void;
    onPreview?(v: string): void;
}) {
    return (
        <Flex style={{ alignItems: "center", gap: "8px" }}>
            <div style={{ flex: 1 }}>
                <Select
                    options={options}
                    closeOnSelect={true}
                    select={(v: string) => { onChange(v); onPreview?.(v); }}
                    isSelected={(v: string) => v === value}
                    serialize={identity}
                />
            </div>
            {onPreview && (
                <Button size="small" variant="secondary" onClick={() => onPreview(value)}>
                    ▶ Play
                </Button>
            )}
        </Flex>
    );
}

function SoundsTab() {
    const s = settings.use([
        "appleSounds", "replaceDiscordSounds", "soundVolume", "notificationSound", "ringtone", "outgoingTone",
        "soundSent", "soundVoice", "soundMute", "soundUi", "bannerSound", "customSoundUrl"
    ]);

    const opts = (rec: Record<string, { label: string; }>, withDiscord = false) => [
        ...Object.entries(rec).map(([value, { label }]) => ({ label, value })),
        ...(withDiscord ? [{ label: "Discord default", value: "discord" }] : [])
    ];

    return (
        <SettingsTab>
            <Heading className={Margins.bottom8}>Sounds</Heading>
            <Paragraph className={Margins.bottom16} style={{ color: "var(--text-muted)" }}>
                Soft Mac-style sounds made by AppleCord. They are generated on the fly, so they don't use Apple's sound files.
            </Paragraph>

            <FormSwitch
                title="AppleCord sounds"
                description="Turn every AppleCord sound on or off"
                value={s.appleSounds}
                onChange={v => s.appleSounds = v}
            />
            <FormSwitch
                title="Replace Discord's sounds"
                description="Use AppleCord's sounds instead of Discord's for messages, calls, joining/leaving voice and mute"
                value={s.replaceDiscordSounds}
                onChange={v => s.replaceDiscordSounds = v}
                disabled={!s.appleSounds}
            />

            <Heading className={Margins.top16 + " " + Margins.bottom8}>Volume</Heading>
            <Slider
                markers={[0, 25, 50, 75, 100]}
                minValue={0}
                maxValue={100}
                initialValue={s.soundVolume ?? 70}
                onValueChange={(v: number) => s.soundVolume = Math.round(v)}
                onValueRender={(v: number) => `${Math.round(v)}%`}
                stickToMarkers={false}
            />

            <Divider className={Margins.top16 + " " + Margins.bottom16} />

            <Heading className={Margins.bottom8}>🔔 Notifications</Heading>
            <Paragraph className={Margins.bottom8} style={{ color: "var(--text-muted)" }}>
                Plays for new messages, DMs and mentions.
            </Paragraph>
            <Picker
                value={s.notificationSound ?? "pop"}
                options={opts(NOTIFICATION_PRESETS)}
                onChange={v => s.notificationSound = v}
                onPreview={previewNotification}
            />
            <FormSwitch
                className={Margins.top8}
                title="Sound with notification banners"
                description="Play the notification sound when a macOS-style banner appears"
                value={s.bannerSound}
                onChange={v => s.bannerSound = v}
            />

            <Divider className={Margins.top16 + " " + Margins.bottom16} />

            <Heading className={Margins.bottom8}>📞 Calls</Heading>
            <Paragraph className={Margins.bottom8} style={{ color: "var(--text-muted)" }}>Incoming call ringtone</Paragraph>
            <Picker
                value={s.ringtone ?? "marimba"}
                options={opts(RINGTONES, true)}
                onChange={v => s.ringtone = v}
                onPreview={v => v !== "discord" && previewRingtone(v)}
            />
            <Paragraph className={Margins.top16 + " " + Margins.bottom8} style={{ color: "var(--text-muted)" }}>When you are calling someone</Paragraph>
            <Picker
                value={s.outgoingTone ?? "soft"}
                options={opts(OUTGOING, true)}
                onChange={v => s.outgoingTone = v}
                onPreview={v => v !== "discord" && previewRingtone(v, true)}
            />
            <Flex className={Margins.top8}>
                <Button size="small" variant="secondary" onClick={stopLoop}>■ Stop preview</Button>
            </Flex>

            <Divider className={Margins.top16 + " " + Margins.bottom16} />

            <Heading className={Margins.bottom8}>🎧 Other sounds</Heading>
            <FormSwitch
                title="Sent message"
                description="A soft whoosh when you send a message"
                value={s.soundSent}
                onChange={v => { s.soundSent = v; if (v) playSound("sent", true); }}
            />
            <FormSwitch
                title="Join and leave voice"
                description="When you or someone else joins or leaves your voice channel"
                value={s.soundVoice}
                onChange={v => { s.soundVoice = v; if (v) playSound("join", true); }}
            />
            <FormSwitch
                title="Mute and deafen"
                value={s.soundMute}
                onChange={v => { s.soundMute = v; if (v) playSound("mute", true); }}
            />
            <FormSwitch
                title="Small UI sounds"
                description="Tapbacks, opening Launchpad, Control Center and Quick Look"
                value={s.soundUi}
                onChange={v => { s.soundUi = v; if (v) playSound("tapback", true); }}
                hideBorder
            />
        </SettingsTab>
    );
}

export default wrapTab(SoundsTab, "Sounds");

export function SpeakerIcon({ width = 24, height = 24, className }: { width?: number | string; height?: number | string; className?: string; }) {
    return (
        <svg width={width} height={height} viewBox="0 0 24 24" className={className} role="img">
            <path fill="currentColor" d="M11.38 3.08a1 1 0 0 1 .62.92v16a1 1 0 0 1-1.7.7L5.58 16H3a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1h2.59l4.7-4.7a1 1 0 0 1 1.1-.22Z" />
            <path fill="currentColor" d="M15.1 8.46a1 1 0 0 1 1.41 0 5 5 0 0 1 0 7.08 1 1 0 1 1-1.41-1.42 3 3 0 0 0 0-4.24 1 1 0 0 1 0-1.42Z" />
            <path fill="currentColor" d="M17.92 5.64a1 1 0 0 1 1.42 0 9 9 0 0 1 0 12.72 1 1 0 1 1-1.42-1.41 7 7 0 0 0 0-9.9 1 1 0 0 1 0-1.41Z" />
        </svg>
    );
}
