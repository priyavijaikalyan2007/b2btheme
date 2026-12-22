/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ConsentCore
 * 📜 PURPOSE: The consent state that ConsentBanner and ConsentPrompt share:
 *             each purpose's decision, stored in the browser, a record for
 *             each decision with a hash of the notice the person saw, and
 *             the rules for handing records to the host's recorder. A grant
 *             waits for the recorder; a refusal or a withdrawal takes effect
 *             at once, and its record is retried from an outbox.
 * 🔗 RELATES: [[ConsentBanner]], [[ConsentPrompt]], specs/consent.prd.md
 * ⚡ FLOW: [choice] -> [decide()] -> [record] -> [recorder] -> [stored state]
 *          -> [onChange, "consentchange" on document]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

const LOG_PREFIX = "[ConsentCore]";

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

// LOG-4a DECLARES THE SHIM PREAMBLE IN EVERY COMPONENT, whether it calls
// every level or not, so a developer adding a log line never has to wire
// one up. ConsentCore does no high-frequency work, so it declares no trace
// shim (`noUnusedLocals` is on, UNUSED-1).
void [logInfo, logWarn, logError, logDebug];

/** The version of the record format (specs/consent.prd.md section 4). */
const SCHEMA_VERSION = 1;

/** The consent core's own version, sent in each record. It changes when the record or its rules change. */
export const CONSENT_CORE_VERSION = "1.0.0";

/** The localStorage key when the host names none. */
const DEFAULT_STORAGE_KEY = "consent";

/** A storage key: letters, digits, ".", "_" and "-", as ThemeToggle takes. */
const STORAGE_KEY_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;

/** The delays before each retry of an outbox record, in milliseconds, then RETRY_LAST between later ones. */
const RETRY_DELAYS = [2_000, 4_000, 8_000, 16_000];
const RETRY_LAST = 300_000;

const DAY_MS = 86_400_000;

/** The cores on the page, by storage key: one page has one consent state for each key. */
const CORES = new Map<string, ConsentCore>();

// ============================================================================
// TYPES
// ============================================================================

/** What a person chose. */
export type ConsentDecisionValue = "granted" | "denied" | "withdrawn";

/** How the person chose (specs/consent.prd.md section 4). */
export type ConsentMethod = "accept-all" | "reject-all" | "settings-switch" | "settings-save" | "prompt-button"
    | "withdraw-button";

/** One decision's record, as the recorder receives it. The person's identity is never in it. */
export interface ConsentRecord
{
    /** A UUID made in the browser; every retry of this record sends the same one. */
    readonly recordId: string;
    readonly schemaVersion: 1;
    readonly purposeId: string;
    readonly purposeVersion: string;
    readonly decision: ConsentDecisionValue;
    /** "sha256:" and the hex SHA-256 of the exact text the person saw. */
    readonly noticeHash: string;
    readonly locale: string;
    readonly method: ConsentMethod;
    /** The browser's time of the decision, ISO 8601 with its offset. */
    readonly decidedAt: string;
    /** The page's address without its query and fragment. */
    readonly pageUrl: string;
    readonly componentVersion: string;
}

/** A decision as the host's loader returns it from its backend. */
export interface ConsentDecision
{
    readonly purposeId: string;
    readonly purposeVersion: string;
    readonly decision: ConsentDecisionValue;
    readonly decidedAt: string;
}

/** A purpose's state, as getDecision reports it. */
export interface ConsentState
{
    readonly decision: ConsentDecisionValue;
    readonly purposeVersion: string;
    readonly decidedAt: string;
    /** True only when a recorder resolved for this decision, or the loader returned it. */
    readonly recorded: boolean;
    /** True while a grant waits for the recorder; the state is the earlier one meanwhile. */
    readonly pending: boolean;
}

/** A choice the person made, as a component hands it to the core. */
export interface ConsentChoice
{
    readonly purposeId: string;
    readonly purposeVersion: string;
    readonly decision: ConsentDecisionValue;
    readonly method: ConsentMethod;
    /** The exact text the person saw: title, text and button labels, as rendered. */
    readonly notice: string;
    readonly locale: string;
}

/** What became of a choice. */
export interface ConsentOutcome
{
    /** True when the decision is in effect. A grant whose recorder rejected is not. */
    readonly applied: boolean;
    /** True when a recorder resolved for the record. */
    readonly recorded: boolean;
    /** The recorder's error, when it rejected. */
    readonly error?: unknown;
    /** For a grant whose recorder rejected: sends the same record again, with the same recordId. */
    readonly retry?: () => Promise<ConsentOutcome>;
}

/** What a change reports, to onChange and in the "consentchange" event's detail. */
export interface ConsentChange
{
    readonly purposeId: string;
    readonly decision: ConsentDecisionValue | null;
    /** Every purpose granted now. */
    readonly granted: string[];
    readonly source: "choice" | "loader" | "stored";
}

/** Configuration options for the consent core. */
export interface ConsentCoreOptions
{
    /** The localStorage key for the stored state; the outbox is "<key>:outbox". Default: "consent". */
    storageKey?: string;
    /** Sends a record to the host's backend. A grant waits for it; a refusal is retried until it resolves. */
    recorder?: (record: ConsentRecord) => Promise<void>;
    /** Returns the current decisions from the host's backend, which then win over the stored state. */
    loader?: () => Promise<ConsentDecision[]>;
    /** How long a decision lasts before it is asked again, in days. Default: no limit. */
    maxAgeDays?: number;
    /** Called after each change, with every purpose granted now. */
    onChange?: (change: ConsentChange) => void;
}

/** The consent core's surface. */
export interface ConsentCoreHandle
{
    /** The purpose's state, or null when it is unknown, expired, or decided for another purposeVersion. */
    getDecision(purposeId: string, purposeVersion?: string): ConsentState | null;
    /** Every purpose granted now. */
    granted(): string[];
    /** Hands a choice to the core: a record, the recorder, and the stored state. */
    decide(choice: ConsentChoice): Promise<ConsentOutcome>;
    /** Calls the loader again; resolves when it answered. */
    reload(): Promise<void>;
    /** Resolves when the loader has answered or failed, at once when there is no loader. */
    ready(): Promise<void>;
    /** True while the loader has not answered. */
    isLoading(): boolean;
    /** False when the loader rejected; true when it answered, or when there is no loader. */
    isLoaded(): boolean;
    /** False when localStorage is blocked, and the state lasts for this page only. */
    isPersisted(): boolean;
    /** Subscribes to changes; returns the unsubscribe. */
    onChange(handler: (change: ConsentChange) => void): () => void;
    /** Stops the retries and leaves the page's core free for another. Idempotent. */
    destroy(): void;
}

/** The stored state, under the storage key. */
interface StoredState
{
    schemaVersion: 1;
    decisions: Record<string, StoredDecision>;
}

interface StoredDecision
{
    purposeVersion: string;
    decision: ConsentDecisionValue;
    decidedAt: string;
    recorded: boolean;
    recordId?: string;
}

// ============================================================================
// HELPERS
// ============================================================================

/** The hex SHA-256 of a text, through Web Crypto. */
async function sha256(text: string): Promise<string>
{
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}

/** The browser's time now, ISO 8601 with the local offset. */
function nowWithOffset(): string
{
    const d = new Date();
    const offset = -d.getTimezoneOffset();
    const sign = offset >= 0 ? "+" : "-";
    const pad = (n: number): string => String(Math.floor(Math.abs(n))).padStart(2, "0");
    const local = new Date(d.getTime() + offset * 60_000).toISOString().slice(0, 19);
    return `${local}${sign}${pad(offset / 60)}:${pad(offset % 60)}`;
}

function isDecisionValue(v: unknown): v is ConsentDecisionValue
{
    return v === "granted" || v === "denied" || v === "withdrawn";
}

/** A stored decision with every field the right type, or null. */
function readDecision(v: unknown): StoredDecision | null
{
    if (v === null || typeof v !== "object") { return null; }
    const d = v as Record<string, unknown>;
    if (typeof d.purposeVersion !== "string" || !isDecisionValue(d.decision) || typeof d.decidedAt !== "string"
        || Number.isNaN(Date.parse(d.decidedAt)) || typeof d.recorded !== "boolean") { return null; }
    return { purposeVersion: d.purposeVersion, decision: d.decision, decidedAt: d.decidedAt, recorded: d.recorded,
        recordId: typeof d.recordId === "string" ? d.recordId : undefined };
}

// ============================================================================
// THE CORE
// ============================================================================

class ConsentCore implements ConsentCoreHandle
{
    private readonly key: string;
    private readonly options: ConsentCoreOptions;
    private readonly decisions = new Map<string, StoredDecision>();
    private readonly pending = new Set<string>();
    private readonly handlers = new Set<(change: ConsentChange) => void>();
    private persisted = true;
    private loading = false;
    private loaded = true;
    private destroyed = false;
    private retryTimer: ReturnType<typeof setTimeout> | null = null;
    private retryCount = 0;
    private loadPromise: Promise<void> = Promise.resolve();
    private readonly onOnline = (): void => { void this.flushOutbox(); };

    constructor(key: string, options: ConsentCoreOptions)
    {
        this.key = key;
        this.options = options;
        this.readStored();
        window.addEventListener("online", this.onOnline);
        if (options.recorder) { void this.flushOutbox(); }
        if (options.loader) { this.loadPromise = this.reload(); }
        logInfo("Created", key, options.recorder ? "with a recorder" : "in the browser only");
    }

    // ------------------------------------------------------------------------
    // READS
    // ------------------------------------------------------------------------

    getDecision(purposeId: string, purposeVersion?: string): ConsentState | null
    {
        const d = this.decisions.get(purposeId);
        if (!d) { return null; }
        if (purposeVersion !== undefined && d.purposeVersion !== purposeVersion) { return null; }
        const maxAge = this.options.maxAgeDays;
        if (maxAge !== undefined && Date.now() - Date.parse(d.decidedAt) > maxAge * DAY_MS) { return null; }
        return { decision: d.decision, purposeVersion: d.purposeVersion, decidedAt: d.decidedAt,
            recorded: d.recorded, pending: this.pending.has(purposeId) };
    }

    granted(): string[]
    {
        return [...this.decisions.keys()].filter(id => this.getDecision(id)?.decision === "granted").sort();
    }

    isLoading(): boolean { return this.loading; }
    ready(): Promise<void> { return this.loadPromise; }
    isLoaded(): boolean { return this.loaded; }
    isPersisted(): boolean { return this.persisted; }

    onChange(handler: (change: ConsentChange) => void): () => void
    {
        this.handlers.add(handler);
        return () => { this.handlers.delete(handler); };
    }

    // ------------------------------------------------------------------------
    // DECISIONS (specs/consent.prd.md section 5)
    // ------------------------------------------------------------------------

    async decide(choice: ConsentChoice): Promise<ConsentOutcome>
    {
        const record = await this.buildRecord(choice);
        const recorder = this.options.recorder;
        if (!recorder)
        {
            this.apply(record, false, "choice");
            return { applied: true, recorded: false };
        }
        if (choice.decision === "granted")
        {
            return this.sendGrant(record);
        }
        // A refusal or a withdrawal never waits: it takes effect, and its record is retried until it resolves.
        this.apply(record, false, "choice");
        this.pushOutbox(record);
        const recorded = await this.send(record);
        return { applied: true, recorded };
    }

    /** A grant takes effect only once the recorder resolves; until then the earlier state stays. */
    private async sendGrant(record: ConsentRecord): Promise<ConsentOutcome>
    {
        const recorder = this.options.recorder as (r: ConsentRecord) => Promise<void>;
        this.pending.add(record.purposeId);
        try
        {
            await recorder(record);
        }
        catch (error)
        {
            this.pending.delete(record.purposeId);
            logWarn("The recorder rejected a grant; the earlier state stays:", record.purposeId, error);
            return { applied: false, recorded: false, error, retry: () => this.sendGrant(record) };
        }
        this.pending.delete(record.purposeId);
        this.apply(record, true, "choice");
        return { applied: true, recorded: true };
    }

    private async buildRecord(choice: ConsentChoice): Promise<ConsentRecord>
    {
        return {
            recordId: crypto.randomUUID(),
            schemaVersion: SCHEMA_VERSION,
            purposeId: choice.purposeId,
            purposeVersion: choice.purposeVersion,
            decision: choice.decision,
            noticeHash: `sha256:${await sha256(choice.notice)}`,
            locale: choice.locale,
            method: choice.method,
            decidedAt: nowWithOffset(),
            pageUrl: `${location.origin}${location.pathname}`,
            componentVersion: CONSENT_CORE_VERSION,
        };
    }

    /** Puts a decision in effect: memory, storage, then each listener and the document's event. */
    private apply(record: ConsentRecord, recorded: boolean, source: ConsentChange["source"]): void
    {
        this.decisions.set(record.purposeId, { purposeVersion: record.purposeVersion, decision: record.decision,
            decidedAt: record.decidedAt, recorded, recordId: record.recordId });
        this.writeStored();
        this.announce(record.purposeId, source);
    }

    private announce(purposeId: string, source: ConsentChange["source"]): void
    {
        const change: ConsentChange = { purposeId, decision: this.decisions.get(purposeId)?.decision ?? null,
            granted: this.granted(), source };
        for (const handler of [this.options.onChange, ...this.handlers])
        {
            if (!handler) { continue; }
            try { handler({ ...change, granted: [...change.granted] }); }
            catch (err) { logError("A change handler threw:", err); }
        }
        document.dispatchEvent(new CustomEvent("consentchange", { detail: change }));
        logDebug("Changed", purposeId, change.decision, source);
    }

    // ------------------------------------------------------------------------
    // THE OUTBOX: refusals and withdrawals, retried until the recorder resolves
    // ------------------------------------------------------------------------

    /** Sends a record; on success it leaves the outbox and its decision is marked recorded. */
    private async send(record: ConsentRecord): Promise<boolean>
    {
        const recorder = this.options.recorder;
        if (!recorder || this.destroyed) { return false; }
        try
        {
            await recorder(record);
        }
        catch (err)
        {
            logWarn("The recorder rejected a record; it stays in the outbox:", record.recordId, err);
            this.scheduleRetry();
            return false;
        }
        this.dropFromOutbox(record.recordId);
        const d = this.decisions.get(record.purposeId);
        if (d && d.recordId === record.recordId)
        {
            d.recorded = true;
            this.writeStored();
        }
        this.retryCount = 0;
        return true;
    }

    private async flushOutbox(): Promise<void>
    {
        for (const record of this.readOutbox())
        {
            if (!(await this.send(record))) { return; }
        }
    }

    private scheduleRetry(): void
    {
        if (this.retryTimer !== null || this.destroyed) { return; }
        const delay = RETRY_DELAYS[this.retryCount] ?? RETRY_LAST;
        this.retryCount += 1;
        this.retryTimer = setTimeout(() =>
        {
            this.retryTimer = null;
            void this.flushOutbox();
        }, delay);
    }

    private outboxKey(): string { return `${this.key}:outbox`; }

    private readOutbox(): ConsentRecord[]
    {
        try
        {
            const parsed: unknown = JSON.parse(localStorage.getItem(this.outboxKey()) ?? "[]");
            return Array.isArray(parsed) ? parsed.filter((r): r is ConsentRecord =>
                r !== null && typeof r === "object" && typeof (r as ConsentRecord).recordId === "string") : [];
        }
        catch (err)
        {
            logWarn("The outbox could not be read; it is treated as empty:", err);
            return [];
        }
    }

    private writeOutbox(records: ConsentRecord[]): void
    {
        try { localStorage.setItem(this.outboxKey(), JSON.stringify(records)); }
        catch (err) { logDebug("Storage is blocked; the outbox lasts for this page:", err); }
    }

    private pushOutbox(record: ConsentRecord): void
    {
        this.writeOutbox([...this.readOutbox(), record]);
    }

    private dropFromOutbox(recordId: string): void
    {
        this.writeOutbox(this.readOutbox().filter(r => r.recordId !== recordId));
    }

    // ------------------------------------------------------------------------
    // THE LOADER: the backend's decisions win over the stored ones
    // ------------------------------------------------------------------------

    reload(): Promise<void>
    {
        if (!this.options.loader) { return Promise.resolve(); }
        this.loadPromise = this.load(this.options.loader);
        return this.loadPromise;
    }

    private async load(loader: () => Promise<ConsentDecision[]>): Promise<void>
    {
        this.loading = true;
        try
        {
            const decisions = await loader();
            if (this.destroyed) { return; }
            for (const d of decisions)
            {
                if (!isDecisionValue(d.decision)) { continue; }
                this.decisions.set(d.purposeId, { purposeVersion: d.purposeVersion, decision: d.decision,
                    decidedAt: d.decidedAt, recorded: true });
            }
            this.writeStored();
            this.loaded = true;
            for (const d of decisions) { this.announce(d.purposeId, "loader"); }
            void this.flushOutbox();
        }
        catch (err)
        {
            this.loaded = false;
            logWarn("The loader rejected; the stored state stays:", err);
        }
        finally
        {
            this.loading = false;
        }
    }

    // ------------------------------------------------------------------------
    // STORAGE
    // ------------------------------------------------------------------------

    /** Reads the stored state. A missing, damaged or unreadable state is no answer, never consent. */
    private readStored(): void
    {
        let text: string | null;
        try
        {
            text = localStorage.getItem(this.key);
        }
        catch (err)
        {
            this.persisted = false;
            logDebug("Storage is blocked; the state lasts for this page:", err);
            return;
        }
        if (text === null) { return; }
        try
        {
            const parsed = JSON.parse(text) as Partial<StoredState>;
            if (parsed.schemaVersion !== SCHEMA_VERSION || !parsed.decisions || typeof parsed.decisions !== "object")
            {
                logWarn("The stored consent state is not one this version reads; it is treated as no answer.");
                return;
            }
            for (const [id, value] of Object.entries(parsed.decisions))
            {
                const d = readDecision(value);
                if (d) { this.decisions.set(id, d); }
            }
        }
        catch (err)
        {
            logWarn("The stored consent state is damaged; it is treated as no answer:", err);
        }
    }

    private writeStored(): void
    {
        const state: StoredState = { schemaVersion: SCHEMA_VERSION, decisions: Object.fromEntries(this.decisions) };
        try
        {
            localStorage.setItem(this.key, JSON.stringify(state));
            this.persisted = true;
        }
        catch (err)
        {
            this.persisted = false;
            logDebug("Storage is blocked; the state lasts for this page:", err);
        }
    }

    // ------------------------------------------------------------------------
    // TEARDOWN
    // ------------------------------------------------------------------------

    destroy(): void
    {
        if (this.destroyed) { return; }
        this.destroyed = true;
        window.removeEventListener("online", this.onOnline);
        if (this.retryTimer !== null) { clearTimeout(this.retryTimer); }
        this.retryTimer = null;
        this.handlers.clear();
        CORES.delete(this.key);
        logInfo("Destroyed", this.key);
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * ⚓ FUNCTION: createConsentCore
 * Creates the page's consent core for a storage key. It throws for a second
 * core with the same key, a key with other characters, and a page with no
 * Web Crypto, which a record's notice hash and id need (a secure context:
 * HTTPS, or localhost).
 */
export function createConsentCore(options: ConsentCoreOptions = {}): ConsentCoreHandle
{
    const key = options.storageKey ?? DEFAULT_STORAGE_KEY;
    if (!STORAGE_KEY_PATTERN.test(key))
    {
        throw new Error(`${LOG_PREFIX} storageKey "${key}" is not a key: use letters, digits, ".", "_" and "-", `
            + "up to 64 of them.");
    }
    if (CORES.has(key))
    {
        throw new Error(`${LOG_PREFIX} a consent core for "${key}" already exists on this page: one page has one `
            + "consent state. Pass that core to each component.");
    }
    if (typeof crypto === "undefined" || !crypto.subtle || typeof crypto.randomUUID !== "function")
    {
        throw new Error(`${LOG_PREFIX} Web Crypto is not available, and a record needs it for its id and its notice `
            + "hash. Serve the page over HTTPS, or from localhost.");
    }
    const core = new ConsentCore(key, options);
    CORES.set(key, core);
    return core;
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createConsentCore = createConsentCore;
