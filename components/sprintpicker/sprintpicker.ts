/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: SprintPicker
 * 📜 PURPOSE: Agile sprint selector with list view and calendar view, computed
 *    from anchor date, sprint length, and week start day configuration.
 * 🔗 RELATES: [[EnterpriseTheme]], [[CustomComponents]], [[DatePicker]]
 * ⚡ FLOW: [Consumer App] -> [createSprintPicker()] -> [DOM input + dropdown]
 * ----------------------------------------------------------------------------
 */

// ============================================================================
// INTERFACES
// ============================================================================

/**
 * Sprint naming mode: built-in modes or a custom callback.
 */
export type SprintNaming =
    | "sprint"
    | "short"
    | "monthly"
    | ((index: number, startDate: Date, endDate: Date) => string);

/**
 * View mode for the dropdown.
 */
export type SprintViewMode = "list" | "calendar";

/**
 * Represents a computed sprint.
 */
export interface SprintInfo
{
    /** Zero-based sprint ordinal. */
    index: number;
    /** Display label produced by the naming strategy. */
    name: string;
    /** First working day of the sprint (inclusive). */
    startDate: Date;
    /** Last working day of the sprint (inclusive). */
    endDate: Date;
}

/**
 * Represents a selected sprint value.
 */
export interface SprintValue
{
    /** Zero-based sprint ordinal. */
    sprintIndex: number;
    /** Display label produced by the naming strategy. */
    sprintName: string;
    /** First working day of the sprint (inclusive). */
    startDate: Date;
    /** Last working day of the sprint (inclusive). */
    endDate: Date;
    /** Resolved date based on start/end mode. */
    date: Date;
}

/**
 * Configuration options for SprintPicker.
 */
export interface SprintPickerOptions
{
    /**
     * First sprint start date; must fall on weekStartDay. A date-only
     * string such as "2026-01-05" is that calendar day in local time.
     */
    anchorDate: Date | string;
    /** Sprint duration in weeks (1–8). Default: 2. */
    sprintLength?: number;
    /** Week start day (0 = Sun, 1 = Mon, …). Default: 1 (Monday). */
    weekStartDay?: number;
    /** Determines whether the resolved date is the first or last day of the sprint. */
    mode?: "start" | "end";
    /** Maximum sprints to pre-compute. Default: 26. */
    maxSprints?: number;
    /** Naming strategy for sprint labels. */
    sprintNaming?: SprintNaming;
    /** Initial dropdown view mode. Default: "list". */
    viewMode?: SprintViewMode;
    /** Size variant for the input and dropdown. */
    size?: "sm" | "md" | "lg";
    /** When true, the component is disabled. */
    disabled?: boolean;
    /** When true, input is not editable. */
    readonly?: boolean;
    /** Input placeholder text. */
    placeholder?: string;
    /**
     * Initial sprint value. Provided for the DynamicFormSwitcher
     * field-capable component convention (AGENTS.md). Applied by
     * calling `setValue(value)` once the picker has built its
     * internal sprint list.
     */
    value?: SprintValue | null;
    /** Fires when the user clicks or presses Enter on a sprint. */
    onSelect?: (value: SprintValue) => void;
    /** Fires on any value change including programmatic setValue calls. */
    onChange?: (value: SprintValue | null) => void;
    /** Fires when the dropdown opens. */
    onOpen?: () => void;
    /** Fires when the dropdown closes. */
    onClose?: () => void;
    /** Override map keyed by action name; merged with DEFAULT_KEY_BINDINGS. */
    keyBindings?: Partial<Record<string, string>>;
}

// ============================================================================
// CONSTANTS
// ============================================================================

// Console message prefix for DevTools filtering
const LOG_PREFIX = "[SprintPicker]";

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

// Estimated dropdown height in pixels before the browser has painted it
const DROPDOWN_FALLBACK_HEIGHT = 350;

// Minimum dropdown width to prevent list items from wrapping
const MIN_DROPDOWN_WIDTH = 320;

// Visual gap in pixels between the input bottom edge and the dropdown
const DROPDOWN_GAP_PX = 2;

// Sprint end-date lands on Friday; offset from next-sprint-start is 3 weekend days
const SPRINT_END_OFFSET_DAYS = 3;

// Calendar grid has 7 columns — one per weekday — for arrow-key navigation
const CALENDAR_COLS = 7;

// 8-color cycling palette for sprint band overlays in the calendar view
const SPRINT_COLORS: string[] = [
    "#4dabf7", "#51cf66", "#fcc419", "#ff8787",
    "#845ef7", "#22b8cf", "#ff922b", "#f06595"
];

// Three-letter English month abbreviations for calendar display
const SHORT_MONTH_NAMES: string[] = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

// Two-letter weekday abbreviations starting at Sunday
const WEEKDAY_HEADERS: string[] = [
    "Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"
];

// Default keyboard shortcuts per KEYBOARD.md — consumers can override via keyBindings option
const DEFAULT_KEY_BINDINGS: Record<string, string> =
{
    open: "ArrowDown",
    escape: "Escape",
    up: "ArrowUp",
    down: "ArrowDown",
    left: "ArrowLeft",
    right: "ArrowRight",
    select: "Enter",
    selectSpace: " ",
    toggleView: "v",
    prevMonth: "PageUp",
    nextMonth: "PageDown",
    home: "Home",
    end: "End",
};

// Monotonic counter for generating unique DOM IDs across multiple SprintPicker instances
let instanceCounter = 0;

// ============================================================================
// PRIVATE HELPERS — DOM
// ============================================================================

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

function setAttr(el: HTMLElement, name: string, value: string): void
{
    el.setAttribute(name, value);
}

// ============================================================================
// PRIVATE HELPERS — DATE UTILITIES
// ============================================================================

function addDays(d: Date, days: number): Date
{
    const result = new Date(d.getTime());
    result.setDate(result.getDate() + days);
    return result;
}

function isSameDay(a: Date, b: Date): boolean
{
    return a.getFullYear() === b.getFullYear()
        && a.getMonth() === b.getMonth()
        && a.getDate() === b.getDate();
}

function formatShortDate(d: Date): string
{
    return `${SHORT_MONTH_NAMES[d.getMonth()]} ${d.getDate()}`;
}

function formatDateRange(start: Date, end: Date): string
{
    return `${formatShortDate(start)} – ${formatShortDate(end)}`;
}

function daysInMonth(year: number, month: number): number
{
    return new Date(year, month + 1, 0).getDate();
}

/** A date-only ISO string, such as "2026-01-05". */
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * The anchor as local midnight of its calendar day. A date-only string
 * names a calendar day, so it is read as one. `new Date("2026-01-05")`
 * would read it as UTC midnight, which is January 4 west of UTC.
 */
function parseAnchorDate(input: Date | string): Date
{
    if (input instanceof Date)
    {
        return new Date(
            input.getFullYear(), input.getMonth(), input.getDate()
        );
    }
    const dateOnly = DATE_ONLY.exec(input);
    if (dateOnly)
    {
        return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
    }
    const d = new Date(input);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

// ============================================================================
// PRIVATE HELPERS — SPRINT COMPUTATION
// ============================================================================

function computeSprintName(
    naming: SprintNaming,
    index: number,
    startDate: Date,
    endDate: Date
): string
{
    if (typeof naming === "function")
    {
        return naming(index, startDate, endDate);
    }
    const num = index + 1;
    switch (naming)
    {
        case "short":
            return `S${num}`;
        case "monthly":
            return `${SHORT_MONTH_NAMES[startDate.getMonth()]} Sprint ${num}`;
        default:
            return `Sprint ${num}`;
    }
}

function computeSprints(
    anchor: Date,
    sprintLength: number,
    maxSprints: number,
    naming: SprintNaming
): SprintInfo[]
{
    const sprints: SprintInfo[] = [];
    const sprintDays = sprintLength * 7;

    for (let i = 0; i < maxSprints; i++)
    {
        const startDate = addDays(anchor, i * sprintDays);
        const endDate = addDays(startDate, sprintDays - SPRINT_END_OFFSET_DAYS);
        const name = computeSprintName(naming, i, startDate, endDate);
        sprints.push({ index: i, name, startDate, endDate });
    }
    return sprints;
}

// ============================================================================
// PRIVATE HELPERS — CALENDAR GRID
// ============================================================================

/**
 * Returns ordered weekday headers for the configured week start day.
 */
function getWeekdayHeaders(weekStartDay: number): string[]
{
    const headers: string[] = [];
    for (let i = 0; i < 7; i++)
    {
        headers.push(WEEKDAY_HEADERS[(weekStartDay + i) % 7]);
    }
    return headers;
}

/**
 * Returns the grid start date (first cell of the month grid).
 */
function getGridStartDate(year: number, month: number, weekStartDay: number): Date
{
    const firstOfMonth = new Date(year, month, 1);
    const dayOfWeek = firstOfMonth.getDay();
    const offset = (dayOfWeek - weekStartDay + 7) % 7;
    return addDays(firstOfMonth, -offset);
}

// ============================================================================
// PUBLIC API
// ============================================================================

// @entrypoint
/**
 * SprintPicker renders an agile sprint selector with list and calendar views.
 *
 * @example
 * const picker = new SprintPicker("sprint-container", {
 *     anchorDate: new Date(2026, 0, 5),
 *     sprintLength: 2
 * });
 */
/**
 * The SprintPicker surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here. Adding
 * one to the class does NOT add it here, which is the point — a new
 * method is API when somebody writes it into this interface.
 */
export interface SprintPickerHandle
{
    getValue(): SprintValue | null;
    setValue(value: SprintValue | null): void;
    getFormattedValue(): string;
    open(): void;
    close(): void;
    enable(): void;
    disable(): void;
    setReadonly(flag: boolean): void;
    setMode(mode: "start" | "end"): void;
    setSprintLength(weeks: number): void;
    setAnchorDate(date: Date | string): void;
    getSprintAtDate(date: Date): SprintInfo | null;
    getSprints(): SprintInfo[];
    destroy(): void;
}

export class SprintPicker implements SprintPickerHandle
{
    private readonly containerId: string;
    private readonly instanceId: string;
    private options: SprintPickerOptions;

    // State
    private sprints: SprintInfo[] = [];
    private selectedValue: SprintValue | null = null;
    private currentView: SprintViewMode;
    private calendarMonth: number;
    private calendarYear: number;
    private isOpen = false;
    private focusedListIndex = 0;

    // DOM references
    private wrapperEl: HTMLElement | null = null;
    private inputEl: HTMLInputElement | null = null;
    private dropdownEl: HTMLElement | null = null;
    private liveRegionEl: HTMLElement | null = null;

    // Bound event handlers
    private readonly boundOnDocumentClick: (e: MouseEvent) => void;
    private readonly boundOnInputKeydown: (e: KeyboardEvent) => void;
    private readonly boundOnDropdownKeydown: (e: KeyboardEvent) => void;

    constructor(containerId: string, options: SprintPickerOptions)
    {
        instanceCounter++;
        this.instanceId = `sprintpicker-${instanceCounter}`;
        this.containerId = containerId;

        this.options = {
            sprintLength: 2,
            weekStartDay: 1,
            mode: "start",
            maxSprints: 26,
            sprintNaming: "sprint",
            viewMode: "list",
            size: "md",
            disabled: false,
            readonly: false,
            placeholder: "Select sprint…",
            ...options,
        };

        this.currentView = this.options.viewMode ?? "list";
        const anchor = parseAnchorDate(this.options.anchorDate);
        this.calendarMonth = anchor.getMonth();
        this.calendarYear = anchor.getFullYear();

        this.computeAllSprints();

        this.boundOnDocumentClick = (e) => this.onDocumentClick(e);
        this.boundOnInputKeydown = (e) => this.onInputKeydown(e);
        this.boundOnDropdownKeydown = (e) => this.onDropdownKeydown(e);

        this.render();
        if (options.value !== undefined && options.value !== null)
        {
            this.setValue(options.value);
        }
        logInfo("Initialised:", this.instanceId);
    }

    // ========================================================================
    // PUBLIC METHODS
    // ========================================================================

    /** Returns a defensive copy of the current selection, or null. */
    public getValue(): SprintValue | null
    {
        return this.selectedValue ? { ...this.selectedValue } : null;
    }

    /** Programmatically sets the selected value and fires onChange. */
    public setValue(value: SprintValue | null): void
    {
        this.selectedValue = value ? { ...value } : null;
        this.updateInput();
        this.options.onChange?.(this.getValue());
    }

    /** Returns the display label (e.g. "Sprint 1 (Jan 5 – Jan 16)") or empty string. */
    public getFormattedValue(): string
    {
        if (!this.selectedValue)
        {
            return "";
        }
        return `${this.selectedValue.sprintName} (${formatDateRange(
            this.selectedValue.startDate,
            this.selectedValue.endDate
        )})`;
    }

    /** Opens the dropdown programmatically. */
    public open(): void
    {
        this.showDropdown();
    }

    /** Closes the dropdown programmatically. */
    public close(): void
    {
        this.hideDropdown();
    }

    /** Enables the component and restores interactivity. */
    public enable(): void
    {
        this.options.disabled = false;
        this.wrapperEl?.classList.remove("sprintpicker-disabled");
        this.wrapperEl?.removeAttribute("aria-disabled");
        if (this.inputEl)
        {
            this.inputEl.disabled = false;
        }
    }

    /** Disables the component and closes any open dropdown. */
    public disable(): void
    {
        this.options.disabled = true;
        this.hideDropdown();
        this.wrapperEl?.classList.add("sprintpicker-disabled");
        this.wrapperEl?.setAttribute("aria-disabled", "true");
        if (this.inputEl)
        {
            this.inputEl.disabled = true;
        }
    }

    /** Toggles read-only mode on the input. */
    public setReadonly(flag: boolean): void
    {
        this.options.readonly = flag;
        if (this.inputEl)
        {
            this.inputEl.readOnly = flag;
        }
    }

    /** Switches start/end mode and recomputes the resolved date. */
    public setMode(mode: "start" | "end"): void
    {
        this.options.mode = mode;
        if (this.selectedValue)
        {
            this.selectedValue.date = mode === "start"
                ? new Date(this.selectedValue.startDate.getTime())
                : new Date(this.selectedValue.endDate.getTime());
            this.updateInput();
            this.options.onChange?.(this.getValue());
        }
    }

    /** Updates sprint duration (1–8 weeks) and recomputes all sprints. */
    public setSprintLength(weeks: number): void
    {
        this.options.sprintLength = Math.max(1, Math.min(8, weeks));
        this.computeAllSprints();
        if (this.isOpen)
        {
            this.renderDropdownContent();
        }
    }

    /** Changes the sprint anchor date and recomputes all sprints. */
    public setAnchorDate(date: Date | string): void
    {
        this.options.anchorDate = date;
        this.computeAllSprints();
        if (this.isOpen)
        {
            this.renderDropdownContent();
        }
    }

    /** Returns the sprint that contains the given date, or null. */
    public getSprintAtDate(date: Date): SprintInfo | null
    {
        const sprint = this.findSprintForDate(date);
        return sprint ? { ...sprint } : null;
    }

    /** Returns defensive copies of all computed sprints. */
    public getSprints(): SprintInfo[]
    {
        return this.sprints.map(s => ({ ...s }));
    }

    /** Removes all DOM elements and event listeners. */
    public destroy(): void
    {
        document.removeEventListener("pointerdown", this.boundOnDocumentClick);
        if (this.dropdownEl && this.dropdownEl.parentNode)
        {
            this.dropdownEl.parentNode.removeChild(this.dropdownEl);
        }
        if (this.liveRegionEl && this.liveRegionEl.parentNode)
        {
            this.liveRegionEl.parentNode.removeChild(this.liveRegionEl);
        }
        const container = document.getElementById(this.containerId);
        if (container)
        {
            container.replaceChildren();
        }
        logInfo("Destroyed:", this.instanceId);
    }

    // ========================================================================
    // PRIVATE — SPRINT COMPUTATION
    // ========================================================================

    private computeAllSprints(): void
    {
        const anchor = parseAnchorDate(this.options.anchorDate);
        this.sprints = computeSprints(
            anchor,
            this.options.sprintLength!,
            this.options.maxSprints!,
            this.options.sprintNaming!
        );
    }

    // ========================================================================
    // PRIVATE — RENDER
    // ========================================================================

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

        this.wrapperEl = createElement("div", ["sprintpicker"]);
        this.applySizeClass();
        this.applyDisabledClass();

        this.buildInputGroup();
        this.buildLiveRegion();
        this.buildDropdown();

        container.appendChild(this.wrapperEl);
        document.addEventListener("pointerdown", this.boundOnDocumentClick);
    }

    private applySizeClass(): void
    {
        if (!this.wrapperEl)
        {
            return;
        }
        if (this.options.size === "sm")
        {
            this.wrapperEl.classList.add("sprintpicker-sm");
        }
        else if (this.options.size === "lg")
        {
            this.wrapperEl.classList.add("sprintpicker-lg");
        }
    }

    private applyDisabledClass(): void
    {
        if (this.options.disabled && this.wrapperEl)
        {
            this.wrapperEl.classList.add("sprintpicker-disabled");
            this.wrapperEl.setAttribute("aria-disabled", "true");
        }
    }

    // ========================================================================
    // PRIVATE — INPUT GROUP
    // ========================================================================

    private buildInputGroup(): void
    {
        if (!this.wrapperEl)
        {
            return;
        }
        const group = createElement("div", ["input-group"]);
        this.inputEl = document.createElement("input");
        this.inputEl.type = "text";
        this.inputEl.className = "form-control sprintpicker-input";
        this.inputEl.readOnly = true;
        this.inputEl.placeholder = this.options.placeholder ?? "Select sprint…";
        this.inputEl.disabled = this.options.disabled ?? false;
        setAttr(this.inputEl, "role", "combobox");
        setAttr(this.inputEl, "aria-expanded", "false");
        setAttr(this.inputEl, "aria-haspopup", "listbox");
        setAttr(this.inputEl, "aria-label", "Sprint picker");
        setAttr(this.inputEl, "id", this.instanceId + "-input");

        this.inputEl.addEventListener("keydown", this.boundOnInputKeydown);
        this.inputEl.addEventListener("click", () => this.toggleDropdown());

        const toggleBtn = createElement("button", [
            "btn", "btn-outline-secondary", "sprintpicker-toggle"
        ]);
        setAttr(toggleBtn, "type", "button");
        setAttr(toggleBtn, "aria-label", "Toggle sprint picker");
        setAttr(toggleBtn, "tabindex", "-1");
        toggleBtn.textContent = "\u25BC";
        toggleBtn.addEventListener("click", () => this.toggleDropdown());

        group.appendChild(this.inputEl);
        group.appendChild(toggleBtn);
        this.wrapperEl.appendChild(group);

        this.updateInput();
    }

    private buildLiveRegion(): void
    {
        this.liveRegionEl = createElement("div", []);
        setAttr(this.liveRegionEl, "role", "status");
        setAttr(this.liveRegionEl, "aria-live", "polite");
        setAttr(this.liveRegionEl, "aria-atomic", "true");
        this.liveRegionEl.style.position = "absolute";
        this.liveRegionEl.style.width = "1px";
        this.liveRegionEl.style.height = "1px";
        this.liveRegionEl.style.overflow = "hidden";
        this.liveRegionEl.style.clip = "rect(0,0,0,0)";
        document.body.appendChild(this.liveRegionEl);
    }

    // ========================================================================
    // PRIVATE — DROPDOWN
    // ========================================================================

    private buildDropdown(): void
    {
        this.dropdownEl = createElement("div", ["sprintpicker-dropdown"]);
        this.dropdownEl.style.display = "none";
        this.dropdownEl.style.position = "fixed";
        setAttr(this.dropdownEl, "role", "listbox");
        setAttr(this.dropdownEl, "id", this.instanceId + "-dropdown");
        this.dropdownEl.addEventListener("keydown", this.boundOnDropdownKeydown);
        document.body.appendChild(this.dropdownEl);
    }

    private renderDropdownContent(): void
    {
        if (!this.dropdownEl)
        {
            return;
        }
        this.dropdownEl.replaceChildren();
        this.buildDropdownHeader();

        if (this.currentView === "list")
        {
            this.buildListView();
        }
        else
        {
            this.buildCalendarView();
        }
    }

    // ========================================================================
    // PRIVATE — DROPDOWN HEADER
    // ========================================================================

    private buildDropdownHeader(): void
    {
        if (!this.dropdownEl)
        {
            return;
        }
        const header = createElement("div", ["sprintpicker-header"]);

        const label = createElement("span", ["sprintpicker-header-label"]);
        label.textContent = `${this.sprints.length} Sprints`;

        const toggleBtn = createElement("button", [
            "sprintpicker-view-toggle"
        ]);
        setAttr(toggleBtn, "type", "button");
        setAttr(toggleBtn, "aria-label", "Toggle view mode");
        toggleBtn.textContent = this.currentView === "list"
            ? "\u{1F4C5}" : "\u{1F4CB}";
        toggleBtn.addEventListener("click", () => this.toggleViewMode());

        header.appendChild(label);
        header.appendChild(toggleBtn);
        this.dropdownEl.appendChild(header);
    }

    // ========================================================================
    // PRIVATE — LIST VIEW
    // ========================================================================

    private buildListView(): void
    {
        if (!this.dropdownEl)
        {
            return;
        }
        const list = createElement("div", ["sprintpicker-list"]);
        // Canvas anchors name this region rather than counting it (ADR-162).
        list.setAttribute("data-dui-region", "sprintpicker:list");
        setAttr(list, "role", "listbox");

        for (const sprint of this.sprints)
        {
            list.appendChild(this.buildListItem(sprint));
        }
        this.dropdownEl.appendChild(list);
    }

    private buildListItem(sprint: SprintInfo): HTMLElement
    {
        const item = createElement("div", ["sprintpicker-list-item"]);
        setAttr(item, "role", "option");
        setAttr(item, "tabindex", "-1");
        setAttr(item, "data-index", String(sprint.index));
        setAttr(item, "aria-label",
            `${sprint.name}, ${formatDateRange(sprint.startDate, sprint.endDate)}`
        );

        const colorIdx = sprint.index % SPRINT_COLORS.length;
        item.style.borderLeftColor = SPRINT_COLORS[colorIdx];

        const isSelected = this.selectedValue?.sprintIndex === sprint.index;
        if (isSelected)
        {
            item.classList.add("sprintpicker-list-item-selected");
        }

        const nameEl = createElement("span", ["sprintpicker-list-item-name"]);
        nameEl.textContent = sprint.name;

        const dateEl = createElement("span", ["sprintpicker-list-item-dates"]);
        dateEl.textContent = formatDateRange(sprint.startDate, sprint.endDate);

        item.appendChild(nameEl);
        item.appendChild(dateEl);
        item.addEventListener("click", () => this.selectSprint(sprint));

        return item;
    }

    // ========================================================================
    // PRIVATE — CALENDAR VIEW
    // ========================================================================

    private buildCalendarView(): void
    {
        if (!this.dropdownEl)
        {
            return;
        }
        const calWrap = createElement("div", ["sprintpicker-calendar"]);
        calWrap.appendChild(this.buildCalendarHeader());
        calWrap.appendChild(this.buildCalendarGrid());
        calWrap.appendChild(this.buildCalendarLegend());
        this.dropdownEl.appendChild(calWrap);
    }

    private buildCalendarHeader(): HTMLElement
    {
        const header = createElement("div", ["sprintpicker-calendar-header"]);

        const prevBtn = createElement("button", ["sprintpicker-calendar-nav"], "\u25C0");
        setAttr(prevBtn, "type", "button");
        setAttr(prevBtn, "aria-label", "Previous month");
        setAttr(prevBtn, "tabindex", "-1");
        prevBtn.addEventListener("click", () => this.navigateCalendar(-1));

        const label = createElement("span", ["sprintpicker-calendar-label"]);
        label.textContent =
            `${SHORT_MONTH_NAMES[this.calendarMonth]} ${this.calendarYear}`;

        const nextBtn = createElement("button", ["sprintpicker-calendar-nav"], "\u25B6");
        setAttr(nextBtn, "type", "button");
        setAttr(nextBtn, "aria-label", "Next month");
        setAttr(nextBtn, "tabindex", "-1");
        nextBtn.addEventListener("click", () => this.navigateCalendar(1));

        header.appendChild(prevBtn);
        header.appendChild(label);
        header.appendChild(nextBtn);
        return header;
    }

    private buildCalendarGrid(): HTMLElement
    {
        const table = document.createElement("table");
        table.className = "sprintpicker-calendar-grid";
        table.appendChild(this.buildCalendarWeekdayRow());
        this.appendCalendarDayRows(table);
        return table;
    }

    private buildCalendarWeekdayRow(): HTMLElement
    {
        const thead = document.createElement("thead");
        const tr = document.createElement("tr");
        const headers = getWeekdayHeaders(this.options.weekStartDay!);
        for (const hdr of headers)
        {
            const th = document.createElement("th");
            th.className = "sprintpicker-calendar-weekday";
            th.textContent = hdr;
            tr.appendChild(th);
        }
        thead.appendChild(tr);
        return thead;
    }

    private appendCalendarDayRows(table: HTMLElement): void
    {
        const tbody = document.createElement("tbody");
        const gridStart = getGridStartDate(
            this.calendarYear, this.calendarMonth, this.options.weekStartDay!
        );

        for (let row = 0; row < 6; row++)
        {
            const tr = document.createElement("tr");
            for (let col = 0; col < 7; col++)
            {
                const cellDate = addDays(gridStart, row * 7 + col);
                tr.appendChild(this.buildCalendarDayCell(cellDate));
            }
            tbody.appendChild(tr);
        }
        table.appendChild(tbody);
    }

    private buildCalendarDayCell(date: Date): HTMLElement
    {
        const td = document.createElement("td");
        td.className = "sprintpicker-calendar-day";

        const isOutside = date.getMonth() !== this.calendarMonth;
        if (isOutside)
        {
            td.classList.add("sprintpicker-calendar-day-outside");
        }

        const sprint = this.findSprintForDate(date);
        if (sprint)
        {
            this.applySprintBand(td, date, sprint);
        }

        this.applySelectedState(td, date);

        const btn = createElement("button", ["sprintpicker-calendar-day-num"]);
        setAttr(btn, "type", "button");
        setAttr(btn, "tabindex", "-1");
        btn.textContent = String(date.getDate());
        setAttr(btn, "aria-label",
            `${SHORT_MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`
        );
        setAttr(btn, "data-date", date.toISOString().slice(0, 10));
        btn.addEventListener("click", () => this.selectDateInCalendar(date));

        td.appendChild(btn);
        return td;
    }

    private applySprintBand(
        td: HTMLElement, date: Date, sprint: SprintInfo
    ): void
    {
        const colorIdx = sprint.index % SPRINT_COLORS.length;
        const band = createElement("div", ["sprintpicker-calendar-day-band"]);
        band.style.backgroundColor = SPRINT_COLORS[colorIdx];
        band.style.borderColor = SPRINT_COLORS[colorIdx];

        if (isSameDay(date, sprint.startDate))
        {
            td.classList.add("sprintpicker-calendar-day-sprint-start");
        }
        if (isSameDay(date, sprint.endDate))
        {
            td.classList.add("sprintpicker-calendar-day-sprint-end");
        }

        td.appendChild(band);
    }

    private applySelectedState(td: HTMLElement, date: Date): void
    {
        if (!this.selectedValue)
        {
            return;
        }
        const selStart = this.selectedValue.startDate;
        const selEnd = this.selectedValue.endDate;
        if (date >= selStart && date <= selEnd)
        {
            td.classList.add("sprintpicker-calendar-day-selected");
        }
    }

    private buildCalendarLegend(): HTMLElement
    {
        const legend = createElement("div", ["sprintpicker-legend"]);
        const visibleSprints = this.getVisibleSprints();

        for (const sprint of visibleSprints)
        {
            const item = createElement("div", ["sprintpicker-legend-item"]);
            const swatch = createElement("span", ["sprintpicker-legend-swatch"]);
            const colorIdx = sprint.index % SPRINT_COLORS.length;
            swatch.style.backgroundColor = SPRINT_COLORS[colorIdx];
            const nameEl = createElement("span", [], sprint.name);
            item.appendChild(swatch);
            item.appendChild(nameEl);
            legend.appendChild(item);
        }
        return legend;
    }

    // ========================================================================
    // PRIVATE — SPRINT LOOKUP
    // ========================================================================

    private findSprintForDate(date: Date): SprintInfo | null
    {
        for (const sprint of this.sprints)
        {
            if (date >= sprint.startDate && date <= sprint.endDate)
            {
                return sprint;
            }
        }
        return null;
    }

    private getVisibleSprints(): SprintInfo[]
    {
        const monthStart = new Date(this.calendarYear, this.calendarMonth, 1);
        const monthEnd = new Date(
            this.calendarYear, this.calendarMonth,
            daysInMonth(this.calendarYear, this.calendarMonth)
        );
        return this.sprints.filter(s =>
            s.endDate >= monthStart && s.startDate <= monthEnd
        );
    }

    // ========================================================================
    // PRIVATE — SELECTION
    // ========================================================================

    private selectSprint(sprint: SprintInfo): void
    {
        const mode = this.options.mode ?? "start";
        const date = mode === "start"
            ? new Date(sprint.startDate.getTime())
            : new Date(sprint.endDate.getTime());

        this.selectedValue = {
            sprintIndex: sprint.index,
            sprintName: sprint.name,
            startDate: new Date(sprint.startDate.getTime()),
            endDate: new Date(sprint.endDate.getTime()),
            date,
        };

        this.updateInput();
        this.hideDropdown();
        this.announceSelection();
        this.options.onSelect?.(this.getValue()!);
        this.options.onChange?.(this.getValue());
        logInfo("Selected:", sprint.name);
    }

    private selectDateInCalendar(date: Date): void
    {
        const sprint = this.findSprintForDate(date);
        if (sprint)
        {
            this.selectSprint(sprint);
        }
    }

    // ========================================================================
    // PRIVATE — INPUT UPDATE
    // ========================================================================

    private updateInput(): void
    {
        if (!this.inputEl)
        {
            return;
        }
        if (this.selectedValue)
        {
            this.inputEl.value = `${this.selectedValue.sprintName} (${formatDateRange(
                this.selectedValue.startDate,
                this.selectedValue.endDate
            )})`;
        }
        else
        {
            this.inputEl.value = "";
        }
    }

    private announceSelection(): void
    {
        if (!this.liveRegionEl || !this.selectedValue)
        {
            return;
        }
        this.liveRegionEl.textContent =
            `Selected ${this.selectedValue.sprintName}`;
    }

    // ========================================================================
    // PRIVATE — DROPDOWN VISIBILITY
    // ========================================================================

    private toggleDropdown(): void
    {
        if (this.options.disabled || this.options.readonly)
        {
            return;
        }
        if (this.isOpen)
        {
            this.hideDropdown();
        }
        else
        {
            this.showDropdown();
        }
    }

    private showDropdown(): void
    {
        if (this.isOpen || this.options.disabled)
        {
            return;
        }
        this.isOpen = true;
        this.renderDropdownContent();
        this.positionDropdown();

        if (this.dropdownEl)
        {
            this.dropdownEl.style.display = "block";
        }
        if (this.inputEl)
        {
            setAttr(this.inputEl, "aria-expanded", "true");
        }

        this.focusFirstItem();
        this.options.onOpen?.();
        logInfo("Opened:", this.instanceId);
    }

    private hideDropdown(): void
    {
        if (!this.isOpen)
        {
            return;
        }
        this.isOpen = false;

        if (this.dropdownEl)
        {
            this.dropdownEl.style.display = "none";
        }
        if (this.inputEl)
        {
            setAttr(this.inputEl, "aria-expanded", "false");
            this.inputEl.focus();
        }

        this.options.onClose?.();
        logInfo("Closed:", this.instanceId);
    }

    // ========================================================================
    // PRIVATE — POSITIONING
    // ========================================================================

    private positionDropdown(): void
    {
        if (!this.inputEl || !this.dropdownEl)
        {
            return;
        }
        const rect = this.inputEl.getBoundingClientRect();
        const dropH = this.dropdownEl.offsetHeight || DROPDOWN_FALLBACK_HEIGHT;
        const spaceBelow = window.innerHeight - rect.bottom;
        const showAbove = spaceBelow < dropH && rect.top > dropH;

        this.dropdownEl.style.left = `${rect.left}px`;
        this.dropdownEl.style.width =
            `${Math.max(rect.width, MIN_DROPDOWN_WIDTH)}px`;

        if (showAbove)
        {
            this.dropdownEl.style.top = `${rect.top - dropH}px`;
        }
        else
        {
            this.dropdownEl.style.top = `${rect.bottom + DROPDOWN_GAP_PX}px`;
        }
    }

    // ========================================================================
    // PRIVATE — VIEW TOGGLE
    // ========================================================================

    private toggleViewMode(): void
    {
        this.currentView = this.currentView === "list" ? "calendar" : "list";
        this.renderDropdownContent();
        this.focusFirstItem();
    }

    // ========================================================================
    // PRIVATE — CALENDAR NAVIGATION
    // ========================================================================

    private navigateCalendar(delta: number): void
    {
        this.calendarMonth += delta;
        if (this.calendarMonth > 11)
        {
            this.calendarMonth = 0;
            this.calendarYear++;
        }
        else if (this.calendarMonth < 0)
        {
            this.calendarMonth = 11;
            this.calendarYear--;
        }
        this.renderDropdownContent();
    }

    // ========================================================================
    // PRIVATE — KEYBOARD FOCUS
    // ========================================================================

    private focusFirstItem(): void
    {
        if (this.currentView === "list")
        {
            this.focusListItem(0);
        }
        else
        {
            this.focusFirstCalendarDay();
        }
    }

    private focusListItem(index: number): void
    {
        if (!this.dropdownEl)
        {
            return;
        }
        const items = this.dropdownEl.querySelectorAll<HTMLElement>(
            ".sprintpicker-list-item"
        );
        if (items.length === 0)
        {
            return;
        }
        const clampedIdx = Math.max(0, Math.min(items.length - 1, index));
        this.focusedListIndex = clampedIdx;
        items[clampedIdx].focus();
    }

    private focusFirstCalendarDay(): void
    {
        if (!this.dropdownEl)
        {
            return;
        }
        const firstBtn = this.dropdownEl.querySelector<HTMLElement>(
            ".sprintpicker-calendar-day-num"
        );
        firstBtn?.focus();
    }

    private focusCalendarDayByOffset(offset: number): void
    {
        if (!this.dropdownEl)
        {
            return;
        }
        const cells = Array.from(
            this.dropdownEl.querySelectorAll<HTMLElement>(
                ".sprintpicker-calendar-day-num"
            )
        );
        if (cells.length === 0)
        {
            return;
        }
        const active = document.activeElement as HTMLElement;
        const currentIdx = cells.indexOf(active);
        const nextIdx = Math.max(0, Math.min(cells.length - 1, currentIdx + offset));
        cells[nextIdx].focus();
    }

    // ========================================================================
    // PRIVATE — KEY BINDING HELPERS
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
    // PRIVATE — EVENT HANDLERS
    // ========================================================================

    private onDocumentClick(e: MouseEvent): void
    {
        if (!this.isOpen)
        {
            return;
        }
        if (!document.contains(e.target as Node))
        {
            return;
        }
        const inWrapper = this.wrapperEl?.contains(e.target as Node);
        const inDropdown = this.dropdownEl?.contains(e.target as Node);
        if (!inWrapper && !inDropdown)
        {
            this.hideDropdown();
        }
    }

    private onInputKeydown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (this.options.disabled)
        {
            return;
        }
        if (this.matchesKeyCombo(e, "open") && !this.isOpen)
        {
            e.preventDefault();
            this.showDropdown();
        }
        else if (this.matchesKeyCombo(e, "escape") && this.isOpen)
        {
            e.preventDefault();
            this.hideDropdown();
        }
    }

    private onDropdownKeydown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (this.matchesKeyCombo(e, "escape"))
        {
            e.preventDefault();
            this.hideDropdown();
            return;
        }
        if (this.matchesKeyCombo(e, "toggleView"))
        {
            e.preventDefault();
            this.toggleViewMode();
            return;
        }

        if (this.currentView === "list")
        {
            this.handleListKeydown(e);
        }
        else
        {
            this.handleCalendarKeydown(e);
        }
    }

    private handleListKeydown(e: KeyboardEvent): void
    {
        if (this.matchesKeyCombo(e, "up"))
        {
            e.preventDefault();
            this.focusListItem(this.focusedListIndex - 1);
            return;
        }
        if (this.matchesKeyCombo(e, "down"))
        {
            e.preventDefault();
            this.focusListItem(this.focusedListIndex + 1);
            return;
        }
        if (this.matchesKeyCombo(e, "home"))
        {
            e.preventDefault();
            this.focusListItem(0);
            return;
        }
        if (this.matchesKeyCombo(e, "end"))
        {
            e.preventDefault();
            this.focusListItem(this.sprints.length - 1);
            return;
        }
        if (this.matchesSelectKey(e))
        {
            e.preventDefault();
            this.selectFocusedListItem();
        }
    }

    private handleCalendarKeydown(e: KeyboardEvent): void
    {
        if (this.matchesKeyCombo(e, "left"))
        {
            e.preventDefault();
            this.focusCalendarDayByOffset(-1);
            return;
        }
        if (this.matchesKeyCombo(e, "right"))
        {
            e.preventDefault();
            this.focusCalendarDayByOffset(1);
            return;
        }
        if (this.matchesKeyCombo(e, "up"))
        {
            e.preventDefault();
            this.focusCalendarDayByOffset(-CALENDAR_COLS);
            return;
        }
        if (this.matchesKeyCombo(e, "down"))
        {
            e.preventDefault();
            this.focusCalendarDayByOffset(CALENDAR_COLS);
            return;
        }
        if (this.matchesKeyCombo(e, "prevMonth"))
        {
            e.preventDefault();
            this.navigateCalendar(-1);
            return;
        }
        if (this.matchesKeyCombo(e, "nextMonth"))
        {
            e.preventDefault();
            this.navigateCalendar(1);
            return;
        }
        if (this.matchesSelectKey(e))
        {
            e.preventDefault();
            this.selectFocusedCalendarDay();
        }
    }

    private matchesSelectKey(e: KeyboardEvent): boolean
    {
        return this.matchesKeyCombo(e, "select")
            || this.matchesKeyCombo(e, "selectSpace");
    }

    private selectFocusedListItem(): void
    {
        if (this.focusedListIndex >= 0 && this.focusedListIndex < this.sprints.length)
        {
            this.selectSprint(this.sprints[this.focusedListIndex]);
        }
    }

    private selectFocusedCalendarDay(): void
    {
        const active = document.activeElement as HTMLElement;
        if (!active || !active.classList.contains("sprintpicker-calendar-day-num"))
        {
            return;
        }
        const dateStr = active.getAttribute("data-date");
        if (!dateStr)
        {
            return;
        }
        const parts = dateStr.split("-");
        const date = new Date(
            parseInt(parts[0], 10),
            parseInt(parts[1], 10) - 1,
            parseInt(parts[2], 10)
        );
        this.selectDateInCalendar(date);
    }
}

// ============================================================================
// CONVENIENCE FUNCTION
// ============================================================================

// @entrypoint
/**
 * Creates a SprintPicker in a single call.
 */
export function createSprintPicker(
    containerId: string,
    options: SprintPickerOptions
): SprintPickerHandle
{
    // ERR-2. AGENTS.md: a missing option throws, it does not
    // get a silent default. Absent means undefined, so an empty
    // array and a zero are present and pass.
    if (options.anchorDate === undefined)
    {
        throw new Error(
            `${LOG_PREFIX} options.anchorDate is required. `
            + "Pass it when creating the SprintPicker.");
    }

    return new SprintPicker(containerId, options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

if (typeof window !== "undefined")
{
    window["createSprintPicker"] = createSprintPicker;
}
