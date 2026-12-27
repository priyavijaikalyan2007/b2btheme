/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-17
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ResponderRoster
 * 📜 PURPOSE: An incident's roles, each held through a ControlLock, and the
 *    people asked to respond, with their answers and the time since each
 *    request (specs/incidentheader.prd.md, MASTER_COMPONENT_LIST.md 31.5.4).
 * 🔗 RELATES: [[ControlLock]], [[PersonChip]], [[IncidentHeader]]
 * ⚡ FLOW: [role press] -> [onRoleAction] -> [host] -> [updateRole]
 *          [Request again] -> [onRequestAgain] -> [host] -> [updateResponder]
 * 🔒 SECURITY: No innerHTML. Text is set as text; the locks and chips are
 *    their own components'.
 * ----------------------------------------------------------------------------
 */

import type {
    ControlLockAction, ControlLockHandle, ControlLockPerson, ControlLockRequest, createControlLock,
} from "../controllock/controllock";
import type { PersonChipHandle, createPersonChip } from "../personchip/personchip";

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[ResponderRoster]";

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

const CLS = "responderroster";

const STATUSES = ["requested", "accepted", "declined", "noAnswer"] as const;

/** H10. A responder in these states can be asked again. */
const ASK_AGAIN: ReadonlySet<ResponderStatus> = new Set<ResponderStatus>(["declined", "noAnswer"]);

const ICONS: Record<ResponderStatus, string> = {
    requested: "hourglass-split", accepted: "check-circle-fill", declined: "x-circle", noAnswer: "telephone-x",
};

/** H10. The times since the requests are refreshed once a minute. */
const REFRESH_MS = 60_000;

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

const DEFAULT_LABELS: Required<ResponderRosterLabels> = {
    title: "Roles and responders", roles: "Roles", responders: "Responders",
    requested: "Requested", accepted: "Accepted", declined: "Declined", noAnswer: "No answer",
    asked: "asked {time}", justNow: "just now", requestAgain: "Request again", statusNow: "{name}: {status}",
};

/** Makes each role's lock container id unique on the page. */
let nextId = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** A responder's answer to the request. */
export type ResponderStatus = typeof STATUSES[number];

/** One incident role, held through a ControlLock. */
export interface IncidentRole
{
    /** Names the role in updateRole and the roleAction event. */
    id: string;
    /** Such as "Incident commander". */
    label: string;
    /** The person who holds the role, or null when nobody does. */
    holder?: ControlLockPerson | null;
    /** A pending request for the role. */
    request?: ControlLockRequest | null;
    /** Offers Take over when someone else holds the role. Default false. */
    allowTakeOver?: boolean;
}

/** One person asked to respond. */
export interface IncidentResponder
{
    /** Names the responder in updateResponder and the requestAgain event. */
    id: string;
    person: ControlLockPerson;
    /** "requested", "accepted", "declined" or "noAnswer". */
    status: ResponderStatus;
    /** When the person was asked. */
    requestedAt: Date;
}

/** The words shown and read, so a host can translate them. */
export interface ResponderRosterLabels
{
    /** The region's name. Default "Roles and responders". */
    title?: string;
    /** The roles list's name. Default "Roles". */
    roles?: string;
    /** The responders list's name. Default "Responders". */
    responders?: string;
    requested?: string;
    accepted?: string;
    declined?: string;
    noAnswer?: string;
    /** The time since a request, with {time}. Default "asked {time}". */
    asked?: string;
    /** The time since a request under a minute ago. Default "just now". */
    justNow?: string;
    requestAgain?: string;
    /** Announced when a responder's answer changes, with {name} and {status}. Default "{name}: {status}". */
    statusNow?: string;
}

/** A press on a role's button. */
export interface RoleActionChange
{
    role: string;
    action: ControlLockAction;
}

export interface ResponderRosterOptions
{
    /** The region's name. Default "Roles and responders". */
    label?: string;
    /** The person using the page. */
    me: ControlLockPerson;
    /** The incident's roles. */
    roles?: IncidentRole[];
    /** The people asked to respond. */
    responders?: IncidentResponder[];
    /** The locale for the times. Default the browser's. */
    locale?: string;
    /** The words shown and read, so a host can translate them. Default English. */
    labels?: ResponderRosterLabels;
    /** More classes for the root element. */
    cssClass?: string;
    /** Asks the host to act on a role. The host then calls updateRole. A promise keeps the role's buttons busy. */
    onRoleAction?: (change: RoleActionChange) => void | Promise<unknown>;
    /** Asks the host to page a responder again. The host then calls updateResponder. */
    onRequestAgain?: (id: string) => void;
}

export interface ResponderRosterHandle
{
    /** Applies the host's outcome for a role. An unknown id throws. */
    updateRole(id: string, partial: { holder?: ControlLockPerson | null; request?: ControlLockRequest | null }): void;
    /** Changes one responder, and announces a new answer. An unknown id throws. */
    updateResponder(id: string, partial: Partial<Omit<IncidentResponder, "id">>): void;
    /** Replaces the responders, with no announcement. */
    setResponders(responders: IncidentResponder[]): void;
    getElement(): HTMLElement;
    /** Removes the roster, its locks and chips, and stops the refresh. Safe to call twice. */
    destroy(): void;

    /** The surface contract: ResponderRoster has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "roleAction", with { role, action }, or "requestAgain", with { id }. Returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** ResponderRoster keeps no view state, so this is an empty record. */
    getState(): Record<string, unknown>;
    /** ResponderRoster keeps no view state, so this does nothing. */
    setState(state: Record<string, unknown>): void;
}

/** The two factories the roster is built from, read from window once the factory has checked them. */
interface Parts
{
    createControlLock: typeof createControlLock;
    createPersonChip: typeof createPersonChip;
}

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

function checkResponder(r: IncidentResponder, where: string): void
{
    if (typeof r?.id !== "string" || r.id === "")
    {
        throw new Error(`${LOG_PREFIX} ${where}.id is required.`);
    }

    checkPerson(r.person, `${where}.person`);

    if (!(STATUSES as readonly string[]).includes(r.status))
    {
        throw new Error(`${LOG_PREFIX} ${where}.status is "${String(r.status)}"; use one of ${STATUSES.join(", ")}.`);
    }

    if (!(r.requestedAt instanceof Date) || Number.isNaN(r.requestedAt.getTime()))
    {
        throw new Error(`${LOG_PREFIX} ${where}.requestedAt is ${String(r.requestedAt)}; pass a valid Date.`);
    }
}

function checkUnique(ids: string[], what: string, where: string): void
{
    const seen = new Set<string>();

    for (const id of ids)
    {
        if (seen.has(id)) { throw new Error(`${LOG_PREFIX} ${where}: two ${what} have the id "${id}".`); }
        seen.add(id);
    }
}

function checkResponders(list: unknown, where: string): asserts list is IncidentResponder[]
{
    if (!Array.isArray(list)) { throw new Error(`${LOG_PREFIX} ${where}: responders must be a list.`); }

    list.forEach((r: IncidentResponder, i) => checkResponder(r, `${where}: responders[${i}]`));
    checkUnique(list.map((r: IncidentResponder) => r.id), "responders", where);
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

class ResponderRosterImpl implements ResponderRosterHandle
{
    private readonly opts: ResponderRosterOptions;
    private readonly labels: Required<ResponderRosterLabels>;
    private readonly parts: Parts;
    private readonly relative: Intl.RelativeTimeFormat;
    private readonly handlers = {
        roleAction: new Set<(p: unknown) => void>(), requestAgain: new Set<(p: unknown) => void>(),
    };
    private readonly root: HTMLElement;
    private readonly respondersEl: HTMLElement;
    private readonly liveEl: HTMLElement;
    private readonly interval: number;
    private readonly locks = new Map<string, ControlLockHandle>();
    private responders: IncidentResponder[];
    private chips: PersonChipHandle[] = [];
    private destroyed = false;

    constructor(container: HTMLElement, opts: ResponderRosterOptions, parts: Parts)
    {
        this.opts = opts;
        this.parts = parts;
        this.labels = { ...DEFAULT_LABELS, ...opts.labels };
        this.relative = new Intl.RelativeTimeFormat(opts.locale, { numeric: "auto" });
        this.responders = [...(opts.responders ?? [])];

        this.root = el("section", `${CLS}${opts.cssClass ? ` ${opts.cssClass}` : ""}`);
        this.root.setAttribute("role", "region");
        this.root.setAttribute("aria-label", opts.label ?? this.labels.title);

        const rolesEl = el("ul", `${CLS}-roles`);
        rolesEl.setAttribute("aria-label", this.labels.roles);
        this.respondersEl = el("ul", `${CLS}-responders`);
        this.respondersEl.setAttribute("aria-label", this.labels.responders);
        this.liveEl = el("span", "visually-hidden");
        this.liveEl.setAttribute("aria-live", "polite");
        this.root.append(rolesEl, this.respondersEl, this.liveEl);
        container.appendChild(this.root);

        rolesEl.hidden = (opts.roles ?? []).length === 0;
        for (const role of opts.roles ?? []) { this.buildRole(rolesEl, role); }

        this.renderResponders();
        this.interval = window.setInterval(() => this.refreshTimes(), REFRESH_MS);
        logDebug("created", (opts.roles ?? []).length, "roles,", this.responders.length, "responders");
    }

    // ── Public ──────────────────────────────────────────────────────────

    updateRole(id: string, partial: { holder?: ControlLockPerson | null; request?: ControlLockRequest | null }): void
    {
        const lock = this.locks.get(id);

        if (!lock)
        {
            throw new Error(`${LOG_PREFIX} updateRole("${id}"): no role has that id. `
                + `The ids are ${[...this.locks.keys()].join(", ") || "none"}.`);
        }

        logTrace("updateRole", id, Object.keys(partial));
        lock.update(partial);
    }

    updateResponder(id: string, partial: Partial<Omit<IncidentResponder, "id">>): void
    {
        const index = this.responders.findIndex((r) => r.id === id);

        if (index === -1)
        {
            throw new Error(`${LOG_PREFIX} updateResponder("${id}"): no responder has that id. `
                + `The ids are ${this.responders.map((r) => r.id).join(", ") || "none"}.`);
        }

        const before = this.responders[index];
        const next = { ...before, ...partial, id };

        checkResponder(next, `updateResponder("${id}")`);
        logTrace("updateResponder", id, Object.keys(partial));
        this.responders[index] = next;
        this.renderResponders();

        if (next.status !== before.status)
        {
            // H11. A new answer is announced; a refreshed time is not.
            this.liveEl.textContent = this.labels.statusNow
                .replace("{name}", next.person.name).replace("{status}", this.labels[next.status]);
            logDebug("responder", id, before.status, "->", next.status);
        }
    }

    setResponders(responders: IncidentResponder[]): void
    {
        checkResponders(responders, "setResponders");
        logTrace("setResponders", responders.length);
        this.responders = [...responders];
        this.renderResponders();
    }

    getElement(): HTMLElement
    {
        return this.root;
    }

    destroy(): void
    {
        if (this.destroyed) { return; }

        this.destroyed = true;
        window.clearInterval(this.interval);
        for (const lock of this.locks.values()) { lock.destroy(); }
        this.locks.clear();
        this.clearChips();
        this.handlers.roleAction.clear();
        this.handlers.requestAgain.clear();
        this.root.remove();
        logDebug("destroyed");
    }

    // ── Surface contract (H12) ──────────────────────────────────────────

    setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): ResponderRoster has no data slots. `
            + "Use updateRole() or setResponders().");
    }

    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "roleAction" && channel !== "requestAgain")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the channels are "roleAction" and "requestAgain".`);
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

    // ── Roles (H9) ──────────────────────────────────────────────────────

    /** Adds a role's item to the list first, since the lock needs its container in the page. */
    private buildRole(list: HTMLElement, role: IncidentRole): void
    {
        const item = el("li", `${CLS}-role`);

        item.id = `${CLS}-role-${++nextId}`;
        item.dataset.role = role.id;
        list.appendChild(item);

        const lock = this.parts.createControlLock(item.id, {
            label: role.label, me: this.opts.me, holder: role.holder ?? null, request: role.request ?? null,
            allowTakeOver: role.allowTakeOver,
            onAction: (action) => this.roleAction(role.id, action),
        });

        this.locks.set(role.id, lock);
    }

    private roleAction(role: string, action: ControlLockAction): void | Promise<unknown>
    {
        const change: RoleActionChange = { role, action };

        logDebug("roleAction", change);
        const result = this.opts.onRoleAction?.(change);
        for (const handler of this.handlers.roleAction) { handler(change); }

        return result;
    }

    // ── Responders (H10) ────────────────────────────────────────────────

    private renderResponders(): void
    {
        const focused = this.focusedResponder();

        this.clearChips();
        this.respondersEl.replaceChildren(...this.responders.map((r) => this.buildResponder(r)));
        this.respondersEl.hidden = this.responders.length === 0;

        if (focused !== null)
        {
            const row = this.respondersEl.querySelector<HTMLElement>(`[data-responder="${CSS.escape(focused)}"]`);

            (row?.querySelector<HTMLElement>("button") ?? row)?.focus();
        }
    }

    private buildResponder(r: IncidentResponder): HTMLElement
    {
        const row = el("li", `${CLS}-responder ${CLS}-${r.status}`);
        const chip = this.parts.createPersonChip({ name: r.person.name, email: r.person.email,
            avatarUrl: r.person.avatarUrl, role: r.person.role, status: r.person.status, size: "sm" });
        const icon = el("span", `${CLS}-icon bi bi-${ICONS[r.status]}`);
        const word = el("span", `${CLS}-status`);
        const time = el("span", `${CLS}-time`);

        row.dataset.responder = r.id;
        row.dataset.status = r.status;
        // The focus lands on the row when its Request again button goes away.
        row.tabIndex = -1;
        this.chips.push(chip);
        icon.setAttribute("aria-hidden", "true");
        word.textContent = this.labels[r.status];
        time.textContent = this.ago(r.requestedAt);
        row.append(chip.getElement(), icon, word, time);

        if (ASK_AGAIN.has(r.status))
        {
            const button = el("button", `${CLS}-again btn btn-sm btn-outline-secondary`);

            button.setAttribute("type", "button");
            button.textContent = this.labels.requestAgain;
            button.setAttribute("aria-label", `${this.labels.requestAgain}: ${r.person.name}`);
            button.addEventListener("click", () => this.requestAgain(r.id));
            row.appendChild(button);
        }

        return row;
    }

    private requestAgain(id: string): void
    {
        logDebug("requestAgain", id);
        this.opts.onRequestAgain?.(id);
        for (const handler of this.handlers.requestAgain) { handler({ id }); }
    }

    /** H10. "asked 4 minutes ago", in the locale's words; under a minute, "asked just now". */
    private ago(at: Date): string
    {
        const ms = Math.max(0, Date.now() - at.getTime());
        let time: string;

        if (ms < MS_PER_MINUTE) { time = this.labels.justNow; }
        else if (ms < MS_PER_HOUR) { time = this.relative.format(-Math.floor(ms / MS_PER_MINUTE), "minute"); }
        else if (ms < MS_PER_DAY) { time = this.relative.format(-Math.floor(ms / MS_PER_HOUR), "hour"); }
        else { time = this.relative.format(-Math.floor(ms / MS_PER_DAY), "day"); }

        return this.labels.asked.replace("{time}", time);
    }

    private refreshTimes(): void
    {
        if (this.destroyed) { return; }

        for (const row of this.respondersEl.querySelectorAll<HTMLElement>(`.${CLS}-responder`))
        {
            const r = this.responders.find((x) => x.id === row.dataset.responder);

            if (r) { row.querySelector(`.${CLS}-time`)!.textContent = this.ago(r.requestedAt); }
        }
    }

    private focusedResponder(): string | null
    {
        const active = document.activeElement;

        if (!(active instanceof HTMLElement) || !this.respondersEl.contains(active)) { return null; }

        return active.closest<HTMLElement>(`.${CLS}-responder`)?.dataset.responder ?? null;
    }

    private clearChips(): void
    {
        for (const chip of this.chips) { chip.destroy(); }
        this.chips = [];
    }
}

// ============================================================================
// FACTORY
// ============================================================================

function checkOptions(o: ResponderRosterOptions): void
{
    checkPerson(o?.me, "createResponderRoster: me");

    const roles = o.roles ?? [];

    if (!Array.isArray(roles)) { throw new Error(`${LOG_PREFIX} createResponderRoster: roles must be a list.`); }

    roles.forEach((role, i) =>
    {
        if (typeof role?.id !== "string" || role.id === "" || typeof role.label !== "string"
            || role.label.trim() === "")
        {
            throw new Error(`${LOG_PREFIX} createResponderRoster: roles[${i}] needs an id and a label.`);
        }

        if (role.holder) { checkPerson(role.holder, `createResponderRoster: roles[${i}].holder`); }
        if (role.request) { checkPerson(role.request.by, `createResponderRoster: roles[${i}].request.by`); }
    });
    checkUnique(roles.map((r) => r.id), "roles", "createResponderRoster");

    if (o.responders !== undefined) { checkResponders(o.responders, "createResponderRoster"); }
}

/**
 * Creates a ResponderRoster in the element with the given id. ControlLock
 * and PersonChip must be loaded.
 *
 * @param containerId - The id of the element to render into.
 * @param options - The person, the roles, the responders and the callbacks.
 * @returns The roster's handle.
 */
export function createResponderRoster(containerId: string, options: ResponderRosterOptions): ResponderRosterHandle
{
    const container = document.getElementById(containerId);

    if (!container)
    {
        throw new Error(`${LOG_PREFIX} createResponderRoster: container "${containerId}" was not found. `
            + "Insert the element before creating the roster.");
    }

    // H12. Each role is a ControlLock, and each person a PersonChip.
    const parts = { createControlLock: window.createControlLock, createPersonChip: window.createPersonChip };
    const missing = Object.entries(parts).filter(([, f]) => typeof f !== "function").map(([name]) => name);

    if (missing.length > 0)
    {
        throw new Error(`${LOG_PREFIX} createResponderRoster: the roster needs ${missing.join(", ")}. Load `
            + "personchip.js and controllock.js before creating it.");
    }

    checkOptions(options);

    const impl = new ResponderRosterImpl(container, options, parts as Parts);

    return {
        updateRole: (id, partial) => impl.updateRole(id, partial),
        updateResponder: (id, partial) => impl.updateResponder(id, partial),
        setResponders: (responders) => impl.setResponders(responders),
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

window.createResponderRoster = createResponderRoster;
