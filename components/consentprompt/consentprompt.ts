/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ConsentPrompt
 * 📜 PURPOSE: Asks about one stated purpose, such as "Use my content to
 *             improve AI features", inline in a page or inside a dialog the
 *             host owns. "Allow" and "Do not allow" have equal weight, and a
 *             granted purpose shows "Withdraw". Each decision goes through
 *             ConsentCore, so the host's recorder keeps a record of it.
 * 🔗 RELATES: [[ConsentCore]], [[ConsentBanner]], [[FormDialog]], specs/consent.prd.md
 * ⚡ FLOW: [render] -> [core.ready()] -> [buttons] -> [core.decide] -> [state]
 * ----------------------------------------------------------------------------
 */

import type { ConsentCoreHandle, ConsentDecisionValue, ConsentMethod, ConsentOutcome }
    from "../consentcore/consentcore";

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

const LOG_PREFIX = "[ConsentPrompt]";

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
// every level or not. ConsentPrompt does no high-frequency work, so it
// declares no trace shim (UNUSED-1).
void [logInfo, logWarn, logError, logDebug];

/** The strings the prompt shows, in English. */
const DEFAULT_LABELS: Required<ConsentPromptLabels> =
{
    allow: "Allow",
    deny: "Do not allow",
    withdraw: "Withdraw",
    details: "Read more",
    checking: "Checking your choice",
    allowed: "You allowed this.",
    denied: "You did not allow this.",
    withdrawn: "You withdrew this.",
    notSaved: "Your choice was not saved.",
    tryAgain: "Try again",
};

// ============================================================================
// TYPES
// ============================================================================

/** The strings the prompt shows or speaks. */
export interface ConsentPromptLabels
{
    allow?: string;
    deny?: string;
    withdraw?: string;
    details?: string;
    checking?: string;
    allowed?: string;
    denied?: string;
    withdrawn?: string;
    notSaved?: string;
    tryAgain?: string;
}

/** Configuration options for ConsentPrompt. */
export interface ConsentPromptOptions
{
    /** The page's consent core, which keeps the decision and hands each record to the recorder. */
    core: ConsentCoreHandle;
    /** A stable id for the purpose, such as "ai-content". */
    purposeId: string;
    /** The version of the purpose's text. A new version asks again. */
    purposeVersion: string;
    /** The purpose's title, such as "Use my content to improve AI features". */
    title: string;
    /** The exact text of what the person allows. */
    text: string;
    /** A link to more detail. */
    detailsHref?: string;
    /** The heading level of the title. Default: 3. */
    headingLevel?: 2 | 3 | 4 | 5 | 6;
    /** The language of the text, sent in each record. Default: the page's lang, or "en". */
    locale?: string;
    /** Called after each decision takes effect, with the decision. */
    onChange?: (decision: ConsentDecisionValue) => void;
    /** The strings the prompt shows. English by default. */
    labels?: ConsentPromptLabels;
}

/** The ConsentPrompt surface a caller receives. */
export interface ConsentPromptHandle
{
    /** The purpose's decision, or null when it is unknown. */
    getDecision(): ConsentDecisionValue | null;
    getElement(): HTMLElement | null;
    /** Removes the prompt and its subscription. The core stays. Idempotent. */
    destroy(): void;
}

// ============================================================================
// HELPERS
// ============================================================================

function createElement(tag: string, className?: string, text?: string): HTMLElement
{
    const el = document.createElement(tag);
    if (className) { el.className = className; }
    if (text !== undefined) { el.textContent = text; }
    return el;
}

function button(label: string, className: string): HTMLButtonElement
{
    const btn = createElement("button", className, label) as HTMLButtonElement;
    btn.type = "button";
    return btn;
}

function resolveContainer(container: string | HTMLElement): HTMLElement
{
    if (typeof container !== "string") { return container; }
    const found = document.getElementById(container);
    if (!found)
    {
        throw new Error(`${LOG_PREFIX} Container "${container}" was not found. Insert the element before creating `
            + "the prompt.");
    }
    return found;
}

// ============================================================================
// THE PROMPT
// ============================================================================

class ConsentPrompt implements ConsentPromptHandle
{
    private readonly options: ConsentPromptOptions;
    private readonly labels: Required<ConsentPromptLabels>;
    private readonly locale: string;
    private rootEl: HTMLElement | null;
    private readonly stateEl: HTMLElement;
    private readonly actionsEl: HTMLElement;
    private readonly errorEl: HTMLElement;
    private retry: (() => Promise<ConsentOutcome>) | null = null;
    private busy = false;
    private unsubscribe: (() => void) | null = null;
    private destroyed = false;

    constructor(container: HTMLElement, options: ConsentPromptOptions)
    {
        this.options = options;
        this.labels = { ...DEFAULT_LABELS, ...options.labels };
        this.locale = options.locale ?? (document.documentElement.lang || "en");
        this.rootEl = createElement("section", "consentprompt");
        this.rootEl.setAttribute("aria-labelledby", `${this.idBase()}-title`);
        const title = createElement(`h${options.headingLevel ?? 3}`, "consentprompt-title", options.title);
        title.id = `${this.idBase()}-title`;
        const text = createElement("p", "consentprompt-text", options.text);
        this.rootEl.append(title, text);
        if (options.detailsHref)
        {
            const link = createElement("a", "consentprompt-details", this.labels.details);
            link.setAttribute("href", options.detailsHref);
            this.rootEl.appendChild(link);
        }
        this.stateEl = createElement("p", "consentprompt-state");
        this.stateEl.setAttribute("aria-live", "polite");
        this.actionsEl = createElement("div", "consentprompt-actions");
        this.errorEl = this.buildError();
        this.rootEl.append(this.stateEl, this.actionsEl, this.errorEl);
        container.appendChild(this.rootEl);
        this.unsubscribe = options.core.onChange((change) =>
        {
            if (change.purposeId === options.purposeId && !this.busy) { this.render(); }
        });
        this.render();
        if (options.core.isLoading())
        {
            void options.core.ready().then(() => { if (!this.destroyed) { this.render(); } });
        }
        logInfo("Created", options.purposeId);
    }

    getDecision(): ConsentDecisionValue | null
    {
        return this.options.core.getDecision(this.options.purposeId, this.options.purposeVersion)?.decision ?? null;
    }

    getElement(): HTMLElement | null
    {
        return this.rootEl;
    }

    destroy(): void
    {
        if (this.destroyed) { return; }
        this.destroyed = true;
        this.unsubscribe?.();
        this.rootEl?.remove();
        this.rootEl = null;
        logInfo("Destroyed", this.options.purposeId);
    }

    private idBase(): string
    {
        return `consentprompt-${this.options.purposeId.replace(/[^A-Za-z0-9_-]/g, "-")}`;
    }

    // ------------------------------------------------------------------------
    // RENDERING: a spinner while the loader runs, then the buttons the state needs (P2, section 5)
    // ------------------------------------------------------------------------

    private render(): void
    {
        this.actionsEl.replaceChildren();
        if (this.options.core.isLoading())
        {
            const spinner = createElement("span", "spinner-border spinner-border-sm consentprompt-spinner");
            spinner.setAttribute("role", "status");
            spinner.appendChild(createElement("span", "visually-hidden", this.labels.checking));
            this.actionsEl.appendChild(spinner);
            this.stateEl.textContent = "";
            return;
        }
        const decision = this.getDecision();
        this.stateEl.textContent = decision === "granted" ? this.labels.allowed : decision === "denied"
            ? this.labels.denied : decision === "withdrawn" ? this.labels.withdrawn : "";
        if (decision === "granted")
        {
            this.actionsEl.appendChild(this.choiceButton(this.labels.withdraw, "consentprompt-withdraw", "withdrawn",
                "withdraw-button"));
            return;
        }
        this.actionsEl.append(
            this.choiceButton(this.labels.allow, "consentprompt-allow", "granted", "prompt-button"),
            this.choiceButton(this.labels.deny, "consentprompt-deny", "denied", "prompt-button"));
    }

    /** "Allow", "Do not allow" and "Withdraw" share one style, so no choice is the easier one (P2). */
    private choiceButton(label: string, cls: string, decision: ConsentDecisionValue, method: ConsentMethod)
        : HTMLButtonElement
    {
        const btn = button(label, `btn btn-primary ${cls}`);
        btn.addEventListener("click", () => { void this.choose(decision, method); });
        return btn;
    }

    // ------------------------------------------------------------------------
    // CHOOSING
    // ------------------------------------------------------------------------

    private async choose(decision: ConsentDecisionValue, method: ConsentMethod): Promise<void>
    {
        if (this.busy) { return; }
        this.setBusy(true);
        const outcome = await this.options.core.decide({ purposeId: this.options.purposeId,
            purposeVersion: this.options.purposeVersion, decision, method, notice: this.noticeText(),
            locale: this.locale });
        this.settle(outcome.applied, outcome.retry ?? null, decision);
    }

    private async tryAgain(): Promise<void>
    {
        const send = this.retry;
        if (!send || this.busy) { return; }
        this.setBusy(true);
        const outcome = await send();
        this.settle(outcome.applied, outcome.retry ?? null, "granted");
    }

    /** After a choice: the failure and its retry, or the new state and onChange. */
    private settle(applied: boolean, retry: (() => Promise<ConsentOutcome>) | null, decision: ConsentDecisionValue)
        : void
    {
        this.setBusy(false);
        if (this.destroyed) { return; }
        this.retry = applied ? null : retry;
        this.errorEl.hidden = applied;
        this.render();
        if (!applied) { return; }
        try { this.options.onChange?.(decision); }
        catch (err) { logError("onChange threw:", err); }
    }

    private setBusy(busy: boolean): void
    {
        this.busy = busy;
        for (const btn of Array.from(this.actionsEl.querySelectorAll("button"))) { btn.disabled = busy; }
    }

    /** The exact text the person sees: the title, the text and the button labels. */
    private noticeText(): string
    {
        const parts = [this.options.title, this.options.text,
            ...Array.from(this.actionsEl.querySelectorAll("button"), b => b.textContent ?? "")];
        return parts.join(" ").replace(/\s+/g, " ").trim();
    }

    private buildError(): HTMLElement
    {
        const error = createElement("div", "consentprompt-error");
        error.setAttribute("role", "alert");
        error.hidden = true;
        error.appendChild(createElement("span", undefined, `${this.labels.notSaved} `));
        const again = button(this.labels.tryAgain, "btn btn-sm btn-outline-secondary consentprompt-retry");
        again.addEventListener("click", () => { void this.tryAgain(); });
        error.appendChild(again);
        return error;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

function checkOptions(options: ConsentPromptOptions): void
{
    if (!options?.core || typeof options.core.decide !== "function")
    {
        throw new Error(`${LOG_PREFIX} core is required: make it with createConsentCore, with the recorder.`);
    }
    for (const name of ["purposeId", "purposeVersion", "title", "text"] as const)
    {
        if (typeof options[name] !== "string" || options[name].length === 0)
        {
            throw new Error(`${LOG_PREFIX} ${name} is required.`);
        }
    }
}

/**
 * ⚓ FUNCTION: createConsentPrompt
 * Renders a ConsentPrompt for one purpose into the container. The host puts it
 * in a FormDialog when it wants a dialog: the prompt has no modal of its own.
 */
export function createConsentPrompt(container: string | HTMLElement, options: ConsentPromptOptions)
    : ConsentPromptHandle
{
    // The container first, so a refusal names the container the caller passed.
    const host = resolveContainer(container);
    checkOptions(options);
    return new ConsentPrompt(host, options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createConsentPrompt = createConsentPrompt;
