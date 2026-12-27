/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 * Repository: pvk2007/theme
 * File GUID: e3b8d4f2-9a5c-4b2a-cd7e-4f0a1b2c8d63
 * Created: 2026-03-24
 */
/*
 * ----------------------------------------------------------------------------
 * COMPONENT: SpacingPicker
 * PURPOSE: Dropdown showing line/paragraph spacing presets with SVG thumbnails.
 *    Each option displays a small box with horizontal lines at different vertical
 *    spacings to illustrate the visual difference.
 * RELATES: [[EnterpriseTheme]], [[CustomComponents]], [[ColumnsPicker]],
 *    [[RibbonBuilder]]
 * FLOW: [Consumer App] -> [createSpacingPicker()] -> [Dropdown with SVG previews]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// S1: INTERFACES
// ============================================================================

/** A single spacing preset. */
export interface SpacingPreset
{
    /** Display name (e.g. "Single", "1.15"). */
    name: string;
    /** CSS line-height value (1.0, 1.15, 1.5, 2.0). */
    lineHeight: number;
    /** Space before paragraph in px. Default: 0. */
    beforeParagraph?: number;
    /** Space after paragraph in px. Default: 0. */
    afterParagraph?: number;
}

/** Configuration for SpacingPicker. */
export interface SpacingPickerOptions
{
    /** Container element or string ID. */
    container: HTMLElement | string;
    /** Initial selected preset name. Default: "1.15". */
    value?: string;
    /** Custom presets. Overrides defaults if provided. */
    presets?: SpacingPreset[];
    /** Show "Custom Spacing..." link at bottom. Default: true. */
    showCustom?: boolean;
    /** Callback when a preset is selected. */
    onChange?: (preset: SpacingPreset) => void;
    /** Callback when "Custom Spacing..." is clicked. */
    onCustom?: () => void;
    /** Render as ribbon-compatible dropdown. Default: true. */
    ribbonMode?: boolean;
}

/** Public API returned by the factory. */
export interface SpacingPicker
{
    /** The surface contract (additive): SpacingPicker has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "custom", fired with the selected preset name when "Custom Spacing…" is chosen. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** The selected preset name, as { value }. */
    getState(): Record<string, unknown>;
    /** Selects state.value when present. */
    setState(state: Record<string, unknown>): void;
    getValue(): SpacingPreset;
    setValue(presetName: string): void;
    setPresets(presets: SpacingPreset[]): void;
    show(): void;
    hide(): void;
    destroy(): void;
    getElement(): HTMLElement;
}

// ============================================================================
// S2: CONSTANTS
// ============================================================================

const LOG_PREFIX = "[SpacingPicker]";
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

const CLS = "spacingpicker";

/** The one channel SpacingPicker emits (readiness step 2 B1-1). */
const CUSTOM_CHANNEL = "custom";
const SVG_NS = "http://www.w3.org/2000/svg";
let instanceCounter = 0;

const DEFAULT_PRESETS: SpacingPreset[] =
[
    { name: "Single",  lineHeight: 1.0, beforeParagraph: 0, afterParagraph: 0 },
    { name: "1.15",    lineHeight: 1.15, beforeParagraph: 0, afterParagraph: 8 },
    { name: "1.5",     lineHeight: 1.5, beforeParagraph: 0, afterParagraph: 8 },
    { name: "Double",  lineHeight: 2.0, beforeParagraph: 0, afterParagraph: 8 },
    { name: "Compact", lineHeight: 1.0, beforeParagraph: 0, afterParagraph: 4 },
    { name: "Relaxed", lineHeight: 1.6, beforeParagraph: 8, afterParagraph: 12 },
];

const THUMB_SIZE = 40;
const THUMB_PAD = 5;

// ============================================================================
// S3: DOM HELPERS
// ============================================================================

function createElement(
    tag: string, classes: string[], text?: string
): HTMLElement
{
    const el = document.createElement(tag);

    if (classes.length > 0)
    {
        el.classList.add(...classes);
    }

    if (text)
    {
        el.textContent = text;
    }

    return el;
}

function setAttr(
    el: HTMLElement | SVGElement, attrs: Record<string, string>
): void
{
    for (const key of Object.keys(attrs))
    {
        el.setAttribute(key, attrs[key]);
    }
}

function createSvgElement(
    tag: string, attrs: Record<string, string>
): SVGElement
{
    const el = document.createElementNS(SVG_NS, tag);

    for (const key of Object.keys(attrs))
    {
        el.setAttribute(key, attrs[key]);
    }

    return el;
}

function resolveContainer(
    container: HTMLElement | string
): HTMLElement | null
{
    if (typeof container === "string")
    {
        return document.getElementById(container);
    }

    return container;
}

// ============================================================================
// S4: SVG THUMBNAIL BUILDER
// ============================================================================

/** Build a spacing preview thumbnail SVG (40x40). */
function buildThumbnail(preset: SpacingPreset): SVGElement
{
    const svg = createSvgElement("svg", {
        "width": String(THUMB_SIZE),
        "height": String(THUMB_SIZE),
        "viewBox": `0 0 ${THUMB_SIZE} ${THUMB_SIZE}`,
        "class": `${CLS}-thumb`,
        "aria-hidden": "true",
    });

    appendThumbRect(svg);
    appendSpacingLines(svg, preset.lineHeight);
    return svg;
}

/** Draw the outer box rectangle. */
function appendThumbRect(svg: SVGElement): void
{
    svg.appendChild(createSvgElement("rect", {
        "x": "0.5", "y": "0.5",
        "width": String(THUMB_SIZE - 1),
        "height": String(THUMB_SIZE - 1),
        "rx": "1",
        "class": `${CLS}-thumb-box`,
    }));
}

/** Draw horizontal lines spaced according to lineHeight. */
function appendSpacingLines(
    svg: SVGElement, lineHeight: number
): void
{
    const baseSpacing = 6;
    const spacing = baseSpacing * lineHeight;
    const lineW = THUMB_SIZE - (THUMB_PAD * 2);
    let y = THUMB_PAD + 2;
    let lineIdx = 0;

    while (y < (THUMB_SIZE - THUMB_PAD))
    {
        const w = lineW * (lineIdx % 2 === 0 ? 0.85 : 0.65);

        svg.appendChild(createSvgElement("line", {
            "x1": String(THUMB_PAD),
            "y1": String(Math.round(y * 10) / 10),
            "x2": String(THUMB_PAD + w),
            "y2": String(Math.round(y * 10) / 10),
            "class": `${CLS}-thumb-line`,
        }));

        y += spacing;
        lineIdx++;
    }
}

// ============================================================================
// S5: DROPDOWN COMPONENT
// ============================================================================

/** Create the SpacingPicker and return its public API. */
/** The "custom" channel's subscribers; on() accepts no other channel (readiness step 2 B1-1). */
function createCustomChannel(): {
    on(channel: string, handler: (payload: unknown) => void): () => void;
    emit(payload: unknown): void;
    clear(): void;
}
{
    const handlers = new Set<(payload: unknown) => void>();

    return {
        on(channel, handler)
        {
            if (channel !== CUSTOM_CHANNEL)
            {
                throw new Error(`${LOG_PREFIX} on("${channel}"): the only channel is "${CUSTOM_CHANNEL}".`);
            }

            handlers.add(handler);

            return () => { handlers.delete(handler); };
        },
        emit(payload)
        {
            for (const handler of handlers)
            {
                try { handler(payload); }
                catch (err) { logError("custom handler error:", err); }
            }
        },
        clear() { handlers.clear(); },
    };
}

/**
 * Creates a SpacingPicker and returns its handle.
 *
 * @param options - The presets, the selected value and the callbacks.
 * @returns The picker's handle; its element is not yet in the page
 */
export function createSpacingPicker(
    options: SpacingPickerOptions
): SpacingPicker
{
    const instanceId = `${CLS}-${++instanceCounter}`;
    const presets = options.presets || [...DEFAULT_PRESETS];
    const showCustom = options.showCustom !== false;
    let selectedName = options.value || "1.15";
    const customChannel = createCustomChannel();
    let isOpen = false;
    let destroyed = false;

    // DOM references
    let rootEl: HTMLElement | null = null;
    let triggerEl: HTMLElement | null = null;
    let panelEl: HTMLElement | null = null;
    let focusedIndex = -1;

    // Bound handlers for cleanup
    const boundDocClick = (e: MouseEvent) => onDocumentClick(e);
    const boundDocKey = (e: KeyboardEvent) => onDocumentKey(e);

    // ── Initialise ──

    const containerEl = resolveContainer(options.container);

    if (!containerEl)
    {
        throw new Error(
            `[SpacingPicker] Cannot create the picker: no element matches ` +
            `container "${String(options.container)}". Check the selector, and ` +
            `ensure the element is in the DOM before calling ` +
            `createSpacingPicker(). A picker that cannot mount must not be ` +
            `returned — a caller reading its value would persist a ` +
            `fabricated setting over the user's own (ADR-148).`);
    }

    rootEl = buildRoot();
    containerEl.appendChild(rootEl);
    logInfo("created", instanceId);

    // ── Build DOM ──

    function buildRoot(): HTMLElement
    {
        const root = createElement("div", [CLS]);
        root.id = instanceId;

        triggerEl = buildTrigger();
        panelEl = buildPanel();

        root.appendChild(triggerEl);
        // Panel is appended to document.body on open, not to root
        return root;
    }

    function buildTrigger(): HTMLElement
    {
        const btn = createElement("button", [`${CLS}-trigger`]);

        setAttr(btn, {
            "type": "button",
            "aria-expanded": "false",
            "aria-haspopup": "listbox",
            "aria-label": "Line spacing",
        });

        const label = createElement("span", [`${CLS}-trigger-label`]);
        label.textContent = selectedName;

        const caret = createElement("i", [
            "bi", "bi-chevron-down", `${CLS}-trigger-caret`,
        ]);

        btn.appendChild(label);
        btn.appendChild(caret);
        btn.addEventListener("click", () => toggleDropdown());
        btn.addEventListener("keydown", (e) => onTriggerKey(e));
        return btn;
    }

    function buildPanel(): HTMLElement
    {
        const panel = createElement("div", [`${CLS}-panel`]);

        setAttr(panel, {
            "role": "listbox",
            "aria-label": "Line spacing presets",
        });

        panel.style.display = "none";
        rebuildItems(panel);

        if (showCustom)
        {
            appendCustomLink(panel);
        }

        return panel;
    }

    function rebuildItems(panel: HTMLElement): void
    {
        const existing = panel.querySelectorAll(`.${CLS}-item`);

        existing.forEach((el) => el.remove());

        for (let i = 0; i < presets.length; i++)
        {
            panel.appendChild(buildItem(presets[i], i));
        }
    }

    function buildItem(preset: SpacingPreset, index: number): HTMLElement
    {
        const item = createElement("div", [`${CLS}-item`]);
        const isSelected = preset.name === selectedName;

        setAttr(item, {
            "role": "option",
            "aria-selected": String(isSelected),
            "data-index": String(index),
            "tabindex": "-1",
        });

        if (isSelected)
        {
            item.classList.add(`${CLS}-item--selected`);
        }

        item.appendChild(buildThumbnail(preset) as unknown as Node);

        const label = createElement("span", [`${CLS}-item-label`]);
        label.textContent = preset.name;
        item.appendChild(label);

        item.addEventListener("click", () => selectPreset(preset));
        return item;
    }

    function appendCustomLink(panel: HTMLElement): void
    {
        const link = createElement("div", [`${CLS}-custom`]);
        link.textContent = "Custom Spacing\u2026";

        setAttr(link, { "role": "option", "tabindex": "-1" });

        link.addEventListener("click", () =>
        {
            closeDropdown();

            if (options.onCustom)
            {
                try { options.onCustom(); }
                catch (err) { logError("onCustom error:", err); }
            }

            customChannel.emit(selectedName);
        });

        panel.appendChild(link);
    }

    // ── Dropdown open / close ──

    function toggleDropdown(): void
    {
        if (isOpen)
        {
            closeDropdown();
        }
        else
        {
            openDropdown();
        }
    }

    /** Position the panel below the trigger using fixed coordinates. */
    function positionPanel(): void
    {
        if (!triggerEl || !panelEl) { return; }

        const rect = triggerEl.getBoundingClientRect();
        panelEl.style.position = "fixed";
        panelEl.style.left = rect.left + "px";
        panelEl.style.top = (rect.bottom + 2) + "px";
        panelEl.style.minWidth = rect.width + "px";
        panelEl.style.zIndex = "1050";
    }

    function openDropdown(): void
    {
        if (!panelEl || !triggerEl) { return; }

        isOpen = true;
        if (panelEl.parentElement !== document.body)
        {
            document.body.appendChild(panelEl);
        }
        panelEl.style.display = "block";
        triggerEl.setAttribute("aria-expanded", "true");
        rootEl?.classList.add(`${CLS}--open`);
        positionPanel();
        focusedIndex = findSelectedIndex();
        updateFocusHighlight();
        addGlobalListeners();
        logDebug("opened");
    }

    function closeDropdown(): void
    {
        if (!panelEl || !triggerEl) { return; }

        isOpen = false;
        panelEl.style.display = "none";
        triggerEl.setAttribute("aria-expanded", "false");
        rootEl?.classList.remove(`${CLS}--open`);
        removeGlobalListeners();
        triggerEl.focus();
        logDebug("closed");
    }

    // ── Selection ──

    function selectPreset(preset: SpacingPreset): void
    {
        selectedName = preset.name;
        updateTriggerLabel();
        updateSelectedState();
        closeDropdown();

        if (options.onChange)
        {
            try { options.onChange(preset); }
            catch (err) { logError("onChange error:", err); }
        }
    }

    function updateTriggerLabel(): void
    {
        if (!triggerEl) { return; }

        const label = triggerEl.querySelector(`.${CLS}-trigger-label`);

        if (label)
        {
            label.textContent = selectedName;
        }
    }

    function updateSelectedState(): void
    {
        if (!panelEl) { return; }

        const items = panelEl.querySelectorAll(`.${CLS}-item`);

        items.forEach((item, i) =>
        {
            const isSelected = presets[i]?.name === selectedName;
            item.classList.toggle(`${CLS}-item--selected`, isSelected);
            item.setAttribute("aria-selected", String(isSelected));
        });
    }

    // ── Keyboard navigation ──

    function onTriggerKey(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ")
        {
            e.preventDefault();

            if (!isOpen) { openDropdown(); }
        }
    }

    function onDocumentClick(e: MouseEvent): void
    {
        if (!rootEl || !isOpen) { return; }
        const target = e.target as Node;
        if (!rootEl.contains(target) && !(panelEl && panelEl.contains(target)))
        {
            closeDropdown();
        }
    }

    function onDocumentKey(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (!isOpen) { return; }

        if (e.key === "Escape")
        {
            e.preventDefault();
            closeDropdown();
            return;
        }

        if (e.key === "ArrowDown")
        {
            e.preventDefault();
            moveFocus(1);
            return;
        }

        if (e.key === "ArrowUp")
        {
            e.preventDefault();
            moveFocus(-1);
            return;
        }

        if (e.key === "Enter")
        {
            e.preventDefault();
            confirmFocused();
        }
    }

    function moveFocus(delta: number): void
    {
        const total = presets.length + (showCustom ? 1 : 0);
        focusedIndex = ((focusedIndex + delta) + total) % total;
        updateFocusHighlight();
    }

    function updateFocusHighlight(): void
    {
        if (!panelEl) { return; }

        const items = panelEl.querySelectorAll(
            `.${CLS}-item, .${CLS}-custom`
        );

        items.forEach((el, i) =>
        {
            el.classList.toggle(`${CLS}-item--focused`, i === focusedIndex);

            if (i === focusedIndex)
            {
                (el as HTMLElement).focus();
            }
        });
    }

    function confirmFocused(): void
    {
        if (focusedIndex >= 0 && focusedIndex < presets.length)
        {
            selectPreset(presets[focusedIndex]);
        }
    }

    function findSelectedIndex(): number
    {
        return presets.findIndex((p) => p.name === selectedName);
    }

    // ── Global listeners ──

    function addGlobalListeners(): void
    {
        document.addEventListener("pointerdown", boundDocClick, true);
        document.addEventListener("keydown", boundDocKey, true);
    }

    function removeGlobalListeners(): void
    {
        document.removeEventListener("pointerdown", boundDocClick, true);
        document.removeEventListener("keydown", boundDocKey, true);
    }

    // ── Public API ──

    const api: SpacingPicker =
    {
        setData(slot: string, _value: unknown): void
        {
            throw new Error(`${LOG_PREFIX} setData("${slot}"): SpacingPicker has no data slots. Use setPresets() or `
                + "setValue().");
        },

        on: (channel, handler) => customChannel.on(channel, handler),

        getState(): Record<string, unknown>
        {
            return { value: selectedName };
        },

        setState(state: Record<string, unknown>): void
        {
            if ("value" in state) { api.setValue(state.value as string); }
        },

        getValue(): SpacingPreset
        {
            const found = presets.find((p) => p.name === selectedName);
            return found || presets[0];
        },

        setValue(presetName: string): void
        {
            const found = presets.find((p) => p.name === presetName);

            if (found)
            {
                selectedName = presetName;
                updateTriggerLabel();
                updateSelectedState();
            }
            else
            {
                logWarn("preset not found:", presetName);
            }
        },

        setPresets(newPresets: SpacingPreset[]): void
        {
            presets.length = 0;
            presets.push(...newPresets);

            if (panelEl)
            {
                rebuildItems(panelEl);
            }

            if (!presets.find((p) => p.name === selectedName) && presets.length > 0)
            {
                selectedName = presets[0].name;
                updateTriggerLabel();
            }
        },

        show(): void
        {
            if (!isOpen) { openDropdown(); }
        },

        hide(): void
        {
            if (isOpen) { closeDropdown(); }
        },

        destroy(): void
        {
            if (destroyed) { return; }

            destroyed = true;
            customChannel.clear();
            removeGlobalListeners();

            if (panelEl && panelEl.parentElement)
            {
                panelEl.parentElement.removeChild(panelEl);
            }

            if (rootEl && rootEl.parentElement)
            {
                rootEl.parentElement.removeChild(rootEl);
            }

            rootEl = null;
            triggerEl = null;
            panelEl = null;
            logInfo("destroyed", instanceId);
        },

        getElement(): HTMLElement
        {
            return rootEl as HTMLElement;
        },
    };

    return api;
}

// ============================================================================
// S6: WINDOW GLOBALS
// ============================================================================

window["createSpacingPicker"] = createSpacingPicker;
