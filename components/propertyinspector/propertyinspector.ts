/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: PropertyInspector
 * 📜 PURPOSE: Non-modal slide-out drawer panel for viewing/editing entity
 *             details with optional tabbed sections, resize handle, and
 *             header actions.
 * 🔗 RELATES: [[EnterpriseTheme]], [[PropertyInspectorSpec]], [[SplitLayout]]
 * ⚡ FLOW: [Consumer App] -> [createPropertyInspector()] -> [Drawer Panel]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

const LOG_PREFIX = "[PropertyInspector]";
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

const DEFAULT_WIDTH = 380;
const MIN_WIDTH = 200;
const MAX_WIDTH_RATIO = 0.6;
const DRAWER_Z_INDEX = 1050;

let instanceCounter = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** A tab within the Property Inspector drawer. */
export interface InspectorTab
{
    /** Unique tab identifier. */
    id: string;
    /** Display label. */
    label: string;
    /** Bootstrap Icons class. */
    icon?: string;
    /** Content element for this tab. */
    content: HTMLElement;
}

/** Header action button. */
export interface InspectorAction
{
    /** Unique identifier. */
    id: string;
    /** Tooltip label. */
    label: string;
    /** Bootstrap Icons class. */
    icon: string;
    /** Disabled state. */
    disabled?: boolean;
}

/** Options for opening the drawer. */
export interface InspectorOpenOptions
{
    /** Header title. */
    title: string;
    /** Optional subtitle. */
    subtitle?: string;
    /** Bootstrap Icons class for header icon. */
    icon?: string;
    /** Header action buttons. */
    actions?: InspectorAction[];
    /** Simple content element (if no tabs). */
    content?: HTMLElement;
    /** Tabbed sections (overrides content). */
    tabs?: InspectorTab[];
    /** Active tab ID (for tabbed mode). */
    activeTab?: string;
    /** Footer element. */
    footer?: HTMLElement;
    /** Arbitrary payload for callbacks. */
    data?: unknown;
}

/** Configuration for the PropertyInspector component. */
export interface PropertyInspectorOptions
{
    /** Container to scope the drawer within. Required. */
    container: HTMLElement;
    /** Drawer width in px. Default: 380. */
    width?: number;
    /** Allow drag-to-resize. Default: true. */
    resizable?: boolean;
    /** Show a backdrop overlay. Default: false. */
    showBackdrop?: boolean;
    /** Size variant. Default: "md". */
    size?: "sm" | "md" | "lg";
    /** Additional CSS class(es). */
    cssClass?: string;
    /** Called when the drawer is closed. */
    onClose?: () => void;
    /** Called when a header action is clicked. */
    onAction?: (actionId: string, data: unknown) => void;
    /** Called when active tab changes. */
    onTabChange?: (tabId: string) => void;
    /** Called when width changes via resize. */
    onResize?: (width: number) => void;
    /**
     * Opens the drawer with these at creation, as open() would; over A2UI a change to it opens the drawer again.
     * Default: closed until open().
     */
    openWith?: InspectorOpenOptions;
    /**
     * Where Escape closes the drawer. "document" (default) handles it anywhere on the page;
     * "inspector" only while focus is inside the drawer, leaving the rest of the page's Escape alone.
     */
    keyScope?: "document" | "inspector";
}

/** What getState() reports and setState() restores (readiness step 4, ADR-242). */
export interface PropertyInspectorState
{
    /** The drawer's width in px, as the user resized it. */
    width: number;
}

/** The surface channels (readiness step 4, ADR-242). */
type InspectorChannel = "action" | "close";

/** Public handle for controlling a PropertyInspector instance. */
export interface PropertyInspectorHandle
{
    open(options: InspectorOpenOptions): void;
    close(): void;
    isOpen(): boolean;
    setTitle(title: string, subtitle?: string): void;
    setContent(el: HTMLElement): void;
    setTabs(tabs: InspectorTab[]): void;
    setActiveTab(id: string): void;
    setFooter(el: HTMLElement): void;
    getElement(): HTMLElement;
    destroy(): void;
    getState(): PropertyInspectorState;
    /** Restores state captured by getState(), or any part of it; onResize is not called. */
    setState(state: Partial<PropertyInspectorState>): void;
    /** Subscribes to "action" ({ actionId }) or "close" ({}), heard after its callback; returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** PropertyInspector has no data slots: what it shows is open()'s options, or openWith. */
    setData(slot: string, value: unknown): void;
}

// ============================================================================
// DOM HELPERS
// ============================================================================

function createElement(tag: string, className?: string): HTMLElement
{
    const el = document.createElement(tag);
    if (className) { el.className = className; }
    return el;
}

function setAttr(el: HTMLElement, attrs: Record<string, string>): void
{
    for (const [key, value] of Object.entries(attrs))
    {
        el.setAttribute(key, value);
    }
}

// ============================================================================
// PROPERTY INSPECTOR CLASS
// ============================================================================

class PropertyInspector implements PropertyInspectorHandle
{
    private readonly id: string;
    private readonly container: HTMLElement;
    private readonly options: PropertyInspectorOptions;

    private width: number;
    private resizable: boolean;
    private size: string;
    private open_ = false;
    private destroyed = false;

    private currentOptions: InspectorOpenOptions | null = null;
    private activeTabId: string | null = null;
    private tabs: InspectorTab[] = [];

    private drawerEl: HTMLElement | null = null;
    private backdropEl: HTMLElement | null = null;
    private headerEl: HTMLElement | null = null;
    private bodyEl: HTMLElement | null = null;
    private footerEl: HTMLElement | null = null;
    private tabBarEl: HTMLElement | null = null;

    private boundKeyDown: (e: KeyboardEvent) => void;

    // Surface (readiness step 4, ADR-242): each channel hears after its callback.
    private readonly handlers: Record<InspectorChannel, Set<(payload: unknown) => void>> =
        { action: new Set(), close: new Set() };

    constructor(options: PropertyInspectorOptions)
    {
        instanceCounter++;
        this.id = `propertyinspector-${instanceCounter}`;
        this.container = options.container;
        this.options = options;
        this.width = options.width ?? DEFAULT_WIDTH;
        this.resizable = options.resizable ?? true;
        this.size = options.size ?? "md";

        this.boundKeyDown = (e) => this.handleKeyDown(e);
        document.addEventListener("keydown", this.boundKeyDown, true);

        this.ensureContainerPositioned();
        this.buildDrawer();

        if (options.openWith)
        {
            this.open(options.openWith);
        }

        logInfo("Created", this.id);
    }

    // ====================================================================
    // PUBLIC API
    // ====================================================================

    open(opts: InspectorOpenOptions): void
    {
        this.currentOptions = opts;
        this.tabs = opts.tabs ?? [];
        this.activeTabId = opts.activeTab ?? this.tabs[0]?.id ?? null;

        this.renderDrawer(opts);
        this.open_ = true;
        this.drawerEl?.classList.add("propertyinspector-open");

        if (this.options.showBackdrop && this.backdropEl)
        {
            this.backdropEl.style.display = "";
        }
    }

    close(): void
    {
        if (!this.open_) { return; }
        this.open_ = false;
        this.drawerEl?.classList.remove("propertyinspector-open");

        if (this.backdropEl)
        {
            this.backdropEl.style.display = "none";
        }
        if (this.options.onClose) { this.options.onClose(); }
        this.emit("close", {});
    }

    isOpen(): boolean
    {
        return this.open_;
    }

    setTitle(title: string, subtitle?: string): void
    {
        if (!this.headerEl) { return; }
        const titleEl = this.headerEl.querySelector(
            ".propertyinspector-title"
        );
        if (titleEl) { titleEl.textContent = title; }

        const subEl = this.headerEl.querySelector(
            ".propertyinspector-subtitle"
        );
        if (subEl && subtitle !== undefined)
        {
            subEl.textContent = subtitle;
        }
    }

    setContent(el: HTMLElement): void
    {
        if (!this.bodyEl) { return; }
        this.bodyEl.innerHTML = "";
        this.bodyEl.appendChild(el);
    }

    setTabs(tabs: InspectorTab[]): void
    {
        this.tabs = tabs;
        this.activeTabId = tabs[0]?.id ?? null;
        if (this.open_ && this.currentOptions)
        {
            this.renderDrawer(this.currentOptions);
        }
    }

    setActiveTab(id: string): void
    {
        this.activeTabId = id;
        this.updateTabContent();

        if (this.options.onTabChange)
        {
            this.options.onTabChange(id);
        }
    }

    setFooter(el: HTMLElement): void
    {
        if (!this.footerEl) { return; }
        this.footerEl.innerHTML = "";
        this.footerEl.appendChild(el);
        this.footerEl.style.display = "";
    }

    getElement(): HTMLElement
    {
        return this.drawerEl as HTMLElement;
    }

    destroy(): void
    {
        if (this.destroyed) { return; }
        this.destroyed = true;

        document.removeEventListener("keydown", this.boundKeyDown, true);
        this.drawerEl?.parentNode?.removeChild(this.drawerEl);
        this.backdropEl?.parentNode?.removeChild(this.backdropEl);
        logInfo("Destroyed", this.id);
    }

    /** The drawer's width. */
    getState(): PropertyInspectorState
    {
        return { width: this.width };
    }

    /** Restores the drawer's width. */
    setState(state: Partial<PropertyInspectorState>): void
    {
        if (state.width === undefined) { return; }
        this.width = state.width;
        if (this.drawerEl)
        {
            this.drawerEl.style.width = `${this.width}px`;
        }
    }

    /** Subscribes to action or close; returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "action" && channel !== "close")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the valid channels are "action" and "close".`);
        }

        this.handlers[channel].add(handler);

        return () => { this.handlers[channel].delete(handler); };
    }

    /** Throws: PropertyInspector has no data slots. */
    setData(slot: string): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): PropertyInspector has no data slots. What it shows is `
            + "open()'s options, or the openWith option.");
    }

    // ====================================================================
    // PRIVATE: SCAFFOLD
    // ====================================================================

    private ensureContainerPositioned(): void
    {
        const pos = getComputedStyle(this.container).position;
        if (pos === "static")
        {
            this.container.style.position = "relative";
        }
    }

    private buildDrawer(): void
    {
        const sizeClass = this.size !== "md"
            ? ` propertyinspector-${this.size}` : "";
        const extra = this.options.cssClass
            ? ` ${this.options.cssClass}` : "";

        this.drawerEl = createElement(
            "div", `propertyinspector${sizeClass}${extra}`
        );
        this.drawerEl.id = this.id;
        this.drawerEl.style.width = `${this.width}px`;
        this.drawerEl.style.zIndex = String(DRAWER_Z_INDEX);
        setAttr(this.drawerEl, {
            role: "complementary",
            "aria-label": "Property Inspector"
        });

        if (this.options.showBackdrop)
        {
            this.backdropEl = createElement(
                "div", "propertyinspector-backdrop"
            );
            this.backdropEl.style.display = "none";
            this.backdropEl.addEventListener("click", () => this.close());
            this.container.appendChild(this.backdropEl);
        }

        this.container.appendChild(this.drawerEl);
    }

    // ====================================================================
    // PRIVATE: RENDER
    // ====================================================================

    private renderDrawer(opts: InspectorOpenOptions): void
    {
        if (!this.drawerEl) { return; }
        this.drawerEl.innerHTML = "";

        this.headerEl = this.buildHeader(opts);
        this.drawerEl.appendChild(this.headerEl);

        if (this.resizable)
        {
            this.drawerEl.appendChild(this.buildResizeHandle());
        }

        if (this.tabs.length > 0)
        {
            this.tabBarEl = this.buildTabBar();
            this.drawerEl.appendChild(this.tabBarEl);
        }

        this.bodyEl = createElement("div", "propertyinspector-body");
        // Canvas anchors name this region rather than counting it (ADR-162).
        this.bodyEl.setAttribute("data-dui-region", "propertyinspector:body");
        this.drawerEl.appendChild(this.bodyEl);
        this.renderBodyContent(opts);

        this.footerEl = createElement("div", "propertyinspector-footer");
        if (opts.footer)
        {
            this.footerEl.appendChild(opts.footer);
        }
        else
        {
            this.footerEl.style.display = "none";
        }
        this.drawerEl.appendChild(this.footerEl);
    }

    private renderBodyContent(opts: InspectorOpenOptions): void
    {
        if (!this.bodyEl) { return; }
        this.bodyEl.innerHTML = "";

        if (this.tabs.length > 0)
        {
            this.updateTabContent();
        }
        else if (opts.content)
        {
            this.bodyEl.appendChild(opts.content);
        }
    }

    // ====================================================================
    // PRIVATE: HEADER
    // ====================================================================

    private buildHeader(opts: InspectorOpenOptions): HTMLElement
    {
        const header = createElement("div", "propertyinspector-header");
        header.appendChild(this.buildHeaderLeft(opts));
        header.appendChild(this.buildHeaderRight(opts));
        return header;
    }

    /** Build left side of header: icon + title/subtitle. */
    private buildHeaderLeft(opts: InspectorOpenOptions): HTMLElement
    {
        const left = createElement("div", "propertyinspector-header-left");
        if (opts.icon)
        {
            const icon = createElement("i", `bi ${opts.icon}`);
            setAttr(icon, { "aria-hidden": "true" });
            left.appendChild(icon);
        }

        const titles = createElement("div", "propertyinspector-titles");
        const title = createElement("span", "propertyinspector-title");
        title.textContent = opts.title;
        titles.appendChild(title);

        if (opts.subtitle)
        {
            const sub = createElement("span", "propertyinspector-subtitle");
            sub.textContent = opts.subtitle;
            titles.appendChild(sub);
        }
        left.appendChild(titles);
        return left;
    }

    /** Build right side of header: action buttons + close. */
    private buildHeaderRight(opts: InspectorOpenOptions): HTMLElement
    {
        const right = createElement("div", "propertyinspector-header-right");
        if (opts.actions)
        {
            for (const action of opts.actions)
            {
                right.appendChild(this.buildActionBtn(action, opts.data));
            }
        }
        right.appendChild(this.buildCloseBtn());
        return right;
    }

    private buildActionBtn(
        action: InspectorAction, data: unknown
    ): HTMLElement
    {
        const btn = createElement("button", "propertyinspector-action-btn");
        setAttr(btn, {
            type: "button",
            "aria-label": action.label,
            title: action.label
        });
        if (action.disabled) { btn.setAttribute("disabled", "true"); }

        const icon = createElement("i", `bi ${action.icon}`);
        setAttr(icon, { "aria-hidden": "true" });
        btn.appendChild(icon);

        btn.addEventListener("click", () =>
        {
            if (this.options.onAction)
            {
                this.options.onAction(action.id, data);
            }
            this.emit("action", { actionId: action.id });
        });
        return btn;
    }

    private buildCloseBtn(): HTMLElement
    {
        const btn = createElement("button", "propertyinspector-close-btn");
        setAttr(btn, { type: "button", "aria-label": "Close" });

        const icon = createElement("i", "bi bi-x-lg");
        setAttr(icon, { "aria-hidden": "true" });
        btn.appendChild(icon);

        btn.addEventListener("click", () => this.close());
        return btn;
    }

    // ====================================================================
    // PRIVATE: TAB BAR
    // ====================================================================

    private buildTabBar(): HTMLElement
    {
        const bar = createElement("div", "propertyinspector-tabs");
        bar.setAttribute("data-dui-region", "propertyinspector:tabs");
        setAttr(bar, { role: "tablist" });

        for (const tab of this.tabs)
        {
            bar.appendChild(this.buildTabButton(tab));
        }
        return bar;
    }

    private buildTabButton(tab: InspectorTab): HTMLElement
    {
        const isActive = tab.id === this.activeTabId;
        const btn = createElement("button",
            `propertyinspector-tab${isActive ? " active" : ""}`
        );
        setAttr(btn, {
            type: "button",
            role: "tab",
            "aria-selected": String(isActive)
        });

        if (tab.icon)
        {
            const icon = createElement("i", `bi ${tab.icon}`);
            setAttr(icon, { "aria-hidden": "true" });
            btn.appendChild(icon);
        }

        const label = createElement("span");
        label.textContent = tab.label;
        btn.appendChild(label);

        btn.addEventListener("click", () => this.setActiveTab(tab.id));
        return btn;
    }

    private updateTabContent(): void
    {
        if (!this.bodyEl) { return; }
        this.bodyEl.innerHTML = "";

        const active = this.tabs.find(t => t.id === this.activeTabId);
        if (active)
        {
            this.bodyEl.appendChild(active.content);
        }

        this.updateTabBarActive();
    }

    private updateTabBarActive(): void
    {
        if (!this.tabBarEl) { return; }
        const buttons = this.tabBarEl.querySelectorAll(
            ".propertyinspector-tab"
        );
        for (let i = 0; i < buttons.length; i++)
        {
            const isActive = this.tabs[i]?.id === this.activeTabId;
            buttons[i].classList.toggle("active", isActive);
            buttons[i].setAttribute("aria-selected", String(isActive));
        }
    }

    // ====================================================================
    // PRIVATE: RESIZE HANDLE
    // ====================================================================

    private buildResizeHandle(): HTMLElement
    {
        const handle = createElement(
            "div", "propertyinspector-resize-handle"
        );
        setAttr(handle, { "aria-label": "Resize panel" });
        handle.addEventListener("pointerdown", (e) => this.startResize(e));
        return handle;
    }

    /** Begin drag-to-resize on the resize handle. */
    private startResize(e: PointerEvent): void
    {
        e.preventDefault();
        const handle = e.currentTarget as HTMLElement;
        handle.setPointerCapture(e.pointerId);
        const startX = e.clientX;
        const startWidth = this.width;
        document.body.style.userSelect = "none";

        const onMove = (ev: PointerEvent) =>
        {
            logTrace("pointermove handler:", { x: ev.clientX, y: ev.clientY });
            this.applyResize(startX, startWidth, ev.clientX);
        };

        const end = (ev: PointerEvent) =>
        {
            handle.releasePointerCapture(ev.pointerId);
            handle.removeEventListener("pointermove", onMove);
            handle.removeEventListener("pointerup", onUp);
            handle.removeEventListener("pointercancel", onCancel);
            document.body.style.userSelect = "";
        };

        const onUp = (ev: PointerEvent) =>
        {
            end(ev);
            if (this.options.onResize)
            {
                this.options.onResize(this.width);
            }
        };

        // The browser canceled the drag, when it took the gesture for a scroll or a call arrived: the width
        // goes back, and onResize hears nothing (TOUCH_EXPERIENCE.md section 9, item 5).
        const onCancel = (ev: PointerEvent) =>
        {
            end(ev);
            this.width = startWidth;
            if (this.drawerEl) { this.drawerEl.style.width = `${this.width}px`; }
            logDebug("Resize canceled; the width is back");
        };

        handle.addEventListener("pointermove", onMove);
        handle.addEventListener("pointerup", onUp);
        handle.addEventListener("pointercancel", onCancel);
    }

    /** Calculate and apply new drawer width during resize drag. */
    private applyResize(
        startX: number, startWidth: number, currentX: number
    ): void
    {
        const delta = startX - currentX;
        const maxWidth = this.container.clientWidth * MAX_WIDTH_RATIO;
        this.width = Math.max(MIN_WIDTH, Math.min(startWidth + delta, maxWidth));
        if (this.drawerEl)
        {
            this.drawerEl.style.width = `${this.width}px`;
        }
    }

    // ====================================================================
    // PRIVATE: EVENT HANDLERS
    // ====================================================================

    private handleKeyDown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        // keyScope "inspector" (ADR-242): an Escape pressed elsewhere on the page is the page's.
        const outside = !(e.target instanceof Node && this.drawerEl?.contains(e.target));
        if (this.options.keyScope === "inspector" && outside) { return; }
        if (e.key === "Escape" && this.open_)
        {
            e.preventDefault();
            this.close();
        }
    }

    /** Calls every handler on a channel, isolating each so one throw cannot starve the rest. */
    private emit(channel: InspectorChannel, payload: unknown): void
    {
        for (const handler of this.handlers[channel])
        {
            try
            {
                handler(payload);
            }
            catch (err)
            {
                logError(`Channel "${channel}" handler threw:`, err);
            }
        }
    }
}

// ============================================================================
// FACTORY FUNCTION
// ============================================================================

// @entrypoint

/**
 * Creates a PropertyInspector in options.container and returns its handle.
 *
 * @param options - The container, the drawer settings and the callbacks.
 * @returns The inspector's handle
 */
export function createPropertyInspector(
    options: PropertyInspectorOptions
): PropertyInspectorHandle
{
    if (!options.container)
    {
        logError("No container provided");
        throw new Error(
            `${LOG_PREFIX} options.container was not an element. `
            + "Pass the element to mount into, and check it for null before you do.");
    }

    const inst = new PropertyInspector(options);
    return {
        open: (o) => inst.open(o),
        close: () => inst.close(),
        isOpen: () => inst.isOpen(),
        setTitle: (t, s) => inst.setTitle(t, s),
        setContent: (el) => inst.setContent(el),
        setTabs: (tabs) => inst.setTabs(tabs),
        setActiveTab: (id) => inst.setActiveTab(id),
        setFooter: (el) => inst.setFooter(el),
        getElement: () => inst.getElement(),
        destroy: () => inst.destroy(),
        getState: () => inst.getState(),
        setState: (st) => inst.setState(st),
        on: (channel, handler) => inst.on(channel, handler),
        setData: (slot) => inst.setData(slot)
    };
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createPropertyInspector =
    createPropertyInspector;
