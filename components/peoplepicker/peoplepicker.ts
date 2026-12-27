/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: PeoplePicker
 * 📜 PURPOSE: Searchable person selector with frequent contacts, async API
 *    lookup, and PersonChip integration. Supports single-select and
 *    multi-select modes with chips, keyboard navigation, and overflow badge.
 * 🔗 RELATES: [[EnterpriseTheme]], [[PersonChip]], [[Tagger]], [[UserMenu]]
 * ⚡ FLOW: [Consumer] -> [createPeoplePicker()] -> [PeoplePicker DOM widget]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// INTERFACES
// ============================================================================

/** Data for a single person in the picker. */
export interface PersonData
{
    id: string;
    name: string;
    email?: string;
    avatarUrl?: string;
    role?: string;
    status?: "online" | "offline" | "busy" | "away";
    metadata?: Record<string, string>;
}

/** Configuration options for the PeoplePicker component. */
export interface PeoplePickerOptions
{
    /** Allow several people to be picked. Default: true. */
    multiple?: boolean;
    /** The most people that can be picked; 0 or unset means no limit. */
    maxSelections?: number;
    /** People picked when the component opens. */
    selected?: PersonData[];
    /**
     * Alias of `selected` — provided to satisfy the DynamicFormSwitcher
     * field-capable component convention (AGENTS.md). When both are set,
     * `selected` wins.
     */
    value?: PersonData[];
    /** People offered before the user types, for a quick pick. */
    frequentContacts?: PersonData[];
    onSearch?: (query: string) => Promise<PersonData[]>;
    /** URL the component queries itself with ?q=<text> when onSearch is not set. */
    searchUrl?: string;
    /** Milliseconds to wait after typing before searching. Default: 300. */
    debounceMs?: number;
    /** Characters to type before a search runs. Default: 2. */
    minSearchChars?: number;
    /** Input placeholder text. Default: "Search people...". */
    placeholder?: string;
    /** Chips shown before the rest collapse into a "+N" count. Default: 5. */
    maxChipsVisible?: number;
    /** Text shown when a search finds no one. Default: "No results found". */
    noResultsText?: string;
    /** Size variant. Default: "md". */
    size?: "sm" | "md" | "lg";
    /**
     * Show each person's email under the name in the dropdown, so two people with one name look different. A
     * finger has no tooltip to read it from. Default: false.
     */
    showEmail?: boolean;
    /** Extra CSS classes on the root element. */
    cssClass?: string;
    /** Disable the picker. */
    disabled?: boolean;
    /** Show the picked people without allowing changes. */
    readonly?: boolean;
    onSelect?: (person: PersonData) => void;
    onDeselect?: (person: PersonData) => void;
    onChange?: (selected: PersonData[]) => void;
    onOpen?: () => void;
    onClose?: () => void;
    onSearchError?: (error: Error) => void;
    /** Override default key combos. Keys are action names, values are combo strings. */
    keyBindings?: Partial<Record<string, string>>;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const LOG_PREFIX = "[PeoplePicker]";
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

const DEFAULT_DEBOUNCE = 300;
const DEFAULT_MIN_CHARS = 2;
const DEFAULT_MAX_CHIPS = 5;
const DEFAULT_PLACEHOLDER = "Search people...";
const DEFAULT_NO_RESULTS = "No results found";

let instanceCounter = 0;

/** Deterministic palette for initials — copied from PersonChip (IIFE constraint). */
const INITIALS_COLORS: string[] = [
    "#1a77c9", "#2a853c", "#b55e00", "#862e9c",
    "#c92a2a", "#0b7285", "#50810b", "#d6336c",
];

/** Default key bindings for keyboard navigation. */
const DEFAULT_KEY_BINDINGS: Record<string, string> = {
    moveDown: "ArrowDown",
    moveUp: "ArrowUp",
    confirm: "Enter",
    close: "Escape",
    removeLast: "Backspace",
    jumpFirst: "Home",
    jumpLast: "End",
};

// ============================================================================
// DOM HELPERS
// ============================================================================

function createElement(
    tag: string, classes: string[], text?: string): HTMLElement
{
    const el = document.createElement(tag);
    if (classes.length > 0) { el.classList.add(...classes); }
    if (text) { el.textContent = text; }
    return el;
}

function setAttr(el: HTMLElement, name: string, value: string): void
{
    el.setAttribute(name, value);
}

// ============================================================================
// INITIALS HELPERS (copied from PersonChip — IIFE constraint)
// ============================================================================

function getInitialsFromName(name: string): string
{
    const parts = name.trim().split(/\s+/);

    if (parts.length >= 2)
    {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }

    return (parts[0] || "?").substring(0, 2).toUpperCase();
}

function getInitialsColor(name: string): string
{
    let hash = 0;

    for (let i = 0; i < name.length; i++)
    {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }

    return INITIALS_COLORS[Math.abs(hash) % INITIALS_COLORS.length];
}

// ============================================================================
// PERSONCHIP RUNTIME BRIDGE
// ============================================================================

/**
 * Try to create a PersonChip via the global factory.
 * Returns the DOM element, or null if PersonChip JS is not loaded.
 */
function tryCreatePersonChip(
    person: PersonData, size: "sm" | "md" | "lg"): HTMLElement | null
{
    const factory = window[
        "createPersonChip"
    ] as ((opts: Record<string, unknown>) => { getElement: () => HTMLElement }) | undefined;

    if (!factory) { return null; }

    try
    {
        const chip = factory({
            name: person.name,
            email: person.email,
            avatarUrl: person.avatarUrl,
            role: person.role,
            status: person.status,
            size: size,
        });

        return chip.getElement();
    }
    catch (err)
    {
        logWarn("PersonChip creation failed, using fallback", err);
        return null;
    }
}

/**
 * Build a simple fallback element when PersonChip JS is not available.
 */
function buildFallbackChip(person: PersonData): HTMLElement
{
    const wrap = createElement("span", ["peoplepicker-fallback"]);
    wrap.style.display = "inline-flex";
    wrap.style.alignItems = "center";
    wrap.style.gap = "6px";

    const avatar = buildFallbackAvatar(person);
    wrap.appendChild(avatar);

    const nameEl = createElement("span", [], person.name);
    nameEl.style.whiteSpace = "nowrap";
    nameEl.style.overflow = "hidden";
    nameEl.style.textOverflow = "ellipsis";
    nameEl.style.maxWidth = "160px";
    wrap.appendChild(nameEl);

    return wrap;
}

function buildFallbackAvatar(person: PersonData): HTMLElement
{
    if (person.avatarUrl)
    {
        const img = document.createElement("img");
        img.src = person.avatarUrl;
        img.alt = getInitialsFromName(person.name);
        img.style.width = "20px";
        img.style.height = "20px";
        img.style.borderRadius = "50%";
        img.style.objectFit = "cover";
        return img;
    }

    const span = createElement("span", [], getInitialsFromName(person.name));
    span.style.display = "inline-flex";
    span.style.alignItems = "center";
    span.style.justifyContent = "center";
    span.style.width = "20px";
    span.style.height = "20px";
    span.style.borderRadius = "50%";
    span.style.backgroundColor = getInitialsColor(person.name);
    span.style.color = "#fff";
    span.style.fontSize = "0.6rem";
    span.style.fontWeight = "600";
    return span;
}

// ============================================================================
// CLASS: PeoplePicker
// ============================================================================

/**
 * The PeoplePicker surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here. Adding
 * one to the class does NOT add it here, which is the point — a new
 * method is API when somebody writes it into this interface.
 */
export interface PeoplePickerHandle
{
    show(containerId: string): void;
    getElement(): HTMLElement;
    destroy(): void;
    getSelected(): PersonData[];
    getValue(): PersonData[];
    setSelected(people: PersonData[]): void;
    setValue(people: PersonData[]): void;
    addPerson(person: PersonData): void;
    removePerson(id: string): void;
    clearSelection(): void;
    hasSelection(id: string): boolean;
    enable(): void;
    disable(): void;
    setReadonly(flag: boolean): void;
    setFrequentContacts(contacts: PersonData[]): void;
    focus(): void;

    /** The surface contract (additive): PeoplePicker has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /** PeoplePicker emits no channels; its value is two-way. Warns, and the handler is never called. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** The selection, as { value }. */
    getState(): Record<string, unknown>;
    /** Selects state.value when present. */
    setState(state: Record<string, unknown>): void;
}

export class PeoplePicker implements PeoplePickerHandle
{
    private readonly instanceId: string;
    private options: PeoplePickerOptions;

    // -- Data
    private selected: PersonData[] = [];
    private selectedMap = new Map<string, PersonData>();
    private frequentContacts: PersonData[] = [];
    private searchResults: PersonData[] = [];

    // -- State
    private destroyed = false;
    private dropdownOpen = false;
    private highlightIndex = -1;
    private searchGeneration = 0;
    // `isSearching` LEFT ON 2026-10-21 (UNUSED-1): it mirrored the
    // spinner's `display` and nothing read it. The element IS the
    // state, which is the same answer SearchBox's `isLoading` got.

    // -- Flat rows for keyboard nav
    private flatRows: PersonData[] = [];

    // -- DOM
    private rootEl!: HTMLElement;
    private inputAreaEl!: HTMLElement;
    private chipsEl!: HTMLElement;
    private inputEl!: HTMLInputElement;
    private spinnerEl!: HTMLElement;
    private dropdownEl!: HTMLElement;
    private frequentSectionEl!: HTMLElement;
    private frequentListEl!: HTMLElement;
    private resultsSectionEl!: HTMLElement;
    private resultsListEl!: HTMLElement;
    private noResultsEl!: HTMLElement;
    private liveRegionEl!: HTMLElement;
    private singleDisplayEl: HTMLElement | null = null;

    // -- Timers
    private debounceTimer: ReturnType<typeof setTimeout> | null = null;

    // -- Bound handlers
    private readonly boundOnDocClick: (e: MouseEvent) => void;

    constructor(options: PeoplePickerOptions)
    {
        instanceCounter++;
        this.instanceId = `pp-${instanceCounter}`;
        this.options = { ...options };
        this.frequentContacts = (options.frequentContacts || []).slice();
        this.initSelected(options.selected ?? options.value ?? []);
        this.boundOnDocClick = (e) => this.onDocClick(e);
        this.rootEl = this.buildRoot();

        logInfo(`Initialised: ${this.instanceId}`);
    }

    // ========================================================================
    // KEY BINDING HELPERS
    // ========================================================================

    private resolveKeyCombo(action: string): string
    {
        return this.options.keyBindings?.[action]
            ?? DEFAULT_KEY_BINDINGS[action] ?? "";
    }

    private matchesKeyCombo(e: KeyboardEvent, action: string): boolean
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
    // PUBLIC — LIFECYCLE
    // ========================================================================

    public show(containerId: string): void
    {
        if (this.guardDestroyed("show")) { return; }
        const c = document.getElementById(containerId);

        if (!c)
        {
            // ERR-1. This logged and carried on, so the caller got a
            // handle to a component that was never mounted.
            throw new Error(
                `${LOG_PREFIX} Container "${containerId}" was not found. `
                + "Insert the element before showing it.");
        }

        c.appendChild(this.rootEl);
        document.addEventListener("click", this.boundOnDocClick);
    }

    public getElement(): HTMLElement { return this.rootEl; }

    public destroy(): void
    {
        if (this.destroyed) { return; }
        document.removeEventListener("click", this.boundOnDocClick);
        this.closeDropdown();
        this.clearTimers();
        this.rootEl.remove();
        this.dropdownEl.remove();
        this.destroyed = true;
        logDebug(`Destroyed: ${this.instanceId}`);
    }

    // ========================================================================
    // PUBLIC — SELECTION
    // ========================================================================

    public getSelected(): PersonData[]
    {
        return this.selected.map(p => ({ ...p }));
    }

    /**
     * Convention-compliant alias of `getSelected()` — returns the current
     * selection as an array of {@link PersonData}. Provided so generic
     * form hosts (DynamicFormSwitcher) can read this component through
     * their standard adapter path (AGENTS.md).
     */
    public getValue(): PersonData[]
    {
        return this.getSelected();
    }

    public setSelected(people: PersonData[]): void
    {
        if (this.guardMutation("setSelected")) { return; }
        this.selected = [];
        this.selectedMap.clear();

        for (const p of people) { this.pushSelected(p); }

        this.renderChips();
        this.options.onChange?.(this.getSelected());
    }

    /**
     * Convention-compliant alias of `setSelected(people)`. Accepts the
     * same array of {@link PersonData}. Provided for the generic-form
     * convention (AGENTS.md).
     */
    public setValue(people: PersonData[]): void
    {
        this.setSelected(Array.isArray(people) ? people : []);
    }

    public addPerson(person: PersonData): void
    {
        if (this.guardMutation("addPerson")) { return; }
        if (this.selectedMap.has(person.id)) { return; }
        if (this.isAtMax()) { return; }

        this.pushSelected(person);
        this.renderChips();
        this.options.onSelect?.(person);
        this.options.onChange?.(this.getSelected());
        this.announce(`${person.name} selected`);
        logInfo(`Selected: ${person.name}`);
    }

    public removePerson(id: string): void
    {
        if (this.guardMutation("removePerson")) { return; }
        const person = this.selectedMap.get(id);
        if (!person) { return; }

        this.selected = this.selected.filter(p => p.id !== id);
        this.selectedMap.delete(id);
        this.renderChips();
        this.options.onDeselect?.(person);
        this.options.onChange?.(this.getSelected());
        this.announce(`${person.name} removed`);
        logInfo(`Deselected: ${person.name}`);
    }

    public clearSelection(): void
    {
        if (this.guardMutation("clearSelection")) { return; }
        this.selected = [];
        this.selectedMap.clear();
        this.renderChips();
        this.options.onChange?.(this.getSelected());
    }

    public hasSelection(id: string): boolean
    {
        return this.selectedMap.has(id);
    }

    // ========================================================================
    // PUBLIC — STATE
    // ========================================================================

    public enable(): void
    {
        this.options.disabled = false;
        this.rootEl.classList.remove("peoplepicker-disabled");
        this.rootEl.removeAttribute("aria-disabled");
        this.inputEl.disabled = false;
    }

    public disable(): void
    {
        this.options.disabled = true;
        this.rootEl.classList.add("peoplepicker-disabled");
        this.rootEl.setAttribute("aria-disabled", "true");
        this.inputEl.disabled = true;
        this.closeDropdown();
    }

    public setReadonly(flag: boolean): void
    {
        this.options.readonly = flag;

        if (flag)
        {
            this.rootEl.classList.add("peoplepicker-readonly");
            this.closeDropdown();
        }
        else
        {
            this.rootEl.classList.remove("peoplepicker-readonly");
        }

        this.renderChips();
    }

    public setFrequentContacts(contacts: PersonData[]): void
    {
        this.frequentContacts = contacts.slice();
        this.renderFrequentSection();
    }

    public focus(): void
    {
        this.inputEl?.focus();
    }

    // ========================================================================
    // SURFACE CONTRACT (additive, readiness step 2 B3)
    // ========================================================================

    /** PeoplePicker has no data slots; the selection is setValue(). */
    public setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): PeoplePicker has no data slots. Use setValue() or `
            + "setFrequentContacts().");
    }

    /**
     * PeoplePicker emits no channels: its selection is the two-way value. The
     * surface contract's on() still returns an unsubscribe for any channel (the
     * conformance suite probes it), so this warns and never calls back.
     */
    public on(channel: string, _handler: (payload: unknown) => void): () => void
    {
        logWarn(`on("${channel}"): PeoplePicker emits no channels, so this handler will never be called; read `
            + "the selection through getValue() or onChange.");

        return () => undefined;
    }

    /** The selection. */
    public getState(): Record<string, unknown>
    {
        return { value: this.getValue() };
    }

    /** Restores a selection captured by getState(). */
    public setState(state: Record<string, unknown>): void
    {
        if ("value" in state) { this.setValue(state.value as PersonData[]); }
    }

    // ========================================================================
    // DATA INIT
    // ========================================================================

    private initSelected(people: PersonData[]): void
    {
        for (const p of people) { this.pushSelected(p); }
    }

    private pushSelected(person: PersonData): void
    {
        if (this.selectedMap.has(person.id)) { return; }
        this.selected.push(person);
        this.selectedMap.set(person.id, person);
    }

    private isAtMax(): boolean
    {
        const max = this.options.maxSelections || 0;
        return max > 0 && this.selected.length >= max;
    }

    private isMultiple(): boolean
    {
        return this.options.multiple !== false;
    }

    // ========================================================================
    // BUILDING — ROOT
    // ========================================================================

    private buildRoot(): HTMLElement
    {
        const root = createElement("div", ["peoplepicker"]);
        setAttr(root, "id", this.instanceId);
        setAttr(root, "role", "combobox");
        setAttr(root, "aria-haspopup", "listbox");
        setAttr(root, "aria-expanded", "false");
        setAttr(root, "aria-owns", `${this.instanceId}-listbox`);

        this.applySizeClass(root);
        this.applyStateClasses(root);

        if (this.options.cssClass)
        {
            root.classList.add(...this.options.cssClass.split(" "));
        }

        this.inputAreaEl = this.buildInputArea();
        root.appendChild(this.inputAreaEl);

        this.dropdownEl = this.buildDropdown();
        // Append dropdown to document.body to avoid containing-block traps
        // (transforms, will-change) that break position:fixed when the picker
        // is inside dialogs or animated containers.
        document.body.appendChild(this.dropdownEl);

        this.liveRegionEl = createElement("div", ["visually-hidden"]);
        setAttr(this.liveRegionEl, "aria-live", "polite");
        setAttr(this.liveRegionEl, "aria-atomic", "true");
        root.appendChild(this.liveRegionEl);

        return root;
    }

    private applySizeClass(root: HTMLElement): void
    {
        const size = this.options.size || "md";
        root.classList.add(`peoplepicker-${size}`);
    }

    private applyStateClasses(root: HTMLElement): void
    {
        if (this.options.disabled)
        {
            root.classList.add("peoplepicker-disabled");
            root.setAttribute("aria-disabled", "true");
        }
        if (this.options.readonly) { root.classList.add("peoplepicker-readonly"); }
    }

    // ========================================================================
    // BUILDING — INPUT AREA
    // ========================================================================

    private buildInputArea(): HTMLElement
    {
        const area = createElement("div", ["peoplepicker-input-area"]);
        area.addEventListener("click", (e) => this.onInputAreaClick(e));

        this.chipsEl = createElement("div", ["peoplepicker-chips"]);
        setAttr(this.chipsEl, "role", "list");
        area.appendChild(this.chipsEl);

        this.inputEl = this.buildInput();
        this.chipsEl.appendChild(this.inputEl);

        this.spinnerEl = this.buildSpinner();
        area.appendChild(this.spinnerEl);

        this.renderChips();
        return area;
    }

    private buildInput(): HTMLInputElement
    {
        const input = document.createElement("input");
        input.type = "text";
        input.classList.add("peoplepicker-input");
        setAttr(input, "role", "searchbox");
        setAttr(input, "aria-autocomplete", "list");
        setAttr(input, "aria-controls", `${this.instanceId}-listbox`);
        setAttr(input, "autocomplete", "off");
        input.placeholder = this.options.placeholder || DEFAULT_PLACEHOLDER;

        if (this.options.disabled) { input.disabled = true; }

        input.addEventListener("input", () => this.onInputChange());
        input.addEventListener("keydown", (e) => this.onInputKeydown(e));
        input.addEventListener("focus", () => this.onInputFocus());
        input.addEventListener("blur", () => this.onInputBlur());
        return input;
    }

    private buildSpinner(): HTMLElement
    {
        const spinner = createElement("span", ["peoplepicker-spinner"]);
        spinner.appendChild(createElement("i", ["bi", "bi-arrow-repeat"]));
        spinner.style.display = "none";
        return spinner;
    }

    // ========================================================================
    // BUILDING — DROPDOWN
    // ========================================================================

    private buildDropdown(): HTMLElement
    {
        const dd = createElement("div", ["peoplepicker-dropdown"]);
        // Canvas anchors name this region rather than counting it (ADR-162).
        dd.setAttribute("data-dui-region", "peoplepicker:dropdown");
        dd.style.display = "none";
        dd.style.position = "fixed";

        this.frequentSectionEl = this.buildSection("Frequent");
        this.frequentListEl = createElement("div", ["peoplepicker-listbox"]);
        setAttr(this.frequentListEl, "id", `${this.instanceId}-listbox`);
        setAttr(this.frequentListEl, "role", "listbox");
        this.frequentSectionEl.appendChild(this.frequentListEl);
        dd.appendChild(this.frequentSectionEl);

        this.resultsSectionEl = this.buildSection("Results");
        this.resultsSectionEl.style.display = "none";
        this.resultsListEl = createElement("div", ["peoplepicker-listbox-results"]);
        setAttr(this.resultsListEl, "role", "listbox");
        this.resultsSectionEl.appendChild(this.resultsListEl);
        dd.appendChild(this.resultsSectionEl);

        this.noResultsEl = createElement("div", ["peoplepicker-no-results"],
            this.options.noResultsText || DEFAULT_NO_RESULTS);
        this.noResultsEl.style.display = "none";
        dd.appendChild(this.noResultsEl);

        dd.addEventListener("click", (e) => this.onDropdownClick(e));
        return dd;
    }

    private buildSection(label: string): HTMLElement
    {
        const section = createElement("div", ["peoplepicker-section"]);
        const header = createElement("div", ["peoplepicker-section-header"], label);
        section.appendChild(header);
        return section;
    }

    // ========================================================================
    // CHIP RENDERING
    // ========================================================================

    private renderChips(): void
    {
        this.clearChips();

        if (!this.isMultiple())
        {
            this.renderSingleSelect();
            return;
        }

        this.renderMultiChips();
    }

    private clearChips(): void
    {
        const oldChips = this.chipsEl.querySelectorAll(
            ".peoplepicker-chip, .peoplepicker-overflow-badge, .peoplepicker-single-display"
        );
        oldChips.forEach(c => c.remove());

        if (this.singleDisplayEl)
        {
            this.singleDisplayEl = null;
        }

        this.inputEl.style.display = "";
    }

    private renderMultiChips(): void
    {
        const max = this.options.maxChipsVisible ?? DEFAULT_MAX_CHIPS;
        const frag = document.createDocumentFragment();
        const visibleCount = Math.min(this.selected.length, max);

        for (let i = 0; i < visibleCount; i++)
        {
            frag.appendChild(this.buildChipWrapper(this.selected[i]));
        }

        if (this.selected.length > max)
        {
            const overflow = createElement("span", ["peoplepicker-overflow-badge"],
                `+${this.selected.length - max} more`);
            frag.appendChild(overflow);
        }

        this.chipsEl.insertBefore(frag, this.inputEl);
    }

    private renderSingleSelect(): void
    {
        if (this.selected.length === 0)
        {
            this.inputEl.style.display = "";
            return;
        }

        this.inputEl.style.display = "none";
        const person = this.selected[0];
        this.singleDisplayEl = this.buildSingleDisplay(person);
        this.chipsEl.insertBefore(this.singleDisplayEl, this.inputEl);
    }

    private buildChipWrapper(person: PersonData): HTMLElement
    {
        const wrapper = createElement("span", ["peoplepicker-chip"]);
        setAttr(wrapper, "data-person-id", person.id);

        const chipEl = this.buildPersonElement(person, "sm");
        wrapper.appendChild(chipEl);

        if (!this.options.readonly && !this.options.disabled)
        {
            wrapper.appendChild(this.buildChipRemoveBtn(person));
        }

        return wrapper;
    }

    private buildChipRemoveBtn(person: PersonData): HTMLElement
    {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.classList.add("peoplepicker-chip-remove");
        setAttr(btn, "aria-label", `Remove ${person.name}`);
        btn.tabIndex = -1;
        btn.appendChild(createElement("i", ["bi", "bi-x"]));
        return btn;
    }

    private buildSingleDisplay(person: PersonData): HTMLElement
    {
        const wrap = createElement("div", ["peoplepicker-single-display"]);

        const chipEl = this.buildPersonElement(person, "md");
        wrap.appendChild(chipEl);

        if (!this.options.readonly && !this.options.disabled)
        {
            const clearBtn = document.createElement("button");
            clearBtn.type = "button";
            clearBtn.classList.add("peoplepicker-single-clear");
            setAttr(clearBtn, "aria-label", `Clear selection: ${person.name}`);
            clearBtn.tabIndex = -1;
            clearBtn.appendChild(createElement("i", ["bi", "bi-x"]));
            wrap.appendChild(clearBtn);
        }

        return wrap;
    }

    // ========================================================================
    // PERSON ELEMENT FACTORY
    // ========================================================================

    private buildPersonElement(
        person: PersonData, size: "sm" | "md" | "lg"): HTMLElement
    {
        const el = tryCreatePersonChip(person, size);
        if (el) { return el; }
        return buildFallbackChip(person);
    }

    // ========================================================================
    // DROPDOWN ROW RENDERING
    // ========================================================================

    private renderFrequentSection(): void
    {
        this.frequentListEl.textContent = "";

        if (this.frequentContacts.length === 0)
        {
            this.frequentSectionEl.style.display = "none";
            return;
        }

        this.frequentSectionEl.style.display = "";

        for (const person of this.frequentContacts)
        {
            this.frequentListEl.appendChild(this.buildRow(person));
        }
    }

    private renderResultsSection(): void
    {
        this.resultsListEl.textContent = "";

        if (this.searchResults.length === 0)
        {
            this.resultsSectionEl.style.display = "none";
            return;
        }

        this.resultsSectionEl.style.display = "";

        for (const person of this.searchResults)
        {
            this.resultsListEl.appendChild(this.buildRow(person));
        }
    }

    private buildRow(person: PersonData): HTMLElement
    {
        const row = createElement("div", ["peoplepicker-row"]);
        setAttr(row, "role", "option");
        setAttr(row, "data-person-id", person.id);

        const isSelected = this.selectedMap.has(person.id);

        if (isSelected)
        {
            row.classList.add("peoplepicker-row-selected");
        }

        if (this.isAtMax() && !isSelected)
        {
            row.classList.add("peoplepicker-row-dimmed");
        }

        const chipEl = this.buildPersonElement(person, "md");
        if (this.options.showEmail && person.email)
        {
            const text = createElement("div", ["peoplepicker-row-text"]);
            text.append(chipEl, createElement("span", ["peoplepicker-row-email"], person.email));
            row.appendChild(text);
        }
        else { row.appendChild(chipEl); }

        const check = createElement("i", ["bi", "bi-check", "peoplepicker-row-check"]);
        row.appendChild(check);

        return row;
    }

    private rebuildFlatRows(): void
    {
        this.flatRows = [];

        if (this.frequentSectionEl.style.display !== "none")
        {
            for (const p of this.frequentContacts)
            {
                this.flatRows.push(p);
            }
        }

        if (this.resultsSectionEl.style.display !== "none")
        {
            for (const p of this.searchResults)
            {
                if (!this.flatRows.some(f => f.id === p.id))
                {
                    this.flatRows.push(p);
                }
            }
        }

        this.assignRowIds();
    }

    private assignRowIds(): void
    {
        const allRows = this.dropdownEl.querySelectorAll(".peoplepicker-row");

        for (let i = 0; i < allRows.length; i++)
        {
            setAttr(allRows[i] as HTMLElement, "id",
                `${this.instanceId}-opt-${i}`);
            setAttr(allRows[i] as HTMLElement, "data-idx", String(i));
        }
    }

    // ========================================================================
    // DROPDOWN OPEN/CLOSE
    // ========================================================================

    private openDropdown(): void
    {
        this.renderFrequentSection();
        this.renderResultsSection();
        this.rebuildFlatRows();
        this.updateNoResults();

        if (this.flatRows.length === 0 &&
            this.noResultsEl.style.display === "none")
        {
            return;
        }

        this.dropdownEl.style.display = "";
        this.dropdownOpen = true;
        setAttr(this.rootEl, "aria-expanded", "true");
        this.positionDropdown();
        this.options.onOpen?.();
    }

    private closeDropdown(): void
    {
        if (!this.dropdownOpen) { return; }
        this.dropdownEl.style.display = "none";
        this.dropdownOpen = false;
        this.highlightIndex = -1;
        setAttr(this.rootEl, "aria-expanded", "false");
        setAttr(this.inputEl, "aria-activedescendant", "");
        this.options.onClose?.();
    }

    /** Open dropdown after search results arrive, or reposition if already open. */
    private ensureDropdownVisible(): void
    {
        if (this.dropdownOpen)
        {
            this.positionDropdown();
            return;
        }

        if (this.searchResults.length > 0)
        {
            this.openDropdown();
        }
    }

    private positionDropdown(): void
    {
        if (!this.dropdownEl || !this.rootEl)
        {
            return;
        }

        const rect = this.rootEl.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const ddHeight = this.dropdownEl.offsetHeight || 300;
        const openAbove = spaceBelow < ddHeight && rect.top > spaceBelow;

        this.dropdownEl.style.position = "fixed";
        this.dropdownEl.style.left = `${rect.left}px`;
        this.dropdownEl.style.width = `${rect.width}px`;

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

    private updateNoResults(): void
    {
        const hasFrequent = this.frequentContacts.length > 0 &&
            this.frequentSectionEl.style.display !== "none";
        const hasResults = this.searchResults.length > 0 &&
            this.resultsSectionEl.style.display !== "none";
        const query = this.inputEl.value.trim();
        const minChars = this.options.minSearchChars ?? DEFAULT_MIN_CHARS;

        if (!hasFrequent && !hasResults && query.length >= minChars)
        {
            this.noResultsEl.style.display = "";
        }
        else
        {
            this.noResultsEl.style.display = "none";
        }
    }

    // ========================================================================
    // HIGHLIGHT
    // ========================================================================

    private setHighlight(index: number): void
    {
        const rows = this.dropdownEl.querySelectorAll(".peoplepicker-row");
        rows.forEach(el =>
        {
            el.classList.remove("peoplepicker-row-highlighted");
            setAttr(el as HTMLElement, "aria-selected", "false");
        });

        if (index >= 0 && index < rows.length)
        {
            const el = rows[index];
            el.classList.add("peoplepicker-row-highlighted");
            setAttr(el as HTMLElement, "aria-selected", "true");
            setAttr(this.inputEl, "aria-activedescendant", el.id);
            el.scrollIntoView({ block: "nearest" });
        }
        else
        {
            setAttr(this.inputEl, "aria-activedescendant", "");
        }

        this.highlightIndex = index;
    }

    private moveHighlight(delta: number): void
    {
        const count = this.flatRows.length;
        if (count === 0) { return; }

        let next = this.highlightIndex + delta;
        if (next < 0) { next = count - 1; }
        if (next >= count) { next = 0; }

        this.setHighlight(next);
    }

    // ========================================================================
    // ASYNC SEARCH
    // ========================================================================

    private async executeSearch(query: string): Promise<void>
    {
        const gen = ++this.searchGeneration;
        this.showSpinner();

        try
        {
            const results = await this.fetchResults(query);

            if (gen !== this.searchGeneration) { return; }

            this.searchResults = results;
            this.renderResultsSection();
            this.rebuildFlatRows();
            this.updateNoResults();
            this.ensureDropdownVisible();
        }
        catch (err)
        {
            if (gen !== this.searchGeneration) { return; }

            this.searchResults = [];
            this.renderResultsSection();
            this.updateNoResults();
            this.options.onSearchError?.(err as Error);
            logWarn("Search error:", err);
        }
        finally
        {
            if (gen === this.searchGeneration)
            {
                this.hideSpinner();
            }
        }
    }

    private async fetchResults(query: string): Promise<PersonData[]>
    {
        if (this.options.onSearch)
        {
            return this.options.onSearch(query);
        }

        if (this.options.searchUrl)
        {
            return this.fetchFromUrl(query);
        }

        return [];
    }

    private async fetchFromUrl(query: string): Promise<PersonData[]>
    {
        const base = this.options.searchUrl!;
        const sep = base.includes("?") ? "&" : "?";
        const url = base + sep + "q=" + encodeURIComponent(query);

        const resp = await fetch(url);

        if (!resp.ok)
        {
            throw new Error(`Search request failed: ${resp.status}`);
        }

        return resp.json();
    }

    private showSpinner(): void
    {
        this.spinnerEl.style.display = "";
    }

    private hideSpinner(): void
    {
        this.spinnerEl.style.display = "none";
    }

    // ========================================================================
    // EVENT HANDLERS
    // ========================================================================

    private onInputChange(): void
    {
        logTrace("input handler");
        const query = this.inputEl.value.trim();
        const minChars = this.options.minSearchChars ?? DEFAULT_MIN_CHARS;

        if (this.debounceTimer) { clearTimeout(this.debounceTimer); }

        if (query.length < minChars)
        {
            this.searchResults = [];
            this.resultsSectionEl.style.display = "none";

            if (this.dropdownOpen)
            {
                this.renderFrequentSection();
                this.rebuildFlatRows();
                this.updateNoResults();
            }

            return;
        }

        const debounce = this.options.debounceMs ?? DEFAULT_DEBOUNCE;

        this.debounceTimer = setTimeout(() =>
        {
            this.executeSearch(query);
            this.debounceTimer = null;
        }, debounce);
    }

    private onInputKeydown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (this.matchesKeyCombo(e, "moveDown"))
        {
            e.preventDefault();
            if (!this.dropdownOpen) { this.openDropdown(); }
            this.moveHighlight(1);
        }
        else if (this.matchesKeyCombo(e, "moveUp"))
        {
            e.preventDefault();
            if (this.dropdownOpen) { this.moveHighlight(-1); }
        }
        else if (this.matchesKeyCombo(e, "confirm"))
        {
            e.preventDefault();
            this.handleEnter();
        }
        else if (this.matchesKeyCombo(e, "close"))
        {
            this.handleEscape(e);
        }
        else if (this.matchesKeyCombo(e, "removeLast"))
        {
            this.handleBackspace();
        }
        else
        {
            this.handleJumpOrTab(e);
        }
    }

    /** Handle Home/End jump and Tab close for keyboard navigation. */
    private handleJumpOrTab(e: KeyboardEvent): void
    {
        if (this.matchesKeyCombo(e, "jumpFirst") && this.dropdownOpen)
        {
            e.preventDefault();
            this.setHighlight(0);
        }
        else if (this.matchesKeyCombo(e, "jumpLast") && this.dropdownOpen)
        {
            e.preventDefault();
            this.setHighlight(this.flatRows.length - 1);
        }
        else if (e.key === "Tab")
        {
            this.closeDropdown();
        }
    }

    private handleEnter(): void
    {
        if (!this.dropdownOpen || this.highlightIndex < 0) { return; }
        this.selectRow(this.highlightIndex);
    }

    private handleEscape(e: KeyboardEvent): void
    {
        if (this.dropdownOpen)
        {
            // The list takes the Escape, so a dialog around the picker stays open.
            e.stopPropagation();
            this.closeDropdown();
        }
        else
        {
            this.inputEl.value = "";
        }
    }

    private handleBackspace(): void
    {
        if (this.inputEl.value !== "") { return; }
        if (this.selected.length === 0) { return; }

        const last = this.selected[this.selected.length - 1];
        this.removePerson(last.id);
    }

    private onInputFocus(): void
    {
        this.rootEl.classList.add("peoplepicker-focused");

        if (!this.dropdownOpen &&
            (this.frequentContacts.length > 0 || this.searchResults.length > 0))
        {
            this.openDropdown();
        }
    }

    private onInputBlur(): void
    {
        this.rootEl.classList.remove("peoplepicker-focused");
    }

    private onInputAreaClick(e: Event): void
    {
        if (this.options.disabled || this.options.readonly) { return; }

        const target = e.target as HTMLElement;

        if (this.handleChipRemoveClick(target)) { return; }
        if (this.handleSingleClearClick(target)) { return; }

        // The focus opens the list, but a picker that has the focus with its list closed, after Escape or a
        // click outside, gets no focus event. So the click opens it, as a select opens on a click.
        this.focus();
        this.onInputFocus();
    }

    /** Handle click on a chip's remove button. Returns true if handled. */
    private handleChipRemoveClick(target: HTMLElement): boolean
    {
        const removeBtn = target.closest(".peoplepicker-chip-remove");
        if (!removeBtn) { return false; }

        const chip = removeBtn.closest(".peoplepicker-chip") as HTMLElement;
        if (!chip) { return false; }

        const personId = chip.getAttribute("data-person-id") || "";
        this.removePerson(personId);
        this.focus();
        return true;
    }

    /** Handle click on single-select clear or display. Returns true if handled. */
    private handleSingleClearClick(target: HTMLElement): boolean
    {
        const isClear = target.closest(".peoplepicker-single-clear");
        const isDisplay = target.closest(".peoplepicker-single-display");

        if (isClear || isDisplay)
        {
            this.clearSelection();
            this.focus();
            return true;
        }
        return false;
    }

    private onDropdownClick(e: Event): void
    {
        const row = (e.target as HTMLElement).closest(
            ".peoplepicker-row") as HTMLElement;
        if (!row) { return; }
        e.preventDefault();

        const idx = parseInt(row.getAttribute("data-idx") || "-1", 10);
        if (idx >= 0) { this.selectRow(idx); }
    }

    private onDocClick(e: MouseEvent): void
    {
        const target = e.target as Node;
        if (!this.rootEl.contains(target) &&
            !this.dropdownEl.contains(target))
        {
            this.closeDropdown();
        }
    }

    // ========================================================================
    // ROW SELECTION
    // ========================================================================

    private selectRow(index: number): void
    {
        const person = this.flatRows[index];
        if (!person) { return; }

        if (this.selectedMap.has(person.id))
        {
            this.removePerson(person.id);
            this.refreshDropdownRows();
            return;
        }

        if (this.isAtMax()) { return; }

        this.pushSelected(person);
        this.renderChips();
        this.options.onSelect?.(person);
        this.options.onChange?.(this.getSelected());
        this.announce(`${person.name} selected`);
        logInfo(`Selected: ${person.name}`);

        if (!this.isMultiple())
        {
            this.closeDropdown();
            this.inputEl.value = "";
        }
        else
        {
            this.refreshDropdownRows();
            this.inputEl.value = "";
            this.focus();
        }
    }

    private refreshDropdownRows(): void
    {
        this.renderFrequentSection();
        this.renderResultsSection();
        this.rebuildFlatRows();
        this.highlightIndex = -1;
    }

    // ========================================================================
    // UTILITIES
    // ========================================================================

    private guardDestroyed(method: string): boolean
    {
        if (this.destroyed)
        {
            logWarn(`Cannot ${method}: component destroyed`);
            return true;
        }

        return false;
    }

    private guardMutation(method: string): boolean
    {
        if (this.guardDestroyed(method)) { return true; }

        if (this.options.disabled || this.options.readonly)
        {
            logWarn(`${method}() ignored: component is ${
                this.options.disabled ? "disabled" : "readonly"}`);
            return true;
        }

        return false;
    }

    private announce(message: string): void
    {
        if (!this.liveRegionEl) { return; }
        this.liveRegionEl.textContent = "";

        requestAnimationFrame(() =>
        {
            this.liveRegionEl.textContent = message;
        });
    }

    private clearTimers(): void
    {
        if (this.debounceTimer) { clearTimeout(this.debounceTimer); }
    }
}

// ============================================================================
// FACTORY
// ============================================================================

export function createPeoplePicker(
    containerId: string,
    options?: PeoplePickerOptions): PeoplePickerHandle
{
    const instance = new PeoplePicker(options || {});
    instance.show(containerId);
    return instance;
}

// ============================================================================
// WINDOW EXPORTS
// ============================================================================

if (typeof window !== "undefined")
{
    window["createPeoplePicker"] = createPeoplePicker;
}
