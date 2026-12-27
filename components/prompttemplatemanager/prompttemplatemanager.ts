/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: PromptTemplateManager
 * 📜 PURPOSE: Two-pane CRUD interface for managing prompt templates with
 *             variable extraction, preview, tags, categories, and import/export.
 * 🔗 RELATES: [[EnterpriseTheme]], [[SplitLayout]], [[PromptTemplateManagerSpec]]
 * ⚡ FLOW: [Consumer App] -> [createPromptTemplateManager()] -> [SplitLayout]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

const LOG_PREFIX = "[PromptTemplateManager]";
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

const CLS = "promptmanager";
const SEARCH_DEBOUNCE_MS = 200;
const VARIABLE_DEBOUNCE_MS = 300;
/** The least width of the list beside the editor, and the least height of the list above it, in pixels. */
const LIST_MIN_WIDTH = 200;
const LIST_MIN_HEIGHT = 120;

let instanceCounter = 0;

const DEFAULT_KEY_BINDINGS: Record<string, string> = {
    save: "Ctrl+s",
    newTemplate: "Ctrl+n",
    togglePreview: "Ctrl+p",
    clearSearch: "Escape",
    searchDown: "ArrowDown",
};

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export type PromptVariableType = "text" | "number" | "select" | "textarea";

export interface PromptVariable
{
    name: string;
    defaultValue?: string;
    description?: string;
    type?: PromptVariableType;
    options?: string[];
    required?: boolean;
}

export interface PromptTemplate
{
    id: string;
    name: string;
    description?: string;
    content: string;
    category?: string;
    tags?: string[];
    variables?: PromptVariable[];
    version?: number;
    createdAt?: string;
    updatedAt?: string;
    author?: string;
    metadata?: Record<string, unknown>;
}

/** What the Use button hands over: the selected template with its variables filled in (#58). */
export interface PromptTemplateUse
{
    /** The template's id. */
    id: string;
    /** The template's name. */
    name: string;
    /** The prompt with each {{variable}} replaced by its filled value, as the preview shows it. */
    content: string;
    /** The filled values by variable name, as the form shows them. */
    variables: Record<string, string>;
}

export interface PromptTemplateManagerOptions
{
    /**
     * The templates to list, each with an id, a name and its prompt content, where {{name}} marks a variable.
     * The first is selected when the manager is shown. Default: none.
     */
    templates?: PromptTemplate[];
    /** The category names offered in each template's Category select, after "No category". Default: none. */
    categories?: string[];
    /** Shows the Preview button, which renders the prompt with the filled variables. Default: true. */
    showPreview?: boolean;
    /** Shows an input for each {{variable}} detected in the selected template's prompt. Default: true. */
    showVariableEditor?: boolean;
    /**
     * Shows the Import and Export buttons. Imports and exports stay in the user's browser: imported templates
     * fire no callback, and an export is a file download. Default: true.
     */
    showImportExport?: boolean;
    /** Shows the search box above the list, matching names, descriptions, categories and tags. Default: true. */
    showSearch?: boolean;
    /** CSS height of the prompt editor, such as "300px". Default: "300px". */
    editorHeight?: string;
    /** Starting width of the template list in pixels; the user can drag the divider. Default: 300. */
    listWidth?: number;
    /** CSS height of the whole manager, such as "600px". Default: "600px". */
    height?: string;
    /** Hides New, Save, Duplicate, Delete and the tag remove buttons; the prompt is read-only. Default: false. */
    readOnly?: boolean;
    /** Extra space-separated CSS classes added to the root element. Default: none. */
    cssClass?: string;
    /** Override default key combos. Keys are action names, values are combo strings. */
    keyBindings?: Partial<Record<string, string>>;
    onSave?: (template: PromptTemplate) => Promise<PromptTemplate>;
    onDelete?: (templateId: string) => Promise<boolean>;
    onDuplicate?: (template: PromptTemplate) => Promise<PromptTemplate>;
    onPreview?: (content: string, variables: Record<string, string>) => Promise<string>;
    onLoadTemplates?: () => Promise<PromptTemplate[]>;
    onSelect?: (template: PromptTemplate) => void;
    onChange?: (template: PromptTemplate) => void;
    /**
     * Fires when the user presses Use: the selected template, with its variables filled in, is the one to use.
     * The Use button shows only when this is given or something subscribes to the "use" channel, also in a
     * read-only library.
     */
    onUse?: (use: PromptTemplateUse) => void;
}

// ============================================================================
// HELPERS
// ============================================================================

function createElement(tag: string, cls?: string): HTMLElement
{
    const el = document.createElement(tag);
    if (cls) { el.className = cls; }
    return el;
}

function setAttr(el: HTMLElement, key: string, value: string): void
{
    el.setAttribute(key, value);
}

function generateId(): string
{
    return "tpl-" + Date.now() + "-" + (++instanceCounter);
}

function nowISO(): string
{
    return new Date().toISOString();
}

function safeCallback<T>(fn: () => T, fallback: T): T
{
    try { return fn(); }
    catch (e) { logError("Callback error:", e); return fallback; }
}

async function safeAsync<T>(
    fn: () => Promise<T>,
    fallback: T
): Promise<T>
{
    try { return await fn(); }
    catch (e) { logError("Async callback error:", e); return fallback; }
}

function debounce(fn: () => void, delayMs: number): () => void
{
    let timer: number | undefined;
    return (): void =>
    {
        clearTimeout(timer);
        timer = window.setTimeout(fn, delayMs);
    };
}

// ============================================================================
// VARIABLE EXTRACTION
// ============================================================================

function extractVariableNames(content: string): string[]
{
    const regex = /\{\{(\w+)\}\}/g;
    const names: string[] = [];
    const seen = new Set<string>();
    let match: RegExpExecArray | null;

    while ((match = regex.exec(content)) !== null)
    {
        const name = match[1];
        if (!seen.has(name))
        {
            seen.add(name);
            names.push(name);
        }
    }

    return names;
}

function mergeVariables(
    names: string[],
    existing: PromptVariable[]
): PromptVariable[]
{
    const existingMap = new Map<string, PromptVariable>();
    for (const v of existing) { existingMap.set(v.name, v); }

    return names.map(function(name)
    {
        const prev = existingMap.get(name);
        if (prev) { return prev; }
        return { name, type: "text" as PromptVariableType };
    });
}

function substituteVariables(
    content: string,
    values: Record<string, string>
): string
{
    return content.replace(
        /\{\{(\w+)\}\}/g,
        function(full, name) { return values[name] || full; }
    );
}

// ============================================================================
// SURFACE CONTRACT HELPERS (readiness step 2 B7)
// ============================================================================

/** The channels on() accepts (surface contract, B7). */
const SURFACE_CHANNELS = ["select", "save", "delete", "duplicate", "use"] as const;
type SurfaceChannel = typeof SURFACE_CHANNELS[number];

/** True for a non-null object that is not an array. */
function isPlainRecord(value: unknown): value is Record<string, unknown>
{
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * A plain-JSON copy of a template for a channel payload: no metadata, which is host data typed as an open record,
 * and nothing shared with the stored template.
 */
function toTemplatePayload(tpl: PromptTemplate): Record<string, unknown>
{
    const { metadata: _metadata, ...rest } = tpl;
    return JSON.parse(JSON.stringify(rest)) as Record<string, unknown>;
}

// ============================================================================
// CLASS: PromptTemplateManager
// ============================================================================

/**
 * The PromptTemplateManager surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here. Adding
 * one to the class does NOT add it here, which is the point — a new
 * method is API when somebody writes it into this interface.
 */
export interface PromptTemplateManagerHandle
{
    exportTemplates(): string;
    show(containerId: string): void;
    hide(): void;
    destroy(): void;
    getElement(): HTMLElement | null;
    getTemplates(): PromptTemplate[];
    setTemplates(templates: PromptTemplate[]): void;
    getSelectedTemplate(): PromptTemplate | null;
    selectTemplate(id: string): void;
    createTemplate(): void;
    deleteTemplate(id: string): void;
    duplicateTemplate(id: string): void;
    importTemplates(json: string): void;
    refresh(): Promise<void>;
    getPreviewContent(variables?: Record<string, string>): string;

    /**
     * The surface contract (additive): replaces the list from "templates" silently (no callback, no channel).
     * The selection stays when its id is still in the list, otherwise the first template is selected; filled
     * variables, an open preview and the search stay. A template with unsaved edits that the list still holds
     * keeps the user's edited copy, in the list's position, and its marker; one the list leaves out is dropped.
     * Unlike setTemplates(), which is unchanged. Any other slot, or a value that is not an array, throws.
     */
    setData(slot: string, value: unknown): void;
    /**
     * Subscribes to "select" (the id), "save" (the saved template), "delete" (the id), "duplicate" (the new
     * template) or "use" (a PromptTemplateUse); any other channel throws. A "use" subscriber shows the Use
     * button. Each fires after its legacy callback, and without it; save, delete and duplicate only once the
     * change has happened. Payloads are plain JSON copies. Returns the unsubscribe.
     */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** { selected, variables, preview }: the selected id or null, filled values by template id, the preview open. */
    getState(): Record<string, unknown>;
    /**
     * Silently (no callback, no channel) restores the keys given: selecting closes the preview, as the user's
     * selection does, unless preview is given too. An unknown selected id, or a value of the wrong type, throws.
     */
    setState(state: Record<string, unknown>): void;
}

export class PromptTemplateManager implements PromptTemplateManagerHandle
{
    private readonly instanceId: string;
    private readonly opts: PromptTemplateManagerOptions;
    private templates: PromptTemplate[] = [];
    private selectedId: string | null = null;
    private dirtyIds = new Set<string>();
    private variableValues = new Map<string, Record<string, string>>();
    private previewVisible = false;
    private destroyed = false;
    private shown = false;

    // Surface contract channel subscribers, one Set per declared channel (B7)
    private readonly channelHandlers = new Map<string, Set<(payload: unknown) => void>>(
        SURFACE_CHANNELS.map((channel) => [channel, new Set()]));

    // DOM
    private detailHeaderEl: HTMLElement | null = null;
    private useBtn: HTMLElement | null = null;
    private rootEl: HTMLElement | null = null;
    private splitEl: HTMLElement | null = null;
    private listPaneEl: HTMLElement | null = null;
    private listEl: HTMLElement | null = null;
    private searchInput: HTMLInputElement | null = null;
    private detailEl: HTMLElement | null = null;
    private nameInput: HTMLInputElement | null = null;
    private descInput: HTMLInputElement | null = null;
    private categorySelect: HTMLSelectElement | null = null;
    private tagsContainer: HTMLElement | null = null;
    private tagsInput: HTMLInputElement | null = null;
    private editorEl: HTMLTextAreaElement | null = null;
    private variablesSection: HTMLElement | null = null;
    private previewPanel: HTMLElement | null = null;
    private previewBtn: HTMLElement | null = null;
    private statusBar: HTMLElement | null = null;
    private importInput: HTMLInputElement | null = null;
    private emptyDetail: HTMLElement | null = null;

    // Debounced functions
    private debouncedSearch: (() => void) | null = null;
    private debouncedExtract: (() => void) | null = null;

    // ========================================================================
    // CONSTRUCTOR
    // ========================================================================

    constructor(options: PromptTemplateManagerOptions)
    {
        this.instanceId = CLS + "-" + (++instanceCounter);
        this.opts = options;
        this.templates = (options.templates || []).map(function(t)
        {
            return { ...t };
        });

        this.rootEl = this.buildRoot();
        this.debouncedSearch = debounce(
            () => this.filterTemplates(), SEARCH_DEBOUNCE_MS
        );
        this.debouncedExtract = debounce(
            () => this.onVariablesExtracted(), VARIABLE_DEBOUNCE_MS
        );

        logInfo("Created:", this.instanceId,
            "templates:", this.templates.length);
    }

    // ========================================================================
    // BUILD: ROOT STRUCTURE
    // ========================================================================

    private buildRoot(): HTMLElement
    {
        const root = createElement("div", CLS);
        setAttr(root, "id", this.instanceId);
        setAttr(root, "role", "region");
        setAttr(root, "aria-label", "Prompt Template Manager");

        if (this.opts.cssClass)
        {
            root.classList.add(...this.opts.cssClass.split(" "));
        }
        if (this.opts.readOnly) { root.classList.add(CLS + "-readonly"); }

        root.style.height = this.opts.height || "600px";

        root.appendChild(this.buildHeader());
        root.appendChild(this.buildBody());
        root.appendChild(this.buildStatusBar());
        this.importInput = this.buildImportInput();
        root.appendChild(this.importInput);

        root.addEventListener("keydown", (e) => this.onGlobalKeyDown(e));

        return root;
    }

    // ========================================================================
    // BUILD: HEADER
    // ========================================================================

    private buildHeader(): HTMLElement
    {
        const header = createElement("div", CLS + "-header");
        const title = createElement("h3", CLS + "-title");
        title.textContent = "Prompt Templates";
        header.appendChild(title);

        const actions = createElement("div", CLS + "-header-actions");
        if (!this.opts.readOnly)
        {
            actions.appendChild(this.buildHeaderBtn(
                "new", "bi-plus-lg", "New", "Create new template"
            ));
        }
        if (this.opts.showImportExport !== false)
        {
            actions.appendChild(this.buildHeaderBtn(
                "import", "bi-upload", "Import", "Import templates"
            ));
            actions.appendChild(this.buildHeaderBtn(
                "export", "bi-download", "Export", "Export templates"
            ));
        }
        header.appendChild(actions);
        return header;
    }

    private buildHeaderBtn(
        type: string, icon: string, label: string, ariaLabel: string
    ): HTMLElement
    {
        const btn = createElement("button", CLS + "-btn " + CLS + "-btn-" + type);
        setAttr(btn, "type", "button");
        setAttr(btn, "aria-label", ariaLabel);
        setAttr(btn, "title", ariaLabel);

        const i = createElement("i", "bi " + icon);
        setAttr(i, "aria-hidden", "true");
        btn.appendChild(i);

        const span = createElement("span");
        span.textContent = label;
        btn.appendChild(span);

        btn.addEventListener("click", () => this.onHeaderAction(type));
        return btn;
    }

    // ========================================================================
    // BUILD: BODY (SPLIT LAYOUT)
    // ========================================================================

    private buildBody(): HTMLElement
    {
        const body = createElement("div", CLS + "-body");

        this.splitEl = createElement("div", CLS + "-split");
        this.listPaneEl = this.buildListPane();
        // A custom property, so the stacked layout of a narrow manager can set the height instead (#181).
        const listWidth = this.opts.listWidth || 300;
        this.listPaneEl.style.setProperty("--promptmanager-list-width", listWidth + "px");
        this.splitEl.appendChild(this.listPaneEl);

        const divider = createElement("div", CLS + "-divider");
        this.bindDividerDrag(divider);
        this.splitEl.appendChild(divider);

        const detailContent = this.buildDetailPane();
        this.splitEl.appendChild(detailContent);

        body.appendChild(this.splitEl);
        return body;
    }

    /**
     * Drags the divider. Side by side it sets the list's width, and stacked on a narrow manager it sets the list's
     * height. A cancel puts the size back (TOUCH_EXPERIENCE.md section 9, item 5).
     */
    private bindDividerDrag(divider: HTMLElement): void
    {
        let stacked = false;
        let start = 0;
        let startSize = 0;
        let property = "";
        let before = "";

        const onMove = (e: PointerEvent): void =>
        {
            logTrace("pointermove handler:", { x: e.clientX, y: e.clientY });
            if (!this.listPaneEl) { return; }
            const delta = (stacked ? e.clientY : e.clientX) - start;
            const size = Math.max(stacked ? LIST_MIN_HEIGHT : LIST_MIN_WIDTH, startSize + delta);
            this.listPaneEl.style.setProperty(property, size + "px");
        };

        const endDrag = (e: PointerEvent): void =>
        {
            if (divider.hasPointerCapture(e.pointerId)) { divider.releasePointerCapture(e.pointerId); }
            divider.classList.remove(CLS + "-divider-active");
            divider.removeEventListener("pointermove", onMove);
            divider.removeEventListener("pointerup", onUp);
            divider.removeEventListener("pointercancel", onCancel);
        };

        const onUp = (e: PointerEvent): void => { endDrag(e); };

        const onCancel = (e: PointerEvent): void =>
        {
            endDrag(e);
            this.listPaneEl?.style.setProperty(property, before);
            logInfo("Divider drag cancelled, list size put back");
        };

        divider.addEventListener("pointerdown", (e: PointerEvent) =>
        {
            if (!this.listPaneEl || !this.splitEl) { return; }
            e.preventDefault();
            stacked = getComputedStyle(this.splitEl).flexDirection === "column";
            start = stacked ? e.clientY : e.clientX;
            const rect = this.listPaneEl.getBoundingClientRect();
            startSize = stacked ? rect.height : rect.width;
            property = stacked ? "--promptmanager-list-height" : "--promptmanager-list-width";
            before = this.listPaneEl.style.getPropertyValue(property);
            divider.setPointerCapture(e.pointerId);
            divider.classList.add(CLS + "-divider-active");
            divider.addEventListener("pointermove", onMove);
            divider.addEventListener("pointerup", onUp);
            divider.addEventListener("pointercancel", onCancel);
        });
    }

    // ========================================================================
    // BUILD: LIST PANE
    // ========================================================================

    private buildListPane(): HTMLElement
    {
        const pane = createElement("div", CLS + "-list-pane-inner");

        if (this.opts.showSearch !== false)
        {
            pane.appendChild(this.buildSearchRow());
        }

        this.listEl = createElement("div", CLS + "-list");
        this.listEl.setAttribute(
            "data-dui-region", "prompttemplatemanager:list");
        setAttr(this.listEl, "role", "listbox");
        setAttr(this.listEl, "aria-label", "Template list");
        pane.appendChild(this.listEl);

        this.renderTemplateList();
        return pane;
    }

    private buildSearchRow(): HTMLElement
    {
        const row = createElement("div", CLS + "-search");
        const icon = createElement("i", "bi bi-search " + CLS + "-search-icon");
        setAttr(icon, "aria-hidden", "true");
        row.appendChild(icon);

        this.searchInput = document.createElement("input");
        this.searchInput.type = "text";
        this.searchInput.className = CLS + "-search-input";
        setAttr(this.searchInput, "placeholder", "Search templates...");
        setAttr(this.searchInput, "aria-label", "Search templates");
        this.searchInput.addEventListener("input", () =>
        {
            logTrace("input handler");
            if (this.debouncedSearch) { this.debouncedSearch(); }
        });
        this.searchInput.addEventListener("keydown", (e) =>
            this.onSearchKeyDown(e));
        row.appendChild(this.searchInput);

        return row;
    }

    // ========================================================================
    // BUILD: DETAIL PANE
    // ========================================================================

    private buildDetailPane(): HTMLElement
    {
        const pane = createElement("div", CLS + "-detail-pane-inner");
        this.detailEl = createElement("div", CLS + "-detail");
        this.detailEl.setAttribute(
            "data-dui-region", "prompttemplatemanager:detail");
        this.detailEl.style.display = "none";

        this.detailEl.appendChild(this.buildDetailHeader());
        this.detailEl.appendChild(this.buildMetaSection());
        this.detailEl.appendChild(this.buildEditorSection());

        if (this.opts.showVariableEditor !== false)
        {
            this.variablesSection = createElement("div",
                CLS + "-variables-section");
            this.detailEl.appendChild(this.variablesSection);
        }

        if (this.opts.showPreview !== false)
        {
            this.detailEl.appendChild(this.buildPreviewSection());
        }

        pane.appendChild(this.detailEl);

        this.emptyDetail = createElement("div", CLS + "-detail-empty");
        this.emptyDetail.textContent = "Select a template to edit, "
            + "or click + New to create one.";
        pane.appendChild(this.emptyDetail);

        return pane;
    }

    private buildDetailHeader(): HTMLElement
    {
        const header = createElement("div", CLS + "-detail-header");

        this.nameInput = document.createElement("input");
        this.nameInput.type = "text";
        this.nameInput.className = CLS + "-name-input";
        setAttr(this.nameInput, "aria-label", "Template name");
        setAttr(this.nameInput, "placeholder", "Template name");
        this.nameInput.addEventListener("input", () => this.onFieldChange());
        header.appendChild(this.nameInput);

        if (!this.opts.readOnly)
        {
            header.appendChild(this.buildDetailActions());
        }

        this.detailHeaderEl = header;
        this.syncUseButton();
        return header;
    }

    /**
     * Shows the Use button while something takes its answer: onUse, or a "use" subscriber (#58). With neither,
     * the header is as it always was. It sits outside the read-only gate, because a read-only library is the
     * main case: the user picks a template, fills it in and uses it.
     */
    private syncUseButton(): void
    {
        const wanted = this.opts.onUse !== undefined || this.channelHandlers.get("use")!.size > 0;

        if (wanted && !this.useBtn && this.detailHeaderEl)
        {
            const btn = this.buildActionBtn("use", "bi-box-arrow-up-right", "Use template", "Use this template");
            btn.appendChild(document.createTextNode("Use"));
            this.detailHeaderEl.insertBefore(btn, this.nameInput!.nextSibling);
            this.useBtn = btn;
        }
        else if (!wanted && this.useBtn)
        {
            this.useBtn.remove();
            this.useBtn = null;
        }
    }

    /** Hands over the selected template, filled in: onUse first, then the "use" subscribers (#58). */
    private useSelected(): void
    {
        const tpl = this.getSelectedTemplate();
        if (!tpl) { return; }

        const use: PromptTemplateUse = {
            id: tpl.id,
            name: tpl.name,
            content: this.getPreviewContent(),
            variables: this.collectVariableValues(tpl.id),
        };

        logInfo("Use:", tpl.id);
        if (this.opts.onUse)
        {
            safeCallback(() => { this.opts.onUse!({ ...use, variables: { ...use.variables } }); }, undefined);
        }
        this.emitChannel("use", () => ({ ...use, variables: { ...use.variables } }));
    }

    private buildDetailActions(): HTMLElement
    {
        const acts = createElement("div", CLS + "-detail-actions");

        acts.appendChild(this.buildActionBtn(
            "save", "bi-floppy", "Save template", "Save (Ctrl+S)"
        ));
        acts.appendChild(this.buildActionBtn(
            "duplicate", "bi-copy", "Duplicate template", "Duplicate"
        ));
        acts.appendChild(this.buildActionBtn(
            "delete", "bi-trash3", "Delete template", "Delete"
        ));

        return acts;
    }

    private buildActionBtn(
        type: string, icon: string, ariaLabel: string, title: string
    ): HTMLElement
    {
        const btn = createElement("button",
            CLS + "-btn " + CLS + "-btn-" + type);
        setAttr(btn, "type", "button");
        setAttr(btn, "aria-label", ariaLabel);
        setAttr(btn, "title", title);

        const i = createElement("i", "bi " + icon);
        setAttr(i, "aria-hidden", "true");
        btn.appendChild(i);

        btn.addEventListener("click", () => this.onDetailAction(type));
        return btn;
    }

    // ========================================================================
    // BUILD: METADATA (CATEGORY + TAGS)
    // ========================================================================

    private buildMetaSection(): HTMLElement
    {
        const meta = createElement("div", CLS + "-detail-meta");
        meta.appendChild(this.buildCategoryField());
        meta.appendChild(this.buildTagsField());

        this.descInput = document.createElement("input");
        this.descInput.type = "text";
        this.descInput.className = CLS + "-desc-input";
        setAttr(this.descInput, "aria-label", "Template description");
        setAttr(this.descInput, "placeholder", "Description (optional)");
        this.descInput.addEventListener("input", () => this.onFieldChange());
        meta.insertBefore(this.descInput, meta.firstChild);

        return meta;
    }

    private buildCategoryField(): HTMLElement
    {
        const field = createElement("div", CLS + "-meta-field");
        const label = createElement("label", CLS + "-meta-label");
        label.textContent = "Category";
        setAttr(label, "for", this.instanceId + "-category");
        field.appendChild(label);

        this.categorySelect = document.createElement("select");
        this.categorySelect.className = CLS + "-category-select";
        this.categorySelect.id = this.instanceId + "-category";
        setAttr(this.categorySelect, "aria-label", "Template category");
        this.populateCategoryOptions();
        this.categorySelect.addEventListener("change",
            () => this.onFieldChange());
        field.appendChild(this.categorySelect);

        return field;
    }

    private populateCategoryOptions(): void
    {
        if (!this.categorySelect) { return; }
        this.categorySelect.innerHTML = "";

        const empty = document.createElement("option");
        empty.value = "";
        empty.textContent = "No category";
        this.categorySelect.appendChild(empty);

        const cats = this.opts.categories || [];
        for (const cat of cats)
        {
            const opt = document.createElement("option");
            opt.value = cat;
            opt.textContent = cat;
            this.categorySelect.appendChild(opt);
        }
    }

    private buildTagsField(): HTMLElement
    {
        const field = createElement("div", CLS + "-meta-field");
        const label = createElement("label", CLS + "-meta-label");
        label.textContent = "Tags";
        setAttr(label, "for", this.instanceId + "-tags");
        field.appendChild(label);

        this.tagsContainer = createElement("div", CLS + "-tags-container");
        this.tagsInput = document.createElement("input");
        this.tagsInput.type = "text";
        this.tagsInput.className = CLS + "-tags-input";
        this.tagsInput.id = this.instanceId + "-tags";
        setAttr(this.tagsInput, "placeholder", "Add tag...");
        setAttr(this.tagsInput, "aria-label", "Add tag");
        this.tagsInput.addEventListener("keydown",
            (e) => this.onTagKeyDown(e));
        this.tagsInput.addEventListener("blur",
            () => this.commitTagInput());
        this.tagsContainer.appendChild(this.tagsInput);
        field.appendChild(this.tagsContainer);

        return field;
    }

    // ========================================================================
    // BUILD: EDITOR & PREVIEW
    // ========================================================================

    private buildEditorSection(): HTMLElement
    {
        const section = createElement("div", CLS + "-editor-section");
        const label = createElement("label", CLS + "-editor-label");
        label.textContent = "Prompt";
        setAttr(label, "for", this.instanceId + "-content");
        section.appendChild(label);

        this.editorEl = document.createElement("textarea");
        this.editorEl.className = CLS + "-editor";
        this.editorEl.id = this.instanceId + "-content";
        setAttr(this.editorEl, "aria-label", "Prompt content");
        this.editorEl.style.height = this.opts.editorHeight || "300px";

        if (this.opts.readOnly)
        {
            setAttr(this.editorEl, "readonly", "true");
        }

        this.editorEl.addEventListener("input", () =>
        {
            logTrace("input handler");
            this.onFieldChange();
            if (this.debouncedExtract) { this.debouncedExtract(); }
        });
        section.appendChild(this.editorEl);

        return section;
    }

    private buildPreviewSection(): HTMLElement
    {
        const section = createElement("div", CLS + "-preview-section");

        this.previewBtn = createElement("button",
            CLS + "-btn " + CLS + "-btn-preview");
        setAttr(this.previewBtn, "type", "button");
        setAttr(this.previewBtn, "aria-expanded", "false");
        setAttr(this.previewBtn, "aria-controls",
            this.instanceId + "-preview");

        const icon = createElement("i", "bi bi-eye");
        setAttr(icon, "aria-hidden", "true");
        this.previewBtn.appendChild(icon);
        const span = createElement("span");
        span.textContent = "Preview";
        this.previewBtn.appendChild(span);
        this.previewBtn.addEventListener("click", () => this.togglePreview());
        section.appendChild(this.previewBtn);

        this.previewPanel = createElement("div", CLS + "-preview-panel");
        this.previewPanel.setAttribute(
            "data-dui-region", "prompttemplatemanager:preview-panel");
        this.previewPanel.id = this.instanceId + "-preview";
        setAttr(this.previewPanel, "role", "region");
        setAttr(this.previewPanel, "aria-label", "Template preview");
        this.previewPanel.style.display = "none";
        section.appendChild(this.previewPanel);

        return section;
    }

    // ========================================================================
    // BUILD: STATUS BAR & IMPORT INPUT
    // ========================================================================

    private buildStatusBar(): HTMLElement
    {
        this.statusBar = createElement("div", CLS + "-statusbar");
        setAttr(this.statusBar, "role", "status");
        setAttr(this.statusBar, "aria-live", "polite");
        this.updateStatusBar();
        return this.statusBar;
    }

    private buildImportInput(): HTMLInputElement
    {
        const input = document.createElement("input");
        input.type = "file";
        input.className = CLS + "-import-file";
        setAttr(input, "accept", ".json");
        setAttr(input, "aria-hidden", "true");
        input.style.display = "none";
        input.addEventListener("change", () => this.onImportFileSelected());
        return input;
    }

    // ========================================================================
    // TEMPLATE LIST RENDERING
    // ========================================================================

    private renderTemplateList(): void
    {
        if (!this.listEl) { return; }
        this.listEl.innerHTML = "";

        if (this.templates.length === 0)
        {
            this.appendListEmpty("No templates yet. Click + New to create one.");
            return;
        }

        for (const tpl of this.templates)
        {
            this.listEl.appendChild(this.buildListItem(tpl));
        }
    }

    private buildListItem(tpl: PromptTemplate): HTMLElement
    {
        const item = createElement("div", CLS + "-list-item");
        setAttr(item, "role", "option");
        setAttr(item, "data-template-id", tpl.id);
        const isSelected = tpl.id === this.selectedId;
        setAttr(item, "aria-selected", String(isSelected));
        if (isSelected) { item.classList.add(CLS + "-list-item-selected"); }
        if (this.dirtyIds.has(tpl.id))
        {
            item.classList.add(CLS + "-list-item-dirty");
        }

        const name = createElement("span", CLS + "-list-item-name");
        name.textContent = tpl.name || "Untitled";
        item.appendChild(name);

        if (tpl.category)
        {
            const cat = createElement("span", CLS + "-list-item-category");
            cat.textContent = tpl.category;
            item.appendChild(cat);
        }

        item.addEventListener("click", () => this.selectTemplate(tpl.id));
        return item;
    }

    private appendListEmpty(message: string): void
    {
        if (!this.listEl) { return; }
        const el = createElement("div", CLS + "-list-empty");
        el.textContent = message;
        this.listEl.appendChild(el);
    }

    // ========================================================================
    // DETAIL PANE RENDERING
    // ========================================================================

    private renderDetail(): void
    {
        const tpl = this.getSelectedTemplate();
        if (!tpl)
        {
            this.showEmptyDetail(true);
            return;
        }

        this.showEmptyDetail(false);
        this.populateNameAndDesc(tpl);
        this.populateCategory(tpl);
        this.renderTags(tpl.tags || []);
        if (this.editorEl) { this.editorEl.value = tpl.content || ""; }
        this.renderVariables();
        this.hidePreview();
        this.updateStatusBar();
    }

    private showEmptyDetail(show: boolean): void
    {
        if (this.detailEl)
        {
            this.detailEl.style.display = show ? "none" : "";
        }
        if (this.emptyDetail)
        {
            this.emptyDetail.style.display = show ? "" : "none";
        }
    }

    private populateNameAndDesc(tpl: PromptTemplate): void
    {
        if (this.nameInput) { this.nameInput.value = tpl.name || ""; }
        if (this.descInput) { this.descInput.value = tpl.description || ""; }
    }

    private populateCategory(tpl: PromptTemplate): void
    {
        if (this.categorySelect)
        {
            this.categorySelect.value = tpl.category || "";
        }
    }

    // ========================================================================
    // TAGS
    // ========================================================================

    private renderTags(tags: string[]): void
    {
        if (!this.tagsContainer || !this.tagsInput) { return; }

        // Remove existing tag badges
        const existing = this.tagsContainer.querySelectorAll(
            "." + CLS + "-tag"
        );
        existing.forEach(function(el) { el.remove(); });

        // Insert badges before the input
        for (const tag of tags)
        {
            const badge = this.buildTagBadge(tag);
            this.tagsContainer.insertBefore(badge, this.tagsInput);
        }
    }

    private buildTagBadge(tag: string): HTMLElement
    {
        const badge = createElement("span", CLS + "-tag");
        badge.appendChild(document.createTextNode(tag));

        if (!this.opts.readOnly)
        {
            const btn = createElement("button", CLS + "-tag-remove");
            setAttr(btn, "type", "button");
            setAttr(btn, "aria-label", "Remove tag " + tag);
            const icon = createElement("i", "bi bi-x");
            setAttr(icon, "aria-hidden", "true");
            btn.appendChild(icon);
            btn.addEventListener("click", () => this.removeTag(tag));
            badge.appendChild(btn);
        }

        return badge;
    }

    private onTagKeyDown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (e.key === "Enter" || e.key === ",")
        {
            e.preventDefault();
            this.commitTagInput();
        }
        else if (e.key === "Backspace" && this.tagsInput
            && this.tagsInput.value === "")
        {
            this.removeLastTag();
        }
    }

    private commitTagInput(): void
    {
        if (!this.tagsInput) { return; }
        const raw = this.tagsInput.value.trim();
        if (raw.length === 0) { return; }

        const newTags = raw.split(",").map(function(s)
        {
            return s.trim();
        }).filter(function(s) { return s.length > 0; });

        this.tagsInput.value = "";
        const tpl = this.getSelectedTemplate();
        if (!tpl) { return; }

        const current = tpl.tags || [];
        for (const tag of newTags)
        {
            if (current.indexOf(tag) < 0) { current.push(tag); }
        }
        tpl.tags = current;
        this.renderTags(current);
        this.markDirty();
    }

    private removeTag(tag: string): void
    {
        const tpl = this.getSelectedTemplate();
        if (!tpl || !tpl.tags) { return; }
        tpl.tags = tpl.tags.filter(function(t) { return t !== tag; });
        this.renderTags(tpl.tags);
        this.markDirty();
    }

    private removeLastTag(): void
    {
        const tpl = this.getSelectedTemplate();
        if (!tpl || !tpl.tags || tpl.tags.length === 0) { return; }
        tpl.tags.pop();
        this.renderTags(tpl.tags);
        this.markDirty();
    }

    // ========================================================================
    // VARIABLE RENDERING
    // ========================================================================

    private renderVariables(): void
    {
        if (!this.variablesSection) { return; }
        this.variablesSection.innerHTML = "";

        const tpl = this.getSelectedTemplate();
        if (!tpl) { return; }

        const names = extractVariableNames(tpl.content || "");
        tpl.variables = mergeVariables(names, tpl.variables || []);

        const heading = createElement("h4", CLS + "-variables-title");
        heading.textContent = "Variables (" + names.length + " detected)";
        this.variablesSection.appendChild(heading);

        if (names.length === 0)
        {
            const empty = createElement("div", CLS + "-variables-empty");
            empty.textContent = "No variables detected.";
            this.variablesSection.appendChild(empty);
            return;
        }

        const list = createElement("div", CLS + "-variables-list");
        for (const v of tpl.variables)
        {
            list.appendChild(this.buildVariableField(v, tpl.id));
        }
        this.variablesSection.appendChild(list);
    }

    private buildVariableField(
        variable: PromptVariable, tplId: string
    ): HTMLElement
    {
        const field = createElement("div", CLS + "-variable-field");
        const label = createElement("label", CLS + "-variable-label");
        label.textContent = variable.name;
        const inputId = this.instanceId + "-var-" + variable.name;
        setAttr(label, "for", inputId);
        field.appendChild(label);

        const input = this.buildVariableInput(variable, inputId, tplId);
        field.appendChild(input);

        return field;
    }

    private buildVariableInput(
        variable: PromptVariable,
        inputId: string,
        tplId: string
    ): HTMLElement
    {
        const values = this.variableValues.get(tplId) || {};
        const currentVal = values[variable.name]
            || variable.defaultValue || "";

        if (variable.type === "select" && variable.options)
        {
            return this.buildVariableSelect(
                variable, inputId, tplId, currentVal
            );
        }
        if (variable.type === "textarea")
        {
            return this.buildVariableTextarea(
                variable, inputId, tplId, currentVal
            );
        }

        const input = document.createElement("input");
        input.type = variable.type === "number" ? "number" : "text";
        input.className = CLS + "-variable-input";
        input.id = inputId;
        input.value = currentVal;
        setAttr(input, "data-variable", variable.name);
        input.addEventListener("input", () =>
            this.onVariableInput(tplId, variable.name, input.value));
        return input;
    }

    private buildVariableSelect(
        variable: PromptVariable,
        inputId: string,
        tplId: string,
        currentVal: string
    ): HTMLSelectElement
    {
        const sel = document.createElement("select");
        sel.className = CLS + "-variable-select";
        sel.id = inputId;
        for (const opt of (variable.options || []))
        {
            const o = document.createElement("option");
            o.value = opt;
            o.textContent = opt;
            if (opt === currentVal) { o.selected = true; }
            sel.appendChild(o);
        }
        sel.addEventListener("change", () =>
            this.onVariableInput(tplId, variable.name, sel.value));
        return sel;
    }

    private buildVariableTextarea(
        variable: PromptVariable,
        inputId: string,
        tplId: string,
        currentVal: string
    ): HTMLTextAreaElement
    {
        const ta = document.createElement("textarea");
        ta.className = CLS + "-variable-textarea";
        ta.id = inputId;
        ta.rows = 3;
        ta.value = currentVal;
        ta.addEventListener("input", () =>
            this.onVariableInput(tplId, variable.name, ta.value));
        return ta;
    }

    private onVariableInput(
        tplId: string, name: string, value: string
    ): void
    {
        logTrace("variable input");
        const values = this.variableValues.get(tplId) || {};
        values[name] = value;
        this.variableValues.set(tplId, values);
        if (this.previewVisible) { this.renderPreview(); }
    }

    private onVariablesExtracted(): void
    {
        this.renderVariables();
        this.updateStatusBar();
    }

    // ========================================================================
    // PREVIEW
    // ========================================================================

    private togglePreview(): void
    {
        this.previewVisible = !this.previewVisible;
        if (this.previewBtn)
        {
            setAttr(this.previewBtn, "aria-expanded",
                String(this.previewVisible));
            if (this.previewVisible)
            {
                this.previewBtn.classList.add(CLS + "-btn-preview-active");
            }
            else
            {
                this.previewBtn.classList.remove(CLS + "-btn-preview-active");
            }
        }

        if (this.previewVisible)
        {
            this.renderPreview();
        }
        else
        {
            this.hidePreview();
        }
    }

    private async renderPreview(): Promise<void>
    {
        if (!this.previewPanel) { return; }
        const tpl = this.getSelectedTemplate();
        if (!tpl) { return; }

        this.previewPanel.style.display = "";
        const values = this.collectVariableValues(tpl.id);

        if (this.opts.onPreview)
        {
            const result = await safeAsync(
                () => this.opts.onPreview!(tpl.content || "", values),
                "Preview failed"
            );
            this.previewPanel.textContent = result;
        }
        else
        {
            this.previewPanel.textContent = substituteVariables(
                tpl.content || "", values
            );
        }
    }

    private hidePreview(): void
    {
        this.previewVisible = false;
        if (this.previewPanel) { this.previewPanel.style.display = "none"; }
        if (this.previewBtn)
        {
            setAttr(this.previewBtn, "aria-expanded", "false");
            this.previewBtn.classList.remove(CLS + "-btn-preview-active");
        }
    }

    private collectVariableValues(tplId: string): Record<string, string>
    {
        return { ...(this.variableValues.get(tplId) || {}) };
    }

    // ========================================================================
    // STATUS BAR
    // ========================================================================

    private updateStatusBar(): void
    {
        if (!this.statusBar) { return; }
        this.statusBar.innerHTML = "";

        const tpl = this.getSelectedTemplate();
        if (!tpl)
        {
            this.statusBar.textContent = "No template selected";
            return;
        }

        this.appendStatusItem(
            "v" + (tpl.version || 1));
        this.appendStatusSep();
        this.appendStatusItem(
            tpl.updatedAt ? "Saved " + this.relativeTime(tpl.updatedAt) : "Not saved");
        this.appendStatusSep();
        const varCount = extractVariableNames(tpl.content || "").length;
        this.appendStatusItem(varCount + " variable" + (varCount !== 1 ? "s" : ""));
    }

    private appendStatusItem(text: string): void
    {
        const span = createElement("span", CLS + "-status-item");
        span.textContent = text;
        this.statusBar!.appendChild(span);
    }

    private appendStatusSep(): void
    {
        const sep = createElement("span", CLS + "-status-separator");
        setAttr(sep, "aria-hidden", "true");
        sep.textContent = "|";
        this.statusBar!.appendChild(sep);
    }

    private relativeTime(iso: string): string
    {
        const diff = Date.now() - new Date(iso).getTime();
        const mins = Math.floor(diff / 60000);
        if (mins < 1) { return "just now"; }
        if (mins < 60) { return mins + "m ago"; }
        const hrs = Math.floor(mins / 60);
        if (hrs < 24) { return hrs + "h ago"; }
        return Math.floor(hrs / 24) + "d ago";
    }

    // ========================================================================
    // SEARCH & FILTER
    // ========================================================================

    private filterTemplates(): void
    {
        if (!this.listEl || !this.searchInput) { return; }
        const query = this.searchInput.value.trim().toLowerCase();
        const items = this.listEl.querySelectorAll(
            "." + CLS + "-list-item"
        );

        // Remove old empty message
        const oldEmpty = this.listEl.querySelector("." + CLS + "-list-empty");
        if (oldEmpty) { oldEmpty.remove(); }

        let visibleCount = 0;
        items.forEach((el) =>
        {
            const htmlEl = el as HTMLElement;
            const tplId = htmlEl.getAttribute("data-template-id") || "";
            const tpl = this.templates.find(function(t)
            {
                return t.id === tplId;
            });

            if (!tpl)
            {
                htmlEl.style.display = "none";
                return;
            }

            const matches = query.length === 0
                || this.matchesSearch(tpl, query);

            // Keep selected template visible even if not matching
            if (matches || tplId === this.selectedId)
            {
                htmlEl.style.display = "";
                visibleCount++;
            }
            else
            {
                htmlEl.style.display = "none";
            }
        });

        if (visibleCount === 0 && query.length > 0)
        {
            this.appendListEmpty("No templates match your search.");
        }
    }

    private matchesSearch(tpl: PromptTemplate, query: string): boolean
    {
        const searchable = [
            tpl.name, tpl.description || "", tpl.category || "",
            ...(tpl.tags || [])
        ].join(" ").toLowerCase();
        return searchable.indexOf(query) >= 0;
    }

    private onSearchKeyDown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (this.matchesKeyCombo(e, "clearSearch"))
        {
            if (this.searchInput) { this.searchInput.value = ""; }
            this.filterTemplates();
            if (this.listEl) { this.listEl.focus(); }
        }
        else if (this.matchesKeyCombo(e, "searchDown"))
        {
            e.preventDefault();
            this.selectNextTemplate(1);
        }
    }

    // ========================================================================
    // FIELD CHANGES & DIRTY STATE
    // ========================================================================

    private onFieldChange(): void
    {
        logTrace("field input");
        const tpl = this.getSelectedTemplate();
        if (!tpl) { return; }

        this.syncFieldsToTemplate(tpl);
        this.markDirty();

        if (this.opts.onChange)
        {
            safeCallback(() => { this.opts.onChange!(tpl); }, undefined);
        }
    }

    private syncFieldsToTemplate(tpl: PromptTemplate): void
    {
        if (this.nameInput) { tpl.name = this.nameInput.value; }
        if (this.descInput) { tpl.description = this.descInput.value; }
        if (this.categorySelect) { tpl.category = this.categorySelect.value || undefined; }
        if (this.editorEl) { tpl.content = this.editorEl.value; }
    }

    private markDirty(): void
    {
        if (!this.selectedId) { return; }
        this.dirtyIds.add(this.selectedId);
        this.updateListItemDirty(this.selectedId, true);
    }

    private clearDirty(id: string): void
    {
        this.dirtyIds.delete(id);
        this.updateListItemDirty(id, false);
    }

    private updateListItemDirty(id: string, dirty: boolean): void
    {
        if (!this.listEl) { return; }
        const item = this.listEl.querySelector(
            "[data-template-id=\"" + id + "\"]"
        );
        if (!item) { return; }

        if (dirty)
        {
            item.classList.add(CLS + "-list-item-dirty");
        }
        else
        {
            item.classList.remove(CLS + "-list-item-dirty");
        }
    }

    // ========================================================================
    // ACTIONS: HEADER
    // ========================================================================

    private onHeaderAction(type: string): void
    {
        if (type === "new") { this.createTemplate(); }
        else if (type === "import") { this.triggerImport(); }
        else if (type === "export") { this.exportTemplates(); }
    }

    // ========================================================================
    // ACTIONS: DETAIL
    // ========================================================================

    private onDetailAction(type: string): void
    {
        if (type === "save") { this.handleSave(); }
        else if (type === "duplicate") { this.handleDuplicate(); }
        else if (type === "delete") { this.handleDelete(); }
        else if (type === "use") { this.useSelected(); }
    }

    // ========================================================================
    // SAVE
    // ========================================================================

    private async handleSave(): Promise<void>
    {
        const tpl = this.getSelectedTemplate();
        if (!tpl) { return; }

        if (!tpl.name || tpl.name.trim().length === 0)
        {
            logWarn("Template name is required");
            if (this.nameInput) { this.nameInput.focus(); }
            return;
        }

        tpl.updatedAt = nowISO();
        tpl.version = (tpl.version || 0) + 1;
        tpl.variables = mergeVariables(
            extractVariableNames(tpl.content || ""),
            tpl.variables || []
        );

        // ADR-148, and the most damaging site in this library before the fix.
        // safeAsync(onSave, tpl) turned a REJECTED save into the local copy,
        // after which clearDirty() ran unconditionally and logInfo reported
        // "Saved". The editor therefore showed the template as saved, dropped
        // the unsaved-changes marker, and the user navigated away and lost
        // the work — with no error surfaced at the point of loss.
        //
        // A save that fails keeps the edit, keeps the dirty marker, and says
        // so. The marker is the only thing standing between the user and
        // silent loss, so it is cleared on the success path ONLY.
        let stored = tpl;

        if (this.opts.onSave)
        {
            try
            {
                const saved = await this.opts.onSave(tpl);
                this.replaceTemplate(saved);
                stored = saved;
            }
            catch (err)
            {
                logError(
                    "Could not save template", tpl.id,
                    "— your changes are still here and still unsaved.",
                    "Try again, or copy the content elsewhere before closing.",
                    err);
                this.updateStatusBar();
                return;
            }
        }

        this.clearDirty(tpl.id);
        this.refreshListItem(tpl);
        this.updateStatusBar();
        logInfo("Saved:", tpl.id, "v" + tpl.version);
        this.emitChannel("save", () => toTemplatePayload(stored));
    }

    // ========================================================================
    // DELETE
    // ========================================================================

    private async handleDelete(): Promise<void>
    {
        const tpl = this.getSelectedTemplate();
        if (!tpl) { return; }

        if (this.opts.onDelete)
        {
            const ok = await safeAsync(
                () => this.opts.onDelete!(tpl.id), false
            );
            if (!ok) { return; }
        }

        const idx = this.templates.findIndex(function(t)
        {
            return t.id === tpl.id;
        });
        this.templates.splice(idx, 1);
        this.dirtyIds.delete(tpl.id);
        this.variableValues.delete(tpl.id);

        if (this.templates.length > 0)
        {
            const nextIdx = Math.min(idx, this.templates.length - 1);
            this.selectedId = this.templates[nextIdx].id;
        }
        else
        {
            this.selectedId = null;
        }

        this.renderTemplateList();
        this.renderDetail();
        logInfo("Deleted:", tpl.id);
        this.emitChannel("delete", () => tpl.id);
    }

    // ========================================================================
    // DUPLICATE
    // ========================================================================

    private async handleDuplicate(): Promise<void>
    {
        const tpl = this.getSelectedTemplate();
        if (!tpl) { return; }

        const copy: PromptTemplate = {
            ...tpl,
            id: "",
            name: tpl.name + " (Copy)",
            version: 1,
            createdAt: nowISO(),
            updatedAt: nowISO(),
            tags: tpl.tags ? [...tpl.tags] : [],
            variables: tpl.variables
                ? tpl.variables.map(function(v) { return { ...v }; })
                : []
        };

        // ADR-148. A rejected duplicate used to fall back to the local copy
        // and push it, creating a template the backend has never heard of —
        // which then looks real until the next refresh silently removes it.
        let added: PromptTemplate;

        if (this.opts.onDuplicate)
        {
            let result: PromptTemplate;

            try
            {
                result = await this.opts.onDuplicate(copy);
            }
            catch (err)
            {
                logError(
                    "Could not duplicate template", tpl.id,
                    "— nothing was added. Try again.", err);
                return;
            }

            if (!result.id) { result.id = generateId(); }
            this.templates.push(result);
            this.selectedId = result.id;
            added = result;
        }
        else
        {
            copy.id = generateId();
            this.templates.push(copy);
            this.selectedId = copy.id;
            added = copy;
        }

        this.renderTemplateList();
        this.renderDetail();
        logInfo("Duplicated:", tpl.id, "->", this.selectedId);
        this.emitChannel("duplicate", () => toTemplatePayload(added));
    }

    // ========================================================================
    // IMPORT / EXPORT
    // ========================================================================

    private triggerImport(): void
    {
        if (this.importInput)
        {
            this.importInput.value = "";
            this.importInput.click();
        }
    }

    private onImportFileSelected(): void
    {
        if (!this.importInput || !this.importInput.files) { return; }
        const file = this.importInput.files[0];
        if (!file) { return; }

        const reader = new FileReader();
        reader.onload = () =>
        {
            this.processImportData(reader.result as string);
        };
        reader.readAsText(file);
    }

    private processImportData(json: string): void
    {
        try
        {
            const parsed = JSON.parse(json);
            const rawList: unknown[] = Array.isArray(parsed)
                ? parsed
                : (parsed.templates || []);

            let imported = 0;
            for (const raw of rawList)
            {
                if (this.isValidTemplate(raw))
                {
                    const tpl = raw as PromptTemplate;
                    tpl.id = generateId();
                    this.templates.push(tpl);
                    imported++;
                }
                else
                {
                    logWarn("Skipping invalid template:", raw);
                }
            }

            if (imported > 0 && this.templates.length > 0)
            {
                this.selectedId = this.templates[
                    this.templates.length - imported
                ].id;
            }

            this.renderTemplateList();
            this.renderDetail();
            logInfo("Imported:", imported, "templates");
        }
        catch (e)
        {
            logWarn("Import failed:", e);
        }
    }

    private isValidTemplate(obj: unknown): boolean
    {
        if (!obj || typeof obj !== "object") { return false; }
        const t = obj as Record<string, unknown>;
        return typeof t.name === "string" && typeof t.content === "string";
    }

    public exportTemplates(): string
    {
        const data = {
            templates: this.templates,
            exportedAt: nowISO(),
            count: this.templates.length
        };
        const json = JSON.stringify(data, null, 2);
        this.downloadJson(json);
        logInfo("Exported:", this.templates.length, "templates");
        return json;
    }

    private downloadJson(data: string): void
    {
        const blob = new Blob([data], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const dateStr = new Date().toISOString().slice(0, 10);
        a.download = "prompt-templates-" + dateStr + ".json";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // ========================================================================
    // LIST KEYBOARD NAVIGATION
    // ========================================================================

    private selectNextTemplate(delta: number): void
    {
        if (this.templates.length === 0) { return; }
        const currentIdx = this.templates.findIndex(
            (t) => t.id === this.selectedId
        );
        let nextIdx = currentIdx + delta;
        if (nextIdx < 0) { nextIdx = this.templates.length - 1; }
        if (nextIdx >= this.templates.length) { nextIdx = 0; }
        this.selectTemplate(this.templates[nextIdx].id);
    }

    // ========================================================================
    // KEY BINDING HELPERS
    // ========================================================================

    private resolveKeyCombo(action: string): string
    {
        return this.opts.keyBindings?.[action]
            ?? DEFAULT_KEY_BINDINGS[action] ?? "";
    }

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
    // GLOBAL KEYBOARD
    // ========================================================================

    private onGlobalKeyDown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (this.matchesKeyCombo(e, "save"))
        {
            e.preventDefault();
            this.handleSave();
        }
        else if (this.matchesKeyCombo(e, "newTemplate"))
        {
            e.preventDefault();
            this.createTemplate();
        }
        else if (this.matchesKeyCombo(e, "togglePreview"))
        {
            e.preventDefault();
            this.togglePreview();
        }
    }

    // ========================================================================
    // HELPER: REPLACE & REFRESH LIST ITEM
    // ========================================================================

    private replaceTemplate(tpl: PromptTemplate): void
    {
        const idx = this.templates.findIndex(function(t)
        {
            return t.id === tpl.id;
        });
        if (idx >= 0) { this.templates[idx] = tpl; }
    }

    private refreshListItem(tpl: PromptTemplate): void
    {
        if (!this.listEl) { return; }
        const item = this.listEl.querySelector(
            "[data-template-id=\"" + tpl.id + "\"]"
        );
        if (!item) { return; }

        const nameEl = item.querySelector("." + CLS + "-list-item-name");
        if (nameEl) { nameEl.textContent = tpl.name || "Untitled"; }

        let catEl = item.querySelector("." + CLS + "-list-item-category");
        if (tpl.category)
        {
            if (!catEl)
            {
                catEl = createElement("span", CLS + "-list-item-category");
                item.appendChild(catEl);
            }
            catEl.textContent = tpl.category;
        }
        else if (catEl)
        {
            catEl.remove();
        }
    }

    // ========================================================================
    // PUBLIC API
    // ========================================================================

    public show(containerId: string): void
    {
        if (this.destroyed)
        {
            logWarn("Cannot show destroyed instance");
            return;
        }
        if (this.shown)
        {
            logWarn("Already shown");
            return;
        }

        const container = document.getElementById(containerId);
        if (!container)
        {
            // ERR-1. This logged and carried on, so the caller got a
            // handle to a component that was never mounted.
            throw new Error(
                `${LOG_PREFIX} Container "${containerId}" was not found. `
                + "Insert the element before showing it.");
        }

        if (this.rootEl) { container.appendChild(this.rootEl); }
        this.shown = true;

        // Select first template or load from callback
        if (this.templates.length > 0 && !this.selectedId)
        {
            this.selectTemplate(this.templates[0].id);
        }
        else if (this.templates.length === 0 && this.opts.onLoadTemplates)
        {
            this.refresh();
        }

        if (this.searchInput) { this.searchInput.focus(); }
        logInfo("Shown in:", containerId);
    }

    public hide(): void
    {
        if (this.rootEl && this.rootEl.parentNode)
        {
            this.rootEl.parentNode.removeChild(this.rootEl);
        }
        this.shown = false;
        logDebug("Hidden");
    }

    public destroy(): void
    {
        if (this.destroyed) { return; }
        this.destroyed = true;
        for (const handlers of this.channelHandlers.values()) { handlers.clear(); }
        this.hide();
        this.rootEl = null;
        this.splitEl = null;
        this.listPaneEl = null;
        logInfo("Destroyed:", this.instanceId);
    }

    public getElement(): HTMLElement | null
    {
        return this.rootEl;
    }

    public getTemplates(): PromptTemplate[]
    {
        return this.templates.map(function(t) { return { ...t }; });
    }

    public setTemplates(templates: PromptTemplate[]): void
    {
        this.templates = templates.map(function(t) { return { ...t }; });
        this.selectedId = null;
        this.dirtyIds.clear();
        this.renderTemplateList();

        if (this.templates.length > 0)
        {
            this.selectTemplate(this.templates[0].id);
        }
        else
        {
            this.renderDetail();
        }
    }

    public getSelectedTemplate(): PromptTemplate | null
    {
        if (!this.selectedId) { return null; }
        return this.templates.find(
            (t) => t.id === this.selectedId
        ) || null;
    }

    public selectTemplate(id: string): void
    {
        const tpl = this.templates.find(function(t) { return t.id === id; });
        if (!tpl)
        {
            // ADR-200. Selecting has no "already selected" reading for
            // an id that does not exist. The previous selection stayed
            // highlighted and `onSelect` never fired, so the caller saw
            // a manager that had ignored it (ERR-1).
            throw new Error(
                `${LOG_PREFIX} selectTemplate: no template with id "${id}". `
                + "Pass an id from getTemplates().");
        }

        this.selectedId = id;
        this.updateListSelection();
        this.renderDetail();

        if (this.opts.onSelect)
        {
            safeCallback(() => { this.opts.onSelect!(tpl); }, undefined);
        }

        this.emitChannel("select", () => id);
    }

    private updateListSelection(): void
    {
        if (!this.listEl) { return; }
        const items = this.listEl.querySelectorAll(
            "." + CLS + "-list-item"
        );
        items.forEach((el) =>
        {
            const tplId = el.getAttribute("data-template-id") || "";
            const selected = tplId === this.selectedId;
            setAttr(el as HTMLElement, "aria-selected", String(selected));
            if (selected)
            {
                el.classList.add(CLS + "-list-item-selected");
            }
            else
            {
                el.classList.remove(CLS + "-list-item-selected");
            }
        });
    }

    public createTemplate(): void
    {
        const tpl: PromptTemplate = {
            id: generateId(),
            name: "Untitled Template",
            content: "",
            version: 1,
            createdAt: nowISO(),
            updatedAt: nowISO()
        };

        this.templates.unshift(tpl);
        this.selectedId = tpl.id;
        this.renderTemplateList();
        this.renderDetail();

        if (this.nameInput)
        {
            this.nameInput.focus();
            this.nameInput.select();
        }

        logInfo("Created new template:", tpl.id);
    }

    public deleteTemplate(id: string): void
    {
        const prev = this.selectedId;
        this.selectedId = id;
        this.handleDelete();
        if (prev !== id) { this.selectedId = prev; }
    }

    public duplicateTemplate(id: string): void
    {
        const prev = this.selectedId;
        this.selectedId = id;
        this.handleDuplicate();
        if (prev !== id) { this.selectedId = prev; }
    }

    public importTemplates(json: string): void
    {
        this.processImportData(json);
    }

    public async refresh(): Promise<void>
    {
        if (!this.opts.onLoadTemplates)
        {
            logWarn("No onLoadTemplates callback");
            return;
        }

        // ADR-148. This used to be safeAsync(onLoadTemplates, []), which
        // turned a rejected load into an empty array and then wrote it over
        // the user's template list — a failed READ becoming an authoritative
        // empty WRITE, which is the mechanism that destroyed sessions in the
        // apps repo. It also logged "Refreshed: 0 templates", so the one line
        // a human would read reported success.
        //
        // A load that fails leaves the existing templates exactly as they
        // were and says so. There is nothing to replace them WITH.
        let loaded: PromptTemplate[];

        try
        {
            loaded = await this.opts.onLoadTemplates!();
        }
        catch (err)
        {
            logError(
                "Could not load templates; keeping the", this.templates.length,
                "already loaded. The list on screen may be out of date.", err);
            return;
        }

        this.setTemplates(loaded);
        logInfo("Refreshed:", loaded.length, "templates");
    }

    public getPreviewContent(
        variables?: Record<string, string>
    ): string
    {
        const tpl = this.getSelectedTemplate();
        if (!tpl) { return ""; }

        const values = variables
            || this.collectVariableValues(tpl.id);
        return substituteVariables(tpl.content || "", values);
    }

    // ========================================================================
    // SURFACE CONTRACT (additive, readiness step 2 B7)
    // ========================================================================

    /**
     * Replaces the list from the "templates" slot silently: no onSelect and no channel, unlike setTemplates(),
     * which resets to the first template and fires onSelect. An agent rewrites the list mid-conversation (B7-1),
     * so the selection stays when its id is still there, and the filled variables, an open preview, the search
     * and the list's scroll stay too. An unsaved edit is the user's draft: a dirty template the list still holds
     * keeps the local edited copy, in the list's position, and its marker. A dirty template the list leaves out is
     * dropped with its marker, because the agent removed it. Clean templates take the agent's rows.
     */
    public setData(slot: string, value: unknown): void
    {
        this.assertTemplatesSlot(slot, value);

        const previous = this.selectedId;
        const previewOpen = this.previewVisible;
        const scrollTop = this.listEl ? this.listEl.scrollTop : 0;

        this.mergeTemplates(value);

        const kept = previous !== null && this.templates.some((t) => t.id === previous);
        this.selectedId = kept ? previous
            : (this.templates.length > 0 ? this.templates[0].id : null);

        this.renderTemplateList();
        if (this.searchInput && this.searchInput.value.trim().length > 0) { this.filterTemplates(); }
        if (this.listEl) { this.listEl.scrollTop = scrollTop; }

        // A selected draft is already in the editor; leave it alone, caret and preview included. Otherwise
        // renderDetail() closes the preview, as any selection does; reopen it for the template still selected.
        if (!(kept && this.dirtyIds.has(previous as string)))
        {
            this.renderDetail();
            if (kept && previewOpen) { this.togglePreview(); }
        }

        logDebug("setData(templates):", this.templates.length, "templates; selected:", this.selectedId);
    }

    /** Throws unless `slot` is "templates" and `value` is a list. */
    private assertTemplatesSlot(slot: string, value: unknown): asserts value is PromptTemplate[]
    {
        if (slot !== "templates")
        {
            throw new Error(
                `${LOG_PREFIX} setData: unknown slot "${slot}". `
                + 'This component declares one slot, "templates".');
        }
        if (!Array.isArray(value))
        {
            throw new Error(
                `${LOG_PREFIX} setData("templates"): expected an array of templates, got `
                + `${value === null ? "null" : typeof value}. Pass the whole list, as getTemplates() returns it.`);
        }
    }

    /** Takes the agent's rows, keeping the local copy and dirty marker of each draft the list still holds. */
    private mergeTemplates(rows: PromptTemplate[]): void
    {
        const drafts = new Map(this.templates.filter((t) => this.dirtyIds.has(t.id)).map((t) => [t.id, t]));

        this.templates = rows.map(function(t)
        {
            const draft = drafts.get(t.id);
            return draft !== undefined ? draft : { ...t };
        });
        this.dirtyIds = new Set(this.templates.filter((t) => drafts.has(t.id)).map((t) => t.id));
    }

    /** Subscribes to a declared channel; returns the unsubscribe. */
    public on(channel: string, handler: (payload: unknown) => void): () => void
    {
        const handlers = this.channelHandlers.get(channel);
        if (!handlers)
        {
            throw new Error(
                `${LOG_PREFIX} on("${channel}"): unknown channel. `
                + `The channels are ${SURFACE_CHANNELS.map((c) => `"${c}"`).join(", ")}.`);
        }

        handlers.add(handler);
        if (channel === "use") { this.syncUseButton(); }

        return (): void =>
        {
            handlers.delete(handler);
            if (channel === "use") { this.syncUseButton(); }
        };
    }

    /** The selected id or null, the filled variable values by template id, and whether the preview is open. */
    public getState(): Record<string, unknown>
    {
        const variables: Record<string, Record<string, string>> = {};
        for (const [id, values] of this.variableValues) { variables[id] = { ...values }; }

        return { selected: this.selectedId, variables, preview: this.previewVisible };
    }

    /**
     * Restores state captured by getState() silently: no onSelect and no channel fires. Keys left out (or
     * undefined) are left alone. Selecting closes the preview, as the user's selection does, unless preview is
     * given too. An unknown selected id throws, as selectTemplate() does (ADR-200).
     */
    public setState(state: Record<string, unknown>): void
    {
        this.assertState(state);

        const { selected, variables, preview } = state;

        if (selected !== undefined)
        {
            this.selectedId = selected as string | null;
            this.updateListSelection();
            this.renderDetail();
        }

        if (variables !== undefined)
        {
            const entries = Object.entries(variables as Record<string, Record<string, string>>);
            this.variableValues = new Map(entries.map(([id, values]) => [id, { ...values }]));
            this.renderVariables();
            if (this.previewVisible) { this.renderPreview(); }
        }

        if (preview !== undefined && preview !== this.previewVisible) { this.togglePreview(); }
    }

    /** Throws, naming the key, unless every key setState() reads is valid; an unknown template id throws too. */
    private assertState(state: Record<string, unknown>): void
    {
        const { selected, variables, preview } = state;

        if (selected !== undefined && selected !== null && typeof selected !== "string")
        {
            throw new Error(
                `${LOG_PREFIX} setState: selected must be a template id or null, got ${typeof selected}.`);
        }
        if (typeof selected === "string" && !this.templates.some((t) => t.id === selected))
        {
            throw new Error(
                `${LOG_PREFIX} setState: no template with id "${selected}". `
                + "Pass an id from getTemplates().");
        }
        if (variables !== undefined && !(isPlainRecord(variables) && Object.values(variables).every(isPlainRecord)))
        {
            throw new Error(
                `${LOG_PREFIX} setState: variables must map template ids to { name: value } records, as getState() `
                + "returns them.");
        }
        if (preview !== undefined && typeof preview !== "boolean")
        {
            throw new Error(`${LOG_PREFIX} setState: preview must be true or false, got ${typeof preview}.`);
        }
    }

    /**
     * Delivers a channel payload to each subscriber, isolated by try/catch. The caller has already invoked the
     * legacy callback. Each subscriber gets its own fresh copy, built only when somebody listens.
     */
    private emitChannel(channel: SurfaceChannel, buildPayload: () => unknown): void
    {
        const handlers = this.channelHandlers.get(channel)!;
        if (handlers.size === 0) { return; }

        for (const handler of handlers)
        {
            try
            {
                handler(buildPayload());
            }
            catch (err)
            {
                logError(`Channel "${channel}" handler threw`, err);
            }
        }
    }
}

// ============================================================================
// CONVENIENCE FUNCTION
// ============================================================================

export function createPromptTemplateManager(
    options: PromptTemplateManagerOptions,
    containerId: string
): PromptTemplateManagerHandle
{
    const manager = new PromptTemplateManager(options);
    manager.show(containerId);
    return manager;
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createPromptTemplateManager = createPromptTemplateManager;
