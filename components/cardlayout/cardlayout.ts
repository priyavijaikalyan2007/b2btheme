/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: CardLayout
 * 📜 PURPOSE: Indexed-stack layout container. Stacks all children in the same
 *    space but displays only one at a time. Supports animated transitions
 *    (fade, slide) and lazy loading.
 * 🔗 RELATES: [[EnterpriseTheme]], [[LayoutContainers]], [[LayerLayout]]
 * ⚡ FLOW: [Consumer App] -> [createCardLayout()] -> [CSS absolute stack]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// 1. TYPES AND INTERFACES
// ============================================================================

/** Per-card configuration. */
export interface CardConfig
{
    /** Unique key for this card. */
    key: string;

    /** Child element or component. */
    child: HTMLElement | any;

    /** If true, defer DOM creation until first activation. */
    lazyLoad?: boolean;
}

/** Configuration options for CardLayout. */
export interface CardLayoutOptions
{
    /** Custom element ID. Auto-generated if omitted. */
    id?: string;

    /** Key of the initially active card. */
    activeKey?: string;

    /** Initial cards. */
    cards?: CardConfig[];

    /** Container sizing strategy. Default: "active". */
    sizing?: "largest" | "active" | "fixed";

    /** Transition type. Default: "none". */
    transition?: "none" | "fade" | "slide-left" | "slide-up";

    /** Transition duration in ms. Default: 200. */
    transitionDuration?: number;

    /** If true, inactive cards retain their state. Default: true. */
    preserveState?: boolean;

    /** Container padding (CSS value). */
    padding?: string;

    /** Additional CSS classes on root element. */
    cssClass?: string;

    /** Height CSS value. */
    height?: string;

    /** Width CSS value. */
    width?: string;

    /** Fired on any layout change event. */
    onLayoutChange?: (state: CardLayoutState) => void;

    /** Override default key combos. Keys are action names, values are
     *  combo strings like "ArrowRight" or "Ctrl+ArrowRight". */
    keyBindings?: Partial<Record<string, string>>;
}

/** Serialisable layout state snapshot. */
export interface CardLayoutState
{
    activeKey: string | null;
    cardCount: number;
}

// ============================================================================
// 2. CONSTANTS
// ============================================================================

const LOG_PREFIX = "[CardLayout]";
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

let instanceCounter = 0;

const DEFAULT_DURATION = 200;

/** Default keyboard bindings per KEYBOARD.md §3 (Data Views). */
const DEFAULT_KEY_BINDINGS: Record<string, string> = {
    "nextCard": "ArrowRight",
    "prevCard": "ArrowLeft",
};

// ============================================================================
// 3. DOM HELPERS
// ============================================================================

function createElement(
    tag: string, classes: string[]
): HTMLElement
{
    const el = document.createElement(tag);

    for (const cls of classes)
    {
        if (cls) { el.classList.add(cls); }
    }

    return el;
}

function setAttr(
    el: HTMLElement, name: string, value: string
): void
{
    el.setAttribute(name, value);
}

// ============================================================================
// 4. INTERNAL TRACKING TYPES
// ============================================================================

interface CardEntry
{
    config: CardConfig;
    wrapper: HTMLElement;
    mounted: boolean;
}

// ============================================================================
// 5. CARDLAYOUT CLASS
// ============================================================================

/**
 * The CardLayout surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here. Adding
 * one to the class does NOT add it here, which is the point — a new
 * method is API when somebody writes it into this interface.
 */
export interface CardLayoutHandle
{
    show(container?: HTMLElement | string): void;
    hide(): void;
    destroy(): void;
    getRootElement(): HTMLElement | null;
    isVisible(): boolean;
    addCard(config: CardConfig): void;
    removeCard(key: string): void;
    setActiveCard(key: string): void;
    getActiveCard(): string | null;
    next(): void;
    previous(): void;
    getCardCount(): number;
    getState(): CardLayoutState;
    /** Shows state.activeKey's card when present; cardCount is reported, not restored. */
    setState(state: Partial<CardLayoutState>): void;
    /** CardLayout emits no channels (readiness step 4 L2); the handler is never called. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** CardLayout has no data slots: its cards are an option (readiness step 4 L2). */
    setData(slot: string, value: unknown): void;
}

export class CardLayout implements CardLayoutHandle
{
    private readonly instanceId: string;
    private readonly options: CardLayoutOptions;

    private visible = false;
    private rootEl: HTMLElement | null = null;

    private cards: CardEntry[] = [];
    private activeKey: string | null = null;
    private transitioning = false;

    private resizeObserver: ResizeObserver | null = null;

    constructor(options: CardLayoutOptions)
    {
        instanceCounter += 1;
        this.instanceId =
            options.id || `cardlayout-${instanceCounter}`;
        this.options = {
            sizing: "active",
            transition: "none",
            transitionDuration: DEFAULT_DURATION,
            preserveState: true,
            ...options,
        };

        this.buildDOM();
        this.mountInitialCards();
        this.activateInitialCard();

        logInfo("Initialised:", this.instanceId);
    }

    // ========================================================================
    // 6. PUBLIC — LIFECYCLE
    // ========================================================================

    /** Appends the layout to a container and makes it visible. */
    public show(container?: HTMLElement | string): void
    {
        if (this.visible)
        {
            logWarn("Already visible:", this.instanceId);
            return;
        }

        if (!this.rootEl) { return; }

        const target = this.resolveContainer(container);
        target.appendChild(this.rootEl);
        this.visible = true;
        this.setupResizeObserver();

        logDebug("Shown:", this.instanceId);
    }

    /** Removes from DOM without destroying state. */
    public hide(): void
    {
        if (!this.visible) { return; }

        this.teardownResizeObserver();
        this.rootEl?.remove();
        this.visible = false;

        logDebug("Hidden:", this.instanceId);
    }

    /** Removes from DOM, unhooks listeners, releases references. */
    public destroy(): void
    {
        this.teardownResizeObserver();
        this.destroyAllCards();
        this.rootEl?.remove();
        this.rootEl = null;
        this.visible = false;

        logDebug("Destroyed:", this.instanceId);
    }

    /** Returns the root DOM element. */
    public getRootElement(): HTMLElement | null
    {
        return this.rootEl;
    }

    /** Returns whether the layout is currently in the DOM. */
    public isVisible(): boolean
    {
        return this.visible;
    }

    // ========================================================================
    // 7. PUBLIC — CARD MANAGEMENT
    // ========================================================================

    /** Adds a new card. */
    public addCard(config: CardConfig): void
    {
        if (!this.rootEl) { return; }
        if (this.findCard(config.key))
        {
            logWarn("Duplicate key:", config.key);
            return;
        }

        const entry = this.createCardEntry(config);
        this.cards.push(entry);
        this.rootEl.appendChild(entry.wrapper);

        if (!this.activeKey)
        {
            this.setActiveCard(config.key);
        }

        this.fireOnLayoutChange();
    }

    /** Removes a card by key. */
    public removeCard(key: string): void
    {
        const idx = this.findCardIndex(key);
        if (idx === -1) { return; }

        this.removeCardByIndex(idx);
        this.fireOnLayoutChange();
    }

    /** Sets the active (visible) card by key. */
    public setActiveCard(key: string): void
    {
        if (key === this.activeKey) { return; }
        if (this.transitioning) { return; }

        const entry = this.findCard(key);
        if (!entry) { return; }

        const prev = this.findCard(this.activeKey || "");
        this.activeKey = key;

        this.ensureMounted(entry);
        this.performTransition(prev || null, entry);
        this.fireOnLayoutChange();
    }

    /** Returns the key of the active card. */
    public getActiveCard(): string | null
    {
        return this.activeKey;
    }

    /** Activates the next card (wraps around). */
    public next(): void
    {
        const key = this.getAdjacentKey(1);
        if (key) { this.setActiveCard(key); }
    }

    /** Activates the previous card (wraps around). */
    public previous(): void
    {
        const key = this.getAdjacentKey(-1);
        if (key) { this.setActiveCard(key); }
    }

    /** Returns the number of cards. */
    public getCardCount(): number
    {
        return this.cards.length;
    }

    // ========================================================================
    // 8. PUBLIC — STATE
    // ========================================================================

    /** Returns a serialisable state snapshot. */
    public getState(): CardLayoutState
    {
        return {
            activeKey: this.activeKey,
            cardCount: this.cards.length,
        };
    }

    /** Shows state.activeKey's card when present; cardCount is reported, not restored. */
    public setState(state: Partial<CardLayoutState>): void
    {
        if (state.activeKey && state.activeKey !== this.activeKey)
        {
            this.setActiveCard(state.activeKey);
        }
    }

    /** CardLayout emits no channels (readiness step 4 L2, ADR-240); the handler is never called. */
    public on(channel: string, _handler: (payload: unknown) => void): () => void
    {
        logWarn(`on("${channel}"): CardLayout emits no channels, so this handler will never be called; read the `
            + "active card through getActiveCard() or getState().");

        return () => undefined;
    }

    /** CardLayout has no data slots: its cards are an option (readiness step 4 L2, ADR-240). */
    public setData(slot: string): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): CardLayout has no data slots. Its cards are an option.`);
    }

    // NO `contained` FIELD AND NO `setContained`, DELIBERATELY. DEBT-LAY-1
    // / ADR-212. `contained` means "fill the parent instead of
    // document.body", and this layout has no body-append path at all: it
    // always fills the element it was given. The field existed, the setter
    // assigned it, and nothing ever read it, so the method was a public
    // API documented as "Set contained mode" that set nothing.
    //
    // Every caller is duck-typed — `if (typeof child.setContained ===
    // "function")` — so NOT implementing it is the honest signal that the
    // capability is absent. Implementing it as a no-op told the protocol
    // the opposite.

    // ========================================================================
    // 9. PRIVATE — DOM CONSTRUCTION
    // ========================================================================

    /** Builds the root stack container element. */
    private buildDOM(): void
    {
        this.rootEl = createElement("div", ["cardlayout"]);
        setAttr(this.rootEl, "id", this.instanceId);
        setAttr(this.rootEl, "role", "tablist");
        setAttr(this.rootEl, "tabindex", "0");

        if (this.options.cssClass)
        {
            this.rootEl.classList.add(
                ...this.options.cssClass.split(" ")
            );
        }

        this.applySizeProps();
        this.attachKeyboardHandler();
    }

    /** Applies height, width, and padding to root. */
    private applySizeProps(): void
    {
        if (!this.rootEl) { return; }
        const s = this.rootEl.style;

        if (this.options.padding) { s.padding = this.options.padding; }
        if (this.options.height) { s.height = this.options.height; }
        if (this.options.width) { s.width = this.options.width; }
    }

    // ========================================================================
    // 10. PRIVATE — CARD CREATION
    // ========================================================================

    /** Creates initial card entries from options. */
    private mountInitialCards(): void
    {
        if (!this.options.cards) { return; }

        for (const config of this.options.cards)
        {
            const entry = this.createCardEntry(config);
            this.cards.push(entry);
            this.rootEl!.appendChild(entry.wrapper);
        }
    }

    /** Activates the initial card. */
    private activateInitialCard(): void
    {
        if (this.cards.length === 0) { return; }

        const key = this.options.activeKey
            || this.cards[0].config.key;

        this.setActiveCard(key);
    }

    /** Creates a card entry with wrapper element. */
    private createCardEntry(config: CardConfig): CardEntry
    {
        const wrapper = createElement(
            "div", ["cardlayout-card"]
        );
        wrapper.style.display = "none";
        setAttr(wrapper, "data-card-key", config.key);

        const shouldMount = !config.lazyLoad;
        const entry: CardEntry = {
            config,
            wrapper,
            mounted: false,
        };

        if (shouldMount)
        {
            this.mountComponent(config.child, wrapper);
            entry.mounted = true;
        }

        return entry;
    }

    /** Ensures a card's child is mounted (for lazy loading). */
    private ensureMounted(entry: CardEntry): void
    {
        if (entry.mounted) { return; }

        this.mountComponent(entry.config.child, entry.wrapper);
        entry.mounted = true;
    }

    // ========================================================================
    // 11. PRIVATE — TRANSITIONS
    // ========================================================================

    /** Performs the transition between previous and next cards. */
    private performTransition(
        prev: CardEntry | null, next: CardEntry
    ): void
    {
        const type = this.getTransitionType();

        if (type === "none" || !prev)
        {
            this.switchImmediate(prev, next);
            return;
        }

        this.switchAnimated(prev, next, type);
    }

    /** Returns the effective transition type. */
    private getTransitionType(): string
    {
        if (this.prefersReducedMotion())
        {
            return "none";
        }
        return this.options.transition || "none";
    }

    /** Checks if user prefers reduced motion. */
    private prefersReducedMotion(): boolean
    {
        return window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;
    }

    /** Immediate (no animation) card switch. */
    private switchImmediate(
        prev: CardEntry | null, next: CardEntry
    ): void
    {
        if (prev) { prev.wrapper.style.display = "none"; }
        next.wrapper.style.display = "block";
    }

    /** Animated card switch. */
    private switchAnimated(
        prev: CardEntry, next: CardEntry, type: string
    ): void
    {
        this.transitioning = true;
        const duration = this.options.transitionDuration
            || DEFAULT_DURATION;

        this.applyExitClass(prev.wrapper, type);
        this.applyEnterClass(next.wrapper, type);

        setTimeout(() =>
        {
            this.finishTransition(prev, next, type);
        }, duration);
    }

    /** Applies the exit animation class to a card wrapper. */
    private applyExitClass(
        wrapper: HTMLElement, type: string
    ): void
    {
        wrapper.classList.add(`cardlayout-exit-${type}`);
    }

    /** Applies the enter animation class to a card wrapper. */
    private applyEnterClass(
        wrapper: HTMLElement, type: string
    ): void
    {
        wrapper.style.display = "block";
        wrapper.classList.add(`cardlayout-enter-${type}`);
    }

    /** Cleans up after a transition completes. */
    private finishTransition(
        prev: CardEntry, next: CardEntry, type: string
    ): void
    {
        prev.wrapper.style.display = "none";
        prev.wrapper.classList.remove(`cardlayout-exit-${type}`);
        next.wrapper.classList.remove(`cardlayout-enter-${type}`);
        this.transitioning = false;
    }

    // ========================================================================
    // 12. PRIVATE — CHILD MOUNTING
    // ========================================================================

    /** Mounts a component or HTMLElement into a wrapper. */
    private mountComponent(child: MountableComponent, cell: HTMLElement): void
    {
        if (typeof child.setContained === "function")
        {
            child.setContained(true);
        }

        this.hideIfVisible(child);
        this.showOrAppend(child, cell);
    }

    /** Hides a child if it is currently visible. */
    private hideIfVisible(child: MountableComponent): void
    {
        if (typeof child.isVisible === "function"
            && child.isVisible()
            && typeof child.hide === "function")
        {
            child.hide();
        }
    }

    /** Shows a child in a cell, or appends its root element. */
    private showOrAppend(child: MountableComponent, cell: HTMLElement): void
    {
        if (typeof child.show === "function")
        {
            child.show(cell);
        }
        else if (typeof child.getRootElement === "function")
        {
            const rootEl = child.getRootElement();
            if (rootEl) { cell.appendChild(rootEl); }
        }
        else if (child instanceof HTMLElement)
        {
            cell.appendChild(child);
        }
    }

    /** Calls destroy or removes the element from a child. */
    private unmountComponent(child: MountableComponent): void
    {
        if (typeof child.destroy === "function")
        {
            child.destroy();
        }
        else if (child instanceof HTMLElement)
        {
            child.remove();
        }
    }

    // ========================================================================
    // 13. PRIVATE — CARD LOOKUP
    // ========================================================================

    /** Finds a card entry by key. */
    private findCard(key: string): CardEntry | null
    {
        return this.cards.find(
            c => c.config.key === key
        ) || null;
    }

    /** Finds a card index by key. */
    private findCardIndex(key: string): number
    {
        return this.cards.findIndex(
            c => c.config.key === key
        );
    }

    /** Returns the key of the card at offset from active. */
    private getAdjacentKey(offset: number): string | null
    {
        if (this.cards.length === 0) { return null; }

        const idx = this.findCardIndex(this.activeKey || "");
        if (idx === -1) { return null; }

        const next = (idx + offset + this.cards.length)
            % this.cards.length;
        return this.cards[next].config.key;
    }

    /** Removes a card by index and cleans up. */
    private removeCardByIndex(idx: number): void
    {
        const entry = this.cards[idx];

        if (entry.mounted)
        {
            this.unmountComponent(entry.config.child);
        }
        entry.wrapper.remove();
        this.cards.splice(idx, 1);

        if (this.activeKey === entry.config.key)
        {
            this.activateFirstAvailable();
        }
    }

    /** Activates the first available card after removal. */
    private activateFirstAvailable(): void
    {
        this.activeKey = null;

        if (this.cards.length > 0)
        {
            this.setActiveCard(this.cards[0].config.key);
        }
    }

    /** Destroys all card entries. */
    private destroyAllCards(): void
    {
        for (const entry of this.cards)
        {
            if (entry.mounted)
            {
                this.unmountComponent(entry.config.child);
            }
        }

        this.cards = [];
        this.activeKey = null;
    }

    // ========================================================================
    // 14. PRIVATE — KEYBOARD HANDLING
    // ========================================================================

    /** Attaches the keyboard event listener to the root element. */
    private attachKeyboardHandler(): void
    {
        if (!this.rootEl) { return; }

        this.rootEl.addEventListener("keydown", (e) =>
        {
            this.handleKeydown(e);
        });
    }

    /** Dispatches keyboard events to card navigation actions. */
    private handleKeydown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (this.matchesKeyCombo(e, "nextCard"))
        {
            e.preventDefault();
            this.next();
        }
        else if (this.matchesKeyCombo(e, "prevCard"))
        {
            e.preventDefault();
            this.previous();
        }
    }

    /** Resolves the key combo string for a named action. */
    private resolveKeyCombo(action: string): string
    {
        return this.options.keyBindings?.[action]
            ?? DEFAULT_KEY_BINDINGS[action] ?? "";
    }

    /** Tests whether a KeyboardEvent matches a named action. */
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
    // 15. PRIVATE — RESIZE OBSERVATION
    // ========================================================================

    /** Sets up a ResizeObserver on the root element. */
    private setupResizeObserver(): void
    {
        if (!this.rootEl) { return; }

        this.resizeObserver = new ResizeObserver(() =>
        {
            this.fireOnLayoutChange();
        });

        this.resizeObserver.observe(this.rootEl);
    }

    /** Disconnects the ResizeObserver. */
    private teardownResizeObserver(): void
    {
        if (this.resizeObserver)
        {
            this.resizeObserver.disconnect();
            this.resizeObserver = null;
        }
    }

    // ========================================================================
    // 15. PRIVATE — CALLBACKS & UTILITIES
    // ========================================================================

    /** Fires the onLayoutChange callback. */
    private fireOnLayoutChange(): void
    {
        if (!this.options.onLayoutChange || !this.visible)
        {
            return;
        }
        this.options.onLayoutChange(this.getState());
    }

    /** Resolves a container argument to an HTMLElement. */
    private resolveContainer(
        container?: HTMLElement | string
    ): HTMLElement
    {
        if (!container) { return document.body; }

        if (typeof container === "string")
        {
            const el =
                document.querySelector(container) as HTMLElement;

            if (!el)
            {
                // ERR-1. This logged and carried on, so the caller got a
                // handle to a component that was never mounted.
                throw new Error(
                    `${LOG_PREFIX} Container "${container}" was not found. `
                    + "Insert the element before showing it, or omit the container to mount on document.body.");
            }

            return el;
        }

        return container;
    }
}

// ============================================================================
// 16. CONVENIENCE FUNCTIONS
// ============================================================================

/**
 * Creates a CardLayout, optionally mounts it, and returns it.
 */
export function createCardLayout(
    options: CardLayoutOptions,
    containerId?: string
): CardLayoutHandle
{
    const layout = new CardLayout(options);

    if (containerId)
    {
        const el = document.getElementById(containerId);

        // ERR-1. A caller that named a container asked for that container.
        // This used to fall through to nothing: no mount, no log, and a
        // handle returned for a layout that was never shown.
        if (!el)
        {
            throw new Error(
                `${LOG_PREFIX} Container "${containerId}" was not found. `
                + "Insert the element before creating the layout, or omit "
                + "the container to render detached.");
        }

        layout.show(el);
    }
    else
    {
        layout.show();
    }

    return layout;
}

// ============================================================================
// 17. GLOBAL EXPORTS
// ============================================================================

if (typeof window !== "undefined")
{
    const w = window;
    w["createCardLayout"] = createCardLayout;
}
