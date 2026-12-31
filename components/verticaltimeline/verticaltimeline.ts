/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: VerticalTimeline
 * 📜 PURPOSE: An ordered list of entries along a vertical line, for
 *             processes, dated histories, roadmaps and page stories. Three
 *             layouts, dot, number or icon markers, done, current and
 *             upcoming states, and a line that fills by state or by scroll.
 * 🔗 RELATES: [[Timeline]], [[ActivityFeed]], [[Stepper]]
 * ⚡ FLOW: [Consumer App] -> [createVerticalTimeline(c, options)] -> [ol of entries]
 *         [Scroll] -> [one frame] -> [measure()] -> [--vtl-seg, active entry, activeChange]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[VerticalTimeline]";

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

const LAYOUTS = ["gutter", "single", "center"] as const;
const MARKERS = ["dot", "number", "icon"] as const;
const PROGRESSES = ["none", "status", "scroll"] as const;
const SIZES = ["sm", "md", "lg"] as const;
const STATES = ["done", "current", "upcoming"] as const;
const TONES = ["success", "warning", "danger", "info"] as const;
const LEVELS = [2, 3, 4, 5, 6] as const;

/** The text a screen reader hears for each state (spec section 5). */
const STATE_TEXT: Record<VerticalTimelineState, string> =
{
    done: "Done",
    current: "Current step",
    upcoming: "Upcoming",
};

const DEFAULT_DATE_FORMAT: Intl.DateTimeFormatOptions = { year: "numeric", month: "short", day: "numeric" };

const CHANNELS = ["entryClick", "activeChange"] as const;

// ============================================================================
// INTERFACES
// ============================================================================

/** An entry's place in a process or roadmap. */
export type VerticalTimelineState = typeof STATES[number];

/** A marker color that overrides the state's color. */
export type VerticalTimelineTone = typeof TONES[number];

/** Where the line, the labels and the content sit. */
export type VerticalTimelineLayout = typeof LAYOUTS[number];

/** What each marker shows. */
export type VerticalTimelineMarker = typeof MARKERS[number];

/** How the line fills. */
export type VerticalTimelineProgress = typeof PROGRESSES[number];

/** The density preset. */
export type VerticalTimelineSize = typeof SIZES[number];

/** One entry on the line. */
export interface VerticalTimelineEntry
{
    /** Unique within the timeline. */
    id: string;
    /** A date, formatted by dateFormat, or any text such as "01. Design". */
    label?: Date | string;
    /** A short line above the title. */
    eyebrow?: string;
    /** The entry's heading. */
    title: string;
    /** Plain text below the title. */
    body?: string;
    /** A bullet list below the body. */
    items?: string[];
    /** An image. In the center layout it sits on the side opposite the text. */
    image?: { src: string; alt: string };
    /** Small labels below the content. */
    tags?: string[];
    /** A full icon class from any pack, such as "bi bi-flag" or "fluent-ui-flag-16-regular". */
    icon?: string;
    /** The entry's place in a process or roadmap. */
    state?: VerticalTimelineState;
    /** A color for the marker that overrides the state's color. */
    tone?: VerticalTimelineTone;
    /** Host only: an element, placed after the fields. */
    content?: HTMLElement;
    /** Host only: passed back to onEntryClick and onActiveChange, never rendered. */
    data?: unknown;
}

/** Configuration options for the VerticalTimeline component. */
export interface VerticalTimelineOptions
{
    /** The entries, in order. Default: none. */
    entries?: VerticalTimelineEntry[];
    /** Where the line, the labels and the content sit. Default: "gutter". */
    layout?: VerticalTimelineLayout;
    /** In the center layout, puts the content on alternate sides. Default: true. */
    alternate?: boolean;
    /** What each marker shows. Default: "dot". */
    marker?: VerticalTimelineMarker;
    /** How the line fills: by state up to the current entry, or as the reader scrolls. Default: "none". */
    progress?: VerticalTimelineProgress;
    /** The density preset. Default: "md". */
    size?: VerticalTimelineSize;
    /** Makes each entry a button that sends entryClick. Default: false. */
    interactive?: boolean;
    /** Makes each title a heading of this level. Default: a paragraph, so the page's heading order holds. */
    headingLevel?: 2 | 3 | 4 | 5 | 6;
    /** How a date label is written. Default: { year: "numeric", month: "short", day: "numeric" }. */
    dateFormat?: Intl.DateTimeFormatOptions;
    /** The locale for date labels, such as "en-US". Default: the browser's. */
    locale?: string;
    /** A CSS length. The timeline then scrolls inside itself. */
    height?: string;
    /** Host only: the element that scrolls, for a timeline in a scrolling panel. Default: the page. */
    scrollContainer?: HTMLElement;
    /** The list's accessible name. Default: "Timeline". */
    ariaLabel?: string;
    /** Additional CSS class(es) on the root. */
    cssClass?: string;
    /** Called with the entry when an interactive entry is clicked. */
    onEntryClick?: (entry: VerticalTimelineEntry) => void;
    /** Called with the entry, or null, when the active entry changes in scroll mode. */
    onActiveChange?: (entry: VerticalTimelineEntry | null) => void;
}

/**
 * The VerticalTimeline surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here.
 */
export interface VerticalTimelineHandle
{
    /** Replaces all entries. */
    setEntries(entries: VerticalTimelineEntry[]): void;
    /** Adds entries at the end. */
    appendEntries(entries: VerticalTimelineEntry[]): void;
    /** Changes the fields of one entry. Throws for an unknown id or a changed id. */
    updateEntry(id: string, patch: Partial<VerticalTimelineEntry>): void;
    /** Makes the entry current, earlier entries done and later ones upcoming. Null clears every state. */
    setCurrent(id: string | null): void;
    /** Scrolls the scrolling area so the entry's marker is on the reading line. */
    scrollToEntry(id: string): void;
    /** A copy of the entries. */
    getEntries(): VerticalTimelineEntry[];
    /** The active entry in scroll mode, or null. */
    getActiveEntry(): VerticalTimelineEntry | null;
    getElement(): HTMLElement | null;

    /** The surface contract: the one slot is "entries". */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "entryClick" or "activeChange", each { id, title } or null. Returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** { currentId }: the current entry's id, or null. */
    getState(): Record<string, unknown>;
    /** Restores { currentId } through setCurrent. */
    setState(state: Record<string, unknown>): void;
    /** Removes all DOM, listeners and observers. Idempotent. */
    destroy(): void;
}

type Channel = typeof CHANNELS[number];

// ============================================================================
// DOM HELPERS
// ============================================================================

/** Create an element with an optional class name. */
function createElement<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string): HTMLElementTagNameMap[K]
{
    const el = document.createElement(tag);
    if (className)
    {
        el.className = className;
    }
    return el;
}

/** An element with its text set safely. */
function textElement<K extends keyof HTMLElementTagNameMap>(tag: K, text: string,
    className?: string): HTMLElementTagNameMap[K]
{
    const el = createElement(tag, className);
    el.textContent = text;
    return el;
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
            + "Insert the element before creating the timeline.");
    }
    return found;
}

/** A value kept between 0 and 1. */
function clamp01(n: number): number
{
    return Math.min(1, Math.max(0, n));
}

// ============================================================================
// CHECKS
// ============================================================================

function checkChoice(name: string, value: unknown, allowed: readonly unknown[]): void
{
    if (value !== undefined && !allowed.includes(value))
    {
        throw new Error(`${LOG_PREFIX} ${name} "${String(value)}": choose one of ${allowed.join(", ")}.`);
    }
}

function checkOptions(options: VerticalTimelineOptions): void
{
    checkChoice("layout", options.layout, LAYOUTS);
    checkChoice("marker", options.marker, MARKERS);
    checkChoice("progress", options.progress, PROGRESSES);
    checkChoice("size", options.size, SIZES);
    checkChoice("headingLevel", options.headingLevel, LEVELS);
    if (options.height !== undefined && options.scrollContainer !== undefined)
    {
        throw new Error(`${LOG_PREFIX} Give height or scrollContainer, not both: with a height the timeline `
            + "scrolls inside itself.");
    }
    if (options.entries !== undefined && !Array.isArray(options.entries))
    {
        throw new Error(`${LOG_PREFIX} entries must be a list.`);
    }
}

function checkStrings(id: string, name: string, list: unknown): void
{
    if (list !== undefined && (!Array.isArray(list) || list.some(s => typeof s !== "string")))
    {
        throw new Error(`${LOG_PREFIX} Entry "${id}": ${name} must be a list of text.`);
    }
}

function checkEntry(entry: VerticalTimelineEntry): void
{
    if (typeof entry.id !== "string" || entry.id.length === 0)
    {
        throw new Error(`${LOG_PREFIX} Each entry needs an id.`);
    }
    if (typeof entry.title !== "string" || entry.title.length === 0)
    {
        throw new Error(`${LOG_PREFIX} Entry "${entry.id}" needs a title.`);
    }
    checkChoice(`Entry "${entry.id}" state`, entry.state, STATES);
    checkChoice(`Entry "${entry.id}" tone`, entry.tone, TONES);
    if (entry.label instanceof Date && Number.isNaN(entry.label.getTime()))
    {
        throw new Error(`${LOG_PREFIX} Entry "${entry.id}" has a label that is not a valid date.`);
    }
    checkStrings(entry.id, "items", entry.items);
    checkStrings(entry.id, "tags", entry.tags);
    if (entry.image !== undefined && (typeof entry.image.src !== "string" || entry.image.src.length === 0
        || typeof entry.image.alt !== "string"))
    {
        throw new Error(`${LOG_PREFIX} Entry "${entry.id}": an image needs a src and an alt, which may be empty.`);
    }
}

/** Checks every entry, the ids and the one current entry. */
function checkEntries(entries: VerticalTimelineEntry[]): void
{
    const seen = new Set<string>();
    let current = 0;
    for (const entry of entries)
    {
        checkEntry(entry);
        if (seen.has(entry.id))
        {
            throw new Error(`${LOG_PREFIX} The id "${entry.id}" is used more than once.`);
        }
        seen.add(entry.id);
        current += entry.state === "current" ? 1 : 0;
    }
    if (current > 1)
    {
        throw new Error(`${LOG_PREFIX} At most one entry can be current, and ${current} are.`);
    }
}

// ============================================================================
// COMPONENT CLASS
// ============================================================================

/**
 * ⚓ COMPONENT: VerticalTimeline
 *
 * Each entry but the last draws the segment of line down to the next marker,
 * and the stylesheet fills a segment with scaleY(var(--vtl-seg)). So the
 * "none" and "status" fills need no measurement: done and reached entries
 * set --vtl-seg to 1 in CSS. Only "scroll" measures, once per frame.
 *
 * @example
 * createVerticalTimeline("history", {
 *     entries: [{ id: "a", label: new Date(2021, 4, 1), title: "Reached 5,000 customers" }],
 * });
 */
export class VerticalTimeline implements VerticalTimelineHandle
{
    private readonly options: VerticalTimelineOptions;
    private readonly dateFormat: Intl.DateTimeFormat;
    private readonly reduceMotion: boolean;
    private entries: VerticalTimelineEntry[] = [];
    private readonly items = new Map<string, HTMLLIElement>();
    private rootEl: HTMLElement | null = null;
    private readonly listEl: HTMLOListElement;
    private readonly scrollEl: HTMLElement | null = null;
    private readonly handlers: Record<Channel, Set<(payload: unknown) => void>> =
        { entryClick: new Set(), activeChange: new Set() };
    private activeId: string | null = null;
    private frame = 0;
    private revealer: IntersectionObserver | null = null;
    private resizer: ResizeObserver | null = null;
    private readonly onClick = (e: MouseEvent): void => { this.handleClick(e); };
    private readonly onKeydown = (e: KeyboardEvent): void => { this.handleKeydown(e); };
    private readonly onScroll = (): void => { this.schedule(); };

    constructor(container: HTMLElement, options: VerticalTimelineOptions)
    {
        checkOptions(options);
        checkEntries(options.entries ?? []);
        this.options = options;
        this.dateFormat = new Intl.DateTimeFormat(options.locale, options.dateFormat ?? DEFAULT_DATE_FORMAT);
        this.reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        const root = createElement("div", this.rootClasses());
        this.listEl = createElement("ol", "vtl-list");
        this.listEl.setAttribute("aria-label", options.ariaLabel ?? "Timeline");
        if (options.height !== undefined)
        {
            this.scrollEl = createElement("div", "vtl-scroll");
            this.scrollEl.setAttribute("data-dui-region", "verticaltimeline:vtl-scroll");
            this.scrollEl.style.height = options.height;
            this.scrollEl.appendChild(this.listEl);
            root.appendChild(this.scrollEl);
        }
        else
        {
            root.appendChild(this.listEl);
        }
        this.rootEl = root;
        root.addEventListener("click", this.onClick);
        root.addEventListener("keydown", this.onKeydown);
        if (this.isScroll())
        {
            this.startScroll();
        }
        container.appendChild(root);
        this.render((options.entries ?? []).map(e => ({ ...e })));
        logInfo("Created", this.entries.length, "entries", this.layout(), this.progress());
    }

    // ========================================================================
    // DATA
    // ========================================================================

    setEntries(entries: VerticalTimelineEntry[]): void
    {
        checkEntries(entries);
        this.render(entries.map(e => ({ ...e })));
        logDebug("Set", entries.length, "entries");
    }

    appendEntries(entries: VerticalTimelineEntry[]): void
    {
        checkEntries([...this.entries, ...entries]);
        const start = this.entries.length;
        for (const [i, entry] of entries.entries())
        {
            const copy = { ...entry };
            this.entries.push(copy);
            this.listEl.appendChild(this.buildItem(copy, start + i));
        }
        this.refresh();
        logDebug("Appended", entries.length, "entries");
    }

    updateEntry(id: string, patch: Partial<VerticalTimelineEntry>): void
    {
        const index = this.indexOf(id);
        if (patch.id !== undefined && patch.id !== id)
        {
            throw new Error(`${LOG_PREFIX} updateEntry("${id}"): the id cannot change.`);
        }
        const next = { ...this.entries[index], ...patch };
        const all = [...this.entries];
        all[index] = next;
        checkEntries(all);
        this.entries = all;
        this.replaceItem(index);
        this.refresh();
        logDebug("Updated", id);
    }

    setCurrent(id: string | null): void
    {
        const index = id === null ? -1 : this.indexOf(id);
        this.entries = this.entries.map((entry, i) =>
        {
            const copy = { ...entry };
            if (index < 0) { delete copy.state; }
            else { copy.state = i < index ? "done" : (i === index ? "current" : "upcoming"); }
            return copy;
        });
        this.entries.forEach((_, i) => this.replaceItem(i));
        this.refresh();
        logDebug("Current", id);
    }

    scrollToEntry(id: string): void
    {
        const li = this.items.get(this.entries[this.indexOf(id)].id) as HTMLLIElement;
        const rect = (li.querySelector(".vtl-marker") as HTMLElement).getBoundingClientRect();
        const top = (rect.top + rect.bottom) / 2 - this.readingLine();
        const area = this.scrollArea();
        const behavior: ScrollBehavior = this.reduceMotion ? "auto" : "smooth";
        if (area === window) { window.scrollBy({ top, behavior }); }
        else { (area as HTMLElement).scrollBy({ top, behavior }); }
        logDebug("Scrolled to", id);
    }

    getEntries(): VerticalTimelineEntry[]
    {
        return this.entries.map(e => ({ ...e }));
    }

    getActiveEntry(): VerticalTimelineEntry | null
    {
        const entry = this.entries.find(e => e.id === this.activeId);
        return entry ? { ...entry } : null;
    }

    getElement(): HTMLElement | null
    {
        return this.rootEl;
    }

    destroy(): void
    {
        if (!this.rootEl) { return; }
        this.rootEl.removeEventListener("click", this.onClick);
        this.rootEl.removeEventListener("keydown", this.onKeydown);
        if (this.isScroll())
        {
            this.scrollArea().removeEventListener("scroll", this.onScroll);
            cancelAnimationFrame(this.frame);
            this.revealer?.disconnect();
            this.resizer?.disconnect();
        }
        this.handlers.entryClick.clear();
        this.handlers.activeChange.clear();
        this.items.clear();
        this.rootEl.remove();
        this.rootEl = null;
        logDebug("Destroyed");
    }

    // ========================================================================
    // SURFACE CONTRACT
    // ========================================================================

    setData(slot: string, value: unknown): void
    {
        if (slot !== "entries")
        {
            throw new Error(`${LOG_PREFIX} setData("${slot}"): the only slot is "entries".`);
        }
        this.setEntries(value as VerticalTimelineEntry[]);
    }

    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (!(CHANNELS as readonly string[]).includes(channel))
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the channels are ${CHANNELS.join(" and ")}.`);
        }
        const set = this.handlers[channel as Channel];
        set.add(handler);
        return () => { set.delete(handler); };
    }

    getState(): Record<string, unknown>
    {
        return { currentId: this.entries.find(e => e.state === "current")?.id ?? null };
    }

    setState(state: Record<string, unknown>): void
    {
        if ("currentId" in state)
        {
            this.setCurrent(state.currentId as string | null);
        }
    }

    // ========================================================================
    // BEHAVIOR
    // ========================================================================

    /** A click on an entry's button reports the entry, to the option first and then the channel. */
    private handleClick(e: MouseEvent): void
    {
        const hit = (e.target as Element | null)?.closest(".vtl-hit");
        const id = hit?.closest("li.vtl-entry")?.getAttribute("data-id");
        if (!hit || !id) { return; }
        const entry = this.entries[this.indexOf(id)];
        this.focusHit(hit as HTMLButtonElement);
        this.emit("entryClick", entry, () => this.options.onEntryClick?.(entry));
    }

    /** Up and Down move between entries, Home and End to the ends. The button does Enter and Space itself. */
    private handleKeydown(e: KeyboardEvent): void
    {
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        const hit = (e.target as Element | null)?.closest(".vtl-hit");
        if (!hit) { return; }
        const hits = Array.from(this.listEl.querySelectorAll<HTMLButtonElement>(".vtl-hit"));
        const at = hits.indexOf(hit as HTMLButtonElement);
        const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: hits.length - 1 }[e.key];
        if (to === undefined || to < 0 || to >= hits.length) { return; }
        e.preventDefault();
        this.focusHit(hits[to]);
    }

    /** Moves the one tab stop to a button and focuses it. */
    private focusHit(hit: HTMLButtonElement): void
    {
        for (const other of this.listEl.querySelectorAll<HTMLButtonElement>(".vtl-hit"))
        {
            other.tabIndex = other === hit ? 0 : -1;
        }
        hit.focus();
    }

    /** Calls the option's callback, then each channel handler, with { id, title } or null. */
    private emit(channel: Channel, entry: VerticalTimelineEntry | null, legacy: () => void): void
    {
        try
        {
            legacy();
        }
        catch (err)
        {
            logError(`Option callback for "${channel}" threw:`, err);
        }
        const payload = entry ? { id: entry.id, title: entry.title } : null;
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

    // ========================================================================
    // SCROLL MODE
    // ========================================================================

    private startScroll(): void
    {
        this.scrollArea().addEventListener("scroll", this.onScroll, { passive: true });
        this.resizer = new ResizeObserver(() => { this.schedule(); });
        this.resizer.observe(this.listEl);
        if (this.reduceMotion) { return; }
        const root = this.options.scrollContainer ?? this.scrollEl;
        this.revealer = new IntersectionObserver((records) =>
        {
            for (const record of records)
            {
                if (!record.isIntersecting) { continue; }
                record.target.classList.remove("vtl-pending");
                this.revealer?.unobserve(record.target);
            }
        }, { root, rootMargin: "0px 0px -10% 0px" });
    }

    /** The element that scrolls in scroll mode, or the window. */
    private scrollArea(): HTMLElement | Window
    {
        return this.options.scrollContainer ?? this.scrollEl ?? window;
    }

    /** The middle of the scrolling area, in viewport pixels. */
    private readingLine(): number
    {
        const area = this.scrollArea();
        if (area === window) { return window.innerHeight / 2; }
        const el = area as HTMLElement;
        return el.getBoundingClientRect().top + el.clientHeight / 2;
    }

    /** At most one measurement per frame. */
    private schedule(): void
    {
        if (this.frame !== 0) { return; }
        this.frame = requestAnimationFrame(() =>
        {
            this.frame = 0;
            this.measure();
        });
    }

    /** Reads every rectangle first, then writes the fills and the active entry. */
    private measure(): void
    {
        if (!this.rootEl) { return; }
        const line = this.readingLine();
        const reads = this.entries.map((entry) =>
        {
            const li = this.items.get(entry.id) as HTMLLIElement;
            const marker = (li.querySelector(".vtl-marker") as HTMLElement).getBoundingClientRect();
            const segment = li.querySelector<HTMLElement>(".vtl-segment");
            const rect = segment?.getBoundingClientRect();
            const fill = rect === undefined ? 0
                : (rect.height > 0 ? clamp01((line - rect.top) / rect.height) : (line >= rect.top ? 1 : 0));
            return { li, segment, fill, passed: (marker.top + marker.bottom) / 2 <= line };
        });
        let active: string | null = null;
        reads.forEach((r, i) =>
        {
            r.segment?.style.setProperty("--vtl-seg", String(Math.round(r.fill * 1000) / 1000));
            if (r.passed) { active = this.entries[i].id; }
        });
        if (active === this.activeId) { return; }
        this.items.get(this.activeId ?? "")?.classList.remove("vtl-entry-active");
        this.activeId = active;
        this.items.get(active ?? "")?.classList.add("vtl-entry-active");
        const entry = this.entries.find(e => e.id === active) ?? null;
        logTrace("Active entry", active);
        this.emit("activeChange", entry, () => this.options.onActiveChange?.(entry));
    }

    // ========================================================================
    // DOM CONSTRUCTION
    // ========================================================================

    private layout(): VerticalTimelineLayout { return this.options.layout ?? "gutter"; }
    private progress(): VerticalTimelineProgress { return this.options.progress ?? "none"; }
    private isScroll(): boolean { return this.progress() === "scroll"; }

    private rootClasses(): string
    {
        const o = this.options;
        const classes = ["vtl", `vtl-${this.layout()}`, `vtl-${o.size ?? "md"}`, `vtl-progress-${this.progress()}`];
        if (o.marker !== undefined && o.marker !== "dot") { classes.push(`vtl-marker-${o.marker}`); }
        if (this.layout() === "center" && o.alternate !== false) { classes.push("vtl-alternate"); }
        if (o.interactive) { classes.push("vtl-interactive"); }
        if (o.cssClass) { classes.push(o.cssClass); }
        return classes.join(" ");
    }

    private indexOf(id: string): number
    {
        const index = this.entries.findIndex(e => e.id === id);
        if (index < 0)
        {
            throw new Error(`${LOG_PREFIX} There is no entry with the id "${id}".`);
        }
        return index;
    }

    /** Rebuilds the list from these entries. */
    private render(entries: VerticalTimelineEntry[]): void
    {
        for (const li of this.items.values()) { this.revealer?.unobserve(li); }
        this.items.clear();
        this.entries = entries;
        this.activeId = null;
        this.listEl.replaceChildren(...entries.map((entry, i) => this.buildItem(entry, i)));
        this.refresh();
    }

    /** Replaces one entry's element, keeping whether it has been revealed. */
    private replaceItem(index: number): void
    {
        const entry = this.entries[index];
        const old = this.items.get(entry.id) as HTMLLIElement;
        const next = this.buildItem(entry, index);
        if (!old.classList.contains("vtl-pending")) { next.classList.remove("vtl-pending"); }
        this.revealer?.unobserve(old);
        old.replaceWith(next);
        next.classList.toggle("vtl-entry-active", entry.id === this.activeId);
    }

    /** Sides, segments, reached entries and the tab stop, after any change. Scroll mode measures at once. */
    private refresh(): void
    {
        const last = this.entries.length - 1;
        const current = this.entries.findIndex(e => e.state === "current");
        this.entries.forEach((entry, i) =>
        {
            const li = this.items.get(entry.id) as HTMLLIElement;
            if (this.layout() === "center")
            {
                const left = this.options.alternate !== false && i % 2 === 1;
                li.classList.toggle("vtl-side-left", left);
                li.classList.toggle("vtl-side-right", !left);
            }
            const segment = li.querySelector(".vtl-segment");
            if (i < last && !segment) { li.appendChild(this.buildSegment()); }
            if (i === last) { segment?.remove(); }
            li.classList.toggle("vtl-reached", this.progress() === "status" && current > 0 && i < current);
        });
        const hits = Array.from(this.listEl.querySelectorAll<HTMLButtonElement>(".vtl-hit"));
        if (hits.length > 0 && !hits.some(h => h.tabIndex === 0)) { hits[0].tabIndex = 0; }
        if (this.isScroll()) { this.measure(); }
    }

    private buildItem(entry: VerticalTimelineEntry, index: number): HTMLLIElement
    {
        const li = createElement("li", "vtl-entry");
        li.setAttribute("data-id", entry.id);
        if (entry.state) { li.classList.add(`vtl-state-${entry.state}`); }
        if (entry.state === "current") { li.setAttribute("aria-current", "step"); }
        if (entry.tone) { li.classList.add(`vtl-tone-${entry.tone}`); }
        if (this.isScroll() && !this.reduceMotion)
        {
            li.classList.add("vtl-pending");
            this.revealer?.observe(li);
        }
        if (entry.label !== undefined) { li.appendChild(this.buildLabel(entry.label)); }
        li.appendChild(this.buildMarker(entry, index));
        li.appendChild(this.buildContent(entry));
        if (entry.image)
        {
            const media = createElement("div", "vtl-media");
            const img = createElement("img");
            img.setAttribute("src", entry.image.src);
            img.alt = entry.image.alt;
            img.loading = "lazy";
            media.appendChild(img);
            li.appendChild(media);
        }
        if (index < this.entries.length - 1) { li.appendChild(this.buildSegment()); }
        this.items.set(entry.id, li);
        return li;
    }

    private buildLabel(label: Date | string): HTMLElement
    {
        const el = createElement("div", "vtl-label");
        if (label instanceof Date)
        {
            const time = textElement("time", this.dateFormat.format(label));
            time.setAttribute("datetime", label.toISOString());
            el.appendChild(time);
        }
        else
        {
            el.textContent = label;
        }
        return el;
    }

    private buildMarker(entry: VerticalTimelineEntry, index: number): HTMLElement
    {
        const marker = createElement("div", "vtl-marker");
        marker.setAttribute("aria-hidden", "true");
        const kind = this.options.marker ?? "dot";
        if (kind === "number") { marker.textContent = String(index + 1); }
        if (kind === "icon" && entry.icon) { marker.appendChild(createElement("i", entry.icon)); }
        return marker;
    }

    private buildContent(entry: VerticalTimelineEntry): HTMLElement
    {
        const content = createElement("div", "vtl-content");
        if (entry.eyebrow) { content.appendChild(textElement("p", entry.eyebrow, "vtl-eyebrow")); }
        const level = this.options.headingLevel;
        const title = createElement(level ? `h${level}` as "h2" : "p", "vtl-title");
        if (this.options.interactive)
        {
            const hit = textElement("button", entry.title, "vtl-hit");
            hit.type = "button";
            hit.tabIndex = -1;
            title.appendChild(hit);
        }
        else
        {
            title.textContent = entry.title;
        }
        content.appendChild(title);
        if (entry.body) { content.appendChild(textElement("p", entry.body, "vtl-body")); }
        if (entry.items?.length) { content.appendChild(this.buildList(entry.items, "vtl-items")); }
        if (entry.tags?.length) { content.appendChild(this.buildList(entry.tags, "vtl-tags")); }
        if (entry.content) { content.appendChild(entry.content); }
        if (entry.state) { content.appendChild(textElement("span", STATE_TEXT[entry.state], "visually-hidden")); }
        return content;
    }

    private buildList(texts: string[], className: string): HTMLElement
    {
        const ul = createElement("ul", className);
        for (const text of texts) { ul.appendChild(textElement("li", text)); }
        return ul;
    }

    private buildSegment(): HTMLElement
    {
        const segment = createElement("div", "vtl-segment");
        segment.setAttribute("aria-hidden", "true");
        segment.appendChild(createElement("div", "vtl-segment-fill"));
        return segment;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

export function createVerticalTimeline(container: string | HTMLElement,
    options: VerticalTimelineOptions): VerticalTimelineHandle
{
    return new VerticalTimeline(resolveContainer(container), options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createVerticalTimeline = createVerticalTimeline;
