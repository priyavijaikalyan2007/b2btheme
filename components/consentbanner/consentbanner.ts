/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ConsentBanner
 * 📜 PURPOSE: Asks a visitor whether a public site may use cookies by
 *             category, with "Accept all" and "Reject all" of equal weight
 *             and a settings view with one switch per category. It stores
 *             the answer through ConsentCore, reopens from any element with
 *             data-consent-open, and tells the site through onChange, the
 *             "consentchange" event and, optionally, Google Consent Mode.
 * 🔗 RELATES: [[ConsentCore]], [[ConsentPrompt]], [[SiteFooter]], specs/consent.prd.md
 * ⚡ FLOW: [page load] -> [stored answer?] -> [banner or onChange(granted)]
 *          [choice] -> [ConsentCore.decide] -> [onChange, consentchange, gtag]
 * ----------------------------------------------------------------------------
 */

import type { ConsentCoreHandle, ConsentCoreOptions, ConsentMethod, createConsentCore }
    from "../consentcore/consentcore";

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

const LOG_PREFIX = "[ConsentBanner]";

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
// developer adding a log line never has to wire one up (UNUSED-1).
void [logInfo, logWarn, logError, logDebug, logTrace];

/** The custom property the banner sets on <html> for its height (B6). */
const CSS_PROP_HEIGHT = "--consentbanner-height";

/** The prefix of a category's purpose id in ConsentCore. */
const PURPOSE_PREFIX = "cookies:";

/** A category id: letters, digits, "_" and "-". */
const CATEGORY_ID = /^[A-Za-z0-9_-]{1,40}$/;

/** The Google Consent Mode signals each category sets (B11). */
const CONSENT_MODE_SIGNALS: Record<string, string[]> =
{
    analytics: ["analytics_storage"],
    advertising: ["ad_storage", "ad_user_data", "ad_personalization"],
};

/** The strings the banner shows, in English. */
const DEFAULT_LABELS: Required<ConsentBannerLabels> =
{
    region: "Cookie consent",
    text: "We use cookies to understand how this site is used. You can accept or reject them, or choose.",
    policy: "Privacy policy",
    accept: "Accept all",
    reject: "Reject all",
    choose: "Choose",
    settingsTitle: "Cookie settings",
    necessary: "Strictly necessary",
    necessaryDescription: "Needed for the site to work. Always on.",
    save: "Save choices",
    back: "Back",
    notSaved: "Your choice was not saved.",
    tryAgain: "Try again",
};

/** Whether a banner is on the page: one page has one consent banner. */
let bannerOnPage = false;

// ============================================================================
// TYPES
// ============================================================================

/** A cookie category the site declares, such as analytics. */
export interface ConsentCategory
{
    /** A stable id, such as "analytics". "analytics" and "advertising" map to Google Consent Mode. */
    id: string;
    /** The switch's label, such as "Analytics". */
    label: string;
    /** One sentence on what the category does. */
    description?: string;
}

/** The strings the banner shows or speaks. */
export interface ConsentBannerLabels
{
    region?: string;
    text?: string;
    policy?: string;
    accept?: string;
    reject?: string;
    choose?: string;
    settingsTitle?: string;
    necessary?: string;
    necessaryDescription?: string;
    save?: string;
    back?: string;
    notSaved?: string;
    tryAgain?: string;
}

/** Configuration options for ConsentBanner. */
export interface ConsentBannerOptions
{
    /** The categories that need consent. "Strictly necessary" is always shown, and always on. */
    categories: ConsentCategory[];
    /** The version of the privacy policy. A stored answer to another version asks again. */
    policyVersion: string;
    /** The privacy policy's address. Required: the banner's text links to it. */
    policyHref: string;
    /** The page's consent core. Without one, the banner makes its own from storageKey, recorder and maxAgeDays. */
    core?: ConsentCoreHandle;
    /** For the banner's own core: the localStorage key. Default: "consent". */
    storageKey?: string;
    /** For the banner's own core: sends each record to the host's backend. */
    recorder?: ConsentCoreOptions["recorder"];
    /** For the banner's own core: how long an answer lasts, in days. */
    maxAgeDays?: number;
    /** The language of the banner's text, sent in each record. Default: the page's lang, or "en". */
    locale?: string;
    /** Decides whether the banner shows to a visitor with no answer. Default: it shows. */
    showWhen?: () => boolean;
    /** Calls gtag("consent", "update", ...) after each change, when window.gtag exists. Default: false. */
    consentModeV2?: boolean;
    /** First-party cookie names to delete when a category is withdrawn, such as { analytics: ["_ga", "_ga_*"] }. */
    clearCookies?: Record<string, string[]>;
    /** Called with the granted category ids after each choice and after the stored answer loads. */
    onChange?: (granted: string[]) => void;
    /** The strings the banner shows. English by default. */
    labels?: ConsentBannerLabels;
}

/** The ConsentBanner surface a caller receives. */
export interface ConsentBannerHandle
{
    /** Shows the banner in its settings view. */
    openSettings(): void;
    /** True while the banner shows. */
    isOpen(): boolean;
    /** The granted category ids. */
    getGranted(): string[];
    getElement(): HTMLElement | null;
    /** Removes the banner and its listeners. A core it made is destroyed too. Idempotent. */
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

/** A cookie name pattern as a regular expression: "*" matches any run of characters. */
function cookiePattern(pattern: string): RegExp
{
    return new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`);
}

/**
 * Deletes the first-party cookies whose names match, on this host and on each
 * parent domain. It cannot delete an HttpOnly cookie or another site's (B12).
 */
function deleteCookies(patterns: string[]): string[]
{
    const matchers = patterns.map(cookiePattern);
    const names = document.cookie.split(";").map(c => c.split("=")[0].trim()).filter(Boolean);
    const doomed = names.filter(name => matchers.some(m => m.test(name)));
    const labels = location.hostname.split(".");
    const domains = [""];
    for (let i = 0; i < labels.length - 1; i++) { domains.push(`; domain=.${labels.slice(i).join(".")}`); }
    for (const name of doomed)
    {
        for (const domain of domains)
        {
            document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
        }
    }
    return doomed;
}

// ============================================================================
// THE BANNER
// ============================================================================

class ConsentBanner implements ConsentBannerHandle
{
    private readonly options: ConsentBannerOptions;
    private readonly labels: Required<ConsentBannerLabels>;
    private readonly core: ConsentCoreHandle;
    private readonly ownCore: boolean;
    private readonly locale: string;

    private rootEl: HTMLElement | null = null;
    private firstLayer: HTMLElement | null = null;
    private settings: HTMLElement | null = null;
    private errorEl: HTMLElement | null = null;
    private readonly switches = new Map<string, HTMLInputElement>();
    private returnFocus: HTMLElement | null = null;
    private retries: Array<() => Promise<{ applied: boolean }>> = [];
    private resizeObserver: ResizeObserver | null = null;
    private unsubscribe: (() => void) | null = null;
    private warnedNoGtag = false;
    private destroyed = false;

    private readonly onDocumentClick = (e: MouseEvent): void =>
    {
        const opener = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-consent-open]") : null;
        if (!opener) { return; }
        e.preventDefault();
        this.returnFocus = opener;
        this.openSettings();
    };
    private readonly onKeydown = (e: KeyboardEvent): void => { this.handleKeydown(e); };

    constructor(options: ConsentBannerOptions)
    {
        this.options = options;
        this.labels = { ...DEFAULT_LABELS, ...options.labels };
        this.locale = options.locale ?? (document.documentElement.lang || "en");
        this.ownCore = options.core === undefined;
        this.core = options.core ?? (window.createConsentCore as typeof createConsentCore)({
            storageKey: options.storageKey, recorder: options.recorder, maxAgeDays: options.maxAgeDays });
        this.rootEl = this.build();
        document.body.appendChild(this.rootEl);
        document.addEventListener("click", this.onDocumentClick);
        this.unsubscribe = this.core.onChange((change) =>
        {
            if (change.purposeId.startsWith(PURPOSE_PREFIX) && change.source === "loader") { this.tellSite(); }
        });
        if (this.unanswered() && (options.showWhen?.() ?? true))
        {
            this.show(false);
        }
        else
        {
            this.hide();
        }
        // After the stored answer loads, the site hears it (B10).
        this.tellSite();
        logInfo("Created", this.unanswered() ? "unanswered" : "answered");
    }

    // ------------------------------------------------------------------------
    // PUBLIC
    // ------------------------------------------------------------------------

    openSettings(): void
    {
        if (!this.rootEl) { return; }
        this.syncSwitches();
        this.show(true);
        this.switches.values().next().value?.focus();
    }

    isOpen(): boolean
    {
        return this.rootEl !== null && !this.rootEl.hidden;
    }

    getGranted(): string[]
    {
        return this.options.categories.map(c => c.id).filter(id => this.stateOf(id) === "granted");
    }

    getElement(): HTMLElement | null
    {
        return this.rootEl;
    }

    destroy(): void
    {
        if (this.destroyed) { return; }
        this.destroyed = true;
        document.removeEventListener("click", this.onDocumentClick);
        this.rootEl?.removeEventListener("keydown", this.onKeydown);
        this.resizeObserver?.disconnect();
        this.resizeObserver = null;
        this.unsubscribe?.();
        document.documentElement.style.removeProperty(CSS_PROP_HEIGHT);
        this.rootEl?.remove();
        this.rootEl = null;
        if (this.ownCore) { this.core.destroy(); }
        bannerOnPage = false;
        logInfo("Destroyed");
    }

    // ------------------------------------------------------------------------
    // STATE
    // ------------------------------------------------------------------------

    private stateOf(category: string): string | null
    {
        return this.core.getDecision(PURPOSE_PREFIX + category, this.options.policyVersion)?.decision ?? null;
    }

    /** True when any category has no answer for this policy version. */
    private unanswered(): boolean
    {
        return this.options.categories.some(c => this.stateOf(c.id) === null);
    }

    // ------------------------------------------------------------------------
    // CHOICES
    // ------------------------------------------------------------------------

    /** Records one decision per category: a grant, a refusal, or a withdrawal of an earlier grant. */
    private async choose(wanted: Record<string, boolean>, method: ConsentMethod): Promise<void>
    {
        const notice = this.noticeText();
        const withdrawn: string[] = [];
        this.retries = [];
        for (const category of this.options.categories)
        {
            const want = wanted[category.id] === true;
            const was = this.stateOf(category.id);
            if (want && was === "granted") { continue; }
            if (!want && (was === "denied" || was === "withdrawn")) { continue; }
            const decision = want ? "granted" : was === "granted" ? "withdrawn" : "denied";
            if (decision === "withdrawn") { withdrawn.push(category.id); }
            const outcome = await this.core.decide({ purposeId: PURPOSE_PREFIX + category.id,
                purposeVersion: this.options.policyVersion, decision, method, notice, locale: this.locale });
            if (!outcome.applied && outcome.retry) { this.retries.push(outcome.retry); }
        }
        for (const id of withdrawn) { this.clearCookiesOf(id); }
        this.finish();
    }

    /** After a choice: the failure and its retry, or the banner closes and the site hears it. */
    private finish(): void
    {
        this.tellSite();
        if (this.retries.length > 0)
        {
            this.showError(true);
            return;
        }
        this.showError(false);
        this.hide();
        this.restoreFocus();
    }

    private async retry(): Promise<void>
    {
        const pending = this.retries;
        this.retries = [];
        for (const send of pending)
        {
            const outcome = await send();
            if (!outcome.applied) { this.retries.push(send); }
        }
        this.finish();
    }

    private clearCookiesOf(category: string): void
    {
        const patterns = this.options.clearCookies?.[category];
        if (!patterns || patterns.length === 0) { return; }
        const deleted = deleteCookies(patterns);
        logDebug("Cookies deleted for", category, deleted);
    }

    /** onChange, then Google Consent Mode. The core sends the document's consentchange itself. */
    private tellSite(): void
    {
        const granted = this.getGranted();
        try { this.options.onChange?.([...granted]); }
        catch (err) { logError("onChange threw:", err); }
        this.updateConsentMode(granted);
    }

    /** gtag("consent", "update", ...) only: the site sets the defaults and loads the tag itself (B11). */
    private updateConsentMode(granted: string[]): void
    {
        if (!this.options.consentModeV2) { return; }
        const gtag = window.gtag;
        if (typeof gtag !== "function")
        {
            if (!this.warnedNoGtag) { logWarn("consentModeV2 is on, and window.gtag is missing; nothing is sent."); }
            this.warnedNoGtag = true;
            return;
        }
        const update: Record<string, "granted" | "denied"> = {};
        for (const category of this.options.categories)
        {
            for (const signal of CONSENT_MODE_SIGNALS[category.id] ?? [])
            {
                update[signal] = granted.includes(category.id) ? "granted" : "denied";
            }
        }
        if (Object.keys(update).length > 0) { gtag("consent", "update", update); }
    }

    /** The exact text the person sees in the layer they chose from, for the record's notice hash. */
    private noticeText(): string
    {
        const layer = this.settings && !this.settings.hidden ? this.settings : this.firstLayer;
        return (layer?.textContent ?? "").replace(/\s+/g, " ").trim();
    }

    // ------------------------------------------------------------------------
    // SHOWING AND FOCUS (B5 to B7)
    // ------------------------------------------------------------------------

    private show(settings: boolean): void
    {
        const root = this.rootEl as HTMLElement;
        root.hidden = false;
        (this.firstLayer as HTMLElement).hidden = settings;
        (this.settings as HTMLElement).hidden = !settings;
        this.watchHeight(root);
    }

    private hide(): void
    {
        if (!this.rootEl) { return; }
        this.rootEl.hidden = true;
        this.resizeObserver?.disconnect();
        this.resizeObserver = null;
        document.documentElement.style.removeProperty(CSS_PROP_HEIGHT);
    }

    /** Keeps --consentbanner-height on <html> at the banner's height, so a page can pad its bottom. */
    private watchHeight(root: HTMLElement): void
    {
        const measure = (): void =>
        {
            // Rounded up from the drawn height, so padding by it never leaves a fraction of a pixel under the banner.
            const height = Math.ceil(root.getBoundingClientRect().height);
            document.documentElement.style.setProperty(CSS_PROP_HEIGHT, `${height}px`);
            logTrace("height", height);
        };
        measure();
        if (this.resizeObserver === null && typeof ResizeObserver === "function")
        {
            this.resizeObserver = new ResizeObserver(measure);
            this.resizeObserver.observe(root);
        }
    }

    /** After a choice, the focus goes back where the person came from, or to the main content. */
    private restoreFocus(): void
    {
        const target = this.returnFocus?.isConnected ? this.returnFocus : document.querySelector<HTMLElement>("main");
        this.returnFocus = null;
        if (target && target.tabIndex < 0 && !target.hasAttribute("tabindex"))
        {
            target.setAttribute("tabindex", "-1");
        }
        target?.focus();
    }

    private handleKeydown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)" });
        if (e.key !== "Escape" || !this.settings || this.settings.hidden) { return; }
        e.preventDefault();
        this.show(false);
        this.firstLayer?.querySelector<HTMLElement>(".consentbanner-choose")?.focus();
    }

    private showError(failed: boolean): void
    {
        if (this.errorEl) { this.errorEl.hidden = !failed; }
    }

    private syncSwitches(): void
    {
        for (const [id, input] of this.switches) { input.checked = this.stateOf(id) === "granted"; }
    }

    // ------------------------------------------------------------------------
    // DOM
    // ------------------------------------------------------------------------

    private build(): HTMLElement
    {
        const root = createElement("section", "consentbanner");
        root.setAttribute("role", "region");
        root.setAttribute("aria-label", this.labels.region);
        root.hidden = true;
        root.addEventListener("keydown", this.onKeydown);
        const inner = createElement("div", "consentbanner-inner");
        this.firstLayer = this.buildFirstLayer();
        this.settings = this.buildSettings();
        this.errorEl = this.buildError();
        inner.append(this.firstLayer, this.settings, this.errorEl);
        root.appendChild(inner);
        return root;
    }

    private buildText(): HTMLElement
    {
        const text = createElement("p", "consentbanner-text", `${this.labels.text} `);
        const link = createElement("a", "consentbanner-policy", this.labels.policy);
        link.setAttribute("href", this.options.policyHref);
        text.appendChild(link);
        return text;
    }

    /** "Accept all" and "Reject all", the same size, style and weight, then "Choose" (B1). */
    private buildFirstLayer(): HTMLElement
    {
        const layer = createElement("div", "consentbanner-layer");
        layer.appendChild(this.buildText());
        const actions = createElement("div", "consentbanner-actions");
        const accept = button(this.labels.accept, "btn btn-primary consentbanner-accept");
        const reject = button(this.labels.reject, "btn btn-primary consentbanner-reject");
        const choose = button(this.labels.choose, "btn btn-outline-secondary consentbanner-choose");
        const all = (on: boolean): Record<string, boolean> =>
            Object.fromEntries(this.options.categories.map(c => [c.id, on]));
        accept.addEventListener("click", () => { void this.choose(all(true), "accept-all"); });
        reject.addEventListener("click", () => { void this.choose(all(false), "reject-all"); });
        choose.addEventListener("click", () => { this.syncSwitches(); this.show(true);
            this.switches.values().next().value?.focus(); });
        actions.append(accept, reject, choose);
        layer.appendChild(actions);
        return layer;
    }

    /** One switch per category, "Strictly necessary" on and disabled, every other off until chosen (B2). */
    private buildSettings(): HTMLElement
    {
        const layer = createElement("div", "consentbanner-settings");
        layer.hidden = true;
        layer.appendChild(createElement("h2", "consentbanner-title", this.labels.settingsTitle));
        layer.appendChild(this.buildText());
        const list = createElement("ul", "consentbanner-categories");
        list.appendChild(this.buildSwitch("necessary", this.labels.necessary, this.labels.necessaryDescription, true));
        for (const c of this.options.categories)
        {
            list.appendChild(this.buildSwitch(c.id, c.label, c.description, false));
        }
        layer.appendChild(list);
        const actions = createElement("div", "consentbanner-actions");
        const save = button(this.labels.save, "btn btn-primary consentbanner-save");
        const back = button(this.labels.back, "btn btn-outline-secondary consentbanner-back");
        save.addEventListener("click", () =>
        {
            const wanted = Object.fromEntries([...this.switches].map(([id, input]) => [id, input.checked]));
            void this.choose(wanted, "settings-save");
        });
        back.addEventListener("click", () => { this.show(false); });
        actions.append(save, back);
        layer.appendChild(actions);
        return layer;
    }

    private buildSwitch(id: string, label: string, description: string | undefined, locked: boolean): HTMLElement
    {
        const item = createElement("li", "consentbanner-category form-check form-switch");
        const input = createElement("input", "form-check-input") as HTMLInputElement;
        const inputId = `consentbanner-${id}`;
        input.type = "checkbox";
        input.id = inputId;
        input.setAttribute("role", "switch");
        input.checked = locked;
        input.disabled = locked;
        const name = createElement("label", "form-check-label", label);
        name.setAttribute("for", inputId);
        item.append(input, name);
        if (description)
        {
            const desc = createElement("p", "consentbanner-description", description);
            desc.id = `${inputId}-description`;
            input.setAttribute("aria-describedby", desc.id);
            item.appendChild(desc);
        }
        if (!locked) { this.switches.set(id, input); }
        return item;
    }

    private buildError(): HTMLElement
    {
        const error = createElement("div", "consentbanner-error");
        error.setAttribute("role", "alert");
        error.hidden = true;
        error.appendChild(createElement("span", undefined, `${this.labels.notSaved} `));
        const again = button(this.labels.tryAgain, "btn btn-sm btn-outline-secondary consentbanner-retry");
        again.addEventListener("click", () => { void this.retry(); });
        error.appendChild(again);
        return error;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/** Checks what the banner cannot work without, and throws naming it. */
function checkOptions(options: ConsentBannerOptions): void
{
    if (!options || !Array.isArray(options.categories) || options.categories.length === 0)
    {
        throw new Error(`${LOG_PREFIX} categories are required: at least one category that needs consent.`);
    }
    const bad = options.categories.find(c => !CATEGORY_ID.test(c.id) || c.id === "necessary");
    if (bad)
    {
        throw new Error(`${LOG_PREFIX} category id "${bad.id}" is not taken: use letters, digits, "_" and "-", and `
            + "not \"necessary\", which the banner always shows.");
    }
    if (typeof options.policyHref !== "string" || options.policyHref.length === 0)
    {
        throw new Error(`${LOG_PREFIX} policyHref is required: the banner's text links to the privacy policy.`);
    }
    if (typeof options.policyVersion !== "string" || options.policyVersion.length === 0)
    {
        throw new Error(`${LOG_PREFIX} policyVersion is required: a new version asks every visitor again.`);
    }
    if (!options.core && typeof window.createConsentCore !== "function")
    {
        throw new Error(`${LOG_PREFIX} ConsentCore is not loaded. Load consentcore.js before consentbanner.js, `
            + "or pass a core.");
    }
}

/**
 * ⚓ FUNCTION: createConsentBanner
 * Creates the page's consent banner, fixed to the bottom of the viewport. A
 * second banner on one page throws: one page has one consent state.
 */
export function createConsentBanner(options: ConsentBannerOptions): ConsentBannerHandle
{
    checkOptions(options);
    if (bannerOnPage)
    {
        throw new Error(`${LOG_PREFIX} a consent banner is already on this page: one page has one consent state.`);
    }
    const banner = new ConsentBanner(options);
    bannerOnPage = true;
    return banner;
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createConsentBanner = createConsentBanner;
