/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ThemeToggle
 * 📜 PURPOSE: Three-state theme switcher (Light / Auto / Dark) with OS
 *    prefers-color-scheme auto-detection.  Sets `data-bs-theme` on <html>.
 *    Persists nothing unless given a storageKey, which it reads its first
 *    mode from and writes each mode to; otherwise the host app controls
 *    storage via `defaultTheme` and the `onChange` callback.
 * 🔗 RELATES: [[DarkMode]], [[EnterpriseTheme]], [[CustomComponents]]
 * ⚡ FLOW: [App init] -> createThemeToggle(opts) -> ThemeToggleHandle
 * ----------------------------------------------------------------------------
 */

// @entrypoint
// @dependency: bootstrap-icons

// ============================================================================
// CONSTANTS
// ============================================================================

const LOG_PREFIX = "[ThemeToggle]";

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

// LOG-4a DECLARES THE SHIM PREAMBLE IN EVERY COMPONENT, whether it calls
// every level or not, so a developer adding a log line never has to wire
// one up. `noUnusedLocals` is on (UNUSED-1), and this reference is what
// says that uniformity is deliberate rather than an oversight. Deleting a
// shim to silence the compiler is the wrong repair: `dynamicVerboseShims`
// holds the logDebug and logTrace population as a floor, and the preamble
// is the contract FRONTEND_LOGGING.md section 1.1 states.
void [logInfo, logWarn, logError, logDebug];

let instanceCount = 0;

// ============================================================================
// TYPES
// ============================================================================

export type ThemeMode = "light" | "dark" | "auto";
export type ResolvedTheme = "light" | "dark";

export interface ThemeToggleOptions
{
    /** Container element to render the toggle into. */
    container: HTMLElement;

    /** Initial mode — "auto" reads OS preference.  Default: "auto". */
    defaultTheme?: ThemeMode;

    /** Fires when the resolved theme changes.  App should persist `mode`. */
    onChange?: (theme: ResolvedTheme, mode: ThemeMode) => void;

    /**
     * A localStorage key, such as "outcrop-theme", that the toggle reads its
     * first mode from and writes each mode to. Give ThemeInit the same key,
     * with data-storage-key on its script tag, so the first paint matches.
     * A saved mode wins over defaultTheme. Blocked storage leaves the toggle
     * working within the page. Without a key, the toggle stores nothing.
     */
    storageKey?: string;
}

export interface ThemeToggleHandle
{
    /** Returns the current resolved theme ("light" | "dark"). */
    getTheme(): ResolvedTheme;

    /** Returns the current mode ("light" | "dark" | "auto"). */
    getMode(): ThemeMode;

    /** Programmatically set the mode. */
    setTheme(mode: ThemeMode): void;

    /** Tear down listeners and DOM. */
    destroy(): void;

    /** The surface contract (additive): ThemeToggle has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;

    /**
     * Subscribes to "change": `{ theme, mode }` (ResolvedTheme and ThemeMode), fired wherever `onChange` fires,
     * after it. Returns the unsubscribe.
     */
    on(channel: string, handler: (payload: unknown) => void): () => void;

    /** `{ mode }`: the current mode ("light" | "dark" | "auto"). */
    getState(): Record<string, unknown>;

    /** Applies state.mode through setTheme() when present. */
    setState(state: Record<string, unknown>): void;
}

// ============================================================================
// DOM HELPERS
// ============================================================================

function createElement<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className?: string
): HTMLElementTagNameMap[K]
{
    const el = document.createElement(tag);
    if (className)
    {
        el.className = className;
    }
    return el;
}

function setAttr(el: HTMLElement, key: string, value: string): void
{
    el.setAttribute(key, value);
}

// ============================================================================
// THEME TOGGLE CLASS
// ============================================================================

/** A storage key: letters, digits, ".", "_" and "-", as ThemeInit takes on its script tag. */
const STORAGE_KEY_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;

/** The key, or a throw that names it when it has other characters. */
function checkStorageKey(key: string | undefined): string | undefined
{
    if (key !== undefined && !STORAGE_KEY_PATTERN.test(key))
    {
        throw new Error(`${LOG_PREFIX} storageKey "${key}" is not a key: use letters, digits, ".", "_" and "-", `
            + "up to 64 of them.");
    }
    return key;
}

/** The mode saved under the key, or null when there is none, it is not a mode, or storage is blocked. */
function readStoredMode(key: string | undefined): ThemeMode | null
{
    if (key === undefined) { return null; }
    try
    {
        const value = window.localStorage.getItem(key);
        return value === "light" || value === "dark" || value === "auto" ? value : null;
    }
    catch (err)
    {
        logDebug("Storage is blocked; the toggle starts from defaultTheme:", err);
        return null;
    }
}

/** Saves the mode under the key. Blocked storage keeps the mode for this page only. */
function writeStoredMode(key: string | undefined, mode: ThemeMode): void
{
    if (key === undefined) { return; }
    try
    {
        window.localStorage.setItem(key, mode);
    }
    catch (err)
    {
        logDebug("Storage is blocked; the mode lasts for this page:", err);
    }
}

export class ThemeToggle implements ThemeToggleHandle
{
    private id: string;
    private root: HTMLElement;
    private mode: ThemeMode;
    private resolvedTheme: ResolvedTheme;
    private onChange?: (theme: ResolvedTheme, mode: ThemeMode) => void;
    private readonly storageKey: string | undefined;
    private mediaQuery: MediaQueryList;
    private mediaHandler: ((e: MediaQueryListEvent) => void) | null = null;
    private buttons: Map<ThemeMode, HTMLButtonElement> = new Map();
    private readonly changeHandlers = new Set<(payload: unknown) => void>();

    constructor(options: ThemeToggleOptions)
    {
        instanceCount += 1;
        this.id = "themetoggle-" + instanceCount;
        this.onChange = options.onChange;
        this.storageKey = checkStorageKey(options.storageKey);
        this.mode = readStoredMode(this.storageKey) ?? options.defaultTheme ?? "auto";
        this.mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
        this.resolvedTheme = this.resolveTheme(this.mode);
        this.root = this.buildDOM();
        options.container.appendChild(this.root);
        this.applyTheme();
        this.bindMediaListener();
        logInfo("Created", this.id, "mode=" + this.mode);
    }

    // ========================================================================
    // PUBLIC
    // ========================================================================

    getTheme(): ResolvedTheme
    {
        return this.resolvedTheme;
    }

    getMode(): ThemeMode
    {
        return this.mode;
    }

    setTheme(mode: ThemeMode): void
    {
        this.mode = mode;
        writeStoredMode(this.storageKey, mode);
        this.resolvedTheme = this.resolveTheme(mode);
        this.applyTheme();
        this.updateActiveButton();
        this.bindMediaListener();
        this.fireChange();
        logInfo("setTheme", mode, "→", this.resolvedTheme);
    }

    // ── Surface contract (additive, B4) ──

    /** ThemeToggle has no data slots; use setTheme(). */
    setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): ThemeToggle has no data slots. Use setTheme().`);
    }

    /** Subscribes to "change"; returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "change")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the only channel is "change".`);
        }

        this.changeHandlers.add(handler);

        return () => { this.changeHandlers.delete(handler); };
    }

    /** The current mode. */
    getState(): Record<string, unknown>
    {
        return { mode: this.getMode() };
    }

    /** Restores state captured by getState(). */
    setState(state: Record<string, unknown>): void
    {
        if ("mode" in state) { this.setTheme(state.mode as ThemeMode); }
    }

    destroy(): void
    {
        this.changeHandlers.clear();
        this.unbindMediaListener();
        if (this.root.parentElement)
        {
            this.root.parentElement.removeChild(this.root);
        }
        logInfo("Destroyed", this.id);
    }

    // ========================================================================
    // PRIVATE — Resolve
    // ========================================================================

    private resolveTheme(mode: ThemeMode): ResolvedTheme
    {
        if (mode === "auto")
        {
            return this.mediaQuery.matches ? "dark" : "light";
        }
        return mode;
    }

    // ========================================================================
    // PRIVATE — DOM
    // ========================================================================

    private buildDOM(): HTMLElement
    {
        const wrap = createElement("div", "themetoggle");
        setAttr(wrap, "role", "group");
        setAttr(wrap, "aria-label", "Theme switcher");

        this.addButton(wrap, "light", "bi-sun", "Light theme");
        this.addButton(wrap, "auto", "bi-circle-half", "Auto (system)");
        this.addButton(wrap, "dark", "bi-moon-fill", "Dark theme");

        this.updateActiveButton();
        return wrap;
    }

    private addButton(
        parent: HTMLElement,
        mode: ThemeMode,
        icon: string,
        label: string
    ): void
    {
        const btn = createElement("button", "themetoggle-btn");
        setAttr(btn, "type", "button");
        setAttr(btn, "data-theme", mode);
        setAttr(btn, "aria-label", label);
        setAttr(btn, "title", label);

        const i = createElement("i", icon);
        btn.appendChild(i);

        btn.addEventListener("click", () =>
        {
            this.setTheme(mode);
        });

        this.buttons.set(mode, btn);
        parent.appendChild(btn);
    }

    // ========================================================================
    // PRIVATE — Apply
    // ========================================================================

    private applyTheme(): void
    {
        document.documentElement.setAttribute(
            "data-bs-theme",
            this.resolvedTheme
        );
    }

    private updateActiveButton(): void
    {
        this.buttons.forEach((btn, key) =>
        {
            if (key === this.mode)
            {
                btn.classList.add("themetoggle-btn-active");
                setAttr(btn, "aria-pressed", "true");
            }
            else
            {
                btn.classList.remove("themetoggle-btn-active");
                setAttr(btn, "aria-pressed", "false");
            }
        });
    }

    // ========================================================================
    // PRIVATE — Media query
    // ========================================================================

    private bindMediaListener(): void
    {
        this.unbindMediaListener();
        if (this.mode === "auto")
        {
            this.mediaHandler = (e: MediaQueryListEvent) =>
            {
                this.resolvedTheme = e.matches ? "dark" : "light";
                this.applyTheme();
                this.fireChange();
                logInfo("OS changed →", this.resolvedTheme);
            };
            this.mediaQuery.addEventListener("change", this.mediaHandler);
        }
    }

    private unbindMediaListener(): void
    {
        if (this.mediaHandler)
        {
            this.mediaQuery.removeEventListener("change", this.mediaHandler);
            this.mediaHandler = null;
        }
    }

    // ========================================================================
    // PRIVATE — Callback
    // ========================================================================

    /** Tells onChange and each change subscriber the theme changed; one failing subscriber does not stop the rest. */
    private fireChange(): void
    {
        if (this.onChange)
        {
            this.onChange(this.resolvedTheme, this.mode);
        }

        for (const handler of this.changeHandlers)
        {
            try
            {
                handler({ theme: this.resolvedTheme, mode: this.mode });
            }
            catch (err)
            {
                logError("change handler threw:", err);
            }
        }
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * Creates a ThemeToggle in options.container and returns its handle.
 *
 * @param options - The container, the mode and the callback.
 * @returns The toggle's handle
 */
export function createThemeToggle(options: ThemeToggleOptions): ThemeToggleHandle
{
    if (!options || !options.container)
    {
        logError("No container provided");
        throw new Error(LOG_PREFIX + " No container provided");
    }

    const instance = new ThemeToggle(options);

    return {
        getTheme: () => instance.getTheme(),
        getMode: () => instance.getMode(),
        setTheme: (mode: ThemeMode) => instance.setTheme(mode),
        destroy: () => instance.destroy(),
        setData: (slot: string, value: unknown) => instance.setData(slot, value),
        on: (channel: string, handler: (payload: unknown) => void) => instance.on(channel, handler),
        getState: () => instance.getState(),
        setState: (state: Record<string, unknown>) => instance.setState(state)
    };
}

// ============================================================================
// GLOBAL EXPORT
// ============================================================================

window.createThemeToggle = createThemeToggle;
