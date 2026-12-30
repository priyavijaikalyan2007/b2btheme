/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: RichButton
 * 📜 PURPOSE: A button with a label, a description of up to two lines and
 *    optional icons, beside the text for a list or above it for a tile
 *    (specs/richbutton.prd.md, MASTER_COMPONENT_LIST.md 31.2.1).
 * 🔗 RELATES: [[HelpTooltip]], [[EmptyState]], [[ChoiceCards]]
 * ⚡ FLOW: [press] -> [onClick(event)] -> ["press" channel]
 *          [disabled with a reason] -> [HelpTooltip on the root]
 * 🔒 SECURITY: No innerHTML. Text is set as text; icon classes go through
 *    classList; href must be http, https or relative.
 * ----------------------------------------------------------------------------
 */

import type { HelpTooltipHandle } from "../helptooltip/helptooltip";

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[RichButton]";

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

const CLS = "richbutton";

const LAYOUTS = ["horizontal", "vertical"] as const;
const VARIANTS = ["default", "primary"] as const;

/** Class prefixes taken as given, as ContextMenu takes them (docs/ICON_PACKS.md). */
const ICON_CLASS_PREFIXES = ["bi-", "fluent-ui-", "fluent-emoji-", "aws-", "azure-", "gcp-", "outcrop-"];

/** Gives each instance's description and reason elements their own ids. */
let instanceCount = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** Options for createRichButton (specs/richbutton.prd.md section 3). */
export interface RichButtonOptions
{
    /** The action's name, on one line. */
    label: string;

    /** What the action does, up to two lines on screen; a screen reader reads all of it. */
    description?: string;

    /** An icon before the text: a Bootstrap Icons name, such as "upload", or icon classes. */
    icon?: string;

    /** An icon after the text, such as "chevron-right" for an action that goes somewhere. */
    trailingIcon?: string;

    /** The icon beside the text, for a list, or above it, for a tile. Default "horizontal". */
    layout?: "horizontal" | "vertical";

    /** A bordered surface, or the same with the accent color, for the recommended action. Default "default". */
    variant?: "default" | "primary";

    /** Stretches the button to the width of its container. */
    fullWidth?: boolean;

    /** Stretches the button to the height of its container, so a grid of them has even rows. */
    fullHeight?: boolean;

    /** Makes the button a link to this address: http, https or relative. */
    href?: string;

    /** The button cannot be pressed, and stays in the tab order. */
    disabled?: boolean;

    /** Why the button is disabled, read by a screen reader and shown in a help tooltip. Needs HelpTooltip. */
    disabledReason?: string;

    /** More CSS classes for the root element. */
    cssClass?: string;

    /** Fires on a press, before a link is followed. */
    onClick?: (event: MouseEvent) => void;
}

/** The handle createRichButton returns. */
export interface RichButtonHandle
{
    setLabel(label: string): void;
    setDescription(description: string): void;
    enable(): void;
    /** Disables the button, with an optional reason, which needs HelpTooltip. */
    disable(reason?: string): void;
    isDisabled(): boolean;
    focus(): void;
    getElement(): HTMLElement;
    destroy(): void;

    /** The surface contract: RichButton has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "press", with an empty record. Returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** RichButton keeps no view state, so this is an empty record. */
    getState(): Record<string, unknown>;
    /** RichButton keeps no view state, so this does nothing. */
    setState(state: Record<string, unknown>): void;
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

/** True for an http, https or relative address; false for javascript:, data: and the rest. */
function isSafeHref(href: string): boolean
{
    try
    {
        const url = new URL(href, location.href);

        return url.protocol === "http:" || url.protocol === "https:";
    }
    catch
    {
        return false;
    }
}

function iconElement(icon: string, cls: string): HTMLElement
{
    const el = document.createElement("i");
    el.classList.add(...iconClasses(icon), cls);
    el.setAttribute("aria-hidden", "true");

    return el;
}

/** R9. A reason is shown through HelpTooltip, which must be loaded. */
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

class RichButtonImpl implements RichButtonHandle
{
    private readonly opts: RichButtonOptions;
    private readonly handlers = new Set<(payload: unknown) => void>();

    private readonly root: HTMLElement;
    private readonly control: HTMLButtonElement | HTMLAnchorElement;
    private readonly labelEl: HTMLElement;
    private readonly descEl: HTMLElement;
    private readonly reasonEl: HTMLElement;

    private disabled: boolean;
    private reason: string;
    private tooltip: HelpTooltipHandle | null = null;
    private destroyed = false;

    constructor(container: HTMLElement, opts: RichButtonOptions)
    {
        this.opts = opts;
        this.disabled = opts.disabled === true;
        this.reason = opts.disabledReason ?? "";

        const id = `${CLS}-${++instanceCount}`;

        this.root = document.createElement("div");
        this.root.className = `${CLS} ${CLS}-${opts.layout ?? "horizontal"} ${CLS}-${opts.variant ?? "default"}`;
        if (opts.fullWidth) { this.root.classList.add(`${CLS}-full-width`); }
        if (opts.fullHeight) { this.root.classList.add(`${CLS}-full-height`); }
        if (opts.cssClass) { this.root.classList.add(...opts.cssClass.split(/\s+/).filter(Boolean)); }

        this.control = opts.href === undefined ? this.buildButton() : document.createElement("a");
        this.control.classList.add(`${CLS}-control`);
        this.control.addEventListener("click", (e) => this.onClick(e as MouseEvent));

        if (opts.icon) { this.control.appendChild(iconElement(opts.icon, `${CLS}-icon`)); }

        const text = document.createElement("span");
        text.className = `${CLS}-text`;

        this.labelEl = document.createElement("span");
        this.labelEl.className = `${CLS}-label`;
        this.labelEl.id = `${id}-label`;

        // R2. Cut on screen only; the element holds the whole text for aria-describedby.
        this.descEl = document.createElement("span");
        this.descEl.className = `${CLS}-description`;
        this.descEl.id = `${id}-description`;

        text.append(this.labelEl, this.descEl);
        this.control.appendChild(text);

        if (opts.trailingIcon) { this.control.appendChild(iconElement(opts.trailingIcon, `${CLS}-trailing`)); }

        this.control.setAttribute("aria-labelledby", this.labelEl.id);

        this.reasonEl = document.createElement("span");
        this.reasonEl.className = "visually-hidden";
        this.reasonEl.id = `${id}-reason`;

        this.root.append(this.control, this.reasonEl);
        container.appendChild(this.root);

        this.renderText(opts.label, opts.description ?? "");
        this.renderDisabled();
    }

    // ── Public ──────────────────────────────────────────────────────────

    setLabel(label: string): void
    {
        checkLabel(label, "setLabel");
        this.renderText(label, this.descEl.textContent ?? "");
    }

    setDescription(description: string): void
    {
        this.renderText(this.labelEl.textContent ?? "", description);
    }

    enable(): void
    {
        this.disabled = false;
        this.reason = "";
        this.renderDisabled();
    }

    disable(reason?: string): void
    {
        if (reason) { requireHelpTooltip("disable"); }

        this.disabled = true;
        this.reason = reason ?? "";
        this.renderDisabled();
    }

    isDisabled(): boolean
    {
        return this.disabled;
    }

    focus(): void
    {
        this.control.focus();
    }

    getElement(): HTMLElement
    {
        return this.root;
    }

    destroy(): void
    {
        if (this.destroyed) { return; }

        this.destroyed = true;
        this.tooltip?.destroy();
        this.tooltip = null;
        this.handlers.clear();
        this.root.remove();
        logDebug("destroyed");
    }

    // ── Surface contract (R10) ──────────────────────────────────────────

    setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): RichButton has no data slots. `
            + "Use setLabel() or setDescription().");
    }

    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "press")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the only channel is "press".`);
        }

        this.handlers.add(handler);

        return () => { this.handlers.delete(handler); };
    }

    getState(): Record<string, unknown>
    {
        return {};
    }

    setState(_state: Record<string, unknown>): void
    {
        // No view state to restore.
    }

    // ── Input ───────────────────────────────────────────────────────────

    private buildButton(): HTMLButtonElement
    {
        const button = document.createElement("button");
        button.type = "button";

        return button;
    }

    /** R7, R8. A press runs onClick and the press channel; a disabled press does nothing, not even a link. */
    private onClick(e: MouseEvent): void
    {
        if (this.disabled)
        {
            e.preventDefault();
            return;
        }

        this.press(e);
    }

    private press(e: MouseEvent): void
    {
        logDebug("press");

        try
        {
            this.opts.onClick?.(e);
        }
        catch (err)
        {
            logError("onClick error:", err);
        }

        for (const handler of [...this.handlers])
        {
            try
            {
                handler({});
            }
            catch (err)
            {
                logError("press handler error:", err);
            }
        }
    }

    // ── Rendering ───────────────────────────────────────────────────────

    private renderText(label: string, description: string): void
    {
        this.labelEl.textContent = label;
        this.descEl.textContent = description;
        this.descEl.hidden = description === "";

        // R2. A pointer user can read a cut text in full.
        this.control.title = description ? `${label}\n${description}` : label;
        this.renderDescribedBy();
    }

    /** R8, R9. aria-disabled keeps the button in the tab order, so its reason can be read. */
    private renderDisabled(): void
    {
        logTrace("disabled", this.disabled, this.reason);
        this.root.classList.toggle(`${CLS}-disabled`, this.disabled);

        if (this.disabled) { this.control.setAttribute("aria-disabled", "true"); }
        else { this.control.removeAttribute("aria-disabled"); }

        if (this.control instanceof HTMLAnchorElement)
        {
            if (this.disabled) { this.control.removeAttribute("href"); }
            else { this.control.href = this.opts.href!; }

            // A link with no href leaves the tab order and is no longer a link, so a disabled one keeps both.
            if (this.disabled)
            {
                this.control.tabIndex = 0;
                this.control.setAttribute("role", "link");
            }
            else
            {
                this.control.removeAttribute("tabindex");
                this.control.removeAttribute("role");
            }
        }

        const reason = this.disabled ? this.reason : "";

        this.reasonEl.textContent = reason;
        this.renderTooltip(reason);
        this.renderDescribedBy();
    }

    private renderTooltip(reason: string): void
    {
        if (reason === "")
        {
            this.tooltip?.destroy();
            this.tooltip = null;
            return;
        }

        if (this.tooltip)
        {
            this.tooltip.setText(reason);
            return;
        }

        this.tooltip = requireHelpTooltip("disabledReason")(this.root, { text: reason, position: "top-right" });
    }

    private renderDescribedBy(): void
    {
        const ids = [
            ...(this.descEl.textContent ? [this.descEl.id] : []),
            ...(this.reasonEl.textContent ? [this.reasonEl.id] : []),
        ];

        if (ids.length > 0) { this.control.setAttribute("aria-describedby", ids.join(" ")); }
        else { this.control.removeAttribute("aria-describedby"); }
    }
}

// ============================================================================
// FACTORY
// ============================================================================

function checkLabel(label: unknown, where: string): void
{
    if (typeof label !== "string" || label.trim() === "")
    {
        throw new Error(`${LOG_PREFIX} ${where}: the label is required. Name the action, such as "Import from CSV".`);
    }
}

function checkOptions(o: RichButtonOptions): void
{
    checkLabel(o.label, "createRichButton");

    if (o.layout !== undefined && !(LAYOUTS as readonly string[]).includes(o.layout))
    {
        throw new Error(`${LOG_PREFIX} createRichButton: layout is "${String(o.layout)}"; `
            + `use one of ${LAYOUTS.join(", ")}.`);
    }

    if (o.variant !== undefined && !(VARIANTS as readonly string[]).includes(o.variant))
    {
        throw new Error(`${LOG_PREFIX} createRichButton: variant is "${String(o.variant)}"; `
            + `use one of ${VARIANTS.join(", ")}.`);
    }

    if (o.href !== undefined && !isSafeHref(o.href))
    {
        throw new Error(`${LOG_PREFIX} createRichButton: href "${o.href}" is not an http, https or relative `
            + "address.");
    }

    if (o.disabledReason) { requireHelpTooltip("createRichButton"); }
}

/**
 * Creates a RichButton in the element with the given id.
 *
 * @param containerId - The id of the element to render into.
 * @param options - The label, the description, the icons and the callback.
 * @returns The button's handle.
 */
export function createRichButton(containerId: string, options: RichButtonOptions): RichButtonHandle
{
    const container = document.getElementById(containerId);

    if (!container)
    {
        throw new Error(`${LOG_PREFIX} createRichButton: container "${containerId}" was not found. `
            + "Insert the element before creating the button.");
    }

    checkOptions(options);

    const impl = new RichButtonImpl(container, options);

    return {
        setLabel: (label) => impl.setLabel(label),
        setDescription: (description) => impl.setDescription(description),
        enable: () => impl.enable(),
        disable: (reason) => impl.disable(reason),
        isDisabled: () => impl.isDisabled(),
        focus: () => impl.focus(),
        getElement: () => impl.getElement(),
        destroy: () => impl.destroy(),
        setData: (slot, value) => impl.setData(slot, value),
        on: (channel, handler) => impl.on(channel, handler),
        getState: () => impl.getState(),
        setState: (state) => impl.setState(state),
    };
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createRichButton = createRichButton;
