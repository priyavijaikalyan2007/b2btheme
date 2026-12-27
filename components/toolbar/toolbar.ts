/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: Toolbar
 * 📜 PURPOSE: Programmable action bar component for grouping tools and actions
 *    into labelled regions. Supports docked/floating modes, horizontal/vertical
 *    orientation, split buttons, gallery controls, overflow, KeyTips, resize,
 *    drag-to-dock, and layout persistence.
 * 🔗 RELATES: [[EnterpriseTheme]], [[CustomComponents]], [[StatusBar]],
 *    [[SidebarPanel]], [[BannerBar]]
 * ⚡ FLOW: [Consumer App] -> [createToolbar()] -> [DOM fixed toolbar]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// S1: TYPES, INTERFACES, CONSTANTS
// ============================================================================

/** Toolbar orientation. */
export type ToolbarOrientation = "horizontal" | "vertical";

/** Toolbar positioning mode. */
export type ToolbarMode = "docked" | "floating";

/** Docking edge. Horizontal: top/bottom. Vertical: left/right. */
export type ToolbarDockPosition = "top" | "bottom" | "left" | "right";

/** Tool button style variant. */
export type ToolStyle = "icon" | "icon-label" | "label";

/** Tool overflow priority. */
export type ToolOverflowPriority = "never" | "high" | "low" | "always";

/** Gallery item layout direction. */
export type GalleryLayout = "grid" | "list";

/** Region alignment within the toolbar.
 *  "left" = leading side (top in vertical). "right" = trailing side (bottom in vertical). */
export type ToolbarRegionAlign = "left" | "right";

/** Toolbar title configuration. Always rendered leftmost, non-interactive. */
export interface ToolbarTitle
{
    /** Display text. */
    text?: string;

    /** Bootstrap Icons class (e.g., "bi-app"). */
    icon?: string;

    /** Background colour (CSS value). */
    backgroundColor?: string;

    /** Text / icon colour (CSS value). */
    color?: string;

    /** Additional CSS class(es). */
    cssClass?: string;

    /** Explicit width (CSS value, e.g. "200px", "12rem").
     *  When set, the title area is given a fixed width rather than
     *  sizing to its content. Useful for branding areas that must
     *  match a sidebar or logo width. */
    width?: string;
}

/** A single tool (action button) within a region. */
export interface ToolItem
{
    /** Unique identifier for this tool. */
    id: string;

    /** Bootstrap Icons class (e.g., "bi-bold"). */
    icon?: string;

    /** Text label (shown beside icon in "icon-label" style). */
    label?: string;

    /** Tooltip text shown on hover. Required for accessibility. */
    tooltip: string;

    /** Display style. Default: inherits from region or toolbar. */
    style?: ToolStyle;

    /** Whether the tool is a toggle (stays pressed). Default: false. */
    toggle?: boolean;

    /** Initial toggle state. Default: false. */
    active?: boolean;

    /** Disabled state. Default: false. */
    disabled?: boolean;

    /** Hidden state. Default: false. */
    hidden?: boolean;

    /** Overflow priority. Default: "low". */
    overflowPriority?: ToolOverflowPriority;

    /** Click handler. Receives the tool item and current active state. */
    onClick?: (tool: ToolItem, active: boolean) => void;

    /** KeyTip letter(s) for keyboard shortcut badge (shown on Alt press). */
    keyTip?: string;

    /** Additional CSS class(es) for the button element. */
    cssClass?: string;

    /** Arbitrary data attached to this tool for consumer use. */
    data?: Record<string, unknown>;
}

/** A split button — primary action button with an attached dropdown arrow. */
export interface SplitButtonItem
{
    /** Must be "split-button" to distinguish from ToolItem. */
    type: "split-button";

    /** Unique identifier for this split button. */
    id: string;

    /** Bootstrap Icons class for the primary button. */
    icon?: string;

    /** Text label for the primary button. */
    label?: string;

    /** Tooltip for the primary button. */
    tooltip: string;

    /** Display style. Default: inherits from region or toolbar. */
    style?: ToolStyle;

    /** Whether the primary button is a toggle. Default: false. */
    toggle?: boolean;

    /** Initial toggle state. Default: false. */
    active?: boolean;

    /** Disabled state. Default: false. */
    disabled?: boolean;

    /** Hidden state. Default: false. */
    hidden?: boolean;

    /** Overflow priority. Default: "low". */
    overflowPriority?: ToolOverflowPriority;

    /** Click handler for the primary button. */
    onClick?: (tool: SplitButtonItem, active: boolean) => void;

    /** Dropdown menu items. */
    menuItems: SplitMenuItem[];

    /** KeyTip letter(s) for keyboard shortcut badge. */
    keyTip?: string;

    /** Additional CSS class(es). */
    cssClass?: string;

    /** Arbitrary consumer data. */
    data?: Record<string, unknown>;
}

/** A single item within a split button's dropdown menu. */
export interface SplitMenuItem
{
    /** Unique identifier. */
    id: string;

    /** Bootstrap Icons class. */
    icon?: string;

    /** Menu item label (required — always shown in dropdown). */
    label: string;

    /** Disabled state. Default: false. */
    disabled?: boolean;

    /** Click handler. */
    onClick?: (item: SplitMenuItem) => void;
}

/** A gallery control — visual grid/list picker. */
export interface GalleryItem
{
    /** Must be "gallery" to distinguish from ToolItem. */
    type: "gallery";

    /** Unique identifier for this gallery. */
    id: string;

    /** Tooltip for the gallery trigger button. */
    tooltip: string;

    /** Bootstrap Icons class for the collapsed trigger button. */
    icon?: string;

    /** Text label for the trigger button. */
    label?: string;

    /** Display style for the trigger button. Default: inherits. */
    style?: ToolStyle;

    /** Gallery popup layout. Default: "grid". */
    layout?: GalleryLayout;

    /** Number of columns in grid layout. Default: 4. */
    columns?: number;

    /** Gallery option items. */
    options: GalleryOption[];

    /** Currently selected option ID. */
    selectedId?: string;

    /** Disabled state. Default: false. */
    disabled?: boolean;

    /** Hidden state. Default: false. */
    hidden?: boolean;

    /** Overflow priority. Default: "low". */
    overflowPriority?: ToolOverflowPriority;

    /** Called when a gallery option is selected. */
    onSelect?: (option: GalleryOption, gallery: GalleryItem) => void;

    /** KeyTip letter(s) for keyboard shortcut badge. */
    keyTip?: string;

    /** Additional CSS class(es). */
    cssClass?: string;
}

/** A single option within a gallery picker. */
export interface GalleryOption
{
    /** Unique identifier. */
    id: string;

    /** Display label. */
    label: string;

    /** Bootstrap Icons class. */
    icon?: string;

    /** CSS colour value for colour-swatch galleries. */
    color?: string;

    /** HTML preview content (sanitised before insertion). */
    preview?: string;

    /** Disabled state. Default: false. */
    disabled?: boolean;
}

/** A separator between tools within a region. */
export interface ToolSeparator
{
    /** Must be "separator" to distinguish from ToolItem. */
    type: "separator";
}

/** An input field embedded in the toolbar (search, filter, etc.). */
export interface ToolInputItem
{
    /** Must be "input" to distinguish from ToolItem. */
    type: "input";

    /** Unique identifier. */
    id: string;

    /** Placeholder text. */
    placeholder?: string;

    /** Input width (CSS value). Default: "160px". */
    width?: string;

    /** Icon shown inside the input (e.g. "bi-search"). */
    icon?: string;

    /** Called on each input event with the current value. */
    onInput?: (value: string) => void;

    /** Called when Enter is pressed. */
    onSubmit?: (value: string) => void;

    /** Disabled state. Default: false. */
    disabled?: boolean;

    /** Hidden state. Default: false. */
    hidden?: boolean;

    /** Overflow priority. Default: "low". */
    overflowPriority?: ToolOverflowPriority;

    /** Additional CSS class(es). */
    cssClass?: string;
}

/** A dropdown (select) embedded in the toolbar. */
export interface ToolDropdownItem
{
    /** Must be "dropdown" to distinguish from ToolItem. */
    type: "dropdown";

    /** Unique identifier. */
    id: string;

    /** Tooltip text. */
    tooltip?: string;

    /** Dropdown options. */
    options: Array<{ value: string; label: string; }>;

    /** Initially selected value. */
    value?: string;

    /** Called when selection changes. */
    onChange?: (value: string) => void;

    /** Dropdown width (CSS value). Default: "120px". */
    width?: string;

    /** Disabled state. Default: false. */
    disabled?: boolean;

    /** Hidden state. Default: false. */
    hidden?: boolean;

    /** Overflow priority. Default: "low". */
    overflowPriority?: ToolOverflowPriority;

    /** Additional CSS class(es). */
    cssClass?: string;
}

/** A static label embedded in the toolbar. Non-interactive. */
export interface ToolLabelItem
{
    /** Must be "label" to distinguish from ToolItem. */
    type: "label";

    /** Unique identifier. */
    id: string;

    /** Label text. */
    text: string;

    /** Bootstrap Icons class (shown before text). */
    icon?: string;

    /** Text colour (CSS value). */
    color?: string;

    /**
     * Announce each new value to a screen reader. DEBT-TB-1.
     *
     * OPT-IN ON PURPOSE. Most labels are static captions, and a
     * toolbar that announced every one of them on mount would be
     * noise. Set this only where the text is a READING that changes
     * — a zoom percentage, a selection count, a save state — which is
     * what `setToolState({ label })` writes.
     *
     * The element also carries `aria-atomic`, so the whole label is
     * read rather than the characters that changed.
     */
    live?: "polite" | "assertive";

    /** Hidden state. Default: false. */
    hidden?: boolean;

    /** Overflow priority. Default: "low". */
    overflowPriority?: ToolOverflowPriority;

    /** Additional CSS class(es). */
    cssClass?: string;
}

/** A checkbox input embedded in the toolbar. */
export interface ToolCheckboxItem
{
    /** Must be "checkbox" to distinguish from ToolItem. */
    type: "checkbox";

    /** Unique identifier. */
    id: string;

    /** Checkbox label text. Required for accessibility. */
    label: string;

    /** Tooltip text. */
    tooltip?: string;

    /** Initial checked state. Default: false. */
    checked?: boolean;

    /** Disabled state. Default: false. */
    disabled?: boolean;

    /** Hidden state. Default: false. */
    hidden?: boolean;

    /** Called when the checked state changes. */
    onChange?: (checked: boolean) => void;

    /** Overflow priority. Default: "low". */
    overflowPriority?: ToolOverflowPriority;

    /** Additional CSS class(es). */
    cssClass?: string;
}

/** A toggle switch (Bootstrap form-switch) embedded in the toolbar. */
export interface ToolToggleSwitchItem
{
    /** Must be "switch" to distinguish from ToolItem. */
    type: "switch";

    /** Unique identifier. */
    id: string;

    /** Switch label text. Required for accessibility. */
    label: string;

    /** Tooltip text. */
    tooltip?: string;

    /** Initial checked state. Default: false. */
    checked?: boolean;

    /** Disabled state. Default: false. */
    disabled?: boolean;

    /** Hidden state. Default: false. */
    hidden?: boolean;

    /** Called when the checked state changes. */
    onChange?: (checked: boolean) => void;

    /** Overflow priority. Default: "low". */
    overflowPriority?: ToolOverflowPriority;

    /** Additional CSS class(es). */
    cssClass?: string;
}

/** A compact number input with spinner embedded in the toolbar. */
export interface ToolNumberItem
{
    /** Must be "number" to distinguish from ToolItem. */
    type: "number";

    /** Unique identifier. */
    id: string;

    /** Tooltip text. */
    tooltip?: string;

    /** Initial numeric value. Default: 0. */
    value?: number;

    /** Minimum allowed value. */
    min?: number;

    /** Maximum allowed value. */
    max?: number;

    /** Increment step. Default: 1. */
    step?: number;

    /** Input width (CSS value). Default: "80px". */
    width?: string;

    /** Suffix text shown after the input (e.g. "px", "%", "pt"). */
    suffix?: string;

    /** Disabled state. Default: false. */
    disabled?: boolean;

    /** Hidden state. Default: false. */
    hidden?: boolean;

    /** Called when the value changes. */
    onChange?: (value: number) => void;

    /** Overflow priority. Default: "low". */
    overflowPriority?: ToolOverflowPriority;

    /** Additional CSS class(es). */
    cssClass?: string;
}

/** A native colour picker embedded in the toolbar. */
export interface ToolColorItem
{
    /** Must be "color" to distinguish from ToolItem. */
    type: "color";

    /** Unique identifier. */
    id: string;

    /** Tooltip text. */
    tooltip?: string;

    /** Initial CSS colour value. Default: "#000000". */
    value?: string;

    /** Show hex value as text beside the swatch. Default: false. */
    showLabel?: boolean;

    /** Disabled state. Default: false. */
    disabled?: boolean;

    /** Hidden state. Default: false. */
    hidden?: boolean;

    /** Called when colour is committed (picker closed). */
    onChange?: (value: string) => void;

    /** Called on each colour change during drag. */
    onInput?: (value: string) => void;

    /** Overflow priority. Default: "low". */
    overflowPriority?: ToolOverflowPriority;

    /** Additional CSS class(es). */
    cssClass?: string;
}

/** Serialisable toolbar layout state for persistence. */
export interface ToolbarLayoutState
{
    /** Toolbar ID. */
    id: string;

    /** Current mode. */
    mode: ToolbarMode;

    /** Current orientation. */
    orientation: ToolbarOrientation;

    /** Dock position (if docked). */
    dockPosition?: ToolbarDockPosition;

    /** Floating coordinates (if floating). */
    floatX?: number;
    floatY?: number;

    /** Current size in orientation axis (px). */
    size?: number;

    /** IDs of tools currently in the overflow menu. */
    overflowedToolIds?: string[];

    /** IDs of hidden regions. */
    hiddenRegionIds?: string[];

    /** Timestamp of when the state was saved (ISO 8601). */
    savedAt: string;
}

/** A region (group) of related tools. */
/**
 * Anything a toolbar region can hold.
 *
 * THE FILE DECLARES TEN ITEM INTERFACES AND MOST OF IT NAMED THREE. The map
 * of live configs, `addTool`, `getTool` and six helpers were typed
 * `ToolbarItem`, while `ToolbarRegion.items`
 * spelled out all eleven members. Nothing caught the difference, because
 * `addTool` stores `JSON.parse(JSON.stringify(tool))` and `JSON.parse`
 * returns `any`, so the one line that fills the map launders the type.
 *
 * The 41 `(config)` casts downstream were the consequence, not the
 * cause. `setToolState` publicly accepts `checked` and `value` and wrote
 * them through a cast; those fields exist only on the checkbox, switch,
 * number, color and dropdown items, which are five of the seven the short
 * union omitted. ANY-1, ADR-175.
 */
/**
 * Any toolbar item except a separator.
 *
 * A `ToolSeparator` declares only `type: "separator"`. It has no id, so it
 * is never stored in the live-config map and never reaches a helper that
 * reads a label, an icon or a state. Naming that distinction is what lets
 * those helpers drop their casts: the union they were missing is
 * `ToolbarTool`, not `ToolbarItem`.
 */
export type ToolbarTool = Exclude<ToolbarItem, ToolSeparator>;

/**
 * The presentation and state fields a live toolbar item may carry.
 *
 * NOT EVERY MEMBER OF `ToolbarTool` DECLARES EVERY ONE OF THESE. A label
 * item has no `active`, a gallery has no `toggle`, and `checked` and `value`
 * belong to the input items alone. At run time the objects carry whatever
 * the consumer passed and whatever `setToolState` has written since, and
 * `setToolState` accepts all eight of its fields for any tool id.
 *
 * So the generic paths through this file assert to
 * `ToolbarTool & Partial<ToolbarItemFields>` ONCE and then read and write
 * normally. That is weaker than the per-member types and stronger than the
 * 57 `as any` casts it replaces, which constrained neither the names nor
 * their types. Narrowing on `type` instead would mean adding run-time
 * checks where none exist today, which is a behavior change wearing a
 * type-safety costume. ANY-1, ADR-175.
 */
export interface ToolbarItemFields
{
    id: string;
    type: string;
    icon: string;
    label: string;

    /**
     * The string a `type: "label"` item renders.
     *
     * It is the one presentation field that is spelled differently per
     * member, and leaving it out of this set is what let the generic
     * write path miss label items entirely. ADR-203.
     */
    text: string;

    tooltip: string;
    keyTip: string;
    active: boolean;
    toggle: boolean;
    disabled: boolean;
    hidden: boolean;
    checked: boolean;
    value: string | number;
    suffix: string;
    overflowPriority: ToolOverflowPriority;
    menuItems: SplitMenuItem[];

    /**
     * The handlers, typed only as present.
     *
     * Each item interface declares its own precise signature, and those
     * signatures differ in their parameters, so no single callable type
     * accepts all of them: a parameter is contravariant, and
     * `(...args: unknown[]) => void` rejects `(tool: ToolItem) => void`.
     * `unknown` is what the two generic uses actually need, which are
     * testing whether a handler is present and copying it back after
     * `addTool`'s JSON round trip drops it. The one generic path that CALLS
     * a handler names the signature it expects at that line.
     */
    onClick: unknown;
    onChange: unknown;
    onSelect: unknown;
    onInput: unknown;
    onSubmit: unknown;
}

/** A live toolbar item read or written through the generic paths. */
type MutableTool = ToolbarTool & Partial<ToolbarItemFields>;


export type ToolbarItem =
    | ToolItem
    | SplitButtonItem
    | GalleryItem
    | ToolInputItem
    | ToolDropdownItem
    | ToolLabelItem
    | ToolCheckboxItem
    | ToolToggleSwitchItem
    | ToolNumberItem
    | ToolColorItem
    | ToolSeparator;

export interface ToolbarRegion
{
    /** Unique identifier for this region. */
    id: string;

    /** Region title text. */
    title?: string;

    /** Whether to show the region title. Default: true if title is set. */
    showTitle?: boolean;

    /** Tool items, split buttons, galleries, inputs, and separators. */
    items: ToolbarItem[];

    /** Default tool style for items in this region. */
    style?: ToolStyle;

    /** Hidden state. Default: false. */
    hidden?: boolean;

    /** Additional CSS class(es) for the region element. */
    cssClass?: string;

    /** Alignment within the toolbar. "left" (default) places the region
     *  on the leading side; "right" places it on the trailing side with
     *  flexible space separating left and right groups. In vertical
     *  orientation, "left" maps to top and "right" maps to bottom. */
    align?: ToolbarRegionAlign;
}

/** What a toolClick reports (readiness step 5, ADR-245): the tool, and its value after the interaction. */
export interface ToolbarToolClick
{
    toolId: string;
    value: string | number | boolean | null;
}

/** Configuration options for the Toolbar component. */
export interface ToolbarOptions
{
    /** Unique identifier. Auto-generated if omitted. */
    id?: string;

    /** Descriptive label for accessibility. Required. */
    label: string;

    /** Visible title displayed at the left edge of the toolbar.
     *  Pass a string for text-only, or a ToolbarTitle object for
     *  icon, custom colours, and CSS class. Non-interactive. */
    title?: string | ToolbarTitle;

    /** Regions containing tool items. */
    regions: ToolbarRegion[];

    /** Toolbar orientation. Default: "horizontal". */
    orientation?: ToolbarOrientation;

    /** Positioning mode. Default: "docked". */
    mode?: ToolbarMode;

    /** Dock edge. Default: "top" for horizontal, "left" for vertical. */
    dockPosition?: ToolbarDockPosition;

    /** Default tool style for all items. Default: "icon". */
    style?: ToolStyle;

    /** Tool button size in pixels. Default: 32. */
    toolSize?: number;

    /** Icon size within tool buttons in pixels. Default: 16. */
    iconSize?: number;

    /** Enable overflow menu. Default: true. */
    overflow?: boolean;

    /** Enable resize handle. Default: true. */
    resizable?: boolean;

    /** Minimum size in orientation axis (px). Default: 120. */
    minSize?: number;

    /** Maximum size in orientation axis (px). Default: none (viewport). */
    maxSize?: number;

    /** Enable floating drag via the grip area. Default: true when floating. */
    draggable?: boolean;

    /** Enable drag-to-dock. Default: true. */
    dragToDock?: boolean;

    /** Distance in px from viewport edge to trigger dock zone. Default: 40. */
    dragToDockThreshold?: number;

    /** Enable KeyTips on Alt press. Default: true. */
    keyTips?: boolean;

    /** Enable layout persistence. Default: false. */
    persistLayout?: boolean;

    /** Storage key prefix. Default: "toolbar-layout-". */
    persistKey?: string;

    /** Initial floating X position (px). */
    floatX?: number;

    /** Initial floating Y position (px). */
    floatY?: number;

    /** Background colour (CSS value). */
    backgroundColor?: string;

    /** Text / icon colour (CSS value). */
    textColor?: string;

    /** Border colour (CSS value). */
    borderColor?: string;

    /** Font family (CSS value). */
    fontFamily?: string;

    /** Font size for labels and titles (CSS value). */
    fontSize?: string;

    /** CSS z-index override. */
    zIndex?: number;

    /** Additional CSS class(es) for the root element. */
    cssClass?: string;

    /** Custom HTML element rendered right-aligned in the toolbar, after
     *  all regions and before the overflow button. Useful for app metadata
     *  (session name, document info, access level, etc.). */
    rightContent?: HTMLElement;

    /** Contained mode — toolbar flows inside a parent container instead of
     *  being fixed to the viewport. Disables drag, clears fixed positioning,
     *  and sets width to 100%. Default: false. */
    contained?: boolean;

    /** Called when a tool is clicked. Global handler. */
    onToolClick?: (tool: ToolItem, active: boolean) => void;

    /** Called when the toolbar is resized. */
    onResize?: (size: number) => void;

    /** Called when mode changes. */
    onModeChange?: (mode: ToolbarMode) => void;

    /** Called when orientation changes. */
    onOrientationChange?: (orientation: ToolbarOrientation) => void;

    /** Override default key combos. Keys are action names, values are combo strings. */
    keyBindings?: Partial<Record<string, string>>;
}

// Bootstrap tooltip API (optional dependency)

const LOG_PREFIX = "[Toolbar]";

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

// Z-index values matching spec section 8.4
const Z_DOCKED = 1032;
const Z_FLOATING = 1033;

// Default option values
const DEFAULT_TOOL_SIZE = 32;
const DEFAULT_ICON_SIZE = 16;
const DEFAULT_MIN_SIZE = 120;
const DEFAULT_DOCK_THRESHOLD = 40;
const DEFAULT_PERSIST_KEY = "toolbar-layout-";
const KEYBOARD_RESIZE_STEP = 10;
const DEBOUNCE_RESIZE_MS = 150;
const DEBOUNCE_PERSIST_MS = 500;

/** Priority sort order for overflow: always-overflow first, never last. */
const PRIORITY_ORDER: Record<ToolOverflowPriority, number> = {
    "always": 0, "low": 1, "high": 2, "never": 3,
};

/** Instance counter for auto-generated IDs */
let instanceCounter = 0;

/** Default key bindings for toolbar keyboard actions. */
const DEFAULT_KEY_BINDINGS: Record<string, string> = {
    toggleKeyTips: "Alt",
    dismissKeyTips: "Escape",
    closePopup: "Escape",
    resizeGrowH: "ArrowRight",
    resizeShrinkH: "ArrowLeft",
    resizeGrowV: "ArrowDown",
    resizeShrinkV: "ArrowUp",
    inputSubmit: "Enter",
};

// ============================================================================
// S2: DOM HELPERS
// ============================================================================

/**
 * Creates an HTML element with optional CSS classes and attributes.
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
 * Sets multiple attributes on an HTML element.
 *
 * @param el - Target element
 * @param attrs - Attribute key-value pairs
 */
function setAttr(el: HTMLElement, attrs: Record<string, string>): void
{
    for (const key of Object.keys(attrs))
    {
        el.setAttribute(key, attrs[key]);
    }
}

/**
 * Returns the item's tooltip, or throws naming the item.
 *
 * ToolItem, SplitButtonItem and GalleryItem all declare tooltip as
 * required and say why. It is the accessible name of a button that may
 * show nothing but an icon. A type cannot enforce that against a host
 * written in JavaScript. A missing one used to reach the DOM as
 * title="undefined" and aria-label="undefined", with a Bootstrap trigger
 * attached to show that word on hover. Both are worse than no tooltip,
 * because a screen reader reads the fabricated name out.
 *
 * @param kind - The item kind, for the message
 * @param id - The item id, for the message
 * @param tooltip - The declared tooltip
 * @returns The tooltip, once it is known to be one
 */
function requireTooltip(kind: string, id: string, tooltip: string): string
{
    if (typeof tooltip !== "string" || tooltip.trim().length === 0)
    {
        throw new Error(
            `Toolbar ${kind} "${id}" has no tooltip. The tooltip is the `
            + "accessible name of an icon-only button, so every tool, "
            + "split button and gallery must declare one.");
    }

    return tooltip;
}

/**
 * Clamps a number between a minimum and maximum value.
 *
 * @param value - The value to clamp
 * @param min - Minimum bound
 * @param max - Maximum bound
 * @returns The clamped value
 */
function clamp(value: number, min: number, max: number): number
{
    return Math.max(min, Math.min(max, value));
}

/**
 * Returns a debounced version of the given function.
 *
 * @param fn - Function to debounce
 * @param ms - Debounce delay in milliseconds
 * @returns Debounced function
 */
function debounce(fn: () => void, ms: number): () => void
{
    let timer: number | undefined;

    return () =>
    {
        if (timer !== undefined)
        {
            clearTimeout(timer);
        }

        timer = window.setTimeout(() =>
        {
            timer = undefined;
            fn();
        }, ms);
    };
}

/**
 * Sanitises HTML content for gallery previews.
 * Uses DOMPurify if available, otherwise strips to textContent.
 *
 * @param html - The raw HTML string
 * @returns Sanitised HTML string
 */
function sanitiseHTML(html: string): string
{
    // SECURITY: Use DOMPurify when available for safe HTML rendering
    if (typeof window.DOMPurify !== "undefined")
    {
        return window.DOMPurify.sanitize(html);
    }

    // Fallback: strip all HTML tags via temporary element
    const temp = document.createElement("div");
    temp.textContent = html;
    return temp.innerHTML;
}

/**
 * Generates a unique ID string for auto-identification.
 *
 * @param prefix - ID prefix
 * @returns Unique ID string
 */
function genId(prefix: string): string
{
    instanceCounter += 1;
    return `${prefix}-${instanceCounter}`;
}

// ============================================================================
// S3: CLASS SHELL + LIFECYCLE
// ============================================================================

// @entrypoint
/**
 * Toolbar renders a programmable action bar with labelled regions of tool
 * buttons. Supports docked/floating modes, horizontal/vertical orientation,
 * split buttons, gallery controls, overflow, KeyTips, resize, drag-to-dock,
 * and layout persistence.
 *
 * @example
 * const tb = new Toolbar({
 *     label: "Document formatting",
 *     regions: [{ id: "fmt", title: "Formatting", items: [...] }]
 * });
 * tb.show();
 */
/**
 * The Toolbar surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here. Adding
 * one to the class does NOT add it here, which is the point — a new
 * method is API when somebody writes it into this interface.
 */
export interface ToolbarHandle
{
    show(container?: HTMLElement): void;
    hide(): void;
    destroy(): void;
    addRegion(region: ToolbarRegion, index?: number): void;
    removeRegion(regionId: string): void;
    getRegion(regionId: string): ToolbarRegion | undefined;
    addTool(regionId: string, tool: ToolbarTool, index?: number): void;
    removeTool(toolId: string): void;
    getTool(toolId: string): ToolbarTool | undefined;
    setToolState(toolId: string, state: Partial<{
            active: boolean;
            disabled: boolean;
            hidden: boolean;
            icon: string;
            label: string;
            tooltip: string;
            checked: boolean;
            value: string | number;
        }>): void;
    getToolState(toolId: string): {
        active: boolean;
        disabled: boolean;
        hidden: boolean;
    } | undefined;
    setStyle(style: ToolStyle): void;
    setToolSize(size: number): void;
    setGallerySelection(galleryId: string, optionId: string): void;
    getGallerySelection(galleryId: string): string | undefined;
    setSplitMenuItems(splitId: string, items: SplitMenuItem[]): void;
    showKeyTips(): void;
    hideKeyTips(): void;
    saveLayout(): ToolbarLayoutState;
    restoreLayout(): boolean;
    getLayoutState(): ToolbarLayoutState;
    applyLayoutState(state: ToolbarLayoutState): void;
    dock(position: ToolbarDockPosition): void;
    float(x?: number, y?: number): void;
    setOrientation(o: ToolbarOrientation): void;
    recalculateOverflow(): void;
    getMode(): ToolbarMode;
    getOrientation(): ToolbarOrientation;
    getDockPosition(): ToolbarDockPosition;
    isVisible(): boolean;
    getElement(): HTMLElement | null;
    isContained(): boolean;
    setContained(value: boolean): void;
    setTitle(cfg: string | ToolbarTitle | null): void;
    getTitle(): string | ToolbarTitle | null;
    setRightContent(el: HTMLElement | null): void;
    getRightContent(): HTMLElement | null;
    /**
     * Subscribes to "toolClick": { toolId, value } after each tool
     * interaction, value being a toggle's state (null for a plain button), a
     * field's new value, the gallery option or split-menu item picked (with
     * the gallery's or split button's id), or the text submitted with Enter.
     * It fires after the tool's callbacks, even where none was passed
     * (readiness step 5, ADR-245). Returns the unsubscribe.
     */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** Nothing to restore (ADR-245): always {}. Tool states are the options the agent writes. */
    getState(): Record<string, unknown>;
    /** Nothing to restore (ADR-245): does nothing. */
    setState(state: Record<string, unknown>): void;
    /** Toolbar has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
}

export class Toolbar implements ToolbarHandle
{
    private readonly toolbarId: string;
    private regions: ToolbarRegion[];
    private readonly opts: ToolbarOptions;

    // Current state
    private currentOrientation: ToolbarOrientation;
    private currentMode: ToolbarMode;
    private currentDockPosition: ToolbarDockPosition;
    private currentStyle: ToolStyle;
    private currentToolSize: number;
    private currentIconSize: number;
    private currentSize: number;
    private visible = false;
    private contained = false;

    // Floating position
    private floatX: number;
    private floatY: number;

    // DOM references
    private rootEl: HTMLElement | null = null;
    private gripEl: HTMLElement | null = null;
    private titleEl: HTMLElement | null = null;
    private regionsContainerEl: HTMLElement | null = null;
    private spacerEl: HTMLElement | null = null;
    private rightContentEl: HTMLElement | null = null;
    private leftOverflowBtnEl: HTMLElement | null = null;
    private rightOverflowBtnEl: HTMLElement | null = null;
    private leftOverflowMenuEl: HTMLElement | null = null;
    private rightOverflowMenuEl: HTMLElement | null = null;
    private resizeHandleEl: HTMLElement | null = null;

    // O(1) lookup maps
    private toolElements: Map<string, HTMLElement> = new Map();
    private regionElements: Map<string, HTMLElement> = new Map();
    private toolConfigs: Map<string, ToolbarTool> = new Map();
    private regionConfigs: Map<string, ToolbarRegion> = new Map();
    private splitMenuEls: Map<string, HTMLElement> = new Map();
    private galleryPopupEls: Map<string, HTMLElement> = new Map();

    // Drag state
    private isDragging = false;
    private dragStartX = 0;
    private dragStartY = 0;
    private dragOrigX = 0;
    private dragOrigY = 0;

    // Bound event handlers for cleanup
    private boundDragMove: ((e: PointerEvent) => void) | null = null;
    private boundDragEnd: ((e: PointerEvent) => void) | null = null;
    private boundDragCancel: ((e: PointerEvent) => void) | null = null;
    /** Where a grip drag undocked the toolbar from, for a cancel to dock it back. */
    private dragUndockedFrom: { position: ToolbarDockPosition; size: number } | null = null;
    private boundClickOutside: ((e: PointerEvent) => void) | null = null;
    private boundKeyDown: ((e: KeyboardEvent) => void) | null = null;

    // Surface (readiness step 5, ADR-245): toolClick hears every tool interaction, after its callbacks.
    private readonly toolClickHandlers = new Set<(payload: unknown) => void>();
    private boundWindowResize: (() => void) | null = null;

    // Dock zone elements (created lazily during drag)
    private dockZones: HTMLElement[] = [];

    // ResizeObserver for overflow detection
    private resizeObserver: ResizeObserver | null = null;

    // KeyTip state
    private keyTipActive = false;
    private keyTipBadges: HTMLElement[] = [];

    // Overflow state — IDs of overflowed tools
    private overflowedIds: Set<string> = new Set();

    // Open popup tracking
    private openPopupType: "split" | "gallery" | "overflow" | null = null;
    private openPopupId: string | null = null;

    // Debounced helpers
    private debouncedOverflow: () => void;
    private debouncedPersist: () => void;

    // Tooltip instances for cleanup
    private tooltipInstances: BootstrapInstance[] = [];

    constructor(options: ToolbarOptions)
    {
        if (!options.label)
        {
            logError("Label is required for accessibility.");
        }

        if (!options.regions || options.regions.length === 0)
        {
            logWarn("No regions provided; toolbar will be empty.");
        }

        this.toolbarId = options.id || genId("toolbar");
        this.opts = options;

        // Deep-copy regions to avoid external mutation
        this.regions = JSON.parse(JSON.stringify(options.regions || []));

        // Resolve defaults
        this.currentOrientation = options.orientation || "horizontal";
        this.currentMode = options.mode || "docked";
        this.currentStyle = options.style || "icon";
        this.currentToolSize = options.toolSize || DEFAULT_TOOL_SIZE;
        this.currentIconSize = options.iconSize || DEFAULT_ICON_SIZE;

        // Default dock position: top for horizontal, left for vertical
        this.currentDockPosition = options.dockPosition ||
            (this.currentOrientation === "horizontal" ? "top" : "left");

        // Contained mode
        this.contained = this.opts.contained || false;

        // Ensure orientation matches dock position
        this.autoCorrectOrientation();

        this.floatX = options.floatX ?? 100;
        this.floatY = options.floatY ?? 100;
        this.currentSize = 0; // Measured after show

        // Build region/tool config maps
        this.indexRegionsAndTools();

        // Build DOM
        this.buildRoot();

        // Debounced functions
        this.debouncedOverflow = debounce(
            () => this.recalculateOverflow(), DEBOUNCE_RESIZE_MS
        );
        this.debouncedPersist = debounce(
            () => this.autoSave(), DEBOUNCE_PERSIST_MS
        );

        logInfo("Initialised:", this.toolbarId);
        logDebug("Options:", {
            orientation: this.currentOrientation,
            mode: this.currentMode,
            dockPosition: this.currentDockPosition,
            style: this.currentStyle
        });
    }

    // ========================================================================
    // PUBLIC — LIFECYCLE
    // ========================================================================

    /**
     * Appends the toolbar to a container (or document.body), initialises
     * tooltips, attaches ResizeObserver, recalculates overflow, and sets
     * CSS custom properties.
     *
     * @param container - Optional parent element. When omitted the toolbar
     *                    is appended to document.body.
     */
    public show(container?: HTMLElement): void
    {
        if (this.visible)
        {
            logWarn("Already visible:", this.toolbarId);
            return;
        }

        if (!this.rootEl)
        {
            logError("DOM not built; cannot show.");
            return;
        }

        const target = container || document.body;
        target.appendChild(this.rootEl);
        this.visible = true;

        this.applyModeClasses();
        this.applyPositionStyles();
        this.initTooltips(this.rootEl);
        this.attachGlobalListeners();
        this.attachResizeObserver();
        this.recalculateOverflow();
        this.updateCssCustomProperties();

        // Restore layout if persistence is enabled
        if (this.opts.persistLayout)
        {
            this.restoreLayout();
        }

        logDebug("Shown:", this.toolbarId);
    }

    /**
     * Removes the toolbar from the DOM without destroying state.
     */
    public hide(): void
    {
        if (!this.visible)
        {
            return;
        }

        this.closeAllPopups();
        this.hideKeyTips();
        this.rootEl?.remove();
        this.visible = false;

        this.detachResizeObserver();
        this.detachGlobalListeners();
        this.clearCssCustomProperties();

        if (this.opts.persistLayout)
        {
            this.debouncedPersist();
        }

        logDebug("Hidden:", this.toolbarId);
    }

    /**
     * Hides the toolbar, disposes tooltips, removes all event listeners,
     * and releases internal references.
     */
    public destroy(): void
    {
        this.toolClickHandlers.clear();
        this.closeAllPopups();
        this.hideKeyTips();
        this.removeDockZones();
        this.hide();
        this.disposeTooltips();

        this.rootEl = null;
        this.gripEl = null;
        this.regionsContainerEl = null;
        this.leftOverflowBtnEl = null;
        this.rightOverflowBtnEl = null;
        this.leftOverflowMenuEl = null;
        this.rightOverflowMenuEl = null;
        this.resizeHandleEl = null;
        this.toolElements.clear();
        this.regionElements.clear();
        this.toolConfigs.clear();
        this.regionConfigs.clear();
        this.splitMenuEls.clear();
        this.galleryPopupEls.clear();
        this.boundDragMove = null;
        this.boundDragEnd = null;
        this.boundDragCancel = null;

        logDebug("Destroyed:", this.toolbarId);
    }

    // ========================================================================
    // S4: PUBLIC — REGION + TOOL MANAGEMENT
    // ========================================================================

    /**
     * Adds a new region at an optional position index.
     *
     * @param region - The region configuration
     * @param index - Optional insertion index
     */
    public addRegion(region: ToolbarRegion, index?: number): void
    {
        const copy: ToolbarRegion = JSON.parse(JSON.stringify(region));

        if (index !== undefined && index >= 0 && index <= this.regions.length)
        {
            this.regions.splice(index, 0, copy);
        }
        else
        {
            this.regions.push(copy);
        }

        this.regionConfigs.set(copy.id, copy);
        this.indexToolsInRegion(copy);

        // Rebuild regions DOM
        this.rebuildRegionsDOM();
        this.recalculateOverflow();

        logDebug("Region added:", copy.id);
    }

    /**
     * Removes a region by ID.
     *
     * @param regionId - The region ID to remove
     */
    public removeRegion(regionId: string): void
    {
        const idx = this.regions.findIndex((r) => r.id === regionId);

        if (idx === -1)
        {
            logWarn("Region not found:", regionId);
            return;
        }

        // Remove tool configs for tools in this region
        const region = this.regions[idx];

        for (const item of region.items)
        {
            if ("id" in item && item.id)
            {
                this.toolConfigs.delete(item.id);
                this.toolElements.delete(item.id);
            }
        }

        this.regions.splice(idx, 1);
        this.regionConfigs.delete(regionId);

        const el = this.regionElements.get(regionId);

        if (el)
        {
            el.remove();
            this.regionElements.delete(regionId);
        }

        this.rebuildRegionsDOM();
        this.recalculateOverflow();

        logDebug("Region removed:", regionId);
    }

    /**
     * Returns a region configuration by ID.
     *
     * @param regionId - The region ID
     * @returns The region configuration or undefined
     */
    public getRegion(regionId: string): ToolbarRegion | undefined
    {
        return this.regionConfigs.get(regionId);
    }

    /**
     * Adds a tool to a region at an optional position index.
     *
     * @param regionId - The target region ID
     * @param tool - The tool configuration
     * @param index - Optional insertion index
     */
    public addTool(
        regionId: string,
        tool: ToolbarTool,
        index?: number
    ): void
    {
        const region = this.regionConfigs.get(regionId);

        if (!region)
        {
            logError("Region not found:", regionId);
            return;
        }

        const copy = JSON.parse(JSON.stringify(tool));

        if (index !== undefined && index >= 0 && index <= region.items.length)
        {
            region.items.splice(index, 0, copy);
        }
        else
        {
            region.items.push(copy);
        }

        this.toolConfigs.set(copy.id, copy);

        // Restore callback references from the original tool object
        this.restoreCallbacks(copy, tool);

        this.rebuildRegionsDOM();
        this.recalculateOverflow();

        // Init tooltips on the new element
        const el = this.toolElements.get(copy.id);

        if (el && this.visible)
        {
            this.initTooltips(el);
        }

        logDebug("Tool added:", copy.id, "to region:", regionId);
    }

    /**
     * Removes a tool by ID from any region.
     *
     * @param toolId - The tool ID to remove
     */
    public removeTool(toolId: string): void
    {
        // Find containing region
        for (const region of this.regions)
        {
            const idx = region.items.findIndex(
                (item) => "id" in item && item.id === toolId
            );

            if (idx !== -1)
            {
                region.items.splice(idx, 1);
                this.toolConfigs.delete(toolId);

                const el = this.toolElements.get(toolId);

                if (el)
                {
                    this.disposeTooltipOnElement(el);
                    el.remove();
                    this.toolElements.delete(toolId);
                }

                this.rebuildRegionsDOM();
                this.recalculateOverflow();
                logDebug("Tool removed:", toolId);
                return;
            }
        }

        logWarn("Tool not found:", toolId);
    }

    /**
     * Returns the tool configuration by ID.
     *
     * @param toolId - The tool ID
     * @returns The tool configuration or undefined
     */
    public getTool(
        toolId: string
    ): ToolbarTool | undefined
    {
        return this.toolConfigs.get(toolId);
    }

    /**
     * Updates properties on a tool (active, disabled, hidden, icon, label,
     * tooltip).
     *
     * @param toolId - The tool ID
     * @param state - Partial state to apply
     */
    public setToolState(
        toolId: string,
        state: Partial<{
            active: boolean;
            disabled: boolean;
            hidden: boolean;
            icon: string;
            label: string;
            tooltip: string;
            checked: boolean;
            value: string | number;
        }>
    ): void
    {
        const config = this.toolConfigs.get(toolId) as MutableTool | undefined;

        if (!config)
        {
            logWarn("Tool not found:", toolId);
            return;
        }

        const el = this.toolElements.get(toolId);

        // Update config
        if (state.active !== undefined)
        {
            config.active = state.active;
        }

        if (state.disabled !== undefined)
        {
            config.disabled = state.disabled;
        }

        if (state.hidden !== undefined)
        {
            config.hidden = state.hidden;
        }

        if (state.icon !== undefined)
        {
            config.icon = state.icon;
        }

        if (state.label !== undefined)
        {
            config.label = state.label;

            // A label item is read back through `text`, so writing only
            // `label` would leave `getTool()` reporting the string the
            // consumer passed at build time. ADR-203.
            if (config.type === "label") { config.text = state.label; }
        }

        if (state.tooltip !== undefined)
        {
            config.tooltip = state.tooltip;
        }

        if (state.checked !== undefined)
        {
            config.checked = state.checked;
        }

        if (state.value !== undefined)
        {
            config.value = state.value;
        }

        // Update DOM
        if (!el)
        {
            return;
        }

        this.applyToolStateToDOM(el, config);

        if (state.hidden !== undefined)
        {
            this.recalculateOverflow();
        }
    }

    /**
     * Returns the current state of a tool.
     *
     * @param toolId - The tool ID
     * @returns Current state or undefined
     */
    public getToolState(toolId: string): {
        active: boolean;
        disabled: boolean;
        hidden: boolean;
    } | undefined
    {
        const config = this.toolConfigs.get(toolId);

        if (!config)
        {
            return undefined;
        }

        return {
            active: !!(config as MutableTool).active,
            disabled: !!(config as MutableTool).disabled,
            hidden: !!(config as MutableTool).hidden,
        };
    }

    /**
     * Changes the default tool display style.
     *
     * @param style - New default style
     */
    public setStyle(style: ToolStyle): void
    {
        this.currentStyle = style;
        this.rebuildRegionsDOM();
        this.recalculateOverflow();
    }

    /**
     * Changes tool button size.
     *
     * @param size - New size in pixels
     */
    public setToolSize(size: number): void
    {
        this.currentToolSize = size;

        if (this.rootEl)
        {
            this.rootEl.style.setProperty(
                "--toolbar-tool-size", `${size}px`
            );
        }

        this.recalculateOverflow();
    }

    // ========================================================================
    // S5: PUBLIC — SPLIT / GALLERY / KEYTIPS / PERSIST
    // ========================================================================

    /**
     * Programmatically selects a gallery option.
     *
     * @param galleryId - The gallery tool ID
     * @param optionId - The option ID to select
     */
    public setGallerySelection(galleryId: string, optionId: string): void
    {
        const config = this.toolConfigs.get(galleryId) as GalleryItem | undefined;

        if (!config || config.type !== "gallery")
        {
            logWarn("Gallery not found:", galleryId);
            return;
        }

        const option = config.options.find((o) => o.id === optionId);

        if (!option)
        {
            logWarn("Gallery option not found:", optionId);
            return;
        }

        config.selectedId = optionId;
        this.updateGalleryDOM(galleryId);

        if (config.onSelect)
        {
            config.onSelect(option, config);
        }
    }

    /**
     * Returns the currently selected gallery option ID.
     *
     * @param galleryId - The gallery tool ID
     * @returns Selected option ID or undefined
     */
    public getGallerySelection(galleryId: string): string | undefined
    {
        const config = this.toolConfigs.get(galleryId) as GalleryItem | undefined;

        if (!config || config.type !== "gallery")
        {
            return undefined;
        }

        return config.selectedId;
    }

    /**
     * Updates the dropdown menu items of a split button.
     *
     * @param splitId - The split button ID
     * @param items - New menu items
     */
    public setSplitMenuItems(splitId: string, items: SplitMenuItem[]): void
    {
        const config = this.toolConfigs.get(splitId) as SplitButtonItem | undefined;

        if (!config || config.type !== "split-button")
        {
            logWarn("Split button not found:", splitId);
            return;
        }

        config.menuItems = JSON.parse(JSON.stringify(items));
        this.rebuildSplitMenu(splitId);
    }

    /**
     * Activates KeyTip badge display.
     */
    public showKeyTips(): void
    {
        if (this.keyTipActive || !this.visible || !this.rootEl)
        {
            return;
        }

        this.keyTipActive = true;
        this.rootEl.classList.add("toolbar-keytips-active");

        const rootRect = this.rootEl.getBoundingClientRect();

        // Create badges for each visible tool with a keyTip
        (this.toolConfigs as Map<string, MutableTool>).forEach((config, id) =>
        {
            if (!config.keyTip || config.hidden || config.disabled)
            {
                return;
            }

            if (this.overflowedIds.has(id))
            {
                return;
            }

            const el = this.toolElements.get(id);

            if (!el)
            {
                return;
            }

            const badge = this.buildKeyTipBadge(
                (config.keyTip as string).toUpperCase(),
                el.getBoundingClientRect(),
                rootRect
            );

            this.rootEl!.appendChild(badge);
            this.keyTipBadges.push(badge);
        });

        logDebug("KeyTips shown:",
            this.keyTipBadges.length, "badges");
    }

    /**
     * Hides KeyTip badges.
     */
    public hideKeyTips(): void
    {
        if (!this.keyTipActive)
        {
            return;
        }

        this.keyTipActive = false;

        for (const badge of this.keyTipBadges)
        {
            badge.remove();
        }

        this.keyTipBadges = [];

        if (this.rootEl)
        {
            this.rootEl.classList.remove("toolbar-keytips-active");
        }
    }

    /**
     * Serialises current layout state to localStorage.
     *
     * @returns The layout state object
     */
    public saveLayout(): ToolbarLayoutState
    {
        const state = this.getLayoutState();

        try
        {
            const key = (this.opts.persistKey || DEFAULT_PERSIST_KEY) +
                this.toolbarId;
            localStorage.setItem(key, JSON.stringify(state));
            logDebug("Layout saved:", key);
        }
        catch (e)
        {
            logWarn("Failed to save layout:", e);
        }

        return state;
    }

    /**
     * Reads layout state from localStorage and applies it.
     *
     * @returns true if state was found and applied
     */
    public restoreLayout(): boolean
    {
        try
        {
            const key = (this.opts.persistKey || DEFAULT_PERSIST_KEY) +
                this.toolbarId;
            const raw = localStorage.getItem(key);

            if (!raw)
            {
                return false;
            }

            const state = JSON.parse(raw) as ToolbarLayoutState;

            if (!state.mode || !state.orientation)
            {
                logWarn("Invalid layout state; ignoring.");
                return false;
            }

            this.applyLayoutState(state);
            logDebug("Layout restored:", key);
            return true;
        }
        catch (e)
        {
            logWarn("Failed to restore layout:", e);
            return false;
        }
    }

    /**
     * Returns the current layout state without persisting.
     *
     * @returns Current ToolbarLayoutState
     */
    public getLayoutState(): ToolbarLayoutState
    {
        return {
            id: this.toolbarId,
            mode: this.currentMode,
            orientation: this.currentOrientation,
            dockPosition: this.currentDockPosition,
            floatX: this.floatX,
            floatY: this.floatY,
            size: this.currentSize,
            overflowedToolIds: Array.from(this.overflowedIds),
            hiddenRegionIds: this.regions
                .filter((r) => r.hidden)
                .map((r) => r.id),
            savedAt: new Date().toISOString(),
        };
    }

    /**
     * Applies a ToolbarLayoutState object (e.g., from server storage).
     *
     * @param state - The layout state to apply
     */
    public applyLayoutState(state: ToolbarLayoutState): void
    {
        if (state.orientation)
        {
            this.currentOrientation = state.orientation;
        }

        if (state.dockPosition)
        {
            this.currentDockPosition = state.dockPosition;
        }

        if (state.floatX !== undefined)
        {
            this.floatX = state.floatX;
        }

        if (state.floatY !== undefined)
        {
            this.floatY = state.floatY;
        }

        if (state.size)
        {
            this.currentSize = state.size;
        }

        if (state.mode === "floating")
        {
            this.floatInternal();
        }
        else
        {
            this.dockInternal();
        }

        this.recalculateOverflow();
    }

    // ========================================================================
    // PUBLIC — MODE / ORIENTATION / POSITION
    // ========================================================================

    /**
     * Switches to docked mode at the given edge.
     *
     * @param position - Dock edge
     */
    public dock(position: ToolbarDockPosition): void
    {
        this.currentDockPosition = position;
        this.currentMode = "docked";

        // Auto-correct orientation
        this.autoCorrectOrientation();

        this.dockInternal();

        if (this.opts.onModeChange)
        {
            this.opts.onModeChange("docked");
        }

        if (this.opts.persistLayout)
        {
            this.debouncedPersist();
        }

        logDebug("Docked to:", position);
    }

    /**
     * Switches to floating mode at optional coordinates.
     *
     * @param x - Horizontal position in pixels
     * @param y - Vertical position in pixels
     */
    public float(x?: number, y?: number): void
    {
        if (x !== undefined)
        {
            this.floatX = x;
        }

        if (y !== undefined)
        {
            this.floatY = y;
        }

        this.currentMode = "floating";
        this.floatInternal();

        if (this.opts.onModeChange)
        {
            this.opts.onModeChange("floating");
        }

        if (this.opts.persistLayout)
        {
            this.debouncedPersist();
        }

        logDebug("Floating at:", this.floatX, this.floatY);
    }

    /**
     * Changes orientation (horizontal/vertical).
     *
     * @param o - New orientation
     */
    public setOrientation(o: ToolbarOrientation): void
    {
        if (o === this.currentOrientation) { return; }

        this.closeAllPopups();
        this.currentOrientation = o;
        this.currentSize = 0;

        if (this.currentMode === "docked")
        {
            this.autoCorrectDockPosition();
        }

        this.applyModeClasses();
        this.applyPositionStyles();
        this.rebuildRegionsDOM();
        this.recalculateOverflow();

        if (this.opts.onOrientationChange)
        {
            this.opts.onOrientationChange(o);
        }

        if (this.opts.persistLayout) { this.debouncedPersist(); }
        logDebug("Orientation set to:", o);
    }

    /**
     * Forces overflow recalculation.
     */
    public recalculateOverflow(): void
    {
        if (!this.rootEl || !this.visible)
        {
            logDebug("Overflow skipped: not ready");
            return;
        }

        if (this.opts.overflow === false)
        {
            logDebug("Overflow skipped: disabled");
            return;
        }

        this.calculateOverflow();
    }

    // ========================================================================
    // PUBLIC — STATE QUERIES
    // ========================================================================

    /** Returns current mode. */
    public getMode(): ToolbarMode
    {
        return this.currentMode;
    }

    /** Returns current orientation. */
    public getOrientation(): ToolbarOrientation
    {
        return this.currentOrientation;
    }

    /** Returns current dock position. */
    public getDockPosition(): ToolbarDockPosition
    {
        return this.currentDockPosition;
    }

    /** Returns whether the toolbar is in the DOM. */
    public isVisible(): boolean
    {
        return this.visible;
    }

    /** Returns the root DOM element. */
    public getElement(): HTMLElement | null
    {
        return this.rootEl;
    }

    /** Returns whether the toolbar is in contained mode. */
    public isContained(): boolean
    {
        return this.contained;
    }

    /** Sets contained mode programmatically. */
    public setContained(value: boolean): void
    {
        this.contained = value;
        this.applyModeClasses();
        this.applyPositionStyles();
        logDebug("Contained mode:", value);
    }

    /**
     * Sets or removes the visible toolbar title.
     * Pass null to remove, a string for text-only, or a ToolbarTitle
     * object for icon, custom colours, and CSS class.
     */
    public setTitle(cfg: string | ToolbarTitle | null): void
    {
        if (!this.rootEl) { return; }

        if (cfg === null)
        {
            if (this.titleEl && this.titleEl.parentNode)
            {
                this.titleEl.parentNode.removeChild(this.titleEl);
            }
            this.titleEl = null;
            this.recalculateOverflow();
            logDebug("Title removed");
            return;
        }

        if (this.titleEl)
        {
            this.applyTitleContent(this.titleEl, cfg);
        }
        else
        {
            this.titleEl = this.buildTitle(cfg);
            // Insert after grip, before regions container
            if (this.regionsContainerEl)
            {
                this.rootEl.insertBefore(
                    this.titleEl, this.regionsContainerEl
                );
            }
            else
            {
                this.rootEl.appendChild(this.titleEl);
            }
        }
        this.recalculateOverflow();
        logDebug("Title updated");
    }

    /**
     * Returns the current title configuration, or null if none.
     */
    public getTitle(): string | ToolbarTitle | null
    {
        return this.opts.title ?? null;
    }

    /**
     * Sets or replaces the right-content slot. Pass null to remove.
     */
    public setRightContent(el: HTMLElement | null): void
    {
        if (!this.rootEl) { return; }

        if (el === null)
        {
            if (this.rightContentEl)
            {
                this.rightContentEl.remove();
                this.rightContentEl = null;
            }
            return;
        }

        const slot = this.ensureRightContentSlot();
        slot.innerHTML = "";
        slot.appendChild(el);
    }

    /** Creates the right-content container if it doesn't exist. */
    private ensureRightContentSlot(): HTMLElement
    {
        if (!this.rightContentEl)
        {
            this.rightContentEl = createElement(
                "div", ["toolbar-right-content"]
            );
            if (this.leftOverflowMenuEl)
            {
                this.rootEl!.insertBefore(
                    this.rightContentEl, this.leftOverflowMenuEl
                );
            }
            else
            {
                this.rootEl!.appendChild(this.rightContentEl);
            }
        }
        return this.rightContentEl;
    }

    /** Returns the right-content container, or null if none. */
    public getRightContent(): HTMLElement | null
    {
        return this.rightContentEl;
    }

    /** Subscribes to "toolClick" (readiness step 5, ADR-245); returns the unsubscribe. */
    public on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "toolClick")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the only channel is "toolClick".`);
        }

        this.toolClickHandlers.add(handler);

        return () => { this.toolClickHandlers.delete(handler); };
    }

    /** Nothing to restore (ADR-245). */
    public getState(): Record<string, unknown>
    {
        return {};
    }

    /** Nothing to restore (ADR-245). */
    public setState(_state: Record<string, unknown>): void
    {
        // No state keys.
    }

    /** Toolbar has no data slots (ADR-245). */
    public setData(slot: string): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): Toolbar has no data slots. Its regions are an option; `
            + "use addTool(), removeTool() or setToolState().");
    }

    /** Tells toolClick subscribers, isolating each so one throw cannot starve the rest (ADR-245). */
    private reportTool(toolId: string, value: string | number | boolean | null): void
    {
        const payload: ToolbarToolClick = { toolId, value };

        for (const handler of this.toolClickHandlers)
        {
            try
            {
                handler(payload);
            }
            catch (err)
            {
                logError('Channel "toolClick" handler threw:', err);
            }
        }
    }

    // ========================================================================
    // S6: PRIVATE — DOM BUILDING
    // ========================================================================

    /**
     * Builds the root element and all children.
     */
    private buildRoot(): void
    {
        this.rootEl = this.buildRootShell();

        this.gripEl = this.buildGrip();
        this.rootEl.appendChild(this.gripEl);

        if (this.opts.title)
        {
            this.titleEl = this.buildTitle(this.opts.title);
            this.rootEl.appendChild(this.titleEl);
        }

        this.regionsContainerEl = createElement(
            "div", ["toolbar-regions-container"]
        );
        this.rootEl.appendChild(this.regionsContainerEl);

        this.buildOverflowAffordances();
        this.buildAllRegions();

        // Popup menus are position: fixed and would be clipped by the
        // overflow: hidden on regionsContainerEl, so they hang off root.
        this.appendPortaledPopups();

        this.appendRootTrailingSlots();
    }

    /**
     * Builds the toolbar's outer element, its ARIA and its sizing.
     *
     * @returns The root element, empty of children.
     */
    private buildRootShell(): HTMLElement
    {
        const root = createElement("div", ["toolbar"]);

        setAttr(root, {
            "id": this.toolbarId,
            "role": "toolbar",
            "aria-label": this.opts.label || "Toolbar",
            "aria-orientation": this.currentOrientation,
        });

        root.style.setProperty(
            "--toolbar-tool-size", `${this.currentToolSize}px`
        );
        root.style.setProperty(
            "--toolbar-icon-size", `${this.currentIconSize}px`
        );

        if (this.opts.cssClass)
        {
            root.classList.add(...this.opts.cssClass.split(" "));
        }

        this.applyStyleOverrides(root);

        return root;
    }

    /**
     * Builds the overflow buttons and their menus.
     *
     * Called BEFORE `buildAllRegions`, which inserts the buttons inline
     * into the regions container as it goes.
     */
    private buildOverflowAffordances(): void
    {
        this.leftOverflowBtnEl = this.buildOverflowButton("left");
        this.rightOverflowBtnEl = this.buildOverflowButton("right");
        this.leftOverflowMenuEl = this.buildOverflowMenuEl();
        this.rightOverflowMenuEl = this.buildOverflowMenuEl();
    }

    /** Appends the caller's right-hand content and the resize handle. */
    private appendRootTrailingSlots(): void
    {
        if (!this.rootEl) { return; }

        if (this.opts.rightContent)
        {
            this.rightContentEl = createElement(
                "div", ["toolbar-right-content"]
            );
            this.rightContentEl.appendChild(this.opts.rightContent);
            this.rootEl.appendChild(this.rightContentEl);
        }

        if (this.opts.resizable !== false)
        {
            this.resizeHandleEl = this.buildResizeHandle();
            this.rootEl.appendChild(this.resizeHandleEl);
        }
    }

    /**
     * Builds the grip drag strip for floating mode.
     */
    private buildGrip(): HTMLElement
    {
        const grip = createElement("div", ["toolbar-grip"]);

        setAttr(grip, {
            "aria-hidden": "true",
            "title": "Drag to move",
        });

        if (this.opts.draggable !== false)
        {
            this.attachGripDrag(grip);
        }

        return grip;
    }

    /**
     * Builds the non-interactive title element.
     */
    private buildTitle(cfg: string | ToolbarTitle): HTMLElement
    {
        const title = createElement("div", ["toolbar-title"]);
        setAttr(title, { "aria-hidden": "true" });
        this.applyTitleContent(title, cfg);
        return title;
    }

    /**
     * Applies content and styles to a title element from config.
     */
    private applyTitleContent(
        el: HTMLElement, cfg: string | ToolbarTitle
    ): void
    {
        // Clear existing content
        while (el.firstChild) { el.removeChild(el.firstChild); }

        const resolved: ToolbarTitle = typeof cfg === "string"
            ? { text: cfg }
            : cfg;

        if (resolved.icon)
        {
            const icon = createElement("i", [resolved.icon]);
            icon.classList.add("toolbar-title-icon");
            el.appendChild(icon);
        }

        if (resolved.text)
        {
            const span = createElement("span", ["toolbar-title-text"],
                resolved.text);
            el.appendChild(span);
        }

        // Custom colours
        el.style.backgroundColor = resolved.backgroundColor || "";
        el.style.color = resolved.color || "";

        // Custom CSS class
        el.className = "toolbar-title";
        if (resolved.cssClass)
        {
            el.classList.add(...resolved.cssClass.split(" "));
        }

        this.applyTitleDimensions(el, resolved);
    }

    /**
     * Applies dimensional styles (width) to the title element.
     */
    private applyTitleDimensions(
        el: HTMLElement, cfg: ToolbarTitle
    ): void
    {
        if (cfg.width)
        {
            el.style.width = cfg.width;
            el.style.minWidth = cfg.width;
        }
        else
        {
            el.style.width = "";
            el.style.minWidth = "";
        }
    }

    /** Partitions regions into left-aligned and right-aligned groups. */
    private partitionRegionsByAlign(): { left: ToolbarRegion[]; right: ToolbarRegion[] }
    {
        const left = this.regions.filter(
            (r) => (r.align || "left") === "left"
        );
        const right = this.regions.filter(
            (r) => r.align === "right"
        );
        return { left, right };
    }

    /** Returns regions ordered left-first then right for iteration. */
    // `getOrderedRegions` LEFT ON 2026-10-21 (UNUSED-1): it
    // concatenated the two halves of `partitionRegionsByAlign`, and
    // all three callers of that take the halves apart themselves.
    // A convenience with nothing to be convenient for.

    /**
     * Builds all region elements into the regions container.
     */
    private buildAllRegions(): void
    {
        if (!this.regionsContainerEl) { return; }

        this.regionsContainerEl.innerHTML = "";
        this.toolElements.clear();
        this.regionElements.clear();
        this.splitMenuEls.clear();
        this.galleryPopupEls.clear();
        this.spacerEl = null;

        const { left, right } = this.partitionRegionsByAlign();
        this.buildRegionGroup(left);

        if (left.length > 0 && this.leftOverflowBtnEl)
        {
            this.regionsContainerEl.appendChild(this.leftOverflowBtnEl);
        }

        if (right.length > 0)
        {
            this.appendRightGroupElements(right);
        }
    }

    /** Appends spacer, right overflow button, and right regions. */
    private appendRightGroupElements(right: ToolbarRegion[]): void
    {
        this.spacerEl = createElement("div", ["toolbar-regions-spacer"]);
        this.regionsContainerEl!.appendChild(this.spacerEl);

        if (this.rightOverflowBtnEl)
        {
            this.regionsContainerEl!.appendChild(this.rightOverflowBtnEl);
        }

        this.buildRegionGroup(right);
    }

    /**
     * Builds a group of regions with dividers between them.
     */
    private buildRegionGroup(regions: ToolbarRegion[]): void
    {
        if (!this.regionsContainerEl) { return; }

        for (let i = 0; i < regions.length; i++)
        {
            if (i > 0)
            {
                const divider = createElement(
                    "div", ["toolbar-divider"]
                );
                setAttr(divider, { "role": "separator" });
                this.regionsContainerEl.appendChild(divider);
            }

            const regionEl = this.buildRegionElement(regions[i]);
            this.regionsContainerEl.appendChild(regionEl);
            this.regionElements.set(regions[i].id, regionEl);
        }
    }

    /**
     * Builds a single region element with title and items.
     */
    private buildRegionElement(region: ToolbarRegion): HTMLElement
    {
        const el = createElement("div", ["toolbar-region"]);
        setAttr(el, { "data-region-id": region.id });

        if (region.hidden)
        {
            el.style.display = "none";
        }

        if (region.cssClass)
        {
            el.classList.add(...region.cssClass.split(" "));
        }

        // Region title
        const showTitle = region.showTitle !== false && !!region.title;

        if (showTitle)
        {
            const title = createElement(
                "span", ["toolbar-region-title"], region.title
            );
            el.appendChild(title);
        }

        // Items container
        const itemsEl = createElement("div", ["toolbar-region-items"]);
        el.appendChild(itemsEl);

        // Build each item
        for (const item of region.items)
        {
            const itemEl = this.buildItemElement(item, region);

            if (itemEl)
            {
                itemsEl.appendChild(itemEl);
            }
        }

        return el;
    }

    /**
     * Builds a single item element (tool, split, gallery, or separator).
     */
    private buildItemElement(
        item: ToolbarTool
            | ToolInputItem | ToolDropdownItem | ToolLabelItem
            | ToolCheckboxItem | ToolToggleSwitchItem
            | ToolNumberItem | ToolColorItem | ToolSeparator,
        region: ToolbarRegion
    ): HTMLElement | null
    {
        // FN-1. This was eleven `if ("type" in item && item.type === x)`
        // blocks in a row. A switch says the same thing once, and the
        // default arm is the point: an item with NO `type` is a plain
        // tool button, which is the fleet's most common item.
        const type = "type" in item ? item.type : undefined;

        switch (type)
        {
            case "separator":    return this.buildSeparator();
            case "split-button": return this.buildSplitButton(item as SplitButtonItem, region);
            case "gallery":      return this.buildGalleryControl(item as GalleryItem, region);
            case "input":        return this.buildInputItem(item as ToolInputItem);
            case "dropdown":     return this.buildDropdownItem(item as ToolDropdownItem);
            case "label":        return this.buildLabelItem(item as ToolLabelItem);
            case "checkbox":     return this.buildCheckboxItem(item as ToolCheckboxItem);
            case "switch":       return this.buildSwitchItem(item as ToolToggleSwitchItem);
            case "number":       return this.buildNumberItem(item as ToolNumberItem);
            case "color":        return this.buildColorItem(item as ToolColorItem);
            default:             return this.buildToolButton(item as ToolItem, region);
        }
    }

    /**
     * Builds a standard tool button element.
     */
    private buildToolButton(
        tool: ToolItem, region: ToolbarRegion
    ): HTMLElement
    {
        const tooltip = requireTooltip("tool", tool.id, tool.tooltip);
        const effectiveStyle = tool.style || region.style || this.currentStyle;

        const btn = createElement("button", ["toolbar-tool", `toolbar-${effectiveStyle}`]);

        setAttr(btn, {
            "type": "button",
            "data-tool-id": tool.id,
            "aria-label": tooltip,
            "data-bs-toggle": "tooltip",
            "data-bs-placement": this.currentOrientation === "horizontal"
                ? "bottom" : "right",
            "title": tooltip,
        });

        // Roving tabindex — first tool gets 0, rest get -1
        const isFirst = (this.toolElements.size === 0);
        setAttr(btn, { "tabindex": isFirst ? "0" : "-1" });

        if (tool.toggle)
        {
            setAttr(btn, {
                "aria-pressed": tool.active ? "true" : "false"
            });
        }

        if (tool.cssClass)
        {
            btn.classList.add(...tool.cssClass.split(" "));
        }

        // Icon
        if (tool.icon && (effectiveStyle === "icon" || effectiveStyle === "icon-label"))
        {
            const icon = createElement("i", ["bi", tool.icon, "toolbar-tool-icon"]);
            btn.appendChild(icon);
        }

        // Label
        if (tool.label && (effectiveStyle === "icon-label" || effectiveStyle === "label"))
        {
            const label = createElement("span", ["toolbar-tool-label"], tool.label);
            btn.appendChild(label);
        }

        // State
        this.applyToolStateToDOM(btn, tool);

        // Click handler
        btn.addEventListener("click", () => this.handleToolClick(tool));

        this.toolElements.set(tool.id, btn);
        return btn;
    }

    /**
     * Builds a split button element (primary + arrow + dropdown menu).
     */
    private buildSplitButton(
        split: SplitButtonItem, region: ToolbarRegion
    ): HTMLElement
    {
        requireTooltip("split button", split.id, split.tooltip);

        const effectiveStyle = split.style || region.style || this.currentStyle;
        const container = createElement("div", ["toolbar-split"]);

        setAttr(container, { "data-tool-id": split.id });
        container.appendChild(this.buildSplitPrimary(split, effectiveStyle));
        container.appendChild(this.buildSplitArrow(split));

        // The menu is portaled to rootEl rather than appended here, so
        // it is built and registered without a parent.
        const menu = createElement("div", ["toolbar-split-menu"]);

        setAttr(menu, { "role": "menu", "data-split-id": split.id });
        this.buildSplitMenuItems(menu, split.id, split.menuItems);
        this.splitMenuEls.set(split.id, menu);

        this.applyToolStateToDOM(container, split);
        this.toolElements.set(split.id, container);

        return container;
    }

    /**
     * Builds the split button's primary half, the one that acts.
     *
     * @param split - The split button's configuration.
     * @param effectiveStyle - Style resolved from item, region, toolbar.
     * @returns The primary button element.
     */
    private buildSplitPrimary(
        split: SplitButtonItem, effectiveStyle: ToolStyle
    ): HTMLElement
    {
        const primary = createElement(
            "button",
            ["toolbar-split-primary", "toolbar-tool", `toolbar-${effectiveStyle}`]
        );

        setAttr(primary, {
            "type": "button",
            "tabindex": "-1",
            "aria-label": split.tooltip,
        });

        if (split.toggle)
        {
            setAttr(primary, {
                "aria-pressed": split.active ? "true" : "false"
            });
        }

        if (split.icon
            && (effectiveStyle === "icon" || effectiveStyle === "icon-label"))
        {
            primary.appendChild(
                createElement("i", ["bi", split.icon, "toolbar-tool-icon"]));
        }

        if (split.label
            && (effectiveStyle === "icon-label" || effectiveStyle === "label"))
        {
            primary.appendChild(
                createElement("span", ["toolbar-tool-label"], split.label));
        }

        primary.addEventListener("click", () =>
        {
            this.handleSplitPrimaryClick(split);
        });

        return primary;
    }

    /**
     * Builds the split button's arrow half, the one that opens the menu.
     *
     * The click is stopped from propagating because the toolbar closes
     * open menus on a document click, and the opening click would
     * otherwise reach that handler and shut the menu it just opened.
     *
     * @param split - The split button's configuration.
     * @returns The arrow button element.
     */
    private buildSplitArrow(split: SplitButtonItem): HTMLElement
    {
        const arrow = createElement("button", ["toolbar-split-arrow"]);

        setAttr(arrow, {
            "type": "button",
            "tabindex": "-1",
            "aria-haspopup": "true",
            "aria-expanded": "false",
            "aria-label": `${split.tooltip} options`,
        });

        arrow.appendChild(createElement("i", ["bi", "bi-chevron-down"]));

        arrow.addEventListener("click", (e) =>
        {
            e.stopPropagation();
            this.toggleSplitMenu(split.id);
        });

        return arrow;
    }

    /**
     * Builds menu items for a split button dropdown.
     */
    private buildSplitMenuItems(
        menu: HTMLElement, splitId: string, items: SplitMenuItem[]
    ): void
    {
        menu.innerHTML = "";

        for (const item of items)
        {
            const btn = createElement("button", ["toolbar-split-menu-item"]);
            setAttr(btn, {
                "role": "menuitem",
                "data-item-id": item.id,
                "type": "button",
            });

            if (item.disabled)
            {
                btn.classList.add("toolbar-tool-disabled");
                btn.setAttribute("aria-disabled", "true");
                setAttr(btn, { "aria-disabled": "true" });
            }

            if (item.icon)
            {
                const icon = createElement("i", ["bi", item.icon]);
                btn.appendChild(icon);
            }

            const label = createElement("span", [], item.label);
            btn.appendChild(label);

            btn.addEventListener("click", (e) =>
            {
                e.stopPropagation();

                if (!item.disabled && item.onClick)
                {
                    item.onClick(item);
                }

                if (!item.disabled) { this.reportTool(splitId, item.id); }

                this.closeAllPopups();
            });

            menu.appendChild(btn);
        }
    }

    /**
     * Builds a gallery control element (trigger + popup).
     */
    private buildGalleryControl(
        gallery: GalleryItem, region: ToolbarRegion
    ): HTMLElement
    {
        requireTooltip("gallery", gallery.id, gallery.tooltip);

        const effectiveStyle = gallery.style || region.style || this.currentStyle;
        const container = createElement("div", ["toolbar-gallery"]);

        setAttr(container, { "data-tool-id": gallery.id });

        if (gallery.cssClass)
        {
            container.classList.add(...gallery.cssClass.split(" "));
        }

        container.appendChild(
            this.buildGalleryTrigger(gallery, effectiveStyle));

        // The popup is portaled to rootEl rather than appended here.
        const popup = this.buildGalleryPopup(gallery);

        setAttr(popup, { "data-gallery-id": gallery.id });
        this.galleryPopupEls.set(gallery.id, popup);

        this.applyToolStateToDOM(container, gallery);
        this.toolElements.set(gallery.id, container);

        return container;
    }

    /**
     * Builds the button that opens a gallery popup.
     *
     * The click is stopped from propagating because the toolbar closes
     * open popups on a document click, and the opening click would
     * otherwise reach that handler and shut the popup it just opened.
     *
     * @param gallery - The gallery's configuration.
     * @param effectiveStyle - Style resolved from item, region, toolbar.
     * @returns The trigger button element.
     */
    private buildGalleryTrigger(
        gallery: GalleryItem, effectiveStyle: ToolStyle
    ): HTMLElement
    {
        const trigger = createElement(
            "button",
            ["toolbar-gallery-trigger", "toolbar-tool", `toolbar-${effectiveStyle}`]
        );

        setAttr(trigger, {
            "type": "button",
            "tabindex": "-1",
            "aria-haspopup": "true",
            "aria-expanded": "false",
            "aria-label": gallery.tooltip,
            "data-bs-toggle": "tooltip",
            "data-bs-placement": this.currentOrientation === "horizontal"
                ? "bottom" : "right",
            "title": gallery.tooltip,
        });

        if (gallery.icon
            && (effectiveStyle === "icon" || effectiveStyle === "icon-label"))
        {
            trigger.appendChild(
                createElement("i", ["bi", gallery.icon, "toolbar-tool-icon"]));
        }

        if (gallery.label
            && (effectiveStyle === "icon-label" || effectiveStyle === "label"))
        {
            trigger.appendChild(
                createElement("span", ["toolbar-tool-label"], gallery.label));
        }

        trigger.appendChild(createElement(
            "i", ["bi", "bi-chevron-down", "toolbar-gallery-chevron"]));

        trigger.addEventListener("click", (e) =>
        {
            e.stopPropagation();
            this.toggleGalleryPopup(gallery.id);
        });

        return trigger;
    }

    /**
     * Builds the gallery popup panel with options.
     */
    private buildGalleryPopup(gallery: GalleryItem): HTMLElement
    {
        const popup = createElement("div", ["toolbar-gallery-popup"]);
        // Canvas anchors name this region rather than counting it (ADR-162).
        popup.setAttribute("data-dui-region", "toolbar:gallery-popup");
        setAttr(popup, {
            "role": "listbox",
            "aria-label": gallery.tooltip + " options",
        });

        const layout = gallery.layout || "grid";
        const columns = gallery.columns || 4;

        if (layout === "grid")
        {
            const grid = createElement("div", ["toolbar-gallery-grid"]);
            grid.style.gridTemplateColumns = `repeat(${columns}, 1fr)`;
            this.buildGalleryOptions(grid, gallery);
            popup.appendChild(grid);
        }
        else
        {
            const list = createElement("div", ["toolbar-gallery-list"]);
            this.buildGalleryOptions(list, gallery);
            popup.appendChild(list);
        }

        return popup;
    }

    /**
     * Builds gallery option buttons into a container.
     */
    private buildGalleryOptions(
        container: HTMLElement, gallery: GalleryItem
    ): void
    {
        for (const option of gallery.options)
        {
            container.appendChild(this.buildGalleryOption(gallery, option));
        }
    }

    /**
     * Builds one option button inside a gallery popup.
     *
     * @param gallery - The owning gallery, read for selection and layout.
     * @param option - The option to render.
     * @returns The option button element.
     */
    private buildGalleryOption(
        gallery: GalleryItem, option: GalleryOption
    ): HTMLElement
    {
        const btn = createElement("button", ["toolbar-gallery-option"]);
        const isSelected = option.id === gallery.selectedId;

        setAttr(btn, {
            "role": "option",
            "data-option-id": option.id,
            "aria-selected": isSelected ? "true" : "false",
            "title": option.label,
            "type": "button",
        });

        if (isSelected)
        {
            btn.classList.add("toolbar-gallery-option-selected");
        }

        if (option.disabled)
        {
            btn.classList.add("toolbar-tool-disabled");
            btn.setAttribute("aria-disabled", "true");
            setAttr(btn, { "aria-disabled": "true" });
        }

        this.appendGalleryOptionBody(btn, gallery, option);

        btn.addEventListener("click", (e) =>
        {
            e.stopPropagation();

            if (!option.disabled)
            {
                this.handleGalleryOptionClick(gallery, option);
            }
        });

        return btn;
    }

    /**
     * Renders an option's visual, which is one of three exclusive forms.
     *
     * Colour, icon and preview are checked in that order and only one
     * is used, because an option carrying two would otherwise render
     * both and the button would say two things at once.
     *
     * @param btn - The option button to fill.
     * @param gallery - The owning gallery, read for layout.
     * @param option - The option being rendered.
     */
    private appendGalleryOptionBody(
        btn: HTMLElement, gallery: GalleryItem, option: GalleryOption
    ): void
    {
        if (option.color)
        {
            const swatch = createElement("span", ["toolbar-gallery-swatch"]);

            swatch.style.backgroundColor = option.color;
            btn.appendChild(swatch);
        }
        else if (option.icon)
        {
            btn.appendChild(createElement("i", ["bi", option.icon]));
        }
        else if (option.preview)
        {
            // @agent:security — Preview content is sanitised
            const preview = createElement(
                "span", ["toolbar-gallery-preview"]);

            preview.innerHTML = sanitiseHTML(option.preview);
            btn.appendChild(preview);
        }

        if (gallery.layout === "list")
        {
            btn.appendChild(createElement("span", [], option.label));
        }
    }

    /**
     * Builds a separator element.
     */
    private buildSeparator(): HTMLElement
    {
        const sep = createElement("div", ["toolbar-separator"]);
        setAttr(sep, { "role": "separator" });
        return sep;
    }

    /** Registers a tool element in tracking maps and applies common props. */
    private registerToolItem(
        el: HTMLElement, id: string, config: MutableTool,
        cssClass?: string, hidden?: boolean
    ): void
    {
        if (cssClass)
        {
            el.classList.add(...cssClass.split(" "));
        }
        if (hidden) { el.style.display = "none"; }
        this.toolElements.set(id, el);
        this.toolConfigs.set(id, config);
    }

    /** Attaches onInput and onSubmit listeners to an input element. */
    private attachInputListeners(
        input: HTMLInputElement, item: ToolInputItem
    ): void
    {
        if (item.onInput)
        {
            const handler = item.onInput;
            input.addEventListener("input", () =>
            {
                logTrace("input handler");
                handler(input.value);
            });
        }
        // Attached without onSubmit too, so toolClick hears the submit (ADR-245).
        const handler = item.onSubmit;
        input.addEventListener("keydown", (e: KeyboardEvent) =>
        {
            // Chrome autofill sends a keydown with no key (#283).
            if (typeof e.key !== "string") { return; }
            logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
            if (this.matchesKeyCombo(e, "inputSubmit"))
            {
                if (handler) { handler(input.value); }
                this.reportTool(item.id, input.value);
            }
        });
    }

    /** Builds an embedded text input (search, filter). */
    private buildInputItem(item: ToolInputItem): HTMLElement
    {
        const wrap = createElement("div", ["toolbar-input-wrap"]);
        wrap.style.width = item.width || "160px";

        if (item.icon)
        {
            const icon = createElement("i", [item.icon, "toolbar-input-icon"]);
            wrap.appendChild(icon);
        }

        const input = createElement("input", ["toolbar-input"]) as HTMLInputElement;
        setAttr(input, {
            "type": "text",
            "placeholder": item.placeholder || "",
            "data-tool-id": item.id,
        });
        if (item.disabled) { input.disabled = true; }

        this.attachInputListeners(input, item);
        wrap.appendChild(input);
        this.registerToolItem(wrap, item.id, item, item.cssClass, item.hidden);
        return wrap;
    }

    /** Configures dropdown attributes, tooltip, and populates options. */
    private configureDropdown(
        select: HTMLSelectElement, item: ToolDropdownItem
    ): void
    {
        setAttr(select, { "data-tool-id": item.id });
        select.style.width = item.width || "120px";

        if (item.tooltip)
        {
            setAttr(select, {
                "title": item.tooltip,
                "data-bs-toggle": "tooltip",
                "data-bs-placement": "bottom",
            });
        }

        for (const opt of item.options)
        {
            const optEl = createElement("option", [], opt.label) as HTMLOptionElement;
            optEl.value = opt.value;
            select.appendChild(optEl);
        }
        if (item.value) { select.value = item.value; }
    }

    /** Builds an embedded dropdown (select). */
    private buildDropdownItem(item: ToolDropdownItem): HTMLElement
    {
        const select = createElement(
            "select", ["toolbar-dropdown"]
        ) as HTMLSelectElement;

        this.configureDropdown(select, item);
        if (item.disabled) { select.disabled = true; }

        // Attached without onChange too, so toolClick hears the change (ADR-245).
        const handler = item.onChange;
        select.addEventListener("change", () =>
        {
            if (handler) { handler(select.value); }
            this.reportTool(item.id, select.value);
        });

        this.registerToolItem(select, item.id, item, item.cssClass, item.hidden);
        return select;
    }

    /** Builds a static label element. */
    private buildLabelItem(item: ToolLabelItem): HTMLElement
    {
        const wrap = createElement("span", ["toolbar-label"]);
        setAttr(wrap, { "data-tool-id": item.id });

        if (item.icon)
        {
            const icon = createElement("i", [item.icon, "toolbar-label-icon"]);
            wrap.appendChild(icon);
        }

        const text = createElement("span", ["toolbar-label-text"], item.text);
        wrap.appendChild(text);
        if (item.color) { wrap.style.color = item.color; }

        // DEBT-TB-1. The region goes on the WRAPPER, which is the
        // element the GraphToolbar PRD §8.2 shows it on, and the one
        // that stays in the DOM while the inner text node is replaced.
        if (item.live)
        {
            setAttr(wrap, { "aria-live": item.live, "aria-atomic": "true" });
        }

        this.registerToolItem(wrap, item.id, item, item.cssClass, item.hidden);
        return wrap;
    }

    /** Applies tooltip attributes to a toolbar element wrapper. */
    private applyItemTooltip(el: HTMLElement, tooltip?: string): void
    {
        if (tooltip)
        {
            setAttr(el, {
                "title": tooltip,
                "data-bs-toggle": "tooltip",
                "data-bs-placement": "bottom",
            });
        }
    }

    /** Attaches change listener to a checkbox or switch input. */
    private attachToggleListener(
        input: HTMLInputElement,
        item: ToolCheckboxItem | ToolToggleSwitchItem
    ): void
    {
        const handler = item.onChange;
        input.addEventListener("change", () =>
        {
            item.checked = input.checked;
            if (handler) { handler(input.checked); }
            this.reportTool(item.id, input.checked);
        });
    }

    /** Builds a checkbox toggle item. */
    private buildCheckboxItem(item: ToolCheckboxItem): HTMLElement
    {
        const wrap = createElement("div", ["toolbar-checkbox"]);
        setAttr(wrap, { "data-tool-id": item.id });
        this.applyItemTooltip(wrap, item.tooltip);

        const input = createElement(
            "input", ["toolbar-checkbox-input"]
        ) as HTMLInputElement;
        setAttr(input, { "type": "checkbox", "id": `cb-${item.id}` });
        input.checked = !!item.checked;
        if (item.disabled) { input.disabled = true; }

        const label = createElement(
            "label", ["toolbar-checkbox-label"], item.label
        );
        setAttr(label, { "for": `cb-${item.id}` });

        this.attachToggleListener(input, item);
        wrap.appendChild(input);
        wrap.appendChild(label);
        this.registerToolItem(wrap, item.id, item, item.cssClass, item.hidden);
        return wrap;
    }

    /** Builds a toggle switch item. */
    private buildSwitchItem(item: ToolToggleSwitchItem): HTMLElement
    {
        const wrap = createElement("div", ["toolbar-switch"]);
        setAttr(wrap, { "data-tool-id": item.id });
        this.applyItemTooltip(wrap, item.tooltip);

        const input = createElement(
            "input", ["toolbar-switch-input", "form-check-input"]
        ) as HTMLInputElement;
        setAttr(input, {
            "type": "checkbox", "role": "switch",
            "id": `sw-${item.id}`,
        });
        input.checked = !!item.checked;
        if (item.disabled) { input.disabled = true; }

        const label = createElement(
            "label", ["toolbar-switch-label"], item.label
        );
        setAttr(label, { "for": `sw-${item.id}` });

        this.attachToggleListener(input, item);
        wrap.appendChild(input);
        wrap.appendChild(label);
        this.registerToolItem(wrap, item.id, item, item.cssClass, item.hidden);
        return wrap;
    }

    /** Builds a number spinner input item. */
    private buildNumberItem(item: ToolNumberItem): HTMLElement
    {
        const wrap = createElement("div", ["toolbar-number-wrap"]);
        setAttr(wrap, { "data-tool-id": item.id });
        wrap.style.width = item.width || "80px";
        this.applyItemTooltip(wrap, item.tooltip);

        const input = createElement(
            "input", ["toolbar-number"]
        ) as HTMLInputElement;
        setAttr(input, { "type": "number" });
        this.configureNumberInput(input, item);
        wrap.appendChild(input);

        if (item.suffix)
        {
            const sfx = createElement(
                "span", ["toolbar-number-suffix"], item.suffix
            );
            wrap.appendChild(sfx);
        }

        this.registerToolItem(wrap, item.id, item, item.cssClass, item.hidden);
        return wrap;
    }

    /** Configures number input attributes and attaches change listener. */
    private configureNumberInput(
        input: HTMLInputElement, item: ToolNumberItem
    ): void
    {
        if (item.min !== undefined) { input.min = String(item.min); }
        if (item.max !== undefined) { input.max = String(item.max); }
        input.step = String(item.step ?? 1);
        input.value = String(item.value ?? 0);
        if (item.disabled) { input.disabled = true; }

        const handler = item.onChange;
        input.addEventListener("change", () =>
        {
            const val = parseFloat(input.value) || 0;
            item.value = val;
            if (handler) { handler(val); }
            this.reportTool(item.id, val);
        });
    }

    /** Builds a color picker input item. */
    private buildColorItem(item: ToolColorItem): HTMLElement
    {
        const wrap = createElement("div", ["toolbar-color-wrap"]);
        setAttr(wrap, { "data-tool-id": item.id });
        this.applyItemTooltip(wrap, item.tooltip);

        const input = createElement(
            "input", ["toolbar-color-input"]
        ) as HTMLInputElement;
        setAttr(input, { "type": "color" });
        input.value = item.value || "#000000";
        if (item.disabled) { input.disabled = true; }

        this.attachColorListeners(input, item, wrap);
        wrap.appendChild(input);

        if (item.showLabel)
        {
            const lbl = createElement(
                "span", ["toolbar-color-label"], input.value
            );
            wrap.appendChild(lbl);
        }

        this.registerToolItem(wrap, item.id, item, item.cssClass, item.hidden);
        return wrap;
    }

    /** Attaches change and input listeners to a color picker. */
    private attachColorListeners(
        input: HTMLInputElement, item: ToolColorItem,
        wrap: HTMLElement
    ): void
    {
        const onChange = item.onChange;
        input.addEventListener("change", () =>
        {
            item.value = input.value;
            if (onChange) { onChange(input.value); }
            this.reportTool(item.id, input.value);
        });

        const onInput = item.onInput;
        input.addEventListener("input", () =>
        {
            logTrace("input handler");
            item.value = input.value;
            if (onInput) { onInput(input.value); }
            const lbl = wrap.querySelector(".toolbar-color-label");
            if (lbl) { lbl.textContent = input.value; }
        });
    }

    /**
     * Builds an inline overflow button for a region group.
     */
    private buildOverflowButton(group: "left" | "right"): HTMLElement
    {
        const btn = createElement("button", ["toolbar-overflow-btn"]);
        setAttr(btn, {
            "type": "button", "aria-haspopup": "true",
            "aria-expanded": "false", "data-group": group,
            "aria-label": `More ${group} tools`, "tabindex": "-1",
        });
        const icon = createElement(
            "i", ["bi", "bi-three-dots", "toolbar-tool-icon"]
        );
        btn.appendChild(icon);
        btn.addEventListener("click", (e) =>
        {
            e.stopPropagation();
            this.toggleOverflowMenu(group);
        });
        btn.style.display = "none";
        return btn;
    }

    /**
     * Builds an overflow dropdown menu (portaled to rootEl).
     */
    private buildOverflowMenuEl(): HTMLElement
    {
        const menu = createElement("div", ["toolbar-overflow-menu"]);
        setAttr(menu, { "role": "menu" });
        menu.style.display = "none";
        return menu;
    }

    /**
     * Builds the resize handle element.
     */
    private buildResizeHandle(): HTMLElement
    {
        const handle = createElement("div", ["toolbar-resize-handle"]);

        setAttr(handle, {
            "role": "separator",
            "aria-orientation": this.currentOrientation === "horizontal"
                ? "vertical" : "horizontal",
            "tabindex": "0",
            "aria-valuenow": "0",
            "aria-valuemin": String(this.opts.minSize || DEFAULT_MIN_SIZE),
            "aria-valuemax": String(
                this.opts.maxSize || window.innerWidth
            ),
        });

        this.attachResizeHandler(handle);

        return handle;
    }

    /**
     * Builds a KeyTip badge span at a calculated position.
     */
    private buildKeyTipBadge(
        letter: string,
        toolRect: DOMRect,
        rootRect: DOMRect
    ): HTMLElement
    {
        const badge = createElement("span", ["toolbar-keytip"], letter);
        setAttr(badge, { "aria-hidden": "true" });

        // Position at bottom-centre of the tool button
        const left = (toolRect.left - rootRect.left) +
            (toolRect.width / 2) - 8;
        const top = (toolRect.top - rootRect.top) + toolRect.height - 4;

        badge.style.left = `${left}px`;
        badge.style.top = `${top}px`;

        return badge;
    }

    // ========================================================================
    // S7: PRIVATE — EVENT HANDLING
    // ========================================================================

    /**
     * Handles a standard tool button click.
     */
    private handleToolClick(tool: ToolItem): void
    {
        if (tool.disabled)
        {
            return;
        }

        // Toggle active state
        if (tool.toggle)
        {
            tool.active = !tool.active;
            const el = this.toolElements.get(tool.id);

            if (el)
            {
                this.applyToolStateToDOM(el, tool);
            }
        }

        // Fire per-tool handler
        if (tool.onClick)
        {
            tool.onClick(tool, !!tool.active);
        }

        // Fire global handler
        if (this.opts.onToolClick)
        {
            this.opts.onToolClick(tool, !!tool.active);
        }

        this.reportTool(tool.id, tool.toggle ? !!tool.active : null);
    }

    /**
     * Handles a split button primary click.
     */
    private handleSplitPrimaryClick(split: SplitButtonItem): void
    {
        if (split.disabled)
        {
            return;
        }

        if (split.toggle)
        {
            split.active = !split.active;
            const el = this.toolElements.get(split.id);

            if (el)
            {
                this.applyToolStateToDOM(el, split);
            }
        }

        if (split.onClick)
        {
            split.onClick(split, !!split.active);
        }

        this.reportTool(split.id, split.toggle ? !!split.active : null);
    }

    /**
     * Toggles a split button dropdown menu.
     */
    private toggleSplitMenu(splitId: string): void
    {
        if (this.openPopupType === "split" && this.openPopupId === splitId)
        {
            this.closeAllPopups();
            return;
        }
        this.closeAllPopups();

        const el = this.toolElements.get(splitId);
        const menu = this.splitMenuEls.get(splitId);
        if (!el || !menu) { return; }

        menu.style.display = "flex";
        this.positionPopup(el, menu);

        const arrow = el.querySelector(".toolbar-split-arrow") as HTMLElement;
        if (arrow) { arrow.setAttribute("aria-expanded", "true"); }

        this.openPopupType = "split";
        this.openPopupId = splitId;
    }

    /**
     * Toggles a gallery popup.
     */
    private toggleGalleryPopup(galleryId: string): void
    {
        if (this.openPopupType === "gallery" && this.openPopupId === galleryId)
        {
            this.closeAllPopups();
            return;
        }
        this.closeAllPopups();

        const el = this.toolElements.get(galleryId);
        const popup = this.galleryPopupEls.get(galleryId);
        if (!el || !popup) { return; }

        popup.style.display = "block";
        this.positionPopup(el, popup);

        const trigger = el.querySelector(
            ".toolbar-gallery-trigger"
        ) as HTMLElement;
        if (trigger) { trigger.setAttribute("aria-expanded", "true"); }

        this.openPopupType = "gallery";
        this.openPopupId = galleryId;
    }

    /**
     * Toggles an overflow menu for the given region group.
     */
    private toggleOverflowMenu(group: "left" | "right"): void
    {
        const popupId = `overflow-${group}`;

        if (this.openPopupType === "overflow"
            && this.openPopupId === popupId)
        {
            this.closeAllPopups();
            return;
        }

        this.closeAllPopups();
        this.openOverflowGroup(group, popupId);
    }

    /** Opens the overflow menu for a specific group. */
    private openOverflowGroup(
        group: "left" | "right", popupId: string
    ): void
    {
        const btnEl = group === "left"
            ? this.leftOverflowBtnEl : this.rightOverflowBtnEl;
        const menuEl = group === "left"
            ? this.leftOverflowMenuEl : this.rightOverflowMenuEl;

        if (!btnEl || !menuEl) { return; }

        this.rebuildOverflowMenu(group, menuEl);
        this.positionOverflowMenu(btnEl, menuEl);
        menuEl.style.display = "flex";
        btnEl.setAttribute("aria-expanded", "true");

        this.openPopupType = "overflow";
        this.openPopupId = popupId;
    }

    /**
     * Positions an overflow menu below (horizontal) or beside
     * (vertical) its trigger button using fixed positioning.
     */
    private positionOverflowMenu(
        btnEl: HTMLElement, menuEl: HTMLElement
    ): void
    {
        const rect = btnEl.getBoundingClientRect();
        const isH = (this.currentOrientation === "horizontal");

        if (isH)
        {
            menuEl.style.top = `${rect.bottom + 2}px`;
            menuEl.style.left = `${rect.left}px`;
        }
        else
        {
            menuEl.style.top = `${rect.top}px`;
            menuEl.style.left = `${rect.right + 2}px`;
        }
    }

    /**
     * Closes all open popups (split, gallery, overflow).
     */
    private closeAllPopups(): void
    {
        // Close portaled split menus
        this.splitMenuEls.forEach((m) => { m.style.display = "none"; });
        this.closeSplitArrows();

        // Close portaled gallery popups
        this.galleryPopupEls.forEach((p) => { p.style.display = "none"; });
        this.closeGalleryTriggers();

        // Close overflow menus (both groups)
        [this.leftOverflowMenuEl, this.rightOverflowMenuEl].forEach((m) =>
        {
            if (m) { m.style.display = "none"; }
        });

        [this.leftOverflowBtnEl, this.rightOverflowBtnEl].forEach((b) =>
        {
            if (b) { b.setAttribute("aria-expanded", "false"); }
        });

        this.openPopupType = null;
        this.openPopupId = null;
    }

    /** Resets aria-expanded on all split button arrows. */
    private closeSplitArrows(): void
    {
        if (!this.rootEl) { return; }

        this.rootEl.querySelectorAll(".toolbar-split-arrow").forEach((a) =>
        {
            a.setAttribute("aria-expanded", "false");
        });
    }

    /** Resets aria-expanded on all gallery triggers. */
    private closeGalleryTriggers(): void
    {
        if (!this.rootEl) { return; }

        this.rootEl.querySelectorAll(".toolbar-gallery-trigger").forEach((t) =>
        {
            t.setAttribute("aria-expanded", "false");
        });
    }

    /**
     * Handles a gallery option click.
     */
    private handleGalleryOptionClick(
        gallery: GalleryItem, option: GalleryOption
    ): void
    {
        gallery.selectedId = option.id;
        this.updateGalleryDOM(gallery.id);
        this.closeAllPopups();

        if (gallery.onSelect)
        {
            gallery.onSelect(option, gallery);
        }

        this.reportTool(gallery.id, option.id);
    }

    /**
     * Handles click outside open popups to close them.
     */
    private handleClickOutside(e: PointerEvent): void
    {
        if (!this.openPopupType)
        {
            return;
        }

        const target = e.target as HTMLElement;

        // Check if click is inside the toolbar
        if (this.rootEl && this.rootEl.contains(target))
        {
            return;
        }

        this.closeAllPopups();
    }

    /**
     * Resolves the key combo string for the given action name.
     */
    private resolveKeyCombo(action: string): string
    {
        return this.opts.keyBindings?.[action]
            ?? DEFAULT_KEY_BINDINGS[action] ?? "";
    }

    /**
     * Tests whether a keyboard event matches the combo for an action.
     */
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

    /**
     * Handles global keydown for KeyTips and keyboard navigation.
     */
    private handleKeyDown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        // KeyTip activation on Alt press
        if (this.matchesKeyCombo(e, "toggleKeyTips")
            && (this.opts.keyTips !== false))
        {
            if (this.keyTipActive)
            {
                this.hideKeyTips();
            }
            else if (this.visible && this.hasKeyTips())
            {
                e.preventDefault();
                this.showKeyTips();
            }

            return;
        }

        // KeyTip letter matching
        if (this.keyTipActive)
        {
            if (this.matchesKeyCombo(e, "dismissKeyTips"))
            {
                this.hideKeyTips();
                return;
            }

            this.matchKeyTip(e.key);
            this.hideKeyTips();
            return;
        }

        // Escape closes open popups
        if (this.matchesKeyCombo(e, "closePopup")
            && this.openPopupType)
        {
            this.closeAllPopups();
            return;
        }
    }

    /**
     * Attaches the grip drag handler for floating mode.
     */
    private attachGripDrag(grip: HTMLElement): void
    {
        grip.addEventListener("pointerdown", (e) =>
        {
            if (!this.gripDragAllowed(e)) { return; }

            e.preventDefault();

            if (this.currentMode === "docked")
            {
                this.dragUndockedFrom = { position: this.currentDockPosition, size: this.currentSize };
                this.undockAtPointer(e);
            }

            this.beginGripDrag(grip, e);
        });
    }

    /**
     * Whether a pointerdown on the grip should start a drag.
     *
     * Contained mode has no drag at all, because the toolbar belongs to
     * a layout cell and moving it would take it out of the grid.
     *
     * @param e - The pointerdown event.
     * @returns True when the drag may begin.
     */
    private gripDragAllowed(e: PointerEvent): boolean
    {
        if (this.contained) { return false; }

        return e.button === 0 && this.opts.draggable !== false;
    }

    /**
     * Floats a docked toolbar at the pointer before the drag proper.
     *
     * The offsets put the grip under the cursor rather than the
     * toolbar's corner, so the toolbar does not jump out from under
     * the pointer on the first move.
     *
     * @param e - The pointerdown event that started the drag.
     */
    private undockAtPointer(e: PointerEvent): void
    {
        const rect = this.rootEl!.getBoundingClientRect();

        this.floatX = clamp(
            e.clientX - 20, 0, window.innerWidth - rect.width);
        this.floatY = clamp(
            e.clientY - 10, 0, window.innerHeight - 40);
        this.currentSize = 0;
        this.float(this.floatX, this.floatY);
    }

    /**
     * Records the drag origin and wires the move and end handlers.
     *
     * @param grip - The grip element, which captures the pointer.
     * @param e - The pointerdown event that started the drag.
     */
    private beginGripDrag(grip: HTMLElement, e: PointerEvent): void
    {
        this.isDragging = true;
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
        this.dragOrigX = this.floatX;
        this.dragOrigY = this.floatY;

        grip.setPointerCapture(e.pointerId);
        grip.style.cursor = "grabbing";

        if (this.opts.dragToDock !== false)
        {
            this.showDockZones();
        }

        this.boundDragMove = (ev: PointerEvent) =>
        {
            this.handleDragMove(ev);
        };

        this.boundDragEnd = (ev: PointerEvent) =>
        {
            this.handleDragEnd(ev, grip);
        };

        this.boundDragCancel = (ev: PointerEvent) =>
        {
            this.handleDragCancel(ev, grip);
        };

        grip.addEventListener("pointermove", this.boundDragMove);
        grip.addEventListener("pointerup", this.boundDragEnd);
        grip.addEventListener("pointercancel", this.boundDragCancel);
    }

    /**
     * Handles pointer movement during floating drag.
     */
    private handleDragMove(e: PointerEvent): void
    {
        logTrace("pointermove handler:", { x: e.clientX, y: e.clientY });
        if (!this.isDragging)
        {
            return;
        }

        const dx = e.clientX - this.dragStartX;
        const dy = e.clientY - this.dragStartY;

        // Constrain to viewport
        this.floatX = clamp(
            this.dragOrigX + dx, 0,
            window.innerWidth - (this.currentToolSize + 20)
        );
        this.floatY = clamp(
            this.dragOrigY + dy, 0,
            window.innerHeight - (this.currentToolSize + 20)
        );

        this.applyPositionStyles();

        // Update dock zone proximity
        if (this.opts.dragToDock !== false)
        {
            this.updateDockZones(e.clientX, e.clientY);
        }
    }

    /**
     * Ends a drag operation and checks for dock zone snap.
     */
    private handleDragEnd(e: PointerEvent, grip: HTMLElement): void
    {
        if (!this.isDragging)
        {
            return;
        }

        this.stopDrag(e, grip);

        // Check for dock zone snap
        const dockTarget = this.getDockTarget(e.clientX, e.clientY);
        this.removeDockZones();

        if (dockTarget)
        {
            this.dock(dockTarget);
        }
        else if (this.opts.persistLayout)
        {
            this.debouncedPersist();
        }
    }

    /**
     * Aborts a drag and puts the toolbar back where it was. The browser
     * sends pointercancel when it takes the gesture for a scroll or a call
     * arrives (TOUCH_EXPERIENCE.md section 9, item 5). A toolbar that the
     * drag undocked docks again where it was, at its size. A floating one
     * goes back to its position, and nothing is persisted.
     */
    private handleDragCancel(e: PointerEvent, grip: HTMLElement): void
    {
        if (!this.isDragging)
        {
            return;
        }

        const undocked = this.dragUndockedFrom;
        this.stopDrag(e, grip);
        this.removeDockZones();

        if (undocked)
        {
            this.currentSize = undocked.size;
            this.dock(undocked.position);
        }
        else
        {
            this.floatX = this.dragOrigX;
            this.floatY = this.dragOrigY;
            this.applyPositionStyles();
        }

        logDebug("Drag canceled. The toolbar is back where it was:", this.toolbarId);
    }

    /** Ends a grip drag and removes its listeners. */
    private stopDrag(e: PointerEvent, grip: HTMLElement): void
    {
        this.isDragging = false;
        this.dragUndockedFrom = null;
        grip.releasePointerCapture(e.pointerId);
        grip.style.cursor = "";

        if (this.boundDragMove)
        {
            grip.removeEventListener("pointermove", this.boundDragMove);
        }

        if (this.boundDragEnd)
        {
            grip.removeEventListener("pointerup", this.boundDragEnd);
        }

        if (this.boundDragCancel)
        {
            grip.removeEventListener("pointercancel", this.boundDragCancel);
        }
    }

    /**
     * Attaches resize handler to the resize handle element.
     */
    private attachResizeHandler(handle: HTMLElement): void
    {
        handle.addEventListener("pointerdown", (e) =>
        {
            if (e.button !== 0) { return; }

            e.preventDefault();
            e.stopPropagation();
            handle.setPointerCapture(e.pointerId);
            this.beginPointerResize(handle, e);
        });

        handle.addEventListener("keydown", (e) =>
        {
            this.handleResizeKeyboard(e);
        });
    }

    /**
     * Runs one pointer resize gesture from the handle.
     *
     * The start position and size are captured here and closed over by
     * both inner handlers, which is why they are not fields: two
     * toolbars resizing at once would otherwise share them.
     *
     * @param handle - The resize handle, which holds pointer capture.
     * @param down - The pointerdown event that began the gesture.
     */
    private beginPointerResize(
        handle: HTMLElement, down: PointerEvent
    ): void
    {
        const startPos = this.currentOrientation === "horizontal"
            ? down.clientX : down.clientY;
        const sizeBefore = this.currentSize;
        const startSize = this.currentSize || this.getMeasuredSize();

        const onMove = (ev: PointerEvent): void =>
        {
            logTrace("pointermove handler:",
                { x: ev.clientX, y: ev.clientY });
            this.resizeTo(startPos, startSize, ev);
        };

        const stop = (ev: PointerEvent): void =>
        {
            handle.releasePointerCapture(ev.pointerId);
            handle.removeEventListener("pointermove", onMove);
            handle.removeEventListener("pointerup", onUp);
            handle.removeEventListener("pointercancel", onCancel);
        };

        const onUp = (ev: PointerEvent): void =>
        {
            stop(ev);
            this.finishResize();
        };

        // TOUCH_EXPERIENCE.md section 9, item 5. The size goes back to
        // where the resize began. A toolbar that had no set size gets its
        // natural size back. onResize hears only a finished resize.
        const onCancel = (ev: PointerEvent): void =>
        {
            stop(ev);
            this.restoreSize(sizeBefore);
            logDebug("Resize canceled. The size is back where it was:", this.toolbarId);
        };

        handle.addEventListener("pointermove", onMove);
        handle.addEventListener("pointerup", onUp);
        handle.addEventListener("pointercancel", onCancel);
    }

    /** Puts back a size from before a resize, where 0 means no set size. */
    private restoreSize(size: number): void
    {
        this.currentSize = size;

        if (size > 0)
        {
            this.applySizeStyle();
        }
        else if (this.rootEl)
        {
            const prop = this.currentOrientation === "horizontal" ? "width" : "height";
            this.rootEl.style[prop] = "";
            this.resizeHandleEl?.removeAttribute("aria-valuenow");
        }

        this.recalculateOverflow();
    }

    /**
     * Applies one move of a resize gesture.
     *
     * @param startPos - Pointer coordinate the gesture began at.
     * @param startSize - Toolbar size the gesture began at.
     * @param ev - The pointermove event.
     */
    private resizeTo(
        startPos: number, startSize: number, ev: PointerEvent
    ): void
    {
        const currentPos = this.currentOrientation === "horizontal"
            ? ev.clientX : ev.clientY;
        const minSize = this.opts.minSize || DEFAULT_MIN_SIZE;
        const maxSize = this.opts.maxSize || this.getViewportSize();

        this.currentSize = clamp(
            startSize + (currentPos - startPos), minSize, maxSize);
        this.applySizeStyle();
        this.recalculateOverflow();
    }

    /** Notifies the caller and persists after a resize gesture ends. */
    private finishResize(): void
    {
        if (this.opts.onResize)
        {
            this.opts.onResize(this.currentSize);
        }

        if (this.opts.persistLayout)
        {
            this.debouncedPersist();
        }
    }

    /**
     * Handles keyboard arrow keys for accessible resize.
     */
    private handleResizeKeyboard(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        const isH = (this.currentOrientation === "horizontal");
        const delta = this.resolveResizeDelta(e, isH);

        if (delta === 0)
        {
            return;
        }

        e.preventDefault();

        const minSize = this.opts.minSize || DEFAULT_MIN_SIZE;
        const maxSize = this.opts.maxSize || this.getViewportSize();
        const size = this.currentSize || this.getMeasuredSize();

        this.currentSize = clamp(size + delta, minSize, maxSize);
        this.applySizeStyle();
        this.recalculateOverflow();

        if (this.opts.onResize)
        {
            this.opts.onResize(this.currentSize);
        }
    }

    /**
     * Returns the resize delta for a keyboard event, or 0.
     */
    private resolveResizeDelta(
        e: KeyboardEvent, isH: boolean
    ): number
    {
        if (isH && this.matchesKeyCombo(e, "resizeGrowH"))
        {
            return KEYBOARD_RESIZE_STEP;
        }
        if (isH && this.matchesKeyCombo(e, "resizeShrinkH"))
        {
            return -KEYBOARD_RESIZE_STEP;
        }
        if (!isH && this.matchesKeyCombo(e, "resizeGrowV"))
        {
            return KEYBOARD_RESIZE_STEP;
        }
        if (!isH && this.matchesKeyCombo(e, "resizeShrinkV"))
        {
            return -KEYBOARD_RESIZE_STEP;
        }
        return 0;
    }

    /**
     * Attaches global event listeners (click outside, keydown, window resize).
     */
    private attachGlobalListeners(): void
    {
        this.boundClickOutside = (e: PointerEvent) =>
        {
            this.handleClickOutside(e);
        };

        this.boundKeyDown = (e: KeyboardEvent) =>
        {
            this.handleKeyDown(e);
        };

        // Traced before the debounce, because the raw resize burst is what a
        // reflow bug shows up in; recalculateOverflow() has five other callers.
        this.boundWindowResize = (): void =>
        {
            logTrace("resize handler");
            this.debouncedOverflow();
        };

        document.addEventListener("pointerdown", this.boundClickOutside);
        document.addEventListener("keydown", this.boundKeyDown);
        window.addEventListener("resize", this.boundWindowResize);
    }

    /**
     * Detaches global event listeners.
     */
    private detachGlobalListeners(): void
    {
        if (this.boundClickOutside)
        {
            document.removeEventListener("pointerdown", this.boundClickOutside);
        }

        if (this.boundKeyDown)
        {
            document.removeEventListener("keydown", this.boundKeyDown);
        }

        if (this.boundWindowResize)
        {
            window.removeEventListener("resize", this.boundWindowResize);
        }
    }

    /**
     * Attaches a ResizeObserver to the regions container for overflow detection.
     */
    private attachResizeObserver(): void
    {
        if (!this.regionsContainerEl)
        {
            return;
        }

        this.resizeObserver = new ResizeObserver(() =>
        {
            this.debouncedOverflow();
        });

        this.resizeObserver.observe(this.regionsContainerEl);
    }

    /**
     * Detaches the ResizeObserver.
     */
    private detachResizeObserver(): void
    {
        if (this.resizeObserver)
        {
            this.resizeObserver.disconnect();
            this.resizeObserver = null;
        }
    }

    // ========================================================================
    // S8: PRIVATE — CSS HELPERS, OVERFLOW, POSITIONING
    // ========================================================================

    /**
     * Applies CSS mode classes to the root element.
     */
    private applyModeClasses(): void
    {
        if (!this.rootEl) { return; }

        this.clearModeClasses(this.rootEl);

        if (this.contained)
        {
            this.rootEl.classList.add("toolbar-contained");
        }

        this.rootEl.classList.add(`toolbar-${this.currentOrientation}`);

        if (this.currentMode === "docked")
        {
            this.rootEl.classList.add("toolbar-docked");
            this.rootEl.classList.add(
                `toolbar-docked-${this.currentDockPosition}`);
        }
        else
        {
            this.rootEl.classList.add("toolbar-floating");
        }

        this.rootEl.setAttribute(
            "aria-orientation", this.currentOrientation);
        this.applyGripVisibility();
    }

    /**
     * Removes every class this method can add, before adding any.
     *
     * Listed in full rather than filtered by prefix, because
     * `toolbar-contained` and the dock positions do not share one, and
     * a prefix wide enough to catch them would also strip the base
     * `toolbar` class.
     *
     * @param root - The toolbar's root element.
     */
    private clearModeClasses(root: HTMLElement): void
    {
        root.classList.remove(
            "toolbar-horizontal", "toolbar-vertical",
            "toolbar-docked", "toolbar-floating",
            "toolbar-docked-top", "toolbar-docked-bottom",
            "toolbar-docked-left", "toolbar-docked-right",
            "toolbar-contained"
        );
    }

    /**
     * Hides the grip when there is nothing it could do.
     *
     * A contained toolbar belongs to a layout cell, and a toolbar with
     * `draggable: false` has refused the gesture, so in both cases the
     * grip would be an affordance for an action that does not happen.
     */
    private applyGripVisibility(): void
    {
        if (!this.gripEl) { return; }

        const showGrip = this.opts.draggable !== false && !this.contained;

        this.gripEl.style.display = showGrip ? "" : "none";
    }

    /**
     * Applies positioning styles based on current mode.
     */
    private applyPositionStyles(): void
    {
        if (!this.rootEl)
        {
            return;
        }

        // Contained mode: parent controls position via CSS layout
        if (this.contained)
        {
            this.rootEl.style.width = "100%";
            this.rootEl.style.top = "";
            this.rootEl.style.bottom = "";
            this.rootEl.style.left = "";
            this.rootEl.style.right = "";
            this.rootEl.style.height = "";
            return;
        }

        // Clear inline positioning
        this.rootEl.style.top = "";
        this.rootEl.style.bottom = "";
        this.rootEl.style.left = "";
        this.rootEl.style.right = "";
        this.rootEl.style.width = "";
        this.rootEl.style.height = "";

        if (this.currentMode === "floating")
        {
            this.rootEl.style.top = `${this.floatY}px`;
            this.rootEl.style.left = `${this.floatX}px`;

            const zIdx = this.opts.zIndex || Z_FLOATING;
            this.rootEl.style.zIndex = String(zIdx);
        }
        else
        {
            const zIdx = this.opts.zIndex || Z_DOCKED;
            this.rootEl.style.zIndex = String(zIdx);
        }

        // Apply size if set explicitly
        if (this.currentSize > 0)
        {
            this.applySizeStyle();
        }
    }

    /**
     * Applies the current size to the appropriate dimension.
     */
    private applySizeStyle(): void
    {
        if (!this.rootEl || this.currentSize <= 0)
        {
            return;
        }

        if (this.currentOrientation === "horizontal")
        {
            this.rootEl.style.width = `${this.currentSize}px`;
        }
        else
        {
            this.rootEl.style.height = `${this.currentSize}px`;
        }

        // Update ARIA on resize handle
        if (this.resizeHandleEl)
        {
            this.resizeHandleEl.setAttribute(
                "aria-valuenow", String(this.currentSize)
            );
        }
    }

    /**
     * Applies optional style overrides from options.
     */
    private applyStyleOverrides(root: HTMLElement): void
    {
        if (this.opts.backgroundColor)
        {
            root.style.backgroundColor = this.opts.backgroundColor;
        }

        if (this.opts.textColor)
        {
            root.style.color = this.opts.textColor;
        }

        if (this.opts.borderColor)
        {
            root.style.borderColor = this.opts.borderColor;
        }

        if (this.opts.fontFamily)
        {
            root.style.fontFamily = this.opts.fontFamily;
        }

        if (this.opts.fontSize)
        {
            root.style.fontSize = this.opts.fontSize;
        }
    }

    /**
     * Updates tool DOM element to reflect current config state.
     */
    private applyToolStateToDOM(
        el: HTMLElement,
        config: MutableTool
    ): void
    {
        this.applyToolFlags(el, config);
        this.applyToolIcon(el, config);
        this.applyToolLabel(el, config);
        this.applyToolTooltip(el, config);
        this.applyCheckedState(el, config);
        this.applyValueState(el, config);
    }

    /**
     * The three states every item has: active, disabled and hidden.
     *
     * `aria-pressed` rides along because it is the accessible half of
     * `active`, and setting one without the other is how a toggle comes
     * to look pressed and announce itself as not.
     *
     * @param el - The item's wrapper element.
     * @param config - The item's live configuration.
     */
    private applyToolFlags(el: HTMLElement, config: MutableTool): void
    {
        const isActive = !!config.active;

        el.classList.toggle("toolbar-tool-active", isActive);
        el.classList.toggle("toolbar-tool-disabled", !!config.disabled);
        if (!!config.disabled) { el.setAttribute("aria-disabled", "true"); }
        else { el.removeAttribute("aria-disabled"); }

        if (config.disabled)
        {
            el.setAttribute("aria-disabled", "true");
        }
        else
        {
            el.removeAttribute("aria-disabled");
        }

        el.style.display = config.hidden ? "none" : "";

        if (config.toggle)
        {
            const btn = this.toolButtonOf(el);

            if (btn)
            {
                btn.setAttribute("aria-pressed", isActive ? "true" : "false");
            }
        }
    }

    /**
     * The element that carries a tool's button semantics.
     *
     * An item is either a bare `<button>` or a wrapper around one, and
     * three of the writers below need to know which. Reading it once
     * keeps the two spellings from drifting apart.
     *
     * @param el - The item's wrapper element.
     * @returns The button, or null when the item has none.
     */
    private toolButtonOf(el: HTMLElement): HTMLElement | null
    {
        return el.tagName === "BUTTON"
            ? el
            : el.querySelector(".toolbar-tool");
    }

    /**
     * Swaps the Bootstrap icon class, leaving the others alone.
     *
     * Every `bi-*` is removed first, because the classes are additive
     * and an icon set twice would otherwise render both.
     *
     * @param el - The item's wrapper element.
     * @param config - The item's live configuration.
     */
    private applyToolIcon(el: HTMLElement, config: MutableTool): void
    {
        if (!config.icon) { return; }

        const iconEl = el.querySelector(".toolbar-tool-icon");

        if (!iconEl) { return; }

        const stale = Array.from(iconEl.classList)
            .filter((cls) => cls.startsWith("bi-"));

        iconEl.classList.remove(...stale);
        iconEl.classList.add(config.icon);
    }

    /**
     * Writes a new label into whichever element the item renders it in.
     *
     * A `type: "label"` item renders its string into
     * `.toolbar-label-text`, and every other item renders it into
     * `.toolbar-tool-label`. This looked only for the second, so
     * `setToolState({ label })` silently did nothing to every label item
     * in the library. GraphToolbar's zoom reading is one of them, and it
     * stayed at its initial value for the life of the toolbar. ADR-203.
     *
     * @param el - The item's wrapper element.
     * @param config - The item's live configuration.
     */
    private applyToolLabel(el: HTMLElement, config: MutableTool): void
    {
        const labelEl = config.type === "label"
            ? el.querySelector(".toolbar-label-text")
            : el.querySelector(".toolbar-tool-label");

        if (config.label && labelEl)
        {
            labelEl.textContent = config.label;
        }
    }

    /**
     * Keeps the visible tooltip and the accessible name in step.
     *
     * @param el - The item's wrapper element.
     * @param config - The item's live configuration.
     */
    private applyToolTooltip(el: HTMLElement, config: MutableTool): void
    {
        if (!config.tooltip) { return; }

        const btn = this.toolButtonOf(el);

        if (!btn) { return; }

        btn.setAttribute("title", config.tooltip);
        btn.setAttribute("aria-label", config.tooltip);
    }

    /** Applies checked state to checkbox/switch DOM inputs. */
    private applyCheckedState(
        el: HTMLElement, config: MutableTool
    ): void
    {
        if (config.type !== "checkbox" && config.type !== "switch")
        {
            return;
        }

        const input = el.querySelector("input") as HTMLInputElement | null;
        if (!input) { return; }

        input.checked = !!config.checked;

        if (config.disabled !== undefined)
        {
            input.disabled = !!config.disabled;
        }
    }

    /** Applies value state to number/color DOM inputs. */
    private applyValueState(
        el: HTMLElement, config: MutableTool
    ): void
    {
        if (config.type !== "number" && config.type !== "color")
        {
            return;
        }

        const input = el.querySelector("input") as HTMLInputElement | null;
        if (!input) { return; }

        input.value = String(config.value ?? "");

        if (config.disabled !== undefined)
        {
            input.disabled = !!config.disabled;
        }

        if (config.type === "color")
        {
            const lbl = el.querySelector(".toolbar-color-label");
            if (lbl) { lbl.textContent = input.value; }
        }
    }

    /**
     * Updates gallery DOM after selection change.
     */
    private updateGalleryDOM(galleryId: string): void
    {
        const el = this.toolElements.get(galleryId);
        const config = this.toolConfigs.get(galleryId) as GalleryItem;

        if (!el || !config)
        {
            return;
        }

        // Update option selected states
        const options = el.querySelectorAll(".toolbar-gallery-option");

        options.forEach((optEl) =>
        {
            const optId = optEl.getAttribute("data-option-id");
            const isSelected = (optId === config.selectedId);

            if (isSelected)
            {
                optEl.classList.add("toolbar-gallery-option-selected");
                optEl.setAttribute("aria-selected", "true");
            }
            else
            {
                optEl.classList.remove("toolbar-gallery-option-selected");
                optEl.setAttribute("aria-selected", "false");
            }
        });
    }

    /**
     * Rebuilds the split menu DOM for a specific split button.
     */
    private rebuildSplitMenu(splitId: string): void
    {
        const config = this.toolConfigs.get(splitId) as SplitButtonItem;
        const menu = this.splitMenuEls.get(splitId);

        if (!config || !menu)
        {
            return;
        }

        this.buildSplitMenuItems(menu, splitId, config.menuItems);
    }

    /**
     * Rebuilds all region DOM elements.
     */
    private rebuildRegionsDOM(): void
    {
        this.buildAllRegions();
        this.appendPortaledPopups();

        if (this.visible && this.rootEl)
        {
            this.initTooltips(this.rootEl);
        }
    }

    /**
     * Appends all portaled popup elements to rootEl.
     * Overflow menus, split menus, and gallery popups all use
     * position:fixed to escape overflow:hidden on regionsContainerEl.
     */
    private appendPortaledPopups(): void
    {
        if (!this.rootEl) { return; }

        if (this.leftOverflowMenuEl)
        {
            this.rootEl.appendChild(this.leftOverflowMenuEl);
        }
        if (this.rightOverflowMenuEl)
        {
            this.rootEl.appendChild(this.rightOverflowMenuEl);
        }

        this.splitMenuEls.forEach((el) => this.rootEl!.appendChild(el));
        this.galleryPopupEls.forEach((el) => this.rootEl!.appendChild(el));
    }

    /**
     * Calculates which tools overflow and hides/shows accordingly.
     * Sums direct-child sizes for accurate measurement.
     */
    private calculateOverflow(): void
    {
        if (!this.regionsContainerEl || !this.rootEl)
        {
            return;
        }

        this.resetOverflowState();

        const isH = (this.currentOrientation === "horizontal");
        const excess = this.measureOverflowExcess(isH);

        if (excess <= 0) { return; }

        const measurements = this.buildToolMeasurements(isH);
        const btnSize = this.currentToolSize + 8;
        this.hideExcessTools(measurements, excess + btnSize);
        this.showOverflowButtons();
        this.updateRegionVisibility();
    }

    /**
     * Resets all tools to visible and hides overflow buttons.
     */
    private resetOverflowState(): void
    {
        this.overflowedIds.clear();

        this.toolElements.forEach((el) =>
        {
            if (!el.closest(".toolbar-overflow-menu"))
            {
                el.style.display = "";
            }
        });

        // Reset regions hidden by updateRegionVisibility(); preserve
        // explicitly hidden regions (region.hidden = true).
        this.regionElements.forEach((el, id) =>
        {
            const cfg = this.regionConfigs.get(id);
            el.style.display = (cfg && cfg.hidden) ? "none" : "";
        });

        this.hideOverflowButtons();
    }

    /** Hides both overflow buttons. */
    private hideOverflowButtons(): void
    {
        if (this.leftOverflowBtnEl)
        {
            this.leftOverflowBtnEl.style.display = "none";
        }
        if (this.rightOverflowBtnEl)
        {
            this.rightOverflowBtnEl.style.display = "none";
        }
    }

    /**
     * Measures how much content exceeds available space.
     * Sums direct-child sizes (including margins) for reliable
     * measurement on flex containers where scrollWidth may be
     * clamped to clientWidth.
     */
    private measureOverflowExcess(isH: boolean): number
    {
        const el = this.regionsContainerEl!;
        const available = isH ? el.clientWidth : el.clientHeight;
        let content = 0;

        for (let i = 0; i < el.children.length; i++)
        {
            const child = el.children[i] as HTMLElement;
            if (child.style.display === "none") { continue; }
            content += this.measureChildOuterSize(child, isH);
        }

        return content - available;
    }

    /** Returns an element's outer size including margins. */
    private measureChildOuterSize(
        child: HTMLElement, isH: boolean
    ): number
    {
        const style = getComputedStyle(child);

        if (isH)
        {
            return child.offsetWidth
                + parseFloat(style.marginLeft)
                + parseFloat(style.marginRight);
        }

        return child.offsetHeight
            + parseFloat(style.marginTop)
            + parseFloat(style.marginBottom);
    }

    /**
     * Builds sorted tool measurements for the overflow algorithm.
     * Tools sorted by: priority (always→low→high→never), then
     * reverse registration order.
     */
    private buildToolMeasurements(
        isH: boolean
    ): Array<{ id: string; size: number; priority: ToolOverflowPriority }>
    {
        const tools: Array<{
            id: string; size: number; priority: ToolOverflowPriority;
        }> = [];

        this.toolConfigs.forEach((config, id) =>
        {
            if (config.hidden) { return; }
            const el = this.toolElements.get(id);
            if (!el) { return; }
            const size = isH ? el.offsetWidth : el.offsetHeight;
            tools.push({
                id, size,
                priority: config.overflowPriority || "low",
            });
        });

        return tools.reverse().sort(
            (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
        );
    }

    /**
     * Hides tools by priority until excess space is recovered.
     * Reserves extra space for a second overflow button if both
     * groups have overflowed tools.
     */
    private hideExcessTools(
        tools: Array<{ id: string; size: number; priority: ToolOverflowPriority }>,
        excess: number
    ): void
    {
        const leftIds = this.buildGroupIdSet("left");
        const btnSize = this.currentToolSize + 8;
        let remaining = excess;
        let hasLeft = false;
        let hasRight = false;
        let reservedSecond = false;

        for (const tool of tools)
        {
            if (remaining <= 0) { break; }
            if (tool.priority === "never") { continue; }
            this.overflowTool(tool.id);
            remaining -= tool.size;
            if (leftIds.has(tool.id)) { hasLeft = true; }
            else { hasRight = true; }
            if (hasLeft && hasRight && !reservedSecond)
            {
                remaining += btnSize;
                reservedSecond = true;
            }
        }
    }

    /** Hides a single tool element and marks it as overflowed. */
    private overflowTool(id: string): void
    {
        this.overflowedIds.add(id);
        const el = this.toolElements.get(id);
        if (el) { el.style.display = "none"; }
    }

    /** Builds a Set of tool IDs belonging to regions of the given alignment. */
    private buildGroupIdSet(align: "left" | "right"): Set<string>
    {
        const ids = new Set<string>();

        for (const r of this.regions)
        {
            if ((r.align || "left") === align)
            {
                for (const item of r.items)
                {
                    if ("id" in item && item.id)
                    {
                        ids.add(item.id);
                    }
                }
            }
        }

        return ids;
    }

    /**
     * Shows overflow buttons for groups that have overflowed tools.
     */
    private showOverflowButtons(): void
    {
        if (this.overflowedIds.size === 0) { return; }

        const leftIds = this.buildGroupIdSet("left");
        let hasLeft = false;
        let hasRight = false;

        this.overflowedIds.forEach((id) =>
        {
            if (leftIds.has(id)) { hasLeft = true; }
            else { hasRight = true; }
        });

        if (hasLeft && this.leftOverflowBtnEl)
        {
            this.leftOverflowBtnEl.style.display = "";
        }
        if (hasRight && this.rightOverflowBtnEl)
        {
            this.rightOverflowBtnEl.style.display = "";
        }
    }

    /**
     * Hides region titles and dividers when all tools in a region are overflowed.
     */
    private updateRegionVisibility(): void
    {
        for (const region of this.regions)
        {
            if (region.hidden) { continue; }

            const allOverflowed = region.items
                .filter((item): item is ToolbarTool => "id" in item && !!item.id)
                .every((item) => this.overflowedIds.has(item.id));

            const regionEl = this.regionElements.get(region.id);

            if (regionEl)
            {
                regionEl.style.display = allOverflowed ? "none" : "";
            }
        }
    }

    /**
     * Rebuilds the overflow dropdown menu for a specific group.
     */
    private rebuildOverflowMenu(
        group: "left" | "right", menuEl: HTMLElement
    ): void
    {
        menuEl.innerHTML = "";

        const { left, right } = this.partitionRegionsByAlign();
        const regions = (group === "left") ? left : right;
        let isFirst = true;

        for (const region of regions)
        {
            isFirst = this.appendOverflowRegionSection(
                region, isFirst, menuEl
            );
        }
    }

    /** Appends one region's overflowed items to a menu element. */
    private appendOverflowRegionSection(
        region: ToolbarRegion, isFirst: boolean, menuEl: HTMLElement
    ): boolean
    {
        const items = region.items.filter(
            (item) => "id" in item && this.overflowedIds.has(item.id)
        );
        if (items.length === 0) { return isFirst; }

        if (!isFirst)
        {
            const d = createElement("div", ["toolbar-overflow-divider"]);
            setAttr(d, { "role": "separator" });
            menuEl.appendChild(d);
        }
        if (region.title)
        {
            menuEl.appendChild(createElement(
                "span", ["toolbar-overflow-region-title"], region.title
            ));
        }
        this.appendOverflowItems(items, menuEl);
        return false;
    }

    /** Appends individual overflowed items to a menu element. */
    private appendOverflowItems(
        items: Array<ToolbarItem
            | ToolInputItem | ToolDropdownItem | ToolLabelItem
            | ToolCheckboxItem | ToolToggleSwitchItem
            | ToolNumberItem | ToolColorItem | ToolSeparator>,
        menuEl: HTMLElement
    ): void
    {
        for (const item of items)
        {
            if ("type" in item && item.type === "separator") { continue; }

            if ("type" in item && (
                item.type === "checkbox" || item.type === "switch"
                || item.type === "number" || item.type === "color"
            ))
            {
                menuEl.appendChild(
                    this.buildInputOverflowItem(item)
                );
                continue;
            }

            const menuItem = this.buildOverflowItem(
                item as ToolbarTool
            );
            menuEl.appendChild(menuItem);
        }
    }

    /**
     * Builds a single overflow menu item for a tool.
     */
    private buildOverflowItem(
        config: MutableTool
    ): HTMLElement
    {
        const btn = createElement("button", ["toolbar-overflow-item"]);

        setAttr(btn, {
            "role": "menuitem",
            "data-tool-id": config.id,
            "type": "button",
        });

        if (config.disabled)
        {
            btn.classList.add("toolbar-tool-disabled");
            btn.setAttribute("aria-disabled", "true");
            setAttr(btn, { "aria-disabled": "true" });
        }

        if (config.icon)
        {
            const icon = createElement("i", ["bi", config.icon]);
            btn.appendChild(icon);
        }

        const label = config.label || config.tooltip || "";
        const span = createElement("span", [], label);
        btn.appendChild(span);

        btn.addEventListener("click", () =>
        {
            this.closeAllPopups();

            if ("type" in config && config.type === "split-button")
            {
                this.handleSplitPrimaryClick(config as SplitButtonItem);
            }
            else if ("type" in config && config.type === "gallery")
            {
                // Open gallery popup from overflow position
                this.toggleGalleryPopup(config.id);
            }
            else
            {
                this.handleToolClick(config as ToolItem);
            }
        });

        return btn;
    }

    /** Builds an overflow menu item for input-type tools. */
    private buildInputOverflowItem(config: MutableTool): HTMLElement
    {
        const btn = createElement("button", ["toolbar-overflow-item"]);

        setAttr(btn, {
            "role": "menuitem",
            "data-tool-id": config.id,
            "type": "button",
        });

        if (config.disabled)
        {
            btn.classList.add("toolbar-tool-disabled");
            btn.setAttribute("aria-disabled", "true");
            setAttr(btn, { "aria-disabled": "true" });
        }

        this.decorateInputOverflowBtn(btn, config);
        return btn;
    }

    /** Adds icon, label, and click handler to an input overflow button. */
    private decorateInputOverflowBtn(
        btn: HTMLElement, config: MutableTool
    ): void
    {
        const iconClass = this.getInputOverflowIcon(config);

        if (iconClass)
        {
            btn.appendChild(createElement("i", ["bi", iconClass]));
        }

        const label = this.getInputOverflowLabel(config);
        btn.appendChild(createElement("span", [], label));

        btn.addEventListener("click", () =>
        {
            this.closeAllPopups();
            this.handleInputOverflowClick(config);
        });
    }

    /** Returns the Bootstrap icon class for an input overflow item. */
    private getInputOverflowIcon(config: MutableTool): string
    {
        if (config.type === "checkbox")
        {
            return config.checked ? "bi-check-square-fill" : "bi-square";
        }
        if (config.type === "switch")
        {
            return config.checked ? "bi-toggle-on" : "bi-toggle-off";
        }
        if (config.type === "number") { return "bi-123"; }
        if (config.type === "color") { return "bi-palette-fill"; }
        return "";
    }

    /** Returns the label text for an input overflow item. */
    private getInputOverflowLabel(config: MutableTool): string
    {
        if (config.type === "checkbox" || config.type === "switch")
        {
            return config.label || config.tooltip || "";
        }
        if (config.type === "number")
        {
            return `${config.value ?? 0}${config.suffix || ""}`;
        }
        if (config.type === "color")
        {
            return String(config.value || "#000000");
        }
        return config.tooltip || config.id;
    }

    /** Handles click on an input-type overflow item. */
    private handleInputOverflowClick(config: MutableTool): void
    {
        if (config.type === "checkbox" || config.type === "switch")
        {
            const newChecked = !config.checked;
            this.setToolState(config.id, { checked: newChecked });

            if (typeof config.onChange === "function")
            {
                (config.onChange as (checked: boolean) => void)(newChecked);
            }

            this.reportTool(config.id, newChecked);
        }
    }

    /**
     * Positions a fixed popup below (horizontal) or beside (vertical) trigger.
     */
    private positionPopup(trigger: HTMLElement, popup: HTMLElement): void
    {
        const rect = trigger.getBoundingClientRect();
        const isH = (this.currentOrientation === "horizontal");

        if (isH)
        {
            popup.style.top = `${rect.bottom + 2}px`;
            popup.style.left = `${rect.left}px`;
        }
        else
        {
            popup.style.top = `${rect.top}px`;
            popup.style.left = `${rect.right + 2}px`;
        }

        this.flipPopupIfOffscreen(popup);
    }

    /** Flips a fixed popup if it exceeds viewport bounds. */
    private flipPopupIfOffscreen(popup: HTMLElement): void
    {
        const pr = popup.getBoundingClientRect();

        if (pr.bottom > window.innerHeight)
        {
            const top = parseFloat(popup.style.top) || 0;
            popup.style.top = `${top - (pr.bottom - window.innerHeight)}px`;
        }

        if (pr.right > window.innerWidth)
        {
            const left = parseFloat(popup.style.left) || 0;
            popup.style.left = `${left - (pr.right - window.innerWidth)}px`;
        }
    }

    /**
     * Sets the --toolbar-<position>-size CSS custom property on <html>.
     */
    private updateCssCustomProperties(): void
    {
        if (this.currentMode !== "docked" || !this.visible)
        {
            this.clearCssCustomProperties();
            return;
        }

        const root = document.documentElement;
        const size = this.getMeasuredCrossAxisSize();
        const prop = `--toolbar-${this.currentDockPosition}-size`;

        root.style.setProperty(prop, `${size}px`);
    }

    /**
     * Clears the toolbar CSS custom property from <html>.
     */
    private clearCssCustomProperties(): void
    {
        const root = document.documentElement;
        const positions: ToolbarDockPosition[] = [
            "top", "bottom", "left", "right"
        ];

        for (const pos of positions)
        {
            root.style.removeProperty(`--toolbar-${pos}-size`);
        }
    }

    /**
     * Returns the measured cross-axis size of the toolbar.
     */
    private getMeasuredCrossAxisSize(): number
    {
        if (!this.rootEl)
        {
            return 0;
        }

        if (this.currentOrientation === "horizontal")
        {
            return this.rootEl.offsetHeight;
        }

        return this.rootEl.offsetWidth;
    }

    /**
     * Returns the measured size along the orientation axis.
     */
    private getMeasuredSize(): number
    {
        if (!this.rootEl)
        {
            return 0;
        }

        if (this.currentOrientation === "horizontal")
        {
            return this.rootEl.offsetWidth;
        }

        return this.rootEl.offsetHeight;
    }

    /**
     * Returns the viewport size along the orientation axis.
     */
    private getViewportSize(): number
    {
        if (this.currentOrientation === "horizontal")
        {
            return window.innerWidth;
        }

        return window.innerHeight;
    }

    /**
     * Initialises Bootstrap tooltips on tool buttons within a container.
     */
    private initTooltips(container: HTMLElement): void
    {
        // FALLBACK-5. This used to return quietly whenever Bootstrap was
        // absent, so a page without the bundle simply had no tooltips and
        // nothing said so.
        //
        // The demand is made only when there is something to initialise.
        // A toolbar whose tools declare no tooltip does not need Bootstrap
        // for this, and requiring it there would be a different bug.
        const triggers = container.querySelectorAll<HTMLElement>(
            '[data-bs-toggle="tooltip"]'
        );

        if (triggers.length === 0) { return; }

        if (typeof bootstrap === "undefined" || !bootstrap.Tooltip)
        {
            logError("Cannot initialise tooltips, because Bootstrap JS is "
                + "not loaded.");

            throw new Error(
                `Toolbar has ${triggers.length} tooltip trigger(s) but the `
                + "Bootstrap JavaScript bundle is not loaded. Load "
                + "dist/js/bootstrap.bundle.min.js before toolbar.js.");
        }

        try
        {

            // Held in a local because the guard above does not narrow
            // inside the callback below.
            const Tooltip = bootstrap.Tooltip;

            triggers.forEach((el) =>
            {
                const instance = new Tooltip(el);
                this.tooltipInstances.push(instance);
            });
        }
        catch (e)
        {
            // The guard above has already established that Bootstrap is
            // loaded, so anything caught here is a real Tooltip failure.
            // The old comment claimed otherwise and swallowed it.
            const err = new Error(
                "Toolbar failed to initialise its Bootstrap tooltips.");
            (err as Error & { cause?: unknown }).cause = e;
            throw err;
        }
    }

    /**
     * Disposes all Bootstrap tooltip instances.
     */
    private disposeTooltips(): void
    {
        // Every tooltip is disposed even when one throws, because a
        // half-disposed toolbar leaks instances. Failures are reported
        // after the last one rather than ignored.
        const failures: unknown[] = [];
        for (const instance of this.tooltipInstances)
        {
            try { instance.dispose(); }
            catch (e) { failures.push(e); }
        }

        this.tooltipInstances = [];

        if (failures.length > 0)
        {
            const err = new Error(
                `${failures.length} Toolbar tooltip(s) failed to dispose. `
                + "The first failure is attached as cause.");
            (err as Error & { cause?: unknown }).cause = failures[0];
            throw err;
        }
    }

    /**
     * Disposes tooltip on a specific element.
     */
    private disposeTooltipOnElement(el: HTMLElement): void
    {
        try
        {
            if (typeof bootstrap !== "undefined" && bootstrap.Tooltip)
            {
                const instance = bootstrap.Tooltip.getInstance(el);

                if (instance)
                {
                    instance.dispose();
                }
            }
        }
        catch (e)
        {
            // Ignore
        }
    }

    /**
     * Internal dock implementation (no callbacks or persist).
     */
    private dockInternal(): void
    {
        this.currentMode = "docked";
        this.applyModeClasses();
        this.applyPositionStyles();

        if (this.visible)
        {
            this.recalculateOverflow();
            this.updateCssCustomProperties();
        }
    }

    /**
     * Internal float implementation (no callbacks or persist).
     */
    private floatInternal(): void
    {
        this.currentMode = "floating";
        this.applyModeClasses();
        this.applyPositionStyles();

        if (this.visible)
        {
            this.clearCssCustomProperties();
            this.recalculateOverflow();
        }
    }

    /**
     * Auto-corrects orientation to match dock position.
     */
    private autoCorrectOrientation(): void
    {
        if (this.currentMode !== "docked")
        {
            return;
        }

        const pos = this.currentDockPosition;

        if ((pos === "top" || pos === "bottom") &&
            this.currentOrientation !== "horizontal")
        {
            this.currentOrientation = "horizontal";
        }

        if ((pos === "left" || pos === "right") &&
            this.currentOrientation !== "vertical")
        {
            this.currentOrientation = "vertical";
        }
    }

    /**
     * Auto-corrects dock position to match orientation.
     */
    private autoCorrectDockPosition(): void
    {
        if (this.currentOrientation === "horizontal" &&
            (this.currentDockPosition === "left" || this.currentDockPosition === "right"))
        {
            this.currentDockPosition = "top";
        }

        if (this.currentOrientation === "vertical" &&
            (this.currentDockPosition === "top" || this.currentDockPosition === "bottom"))
        {
            this.currentDockPosition = "left";
        }
    }

    /**
     * Indexes all regions and their tools into lookup maps.
     */
    private indexRegionsAndTools(): void
    {
        for (const region of this.regions)
        {
            this.regionConfigs.set(region.id, region);
            this.indexToolsInRegion(region);
        }
    }

    /**
     * Indexes tools within a single region into the tool config map.
     */
    private indexToolsInRegion(region: ToolbarRegion): void
    {
        for (const item of region.items)
        {
            if ("id" in item && item.id)
            {
                this.toolConfigs.set(item.id, item);

                // Restore callbacks from original options
                this.restoreCallbacksFromOptions(item);
            }
        }
    }

    /**
     * Restores callback functions from the original options (lost in JSON copy).
     */
    private restoreCallbacksFromOptions(
        config: ToolbarTool
    ): void
    {
        if (!this.opts.regions)
        {
            return;
        }

        for (const region of this.opts.regions)
        {
            for (const item of region.items)
            {
                if ("id" in item && item.id === config.id)
                {
                    this.restoreCallbacks(config, item);
                    return;
                }
            }
        }
    }

    /**
     * Copies callback references from source to target config.
     */
    private restoreCallbacks(
        target: MutableTool, source: MutableTool
    ): void
    {
        if (source.onClick)
        {
            target.onClick = source.onClick;
        }

        if (source.onSelect)
        {
            target.onSelect = source.onSelect;
        }

        // Restore split menu item callbacks
        if (source.menuItems && target.menuItems)
        {
            for (let i = 0; i < source.menuItems.length; i++)
            {
                if (source.menuItems[i].onClick && target.menuItems[i])
                {
                    target.menuItems[i].onClick = source.menuItems[i].onClick;
                }
            }
        }

        // Input/dropdown callbacks
        if (source.onInput)  { target.onInput  = source.onInput;  }
        if (source.onSubmit) { target.onSubmit = source.onSubmit; }
        if (source.onChange)  { target.onChange  = source.onChange;  }
    }

    /**
     * Checks whether any tool has a keyTip assigned.
     */
    private hasKeyTips(): boolean
    {
        for (const [, config] of this.toolConfigs as Map<string, MutableTool>)
        {
            if (config.keyTip)
            {
                return true;
            }
        }

        return false;
    }

    /**
     * Attempts to match a pressed key against visible KeyTip badges.
     */
    private matchKeyTip(key: string): void
    {
        const upperKey = key.toUpperCase();
        const seen = new Set<string>();

        for (const [id, config] of this.toolConfigs as Map<string, MutableTool>)
        {
            const tip = (config.keyTip || "").toUpperCase();

            if (!tip || tip !== upperKey)
            {
                continue;
            }

            if (seen.has(tip))
            {
                logWarn("Duplicate KeyTip:", tip);
                continue;
            }

            seen.add(tip);

            if (config.hidden || config.disabled)
            {
                continue;
            }

            if (this.overflowedIds.has(id))
            {
                continue;
            }

            // Activate the tool
            if ("type" in config && config.type === "split-button")
            {
                this.toggleSplitMenu(id);
            }
            else if ("type" in config && config.type === "gallery")
            {
                this.toggleGalleryPopup(id);
            }
            else
            {
                this.handleToolClick(config as ToolItem);
            }

            return;
        }
    }

    /**
     * Auto-saves layout state if persistLayout is enabled.
     */
    private autoSave(): void
    {
        if (this.opts.persistLayout)
        {
            this.saveLayout();
        }
    }

    // ========================================================================
    // DOCK ZONE MANAGEMENT
    // ========================================================================

    /**
     * Creates and shows dock zone indicator overlays.
     */
    private showDockZones(): void
    {
        const positions: Array<{
            pos: ToolbarDockPosition;
            cls: string;
        }> = [
            { pos: "top", cls: "toolbar-dock-zone-top" },
            { pos: "bottom", cls: "toolbar-dock-zone-bottom" },
            { pos: "left", cls: "toolbar-dock-zone-left" },
            { pos: "right", cls: "toolbar-dock-zone-right" },
        ];

        for (const { cls } of positions)
        {
            const zone = createElement("div", ["toolbar-dock-zone", cls]);
            setAttr(zone, { "aria-hidden": "true" });
            document.body.appendChild(zone);
            this.dockZones.push(zone);
        }
    }

    /**
     * Updates dock zone active states based on pointer position.
     */
    private updateDockZones(clientX: number, clientY: number): void
    {
        const threshold =
            this.opts.dragToDockThreshold || DEFAULT_DOCK_THRESHOLD;

        for (const zone of this.dockZones)
        {
            zone.classList.remove("toolbar-dock-zone-active");
        }

        const nearest = this.nearestDockEdge(clientX, clientY);

        if (nearest.distance > threshold) { return; }

        if (nearest.index < this.dockZones.length)
        {
            this.dockZones[nearest.index]
                .classList.add("toolbar-dock-zone-active");
        }
    }

    /**
     * The viewport edge the pointer is closest to.
     *
     * The index matches the order `showDockZones` builds the zones in:
     * top, bottom, left, right.
     *
     * @param clientX - Pointer X in viewport coordinates.
     * @param clientY - Pointer Y in viewport coordinates.
     * @returns The zone index and how far the pointer is from it.
     */
    private nearestDockEdge(
        clientX: number, clientY: number
    ): { index: number; distance: number }
    {
        const distances = [
            clientY,                            // top
            window.innerHeight - clientY,       // bottom
            clientX,                            // left
            window.innerWidth - clientX,        // right
        ];
        const distance = Math.min(...distances);

        return { index: distances.indexOf(distance), distance };
    }
    /**
     * Returns the dock target position based on pointer proximity to edges.
     */
    private getDockTarget(
        clientX: number, clientY: number
    ): ToolbarDockPosition | null
    {
        const threshold = this.opts.dragToDockThreshold || DEFAULT_DOCK_THRESHOLD;
        const distTop = clientY;
        const distBottom = window.innerHeight - clientY;
        const distLeft = clientX;
        const distRight = window.innerWidth - clientX;
        const minDist = Math.min(distTop, distBottom, distLeft, distRight);

        if (minDist > threshold)
        {
            return null;
        }

        if (minDist === distTop)
        {
            return "top";
        }

        if (minDist === distBottom)
        {
            return "bottom";
        }

        if (minDist === distLeft)
        {
            return "left";
        }

        return "right";
    }

    /**
     * Removes all dock zone indicator elements from the DOM.
     */
    private removeDockZones(): void
    {
        for (const zone of this.dockZones)
        {
            zone.remove();
        }

        this.dockZones = [];
    }
}

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

/**
 * Creates, shows, and returns a Toolbar instance.
 *
 * @param options - Toolbar configuration
 * @param container - Element or element id to mount into. Omit to
 *   mount into document.body.
 * @returns The created Toolbar instance
 */
export function createToolbar(
    options: ToolbarOptions, container?: string | HTMLElement): ToolbarHandle
{
    // ERR-2. AGENTS.md: a missing option throws, it does not
    // get a silent default. Absent means undefined, so an empty
    // array and a zero are present and pass.
    if (options.label === undefined)
    {
        throw new Error(
            `${LOG_PREFIX} options.label is required. `
            + "Pass it when creating the Toolbar.");
    }

    if (options.regions === undefined)
    {
        throw new Error(
            `${LOG_PREFIX} options.regions is required. `
            + "Pass it when creating the Toolbar.");
    }

    const toolbar = new Toolbar(options);

    // PAT-1. `container` is why GraphToolbar used to reach for
    // `window.Toolbar` and call `new` on it: the factory showed the
    // toolbar into document.body, `show()` returns early once visible,
    // and so there was no way through the factory to say WHERE. Every
    // other factory in this repository takes the container, and the
    // parameter is optional, so no existing caller changes.
    if (container === undefined)
    {
        toolbar.show();
        return toolbar;
    }

    const target = typeof container === "string"
        ? document.getElementById(container)
        : container;

    if (!target)
    {
        throw new Error(
            `${LOG_PREFIX} Container "${String(container)}" was not `
            + "found. Insert the element before creating the Toolbar.");
    }

    toolbar.show(target);
    return toolbar;
}

/**
 * Creates a docked toolbar. Defaults mode to "docked".
 *
 * @param options - Toolbar configuration (mode defaults to "docked")
 * @param container - Element or element id to mount into. Omit to
 *   mount into document.body.
 * @returns The created Toolbar instance
 */
export function createDockedToolbar(
    options: ToolbarOptions, container?: string | HTMLElement): ToolbarHandle
{
    // ERR-2. AGENTS.md: a missing option throws, it does not
    // get a silent default. Absent means undefined, so an empty
    // array and a zero are present and pass.
    if (options.label === undefined)
    {
        throw new Error(
            `${LOG_PREFIX} options.label is required. `
            + "Pass it when creating the Toolbar.");
    }

    if (options.regions === undefined)
    {
        throw new Error(
            `${LOG_PREFIX} options.regions is required. `
            + "Pass it when creating the Toolbar.");
    }

    return createToolbar({ mode: "docked", ...options }, container);
}

/**
 * Creates a floating toolbar. Defaults mode to "floating".
 *
 * @param options - Toolbar configuration (mode defaults to "floating")
 * @param container - Element or element id to mount into. Omit to
 *   mount into document.body.
 * @returns The created Toolbar instance
 */
export function createFloatingToolbar(
    options: ToolbarOptions, container?: string | HTMLElement): ToolbarHandle
{
    // ERR-2. AGENTS.md: a missing option throws, it does not
    // get a silent default. Absent means undefined, so an empty
    // array and a zero are present and pass.
    if (options.label === undefined)
    {
        throw new Error(
            `${LOG_PREFIX} options.label is required. `
            + "Pass it when creating the Toolbar.");
    }

    if (options.regions === undefined)
    {
        throw new Error(
            `${LOG_PREFIX} options.regions is required. `
            + "Pass it when creating the Toolbar.");
    }

    return createToolbar({ mode: "floating", ...options }, container);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

if (typeof window !== "undefined")
{
    window["createToolbar"] = createToolbar;
    window["createDockedToolbar"] = createDockedToolbar;
    window["createFloatingToolbar"] = createFloatingToolbar;
}
