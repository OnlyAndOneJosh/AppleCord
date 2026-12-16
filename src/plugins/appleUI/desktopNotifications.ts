/*
 * Desktop notifications (the ones Windows shows when Discord is in the background)
 * become macOS-style banners in the corner of the screen.
 *
 * Discord shows them with the web Notification API, so we put our own Notification
 * class in its place. If the AppleCord native side is missing (e.g. Discord in a browser)
 * we leave the real one alone.
 */

import { PluginNative } from "@utils/types";

import { settings } from "./settings";

let Real: typeof Notification | null = null;

/**
 * Must run as early as possible (AppleBoot calls it at startup), because Discord keeps
 * its own reference to window.Notification once its code has loaded.
 */
export function startDesktopNotifications() {
    if (Real) return () => { };
    const Native = (VencordNative as any)?.pluginHelpers?.AppleUI as PluginNative<typeof import("./native")> | undefined;
    if (!Native?.showMacNotification || typeof window.Notification !== "function") return () => { };
    const show = Native.showMacNotification;

    Real = window.Notification;
    const RealN = Real;

    class AppleNotification extends EventTarget {
        title: string;
        body: string;
        icon: string;
        tag: string;
        data: any;
        onclick: ((ev: Event) => any) | null = null;
        onclose: ((ev: Event) => any) | null = null;
        onshow: ((ev: Event) => any) | null = null;
        onerror: ((ev: Event) => any) | null = null;
        private real: Notification | null = null;

        static get permission() { return RealN.permission; }
        static requestPermission(...args: any[]) { return (RealN.requestPermission as any)(...args); }

        constructor(title: string, options: NotificationOptions = {}) {
            super();
            this.title = title;
            this.body = options.body ?? "";
            this.icon = (options as any).icon ?? "";
            this.tag = options.tag ?? "";
            this.data = options.data;

            // Focus mode: no banner at all
            if (settings.store.focus) return;

            if (!settings.store.desktopBanners) {
                this.real = new RealN(title, options);
                this.real.onclick = ev => this.fire("click", ev);
                this.real.onclose = ev => this.fire("close", ev);
                return;
            }

            setTimeout(() => {
                this.fire("show", new Event("show"));
                show(this.title, this.body, this.icon)
                    .then(r => {
                        if (r === "click") this.fire("click", new Event("click"));
                        this.fire("close", new Event("close"));
                    })
                    .catch(() => { });
            });
        }

        private fire(type: "click" | "close" | "show", ev: Event) {
            try { (this as any)["on" + type]?.call(this, ev); } catch { }
            try { this.dispatchEvent(new Event(type)); } catch { }
        }

        close() { this.real?.close(); }
    }

    (window as any).Notification = AppleNotification;
    return () => {
        if (Real) (window as any).Notification = Real;
        Real = null;
    };
}
