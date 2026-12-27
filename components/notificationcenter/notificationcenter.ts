/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: NotificationCenter
 * 📜 PURPOSE: Aggregated in-app notification panel with bell trigger, unread
 *             badge, category filters, read/unread state, dismiss, and
 *             deep-link navigation.
 * 🔗 RELATES: [[EnterpriseTheme]], [[NotificationCenterSpec]], [[Toast]]
 * ⚡ FLOW: [Consumer App] -> [createNotificationCenter()] -> [Bell + Panel]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

const LOG_PREFIX = "[NotificationCenter]";
const _lu = (typeof window.createLogUtility === "function")
    ? window.createLogUtility().getLogger(LOG_PREFIX.slice(1, -1))
    : null;
const LOCAL_HOSTS = /^(localhost|127\.0\.0\.1|\[::1\]|.+\.localhost)$/;
// LOG-6. Read per call, never captured. A const freezes the flag at script
// evaluation, so a console toggle on a live page did nothing. The semantics
// match isGlobalFlagSet in logutility.ts: unset means "decide from the host"
// for debug and "off" for trace. See FRONTEND_LOGGING.md section 1.3.
function _dbg(): boolean
{
    const f = window.__ebt_debug_logging;
    return f === undefined ? LOCAL_HOSTS.test(location.hostname) : !!f;
}
function _trc(): boolean { return !!window.__ebt_trace_logging; }
function logInfo(...a: unknown[]): void
{
    _lu ? _lu.info(...a) : console.log(new Date().toISOString(), "[INFO]", LOG_PREFIX, ...a);
}
function logWarn(...a: unknown[]): void
{
    _lu ? _lu.warn(...a) : console.warn(new Date().toISOString(), "[WARN]", LOG_PREFIX, ...a);
}
function logError(...a: unknown[]): void
{
    _lu ? _lu.error(...a) : console.error(new Date().toISOString(), "[ERROR]", LOG_PREFIX, ...a);
}
function logDebug(...a: unknown[]): void
{
    _lu ? _lu.debug(...a) : _dbg() && console.debug(new Date().toISOString(), "[DEBUG]", LOG_PREFIX, ...a);
}
function logTrace(...a: unknown[]): void
{
    _lu ? _lu.trace(...a) : _trc() && console.debug(new Date().toISOString(), "[TRACE]", LOG_PREFIX, ...a);
}

// LOG-4a DECLARES ALL FIVE SHIMS IN EVERY COMPONENT, used or not, so a
// developer adding a log line never has to wire one up. `noUnusedLocals`
// is on (UNUSED-1), and this reference is what says that uniformity is
// deliberate rather than an oversight. Deleting a shim to silence the
// compiler is the wrong repair: `dynamicVerboseShims` holds the logDebug
// and logTrace population as a floor, and the preamble is the contract
// FRONTEND_LOGGING.md section 1.1 states.
void [logInfo, logWarn, logError, logDebug, logTrace];

const DEFAULT_PANEL_WIDTH = 380;
const DEFAULT_MAX_VISIBLE_BADGE = 99;
const PANEL_Z_INDEX = 1070;
const DEFAULT_SHELVE_MINUTES = [15, 60, 240];
// setTimeout holds a signed 32-bit delay; a longer one fires at once.
const MAX_TIMEOUT = 2147483647;
const MS_PER_MINUTE = 60000;
const ADVICE_ICON = "bi-stars";

const KINDS = ["notification", "alert", "advice"] as const;
/** Most severe first: the order of the alerts and of the bell's counts. */
const SEVERITIES = ["alarm", "warning", "caution"] as const;
const SEVERITY_ICONS: Record<AlertSeverity, string> = {
    alarm: "bi-exclamation-octagon-fill",
    warning: "bi-exclamation-triangle-fill",
    caution: "bi-exclamation-circle-fill",
};
const SEVERITY_NAMES: Record<AlertSeverity, [string, string]> = {
    alarm: ["Alarm", "alarms"],
    warning: ["Warning", "warnings"],
    caution: ["Caution", "cautions"],
};
/** The fields only an alert takes. */
const ALERT_FIELDS = ["severity", "acknowledged", "shelvedUntil"] as const;

let instanceCounter = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** "notification" informs, "alert" needs a person to act, and "advice" suggests an action. */
export type NotificationKind = typeof KINDS[number];

/** An alert's severity: alarm, warning or caution, from most to least severe. */
export type AlertSeverity = typeof SEVERITIES[number];

/** The number of unacknowledged alerts of each severity that are not shelved. */
export type AlertCounts = Record<AlertSeverity, number>;

/** A single notification item. */
export interface NotificationItem
{
    /** Unique identifier. */
    id: string;
    /** Notification title. */
    title: string;
    /** Detail message text. */
    message?: string;
    /** Category key matching a configured category. */
    category?: string;
    /** Bootstrap Icons class for the notification icon. */
    icon?: string;
    /** Avatar image URL (alternative to icon). */
    avatarUrl?: string;
    /** ISO timestamp string or Date. */
    timestamp: string | Date;
    /** Whether the notification has been read. Default: false. */
    read?: boolean;
    /** Arbitrary data payload for click callbacks. */
    data?: unknown;
    /**
     * The kind of message. An alert is pinned on top until the host removes it, and
     * advice has Accept and Dismiss buttons. Default: "notification".
     */
    kind?: NotificationKind;
    /** An alert's severity. Required for an alert, and only for an alert. */
    severity?: AlertSeverity;
    /** Whether a person has acknowledged the alert. Only for an alert. Default: false. */
    acknowledged?: boolean;
    /** The alert is hidden until this time, and then comes back. Only for an alert. */
    shelvedUntil?: string | Date;
}

/** A category tab for filtering notifications. */
export interface NotificationCategory
{
    /** Unique key matching NotificationItem.category. */
    id: string;
    /** Display label. */
    label: string;
    /** Bootstrap Icons class. */
    icon?: string;
}

/** Configuration options for the NotificationCenter component. */
export interface NotificationCenterOptions
{
    /** Container element to mount the bell trigger into. Required. */
    container: HTMLElement;
    /** Initial notifications. */
    notifications?: NotificationItem[];
    /** Category filter tabs. Default: single "All" tab. */
    categories?: NotificationCategory[];
    /** Panel width in px. Default: 380. */
    panelWidth?: number;
    /** Size variant. Default: "md". */
    size?: "sm" | "md" | "lg";
    /** Additional CSS class(es) on root. */
    cssClass?: string;
    /** Callback when a notification is clicked. */
    onNotificationClick?: (notification: NotificationItem) => void;
    /** Callback when a notification is dismissed. */
    onDismiss?: (id: string) => void;
    /** Callback when unread count changes. */
    onUnreadCountChange?: (count: number) => void;
    /** Callback when "Mark all read" is clicked. */
    onMarkAllRead?: () => void;
    /** Empty state message. Default: "No notifications". */
    emptyMessage?: string;
    /** The lengths a person can shelve an alert for, in minutes. Default: 15, 60 and 240. */
    shelveMinutes?: number[];
    /** A person acknowledged these alerts, one, or all with Acknowledge all. */
    onAcknowledge?: (ids: string[]) => void;
    /** A person shelved an alert until a time, or unshelved it, with null. */
    onShelve?: (id: string, until: Date | null) => void;
    /** A person accepted a piece of advice. It leaves the list. */
    onAccept?: (notification: NotificationItem) => void;
}

/** Public handle for controlling a NotificationCenter instance. */
export interface NotificationCenterHandle
{
    addNotification(notification: NotificationItem): void;
    removeNotification(id: string): void;
    markRead(id: string): void;
    markAllRead(): void;
    getUnreadCount(): number;
    setNotifications(notifications: NotificationItem[]): void;
    getNotifications(): NotificationItem[];
    setCategories(categories: NotificationCategory[]): void;
    open(): void;
    close(): void;
    toggle(): void;
    getElement(): HTMLElement;
    destroy(): void;
    /** Acknowledges an alert. Throws for an id that is not an alert here. */
    acknowledge(id: string): void;
    /** Acknowledges every unacknowledged alert that is not shelved. */
    acknowledgeAll(): void;
    /** Hides an alert for a number of minutes. Throws for an id that is not an alert here. */
    shelve(id: string, minutes: number): void;
    /** Brings a shelved alert back now. Throws for an id that is not an alert here. */
    unshelve(id: string): void;
    /** The number of unacknowledged alerts of each severity that are not shelved. */
    getAlertCounts(): AlertCounts;

    /** The surface contract (additive): NotificationCenter has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /**
     * Subscribes to "notificationClick" (the item without its data), "dismiss" (the id),
     * "markAllRead" (the ids that were unread), "acknowledge" (the ids), "shelve" ({ id, until },
     * with until null for Unshelve) or "accept" (the advice without its data). Returns the unsubscribe.
     */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** Nothing to capture (ADR-229). */
    getState(): Record<string, unknown>;
    /** Nothing to restore (ADR-229). */
    setState(state: Record<string, unknown>): void;
}

/** The channels on("...") accepts. */
const CHANNELS = ["notificationClick", "dismiss", "markAllRead", "acknowledge", "shelve", "accept"] as const;

// ============================================================================
// DOM HELPERS
// ============================================================================

function createElement(tag: string, className?: string): HTMLElement
{
    const el = document.createElement(tag);
    if (className) { el.className = className; }
    return el;
}

function setAttr(el: HTMLElement, attrs: Record<string, string>): void
{
    for (const [key, value] of Object.entries(attrs))
    {
        el.setAttribute(key, value);
    }
}

/** The item's kind, with the default. */
function kindOf(n: NotificationItem): NotificationKind
{
    return n.kind ?? "notification";
}

/** When the alert's shelf ends, in ms, or 0 when it has none. */
function shelfEnd(n: NotificationItem): number
{
    return n.shelvedUntil === undefined ? 0 : new Date(n.shelvedUntil).getTime();
}

/** Throws for an unknown kind, an alert with no known severity, or an alert field on another kind. */
function checkItem(n: NotificationItem, where: string): void
{
    const kind = kindOf(n);

    if (!(KINDS as readonly string[]).includes(kind))
    {
        throw new Error(
            `${LOG_PREFIX} ${where}: "${n.id}" has kind "${kind}". Use "notification", "alert" or "advice".`);
    }

    if (kind !== "alert")
    {
        const field = ALERT_FIELDS.find(f => n[f] !== undefined);

        if (field !== undefined)
        {
            throw new Error(`${LOG_PREFIX} ${where}: "${n.id}" has ${field}, which only an alert takes. `
                + "Give it kind \"alert\", or leave the field out.");
        }

        return;
    }

    if (!(SEVERITIES as readonly unknown[]).includes(n.severity))
    {
        throw new Error(`${LOG_PREFIX} ${where}: the alert "${n.id}" has severity "${String(n.severity)}". `
            + "Use \"alarm\", \"warning\" or \"caution\".");
    }

    if (n.shelvedUntil !== undefined && Number.isNaN(shelfEnd(n)))
    {
        throw new Error(`${LOG_PREFIX} ${where}: the alert "${n.id}" has a shelvedUntil that is not a date.`);
    }
}

/** The alert order: most severe first, then unacknowledged before acknowledged, then newest first. */
function byAlertOrder(a: NotificationItem, b: NotificationItem): number
{
    const rank = (n: NotificationItem): number => SEVERITIES.indexOf(n.severity as AlertSeverity);
    const bySeverity = rank(a) - rank(b);

    if (bySeverity !== 0) { return bySeverity; }
    if (!a.acknowledged !== !b.acknowledged) { return a.acknowledged ? 1 : -1; }

    return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
}

/** The item as an event sends it: no data, and its dates as ISO strings. */
function payloadOf(n: NotificationItem): Record<string, unknown>
{
    const { data: _data, ...copy } = n;
    const iso = (d: string | Date): string => d instanceof Date ? d.toISOString() : d;

    return {
        ...copy,
        timestamp: iso(copy.timestamp),
        ...(copy.shelvedUntil === undefined ? {} : { shelvedUntil: iso(copy.shelvedUntil) }),
    };
}

/** A time of day, with the weekday when it is not today, such as "14:30" or "Tue 09:00". */
function formatClock(ms: number): string
{
    const at = new Date(ms);
    const today = at.toDateString() === new Date().toDateString();

    return at.toLocaleString(undefined, today
        ? { hour: "numeric", minute: "2-digit" }
        : { weekday: "short", hour: "numeric", minute: "2-digit" });
}

/** A shelve length, in hours when it is whole hours, such as "15 min" or "1 hr". */
function formatLength(minutes: number, display: "short" | "long"): string
{
    const hours = minutes % 60 === 0;

    return new Intl.NumberFormat(undefined, { style: "unit", unit: hours ? "hour" : "minute", unitDisplay: display })
        .format(hours ? minutes / 60 : minutes);
}

/** Throws unless the minutes are each a positive, finite number. */
function checkMinutes(minutes: unknown, where: string): void
{
    if (typeof minutes !== "number" || !Number.isFinite(minutes) || minutes <= 0)
    {
        throw new Error(`${LOG_PREFIX} ${where}: ${String(minutes)} is not a positive number of minutes.`);
    }
}

// ============================================================================
// NOTIFICATION CENTER CLASS
// ============================================================================

class NotificationCenter implements NotificationCenterHandle
{
    private readonly id: string;
    private readonly container: HTMLElement;
    private readonly options: NotificationCenterOptions;

    private notifications: NotificationItem[] = [];
    private categories: NotificationCategory[] = [];
    private activeCategory = "all";
    private panelWidth: number;
    private size: string;
    private isOpen = false;
    private destroyed = false;
    private readonly handlers = new Map<string, Set<(payload: unknown) => void>>(
        CHANNELS.map(c => [c, new Set()])
    );

    private bellEl: HTMLElement | null = null;
    private badgeEl: HTMLElement | null = null;
    private panelEl: HTMLElement | null = null;
    private listEl: HTMLElement | null = null;
    private liveRegion: HTMLElement | null = null;
    private alarmRegion: HTMLElement | null = null;
    private severityEl: HTMLElement | null = null;

    private readonly shelveMinutes: number[];
    private shelfTimer: ReturnType<typeof setTimeout> | null = null;
    /** The alerts shelved when the timer was last set, so each return can be read out. */
    private shelvedIds = new Set<string>();
    /** The alert whose Shelve choices are showing. */
    private shelving: string | null = null;
    /** Whether the Shelved line is open. */
    private showShelved = false;

    private boundOutsideClick: (e: MouseEvent) => void;
    private boundKeyDown: (e: KeyboardEvent) => void;

    constructor(options: NotificationCenterOptions)
    {
        instanceCounter++;
        this.id = `notificationcenter-${instanceCounter}`;
        this.container = options.container;
        this.options = options;
        this.panelWidth = options.panelWidth ?? DEFAULT_PANEL_WIDTH;
        this.size = options.size ?? "md";

        const minutes = options.shelveMinutes ?? DEFAULT_SHELVE_MINUTES;

        if (!Array.isArray(minutes) || minutes.length === 0)
        {
            throw new Error(`${LOG_PREFIX} shelveMinutes must be a list of one or more lengths in minutes.`);
        }

        minutes.forEach(m => checkMinutes(m, "shelveMinutes"));
        this.shelveMinutes = [...minutes];

        this.notifications = [...(options.notifications ?? [])];
        this.notifications.forEach(n => checkItem(n, "notifications"));
        this.categories = options.categories
            ? [{ id: "all", label: "All" }, ...options.categories]
            : [{ id: "all", label: "All" }];

        this.boundOutsideClick = (e) => this.handleOutsideClick(e);
        this.boundKeyDown = (e) => this.handleKeyDown(e);

        this.buildBell();
        this.buildPanel();
        this.buildLiveRegion();
        this.updateBadge();
        this.scheduleShelf();

        document.addEventListener("pointerdown", this.boundOutsideClick, true);
        document.addEventListener("keydown", this.boundKeyDown, true);

        logInfo("Created", this.id);
    }

    // ====================================================================
    // PUBLIC API
    // ====================================================================

    addNotification(notification: NotificationItem): void
    {
        checkItem(notification, "addNotification");
        this.notifications.unshift({ ...notification, read: notification.read ?? false });
        this.updateBadge();
        this.pulseBell();

        if (this.isOpen) { this.renderList(); }
        this.scheduleShelf();
        this.announceNew(notification);
    }

    removeNotification(id: string): void
    {
        this.notifications = this.notifications.filter(n => n.id !== id);
        this.updateBadge();

        if (this.isOpen) { this.renderList(); }
        this.scheduleShelf();
    }

    markRead(id: string): void
    {
        const n = this.notifications.find(item => item.id === id);

        // ADR-200. Marking an id that is already read IS idempotent,
        // and marking one that was never here is not the same thing:
        // the caller asked for a state this centre cannot reach, and
        // the silent return left the badge wrong with no way to find
        // out (ERR-1).
        if (n === undefined)
        {
            throw new Error(
                `${LOG_PREFIX} markRead: no notification with id "${id}". `
                + "Pass an id from getNotifications().");
        }

        if (!n.read)
        {
            n.read = true;
            this.updateBadge();
            if (this.isOpen) { this.renderList(); }
        }
    }

    markAllRead(): void
    {
        // An alert has no read state: acknowledgment takes its place.
        const readable = this.notifications.filter(n => kindOf(n) !== "alert");
        const newlyRead = readable.filter(n => !n.read).map(n => n.id);

        for (const n of readable)
        {
            n.read = true;
        }
        this.updateBadge();
        if (this.isOpen) { this.renderList(); }
        if (this.options.onMarkAllRead) { this.options.onMarkAllRead(); }
        this.emit("markAllRead", newlyRead);
    }

    getUnreadCount(): number
    {
        return this.notifications.filter(n => !n.read && kindOf(n) !== "alert").length;
    }

    setNotifications(notifications: NotificationItem[]): void
    {
        notifications.forEach(n => checkItem(n, "setNotifications"));
        this.notifications = notifications.map(n => ({
            ...n, read: n.read ?? false
        }));
        this.updateBadge();
        if (this.isOpen) { this.renderList(); }
        this.scheduleShelf();
    }

    getNotifications(): NotificationItem[]
    {
        return [...this.notifications];
    }

    setCategories(categories: NotificationCategory[]): void
    {
        this.categories = [{ id: "all", label: "All" }, ...categories];
        this.activeCategory = "all";
        if (this.isOpen) { this.renderPanel(); }
    }

    open(): void
    {
        if (this.isOpen || this.destroyed) { return; }
        this.isOpen = true;
        this.renderPanel();
        this.panelEl?.classList.add("notificationcenter-panel-open");
        this.bellEl?.setAttribute("aria-expanded", "true");
    }

    close(): void
    {
        if (!this.isOpen) { return; }
        this.isOpen = false;
        this.panelEl?.classList.remove("notificationcenter-panel-open");
        this.bellEl?.setAttribute("aria-expanded", "false");
    }

    toggle(): void
    {
        if (this.isOpen) { this.close(); } else { this.open(); }
    }

    getElement(): HTMLElement
    {
        return this.bellEl as HTMLElement;
    }

    acknowledge(id: string): void
    {
        const n = this.alertOf(id, "acknowledge");

        if (n.acknowledged) { return; }
        n.acknowledged = true;
        this.alertsChanged();
    }

    acknowledgeAll(): void
    {
        const pending = this.pending();

        if (pending.length === 0) { return; }
        pending.forEach(n => { n.acknowledged = true; });
        this.alertsChanged();
    }

    shelve(id: string, minutes: number): void
    {
        checkMinutes(minutes, "shelve");
        this.alertOf(id, "shelve").shelvedUntil = new Date(Date.now() + minutes * MS_PER_MINUTE);
        this.alertsChanged();
    }

    unshelve(id: string): void
    {
        const n = this.alertOf(id, "unshelve");

        if (n.shelvedUntil === undefined) { return; }
        delete n.shelvedUntil;
        this.alertsChanged();
    }

    getAlertCounts(): AlertCounts
    {
        const counts: AlertCounts = { alarm: 0, warning: 0, caution: 0 };

        for (const n of this.pending())
        {
            counts[n.severity as AlertSeverity]++;
        }

        return counts;
    }

    // ── Surface contract (additive, readiness step 2 B6) ──

    /** NotificationCenter has no data slots; use setNotifications() or setCategories(). */
    setData(slot: string, _value: unknown): void
    {
        throw new Error(
            `${LOG_PREFIX} setData("${slot}"): NotificationCenter has no data slots. `
            + "Use setNotifications() or setCategories().");
    }

    /** Subscribes to a channel; returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        const set = this.handlers.get(channel);

        if (!set)
        {
            throw new Error(
                `${LOG_PREFIX} on("${channel}"): the valid channels are ${CHANNELS.map(c => `"${c}"`).join(", ")}.`);
        }

        set.add(handler);

        return () => { set.delete(handler); };
    }

    /** Nothing to capture (ADR-229). */
    getState(): Record<string, unknown>
    {
        return {};
    }

    /** Nothing to restore (ADR-229). */
    setState(_state: Record<string, unknown>): void
    {
        // No state keys.
    }

    /** Delivers a JSON payload to every handler of a channel; a throwing handler is logged, not propagated. */
    private emit(channel: typeof CHANNELS[number], payload: unknown): void
    {
        for (const handler of this.handlers.get(channel) as Set<(payload: unknown) => void>)
        {
            try
            {
                handler(payload);
            }
            catch (err)
            {
                logError(`${channel} handler threw:`, err);
            }
        }
    }

    destroy(): void
    {
        if (this.destroyed) { return; }
        this.destroyed = true;
        for (const set of this.handlers.values()) { set.clear(); }
        this.close();

        if (this.shelfTimer !== null)
        {
            clearTimeout(this.shelfTimer);
            this.shelfTimer = null;
        }

        document.removeEventListener("pointerdown", this.boundOutsideClick, true);
        document.removeEventListener("keydown", this.boundKeyDown, true);

        this.bellEl?.parentNode?.removeChild(this.bellEl);
        this.panelEl?.parentNode?.removeChild(this.panelEl);
        this.liveRegion?.parentNode?.removeChild(this.liveRegion);
        this.alarmRegion?.parentNode?.removeChild(this.alarmRegion);
        logInfo("Destroyed", this.id);
    }

    // ====================================================================
    // PRIVATE: BELL TRIGGER
    // ====================================================================

    private buildBell(): void
    {
        const sizeClass = this.size !== "md"
            ? ` notificationcenter-${this.size}` : "";
        const extra = this.options.cssClass
            ? ` ${this.options.cssClass}` : "";

        this.bellEl = createElement(
            "button",
            `notificationcenter-bell${sizeClass}${extra}`
        );
        setAttr(this.bellEl, {
            type: "button",
            "aria-label": "Notifications",
            "aria-haspopup": "true",
            "aria-expanded": "false"
        });

        const icon = createElement("i", "bi bi-bell");
        setAttr(icon, { "aria-hidden": "true" });
        this.bellEl.appendChild(icon);

        this.badgeEl = createElement("span", "notificationcenter-badge");
        this.badgeEl.style.display = "none";
        this.bellEl.appendChild(this.badgeEl);

        // The bell's name says the counts, so the chips are hidden from a screen reader.
        this.severityEl = createElement("span", "notificationcenter-severities");
        setAttr(this.severityEl, { "aria-hidden": "true" });
        this.severityEl.hidden = true;
        this.bellEl.appendChild(this.severityEl);

        this.bellEl.addEventListener("click", () => this.toggle());
        this.container.appendChild(this.bellEl);
    }

    private updateBadge(): void
    {
        const count = this.getUnreadCount();
        this.updateSeverity();
        if (!this.badgeEl) { return; }

        if (count === 0)
        {
            this.badgeEl.style.display = "none";
            this.badgeEl.textContent = "";
        }
        else
        {
            this.badgeEl.style.display = "";
            this.badgeEl.textContent = count > DEFAULT_MAX_VISIBLE_BADGE
                ? `${DEFAULT_MAX_VISIBLE_BADGE}+`
                : String(count);
        }

        if (this.options.onUnreadCountChange)
        {
            this.options.onUnreadCountChange(count);
        }
    }

    /** Shows a chip for each severity with unacknowledged alerts, and names the counts on the bell. */
    private updateSeverity(): void
    {
        if (!this.severityEl || !this.bellEl) { return; }

        const counts = this.getAlertCounts();
        const shown = SEVERITIES.filter(s => counts[s] > 0);

        this.severityEl.replaceChildren(...shown.map(s => this.buildSeverityChip(s, counts[s])));
        this.severityEl.hidden = shown.length === 0;

        const spoken = shown.map(s =>
            `${counts[s]} ${counts[s] === 1 ? SEVERITY_NAMES[s][0].toLowerCase() : SEVERITY_NAMES[s][1]}`);

        this.bellEl.setAttribute("aria-label", ["Notifications", ...spoken].join(", "));
    }

    private buildSeverityChip(severity: AlertSeverity, count: number): HTMLElement
    {
        const chip = createElement("span", `notificationcenter-severity notificationcenter-severity-${severity}`);
        chip.setAttribute("data-severity", severity);
        chip.appendChild(this.buildIcon(SEVERITY_ICONS[severity]));

        const text = createElement("span");
        text.textContent = count > DEFAULT_MAX_VISIBLE_BADGE ? `${DEFAULT_MAX_VISIBLE_BADGE}+` : String(count);
        chip.appendChild(text);

        return chip;
    }

    private buildIcon(icon: string): HTMLElement
    {
        const el = createElement("i", `bi ${icon}`);
        setAttr(el, { "aria-hidden": "true" });

        return el;
    }

    private pulseBell(): void
    {
        if (!this.bellEl) { return; }
        this.bellEl.classList.remove("notificationcenter-bell-pulse");
        void this.bellEl.offsetWidth;
        this.bellEl.classList.add("notificationcenter-bell-pulse");
    }

    // ====================================================================
    // PRIVATE: PANEL
    // ====================================================================

    private buildPanel(): void
    {
        this.panelEl = createElement("div", "notificationcenter-panel");
        this.panelEl.id = `${this.id}-panel`;
        this.panelEl.style.width = `${this.panelWidth}px`;
        this.panelEl.style.zIndex = String(PANEL_Z_INDEX);
        setAttr(this.panelEl, {
            role: "region",
            "aria-label": "Notifications"
        });

        document.body.appendChild(this.panelEl);
    }

    private renderPanel(): void
    {
        if (!this.panelEl) { return; }
        this.panelEl.innerHTML = "";

        this.panelEl.appendChild(this.buildPanelHeader());
        if (this.categories.length > 1)
        {
            this.panelEl.appendChild(this.buildCategoryTabs());
        }

        this.listEl = createElement("div", "notificationcenter-list");
        // Canvas anchors name this region rather than counting it (ADR-162).
        this.listEl.setAttribute("data-dui-region", "notificationcenter:list");
        setAttr(this.listEl, { role: "list" });
        this.panelEl.appendChild(this.listEl);
        this.renderList();
    }

    private buildPanelHeader(): HTMLElement
    {
        const header = createElement("div", "notificationcenter-header");

        const title = createElement("span", "notificationcenter-title");
        title.textContent = "Notifications";
        header.appendChild(title);

        const actions = createElement("div", "notificationcenter-header-actions");

        const markAllBtn = createElement("button", "notificationcenter-mark-all");
        setAttr(markAllBtn, { type: "button" });
        markAllBtn.textContent = "Mark all read";
        markAllBtn.addEventListener("click", () => this.markAllRead());
        actions.appendChild(markAllBtn);

        const closeBtn = createElement("button", "notificationcenter-close");
        setAttr(closeBtn, { type: "button", "aria-label": "Close" });
        const closeIcon = createElement("i", "bi bi-x-lg");
        setAttr(closeIcon, { "aria-hidden": "true" });
        closeBtn.appendChild(closeIcon);
        closeBtn.addEventListener("click", () => this.close());
        actions.appendChild(closeBtn);

        header.appendChild(actions);
        return header;
    }

    // ====================================================================
    // PRIVATE: CATEGORY TABS
    // ====================================================================

    private buildCategoryTabs(): HTMLElement
    {
        const tabs = createElement("div", "notificationcenter-tabs");
        tabs.setAttribute("data-dui-region", "notificationcenter:tabs");
        setAttr(tabs, { role: "tablist" });

        for (const cat of this.categories)
        {
            const tab = this.buildCategoryTab(cat);
            tabs.appendChild(tab);
        }
        return tabs;
    }

    private buildCategoryTab(cat: NotificationCategory): HTMLElement
    {
        const isActive = cat.id === this.activeCategory;
        const tab = createElement("button",
            `notificationcenter-tab${isActive ? " active" : ""}`
        );
        setAttr(tab, {
            type: "button",
            role: "tab",
            "aria-selected": String(isActive)
        });

        if (cat.icon)
        {
            const icon = createElement("i", `bi ${cat.icon}`);
            setAttr(icon, { "aria-hidden": "true" });
            tab.appendChild(icon);
        }

        const label = createElement("span");
        label.textContent = cat.label;
        tab.appendChild(label);

        tab.addEventListener("click", () =>
        {
            this.activeCategory = cat.id;
            this.renderPanel();
        });

        return tab;
    }

    // ====================================================================
    // PRIVATE: NOTIFICATION LIST
    // ====================================================================

    private renderList(): void
    {
        if (!this.listEl) { return; }
        this.listEl.innerHTML = "";

        const filtered = this.getFilteredNotifications();

        if (filtered.length === 0)
        {
            this.listEl.appendChild(this.buildEmptyState());
            return;
        }

        const now = Date.now();
        const alerts = filtered.filter(n => kindOf(n) === "alert");
        const live = alerts.filter(n => shelfEnd(n) <= now).sort(byAlertOrder);
        const shelved = alerts.filter(n => shelfEnd(n) > now).sort((a, b) => shelfEnd(a) - shelfEnd(b));
        const advice = filtered.filter(n => kindOf(n) === "advice");

        if (alerts.length > 0)
        {
            this.listEl.appendChild(this.buildAlertGroup(live, shelved));
        }

        if (advice.length > 0)
        {
            this.listEl.appendChild(this.buildKindGroup("Advice", advice));
        }

        const grouped = this.groupByDate(filtered.filter(n => kindOf(n) === "notification"));
        for (const [label, items] of grouped)
        {
            this.listEl.appendChild(this.buildDateGroup(label, items));
        }
    }

    /** The alerts, pinned on top, then the Shelved line and, when it is open, the shelved alerts. */
    private buildAlertGroup(live: NotificationItem[], shelved: NotificationItem[]): HTMLElement
    {
        const group = this.buildKindGroup("Alerts", live);
        const label = group.firstElementChild as HTMLElement;
        const unacknowledged = live.filter(n => !n.acknowledged);

        group.classList.add("notificationcenter-alerts");

        if (unacknowledged.length > 0)
        {
            const all = this.buildAction("Acknowledge all", "notificationcenter-ack-all");
            all.addEventListener("click", () => this.userAcknowledge(unacknowledged.map(n => n.id), null));
            label.appendChild(all);
        }

        if (shelved.length === 0) { return group; }

        const toggle = this.buildAction(`Shelved (${shelved.length})`, "notificationcenter-shelved-toggle");
        toggle.setAttribute("aria-expanded", String(this.showShelved));
        toggle.addEventListener("click", () =>
        {
            this.showShelved = !this.showShelved;
            this.renderList();
            this.listEl?.querySelector<HTMLElement>(".notificationcenter-shelved-toggle")?.focus();
        });
        group.appendChild(toggle);

        if (this.showShelved)
        {
            shelved.forEach(n => group.appendChild(this.buildRow(n)));
        }

        return group;
    }

    /** A labeled group of rows, with no date grouping. */
    private buildKindGroup(label: string, items: NotificationItem[]): HTMLElement
    {
        const group = createElement("div", "notificationcenter-group");
        const heading = createElement("div", "notificationcenter-group-label");
        const text = createElement("span");

        text.textContent = label;
        heading.appendChild(text);
        group.appendChild(heading);
        items.forEach(n => group.appendChild(this.buildRow(n)));

        return group;
    }

    private getFilteredNotifications(): NotificationItem[]
    {
        if (this.activeCategory === "all")
        {
            return this.notifications;
        }
        return this.notifications.filter(
            n => n.category === this.activeCategory
        );
    }

    private buildDateGroup(
        label: string,
        items: NotificationItem[]
    ): HTMLElement
    {
        const group = createElement("div", "notificationcenter-group");

        const heading = createElement("div", "notificationcenter-group-label");
        heading.textContent = label;
        group.appendChild(heading);

        for (const item of items)
        {
            group.appendChild(this.buildRow(item));
        }
        return group;
    }

    /** One row of any kind: the icon, the text, and the kind's buttons. */
    private buildRow(n: NotificationItem): HTMLElement
    {
        const kind = kindOf(n);
        const row = createElement("div", `notificationcenter-item${this.rowClasses(n)}`);
        setAttr(row, { role: "listitem", "data-id": n.id, tabindex: "0" });

        row.appendChild(kind === "alert"
            ? this.buildSeverityAvatar(n.severity as AlertSeverity) : this.buildItemAvatar(n));
        row.appendChild(this.buildItemContent(n));

        if (kind === "notification")
        {
            row.appendChild(this.buildItemDismiss(n));
        }
        else
        {
            (row.lastElementChild as HTMLElement).appendChild(kind === "alert"
                ? this.buildAlertActions(n) : this.buildAdviceActions(n));
        }

        row.addEventListener("click", () => this.handleNotificationClick(n));
        row.addEventListener("keydown", (e) =>
        {
            if (typeof e.key !== "string") { return; }
            logTrace("keydown handler");
            // A key on a button in the row belongs to that button, so Enter on Dismiss dismisses.
            if (e.target !== row) { return; }
            if (e.key === "Enter" || e.key === " ")
            {
                e.preventDefault();
                this.handleNotificationClick(n);
            }
            // An alert has no dismiss: the host removes it.
            if (e.key === "Delete" && kind !== "alert")
            {
                e.preventDefault();
                this.handleDismiss(n.id);
            }
        });

        return row;
    }

    private rowClasses(n: NotificationItem): string
    {
        const kind = kindOf(n);

        if (kind !== "alert")
        {
            return `${kind === "advice" ? " notificationcenter-advice" : ""}${n.read ? "" : " unread"}`;
        }

        const state = shelfEnd(n) > Date.now() ? " notificationcenter-shelved"
            : n.acknowledged ? " notificationcenter-acknowledged" : "";

        return ` notificationcenter-alert notificationcenter-alert-${n.severity}${state}`;
    }

    private buildSeverityAvatar(severity: AlertSeverity): HTMLElement
    {
        const avatar = createElement("div", `notificationcenter-item-avatar notificationcenter-severity-${severity}`);
        avatar.appendChild(this.buildIcon(SEVERITY_ICONS[severity]));

        return avatar;
    }

    /** A small button in a row or a heading; its click does not reach the row. */
    private buildAction(text: string, className: string): HTMLButtonElement
    {
        const btn = createElement("button", `notificationcenter-action ${className}`) as HTMLButtonElement;
        btn.type = "button";
        btn.textContent = text;
        btn.addEventListener("click", (e) => e.stopPropagation());

        return btn;
    }

    /** The severity and state line, then Acknowledge and Shelve, or Unshelve for a shelved alert. */
    private buildAlertActions(n: NotificationItem): HTMLElement
    {
        const box = createElement("div", "notificationcenter-item-actions");
        const state = createElement("div", "notificationcenter-item-state");
        const end = shelfEnd(n);
        const shelved = end > Date.now();
        const name = SEVERITY_NAMES[n.severity as AlertSeverity][0];

        state.textContent = shelved ? `${name}, back at ${formatClock(end)}`
            : n.acknowledged ? `${name}, acknowledged` : name;
        box.appendChild(state);

        if (shelved)
        {
            const back = this.buildAction("Unshelve", "notificationcenter-unshelve");
            back.addEventListener("click", () => this.userShelve(n, null));
            box.appendChild(back);

            return box;
        }

        if (!n.acknowledged)
        {
            const ack = this.buildAction("Acknowledge", "notificationcenter-ack notificationcenter-action-primary");
            ack.addEventListener("click", () => this.userAcknowledge([n.id], n.id));
            box.appendChild(ack);
        }

        const open = this.shelving === n.id;
        const shelve = this.buildAction("Shelve", "notificationcenter-shelve");
        shelve.setAttribute("aria-expanded", String(open));
        shelve.addEventListener("click", () =>
        {
            this.shelving = open ? null : n.id;
            this.renderList();
            const row = this.rowOf(n.id);
            (row?.querySelector<HTMLElement>(".notificationcenter-shelve-choice") ?? row)?.focus();
        });
        box.appendChild(shelve);

        if (open) { box.appendChild(this.buildShelveChoices(n)); }

        return box;
    }

    private buildShelveChoices(n: NotificationItem): HTMLElement
    {
        const choices = createElement("div", "notificationcenter-shelve-choices");
        setAttr(choices, { role: "group", "aria-label": "Shelve for" });

        for (const minutes of this.shelveMinutes)
        {
            const choice = this.buildAction(formatLength(minutes, "short"), "notificationcenter-shelve-choice");
            choice.setAttribute("aria-label", `Shelve for ${formatLength(minutes, "long")}`);
            choice.addEventListener("click", () => this.userShelve(n, minutes));
            choices.appendChild(choice);
        }

        return choices;
    }

    private buildAdviceActions(n: NotificationItem): HTMLElement
    {
        const box = createElement("div", "notificationcenter-item-actions");
        const accept = this.buildAction("Accept", "notificationcenter-accept notificationcenter-action-primary");
        const dismiss = this.buildAction("Dismiss", "notificationcenter-advice-dismiss");

        accept.addEventListener("click", () => this.handleAccept(n));
        dismiss.addEventListener("click", () => this.handleDismiss(n.id));
        box.append(accept, dismiss);

        return box;
    }

    /** Build avatar/icon for a notification item. */
    private buildItemAvatar(n: NotificationItem): HTMLElement
    {
        const avatar = createElement("div", "notificationcenter-item-avatar");

        if (n.avatarUrl)
        {
            const img = document.createElement("img");
            img.src = n.avatarUrl;
            img.alt = "";
            avatar.appendChild(img);
        }
        else
        {
            const icon = createElement("i",
                `bi ${n.icon ?? (kindOf(n) === "advice" ? ADVICE_ICON : "bi-bell")}`
            );
            setAttr(icon, { "aria-hidden": "true" });
            avatar.appendChild(icon);
        }
        return avatar;
    }

    /** Build title + message + timestamp for a notification item. */
    private buildItemContent(n: NotificationItem): HTMLElement
    {
        const content = createElement("div", "notificationcenter-item-content");

        const title = createElement("div", "notificationcenter-item-title");
        title.textContent = n.title;
        content.appendChild(title);

        if (n.message)
        {
            const msg = createElement("div", "notificationcenter-item-message");
            msg.textContent = n.message;
            content.appendChild(msg);
        }

        const ts = createElement("div", "notificationcenter-item-time");
        ts.textContent = this.formatRelativeTime(n.timestamp);
        content.appendChild(ts);

        return content;
    }

    /** Build dismiss button for a notification item. */
    private buildItemDismiss(n: NotificationItem): HTMLElement
    {
        const btn = createElement("button", "notificationcenter-item-dismiss");
        setAttr(btn, {
            type: "button",
            "aria-label": "Dismiss notification"
        });
        const icon = createElement("i", "bi bi-x");
        setAttr(icon, { "aria-hidden": "true" });
        btn.appendChild(icon);

        btn.addEventListener("click", (e) =>
        {
            e.stopPropagation();
            this.handleDismiss(n.id);
        });
        return btn;
    }

    private buildEmptyState(): HTMLElement
    {
        const empty = createElement("div", "notificationcenter-empty");
        const icon = createElement("i", "bi bi-bell-slash");
        setAttr(icon, { "aria-hidden": "true" });
        empty.appendChild(icon);

        const msg = createElement("p");
        msg.textContent = this.options.emptyMessage ?? "No notifications";
        empty.appendChild(msg);
        return empty;
    }

    // ====================================================================
    // PRIVATE: DATE GROUPING
    // ====================================================================

    private groupByDate(
        items: NotificationItem[]
    ): [string, NotificationItem[]][]
    {
        const now = new Date();
        const todayStart = new Date(
            now.getFullYear(), now.getMonth(), now.getDate()
        ).getTime();
        const yesterdayStart = todayStart - 86400000;

        const groups = new Map<string, NotificationItem[]>();

        for (const item of items)
        {
            const ts = new Date(item.timestamp).getTime();
            let label: string;

            if (ts >= todayStart) { label = "Today"; }
            else if (ts >= yesterdayStart) { label = "Yesterday"; }
            else { label = "Earlier"; }

            if (!groups.has(label)) { groups.set(label, []); }
            (groups.get(label) as NotificationItem[]).push(item);
        }

        const order = ["Today", "Yesterday", "Earlier"];
        return order
            .filter(k => groups.has(k))
            .map(k => [k, groups.get(k) as NotificationItem[]]);
    }

    // ====================================================================
    // PRIVATE: TIME FORMATTING
    // ====================================================================

    private formatRelativeTime(timestamp: string | Date): string
    {
        const now = Date.now();
        const ts = new Date(timestamp).getTime();
        const diff = Math.floor((now - ts) / 1000);

        if (diff < 60) { return "just now"; }
        if (diff < 3600) { return `${Math.floor(diff / 60)}m ago`; }
        if (diff < 86400) { return `${Math.floor(diff / 3600)}h ago`; }
        if (diff < 604800) { return `${Math.floor(diff / 86400)}d ago`; }
        return new Date(ts).toLocaleDateString();
    }

    // ====================================================================
    // PRIVATE: EVENT HANDLERS
    // ====================================================================

    private handleNotificationClick(n: NotificationItem): void
    {
        this.markRead(n.id);
        if (this.options.onNotificationClick)
        {
            this.options.onNotificationClick(n);
        }

        this.emit("notificationClick", payloadOf(n));
    }

    private handleDismiss(id: string): void
    {
        const index = this.rowIndex(id);

        this.removeNotification(id);
        this.refocus(id, index);
        if (this.options.onDismiss) { this.options.onDismiss(id); }
        this.emit("dismiss", id);
    }

    private handleAccept(n: NotificationItem): void
    {
        const index = this.rowIndex(n.id);

        this.removeNotification(n.id);
        this.refocus(n.id, index);
        if (this.options.onAccept) { this.options.onAccept(n); }
        this.emit("accept", payloadOf(n));
    }

    /** A person acknowledged these alerts; `focusId` is the row to keep the focus on. */
    private userAcknowledge(ids: string[], focusId: string | null): void
    {
        for (const id of ids)
        {
            this.alertOf(id, "acknowledge").acknowledged = true;
        }

        this.alertsChanged();
        this.refocus(focusId ?? "", 0);
        if (this.options.onAcknowledge) { this.options.onAcknowledge(ids); }
        this.emit("acknowledge", ids);
    }

    /** A person shelved an alert for some minutes, or unshelved it with null. */
    private userShelve(n: NotificationItem, minutes: number | null): void
    {
        const index = this.rowIndex(n.id);
        const until = minutes === null ? null : new Date(Date.now() + minutes * MS_PER_MINUTE);

        if (until === null) { delete n.shelvedUntil; } else { n.shelvedUntil = until; }
        this.shelving = null;
        this.alertsChanged();
        this.refocus(minutes === null ? n.id : "", index);
        if (this.options.onShelve) { this.options.onShelve(n.id, until); }
        this.emit("shelve", { id: n.id, until: until === null ? null : until.toISOString() });
    }

    // ====================================================================
    // PRIVATE: ALERTS
    // ====================================================================

    /** The alert with this id, or a throw that names the method. */
    private alertOf(id: string, where: string): NotificationItem
    {
        const n = this.notifications.find(item => item.id === id);

        if (n === undefined || kindOf(n) !== "alert")
        {
            throw new Error(`${LOG_PREFIX} ${where}: no alert with id "${id}". `
                + "Pass the id of an alert from getNotifications().");
        }

        return n;
    }

    /** The unacknowledged alerts that are not shelved now. */
    private pending(): NotificationItem[]
    {
        const now = Date.now();

        return this.notifications.filter(n => kindOf(n) === "alert" && !n.acknowledged && shelfEnd(n) <= now);
    }

    /** An alert's state changed: the bell, the list and the shelf timer follow. */
    private alertsChanged(): void
    {
        this.updateSeverity();
        if (this.isOpen) { this.renderList(); }
        this.scheduleShelf();
    }

    /** Sets one timer for the next shelved alert to come back. */
    private scheduleShelf(): void
    {
        if (this.shelfTimer !== null)
        {
            clearTimeout(this.shelfTimer);
            this.shelfTimer = null;
        }

        const now = Date.now();
        const shelved = this.notifications.filter(n => kindOf(n) === "alert" && shelfEnd(n) > now);

        this.shelvedIds = new Set(shelved.map(n => n.id));
        if (this.destroyed || shelved.length === 0) { return; }

        const next = Math.min(...shelved.map(shelfEnd));
        this.shelfTimer = setTimeout(() => this.shelfEnded(), Math.min(next - now, MAX_TIMEOUT));
    }

    /** Brings back each alert whose shelf has ended, and reads it out. */
    private shelfEnded(): void
    {
        this.shelfTimer = null;

        const now = Date.now();
        const back = this.notifications.filter(n => this.shelvedIds.has(n.id) && shelfEnd(n) <= now);

        this.alertsChanged();

        if (back.length > 0)
        {
            logInfo("Back from the shelf:", back.map(n => n.id));
            this.announce(back.map(n => `${SEVERITY_NAMES[n.severity as AlertSeverity][0]} back: ${n.title}`)
                .join(". "), back.some(n => n.severity === "alarm"));
        }
    }

    // ====================================================================
    // PRIVATE: FOCUS
    // ====================================================================

    private rows(): HTMLElement[]
    {
        return Array.from(this.listEl?.querySelectorAll<HTMLElement>(".notificationcenter-item") ?? []);
    }

    private rowOf(id: string): HTMLElement | undefined
    {
        return this.rows().find(r => r.dataset.id === id);
    }

    private rowIndex(id: string): number
    {
        return Math.max(0, this.rows().findIndex(r => r.dataset.id === id));
    }

    /**
     * After a re-render, when the focus was in the panel: focuses the row with this id, else the
     * row now at its place, else the close button.
     */
    private refocus(id: string, index: number): void
    {
        if (!this.isOpen) { return; }

        const rows = this.rows();
        const row = this.rowOf(id) ?? rows[Math.min(index, rows.length - 1)];

        (row ?? this.panelEl?.querySelector<HTMLElement>(".notificationcenter-close"))?.focus();
    }

    private handleOutsideClick(e: MouseEvent): void
    {
        if (!this.isOpen) { return; }
        const target = e.target as HTMLElement;

        if (this.panelEl?.contains(target)) { return; }
        if (this.bellEl?.contains(target)) { return; }

        this.close();
    }

    private handleKeyDown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (e.key === "Escape" && this.isOpen)
        {
            e.preventDefault();
            this.close();
            this.bellEl?.focus();
            return;
        }

        if (!this.isOpen || !this.listEl) { return; }

        if (e.key === "ArrowDown" || e.key === "ArrowUp")
        {
            e.preventDefault();
            this.navigateList(e.key === "ArrowDown" ? 1 : -1);
        }
    }

    private navigateList(direction: number): void
    {
        if (!this.listEl) { return; }

        const items = Array.from(
            this.listEl.querySelectorAll(".notificationcenter-item")
        ) as HTMLElement[];
        if (items.length === 0) { return; }

        const current = document.activeElement as HTMLElement;
        const idx = items.indexOf(current);
        let next = idx + direction;

        if (next < 0) { next = items.length - 1; }
        if (next >= items.length) { next = 0; }

        items[next].focus();
    }

    // ====================================================================
    // PRIVATE: ACCESSIBILITY
    // ====================================================================

    private buildLiveRegion(): void
    {
        this.liveRegion = this.buildRegion("notificationcenter-sr-live", "polite");
        // An alarm needs action now, so it interrupts (31.3.1).
        this.alarmRegion = this.buildRegion("notificationcenter-sr-alarm", "assertive");
    }

    private buildRegion(className: string, politeness: string): HTMLElement
    {
        const region = createElement("div", className);
        setAttr(region, {
            "aria-live": politeness,
            "aria-atomic": "true"
        });
        region.style.cssText =
            "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)";
        document.body.appendChild(region);

        return region;
    }

    /** Reads out a new item: an alert by its severity, an alarm through the assertive region. */
    private announceNew(n: NotificationItem): void
    {
        const kind = kindOf(n);

        if (kind === "alert")
        {
            this.announce(`${SEVERITY_NAMES[n.severity as AlertSeverity][0]}: ${n.title}`, n.severity === "alarm");
            return;
        }

        this.announce(`${kind === "advice" ? "New advice" : "New notification"}: ${n.title}`);
    }

    private announce(msg: string, urgent = false): void
    {
        const region = urgent ? this.alarmRegion : this.liveRegion;

        if (!region) { return; }
        region.textContent = msg;
        setTimeout(() => {
            region.textContent = "";
        }, 3000);
    }
}

// ============================================================================
// FACTORY FUNCTION
// ============================================================================

// @entrypoint

/**
 * Creates a NotificationCenter in options.container and returns its handle.
 *
 * @param options - The container, the notifications and the callbacks.
 * @returns The notification center's handle
 */
export function createNotificationCenter(
    options: NotificationCenterOptions
): NotificationCenterHandle
{
    if (!options.container)
    {
        logError("No container provided");
        throw new Error(
            `${LOG_PREFIX} options.container was not an element. `
            + "Pass the element to mount into, and check it for null before you do.");
    }

    const inst = new NotificationCenter(options);
    return {
        addNotification: (n) => inst.addNotification(n),
        removeNotification: (id) => inst.removeNotification(id),
        markRead: (id) => inst.markRead(id),
        markAllRead: () => inst.markAllRead(),
        getUnreadCount: () => inst.getUnreadCount(),
        setNotifications: (n) => inst.setNotifications(n),
        getNotifications: () => inst.getNotifications(),
        setCategories: (c) => inst.setCategories(c),
        open: () => inst.open(),
        close: () => inst.close(),
        toggle: () => inst.toggle(),
        getElement: () => inst.getElement(),
        destroy: () => inst.destroy(),
        acknowledge: (id) => inst.acknowledge(id),
        acknowledgeAll: () => inst.acknowledgeAll(),
        shelve: (id, minutes) => inst.shelve(id, minutes),
        unshelve: (id) => inst.unshelve(id),
        getAlertCounts: () => inst.getAlertCounts(),
        setData: (slot, value) => inst.setData(slot, value),
        on: (channel, handler) => inst.on(channel, handler),
        getState: () => inst.getState(),
        setState: (state) => inst.setState(state)
    };
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createNotificationCenter =
    createNotificationCenter;
