/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Repository: theme/components
 * File GUID: 8c1e3a2f-2c6e-4d1b-9c08-0d9b3a2f5a11
 * Created: 2026-05-13
 *
 * ⚓ COMPONENT: DynamicFormSwitcher
 * 📜 PURPOSE: A reusable container that holds N pre-defined form "variants"
 *    and shows exactly one at a time, retaining per-variant values across
 *    switches. Designed to be embedded as a `custom` field inside FormDialog,
 *    or used standalone with a built-in selector. Beyond built-in field types
 *    (text/url/select/…), any value-bearing CDN component conforming to the
 *    Form-field-capable Components Convention (AGENTS.md, ADR-134) is usable
 *    via `type: "<kebab-name>"` — DynamicFormSwitcher auto-discovers
 *    `window.create<PascalCase>` and adapts the returned handle. Non-conforming
 *    components are wired via `registerDynamicFormFieldProvider()`. One-off
 *    composite UIs use `type: "custom"` + `mount(host) => Adapter`.
 * 🔗 RELATES: [[FormDialog]], [[CodeEditor]], [[RichTextInput]], [[ColorPicker]],
 *    [[FieldCapableComponentsConvention]], [[ADR-132]], [[ADR-133]], [[ADR-134]]
 * ⚡ FLOW: [Consumer] -> [createDynamicFormSwitcher(host, opts)] -> [render() ->
 *    buildFieldGroup -> buildInput -> (built-in renderer | buildComponentField ->
 *    resolveFieldAdapter -> {mount | registry | tryAutoDiscover}) -> adapterMap] ->
 *    [getValues/getAllValues/setValues/validate/destroy through adapter protocol]
 *
 * SEE: specs/dynamicformswitcher.req.md, specs/dynamicformswitcher.md
 */

// ============================================================================
// 1. PUBLIC TYPES
// ============================================================================

/**
 * Built-in field types. Any other string is treated as a "component type"
 * and resolved at render time via the field-provider registry, or by
 * auto-discovery on `window.create<PascalCase>` — see the
 * "Form-field-capable Components Convention" in AGENTS.md.
 */
export type DynamicFormBuiltinFieldType =
    | "text" | "email" | "password" | "url" | "number" | "textarea"
    | "select" | "multiselect" | "radio" | "checkbox" | "toggle"
    | "date" | "datetime" | "time" | "file" | "color"
    | "code" | "richtext" | "custom";

export type DynamicFormFieldType = DynamicFormBuiltinFieldType | string;

/**
 * Contract returned by a `mount`-style custom field or a field-provider
 * factory. The component takes ownership of the host element and exposes
 * the four-method protocol that DynamicFormSwitcher drives.
 */
export interface DynamicFormFieldAdapter
{
    /** Current value of the field. Caller decides the shape. */
    getValue(): unknown;
    /** Apply a value programmatically. May be a no-op for read-only fields. */
    setValue?(value: unknown): void;
    /** Return null if valid, or a human-readable error string. */
    validate?(): string | null;
    /** Tear down event listeners and remove DOM. Called on switch / destroy. */
    destroy?(): void;
}

/**
 * Caller-supplied adapter factory for a `custom` field with `mount`.
 */
export type DynamicFormFieldMount =
    (host: HTMLElement, fieldName: string) => DynamicFormFieldAdapter;

/**
 * Registry factory signature. Given the host element and the field def,
 * the provider builds the component and returns an adapter.
 */
export type DynamicFormFieldProvider =
    (host: HTMLElement, field: DynamicFormField) => DynamicFormFieldAdapter;

export interface DynamicFormFieldOption
{
    value: string;
    label: string;
}

export interface DynamicFormField
{
    name: string;
    label: string;
    type: DynamicFormFieldType;
    placeholder?: string;
    required?: boolean;
    value?: unknown;
    options?: DynamicFormFieldOption[];
    helpText?: string;
    rows?: number;
    min?: number;
    max?: number;
    step?: number;
    disabled?: boolean;
    autocomplete?: string;
    width?: "full" | "half" | "third";
    customElement?: HTMLElement;
    /**
     * Adapter factory for `type: "custom"` (or any registry-driven type).
     * Preferred over `customElement` because the returned adapter carries
     * `getValue` / `setValue` / `validate` / `destroy` — so the field
     * participates fully in `getValues()`, state retention across variant
     * switches, and lifecycle teardown.
     */
    mount?: DynamicFormFieldMount;
    /**
     * Options forwarded verbatim to an auto-discovered factory or to the
     * registered field provider (e.g. `{ showSeconds: true }` for
     * CronPicker). DynamicFormSwitcher merges `value` (from state) and
     * `onChange` (its own input hook) onto this object before calling
     * the factory — callers should not provide those themselves.
     */
    componentOptions?: Record<string, unknown>;
    validate?: (value: unknown) => string | null;
}

export interface DynamicFormVariant
{
    label: string;
    description?: string;
    icon?: string;
    fields: DynamicFormField[];
}

export interface DynamicFormSwitcherOptions
{
    /**
     * The forms, keyed by variant id. Each has a label and a list of fields;
     * a field has a name (its key in the values), a label and a type, and
     * optionally a placeholder, help text, options (for select and radio),
     * an initial value and whether it is required.
     */
    variants: Record<string, DynamicFormVariant>;
    /** The variant shown first. Required. */
    initialVariant: string;

    /** Shows a control for choosing the variant. Default: false. */
    showSelector?: boolean;
    /** Label above the variant control. */
    selectorLabel?: string;
    /** How the variant control looks: "dropdown", "segmented" or "tabs". Default: "dropdown". */
    selectorStyle?: "dropdown" | "segmented" | "tabs";
    /** Help text under the variant control. */
    selectorHelpText?: string;

    /** Initial values: field name to value for the shown variant, or variant id to such a map for several. */
    value?: Record<string, unknown> | Record<string, Record<string, unknown>>;
    /** Keeps each variant's values when the user switches away and back. Default: true. */
    retainStateAcrossSwitches?: boolean;

    onChange?: (variantId: string, values: Record<string, unknown>) => void;
    onVariantChange?: (newVariantId: string, previousVariantId: string) => void;
    onValidate?: (variantId: string, values: Record<string, unknown>) => string | null;

    /** Maximum width: "sm", "md", "lg", "xl", or "auto" for the container's width. Default: "auto". */
    size?: "sm" | "md" | "lg" | "xl" | "auto";
    /** Extra CSS classes on the root element. */
    className?: string;
}

export interface DynamicFormSwitcherHandle
{
    /** The root element (additive, readiness step 2 B5). Throws after destroy(). */
    getElement(): HTMLElement;

    getVariant(): string;
    setVariant(id: string): void;

    getValues(): Record<string, unknown>;
    getAllValues(): Record<string, Record<string, unknown>>;
    setValues(variantId: string, values: Record<string, unknown>): void;
    clearValues(variantId?: string): void;

    validate(): boolean;
    reset(): void;
    resetAll(): void;

    refresh(): void;
    destroy(): void;

    /** The surface contract (additive): DynamicFormSwitcher has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /**
     * Subscribes to "change": { variantId, values } after a field edit and after a
     * variant switch. Returns the unsubscribe.
     */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** { variant, values }: the active variant id and every variant's values. */
    getState(): Record<string, unknown>;
    /** Applies state.values then state.variant when present. */
    setState(state: Record<string, unknown>): void;
}

// ============================================================================
// 2. CONSTANTS
// ============================================================================

const LOG_PREFIX = "[DynamicFormSwitcher]";
const CLS = "dynamicformswitcher";

const SIZE_MAX_WIDTH: Record<string, string> = {
    sm: "400px",
    md: "550px",
    lg: "750px",
    xl: "960px",
};

const DEFAULT_TEXTAREA_ROWS = 3;
const DEFAULT_SELECTOR_LABEL = "Type";

let instanceCounter = 0;

const BUILTIN_FIELD_TYPES: ReadonlySet<string> = new Set([
    "text", "email", "password", "url", "number", "textarea",
    "select", "multiselect", "radio", "checkbox", "toggle",
    "date", "datetime", "time", "file", "color",
    "code", "richtext", "custom",
]);

/**
 * Sentinel for "this field could not be read", distinct from every legitimate
 * value a field can hold — including `undefined`, `null` and `""`, each of
 * which a form may validly contain. A unique symbol is the only thing that
 * cannot collide with real data, which is the whole point: the caller must be
 * able to tell "there is nothing" from "I could not find out" (ADR-148).
 */
const UNREADABLE: unique symbol = Symbol("dfs.unreadable");

/**
 * Module-level field-provider registry. Overrides auto-discovery for a
 * given type name. Apps register here once at boot (e.g. for components
 * that don't fit the convention) and from then on `type: "<name>"` resolves
 * to the registered factory.
 */
const PROVIDER_REGISTRY: Map<string, DynamicFormFieldProvider> = new Map();

export function registerDynamicFormFieldProvider(
    typeName: string, factory: DynamicFormFieldProvider): void
{
    PROVIDER_REGISTRY.set(typeName, factory);
}

export function unregisterDynamicFormFieldProvider(typeName: string): void
{
    PROVIDER_REGISTRY.delete(typeName);
}

/** Lowercase hyphen/underscore-separated → PascalCase. */
function toPascalCase(input: string): string
{
    return input
        .split(/[-_\s]+/)
        .filter((s) => s.length > 0)
        .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
        .join("");
}

/**
 * Auto-discovery factory-name resolver. Tries, in order:
 *   1. `create${PascalCase(typeName)}` — handles kebab/snake-case input.
 *   2. `create${typeName[0].toUpperCase() + typeName.slice(1)}` — handles
 *      camelCase input.
 *   3. Scans the window object for a `create*` global whose tail
 *      lowercases to the type name — handles single-token lowercase types
 *      like `"colorpicker"` matching `createColorPicker`.
 * Returns the first match's name, or null if nothing resolves. The expected
 * factory name surfaces in literate errors so consumers see exactly which
 * convention they need to follow.
 */
function resolveFactoryName(
    win: Record<string, unknown>, typeName: string): string | null
{
    const candidates: string[] = [
        `create${toPascalCase(typeName)}`,
        `create${typeName.charAt(0).toUpperCase()}${typeName.slice(1)}`,
    ];
    for (const name of candidates)
    {
        if (typeof win[name] === "function") { return name; }
    }
    // Fallback: scan window for createXxx where xxx.toLowerCase() === typeName.
    // Only triggered when the type is one indivisible token (no separators)
    // — keeps the scan focused. Window keys are enumerable in jsdom + most
    // real browsers; the scan is O(N) over globals, which is acceptable at
    // first-render only.
    if (/[-_\s]/.test(typeName)) { return null; }
    const lc = typeName.toLowerCase();
    for (const key of Object.keys(win))
    {
        if (!key.startsWith("create")) { continue; }
        if (typeof win[key] !== "function") { continue; }
        if (key.slice("create".length).toLowerCase() === lc) { return key; }
    }
    return null;
}

// ============================================================================
// 3. LOGGING
// ============================================================================

/**
 * The four levels this component uses.
 *
 * Named `ComponentLogger` rather than `LogUtility`, which is what it was
 * called until WIN-2. The LogUtility component exports a real `LogUtility`
 * and components/globals.d.ts declares the factory that returns it, so a
 * local interface of the same name shadowed a type that now exists. The
 * shape is deliberately narrower than the real one: this component needs
 * four methods and should not be typed against members it never calls.
 */
interface ComponentLogger
{
    info(...a: unknown[]): void;
    warn(...a: unknown[]): void;
    error(...a: unknown[]): void;
    debug(...a: unknown[]): void;
    trace(...a: unknown[]): void;
}

function getLogger(): ComponentLogger | null
{
    if (typeof window.createLogUtility !== "function")
    {
        return null;
    }
    try
    {
        return window.createLogUtility().getLogger("DynamicFormSwitcher");
    }
    catch (_e)
    {
        return null;
    }
}

const _logger = getLogger();

function logInfo(...a: unknown[]): void
{
    if (_logger) { _logger.info(...a); return; }
    console.log(new Date().toISOString(), "[INFO]", LOG_PREFIX, ...a);
}

function logWarn(...a: unknown[]): void
{
    if (_logger) { _logger.warn(...a); return; }
    console.warn(new Date().toISOString(), "[WARN]", LOG_PREFIX, ...a);
}

function logError(...a: unknown[]): void
{
    if (_logger) { _logger.error(...a); return; }
    console.error(new Date().toISOString(), "[ERROR]", LOG_PREFIX, ...a);
}

/** True when the page asks for trace output. Read on every call. LOG-6. */
function _trc(): boolean { return !!window.__ebt_trace_logging; }

/** Emits a trace log. High-frequency handlers only. */
function logTrace(...a: unknown[]): void
{
    if (_logger) { _logger.trace(...a); return; }
    _trc() && console.debug(new Date().toISOString(), "[TRACE]", LOG_PREFIX, ...a);
}

// LOG-4a DECLARES THE SHIM PREAMBLE IN EVERY COMPONENT, whether it calls
// every level or not, so a developer adding a log line never has to wire
// one up. `noUnusedLocals` is on (UNUSED-1), and this reference is what
// says that uniformity is deliberate rather than an oversight. Deleting a
// shim to silence the compiler is the wrong repair: `dynamicVerboseShims`
// holds the logDebug and logTrace population as a floor, and the preamble
// is the contract FRONTEND_LOGGING.md section 1.1 states.
void [logInfo, logWarn, logError, logTrace];

// ============================================================================
// 4. DOM HELPERS
// ============================================================================

function createElement(
    tag: string, classes: string[], text?: string): HTMLElement
{
    const el = document.createElement(tag);
    for (const c of classes)
    {
        if (c) { el.classList.add(c); }
    }
    if (text !== undefined)
    {
        el.textContent = text;
    }
    return el;
}

function setAttr(el: Element, key: string, value: string): void
{
    el.setAttribute(key, value);
}

function clearChildren(el: HTMLElement): void
{
    while (el.firstChild) { el.removeChild(el.firstChild); }
}

function resolveContainer(target: string | HTMLElement): HTMLElement
{
    if (typeof target === "string")
    {
        const el = document.getElementById(target);
        if (!el)
        {
            throw new Error(
                `${LOG_PREFIX} Container "${target}" was not found. Insert `
                + "the element before creating the switcher.");
        }
        return el;
    }
    return target;
}

// ============================================================================
// 5. VALUE TYPE — internal alias
// ============================================================================

type Values = Record<string, unknown>;

// ============================================================================
// 6. IMPLEMENTATION
// ============================================================================

class DynamicFormSwitcherImpl implements DynamicFormSwitcherHandle
{
    private readonly id: string;
    private readonly container: HTMLElement;
    private readonly opts: DynamicFormSwitcherOptions;
    private readonly retain: boolean;

    private rootEl: HTMLElement | null = null;
    private selectorEl: HTMLElement | null = null;
    private bodyEl: HTMLElement | null = null;
    private descriptionEl: HTMLElement | null = null;
    private fieldsEl: HTMLElement | null = null;

    private currentVariant: string;
    private destroyed: boolean = false;
    private readonly changeHandlers = new Set<(payload: unknown) => void>();

    /** Per-variant value store. */
    private readonly store: Map<string, Values> = new Map();
    /** Field-name → input element, scoped to currently active variant. */
    private fieldMap: Map<string, HTMLElement> = new Map();
    /**
     * Field-name → adapter, scoped to currently active variant. Adapters
     * are returned by `mount` callbacks, registry providers, or the
     * auto-discovery path. Their `destroy()` is called on variant switch
     * and on DynamicFormSwitcher.destroy() so the embedded components
     * release listeners cleanly.
     */
    private adapterMap: Map<string, DynamicFormFieldAdapter> = new Map();

    constructor(target: string | HTMLElement, options: DynamicFormSwitcherOptions)
    {
        this.id = `${CLS}-${++instanceCounter}`;
        this.container = resolveContainer(target);
        this.opts = options;
        this.retain = options.retainStateAcrossSwitches !== false;

        this.validateOptionsAtConstruction();
        this.currentVariant = options.initialVariant;
        this.seedFromValueOption();
        this.build();
        this.render();
        logInfo("created", this.id, "variants=", Object.keys(options.variants).length);
    }

    // ------------------------------------------------------------------
    // Construction-time validation + value seeding
    // ------------------------------------------------------------------

    private validateOptionsAtConstruction(): void
    {
        const vs = this.opts.variants;
        if (!vs || typeof vs !== "object")
        {
            throw new Error(`${LOG_PREFIX} 'variants' is required`);
        }
        if (!Object.prototype.hasOwnProperty.call(vs, this.opts.initialVariant))
        {
            throw new Error(
                `${LOG_PREFIX} initialVariant '${this.opts.initialVariant}' `
                + `is not a key of variants. Pass one of `
                + `${Object.keys(vs).join(", ") || "(variants is empty)"}.`);
        }
    }

    private seedFromValueOption(): void
    {
        const seed = this.opts.value;
        if (!seed || typeof seed !== "object") { return; }

        if (this.looksNested(seed as Record<string, unknown>))
        {
            this.seedNested(seed as Record<string, Record<string, unknown>>);
            return;
        }
        this.seedFlat(seed as Values);
    }

    private looksNested(seed: Record<string, unknown>): boolean
    {
        for (const key of Object.keys(seed))
        {
            if (Object.prototype.hasOwnProperty.call(this.opts.variants, key))
            {
                const v = seed[key];
                if (v && typeof v === "object" && !Array.isArray(v))
                {
                    return true;
                }
            }
        }
        return false;
    }

    private seedNested(seed: Record<string, Record<string, unknown>>): void
    {
        for (const [variantId, values] of Object.entries(seed))
        {
            if (!Object.prototype.hasOwnProperty.call(this.opts.variants, variantId))
            {
                logWarn("seed ignored — unknown variant:", variantId);
                continue;
            }
            this.store.set(variantId, { ...values });
        }
    }

    private seedFlat(seed: Values): void
    {
        this.store.set(this.currentVariant, { ...seed });
    }

    // ------------------------------------------------------------------
    // Build DOM scaffold (selector + body shell, not the variant fields)
    // ------------------------------------------------------------------

    private build(): void
    {
        const root = createElement("div", [CLS]);
        if (this.opts.className) { root.classList.add(this.opts.className); }
        const size = this.opts.size ?? "auto";
        root.classList.add(`${CLS}-size-${size}`);
        if (size !== "auto" && SIZE_MAX_WIDTH[size])
        {
            root.style.maxWidth = SIZE_MAX_WIDTH[size];
        }
        setAttr(root, "role", "region");
        setAttr(root, "aria-live", "polite");
        this.updateRegionLabel(root);

        if (this.opts.showSelector === true)
        {
            this.selectorEl = this.buildSelector();
            root.appendChild(this.selectorEl);
            root.appendChild(createElement("hr", [`${CLS}-separator`]));
        }

        this.bodyEl = createElement("div", [`${CLS}-body`]);
        root.appendChild(this.bodyEl);
        this.container.appendChild(root);
        this.rootEl = root;
    }

    private updateRegionLabel(root: HTMLElement): void
    {
        const v = this.opts.variants[this.currentVariant];
        if (v)
        {
            setAttr(root, "aria-label", `${v.label} configuration`);
        }
    }

    // ------------------------------------------------------------------
    // Selector rendering — three styles
    // ------------------------------------------------------------------

    private buildSelector(): HTMLElement
    {
        const wrap = createElement("div", [`${CLS}-selector`]);
        const label = createElement("label", [`${CLS}-selector-label`]);
        label.textContent = this.opts.selectorLabel ?? DEFAULT_SELECTOR_LABEL;
        wrap.appendChild(label);

        const style = this.opts.selectorStyle ?? "dropdown";
        if (style === "dropdown")
        {
            wrap.appendChild(this.buildDropdownSelector());
        }
        else
        {
            wrap.appendChild(this.buildTabbedSelector(style));
        }

        if (this.opts.selectorHelpText)
        {
            const help = createElement("span",
                [`${CLS}-selector-help`], this.opts.selectorHelpText);
            wrap.appendChild(help);
        }
        return wrap;
    }

    private buildDropdownSelector(): HTMLElement
    {
        const sel = document.createElement("select");
        sel.classList.add(`${CLS}-selector-dropdown`);
        for (const [id, v] of Object.entries(this.opts.variants))
        {
            const opt = document.createElement("option");
            opt.value = id;
            opt.textContent = v.label;
            if (id === this.currentVariant) { opt.selected = true; }
            sel.appendChild(opt);
        }
        sel.addEventListener("change", () =>
        {
            this.setVariant(sel.value);
        });
        return sel;
    }

    private buildTabbedSelector(style: "segmented" | "tabs"): HTMLElement
    {
        const tablist = createElement("div", [`${CLS}-selector-${style}`]);
        setAttr(tablist, "role", "tablist");
        const ids = Object.keys(this.opts.variants);
        for (const id of ids)
        {
            tablist.appendChild(this.buildTab(id, style));
        }
        tablist.addEventListener("keydown", (e: Event) =>
        {
            this.handleSelectorKeydown(e as KeyboardEvent, ids);
        });
        return tablist;
    }

    private buildTab(id: string, style: "segmented" | "tabs"): HTMLElement
    {
        const v = this.opts.variants[id];
        const segCls = style === "segmented" ? "segment" : "tab";
        const tab = createElement("button", [`${CLS}-${segCls}`]);
        (tab as HTMLButtonElement).type = "button";
        setAttr(tab, "role", "tab");
        setAttr(tab, "aria-selected", id === this.currentVariant ? "true" : "false");
        setAttr(tab, "tabindex", id === this.currentVariant ? "0" : "-1");
        setAttr(tab, "data-variant-id", id);
        if (id === this.currentVariant) { tab.classList.add(`${CLS}-${segCls}-active`); }
        if (v.icon)
        {
            const icon = createElement("i", ["bi", v.icon, `${CLS}-${segCls}-icon`]);
            tab.appendChild(icon);
        }
        tab.appendChild(document.createTextNode(v.label));
        tab.addEventListener("click", () => this.setVariant(id));
        return tab;
    }

    private handleSelectorKeydown(e: KeyboardEvent, ids: string[]): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        const current = ids.indexOf(this.currentVariant);
        let next = -1;
        if (e.key === "ArrowRight" || e.key === "ArrowDown")
        {
            next = (current + 1) % ids.length;
        }
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp")
        {
            next = (current - 1 + ids.length) % ids.length;
        }
        else if (e.key === "Home") { next = 0; }
        else if (e.key === "End") { next = ids.length - 1; }
        if (next < 0) { return; }
        e.preventDefault();
        this.setVariant(ids[next]);
        const tab = this.selectorEl?.querySelector<HTMLElement>(
            `[data-variant-id="${ids[next]}"]`);
        tab?.focus();
    }

    private refreshSelector(): void
    {
        if (!this.selectorEl) { return; }
        const dropdown = this.selectorEl.querySelector<HTMLSelectElement>(
            `.${CLS}-selector-dropdown`);
        if (dropdown) { dropdown.value = this.currentVariant; return; }
        const tabs = this.selectorEl.querySelectorAll<HTMLElement>('[role="tab"]');
        tabs.forEach((tab) =>
        {
            const id = tab.getAttribute("data-variant-id") ?? "";
            const active = id === this.currentVariant;
            setAttr(tab, "aria-selected", active ? "true" : "false");
            setAttr(tab, "tabindex", active ? "0" : "-1");
            tab.classList.toggle(`${CLS}-segment-active`,
                active && tab.classList.contains(`${CLS}-segment`));
            tab.classList.toggle(`${CLS}-tab-active`,
                active && tab.classList.contains(`${CLS}-tab`));
        });
    }

    // ------------------------------------------------------------------
    // Variant body rendering
    // ------------------------------------------------------------------

    private render(): void
    {
        if (!this.bodyEl) { return; }
        this.tearDownActiveAdapters();
        clearChildren(this.bodyEl);
        this.fieldMap = new Map();
        this.adapterMap = new Map();

        const variant = this.opts.variants[this.currentVariant];
        if (variant.description)
        {
            this.descriptionEl = createElement(
                "div", [`${CLS}-description`], variant.description);
            this.bodyEl.appendChild(this.descriptionEl);
        }

        this.fieldsEl = createElement("div", [`${CLS}-fields`]);
        this.bodyEl.appendChild(this.fieldsEl);

        for (const field of variant.fields)
        {
            this.fieldsEl.appendChild(this.buildFieldGroup(field));
        }

        this.applyStoredValuesToActive();
        if (this.rootEl) { this.updateRegionLabel(this.rootEl); }
    }

    private buildFieldGroup(field: DynamicFormField): HTMLElement
    {
        const group = createElement("div", [`${CLS}-group`]);
        setAttr(group, "data-field-name", field.name);
        if (field.width) { group.classList.add(`${CLS}-group-${field.width}`); }

        const input = this.buildInput(field);
        this.fieldMap.set(field.name, input);
        this.appendLabelAndInput(group, field, input);
        this.appendHelpText(group, field, input);
        group.appendChild(this.buildErrorPlaceholder(field.name));
        return group;
    }

    private appendLabelAndInput(
        group: HTMLElement, field: DynamicFormField, input: HTMLElement): void
    {
        const isInlineLabel = field.type === "checkbox" || field.type === "toggle";
        if (isInlineLabel)
        {
            group.appendChild(this.buildInlineCheckRow(field, input));
            return;
        }
        group.appendChild(this.buildLabel(field));
        group.appendChild(input);
    }

    private appendHelpText(
        group: HTMLElement, field: DynamicFormField, input: HTMLElement): void
    {
        if (!field.helpText) { return; }
        const help = createElement("span", [`${CLS}-help`], field.helpText);
        const helpId = `${this.id}-help-${field.name}`;
        setAttr(help, "id", helpId);
        group.appendChild(help);
        setAttr(input, "aria-describedby", helpId);
    }

    private buildErrorPlaceholder(fieldName: string): HTMLElement
    {
        const error = createElement("span", [`${CLS}-error`]);
        setAttr(error, "id", `${this.id}-err-${fieldName}`);
        setAttr(error, "role", "alert");
        (error as HTMLElement).style.display = "none";
        return error;
    }

    private buildLabel(field: DynamicFormField): HTMLElement
    {
        const label = createElement("label", [`${CLS}-label`]);
        label.textContent = field.label;
        if (field.required)
        {
            label.appendChild(createElement("span", [`${CLS}-required`], " *"));
        }
        return label;
    }

    private buildInlineCheckRow(
        field: DynamicFormField, input: HTMLElement): HTMLElement
    {
        const wrap = createElement("div", [`${CLS}-check-wrap`]);
        wrap.appendChild(input);
        const lbl = createElement("span", [`${CLS}-check-label`], field.label);
        if (field.required) { lbl.appendChild(createElement("span", [`${CLS}-required`], " *")); }
        wrap.appendChild(lbl);
        return wrap;
    }

    private buildInput(field: DynamicFormField): HTMLElement
    {
        // Non-builtin → resolve via field-provider registry or auto-discovery.
        if (!BUILTIN_FIELD_TYPES.has(field.type))
        {
            return this.buildComponentField(field);
        }
        switch (field.type)
        {
            case "textarea":   return this.buildTextarea(field);
            case "select":     return this.buildSelect(field, false);
            case "multiselect":return this.buildSelect(field, true);
            case "radio":      return this.buildRadioGroup(field);
            case "checkbox":
            case "toggle":     return this.buildCheckbox(field);
            case "file":       return this.buildFileInput(field);
            case "color":      return this.buildColorInput(field);
            case "code":       return this.buildCodeInput(field);
            case "richtext":   return this.buildRichTextInput(field);
            case "custom":     return this.buildCustomField(field);
            default:           return this.buildBasicInput(field);
        }
    }

    /**
     * Builds a field whose type is NOT a built-in. Resolution order:
     *   1. `field.mount` — caller-supplied adapter factory (most flexible).
     *   2. `PROVIDER_REGISTRY[field.type]` — app-registered provider.
     *   3. Auto-discovery: `window.create<PascalCase(field.type)>`.
     *   4. Literate error rendered in-place.
     */
    private buildComponentField(field: DynamicFormField): HTMLElement
    {
        const host = createElement("div", [`${CLS}-component-host`]);
        setAttr(host, "data-field-input", "true");
        const adapter = this.resolveFieldAdapter(field, host);
        if (adapter)
        {
            this.adapterMap.set(field.name, adapter);
            return host;
        }
        return this.renderLiterateMissingFactoryError(field, host);
    }

    private resolveFieldAdapter(
        field: DynamicFormField, host: HTMLElement): DynamicFormFieldAdapter | null
    {
        // ADR-205. THREE RESOLUTION PATHS AND ONLY ONE OF THEM USED TO
        // MAKE THIS GUARANTEE. Auto-discovery attached the host first,
        // because the library convention is that a factory takes a
        // container ID and resolves it with getElementById. `mount` and
        // a registered provider got a DETACHED host, so a caller that
        // reached for any component of this library from inside one of
        // them was handed a container the document does not contain.
        // The demo page for this component did exactly that and threw
        // on every load. A contract that holds on one branch of three
        // is not a contract.
        this.ensureHostInDom(host, field.name);

        if (field.mount)
        {
            try { return field.mount(host, field.name); }
            catch (err) { logError("mount threw for field:", field.name, err); return null; }
        }
        const provider = PROVIDER_REGISTRY.get(field.type);
        if (provider)
        {
            try { return provider(host, field); }
            catch (err) { logError("provider threw for field:", field.name, err); return null; }
        }
        return this.tryAutoDiscover(field, host);
    }

    /**
     * Look for `window.create<PascalCase>` and adapt the returned handle
     * to the field-adapter protocol. Components conforming to the
     * convention (getValue/setValue/destroy + value/onChange options)
     * work zero-config; non-conformant ones need a registry override.
     */
    private tryAutoDiscover(
        field: DynamicFormField, host: HTMLElement): DynamicFormFieldAdapter | null
    {
        // THE ONE UNTYPED WINDOW ACCESS IN THIS COMPONENT, and it is here on
        // purpose. Auto-discovery builds the name from `field.type`, which
        // the host application supplies, and `resolveFactoryName` falls back
        // to scanning `Object.keys` for a `create*` whose tail matches. Both
        // need window AS A NAMESPACE rather than as a known set of members,
        // so no declaration in components/globals.d.ts can type this. WIN-2
        // closes above zero rather than at it, because a declaration broad
        // enough to admit any name would describe run time less accurately
        // than this assertion does.
        // Named `globalNamespace` rather than `win` so `windowAliasUses`
        // counts what it measures. That count matches an aliased name across
        // the whole file, so sharing the name `win` with the typed
        // publications below made one untyped alias read as seven.
        const globalNamespace = window as unknown as Record<string, unknown>;
        const factoryName = resolveFactoryName(globalNamespace, field.type);
        if (!factoryName) { return null; }
        const factory = globalNamespace[factoryName];
        if (typeof factory !== "function") { return null; }

        this.ensureHostInDom(host, field.name);
        const opts = this.buildAutoDiscoverOptions(field);

        let handle: unknown;
        try
        {
            handle = (factory as (id: string, o: Record<string, unknown>) => unknown)(host.id, opts);
        }
        catch (err)
        {
            logError("auto-discovered factory threw:", factoryName, err);
            return null;
        }
        return wrapHandleAsAdapter(handle, factoryName);
    }

    /**
     * Library convention: factories take a containerId STRING, not an
     * HTMLElement. Assign a stable id so getElementById() resolves to our
     * host, and attach the host into `fieldsEl` BEFORE invoking the factory
     * (buildFieldGroup re-parents it into its label/error wrapper later).
     */
    private ensureHostInDom(host: HTMLElement, fieldName: string): void
    {
        if (!host.id)
        {
            host.id = `${this.id}-host-${fieldName}`;
        }
        if (this.fieldsEl && !host.parentElement)
        {
            this.fieldsEl.appendChild(host);
        }
    }

    private buildAutoDiscoverOptions(field: DynamicFormField): Record<string, unknown>
    {
        const stored = this.store.get(this.currentVariant);
        const initialValue = stored && Object.prototype.hasOwnProperty.call(stored, field.name)
            ? stored[field.name]
            : field.value;
        return {
            ...(field.componentOptions ?? {}),
            value: initialValue,
            onChange: () => this.onFieldInput(field.name),
        };
    }

    private renderLiterateMissingFactoryError(
        field: DynamicFormField, host: HTMLElement): HTMLElement
    {
        const factoryName = `create${toPascalCase(field.type)}`;
        host.classList.add(`${CLS}-component-missing`);
        const heading = createElement("strong", [`${CLS}-component-missing-title`],
            `Field type "${field.type}" not available`);
        const body = createElement("div", [`${CLS}-component-missing-body`]);
        body.textContent =
            `Neither a registered field provider nor a window.${factoryName} `
            + `factory was found. Either load the matching CDN script for `
            + `"${field.type}" before this form renders, or register a `
            + `provider via registerDynamicFormFieldProvider("${field.type}", factoryFn).`;
        host.appendChild(heading);
        host.appendChild(body);
        logWarn("missing factory for type:", field.type,
            "(expected window." + factoryName + " or registered provider)");
        return host;
    }

    private buildBasicInput(field: DynamicFormField): HTMLElement
    {
        const el = document.createElement("input");
        el.classList.add(`${CLS}-input`);
        el.type = mapTypeToHtmlType(field.type);
        el.name = field.name;
        if (typeof field.value === "string") { el.value = field.value; }
        else if (typeof field.value === "number") { el.value = String(field.value); }
        if (field.placeholder) { el.placeholder = field.placeholder; }
        if (field.disabled) { el.disabled = true; }
        if (field.required) { setAttr(el, "aria-required", "true"); }
        if (field.autocomplete) { el.setAttribute("autocomplete", field.autocomplete); }
        if (field.type === "number")
        {
            if (typeof field.min === "number") { el.min = String(field.min); }
            if (typeof field.max === "number") { el.max = String(field.max); }
            if (typeof field.step === "number") { el.step = String(field.step); }
        }
        el.addEventListener("input", () =>
        {
            // The field NAME is schema and the field VALUE is content.
            // onFieldInput has twelve callers and eight of them are change
            // events, so tracing inside it would mislabel them.
            logTrace("input handler:", { field: field.name });
            this.onFieldInput(field.name);
        });
        el.addEventListener("change", () => this.onFieldInput(field.name));
        return el;
    }

    private buildTextarea(field: DynamicFormField): HTMLElement
    {
        const ta = document.createElement("textarea");
        ta.classList.add(`${CLS}-textarea`);
        ta.name = field.name;
        ta.rows = field.rows ?? DEFAULT_TEXTAREA_ROWS;
        if (typeof field.value === "string") { ta.value = field.value; }
        if (field.placeholder) { ta.placeholder = field.placeholder; }
        if (field.disabled) { ta.disabled = true; }
        if (field.required) { setAttr(ta, "aria-required", "true"); }
        ta.addEventListener("input", () =>
        {
            // The field NAME is schema and the field VALUE is content.
            // onFieldInput has twelve callers and eight of them are change
            // events, so tracing inside it would mislabel them.
            logTrace("input handler:", { field: field.name });
            this.onFieldInput(field.name);
        });
        return ta;
    }

    private buildSelect(field: DynamicFormField, multiple: boolean): HTMLElement
    {
        const sel = document.createElement("select");
        sel.classList.add(multiple ? `${CLS}-multiselect` : `${CLS}-select`);
        sel.name = field.name;
        sel.multiple = multiple;
        if (multiple) { sel.size = Math.min(6, (field.options?.length ?? 4)); }
        if (field.disabled) { sel.disabled = true; }
        if (field.required) { setAttr(sel, "aria-required", "true"); }

        const initial = Array.isArray(field.value)
            ? (field.value as unknown[]).map(String)
            : (typeof field.value === "string" ? [field.value] : []);

        for (const opt of (field.options ?? []))
        {
            const o = document.createElement("option");
            o.value = opt.value;
            o.textContent = opt.label;
            if (initial.includes(opt.value)) { o.selected = true; }
            sel.appendChild(o);
        }
        sel.addEventListener("change", () => this.onFieldInput(field.name));
        return sel;
    }

    private buildRadioGroup(field: DynamicFormField): HTMLElement
    {
        const group = createElement("div", [`${CLS}-radio-group`]);
        const initial = typeof field.value === "string" ? field.value : null;
        for (const opt of (field.options ?? []))
        {
            const wrap = createElement("label", [`${CLS}-radio-wrap`]);
            const r = document.createElement("input");
            r.classList.add(`${CLS}-radio`);
            r.type = "radio";
            r.name = field.name;
            r.value = opt.value;
            if (opt.value === initial) { r.checked = true; }
            if (field.disabled) { r.disabled = true; }
            r.addEventListener("change", () => this.onFieldInput(field.name));
            wrap.appendChild(r);
            wrap.appendChild(createElement("span", [`${CLS}-radio-label`], opt.label));
            group.appendChild(wrap);
        }
        return group;
    }

    private buildCheckbox(field: DynamicFormField): HTMLElement
    {
        const cb = document.createElement("input");
        cb.classList.add(field.type === "toggle" ? `${CLS}-toggle` : `${CLS}-checkbox`);
        cb.classList.add("form-check-input");
        cb.type = "checkbox";
        cb.name = field.name;
        cb.checked = field.value === true;
        if (field.disabled) { cb.disabled = true; }
        if (field.type === "toggle") { setAttr(cb, "role", "switch"); }
        cb.addEventListener("change", () => this.onFieldInput(field.name));
        return cb;
    }

    private buildFileInput(field: DynamicFormField): HTMLElement
    {
        const f = document.createElement("input");
        f.classList.add(`${CLS}-file`);
        f.type = "file";
        f.name = field.name;
        if (field.disabled) { f.disabled = true; }
        if (field.required) { setAttr(f, "aria-required", "true"); }
        f.addEventListener("change", () => this.onFieldInput(field.name));
        return f;
    }

    private buildColorInput(field: DynamicFormField): HTMLElement
    {
        const c = document.createElement("input");
        c.classList.add(`${CLS}-color`);
        c.type = "color";
        c.name = field.name;
        if (typeof field.value === "string") { c.value = field.value; }
        if (field.disabled) { c.disabled = true; }
        c.addEventListener("input", () =>
        {
            // The field NAME is schema and the field VALUE is content.
            // onFieldInput has twelve callers and eight of them are change
            // events, so tracing inside it would mislabel them.
            logTrace("input handler:", { field: field.name });
            this.onFieldInput(field.name);
        });
        c.addEventListener("change", () => this.onFieldInput(field.name));
        return c;
    }

    private buildCodeInput(field: DynamicFormField): HTMLElement
    {
        // Graceful degradation: textarea is the always-available fallback.
        // If the host has loaded CodeEditor at runtime, the consumer can
        // upgrade via `customElement` on a `custom` field.
        const ta = document.createElement("textarea");
        ta.classList.add(`${CLS}-code`);
        // Canvas anchors name this region rather than counting it (ADR-162).
        ta.setAttribute("data-dui-region", "dynamicformswitcher:code");
        ta.name = field.name;
        ta.rows = field.rows ?? 6;
        ta.spellcheck = false;
        if (typeof field.value === "string") { ta.value = field.value; }
        if (field.placeholder) { ta.placeholder = field.placeholder; }
        if (field.disabled) { ta.disabled = true; }
        ta.addEventListener("input", () =>
        {
            // The field NAME is schema and the field VALUE is content.
            // onFieldInput has twelve callers and eight of them are change
            // events, so tracing inside it would mislabel them.
            logTrace("input handler:", { field: field.name });
            this.onFieldInput(field.name);
        });
        return ta;
    }

    private buildRichTextInput(field: DynamicFormField): HTMLElement
    {
        // Contenteditable fallback. Consumers needing rich text formatting
        // should embed RichTextInput via the `custom` field escape hatch.
        const div = document.createElement("div");
        div.classList.add(`${CLS}-richtext`);
        div.contentEditable = "true";
        setAttr(div, "role", "textbox");
        setAttr(div, "aria-multiline", "true");
        if (typeof field.value === "string") { div.textContent = field.value; }
        // Use a hidden mirror input so [name=...] selectors still find it.
        const mirror = document.createElement("input");
        mirror.type = "hidden";
        mirror.name = field.name;
        const wrap = createElement("div", [`${CLS}-richtext-wrap`]);
        wrap.appendChild(div);
        wrap.appendChild(mirror);
        div.addEventListener("input", () =>
        {
            logTrace("input handler");
            mirror.value = div.innerHTML;
            this.onFieldInput(field.name);
        });
        // Mark wrap as the "input element" so it lives in fieldMap;
        // value reads from div.innerHTML.
        (wrap as unknown as { __dfsRichText: HTMLElement }).__dfsRichText = div;
        return wrap;
    }

    private buildCustomField(field: DynamicFormField): HTMLElement
    {
        if (field.mount)
        {
            return this.buildMountCustomField(field);
        }
        return this.buildLegacyCustomField(field);
    }

    private buildMountCustomField(field: DynamicFormField): HTMLElement
    {
        const host = createElement("div", [`${CLS}-custom`, `${CLS}-custom-mounted`]);
        setAttr(host, "data-field-input", "true");

        // ADR-205. THE SECOND ENTRY POINT FOR `mount`, and the one the
        // demo page uses. `type: "custom"` is a BUILT-IN type, so it
        // never reaches resolveFieldAdapter and did not get the
        // attachment that path makes. Four resolution paths in two
        // methods, and only one of the four put the host in the
        // document before handing it to a caller.
        this.ensureHostInDom(host, field.name);

        try
        {
            const adapter = field.mount!(host, field.name);
            this.adapterMap.set(field.name, adapter);
        }
        catch (err)
        {
            logError("mount threw for custom field:", field.name, err);
        }
        return host;
    }

    private buildLegacyCustomField(field: DynamicFormField): HTMLElement
    {
        const wrap = createElement("div", [`${CLS}-custom`]);
        setAttr(wrap, "data-field-input", "true");
        const mirror = document.createElement("input");
        mirror.type = "hidden";
        mirror.name = field.name;
        wrap.appendChild(mirror);
        if (field.customElement)
        {
            wrap.appendChild(field.customElement);
            (wrap as unknown as { __dfsCustom: HTMLElement }).__dfsCustom = field.customElement;
        }
        return wrap;
    }

    // ------------------------------------------------------------------
    // Value extraction (per-field) — returns the NATIVE type
    // ------------------------------------------------------------------

    private readFieldValue(field: DynamicFormField): unknown
    {
        const adapter = this.adapterMap.get(field.name);
        if (adapter)
        {
            // ADR-148. This used to return `undefined` on a throw, which a
            // host then persisted over the user's stored value — the same
            // fabrication the pickers were fixed for, one level up, and
            // harder to see because it looks like an empty field.
            try { return adapter.getValue(); }
            catch (err)
            {
                logError("adapter.getValue threw:", field.name, err);
                return UNREADABLE;
            }
        }
        const el = this.fieldMap.get(field.name);

        // A field that never mounted has no value to report. Seeding one
        // from the schema is exactly the fabrication at issue.
        if (!el) { return UNREADABLE; }

        switch (field.type)
        {
            case "number":      return readNumber(el as HTMLInputElement);
            case "checkbox":
            case "toggle":      return (el as HTMLInputElement).checked;
            case "multiselect": return readMultiSelect(el as unknown as HTMLSelectElement);
            case "radio":       return readRadio(el, field.name);
            case "file":        return readFiles(el as HTMLInputElement);
            case "richtext":    return readRichText(el);
            case "custom":      return readCustom(el);
            default:            return readGenericValue(el);
        }
    }

    private writeFieldValue(field: DynamicFormField, value: unknown): void
    {
        const adapter = this.adapterMap.get(field.name);
        if (adapter)
        {
            if (adapter.setValue)
            {
                try { adapter.setValue(value); }
                catch (err) { logError("adapter.setValue threw:", field.name, err); }
            }
            return;
        }
        const el = this.fieldMap.get(field.name);
        if (!el) { return; }
        switch (field.type)
        {
            case "checkbox":
            case "toggle":    (el as HTMLInputElement).checked = value === true; return;
            case "multiselect": writeMultiSelect(el as unknown as HTMLSelectElement, value); return;
            case "radio":     writeRadio(el, value); return;
            case "richtext":  writeRichText(el, value); return;
            case "custom":    writeCustom(el, value); return;
            case "file":      return;     // <input type=file> cannot be set programmatically
            case "number":    writeNumber(el as HTMLInputElement, value); return;
            default:          writeGeneric(el, value);
        }
    }

    // ------------------------------------------------------------------
    // Variant value commit + restore
    // ------------------------------------------------------------------

    /**
     * Collect the active variant's values, OMITTING any field that could not
     * be read. Internal callers (variant switching) use this directly so a
     * broken field does not break navigation; the public readers call
     * `collectOrRefuse` and throw instead. Either way an unreadable field is
     * never represented by a made-up value (ADR-148).
     */
    private collectActiveValues(): Values
    {
        const variant = this.opts.variants[this.currentVariant];
        const out: Values = {};

        for (const field of variant.fields)
        {
            const value = this.readFieldValue(field);
            if (value !== UNREADABLE) { out[field.name] = value; }
        }

        return out;
    }

    /** Names of the active variant's fields that cannot currently be read. */
    private unreadableFieldNames(): string[]
    {
        const variant = this.opts.variants[this.currentVariant];
        const names: string[] = [];

        for (const field of variant.fields)
        {
            if (this.readFieldValue(field) === UNREADABLE)
            {
                names.push(field.name);
            }
        }

        return names;
    }

    /**
     * The public read path. Refuses rather than returning a partial form,
     * because a host saving one would overwrite the user's stored values
     * with nothing (ADR-148, D3).
     */
    private collectOrRefuse(): Values
    {
        const unreadable = this.unreadableFieldNames();

        if (unreadable.length > 0)
        {
            throw new Error(
                `[DynamicFormSwitcher] Cannot read ${unreadable.length} ` +
                `field(s): ${unreadable.join(", ")}. Refusing to return a ` +
                `partial form — saving one would overwrite the user's stored ` +
                `values with defaults. Check that each field mounted, or ` +
                `remove it from the variant schema (ADR-148).`);
        }

        return this.collectActiveValues();
    }

    private commitActiveToStore(): void
    {
        this.store.set(this.currentVariant, this.collectActiveValues());
    }

    private applyStoredValuesToActive(): void
    {
        const stored = this.store.get(this.currentVariant);
        if (!stored) { return; }
        const variant = this.opts.variants[this.currentVariant];
        for (const field of variant.fields)
        {
            if (Object.prototype.hasOwnProperty.call(stored, field.name))
            {
                this.writeFieldValue(field, stored[field.name]);
            }
        }
    }

    // ------------------------------------------------------------------
    // Input event hook — fires onChange + clears errors
    // ------------------------------------------------------------------

    private onFieldInput(name: string): void
    {
        if (this.destroyed) { return; }
        this.setFieldError(name, "");
        // Capture current values so getAllValues includes this variant.
        this.commitActiveToStore();
        try
        {
            this.opts.onChange?.(this.currentVariant, this.collectActiveValues());
        }
        catch (err)
        {
            logError("onChange callback threw:", err);
        }
        this.emitChange();
    }

    /** Tells "change" subscribers the active variant and a copy of its values. */
    private emitChange(): void
    {
        for (const handler of this.changeHandlers)
        {
            try
            {
                handler({ variantId: this.currentVariant, values: structuredClone(this.collectActiveValues()) });
            }
            catch (err)
            {
                logError("change handler threw:", err);
            }
        }
    }

    // ------------------------------------------------------------------
    // Error rendering
    // ------------------------------------------------------------------

    private setFieldError(name: string, message: string): void
    {
        const group = this.rootEl?.querySelector<HTMLElement>(
            `[data-field-name="${name}"]`);
        if (!group) { return; }
        const err = group.querySelector<HTMLElement>(`.${CLS}-error`);
        const input = this.fieldMap.get(name);
        if (message)
        {
            if (err) { err.textContent = message; err.style.display = ""; }
            if (input)
            {
                setAttr(input, "aria-invalid", "true");
            }
            group.classList.add(`${CLS}-group-invalid`);
            return;
        }
        if (err) { err.textContent = ""; err.style.display = "none"; }
        if (input) { input.removeAttribute("aria-invalid"); }
        group.classList.remove(`${CLS}-group-invalid`);
    }

    private clearAllFieldErrors(): void
    {
        const groups = this.rootEl?.querySelectorAll<HTMLElement>(
            `.${CLS}-group-invalid`);
        if (!groups) { return; }
        groups.forEach((g) =>
        {
            const name = g.getAttribute("data-field-name") ?? "";
            this.setFieldError(name, "");
        });
    }

    // ==================================================================
    // PUBLIC API
    // ==================================================================

    /** The root element. Throws after destroy(), when there is none. */
    public getElement(): HTMLElement
    {
        if (!this.rootEl)
        {
            throw new Error(`${LOG_PREFIX} getElement(): the switcher has been destroyed.`);
        }

        return this.rootEl;
    }

    public getVariant(): string
    {
        return this.currentVariant;
    }

    public setVariant(id: string): void
    {
        if (this.destroyed) { return; }
        if (!Object.prototype.hasOwnProperty.call(this.opts.variants, id))
        {
            throw new Error(`${LOG_PREFIX} unknown variant: '${id}'`);
        }
        if (id === this.currentVariant) { return; }

        const prev = this.currentVariant;
        if (this.retain) { this.commitActiveToStore(); }
        else { this.store.delete(prev); }

        this.currentVariant = id;
        this.render();
        this.refreshSelector();
        this.focusFirstField();

        try
        {
            this.opts.onVariantChange?.(id, prev);
        }
        catch (err)
        {
            logError("onVariantChange callback threw:", err);
        }
        this.emitChange();
    }

    private focusFirstField(): void
    {
        const first = this.fieldsEl?.querySelector<HTMLElement>(
            "input:not([type=hidden]), select, textarea, [contenteditable=true]");
        try { first?.focus(); } catch (_e) { /* noop */ }
    }

    public getValues(): Values
    {
        return this.collectOrRefuse();
    }

    public getAllValues(): Record<string, Values>
    {
        // Refuse before committing: the same exposure as getValues(), since
        // the active variant is folded into the returned snapshot (ADR-148).
        this.collectOrRefuse();

        // Refresh active variant snapshot before returning.
        this.commitActiveToStore();
        const out: Record<string, Values> = {};
        for (const [id, vals] of this.store)
        {
            out[id] = { ...vals };
        }
        return out;
    }

    public setValues(variantId: string, values: Values): void
    {
        if (this.destroyed) { return; }
        if (!Object.prototype.hasOwnProperty.call(this.opts.variants, variantId))
        {
            throw new Error(`${LOG_PREFIX} unknown variant: '${variantId}'`);
        }
        this.store.set(variantId, { ...values });
        if (variantId === this.currentVariant) { this.render(); }
    }

    public clearValues(variantId?: string): void
    {
        if (variantId === undefined) { this.store.clear(); }
        else { this.store.delete(variantId); }
        if (variantId === undefined || variantId === this.currentVariant)
        {
            this.render();
        }
    }

    public validate(): boolean
    {
        if (this.destroyed) { return false; }
        this.clearAllFieldErrors();
        const firstInvalid = this.runFieldValidators();
        if (firstInvalid)
        {
            try { firstInvalid.focus(); } catch (_e) { /* noop */ }
            return false;
        }
        return this.runCrossFieldValidator();
    }

    private runFieldValidators(): HTMLElement | null
    {
        const variant = this.opts.variants[this.currentVariant];
        let firstInvalid: HTMLElement | null = null;
        for (const field of variant.fields)
        {
            const value = this.readFieldValue(field);
            const error = this.validateField(field, value);
            if (!error) { continue; }
            this.setFieldError(field.name, error);
            if (!firstInvalid)
            {
                firstInvalid = this.fieldMap.get(field.name) ?? null;
            }
        }
        return firstInvalid;
    }

    private runCrossFieldValidator(): boolean
    {
        if (!this.opts.onValidate) { return true; }
        const err = this.opts.onValidate(
            this.currentVariant, this.collectActiveValues());
        if (err)
        {
            logInfo("onValidate vetoed:", err);
            return false;
        }
        return true;
    }

    private validateField(field: DynamicFormField, value: unknown): string | null
    {
        const adapterErr = this.runAdapterValidate(field.name);
        if (adapterErr) { return adapterErr; }
        if (field.required && isEmpty(value)) { return "This field is required"; }
        const builtinErr = builtinTypeValidate(field.type, value);
        if (builtinErr) { return builtinErr; }
        return field.validate ? field.validate(value) : null;
    }

    private runAdapterValidate(fieldName: string): string | null
    {
        const adapter = this.adapterMap.get(fieldName);
        if (!adapter || !adapter.validate) { return null; }
        try { return adapter.validate(); }
        catch (e)
        {
            logError("adapter.validate threw:", fieldName, e);
            return null;
        }
    }

    public reset(): void
    {
        this.store.delete(this.currentVariant);
        this.render();
    }

    public resetAll(): void
    {
        this.store.clear();
        this.render();
    }

    public refresh(): void
    {
        if (this.destroyed) { return; }
        this.commitActiveToStore();
        this.render();
    }

    // ── Surface contract (additive, readiness step 2 B5) ──

    /** DynamicFormSwitcher has no data slots; use setVariant() or setValues(). */
    public setData(slot: string, _value: unknown): void
    {
        throw new Error(
            `${LOG_PREFIX} setData("${slot}"): DynamicFormSwitcher has no data slots. ` +
            `Use setVariant() or setValues().`);
    }

    /** Subscribes to "change"; returns the unsubscribe. */
    public on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "change")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the only channel is "change".`);
        }

        this.changeHandlers.add(handler);

        return () => { this.changeHandlers.delete(handler); };
    }

    /** The active variant id and a deep copy of every variant's values. */
    public getState(): Record<string, unknown>
    {
        return { variant: this.getVariant(), values: structuredClone(this.getAllValues()) };
    }

    /** Restores state captured by getState(): values first, then the variant. */
    public setState(state: Record<string, unknown>): void
    {
        if ("values" in state)
        {
            const all = state.values as Record<string, Values>;
            for (const id of Object.keys(all)) { this.setValues(id, all[id]); }
        }

        if ("variant" in state) { this.setVariant(state.variant as string); }
    }

    public destroy(): void
    {
        if (this.destroyed) { return; }
        this.destroyed = true;
        this.changeHandlers.clear();
        this.tearDownActiveAdapters();
        if (this.rootEl && this.rootEl.parentElement === this.container)
        {
            this.container.removeChild(this.rootEl);
        }
        this.rootEl = null;
        this.selectorEl = null;
        this.bodyEl = null;
        this.fieldsEl = null;
        this.descriptionEl = null;
        this.fieldMap.clear();
        this.adapterMap.clear();
        this.store.clear();
        logInfo("destroyed", this.id);
    }

    /**
     * Call `destroy()` on every adapter currently attached to the active
     * variant. Run before re-rendering (variant switch / refresh / reset)
     * and on full teardown so embedded components release listeners.
     */
    private tearDownActiveAdapters(): void
    {
        for (const [name, adapter] of this.adapterMap)
        {
            if (!adapter.destroy) { continue; }
            try { adapter.destroy(); }
            catch (err) { logError("adapter.destroy threw:", name, err); }
        }
        this.adapterMap.clear();
    }
}

// ============================================================================
// 7. FIELD VALUE HELPERS — kept module-level to keep the class compact
// ============================================================================

/**
 * Wrap a convention-compliant component handle in the field-adapter
 * protocol. Tolerates handles that omit setValue (read-only fields) or
 * destroy (rare); logs once per missing method for diagnostics.
 */
function wrapHandleAsAdapter(
    handle: unknown, factoryName: string): DynamicFormFieldAdapter | null
{
    if (!handle || typeof handle !== "object") { return null; }
    const h = handle as Record<string, unknown>;
    const getValue = typeof h.getValue === "function" ? h.getValue as () => unknown : null;
    if (!getValue)
    {
        logWarn("auto-discovered handle from",
            factoryName, "has no getValue() — treating as missing factory");
        return null;
    }
    const setValue = typeof h.setValue === "function"
        ? (h.setValue as (v: unknown) => void).bind(handle)
        : undefined;
    const destroy = typeof h.destroy === "function"
        ? (h.destroy as () => void).bind(handle)
        : undefined;
    const adapter: DynamicFormFieldAdapter = {
        getValue: getValue.bind(handle),
    };
    if (setValue) { adapter.setValue = setValue; }
    if (destroy) { adapter.destroy = destroy; }
    return adapter;
}

function mapTypeToHtmlType(t: DynamicFormFieldType): string
{
    switch (t)
    {
        case "email":    return "email";
        case "password": return "password";
        case "url":      return "url";
        case "number":   return "number";
        case "date":     return "date";
        case "datetime": return "datetime-local";
        case "time":     return "time";
        default:         return "text";
    }
}

function readNumber(el: HTMLInputElement): number | null
{
    if (el.value === "") { return null; }
    const n = el.valueAsNumber;
    return Number.isFinite(n) ? n : null;
}

function writeNumber(el: HTMLInputElement, value: unknown): void
{
    el.value = (value === null || value === undefined) ? "" : String(value);
}

function readMultiSelect(sel: HTMLSelectElement): string[]
{
    return Array.from(sel.selectedOptions).map((o) => o.value);
}

function writeMultiSelect(sel: HTMLSelectElement, value: unknown): void
{
    const arr = Array.isArray(value) ? value.map(String) : [];
    for (const o of Array.from(sel.options))
    {
        o.selected = arr.includes(o.value);
    }
}

function readRadio(groupEl: HTMLElement, name: string): string | null
{
    const checked = groupEl.querySelector<HTMLInputElement>(
        `input[type="radio"][name="${name}"]:checked`);
    return checked ? checked.value : null;
}

function writeRadio(groupEl: HTMLElement, value: unknown): void
{
    const radios = groupEl.querySelectorAll<HTMLInputElement>('input[type="radio"]');
    radios.forEach((r) => { r.checked = (r.value === value); });
}

function readFiles(el: HTMLInputElement): File[]
{
    return el.files ? Array.from(el.files) : [];
}

function readRichText(wrap: HTMLElement): string
{
    const w = wrap as unknown as { __dfsRichText?: HTMLElement };
    return w.__dfsRichText ? w.__dfsRichText.innerHTML : "";
}

function writeRichText(wrap: HTMLElement, value: unknown): void
{
    const w = wrap as unknown as { __dfsRichText?: HTMLElement };
    if (w.__dfsRichText)
    {
        w.__dfsRichText.textContent = typeof value === "string" ? value : "";
    }
}

function readCustom(wrap: HTMLElement): unknown
{
    const w = wrap as unknown as { __dfsCustom?: { getValue?: () => unknown } };
    const target = w.__dfsCustom;
    if (target && typeof target.getValue === "function")
    {
        try { return target.getValue(); }
        catch (err) { logError("custom getValue threw:", err); return undefined; }
    }
    return undefined;
}

function writeCustom(wrap: HTMLElement, value: unknown): void
{
    const w = wrap as unknown as { __dfsCustom?: { setValue?: (v: unknown) => void } };
    const target = w.__dfsCustom;
    if (target && typeof target.setValue === "function")
    {
        try { target.setValue(value); }
        catch (err) { logError("custom setValue threw:", err); }
    }
}

function readGenericValue(el: HTMLElement): string
{
    if (el instanceof HTMLInputElement) { return el.value; }
    if (el instanceof HTMLSelectElement) { return el.value; }
    if (el instanceof HTMLTextAreaElement) { return el.value; }
    return "";
}

function writeGeneric(el: HTMLElement, value: unknown): void
{
    const str = value === null || value === undefined ? "" : String(value);
    if (el instanceof HTMLInputElement) { el.value = str; return; }
    if (el instanceof HTMLSelectElement) { el.value = str; return; }
    if (el instanceof HTMLTextAreaElement) { el.value = str; return; }
}

function isEmpty(value: unknown): boolean
{
    if (value === null || value === undefined) { return true; }
    if (typeof value === "string") { return value.trim() === ""; }
    if (Array.isArray(value)) { return value.length === 0; }
    return false;
}

/**
 * Built-in type-level validation (email, url). Returns an error message
 * or null. Field-level `validate` runs after this on non-empty values.
 */
function builtinTypeValidate(type: DynamicFormFieldType, value: unknown): string | null
{
    if (typeof value !== "string" || !value.trim()) { return null; }
    if (type === "email")
    {
        if (!value.includes("@") || !value.includes(".")) { return "Please enter a valid email address"; }
    }
    if (type === "url")
    {
        try { new URL(value); } catch (_e) { return "Please enter a valid URL"; }
    }
    return null;
}

// ============================================================================
// 8. FACTORY
// ============================================================================

export function createDynamicFormSwitcher(
    target: string | HTMLElement,
    options: DynamicFormSwitcherOptions,
): DynamicFormSwitcherHandle
{
    return new DynamicFormSwitcherImpl(target, options);
}

// ============================================================================
// 9. WINDOW EXPORTS
// ============================================================================

if (typeof window !== "undefined")
{
    const win = window;
    win.DynamicFormSwitcher = DynamicFormSwitcherImpl;
    win.createDynamicFormSwitcher = createDynamicFormSwitcher;
    // Expose the registry as a property on the factory (the idiomatic
    // shape — `createDynamicFormSwitcher.registerFieldProvider("cronpicker", …)`).
    (createDynamicFormSwitcher as unknown as Record<string, unknown>).registerFieldProvider
        = registerDynamicFormFieldProvider;
    (createDynamicFormSwitcher as unknown as Record<string, unknown>).unregisterFieldProvider
        = unregisterDynamicFormFieldProvider;
    win.registerDynamicFormFieldProvider = registerDynamicFormFieldProvider;
    win.unregisterDynamicFormFieldProvider = unregisterDynamicFormFieldProvider;
}
