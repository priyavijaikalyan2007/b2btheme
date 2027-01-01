/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ⚓ COMPONENT: Ribbon
 * 📜 PURPOSE: Microsoft Office-style tabbed toolbar with adaptive groups,
 *    multi-level KeyTips, optional menu bar, Quick Access Toolbar, backstage
 *    panel, gallery controls, 13 control types, and configurable colours.
 * 🔗 RELATES: [[EnterpriseTheme]], [[Toolbar]], [[CommandPalette]], [[Sidebar]], [[NumberInput]]
 */

import type { NumberInputHandle, createNumberInput } from "../numberinput/numberinput";

// ============================================================================
// S1: TYPES, INTERFACES, CONSTANTS
// ============================================================================

/** Ribbon button size variant. */
export type RibbonButtonSize = "large" | "small" | "mini";

/** Ribbon control type discriminator. */
export type RibbonControlType =
    | "button" | "split-button" | "gallery" | "dropdown"
    | "input" | "color" | "number" | "checkbox" | "toggle"
    | "separator" | "row-break" | "label" | "custom";

/** Collapse stage for adaptive layout. */
export type RibbonCollapseStage =
    "full" | "medium" | "small" | "mini" | "overflow";

/** Gallery layout direction. */
export type RibbonGalleryLayout = "grid" | "list";

/** QAT position relative to tabs. */
export type RibbonQATPosition = "above" | "below";

// ── Control interfaces ──

export interface RibbonControlBase
{
    type: RibbonControlType;
    id: string;
    label?: string;
    icon?: string;
    tooltip?: string;
    size?: RibbonButtonSize;
    disabled?: boolean;
    hidden?: boolean;
    keyTip?: string;
    cssClass?: string;
}

export interface RibbonButton extends RibbonControlBase
{
    type: "button";
    toggle?: boolean;
    active?: boolean;
    onClick?: (btn: RibbonButton, active: boolean) => void;
}

export interface RibbonSplitMenuItem
{
    id: string;
    label: string;
    icon?: string;
    disabled?: boolean;
    /** Runs on a pick. `on` lists the ids of the split button's options that are checked. */
    onClick?: (item: RibbonSplitMenuItem, on: string[]) => void;
}

/** A checkbox in a split button's menu, such as "With comments". Each action receives the checked ones. */
export interface RibbonSplitOption
{
    id: string;
    label: string;
    checked?: boolean;
}

export interface RibbonSplitButton extends RibbonControlBase
{
    type: "split-button";
    toggle?: boolean;
    active?: boolean;
    menuItems: RibbonSplitMenuItem[];
    /**
     * The main part runs the menu item picked last, and shows its label and icon. The menu lists every item and
     * marks the current one. Cannot be combined with toggle.
     */
    rememberLast?: boolean;
    /** With rememberLast, the id of the menu item on the main part at first. Default: the first item. */
    primary?: string;
    /** Checkboxes after the menu items. A pick flips one, and each action receives the ids of the checked ones. */
    options?: RibbonSplitOption[];
    /** `on` lists the ids of the options that are checked. */
    onClick?: (btn: RibbonSplitButton, active: boolean, on: string[]) => void;
    /** Fires when the person flips an option. */
    onOptionChange?: (optionId: string, checked: boolean) => void;
}

export interface RibbonGalleryOption
{
    id: string;
    label: string;
    icon?: string;
    tooltip?: string;
    color?: string;
    /** HTML shown in the option. Needs DOMPurify loaded; without it the Ribbon throws. */
    preview?: string;
    disabled?: boolean;
}

export interface RibbonGallery extends RibbonControlBase
{
    type: "gallery";
    options: RibbonGalleryOption[];
    selectedId?: string;
    columns?: number;
    layout?: RibbonGalleryLayout;
    inlineCount?: number;
    onSelect?: (option: RibbonGalleryOption) => void;

    /** Convenience alias for `options` — array of gallery items. */
    galleryItems?: { id: string; icon?: string; label: string; tooltip?: string }[];
    /** Convenience alias for `columns` — grid column count (default 3). */
    galleryColumns?: number;
    /** Convenience callback — receives the selected item ID string. */
    onGallerySelect?: (itemId: string) => void;
}

export interface RibbonDropdown extends RibbonControlBase
{
    type: "dropdown";
    options: { value: string; label: string }[];
    value?: string;
    width?: string;
    onChange?: (value: string) => void;
}

export interface RibbonInput extends RibbonControlBase
{
    type: "input";
    placeholder?: string;
    width?: string;
    value?: string;
    onInput?: (value: string) => void;
    onSubmit?: (value: string) => void;
}

export interface RibbonColorPicker extends RibbonControlBase
{
    type: "color";
    value?: string;
    showLabel?: boolean;
    onChange?: (value: string) => void;
    onInput?: (value: string) => void;
}

export interface RibbonNumberSpinner extends RibbonControlBase
{
    type: "number";
    value?: number;
    min?: number;
    max?: number;
    step?: number;
    suffix?: string;
    width?: string;
    onChange?: (value: number) => void;
}

export interface RibbonCheckbox extends RibbonControlBase
{
    type: "checkbox";
    checked?: boolean;
    onChange?: (checked: boolean) => void;
}

export interface RibbonToggleSwitch extends RibbonControlBase
{
    type: "toggle";
    checked?: boolean;
    onChange?: (checked: boolean) => void;
}

export interface RibbonSeparator extends RibbonControlBase
{
    type: "separator";
}

/** Invisible row break — forces the stacking algorithm to start a new stack. */
export interface RibbonRowBreak extends RibbonControlBase
{
    type: "row-break";
}

export interface RibbonLabel extends RibbonControlBase
{
    type: "label";
    text?: string;
    color?: string;
}

export interface RibbonCustom extends RibbonControlBase
{
    type: "custom";
    /** The element to host, or a function that makes it. Give this or mount, not both. */
    element?: HTMLElement | (() => HTMLElement);
    /**
     * Mounts the hosted content into the container the Ribbon gives, once that container is in the page, so a
     * component created by element id can be hosted. The container has an id. Return a function to run when the
     * Ribbon is destroyed. Give this or element, not both.
     */
    mount?: (container: HTMLElement) => void | (() => void);
    width?: string;
}

/** Union of all ribbon control types. */
export type RibbonControl =
    | RibbonButton | RibbonSplitButton | RibbonGallery
    | RibbonDropdown | RibbonInput | RibbonColorPicker
    | RibbonNumberSpinner | RibbonCheckbox | RibbonToggleSwitch
    | RibbonSeparator | RibbonRowBreak | RibbonLabel | RibbonCustom;

// ── Organisation interfaces ──

export interface RibbonGroup
{
    id: string;
    label: string;
    controls: RibbonControl[];
    collapsePriority?: number;
    collapseStages?: RibbonCollapseStage[];
}

export interface RibbonBackstageItem
{
    id: string;
    label: string;
    icon?: string;
    onClick?: () => void;
    content?: HTMLElement | (() => HTMLElement);
}

export interface RibbonTab
{
    id: string;
    label: string;
    groups: RibbonGroup[];
    contextual?: boolean;
    accentColor?: string;
    backstage?: boolean;
    backstageContent?: HTMLElement | (() => HTMLElement);
    backstageSidebar?: RibbonBackstageItem[];
    keyTip?: string;
}

export interface RibbonMenuItem
{
    id: string;
    label: string;
    icon?: string;
    shortcut?: string;
    disabled?: boolean;
    type?: "item" | "separator" | "header";
    children?: RibbonMenuItem[];
    /** Makes the item a link, so a person can open it in a new tab, such as a site link. */
    href?: string;
    onClick?: () => void;
}

export interface RibbonMenuBarItem
{
    id: string;
    label: string;
    keyTip?: string;
    items: RibbonMenuItem[];
}

/** The app's name and logo in the header, and the menu that opens from them (specs/ribbon-header.prd.md). */
export interface RibbonHeaderApp
{
    /** The app's name, such as "Diagrams". */
    name: string;
    /** URL of the app's logo, drawn 20 px square before the name. */
    logo?: string;
    /**
     * The app's icon, drawn 20 px square before the name: a whole class of any family, such as "bi bi-diagram-3"
     * or "fluent-ui-lightbulb-20-color". Give a logo or an icon, not both.
     */
    icon?: string;
    /** The menu that opens from the name: the app's menus first, then the site links. */
    menu?: RibbonMenuItem[];
    /** The key tip that opens the menu. */
    keyTip?: string;
}

/** The open document's name in the header. */
export interface RibbonHeaderDocument
{
    /** Reported as the controlId when the name is changed. */
    id: string;
    name: string;
    /** Lets a person rename the document in the row. Default: false. */
    editable?: boolean;
}

/** The header's search button. It opens the host's search, and holds no text of its own. */
export interface RibbonHeaderSearch
{
    /** Reported as the controlId when the button is pressed. */
    id: string;
    /** Text in the button. Default: "Search". */
    label?: string;
    /** The shortcut shown in the button, such as "Ctrl K" or "⌘K". The host's search owns the key itself. */
    shortcutLabel?: string;
}

/**
 * The tab row as the page header (specs/ribbon-header.prd.md): the app switcher, the app's name and menu, the
 * document's name and the customer's name before the tabs, and a search button after them.
 */
export interface RibbonHeader
{
    /** The app switcher, drawn first in the row. The host creates it, usually with createAppLauncher. */
    appSwitcher?: HTMLElement | (() => HTMLElement);
    /** The app's name and logo, and the menu that opens from them. */
    app: RibbonHeaderApp;
    /** The open document's name, after the app's name. */
    document?: RibbonHeaderDocument;
    /** The customer's name, after the document's name. */
    tenantName?: string;
    /** A search button between the tabs and the status area. */
    search?: RibbonHeaderSearch;
}

export interface RibbonQATItem
{
    id: string;
    icon: string;
    tooltip: string;
    keyTip?: string;
    disabled?: boolean;
    onClick?: () => void;
}

/** Colour options subset for setColors(). */
export interface RibbonColorOptions
{
    /**
     * Ribbon background colour. Default: the theme's.
     * @pattern ^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$
     */
    backgroundColor?: string;
    /**
     * Tab bar background colour.
     * @pattern ^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$
     */
    tabBarBackgroundColor?: string;
    /**
     * Tab label colour.
     * @pattern ^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$
     */
    tabTextColor?: string;
    /**
     * Active tab label colour.
     * @pattern ^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$
     */
    tabActiveTextColor?: string;
    /**
     * Active tab background colour.
     * @pattern ^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$
     */
    tabActiveBackgroundColor?: string;
    /**
     * Panel (the area under the tabs) background colour.
     * @pattern ^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$
     */
    panelBackgroundColor?: string;
    /**
     * Group label colour.
     * @pattern ^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$
     */
    groupLabelColor?: string;
    /**
     * Colour of the line between groups.
     * @pattern ^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$
     */
    groupBorderColor?: string;
    /**
     * Control text and icon colour.
     * @pattern ^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$
     */
    controlColor?: string;
    /**
     * Control background colour on hover.
     * @pattern ^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$
     */
    controlHoverColor?: string;
    /**
     * Control background colour when pressed or active.
     * @pattern ^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$
     */
    controlActiveColor?: string;
    /**
     * Quick access toolbar background colour.
     * @pattern ^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$
     */
    qatBackgroundColor?: string;
    /**
     * Menu bar background colour.
     * @pattern ^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$
     */
    menuBarBackgroundColor?: string;
}

export interface RibbonOptions extends RibbonColorOptions
{
    /** The tabs, each a row of labelled groups of controls. */
    tabs: RibbonTab[];
    /** Id of the tab shown first. Default: the first visible tab. */
    activeTabId?: string;

    /** A classic menu bar (File, Edit, ...) above the tabs. */
    menuBar?: RibbonMenuBarItem[];
    /** Quick access toolbar: small icon buttons beside the tabs. */
    qat?: RibbonQATItem[];
    /** Quick access toolbar above or below the tabs. Default: "above". */
    qatPosition?: RibbonQATPosition;

    /** Panel height in px. Default: 96. */
    panelHeight?: number;
    /** Whether a group's controls may overflow its box. Default: "visible". */
    groupOverflow?: "visible" | "hidden";

    /** Shows a button that collapses the panel to its tabs. Default: true. */
    collapsible?: boolean;
    /** Starts with the panel collapsed. Default: false. */
    collapsed?: boolean;
    /** Shrinks groups step by step as the ribbon narrows. Default: true. */
    adaptive?: boolean;
    /** Shows key tips (letters to press) when Alt is pressed. Default: true. */
    keyTips?: boolean;

    /** Fires when the active tab changes. */
    onTabChange?: (tabId: string) => void;
    /** Fires when the panel collapses or expands. */
    onCollapse?: (collapsed: boolean) => void;
    /** Never called. */
    onQATCustomize?: (items: RibbonQATItem[]) => void;
    /** Fires with the control's id after a button, split button or field is used. */
    onControlClick?: (controlId: string) => void;

    /** Right-aligned status area in the tab bar (user info, entity name, etc.). */
    statusBar?: HTMLElement | (() => HTMLElement);
    /** Makes the tab row the page header, with the app, the document, the customer and search in it. */
    header?: RibbonHeader;

    /** Auto-collapse delay in ms after temp-expanding. 0 = disabled (default). Min 5000. */
    autoCollapseDelay?: number;

    /** Additional CSS class(es) on the root. */
    cssClass?: string;
    /** Override default key combos. Keys are action names, values are combo strings. */
    keyBindings?: Partial<Record<string, string>>;

    /**
     * Where the ribbon listens for its keys: the collapse combo, Alt key tips
     * and Escape. "document" (the default) handles them anywhere on the page;
     * "ribbon" only while focus is inside the ribbon, so a page with other
     * keyboard users keeps its keys (B8).
     */
    keyScope?: "document" | "ribbon";
}

/** What a controlClick reports (B8): the control, and its value after the interaction. */
export interface RibbonControlClick
{
    controlId: string;
    value: string | number | boolean | null;
    /** For a split button with options: the ids of the checked options when the action ran. */
    options?: string[];
}

export interface Ribbon
{
    show(container?: string | HTMLElement): void;
    hide(): void;
    destroy(): void;

    setActiveTab(tabId: string): void;
    getActiveTab(): string;
    addTab(tab: RibbonTab, index?: number): void;
    removeTab(tabId: string): void;
    showContextualTab(tabId: string): void;
    hideContextualTab(tabId: string): void;

    setControlDisabled(id: string, disabled: boolean): void;
    setControlHidden(id: string, hidden: boolean): void;
    setControlActive(id: string, active: boolean): void;
    getControlValue(id: string): string | number | boolean;
    setControlValue(id: string, value: string | number | boolean): void;
    getControlState(id: string): {
        disabled: boolean; active: boolean; visible: boolean;
    } | null;

    addQATItem(item: RibbonQATItem): void;
    removeQATItem(id: string): void;

    collapse(): void;
    expand(): void;
    toggleCollapse(): void;
    isCollapsed(): boolean;

    openBackstage(): void;
    closeBackstage(): void;

    setStatusBar(element: HTMLElement | (() => HTMLElement) | null): void;
    /** Changes the header's data fields. A field left out keeps its value. Throws when the Ribbon has no header. */
    setHeader(changes: Partial<RibbonHeader>): void;
    getStatusBarElement(): HTMLElement | null;

    setAutoCollapseDelay(ms: number): void;
    getAutoCollapseDelay(): number;

    getState(): RibbonState;
    restoreState(state: Partial<RibbonState>): void;

    /** The surface contract (additive, B8): Ribbon has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /**
     * Subscribes to "controlClick": { controlId, value } after each control
     * interaction, value being a toggle's state (null for a plain button), a
     * field's new value, the gallery option or split-menu item picked, or the
     * text submitted with Enter. Menu-bar items report their own id with
     * null. It fires after onControlClick where that fires, and also for
     * galleries, input submits, split-menu items and menu-bar items, which
     * onControlClick never reported. Returns the unsubscribe.
     */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /**
     * Restores what getState() reports, silently: no onTabChange, no
     * onCollapse, no controlClick, and a collapsed ribbon stays collapsed
     * (restoreState() fires both callbacks and can open the panel).
     */
    setState(state: Record<string, unknown>): void;

    setColors(colors: Partial<RibbonColorOptions>): void;
    resetColors(): void;
    getElement(): HTMLElement;
}

/** Serialisable snapshot of ribbon UI state for persistence. */
export interface RibbonState
{
    activeTabId: string;
    collapsed: boolean;
    contextualTabs: Record<string, boolean>;
    controlValues: Record<string, string | number | boolean>;
    /** The ids of the checked options of each split button that has options, by control id. */
    splitOptions: Record<string, string[]>;
    autoCollapseDelay: number;
}

// ── Constants ──

const LOG_PREFIX = "[Ribbon]";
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

const CLS = "ribbon";
let instanceCounter = 0;

const DEFAULT_PANEL_HEIGHT = 96;
const DEFAULT_QAT_POSITION: RibbonQATPosition = "above";
const DEBOUNCE_RESIZE_MS = 150;

/**
 * What the header gives up while the tabs do not fit their row (specs/ribbon-header.prd.md, section 5): these two
 * first, then tabs into More, then HEADER_FOLDS_AFTER. Each is a class on the row, and the stylesheet does the rest.
 */
const HEADER_FOLDS_BEFORE = ["tenant", "search"] as const;
const HEADER_FOLDS_AFTER = ["document", "app-name"] as const;

/** The class of a tab folded into More. */
const TAB_FOLDED = "ribbon-tab-folded";
const SUBMENU_DELAY_MS = 300;

const Z_RIBBON_DROPDOWN = 1060;


const DEFAULT_COLLAPSE_STAGES: RibbonCollapseStage[] =
    ["full", "medium", "small", "mini", "overflow"];

const DEFAULT_KEY_BINDINGS: Record<string, string> =
{
    toggleKeyTips: "Alt",
    dismissKeyTips: "Escape",
    closePopup: "Escape",
    collapseRibbon: "Ctrl+F1",
};

/** Maps colour option keys to CSS custom property names. */
const COLOR_MAP: Record<string, string> =
{
    backgroundColor:          "--ribbon-bg",
    tabBarBackgroundColor:    "--ribbon-tab-bar-bg",
    tabTextColor:             "--ribbon-tab-color",
    tabActiveTextColor:       "--ribbon-tab-active-color",
    tabActiveBackgroundColor: "--ribbon-tab-active-bg",
    panelBackgroundColor:     "--ribbon-panel-bg",
    groupLabelColor:          "--ribbon-group-label-color",
    groupBorderColor:         "--ribbon-group-border-color",
    controlColor:             "--ribbon-control-color",
    controlHoverColor:        "--ribbon-control-hover-bg",
    controlActiveColor:       "--ribbon-control-active-bg",
    qatBackgroundColor:       "--ribbon-qat-bg",
    menuBarBackgroundColor:   "--ribbon-menubar-bg",
};

// ============================================================================
// S2: DOM HELPERS (inlined — no cross-module imports with IIFE)
// ============================================================================

function createElement(
    tag: string, classes: string[], text?: string
): HTMLElement
{
    const el = document.createElement(tag);
    if (classes.length > 0) { el.classList.add(...classes); }
    if (text) { el.textContent = text; }
    return el;
}

function setAttr(
    el: HTMLElement, attrs: Record<string, string>
): void
{
    for (const key of Object.keys(attrs))
    {
        el.setAttribute(key, attrs[key]);
    }
}

function addIconClasses(el: HTMLElement, iconStr: string): void
{
    const parts = iconStr.trim().split(/\s+/);
    for (const p of parts) { if (p) { el.classList.add(p); } }
}

/**
 * A decorative icon. Every Ribbon icon sits beside a label or in a labelled button, and an icon font draws its
 * glyph as content, which would join the accessible name, so the icon is hidden from assistive technology (#450).
 */
function createIcon(iconStr: string, classes: string[] = []): HTMLElement
{
    const el = createElement("i", classes);
    addIconClasses(el, iconStr);
    el.setAttribute("aria-hidden", "true");
    return el;
}

// `clamp` LEFT ON 2026-10-21 (UNUSED-1): a one-line helper with no
// caller in this module.

function debounce(fn: () => void, ms: number): () => void
{
    let timer: number | undefined;
    return () =>
    {
        if (timer !== undefined) { clearTimeout(timer); }
        timer = window.setTimeout(() => { timer = undefined; fn(); }, ms);
    };
}

function safeCallback<T extends unknown[]>(
    fn: ((...args: T) => void) | undefined, ...args: T
): void
{
    if (!fn) { return; }
    try { fn(...args); }
    catch (err) { logError("callback error:", err); }
}

function genId(prefix: string): string
{
    return prefix + "-" + (++instanceCounter);
}

// `prefersReducedMotion` LEFT ON 2026-10-21 (UNUSED-1). The
// preference IS honoured -- ribbon.scss carries its own
// `@media (prefers-reduced-motion: reduce)` block, which is the
// right layer for it -- so the JavaScript probe had nothing to do.

function clearChildren(el: HTMLElement): void
{
    while (el.firstChild) { el.removeChild(el.firstChild); }
}

/**
 * A gallery option's preview HTML, sanitised by DOMPurify. Without
 * DOMPurify there is no safe way to insert the HTML, so this throws.
 * The regexes that stood in for it let `<scr<script>ipt>` through.
 */
function sanitisePreview(opt: RibbonGalleryOption, html: string): string
{
    // The browser build of DOMPurify is a function with a sanitize method,
    // so this asks for the method rather than for an object.
    const dp = window["DOMPurify"] as { sanitize?: (h: string) => string } | null | undefined;
    if (typeof dp?.sanitize !== "function")
    {
        throw new Error(
            `${LOG_PREFIX} gallery option "${opt.id}" has preview HTML, which needs DOMPurify. `
            + "Load DOMPurify (window.DOMPurify) before the Ribbon, or give the option an icon, "
            + "a color or a label instead.");
    }
    return dp.sanitize(html);
}

/**
 * Throws when a tab holds a `number` control and NumberInput is not loaded (#338). It runs when the Ribbon is
 * created and when a tab is added, since tabs render only when first shown, so a missing part shows at once.
 */
function requireNumberInput(tabs: RibbonTab[]): void
{
    const number = tabs.flatMap((t) => t.groups).flatMap((g) => g.controls).find((c) => c.type === "number");
    if (number && window.createNumberInput === undefined)
    {
        throw new Error(`${LOG_PREFIX} The number control "${number.id}" is built on NumberInput, and `
            + "window.createNumberInput is missing. Load numberinput.js and numberinput.css before ribbon.js.");
    }
}

/**
 * Refuses a split button whose rememberLast settings cannot work. It runs when the Ribbon is created and when a tab
 * is added, since tabs render only when first shown.
 */
function checkSplitButtons(tabs: RibbonTab[]): void
{
    const splits = tabs.flatMap((t) => t.groups).flatMap((g) => g.controls)
        .filter((c): c is RibbonSplitButton => c.type === "split-button");
    for (const split of splits)
    {
        const where = `${LOG_PREFIX} The split button "${split.id}"`;
        if (!split.rememberLast)
        {
            if (split.primary !== undefined) { throw new Error(`${where} sets primary, which needs rememberLast.`); }
            continue;
        }
        if (split.toggle) { throw new Error(`${where} sets toggle and rememberLast, which cannot be combined.`); }
        if (split.menuItems.length === 0) { throw new Error(`${where} sets rememberLast, and has no menu items.`); }
        if (split.primary !== undefined && !split.menuItems.some((i) => i.id === split.primary))
        {
            throw new Error(`${where} names primary "${split.primary}", which is not one of its menu items.`);
        }
        const size = split.size || "small";
        const bare = split.menuItems.find((i) => !i.icon);
        if (size !== "small" && bare)
        {
            throw new Error(`${where} is ${size} and sets rememberLast, so its main part shows each item's icon, `
                + `and the item "${bare.id}" has none.`);
        }
    }
}

/**
 * Refuses a custom control that gives neither element nor mount, or both. It runs when the Ribbon is created and
 * when a tab is added, since tabs render only when first shown.
 */
function checkCustomControls(tabs: RibbonTab[]): void
{
    const customs = tabs.flatMap((t) => t.groups).flatMap((g) => g.controls)
        .filter((c): c is RibbonCustom => c.type === "custom");
    for (const custom of customs)
    {
        if ((custom.element === undefined) === (custom.mount === undefined))
        {
            throw new Error(`${LOG_PREFIX} The custom control "${custom.id}" needs element or mount, and not both.`);
        }
    }
}

/**
 * True for an http, https or relative address; false for javascript:, data: and the rest. A relative address is
 * read against a fixed https base, so it passes on any page, a file:// one included, and only its own scheme counts.
 */
function isSafeHref(href: string): boolean
{
    try
    {
        const url = new URL(href, "https://relative.invalid/");
        return url.protocol === "http:" || url.protocol === "https:";
    }
    catch
    {
        return false;
    }
}

/** Refuses a menu item, at any depth, whose href is not an http, https or relative address. */
function checkMenuLinks(items: RibbonMenuItem[], where: string): void
{
    for (const item of items)
    {
        if (item.href !== undefined && !isSafeHref(item.href))
        {
            throw new Error(`${LOG_PREFIX} ${where}: the menu item "${item.id}" has href "${item.href}", which is not `
                + "an http, https or relative address.");
        }
        if (item.children) { checkMenuLinks(item.children, where); }
    }
}

/**
 * Refuses a header that leaves out what it needs (ERR-2): the app's name, and the ids that the document's name and
 * the search button report. It runs when the Ribbon is created and on setHeader.
 */
function checkHeader(header: Partial<RibbonHeader> | undefined, where: string): void
{
    if (header === undefined) { return; }
    if (header.app !== undefined && !header.app.name)
    {
        throw new Error(`${LOG_PREFIX} ${where}: header.app needs a name.`);
    }
    if (header.app?.logo && header.app.icon)
    {
        throw new Error(`${LOG_PREFIX} ${where}: header.app takes a logo or an icon, not both.`);
    }
    if (header.document !== undefined && (!header.document.id || header.document.name === undefined))
    {
        throw new Error(`${LOG_PREFIX} ${where}: header.document needs an id and a name.`);
    }
    if (header.search !== undefined && !header.search.id)
    {
        throw new Error(`${LOG_PREFIX} ${where}: header.search needs an id.`);
    }
    if (header.app?.menu) { checkMenuLinks(header.app.menu, where); }
}

/** One menu of a menu bar: what it was built from, its trigger and its drop-down. */
interface MenuBarEntry
{
    def: RibbonMenuBarItem;
    trigger: HTMLElement;
    dropdown: HTMLElement;
}

// ============================================================================
// S3: CLASS — LIFECYCLE
// ============================================================================

// @dependency: window.createNumberInput, only for a number control (#338)
export class RibbonImpl implements Ribbon
{
    private readonly ribbonId: string;
    private readonly opts: Required<Pick<RibbonOptions,
        "collapsible" | "adaptive" | "keyTips" | "panelHeight" | "groupOverflow" | "qatPosition" | "autoCollapseDelay"
    >> & RibbonOptions;

    private tabs: RibbonTab[];
    private activeTabId: string;
    private collapsed: boolean;
    private tempExpanded: boolean;
    private visible: boolean;
    private destroyed: boolean;
    /** True while setState restores, which silences onTabChange and onCollapse (B8). */
    private restoring = false;
    private readonly controlClickHandlers = new Set<(payload: unknown) => void>();
    private backstageOpen: boolean;

    // DOM
    private rootEl: HTMLElement | null = null;
    private qatEl: HTMLElement | null = null;
    private menuBarEl: HTMLElement | null = null;
    /** Each menu of the menu bar, in order, for the menu bar's keys (#419). */
    private menuBarItems: MenuBarEntry[] = [];
    /** The header's app menu, a menu bar of one menu (specs/ribbon-header.prd.md, section 4.3). */
    private appMenuItems: MenuBarEntry[] = [];
    private tabBarEl: HTMLElement | null = null;
    private panelEl: HTMLElement | null = null;
    private backstageEl: HTMLElement | null = null;
    private keyTipLayerEl: HTMLElement | null = null;
    private statusBarEl: HTMLElement | null = null;
    private statusBarContent: HTMLElement | (() => HTMLElement) | null = null;

    // Header (specs/ribbon-header.prd.md)
    private header: RibbonHeader | null = null;
    /** The app switcher, resolved once, so a launcher in it survives a rebuilt row. */
    private headerSwitcherEl: HTMLElement | null = null;
    private headerStartEl: HTMLElement | null = null;
    private headerSearchEl: HTMLElement | null = null;
    private tabListEl: HTMLElement | null = null;
    private rowObserver: ResizeObserver | null = null;
    private rowFolds = "";
    /** More, and its menu of the tabs that do not fit (specs/ribbon-header.prd.md, section 5). */
    private moreBtnEl: HTMLElement | null = null;
    private moreMenuEl: HTMLElement | null = null;

    // Maps for O(1) lookups
    private controlEls = new Map<string, HTMLElement>();
    private controlConfigs = new Map<string, RibbonControl>();
    private pendingState = new Map<string, Record<string, unknown>>();
    private groupEls = new Map<string, HTMLElement>();
    private tabEls = new Map<string, HTMLElement>();
    private tabContentEls = new Map<string, HTMLElement>();
    private splitMenuEls = new Map<string, HTMLElement>();
    /** Custom controls whose mount waits for their container to be in the page. */
    private pendingMounts: Array<{ custom: RibbonCustom; container: HTMLElement }> = [];
    /** What each mount returned to run on destroy. */
    private mountCleanups: Array<() => void> = [];
    /** The menu item on each rememberLast split button's main part, by control id. */
    private splitPrimary = new Map<string, string>();
    /** The checked options of each split button with options, by control id. */
    private splitChecked = new Map<string, Set<string>>();
    private galleryPopupEls = new Map<string, HTMLElement>();
    private overflowPopupEls = new Map<string, HTMLElement>();
    /** The NumberInput behind each number control, by control id (#338). */
    private numberHandles = new Map<string, NumberInputHandle>();
    /** Number controls whose value the Ribbon is setting, so their onChange does not report it as the person's. */
    private settingNumbers = new Set<string>();

    // Adaptive collapse
    private groupStages = new Map<string, number>();

    // KeyTip state
    private keyTipLevel: "none" | "tabs" | "groups" = "none";
    private keyTipBadges: HTMLElement[] = [];

    // Menu bar state
    private openMenuId: string | null = null;
    private submenuTimers = new Map<string, number>();
    private menuDropdownEls = new Map<string, HTMLElement>();

    // Popup tracking
    private openPopupType: string | null = null;
    private openPopupId: string | null = null;

    // Auto-collapse timer
    private autoCollapseTimer: number | undefined;
    private boundAutoCollapseReset: (() => void) | null = null;

    // Bound handlers
    private boundKeyDown: ((e: KeyboardEvent) => void) | null = null;
    private boundClickOutside: ((e: PointerEvent) => void) | null = null;
    // `boundResize` LEFT ON 2026-10-21 (UNUSED-1): a window-resize
    // handler superseded by the ResizeObserver below it, declared
    // and never assigned.

    // ResizeObserver
    private resizeObserver: ResizeObserver | null = null;
    private previousFocusEl: HTMLElement | null = null;

    // QAT items (mutable copy)
    private qatItems: RibbonQATItem[];

    constructor(options: RibbonOptions)
    {
        requireNumberInput(options.tabs);
        this.ribbonId = genId("ribbon");
        checkSplitButtons(options.tabs);
        checkCustomControls(options.tabs);
        if (options.header !== undefined && options.header.app === undefined)
        {
            throw new Error(`${LOG_PREFIX} createRibbon: header needs app, with the app's name.`);
        }
        checkHeader(options.header, "createRibbon");
        for (const menu of options.menuBar ?? []) { checkMenuLinks(menu.items, "createRibbon"); }
        this.tabs = [...options.tabs];
        this.qatItems = options.qat ? [...options.qat] : [];

        this.opts = {
            ...options,
            collapsible: options.collapsible ?? true,
            adaptive: options.adaptive ?? true,
            keyTips: options.keyTips ?? true,
            panelHeight: options.panelHeight ?? DEFAULT_PANEL_HEIGHT,
            groupOverflow: options.groupOverflow ?? "visible",
            qatPosition: options.qatPosition ?? DEFAULT_QAT_POSITION,
            autoCollapseDelay: options.autoCollapseDelay ?? 0,
        };

        this.statusBarContent = options.statusBar ?? null;
        this.header = options.header ? { ...options.header } : null;

        this.activeTabId = options.activeTabId
            || this.firstVisibleTabId() || "";
        this.collapsed = options.collapsed ?? false;
        this.tempExpanded = false;
        this.visible = false;
        this.destroyed = false;
        this.backstageOpen = false;

        logInfo("created", this.ribbonId);
    }

    // ── Public lifecycle ──

    public show(container?: string | HTMLElement): void
    {
        if (this.destroyed) { return; }
        if (this.visible && this.rootEl) { return; }

        this.buildDOM();
        this.mountTo(container);
        this.flushMounts();
        this.attachListeners();
        this.applyColors(this.opts);
        this.visible = true;

        if (this.opts.adaptive)
        {
            this.initResizeObserver();
            // Run immediately to prevent flash of overflowed layout
            requestAnimationFrame(() => this.runAdaptiveCollapse());
        }
        this.initRowObserver();

        logInfo("shown", this.ribbonId);
    }

    public hide(): void
    {
        if (!this.visible || !this.rootEl) { return; }
        this.rootEl.style.display = "none";
        this.visible = false;
    }

    public destroy(): void
    {
        if (this.destroyed) { return; }
        this.controlClickHandlers.clear();
        this.destroyed = true;
        for (const cleanup of this.mountCleanups) { safeCallback(cleanup); }
        this.mountCleanups = [];
        this.pendingMounts = [];
        this.clearAutoCollapseTimer();
        this.detachListeners();
        this.destroyResizeObserver();
        this.rowObserver?.disconnect();
        this.rowObserver = null;
        this.clearSubmenuTimers();
        for (const handle of this.numberHandles.values()) { handle.destroy(); }
        this.numberHandles.clear();
        this.rootEl?.remove();
        this.rootEl = null;
        this.controlEls.clear();
        this.controlConfigs.clear();
        this.groupEls.clear();
        this.tabEls.clear();
        this.tabContentEls.clear();
        this.splitMenuEls.clear();
        this.splitPrimary.clear();
        this.splitChecked.clear();
        this.galleryPopupEls.clear();
        this.overflowPopupEls.clear();
        this.menuDropdownEls.clear();
        this.statusBarEl = null;
        this.statusBarContent = null;
        logInfo("destroyed", this.ribbonId);
    }

    // ============================================================================
    // S4: PUBLIC API — TABS
    // ============================================================================

    public setActiveTab(tabId: string): void
    {
        if (this.destroyed) { return; }
        const tab = this.findTab(tabId);
        if (!tab) { return; }

        if (tab.backstage)
        {
            this.openBackstage();
            return;
        }

        if (this.backstageOpen) { this.closeBackstage(); }

        const prev = this.activeTabId;
        this.activeTabId = tabId;
        this.updateTabBar();
        // The active tab never folds, so a tab picked from More comes back into the row.
        this.fitRow();
        this.swapTabContent(tabId);

        if (this.collapsed && !this.tempExpanded)
        {
            this.tempExpanded = true;
            this.showPanel();
            this.startAutoCollapseTimer();
        }

        if (prev !== tabId && !this.restoring)
        {
            safeCallback(this.opts.onTabChange, tabId);
        }
    }

    public getActiveTab(): string
    {
        return this.activeTabId;
    }

    public addTab(tab: RibbonTab, index?: number): void
    {
        if (this.destroyed) { return; }
        requireNumberInput([tab]);
        checkSplitButtons([tab]);
        checkCustomControls([tab]);
        if (index !== undefined)
        {
            this.tabs.splice(index, 0, tab);
        }
        else
        {
            this.tabs.push(tab);
        }
        this.rebuildTabBar();
    }

    public removeTab(tabId: string): void
    {
        if (this.destroyed) { return; }
        this.tabs = this.tabs.filter(t => t.id !== tabId);
        if (this.activeTabId === tabId)
        {
            this.activeTabId = this.firstVisibleTabId() || "";
        }
        this.rebuildTabBar();
        this.swapTabContent(this.activeTabId);
    }

    public showContextualTab(tabId: string): void
    {
        if (this.destroyed) { return; }
        const el = this.tabEls.get(tabId);
        if (el) { el.style.display = ""; }
        this.fitRow();
    }

    public hideContextualTab(tabId: string): void
    {
        if (this.destroyed) { return; }
        const el = this.tabEls.get(tabId);
        if (el) { el.style.display = "none"; }
        if (this.activeTabId === tabId)
        {
            this.activeTabId = this.firstVisibleTabId() || "";
            this.updateTabBar();
            this.swapTabContent(this.activeTabId);
        }
        this.fitRow();
    }

    // ============================================================================
    // S5: PUBLIC API — CONTROL STATE
    // ============================================================================

    public setControlDisabled(id: string, disabled: boolean): void
    {
        const el = this.controlEls.get(id);
        if (!el)
        {
            this.queuePendingState(id, "disabled", disabled);
            return;
        }
        const numberHandle = this.numberHandles.get(id);
        if (disabled)
        {
            el.classList.add(`${CLS}-control-disabled`);
            setAttr(el, { "aria-disabled": "true" });
            const btn = el.querySelector("button, input, select") as HTMLElement;
            if (numberHandle) { numberHandle.disable(); }
            else if (btn) { (btn as HTMLButtonElement).disabled = true; }
        }
        else
        {
            el.classList.remove(`${CLS}-control-disabled`);
            el.removeAttribute("aria-disabled");
            const btn = el.querySelector("button, input, select") as HTMLElement;
            if (numberHandle) { numberHandle.enable(); }
            else if (btn) { (btn as HTMLButtonElement).disabled = false; }
        }
    }

    public setControlHidden(id: string, hidden: boolean): void
    {
        const el = this.controlEls.get(id);
        if (!el)
        {
            this.queuePendingState(id, "hidden", hidden);
            return;
        }
        el.style.display = hidden ? "none" : "";
    }

    public setControlActive(id: string, active: boolean): void
    {
        const el = this.controlEls.get(id);
        if (!el)
        {
            this.queuePendingState(id, "active", active);
            const cfg = this.findControlConfig(id);
            if (cfg)
            {
                (cfg as unknown as Record<string, unknown>)["active"] = active;
            }
            return;
        }
        if (active)
        {
            el.classList.add(`${CLS}-control-active`);
            el.setAttribute("aria-pressed", "true");
        }
        else
        {
            el.classList.remove(`${CLS}-control-active`);
            el.setAttribute("aria-pressed", "false");
        }
        const cfg = this.findControlConfig(id);
        if (cfg && (cfg as unknown as Record<string, unknown>)["toggle"])
        {
            (cfg as unknown as Record<string, unknown>)["active"] = active;
        }
    }

    public getControlValue(id: string): string | number | boolean
    {
        const el = this.controlEls.get(id);
        if (!el)
        {
            const pending = this.pendingState.get(id);
            if (pending?.["value"] !== undefined)
            {
                return pending["value"] as string | number | boolean;
            }

            // ADR-201. There is no control with this id and no pending
            // value for it. "" is what an empty text field answers, so
            // returning it here reports a value for a control that
            // does not exist.
            throw new Error(
                `${LOG_PREFIX} getControlValue("${id}") found no such control. `
                + "Check the id against the tab and group definitions.");
        }
        const numberHandle = this.numberHandles.get(id);
        // An empty number field answers "", as an empty text field does, never 0 (#338).
        if (numberHandle) { return numberHandle.getValue() ?? ""; }
        // A rememberLast split button answers its main part's item, so getState() keeps it.
        const remembered = this.splitPrimary.get(id);
        if (remembered !== undefined) { return remembered; }
        const input = el.querySelector("input, select") as
            HTMLInputElement | HTMLSelectElement | null;
        if (!input) { return ""; }
        if (input.type === "checkbox") { return (input as HTMLInputElement).checked; }
        return input.value;
    }

    public setControlValue(
        id: string, value: string | number | boolean
    ): void
    {
        const el = this.controlEls.get(id);
        if (!el)
        {
            this.queuePendingState(id, "value", value);
            return;
        }
        const numberHandle = this.numberHandles.get(id);
        if (numberHandle)
        {
            this.setNumberValue(id, numberHandle, value);
            return;
        }
        const config = this.controlConfigs.get(id);
        if (config?.type === "split-button" && config.rememberLast)
        {
            this.setSplitPrimary(config, String(value));
            return;
        }
        const input = el.querySelector("input, select") as
            HTMLInputElement | HTMLSelectElement | null;
        if (!input) { return; }
        if (input.type === "checkbox")
        {
            (input as HTMLInputElement).checked = !!value;
        }
        else
        {
            input.value = String(value);
        }
    }

    /** Get the effective disabled/active/visible state of a control, including queued state for unrendered tabs. */
    public getControlState(
        id: string
    ): { disabled: boolean; active: boolean; visible: boolean } | null
    {
        const el = this.controlEls.get(id);
        if (el)
        {
            return {
                disabled: el.classList.contains(`${CLS}-control-disabled`),
                active: el.classList.contains(`${CLS}-control-active`),
                visible: el.style.display !== "none",
            };
        }
        const cfg = this.findControlConfig(id);
        if (!cfg) { return null; }
        const pending = this.pendingState.get(id);
        return {
            disabled: (pending?.["disabled"] as boolean | undefined)
                ?? cfg.disabled ?? false,
            active: (pending?.["active"] as boolean | undefined)
                ?? (cfg as unknown as Record<string, unknown>)["active"] as boolean
                ?? false,
            visible: pending?.["hidden"] !== undefined
                ? !(pending["hidden"] as boolean) : true,
        };
    }

    // ============================================================================
    // S6: PUBLIC API — QAT, COLLAPSE, BACKSTAGE, COLORS
    // ============================================================================

    public addQATItem(item: RibbonQATItem): void
    {
        this.qatItems.push(item);
        this.rebuildQAT();
    }

    public removeQATItem(id: string): void
    {
        this.qatItems = this.qatItems.filter(q => q.id !== id);
        this.rebuildQAT();
    }

    public collapse(): void
    {
        // (CRITICAL) A DESTROYED RIBBON CALLED BACK INTO THE HOST.
        // The guard below reads `collapsible` and `collapsed` and
        // never read `destroyed`, so `collapse()` on a torn-down
        // ribbon ran to `safeCallback(this.opts.onCollapse, true)`
        // and told the host a ribbon that no longer exists had
        // collapsed. Ten of the twelve public methods beside it
        // guard; these two did not (DEBT-TEST-1b, ADR-081).
        if (this.destroyed) { return; }
        if (!this.opts.collapsible || this.collapsed) { return; }
        this.collapsed = true;
        this.tempExpanded = false;
        this.clearAutoCollapseTimer();
        this.hidePanel();
        this.updateCollapseBtn();
        if (!this.restoring) { safeCallback(this.opts.onCollapse, true); }
    }

    public expand(): void
    {
        if (this.destroyed) { return; }
        if (!this.collapsed) { return; }
        this.collapsed = false;
        this.tempExpanded = false;
        this.clearAutoCollapseTimer();
        this.showPanel();
        this.updateCollapseBtn();
        if (!this.restoring) { safeCallback(this.opts.onCollapse, false); }
    }

    public toggleCollapse(): void
    {
        if (this.collapsed) { this.expand(); } else { this.collapse(); }
    }

    public isCollapsed(): boolean
    {
        return this.collapsed;
    }

    public openBackstage(): void
    {
        if (this.destroyed || this.backstageOpen) { return; }
        this.previousFocusEl = document.activeElement as HTMLElement;
        this.backstageOpen = true;
        this.buildBackstage();
        if (this.backstageEl)
        {
            this.backstageEl.style.display = "flex";
            this.focusFirstInBackstage();
        }
    }

    public closeBackstage(): void
    {
        if (!this.backstageOpen) { return; }
        this.backstageOpen = false;
        if (this.backstageEl)
        {
            this.backstageEl.style.display = "none";
        }
        if (this.previousFocusEl)
        {
            this.previousFocusEl.focus();
            this.previousFocusEl = null;
        }
    }

    public setColors(colors: Partial<RibbonColorOptions>): void
    {
        this.applyColors(colors);
    }

    /** Clears all inline color overrides, reverting to CSS defaults. */
    public resetColors(): void
    {
        if (!this.rootEl) { return; }
        for (const prop of Object.values(COLOR_MAP))
        {
            this.rootEl.style.removeProperty(prop);
        }
    }

    public getElement(): HTMLElement
    {
        return this.rootEl!;
    }

    // ============================================================================
    // S7: PRIVATE — DOM BUILD
    // ============================================================================

    private buildDOM(): void
    {
        const root = createElement("div", [CLS]);
        root.id = this.ribbonId;
        if (this.opts.cssClass) { root.classList.add(this.opts.cssClass); }

        this.appendQAT(root, "above");
        this.appendMenuBar(root);

        if (this.header) { this.buildHeader(); }
        this.tabBarEl = this.buildTabBar();
        root.appendChild(this.tabBarEl);

        this.appendQAT(root, "below");
        this.appendPanel(root);
        this.appendBackstageShell(root);
        this.appendKeyTipLayer(root);

        this.rootEl = root;
        this.swapTabContent(this.activeTabId);
    }

    private appendQAT(root: HTMLElement, position: RibbonQATPosition): void
    {
        if (this.qatItems.length > 0 && this.opts.qatPosition === position)
        {
            this.qatEl = this.buildQAT();
            root.appendChild(this.qatEl);
        }
    }

    private appendMenuBar(root: HTMLElement): void
    {
        if (this.opts.menuBar && this.opts.menuBar.length > 0)
        {
            this.menuBarEl = this.buildMenuBar();
            root.appendChild(this.menuBarEl);
        }
    }

    private appendPanel(root: HTMLElement): void
    {
        this.panelEl = this.buildPanel();
        root.appendChild(this.panelEl);
        if (this.collapsed) { this.hidePanel(); }
    }

    private appendBackstageShell(root: HTMLElement): void
    {
        this.backstageEl = createElement("div", [`${CLS}-backstage`]);
        this.backstageEl.style.display = "none";
        setAttr(this.backstageEl, {
            "role": "dialog", "aria-modal": "true", "aria-label": "Backstage",
        });
        root.appendChild(this.backstageEl);
    }

    private appendKeyTipLayer(root: HTMLElement): void
    {
        this.keyTipLayerEl = createElement("div", [`${CLS}-keytip-layer`]);
        setAttr(this.keyTipLayerEl, { "aria-hidden": "true" });
        root.appendChild(this.keyTipLayerEl);
    }

    private mountTo(container?: string | HTMLElement): void
    {
        if (!this.rootEl) { return; }
        const target = this.resolveContainer(container);
        target.appendChild(this.rootEl);
    }

    private resolveContainer(
        container?: string | HTMLElement
    ): HTMLElement
    {
        if (!container)
        {
            return document.body;
        }
        if (typeof container === "string")
        {
            const el = document.getElementById(container);

            // ERR-1. This used to answer `el || document.body`, so a
            // container that did not exist mounted the ribbon somewhere
            // the caller never named instead of saying so.
            if (!el)
            {
                throw new Error(
                    `${LOG_PREFIX} Container "${container}" was not found. `
                    + "Insert the element before showing the ribbon, or omit "
                    + "the container to mount on document.body.");
            }

            return el;
        }
        return container;
    }

    // ── QAT ──

    private buildQAT(): HTMLElement
    {
        const qat = createElement("div", [`${CLS}-qat`]);
        setAttr(qat, { "role": "toolbar", "aria-label": "Quick Access" });
        this.populateQAT(qat);
        return qat;
    }

    private populateQAT(qat: HTMLElement): void
    {
        clearChildren(qat);
        for (const item of this.qatItems)
        {
            const btn = createElement("button", [`${CLS}-qat-btn`]);
            setAttr(btn, {
                "type": "button",
                "aria-label": item.tooltip,
                "title": item.tooltip,
            });
            if (item.disabled) { (btn as HTMLButtonElement).disabled = true; }
            const icon = createIcon(item.icon);
            btn.appendChild(icon);
            btn.addEventListener("click", () =>
            {
                safeCallback(item.onClick);
                safeCallback(this.opts.onControlClick, item.id);
                this.emitControlClick(item.id, null);
            });
            if (item.keyTip) { btn.dataset.keyTip = item.keyTip; }
            qat.appendChild(btn);
        }
    }

    private rebuildQAT(): void
    {
        if (!this.qatEl) { return; }
        this.populateQAT(this.qatEl);
    }

    // ── Menu bar ──

    private buildMenuBar(): HTMLElement
    {
        const bar = createElement("div", [`${CLS}-menubar`]);
        setAttr(bar, { "role": "menubar" });
        this.menuBarItems = [];

        for (const menuItem of this.opts.menuBar!)
        {
            const item = this.buildMenuBarItem(menuItem, this.menuBarItems);
            bar.appendChild(item);
        }

        // The menu bar is one Tab stop. The arrows move between its menus (#419).
        this.menuBarItems.forEach((m, i) => { m.trigger.tabIndex = i === 0 ? 0 : -1; });
        return bar;
    }

    private buildMenuBarItem(menuDef: RibbonMenuBarItem, bar: MenuBarEntry[]): HTMLElement
    {
        const wrapper = createElement("div", [`${CLS}-menu-item`]);
        // The wrapper is only layout, so a menubar owns its menuitems directly (#419).
        setAttr(wrapper, { "role": "none" });
        const trigger = createElement("button", [`${CLS}-menu-trigger`], menuDef.label);
        setAttr(trigger, { "type": "button", "role": "menuitem", "aria-haspopup": "menu", "aria-expanded": "false" });
        if (menuDef.keyTip) { trigger.dataset.keyTip = menuDef.keyTip; }
        const dropdown = this.buildMenuDropdown(menuDef.items);
        dropdown.style.display = "none";
        this.menuDropdownEls.set(menuDef.id, dropdown);
        const index = bar.length;
        bar.push({ def: menuDef, trigger, dropdown });
        this.attachMenuBarTriggers(menuDef, trigger, dropdown);
        trigger.addEventListener("keydown", (e: KeyboardEvent) => this.handleMenuTriggerKey(e, bar, index));
        dropdown.addEventListener("keydown", (e: KeyboardEvent) => this.handleMenuKey(e, bar, index, dropdown));
        wrapper.appendChild(trigger);
        wrapper.appendChild(dropdown);
        return wrapper;
    }

    private attachMenuBarTriggers(
        menuDef: RibbonMenuBarItem, trigger: HTMLElement, dropdown: HTMLElement
    ): void
    {
        trigger.addEventListener("click", () =>
        {
            this.toggleMenu(menuDef.id, trigger, dropdown);
        });
        // A mouse or a pen over another trigger moves the open menu to it. A touch pointer taps (#241).
        trigger.addEventListener("pointerenter", (e: PointerEvent) =>
        {
            if (e.pointerType === "touch") { return; }
            if (this.openMenuId && this.openMenuId !== menuDef.id)
            {
                this.closeAllMenus();
                this.openMenu(menuDef.id, trigger, dropdown);
            }
        });
    }

    private buildMenuDropdown(items: RibbonMenuItem[]): HTMLElement
    {
        const menu = createElement("div", [`${CLS}-menu-dropdown`]);
        setAttr(menu, { "role": "menu" });

        for (const item of items)
        {
            menu.appendChild(this.buildMenuEntry(item, menu));
        }
        return menu;
    }

    private buildMenuEntry(
        item: RibbonMenuItem, _parentMenu: HTMLElement
    ): HTMLElement
    {
        if (item.type === "separator")
        {
            return createElement("div", [`${CLS}-menu-separator`]);
        }
        if (item.type === "header")
        {
            return createElement("div", [`${CLS}-menu-header`], item.label);
        }

        const entry = this.buildMenuEntryButton(item);
        this.appendMenuEntryContent(entry, item);

        if (item.children && item.children.length > 0)
        {
            this.attachSubmenuBehaviour(entry, item);
        }
        else
        {
            this.attachMenuItemClick(entry, item);
        }
        return entry;
    }

    private buildMenuEntryButton(item: RibbonMenuItem): HTMLElement
    {
        // A link a person can open in a new tab, unless it is disabled, which a link cannot be.
        if (item.href !== undefined && !item.disabled)
        {
            const link = createElement("a", [`${CLS}-menu-entry`]);
            setAttr(link, { "href": item.href, "role": "menuitem" });
            return link;
        }
        const entry = createElement("button", [`${CLS}-menu-entry`]);
        setAttr(entry, { "type": "button", "role": "menuitem" });
        if (item.disabled)
        {
            (entry as HTMLButtonElement).disabled = true;
            setAttr(entry, { "aria-disabled": "true" });
        }
        return entry;
    }

    private appendMenuEntryContent(
        entry: HTMLElement, item: RibbonMenuItem
    ): void
    {
        if (item.icon)
        {
            const icon = createIcon(item.icon, [`${CLS}-menu-entry-icon`]);
            entry.appendChild(icon);
        }
        entry.appendChild(createElement("span", [`${CLS}-menu-entry-label`], item.label));
        if (item.shortcut)
        {
            entry.appendChild(createElement("span", [`${CLS}-menu-entry-shortcut`], item.shortcut));
        }
    }

    private attachSubmenuBehaviour(
        entry: HTMLElement, item: RibbonMenuItem
    ): void
    {
        const arrow = createIcon("bi bi-chevron-right", [`${CLS}-menu-submenu-arrow`]);
        entry.appendChild(arrow);

        const sub = this.buildMenuDropdown(item.children!);
        sub.classList.add(`${CLS}-menu-submenu`);
        sub.style.display = "none";

        // A click or a tap opens the submenu at once, since a touch pointer has no hover (#241). Hover opens and
        // closes it after a delay, for a mouse or a pen: a tap sends a pointerleave at once, which would close it.
        entry.addEventListener("click", (e: MouseEvent) =>
        {
            if (sub.contains(e.target as Node)) { return; }
            this.scheduleSubmenu(item.id, sub, true, 0);
        });
        entry.addEventListener("pointerenter", (e: PointerEvent) =>
        {
            if (e.pointerType !== "touch") { this.scheduleSubmenu(item.id, sub, true); }
        });
        entry.addEventListener("pointerleave", (e: PointerEvent) =>
        {
            if (e.pointerType !== "touch") { this.scheduleSubmenu(item.id, sub, false); }
        });
        entry.appendChild(sub);
    }

    private attachMenuItemClick(
        entry: HTMLElement, item: RibbonMenuItem
    ): void
    {
        entry.addEventListener("click", () =>
        {
            if (!item.disabled)
            {
                safeCallback(item.onClick);
                this.emitControlClick(item.id, null);
                this.closeAllMenus();
            }
        });
    }

    private scheduleSubmenu(
        id: string, sub: HTMLElement, show: boolean, delay = SUBMENU_DELAY_MS
    ): void
    {
        const existing = this.submenuTimers.get(id);
        if (existing !== undefined) { clearTimeout(existing); }

        if (show && delay === 0)
        {
            this.submenuTimers.delete(id);
            sub.style.display = "flex";
            return;
        }
        if (show)
        {
            const timer = window.setTimeout(() =>
            {
                sub.style.display = "flex";
                this.submenuTimers.delete(id);
            }, SUBMENU_DELAY_MS);
            this.submenuTimers.set(id, timer);
        }
        else
        {
            const timer = window.setTimeout(() =>
            {
                sub.style.display = "none";
                this.submenuTimers.delete(id);
            }, SUBMENU_DELAY_MS);
            this.submenuTimers.set(id, timer);
        }
    }

    private clearSubmenuTimers(): void
    {
        for (const t of this.submenuTimers.values()) { clearTimeout(t); }
        this.submenuTimers.clear();
    }

    private toggleMenu(
        id: string, trigger: HTMLElement, dropdown: HTMLElement
    ): void
    {
        if (this.openMenuId === id)
        {
            this.closeAllMenus();
        }
        else
        {
            this.closeAllMenus();
            this.openMenu(id, trigger, dropdown);
        }
    }

    private openMenu(
        id: string, trigger: HTMLElement, dropdown: HTMLElement
    ): void
    {
        this.openMenuId = id;
        dropdown.style.display = "flex";
        trigger.setAttribute("aria-expanded", "true");
        this.positionMenuDropdown(trigger, dropdown);
    }

    private closeAllMenus(): void
    {
        this.openMenuId = null;
        this.clearSubmenuTimers();
        for (const dd of this.menuDropdownEls.values())
        {
            dd.style.display = "none";
            const subs = dd.querySelectorAll(`.${CLS}-menu-submenu`);
            subs.forEach(s => (s as HTMLElement).style.display = "none");
        }
        for (const m of [...this.menuBarItems, ...this.appMenuItems])
        {
            m.trigger.setAttribute("aria-expanded", "false");
        }
    }

    private positionMenuDropdown(
        trigger: HTMLElement, dropdown: HTMLElement
    ): void
    {
        const tr = trigger.getBoundingClientRect();
        dropdown.style.position = "fixed";
        dropdown.style.top = `${tr.bottom}px`;
        dropdown.style.left = `${tr.left}px`;
        dropdown.style.zIndex = String(Z_RIBBON_DROPDOWN);
    }

    /** The enabled items of one menu, in order, leaving out the items of its submenus. */
    private menuEntries(menu: HTMLElement): HTMLElement[]
    {
        return Array.from(menu.children).filter((el): el is HTMLElement =>
            el.matches(`.${CLS}-menu-entry:not([disabled])`));
    }

    /** Focuses the menu bar's trigger at the index, wrapping, and makes it the one Tab stop (#419). */
    private focusMenuTrigger(bar: MenuBarEntry[], index: number): HTMLElement
    {
        const count = bar.length;
        const target = bar[(index + count) % count].trigger;
        for (const m of bar) { m.trigger.tabIndex = m.trigger === target ? 0 : -1; }
        target.focus();
        return target;
    }

    /** Opens the menu at the index, wrapping, and focuses its first or last item (#419). */
    private openMenuAt(bar: MenuBarEntry[], index: number, focus: "first" | "last"): void
    {
        const count = bar.length;
        const m = bar[(index + count) % count];
        this.focusMenuTrigger(bar, index);
        this.closeAllMenus();
        this.openMenu(m.def.id, m.trigger, m.dropdown);
        const items = this.menuEntries(m.dropdown);
        items[focus === "first" ? 0 : items.length - 1]?.focus();
    }

    /**
     * The menu bar's keys on a trigger (#419): ArrowLeft and ArrowRight move between the triggers and wrap, and open
     * the next menu when one is open. Home and End go to the first and last. ArrowDown, Enter and Space open the
     * menu at its first item, and ArrowUp at its last.
     */
    private handleMenuTriggerKey(e: KeyboardEvent, bar: MenuBarEntry[], index: number): void
    {
        if (typeof e.key !== "string") { return; }
        logTrace("menu bar keydown:", { key: e.key.length > 1 ? e.key : "(char)", index });
        const move = (to: number): void =>
        {
            e.preventDefault();
            if (this.openMenuId) { this.openMenuAt(bar, to, "first"); }
            else { this.focusMenuTrigger(bar, to); }
        };
        switch (e.key)
        {
            case "ArrowRight": move(index + 1); break;
            case "ArrowLeft": move(index - 1); break;
            case "Home": e.preventDefault(); this.focusMenuTrigger(bar, 0); break;
            case "End": e.preventDefault(); this.focusMenuTrigger(bar, -1); break;
            case "ArrowDown":
            case "Enter":
            case " ":
                e.preventDefault();
                this.openMenuAt(bar, index, "first");
                break;
            case "ArrowUp": e.preventDefault(); this.openMenuAt(bar, index, "last"); break;
            default: break;
        }
    }

    /**
     * The keys in an open menu of the menu bar and in its submenus (#419). ArrowDown and ArrowUp move between the
     * enabled items and wrap, and Home and End go to the first and last. ArrowRight opens an item's submenu, or else
     * the next menu. ArrowLeft and Escape close a submenu and return to its item. In a top menu, ArrowLeft opens the
     * previous menu, Escape closes the menu and returns to its trigger, and Tab closes it.
     */
    private handleMenuKey(e: KeyboardEvent, bar: MenuBarEntry[], index: number, dropdown: HTMLElement): void
    {
        if (typeof e.key !== "string") { return; }
        logTrace("menu keydown:", { key: e.key.length > 1 ? e.key : "(char)", index });
        const active = document.activeElement as HTMLElement;
        const menu = active.closest("[role=\"menu\"]") as HTMLElement;
        const items = this.menuEntries(menu);
        const at = items.indexOf(active);
        const go = (i: number): void => { e.preventDefault(); items[(i + items.length) % items.length]?.focus(); };
        const closeSubmenu = (): void =>
        {
            menu.style.display = "none";
            (menu.parentElement as HTMLElement).focus();
        };
        switch (e.key)
        {
            case "ArrowDown": go(at + 1); break;
            case "ArrowUp": go(at < 0 ? -1 : at - 1); break;
            case "Home": go(0); break;
            case "End": go(-1); break;
            case "ArrowRight":
                e.preventDefault();
                this.openSubmenuOrNext(active, bar, index);
                break;
            case "ArrowLeft":
                e.preventDefault();
                if (menu !== dropdown) { closeSubmenu(); }
                // A menu bar of one menu, such as the header's app menu, has no previous menu.
                else if (bar.length > 1) { this.openMenuAt(bar, index - 1, "first"); }
                break;
            case "Escape":
                e.preventDefault();
                e.stopPropagation();
                if (menu === dropdown) { this.closeAllMenus(); this.focusMenuTrigger(bar, index); }
                else { closeSubmenu(); }
                break;
            case "Tab": this.closeAllMenus(); break;
            default: break;
        }
    }

    /** ArrowRight in a menu: opens the focused item's submenu at its first item, or else the next menu (#419). */
    private openSubmenuOrNext(active: HTMLElement, bar: MenuBarEntry[], index: number): void
    {
        const sub = active.querySelector(`:scope > .${CLS}-menu-submenu`) as HTMLElement | null;
        if (!sub)
        {
            if (bar.length > 1) { this.openMenuAt(bar, index + 1, "first"); }
            return;
        }
        sub.style.display = "flex";
        this.menuEntries(sub)[0]?.focus();
    }

    // ── Tab bar ──

    private buildTabBar(): HTMLElement
    {
        const bar = createElement("div", [`${CLS}-tabbar`]);
        if (this.header) { bar.classList.add(`${CLS}-tabbar-header`); }
        this.populateTabBar(bar);
        return bar;
    }

    /**
     * Fills the tab row. The tabs sit in their own tablist, which scrolls when they do not fit, and the status area
     * and the collapse button sit beside it in the row, because a tablist holds only tabs (#415).
     */
    private populateTabBar(bar: HTMLElement): void
    {
        clearChildren(bar);
        this.tabEls.clear();
        this.statusBarEl = null;

        if (this.headerStartEl) { bar.appendChild(this.headerStartEl); }

        const tabList = createElement("div", [`${CLS}-tabbar-tabs`]);
        setAttr(tabList, { "role": "tablist" });
        // Canvas anchors name this scrolling region rather than counting it (ADR-162).
        tabList.setAttribute("data-dui-region", "ribbon:tabbar");
        for (const tab of this.tabs)
        {
            const btn = this.buildTabButton(tab);
            this.tabEls.set(tab.id, btn);
            tabList.appendChild(btn);
        }
        bar.appendChild(tabList);
        this.tabListEl = tabList;
        this.closeMoreMenu(false);
        this.moreBtnEl = this.buildMoreButton();
        bar.appendChild(this.moreBtnEl);
        if (this.headerSearchEl) { bar.appendChild(this.headerSearchEl); }

        if (this.statusBarContent)
        {
            bar.appendChild(this.buildStatusBar());
        }

        if (this.opts.collapsible)
        {
            bar.appendChild(this.buildCollapseButton());
        }
        this.watchRow();
    }

    private buildTabButton(tab: RibbonTab): HTMLElement
    {
        const btn = createElement("button", [`${CLS}-tab`], tab.label);
        setAttr(btn, {
            "type": "button", "role": "tab",
            "aria-selected": tab.id === this.activeTabId ? "true" : "false",
            "aria-controls": `${this.ribbonId}-panel`,
            "data-tab-id": tab.id,
        });
        if (tab.contextual)
        {
            btn.classList.add(`${CLS}-tab-contextual`);
            if (tab.accentColor)
            {
                btn.style.setProperty("--ribbon-contextual-accent", tab.accentColor);
            }
            btn.style.display = "none";
        }
        if (tab.id === this.activeTabId) { btn.classList.add(`${CLS}-tab-active`); }
        if (tab.keyTip) { btn.dataset.keyTip = tab.keyTip; }
        btn.addEventListener("click", () => this.handleTabClick(tab));
        return btn;
    }

    private buildCollapseButton(): HTMLElement
    {
        const btn = createElement("button", [`${CLS}-collapse-btn`]);
        const label = this.collapsed ? "Expand ribbon" : "Collapse ribbon";
        setAttr(btn, { "type": "button", "aria-label": label, "title": label });
        const icon = createIcon(this.collapsed ? "bi bi-chevron-down" : "bi bi-chevron-up");
        btn.appendChild(icon);
        btn.addEventListener("click", () => this.toggleCollapse());
        btn.dataset.collapseBtn = "true";
        return btn;
    }

    /** Creates the .ribbon-tabbar-status wrapper and resolves the content. */
    private buildStatusBar(): HTMLElement
    {
        const wrapper = createElement("div", [`${CLS}-tabbar-status`]);
        const content = this.resolveStatusBarContent();
        if (content)
        {
            wrapper.appendChild(content);
        }
        this.statusBarEl = wrapper;
        return wrapper;
    }

    /** Resolves statusBarContent — calls factory once or returns the element. */
    private resolveStatusBarContent(): HTMLElement | null
    {
        if (!this.statusBarContent) { return null; }
        if (typeof this.statusBarContent === "function")
        {
            return this.statusBarContent();
        }
        return this.statusBarContent;
    }

    public setStatusBar(
        element: HTMLElement | (() => HTMLElement) | null
    ): void
    {
        if (this.destroyed) { return; }
        this.statusBarContent = element;

        // Remove existing status bar wrapper
        if (this.statusBarEl)
        {
            this.statusBarEl.remove();
            this.statusBarEl = null;
        }

        // Insert new wrapper if content provided
        if (element && this.tabBarEl)
        {
            const wrapper = this.buildStatusBar();
            const collapseBtn = this.tabBarEl.querySelector(
                `[data-collapse-btn]`
            );
            if (collapseBtn)
            {
                this.tabBarEl.insertBefore(wrapper, collapseBtn);
            }
            else
            {
                this.tabBarEl.appendChild(wrapper);
            }
        }
        this.watchRow();
        logInfo("statusBar updated");
    }

    public getStatusBarElement(): HTMLElement | null
    {
        return this.statusBarEl;
    }

    public setHeader(changes: Partial<RibbonHeader>): void
    {
        if (this.destroyed) { return; }
        if (!this.header)
        {
            throw new Error(`${LOG_PREFIX} setHeader: this Ribbon has no header. Pass header to createRibbon.`);
        }
        checkHeader(changes, "setHeader");
        this.header = { ...this.header, ...changes };
        logInfo("header changed:", Object.keys(changes));
        if (!this.tabBarEl) { return; }

        const oldSearch = this.headerSearchEl;
        this.buildHeader();
        if (oldSearch && this.headerSearchEl) { oldSearch.replaceWith(this.headerSearchEl); }
        else if (oldSearch) { oldSearch.remove(); }
        else if (this.headerSearchEl) { this.moreBtnEl?.after(this.headerSearchEl); }
        this.fitRow();
    }

    // ── Header (specs/ribbon-header.prd.md) ──

    /**
     * Builds the header's parts from this.header: the start of the row (the switcher, the app, the document and the
     * customer) in place, so it keeps its spot in the row, and the search button anew.
     */
    private buildHeader(): void
    {
        const header = this.header as RibbonHeader;
        if (header.appSwitcher && !this.headerSwitcherEl)
        {
            const switcher = header.appSwitcher;
            this.headerSwitcherEl = typeof switcher === "function" ? switcher() : switcher;
        }

        const start = this.headerStartEl ?? createElement("div", [`${CLS}-header-start`]);
        clearChildren(start);
        if (this.headerSwitcherEl) { start.appendChild(this.headerSwitcherEl); }
        start.appendChild(this.buildHeaderApp(header.app));
        if (header.document) { start.appendChild(this.buildHeaderDocument(header.document)); }
        if (header.tenantName)
        {
            start.appendChild(createElement("span", [`${CLS}-header-tenant`], header.tenantName));
        }
        this.headerStartEl = start;
        this.headerSearchEl = header.search ? this.buildHeaderSearch(header.search) : null;
        logInfo("header built:", { menu: !!header.app.menu, icon: !!header.app.icon, document: !!header.document,
            tenant: !!header.tenantName, search: !!header.search, switcher: !!this.headerSwitcherEl });
    }

    /** The app's logo or icon and name: a menu bar of one menu when the app has a menu, and plain text when not. */
    private buildHeaderApp(app: RibbonHeaderApp): HTMLElement
    {
        const fill = (target: HTMLElement): void =>
        {
            if (app.logo)
            {
                const logo = document.createElement("img");
                logo.className = `${CLS}-header-app-logo`;
                logo.src = app.logo;
                logo.alt = "";
                target.appendChild(logo);
            }
            if (app.icon)
            {
                target.appendChild(createIcon(app.icon, [`${CLS}-header-app-icon`]));
            }
            target.appendChild(createElement("span", [`${CLS}-header-app-name`], app.name));
        };

        this.appMenuItems = [];
        if (!app.menu)
        {
            const plain = createElement("span", [`${CLS}-header-app`]);
            fill(plain);
            return plain;
        }

        const bar = createElement("div", [`${CLS}-header-app`]);
        setAttr(bar, { "role": "menubar", "aria-label": app.name });
        const def: RibbonMenuBarItem = { id: `${this.ribbonId}-app-menu`, label: app.name, keyTip: app.keyTip,
            items: app.menu };
        bar.appendChild(this.buildMenuBarItem(def, this.appMenuItems));
        const trigger = this.appMenuItems[0].trigger;
        clearChildren(trigger);
        fill(trigger);
        const chevron = createIcon("bi bi-chevron-down", [`${CLS}-header-app-chevron`]);
        trigger.appendChild(chevron);
        return bar;
    }

    /** The document's name after a slash: a button that renames it when editable, and plain text when not. */
    private buildHeaderDocument(doc: RibbonHeaderDocument): HTMLElement
    {
        const wrap = createElement("span", [`${CLS}-header-document`]);
        const slash = createElement("span", [`${CLS}-header-document-slash`], "/");
        setAttr(slash, { "aria-hidden": "true" });
        wrap.appendChild(slash);

        const name = createElement(doc.editable ? "button" : "span", [`${CLS}-header-document-name`], doc.name);
        setAttr(name, { "title": doc.name });
        if (doc.editable)
        {
            // The visible name stays in the accessible name (WCAG 2.5.3).
            setAttr(name, { "type": "button", "aria-label": `Rename ${doc.name}` });
            name.addEventListener("click", () => this.startRename(name));
        }
        wrap.appendChild(name);
        return wrap;
    }

    /**
     * Turns the document's name into a text field. Enter or leaving the field commits, and the row reports the new
     * name. Escape puts the old name back. A name that is empty or only spaces is refused, and the old one comes back.
     */
    private startRename(name: HTMLElement): void
    {
        const doc = (this.header as RibbonHeader).document as RibbonHeaderDocument;
        const input = document.createElement("input");
        input.type = "text";
        input.className = `${CLS}-header-document-input`;
        input.value = doc.name;
        setAttr(input, { "aria-label": "Document name" });
        let finished = false;

        const finish = (commit: boolean, refocus: boolean): void =>
        {
            if (finished) { return; }
            finished = true;
            const next = input.value.trim();
            input.replaceWith(name);
            if (refocus) { name.focus(); }
            if (!commit || next === "" || next === doc.name) { return; }
            (this.header as RibbonHeader).document = { ...doc, name: next };
            name.textContent = next;
            setAttr(name, { "title": next, "aria-label": `Rename ${next}` });
            logInfo("document renamed:", { id: doc.id });
            this.emitControlClick(doc.id, next);
        };

        input.addEventListener("keydown", (e: KeyboardEvent) =>
        {
            if (typeof e.key !== "string") { return; }
            logTrace("rename keydown:", { key: e.key.length > 1 ? e.key : "(char)" });
            if (e.key === "Enter")
            {
                e.preventDefault();
                finish(true, true);
            }
            else if (e.key === "Escape")
            {
                e.preventDefault();
                e.stopPropagation();
                finish(false, true);
            }
        });
        input.addEventListener("blur", () => finish(true, false));
        name.replaceWith(input);
        input.focus();
        input.select();
    }

    /** The search button: it looks like a field, and pressing it reports its id, so the host opens its search. */
    private buildHeaderSearch(search: RibbonHeaderSearch): HTMLElement
    {
        const label = search.label ?? "Search";
        const btn = createElement("button", [`${CLS}-header-search`]);
        setAttr(btn, { "type": "button", "aria-label": label, "title": label });
        const icon = createIcon("bi bi-search", [`${CLS}-header-search-icon`]);
        btn.appendChild(icon);
        btn.appendChild(createElement("span", [`${CLS}-header-search-label`], label));
        if (search.shortcutLabel)
        {
            const kbd = createElement("kbd", [`${CLS}-header-search-shortcut`], search.shortcutLabel);
            setAttr(kbd, { "aria-hidden": "true" });
            btn.appendChild(kbd);
        }
        btn.addEventListener("click", () => this.emitControlClick(search.id, null));
        return btn;
    }

    /** Watches the row's width, so it gives up parts as it narrows and takes them back as it widens. */
    private initRowObserver(): void
    {
        if (!this.tabBarEl) { return; }
        this.rowObserver = new ResizeObserver(debounce(() => this.fitRow(), DEBOUNCE_RESIZE_MS));
        this.watchRow();
        requestAnimationFrame(() => this.fitRow());
    }

    /**
     * Points the row's observer at the row, the header's start and the status area. The host's parts in those two
     * change width on their own while the row keeps its width, and the tabs then have less or more room (#455).
     */
    private watchRow(): void
    {
        const observer = this.rowObserver;
        if (!observer || !this.tabBarEl) { return; }
        observer.disconnect();
        for (const el of [this.tabBarEl, this.headerStartEl, this.statusBarEl])
        {
            if (el) { observer.observe(el); }
        }
    }

    /**
     * Makes the tabs fit their row (specs/ribbon-header.prd.md, section 5). After undoing every fold, it takes them in
     * order while the tabs do not fit: the header's customer and search's text, then the last tab into More, one at a
     * time, then the document's width and the app's name. The active tab and visible contextual tabs never fold. A
     * Ribbon with no header only folds tabs. A fit queued before destroy() does nothing after it.
     */
    private fitRow(): void
    {
        if (this.destroyed) { return; }
        const row = this.tabBarEl;
        const list = this.tabListEl;
        const more = this.moreBtnEl;
        if (!row || !list || !more) { return; }

        for (const fold of [...HEADER_FOLDS_BEFORE, ...HEADER_FOLDS_AFTER])
        {
            row.classList.remove(`${CLS}-fold-${fold}`);
        }
        for (const el of this.tabEls.values()) { el.classList.remove(TAB_FOLDED); }
        more.hidden = true;
        const overflows = (): boolean => list.scrollWidth - list.clientWidth > 1;
        const taken: string[] = [];
        const take = (folds: readonly string[]): void =>
        {
            for (const fold of folds)
            {
                if (!overflows()) { return; }
                row.classList.add(`${CLS}-fold-${fold}`);
                taken.push(fold);
            }
        };

        if (this.header) { take(HEADER_FOLDS_BEFORE); }
        const foldable = this.tabs.filter((t) => t.id !== this.activeTabId && !t.contextual)
            .map((t) => this.tabEls.get(t.id) as HTMLElement)
            .filter((el) => el.style.display !== "none")
            .reverse();
        let tabs = 0;
        while (tabs < foldable.length && overflows())
        {
            foldable[tabs].classList.add(TAB_FOLDED);
            more.hidden = false;
            tabs += 1;
        }
        if (this.header) { take(HEADER_FOLDS_AFTER); }

        const summary = `${taken.join(",")}|${tabs}`;
        if (summary !== this.rowFolds)
        {
            logTrace("row folds:", { header: taken, tabs, width: row.clientWidth });
            this.rowFolds = summary;
        }
    }

    // ── More (specs/ribbon-header.prd.md, section 5) ──

    /** More: a menu button after the tabs, shown while some tabs are folded. It sits outside the tablist (#415). */
    private buildMoreButton(): HTMLElement
    {
        const btn = createElement("button", [`${CLS}-tab-more`]);
        setAttr(btn, { "type": "button", "aria-haspopup": "menu", "aria-expanded": "false" });
        btn.appendChild(createElement("span", [], "More"));
        const chevron = createIcon("bi bi-chevron-down", [`${CLS}-tab-more-chevron`]);
        btn.appendChild(chevron);
        btn.hidden = true;
        btn.addEventListener("click", () =>
        {
            if (this.moreMenuEl) { this.closeMoreMenu(false); }
            else { this.openMoreMenu("first"); }
        });
        btn.addEventListener("keydown", (e: KeyboardEvent) =>
        {
            if (typeof e.key !== "string") { return; }
            logTrace("more keydown:", { key: e.key.length > 1 ? e.key : "(char)" });
            if (e.key === "ArrowDown") { e.preventDefault(); this.openMoreMenu("first"); }
            else if (e.key === "ArrowUp") { e.preventDefault(); this.openMoreMenu("last"); }
        });
        return btn;
    }

    /** Opens the menu of the folded tabs under More, focused on its first or last item. */
    private openMoreMenu(focus: "first" | "last"): void
    {
        const btn = this.moreBtnEl;
        if (!btn || btn.hidden) { return; }
        this.closeMoreMenu(false);

        const menu = createElement("div", [`${CLS}-menu-dropdown`, `${CLS}-tab-more-menu`]);
        setAttr(menu, { "role": "menu", "aria-label": "More tabs" });
        for (const tab of this.tabs)
        {
            if (!this.tabEls.get(tab.id)?.classList.contains(TAB_FOLDED)) { continue; }
            const item = createElement("button", [`${CLS}-menu-entry`]);
            setAttr(item, { "type": "button", "role": "menuitem", "data-tab-id": tab.id });
            item.appendChild(createElement("span", [`${CLS}-menu-entry-label`], tab.label));
            item.addEventListener("click", () => this.pickFoldedTab(tab));
            menu.appendChild(item);
        }
        menu.addEventListener("keydown", (e: KeyboardEvent) => this.handleMoreMenuKey(e, menu));
        btn.after(menu);
        this.positionMenuDropdown(btn, menu);
        btn.setAttribute("aria-expanded", "true");
        this.moreMenuEl = menu;
        const items = this.menuEntries(menu);
        items[focus === "first" ? 0 : items.length - 1]?.focus();
    }

    /** Closes the menu of the folded tabs, and returns the focus to More when asked. */
    private closeMoreMenu(refocus: boolean): void
    {
        if (!this.moreMenuEl) { return; }
        this.moreMenuEl.remove();
        this.moreMenuEl = null;
        this.moreBtnEl?.setAttribute("aria-expanded", "false");
        if (refocus) { this.moreBtnEl?.focus(); }
    }

    /** Shows a tab picked from More. It is active now, so it comes back into the row, and the focus goes to it. */
    private pickFoldedTab(tab: RibbonTab): void
    {
        this.closeMoreMenu(false);
        this.handleTabClick(tab);
        this.tabEls.get(tab.id)?.focus();
    }

    /** The keys in the menu of the folded tabs: the arrows, Home and End move, Escape closes, Tab closes. */
    private handleMoreMenuKey(e: KeyboardEvent, menu: HTMLElement): void
    {
        if (typeof e.key !== "string") { return; }
        logTrace("more menu keydown:", { key: e.key.length > 1 ? e.key : "(char)" });
        const items = this.menuEntries(menu);
        const at = items.indexOf(document.activeElement as HTMLElement);
        const go = (i: number): void => { e.preventDefault(); items[(i + items.length) % items.length]?.focus(); };
        switch (e.key)
        {
            case "ArrowDown": go(at + 1); break;
            case "ArrowUp": go(at < 0 ? -1 : at - 1); break;
            case "Home": go(0); break;
            case "End": go(-1); break;
            case "Escape":
                e.preventDefault();
                e.stopPropagation();
                this.closeMoreMenu(true);
                break;
            case "Tab": this.closeMoreMenu(false); break;
            default: break;
        }
    }

    private rebuildTabBar(): void
    {
        if (this.tabBarEl) { this.populateTabBar(this.tabBarEl); }
        this.fitRow();
    }

    private updateTabBar(): void
    {
        for (const [id, el] of this.tabEls)
        {
            const isActive = id === this.activeTabId;
            el.classList.toggle(`${CLS}-tab-active`, isActive);
            el.setAttribute("aria-selected", isActive ? "true" : "false");
        }
    }

    private updateCollapseBtn(): void
    {
        if (!this.tabBarEl) { return; }
        const btn = this.tabBarEl.querySelector(`[data-collapse-btn]`) as HTMLElement;
        if (!btn) { return; }
        const label = this.collapsed ? "Expand ribbon" : "Collapse ribbon";
        setAttr(btn, { "aria-label": label, "title": label });
        const icon = btn.querySelector("i");
        if (icon)
        {
            icon.className = "";
            addIconClasses(icon, this.collapsed ? "bi bi-chevron-down" : "bi bi-chevron-up");
        }
    }

    private handleTabClick(tab: RibbonTab): void
    {
        if (tab.backstage)
        {
            this.openBackstage();
            return;
        }

        if (this.collapsed && this.tempExpanded && this.activeTabId === tab.id)
        {
            this.tempExpanded = false;
            this.clearAutoCollapseTimer();
            this.hidePanel();
            return;
        }

        this.setActiveTab(tab.id);
    }

    // ── Panel ──

    private buildPanel(): HTMLElement
    {
        const panel = createElement("div", [`${CLS}-panel`]);
        setAttr(panel, {
            "role": "tabpanel",
            "id": `${this.ribbonId}-panel`,
        });
        panel.style.height = `${this.opts.panelHeight}px`;
        return panel;
    }

    private showPanel(): void
    {
        if (this.panelEl) { this.panelEl.style.display = ""; }
    }

    private hidePanel(): void
    {
        if (this.panelEl) { this.panelEl.style.display = "none"; }
    }

    // ============================================================================
    // S8: PRIVATE — TAB CONTENT & GROUPS
    // ============================================================================

    private swapTabContent(tabId: string): void
    {
        if (!this.panelEl) { return; }

        // Detach current content
        while (this.panelEl.firstChild)
        {
            this.panelEl.removeChild(this.panelEl.firstChild);
        }

        // Check cache
        let content = this.tabContentEls.get(tabId);
        if (!content)
        {
            const tab = this.findTab(tabId);
            if (!tab) { return; }
            content = this.buildTabContent(tab);
            this.tabContentEls.set(tabId, content);
            this.applyPendingState();
        }

        this.panelEl.appendChild(content);
        this.flushMounts();

        if (this.opts.adaptive)
        {
            this.runAdaptiveCollapse();
        }
    }

    private buildTabContent(tab: RibbonTab): HTMLElement
    {
        const wrapper = createElement("div", [`${CLS}-tab-content`]);

        for (let i = 0; i < tab.groups.length; i++)
        {
            if (i > 0)
            {
                wrapper.appendChild(
                    createElement("div", [`${CLS}-group-separator`])
                );
            }
            const groupEl = this.buildGroup(tab.groups[i]);
            wrapper.appendChild(groupEl);
        }

        return wrapper;
    }

    private buildGroup(group: RibbonGroup): HTMLElement
    {
        const el = createElement("div", [`${CLS}-group`]);
        setAttr(el, { "role": "group", "aria-label": group.label || group.id, "data-group-id": group.id });

        const content = createElement("div", [`${CLS}-group-content`]);
        if (this.opts.groupOverflow === "visible")
        {
            content.style.overflow = "visible";
        }

        this.buildGroupControls(content, group.controls);
        el.appendChild(content);

        if (group.label)
        {
            const label = createElement("div", [`${CLS}-group-label`], group.label);
            el.appendChild(label);
        }
        else
        {
            el.classList.add(`${CLS}-group-no-label`);
        }

        this.groupEls.set(group.id, el);
        this.groupStages.set(group.id, 0);
        return el;
    }

    private buildGroupControls(
        container: HTMLElement, controls: RibbonControl[]
    ): void
    {
        const ctx = { stack: null as HTMLElement | null, count: 0,
            rowParent: null as HTMLElement | null, row: null as HTMLElement | null };

        for (const ctrl of controls)
        {
            if (ctrl.hidden) { continue; }
            if (ctrl.type === "row-break")
            {
                this.handleRowBreak(container, ctx);
                continue;
            }
            const size = ctrl.size || "small";
            const stackable = (size === "small" || size === "mini") && ctrl.type !== "separator";
            if (ctx.row && stackable) { ctx.row.appendChild(this.buildControl(ctrl)); }
            else if (stackable)       { this.appendToStack(container, ctx, ctrl); }
            else                      { this.appendDirect(container, ctx, ctrl); }
        }
    }

    /**
     * Handles a row-break control by flushing the current stack
     * so subsequent small controls start in a new vertical column.
     */
    private handleRowBreak(
        _container: HTMLElement, ctx: { stack: HTMLElement | null; count: number;
            rowParent: HTMLElement | null; row: HTMLElement | null }
    ): void
    {
        ctx.stack = null;
        ctx.count = 0;
        ctx.row = null;
        ctx.rowParent = null;
    }

    private appendToStack(
        container: HTMLElement, ctx: { stack: HTMLElement | null; count: number },
        ctrl: RibbonControl
    ): void
    {
        if (!ctx.stack || ctx.count >= 3)
        {
            ctx.stack = createElement("div", [`${CLS}-stack`]);
            container.appendChild(ctx.stack);
            ctx.count = 0;
        }
        ctx.stack.appendChild(this.buildControl(ctrl));
        ctx.count++;
    }

    private appendDirect(
        container: HTMLElement, ctx: { stack: HTMLElement | null; count: number;
            rowParent: HTMLElement | null; row: HTMLElement | null },
        ctrl: RibbonControl
    ): void
    {
        ctx.stack = null; ctx.count = 0;
        ctx.row = null; ctx.rowParent = null;
        container.appendChild(this.buildControl(ctrl));
    }


    // ============================================================================
    // S9: PRIVATE — CONTROL BUILDERS
    // ============================================================================

    private buildControl(ctrl: RibbonControl): HTMLElement
    {
        let el: HTMLElement;

        switch (ctrl.type)
        {
            case "button":       el = this.buildButton(ctrl); break;
            case "split-button": el = this.buildSplitButton(ctrl); break;
            case "gallery":      el = this.buildGalleryControl(ctrl); break;
            case "dropdown":     el = this.buildDropdown(ctrl); break;
            case "input":        el = this.buildInput(ctrl); break;
            case "color":        el = this.buildColorPicker(ctrl); break;
            case "number":       el = this.buildNumberSpinner(ctrl); break;
            case "checkbox":     el = this.buildCheckboxControl(ctrl); break;
            case "toggle":       el = this.buildToggleControl(ctrl); break;
            case "separator":    el = this.buildSeparator(); break;
            case "row-break":    el = createElement("div", []); break;
            case "label":        el = this.buildLabelControl(ctrl); break;
            case "custom":       el = this.buildCustomControl(ctrl); break;
            default:             el = createElement("div", []); break;
        }

        const ctrlSize = ctrl.size || "large";
        el.classList.add(`${CLS}-size-${ctrlSize}`);
        if (ctrl.cssClass) { el.classList.add(ctrl.cssClass); }
        if (ctrl.disabled) { el.classList.add(`${CLS}-control-disabled`); }

        this.controlEls.set(ctrl.id, el);
        this.controlConfigs.set(ctrl.id, ctrl);
        return el;
    }

    private buildButton(btn: RibbonButton): HTMLElement
    {
        const size = btn.size || "small";
        const el = createElement("button", [`${CLS}-btn`, `${CLS}-btn-${size}`]);
        setAttr(el, { "type": "button", "data-control-id": btn.id });
        if (btn.tooltip) { setAttr(el, { "title": btn.tooltip, "aria-label": btn.tooltip }); }
        if (btn.toggle) { setAttr(el, { "aria-pressed": btn.active ? "true" : "false" }); }
        if (btn.disabled) { (el as HTMLButtonElement).disabled = true; }
        if (btn.keyTip) { el.dataset.keyTip = btn.keyTip; }
        if (btn.active) { el.classList.add(`${CLS}-control-active`); }
        this.appendButtonContent(el, btn, size);
        el.addEventListener("click", () => this.handleButtonClick(btn, el));
        return el;
    }

    private handleButtonClick(btn: RibbonButton, el: HTMLElement): void
    {
        if (btn.toggle)
        {
            btn.active = !btn.active;
            el.classList.toggle(`${CLS}-control-active`, btn.active);
            el.setAttribute("aria-pressed", btn.active ? "true" : "false");
        }
        safeCallback(btn.onClick, btn, btn.active || false);
        safeCallback(this.opts.onControlClick, btn.id);
        this.emitControlClick(btn.id, btn.toggle ? Boolean(btn.active) : null);
    }

    private appendButtonContent(
        el: HTMLElement, ctrl: RibbonControlBase, size: RibbonButtonSize
    ): void
    {
        if (ctrl.icon)
        {
            const icon = createIcon(ctrl.icon, [`${CLS}-btn-icon`]);
            el.appendChild(icon);
        }
        if (ctrl.label && size !== "mini")
        {
            el.appendChild(createElement("span", [`${CLS}-btn-label`], ctrl.label));
        }
    }

    private buildSplitButton(split: RibbonSplitButton): HTMLElement
    {
        const size = split.size || "small";
        const container = createElement("div", [
            `${CLS}-split`, `${CLS}-split-${size}`,
        ]);
        setAttr(container, { "data-control-id": split.id });

        if (split.options)
        {
            this.splitChecked.set(split.id, new Set(split.options.filter((o) => o.checked).map((o) => o.id)));
        }
        if (split.rememberLast) { this.splitPrimary.set(split.id, split.primary ?? split.menuItems[0].id); }
        const primary = this.buildSplitPrimary(split, size);
        const arrow = this.buildSplitArrow(split);
        const menu = this.buildSplitDropdown(split);

        arrow.addEventListener("click", (e) =>
        {
            e.stopPropagation();
            this.toggleSplitMenu(split.id, arrow, menu);
        });
        // ArrowDown on the arrow, and Alt+ArrowDown on the main part, open the menu, as SplitButton's do (#401).
        arrow.addEventListener("keydown", (e) =>
        {
            if (typeof e.key !== "string") { return; }
            logTrace("split arrow keydown:", { key: e.key.length > 1 ? e.key : "(char)" });
            if (e.key !== "ArrowDown" || e.altKey || e.ctrlKey) { return; }
            e.preventDefault();
            if (!(this.openPopupType === "split" && this.openPopupId === split.id))
            {
                this.toggleSplitMenu(split.id, arrow, menu);
            }
        });
        primary.addEventListener("keydown", (e) =>
        {
            if (typeof e.key !== "string") { return; }
            logTrace("split primary keydown:", { key: e.key.length > 1 ? e.key : "(char)", alt: e.altKey });
            if (e.key !== "ArrowDown" || !e.altKey) { return; }
            e.preventDefault();
            if (!(this.openPopupType === "split" && this.openPopupId === split.id))
            {
                this.toggleSplitMenu(split.id, arrow, menu);
            }
        });
        menu.addEventListener("keydown", (e) => { this.handleSplitMenuKey(e, split.id, arrow, menu); });

        container.appendChild(primary);
        container.appendChild(arrow);
        container.appendChild(menu);
        return container;
    }

    private buildSplitPrimary(
        split: RibbonSplitButton, size: RibbonButtonSize
    ): HTMLElement
    {
        const primary = createElement("button", [`${CLS}-split-primary`]);
        setAttr(primary, { "type": "button" });
        if (split.tooltip) { setAttr(primary, { "title": split.tooltip, "aria-label": split.tooltip }); }
        if (split.toggle) { setAttr(primary, { "aria-pressed": split.active ? "true" : "false" }); }
        if (split.disabled) { (primary as HTMLButtonElement).disabled = true; }
        if (split.active) { primary.classList.add(`${CLS}-control-active`); }
        if (split.keyTip) { primary.dataset.keyTip = split.keyTip; }
        if (split.rememberLast)
        {
            this.drawSplitFace(primary, split, size);
            primary.addEventListener("click", () => { this.runSplitItem(split, this.currentSplitItem(split), true); });
            return primary;
        }
        this.appendButtonContent(primary, split, size);

        primary.addEventListener("click", () =>
        {
            if (split.toggle)
            {
                split.active = !split.active;
                primary.classList.toggle(`${CLS}-control-active`, split.active);
                primary.setAttribute("aria-pressed", split.active ? "true" : "false");
            }
            const on = this.checkedOptions(split);
            safeCallback(split.onClick, split, split.active || false, on);
            safeCallback(this.opts.onControlClick, split.id);
            const value = split.toggle ? Boolean(split.active) : null;
            this.emitControlClick(split.id, value, split.options ? on : undefined);
        });
        return primary;
    }

    /** The ids of a split button's checked options, in their order. */
    private checkedOptions(split: RibbonSplitButton): string[]
    {
        const checked = this.splitChecked.get(split.id);
        const on = (o: RibbonSplitOption): boolean => (checked ? checked.has(o.id) : o.checked === true);
        return (split.options ?? []).filter(on).map((o) => o.id);
    }

    /** Every split button with options, in every tab, shown or not. */
    private splitsWithOptions(): RibbonSplitButton[]
    {
        return this.tabs.flatMap((t) => t.groups).flatMap((g) => g.controls)
            .filter((c): c is RibbonSplitButton => c.type === "split-button" && (c.options?.length ?? 0) > 0);
    }

    /**
     * Sets which of a split button's options are checked, without an event, as setState() does. A split button in a
     * tab not yet shown takes them when it is built.
     */
    private setSplitOptions(id: string, on: string[]): void
    {
        const split = this.splitsWithOptions().find((c) => c.id === id);
        const unknown = on.find((o) => !split?.options?.some((opt) => opt.id === o));
        if (!split || unknown !== undefined)
        {
            throw new Error(`${LOG_PREFIX} setState: "${id}" is not a split button with the option `
                + `"${unknown ?? ""}".`);
        }
        for (const option of split.options ?? []) { option.checked = on.includes(option.id); }
        const live = this.splitChecked.get(id);
        if (!live) { return; }
        live.clear();
        for (const o of on) { live.add(o); }
        for (const btn of Array.from(this.splitMenuEls.get(id)?.querySelectorAll<HTMLElement>(
            "[role=\"menuitemcheckbox\"]") ?? []))
        {
            btn.setAttribute("aria-checked", String(on.includes(btn.dataset.optionId ?? "")));
        }
    }

    /** The menu item on a rememberLast split button's main part. */
    private currentSplitItem(split: RibbonSplitButton): RibbonSplitMenuItem
    {
        const id = this.splitPrimary.get(split.id);
        return split.menuItems.find((i) => i.id === id) as RibbonSplitMenuItem;
    }

    /**
     * Draws a rememberLast split button's main part as its current item. Its name is the item's label, so a screen
     * reader hears which action it runs, and the control's tooltip stays its title.
     */
    private drawSplitFace(primary: HTMLElement, split: RibbonSplitButton, size: RibbonButtonSize): void
    {
        const item = this.currentSplitItem(split);
        primary.replaceChildren();
        this.appendButtonContent(primary, { ...split, label: item.label, icon: item.icon }, size);
        setAttr(primary, { "aria-label": item.label });
    }

    /**
     * Runs a split button's menu item: its onClick, then the control's onClick, onControlClick and the controlClick
     * event with the item's id. With rememberLast, a pick from the menu also makes it the main part's item.
     */
    private runSplitItem(split: RibbonSplitButton, item: RibbonSplitMenuItem, fromMain: boolean): void
    {
        if (item.disabled) { return; }
        const on = this.checkedOptions(split);
        safeCallback(item.onClick, item, on);
        if (fromMain) { safeCallback(split.onClick, split, false, on); }
        if (fromMain) { safeCallback(this.opts.onControlClick, split.id); }
        this.emitControlClick(split.id, item.id, split.options ? on : undefined);
        if (split.rememberLast && !fromMain) { this.setSplitPrimary(split, item.id); }
    }

    /** Makes a menu item a rememberLast split button's main part, and marks it in the menu. No event fires. */
    private setSplitPrimary(split: RibbonSplitButton, itemId: string): void
    {
        if (!split.menuItems.some((i) => i.id === itemId))
        {
            throw new Error(`${LOG_PREFIX} The split button "${split.id}" has no menu item "${itemId}".`);
        }
        this.splitPrimary.set(split.id, itemId);
        const el = this.controlEls.get(split.id);
        const primary = el?.querySelector<HTMLElement>(`.${CLS}-split-primary`);
        if (primary) { this.drawSplitFace(primary, split, split.size || "small"); }
        for (const btn of Array.from(this.splitMenuEls.get(split.id)?.querySelectorAll<HTMLElement>(
            "[role=\"menuitemradio\"]") ?? []))
        {
            btn.setAttribute("aria-checked", String(btn.dataset.itemId === itemId));
        }
    }

    private buildSplitArrow(split: RibbonSplitButton): HTMLElement
    {
        const arrow = createElement("button", [`${CLS}-split-arrow`]);
        setAttr(arrow, {
            "type": "button", "aria-haspopup": "true", "aria-expanded": "false",
            "aria-label": `${split.tooltip || split.label || ""} options`,
        });
        if (split.disabled) { (arrow as HTMLButtonElement).disabled = true; }
        const chevron = createIcon("bi bi-chevron-down");
        arrow.appendChild(chevron);
        return arrow;
    }

    private buildSplitDropdown(split: RibbonSplitButton): HTMLElement
    {
        const menu = createElement("div", [`${CLS}-split-menu`]);
        setAttr(menu, { "role": "menu" });
        menu.style.display = "none";
        this.buildSplitMenuItems(menu, split);
        this.splitMenuEls.set(split.id, menu);
        return menu;
    }

    private buildSplitMenuItems(
        menu: HTMLElement, split: RibbonSplitButton
    ): void
    {
        const current = this.splitPrimary.get(split.id);
        for (const item of split.menuItems)
        {
            const btn = createElement("button", [`${CLS}-split-menu-item`]);
            setAttr(btn, { "role": "menuitem", "type": "button" });
            if (split.rememberLast)
            {
                setAttr(btn, { "role": "menuitemradio", "aria-checked": String(item.id === current),
                    "data-item-id": item.id });
                btn.appendChild(this.buildSplitCheck());
            }
            if (item.disabled)
            {
                (btn as HTMLButtonElement).disabled = true;
                setAttr(btn, { "aria-disabled": "true" });
            }
            if (item.icon)
            {
                const icon = createIcon(item.icon, [`${CLS}-split-menu-icon`]);
                btn.appendChild(icon);
            }
            btn.appendChild(createElement("span", [], item.label));
            btn.addEventListener("click", () =>
            {
                this.runSplitItem(split, item, false);
                this.closeSplitMenu(this.splitArrow(split.id));
            });
            menu.appendChild(btn);
        }
        if (split.options?.length) { this.buildSplitOptions(menu, split); }
    }

    /** The check mark of a marked menu item, shown by the stylesheet when the item is aria-checked. */
    private buildSplitCheck(): HTMLElement
    {
        return createIcon("bi bi-check-lg", [`${CLS}-split-menu-check`]);
    }

    /** The options, after a separator: checkboxes a pick flips, closing the menu, as a menu checkbox does. */
    private buildSplitOptions(menu: HTMLElement, split: RibbonSplitButton): void
    {
        const rule = createElement("div", [`${CLS}-split-menu-separator`]);
        setAttr(rule, { "role": "separator" });
        menu.appendChild(rule);
        for (const option of split.options ?? [])
        {
            const btn = createElement("button", [`${CLS}-split-menu-item`, `${CLS}-split-menu-option`]);
            const checked = (): boolean => this.splitChecked.get(split.id)?.has(option.id) ?? false;
            setAttr(btn, { "role": "menuitemcheckbox", "type": "button", "aria-checked": String(checked()),
                "data-option-id": option.id });
            btn.appendChild(this.buildSplitCheck());
            btn.appendChild(createElement("span", [], option.label));
            btn.addEventListener("click", () =>
            {
                const set = this.splitChecked.get(split.id) as Set<string>;
                const now = !checked();
                if (now) { set.add(option.id); } else { set.delete(option.id); }
                btn.setAttribute("aria-checked", String(now));
                safeCallback(split.onOptionChange, option.id, now);
                // An agent hears the flip: the option's id, and the checked options after it.
                this.emitControlClick(split.id, option.id, this.checkedOptions(split));
                this.closeSplitMenu(this.splitArrow(split.id));
            });
            menu.appendChild(btn);
        }
    }

    private toggleSplitMenu(
        id: string, arrow: HTMLElement, menu: HTMLElement
    ): void
    {
        if (this.openPopupType === "split" && this.openPopupId === id)
        {
            this.closeAllPopups();
            return;
        }
        this.closeAllPopups();
        menu.style.display = "flex";
        this.positionPopup(arrow, menu);
        arrow.setAttribute("aria-expanded", "true");
        this.openPopupType = "split";
        this.openPopupId = id;
        // The menu takes the focus, as a menu does (#401).
        this.splitMenuItems(menu)[0]?.focus();
    }

    /** A split button's arrow part. */
    private splitArrow(id: string): HTMLElement
    {
        return this.controlEls.get(id)?.querySelector<HTMLElement>(`.${CLS}-split-arrow`) as HTMLElement;
    }

    /** The enabled items of a split menu, in order: the actions, then the options. */
    private splitMenuItems(menu: HTMLElement): HTMLButtonElement[]
    {
        return Array.from(menu.querySelectorAll<HTMLButtonElement>(`button.${CLS}-split-menu-item:not([disabled])`));
    }

    /** Closes a split menu and gives the focus back to its arrow part (#401). */
    private closeSplitMenu(arrow: HTMLElement): void
    {
        this.closeAllPopups();
        arrow.focus();
    }

    /**
     * The menu keys of an open split menu (#401): ArrowDown and ArrowUp move between the enabled items and wrap, Home
     * and End go to the first and last, Escape closes it and returns the focus to the arrow, and Tab closes it.
     */
    private handleSplitMenuKey(e: KeyboardEvent, id: string, arrow: HTMLElement, menu: HTMLElement): void
    {
        if (typeof e.key !== "string") { return; }
        logTrace("split menu keydown:", { key: e.key.length > 1 ? e.key : "(char)", id });
        const items = this.splitMenuItems(menu);
        const at = items.indexOf(document.activeElement as HTMLButtonElement);
        const go = (i: number): void => { e.preventDefault(); items[(i + items.length) % items.length]?.focus(); };
        switch (e.key)
        {
            case "ArrowDown": go(at + 1); break;
            case "ArrowUp": go(at < 0 ? -1 : at - 1); break;
            case "Home": go(0); break;
            case "End": go(-1); break;
            case "Escape":
                e.preventDefault();
                e.stopPropagation();
                this.closeSplitMenu(arrow);
                break;
            case "Tab": this.closeAllPopups(); break;
            default: break;
        }
    }

    private buildGalleryControl(gallery: RibbonGallery): HTMLElement
    {
        this.resolveGalleryAliases(gallery);

        const el = createElement("div", [`${CLS}-gallery`]);
        setAttr(el, { "data-control-id": gallery.id });

        const inlineCount = gallery.inlineCount || 3;
        const inline = createElement("div", [`${CLS}-gallery-inline`]);
        for (const opt of gallery.options.slice(0, inlineCount))
        {
            inline.appendChild(this.buildGalleryOptionBtn(gallery, opt));
        }
        el.appendChild(inline);

        if (gallery.options.length > inlineCount)
        {
            this.appendGalleryMoreBtn(el, gallery);
        }
        return el;
    }

    /** Merge convenience aliases (galleryItems, galleryColumns, onGallerySelect) into canonical fields. */
    private resolveGalleryAliases(gallery: RibbonGallery): void
    {
        if (gallery.galleryItems && !gallery.options?.length)
        {
            gallery.options = gallery.galleryItems.map(item => ({
                id: item.id,
                label: item.label,
                icon: item.icon,
                tooltip: item.tooltip,
            }));
        }
        if (gallery.galleryColumns !== undefined
            && gallery.columns === undefined)
        {
            gallery.columns = gallery.galleryColumns;
        }
        if (gallery.onGallerySelect && !gallery.onSelect)
        {
            gallery.onSelect = (opt) =>
            {
                safeCallback(gallery.onGallerySelect!, opt.id);
            };
        }
        if (!gallery.options) { gallery.options = []; }
        if (!gallery.columns) { gallery.columns = 3; }
    }

    private appendGalleryMoreBtn(
        el: HTMLElement, gallery: RibbonGallery
    ): void
    {
        const moreBtn = createElement("button", [`${CLS}-gallery-more`]);
        setAttr(moreBtn, { "type": "button", "aria-label": "More options" });
        const chevron = createIcon("bi bi-chevron-down");
        moreBtn.appendChild(chevron);

        const popup = this.buildGalleryPopup(gallery);
        popup.style.display = "none";
        this.galleryPopupEls.set(gallery.id, popup);

        moreBtn.addEventListener("click", () =>
        {
            this.toggleGalleryPopup(gallery.id, moreBtn, popup);
        });
        el.appendChild(moreBtn);
        el.appendChild(popup);
    }

    private buildGalleryOptionBtn(
        gallery: RibbonGallery, opt: RibbonGalleryOption
    ): HTMLElement
    {
        const btn = createElement("button", [`${CLS}-gallery-option`]);
        const title = opt.tooltip || opt.label;
        setAttr(btn, { "type": "button", "role": "option", "title": title });
        if (opt.disabled) { (btn as HTMLButtonElement).disabled = true; }
        if (gallery.selectedId === opt.id)
        {
            btn.classList.add(`${CLS}-gallery-option-selected`);
        }

        this.appendGalleryOptionContent(btn, opt);

        btn.addEventListener("click", () =>
        {
            if (!opt.disabled)
            {
                gallery.selectedId = opt.id;
                this.updateGallerySelection(gallery);
                safeCallback(gallery.onSelect, opt);
                this.emitControlClick(gallery.id, opt.id);
                this.closeAllPopups();
            }
        });
        return btn;
    }

    private appendGalleryOptionContent(
        btn: HTMLElement, opt: RibbonGalleryOption
    ): void
    {
        if (opt.color)
        {
            const swatch = createElement("span", [`${CLS}-gallery-swatch`]);
            swatch.style.backgroundColor = opt.color;
            btn.appendChild(swatch);
        }
        else if (opt.icon)
        {
            const icon = createIcon(opt.icon);
            btn.appendChild(icon);
        }
        else if (opt.preview)
        {
            const prev = createElement("span", [`${CLS}-gallery-preview`]);
            prev.innerHTML = sanitisePreview(opt, opt.preview);
            btn.appendChild(prev);
        }
        else
        {
            btn.textContent = opt.label;
        }
    }

    private buildGalleryPopup(gallery: RibbonGallery): HTMLElement
    {
        const popup = createElement("div", [`${CLS}-gallery-popup`]);
        popup.setAttribute("data-dui-region", "ribbon:gallery-popup");
        const layout = gallery.layout || "grid";
        const cols = gallery.columns || 4;

        if (layout === "grid")
        {
            const grid = createElement("div", [`${CLS}-gallery-grid`]);
            grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
            for (const opt of gallery.options)
            {
                grid.appendChild(this.buildGalleryOptionBtn(gallery, opt));
            }
            popup.appendChild(grid);
        }
        else
        {
            for (const opt of gallery.options)
            {
                const row = this.buildGalleryOptionBtn(gallery, opt);
                row.classList.add(`${CLS}-gallery-list-item`);
                const lbl = createElement("span", [], opt.label);
                row.appendChild(lbl);
                popup.appendChild(row);
            }
        }

        return popup;
    }

    private toggleGalleryPopup(
        id: string, trigger: HTMLElement, popup: HTMLElement
    ): void
    {
        if (this.openPopupType === "gallery" && this.openPopupId === id)
        {
            this.closeAllPopups();
            return;
        }
        this.closeAllPopups();
        popup.style.display = "block";
        this.positionPopup(trigger, popup);
        this.openPopupType = "gallery";
        this.openPopupId = id;
    }

    private updateGallerySelection(gallery: RibbonGallery): void
    {
        const el = this.controlEls.get(gallery.id);
        if (!el) { return; }
        const opts = el.querySelectorAll(`.${CLS}-gallery-option`);
        opts.forEach(o =>
        {
            const optEl = o as HTMLElement;
            const title = optEl.getAttribute("title") || "";
            const matchOpt = gallery.options.find(go => go.label === title);
            optEl.classList.toggle(
                `${CLS}-gallery-option-selected`,
                matchOpt?.id === gallery.selectedId
            );
        });
    }

    private buildDropdown(dropdown: RibbonDropdown): HTMLElement
    {
        const wrap = createElement("div", [`${CLS}-dropdown-wrap`]);
        setAttr(wrap, { "data-control-id": dropdown.id });
        if (dropdown.label)
        {
            wrap.appendChild(createElement("label", [`${CLS}-dropdown-label`], dropdown.label));
        }

        const sel = document.createElement("select") as HTMLSelectElement;
        sel.className = `${CLS}-dropdown`;
        if (dropdown.width) { sel.style.width = dropdown.width; }
        if (dropdown.disabled) { sel.disabled = true; }
        if (dropdown.tooltip) { sel.title = dropdown.tooltip; }
        this.populateSelectOptions(sel, dropdown.options, dropdown.value);
        sel.addEventListener("change", () =>
        {
            safeCallback(dropdown.onChange, sel.value);
            safeCallback(this.opts.onControlClick, dropdown.id);
            this.emitControlClick(dropdown.id, sel.value);
        });
        wrap.appendChild(sel);
        return wrap;
    }

    private populateSelectOptions(
        sel: HTMLSelectElement,
        options: { value: string; label: string }[],
        selected?: string
    ): void
    {
        for (const opt of options)
        {
            const option = document.createElement("option");
            option.value = opt.value;
            option.textContent = opt.label;
            if (selected === opt.value) { option.selected = true; }
            sel.appendChild(option);
        }
    }

    private buildInput(input: RibbonInput): HTMLElement
    {
        const wrap = createElement("div", [`${CLS}-input-wrap`]);
        setAttr(wrap, { "data-control-id": input.id });
        if (input.label)
        {
            wrap.appendChild(createElement("label", [`${CLS}-input-label`], input.label));
        }
        const inp = document.createElement("input") as HTMLInputElement;
        inp.type = "text";
        inp.className = `${CLS}-input`;
        if (input.placeholder) { inp.placeholder = input.placeholder; }
        if (input.value) { inp.value = input.value; }
        if (input.width) { inp.style.width = input.width; }
        if (input.disabled) { inp.disabled = true; }
        if (input.tooltip) { inp.title = input.tooltip; }
        inp.addEventListener("input", () =>
        {
            logTrace("input input handler");
            safeCallback(input.onInput, inp.value);
        });
        inp.addEventListener("keydown", (e) =>
        {
            logTrace("keydown handler");
            if (e.key === "Enter")
            {
                safeCallback(input.onSubmit, inp.value);
                this.emitControlClick(input.id, inp.value);
            }
        });
        wrap.appendChild(inp);
        return wrap;
    }

    private buildColorPicker(color: RibbonColorPicker): HTMLElement
    {
        const wrap = createElement("div", [`${CLS}-color-wrap`]);
        setAttr(wrap, { "data-control-id": color.id });
        if (color.label)
        {
            wrap.appendChild(createElement("label", [`${CLS}-color-label`], color.label));
        }
        const inp = document.createElement("input") as HTMLInputElement;
        inp.type = "color";
        inp.className = `${CLS}-color`;
        inp.value = color.value || "#000000";
        if (color.disabled) { inp.disabled = true; }
        if (color.tooltip) { inp.title = color.tooltip; }
        inp.addEventListener("input", () =>
        {
            logTrace("color input handler");
            safeCallback(color.onInput, inp.value);
        });
        inp.addEventListener("change", () =>
        {
            safeCallback(color.onChange, inp.value);
            safeCallback(this.opts.onControlClick, color.id);
            this.emitControlClick(color.id, inp.value);
        });
        wrap.appendChild(inp);
        if (color.showLabel)
        {
            const hex = createElement("span", [`${CLS}-color-hex`], inp.value);
            inp.addEventListener("input", () =>
            {
                logTrace("hex swatch input handler");
                hex.textContent = inp.value;
            });
            wrap.appendChild(hex);
        }
        return wrap;
    }

    /**
     * A number control is a NumberInput (#338): it reads the locale, keeps the value when the text is not a number,
     * and stays inside the limits. An emptied field reports nothing, never 0. Its label stays the Ribbon's own, and
     * names the field for a screen reader.
     */
    private buildNumberSpinner(num: RibbonNumberSpinner): HTMLElement
    {
        const wrap = createElement("div", [`${CLS}-number-wrap`]);
        setAttr(wrap, { "data-control-id": num.id });
        if (num.label)
        {
            wrap.appendChild(createElement("label", [`${CLS}-number-label`], num.label));
        }
        if (num.tooltip) { wrap.title = num.tooltip; }
        const handle = (window.createNumberInput as typeof createNumberInput)(wrap, {
            value: num.value ?? 0,
            min: num.min,
            max: num.max,
            step: num.step,
            unit: num.suffix,
            buttons: "up-down",
            size: "sm",
            disabled: num.disabled,
            ariaLabel: num.label ?? num.tooltip ?? num.id,
            cssClass: `${CLS}-number`,
            onChange: (value) => { this.onNumberChange(num, value); },
        });
        // The width is the text's, as it always was, set through the CSSOM, which a strict Content-Security-Policy
        // allows. The unit and step buttons sit beside it.
        const text = handle.getElement().querySelector<HTMLElement>(".numberinput-input");
        if (num.width && text) { text.style.width = num.width; }
        this.numberHandles.set(num.id, handle);
        return wrap;
    }

    /** A person's change reports the new number. An emptied field reports nothing, never 0 (#338). */
    private onNumberChange(num: RibbonNumberSpinner, value: number | null): void
    {
        if (this.settingNumbers.has(num.id) || value === null) { return; }
        safeCallback(num.onChange, value);
        safeCallback(this.opts.onControlClick, num.id);
        this.emitControlClick(num.id, value);
    }

    /** Sets a number control's value without reporting it as the person's change. "" empties the field. */
    private setNumberValue(id: string, handle: NumberInputHandle, value: string | number | boolean): void
    {
        const n = value === "" ? null : Number(value);
        if (n !== null && !Number.isFinite(n))
        {
            throw new Error(`${LOG_PREFIX} setControlValue("${id}", ${JSON.stringify(value)}): a number control `
                + "takes a number, or \"\" to empty it.");
        }
        this.settingNumbers.add(id);
        try { handle.setValue(n); }
        finally { this.settingNumbers.delete(id); }
    }

    private buildCheckboxControl(chk: RibbonCheckbox): HTMLElement
    {
        const wrap = createElement("div", [`${CLS}-checkbox-wrap`]);
        setAttr(wrap, { "data-control-id": chk.id });

        const inp = document.createElement("input") as HTMLInputElement;
        inp.type = "checkbox";
        inp.className = `${CLS}-checkbox`;
        inp.checked = chk.checked ?? false;
        if (chk.disabled) { inp.disabled = true; }

        const lbl = createElement("label", [`${CLS}-checkbox-label`]);
        lbl.appendChild(inp);
        if (chk.label)
        {
            lbl.appendChild(createElement("span", [], chk.label));
        }

        inp.addEventListener("change", () =>
        {
            safeCallback(chk.onChange, inp.checked);
            safeCallback(this.opts.onControlClick, chk.id);
            this.emitControlClick(chk.id, inp.checked);
        });

        wrap.appendChild(lbl);
        return wrap;
    }

    private buildToggleControl(tog: RibbonToggleSwitch): HTMLElement
    {
        const wrap = createElement("div", [`${CLS}-toggle-wrap`]);
        setAttr(wrap, { "data-control-id": tog.id });

        const inp = document.createElement("input") as HTMLInputElement;
        inp.type = "checkbox";
        inp.className = `${CLS}-toggle`;
        inp.checked = tog.checked ?? false;
        if (tog.disabled) { inp.disabled = true; }

        const lbl = createElement("label", [`${CLS}-toggle-label`]);
        lbl.appendChild(inp);
        if (tog.label)
        {
            lbl.appendChild(createElement("span", [], tog.label));
        }

        inp.addEventListener("change", () =>
        {
            safeCallback(tog.onChange, inp.checked);
            safeCallback(this.opts.onControlClick, tog.id);
            this.emitControlClick(tog.id, inp.checked);
        });

        wrap.appendChild(lbl);
        return wrap;
    }

    private buildSeparator(): HTMLElement
    {
        return createElement("div", [`${CLS}-separator`]);
    }

    private buildLabelControl(label: RibbonLabel): HTMLElement
    {
        const el = createElement("span", [`${CLS}-label-ctrl`]);
        setAttr(el, { "data-control-id": label.id });

        if (label.icon)
        {
            const icon = createIcon(label.icon);
            el.appendChild(icon);
        }
        if (label.text || label.label)
        {
            el.appendChild(createElement("span", [], label.text || label.label || ""));
        }
        if (label.color)
        {
            el.style.color = label.color;
        }
        return el;
    }

    private buildCustomControl(custom: RibbonCustom): HTMLElement
    {
        const sizeKey = custom.size || "small";
        const wrap = createElement("div", [
            `${CLS}-custom`,
            `${CLS}-custom-${sizeKey}`
        ]);
        setAttr(wrap, { "data-control-id": custom.id });

        if (custom.width)
        {
            wrap.style.width = custom.width;
        }

        const el = custom.mount
            ? this.buildMountContainer(custom)
            : (typeof custom.element === "function" ? custom.element() : custom.element as HTMLElement);

        // Small/mini: label LEFT (row layout); large: label BELOW (column)
        const labelBefore = sizeKey === "small" || sizeKey === "mini";

        if (custom.label && labelBefore)
        {
            wrap.appendChild(
                createElement("span", [`${CLS}-custom-label`], custom.label)
            );
        }

        wrap.appendChild(el);

        if (custom.label && !labelBefore)
        {
            wrap.appendChild(
                createElement("span", [`${CLS}-custom-label`], custom.label)
            );
        }

        return wrap;
    }

    /**
     * The container a custom control's mount fills. Its id joins the Ribbon's and the control's, so a component
     * created by element id can find it. The mount runs once the container is in the page.
     */
    private buildMountContainer(custom: RibbonCustom): HTMLElement
    {
        const container = createElement("div", [`${CLS}-custom-mount`]);
        container.id = `${this.ribbonId}-${custom.id}`;
        this.pendingMounts.push({ custom, container });
        return container;
    }

    /** Runs each waiting mount whose container is now in the page, once. */
    private flushMounts(): void
    {
        const waiting: typeof this.pendingMounts = [];
        for (const pending of this.pendingMounts)
        {
            if (!pending.container.isConnected) { waiting.push(pending); continue; }
            try
            {
                const cleanup = (pending.custom.mount as NonNullable<RibbonCustom["mount"]>)(pending.container);
                if (typeof cleanup === "function") { this.mountCleanups.push(cleanup); }
            }
            catch (err) { logError(`mount of the custom control "${pending.custom.id}" threw:`, err); }
        }
        this.pendingMounts = waiting;
    }

    // ============================================================================
    // S10: PRIVATE — POPUP MANAGEMENT
    // ============================================================================

    private closeAllPopups(): void
    {
        // Split menus
        for (const menu of this.splitMenuEls.values())
        {
            menu.style.display = "none";
        }
        // Gallery popups
        for (const popup of this.galleryPopupEls.values())
        {
            popup.style.display = "none";
        }
        // Overflow popups — move content back to group
        if (this.openPopupType === "overflow" && this.openPopupId)
        {
            this.returnOverflowContent(this.openPopupId);
        }
        for (const popup of this.overflowPopupEls.values())
        {
            popup.style.display = "none";
        }
        // Reset aria-expanded
        if (this.rootEl)
        {
            const expanded = this.rootEl.querySelectorAll("[aria-expanded='true']");
            expanded.forEach(el => el.setAttribute("aria-expanded", "false"));
        }
        this.openPopupType = null;
        this.openPopupId = null;
    }

    private positionPopup(
        trigger: HTMLElement, popup: HTMLElement
    ): void
    {
        const tr = trigger.getBoundingClientRect();
        popup.style.position = "fixed";
        popup.style.top = `${tr.bottom + 2}px`;
        popup.style.left = `${tr.left}px`;
        popup.style.zIndex = String(Z_RIBBON_DROPDOWN);

        // Clamp to viewport
        requestAnimationFrame(() =>
        {
            const pr = popup.getBoundingClientRect();
            if (pr.right > window.innerWidth)
            {
                popup.style.left = `${window.innerWidth - pr.width - 4}px`;
            }
            if (pr.bottom > window.innerHeight)
            {
                popup.style.top = `${tr.top - pr.height - 2}px`;
            }
        });
    }

    // ============================================================================
    // S11: PRIVATE — ADAPTIVE COLLAPSE
    // ============================================================================

    private initResizeObserver(): void
    {
        if (!this.panelEl) { return; }
        const debouncedFn = debounce(() => this.runAdaptiveCollapse(), DEBOUNCE_RESIZE_MS);
        this.resizeObserver = new ResizeObserver(debouncedFn);
        this.resizeObserver.observe(this.panelEl);
    }

    private destroyResizeObserver(): void
    {
        if (this.resizeObserver)
        {
            this.resizeObserver.disconnect();
            this.resizeObserver = null;
        }
    }

    private runAdaptiveCollapse(): void
    {
        if (!this.panelEl || this.collapsed) { return; }

        const tab = this.findTab(this.activeTabId);
        if (!tab) { return; }

        // Reset all groups to full
        this.resetAllGroupStages(tab);

        const available = this.panelEl.clientWidth;
        let needed = this.measureTabContentWidth();
        let safety = 50;

        while (needed > available && safety-- > 0)
        {
            const advanced = this.collapseNextGroup(tab);
            if (!advanced) { break; }
            needed = this.measureTabContentWidth();
        }
    }

    private resetAllGroupStages(tab: RibbonTab): void
    {
        for (const group of tab.groups)
        {
            const el = this.groupEls.get(group.id);
            if (el)
            {
                // Clean up overflow state: move content back and remove button/popup
                this.cleanupGroupOverflow(group.id, el);
                el.classList.remove(
                    `${CLS}-group-medium`, `${CLS}-group-small`,
                    `${CLS}-group-mini`, `${CLS}-group-overflow`
                );
            }
            this.groupStages.set(group.id, 0);
        }
    }

    private collapseNextGroup(tab: RibbonTab): boolean
    {
        // Find group with lowest priority that can still collapse
        let best: RibbonGroup | null = null;
        let bestStage = -1;

        for (const group of tab.groups)
        {
            const stages = group.collapseStages || DEFAULT_COLLAPSE_STAGES;
            const current = this.groupStages.get(group.id) || 0;
            if (current >= stages.length - 1) { continue; }

            const priority = group.collapsePriority ?? 50;
            if (!best || priority < (best.collapsePriority ?? 50))
            {
                best = group;
                bestStage = current;
            }
        }

        if (!best) { return false; }

        const stages = best.collapseStages || DEFAULT_COLLAPSE_STAGES;
        const newStage = bestStage + 1;
        this.groupStages.set(best.id, newStage);
        this.applyGroupStage(best.id, stages[newStage]);
        return true;
    }

    private applyGroupStage(
        groupId: string, stage: RibbonCollapseStage
    ): void
    {
        const el = this.groupEls.get(groupId);
        if (!el) { return; }

        // Remove old stage classes
        el.classList.remove(
            `${CLS}-group-medium`, `${CLS}-group-small`,
            `${CLS}-group-mini`, `${CLS}-group-overflow`
        );

        if (stage !== "full")
        {
            el.classList.add(`${CLS}-group-${stage}`);
        }

        // For overflow, replace content with dropdown button
        if (stage === "overflow")
        {
            this.buildGroupOverflow(groupId, el);
        }
    }

    private buildGroupOverflow(
        groupId: string, groupEl: HTMLElement
    ): void
    {
        // CSS .ribbon-group-overflow .ribbon-group-content { display: none }
        // handles hiding — do NOT remove the content element from the DOM

        const overflowBtn = createElement("button", [`${CLS}-group-overflow-btn`]);
        setAttr(overflowBtn, {
            "type": "button",
            "aria-haspopup": "true",
            "aria-expanded": "false",
        });
        const label = groupEl.getAttribute("aria-label") || "";
        overflowBtn.textContent = label;
        const chevron = createIcon("bi bi-chevron-down");
        overflowBtn.appendChild(chevron);

        // Build popup container (portaled to rootEl)
        const popup = createElement("div", [`${CLS}-overflow-popup`]);
        popup.style.display = "none";
        popup.style.minHeight = `${this.opts.panelHeight - 8}px`;
        this.rootEl?.appendChild(popup);
        this.overflowPopupEls.set(groupId, popup);

        overflowBtn.addEventListener("click", (e) =>
        {
            e.stopPropagation();
            this.toggleOverflowPopup(groupId, overflowBtn);
        });

        groupEl.insertBefore(overflowBtn, groupEl.firstChild);
    }

    /** Toggles the overflow dropdown for a collapsed group. */
    private toggleOverflowPopup(
        groupId: string, trigger: HTMLElement
    ): void
    {
        if (this.openPopupType === "overflow" && this.openPopupId === groupId)
        {
            this.closeAllPopups();
            return;
        }
        this.closeAllPopups();

        const popup = this.overflowPopupEls.get(groupId);
        const groupEl = this.groupEls.get(groupId);
        if (!popup || !groupEl) { return; }

        // Move group-content into the popup so controls display normally
        const content = groupEl.querySelector(
            `.${CLS}-group-content`
        ) as HTMLElement;
        if (content)
        {
            popup.appendChild(content);
            content.style.display = "flex";
        }

        popup.style.display = "flex";
        this.positionPopup(trigger, popup);
        trigger.setAttribute("aria-expanded", "true");

        this.openPopupType = "overflow";
        this.openPopupId = groupId;
    }

    /** Moves group-content back from popup into the group element. */
    private returnOverflowContent(groupId: string): void
    {
        const popup = this.overflowPopupEls.get(groupId);
        const groupEl = this.groupEls.get(groupId);
        if (!popup || !groupEl) { return; }

        const content = popup.querySelector(
            `.${CLS}-group-content`
        ) as HTMLElement;
        if (content)
        {
            content.style.display = "";
            const label = groupEl.querySelector(`.${CLS}-group-label`);
            if (label) { groupEl.insertBefore(content, label); }
            else { groupEl.appendChild(content); }
        }
    }

    /** Removes overflow button and popup for a group being reset. */
    private cleanupGroupOverflow(
        groupId: string, groupEl: HTMLElement
    ): void
    {
        // Move content back if it's currently in the popup
        this.returnOverflowContent(groupId);

        // Remove overflow button
        const btn = groupEl.querySelector(`.${CLS}-group-overflow-btn`);
        if (btn) { btn.remove(); }

        // Remove popup from DOM
        const popup = this.overflowPopupEls.get(groupId);
        if (popup) { popup.remove(); }
        this.overflowPopupEls.delete(groupId);
    }

    private measureTabContentWidth(): number
    {
        const content = this.panelEl?.firstChild as HTMLElement | null;
        if (!content) { return 0; }
        // scrollWidth captures total content width including overflow
        return content.scrollWidth;
    }

    // ============================================================================
    // S12: PRIVATE — KEYTIPS
    // ============================================================================

    private showTabKeyTips(): void
    {
        if (!this.opts.keyTips || !this.rootEl) { return; }
        this.hideKeyTips();
        this.keyTipLevel = "tabs";
        const rootRect = this.rootEl.getBoundingClientRect();

        for (const [, el] of this.tabEls)
        {
            const tip = el.dataset.keyTip;
            if (tip && el.style.display !== "none" && !el.classList.contains(TAB_FOLDED))
            {
                this.addKeyTipBadge(tip, el, rootRect);
            }
        }
        this.scanKeyTipsInContainer(this.qatEl, rootRect);
        this.scanKeyTipsInContainer(this.menuBarEl, rootRect);
        this.scanKeyTipsInContainer(this.headerStartEl, rootRect);
        this.rootEl.classList.add(`${CLS}-keytips-active`);
    }

    private scanKeyTipsInContainer(
        container: HTMLElement | null, rootRect: DOMRect
    ): void
    {
        if (!container) { return; }
        const els = container.querySelectorAll("[data-key-tip]");
        els.forEach(el =>
        {
            const tip = (el as HTMLElement).dataset.keyTip;
            if (tip) { this.addKeyTipBadge(tip, el as HTMLElement, rootRect); }
        });
    }

    private showGroupKeyTips(): void
    {
        if (!this.opts.keyTips || !this.rootEl) { return; }
        this.hideKeyTips();
        this.keyTipLevel = "groups";
        const rootRect = this.rootEl.getBoundingClientRect();

        // Controls in active tab
        for (const [, el] of this.controlEls)
        {
            const tip = el.dataset.keyTip
                || el.querySelector("[data-key-tip]")?.getAttribute("data-key-tip");
            if (tip && el.offsetParent !== null)
            {
                this.addKeyTipBadge(tip, el, rootRect);
            }
        }

        this.rootEl.classList.add(`${CLS}-keytips-active`);
    }

    private hideKeyTips(): void
    {
        for (const badge of this.keyTipBadges)
        {
            badge.remove();
        }
        this.keyTipBadges = [];
        this.keyTipLevel = "none";
        this.rootEl?.classList.remove(`${CLS}-keytips-active`);
    }

    private addKeyTipBadge(
        letter: string, el: HTMLElement, rootRect: DOMRect
    ): void
    {
        if (!this.keyTipLayerEl) { return; }
        const rect = el.getBoundingClientRect();
        const badge = createElement("span", [`${CLS}-keytip`], letter.toUpperCase());
        badge.style.left = `${(rect.left - rootRect.left) + (rect.width / 2) - 8}px`;
        badge.style.top = `${(rect.top - rootRect.top) + rect.height - 4}px`;
        this.keyTipLayerEl.appendChild(badge);
        this.keyTipBadges.push(badge);
    }

    private matchKeyTip(key: string): boolean
    {
        const upper = key.toUpperCase();
        if (this.keyTipLevel === "tabs")
        {
            return this.matchTabKeyTip(upper);
        }
        if (this.keyTipLevel === "groups")
        {
            return this.matchGroupKeyTip(upper);
        }
        return false;
    }

    private matchTabKeyTip(upper: string): boolean
    {
        for (const [id, el] of this.tabEls)
        {
            if (el.dataset.keyTip?.toUpperCase() === upper)
            {
                this.hideKeyTips();
                this.setActiveTab(id);
                requestAnimationFrame(() => this.showGroupKeyTips());
                return true;
            }
        }
        return this.matchKeyTipInContainer(this.qatEl, upper)
            || this.matchKeyTipInContainer(this.menuBarEl, upper)
            || this.matchKeyTipInContainer(this.headerStartEl, upper);
    }

    private matchGroupKeyTip(upper: string): boolean
    {
        for (const [, el] of this.controlEls)
        {
            const tip = el.dataset.keyTip
                || el.querySelector("[data-key-tip]")?.getAttribute("data-key-tip");
            if (tip?.toUpperCase() === upper && el.offsetParent !== null)
            {
                this.hideKeyTips();
                const btn = el.querySelector("button, input, select") as HTMLElement;
                if (btn) { btn.click(); } else { el.click(); }
                return true;
            }
        }
        return false;
    }

    private matchKeyTipInContainer(
        container: HTMLElement | null, upper: string
    ): boolean
    {
        if (!container) { return false; }
        const match = container.querySelector(
            `[data-key-tip="${upper}"], [data-key-tip="${upper.toLowerCase()}"]`
        ) as HTMLElement | null;
        if (match) { match.click(); this.hideKeyTips(); return true; }
        return false;
    }

    // ============================================================================
    // S13: PRIVATE — BACKSTAGE
    // ============================================================================

    private buildBackstage(): void
    {
        if (!this.backstageEl) { return; }
        clearChildren(this.backstageEl);

        const tab = this.tabs.find(t => t.backstage);
        if (!tab) { return; }

        this.backstageEl.appendChild(this.buildBackstageBackBtn(tab));
        this.backstageEl.appendChild(this.buildBackstageLayout(tab));
    }

    private buildBackstageBackBtn(tab: RibbonTab): HTMLElement
    {
        const btn = createElement("button", [`${CLS}-backstage-back`]);
        setAttr(btn, { "type": "button", "aria-label": "Close backstage" });
        const icon = createIcon("bi bi-arrow-left");
        btn.appendChild(icon);
        btn.appendChild(createElement("span", [], tab.label));
        btn.addEventListener("click", () => this.closeBackstage());
        return btn;
    }

    private buildBackstageLayout(tab: RibbonTab): HTMLElement
    {
        const layout = createElement("div", [`${CLS}-backstage-layout`]);
        const sidebar = createElement("div", [`${CLS}-backstage-sidebar`]);
        sidebar.setAttribute("data-dui-region", "ribbon:backstage-sidebar");
        const contentArea = createElement("div", [`${CLS}-backstage-content`]);
        contentArea.setAttribute("data-dui-region", "ribbon:backstage-content");

        if (tab.backstageSidebar)
        {
            this.populateBackstageSidebar(sidebar, contentArea, tab.backstageSidebar);
        }
        if (tab.backstageContent)
        {
            const el = typeof tab.backstageContent === "function"
                ? tab.backstageContent() : tab.backstageContent;
            contentArea.appendChild(el);
        }

        layout.appendChild(sidebar);
        layout.appendChild(contentArea);
        return layout;
    }

    private populateBackstageSidebar(
        sidebar: HTMLElement, contentArea: HTMLElement, items: RibbonBackstageItem[]
    ): void
    {
        for (const item of items)
        {
            sidebar.appendChild(this.buildBackstageSidebarBtn(sidebar, contentArea, item));
        }
        if (items.length > 0)
        {
            this.setBackstageContent(contentArea, items[0]);
            const first = sidebar.firstElementChild as HTMLElement;
            if (first) { first.classList.add(`${CLS}-backstage-item-active`); }
        }
    }

    private buildBackstageSidebarBtn(
        sidebar: HTMLElement, contentArea: HTMLElement, item: RibbonBackstageItem
    ): HTMLElement
    {
        const btn = createElement("button", [`${CLS}-backstage-item`]);
        setAttr(btn, { "type": "button" });
        if (item.icon)
        {
            const icon = createIcon(item.icon);
            btn.appendChild(icon);
        }
        btn.appendChild(createElement("span", [], item.label));
        btn.addEventListener("click", () =>
        {
            this.setBackstageContent(contentArea, item);
            sidebar.querySelectorAll(`.${CLS}-backstage-item`).forEach(
                b => b.classList.remove(`${CLS}-backstage-item-active`)
            );
            btn.classList.add(`${CLS}-backstage-item-active`);
            safeCallback(item.onClick);
        });
        return btn;
    }

    private setBackstageContent(
        area: HTMLElement, item: RibbonBackstageItem
    ): void
    {
        clearChildren(area);
        if (item.content)
        {
            const el = typeof item.content === "function"
                ? item.content()
                : item.content;
            area.appendChild(el);
        }
    }

    private focusFirstInBackstage(): void
    {
        if (!this.backstageEl) { return; }
        const first = this.backstageEl.querySelector(
            "button:not([disabled])"
        ) as HTMLElement | null;
        if (first) { first.focus(); }
    }

    // ============================================================================
    // S14: PRIVATE — EVENT HANDLING
    // ============================================================================

    private attachListeners(): void
    {
        this.boundKeyDown = (e: KeyboardEvent) => this.handleKeyDown(e);
        this.boundClickOutside = (e: PointerEvent) => this.handleClickOutside(e);
        document.addEventListener("keydown", this.boundKeyDown);
        document.addEventListener("pointerdown", this.boundClickOutside);

        if (this.opts.autoCollapseDelay > 0 && this.rootEl)
        {
            this.boundAutoCollapseReset = () =>
            {
                if (this.tempExpanded) { this.startAutoCollapseTimer(); }
            };
            this.rootEl.addEventListener("pointerdown", this.boundAutoCollapseReset);
        }
    }

    private detachListeners(): void
    {
        if (this.boundKeyDown)
        {
            document.removeEventListener("keydown", this.boundKeyDown);
        }
        if (this.boundClickOutside)
        {
            document.removeEventListener("pointerdown", this.boundClickOutside);
        }
        if (this.boundAutoCollapseReset && this.rootEl)
        {
            this.rootEl.removeEventListener("pointerdown", this.boundAutoCollapseReset);
            this.boundAutoCollapseReset = null;
        }
    }

    private handleKeyDown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        // keyScope "ribbon" (B8): keys pressed elsewhere on the page are the page's.
        if (this.opts.keyScope === "ribbon" && !(e.target instanceof Node && this.rootEl?.contains(e.target)))
        {
            return;
        }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (this.matchesKeyCombo(e, "collapseRibbon"))
        {
            e.preventDefault();
            this.toggleCollapse();
            return;
        }
        if (this.handleAltKeyTip(e)) { return; }
        if (this.handleEscapeKey(e)) { return; }

        if (this.keyTipLevel !== "none" && e.key.length === 1 && !e.ctrlKey && !e.altKey)
        {
            e.preventDefault();
            this.matchKeyTip(e.key);
            return;
        }
        if (this.isTabBarFocused()) { this.handleTabBarKeyDown(e); }
    }

    private handleAltKeyTip(e: KeyboardEvent): boolean
    {
        if (e.key !== "Alt" || e.ctrlKey || e.shiftKey) { return false; }
        if (this.keyTipLevel === "none")
        {
            e.preventDefault();
            this.showTabKeyTips();
        }
        else
        {
            this.hideKeyTips();
        }
        return true;
    }

    private handleEscapeKey(e: KeyboardEvent): boolean
    {
        if (e.key !== "Escape") { return false; }
        if (this.backstageOpen)
        {
            e.preventDefault(); this.closeBackstage(); return true;
        }
        if (this.keyTipLevel === "groups")
        {
            e.preventDefault(); this.showTabKeyTips(); return true;
        }
        if (this.keyTipLevel === "tabs")
        {
            e.preventDefault(); this.hideKeyTips(); return true;
        }
        if (this.openPopupType || this.openMenuId)
        {
            e.preventDefault(); this.closeAllPopups(); this.closeAllMenus(); return true;
        }
        if (this.tempExpanded)
        {
            e.preventDefault();
            this.tempExpanded = false;
            this.clearAutoCollapseTimer();
            this.hidePanel();
            return true;
        }
        return false;
    }

    private handleTabBarKeyDown(e: KeyboardEvent): void
    {
        const tabs = Array.from(this.tabEls.values()).filter(
            el => el.style.display !== "none" && !el.classList.contains(TAB_FOLDED)
        );
        const focused = document.activeElement as HTMLElement;
        const idx = tabs.indexOf(focused);
        if (idx < 0) { return; }

        if (e.key === "ArrowRight")
        {
            e.preventDefault();
            const next = (idx + 1) % tabs.length;
            tabs[next].focus();
        }
        else if (e.key === "ArrowLeft")
        {
            e.preventDefault();
            const prev = (idx - 1 + tabs.length) % tabs.length;
            tabs[prev].focus();
        }
        else if (e.key === "Enter" || e.key === " ")
        {
            e.preventDefault();
            focused.click();
        }
    }

    private isTabBarFocused(): boolean
    {
        if (!this.tabBarEl) { return false; }
        return this.tabBarEl.contains(document.activeElement);
    }

    private handleClickOutside(e: PointerEvent): void
    {
        if (!this.rootEl) { return; }
        const target = e.target as HTMLElement;

        // Close menus if clicking outside the menu bar and the header's app menu
        const inMenus = !!this.menuBarEl?.contains(target)
            || this.appMenuItems.some((m) => m.trigger.contains(target) || m.dropdown.contains(target));
        if (this.openMenuId && !inMenus)
        {
            this.closeAllMenus();
        }
        if (this.moreMenuEl && !this.moreMenuEl.contains(target) && !this.moreBtnEl?.contains(target))
        {
            this.closeMoreMenu(false);
        }

        // Close popups if clicking outside
        if (this.openPopupType && !this.rootEl.contains(target))
        {
            this.closeAllPopups();
        }

        // Temp expand: clicking outside ribbon collapses
        if (this.tempExpanded && !this.rootEl.contains(target))
        {
            this.tempExpanded = false;
            this.clearAutoCollapseTimer();
            this.hidePanel();
        }
    }

    // ============================================================================
    // S15: PRIVATE — COLOR CONFIGURATION
    // ============================================================================

    private applyColors(colors: Partial<RibbonColorOptions>): void
    {
        if (!this.rootEl) { return; }
        for (const [key, prop] of Object.entries(COLOR_MAP))
        {
            const value = (colors as Record<string, string | undefined>)[key];
            if (value)
            {
                this.rootEl.style.setProperty(prop, value);
            }
        }
    }

    // ============================================================================
    // S16: PRIVATE — HELPERS
    // ============================================================================

    private findTab(tabId: string): RibbonTab | undefined
    {
        return this.tabs.find(t => t.id === tabId);
    }

    private firstVisibleTabId(): string | undefined
    {
        const tab = this.tabs.find(t => !t.contextual);
        return tab?.id;
    }

    /** Find a control's config by ID — checks controlConfigs Map, falls back to walking tabs. */
    private findControlConfig(id: string): RibbonControl | null
    {
        const cached = this.controlConfigs.get(id);
        if (cached) { return cached; }
        for (const tab of this.tabs)
        {
            for (const group of tab.groups)
            {
                for (const ctrl of group.controls)
                {
                    if (ctrl.id === id) { return ctrl; }
                }
            }
        }
        return null;
    }

    /** Queue a state field for a control not yet in the DOM (lazy tab). */
    private queuePendingState(
        id: string, field: string, value: unknown
    ): void
    {
        logDebug("queuing pending state:",
            id, field, "=", value);
        const entry = this.pendingState.get(id) ?? {};
        entry[field] = value;
        this.pendingState.set(id, entry);
    }

    /** Apply any queued state to controls now in the DOM. Called after lazy tab render. */
    private applyPendingState(): void
    {
        if (this.pendingState.size === 0) { return; }
        logDebug("applying pending state for",
            this.pendingState.size, "control(s)");
        for (const [id, state] of this.pendingState)
        {
            if (!this.controlEls.has(id)) { continue; }
            if (state["disabled"] !== undefined)
            {
                this.setControlDisabled(id, state["disabled"] as boolean);
            }
            if (state["active"] !== undefined)
            {
                this.setControlActive(id, state["active"] as boolean);
            }
            if (state["hidden"] !== undefined)
            {
                this.setControlHidden(id, state["hidden"] as boolean);
            }
            if (state["value"] !== undefined)
            {
                this.setControlValue(
                    id, state["value"] as string | number | boolean
                );
            }
            this.pendingState.delete(id);
        }
    }

    private resolveKeyCombo(action: string): string
    {
        return this.opts.keyBindings?.[action]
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

    // ============================================================================
    // S16: AUTO-COLLAPSE TIMER
    // ============================================================================

    private startAutoCollapseTimer(): void
    {
        this.clearAutoCollapseTimer();
        const delay = this.opts.autoCollapseDelay;
        if (delay <= 0 || !this.tempExpanded) { return; }
        this.autoCollapseTimer = window.setTimeout(() =>
        {
            this.autoCollapseTimer = undefined;
            if (this.tempExpanded)
            {
                this.tempExpanded = false;
                this.hidePanel();
                logInfo("auto-collapsed after", delay, "ms");
            }
        }, delay);
    }

    private clearAutoCollapseTimer(): void
    {
        if (this.autoCollapseTimer !== undefined)
        {
            clearTimeout(this.autoCollapseTimer);
            this.autoCollapseTimer = undefined;
        }
    }

    public setAutoCollapseDelay(ms: number): void
    {
        this.opts.autoCollapseDelay = ms < 0 ? 0 : ms;
        if (this.opts.autoCollapseDelay <= 0)
        {
            this.clearAutoCollapseTimer();
        }
    }

    public getAutoCollapseDelay(): number
    {
        return this.opts.autoCollapseDelay;
    }

    // ============================================================================
    // S17: STATE PERSISTENCE
    // ============================================================================

    public getState(): RibbonState
    {
        const contextualTabs: Record<string, boolean> = {};
        for (const tab of this.tabs)
        {
            if (tab.contextual)
            {
                const el = this.tabEls.get(tab.id);
                contextualTabs[tab.id] = el
                    ? el.style.display !== "none"
                    : false;
            }
        }

        const controlValues: Record<string, string | number | boolean> = {};
        for (const id of this.controlConfigs.keys())
        {
            controlValues[id] = this.getControlValue(id);
        }

        const splitOptions: Record<string, string[]> = {};
        for (const split of this.splitsWithOptions())
        {
            splitOptions[split.id] = this.checkedOptions(split);
        }

        return {
            activeTabId: this.activeTabId,
            collapsed: this.collapsed,
            contextualTabs,
            controlValues,
            splitOptions,
            autoCollapseDelay: this.opts.autoCollapseDelay,
        };
    }

    public restoreState(state: Partial<RibbonState>): void
    {
        if (this.destroyed) { return; }

        if (state.autoCollapseDelay !== undefined)
        {
            this.setAutoCollapseDelay(state.autoCollapseDelay);
        }

        if (state.collapsed !== undefined)
        {
            if (state.collapsed) { this.collapse(); }
            else { this.expand(); }
        }

        if (state.contextualTabs)
        {
            for (const [id, visible] of Object.entries(state.contextualTabs))
            {
                if (visible) { this.showContextualTab(id); }
                else { this.hideContextualTab(id); }
            }
        }

        if (state.activeTabId)
        {
            this.setActiveTab(state.activeTabId);
        }

        if (state.controlValues)
        {
            for (const [id, value] of Object.entries(state.controlValues))
            {
                this.setControlValue(id, value);
            }
        }

        if (state.splitOptions)
        {
            for (const [id, on] of Object.entries(state.splitOptions))
            {
                this.setSplitOptions(id, on);
            }
        }

        logInfo("state restored");
    }

    // ============================================================================
    // SURFACE CONTRACT (additive, readiness step 2 B8)
    // ============================================================================

    /** Ribbon has no data slots: its tabs, menu bar and quick access are options. */
    public setData(slot: string, _value: unknown): void
    {
        throw new Error(
            `${LOG_PREFIX} setData("${slot}"): Ribbon has no data slots. Its tabs, menu bar and quick access `
            + "toolbar are options.");
    }

    /** Subscribes to "controlClick"; returns the unsubscribe. */
    public on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "controlClick")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the only channel is "controlClick".`);
        }

        this.controlClickHandlers.add(handler);

        return () => { this.controlClickHandlers.delete(handler); };
    }

    /**
     * Restores getState()'s keys silently. The panel is expanded while the
     * tab is set, so a collapsed ribbon does not open its panel, and then
     * takes the restored collapse.
     */
    public setState(state: Record<string, unknown>): void
    {
        if (this.destroyed) { return; }

        const { collapsed, ...rest } = state as Partial<RibbonState>;
        const target = typeof collapsed === "boolean" ? collapsed : this.collapsed;

        this.restoring = true;
        try
        {
            if (rest.activeTabId !== undefined) { this.expand(); }
            this.restoreState(rest);
            if (target) { this.collapse(); }
            else { this.expand(); }
        }
        finally
        {
            this.restoring = false;
        }
    }

    /** Reports a control interaction to every subscriber, each isolated so one throw cannot starve the rest. */
    private emitControlClick(
        controlId: string, value: string | number | boolean | null, options?: string[]): void
    {
        const click: RibbonControlClick = options ? { controlId, value, options: [...options] } : { controlId, value };

        for (const handler of this.controlClickHandlers)
        {
            try
            {
                handler({ ...click });
            }
            catch (err)
            {
                logError("Channel \"controlClick\" handler threw:", err);
            }
        }
    }
}

// ============================================================================
// FACTORY & WINDOW EXPORTS
// ============================================================================

export function createRibbon(
    options: RibbonOptions, container?: string | HTMLElement
): Ribbon
{
    // ERR-2. AGENTS.md: a missing option throws, it does not
    // get a silent default. This used to reach the field and
    // crash a frame later with a TypeError that names the line
    // rather than the thing the caller left out. Absent means
    // undefined, so an empty array or a zero is present.
    if (options.tabs === undefined)
    {
        throw new Error(
            `${LOG_PREFIX} options.tabs is required. `
            + "Pass it when creating the Ribbon.");
    }

    const ribbon = new RibbonImpl(options);
    if (container !== undefined)
    {
        ribbon.show(container);
    }
    return ribbon;
}

window["createRibbon"] = createRibbon;
