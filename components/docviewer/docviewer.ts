/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: DocViewer
 * 📜 PURPOSE: Full-page three-column documentation layout with hierarchical
 *             TOC, markdown-rendered content, "On This Page" outline with
 *             IntersectionObserver scroll tracking, and prev/next navigation.
 * 🔗 RELATES: [[HelpDrawer]], [[TreeView]], [[MarkdownEditor]]
 * ⚡ FLOW: [Consumer] -> [createDocViewer(opts)] -> [Three-column layout]
 * 🔒 SECURITY: Markdown rendered via marked.parse() with HTML sanitisation.
 *    Falls back to textContent when marked unavailable.
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

const LOG_PREFIX = "[DocViewer]";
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

const DEFAULT_TOC_WIDTH = 260;
const DEFAULT_OUTLINE_WIDTH = 220;
const RESPONSIVE_OUTLINE_BP = 1200;
const RESPONSIVE_TOC_BP = 768;

/** The strings DocViewer shows or speaks, in English. */
const DEFAULT_LABELS: Required<DocViewerLabels> =
{
    contents: "Contents",
    search: "Search...",
    outline: "On this page",
    copy: "Copy",
    copied: "Copied!",
    toggle: "Toggle table of contents",
};

let instanceCounter = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** A single documentation page in the TOC tree. */
export interface DocPage
{
    /** Unique page identifier. */
    readonly id: string;
    /** Display title in TOC. */
    readonly title: string;
    /** Inline markdown content. */
    readonly markdown?: string;
    /** URL to fetch markdown from. */
    readonly url?: string;
    /** Nested child pages. */
    readonly children?: DocPage[];
    /** Bootstrap Icons class for TOC icon. */
    readonly icon?: string;
}

/** The strings DocViewer shows or speaks. */
export interface DocViewerLabels
{
    /** The contents panel's title and name. Default: "Contents". */
    readonly contents?: string;
    /** The contents search box's placeholder. Default: "Search...". */
    readonly search?: string;
    /** The outline's title and name. Default: "On this page". */
    readonly outline?: string;
    /** A code block's copy button. Default: "Copy". */
    readonly copy?: string;
    /** The copy button once the code is copied. Default: "Copied!". */
    readonly copied?: string;
    /** The narrow-screen toggle's name. Default: "Toggle table of contents". */
    readonly toggle?: string;
}

/** Configuration for the DocViewer component. */
export interface DocViewerOptions
{
    /** Container element. Required. */
    readonly container: HTMLElement;
    /** Documentation page tree. Required, unless adopt is true. */
    readonly pages?: DocPage[];
    /**
     * Adopts documentation markup the server already sent, in place of
     * rendering pages: the contents, the article and the outline in the
     * container, as the README's markup writes them. It replaces no node,
     * needs no MarkdownRenderer, and treats each page as its own document.
     * Default: false.
     */
    readonly adopt?: boolean;
    /** The strings the viewer shows or speaks. English by default. */
    readonly labels?: DocViewerLabels;
    /** Initial active page ID. */
    readonly activePage?: string;
    /** Show left TOC panel. Default: true. */
    readonly showToc?: boolean;
    /** Show right outline panel. Default: true. */
    readonly showOutline?: boolean;
    /** TOC panel width in px. Default: 260. */
    readonly tocWidth?: number;
    /** Outline panel width in px. Default: 220. */
    readonly outlineWidth?: number;
    /** Called when page changes. */
    readonly onPageChange?: (pageId: string) => void;
    /** Called when content is ready. */
    readonly onReady?: () => void;
}

/** Public handle for controlling the DocViewer. */
export interface DocViewerHandle
{
    navigateTo(pageId: string): void;
    getActivePage(): string;
    expandTocNode(pageId: string): void;
    collapseTocNode(pageId: string): void;
    searchToc(query: string): void;
    getElement(): HTMLElement;
    destroy(): void;
}

/** Internal heading extracted from rendered content. */
interface HeadingEntry
{
    id: string;
    text: string;
    level: number;
    element: HTMLElement;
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
// MARKDOWN RENDERER PROBE
// ============================================================================

// @dependency: markdownrenderer (window.createMarkdownRenderer)

interface MdRendererHandle
{
    render: (md: string, target: HTMLElement) => void;
    toHtml: (md: string) => string;
}

type MdRendererFactory = () => MdRendererHandle;

/** Get or create the shared markdown renderer. */
function getMdRenderer(): MdRendererHandle | null
{
    const factory = window
        ["createMarkdownRenderer"] as MdRendererFactory | undefined;
    if (typeof factory === "function")
    {
        return factory();
    }
    return null;
}

// ============================================================================
// DOC VIEWER CLASS
// ============================================================================

/**
 * Three-column documentation layout with hierarchical TOC, markdown content,
 * and IntersectionObserver-tracked outline. Manages page navigation,
 * content enhancements (code copy, image shadows, video wrappers), and
 * responsive column collapse.
 */
class DocViewer implements DocViewerHandle
{
    private readonly id: string;
    private readonly container: HTMLElement;
    private readonly options: DocViewerOptions;
    private readonly flatPages: DocPage[];

    private activePageId: string;
    private expandedNodes = new Set<string>();
    private tocSearchQuery = "";
    private destroyed = false;

    private rootEl: HTMLElement | null = null;
    private tocEl: HTMLElement | null = null;
    private tocListEl: HTMLElement | null = null;
    private tocSearchInput: HTMLInputElement | null = null;
    private contentEl: HTMLElement | null = null;
    private outlineEl: HTMLElement | null = null;
    private outlineListEl: HTMLElement | null = null;
    private tocToggleBtn: HTMLElement | null = null;

    private headings: HeadingEntry[] = [];
    private observer: IntersectionObserver | null = null;
    private boundResize: () => void;

    private readonly labels: Required<DocViewerLabels>;
    /** True when the viewer adopted the server's markup in place of rendering pages. */
    private readonly adopted: boolean;
    /** In adopt mode, what destroy() undoes, so the markup is left as the server sent it. */
    private readonly undo: Array<() => void> = [];

    constructor(options: DocViewerOptions)
    {
        instanceCounter++;
        this.id = `docviewer-${instanceCounter}`;
        this.container = options.container;
        this.options = options;
        this.labels = { ...DEFAULT_LABELS, ...options.labels };
        this.adopted = options.adopt === true;
        this.flatPages = this.flattenPages(options.pages ?? []);
        this.boundResize = () => this.handleResize();

        if (this.adopted)
        {
            this.activePageId = "";
            this.adoptMarkup();
            logInfo("Adopted", this.id);
            return;
        }

        this.activePageId = options.activePage ?? this.flatPages[0]?.id ?? "";
        this.expandAncestors(this.activePageId);
        window.addEventListener("resize", this.boundResize);

        this.buildLayout();
        this.navigateToPage(this.activePageId);

        logInfo("Created", this.id);
    }

    // ====================================================================
    // PUBLIC API
    // ====================================================================

    navigateTo(pageId: string): void
    {
        if (this.adopted)
        {
            throw new Error(`${LOG_PREFIX} navigateTo("${pageId}"): an adopted viewer treats each page as its own `
                + "document. Follow the page's link to load it from the server.");
        }
        this.navigateToPage(pageId);
    }

    getActivePage(): string
    {
        return this.activePageId;
    }

    expandTocNode(pageId: string): void
    {
        if (this.adopted) { this.adoptedBranch(pageId).open = true; return; }
        this.expandedNodes.add(pageId);
        this.renderTocTree();
    }

    collapseTocNode(pageId: string): void
    {
        if (this.adopted) { this.adoptedBranch(pageId).open = false; return; }
        this.expandedNodes.delete(pageId);
        this.renderTocTree();
    }

    searchToc(query: string): void
    {
        this.tocSearchQuery = query.toLowerCase().trim();
        if (this.adopted) { this.filterAdoptedTree(); return; }
        this.renderTocTree();
    }

    getElement(): HTMLElement
    {
        return this.rootEl as HTMLElement;
    }

    destroy(): void
    {
        if (this.destroyed) { return; }
        this.destroyed = true;

        window.removeEventListener("resize", this.boundResize);
        this.destroyObserver();
        if (this.adopted)
        {
            // The markup stays as the server sent it.
            for (const step of this.undo.reverse()) { step(); }
            this.undo.length = 0;
        }
        else
        {
            this.rootEl?.parentNode?.removeChild(this.rootEl);
        }
        logInfo("Destroyed", this.id);
    }

    // ====================================================================
    // PRIVATE: ADOPT MODE
    // ====================================================================

    /**
     * Adds behavior to the markup the server sent: the narrow-screen toggle,
     * the tree's keys, the code and media enhancements, and the outline's
     * tracking. It replaces no node, and loads no Markdown parser.
     */
    private adoptMarkup(): void
    {
        const root = this.container.querySelector<HTMLElement>(".docviewer");
        const article = root?.querySelector<HTMLElement>(".docviewer-article");
        if (!root || !article)
        {
            throw new Error(`${LOG_PREFIX} adopt: the container holds no documentation to adopt. It needs a `
                + ".docviewer holding a .docviewer-article, as the README's markup does.");
        }
        this.rootEl = root;
        this.contentEl = root.querySelector<HTMLElement>(".docviewer-content");
        this.tocEl = root.querySelector<HTMLElement>(".docviewer-toc");
        this.outlineEl = root.querySelector<HTMLElement>(".docviewer-outline");
        this.outlineListEl = this.outlineEl?.querySelector<HTMLElement>(".docviewer-outline-list") ?? null;
        this.activePageId = this.tocEl?.querySelector("[aria-current=\"page\"]")?.getAttribute("href") ?? "";

        this.mark(root, "class", "docviewer-enhanced");
        this.mark(this.tocEl, "data-dui-region", "docviewer:toc");
        this.mark(this.contentEl, "data-dui-region", "docviewer:content");
        this.mark(this.outlineEl, "data-dui-region", "docviewer:outline");
        this.adoptToggle(root);
        this.adoptTree();

        this.assignHeadingIds(article);
        this.addCodeCopyButtons(article);
        this.enhanceImages(article);
        this.enhanceVideos(article);
        this.adoptOutline();
        if (this.options.onReady) { this.options.onReady(); }
    }

    /** Adds a class or an attribute the server did not send, and remembers to take it off again. */
    private mark(el: HTMLElement | null, name: string, value: string): void
    {
        if (!el) { return; }
        if (name === "class")
        {
            if (el.classList.contains(value)) { return; }
            el.classList.add(value);
            this.undo.push(() => el.classList.remove(value));
            return;
        }
        if (el.hasAttribute(name)) { return; }
        el.setAttribute(name, value);
        this.undo.push(() => el.removeAttribute(name));
    }

    /** Shows the narrow-screen toggle the markup holds hidden, and opens and closes the contents with it. */
    private adoptToggle(root: HTMLElement): void
    {
        const toggle = root.querySelector<HTMLButtonElement>(".docviewer-toc-toggle");
        if (!toggle || !this.tocEl) { return; }
        this.tocToggleBtn = toggle;
        const hidden = toggle.hasAttribute("hidden");
        toggle.removeAttribute("hidden");
        const click = (): void => { this.setContentsOpen(!root.classList.contains("docviewer-toc-open")); };
        toggle.addEventListener("click", click);
        this.undo.push(() =>
        {
            toggle.removeEventListener("click", click);
            this.setContentsOpen(false);
            if (hidden) { toggle.setAttribute("hidden", ""); }
        });
    }

    private setContentsOpen(open: boolean): void
    {
        this.rootEl?.classList.toggle("docviewer-toc-open", open);
        this.tocToggleBtn?.setAttribute("aria-expanded", String(open));
    }

    /** The tree's keys: ArrowRight opens a branch, ArrowLeft closes it, and Escape closes the open contents. */
    private adoptTree(): void
    {
        const toc = this.tocEl;
        if (!toc) { return; }
        const keydown = (e: KeyboardEvent): void => { this.handleAdoptedTreeKey(e); };
        toc.addEventListener("keydown", keydown);
        this.undo.push(() => toc.removeEventListener("keydown", keydown));
    }

    private handleAdoptedTreeKey(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)" });
        if (e.key === "Escape" && this.rootEl?.classList.contains("docviewer-toc-open"))
        {
            e.preventDefault();
            this.setContentsOpen(false);
            this.tocToggleBtn?.focus();
            return;
        }
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") { return; }
        const target = e.target instanceof Element ? e.target : null;
        const summary = target?.closest("summary") ?? null;
        const branch = (summary?.parentElement ?? target?.closest("details")) as HTMLDetailsElement | null;
        if (!branch) { return; }
        e.preventDefault();
        if (e.key === "ArrowRight")
        {
            if (summary) { branch.open = true; }
            return;
        }
        // ArrowLeft closes the branch, from its summary or from a link inside it, and leaves the focus on the summary.
        branch.open = false;
        branch.querySelector<HTMLElement>(":scope > summary")?.focus();
    }

    /** The branch with this id, for expandTocNode and collapseTocNode. */
    private adoptedBranch(id: string): HTMLDetailsElement
    {
        const branch = this.tocEl?.querySelector<HTMLDetailsElement>(`details#${CSS.escape(id)}`);
        if (!branch)
        {
            throw new Error(`${LOG_PREFIX} no branch with id "${id}" in the adopted contents. Give the `
                + "<details> of the branch that id.");
        }
        return branch;
    }

    /** Hides each contents entry whose text does not hold the search, keeping the branches that hold a match. */
    private filterAdoptedTree(): void
    {
        const items = this.tocEl?.querySelectorAll<HTMLElement>(".docviewer-tree li") ?? [];
        for (const item of Array.from(items))
        {
            const match = !this.tocSearchQuery || (item.textContent ?? "").toLowerCase().includes(this.tocSearchQuery);
            item.hidden = !match;
        }
    }

    /** Tracks the outline the server wrote: each link names a heading of the article by its id. */
    private adoptOutline(): void
    {
        if (!this.outlineListEl) { return; }
        const links = Array.from(this.outlineListEl.querySelectorAll<HTMLAnchorElement>(".docviewer-outline-link"));
        this.headings = links.flatMap((link) =>
        {
            const id = decodeURIComponent((link.getAttribute("href") ?? "").replace(/^#/, ""));
            const element = id ? document.getElementById(id) : null;
            return element ? [{ id, text: link.textContent ?? "", level: parseInt(element.tagName.charAt(1), 10) || 2,
                element }] : [];
        });
        this.setupScrollObserver();
    }

    // ====================================================================
    // PRIVATE: FLATTEN PAGES
    // ====================================================================

    private flattenPages(pages: DocPage[]): DocPage[]
    {
        const result: DocPage[] = [];
        const walk = (list: DocPage[]) =>
        {
            for (const p of list)
            {
                result.push(p);
                if (p.children) { walk(p.children); }
            }
        };
        walk(pages);
        return result;
    }

    // ====================================================================
    // PRIVATE: BUILD LAYOUT
    // ====================================================================

    /** Constructs the three-column CSS Grid layout and appends to container. */
    private buildLayout(): void
    {
        this.rootEl = createElement("div", "docviewer");
        this.rootEl.id = this.id;

        const showToc = this.options.showToc !== false;
        const showOutline = this.options.showOutline !== false;
        const tocW = this.options.tocWidth ?? DEFAULT_TOC_WIDTH;
        const outW = this.options.outlineWidth ?? DEFAULT_OUTLINE_WIDTH;

        this.applyGridTemplate(showToc, showOutline, tocW, outW);
        this.assemblePanels(showToc, showOutline);

        this.container.appendChild(this.rootEl);
        this.handleResize();

        logDebug("Layout built:", {
            toc: showToc, outline: showOutline
        });
    }

    /** Assembles TOC, content, outline panels and toggle button into root. */
    private assemblePanels(
        showToc: boolean, showOutline: boolean
    ): void
    {
        if (!this.rootEl) { return; }

        if (showToc)
        {
            this.tocEl = this.buildTocPanel();
            this.rootEl.appendChild(this.tocEl);
        }

        this.contentEl = createElement("div", "docviewer-content");
        // Canvas anchors name this region rather than counting it (ADR-162).
        this.contentEl.setAttribute("data-dui-region", "docviewer:content");
        this.rootEl.appendChild(this.contentEl);

        if (showOutline)
        {
            this.outlineEl = this.buildOutlinePanel();
            this.rootEl.appendChild(this.outlineEl);
        }

        this.tocToggleBtn = this.buildTocToggle();
        this.rootEl.appendChild(this.tocToggleBtn);
    }

    private applyGridTemplate(
        showToc: boolean, showOutline: boolean,
        tocW: number, outW: number
    ): void
    {
        if (!this.rootEl) { return; }

        const cols: string[] = [];
        if (showToc) { cols.push(`${tocW}px`); }
        cols.push("1fr");
        if (showOutline) { cols.push(`${outW}px`); }

        this.rootEl.style.display = "grid";
        this.rootEl.style.gridTemplateColumns = cols.join(" ");
        this.rootEl.style.height = "100%";
    }

    // ====================================================================
    // PRIVATE: TOC PANEL
    // ====================================================================

    private buildTocPanel(): HTMLElement
    {
        const toc = createElement("nav", "docviewer-toc");
        setAttr(toc, { "aria-label": "Table of contents" });

        const header = createElement("div", "docviewer-toc-header");
        const title = createElement("span", "docviewer-toc-title");
        title.textContent = this.labels.contents;
        header.appendChild(title);
        toc.appendChild(header);

        this.tocSearchInput = document.createElement("input");
        this.tocSearchInput.type = "search";
        this.tocSearchInput.className = "docviewer-toc-search form-control form-control-sm";
        this.tocSearchInput.placeholder = this.labels.search;
        this.tocSearchInput.addEventListener("input", () =>
        {
            logTrace("input handler");
            this.searchToc(this.tocSearchInput?.value ?? "");
        });
        toc.appendChild(this.tocSearchInput);

        this.tocListEl = createElement("div", "docviewer-toc-list");
        this.tocListEl.setAttribute("data-dui-region", "docviewer:toc-list");
        setAttr(this.tocListEl, { role: "tree" });
        toc.appendChild(this.tocListEl);

        this.renderTocTree();
        return toc;
    }

    private renderTocTree(): void
    {
        if (!this.tocListEl) { return; }
        this.tocListEl.innerHTML = "";
        this.renderTocNodes(this.options.pages ?? [], this.tocListEl, 0);
    }

    private renderTocNodes(
        pages: DocPage[], parent: HTMLElement, depth: number
    ): void
    {
        for (const page of pages)
        {
            if (!this.matchesSearch(page)) { continue; }

            const item = this.buildTocItem(page, depth);
            parent.appendChild(item);

            if (page.children && page.children.length > 0)
            {
                this.renderTocChildren(page, parent, depth);
            }
        }
    }

    private renderTocChildren(
        page: DocPage, parent: HTMLElement, depth: number
    ): void
    {
        const isExpanded = this.expandedNodes.has(page.id);
        if (isExpanded && page.children)
        {
            this.renderTocNodes(page.children, parent, depth + 1);
        }
    }

    /** Builds a single TOC tree item with expand toggle, icon, label, and events. */
    private buildTocItem(page: DocPage, depth: number): HTMLElement
    {
        const hasChildren = (page.children?.length ?? 0) > 0;
        const isActive = page.id === this.activePageId;
        const isExpanded = this.expandedNodes.has(page.id);

        const item = createElement("div", "docviewer-toc-item");
        if (isActive) { item.classList.add("active"); }
        item.style.paddingLeft = `${12 + (depth * 16)}px`;
        setAttr(item, {
            role: "treeitem",
            "aria-selected": String(isActive)
        });

        if (hasChildren)
        {
            item.appendChild(this.buildExpandToggle(page.id, isExpanded));
        }

        this.appendTocItemContent(item, page);
        this.attachTocItemEvents(item, page);

        return item;
    }

    /** Appends icon and label to a TOC item element. */
    private appendTocItemContent(
        item: HTMLElement, page: DocPage
    ): void
    {
        if (page.icon)
        {
            const icon = createElement("i", `bi ${page.icon}`);
            setAttr(icon, { "aria-hidden": "true" });
            item.appendChild(icon);
        }

        const label = createElement("span", "docviewer-toc-label");
        label.textContent = page.title;
        item.appendChild(label);
    }

    /** Attaches click and keyboard event listeners to a TOC item. */
    private attachTocItemEvents(
        item: HTMLElement, page: DocPage
    ): void
    {
        item.addEventListener("click", () => this.navigateToPage(page.id));
        item.addEventListener("keydown", (e) =>
        {
            this.handleTocKeyDown(e, page);
        });
        setAttr(item, { tabindex: "0" });
    }

    private buildExpandToggle(
        pageId: string, isExpanded: boolean
    ): HTMLElement
    {
        const toggle = createElement("span", "docviewer-toc-expand");
        const iconClass = isExpanded
            ? "bi bi-chevron-down" : "bi bi-chevron-right";
        const icon = createElement("i", iconClass);
        setAttr(icon, { "aria-hidden": "true" });
        toggle.appendChild(icon);

        toggle.addEventListener("click", (e) =>
        {
            e.stopPropagation();
            if (this.expandedNodes.has(pageId))
            {
                this.expandedNodes.delete(pageId);
            }
            else
            {
                this.expandedNodes.add(pageId);
            }
            this.renderTocTree();
        });

        return toggle;
    }

    private handleTocKeyDown(e: KeyboardEvent, page: DocPage): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (e.key === "Enter")
        {
            this.navigateToPage(page.id);
        }
        else if (e.key === "ArrowRight" && page.children?.length)
        {
            this.expandedNodes.add(page.id);
            this.renderTocTree();
        }
        else if (e.key === "ArrowLeft")
        {
            this.expandedNodes.delete(page.id);
            this.renderTocTree();
        }
    }

    private matchesSearch(page: DocPage): boolean
    {
        if (!this.tocSearchQuery) { return true; }
        if (page.title.toLowerCase().includes(this.tocSearchQuery))
        {
            return true;
        }
        if (page.children)
        {
            return page.children.some(c => this.matchesSearch(c));
        }
        return false;
    }

    private expandAncestors(pageId: string): void
    {
        const walk = (pages: DocPage[], path: string[]): boolean =>
        {
            for (const p of pages)
            {
                if (p.id === pageId)
                {
                    for (const id of path)
                    {
                        this.expandedNodes.add(id);
                    }
                    return true;
                }
                if (p.children)
                {
                    if (walk(p.children, [...path, p.id]))
                    {
                        return true;
                    }
                }
            }
            return false;
        };
        walk(this.options.pages ?? [], []);
    }

    // ====================================================================
    // PRIVATE: TOC TOGGLE (mobile)
    // ====================================================================

    private buildTocToggle(): HTMLElement
    {
        const btn = createElement("button", "docviewer-toc-toggle");
        setAttr(btn, {
            type: "button",
            "aria-label": this.labels.toggle
        });

        const icon = createElement("i", "bi bi-list");
        setAttr(icon, { "aria-hidden": "true" });
        btn.appendChild(icon);
        btn.style.display = "none";

        btn.addEventListener("click", () =>
        {
            this.tocEl?.classList.toggle("docviewer-toc-visible");
        });

        return btn;
    }

    // ====================================================================
    // PRIVATE: CONTENT AREA
    // ====================================================================

    private navigateToPage(pageId: string): void
    {
        const page = this.flatPages.find(p => p.id === pageId);
        if (!page)
        {
            // ADR-200. `navigateTo` has no "already there" reading: a
            // caller naming a page that does not exist asked for a
            // view it will not get, and a warning to a console the
            // host never reads left the viewer on the previous page
            // looking as though the call had worked (ERR-1).
            throw new Error(
                `${LOG_PREFIX} navigateTo: no page with id "${pageId}". `
                + "Pass an id from the pages this viewer was given.");
        }

        this.activePageId = pageId;
        this.expandAncestors(pageId);
        this.renderTocTree();

        if (page.markdown)
        {
            this.renderContent(page.markdown);
        }
        else if (page.url)
        {
            this.fetchAndRenderContent(page.url);
        }

        if (this.options.onPageChange)
        {
            this.options.onPageChange(pageId);
        }
        logInfo("Navigated to:", pageId);
    }

    /** Renders markdown into the content area via MarkdownRenderer. */
    private renderContent(md: string): void
    {
        if (!this.contentEl) { return; }
        this.contentEl.innerHTML = "";

        const article = createElement("article", "docviewer-article");
        const renderer = getMdRenderer();

        // ADR-200. This used to warn and then set `article.textContent
        // = md` with pre-wrap, so a reader saw "## Heading" and
        // "**bold**" as literal characters and had no way to tell the
        // renderer had failed. The page looked like badly written
        // documentation rather than like a broken dependency. Fourth
        // component found substituting for an absent MarkdownRenderer,
        // after the three FALLBACK-9 recorded.
        if (!renderer)
        {
            throw new Error(
                `${LOG_PREFIX} MarkdownRenderer is required and window.`
                + "createMarkdownRenderer was not found. Load "
                + "components/markdownrenderer/markdownrenderer.js before "
                + "creating the viewer.");
        }

        renderer.render(md, article);
        logDebug("Rendered markdown");

        this.contentEl.appendChild(article);
        this.contentEl.appendChild(this.buildPrevNextNav());
        this.onContentRendered(article);
    }

    private async fetchAndRenderContent(url: string): Promise<void>
    {
        if (!this.contentEl) { return; }
        this.contentEl.innerHTML = "";

        const spinner = createElement("div", "docviewer-loading");
        spinner.innerHTML =
            '<div class="spinner-border spinner-border-sm" role="status">' +
            '<span class="visually-hidden">Loading...</span></div>';
        this.contentEl.appendChild(spinner);

        try
        {
            const response = await fetch(url);
            if (!response.ok) { throw new Error(`HTTP ${response.status}`); }
            const md = await response.text();
            this.renderContent(md);
        }
        catch (err)
        {
            logError("Fetch failed:", url, err);
            this.contentEl.innerHTML = "";
            const errEl = createElement("div", "docviewer-error");
            errEl.textContent = `Could not load: ${url}`;
            this.contentEl.appendChild(errEl);
        }
    }

    // ====================================================================
    // PRIVATE: CONTENT ENHANCEMENTS
    // ====================================================================

    private onContentRendered(article: HTMLElement): void
    {
        this.assignHeadingIds(article);
        this.addCodeCopyButtons(article);
        this.enhanceImages(article);
        this.enhanceVideos(article);
        this.buildOutline(article);

        if (this.options.onReady) { this.options.onReady(); }
    }

    private assignHeadingIds(article: HTMLElement): void
    {
        const headings = article.querySelectorAll("h1, h2, h3, h4, h5, h6");
        for (let i = 0; i < headings.length; i++)
        {
            const h = headings[i] as HTMLElement;
            if (!h.id)
            {
                h.id = this.slugify(h.textContent ?? `heading-${i}`);
                if (this.adopted) { this.undo.push(() => h.removeAttribute("id")); }
            }
        }
    }

    private slugify(text: string): string
    {
        return text.toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");
    }

    private addCodeCopyButtons(article: HTMLElement): void
    {
        const blocks = article.querySelectorAll("pre > code");
        for (let i = 0; i < blocks.length; i++)
        {
            const pre = blocks[i].parentElement;
            if (!pre) { continue; }
            // The stylesheet positions the button over the block (.docviewer-article pre).
            const btn = this.buildCopyButton(blocks[i] as HTMLElement);
            pre.appendChild(btn);
            if (this.adopted) { this.undo.push(() => btn.remove()); }
        }
    }

    private buildCopyButton(codeEl: HTMLElement): HTMLElement
    {
        const btn = createElement("button", "docviewer-copy-btn");
        setAttr(btn, { type: "button", "aria-label": "Copy code" });
        btn.textContent = this.labels.copy;

        btn.addEventListener("click", () =>
        {
            const text = codeEl.textContent ?? "";
            navigator.clipboard.writeText(text).then(() =>
            {
                btn.textContent = this.labels.copied;
                setTimeout(() => { btn.textContent = this.labels.copy; }, 2000);
            }).catch(() =>
            {
                logWarn("Clipboard write failed");
            });
        });
        return btn;
    }

    private enhanceImages(article: HTMLElement): void
    {
        const imgs = article.querySelectorAll("img");
        for (let i = 0; i < imgs.length; i++)
        {
            const img = imgs[i];
            if (img.classList.contains("docviewer-img")) { continue; }
            img.classList.add("docviewer-img");
            if (this.adopted) { this.undo.push(() => img.classList.remove("docviewer-img")); }
        }
    }

    private enhanceVideos(article: HTMLElement): void
    {
        const iframes = article.querySelectorAll("iframe");
        for (let i = 0; i < iframes.length; i++)
        {
            const iframe = iframes[i];
            if (iframe.parentElement?.classList.contains("docviewer-video-wrapper")) { continue; }
            const wrapper = createElement("div", "docviewer-video-wrapper");
            iframe.parentNode?.insertBefore(wrapper, iframe);
            wrapper.appendChild(iframe);
            if (this.adopted) { this.undo.push(() => { wrapper.replaceWith(iframe); }); }
        }
    }

    // ====================================================================
    // PRIVATE: OUTLINE PANEL
    // ====================================================================

    private buildOutlinePanel(): HTMLElement
    {
        const outline = createElement("aside", "docviewer-outline");
        outline.setAttribute("data-dui-region", "docviewer:outline");
        setAttr(outline, { "aria-label": this.labels.outline });

        const title = createElement("div", "docviewer-outline-title");
        title.textContent = this.labels.outline;
        outline.appendChild(title);

        this.outlineListEl = createElement("ul", "docviewer-outline-list");
        outline.appendChild(this.outlineListEl);

        return outline;
    }

    private buildOutline(article: HTMLElement): void
    {
        this.destroyObserver();
        this.headings = [];

        if (!this.outlineListEl) { return; }
        this.outlineListEl.innerHTML = "";

        const els = article.querySelectorAll("h2, h3");
        for (let i = 0; i < els.length; i++)
        {
            const h = els[i] as HTMLElement;
            const entry: HeadingEntry = {
                id: h.id,
                text: h.textContent ?? "",
                level: parseInt(h.tagName.charAt(1), 10),
                element: h
            };
            this.headings.push(entry);
            this.outlineListEl.appendChild(this.buildOutlineItem(entry));
        }

        this.setupScrollObserver();
    }

    private buildOutlineItem(entry: HeadingEntry): HTMLElement
    {
        const li = createElement("li", "docviewer-outline-item");
        if (entry.level === 3)
        {
            li.classList.add("docviewer-outline-sub");
        }

        const link = createElement("a", "docviewer-outline-link");
        link.textContent = entry.text;
        setAttr(link, { href: `#${entry.id}` });

        link.addEventListener("click", (e) =>
        {
            e.preventDefault();
            entry.element.scrollIntoView({ behavior: "smooth" });
        });

        li.appendChild(link);
        return li;
    }

    private setupScrollObserver(): void
    {
        if (this.headings.length === 0) { return; }

        this.observer = new IntersectionObserver(
            (entries) => this.onIntersection(entries),
            {
                // An adopted page scrolls as a document, so its headings cross the viewport.
                root: this.adopted ? null : this.contentEl,
                rootMargin: "-10% 0px -80% 0px",
                threshold: 0
            }
        );

        for (const h of this.headings)
        {
            this.observer.observe(h.element);
        }
    }

    private onIntersection(entries: IntersectionObserverEntry[]): void
    {
        for (const entry of entries)
        {
            if (entry.isIntersecting)
            {
                this.highlightOutlineItem(
                    (entry.target as HTMLElement).id
                );
            }
        }
    }

    private highlightOutlineItem(headingId: string): void
    {
        if (!this.outlineListEl) { return; }
        const links = this.outlineListEl.querySelectorAll(
            ".docviewer-outline-link"
        );

        for (let i = 0; i < links.length; i++)
        {
            const href = links[i].getAttribute("href");
            links[i].classList.toggle("active", href === `#${headingId}`);
        }
    }

    private destroyObserver(): void
    {
        if (this.observer)
        {
            this.observer.disconnect();
            this.observer = null;
        }
    }

    // ====================================================================
    // PRIVATE: PREV/NEXT NAVIGATION
    // ====================================================================

    private buildPrevNextNav(): HTMLElement
    {
        const nav = createElement("nav", "docviewer-prevnext");
        setAttr(nav, { "aria-label": "Page navigation" });

        const idx = this.flatPages.findIndex(
            p => p.id === this.activePageId
        );

        if (idx > 0)
        {
            nav.appendChild(this.buildNavLink(
                this.flatPages[idx - 1], "prev"
            ));
        }
        else
        {
            nav.appendChild(createElement("div"));
        }

        if (idx < this.flatPages.length - 1)
        {
            nav.appendChild(this.buildNavLink(
                this.flatPages[idx + 1], "next"
            ));
        }

        return nav;
    }

    private buildNavLink(page: DocPage, direction: string): HTMLElement
    {
        const link = createElement("button", `docviewer-nav-${direction}`);
        setAttr(link, {
            type: "button",
            "aria-label": direction === "prev"
                ? `Previous: ${page.title}`
                : `Next: ${page.title}`
        });
        link.addEventListener("click", () =>
        {
            this.navigateToPage(page.id);
        });

        const label = createElement("span", "docviewer-nav-label");
        label.textContent = direction === "prev"
            ? "\u2190 Previous" : "Next \u2192";

        const title = createElement("span", "docviewer-nav-title");
        title.textContent = page.title;

        link.appendChild(label);
        link.appendChild(title);
        return link;
    }

    // ====================================================================
    // PRIVATE: RESPONSIVE
    // ====================================================================

    private handleResize(): void
    {
        logTrace("resize handler");
        const w = window.innerWidth;

        if (this.outlineEl)
        {
            this.outlineEl.style.display = w < RESPONSIVE_OUTLINE_BP
                ? "none" : "";
        }

        if (this.tocEl && this.tocToggleBtn)
        {
            if (w < RESPONSIVE_TOC_BP)
            {
                this.tocEl.classList.add("docviewer-toc-collapsible");
                this.tocToggleBtn.style.display = "";
            }
            else
            {
                this.tocEl.classList.remove(
                    "docviewer-toc-collapsible",
                    "docviewer-toc-visible"
                );
                this.tocToggleBtn.style.display = "none";
            }
        }

        this.updateGridColumns();
    }

    private updateGridColumns(): void
    {
        if (!this.rootEl) { return; }

        const w = window.innerWidth;
        const showToc = this.options.showToc !== false;
        const showOutline = this.options.showOutline !== false;
        const tocW = this.options.tocWidth ?? DEFAULT_TOC_WIDTH;
        const outW = this.options.outlineWidth ?? DEFAULT_OUTLINE_WIDTH;

        const cols: string[] = [];

        if (showToc && w >= RESPONSIVE_TOC_BP) { cols.push(`${tocW}px`); }
        cols.push("1fr");
        if (showOutline && w >= RESPONSIVE_OUTLINE_BP)
        {
            cols.push(`${outW}px`);
        }

        this.rootEl.style.gridTemplateColumns = cols.join(" ");
    }
}

// ============================================================================
// FACTORY FUNCTION
// ============================================================================

// @entrypoint

/**
 * Creates a DocViewer three-column documentation layout.
 */
export function createDocViewer(
    options: DocViewerOptions
): DocViewerHandle
{
    if (!options.container)
    {
        logError("No container provided");
        throw new Error(
            `${LOG_PREFIX} options.container was not an element. `
            + "Pass the element to mount into, and check it for null before you do.");
    }

    if (!options.adopt && (!options.pages || options.pages.length === 0))
    {
        logError("No pages provided");
        throw new Error(`${LOG_PREFIX} pages are required, unless adopt is true`);
    }

    const inst = new DocViewer(options);

    return {
        navigateTo: (id) => inst.navigateTo(id),
        getActivePage: () => inst.getActivePage(),
        expandTocNode: (id) => inst.expandTocNode(id),
        collapseTocNode: (id) => inst.collapseTocNode(id),
        searchToc: (q) => inst.searchToc(q),
        getElement: () => inst.getElement(),
        destroy: () => inst.destroy()
    };
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createDocViewer =
    createDocViewer;
