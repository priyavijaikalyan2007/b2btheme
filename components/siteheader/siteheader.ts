/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: SiteHeader
 * 📜 PURPOSE: The top bar of a public page: the brand, the main links and
 *             their groups, the utility links, up to two actions and a slot
 *             for ThemeToggle, with a menu button that collapses them on a
 *             narrow screen.
 * 🔗 RELATES: [[SiteFooter]], [[MarketingHero]], [[ThemeToggle]], [[EnterpriseTheme]]
 * ⚡ FLOW: [Static page] -> [siteheader.css] -> [Rendered header, every link shown]
 *         [Static page] -> [createSiteHeader(c, { adopt: true })] -> [Menu button]
 *         [Consumer App] -> [createSiteHeader(c, options)] -> [Rendered header]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[SiteHeader]";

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

/** The most actions the header shows (H1). */
const MAX_ACTIONS = 2;

/** The width at and above which the menu is a row, the theme's lg breakpoint (H4). Keep in step with the SCSS. */
const WIDE_QUERY = "(min-width: 992px)";

/** The custom property a sticky header sets on <html> (H7). */
const CSS_PROP_HEIGHT = "--siteheader-height";

/** The strings a header shows or speaks, in English (section 4 of the PRD). */
const DEFAULT_LABELS: Required<SiteHeaderLabels> =
{
    skip: "Skip to content",
    nav: "Main",
    utility: "Secondary",
    menu: "Menu",
};

/** Instance counter for unique IDs. */
let instanceCounter = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** One header link. */
export interface SiteHeaderLink
{
    /** Visible label. Rendered as text. */
    text: string;
    /**
     * Destination. Without it the link renders as a button whose click only
     * reaches linkClick subscribers; over A2UI an agent's href is left out by
     * the link rule, so it listens for linkClick and answers with openUrl.
     */
    href?: string;
    /**
     * The link to the current page carries `true`, which sets aria-current="page". The link to the
     * section that holds the current page, on a deeper page, carries "location".
     */
    current?: boolean | "location";
}

/**
 * A main link that opens a short group of links (H17): a native <details>, so it opens with no script. Its label is
 * the summary, which opens the group and goes nowhere, so a group takes no href and no current. A group holds links,
 * never a group.
 */
export interface SiteHeaderGroup
{
    /** The group's label, on its summary. Rendered as text. */
    text: string;
    /** The links the group opens: at least one. The link to the current page among them carries current. */
    links: SiteHeaderLink[];
}

/** One action at the end of the header, such as Contact or Sign in. */
export interface SiteHeaderAction extends SiteHeaderLink
{
    /** True for the one action styled as the primary button. */
    primary?: boolean;
}

/** The strings the header shows or speaks. */
export interface SiteHeaderLabels
{
    /** The skip link's text. Default: "Skip to content". */
    skip?: string;
    /** The main navigation's name. Default: "Main". */
    nav?: string;
    /** The utility links' name. Default: "Secondary". */
    utility?: string;
    /** The menu button's text. Default: "Menu". */
    menu?: string;
}

/** Configuration options for the SiteHeader component. */
export interface SiteHeaderOptions
{
    /** The brand: a link to the home page with the name and an optional logo node, never parsed. */
    brand?: { name: string; href?: string; logo?: HTMLElement };
    /** The main links, in the navigation named by labels.nav. */
    links?: Array<SiteHeaderLink | SiteHeaderGroup>;
    /** Utility links, such as Support, Privacy and Terms, in the navigation named by labels.utility. */
    utility?: SiteHeaderLink[];
    /** At most two actions at the end, such as Contact and Sign in. A third throws. */
    actions?: SiteHeaderAction[];
    /** A node shown at the end of the menu, such as a ThemeToggle's element. */
    slot?: HTMLElement;
    /** The id of the element the skip link moves to. Default: "main". */
    skipTarget?: string;
    /** Sticks the header to the top, and sets --siteheader-height on <html>. Default: false. */
    sticky?: boolean;
    /** The strings the header shows or speaks. English by default. */
    labels?: SiteHeaderLabels;
    /**
     * Adopts the header markup already in the container, as a static page
     * writes it, in place of rendering it: the content options are then
     * ignored. Default: false.
     */
    adopt?: boolean;
    /** Additional CSS class(es) on the root. */
    cssClass?: string;
}

/**
 * The SiteHeader surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here.
 */
export interface SiteHeaderHandle
{
    /** Opens the menu on a narrow screen. */
    open(): void;
    /** Closes the menu. */
    close(): void;
    /** True while the menu is open. */
    isOpen(): boolean;
    destroy(): void;
    getElement(): HTMLElement | null;

    /** The surface contract: SiteHeader has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /**
     * Subscribes to "linkClick": { text, area } for a click on a link or an
     * action, area being "nav", "utility", "action" or "brand". Returns the
     * unsubscribe.
     */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** Nothing to report: the menu's open state is passing view state. Always {}. */
    getState(): Record<string, unknown>;
    /** Nothing to restore. */
    setState(state: Record<string, unknown>): void;
}

/** Where a clicked link sits (H13). */
type LinkArea = "nav" | "utility" | "action" | "brand";

/** What a linkClick reports about the link clicked. */
interface LinkClick
{
    text: string;
    area: LinkArea;
}

// ============================================================================
// DOM HELPERS
// ============================================================================

/** Create an element with an optional class name. */
function createElement(tag: string, className?: string): HTMLElement
{
    const el = document.createElement(tag);
    if (className)
    {
        el.className = className;
    }
    return el;
}

/** Create an anchor, or a button for a link with no destination, with its text set safely. */
function createLink(link: SiteHeaderLink, className?: string): HTMLElement
{
    const el = createElement(link.href === undefined ? "button" : "a", className);
    if (link.href === undefined)
    {
        el.setAttribute("type", "button");
    }
    else
    {
        el.setAttribute("href", link.href);
    }
    if (link.current)
    {
        el.setAttribute("aria-current", link.current === "location" ? "location" : "page");
    }
    el.textContent = link.text;
    return el;
}

/** True for a main link that opens a group of links. */
function isGroup(link: SiteHeaderLink | SiteHeaderGroup): link is SiteHeaderGroup
{
    return "links" in link;
}

/** A list of links, each in its own item, a group as a <details> whose summary opens it (H17). */
function createList(links: ReadonlyArray<SiteHeaderLink | SiteHeaderGroup>, listClass: string): HTMLElement
{
    const list = createElement("ul", listClass);
    for (const link of links)
    {
        const item = createElement("li");
        item.appendChild(isGroup(link) ? createGroup(link) : createLink(link));
        list.appendChild(item);
    }
    return list;
}

/** A group: its label on the summary, then its links. */
function createGroup(group: SiteHeaderGroup): HTMLElement
{
    const details = createElement("details", "siteheader-group");
    const summary = createElement("summary");
    summary.textContent = group.text;
    details.appendChild(summary);
    details.appendChild(createList(group.links, "siteheader-grouplinks"));
    return details;
}

/** Build a named navigation holding a list of links. */
function createNav(links: ReadonlyArray<SiteHeaderLink | SiteHeaderGroup>, navClass: string, listClass: string,
    label: string): HTMLElement
{
    const nav = createElement("nav", navClass);
    nav.setAttribute("aria-label", label);
    nav.appendChild(createList(links, listClass));
    return nav;
}

/** What is wrong with a group where it sits, or "" when nothing is (H17). */
function groupFault(group: SiteHeaderGroup & SiteHeaderLink, main: boolean): string
{
    if (!main) { return "holds links, and only a main link opens a group"; }
    if (group.href !== undefined || group.current !== undefined)
    {
        return "opens a group, so it takes no href and no current. Put them on a link in the group";
    }
    if (!Array.isArray(group.links) || group.links.length === 0) { return "opens a group with no links"; }
    if (group.links.some(isGroup)) { return "opens a group that holds a group, and a group holds only links"; }
    return "";
}

/**
 * Refuses a group the header cannot show (H17): one outside the main links, one with an href or current, which its
 * summary cannot carry, one with no links, and one inside another group.
 */
function checkGroups(links: ReadonlyArray<SiteHeaderLink | SiteHeaderGroup>, option: string, main: boolean): void
{
    for (const link of links)
    {
        if (!isGroup(link)) { continue; }
        const fault = groupFault(link as SiteHeaderGroup & SiteHeaderLink, main);
        if (fault)
        {
            throw new Error(`${LOG_PREFIX} ${option}: "${link.text}" ${fault}.`);
        }
    }
}

/** Find the container from its id, or take the element given. */
function resolveContainer(container: string | HTMLElement): HTMLElement
{
    if (typeof container !== "string")
    {
        return container;
    }
    const found = document.getElementById(container);
    if (!found)
    {
        throw new Error(`${LOG_PREFIX} Container "${container}" was not found. `
            + "Insert the element before creating the header.");
    }
    return found;
}

// ============================================================================
// COMPONENT CLASS
// ============================================================================

/**
 * ⚓ COMPONENT: SiteHeader
 *
 * The top bar of a public page. The stylesheet is the contract: a static page
 * that writes the README's markup gets every link at every width with no
 * script, and adopting that markup adds only the menu button.
 *
 * @example
 * createSiteHeader("header-host", {
 *     brand: { name: "knobby.io" },
 *     links: [{ text: "Platform", href: "/platform", current: true }, { text: "Docs", href: "/docs" }],
 *     actions: [{ text: "Contact", href: "/contact" }, { text: "Sign in", href: "/signin", primary: true }],
 * });
 */
export class SiteHeader implements SiteHeaderHandle
{
    private readonly instanceId: string;
    private readonly options: SiteHeaderOptions;
    private readonly labels: Required<SiteHeaderLabels>;

    private rootEl: HTMLElement | null = null;
    private menuButton: HTMLButtonElement | null = null;
    private destroyed = false;
    private adopted = false;

    private readonly linkClickHandlers = new Set<(payload: unknown) => void>();
    private readonly wide: MediaQueryList | null =
        typeof window.matchMedia === "function" ? window.matchMedia(WIDE_QUERY) : null;
    private resizeObserver: ResizeObserver | null = null;

    private readonly onRootClick = (e: MouseEvent): void => { this.handleRootClick(e); };
    private readonly onRootKeydown = (e: KeyboardEvent): void => { this.handleKeydown(e); };
    private readonly onWideChange = (e: MediaQueryListEvent): void => { if (e.matches) { this.close(); } };
    private readonly onRootFocusout = (e: FocusEvent): void => { this.handleFocusout(e); };
    private readonly onDocumentClick = (e: MouseEvent): void => { this.closeGroups(e.target); };

    constructor(container: HTMLElement, options: SiteHeaderOptions)
    {
        instanceCounter++;
        this.instanceId = `siteheader-${instanceCounter}`;
        this.options = options;
        this.labels = { ...DEFAULT_LABELS, ...options.labels };
        if (options.adopt)
        {
            this.adoptMarkup(container);
        }
        else
        {
            this.render(container);
        }
        this.enhance();
        logInfo(options.adopt ? "Adopted" : "Created", this.instanceId);
    }

    // ========================================================================
    // PUBLIC API
    // ========================================================================

    /** Opens the menu. Above the breakpoint the menu is always shown, so this only sets the state. */
    open(): void
    {
        this.setOpen(true);
    }

    /** Closes the menu. */
    close(): void
    {
        this.setOpen(false);
    }

    /** True while the menu is open. */
    isOpen(): boolean
    {
        return this.rootEl?.classList.contains("siteheader-open") ?? false;
    }

    /**
     * Removes the listeners and the height property. A rendered header leaves
     * the page; an adopted one stays, as the server sent it, with its menu
     * button hidden again. Idempotent.
     */
    destroy(): void
    {
        if (this.destroyed) { return; }
        this.destroyed = true;
        this.rootEl?.removeEventListener("click", this.onRootClick);
        this.rootEl?.removeEventListener("keydown", this.onRootKeydown);
        this.rootEl?.removeEventListener("focusout", this.onRootFocusout);
        document.removeEventListener("click", this.onDocumentClick);
        this.wide?.removeEventListener("change", this.onWideChange);
        this.resizeObserver?.disconnect();
        this.resizeObserver = null;
        if (this.options.sticky || this.rootEl?.classList.contains("siteheader-sticky"))
        {
            document.documentElement.style.removeProperty(CSS_PROP_HEIGHT);
        }
        this.linkClickHandlers.clear();
        if (this.adopted)
        {
            this.setOpen(false);
            this.rootEl?.classList.remove("siteheader-enhanced");
            this.menuButton?.setAttribute("hidden", "");
        }
        else
        {
            this.rootEl?.remove();
        }
        this.rootEl = null;
        this.menuButton = null;
        logInfo("Destroyed", this.instanceId);
    }

    /** Return the root DOM element. */
    getElement(): HTMLElement | null
    {
        return this.rootEl;
    }

    // ========================================================================
    // SURFACE CONTRACT
    // ========================================================================

    /** SiteHeader has no data slots: its content is options. */
    setData(slot: string, _value: unknown): void
    {
        throw new Error(
            `${LOG_PREFIX} setData("${slot}"): SiteHeader has no data slots. Its content is options.`);
    }

    /** Subscribes to "linkClick"; returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "linkClick")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the only channel is "linkClick".`);
        }
        this.linkClickHandlers.add(handler);
        return () => { this.linkClickHandlers.delete(handler); };
    }

    /** Nothing to report. */
    getState(): Record<string, unknown>
    {
        return {};
    }

    /** Nothing to restore. */
    setState(_state: Record<string, unknown>): void
    {
    }

    // ========================================================================
    // BEHAVIOR
    // ========================================================================

    /** Shows the menu button, collapses the menu below the breakpoint, and listens. */
    private enhance(): void
    {
        const root = this.rootEl as HTMLElement;
        root.classList.add("siteheader-enhanced");
        this.menuButton?.removeAttribute("hidden");
        root.addEventListener("click", this.onRootClick);
        root.addEventListener("keydown", this.onRootKeydown);
        root.addEventListener("focusout", this.onRootFocusout);
        document.addEventListener("click", this.onDocumentClick);
        this.wide?.addEventListener("change", this.onWideChange);
        if (root.classList.contains("siteheader-sticky"))
        {
            this.watchHeight(root);
        }
    }

    /** Keeps --siteheader-height on <html> at the header's height (H7). */
    private watchHeight(root: HTMLElement): void
    {
        const measure = (): void =>
        {
            document.documentElement.style.setProperty(CSS_PROP_HEIGHT, `${root.offsetHeight}px`);
            logTrace("height", root.offsetHeight);
        };
        measure();
        if (typeof ResizeObserver === "function")
        {
            this.resizeObserver = new ResizeObserver(measure);
            this.resizeObserver.observe(root);
        }
    }

    private setOpen(open: boolean): void
    {
        if (!this.rootEl || !this.menuButton) { return; }
        this.rootEl.classList.toggle("siteheader-open", open);
        this.menuButton.setAttribute("aria-expanded", String(open));
        if (!open) { this.closeGroups(); }
        logDebug(open ? "Menu opened" : "Menu closed");
    }

    /**
     * The menu button opens and closes the menu. A link or an action reports
     * its click and closes the menu; an anchor still follows its href.
     */
    private handleRootClick(e: MouseEvent): void
    {
        const target = e.target instanceof Element ? e.target.closest("a, button") : null;
        if (!target) { return; }
        if (target === this.menuButton)
        {
            this.setOpen(!this.isOpen());
            return;
        }
        const click = this.describe(target);
        if (!click) { return; }
        this.closeGroups();
        if (click.area !== "brand") { this.close(); }
        this.report(click);
    }

    /**
     * Escape closes the open group that holds the focus and returns the focus to its summary (H17). Otherwise it
     * closes the open menu and returns the focus to its button (H5).
     */
    private handleKeydown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)" });
        if (e.key !== "Escape") { return; }
        const group = e.target instanceof Element
            ? e.target.closest<HTMLDetailsElement>("details.siteheader-group[open]") : null;
        if (group)
        {
            e.preventDefault();
            group.open = false;
            group.querySelector("summary")?.focus();
            logDebug("Group closed by Escape");
            return;
        }
        if (!this.isOpen()) { return; }
        e.preventDefault();
        this.close();
        this.menuButton?.focus();
    }

    /** The focus leaving an open group for another element closes it. A window losing the focus does not. */
    private handleFocusout(e: FocusEvent): void
    {
        const group = e.target instanceof Element
            ? e.target.closest<HTMLDetailsElement>("details.siteheader-group[open]") : null;
        if (group && e.relatedTarget instanceof Node && !group.contains(e.relatedTarget))
        {
            group.open = false;
            logDebug("Group closed as the focus left it");
        }
    }

    /** Closes each open group that does not hold the node given, such as the target of a click. */
    private closeGroups(keep: EventTarget | null = null): void
    {
        const open = this.rootEl?.querySelectorAll<HTMLDetailsElement>("details.siteheader-group[open]") ?? [];
        for (const group of open)
        {
            if (keep instanceof Node && group.contains(keep)) { continue; }
            group.open = false;
        }
    }

    /** What a click on a link or an action reports, from where it sits, or null for anything else. */
    private describe(el: Element): LinkClick | null
    {
        const text = el.textContent?.trim() ?? "";
        if (el.closest(".siteheader-brand")) { return { text, area: "brand" }; }
        if (el.closest(".siteheader-nav")) { return { text, area: "nav" }; }
        if (el.closest(".siteheader-utility")) { return { text, area: "utility" }; }
        if (el.closest(".siteheader-actions")) { return { text, area: "action" }; }
        return null;
    }

    /** Hands a click to each subscriber, each isolated so one throw cannot starve the rest. */
    private report(click: LinkClick): void
    {
        for (const handler of this.linkClickHandlers)
        {
            try
            {
                handler({ ...click });
            }
            catch (err)
            {
                logError("Channel \"linkClick\" handler threw:", err);
            }
        }
    }

    // ========================================================================
    // ADOPTION
    // ========================================================================

    /** Takes the header markup a static page wrote, and refuses markup the menu cannot work with. */
    private adoptMarkup(container: HTMLElement): void
    {
        const root = container.querySelector<HTMLElement>(".siteheader");
        const button = root?.querySelector<HTMLButtonElement>(".siteheader-menubutton");
        const menuId = button?.getAttribute("aria-controls");
        const menu = menuId ? root?.querySelector<HTMLElement>(`#${CSS.escape(menuId)}`) : null;
        if (!root || !button || !menu)
        {
            throw new Error(`${LOG_PREFIX} adopt: the container holds no header to adopt. It needs a `
                + "header.siteheader with a button.siteheader-menubutton whose aria-controls names the "
                + ".siteheader-menu, as the README's markup does.");
        }
        this.rootEl = root;
        this.menuButton = button;
        this.adopted = true;
        if (this.options.cssClass) { root.classList.add(...this.options.cssClass.split(" ").filter(Boolean)); }
    }

    // ========================================================================
    // DOM CONSTRUCTION
    // ========================================================================

    /** Renders the README's markup from the options. */
    private render(container: HTMLElement): void
    {
        const actions = this.options.actions ?? [];
        if (actions.length > MAX_ACTIONS)
        {
            throw new Error(`${LOG_PREFIX} actions: ${actions.length} given, and the header shows at most `
                + `${MAX_ACTIONS}. Put further links in utility.`);
        }
        checkGroups(this.options.links ?? [], "links", true);
        checkGroups(this.options.utility ?? [], "utility", false);
        checkGroups(actions, "actions", false);
        const classes = ["siteheader"];
        if (this.options.sticky) { classes.push("siteheader-sticky"); }
        if (this.options.cssClass) { classes.push(this.options.cssClass); }
        const root = createElement("header", classes.join(" "));
        root.appendChild(this.buildSkip());
        root.appendChild(this.buildBar());
        this.rootEl = root;
        container.appendChild(root);
    }

    private buildSkip(): HTMLElement
    {
        const skip = createElement("a", "skip-link");
        skip.setAttribute("href", `#${this.options.skipTarget ?? "main"}`);
        skip.textContent = this.labels.skip;
        return skip;
    }

    /** The bar: the brand, the menu button, then the menu. */
    private buildBar(): HTMLElement
    {
        const bar = createElement("div", "siteheader-bar");
        if (this.options.brand) { bar.appendChild(this.buildBrand(this.options.brand)); }
        bar.appendChild(this.buildMenuButton());
        bar.appendChild(this.buildMenu());
        return bar;
    }

    private buildBrand(brand: NonNullable<SiteHeaderOptions["brand"]>): HTMLElement
    {
        const link = createElement("a", "siteheader-brand");
        link.setAttribute("href", brand.href ?? "/");
        if (brand.logo) { link.appendChild(brand.logo); }
        const name = createElement("span", "siteheader-name");
        name.textContent = brand.name;
        link.appendChild(name);
        return link;
    }

    /** The menu button, hidden until the script enhances the header (H3). */
    private buildMenuButton(): HTMLButtonElement
    {
        const button = createElement("button", "siteheader-menubutton") as HTMLButtonElement;
        button.setAttribute("type", "button");
        button.setAttribute("aria-expanded", "false");
        button.setAttribute("aria-controls", `${this.instanceId}-menu`);
        button.setAttribute("hidden", "");
        const icon = createElement("span", "siteheader-menuicon");
        icon.setAttribute("aria-hidden", "true");
        button.appendChild(icon);
        button.appendChild(document.createTextNode(this.labels.menu));
        this.menuButton = button;
        return button;
    }

    /** The menu: the main links, the utility links, the actions and the slot, each only when given. */
    private buildMenu(): HTMLElement
    {
        const menu = createElement("div", "siteheader-menu");
        menu.id = `${this.instanceId}-menu`;
        const links = this.options.links ?? [];
        const utility = this.options.utility ?? [];
        if (links.length > 0)
        {
            menu.appendChild(createNav(links, "siteheader-nav", "siteheader-links", this.labels.nav));
        }
        if (utility.length > 0)
        {
            menu.appendChild(createNav(utility, "siteheader-utility", "siteheader-utilitylinks", this.labels.utility));
        }
        const actions = this.options.actions ?? [];
        if (actions.length > 0)
        {
            const group = createElement("div", "siteheader-actions");
            for (const action of actions)
            {
                group.appendChild(createLink(action,
                    action.primary ? "siteheader-action btn btn-primary" : "siteheader-action"));
            }
            menu.appendChild(group);
        }
        if (this.options.slot)
        {
            const slot = createElement("div", "siteheader-slot");
            slot.appendChild(this.options.slot);
            menu.appendChild(slot);
        }
        return menu;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * ⚓ FUNCTION: createSiteHeader
 * Renders a SiteHeader into the container, or adopts the header markup already
 * in it with `adopt: true`, and returns its handle.
 */
export function createSiteHeader(
    container: string | HTMLElement, options: SiteHeaderOptions = {}
): SiteHeaderHandle
{
    return new SiteHeader(resolveContainer(container), options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createSiteHeader = createSiteHeader;
