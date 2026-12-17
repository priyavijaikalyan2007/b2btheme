/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-17
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ControlLock
 * 📜 PURPOSE: Shows who holds control of one shared thing, such as an edit
 *    lock or an incident role, and lets the person take, release or ask for
 *    it, with the host deciding each one (specs/controllock.prd.md,
 *    MASTER_COMPONENT_LIST.md 31.2.10).
 * 🔗 RELATES: [[PersonChip]], [[PresenceIndicator]]
 * ⚡ FLOW: [press] -> [onAction, the action event] -> [host] -> [update]
 *          -> [render, announce a new holder]
 * 🔒 SECURITY: No innerHTML. Text is set as text; the chips are PersonChip's.
 * ----------------------------------------------------------------------------
 */

import type { PersonChipHandle, PersonChipOptions } from "../personchip/personchip";

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[ControlLock]";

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

const CLS = "controllock";

const ICONS: Record<ControlLockStatus, string> = {
    free: "unlock", mine: "lock-fill", other: "lock-fill", requested: "hourglass-split",
};

const DEFAULT_LABELS: Required<ControlLockLabels> = {
    free: "Free", you: "You",
    take: "Take", release: "Release", request: "Request", cancel: "Cancel request",
    handOver: "Hand over", keep: "Keep", takeOver: "Take over",
    asks: "{name} asks for control", waiting: "You asked {name} for control",
    holdsNow: "{label}: {name} holds it now", youHoldNow: "{label}: you hold it now",
    freeNow: "{label}: nobody holds it now", asksFor: "{name} asks for {label}",
};

// ============================================================================
// INTERFACES
// ============================================================================

/** Who holds control, from the person's side. */
export type ControlLockStatus = "free" | "mine" | "other" | "requested";

/** What a button asks the host to do. */
export type ControlLockAction = "take" | "release" | "request" | "cancel" | "handOver" | "keep" | "takeOver";

/** A person who can hold or ask for control. */
export interface ControlLockPerson
{
    /** Tells people apart; the holder is the person using the page when the ids match. */
    id: string;
    name: string;
    avatarUrl?: string;
    email?: string;
    role?: string;
    /** A presence dot on the chip: "online", "offline", "busy" or "away". */
    status?: "online" | "offline" | "busy" | "away";
}

/** A pending request for control. */
export interface ControlLockRequest
{
    /** The person who asked. */
    by: ControlLockPerson;
}

/** The words shown and read, so a host can translate them. */
export interface ControlLockLabels
{
    /** Shown when nobody holds control. Default "Free". */
    free?: string;
    /** Next to the chip when the person holds control. Default "You". */
    you?: string;
    take?: string;
    release?: string;
    request?: string;
    cancel?: string;
    handOver?: string;
    keep?: string;
    takeOver?: string;
    /** A request for the person to answer, with {name}. */
    asks?: string;
    /** The person's own pending request, with {name} for the holder. */
    waiting?: string;
    /** Announced when someone else takes control, with {label} and {name}. */
    holdsNow?: string;
    /** Announced when the person takes control, with {label}. */
    youHoldNow?: string;
    /** Announced when control is released, with {label}. */
    freeNow?: string;
    /** Announced when someone asks the person for control, with {name} and {label}. */
    asksFor?: string;
}

export interface ControlLockOptions
{
    /** What is held, such as "Incident commander" or "Editing". */
    label: string;
    /** The person using the page. */
    me: ControlLockPerson;
    /** The person who holds control, or null when it is free. Default null. */
    holder?: ControlLockPerson | null;
    /** A pending request for control, or null. Default null. */
    request?: ControlLockRequest | null;
    /** A line under the holder, such as "Editing in the London office". */
    reason?: string;
    /** Offers Take over when someone else holds control. Default false. */
    allowTakeOver?: boolean;
    /** The words shown and read, so a host can translate them. Default English. */
    labels?: ControlLockLabels;
    /** More classes for the root element. */
    cssClass?: string;
    /** Asks the host to act. The host then calls update with the outcome. A promise keeps the buttons busy. */
    onAction?: (action: ControlLockAction) => void | Promise<unknown>;
}

/** What update can change. */
export interface ControlLockUpdate
{
    holder?: ControlLockPerson | null;
    request?: ControlLockRequest | null;
    reason?: string;
}

export interface ControlLockHandle
{
    /** Applies the host's outcome: a new holder, request or reason. */
    update(partial: ControlLockUpdate): void;
    /** The holder, or null when control is free. */
    getHolder(): ControlLockPerson | null;
    /** free, mine, other or requested. */
    getStatus(): ControlLockStatus;
    getElement(): HTMLElement;
    /** Removes the control and its chips. Safe to call twice. */
    destroy(): void;

    /** The surface contract: ControlLock has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "action", with { action }. Returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** ControlLock keeps no view state, so this is an empty record. */
    getState(): Record<string, unknown>;
    /** ControlLock keeps no view state, so this does nothing. */
    setState(state: Record<string, unknown>): void;
}

type ChipFactory = (options: PersonChipOptions) => PersonChipHandle;

// ============================================================================
// HELPERS
// ============================================================================

function checkPerson(p: unknown, what: string): void
{
    const person = p as ControlLockPerson | undefined;

    if (typeof person?.id !== "string" || person.id === "" || typeof person.name !== "string"
        || person.name.trim() === "")
    {
        throw new Error(`${LOG_PREFIX} ${what} needs an id and a name, such as { id: "u1", name: "Sam Lee" }.`);
    }
}

function checkUpdate(u: ControlLockUpdate, where: string): void
{
    if (u.holder !== undefined && u.holder !== null) { checkPerson(u.holder, `${where}: holder`); }
    if (u.request !== undefined && u.request !== null) { checkPerson(u.request?.by, `${where}: request.by`); }

    if (u.reason !== undefined && typeof u.reason !== "string")
    {
        throw new Error(`${LOG_PREFIX} ${where}: reason is ${String(u.reason)}; pass a string.`);
    }
}

function el(tag: string, cls: string): HTMLElement
{
    const node = document.createElement(tag);

    node.className = cls;

    return node;
}

function fill(template: string, values: Record<string, string>): string
{
    return template.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);
}

// ============================================================================
// IMPLEMENTATION
// ============================================================================

class ControlLockImpl implements ControlLockHandle
{
    private readonly opts: ControlLockOptions;
    private readonly labels: Required<ControlLockLabels>;
    private readonly createChip: ChipFactory;
    private readonly handlers = new Set<(payload: unknown) => void>();
    private readonly root: HTMLElement;
    private readonly icon: HTMLElement;
    private readonly holderEl: HTMLElement;
    private readonly noteEl: HTMLElement;
    private readonly reasonEl: HTMLElement;
    private readonly actionsEl: HTMLElement;
    private readonly liveEl: HTMLElement;
    private holder: ControlLockPerson | null;
    private request: ControlLockRequest | null;
    private reason: string;
    private chips: PersonChipHandle[] = [];
    private busy = false;
    private destroyed = false;

    constructor(container: HTMLElement, opts: ControlLockOptions, createChip: ChipFactory)
    {
        this.opts = opts;
        this.labels = { ...DEFAULT_LABELS, ...opts.labels };
        this.createChip = createChip;
        this.holder = opts.holder ?? null;
        this.request = opts.request ?? null;
        this.reason = opts.reason ?? "";

        this.root = el("div", `${CLS}${opts.cssClass ? ` ${opts.cssClass}` : ""}`);
        this.root.setAttribute("role", "group");
        this.root.setAttribute("aria-label", opts.label);
        // The focus goes here when the focused button goes away and no other is left.
        this.root.tabIndex = -1;

        const head = el("div", `${CLS}-head`);
        const name = el("span", `${CLS}-label`);

        this.icon = el("span", `${CLS}-icon`);
        this.icon.setAttribute("aria-hidden", "true");
        name.textContent = opts.label;
        this.holderEl = el("span", `${CLS}-holder`);
        head.append(this.icon, name, this.holderEl);

        this.noteEl = el("div", `${CLS}-note`);
        this.reasonEl = el("div", `${CLS}-reason`);
        this.actionsEl = el("div", `${CLS}-actions`);
        // C7. One polite region for a new holder and a new request.
        this.liveEl = el("span", "visually-hidden");
        this.liveEl.setAttribute("aria-live", "polite");

        this.root.append(head, this.noteEl, this.reasonEl, this.actionsEl, this.liveEl);
        container.appendChild(this.root);
        this.render();
        logDebug("created", opts.label, this.getStatus());
    }

    // ── Public ──────────────────────────────────────────────────────────

    update(partial: ControlLockUpdate): void
    {
        checkUpdate(partial, "update");
        logTrace("update", Object.keys(partial));

        const before = this.holder;
        const askedBefore = this.request?.by.id;

        if (partial.holder !== undefined) { this.holder = partial.holder; }
        if (partial.request !== undefined) { this.request = partial.request; }
        if (partial.reason !== undefined) { this.reason = partial.reason; }

        this.render();

        if ((before?.id ?? null) !== (this.holder?.id ?? null))
        {
            logDebug("holder", before?.id ?? null, "->", this.holder?.id ?? null);
            this.announce(this.holderWords());
        }
        else if (this.request && this.request.by.id !== askedBefore && this.getStatus() === "mine"
            && this.request.by.id !== this.opts.me.id)
        {
            this.announce(fill(this.labels.asksFor, { name: this.request.by.name, label: this.opts.label }));
        }
    }

    getHolder(): ControlLockPerson | null
    {
        return this.holder;
    }

    getStatus(): ControlLockStatus
    {
        if (!this.holder) { return "free"; }
        if (this.holder.id === this.opts.me.id) { return "mine"; }

        return this.request?.by.id === this.opts.me.id ? "requested" : "other";
    }

    getElement(): HTMLElement
    {
        return this.root;
    }

    destroy(): void
    {
        if (this.destroyed) { return; }

        this.destroyed = true;
        this.clearChips();
        this.handlers.clear();
        this.root.remove();
        logDebug("destroyed");
    }

    // ── Surface contract (C10) ──────────────────────────────────────────

    setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): ControlLock has no data slots. Use update().`);
    }

    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "action")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the only channel is "action".`);
        }

        this.handlers.add(handler);

        return () => { this.handlers.delete(handler); };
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
        if (this.destroyed) { return; }

        const status = this.getStatus();
        const focused = this.focusedAction();

        this.root.dataset.status = status;
        this.icon.className = `${CLS}-icon bi bi-${ICONS[status]}`;
        this.clearChips();
        this.holderEl.replaceChildren();
        this.noteEl.replaceChildren();

        if (this.holder)
        {
            this.holderEl.appendChild(this.chip(this.holder));

            if (status === "mine")
            {
                const you = el("span", `${CLS}-you`);
                you.textContent = this.labels.you;
                this.holderEl.appendChild(you);
            }
        }
        else
        {
            const free = el("span", `${CLS}-free`);
            free.textContent = this.labels.free;
            this.holderEl.appendChild(free);
        }

        this.noteEl.textContent = this.noteWords(status);
        this.reasonEl.textContent = this.reason;
        this.renderActions(status);
        this.restoreFocus(focused);
    }

    /** C3. A request for the person to answer, or their own request waiting on the holder. */
    private noteWords(status: ControlLockStatus): string
    {
        if (status === "mine" && this.request && this.request.by.id !== this.opts.me.id)
        {
            return fill(this.labels.asks, { name: this.request.by.name });
        }

        return status === "requested" ? fill(this.labels.waiting, { name: this.holder!.name }) : "";
    }

    /** C4. The buttons follow the state. */
    private renderActions(status: ControlLockStatus): void
    {
        const actions: ControlLockAction[] = [];
        const asked = this.request !== null && this.request.by.id !== this.opts.me.id;

        if (status === "free") { actions.push("take"); }
        if (status === "mine") { actions.push(...(asked ? ["handOver", "keep"] as const : []), "release"); }
        if (status === "other") { actions.push("request"); }
        if (status === "requested") { actions.push("cancel"); }
        if ((status === "other" || status === "requested") && this.opts.allowTakeOver) { actions.push("takeOver"); }

        this.actionsEl.replaceChildren(...actions.map((action, i) =>
        {
            const button = el("button", `btn btn-sm ${i === 0 ? "btn-primary" : "btn-outline-secondary"}`);

            button.setAttribute("type", "button");
            button.dataset.action = action;
            button.textContent = this.labels[action];
            if (this.busy) { button.setAttribute("aria-disabled", "true"); }
            button.addEventListener("click", () => this.press(action));

            return button;
        }));
    }

    private chip(person: ControlLockPerson): HTMLElement
    {
        const chip = this.createChip({
            name: person.name, email: person.email, avatarUrl: person.avatarUrl, role: person.role,
            status: person.status, size: "sm",
        });

        this.chips.push(chip);

        return chip.getElement();
    }

    private clearChips(): void
    {
        for (const chip of this.chips) { chip.destroy(); }
        this.chips = [];
    }

    // ── Actions (C5) ────────────────────────────────────────────────────

    private press(action: ControlLockAction): void
    {
        if (this.busy || this.destroyed) { return; }

        logDebug("action", action);
        const result = this.opts.onAction?.(action);
        for (const handler of this.handlers) { handler({ action }); }

        if (result instanceof Promise)
        {
            this.setBusy(true);
            result.then(
                () => this.setBusy(false),
                (err: unknown) =>
                {
                    logWarn(`onAction("${action}") was rejected; the control is unchanged.`, err);
                    this.setBusy(false);
                });
        }
    }

    private setBusy(busy: boolean): void
    {
        if (this.destroyed) { return; }

        this.busy = busy;
        this.root.setAttribute("aria-busy", String(busy));

        for (const button of this.actionsEl.querySelectorAll("button"))
        {
            if (busy) { button.setAttribute("aria-disabled", "true"); }
            else { button.removeAttribute("aria-disabled"); }
        }
    }

    // ── Focus and words ─────────────────────────────────────────────────

    private focusedAction(): string | null
    {
        const active = document.activeElement;

        return active instanceof HTMLElement && this.actionsEl.contains(active) ? active.dataset.action ?? null : null;
    }

    /** The focus stays on the same action, else the first button, else the group, so it is never lost. */
    private restoreFocus(action: string | null): void
    {
        if (action === null) { return; }

        const same = this.actionsEl.querySelector<HTMLElement>(`button[data-action="${action}"]`);
        const target = same ?? this.actionsEl.querySelector<HTMLElement>("button") ?? this.root;

        target.focus();
    }

    private holderWords(): string
    {
        const label = this.opts.label;

        if (!this.holder) { return fill(this.labels.freeNow, { label }); }

        return this.holder.id === this.opts.me.id
            ? fill(this.labels.youHoldNow, { label })
            : fill(this.labels.holdsNow, { label, name: this.holder.name });
    }

    private announce(text: string): void
    {
        this.liveEl.textContent = text;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

function checkOptions(o: ControlLockOptions): void
{
    if (typeof o?.label !== "string" || o.label.trim() === "")
    {
        throw new Error(`${LOG_PREFIX} createControlLock: options.label is required. Name what is held, `
            + "such as \"Incident commander\".");
    }

    checkPerson(o.me, "createControlLock: me");
    checkUpdate(o, "createControlLock");
}

/**
 * Creates a ControlLock in the element with the given id. PersonChip must be loaded.
 *
 * @param containerId - The id of the element to render into.
 * @param options - What is held, the person, the holder and the callback.
 * @returns The control's handle.
 */
export function createControlLock(containerId: string, options: ControlLockOptions): ControlLockHandle
{
    const container = document.getElementById(containerId);

    if (!container)
    {
        throw new Error(`${LOG_PREFIX} createControlLock: container "${containerId}" was not found. `
            + "Insert the element before creating the control.");
    }

    // C8. The holder is a PersonChip.
    const createChip = window.createPersonChip;

    if (typeof createChip !== "function")
    {
        throw new Error(`${LOG_PREFIX} createControlLock: the holder needs PersonChip. Load `
            + "components/personchip/personchip.js before creating the control.");
    }

    checkOptions(options);

    const impl = new ControlLockImpl(container, options, createChip);

    return {
        update: (partial) => impl.update(partial),
        getHolder: () => impl.getHolder(),
        getStatus: () => impl.getStatus(),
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

window.createControlLock = createControlLock;
