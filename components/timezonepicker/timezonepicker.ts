/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * COMPONENT: TimezonePicker
 * PURPOSE: A searchable dropdown selector for IANA timezones with grouped
 *    regions, UTC offset display, and live current-time preview.
 * RELATES: [[EnterpriseTheme]], [[CustomComponents]], [[TimePicker]]
 * FLOW: [Consumer App] -> [createTimezonePicker()] -> [DOM input + dropdown]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// INTERFACES
// ============================================================================

/**
 * Configuration options for the TimezonePicker component.
 */
export interface TimezonePickerOptions
{
    /** Initial timezone (IANA string). Default: "UTC". Use "local" for browser timezone. */
    timezone?: string;

    /**
     * Alias of `timezone` — provided to satisfy the DynamicFormSwitcher
     * field-capable component convention (AGENTS.md). When both are set,
     * `timezone` wins.
     */
    value?: string;

    /** Show live time preview in the dropdown footer. Default: true. */
    showTimePreview?: boolean;

    /** Show format hint below input. Default: true. */
    showFormatHint?: boolean;

    /** Show format help icon and tooltip. Default: true. */
    showFormatHelp?: boolean;

    /** Custom help tooltip text. */
    formatHelpText?: string;

    /** When true, the component is disabled. Default: false. */
    disabled?: boolean;

    /** When true, input is not editable but dropdown works. Default: false. */
    readonly?: boolean;

    /** Size variant. Default: "default". */
    size?: "mini" | "sm" | "default" | "lg";

    /**
     * Shows one button, with the zone's city and its UTC offset, that opens the same dropdown. It fits beside
     * a search bar (#208). It has no format hint and no help icon. Default: false.
     */
    compact?: boolean;

    /** Placeholder text. Default: "Select a timezone...". */
    placeholder?: string;

    /** Fired when the user selects a timezone from the dropdown. */
    onSelect?: (timezone: string) => void;

    /** Fired when the timezone value changes (select or programmatic). */
    onChange?: (timezone: string) => void;

    /** Fired when the dropdown opens. */
    onOpen?: () => void;

    /** Fired when the dropdown closes. */
    onClose?: () => void;

    /** Override default key combos. Keys are action names, values are combo strings. */
    keyBindings?: Partial<Record<string, string>>;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const LOG_PREFIX = "[TimezonePicker]";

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

const COMMON_TIMEZONES = [
    "UTC",
    "America/New_York",
    "America/Chicago",
    "America/Denver",
    "America/Los_Angeles",
    "Europe/London",
    "Europe/Paris",
    "Asia/Tokyo",
];

const TIMEZONE_REGIONS: Record<string, string> = {
    "UTC": "Common",
    "America": "Americas",
    "US": "Americas",
    "Canada": "Americas",
    "Europe": "Europe",
    "Asia": "Asia",
    "Africa": "Africa",
    "Pacific": "Pacific",
    "Australia": "Pacific",
    "Atlantic": "Atlantic",
    "Indian": "Indian",
    "Antarctica": "Antarctica",
    "Arctic": "Arctic",
};

const DEFAULT_KEY_BINDINGS: Record<string, string> =
{
    // Input-level bindings
    inputOpen: "ArrowDown",
    inputUp: "ArrowUp",
    inputEnter: "Enter",
    inputEscape: "Escape",
    // Search field bindings
    searchDown: "ArrowDown",
    searchUp: "ArrowUp",
    searchEnter: "Enter",
    searchEscape: "Escape",
};

let instanceCounter = 0;

// ============================================================================
// PRIVATE HELPERS -- DOM
// ============================================================================

/**
 * Creates an HTML element with the given tag, CSS classes, and optional text.
 */
function createElement(
    tag: string, classes: string[], text?: string
): HTMLElement
{
    const el = document.createElement(tag);
    if (classes.length > 0)
    {
        el.classList.add(...classes);
    }
    if (text)
    {
        el.textContent = text;
    }
    return el;
}

/**
 * Sets an attribute on an HTML element.
 */
function setAttr(el: HTMLElement, name: string, value: string): void
{
    el.setAttribute(name, value);
}

// ============================================================================
// PRIVATE HELPERS -- TIMEZONE UTILITIES
// ============================================================================

/**
 * Retrieves all IANA timezone identifiers from the browser.
 * Falls back to a common list if the API is not available.
 */
function getIANATimezones(): string[]
{
    try
    {
        return Intl.supportedValuesOf("timeZone");
    }
    catch
    {
        logWarn("Intl.supportedValuesOf not available; using common timezones");
        return [...COMMON_TIMEZONES];
    }
}

/**
 * Returns the short UTC offset string for a timezone (e.g., "GMT-5").
 */
function getTimezoneOffset(tz: string): string
{
    try
    {
        const formatter = new Intl.DateTimeFormat("en-US", {
            timeZone: tz,
            timeZoneName: "shortOffset",
        });
        const parts = formatter.formatToParts(new Date());
        const tzPart = parts.find(p => p.type === "timeZoneName");
        return tzPart?.value ?? "";
    }
    catch
    {
        return "";
    }
}

/**
 * Tests whether a timezone string is valid by attempting to construct
 * an Intl.DateTimeFormat with it.
 */
function isValidTimezone(tz: string): boolean
{
    try
    {
        Intl.DateTimeFormat(undefined, { timeZone: tz });
        return true;
    }
    catch
    {
        return false;
    }
}

/**
 * Maps a timezone identifier to its geographic region group name.
 */
function getTimezoneRegion(tz: string): string
{
    if (tz === "UTC")
    {
        return "Common";
    }
    const prefix = tz.split("/")[0];
    return TIMEZONE_REGIONS[prefix] ?? "Other";
}

/**
 * Resolves a timezone string, handling the special "local" keyword
 * and falling back to UTC for invalid values.
 */
function resolveTimezone(tz: string): string
{
    if (tz === "local")
    {
        return Intl.DateTimeFormat().resolvedOptions().timeZone;
    }
    if (isValidTimezone(tz))
    {
        return tz;
    }
    logWarn(`Invalid timezone "${tz}"; falling back to UTC`);
    return "UTC";
}

// ============================================================================
// ZONE SEARCH -- shared with FacetSearch (#206)
// ============================================================================

/** Each zone's UTC offset, read once, the first time a search meets the zone. */
const searchOffsets = new Map<string, string>();

/**
 * The current IANA name of each zone that Chrome and Node list by an old one (#213). ICU keeps CLDR's first
 * name for a zone, so `Intl.supportedValuesOf` gives Asia/Calcutta where IANA now says Asia/Kolkata. A browser
 * that lists the current name never meets these. America/Coral_Harbour is left out: its old zone, Atikokan, is
 * itself only a link now, so no one current name is its own.
 */
const CURRENT_ZONE_NAMES: Record<string, string> = {
    "Africa/Asmera": "Africa/Asmara",
    "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
    "America/Catamarca": "America/Argentina/Catamarca",
    "America/Cordoba": "America/Argentina/Cordoba",
    "America/Godthab": "America/Nuuk",
    "America/Indianapolis": "America/Indiana/Indianapolis",
    "America/Jujuy": "America/Argentina/Jujuy",
    "America/Louisville": "America/Kentucky/Louisville",
    "America/Mendoza": "America/Argentina/Mendoza",
    "Asia/Calcutta": "Asia/Kolkata",
    "Asia/Katmandu": "Asia/Kathmandu",
    "Asia/Rangoon": "Asia/Yangon",
    "Asia/Saigon": "Asia/Ho_Chi_Minh",
    "Atlantic/Faeroe": "Atlantic/Faroe",
    "Europe/Kiev": "Europe/Kyiv",
    "Pacific/Enderbury": "Pacific/Kanton",
    "Pacific/Ponape": "Pacific/Pohnpei",
    "Pacific/Truk": "Pacific/Chuuk",
};

/**
 * Whether a zone matches what a person typed, ignoring case: its name or its offset holds the query, as the
 * picker always matched, or its name holds the query with spaces and hyphens read as `_`. So `los angeles`
 * and `los-angeles` find America/Los_Angeles. A zone the browser lists by an old name matches by its current
 * name too, so `kolkata` finds Asia/Calcutta.
 */
export function timezoneMatches(tz: string, offset: string, query: string): boolean
{
    const q = query.trim().toLowerCase();
    const joined = q.replace(/[\s-]+/g, "_");

    return [tz, CURRENT_ZONE_NAMES[tz] ?? tz].some((name) =>
        `${name.toLowerCase()} ${offset.toLowerCase()}`.includes(q) || name.toLowerCase().includes(joined));
}

/**
 * The zones that match `query`, by their current IANA names, each with its UTC offset now: the zones whose
 * city starts with it first, then the rest, each in the browser's order. FacetSearch suggests zones from
 * this, so the bar and the picker match a zone the same way.
 */
export function searchTimezones(query: string): Array<{ zone: string; offset: string }>
{
    const city = query.trim().toLowerCase().replace(/[\s-]+/g, "_");
    const first: Array<{ zone: string; offset: string }> = [];
    const rest: Array<{ zone: string; offset: string }> = [];

    for (const tz of getIANATimezones())
    {
        let offset = searchOffsets.get(tz);

        if (offset === undefined)
        {
            offset = getTimezoneOffset(tz);
            searchOffsets.set(tz, offset);
        }
        if (!timezoneMatches(tz, offset, query)) { continue; }

        const zone = CURRENT_ZONE_NAMES[tz] ?? tz;
        (zone.slice(zone.lastIndexOf("/") + 1).toLowerCase().startsWith(city) ? first : rest).push({ zone, offset });
    }
    return [...first, ...rest];
}

/**
 * Formats the current time in a given timezone as HH:MM:SS.
 */
function formatCurrentTime(tz: string): string
{
    try
    {
        const formatter = new Intl.DateTimeFormat("en-GB", {
            timeZone: tz,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
        });
        return formatter.format(new Date());
    }
    catch
    {
        return "--:--:--";
    }
}

// ============================================================================
// PUBLIC API
// ============================================================================

// @entrypoint
/**
 * TimezonePicker renders a searchable timezone dropdown with grouped regions,
 * UTC offset display, and optional live time preview.
 *
 * @example
 * const picker = new TimezonePicker("tz-container");
 * picker.getValue(); // "UTC"
 */
/**
 * The TimezonePicker surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here. Adding
 * one to the class does NOT add it here, which is the point — a new
 * method is API when somebody writes it into this interface.
 */
export interface TimezonePickerHandle
{
    getValue(): string;
    setValue(tz: string): void;
    getOffset(): string;
    open(): void;
    close(): void;
    enable(): void;
    disable(): void;
    destroy(): void;
}

export class TimezonePicker implements TimezonePickerHandle
{
    private readonly containerId: string;
    /**
     * Whether `destroy()` has run (ADR-081 — `destroy()` is idempotent).
     *
     * There was no guard, so a second `destroy()` re-ran the whole body:
     * another `document.removeEventListener` and another
     * `logDebug("Destroyed:")` for one component. The listener removal is
     * a no-op the second time and the log line is not — it reports a
     * teardown that did not happen. The block named for idempotency
     * asserted `.not.toThrow()` and could see neither (DEBT-TEST-1b).
     */
    private destroyed: boolean = false;

    private readonly instanceId: string;
    private options: Required<Pick<TimezonePickerOptions,
        "showTimePreview" | "showFormatHint" | "showFormatHelp"
        | "disabled" | "readonly" | "size"
    >> & TimezonePickerOptions;

    // State
    private timezone: string = "UTC";
    private isOpen = false;
    private highlightedIndex = -1;

    // DOM references
    private wrapperEl: HTMLElement | null = null;
    /** The field that opens the dropdown, or with `compact` the button that does. */
    private inputEl: HTMLInputElement | HTMLButtonElement | null = null;
    private dropdownEl: HTMLElement | null = null;
    private searchEl: HTMLInputElement | null = null;
    private listEl: HTMLElement | null = null;
    private optionEls: HTMLElement[] = [];
    private hintEl: HTMLElement | null = null;
    private helpTooltipEl: HTMLElement | null = null;
    private timePreviewEl: HTMLElement | null = null;

    // Cached timezone data
    private allTimezones: string[] = [];
    private timezoneOffsets: Map<string, string> = new Map();

    // Live time preview timer
    private previewTimer: ReturnType<typeof setInterval> | null = null;

    // Bound event handlers for cleanup
    private readonly boundOnDocumentClick: (e: MouseEvent) => void;
    private readonly boundOnInputKeydown: (e: KeyboardEvent) => void;

    constructor(containerId: string, options?: TimezonePickerOptions)
    {
        instanceCounter++;
        this.instanceId = `timezonepicker-${instanceCounter}`;
        this.containerId = containerId;

        this.options = {
            showTimePreview: options?.showTimePreview ?? true,
            showFormatHint: options?.showFormatHint ?? true,
            showFormatHelp: options?.showFormatHelp ?? true,
            disabled: options?.disabled ?? false,
            readonly: options?.readonly ?? false,
            size: options?.size ?? "default",
            ...options,
        };

        // Resolve initial timezone
        this.timezone = resolveTimezone(
            this.options.timezone ?? this.options.value ?? "UTC");

        // Cache timezone data
        this.cacheTimezoneData();

        // Bind handlers
        this.boundOnDocumentClick = (e) => this.onDocumentClick(e);
        this.boundOnInputKeydown = (e) => this.onInputKeydown(e);

        this.render();
        logInfo("Initialised:", this.instanceId);
    }

    // ========================================================================
    // PUBLIC METHODS
    // ========================================================================

    /**
     * Returns the currently selected IANA timezone string.
     */
    public getValue(): string
    {
        return this.timezone;
    }

    /**
     * Sets the timezone programmatically.
     */
    public setValue(tz: string): void
    {
        const resolved = resolveTimezone(tz);
        this.timezone = resolved;
        this.updateInput();
        this.updateHint();
        this.options.onChange?.(resolved);
        logDebug("setValue:", resolved);
    }

    /**
     * Returns the current UTC offset string (e.g., "GMT-5").
     */
    public getOffset(): string
    {
        return this.timezoneOffsets.get(this.timezone) ?? getTimezoneOffset(this.timezone);
    }

    /**
     * Opens the dropdown programmatically.
     */
    public open(): void
    {
        if (this.options.disabled || this.isOpen)
        {
            return;
        }
        this.showDropdown();
    }

    /**
     * Closes the dropdown programmatically.
     */
    public close(): void
    {
        if (this.isOpen)
        {
            this.hideDropdown();
        }
    }

    /**
     * Enables the component.
     */
    public enable(): void
    {
        this.options.disabled = false;
        if (this.inputEl)
        {
            this.inputEl.disabled = false;
        }
        this.wrapperEl?.classList.remove("timezonepicker-disabled");
        this.wrapperEl?.removeAttribute("aria-disabled");
    }

    /**
     * Disables the component and closes any open dropdown.
     */
    public disable(): void
    {
        this.options.disabled = true;
        if (this.inputEl)
        {
            this.inputEl.disabled = true;
        }
        this.wrapperEl?.classList.add("timezonepicker-disabled");
        this.wrapperEl?.setAttribute("aria-disabled", "true");
        if (this.isOpen)
        {
            this.hideDropdown();
        }
    }

    /**
     * Removes the component from the DOM and cleans up listeners and timers.
     */
    public destroy(): void
    {
        if (this.destroyed)
        {
            return;
        }

        this.destroyed = true;

        document.removeEventListener("click", this.boundOnDocumentClick);
        this.stopPreviewTimer();
        if (this.wrapperEl)
        {
            this.wrapperEl.remove();
            this.wrapperEl = null;
        }
        logDebug("Destroyed:", this.instanceId);
    }

    // ========================================================================
    // PRIVATE -- INITIALISATION
    // ========================================================================

    /**
     * Fetches all IANA timezones and caches their UTC offsets.
     */
    private cacheTimezoneData(): void
    {
        this.allTimezones = getIANATimezones();
        for (const tz of this.allTimezones)
        {
            this.timezoneOffsets.set(tz, getTimezoneOffset(tz));
        }
    }

    // ========================================================================
    // PRIVATE -- RENDERING
    // ========================================================================

    /**
     * Renders the full component into the target container.
     */
    private render(): void
    {
        const container = document.getElementById(this.containerId);
        if (!container)
        {
            // ERR-1. This logged and carried on, so the caller got a
            // handle to a component that was never mounted.
            throw new Error(
                `${LOG_PREFIX} Container "${this.containerId}" was not found. `
                + "Insert the element before showing it.");
        }

        this.wrapperEl = createElement("div", ["timezonepicker"]);
        setAttr(this.wrapperEl, "id", this.instanceId);

        if (this.options.size === "mini")
        {
            this.wrapperEl.classList.add("timezonepicker-mini");
        }
        else if (this.options.size === "sm")
        {
            this.wrapperEl.classList.add("timezonepicker-sm");
        }
        else if (this.options.size === "lg")
        {
            this.wrapperEl.classList.add("timezonepicker-lg");
        }
        if (this.options.disabled)
        {
            this.wrapperEl.classList.add("timezonepicker-disabled");
            this.wrapperEl.setAttribute("aria-disabled", "true");
        }

        // Input group, or with `compact` one button
        if (this.options.compact)
        {
            this.wrapperEl.classList.add("timezonepicker-compact");
            this.wrapperEl.appendChild(this.buildCompactButton());
        }
        else
        {
            this.wrapperEl.appendChild(this.buildInputGroup());
        }

        // Format hint
        if (this.options.showFormatHint && !this.options.compact)
        {
            this.hintEl = this.buildFormatHint();
            this.wrapperEl.appendChild(this.hintEl);
        }

        // Dropdown (hidden)
        this.dropdownEl = this.buildDropdown();
        this.wrapperEl.appendChild(this.dropdownEl);

        container.appendChild(this.wrapperEl);
        document.addEventListener("click", this.boundOnDocumentClick);
    }

    // ========================================================================
    // PRIVATE -- INPUT GROUP
    // ========================================================================

    /**
     * Builds the input group containing the text input and toggle button.
     */
    private buildInputGroup(): HTMLElement
    {
        const group = createElement("div", ["input-group"]);

        this.inputEl = document.createElement("input");
        this.inputEl.type = "text";
        this.inputEl.className = "form-control timezonepicker-input";
        this.inputEl.readOnly = true;
        setAttr(this.inputEl, "role", "combobox");
        setAttr(this.inputEl, "autocomplete", "off");
        setAttr(this.inputEl, "aria-haspopup", "listbox");
        setAttr(this.inputEl, "aria-expanded", "false");
        setAttr(
            this.inputEl,
            "aria-controls", `${this.instanceId}-listbox`
        );

        if (this.options.showFormatHint)
        {
            setAttr(
                this.inputEl,
                "aria-describedby",
                `${this.instanceId}-format-hint`
            );
        }

        const placeholder = this.options.placeholder ?? "Select a timezone...";
        setAttr(this.inputEl, "placeholder", placeholder);

        if (this.options.disabled)
        {
            this.inputEl.disabled = true;
        }

        this.updateInput();

        this.inputEl.addEventListener(
            "keydown", this.boundOnInputKeydown
        );
        this.inputEl.addEventListener("click", () =>
        {
            if (!this.options.disabled)
            {
                this.toggleDropdown();
            }
        });

        group.appendChild(this.inputEl);

        // Chevron toggle button
        const toggleBtn = createElement(
            "button",
            ["btn", "btn-outline-secondary", "timezonepicker-toggle"]
        );
        setAttr(toggleBtn, "type", "button");
        setAttr(toggleBtn, "tabindex", "-1");
        setAttr(toggleBtn, "aria-label", "Open timezone selector");

        const icon = createElement("i", ["bi", "bi-chevron-down"]);
        toggleBtn.appendChild(icon);
        // Canceling the press keeps focus in the input, and the click on the up event acts, so a press that slides
        // off, or a finger that scrolls, chooses nothing (TOUCH_EXPERIENCE.md section 9, item 2, and section 6.6).
        toggleBtn.addEventListener("pointerdown", (e) => e.preventDefault());
        toggleBtn.addEventListener("click", () =>
        {
            if (!this.options.disabled)
            {
                this.toggleDropdown();
            }
        });

        group.appendChild(toggleBtn);
        return group;
    }

    /**
     * Builds the compact form (#208): one button that shows the zone's city and offset and opens the
     * dropdown. A click, Enter, Space and ArrowDown open it, as for the field.
     */
    private buildCompactButton(): HTMLElement
    {
        const button = createElement("button", ["btn", "btn-outline-secondary", "timezonepicker-compact-button"]);
        setAttr(button, "type", "button");
        setAttr(button, "aria-haspopup", "listbox");
        setAttr(button, "aria-expanded", "false");
        setAttr(button, "aria-controls", `${this.instanceId}-listbox`);
        if (this.options.disabled) { (button as HTMLButtonElement).disabled = true; }

        this.inputEl = button as HTMLButtonElement;
        this.updateInput();

        button.addEventListener("keydown", this.boundOnInputKeydown);
        button.addEventListener("click", () =>
        {
            if (!this.options.disabled) { this.toggleDropdown(); }
        });
        return button;
    }

    // ========================================================================
    // PRIVATE -- FORMAT HINT
    // ========================================================================

    /**
     * Builds the format hint row below the input showing the IANA identifier.
     */
    private buildFormatHint(): HTMLElement
    {
        const hint = createElement("div", ["timezonepicker-hint"]);
        setAttr(hint, "id", `${this.instanceId}-format-hint`);

        const span = createElement(
            "span",
            ["timezonepicker-hint-text", "text-muted", "small"],
            this.timezone
        );
        hint.appendChild(span);

        if (this.options.showFormatHelp)
        {
            this.buildFormatHelpIntoHint(hint);
        }

        return hint;
    }

    /**
     * Adds the help icon and tooltip to the format hint row.
     */
    private buildFormatHelpIntoHint(hint: HTMLElement): void
    {
        const helpBtn = createElement(
            "button", ["timezonepicker-help-icon"]
        );
        setAttr(helpBtn, "type", "button");
        setAttr(helpBtn, "aria-label", "Timezone format help");
        const helpIcon = createElement(
            "i", ["bi", "bi-question-circle"]
        );
        helpBtn.appendChild(helpIcon);
        hint.appendChild(helpBtn);

        const tooltip = createElement(
            "div", ["timezonepicker-help-tooltip"]
        );
        setAttr(tooltip, "role", "tooltip");
        const helpText = this.options.formatHelpText
            ?? "Select an IANA timezone identifier (e.g., America/New_York). "
            + "The offset shown is the current UTC offset for that zone.";
        tooltip.textContent = helpText;
        hint.appendChild(tooltip);
        this.helpTooltipEl = tooltip;

        helpBtn.addEventListener("click", (e) =>
        {
            e.stopPropagation();
            this.toggleHelpTooltip();
        });
        helpBtn.addEventListener("mouseenter", () =>
        {
            this.showHelpTooltip();
        });
        helpBtn.addEventListener("mouseleave", () =>
        {
            this.hideHelpTooltip();
        });
    }

    // ========================================================================
    // PRIVATE -- DROPDOWN
    // ========================================================================

    /**
     * Builds the dropdown panel containing search, timezone list, and time preview.
     */
    private buildDropdown(): HTMLElement
    {
        const dropdown = createElement("div", ["timezonepicker-dropdown"]);
        setAttr(dropdown, "id", `${this.instanceId}-listbox`);
        setAttr(dropdown, "role", "listbox");
        setAttr(dropdown, "aria-label", "Timezones");
        dropdown.style.display = "none";

        // Search input
        const searchWrapper = createElement("div", ["timezonepicker-search"]);
        this.searchEl = document.createElement("input");
        this.searchEl.type = "text";
        this.searchEl.className = "form-control form-control-sm";
        setAttr(this.searchEl, "placeholder", "Search timezones...");
        setAttr(this.searchEl, "aria-label", "Search timezones");
        this.searchEl.addEventListener("input", () =>
        {
            this.filterTimezones();
        });
        this.searchEl.addEventListener("keydown", (e) =>
        {
            this.onSearchKeydown(e);
        });
        searchWrapper.appendChild(this.searchEl);
        dropdown.appendChild(searchWrapper);

        // Timezone list
        this.listEl = createElement("div", ["timezonepicker-list"]);
        // Canvas anchors name this region rather than counting it (ADR-162).
        this.listEl.setAttribute("data-dui-region", "timezonepicker:list");
        this.renderTimezoneList();
        dropdown.appendChild(this.listEl);

        // Time preview footer (optional)
        if (this.options.showTimePreview)
        {
            this.timePreviewEl = createElement(
                "div", ["timezonepicker-time-preview"]
            );
            this.updateTimePreview();
            dropdown.appendChild(this.timePreviewEl);
        }

        return dropdown;
    }

    // ========================================================================
    // PRIVATE -- TIMEZONE LIST
    // ========================================================================

    /**
     * Populates the timezone list with grouped options.
     * Common timezones appear first, followed by all others grouped by region.
     */
    private renderTimezoneList(): void
    {
        if (!this.listEl)
        {
            return;
        }
        while (this.listEl.firstChild)
        {
            this.listEl.removeChild(this.listEl.firstChild);
        }
        this.optionEls = [];

        // Common group first
        this.listEl.appendChild(
            this.buildGroupHeader("Common")
        );
        for (const tz of COMMON_TIMEZONES)
        {
            const option = this.buildTzOption(tz);
            this.listEl.appendChild(option);
            this.optionEls.push(option);
        }

        // Remaining timezones grouped by region
        const grouped = this.groupTimezonesByRegion();
        for (const [region, tzList] of grouped)
        {
            if (region === "Common")
            {
                continue;
            }
            this.listEl.appendChild(
                this.buildGroupHeader(region)
            );
            for (const tz of tzList)
            {
                if (COMMON_TIMEZONES.includes(tz))
                {
                    continue;
                }
                const option = this.buildTzOption(tz);
                this.listEl.appendChild(option);
                this.optionEls.push(option);
            }
        }
    }

    /**
     * Creates a group header element for a timezone region.
     */
    private buildGroupHeader(label: string): HTMLElement
    {
        const header = createElement(
            "div", ["timezonepicker-group-header"], label
        );
        setAttr(header, "aria-hidden", "true");
        return header;
    }

    /**
     * Creates an individual timezone option element.
     */
    private buildTzOption(tz: string): HTMLElement
    {
        const offset = this.timezoneOffsets.get(tz) ?? "";
        const display = offset ? `${tz} (${offset})` : tz;
        const option = createElement(
            "div", ["timezonepicker-option"], display
        );
        setAttr(option, "role", "option");
        setAttr(option, "data-tz", tz);

        if (tz === this.timezone)
        {
            option.classList.add("timezonepicker-option-selected");
            setAttr(option, "aria-selected", "true");
        }
        else
        {
            setAttr(option, "aria-selected", "false");
        }

        // Canceling the press keeps focus in the input, and the click on the up event acts, so a press that slides
        // off, or a finger that scrolls, chooses nothing (TOUCH_EXPERIENCE.md section 9, item 2, and section 6.6).
        option.addEventListener("pointerdown", (e) => e.preventDefault());
        option.addEventListener("click", () => this.selectTimezone(tz));

        return option;
    }

    /**
     * Groups all cached timezones by geographic region.
     */
    private groupTimezonesByRegion(): Map<string, string[]>
    {
        const grouped = new Map<string, string[]>();
        for (const tz of this.allTimezones)
        {
            const region = getTimezoneRegion(tz);
            if (!grouped.has(region))
            {
                grouped.set(region, []);
            }
            grouped.get(region)!.push(tz);
        }
        return grouped;
    }

    // ========================================================================
    // PRIVATE -- FILTERING
    // ========================================================================

    /**
     * Filters the timezone list based on the search input value.
     * Hides group headers when no options are visible.
     */
    private filterTimezones(): void
    {
        logTrace("input handler");
        const query = this.searchEl?.value.toLowerCase() ?? "";
        let anyVisible = false;

        for (const optionEl of this.optionEls)
        {
            const tz = optionEl.getAttribute("data-tz") ?? "";
            const offset = this.timezoneOffsets.get(tz) ?? "";
            const isMatch = timezoneMatches(tz, offset, query);
            (optionEl as HTMLElement).style.display = isMatch ? "" : "none";
            if (isMatch)
            {
                anyVisible = true;
            }
        }

        // Show/hide group headers based on visibility
        if (this.listEl)
        {
            const headers = this.listEl.querySelectorAll(
                ".timezonepicker-group-header"
            );
            headers.forEach((header) =>
            {
                (header as HTMLElement).style.display = anyVisible ? "" : "none";
            });
        }

        this.highlightedIndex = -1;
    }

    // ========================================================================
    // PRIVATE -- SELECTION
    // ========================================================================

    /**
     * Selects a timezone, updates the display, and fires callbacks.
     */
    private selectTimezone(tz: string): void
    {
        this.timezone = tz;
        this.updateInput();
        this.updateHint();
        this.hideDropdown();
        this.options.onSelect?.(tz);
        this.options.onChange?.(tz);
        logDebug("Timezone selected:", tz);
    }

    // ========================================================================
    // PRIVATE -- DROPDOWN OPEN / CLOSE
    // ========================================================================

    /**
     * Toggles the dropdown open or closed.
     */
    private toggleDropdown(): void
    {
        if (this.isOpen)
        {
            this.hideDropdown();
        }
        else
        {
            this.showDropdown();
        }
    }

    /**
     * Opens the dropdown, resets the search, positions it, and starts
     * the time preview timer.
     */
    private showDropdown(): void
    {
        if (!this.dropdownEl || this.isOpen)
        {
            return;
        }

        // Close other open timezonepicker dropdowns
        document.querySelectorAll(
            ".timezonepicker-dropdown[style*='display: block']"
        ).forEach((el) =>
        {
            (el as HTMLElement).style.display = "none";
        });

        this.isOpen = true;
        this.highlightedIndex = -1;

        // Reset search and re-render list to reflect current selection
        if (this.searchEl)
        {
            this.searchEl.value = "";
        }
        this.renderTimezoneList();
        this.dropdownEl.style.display = "block";
        setAttr(this.inputEl!, "aria-expanded", "true");

        this.positionDropdown();
        this.startPreviewTimer();

        // Scroll selected option into view
        this.scrollSelectedIntoView();

        requestAnimationFrame(() =>
        {
            this.searchEl?.focus();
        });

        this.options.onOpen?.();
        logDebug("Dropdown opened");
    }

    /**
     * Closes the dropdown and stops the time preview timer.
     */
    private hideDropdown(): void
    {
        if (!this.isOpen || !this.dropdownEl)
        {
            return;
        }
        this.isOpen = false;
        this.dropdownEl.style.display = "none";
        setAttr(this.inputEl!, "aria-expanded", "false");
        this.stopPreviewTimer();
        this.options.onClose?.();
        logDebug("Dropdown closed");
    }

    /**
     * Positions the dropdown using fixed positioning so it escapes
     * overflow:hidden containers (modals, scrollable panels).
     */
    private positionDropdown(): void
    {
        if (!this.dropdownEl || !this.wrapperEl)
        {
            return;
        }

        // Set fixed position BEFORE measuring so the dropdown
        // doesn't inflate the wrapper's height on first open
        this.dropdownEl.style.position = "fixed";

        const rect = this.wrapperEl.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const dropHeight = this.dropdownEl.offsetHeight || 300;
        const openAbove = spaceBelow < dropHeight && rect.top > spaceBelow;

        this.dropdownEl.style.left = `${rect.left}px`;

        if (openAbove)
        {
            this.dropdownEl.style.top = "";
            this.dropdownEl.style.bottom =
                `${window.innerHeight - rect.top + 2}px`;
        }
        else
        {
            this.dropdownEl.style.bottom = "";
            this.dropdownEl.style.top = `${rect.bottom + 2}px`;
        }

        this.clampToViewport();
    }

    private clampToViewport(): void
    {
        if (!this.dropdownEl) { return; }
        requestAnimationFrame(() =>
        {
            if (!this.dropdownEl) { return; }
            const pr = this.dropdownEl.getBoundingClientRect();
            if (pr.right > window.innerWidth)
            {
                this.dropdownEl.style.left =
                    `${window.innerWidth - pr.width - 4}px`;
            }
            if (pr.left < 0) { this.dropdownEl.style.left = "4px"; }
        });
    }

    /**
     * Scrolls the currently selected timezone option into view.
     */
    private scrollSelectedIntoView(): void
    {
        const selectedEl = this.optionEls.find(
            (el) => el.classList.contains("timezonepicker-option-selected")
        );
        if (selectedEl)
        {
            selectedEl.scrollIntoView({ block: "nearest" });
        }
    }

    // ========================================================================
    // PRIVATE -- TIME PREVIEW
    // ========================================================================

    /**
     * Starts the live time preview interval timer.
     */
    private startPreviewTimer(): void
    {
        if (!this.options.showTimePreview || !this.timePreviewEl)
        {
            return;
        }
        this.updateTimePreview();
        this.previewTimer = setInterval(() =>
        {
            this.updateTimePreview();
        }, 1000);
    }

    /**
     * Stops the live time preview interval timer.
     */
    private stopPreviewTimer(): void
    {
        if (this.previewTimer)
        {
            clearInterval(this.previewTimer);
            this.previewTimer = null;
        }
    }

    /**
     * Updates the time preview element with the current time in the
     * selected timezone.
     */
    private updateTimePreview(): void
    {
        if (!this.timePreviewEl)
        {
            return;
        }
        const timeStr = formatCurrentTime(this.timezone);
        this.timePreviewEl.textContent = `Current time: ${timeStr}`;
    }

    // ========================================================================
    // PRIVATE -- INPUT DISPLAY
    // ========================================================================

    /**
     * Updates the input field to show the selected timezone and offset.
     */
    private updateInput(): void
    {
        if (!this.inputEl)
        {
            return;
        }
        const offset = this.timezoneOffsets.get(this.timezone)
            ?? getTimezoneOffset(this.timezone);
        if (this.inputEl instanceof HTMLButtonElement)
        {
            this.updateCompactButton(this.inputEl, offset);
            return;
        }
        this.inputEl.value = offset
            ? `${this.timezone} (${offset})`
            : this.timezone;
    }

    /**
     * Writes the compact button: a globe, the zone's city by its current name, such as Kolkata for
     * Asia/Calcutta (#213), and the offset. Its accessible name says the whole zone.
     */
    private updateCompactButton(button: HTMLButtonElement, offset: string): void
    {
        const name = CURRENT_ZONE_NAMES[this.timezone] ?? this.timezone;
        const city = name.slice(name.lastIndexOf("/") + 1).replace(/_/g, " ");
        while (button.firstChild) { button.removeChild(button.firstChild); }

        const icon = createElement("i", ["bi", "bi-globe2"]);
        setAttr(icon, "aria-hidden", "true");
        button.appendChild(icon);
        button.appendChild(createElement("span", ["timezonepicker-compact-city"], city));
        if (offset) { button.appendChild(createElement("span", ["timezonepicker-compact-offset"], offset)); }

        const label = `Time zone: ${name}${offset ? ", " + offset : ""}`;
        setAttr(button, "aria-label", label);
        setAttr(button, "title", label);
    }

    /**
     * Updates the format hint text to show the current IANA identifier.
     */
    private updateHint(): void
    {
        if (!this.hintEl)
        {
            return;
        }
        const span = this.hintEl.querySelector(".timezonepicker-hint-text");
        if (span)
        {
            span.textContent = this.timezone;
        }
    }

    // ========================================================================
    // PRIVATE -- HELP TOOLTIP
    // ========================================================================

    private toggleHelpTooltip(): void
    {
        if (!this.helpTooltipEl)
        {
            return;
        }
        const visible = this.helpTooltipEl.classList.contains(
            "timezonepicker-help-tooltip-visible"
        );
        if (visible)
        {
            this.hideHelpTooltip();
        }
        else
        {
            this.showHelpTooltip();
        }
    }

    private showHelpTooltip(): void
    {
        this.helpTooltipEl?.classList.add(
            "timezonepicker-help-tooltip-visible"
        );
    }

    private hideHelpTooltip(): void
    {
        this.helpTooltipEl?.classList.remove(
            "timezonepicker-help-tooltip-visible"
        );
    }

    // ========================================================================
    // PRIVATE -- KEYBOARD NAVIGATION
    // ========================================================================

    /**
     * Moves the keyboard highlight up or down through visible options.
     */
    private moveHighlight(direction: number): void
    {
        const visibleOptions = this.getVisibleOptions();
        if (visibleOptions.length === 0)
        {
            return;
        }

        // Clear previous highlight
        if (this.highlightedIndex >= 0 && this.highlightedIndex < this.optionEls.length)
        {
            this.optionEls[this.highlightedIndex]?.classList.remove(
                "timezonepicker-option-highlighted"
            );
        }

        // Find next visible index
        let currentVisibleIdx = -1;
        if (this.highlightedIndex >= 0)
        {
            currentVisibleIdx = visibleOptions.indexOf(
                this.optionEls[this.highlightedIndex]
            );
        }
        let newVisibleIdx = currentVisibleIdx + direction;
        if (newVisibleIdx < 0)
        {
            newVisibleIdx = visibleOptions.length - 1;
        }
        if (newVisibleIdx >= visibleOptions.length)
        {
            newVisibleIdx = 0;
        }

        const newEl = visibleOptions[newVisibleIdx];
        newEl.classList.add("timezonepicker-option-highlighted");
        newEl.scrollIntoView({ block: "nearest" });
        this.highlightedIndex = this.optionEls.indexOf(newEl);
    }

    /**
     * Returns only the currently visible (non-hidden) option elements.
     */
    private getVisibleOptions(): HTMLElement[]
    {
        return this.optionEls.filter(
            (el) => el.style.display !== "none"
        );
    }

    /**
     * Selects the currently highlighted timezone option.
     */
    private selectHighlighted(): void
    {
        if (this.highlightedIndex < 0 || this.highlightedIndex >= this.optionEls.length)
        {
            return;
        }
        const el = this.optionEls[this.highlightedIndex];
        const tz = el.getAttribute("data-tz");
        if (tz)
        {
            this.selectTimezone(tz);
        }
    }

    // ========================================================================
    // PRIVATE -- KEY BINDING HELPERS
    // ========================================================================

    private resolveKeyCombo(action: string): string
    {
        return this.options.keyBindings?.[action]
            ?? DEFAULT_KEY_BINDINGS[action] ?? "";
    }

    private matchesKeyCombo(
        e: KeyboardEvent, action: string
    ): boolean
    {
        const combo = this.resolveKeyCombo(action);
        if (!combo) { return false; }
        const parts = combo.split("+");
        const key = parts[parts.length - 1];
        const needCtrl = parts.includes("Ctrl");
        const needShift = parts.includes("Shift");
        const needAlt = parts.includes("Alt");
        return e.key === key
            && e.ctrlKey === needCtrl
            && e.shiftKey === needShift
            && e.altKey === needAlt;
    }

    // ========================================================================
    // PRIVATE -- EVENT HANDLERS
    // ========================================================================

    /**
     * Closes the dropdown when clicking outside the component.
     */
    private onDocumentClick(e: MouseEvent): void
    {
        if (!this.wrapperEl)
        {
            return;
        }
        if (!this.wrapperEl.contains(e.target as Node))
        {
            if (this.isOpen)
            {
                this.hideDropdown();
            }
        }
    }

    /**
     * Handles keyboard events on the main input field.
     */
    private onInputKeydown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (this.options.disabled)
        {
            return;
        }

        if (this.matchesKeyCombo(e, "inputOpen"))
        {
            e.preventDefault();
            if (!this.isOpen)
            {
                this.showDropdown();
            }
            else
            {
                this.moveHighlight(1);
            }
        }
        else if (this.matchesKeyCombo(e, "inputUp"))
        {
            e.preventDefault();
            this.moveHighlight(-1);
        }
        else if (this.matchesKeyCombo(e, "inputEnter"))
        {
            e.preventDefault();
            if (this.isOpen && this.highlightedIndex >= 0)
            {
                this.selectHighlighted();
            }
            else if (!this.isOpen && this.options.compact)
            {
                // A button opens on Enter. The default is prevented above, so it would not click.
                this.showDropdown();
            }
        }
        else if (this.matchesKeyCombo(e, "inputEscape"))
        {
            e.preventDefault();
            this.hideDropdown();
        }
    }

    /**
     * Handles keyboard events in the dropdown search field.
     */
    private onSearchKeydown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (this.matchesKeyCombo(e, "searchDown"))
        {
            e.preventDefault();
            this.moveHighlight(1);
        }
        else if (this.matchesKeyCombo(e, "searchUp"))
        {
            e.preventDefault();
            this.moveHighlight(-1);
        }
        else if (this.matchesKeyCombo(e, "searchEnter"))
        {
            e.preventDefault();
            this.selectHighlighted();
        }
        else if (this.matchesKeyCombo(e, "searchEscape"))
        {
            e.preventDefault();
            this.hideDropdown();
            this.inputEl?.focus();
        }
    }
}

// ============================================================================
// CONVENIENCE FUNCTION
// ============================================================================

/**
 * Creates a TimezonePicker in a single call.
 */
export function createTimezonePicker(
    containerId: string,
    options?: TimezonePickerOptions
): TimezonePickerHandle
{
    return new TimezonePicker(containerId, options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

if (typeof window !== "undefined")
{
    window["createTimezonePicker"] = createTimezonePicker;
    window["searchTimezones"] = searchTimezones;
}
