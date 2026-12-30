/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ChoiceCards
 * 📜 PURPOSE: A set of options shown as cards, for one choice (radios) or
 *    several (checkboxes), each with a title, a description, an icon, a badge
 *    and a value line (specs/choicecards.prd.md, MASTER_COMPONENT_LIST.md
 *    31.2.5).
 * 🔗 RELATES: [[RichButton]], [[HelpTooltip]], [[DynamicFormSwitcher]]
 * ⚡ FLOW: [card click | arrow keys | Space] -> [native input change]
 *          -> [onChange(value)]
 * 🔒 SECURITY: No innerHTML. Text is set as text; icon classes go through
 *    classList.
 * ----------------------------------------------------------------------------
 */

import type { HelpTooltipHandle } from "../helptooltip/helptooltip";

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[ChoiceCards]";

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

const CLS = "choicecards";

const LAYOUTS = ["list", "grid"] as const;

/** The narrowest a card gets in the grid, in pixels. */
const DEFAULT_MIN_CARD_WIDTH = 200;

/** Class prefixes taken as given, as ContextMenu takes them (docs/ICON_PACKS.md). */
const ICON_CLASS_PREFIXES = ["bi-", "fluent-ui-", "fluent-emoji-", "aws-", "azure-", "gcp-", "outcrop-"];

/** The browser's message for a required checkbox group with nothing chosen. */
const REQUIRED_MESSAGE = "Choose at least one option.";

/** Gives each instance's elements their own ids, and its radios their own group. */
let instanceCount = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** One option, shown as a card. */
export interface ChoiceCard
{
    /** Unique among the choices; the value of a chosen card. */
    id: string;
    /** The option's name, which names its input. */
    title: string;
    /** What the option means. */
    description?: string;
    /** A Bootstrap Icons name, such as "rocket", or icon classes. */
    icon?: string;
    /** A short tag, such as "Recommended". */
    badge?: string;
    /** A price or a value, such as "$12 a month". */
    meta?: string;
    /** The card cannot be chosen, and the arrow keys skip it. */
    disabled?: boolean;
    /** Why the card is disabled, read with it and shown in a help tooltip. Needs HelpTooltip. */
    disabledReason?: string;
}

/** Options for createChoiceCards (specs/choicecards.prd.md section 3). */
export interface ChoiceCardsOptions
{
    /** The group's name, shown as its legend. */
    label: string;

    /** Hides the legend on screen; a screen reader still reads it. */
    hideLabel?: boolean;

    /** The options, in order. */
    choices: ChoiceCard[];

    /** Several cards can be chosen, as checkboxes. Default: one, as radios. */
    multiple?: boolean;

    /** The chosen ids, in any order: at most one, unless multiple. */
    value?: string[];

    /** Stacked cards, or a responsive grid. Default "list". */
    layout?: "list" | "grid";

    /** The narrowest a card gets in the grid, in pixels. Default 200. */
    minCardWidth?: number;

    /** The name the inputs submit under in a form. */
    name?: string;

    /** A choice must be made before a form submits; for several, at least one. */
    required?: boolean;

    /** Disables every card. */
    disabled?: boolean;

    /** More CSS classes for the root element. */
    cssClass?: string;

    /** Fires when the choice changes, by the person or by setValue, with the chosen ids in the order of the choices. */
    onChange?: (value: string[]) => void;
}

/** The handle createChoiceCards returns. */
export interface ChoiceCardsHandle
{
    /** The chosen ids, in the order of the choices: none or one, unless multiple. */
    getValue(): string[];
    /** Chooses by id, and fires onChange when the choice changes. Throws on an unknown id, or two without multiple. */
    setValue(value: string[]): void;
    /** Disables or enables one card, with an optional reason, which needs HelpTooltip. */
    setChoiceDisabled(id: string, disabled: boolean, reason?: string): void;
    /** Shows a message below the cards and marks them invalid; null clears it. */
    setError(message: string | null): void;
    enable(): void;
    disable(): void;
    /** Focuses the chosen card, or the first enabled one. */
    focus(): void;
    getElement(): HTMLElement;
    destroy(): void;
}

/** One rendered card and the parts that change. */
interface CardParts
{
    choice: ChoiceCard;
    card: HTMLLabelElement;
    input: HTMLInputElement;
    reasonEl: HTMLElement;
    describedBy: string[];
    tooltip: HelpTooltipHandle | null;
}

// ============================================================================
// HELPERS
// ============================================================================

/** A bare Bootstrap Icons name gets "bi bi-"; a class string is used as given, as in ContextMenu. */
function iconClasses(icon: string): string[]
{
    const trimmed = icon.trim();
    const isClass = /\s/.test(trimmed) || ICON_CLASS_PREFIXES.some((p) => trimmed.startsWith(p));

    return isClass ? trimmed.split(/\s+/) : ["bi", `bi-${trimmed}`];
}

function span(cls: string, text?: string): HTMLElement
{
    const el = document.createElement("span");
    el.className = cls;
    if (text !== undefined) { el.textContent = text; }

    return el;
}

/** C8. A reason is shown through HelpTooltip, which must be loaded. */
function requireHelpTooltip(where: string): NonNullable<typeof window.createHelpTooltip>
{
    const create = window.createHelpTooltip;

    if (typeof create !== "function")
    {
        throw new Error(`${LOG_PREFIX} ${where}: a disabled reason is shown through HelpTooltip. Load `
            + "components/helptooltip/helptooltip.js before giving a reason.");
    }

    return create;
}

// ============================================================================
// IMPLEMENTATION
// ============================================================================

class ChoiceCardsImpl implements ChoiceCardsHandle
{
    private readonly opts: ChoiceCardsOptions;
    private readonly multiple: boolean;
    private readonly id: string;
    private readonly cards: CardParts[] = [];

    private readonly root: HTMLFieldSetElement;
    private readonly list: HTMLElement;
    private readonly errorEl: HTMLElement;

    private disabled: boolean;
    private destroyed = false;

    constructor(container: HTMLElement, opts: ChoiceCardsOptions)
    {
        this.opts = opts;
        this.multiple = opts.multiple === true;
        this.disabled = opts.disabled === true;
        this.id = `${CLS}-${++instanceCount}`;

        // C3. A fieldset names the group; one choice is a radiogroup.
        this.root = document.createElement("fieldset");
        this.root.className = `${CLS} ${CLS}-${opts.layout ?? "list"}`;
        if (opts.cssClass) { this.root.classList.add(...opts.cssClass.split(/\s+/).filter(Boolean)); }
        if (!this.multiple) { this.root.setAttribute("role", "radiogroup"); }
        if (opts.required && !this.multiple) { this.root.setAttribute("aria-required", "true"); }

        const legend = document.createElement("legend");
        legend.className = opts.hideLabel ? "visually-hidden" : `${CLS}-legend`;
        legend.textContent = opts.label;
        if (opts.required)
        {
            const mark = span(`${CLS}-required`, "*");
            mark.setAttribute("aria-hidden", "true");
            legend.appendChild(mark);
        }

        this.list = document.createElement("div");
        this.list.className = `${CLS}-list`;
        if (opts.layout === "grid")
        {
            this.list.style.setProperty("--choicecards-min-width",
                `${opts.minCardWidth ?? DEFAULT_MIN_CARD_WIDTH}px`);
        }

        for (const choice of opts.choices) { this.cards.push(this.buildCard(choice)); }

        this.errorEl = document.createElement("div");
        this.errorEl.className = `${CLS}-error`;
        this.errorEl.id = `${this.id}-error`;
        this.errorEl.hidden = true;

        this.root.append(legend, this.list, this.errorEl);
        container.appendChild(this.root);

        this.applyValue(opts.value ?? []);
        this.renderDisabled();
    }

    // ── Public ──────────────────────────────────────────────────────────

    getValue(): string[]
    {
        return this.cards.filter((c) => c.input.checked).map((c) => c.choice.id);
    }

    /** ADR-134. onChange fires on a change from the program too, but not when the choice stays the same. */
    setValue(value: string[]): void
    {
        checkValue(value, this.opts.choices, this.multiple, "setValue");

        const before = JSON.stringify(this.getValue());

        this.applyValue(value);
        if (JSON.stringify(this.getValue()) !== before) { this.notifyChange(); }
    }

    setChoiceDisabled(id: string, disabled: boolean, reason?: string): void
    {
        const parts = this.cards.find((c) => c.choice.id === id);

        if (!parts)
        {
            throw new Error(`${LOG_PREFIX} setChoiceDisabled: no choice has the id "${id}".`);
        }

        if (disabled && reason) { requireHelpTooltip("setChoiceDisabled"); }

        parts.choice.disabled = disabled;
        parts.choice.disabledReason = disabled ? reason : undefined;
        this.renderCardDisabled(parts);
    }

    setError(message: string | null): void
    {
        const text = message ?? "";

        this.errorEl.textContent = text;
        this.errorEl.hidden = text === "";

        for (const parts of this.cards)
        {
            if (text) { parts.input.setAttribute("aria-invalid", "true"); }
            else { parts.input.removeAttribute("aria-invalid"); }
        }

        this.root.classList.toggle(`${CLS}-invalid`, text !== "");
        if (text) { this.root.setAttribute("aria-describedby", this.errorEl.id); }
        else { this.root.removeAttribute("aria-describedby"); }
    }

    enable(): void
    {
        this.disabled = false;
        this.renderDisabled();
    }

    disable(): void
    {
        this.disabled = true;
        this.renderDisabled();
    }

    focus(): void
    {
        const chosen = this.cards.find((c) => c.input.checked && !c.input.disabled);
        const first = this.cards.find((c) => !c.input.disabled);

        (chosen ?? first)?.input.focus();
    }

    getElement(): HTMLElement
    {
        return this.root;
    }

    destroy(): void
    {
        if (this.destroyed) { return; }

        this.destroyed = true;
        for (const parts of this.cards)
        {
            parts.tooltip?.destroy();
            parts.tooltip = null;
        }
        this.root.remove();
        logDebug("destroyed");
    }

    // ── Cards ───────────────────────────────────────────────────────────

    /** C2, C4. A label wraps a hidden native input, so the whole card is its target. */
    private buildCard(choice: ChoiceCard): CardParts
    {
        const base = `${this.id}-${this.cards.length}`;

        const card = document.createElement("label");
        card.className = `${CLS}-card`;

        const input = document.createElement("input");
        input.type = this.multiple ? "checkbox" : "radio";
        input.className = `${CLS}-input visually-hidden`;
        input.name = this.opts.name ?? `${this.id}-group`;
        input.value = choice.id;
        input.addEventListener("change", () => this.onInputChange());

        const check = span(`${CLS}-check`);
        check.setAttribute("aria-hidden", "true");

        const body = span(`${CLS}-body`);
        const head = span(`${CLS}-head`);

        if (choice.icon)
        {
            const icon = document.createElement("i");
            icon.classList.add(...iconClasses(choice.icon), `${CLS}-icon`);
            icon.setAttribute("aria-hidden", "true");
            head.appendChild(icon);
        }

        const title = span(`${CLS}-title`, choice.title);
        title.id = `${base}-title`;
        head.appendChild(title);
        input.setAttribute("aria-labelledby", title.id);

        if (choice.badge)
        {
            const badge = span(`${CLS}-badge badge text-bg-primary`, choice.badge);
            badge.id = `${base}-badge`;
            head.appendChild(badge);
        }

        body.appendChild(head);

        for (const [key, text] of [["description", choice.description], ["meta", choice.meta]] as const)
        {
            if (!text) { continue; }

            const el = span(`${CLS}-${key}`, text);
            el.id = `${base}-${key}`;
            body.appendChild(el);
        }

        // C4. Read in this order: the description, the badge, then the value line.
        const describedBy = (["description", "badge", "meta"] as const)
            .filter((key) => choice[key])
            .map((key) => `${base}-${key}`);

        const reasonEl = span("visually-hidden");
        reasonEl.id = `${base}-reason`;

        card.append(input, check, body, reasonEl);
        this.list.appendChild(card);

        return { choice: { ...choice }, card, input, reasonEl, describedBy, tooltip: null };
    }

    /** C5. A person's change: the browser has already moved the check, so this reports it. */
    private onInputChange(): void
    {
        for (const parts of this.cards) { parts.card.classList.toggle(`${CLS}-chosen`, parts.input.checked); }

        this.renderRequired();
        this.notifyChange();
    }

    private notifyChange(): void
    {
        const value = this.getValue();

        logDebug("change", value);

        try
        {
            this.opts.onChange?.(value);
        }
        catch (err)
        {
            logError("onChange error:", err);
        }
    }

    private applyValue(value: string[]): void
    {
        const ids = new Set(value);

        for (const parts of this.cards)
        {
            parts.input.checked = ids.has(parts.choice.id);
            parts.card.classList.toggle(`${CLS}-chosen`, parts.input.checked);
        }

        this.renderRequired();
    }

    // ── Rendering ───────────────────────────────────────────────────────

    /** C6. A radio's required is the browser's own; a checkbox group's is "at least one". */
    private renderRequired(): void
    {
        if (!this.opts.required) { return; }

        if (!this.multiple)
        {
            for (const parts of this.cards) { parts.input.required = true; }
            return;
        }

        const none = this.cards.every((c) => !c.input.checked);

        this.cards[0].input.setCustomValidity(none ? REQUIRED_MESSAGE : "");
    }

    private renderDisabled(): void
    {
        this.root.classList.toggle(`${CLS}-disabled`, this.disabled);
        for (const parts of this.cards) { this.renderCardDisabled(parts); }
    }

    /** C8. A disabled card's reason joins its description and shows in a help tooltip. */
    private renderCardDisabled(parts: CardParts): void
    {
        const disabled = this.disabled || parts.choice.disabled === true;
        const reason = parts.choice.disabled ? (parts.choice.disabledReason ?? "") : "";

        logTrace("card disabled", parts.choice.id, disabled, reason);
        parts.input.disabled = disabled;
        parts.card.classList.toggle(`${CLS}-card-disabled`, disabled);
        parts.reasonEl.textContent = reason;

        const ids = [...parts.describedBy, ...(reason ? [parts.reasonEl.id] : [])];

        if (ids.length > 0) { parts.input.setAttribute("aria-describedby", ids.join(" ")); }
        else { parts.input.removeAttribute("aria-describedby"); }

        if (reason === "")
        {
            parts.tooltip?.destroy();
            parts.tooltip = null;
        }
        else if (parts.tooltip)
        {
            parts.tooltip.setText(reason);
        }
        else
        {
            parts.tooltip = requireHelpTooltip("disabledReason")(parts.card, { text: reason, position: "top-right" });
        }
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/** C5. Throws unless the value is an array of choice ids, with at most one unless multiple. */
function checkValue(value: unknown, choices: ChoiceCard[], multiple: boolean, where: string): void
{
    if (value === undefined) { return; }

    if (!Array.isArray(value))
    {
        throw new Error(`${LOG_PREFIX} ${where}: the value is ${JSON.stringify(value)}; pass an array of ids, `
            + "such as [\"team\"], or [] for none.");
    }

    if (!multiple && value.length > 1)
    {
        throw new Error(`${LOG_PREFIX} ${where}: the value has ${value.length} ids; without multiple, `
            + "pass at most one.");
    }

    const unknown = value.find((id) => !choices.some((c) => c.id === id));

    if (unknown !== undefined)
    {
        throw new Error(`${LOG_PREFIX} ${where}: no choice has the id ${JSON.stringify(unknown)}.`);
    }
}

function checkOptions(o: ChoiceCardsOptions): void
{
    if (typeof o.label !== "string" || o.label.trim() === "")
    {
        throw new Error(`${LOG_PREFIX} createChoiceCards: options.label is required. Name the group, such as "Plan"; `
            + "set hideLabel to keep it off screen.");
    }

    if (!Array.isArray(o.choices) || o.choices.length === 0)
    {
        throw new Error(`${LOG_PREFIX} createChoiceCards: options.choices is required. Pass at least one choice.`);
    }

    const ids = o.choices.map((c) => c.id);
    const twice = ids.find((id, i) => ids.indexOf(id) !== i);

    if (twice !== undefined)
    {
        throw new Error(`${LOG_PREFIX} createChoiceCards: the id "${twice}" is used twice. `
            + "Give each choice its own id.");
    }

    if (o.layout !== undefined && !(LAYOUTS as readonly string[]).includes(o.layout))
    {
        throw new Error(`${LOG_PREFIX} createChoiceCards: layout is "${String(o.layout)}"; `
            + `use one of ${LAYOUTS.join(", ")}.`);
    }

    checkValue(o.value, o.choices, o.multiple === true, "createChoiceCards");

    if (o.choices.some((c) => c.disabled && c.disabledReason)) { requireHelpTooltip("createChoiceCards"); }
}

/**
 * Creates ChoiceCards in the element with the given id.
 *
 * @param containerId - The id of the element to render into.
 * @param options - The label, the choices, the value and the callback.
 * @returns The group's handle.
 */
export function createChoiceCards(containerId: string, options: ChoiceCardsOptions): ChoiceCardsHandle
{
    const container = document.getElementById(containerId);

    if (!container)
    {
        throw new Error(`${LOG_PREFIX} createChoiceCards: container "${containerId}" was not found. `
            + "Insert the element before creating the cards.");
    }

    checkOptions(options);

    const impl = new ChoiceCardsImpl(container, options);

    return {
        getValue: () => impl.getValue(),
        setValue: (value) => impl.setValue(value),
        setChoiceDisabled: (id, disabled, reason) => impl.setChoiceDisabled(id, disabled, reason),
        setError: (message) => impl.setError(message),
        enable: () => impl.enable(),
        disable: () => impl.disable(),
        focus: () => impl.focus(),
        getElement: () => impl.getElement(),
        destroy: () => impl.destroy(),
    };
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createChoiceCards = createChoiceCards;
