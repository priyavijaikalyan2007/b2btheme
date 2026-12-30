/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: SplitButton
 * 📜 PURPOSE: A standalone button in two parts: the main part runs the
 *    default action, and the arrow part opens a ContextMenu of related
 *    actions and checkbox options (specs/splitbutton.prd.md,
 *    MASTER_COMPONENT_LIST.md 31.2.2).
 * 🔗 RELATES: [[ContextMenu]], [[Toolbar]], [[Ribbon]]
 * ⚡ FLOW: [main part] -> [onAction(primary, options)]
 *          [arrow part] -> [ContextMenu] -> [onAction(id, options)]
 *                                        -> [rememberLast: onPrimaryChange]
 * 🔒 SECURITY: No innerHTML. Labels are set as text; icon classes go
 *    through classList.
 * ----------------------------------------------------------------------------
 */

import type { ContextMenu, ContextMenuItem } from "../contextmenu/contextmenu";

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[SplitButton]";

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

const CLS = "splitbutton";

const VARIANTS = [
    "primary", "secondary", "success", "danger", "warning", "info", "light", "dark",
    "outline-primary", "outline-secondary", "outline-success", "outline-danger",
    "outline-warning", "outline-info", "outline-light", "outline-dark",
] as const;

/** The gap, in pixels, between the button and the menu below it. */
const MENU_GAP = 2;

/** Class prefixes taken as given, as ContextMenu takes them (docs/ICON_PACKS.md). */
const ICON_CLASS_PREFIXES = ["bi-", "fluent-ui-", "fluent-emoji-", "aws-", "azure-", "gcp-", "outcrop-"];

/** Menu item ids are prefixed, so an action and an option may share an id. */
const ACTION_ITEM = "action:";
const OPTION_ITEM = "option:";

// ============================================================================
// INTERFACES
// ============================================================================

/** One action: on the main part, or in the menu. */
export interface SplitButtonAction
{
    /** Unique among the actions. */
    id: string;
    /** The text on the main part, or in the menu. */
    label: string;
    /** A Bootstrap Icons name, such as "save", or icon classes, as ContextMenu takes them. */
    icon?: string;
    /** Greyed in the menu; on the main part it disables the main part. */
    disabled?: boolean;
    /** Red in the menu, for an action that deletes or discards. */
    danger?: boolean;
}

/** One checkbox in the menu, passed to every action. */
export interface SplitButtonOption
{
    /** Unique among the options. */
    id: string;
    /** The text in the menu. */
    label: string;
    /** On at the start. */
    checked?: boolean;
}

/** Bootstrap's button colors. */
export type SplitButtonVariant = typeof VARIANTS[number];

/** Options for createSplitButton (specs/splitbutton.prd.md section 3). */
export interface SplitButtonOptions
{
    /** The actions. The first is on the main part unless primary names another. */
    actions: SplitButtonAction[];

    /** The id of the action on the main part. Default: the first action. */
    primary?: string;

    /** An action picked from the menu becomes the main part's action. */
    rememberLast?: boolean;

    /** Checkbox items after the actions; each action receives the ones that are on. */
    options?: SplitButtonOption[];

    /** Bootstrap's button color. Default "primary". */
    variant?: SplitButtonVariant;

    /** Bootstrap size. Default "default". */
    size?: "sm" | "default" | "lg";

    /** Disables both parts. */
    disabled?: boolean;

    /** Disables the main part only. */
    primaryDisabled?: boolean;

    /** Disables the arrow part only. */
    menuDisabled?: boolean;

    /** The arrow part's name for a screen reader. Default "More actions". */
    menuLabel?: string;

    /** More CSS classes for the root element. */
    cssClass?: string;

    /** Fires for each action, from the main part or the menu, with the options that are on. */
    onAction?: (id: string, options: Record<string, boolean>) => void;

    /** Fires when the main part's action changes. */
    onPrimaryChange?: (id: string) => void;

    /** Fires when an option is turned on or off. */
    onOptionChange?: (id: string, checked: boolean) => void;
}

/** The handle createSplitButton returns. */
export interface SplitButtonHandle
{
    /** The id of the action on the main part. */
    getPrimary(): string;
    /** Puts an action on the main part. Throws on an unknown id. */
    setPrimary(id: string): void;
    /** Each option's id and whether it is on. */
    getOptions(): Record<string, boolean>;
    /** Turns an option on or off. Throws on an unknown id. */
    setOption(id: string, checked: boolean): void;
    /** Disables or enables one action. Throws on an unknown id. */
    setActionDisabled(id: string, disabled: boolean): void;
    setPrimaryDisabled(disabled: boolean): void;
    setMenuDisabled(disabled: boolean): void;
    enable(): void;
    disable(): void;
    openMenu(): void;
    closeMenu(): void;
    isMenuOpen(): boolean;
    /** Focuses the main part. */
    focus(): void;
    getElement(): HTMLElement;
    destroy(): void;

    /** The surface contract: SplitButton has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "action": { id, options }. Returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** { primary, options }: the main part's action and each option. */
    getState(): Record<string, unknown>;
    /** Applies state.primary and state.options when present. */
    setState(state: Record<string, unknown>): void;
}

// ============================================================================
// HELPERS
// ============================================================================

/** Invokes a host callback, and logs what it throws. */
function safeCallback<T extends unknown[]>(fn: ((...a: T) => void) | undefined, ...args: T): void
{
    if (!fn) { return; }

    try
    {
        fn(...args);
    }
    catch (err)
    {
        logError("callback error:", err);
    }
}

/** A bare Bootstrap Icons name gets "bi bi-"; a class string is used as given, as in ContextMenu. */
function iconClasses(icon: string): string[]
{
    const trimmed = icon.trim();
    const isClass = /\s/.test(trimmed) || ICON_CLASS_PREFIXES.some((p) => trimmed.startsWith(p));

    return isClass ? trimmed.split(/\s+/) : ["bi", `bi-${trimmed}`];
}

/** The ids that appear more than once. */
function duplicates(ids: string[]): string[]
{
    return ids.filter((id, i) => ids.indexOf(id) !== i);
}

// ============================================================================
// IMPLEMENTATION
// ============================================================================

class SplitButtonImpl implements SplitButtonHandle
{
    private readonly opts: SplitButtonOptions;
    private readonly actions: SplitButtonAction[];
    private readonly options: Map<string, SplitButtonOption>;
    private readonly handlers = new Set<(payload: unknown) => void>();

    private readonly root: HTMLElement;
    private readonly mainBtn: HTMLButtonElement;
    private readonly toggleBtn: HTMLButtonElement;

    private primary: string;
    private disabled: boolean;
    private primaryDisabled: boolean;
    private menuDisabled: boolean;
    private menu: ContextMenu | null = null;
    private pressWhileOpen = false;
    private destroyed = false;

    constructor(container: HTMLElement, opts: SplitButtonOptions)
    {
        this.opts = opts;
        this.actions = opts.actions.map((a) => ({ ...a }));
        this.options = new Map((opts.options ?? []).map((o) => [o.id, { ...o, checked: o.checked === true }]));
        this.primary = opts.primary ?? this.actions[0].id;
        this.disabled = opts.disabled === true;
        this.primaryDisabled = opts.primaryDisabled === true;
        this.menuDisabled = opts.menuDisabled === true;

        const variant = opts.variant ?? "primary";

        this.root = document.createElement("div");
        this.root.className = `${CLS} btn-group`;
        this.root.setAttribute("role", "group");
        if (opts.size === "sm" || opts.size === "lg") { this.root.classList.add(`btn-group-${opts.size}`); }
        if (opts.cssClass) { this.root.classList.add(...opts.cssClass.split(/\s+/).filter(Boolean)); }

        this.mainBtn = document.createElement("button");
        this.mainBtn.type = "button";
        this.mainBtn.className = `${CLS}-main btn btn-${variant}`;
        this.mainBtn.addEventListener("click", () => this.runAction(this.primary));
        this.mainBtn.addEventListener("keydown", (e) => this.onMainKeyDown(e));

        this.toggleBtn = document.createElement("button");
        this.toggleBtn.type = "button";
        this.toggleBtn.className = `${CLS}-toggle btn btn-${variant} dropdown-toggle dropdown-toggle-split`;
        this.toggleBtn.setAttribute("aria-haspopup", "menu");
        this.toggleBtn.setAttribute("aria-expanded", "false");
        this.toggleBtn.setAttribute("aria-label", opts.menuLabel ?? "More actions");
        this.toggleBtn.addEventListener("pointerdown", () =>
        {
            // ContextMenu closes on any press outside it, this one too, before the click arrives.
            this.pressWhileOpen = this.isMenuOpen();
        });
        this.toggleBtn.addEventListener("click", () => this.onToggleClick());
        this.toggleBtn.addEventListener("keydown", (e) => this.onToggleKeyDown(e));

        this.root.append(this.mainBtn, this.toggleBtn);
        container.appendChild(this.root);
        this.render();
    }

    // ── Public ──────────────────────────────────────────────────────────

    getPrimary(): string
    {
        return this.primary;
    }

    setPrimary(id: string): void
    {
        this.actionOf(id, "setPrimary");
        this.changePrimary(id);
    }

    getOptions(): Record<string, boolean>
    {
        return Object.fromEntries([...this.options.values()].map((o) => [o.id, o.checked === true]));
    }

    setOption(id: string, checked: boolean): void
    {
        const option = this.options.get(id);

        if (!option)
        {
            throw new Error(`${LOG_PREFIX} setOption: no option has the id "${id}".`);
        }

        if (option.checked === checked) { return; }

        option.checked = checked;
        safeCallback(this.opts.onOptionChange, id, checked);
    }

    setActionDisabled(id: string, disabled: boolean): void
    {
        this.actionOf(id, "setActionDisabled").disabled = disabled;
        this.render();
    }

    setPrimaryDisabled(disabled: boolean): void
    {
        this.primaryDisabled = disabled;
        this.render();
    }

    setMenuDisabled(disabled: boolean): void
    {
        this.menuDisabled = disabled;
        this.render();
    }

    enable(): void
    {
        this.disabled = false;
        this.render();
    }

    disable(): void
    {
        this.disabled = true;
        this.render();
    }

    openMenu(): void
    {
        if (this.menu || this.destroyed || this.disabled || this.menuDisabled) { return; }

        const create = window.createContextMenu;

        if (!create)
        {
            throw new Error(`${LOG_PREFIX} openMenu: ContextMenu is not loaded. Load `
                + "components/contextmenu/contextmenu.js before using the split button.");
        }

        const rect = this.root.getBoundingClientRect();

        this.menu = create({
            items: this.menuItems(),
            x: rect.left,
            y: rect.bottom + MENU_GAP,
            onClose: () => this.onMenuClosed(),
        });
        this.toggleBtn.setAttribute("aria-expanded", "true");
        logTrace("menu opened");
    }

    closeMenu(): void
    {
        this.menu?.close();
    }

    isMenuOpen(): boolean
    {
        return this.menu !== null;
    }

    focus(): void
    {
        this.mainBtn.focus();
    }

    getElement(): HTMLElement
    {
        return this.root;
    }

    destroy(): void
    {
        if (this.destroyed) { return; }

        this.destroyed = true;
        this.menu?.destroy();
        this.menu = null;
        this.handlers.clear();
        this.root.remove();
        logDebug("destroyed");
    }

    // ── Surface contract (S10) ──────────────────────────────────────────

    setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): SplitButton has no data slots. `
            + "Use setPrimary(), setOption() or setActionDisabled().");
    }

    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "action")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the only channel is "action".`);
        }

        this.handlers.add(handler);

        return () => { this.handlers.delete(handler); };
    }

    getState(): Record<string, unknown>
    {
        return { primary: this.primary, options: this.getOptions() };
    }

    setState(state: Record<string, unknown>): void
    {
        if (typeof state.primary === "string") { this.setPrimary(state.primary); }

        const options = state.options;

        if (options && typeof options === "object")
        {
            for (const [id, checked] of Object.entries(options as Record<string, unknown>))
            {
                if (typeof checked === "boolean") { this.setOption(id, checked); }
            }
        }
    }

    // ── Actions ─────────────────────────────────────────────────────────

    private actionOf(id: string, where: string): SplitButtonAction
    {
        const action = this.actions.find((a) => a.id === id);

        if (!action)
        {
            throw new Error(`${LOG_PREFIX} ${where}: no action has the id "${id}".`);
        }

        return action;
    }

    /** S6. The main part and a menu pick both come here. */
    private runAction(id: string): void
    {
        const action = this.actionOf(id, "runAction");

        if (action.disabled || this.disabled) { return; }

        const options = this.getOptions();

        logDebug("action", id, options);
        safeCallback(this.opts.onAction, id, options);

        for (const handler of [...this.handlers])
        {
            try
            {
                handler({ id, options: { ...options } });
            }
            catch (err)
            {
                logError("action handler error:", err);
            }
        }
    }

    /** S4. A menu pick runs its action, and with rememberLast becomes the main part's action. */
    private pick(id: string): void
    {
        this.runAction(id);

        if (this.opts.rememberLast && !this.destroyed) { this.changePrimary(id); }
    }

    private changePrimary(id: string): void
    {
        if (id === this.primary) { return; }

        this.primary = id;
        this.render();
        safeCallback(this.opts.onPrimaryChange, id);
    }

    private toggleOption(id: string): void
    {
        const option = this.options.get(id);

        if (option) { this.setOption(id, option.checked !== true); }
    }

    // ── Menu ────────────────────────────────────────────────────────────

    /** S3, S4, S5. The actions, then a separator and the options. */
    private menuItems(): ContextMenuItem[]
    {
        const remember = this.opts.rememberLast === true;
        const actions = remember ? this.actions : this.actions.filter((a) => a.id !== this.primary);

        const items: ContextMenuItem[] = actions.map((a) => ({
            id: `${ACTION_ITEM}${a.id}`,
            label: a.label,
            ...(a.icon ? { icon: a.icon } : {}),
            ...(a.disabled ? { disabled: true } : {}),
            ...(a.danger ? { danger: true } : {}),
            ...(remember && a.id === this.primary ? { active: true } : {}),
            onClick: () => this.pick(a.id),
        }));

        if (this.options.size > 0)
        {
            if (items.length > 0) { items.push({ id: "separator", label: "", type: "separator" }); }

            for (const o of this.options.values())
            {
                items.push({
                    id: `${OPTION_ITEM}${o.id}`,
                    label: o.label,
                    checked: o.checked === true,
                    onClick: () => this.toggleOption(o.id),
                });
            }
        }

        return items;
    }

    /** S8. The focus comes back to the arrow part, unless the action moved it somewhere. */
    private onMenuClosed(): void
    {
        this.menu = null;
        this.toggleBtn.setAttribute("aria-expanded", "false");

        const active = document.activeElement;

        if (!this.destroyed && (active === null || active === document.body)) { this.toggleBtn.focus(); }
    }

    // ── Input ───────────────────────────────────────────────────────────

    private onToggleClick(): void
    {
        // A press on the arrow part while the menu was open closes it, and the click must not open it again.
        if (this.pressWhileOpen)
        {
            this.pressWhileOpen = false;
            return;
        }

        this.openMenu();
    }

    private onToggleKeyDown(e: KeyboardEvent): void
    {
        if (typeof e.key !== "string") { return; }

        if (e.key === "ArrowDown")
        {
            this.openFromKey(e);
        }
    }

    private onMainKeyDown(e: KeyboardEvent): void
    {
        if (typeof e.key !== "string") { return; }

        if (e.key === "ArrowDown" && e.altKey)
        {
            this.openFromKey(e);
        }
    }

    /**
     * The open menu listens for keys on the document at once, so the key that
     * opened it must stop here, or it would also move the focus to the second item.
     */
    private openFromKey(e: KeyboardEvent): void
    {
        e.preventDefault();
        e.stopPropagation();
        this.openMenu();
    }

    // ── Rendering ───────────────────────────────────────────────────────

    private render(): void
    {
        const action = this.actionOf(this.primary, "render");

        this.mainBtn.replaceChildren();

        if (action.icon)
        {
            const icon = document.createElement("i");
            icon.classList.add(...iconClasses(action.icon), `${CLS}-icon`);
            icon.setAttribute("aria-hidden", "true");
            this.mainBtn.appendChild(icon);
        }

        const label = document.createElement("span");
        label.className = `${CLS}-label`;
        label.textContent = action.label;
        this.mainBtn.appendChild(label);

        this.mainBtn.disabled = this.disabled || this.primaryDisabled || action.disabled === true;
        this.toggleBtn.disabled = this.disabled || this.menuDisabled;

        if (this.toggleBtn.disabled) { this.closeMenu(); }
    }
}

// ============================================================================
// FACTORY
// ============================================================================

function checkOptions(o: SplitButtonOptions): void
{
    if (!Array.isArray(o.actions) || o.actions.length === 0)
    {
        throw new Error(`${LOG_PREFIX} createSplitButton: options.actions is required. Pass at least one action.`);
    }

    const options = o.options ?? [];

    if (o.actions.length < 2 && options.length === 0)
    {
        throw new Error(`${LOG_PREFIX} createSplitButton: the menu would be empty. Pass a second action or an `
            + "option, or use a plain button.");
    }

    const twice = [...duplicates(o.actions.map((a) => a.id)), ...duplicates(options.map((x) => x.id))];

    if (twice.length > 0)
    {
        throw new Error(`${LOG_PREFIX} createSplitButton: the id "${twice[0]}" is used twice. `
            + "Give each action, and each option, its own id.");
    }

    if (o.primary !== undefined && !o.actions.some((a) => a.id === o.primary))
    {
        throw new Error(`${LOG_PREFIX} createSplitButton: primary is "${o.primary}", which names no action.`);
    }

    if (o.variant !== undefined && !(VARIANTS as readonly string[]).includes(o.variant))
    {
        throw new Error(`${LOG_PREFIX} createSplitButton: variant is "${String(o.variant)}"; `
            + `use one of ${VARIANTS.join(", ")}.`);
    }
}

/**
 * Creates a SplitButton in the element with the given id. ContextMenu must be loaded.
 *
 * @param containerId - The id of the element to render into.
 * @param options - The actions, the options and the callbacks.
 * @returns The button's handle.
 */
export function createSplitButton(containerId: string, options: SplitButtonOptions): SplitButtonHandle
{
    const container = document.getElementById(containerId);

    if (!container)
    {
        throw new Error(`${LOG_PREFIX} createSplitButton: container "${containerId}" was not found. `
            + "Insert the element before creating the button.");
    }

    // S2. The menu is a ContextMenu; a page without it would fail on the first press, not here.
    if (typeof window.createContextMenu !== "function")
    {
        throw new Error(`${LOG_PREFIX} createSplitButton: the menu needs ContextMenu. Load `
            + "components/contextmenu/contextmenu.js before creating the button.");
    }

    checkOptions(options);

    const impl = new SplitButtonImpl(container, options);

    return {
        getPrimary: () => impl.getPrimary(),
        setPrimary: (id) => impl.setPrimary(id),
        getOptions: () => impl.getOptions(),
        setOption: (id, checked) => impl.setOption(id, checked),
        setActionDisabled: (id, disabled) => impl.setActionDisabled(id, disabled),
        setPrimaryDisabled: (d) => impl.setPrimaryDisabled(d),
        setMenuDisabled: (d) => impl.setMenuDisabled(d),
        enable: () => impl.enable(),
        disable: () => impl.disable(),
        openMenu: () => impl.openMenu(),
        closeMenu: () => impl.closeMenu(),
        isMenuOpen: () => impl.isMenuOpen(),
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

window.createSplitButton = createSplitButton;
