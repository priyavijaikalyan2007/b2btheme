/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * COMPONENT: SearchBox
 * PURPOSE: Debounced search input with search icon, clear button, and optional
 *    suggestions dropdown. Suitable for app shells, sidebars, and toolbars.
 * RELATES: [[EnterpriseTheme]], [[CustomComponents]], [[Toolbar]], [[Sidebar]]
 * FLOW: [Consumer App] -> [createSearchBox()] -> [DOM search widget]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// TYPES AND INTERFACES
// ============================================================================

/**
 * Configuration options for the SearchBox component.
 * All visual and behavioural aspects are controlled through these options.
 */
export interface SearchBoxOptions
{
    /** Placeholder text. Default: "Search...". */
    placeholder?: string;

    /** Debounce delay in ms. Default: 300. */
    debounceMs?: number;

    /** Called after debounce with current query string. */
    onSearch?: (query: string) => void;

    /** Called when Enter is pressed. */
    onSubmit?: (query: string) => void;

    /** Static list or async function returning suggestions. */
    suggestions?: string[] | ((query: string) => Promise<string[]>);

    /** Min chars before showing suggestions. Default: 2. */
    minChars?: number;

    /** Size variant. Default: "md". */
    size?: "mini" | "sm" | "md" | "lg";

    /** Disabled state. Default: false. */
    disabled?: boolean;

    /** Additional CSS class. */
    cssClass?: string;

    /** Override default key combos. */
    keyBindings?: Partial<Record<string, string>>;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const LOG_PREFIX = "[SearchBox]";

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

/** Default debounce delay in milliseconds */
const DEFAULT_DEBOUNCE = 300;

/** Minimum characters before showing suggestions */
const DEFAULT_MIN_CHARS = 2;


/** Delay in ms before closing suggestions on blur */
const BLUR_CLOSE_DELAY = 150;

/** The space between the field and the suggestions, in pixels. */
const SUGGESTIONS_GAP = 2;

/** The least space between the suggestions and the edge of the window, in pixels. */
const WINDOW_MARGIN = 4;

/** SearchBox instance counter for unique ID generation */
let instanceCounter = 0;

/** Default key bindings for search keyboard actions. */
const DEFAULT_KEY_BINDINGS: Record<string, string> = {
    clear: "Escape",
    submit: "Enter",
    nextSuggestion: "ArrowDown",
    prevSuggestion: "ArrowUp",
};

// ============================================================================
// PRIVATE HELPERS -- DOM
// ============================================================================

/**
 * Creates an HTML element with optional CSS classes and text content.
 *
 * @param tag - The HTML tag name
 * @param classes - CSS class names to add
 * @param text - Optional text content
 * @returns The created element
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
 *
 * @param el - Target element
 * @param name - Attribute name
 * @param value - Attribute value
 */
function setAttr(el: HTMLElement, name: string, value: string): void
{
    el.setAttribute(name, value);
}

// ============================================================================
// PRIVATE HELPERS -- DEBOUNCE
// ============================================================================

/**
 * Returns a debounced wrapper around the supplied function. The wrapped
 * function delays invocation until the specified interval has elapsed
 * since the last call.
 *
 * @param fn - The function to debounce
 * @param ms - Debounce interval in milliseconds
 * @returns Debounced function
 */
function debounce(fn: (q: string) => void, ms: number): (q: string) => void
{
    let timer = 0;

    return (q: string): void =>
    {
        clearTimeout(timer);
        timer = window.setTimeout(() => fn(q), ms);
    };
}

// ============================================================================
// PUBLIC API -- SearchBox
// ============================================================================

// @entrypoint
/**
 * SearchBox renders a debounced search input with an optional suggestions
 * dropdown. It provides search icon, clear button, loading spinner, and
 * full keyboard navigation for suggestions. Suitable for embedding in
 * app shells, sidebars, and toolbars.
 *
 * @example
 * const sb = new SearchBox({
 *     placeholder: "Search items...",
 *     onSearch: (q) => console.log("Searching:", q),
 *     suggestions: ["Apple", "Banana", "Cherry"]
 * });
 * sb.show("search-container");
 */
/**
 * The SearchBox surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here. Adding
 * one to the class does NOT add it here, which is the point — a new
 * method is API when somebody writes it into this interface.
 */
export interface SearchBoxHandle
{
    show(containerId: string): void;
    hide(): void;
    destroy(): void;
    getElement(): HTMLElement | null;
    getValue(): string;
    setValue(value: string): void;
    focus(): void;
    clearValue(): void;
    setDisabled(disabled: boolean): void;

    /** The surface contract (additive): SearchBox has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "search" (debounced query) or "submit" (Enter); returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** The query, as { value }. */
    getState(): Record<string, unknown>;
    /** Sets state.value when present. */
    setState(state: Record<string, unknown>): void;
}

/** The channels SearchBox emits (readiness step 2 B3). */
const SEARCHBOX_CHANNELS = ["search", "submit"] as const;

export class SearchBox implements SearchBoxHandle
{
    private readonly channelHandlers = new Map<string, Set<(payload: unknown) => void>>();
    private readonly instanceId: string;
    private readonly options: Required<Pick<SearchBoxOptions,
        "placeholder" | "debounceMs" | "minChars" | "size" | "disabled"
    >> & SearchBoxOptions;

    // Debounced search callback
    private readonly debouncedSearch: (q: string) => void;

    // DOM references
    private rootEl: HTMLElement | null = null;
    private inputEl: HTMLInputElement | null = null;
    private clearBtn: HTMLElement | null = null;
    private spinnerEl: HTMLElement | null = null;
    private suggestionsEl: HTMLElement | null = null;
    private liveRegionEl: HTMLElement | null = null;

    // State
    private highlightedIndex = -1;
    private currentSuggestions: string[] = [];
    private suggestionsVisible = false;
    /**
     * The number of the latest suggestions request. An answer whose number
     * is older is dropped, so a slow answer for "ab" cannot replace the
     * answer for "abc" (#225, UI_EXPERIENCE.md section 2.8). Closing the
     * list also moves it on, so an answer that arrives after the person
     * cleared the field or pressed Escape does not reopen the list.
     */
    private suggestionRequest = 0;
    // `isLoading` LEFT ON 2026-10-21 (UNUSED-1): it mirrored the
    // spinner's `display` and nothing read it. The element IS the
    // state.

    // Bound event handlers for cleanup
    private boundOnInput: ((e: Event) => void) | null = null;
    private boundOnKeydown: ((e: KeyboardEvent) => void) | null = null;
    private boundOnBlur: ((e: FocusEvent) => void) | null = null;
    private boundOnDocumentClick: ((e: MouseEvent) => void) | null = null;
    // The list follows the field while it is open (#414).
    private boundPlaceSuggestions = this.placeSuggestions.bind(this);

    constructor(options: SearchBoxOptions)
    {
        instanceCounter += 1;
        this.instanceId = `searchbox-${instanceCounter}`;

        this.options = {
            placeholder: "Search...",
            debounceMs: DEFAULT_DEBOUNCE,
            minChars: DEFAULT_MIN_CHARS,
            size: "md",
            disabled: false,
            ...options,
        };

        this.debouncedSearch = debounce(
            (q: string) => this.executeSearch(q),
            this.options.debounceMs
        );

        this.buildDOM();

        if (this.options.disabled)
        {
            this.applyDisabledState(true);
        }

        logInfo("Initialised:", this.instanceId);
        logDebug("Options:", this.options);
    }

    // ========================================================================
    // PUBLIC -- LIFECYCLE
    // ========================================================================

    /**
     * Appends the search box to the specified container and attaches
     * event listeners.
     *
     * @param containerId - The DOM element ID of the container
     */
    public show(containerId: string): void
    {
        if (!this.rootEl)
        {
            logError("DOM not built; cannot show.");
            return;
        }

        const container = document.getElementById(containerId);

        if (!container)
        {
            // ERR-1. This logged and carried on, so the caller got a
            // handle to a component that was never mounted.
            throw new Error(
                `${LOG_PREFIX} Container "${containerId}" was not found. `
                + "Insert the element before showing it.");
        }

        container.appendChild(this.rootEl);
        this.attachListeners();

        logDebug("Shown in:", containerId);
    }

    /**
     * Removes the search box from the DOM without destroying state.
     */
    public hide(): void
    {
        this.detachListeners();
        this.hideSuggestions();
        this.rootEl?.remove();

        logDebug("Hidden:", this.instanceId);
    }

    /**
     * Full cleanup: removes from DOM, detaches listeners, releases
     * all internal references.
     */
    public destroy(): void
    {
        this.hide();
        this.channelHandlers.clear();

        this.rootEl = null;
        this.inputEl = null;
        this.clearBtn = null;
        this.spinnerEl = null;
        this.suggestionsEl = null;
        this.liveRegionEl = null;
        this.boundOnInput = null;
        this.boundOnKeydown = null;
        this.boundOnBlur = null;
        this.boundOnDocumentClick = null;

        logDebug("Destroyed:", this.instanceId);
    }

    // ========================================================================
    // PUBLIC -- ACCESSORS
    // ========================================================================

    /**
     * Returns the root DOM element.
     *
     * @returns The root element or null if destroyed
     */
    public getElement(): HTMLElement | null
    {
        return this.rootEl;
    }

    /**
     * Returns the current input value.
     *
     * @returns The search query string
     */
    public getValue(): string
    {
        return this.inputEl?.value ?? "";
    }

    /**
     * Sets the input value and triggers a search.
     *
     * @param value - The value to set
     */
    public setValue(value: string): void
    {
        if (!this.inputEl)
        {
            return;
        }

        this.inputEl.value = value;
        this.updateClearButton();
        this.debouncedSearch(value);
    }

    /**
     * Focuses the search input.
     */
    public focus(): void
    {
        this.inputEl?.focus();
    }

    /**
     * Clears the input value, hides the clear button, and fires
     * onSearch with an empty string.
     */
    public clearValue(): void
    {
        if (!this.inputEl)
        {
            return;
        }

        this.inputEl.value = "";
        this.updateClearButton();
        this.hideSuggestions();
        this.executeSearch("");
    }

    /**
     * Toggles the disabled state of the search box.
     *
     * @param disabled - Whether the search box should be disabled
     */
    public setDisabled(disabled: boolean): void
    {
        this.options.disabled = disabled;
        this.applyDisabledState(disabled);
    }

    // ========================================================================
    // SURFACE CONTRACT (additive, readiness step 2 B3)
    // ========================================================================

    /** SearchBox has no data slots; the query is setValue(). */
    public setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): SearchBox has no data slots. Use setValue().`);
    }

    /** Subscribes to "search" or "submit"; returns the unsubscribe. */
    public on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (!(SEARCHBOX_CHANNELS as readonly string[]).includes(channel))
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the channels are "search" and "submit".`);
        }

        const set = this.channelHandlers.get(channel) ?? new Set();
        set.add(handler);
        this.channelHandlers.set(channel, set);

        return () => { set.delete(handler); };
    }

    /** The query. */
    public getState(): Record<string, unknown>
    {
        return { value: this.getValue() };
    }

    /** Restores a query captured by getState(). */
    public setState(state: Record<string, unknown>): void
    {
        if ("value" in state) { this.setValue(state.value as string); }
    }

    /** The option callback first, exactly as before, then the channel's subscribers. */
    private emit(channel: string, legacy: ((query: string) => void) | undefined, query: string): void
    {
        legacy?.(query);

        for (const handler of this.channelHandlers.get(channel) ?? [])
        {
            try { handler(query); }
            catch (err) { logError(`${channel} handler error:`, err); }
        }
    }

    // ========================================================================
    // PRIVATE -- KEY BINDING HELPERS
    // ========================================================================

    /**
     * Resolves the key combo string for the given action name.
     *
     * @param action - The action name to resolve
     * @returns The combo string
     */
    private resolveKeyCombo(action: string): string
    {
        return this.options.keyBindings?.[action]
            ?? DEFAULT_KEY_BINDINGS[action] ?? "";
    }

    /**
     * Tests whether a keyboard event matches the combo for an action.
     *
     * @param e - The keyboard event
     * @param action - The action name to test
     * @returns True if the event matches
     */
    private matchesKeyCombo(
        e: KeyboardEvent, action: string
    ): boolean
    {
        const combo = this.resolveKeyCombo(action);

        if (!combo)
        {
            return false;
        }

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
    // PRIVATE -- DOM CONSTRUCTION
    // ========================================================================

    /**
     * Builds the complete search box DOM tree.
     */
    private buildDOM(): void
    {
        this.rootEl = this.buildRoot();

        const inputWrap = this.buildInputWrap();
        this.rootEl.appendChild(inputWrap);

        this.suggestionsEl = this.buildSuggestionsPanel();
        this.rootEl.appendChild(this.suggestionsEl);

        this.liveRegionEl = this.buildLiveRegion();
        this.rootEl.appendChild(this.liveRegionEl);
    }

    /**
     * Builds the root container element with ARIA attributes and
     * size/custom CSS classes.
     *
     * @returns The root div element
     */
    private buildRoot(): HTMLElement
    {
        const sizeClass = `searchbox-${this.options.size}`;
        const classes = ["searchbox", sizeClass];

        if (this.options.cssClass)
        {
            classes.push(...this.options.cssClass.split(" "));
        }

        const root = createElement("div", classes);
        setAttr(root, "role", "search");

        return root;
    }

    /**
     * Builds the flex row container holding the icon, input,
     * spinner, and clear button.
     *
     * @returns The input wrapper element
     */
    private buildInputWrap(): HTMLElement
    {
        const wrap = createElement("div", ["searchbox-input-wrap"]);

        const icon = this.buildSearchIcon();
        wrap.appendChild(icon);

        this.inputEl = this.buildInput();
        wrap.appendChild(this.inputEl);

        this.spinnerEl = this.buildSpinner();
        wrap.appendChild(this.spinnerEl);

        this.clearBtn = this.buildClearButton();
        wrap.appendChild(this.clearBtn);

        return wrap;
    }

    /**
     * Builds the search icon element.
     *
     * @returns The icon element
     */
    private buildSearchIcon(): HTMLElement
    {
        const icon = createElement(
            "i", ["bi", "bi-search", "searchbox-icon"]
        );
        setAttr(icon, "aria-hidden", "true");

        return icon;
    }

    /**
     * Builds the text input element with ARIA attributes.
     *
     * @returns The input element
     */
    private buildInput(): HTMLInputElement
    {
        const input = document.createElement("input");
        input.classList.add("searchbox-input");

        setAttr(input, "type", "text");
        setAttr(input, "role", "searchbox");
        setAttr(input, "aria-label", "Search");
        setAttr(input, "aria-autocomplete", "list");
        setAttr(input, "aria-expanded", "false");
        setAttr(input, "aria-controls", `${this.instanceId}-listbox`);
        setAttr(input, "placeholder", this.options.placeholder);
        setAttr(input, "autocomplete", "off");

        return input;
    }

    /**
     * Builds the loading spinner element, hidden by default.
     *
     * @returns The spinner element
     */
    private buildSpinner(): HTMLElement
    {
        const spinner = createElement("span", ["searchbox-spinner"]);
        spinner.style.display = "none";

        return spinner;
    }

    /**
     * Builds the clear button element with an x-lg icon, hidden by
     * default.
     *
     * @returns The clear button element
     */
    private buildClearButton(): HTMLElement
    {
        const btn = createElement("button", ["searchbox-clear"]);
        setAttr(btn, "type", "button");
        setAttr(btn, "aria-label", "Clear search");
        btn.style.display = "none";

        const icon = createElement("i", ["bi", "bi-x-lg"]);
        setAttr(icon, "aria-hidden", "true");
        btn.appendChild(icon);

        return btn;
    }

    /**
     * Builds the suggestions dropdown panel, hidden by default.
     *
     * @returns The suggestions panel element
     */
    private buildSuggestionsPanel(): HTMLElement
    {
        const panel = createElement("div", ["searchbox-suggestions"]);
        // Canvas anchors name this region rather than counting it (ADR-162).
        panel.setAttribute("data-dui-region", "searchbox:suggestions");
        setAttr(panel, "role", "listbox");
        setAttr(panel, "id", `${this.instanceId}-listbox`);
        panel.style.display = "none";

        return panel;
    }

    /**
     * Builds the ARIA live region for screen reader announcements.
     *
     * @returns The live region element
     */
    private buildLiveRegion(): HTMLElement
    {
        const region = createElement("div", ["searchbox-live"]);
        setAttr(region, "role", "status");
        setAttr(region, "aria-live", "polite");
        setAttr(region, "aria-atomic", "true");

        // Visually hidden but accessible to screen readers
        region.style.position = "absolute";
        region.style.width = "1px";
        region.style.height = "1px";
        region.style.overflow = "hidden";
        region.style.clip = "rect(0, 0, 0, 0)";

        return region;
    }

    // ========================================================================
    // PRIVATE -- EVENT LISTENERS
    // ========================================================================

    /**
     * Attaches all event listeners for input, keyboard, blur, clear
     * button, and outside click handling.
     */
    private attachListeners(): void
    {
        if (!this.inputEl || !this.clearBtn)
        {
            return;
        }

        this.boundOnInput = () => this.onInput();
        this.boundOnKeydown = (e: KeyboardEvent) => this.onKeydown(e);
        this.boundOnBlur = () => this.onBlur();
        this.boundOnDocumentClick = (e: MouseEvent) =>
        {
            this.onDocumentClick(e);
        };

        this.inputEl.addEventListener("input", this.boundOnInput);
        this.inputEl.addEventListener("keydown", this.boundOnKeydown);
        this.inputEl.addEventListener("blur", this.boundOnBlur);

        // <- Handles: clear button click
        this.clearBtn.addEventListener("click", () => this.onClearClick());

        document.addEventListener("click", this.boundOnDocumentClick);
    }

    /**
     * Detaches all event listeners registered by attachListeners.
     */
    private detachListeners(): void
    {
        if (this.inputEl && this.boundOnInput)
        {
            this.inputEl.removeEventListener("input", this.boundOnInput);
        }

        if (this.inputEl && this.boundOnKeydown)
        {
            this.inputEl.removeEventListener(
                "keydown", this.boundOnKeydown
            );
        }

        if (this.inputEl && this.boundOnBlur)
        {
            this.inputEl.removeEventListener("blur", this.boundOnBlur);
        }

        if (this.boundOnDocumentClick)
        {
            document.removeEventListener(
                "click", this.boundOnDocumentClick
            );
        }
    }

    // ========================================================================
    // PRIVATE -- EVENT HANDLERS
    // ========================================================================

    /**
     * Handles input events: updates the clear button visibility,
     * triggers the debounced search, and fetches suggestions.
     */
    private onInput(): void
    {
        logTrace("input handler");
        const query = this.inputEl?.value ?? "";

        this.updateClearButton();
        this.debouncedSearch(query);

        if (query.length >= this.options.minChars && this.options.suggestions)
        {
            this.fetchSuggestions(query);
        }
        else
        {
            this.hideSuggestions();
        }
    }

    /**
     * Handles keydown events for Escape, Enter, ArrowDown, and
     * ArrowUp key bindings.
     *
     * @param e - The keyboard event
     */
    private onKeydown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (this.matchesKeyCombo(e, "clear"))
        {
            e.preventDefault();
            this.handleEscapeKey();
            return;
        }

        if (this.matchesKeyCombo(e, "submit"))
        {
            e.preventDefault();
            this.handleEnterKey();
            return;
        }

        if (this.matchesKeyCombo(e, "nextSuggestion"))
        {
            e.preventDefault();
            this.handleArrowDown();
            return;
        }

        if (this.matchesKeyCombo(e, "prevSuggestion"))
        {
            e.preventDefault();
            this.handleArrowUp();
        }
    }

    /**
     * Handles Escape: if suggestions are open, close them; otherwise
     * clear the input.
     */
    private handleEscapeKey(): void
    {
        if (this.suggestionsVisible)
        {
            this.hideSuggestions();
        }
        else
        {
            this.clearValue();
            this.inputEl?.focus();
        }
    }

    /**
     * Handles Enter: if a suggestion is highlighted, select it;
     * otherwise fire onSubmit.
     */
    private handleEnterKey(): void
    {
        if (this.suggestionsVisible && this.highlightedIndex >= 0)
        {
            this.selectSuggestion(this.highlightedIndex);
        }
        else
        {
            this.emit("submit", this.options.onSubmit, this.getValue());
        }
    }

    /**
     * Handles ArrowDown: opens suggestions if closed and input has
     * enough characters, or moves highlight down if open.
     */
    private handleArrowDown(): void
    {
        const query = this.getValue();

        if (!this.suggestionsVisible)
        {
            if (query.length >= this.options.minChars
                && this.options.suggestions)
            {
                this.fetchSuggestions(query);
            }
            return;
        }

        if (this.highlightedIndex < this.currentSuggestions.length - 1)
        {
            this.highlightSuggestion(this.highlightedIndex + 1);
        }
    }

    /**
     * Handles ArrowUp: moves highlight up in the suggestions list.
     */
    private handleArrowUp(): void
    {
        if (!this.suggestionsVisible)
        {
            return;
        }

        if (this.highlightedIndex > 0)
        {
            this.highlightSuggestion(this.highlightedIndex - 1);
        }
    }

    /**
     * Handles the clear button click: clears input and refocuses.
     */
    private onClearClick(): void
    {
        this.clearValue();
        this.inputEl?.focus();
    }

    /**
     * Handles blur events: closes suggestions after a short delay to
     * allow click events on suggestion items to fire first.
     */
    private onBlur(): void
    {
        window.setTimeout(() => this.hideSuggestions(), BLUR_CLOSE_DELAY);
    }

    /**
     * Handles clicks outside the search box: closes suggestions.
     *
     * @param e - The mouse event
     */
    private onDocumentClick(e: MouseEvent): void
    {
        if (!this.rootEl)
        {
            return;
        }

        const target = e.target as Node;

        if (!this.rootEl.contains(target))
        {
            this.hideSuggestions();
        }
    }

    // ========================================================================
    // PRIVATE -- SUGGESTIONS
    // ========================================================================

    /**
     * Fetches suggestions based on the query. Handles both static
     * arrays and async functions.
     *
     * @param query - The search query string
     */
    private fetchSuggestions(query: string): void
    {
        const source = this.options.suggestions;

        if (!source)
        {
            return;
        }

        if (Array.isArray(source))
        {
            const filtered = this.filterStaticSuggestions(source, query);
            this.renderSuggestions(filtered);
            this.showSuggestions();
            return;
        }

        // Async function source
        this.fetchAsyncSuggestions(source, query);
    }

    /**
     * Filters a static array of suggestions by case-insensitive
     * substring match.
     *
     * @param items - The full list of suggestions
     * @param query - The filter query
     * @returns Filtered suggestions
     */
    private filterStaticSuggestions(
        items: string[], query: string
    ): string[]
    {
        const lowerQuery = query.toLowerCase();

        return items.filter(
            (item) => item.toLowerCase().includes(lowerQuery)
        );
    }

    /**
     * Calls the async suggestions function, shows the spinner during
     * loading, and renders results when complete.
     *
     * @param fn - The async suggestions provider
     * @param query - The search query
     */
    private async fetchAsyncSuggestions(
        fn: (query: string) => Promise<string[]>,
        query: string
    ): Promise<void>
    {
        this.suggestionRequest += 1;
        const request = this.suggestionRequest;
        this.showSpinner();

        try
        {
            const results = await fn(query);
            if (request !== this.suggestionRequest)
            {
                logDebug("Dropped the suggestions for an older query:", { query });
                return;
            }
            this.renderSuggestions(results);
            this.showSuggestions();
        }
        catch (error)
        {
            if (request !== this.suggestionRequest)
            {
                logDebug("Dropped a failure for an older query:", { query });
                return;
            }
            logError("Failed to fetch suggestions:", error);
            this.hideSuggestions();
        }
        finally
        {
            // A newer request owns the spinner. Closing the list hid it already.
            if (request === this.suggestionRequest) { this.hideSpinner(); }
        }
    }

    /**
     * Builds suggestion item elements in the dropdown panel.
     *
     * @param items - The suggestion strings to render
     */
    private renderSuggestions(items: string[]): void
    {
        if (!this.suggestionsEl)
        {
            return;
        }

        // Clear existing suggestions
        this.suggestionsEl.textContent = "";
        this.currentSuggestions = items;
        this.highlightedIndex = -1;

        for (let i = 0; i < items.length; i++)
        {
            const item = this.buildSuggestionItem(items[i], i);
            this.suggestionsEl.appendChild(item);
        }

        this.announceResults(items.length);
    }

    /**
     * Builds a single suggestion item element with ARIA attributes.
     *
     * @param text - The suggestion text
     * @param index - The suggestion index
     * @returns The suggestion element
     */
    private buildSuggestionItem(
        text: string, index: number
    ): HTMLElement
    {
        const item = createElement(
            "div", ["searchbox-suggestion"], text
        );
        setAttr(item, "role", "option");
        setAttr(item, "id", `${this.instanceId}-opt-${index}`);
        setAttr(item, "aria-selected", "false");

        // Canceling the press keeps focus in the input, and the click on the up event acts, so a press that slides
        // off, or a finger that scrolls, chooses nothing (TOUCH_EXPERIENCE.md section 9, item 2, and section 6.6).
        item.addEventListener("pointerdown", (e) => e.preventDefault());
        item.addEventListener("click", () => this.onSuggestionClick(index));

        return item;
    }

    /**
     * Displays the suggestions dropdown.
     */
    private showSuggestions(): void
    {
        if (!this.suggestionsEl || this.currentSuggestions.length === 0)
        {
            this.hideSuggestions();
            return;
        }

        this.suggestionsEl.style.display = "";
        this.suggestionsVisible = true;
        this.placeSuggestions();
        window.addEventListener("scroll", this.boundPlaceSuggestions, { capture: true, passive: true });
        window.addEventListener("resize", this.boundPlaceSuggestions);

        if (this.inputEl)
        {
            setAttr(this.inputEl, "aria-expanded", "true");
        }
    }

    /**
     * Puts the open list under the field with a fixed position, so a parent
     * that clips, such as the Ribbon's status area, cannot hide it (#414).
     *
     * A fixed element's offsets count from the window, unless a parent with a transform holds it, such as a
     * DiagramEngine canvas that holds the field as an embed. There they count from that parent, at its scale. So
     * the list is first measured at offset zero, which gives where its offsets count from and at what scale, and
     * each offset is turned from window pixels into the list's own.
     */
    private placeSuggestions(): void
    {
        if (!this.suggestionsVisible || !this.suggestionsEl || !this.rootEl) { return; }

        const list = this.suggestionsEl;
        list.style.width = `${this.rootEl.offsetWidth}px`;
        list.style.top = "0px";
        list.style.left = "0px";
        const origin = list.getBoundingClientRect();
        const scale = origin.width / list.offsetWidth;

        const field = this.rootEl.getBoundingClientRect();
        const below = field.bottom + SUGGESTIONS_GAP;
        const above = field.top - SUGGESTIONS_GAP - origin.height;
        const top = (below + origin.height > window.innerHeight && above >= 0) ? above : below;
        const rightmost = window.innerWidth - origin.width - WINDOW_MARGIN;
        const left = Math.max(WINDOW_MARGIN, Math.min(field.left, rightmost));

        list.style.top = `${Math.round((top - origin.top) / scale)}px`;
        list.style.left = `${Math.round((left - origin.left) / scale)}px`;
    }

    /**
     * Hides the suggestions dropdown and resets highlight state.
     */
    private hideSuggestions(): void
    {
        // A request still in flight is for a list that is now closed.
        this.suggestionRequest += 1;
        this.hideSpinner();

        if (!this.suggestionsEl)
        {
            return;
        }

        this.suggestionsEl.style.display = "none";
        this.suggestionsVisible = false;
        this.highlightedIndex = -1;
        window.removeEventListener("scroll", this.boundPlaceSuggestions, { capture: true });
        window.removeEventListener("resize", this.boundPlaceSuggestions);

        if (this.inputEl)
        {
            setAttr(this.inputEl, "aria-expanded", "false");
            this.inputEl.removeAttribute("aria-activedescendant");
        }
    }

    /**
     * Highlights a suggestion at the given index and updates ARIA
     * attributes for screen readers.
     *
     * @param index - The suggestion index to highlight
     */
    private highlightSuggestion(index: number): void
    {
        if (!this.suggestionsEl)
        {
            return;
        }

        const items = this.suggestionsEl.querySelectorAll(
            ".searchbox-suggestion"
        );

        this.clearSuggestionHighlights(items);

        this.highlightedIndex = index;
        const target = items[index] as HTMLElement | undefined;

        if (target)
        {
            this.applySuggestionHighlight(target, index);
        }
    }

    /**
     * Removes highlight from all suggestion items.
     *
     * @param items - The list of suggestion elements
     */
    private clearSuggestionHighlights(
        items: NodeListOf<Element>
    ): void
    {
        items.forEach((item) =>
        {
            item.classList.remove("searchbox-suggestion-highlighted");
            item.setAttribute("aria-selected", "false");
        });
    }

    /**
     * Applies highlight styling and ARIA attributes to a single
     * suggestion item.
     *
     * @param target - The suggestion element to highlight
     * @param index - The suggestion index
     */
    private applySuggestionHighlight(
        target: HTMLElement, index: number
    ): void
    {
        target.classList.add("searchbox-suggestion-highlighted");
        target.setAttribute("aria-selected", "true");
        target.scrollIntoView({ block: "nearest" });

        if (this.inputEl)
        {
            setAttr(
                this.inputEl, "aria-activedescendant",
                `${this.instanceId}-opt-${index}`
            );
        }
    }

    /**
     * Selects a suggestion at the given index: sets the input value,
     * hides suggestions, and fires the search callback.
     *
     * @param index - The suggestion index to select
     */
    private selectSuggestion(index: number): void
    {
        const value = this.currentSuggestions[index];

        if (value === undefined || !this.inputEl)
        {
            return;
        }

        this.inputEl.value = value;
        this.updateClearButton();
        this.hideSuggestions();
        this.executeSearch(value);
        this.inputEl.focus();

        logDebug("Suggestion selected:", value);
    }

    /**
     * Handles a click on a suggestion item.
     *
     * @param index - The clicked suggestion index
     */
    private onSuggestionClick(index: number): void
    {
        this.selectSuggestion(index);
    }

    // ========================================================================
    // PRIVATE -- UI UPDATES
    // ========================================================================

    /**
     * Shows or hides the clear button based on whether the input has
     * a value.
     */
    private updateClearButton(): void
    {
        if (!this.clearBtn)
        {
            return;
        }

        const hasValue = (this.inputEl?.value ?? "").length > 0;
        this.clearBtn.style.display = hasValue ? "" : "none";
    }

    /**
     * Applies or removes the disabled state from the search box.
     *
     * @param disabled - Whether to disable the search box
     */
    private applyDisabledState(disabled: boolean): void
    {
        if (!this.rootEl || !this.inputEl)
        {
            return;
        }

        if (disabled)
        {
            this.rootEl.classList.add("searchbox-disabled");
            this.rootEl.setAttribute("aria-disabled", "true");
            this.inputEl.disabled = true;
        }
        else
        {
            this.rootEl.classList.remove("searchbox-disabled");
            this.rootEl.removeAttribute("aria-disabled");
            this.inputEl.disabled = false;
        }
    }

    /**
     * Shows the loading spinner.
     */
    private showSpinner(): void
    {
        if (this.spinnerEl)
        {
            this.spinnerEl.style.display = "";
        }
    }

    /**
     * Hides the loading spinner.
     */
    private hideSpinner(): void
    {
        if (this.spinnerEl)
        {
            this.spinnerEl.style.display = "none";
        }
    }

    /**
     * Announces the number of suggestion results to screen readers
     * via the ARIA live region.
     *
     * @param count - The number of results
     */
    private announceResults(count: number): void
    {
        if (!this.liveRegionEl)
        {
            return;
        }

        if (count === 0)
        {
            this.liveRegionEl.textContent = "No suggestions available.";
        }
        else if (count === 1)
        {
            this.liveRegionEl.textContent = "1 suggestion available.";
        }
        else
        {
            this.liveRegionEl.textContent =
                `${count} suggestions available.`;
        }
    }

    /**
     * Executes the search callback with the current query.
     *
     * @param query - The search query string
     */
    private executeSearch(query: string): void
    {
        this.emit("search", this.options.onSearch, query);
    }
}

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

/**
 * Creates a SearchBox and shows it in the specified container in a
 * single call.
 *
 * @param containerId - The DOM element ID of the container
 * @param options - SearchBox configuration
 * @returns The created SearchBox instance
 */
export function createSearchBox(
    containerId: string, options: SearchBoxOptions
): SearchBoxHandle
{
    const searchBox = new SearchBox(options);
    searchBox.show(containerId);
    return searchBox;
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

if (typeof window !== "undefined")
{
    window["createSearchBox"] = createSearchBox;
}
