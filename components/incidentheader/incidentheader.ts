/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-17
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: IncidentHeader
 * 📜 PURPOSE: The top of an incident's page: its title, state, severity and
 *    priority, its two clocks, the affected services and the main actions,
 *    with the host deciding each change (specs/incidentheader.prd.md,
 *    MASTER_COMPONENT_LIST.md 31.5.4).
 * 🔗 RELATES: [[SlaTimer]], [[Pill]], [[ContextMenu]], [[ResponderRoster]]
 * ⚡ FLOW: [field press] -> [ContextMenu] -> [onChange] -> [host] -> [update]
 *          [action press] -> [onAction]; [scroll] -> [IntersectionObserver] -> [compact]
 * 🔒 SECURITY: No innerHTML. Text is set as text; the timers, pills and menus
 *    are their own components'.
 * ----------------------------------------------------------------------------
 */

import type { ContextMenu, ContextMenuItem, createContextMenu } from "../contextmenu/contextmenu";
import type { PillHandle, createPill } from "../pill/pill";
import type { SlaTimerHandle, SlaTimerItem, createSlaTimer } from "../slatimer/slatimer";

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[IncidentHeader]";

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

const CLS = "incidentheader";

const FIELDS = ["state", "severity", "priority"] as const;
const ACTIONS = ["acknowledge", "escalate", "addResponders", "postUpdate", "resolve"] as const;
const TONES = ["danger", "warning", "info", "success", "neutral"] as const;

/** H5. A status update is due this many minutes after the last one, unless the host says otherwise. */
const DEFAULT_UPDATE_EVERY = 30;

/** H5. The update clock warns this many minutes before an update is due. */
const UPDATE_WARN_MINUTES = 5;

const MS_PER_MINUTE = 60_000;

/** The gap between a field button and its menu, in pixels. */
const MENU_GAP = 4;

const DEFAULT_STATES: IncidentChoice[] = [
    { value: "triggered", label: "Triggered", tone: "danger" },
    { value: "acknowledged", label: "Acknowledged", tone: "warning" },
    { value: "investigating", label: "Investigating", tone: "warning" },
    { value: "identified", label: "Identified", tone: "info" },
    { value: "monitoring", label: "Monitoring", tone: "info" },
    { value: "resolved", label: "Resolved", tone: "success" },
];

const DEFAULT_SEVERITIES: IncidentChoice[] = [
    { value: "sev1", label: "SEV1", tone: "danger" },
    { value: "sev2", label: "SEV2", tone: "warning" },
    { value: "sev3", label: "SEV3", tone: "info" },
    { value: "sev4", label: "SEV4", tone: "neutral" },
];

const DEFAULT_PRIORITIES: IncidentChoice[] = [
    { value: "p1", label: "P1", tone: "danger" },
    { value: "p2", label: "P2", tone: "warning" },
    { value: "p3", label: "P3", tone: "info" },
    { value: "p4", label: "P4", tone: "neutral" },
    { value: "p5", label: "P5", tone: "neutral" },
];

const DEFAULT_LABELS: Required<IncidentHeaderLabels> = {
    state: "State", severity: "Severity", priority: "Priority",
    sinceStart: "Elapsed", sinceUpdate: "Since update", updateDue: "Update due", updateOverdue: "Update overdue",
    resolved: "Resolved", services: "Affected services", stateNow: "State: {label}",
    acknowledge: "Acknowledge", escalate: "Escalate", addResponders: "Add responders", postUpdate: "Post update",
    resolve: "Resolve",
};

/** Makes each header's clock container id unique on the page. */
let nextId = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** The color of a choice; each choice also shows its label, so color is never the only sign. */
export type IncidentTone = typeof TONES[number];

/** One value of the state, the severity or the priority. */
export interface IncidentChoice
{
    /** What the host stores, such as "sev1". */
    value: string;
    /** What the person reads, such as "SEV1". */
    label: string;
    /** The color: "danger", "warning", "info", "success" or "neutral". Default "neutral". */
    tone?: IncidentTone;
}

/** A field the person can change from the header. */
export type IncidentField = typeof FIELDS[number];

/** A button in the header. */
export type IncidentAction = typeof ACTIONS[number];

/** The words shown and read, so a host can translate them. */
export interface IncidentHeaderLabels
{
    state?: string;
    severity?: string;
    priority?: string;
    /** The first clock's name. Default "Elapsed". */
    sinceStart?: string;
    /** The second clock's name. Default "Since update". */
    sinceUpdate?: string;
    /** Shown when a status update is nearly due. Default "Update due". */
    updateDue?: string;
    /** Shown when a status update is late. Default "Update overdue". */
    updateOverdue?: string;
    /** Shown on the stopped clock once the incident is resolved. Default "Resolved". */
    resolved?: string;
    /** The services list's name for a screen reader. Default "Affected services". */
    services?: string;
    /** Announced when the state changes, with {label}. Default "State: {label}". */
    stateNow?: string;
    acknowledge?: string;
    escalate?: string;
    addResponders?: string;
    postUpdate?: string;
    resolve?: string;
}

/** A change the person asked for. */
export interface IncidentChange
{
    field: IncidentField;
    value: string;
}

export interface IncidentHeaderOptions
{
    /** The incident's reference, such as "INC-1042". */
    reference?: string;
    /** The incident's title. */
    title: string;
    /** The heading level of the title, 1 to 6. Default 1. */
    headingLevel?: number;
    /** The state's value, one of stateChoices. */
    state: string;
    /** The severity's value, one of severityChoices. Without it, no severity shows. */
    severity?: string;
    /** The priority's value, one of priorityChoices. Without it, no priority shows. */
    priority?: string;
    /** The states. Default triggered, acknowledged, investigating, identified, monitoring and resolved. */
    stateChoices?: IncidentChoice[];
    /** The severities. Default SEV1 to SEV4, as "sev1" to "sev4". */
    severityChoices?: IncidentChoice[];
    /** The priorities. Default P1 to P5, as "p1" to "p5". */
    priorityChoices?: IncidentChoice[];
    /** Lets the person change the state, the severity and the priority from menus. Default true. */
    editable?: boolean;
    /** When the incident began. */
    startedAt: Date;
    /** When the last status update was posted. Without it, the update clock is left out. */
    lastUpdateAt?: Date;
    /** Minutes between status updates. Default 30. */
    updateEvery?: number;
    /** When the incident was resolved. It stops the clock and leaves out the update clock. */
    resolvedAt?: Date;
    /** The names of the affected services. */
    services?: string[];
    /** The buttons, in order. Default acknowledge, escalate, addResponders, postUpdate and resolve. */
    actions?: IncidentAction[];
    /** Keeps the header at the top as the page scrolls, shrunk to one line. Default false. */
    sticky?: boolean;
    /** Where a sticky header stops, in pixels from the top, such as under an app bar. Default 0. */
    stickyTop?: number;
    /** The locale for the clocks. Default the browser's. */
    locale?: string;
    /** The words shown and read, so a host can translate them. Default English. */
    labels?: IncidentHeaderLabels;
    /** More classes for the root element. */
    cssClass?: string;
    /** Asks the host to change a field. The host then calls update. */
    onChange?: (change: IncidentChange) => void;
    /** Asks the host to act. */
    onAction?: (action: IncidentAction) => void;
}

/** What update can change. */
export type IncidentHeaderUpdate = Partial<Omit<IncidentHeaderOptions,
    "labels" | "cssClass" | "onChange" | "onAction" | "locale" | "sticky" | "stickyTop" | "headingLevel">>;

export interface IncidentHeaderHandle
{
    /** Applies the host's outcome, such as a new state or a new last update. */
    update(partial: IncidentHeaderUpdate): void;
    /** True while the sticky header is shrunk to one line. */
    isCompact(): boolean;
    getElement(): HTMLElement;
    /** Removes the header, its clocks, pills and menu. Safe to call twice. */
    destroy(): void;

    /** The surface contract: IncidentHeader has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "change", with { field, value }, or "action", with { action }. Returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** IncidentHeader keeps no view state, so this is an empty record. */
    getState(): Record<string, unknown>;
    /** IncidentHeader keeps no view state, so this does nothing. */
    setState(state: Record<string, unknown>): void;
}

/** The three factories the header is built from, read from window once the factory has checked them. */
interface Parts
{
    createSlaTimer: typeof createSlaTimer;
    createPill: typeof createPill;
    createContextMenu: typeof createContextMenu;
}

type Model = IncidentHeaderOptions & { stateChoices: IncidentChoice[]; severityChoices: IncidentChoice[];
    priorityChoices: IncidentChoice[] };

// ============================================================================
// HELPERS
// ============================================================================

function isDate(value: unknown): value is Date
{
    return value instanceof Date && !Number.isNaN(value.getTime());
}

function checkChoices(list: unknown, name: string): void
{
    if (list === undefined) { return; }

    if (!Array.isArray(list) || list.length === 0)
    {
        throw new Error(`${LOG_PREFIX} ${name} must be a list of at least one { value, label }.`);
    }

    const seen = new Set<string>();

    list.forEach((c: IncidentChoice, i) =>
    {
        if (typeof c?.value !== "string" || c.value === "" || typeof c.label !== "string" || c.label.trim() === "")
        {
            throw new Error(`${LOG_PREFIX} ${name}[${i}] needs a value and a label.`);
        }

        if (seen.has(c.value)) { throw new Error(`${LOG_PREFIX} ${name} has "${c.value}" twice.`); }
        seen.add(c.value);

        if (c.tone !== undefined && !(TONES as readonly string[]).includes(c.tone))
        {
            throw new Error(`${LOG_PREFIX} ${name}[${i}].tone is "${String(c.tone)}"; use one of ${TONES.join(", ")}.`);
        }
    });
}

/** Checks a whole model: the options at creation, or the options merged with an update. */
function checkModel(m: Model, where: string): void
{
    if (typeof m.title !== "string" || m.title.trim() === "")
    {
        throw new Error(`${LOG_PREFIX} ${where}: title is required. Name the incident, such as "Checkout errors".`);
    }

    for (const key of ["startedAt", "lastUpdateAt", "resolvedAt"] as const)
    {
        if ((key === "startedAt" || m[key] !== undefined) && !isDate(m[key]))
        {
            throw new Error(`${LOG_PREFIX} ${where}: ${key} is ${String(m[key])}; pass a valid Date.`);
        }
    }

    if (m.updateEvery !== undefined && !(typeof m.updateEvery === "number" && Number.isFinite(m.updateEvery)
        && m.updateEvery > 0))
    {
        throw new Error(`${LOG_PREFIX} ${where}: updateEvery is ${String(m.updateEvery)}; pass minutes, more than 0.`);
    }

    for (const field of FIELDS)
    {
        const value = m[field];

        if ((field === "state" || value !== undefined) && !m[`${field}Choices`].some((c) => c.value === value))
        {
            throw new Error(`${LOG_PREFIX} ${where}: ${field} is "${String(value)}", which is not one of its choices `
                + `(${m[`${field}Choices`].map((c) => c.value).join(", ")}).`);
        }
    }

    if (m.services !== undefined && !(Array.isArray(m.services) && m.services.every((s) => typeof s === "string")))
    {
        throw new Error(`${LOG_PREFIX} ${where}: services must be a list of names.`);
    }

    (m.actions ?? []).forEach((a) =>
    {
        if (!(ACTIONS as readonly string[]).includes(a))
        {
            throw new Error(`${LOG_PREFIX} ${where}: the action "${String(a)}" is not known; `
                + `use ${ACTIONS.join(", ")}.`);
        }
    });
}

/** H3. The host's choice lists, or the defaults where it gives none. */
function withDefaults(o: IncidentHeaderOptions): Model
{
    return {
        ...o,
        stateChoices: o.stateChoices ?? DEFAULT_STATES,
        severityChoices: o.severityChoices ?? DEFAULT_SEVERITIES,
        priorityChoices: o.priorityChoices ?? DEFAULT_PRIORITIES,
    };
}

function el(tag: string, cls: string): HTMLElement
{
    const node = document.createElement(tag);

    node.className = cls;

    return node;
}

// ============================================================================
// IMPLEMENTATION
// ============================================================================

class IncidentHeaderImpl implements IncidentHeaderHandle
{
    private readonly labels: Required<IncidentHeaderLabels>;
    private readonly parts: Parts;
    private readonly handlers = { change: new Set<(p: unknown) => void>(), action: new Set<(p: unknown) => void>() };
    private readonly root: HTMLElement;
    private readonly container: HTMLElement;
    private readonly marker: HTMLElement | null;
    private readonly referenceEl: HTMLElement;
    private readonly titleEl: HTMLElement;
    private readonly fieldsEl: HTMLElement;
    private readonly servicesEl: HTMLElement;
    private readonly actionsEl: HTMLElement;
    private readonly liveEl: HTMLElement;
    private readonly timer: SlaTimerHandle;
    private readonly observer: IntersectionObserver | null;
    private readonly stickyTop: number;
    private model: Model;
    private pills: PillHandle[] = [];
    private menu: ContextMenu | null = null;
    private pressWhileOpen = false;
    private compact = false;
    private destroyed = false;

    constructor(container: HTMLElement, model: Model, parts: Parts)
    {
        this.model = model;
        this.parts = parts;
        this.labels = { ...DEFAULT_LABELS, ...model.labels };

        this.root = el("header", [CLS, model.sticky ? `${CLS}-sticky` : "", model.cssClass ?? ""]
            .filter(Boolean).join(" "));
        this.root.setAttribute("aria-label", model.title);

        const top = el("div", `${CLS}-top`);
        const level = model.headingLevel ?? 1;

        this.referenceEl = el("span", `${CLS}-reference`);
        this.titleEl = el(`h${level}`, `${CLS}-title`);
        top.append(this.referenceEl, this.titleEl);

        const meta = el("div", `${CLS}-meta`);
        const clocks = el("div", `${CLS}-clocks`);

        this.fieldsEl = el("div", `${CLS}-fields`);
        clocks.id = `${CLS}-clocks-${++nextId}`;
        this.servicesEl = el("ul", `${CLS}-services`);
        this.servicesEl.setAttribute("aria-label", this.labels.services);
        meta.append(this.fieldsEl, clocks, this.servicesEl);

        this.actionsEl = el("div", `${CLS}-actions`);
        this.liveEl = el("span", "visually-hidden");
        this.liveEl.setAttribute("aria-live", "polite");
        this.root.append(top, meta, this.actionsEl, this.liveEl);

        this.container = container;
        container.appendChild(this.root);

        this.timer = parts.createSlaTimer(clocks.id, {
            timers: this.timers(), locale: model.locale,
            labels: { warning: this.labels.updateDue, breached: this.labels.updateOverdue,
                stopped: this.labels.resolved },
        });

        this.stickyTop = model.stickyTop ?? 0;
        this.marker = model.sticky ? this.makeSticky() : null;
        // The line the marker is measured against is where the header stops, not the top of the screen.
        this.observer = this.marker
            ? new IntersectionObserver((entries) => this.onIntersect(entries),
                { rootMargin: `-${this.stickyTop}px 0px 0px 0px` })
            : null;
        if (this.marker) { this.observer?.observe(this.marker); }

        this.render();
        logDebug("created", model.reference ?? model.title);
    }

    // ── Public ──────────────────────────────────────────────────────────

    update(partial: IncidentHeaderUpdate): void
    {
        for (const field of FIELDS) { checkChoices(partial[`${field}Choices`], `update: ${field}Choices`); }

        const next = withDefaults({ ...this.model, ...partial });

        checkModel(next, "update");
        logTrace("update", Object.keys(partial));

        const stateBefore = this.model.state;

        this.model = next;
        this.timer.setTimers(this.timers());
        this.render();

        if (next.state !== stateBefore)
        {
            const choice = next.stateChoices.find((c) => c.value === next.state)!;

            this.liveEl.textContent = this.labels.stateNow.replace("{label}", choice.label);
            logDebug("state", stateBefore, "->", next.state);
        }
    }

    isCompact(): boolean
    {
        return this.compact;
    }

    getElement(): HTMLElement
    {
        return this.root;
    }

    destroy(): void
    {
        if (this.destroyed) { return; }

        this.destroyed = true;
        this.observer?.disconnect();
        this.menu?.destroy();
        this.menu = null;
        this.timer.destroy();
        this.clearPills();
        this.handlers.change.clear();
        this.handlers.action.clear();
        if (this.marker)
        {
            this.marker.remove();
            this.container.classList.remove(`${CLS}-sticky-host`);
            this.container.style.removeProperty("top");
        }
        this.root.remove();
        logDebug("destroyed");
    }

    // ── Surface contract (H12) ──────────────────────────────────────────

    setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): IncidentHeader has no data slots. Use update().`);
    }

    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "change" && channel !== "action")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the channels are "change" and "action".`);
        }

        const set = this.handlers[channel];

        set.add(handler);

        return () => { set.delete(handler); };
    }

    getState(): Record<string, unknown>
    {
        return {};
    }

    setState(_state: Record<string, unknown>): void
    {
        // No view state to restore.
    }

    // ── Rendering ───────────────────────────────────────────────────────

    private render(): void
    {
        const m = this.model;
        const focused = this.focusedKey();

        this.root.setAttribute("aria-label", m.title);
        this.referenceEl.textContent = m.reference ?? "";
        this.titleEl.textContent = m.title;
        this.renderFields();
        this.renderServices();
        this.renderActions();
        this.restoreFocus(focused);
    }

    /** H5. The time since the start, and the time since the last update with its due time. */
    private timers(): SlaTimerItem[]
    {
        const m = this.model;
        const timers: SlaTimerItem[] = [
            { id: "elapsed", label: this.labels.sinceStart, start: m.startedAt, stoppedAt: m.resolvedAt },
        ];

        if (m.lastUpdateAt && !m.resolvedAt)
        {
            const every = m.updateEvery ?? DEFAULT_UPDATE_EVERY;

            timers.push({
                id: "update", label: this.labels.sinceUpdate, start: m.lastUpdateAt, show: "elapsed",
                due: new Date(m.lastUpdateAt.getTime() + every * MS_PER_MINUTE),
                warnBefore: Math.min(UPDATE_WARN_MINUTES, every),
            });
        }

        return timers;
    }

    /** H3, H4. Each field is a colored button with its label, or a plain label when not editable. */
    private renderFields(): void
    {
        const m = this.model;
        const editable = m.editable !== false;

        this.fieldsEl.replaceChildren(...FIELDS.filter((f) => m[f] !== undefined).map((field) =>
        {
            const choice = m[`${field}Choices`].find((c) => c.value === m[field])!;
            const name = `${this.labels[field]}: ${choice.label}`;
            const node = el(editable ? "button" : "span",
                `${CLS}-field ${CLS}-tone-${choice.tone ?? "neutral"}`);

            node.dataset.field = field;

            const text = el("span", `${CLS}-field-text`);
            text.textContent = choice.label;
            node.appendChild(text);

            if (editable)
            {
                const caret = el("span", `${CLS}-caret bi bi-chevron-down`);

                caret.setAttribute("aria-hidden", "true");
                node.appendChild(caret);
                node.setAttribute("type", "button");
                node.setAttribute("aria-label", name);
                node.setAttribute("aria-haspopup", "menu");
                node.setAttribute("aria-expanded", "false");
                // ContextMenu closes on any press outside it, this one too, before the click arrives.
                node.addEventListener("pointerdown", () => { this.pressWhileOpen = this.menu !== null; });
                node.addEventListener("click", () => this.onFieldClick(field, node));
            }
            else
            {
                const hidden = el("span", "visually-hidden");

                hidden.textContent = `${this.labels[field]}: `;
                node.prepend(hidden);
            }

            return node;
        }));
    }

    private renderServices(): void
    {
        this.clearPills();
        this.servicesEl.replaceChildren(...(this.model.services ?? []).map((service) =>
        {
            const item = el("li", `${CLS}-service`);
            const pill = this.parts.createPill({ label: service, color: "gray", size: "sm" });

            this.pills.push(pill);
            item.appendChild(pill.getElement());

            return item;
        }));
    }

    /** H7. The host's buttons, the first one primary. */
    private renderActions(): void
    {
        const actions = this.model.actions ?? [...ACTIONS];

        this.actionsEl.replaceChildren(...actions.map((action, i) =>
        {
            const button = el("button", `btn btn-sm ${i === 0 ? "btn-primary" : "btn-outline-secondary"}`);

            button.setAttribute("type", "button");
            button.dataset.action = action;
            button.textContent = this.labels[action];
            button.addEventListener("click", () => this.act(action));

            return button;
        }));
    }

    private clearPills(): void
    {
        for (const pill of this.pills) { pill.destroy(); }
        this.pills = [];
    }

    // ── Menus and actions (H4, H7) ──────────────────────────────────────

    private onFieldClick(field: IncidentField, button: HTMLElement): void
    {
        if (this.pressWhileOpen)
        {
            this.pressWhileOpen = false;
            return;
        }

        const m = this.model;
        const rect = button.getBoundingClientRect();
        const items: ContextMenuItem[] = m[`${field}Choices`].map((c) => ({
            id: c.value,
            label: c.label,
            ...(c.value === m[field] ? { active: true } : {}),
            onClick: () => this.choose(field, c.value),
        }));

        this.menu = this.parts.createContextMenu({
            items, x: rect.left, y: rect.bottom + MENU_GAP,
            onClose: () => this.onMenuClosed(field),
        });
        button.setAttribute("aria-expanded", "true");
        logTrace("menu", field);
    }

    private onMenuClosed(field: IncidentField): void
    {
        this.menu = null;
        if (this.destroyed) { return; }

        const button = this.fieldsEl.querySelector<HTMLElement>(`[data-field="${field}"]`);

        button?.setAttribute("aria-expanded", "false");

        const active = document.activeElement;

        if (active === null || active === document.body) { button?.focus(); }
    }

    /** H4. A choice asks the host; the header changes only when the host calls update. */
    private choose(field: IncidentField, value: string): void
    {
        if (value === this.model[field]) { return; }

        const change: IncidentChange = { field, value };

        logDebug("change", change);
        this.model.onChange?.(change);
        for (const handler of this.handlers.change) { handler(change); }
    }

    private act(action: IncidentAction): void
    {
        logDebug("action", action);
        this.model.onAction?.(action);
        for (const handler of this.handlers.action) { handler({ action }); }
    }

    // ── Sticky (H8) ─────────────────────────────────────────────────────

    /**
     * H8. A sticky element only sticks inside its parent, so the container is
     * the sticky element. The marker goes just before it, outside, and once
     * the marker has scrolled above the line, the header is compact.
     */
    private makeSticky(): HTMLElement
    {
        const marker = el("div", `${CLS}-marker`);

        marker.setAttribute("aria-hidden", "true");
        this.container.before(marker);
        this.container.classList.add(`${CLS}-sticky-host`);
        this.container.style.top = `${this.stickyTop}px`;

        return marker;
    }

    private onIntersect(entries: IntersectionObserverEntry[]): void
    {
        const entry = entries[entries.length - 1];

        if (!entry || this.destroyed) { return; }

        // Compact only when the marker has gone above the top, not below the bottom.
        const compact = !entry.isIntersecting && entry.boundingClientRect.top < this.stickyTop;

        if (compact === this.compact) { return; }

        this.compact = compact;
        this.root.classList.toggle(`${CLS}-compact`, compact);
        logTrace("compact", compact);
    }

    // ── Focus ───────────────────────────────────────────────────────────

    private focusedKey(): string | null
    {
        const active = document.activeElement;

        if (!(active instanceof HTMLElement) || !this.root.contains(active)) { return null; }

        return active.dataset.field ? `field:${active.dataset.field}`
            : active.dataset.action ? `action:${active.dataset.action}` : null;
    }

    private restoreFocus(key: string | null): void
    {
        if (key === null) { return; }

        const [kind, name] = key.split(":");
        const target = this.root.querySelector<HTMLElement>(`[data-${kind}="${name}"]`)
            ?? this.actionsEl.querySelector<HTMLElement>("button");

        target?.focus();
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * Creates an IncidentHeader in the element with the given id. SlaTimer, Pill
 * and ContextMenu must be loaded.
 *
 * @param containerId - The id of the element to render into.
 * @param options - The incident, its choices, its clocks and the callbacks.
 * @returns The header's handle.
 */
export function createIncidentHeader(containerId: string, options: IncidentHeaderOptions): IncidentHeaderHandle
{
    const container = document.getElementById(containerId);

    if (!container)
    {
        throw new Error(`${LOG_PREFIX} createIncidentHeader: container "${containerId}" was not found. `
            + "Insert the element before creating the header.");
    }

    // H12. The clocks are SlaTimer's, the services Pill's, and the menus ContextMenu's.
    const parts = {
        createSlaTimer: window.createSlaTimer,
        createPill: window.createPill,
        createContextMenu: window.createContextMenu,
    };
    const missing = Object.entries(parts).filter(([, f]) => typeof f !== "function").map(([name]) => name);

    if (missing.length > 0)
    {
        throw new Error(`${LOG_PREFIX} createIncidentHeader: the header needs ${missing.join(", ")}. Load `
            + "slatimer.js, pill.js and contextmenu.js before creating it.");
    }

    for (const field of FIELDS) { checkChoices(options?.[`${field}Choices`], `createIncidentHeader: ${field}Choices`); }

    const model = withDefaults(options);

    checkModel(model, "createIncidentHeader");

    if (options.stickyTop !== undefined && !(typeof options.stickyTop === "number"
        && Number.isFinite(options.stickyTop) && options.stickyTop >= 0))
    {
        throw new Error(`${LOG_PREFIX} createIncidentHeader: stickyTop is ${String(options.stickyTop)}; `
            + "pass pixels, 0 or more.");
    }

    if (options.headingLevel !== undefined && !(Number.isInteger(options.headingLevel) && options.headingLevel >= 1
        && options.headingLevel <= 6))
    {
        throw new Error(`${LOG_PREFIX} createIncidentHeader: headingLevel is ${String(options.headingLevel)}; `
            + "pass 1 to 6.");
    }

    const impl = new IncidentHeaderImpl(container, model, parts as Parts);

    return {
        update: (partial) => impl.update(partial),
        isCompact: () => impl.isCompact(),
        getElement: () => impl.getElement(),
        destroy: () => impl.destroy(),
        setData: (slot, value) => impl.setData(slot, value),
        on: (channel, handler) => impl.on(channel, handler),
        getState: () => impl.getState(),
        setState: (state) => impl.setState(state),
    };
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createIncidentHeader = createIncidentHeader;
