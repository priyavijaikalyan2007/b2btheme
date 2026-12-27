/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: DiagramEngine
 * 📜 PURPOSE: Main engine implementation and factory. The public-facing class
 *    consumers interact with. It owns the document model, render engine, tool
 *    manager and shape registry, and exposes the full public API in the spec.
 * 🔗 RELATES: [[DiagramEngine]], [[RenderEngine]], [[ShapeRegistry]]
 * ⚡ FLOW: [createDiagramEngine] -> [DiagramEngineImpl] -> [RenderEngine]
 * ----------------------------------------------------------------------------
 */

// ============================================================================
// HELPERS
// ============================================================================

// LOG_PREFIX, logInfo, logWarn, logError, logDebug provided by bundle header

let instanceCounter = 0;

/**
 * Generates a unique ID for objects, connectors, and layers.
 *
 * @returns A string combining a base-36 timestamp and a random suffix.
 */
function generateId(): string
{
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Constrains a number within a range.
 *
 * @param val - The value to clamp.
 * @param min - Minimum allowed value.
 * @param max - Maximum allowed value.
 * @returns The clamped value.
 */
function clamp(val: number, min: number, max: number): number
{
    return Math.max(min, Math.min(max, val));
}

/**
 * Invokes a callback safely, catching and logging errors.
 * Prevents one failing callback from blocking the engine.
 *
 * @param fn - The callback to invoke, or undefined.
 * @param args - Arguments to pass to the callback.
 */
function safeCallback<T extends unknown[]>(
    fn: ((...a: T) => void) | undefined,
    ...args: T
): void
{
    if (!fn)
    {
        return;
    }

    try
    {
        fn(...args);
    }
    catch (err)
    {
        logError("Callback error:", err);
    }
}

// ============================================================================
// GESTURES
// ============================================================================

// GestureRecognizer is its own component (#182), so its types come from
// the window global rather than an import, which the bundle would strip.
type GestureFactory = NonNullable<Window["createGestureRecognizer"]>;
type Gestures = ReturnType<GestureFactory>;
type GestureOptions = Parameters<GestureFactory>[1];
type PointerReport = Parameters<NonNullable<GestureOptions["onTap"]>>[0];
type DragReport = Parameters<NonNullable<GestureOptions["onDragStart"]>>[0];
type TwoFingerReport = Parameters<NonNullable<GestureOptions["onTwoFingerStart"]>>[0];

/**
 * Safari on macOS sends a trackpad pinch as these events instead of
 * `Ctrl` + wheel (TOUCH_EXPERIENCE.md section 9, item 14). The DOM
 * library has no type for them. `scale` is 1 when the pinch starts.
 */
interface SafariGestureEvent extends UIEvent
{
    readonly scale: number;
    readonly clientX: number;
    readonly clientY: number;
}

/**
 * Returns the GestureRecognizer factory, which the canvas reads its
 * pointer events through.
 *
 * @returns window.createGestureRecognizer.
 * @throws When gesturerecognizer.js is not loaded.
 */
function requireGestureRecognizer(): GestureFactory
{
    if (typeof window.createGestureRecognizer !== "function")
    {
        throw new Error(`${LOG_PREFIX} DiagramEngine needs GestureRecognizer. Load `
            + "components/gesturerecognizer/gesturerecognizer.js before diagramengine.js.");
    }

    return window.createGestureRecognizer;
}

/**
 * A pointerdown where a gesture started, for a tool that gets the press
 * only once a finger taps or drags. It carries the modifier keys of the
 * gesture's latest event.
 *
 * @param g - The tap or the drag.
 * @returns A pointerdown at the gesture's start.
 */
function pressEventAt(g: PointerReport): PointerEvent
{
    const e = g.event;

    return new PointerEvent("pointerdown", {
        pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: true,
        button: g.button, buttons: 1, clientX: g.startX, clientY: g.startY,
        shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey,
        pressure: e.pressure,
    });
}

// ============================================================================
// ENGINE IMPLEMENTATION
// ============================================================================

/**
 * Core engine implementation. Owns the document model, render engine,
 * tool manager, shape registry, event bus, and undo stack.
 *
 * This class implements the EngineForTools interface so that tools
 * can call back into the engine for operations like hit testing,
 * selection management, and rendering.
 *
 * Exported because createDiagramEngine() returns it, so a TypeScript
 * consumer cannot name the result without it. The class is already public
 * at run time as window.DiagramEngine, so this adds no new surface. It is
 * still the implementation type rather than a handle interface, which is
 * the one case PAT-1 has to resolve for this component.
 */
/**
 * The DiagramEngineImpl surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here. Adding
 * one to the class does NOT add it here, which is the point — a new
 * method is API when somebody writes it into this interface.
 */
export interface DiagramEngineHandle
{
    hitTestObject(canvasPos: Point): DiagramObject | null;
    isSelected(id: string): boolean;
    addToSelection(id: string): void;
    toggleSelection(id: string): void;
    clearSelectionInternal(): void;
    getSelectedIds(): string[];
    getSelectedObjects(): DiagramObject[];
    getObjectById(id: string): DiagramObject | null;
    moveObjectTo(id: string, pos: { x: number; y: number }): void;
    resizeObject(id: string, bounds: Rect): void;
    rotateObjectTo(id: string, degrees: number): void;
    nudgeSelected(dx: number, dy: number): void;
    deleteSelected(): void;
    selectAll(): void;
    selectObjectsInRect(rect: Rect): void;
    pushMoveUndo(startBounds: Map<string, Rect>): void;
    pushResizeUndo(id: string, before: Rect, after: Rect): void;
    renderRubberBand(rect: Rect): void;
    clearToolOverlay(): void;
    getPaintableCanvas(objectId: string): HTMLCanvasElement | null;
    setActiveTool(name: string): void;
    showAlignmentGuides(movingBounds: Rect): void;
    startInlineTextEdit(objectId: string): void;
    endInlineTextEdit(): void;
    getShapeDef(type: string): ShapeDefinition | null;
    getVisibleObjects(): DiagramObject[];
    hitTestConnector(canvasPos: Point): DiagramConnector | null;
    isConnectorSelected(id: string): boolean;
    addConnectorToSelection(id: string): void;
    toggleConnectorSelection(id: string): void;
    pushUndoCommand(cmd: UndoCommand): void;
    panCanvas(dx: number, dy: number): void;
    getDocument(): DiagramDocument;
    setDocument(doc: DiagramDocument): void;
    clear(): void;
    addObject(partial: DiagramObjectInput): DiagramObject;
    removeObject(id: string): void;
    updateObject(id: string, changes: Partial<DiagramObject>): void;
    getObject(id: string): DiagramObject | null;
    getObjects(): DiagramObject[];
    getObjectsBySemanticType(type: string): DiagramObject[];
    select(ids: string[]): void;
    clearSelection(): void;
    getSelectedObjectsPublic(): DiagramObject[];
    zoomIn(): void;
    zoomOut(): void;
    zoomToFit(): void;
    setRenderStyle(style: "clean" | "sketch"): void;
    getZoomLevel(): number;
    setZoomLevel(level: number): void;
    getViewport(): ViewportState;
    undo(): void;
    redo(): void;
    canUndo(): boolean;
    canRedo(): boolean;
    getActiveTool(): string;
    setInteractionMode(mode: DiagramInteractionMode): void;
    getInteractionMode(): DiagramInteractionMode;
    getToolInstance(name: string): unknown;
    loadStencilPack(name: string): void;
    registerStencilPack(name: string, shapes: ShapeDefinition[]): void;
    getAvailableShapes(): ShapeDefinition[];
    toJSON(indent?: number): string;
    fromJSON(json: string): void;
    isDirty(): boolean;
    markClean(): void;
    addPageFrame(sizeName: string, position?: Point): PageFrame;
    removePageFrame(id: string): void;
    lockPageFrame(id: string): void;
    unlockPageFrame(id: string): void;
    getPageFrames(): PageFrame[];
    scrollToPageFrame(id: string): void;
    setPageFrameMargins(id: string, margins: PageFrameMargins): void;
    setPageFrameBorder(id: string, color: string, width: number): void;
    setPageFrameBackground(id: string, color: string): void;
    getPageFrameSizes(): PageFrameSize[];
    exportSVG(): string;
    exportJSON(): string;
    /**
     * Subscribes to an event-bus event ("object:add", "selection:change", ...)
     * or, additively (readiness step 2 B9), to a surface channel: "selection"
     * ({ objectIds, connectorIds }), "objectDoubleClick" (the object) or
     * "change" (the whole document, once per edit). Returns the unsubscribe.
     */
    on(event: string, handler: EventHandler): () => void;
    off(event: string, handler: EventHandler): void;
    /**
     * The surface contract (additive, B9): replaces the diagram from the
     * "document" slot as setDocument() does, silently (no change, no
     * onSelectionChange), keeping the zoom and pan. Any other slot, or a value
     * without an objects array, throws.
     */
    setData(slot: string, value: unknown): void;
    /** { viewport: { x, y, zoom } }. */
    getState(): Record<string, unknown>;
    /** Restores the viewport silently: no onViewportChange. */
    setState(state: Record<string, unknown>): void;
    resize(): void;
    getElement(): HTMLElement;
    group(ids: string[]): DiagramObject;
    ungroup(groupId: string): DiagramObject[];
    flipHorizontal(ids: string[]): void;
    flipVertical(ids: string[]): void;
    rotateObjects(ids: string[], degrees: number): void;
    copy(): void;
    cut(): void;
    paste(): void;
    duplicate(): void;
    bringToFront(ids: string[]): void;
    sendToBack(ids: string[]): void;
    alignObjects(ids: string[], alignment: AlignmentType): void;
    distributeObjects(ids: string[], axis: "horizontal" | "vertical"): void;
    addLayer(partial: Partial<Layer>): Layer;
    removeLayer(id: string): void;
    getLayers(): Layer[];
    setDrawShape(type: string): void;
    addConnector(partial: Partial<DiagramConnector>): DiagramConnector;
    removeConnector(id: string): void;
    updateConnector(id: string, changes: Partial<DiagramConnector>): void;
    getConnector(id: string): DiagramConnector | null;
    getConnectors(): DiagramConnector[];
    getConnectorsBetween(objIdA: string, objIdB: string): DiagramConnector[];
    registerLayout(name: string, fn: LayoutFunction): void;
    applyLayout(name: string, options?: Record<string, unknown>): Promise<void>;
    exportPNG(options?: { scale?: number; background?: string }): Promise<Blob>;
    exportPDF(): Promise<Blob>;
    findText(query: string, options?: { caseSensitive?: boolean }): { objectId: string; text: string }[];
    replaceText(query: string, replacement: string, options?: { caseSensitive?: boolean }): number;
    pickFormat(objectId: string): void;
    applyFormat(targetIds: string[]): void;
    clearFormat(): void;
    hasFormat(): boolean;
    findObjectsInRect(rect: Rect): DiagramObject[];
    findObjectsAtPoint(point: Point): DiagramObject[];
    getShortestPath(fromId: string, toId: string): string[];
    getConnectedComponents(): string[][];
    getIncomingConnectors(objectId: string): DiagramConnector[];
    getOutgoingConnectors(objectId: string): DiagramConnector[];
    collapseGroup(groupId: string): void;
    expandGroup(groupId: string): void;
    addComment(anchor: DiagramComment["anchor"], content: string, userId: string, userName: string): DiagramComment;
    getComments(): DiagramComment[];
    getCommentsForObject(objectId: string): DiagramComment[];
    resolveComment(commentId: string): void;
    navigateToURI(uri: string): boolean;
    registerEmbeddableComponent(name: string, entry: EmbeddableComponentEntry): void;
    getEmbeddableComponents(): Map<string, EmbeddableComponentEntry>;
    loadEmbedPack(name: string): void;
    toggleEmbedInteractive(objectId: string): void;
    exitEmbedInteractive(): void;
    destroy(): void;
    rerenderConnector(conn: DiagramConnector): void;
    rerenderAttachedConnectors(objectId: string): void;
    getContainedObjects(containerId: string): DiagramObject[];
    updateContainment(objectIds: string[]): void;
}

export class DiagramEngineImpl implements EngineForTools, DiagramEngineHandle
{
    private readonly instanceId: string;
    private readonly opts: DiagramEngineOptions;
    private doc: DiagramDocument;
    private readonly renderer: RenderEngine;
    private readonly shapeRegistry: ShapeRegistry;
    private readonly toolManager: ToolManager;
    private readonly events: EventBus;
    private readonly undoStack: UndoStack;

    private readonly selectedIds: Set<string> = new Set();
    private readonly selectedConnectorIds: Set<string> = new Set();
    private dirty = false;
    private changeCount = 0;
    private themeObserver: MutationObserver | null = null;
    private destroyed = false;

    /** Surface-contract subscribers, by channel (B9). */
    private readonly channelHandlers = new Map<string, Set<(payload: unknown) => void>>(
        ["selection", "objectDoubleClick", "change"].map((c) => [c, new Set()]));

    /** True while setData("document") loads, so the load is not reported as a user edit (B9). */
    private loadingSlot = false;

    /** True while a change emission waits for the end of the current edit (B9). */
    private changePending = false;
    private layoutRegistry: Map<string, LayoutFunction> = new Map();
    private formatClipboard: ObjectStyle | null = null;
    private readonly embedRegistry: Map<string, EmbeddableComponentEntry> = new Map();

    /** Default render style for new objects. */
    private defaultRenderStyle: "clean" | "sketch" = "clean";
    private activeEmbedObjectId: string | null = null;

    /** Reads the canvas's pointer events as gestures (TOUCH_EXPERIENCE.md, #184). */
    private readonly gestures: Gestures;

    /** Whether the active tool has a press that has not lifted or cancelled. */
    private toolPressed = false;

    /** Whether a press or a two-finger gesture is in progress. Hover waits for it. */
    private pointerBusy = false;

    /** Where a one-finger pan of the view last moved to, in screen pixels. */
    private viewPan: Point | null = null;

    /** The two-finger gesture's scale and center at its last move. */
    private pinch: { scale: number; x: number; y: number } | null = null;

    /** The scale of Safari's trackpad pinch at its last change, or null when none is in progress. */
    private safariPinchScale: number | null = null;

    /** The zoom in, zoom out and fit-to-view buttons, when `zoomControls` is set. */
    private zoomControlsEl: HTMLElement | null = null;

    /** The tool that a middle-button or `Space` press switched from to pan. It comes back on the release. */
    private panFrom: string | null = null;

    /** The element the canvas is mounted in. Focus inside it keeps an embedded canvas active. */
    private readonly host: HTMLElement;

    /** What a person may do on the canvas (TOUCH_EXPERIENCE.md section 3). */
    private mode: DiagramInteractionMode;

    /** Whether the canvas takes touch and the wheel. An embedded canvas starts inactive (section 6.2). */
    private active = true;

    /** Whether the press in progress is a finger on an inactive canvas. It can only activate the canvas. */
    private touchWhileInactive = false;

    /** The pointer type of the press in progress, or null. */
    private pressPointerType: string | null = null;

    /** A finger's long press that no drag has followed. Its lift opens the context menu. */
    private longPressAt: { x: number; y: number } | null = null;

    /** Whether `Space` is down on the canvas, so a primary press pans (section 5). */
    private spaceHeld = false;

    /** Where a tool's drag last moved, in screen pixels. Auto-scroll moves the tool there again. */
    private dragAt: { x: number; y: number; event: PointerEvent } | null = null;

    /** The auto-scroll frame request, and the time of the last frame. */
    private autoScroll: { frame: number; time: number | null } | null = null;

    /** Objects going back to their start after a cancelled move (section 10). */
    private returning: { frame: number; start: number | null;
        items: { id: string; el: Element; base: string; dx: number; dy: number }[] } | null = null;

    /** Shared HoverCard handle (ADR-126). Lazily created when first needed. */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private hoverCard: ReturnType<NonNullable<Window["createHoverCard"]>> | null = null;

    /** id of the object/connector the hover card is currently anchored to. */
    private hoverAnchorId: string | null = null;

    /**
     * Creates a new DiagramEngine instance.
     *
     * @param container - The HTML element to mount the SVG canvas into.
     * @param opts - Engine configuration options.
     */
    constructor(container: HTMLElement, opts: DiagramEngineOptions)
    {
        const createGestures = requireGestureRecognizer();

        this.instanceId = `${CLS}-${++instanceCounter}`;
        this.opts = opts;
        this.mode = opts.interactionMode === undefined
            ? (opts.editable === false ? "view" : "edit")
            : checkInteractionMode(opts.interactionMode);

        this.events = new EventBus();
        this.undoStack = new UndoStack();
        this.shapeRegistry = new ShapeRegistry();
        registerBasicShapes(this.shapeRegistry);
        registerExtendedShapes(this.shapeRegistry);

        container.classList.add(`${CLS}-container`);
        this.host = container;
        this.renderer = new RenderEngine(container);
        this.renderer.getSvgElement().setAttribute("data-interaction-mode", this.mode);
        this.setCanvasActive(!opts.embedded);

        this.doc = opts.document
            ? this.cloneDoc(opts.document)
            : this.createEmptyDoc();

        this.toolManager = new ToolManager();
        this.toolManager.setSvgElement(this.renderer.getSvgElement());
        this.registerDefaultTools();
        this.toolManager.setActive("select");

        this.gestures = this.bindCanvasEvents(createGestures);
        this.observeThemeChanges();
        this.performInitialRender();

        if (opts.zoomControls)
        {
            this.zoomControlsEl = this.buildZoomControls(container);
        }

        logInfo("Created:", this.instanceId);
    }

    // ========================================================================
    // TOOL INTERFACE (EngineForTools)
    // ========================================================================

    /**
     * Finds the topmost visible object under a canvas-space point.
     * Iterates in reverse z-order so top objects are tested first.
     *
     * @param canvasPos - Point in canvas coordinates.
     * @returns The topmost hit object, or null if nothing hit.
     */
    hitTestObject(canvasPos: Point): DiagramObject | null
    {
        const visible = this.getVisibleObjectsSorted();

        for (let i = visible.length - 1; i >= 0; i--)
        {
            const obj = visible[i];
            const b = obj.presentation.bounds;
            const shapeDef = this.shapeRegistry.get(obj.presentation.shape);

            if (shapeDef && shapeDef.hitTest(canvasPos, b))
            {
                return obj;
            }
        }

        return null;
    }

    /**
     * Checks whether an object is in the current selection.
     *
     * @param id - Object ID to check.
     * @returns true if the object is selected.
     */
    isSelected(id: string): boolean
    {
        return this.selectedIds.has(id);
    }

    /**
     * Adds an object to the selection and updates visual indicators.
     *
     * @param id - Object ID to add to selection.
     */
    addToSelection(id: string): void
    {
        this.selectedIds.add(id);
        this.refreshSelectionVisuals();
    }

    /**
     * Toggles an object's selection state. If selected, deselects it;
     * if not selected, adds it to the selection.
     *
     * @param id - Object ID to toggle.
     */
    toggleSelection(id: string): void
    {
        if (this.selectedIds.has(id))
        {
            this.selectedIds.delete(id);
        }
        else
        {
            this.selectedIds.add(id);
        }

        this.refreshSelectionVisuals();
    }

    /**
     * Clears the entire selection without firing external callbacks.
     * Used by tools during interaction sequences.
     */
    clearSelectionInternal(): void
    {
        this.selectedIds.clear();
        this.selectedConnectorIds.clear();
        this.refreshSelectionVisuals();
    }

    /**
     * Returns all currently selected object IDs.
     *
     * @returns Array of selected object ID strings.
     */
    getSelectedIds(): string[]
    {
        return Array.from(this.selectedIds);
    }

    /**
     * Returns the DiagramObject instances for all selected objects.
     *
     * @returns Array of selected DiagramObject references.
     */
    getSelectedObjects(): DiagramObject[]
    {
        return this.doc.objects.filter(
            (o) => this.selectedIds.has(o.id)
        );
    }

    /**
     * Finds an object by its ID.
     *
     * @param id - Object ID to look up.
     * @returns The matching object, or null if not found.
     */
    getObjectById(id: string): DiagramObject | null
    {
        return this.doc.objects.find((o) => o.id === id) ?? null;
    }

    /**
     * Moves an object to an absolute position. Skips locked objects.
     * Re-renders the object and any attached connectors. When the
     * object is a container, all contained children move by the
     * same delta.
     *
     * @param id - Object ID to move.
     * @param pos - New position (x, y) in canvas coordinates.
     */
    moveObjectTo(id: string, pos: { x: number; y: number }): void
    {
        const obj = this.getObjectById(id);

        if (!obj || obj.presentation.locked)
        {
            return;
        }

        const dx = pos.x - obj.presentation.bounds.x;
        const dy = pos.y - obj.presentation.bounds.y;

        obj.presentation.bounds.x = pos.x;
        obj.presentation.bounds.y = pos.y;
        this.rerenderObject(obj);
        this.rerenderAttachedConnectors(id);
        this.moveContainedChildren(id, dx, dy);
        this.refreshSelectionVisuals();
    }

    /**
     * Resizes an object to new bounds. Skips locked objects.
     *
     * @param id - Object ID to resize.
     * @param bounds - New bounding rectangle.
     */
    resizeObject(id: string, bounds: Rect): void
    {
        const obj = this.getObjectById(id);

        if (!obj || obj.presentation.locked)
        {
            return;
        }

        obj.presentation.bounds = { ...bounds };
        this.rerenderObject(obj);
        this.rerenderAttachedConnectors(id);
        this.refreshSelectionVisuals();
    }

    /**
     * Sets an object's rotation to an absolute angle.
     *
     * @param id - Object ID.
     * @param degrees - Rotation angle in degrees (0–360).
     */
    rotateObjectTo(id: string, degrees: number): void
    {
        const obj = this.getObjectById(id);

        if (!obj || obj.presentation.locked)
        {
            return;
        }

        obj.presentation.rotation = degrees;
        this.rerenderObject(obj);
        this.refreshSelectionVisuals();
    }

    /**
     * Nudges all selected objects by a delta. Used for arrow key movement.
     *
     * @param dx - Horizontal displacement in pixels.
     * @param dy - Vertical displacement in pixels.
     */
    nudgeSelected(dx: number, dy: number): void
    {
        for (const id of this.selectedIds)
        {
            const obj = this.getObjectById(id);

            if (obj && !obj.presentation.locked)
            {
                obj.presentation.bounds.x += dx;
                obj.presentation.bounds.y += dy;
                this.rerenderObject(obj);
                this.rerenderAttachedConnectors(id);
            }
        }

        this.refreshSelectionVisuals();
    }

    /**
     * Deletes all selected objects and their attached connectors,
     * plus any directly selected connectors.
     */
    deleteSelected(): void
    {
        const ids = Array.from(this.selectedIds);

        for (const id of ids)
        {
            this.removeAttachedConnectors(id);
            this.removeObjectInternal(id);
        }

        this.deleteSelectedConnectors();

        this.selectedIds.clear();
        this.selectedConnectorIds.clear();
        this.refreshSelectionVisuals();
    }

    /**
     * Selects all visible objects on the canvas.
     */
    selectAll(): void
    {
        for (const obj of this.doc.objects)
        {
            if (obj.presentation.visible)
            {
                this.selectedIds.add(obj.id);
            }
        }

        this.refreshSelectionVisuals();
    }

    /**
     * Selects all objects whose bounds intersect the given rectangle.
     * Used by the rubber band selection in SelectTool.
     *
     * @param rect - Selection rectangle in canvas coordinates.
     */
    selectObjectsInRect(rect: Rect): void
    {
        for (const obj of this.doc.objects)
        {
            if (!obj.presentation.visible)
            {
                continue;
            }

            const b = obj.presentation.bounds;

            if (rectsIntersect(b, rect))
            {
                this.selectedIds.add(obj.id);
            }
        }

        this.refreshSelectionVisuals();
    }

    /**
     * Pushes an undo command for a move operation.
     * Captures start and end positions for all moved objects.
     *
     * @param startBounds - Map of object IDs to their pre-move bounds.
     */
    pushMoveUndo(startBounds: Map<string, Rect>): void
    {
        const endBounds = new Map<string, Rect>();

        for (const [id] of startBounds)
        {
            const obj = this.getObjectById(id);

            if (obj)
            {
                endBounds.set(id, { ...obj.presentation.bounds });
            }
        }

        const clonedStart = new Map(startBounds);

        this.undoStack.push({
            type: "move",
            label: "Move objects",
            timestamp: Date.now(),
            mergeable: true,
            undo: () => this.restoreBounds(clonedStart),
            redo: () => this.restoreBounds(endBounds),
        });

        this.markDirty();
    }

    /**
     * Pushes an undo command for a resize operation.
     *
     * @param id - Object ID that was resized.
     * @param before - Bounds before the resize.
     * @param after - Bounds after the resize.
     */
    pushResizeUndo(id: string, before: Rect, after: Rect): void
    {
        this.undoStack.push({
            type: "resize",
            label: "Resize object",
            timestamp: Date.now(),
            mergeable: false,
            undo: () => this.resizeObject(id, before),
            redo: () => this.resizeObject(id, after),
        });

        this.markDirty();
    }

    /**
     * Renders a rubber band rectangle in the tool overlay.
     *
     * @param rect - Rectangle bounds in canvas coordinates.
     */
    renderRubberBand(rect: Rect): void
    {
        this.renderer.renderRubberBand(rect);
    }

    /**
     * Clears the tool overlay (rubber band, guides, etc.).
     */
    clearToolOverlay(): void
    {
        this.renderer.clearToolOverlay();
    }

    /**
     * Retrieves the HTML canvas element for a paintable shape
     * by its diagram object ID.
     *
     * @param objectId - The diagram object ID.
     * @returns The HTMLCanvasElement, or null.
     */
    getPaintableCanvas(objectId: string): HTMLCanvasElement | null
    {
        return this.renderer.getPaintableCanvas(objectId);
    }

    /**
     * Returns the tool overlay SVG group for direct guide rendering.
     *
     * @returns The tool overlay SVG group element.
     */
    private getToolOverlayElement(): SVGGElement
    {
        return this.renderer.getToolOverlayElement();
    }

    /**
     * Switches the active tool by name.
     *
     * @param name - Tool name (e.g. "select", "draw", "connect").
     */
    setActiveTool(name: string): void
    {
        if (!this.canEdit() && !VIEW_TOOLS.has(name))
        {
            logWarn(`The ${name} tool changes the diagram, so it does not start in ${this.mode} mode.`);
            return;
        }

        this.toolManager.setActive(name);
        this.events.emit("tool:change", name);
    }

    /** Whether the interaction mode lets a person change the diagram. */
    canEdit(): boolean
    {
        return this.mode === "edit";
    }

    /** Sets the canvas cursor for the active tool's hover. */
    setCanvasCursor(cursor: string): void
    {
        this.toolManager.setCursor(cursor);
    }

    /**
     * Computes and renders alignment guides for the moving bounds.
     * Called by SelectTool during drag operations.
     *
     * @param movingBounds - Current bounds of the dragged selection.
     */
    showAlignmentGuides(movingBounds: Rect): void
    {
        this.renderer.clearToolOverlay();

        const excludeIds = this.selectedIds;
        const threshold = DEFAULT_SNAP_THRESHOLD;
        const allObjects = this.doc.objects.filter(
            (o) => o.presentation.visible
        );

        const snap = computeAlignmentGuides(
            movingBounds, allObjects, excludeIds, threshold
        );

        const spacingGuides = computeSpacingGuides(
            movingBounds, allObjects, excludeIds, threshold
        );

        const allGuides = snap.guides.concat(spacingGuides);

        if (allGuides.length > 0)
        {
            const overlay = this.getToolOverlayElement();

            if (overlay)
            {
                renderGuides(overlay, allGuides);
            }
        }
    }

    /**
     * Opens the inline text editor for an object.
     *
     * @param objectId - Object ID to edit.
     */
    startInlineTextEdit(objectId: string): void
    {
        const obj = this.getObjectById(objectId);

        if (!obj)
        {
            return;
        }

        // Create default text content if none exists
        if (!obj.presentation.textContent)
        {
            obj.presentation.textContent = {
                runs: [{ text: "" }],
                overflow: "visible",
                verticalAlign: "middle",
                horizontalAlign: "center",
                padding: 8,
            };
        }

        this.renderer.startInlineEdit(obj);
        this.events.emit("text:edit:start", obj);
    }

    /**
     * Closes the inline text editor and saves the content.
     */
    endInlineTextEdit(): void
    {
        const text = this.renderer.endInlineEdit();

        if (text === null)
        {
            return;
        }

        const selected = this.getSelectedObjects();

        if (selected.length === 1)
        {
            this.updateObjectText(selected[0], text);
        }

        this.events.emit("text:edit:end");
    }

    /**
     * Returns a shape definition from the registry.
     *
     * @param type - Shape type string.
     * @returns The ShapeDefinition, or null.
     */
    getShapeDef(type: string): ShapeDefinition | null
    {
        return this.shapeRegistry.get(type);
    }

    /**
     * Returns all visible, unlocked objects for connect-tool port
     * rendering and other tool interactions.
     *
     * @returns Array of visible, unlocked DiagramObject instances.
     */
    getVisibleObjects(): DiagramObject[]
    {
        return this.doc.objects.filter(
            (o) => o.presentation.visible && !o.presentation.locked
        );
    }

    /**
     * Hit-tests all connectors against a canvas position. Returns the
     * first connector whose path is within tolerance of the point.
     *
     * @param canvasPos - Point in canvas coordinates.
     * @returns The first hit connector, or null.
     */
    hitTestConnector(canvasPos: Point): DiagramConnector | null
    {
        for (const conn of this.doc.connectors)
        {
            if (hitTestConnectorPath(conn, canvasPos, this.doc.objects))
            {
                return conn;
            }
        }

        return null;
    }

    /**
     * Checks whether a connector is currently selected.
     *
     * @param id - Connector ID to check.
     * @returns true if the connector is selected.
     */
    isConnectorSelected(id: string): boolean
    {
        return this.selectedConnectorIds.has(id);
    }

    /**
     * Adds a connector to the current selection and refreshes visuals.
     *
     * @param id - Connector ID to add.
     */
    addConnectorToSelection(id: string): void
    {
        this.selectedConnectorIds.add(id);
        this.refreshSelectionVisuals();
    }

    /**
     * Toggles a connector's selection state and refreshes visuals.
     *
     * @param id - Connector ID to toggle.
     */
    toggleConnectorSelection(id: string): void
    {
        if (this.selectedConnectorIds.has(id))
        {
            this.selectedConnectorIds.delete(id);
        }
        else
        {
            this.selectedConnectorIds.add(id);
        }

        this.refreshSelectionVisuals();
    }

    /**
     * Pushes a raw undo command onto the stack.
     * Used by tools that manage their own undo logic.
     *
     * @param cmd - The undo command to push.
     */
    pushUndoCommand(cmd: UndoCommand): void
    {
        this.undoStack.push(cmd);
        this.markDirty();
    }

    /**
     * Pans the canvas viewport by a screen-space delta.
     *
     * @param dx - Horizontal delta in screen pixels.
     * @param dy - Vertical delta in screen pixels.
     */
    panCanvas(dx: number, dy: number): void
    {
        this.renderer.pan(dx, dy);
        this.emitViewportChange();
    }

    // ========================================================================
    // PUBLIC API — DOCUMENT
    // ========================================================================

    /**
     * Returns a deep clone of the current document.
     * The returned object is safe to mutate without affecting the engine.
     *
     * @returns A deep copy of the DiagramDocument.
     */
    getDocument(): DiagramDocument
    {
        return this.cloneDoc(this.doc);
    }

    /**
     * Replaces the entire document, clearing selection and history.
     *
     * @param doc - The document to load.
     */
    setDocument(doc: DiagramDocument): void
    {
        this.doc = this.cloneDoc(doc);
        this.selectedIds.clear();
        this.undoStack.clear();
        this.dirty = false;
        this.changeCount = 0;
        this.performInitialRender();
        this.events.emit("document:load");
    }

    /** Resets the canvas to an empty document. */
    clear(): void
    {
        this.setDocument(this.createEmptyDoc());
    }

    // ========================================================================
    // PUBLIC API — OBJECTS
    // ========================================================================

    /**
     * Adds a new object to the document and renders it on the canvas.
     * Missing fields are populated with sensible defaults.
     *
     * @param partial - Partial object definition.
     * @returns The fully constructed DiagramObject with generated ID.
     */
    addObject(partial: DiagramObjectInput): DiagramObject
    {
        const obj = this.buildObject(partial);
        this.doc.objects.push(obj);
        this.rerenderObject(obj);
        this.markDirty();
        this.events.emit("object:add", obj);
        return obj;
    }

    /**
     * Removes an object and its attached connectors from the document.
     *
     * @param id - Object ID to remove.
     */
    removeObject(id: string): void
    {
        this.removeAttachedConnectors(id);
        this.removeObjectInternal(id);
        this.selectedIds.delete(id);
        this.refreshSelectionVisuals();
    }

    /**
     * Updates an existing object's properties and re-renders it.
     *
     * @param id - Object ID to update.
     * @param changes - Partial changes to merge into the object.
     */
    updateObject(id: string, changes: Partial<DiagramObject>): void
    {
        const obj = this.getObjectById(id);

        if (!obj)
        {
            return;
        }

        if (changes.semantic)
        {
            Object.assign(obj.semantic, changes.semantic);
        }

        if (changes.presentation)
        {
            this.mergePresentation(obj, changes.presentation);
        }

        this.rerenderObject(obj);
        this.markDirty();
        this.events.emit("object:change", obj);
    }

    /**
     * Deep-merge presentation changes, preserving existing style
     * properties that are not explicitly overridden.
     */
    private mergePresentation(
        obj: DiagramObject,
        changes: Partial<DiagramObject["presentation"]>
    ): void
    {
        // Deep-merge style: keep existing fill/stroke/shadow/etc.
        if (changes.style && obj.presentation.style)
        {
            changes.style = { ...obj.presentation.style, ...changes.style };
        }

        Object.assign(obj.presentation, changes);
    }

    /**
     * Finds an object by ID.
     *
     * @param id - Object ID.
     * @returns The object, or null if not found.
     */
    getObject(id: string): DiagramObject | null
    {
        return this.getObjectById(id);
    }

    /**
     * Returns all objects in the document.
     *
     * @returns Array of all DiagramObject instances.
     */
    getObjects(): DiagramObject[]
    {
        return [...this.doc.objects];
    }

    /**
     * Finds all objects matching a semantic type.
     *
     * @param type - Semantic type string to match.
     * @returns Array of matching objects.
     */
    getObjectsBySemanticType(type: string): DiagramObject[]
    {
        return this.doc.objects.filter(
            (o) => o.semantic.type === type
        );
    }

    // ========================================================================
    // PUBLIC API — SELECTION
    // ========================================================================

    /**
     * Sets the selection to exactly the given IDs.
     *
     * @param ids - Array of object IDs to select.
     */
    select(ids: string[]): void
    {
        this.selectedIds.clear();

        for (const id of ids)
        {
            this.selectedIds.add(id);
        }

        this.refreshSelectionVisuals();
    }

    /** Clears the selection. */
    clearSelection(): void
    {
        this.clearSelectionInternal();
    }

    /**
     * Returns the currently selected objects.
     *
     * @returns Array of selected DiagramObject instances.
     */
    getSelectedObjectsPublic(): DiagramObject[]
    {
        return this.getSelectedObjects();
    }

    // ========================================================================
    // PUBLIC API — VIEWPORT
    // ========================================================================

    /** Zooms in by one step, centred on the canvas. */
    zoomIn(): void
    {
        this.zoomCentred(1 + ZOOM_STEP);
    }

    /** Zooms out by one step, centred on the canvas. */
    zoomOut(): void
    {
        this.zoomCentred(1 - ZOOM_STEP);
    }

    /** Zooms and pans to fit all objects with padding. */
    zoomToFit(): void
    {
        this.renderer.zoomToFit(this.doc.objects);
        this.emitViewportChange();
    }

    /**
     * Sets the render style for all objects and new objects.
     * Device frame shapes render differently in clean vs sketch mode.
     *
     * @param style - "clean" for photorealistic or "sketch" for hand-drawn.
     */
    setRenderStyle(style: "clean" | "sketch"): void
    {
        this.defaultRenderStyle = style;

        for (const obj of this.doc.objects)
        {
            obj.presentation.renderStyle = style;
            this.rerenderObject(obj);
        }

        logInfo("Render style set to:", style);
    }

    /**
     * Returns the current zoom level.
     *
     * @returns Zoom factor (1.0 = 100%).
     */
    getZoomLevel(): number
    {
        return this.renderer.getViewport().zoom;
    }

    /**
     * Sets the zoom level to an absolute value.
     *
     * @param level - Desired zoom factor.
     */
    setZoomLevel(level: number): void
    {
        const vp = this.renderer.getViewport();
        const factor = level / vp.zoom;
        this.zoomCentred(factor);
    }

    /**
     * Returns the current viewport state.
     *
     * @returns Viewport with x, y offset and zoom level.
     */
    getViewport(): ViewportState
    {
        return this.renderer.getViewport();
    }

    // ========================================================================
    // PUBLIC API — HISTORY
    // ========================================================================

    /** Undoes the last operation. */
    undo(): void
    {
        if (this.undoStack.undo())
        {
            this.refreshSelectionVisuals();
            this.events.emit("history:undo");
        }
    }

    /** Redoes the last undone operation. */
    redo(): void
    {
        if (this.undoStack.redo())
        {
            this.refreshSelectionVisuals();
            this.events.emit("history:redo");
        }
    }

    /**
     * @returns true if there is an operation to undo.
     */
    canUndo(): boolean
    {
        return this.undoStack.canUndo();
    }

    /**
     * @returns true if there is an operation to redo.
     */
    canRedo(): boolean
    {
        return this.undoStack.canRedo();
    }

    // ========================================================================
    // PUBLIC API — TOOLS
    // ========================================================================

    /**
     * Returns the name of the currently active tool.
     *
     * @returns Tool name string.
     */
    getActiveTool(): string
    {
        return this.toolManager.getActiveName();
    }

    /**
     * Sets what a person may do on the canvas (TOUCH_EXPERIENCE.md
     * section 3). Outside edit mode, a drag in progress is cancelled,
     * an inline text edit ends, a tool that changes the diagram gives
     * way to the select tool, and the selection loses its handles.
     *
     * @param mode - "view", "comment" or "edit".
     */
    setInteractionMode(mode: DiagramInteractionMode): void
    {
        checkInteractionMode(mode);

        if (mode === this.mode)
        {
            return;
        }

        this.mode = mode;
        this.renderer.getSvgElement().setAttribute("data-interaction-mode", mode);

        if (!this.canEdit())
        {
            if (this.toolPressed)
            {
                this.cancelTool();
            }

            this.endInlineTextEdit();

            if (!VIEW_TOOLS.has(this.toolManager.getActiveName()))
            {
                this.setActiveTool("select");
            }
        }

        this.renderer.renderSelectionHandles(this.getSelectedObjects(), this.canEdit());
        logInfo("Interaction mode:", mode);
        this.events.emit("interactionMode:change", mode);
    }

    /** What a person may do on the canvas: "view", "comment" or "edit". */
    getInteractionMode(): DiagramInteractionMode
    {
        return this.mode;
    }

    /**
     * Returns the tool instance by name, or null if not registered.
     * Useful for configuring tool properties (e.g. paintbrush settings).
     *
     * @param name - The tool name.
     * @returns The tool instance, or null.
     */
    getToolInstance(name: string): unknown
    {
        return this.toolManager.getToolByName(name);
    }

    // ========================================================================
    // PUBLIC API — STENCILS
    // ========================================================================

    /**
     * Loads a named stencil pack, registering its shapes with
     * the engine's shape registry.
     *
     * @param name - Pack name (e.g. "flowchart", "uml", "bpmn").
     */
    loadStencilPack(name: string): void
    {
        const packs: Record<string, (r: ShapeRegistry) => void> = {
            flowchart: registerFlowchartPack,
            uml: registerUmlPack,
            bpmn: registerBpmnPack,
            er: registerErPack,
            network: registerNetworkPack,
            devices: registerDeviceStencils,
            "ui-components": registerUiComponentStencils,
        };

        const fn = packs[name];

        if (fn)
        {
            fn(this.shapeRegistry);
        }
        else
        {
            logWarn("Unknown stencil pack:", name);
        }
    }

    /**
     * Registers a custom stencil pack with the shape registry.
     *
     * @param name - Pack name for logging.
     * @param shapes - Array of shape definitions to register.
     */
    registerStencilPack(name: string, shapes: ShapeDefinition[]): void
    {
        for (const shape of shapes)
        {
            this.shapeRegistry.register(shape);
        }

        logInfo(`Registered stencil pack '${name}':`,
            shapes.length, "shapes"
        );
    }

    /**
     * Returns all registered shape definitions.
     *
     * @returns Array of ShapeDefinition instances.
     */
    getAvailableShapes(): ShapeDefinition[]
    {
        return this.shapeRegistry.getAll();
    }

    // ========================================================================
    // PUBLIC API — PERSISTENCE
    // ========================================================================

    /**
     * Serialises the document to a JSON string.
     *
     * @param indent - Optional indentation for pretty-printing.
     * @returns JSON string representation of the document.
     */
    toJSON(indent?: number): string
    {
        this.doc.metadata.modified = new Date().toISOString();
        return JSON.stringify(this.doc, null, indent);
    }

    /**
     * Loads a document from a JSON string.
     *
     * @param json - JSON string to parse and load.
     */
    fromJSON(json: string): void
    {
        const doc = JSON.parse(json) as DiagramDocument;
        this.setDocument(doc);
    }

    /**
     * @returns true if the document has unsaved changes.
     */
    isDirty(): boolean
    {
        return this.dirty;
    }

    /**
     * Marks the document as clean (call after a successful save).
     */
    markClean(): void
    {
        this.dirty = false;
        this.changeCount = 0;
        this.events.emit("dirty:change", false);
    }

    // ========================================================================
    // PUBLIC API — PAGE FRAMES
    // ========================================================================

    /**
     * Adds a page frame using a named size preset. The frame is placed
     * at the given position or centred in the current viewport.
     *
     * @param sizeName - Preset name (e.g. "A4 Portrait").
     * @param position - Optional canvas position for the frame.
     * @returns The newly created PageFrame.
     */
    addPageFrame(sizeName: string, position?: Point): PageFrame
    {
        const size = findPageFrameSize(sizeName);

        if (!size)
        {
            throw new Error(
                `${LOG_PREFIX} Unknown page frame size: ${sizeName}`
            );
        }

        const pos = position ?? this.computeViewportCenter(size);
        const frame = this.buildPageFrame(size, pos);

        this.doc.pageFrames.push(frame);
        this.renderer.renderPageFrame(frame);
        this.markDirty();
        this.events.emit("pageframe:add", frame);

        logInfo("Page frame added:", frame.id, sizeName);
        return frame;
    }

    /**
     * Removes a page frame by ID and re-numbers the remaining frames.
     *
     * @param id - Page frame ID to remove.
     */
    removePageFrame(id: string): void
    {
        const idx = this.doc.pageFrames.findIndex((f) => f.id === id);

        if (idx < 0)
        {
            logWarn("removePageFrame: not found:", id);
            return;
        }

        this.doc.pageFrames.splice(idx, 1);
        this.renderer.removePageFrameEl(id);
        this.renumberPageFrames();
        this.markDirty();
        this.events.emit("pageframe:remove", id);
    }

    /**
     * Locks a page frame so it cannot be moved.
     *
     * @param id - Page frame ID to lock.
     */
    lockPageFrame(id: string): void
    {
        const frame = this.findPageFrame(id);

        if (!frame)
        {
            return;
        }

        frame.locked = true;
        this.renderer.renderPageFrame(frame);
        this.markDirty();
    }

    /**
     * Unlocks a page frame so it can be moved again.
     *
     * @param id - Page frame ID to unlock.
     */
    unlockPageFrame(id: string): void
    {
        const frame = this.findPageFrame(id);

        if (!frame)
        {
            return;
        }

        frame.locked = false;
        this.renderer.renderPageFrame(frame);
        this.markDirty();
    }

    /**
     * Returns all page frames in the document.
     *
     * @returns Array of PageFrame objects.
     */
    getPageFrames(): PageFrame[]
    {
        return [...this.doc.pageFrames];
    }

    /**
     * Centres the viewport on a page frame with appropriate zoom
     * so the frame is fully visible.
     *
     * @param id - Page frame ID to scroll to.
     */
    scrollToPageFrame(id: string): void
    {
        const frame = this.findPageFrame(id);

        if (!frame)
        {
            return;
        }

        const fakeObj = this.frameToFakeObject(frame);

        this.renderer.zoomToFit([fakeObj], 60);
        this.emitViewportChange();
        logInfo("Scrolled to page frame:", id);
    }

    /**
     * Sets the inner margin guides for a page frame.
     *
     * @param id - Page frame ID.
     * @param margins - New margin specification.
     */
    setPageFrameMargins(id: string, margins: PageFrameMargins): void
    {
        const frame = this.findPageFrame(id);

        if (!frame)
        {
            return;
        }

        frame.margins = { ...margins };
        this.renderer.renderPageFrame(frame);
        this.markDirty();
    }

    /**
     * Sets the border colour and width for a page frame.
     *
     * @param id - Page frame ID.
     * @param color - Border colour string.
     * @param width - Border width (0.5–2px).
     */
    setPageFrameBorder(
        id: string,
        color: string,
        width: number
    ): void
    {
        const frame = this.findPageFrame(id);

        if (!frame)
        {
            return;
        }

        frame.borderColor = color;
        frame.borderWidth = clamp(width, 0.5, 2);
        this.renderer.renderPageFrame(frame);
        this.markDirty();
    }

    /**
     * Sets the background colour for a page frame.
     *
     * @param id - Page frame ID.
     * @param color - Background colour string (use low alpha).
     */
    setPageFrameBackground(id: string, color: string): void
    {
        const frame = this.findPageFrame(id);

        if (!frame)
        {
            return;
        }

        frame.backgroundColor = color;
        this.renderer.renderPageFrame(frame);
        this.markDirty();
    }

    /**
     * Returns the predefined page frame sizes.
     *
     * @returns Array of PageFrameSize definitions.
     */
    getPageFrameSizes(): PageFrameSize[]
    {
        return [...PAGE_FRAME_SIZES];
    }

    // ========================================================================
    // PUBLIC API — EXPORT
    // ========================================================================

    /**
     * Exports the canvas as an SVG string. Page frames are excluded
     * from the export by temporarily hiding the page frames layer.
     *
     * @returns SVG markup string without page frame overlays.
     */
    exportSVG(): string
    {
        const pfLayer = this.renderer.getPageFramesLayer();
        const wasVisible = pfLayer.style.display;

        pfLayer.style.display = "none";

        const result = new XMLSerializer().serializeToString(
            this.renderer.getSvgElement()
        );

        pfLayer.style.display = wasVisible;

        return result;
    }

    /**
     * Exports the document as a JSON string. Page frames are excluded
     * from the exported JSON payload.
     *
     * @returns JSON string with 2-space indentation, without page frames.
     */
    exportJSON(): string
    {
        const clone = this.cloneDoc(this.doc);

        clone.pageFrames = [];
        clone.metadata.modified = new Date().toISOString();

        return JSON.stringify(clone, null, 2);
    }

    // ========================================================================
    // PUBLIC API — EVENTS
    // ========================================================================

    /**
     * Registers an event handler.
     *
     * @param event - Event name (e.g. "object:add", "selection:change").
     * @param handler - Handler function.
     */
    on(event: string, handler: EventHandler): () => void
    {
        const channel = this.channelHandlers.get(event);

        if (channel)
        {
            const h = handler as (payload: unknown) => void;
            channel.add(h);
            return () => { channel.delete(h); };
        }

        this.events.on(event, handler);
        return () => { this.events.off(event, handler); };
    }

    /** Replaces the diagram silently, keeping the zoom and pan (B9). */
    setData(slot: string, value: unknown): void
    {
        if (slot !== "document")
        {
            throw new Error(`${LOG_PREFIX} setData("${slot}"): DiagramEngine declares one slot, "document".`);
        }

        const doc = value as DiagramDocument | null;

        if (!doc || typeof doc !== "object" || !Array.isArray(doc.objects))
        {
            throw new Error(`${LOG_PREFIX} setData("document"): expected a document with an objects array.`);
        }

        const viewport = this.renderer.getViewport();

        this.loadingSlot = true;
        try
        {
            this.setDocument(doc);
        }
        finally
        {
            this.loadingSlot = false;
        }

        this.renderer.setViewport(viewport);
    }

    /** The viewport. */
    getState(): Record<string, unknown>
    {
        return { viewport: { ...this.renderer.getViewport() } };
    }

    /** Restores the viewport through the renderer, which reports nothing. */
    setState(state: Record<string, unknown>): void
    {
        const vp = state.viewport as Partial<ViewportState> | undefined;

        if (vp && typeof vp.x === "number" && typeof vp.y === "number" && typeof vp.zoom === "number")
        {
            this.renderer.setViewport({ x: vp.x, y: vp.y, zoom: vp.zoom });
        }
    }

    /** Delivers a payload to each subscriber, isolated so one throw cannot starve the rest. */
    private emitChannel(channel: string, payload: () => unknown): void
    {
        const handlers = this.channelHandlers.get(channel)!;

        if (handlers.size === 0) { return; }

        for (const handler of handlers)
        {
            try
            {
                handler(payload());
            }
            catch (err)
            {
                logError(`Channel "${channel}" handler threw:`, err);
            }
        }
    }

    /**
     * Removes an event handler.
     *
     * @param event - Event name.
     * @param handler - Handler function to remove.
     */
    off(event: string, handler: EventHandler): void
    {
        this.events.off(event, handler);
    }

    // ========================================================================
    // PUBLIC API — LIFECYCLE
    // ========================================================================

    /**
     * Notifies the engine that its container has been resized.
     * The SVG auto-sizes via CSS, but this can be used to trigger
     * re-layout of viewport-dependent elements.
     */
    resize(): void
    {
        // SVG auto-sizes via width/height 100%
    }

    /**
     * Returns the root SVG element.
     *
     * @returns The SVG element mounted in the container.
     */
    getElement(): HTMLElement
    {
        return this.renderer.getSvgElement() as unknown as HTMLElement;
    }

    // ========================================================================
    // PUBLIC API — GROUPING
    // ========================================================================

    /**
     * Groups the specified objects into a new group object.
     *
     * @param ids - Object IDs to group (minimum 2).
     * @returns The newly created group object.
     */
    group(ids: string[]): DiagramObject
    {
        const children = ids
            .map((id) => this.getObjectById(id))
            .filter((o): o is DiagramObject => o !== null);

        if (children.length < 2)
        {
            throw new Error(`${LOG_PREFIX} Need at least 2 objects to group`);
        }

        const bbox = this.computeBBoxOf(children);

        const groupObj = this.addObject({
            semantic: { type: "group", data: {} },
            presentation: {
                shape: "rectangle",
                bounds: bbox,
                style: { fill: { type: "none" } },
            },
        });

        for (const child of children)
        {
            child.presentation.groupId = groupObj.id;
        }

        this.markDirty();
        return groupObj;
    }

    /**
     * Ungroups a group, promoting its children to the top level.
     *
     * @param groupId - The group object ID.
     * @returns The ungrouped child objects.
     */
    ungroup(groupId: string): DiagramObject[]
    {
        const children = this.doc.objects.filter(
            (o) => o.presentation.groupId === groupId
        );

        for (const child of children)
        {
            child.presentation.groupId = undefined;
        }

        this.removeObjectInternal(groupId);
        this.markDirty();
        return children;
    }

    // ========================================================================
    // PUBLIC API — FLIP & ROTATE
    // ========================================================================

    /**
     * Flips objects horizontally (mirrors left-right).
     *
     * @param ids - Object IDs to flip.
     */
    flipHorizontal(ids: string[]): void
    {
        for (const id of ids)
        {
            const obj = this.getObjectById(id);

            if (obj)
            {
                obj.presentation.flipX = !obj.presentation.flipX;
                this.rerenderObject(obj);
            }
        }

        this.markDirty();
    }

    /**
     * Flips objects vertically (mirrors top-bottom).
     *
     * @param ids - Object IDs to flip.
     */
    flipVertical(ids: string[]): void
    {
        for (const id of ids)
        {
            const obj = this.getObjectById(id);

            if (obj)
            {
                obj.presentation.flipY = !obj.presentation.flipY;
                this.rerenderObject(obj);
            }
        }

        this.markDirty();
    }

    /**
     * Rotates objects by a delta angle.
     *
     * @param ids - Object IDs to rotate.
     * @param degrees - Angle to add (in degrees).
     */
    rotateObjects(ids: string[], degrees: number): void
    {
        for (const id of ids)
        {
            const obj = this.getObjectById(id);

            if (obj)
            {
                obj.presentation.rotation =
                    (obj.presentation.rotation + degrees) % 360;
                this.rerenderObject(obj);
            }
        }

        this.refreshSelectionVisuals();
        this.markDirty();
    }

    // ========================================================================
    // PUBLIC API — CLIPBOARD
    // ========================================================================

    private clipboard: DiagramObject[] = [];

    /** Copies the selected objects to the clipboard. */
    copy(): void
    {
        this.clipboard = this.getSelectedObjects().map(
            (o) => JSON.parse(JSON.stringify(o))
        );
    }

    /** Copies and then deletes the selected objects. */
    cut(): void
    {
        this.copy();
        this.deleteSelected();
    }

    /** Pastes the clipboard contents with a 20px offset. */
    paste(): void
    {
        if (this.clipboard.length === 0)
        {
            return;
        }

        this.clearSelectionInternal();

        for (const src of this.clipboard)
        {
            const obj = this.addObject({
                semantic: { ...src.semantic },
                presentation: {
                    ...src.presentation,
                    bounds: {
                        ...src.presentation.bounds,
                        x: src.presentation.bounds.x + 20,
                        y: src.presentation.bounds.y + 20,
                    },
                },
            });

            this.addToSelection(obj.id);
        }
    }

    /** Copies and immediately pastes (duplicate in place). */
    duplicate(): void
    {
        this.copy();
        this.paste();
    }

    // ========================================================================
    // PUBLIC API — Z-ORDERING
    // ========================================================================

    /**
     * Brings objects to the front of their layer.
     *
     * @param ids - Object IDs to bring to front.
     */
    bringToFront(ids: string[]): void
    {
        const maxZ = Math.max(
            ...this.doc.objects.map((o) => o.presentation.zIndex), 0
        );

        for (const id of ids)
        {
            const obj = this.getObjectById(id);

            if (obj)
            {
                obj.presentation.zIndex = maxZ + 1;
            }
        }

        this.reRenderAll();
        this.markDirty();
    }

    /**
     * Sends objects to the back of their layer.
     *
     * @param ids - Object IDs to send to back.
     */
    sendToBack(ids: string[]): void
    {
        const minZ = Math.min(
            ...this.doc.objects.map((o) => o.presentation.zIndex), 0
        );

        for (const id of ids)
        {
            const obj = this.getObjectById(id);

            if (obj)
            {
                obj.presentation.zIndex = minZ - 1;
            }
        }

        this.reRenderAll();
        this.markDirty();
    }

    // ========================================================================
    // PUBLIC API — ALIGNMENT
    // ========================================================================

    /**
     * Aligns objects relative to the selection bounding box.
     *
     * @param ids - Object IDs to align.
     * @param alignment - Alignment type (left, center, right, top, middle, bottom).
     */
    alignObjects(ids: string[], alignment: AlignmentType): void
    {
        const objs = ids
            .map((id) => this.getObjectById(id))
            .filter((o): o is DiagramObject => o !== null);

        if (objs.length < 2)
        {
            return;
        }

        const bbox = this.computeBBoxOf(objs);

        for (const obj of objs)
        {
            this.applyAlignment(obj, alignment, bbox);
            this.rerenderObject(obj);
        }

        this.refreshSelectionVisuals();
        this.markDirty();
    }

    /**
     * Distributes objects evenly along an axis.
     *
     * @param ids - Object IDs to distribute (requires 3+).
     * @param axis - Distribution axis.
     */
    distributeObjects(ids: string[], axis: "horizontal" | "vertical"): void
    {
        const objs = ids
            .map((id) => this.getObjectById(id))
            .filter((o): o is DiagramObject => o !== null);

        if (objs.length < 3)
        {
            return;
        }

        if (axis === "horizontal")
        {
            this.distributeH(objs);
        }
        else
        {
            this.distributeV(objs);
        }

        this.refreshSelectionVisuals();
        this.markDirty();
    }

    // ========================================================================
    // PUBLIC API — LAYERS
    // ========================================================================

    /**
     * Adds a new layer to the document.
     *
     * @param partial - Partial layer definition.
     * @returns The created Layer.
     */
    addLayer(partial: Partial<Layer>): Layer
    {
        const layer: Layer = {
            id: partial.id ?? generateId(),
            name: partial.name ?? `Layer ${this.doc.layers.length + 1}`,
            visible: partial.visible ?? true,
            locked: partial.locked ?? false,
            printable: partial.printable ?? true,
            opacity: partial.opacity ?? 1,
            order: partial.order ?? this.doc.layers.length,
        };

        this.doc.layers.push(layer);
        this.renderer.ensureLayerEl(layer.id, layer.order);
        this.markDirty();
        this.events.emit("layer:add", layer);
        return layer;
    }

    /**
     * Removes a layer. Objects on it move to the default layer.
     *
     * @param id - Layer ID to remove.
     */
    removeLayer(id: string): void
    {
        if (id === DEFAULT_LAYER_ID)
        {
            return;
        }

        const idx = this.doc.layers.findIndex((l) => l.id === id);

        if (idx < 0)
        {
            return;
        }

        this.doc.layers.splice(idx, 1);
        this.renderer.removeLayerEl(id);

        for (const obj of this.doc.objects)
        {
            if (obj.presentation.layer === id)
            {
                obj.presentation.layer = DEFAULT_LAYER_ID;
                this.rerenderObject(obj);
            }
        }

        this.markDirty();
    }

    /**
     * Returns all layers.
     *
     * @returns Array of Layer definitions.
     */
    getLayers(): Layer[]
    {
        return [...this.doc.layers];
    }

    // ========================================================================
    // PUBLIC API — DRAW SHAPE TYPE
    // ========================================================================

    /**
     * Sets the shape type for the draw tool.
     *
     * @param type - Shape type string (e.g. "ellipse", "diamond").
     */
    setDrawShape(type: string): void
    {
        const drawTool = this.toolManager.get("draw") as DrawTool | null;

        if (drawTool && typeof drawTool.setShapeType === "function")
        {
            drawTool.setShapeType(type);
        }
    }

    // ========================================================================
    // PUBLIC API — CONNECTORS
    // ========================================================================

    /**
     * Adds a new connector to the document and renders it on the canvas.
     * Missing fields are populated with sensible defaults.
     *
     * @param partial - Partial connector definition.
     * @returns The fully constructed DiagramConnector with generated ID.
     */
    addConnector(partial: Partial<DiagramConnector>): DiagramConnector
    {
        const conn = this.buildConnector(partial);

        this.doc.connectors.push(conn);
        this.rerenderConnector(conn);
        this.markDirty();
        this.events.emit("connector:add", conn);

        return conn;
    }

    /**
     * Removes a connector from the document and the canvas.
     *
     * @param id - Connector ID to remove.
     */
    removeConnector(id: string): void
    {
        const idx = this.doc.connectors.findIndex((c) => c.id === id);

        if (idx < 0)
        {
            return;
        }

        this.doc.connectors.splice(idx, 1);
        this.renderer.removeConnectorEl(id);
        this.markDirty();
        this.events.emit("connector:remove", id);
    }

    /**
     * Updates an existing connector's properties and re-renders it.
     *
     * @param id - Connector ID to update.
     * @param changes - Partial changes to merge into the connector.
     */
    updateConnector(id: string, changes: Partial<DiagramConnector>): void
    {
        const conn = this.getConnector(id);

        if (!conn)
        {
            return;
        }

        if (changes.semantic)
        {
            Object.assign(conn.semantic, changes.semantic);
        }

        if (changes.presentation)
        {
            Object.assign(conn.presentation, changes.presentation);
        }

        this.rerenderConnector(conn);
        this.markDirty();
        this.events.emit("connector:change", conn);
    }

    /**
     * Finds a connector by its ID.
     *
     * @param id - Connector ID to look up.
     * @returns The matching connector, or null if not found.
     */
    getConnector(id: string): DiagramConnector | null
    {
        return this.doc.connectors.find((c) => c.id === id) ?? null;
    }

    /**
     * Returns all connectors in the document.
     *
     * @returns Array of all DiagramConnector instances.
     */
    getConnectors(): DiagramConnector[]
    {
        return [...this.doc.connectors];
    }

    /**
     * Returns all connectors that link two specific objects,
     * regardless of direction.
     *
     * @param objIdA - First object ID.
     * @param objIdB - Second object ID.
     * @returns Array of connectors between the two objects.
     */
    getConnectorsBetween(objIdA: string, objIdB: string): DiagramConnector[]
    {
        return this.doc.connectors.filter((c) =>
        {
            const src = c.presentation.sourceId;
            const tgt = c.presentation.targetId;

            return (
                (src === objIdA && tgt === objIdB)
                || (src === objIdB && tgt === objIdA)
            );
        });
    }

    // ========================================================================
    // PRIVATE — ALIGNMENT HELPERS
    // ========================================================================

    private applyAlignment(
        obj: DiagramObject,
        alignment: AlignmentType,
        bbox: Rect
    ): void
    {
        const b = obj.presentation.bounds;

        switch (alignment)
        {
            case "left": b.x = bbox.x; break;
            case "right": b.x = bbox.x + bbox.width - b.width; break;
            case "center": b.x = bbox.x + (bbox.width - b.width) / 2; break;
            case "top": b.y = bbox.y; break;
            case "bottom": b.y = bbox.y + bbox.height - b.height; break;
            case "middle": b.y = bbox.y + (bbox.height - b.height) / 2; break;
        }
    }

    private distributeH(objs: DiagramObject[]): void
    {
        objs.sort((a, b) => a.presentation.bounds.x - b.presentation.bounds.x);
        const first = objs[0].presentation.bounds;
        const last = objs[objs.length - 1].presentation.bounds;
        const totalW = objs.reduce((s, o) => s + o.presentation.bounds.width, 0);
        const gap = (last.x + last.width - first.x - totalW) / (objs.length - 1);
        let cx = first.x + first.width + gap;

        for (let i = 1; i < objs.length - 1; i++)
        {
            objs[i].presentation.bounds.x = cx;
            this.rerenderObject(objs[i]);
            cx += objs[i].presentation.bounds.width + gap;
        }
    }

    private distributeV(objs: DiagramObject[]): void
    {
        objs.sort((a, b) => a.presentation.bounds.y - b.presentation.bounds.y);
        const first = objs[0].presentation.bounds;
        const last = objs[objs.length - 1].presentation.bounds;
        const totalH = objs.reduce((s, o) => s + o.presentation.bounds.height, 0);
        const gap = (last.y + last.height - first.y - totalH) / (objs.length - 1);
        let cy = first.y + first.height + gap;

        for (let i = 1; i < objs.length - 1; i++)
        {
            objs[i].presentation.bounds.y = cy;
            this.rerenderObject(objs[i]);
            cy += objs[i].presentation.bounds.height + gap;
        }
    }

    private computeBBoxOf(objects: DiagramObject[]): Rect
    {
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;

        for (const obj of objects)
        {
            const b = obj.presentation.bounds;

            if (b.x < minX) { minX = b.x; }
            if (b.y < minY) { minY = b.y; }
            if (b.x + b.width > maxX) { maxX = b.x + b.width; }
            if (b.y + b.height > maxY) { maxY = b.y + b.height; }
        }

        return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
    }

    // ========================================================================
    // PUBLIC API — LAYOUTS
    // ========================================================================

    /**
     * Registers a custom layout algorithm by name. Overwrites any
     * previously registered layout with the same name.
     *
     * @param name - Unique layout name.
     * @param fn - Layout function to register.
     */
    registerLayout(name: string, fn: LayoutFunction): void
    {
        this.layoutRegistry.set(name, fn);
        logInfo("Layout registered:", name);
    }

    /**
     * Dispatches a layout by name. Checks the custom registry first,
     * then falls back to built-in layouts. Applies the resulting
     * positions to objects and re-renders.
     *
     * @param name - Layout name (e.g. "force", "grid", or a custom name).
     * @param options - Layout-specific configuration.
     */
    async applyLayout(
        name: string,
        options?: Record<string, unknown>
    ): Promise<void>
    {
        const opts = options ?? {};
        const objects = this.getObjects();
        const connectors = this.getConnectors();

        const positions = await this.resolveLayoutPositions(
            name, objects, connectors, opts
        );

        if (!positions)
        {
            logWarn("Unknown layout:", name);
            return;
        }

        this.applyLayoutPositions(positions);
    }

    /**
     * Resolves layout positions from a custom or built-in layout.
     *
     * @param name - Layout name.
     * @param objects - All document objects.
     * @param connectors - All document connectors.
     * @param opts - Layout options.
     * @returns A map of object ID to new position, or null.
     */
    private async resolveLayoutPositions(
        name: string,
        objects: DiagramObject[],
        connectors: DiagramConnector[],
        opts: Record<string, unknown>
    ): Promise<Map<string, Point> | null>
    {
        const custom = this.layoutRegistry.get(name);

        if (custom)
        {
            return await custom(objects, connectors, opts);
        }

        if (name === "force")
        {
            return layoutForce(objects, opts);
        }

        if (name === "grid")
        {
            return layoutGrid(objects, opts);
        }

        return null;
    }

    /**
     * Applies a position map to objects and re-renders the canvas.
     *
     * @param positions - Map of object ID to new position.
     */
    private applyLayoutPositions(positions: Map<string, Point>): void
    {
        for (const [id, pos] of positions)
        {
            this.moveObjectTo(id, pos);
        }

        this.reRenderAll();
        this.markDirty();
        logInfo("Layout applied,", positions.size, "objects positioned");
    }

    // ========================================================================
    // PUBLIC API — PNG / PDF EXPORT
    // ========================================================================

    /**
     * Exports the diagram as a PNG Blob via an SVG-to-canvas pipeline.
     *
     * @param options - Export options: scale factor and background colour.
     * @returns A Promise resolving to a PNG Blob.
     */
    /**
     * @deprecated Use exportSVG() instead. PNG export has CORS
     * limitations with external images and cross-origin stylesheets.
     * For high-fidelity raster export, use a server-side renderer
     * on the SVG output.
     */
    async exportPNG(
        options?: { scale?: number; background?: string }
    ): Promise<Blob>
    {
        logWarn("exportPNG is deprecated — use exportSVG() and render server-side for PNG");

        const pfLayer = this.renderer.getPageFramesLayer();
        const wasVisible = pfLayer.style.display;

        pfLayer.style.display = "none";

        const svg = this.renderer.getSvgElement();
        const scale = options?.scale ?? PNG_DEFAULT_SCALE;
        const bg = options?.background ?? PNG_DEFAULT_BG;

        const svgData = serializeSvg(svg);
        const img = await loadSvgAsImage(svgData, svg, scale);
        const blob = renderImageToBlob(img, svg, scale, bg);

        pfLayer.style.display = wasVisible;

        logInfo("PNG exported, scale:", scale);
        return blob;
    }

    /**
     * Exports the diagram as a print-ready PDF-style HTML Blob.
     *
     * @returns A Promise resolving to an HTML Blob suitable for printing.
     */
    async exportPDF(): Promise<Blob>
    {
        const pfLayer = this.renderer.getPageFramesLayer();
        const wasVisible = pfLayer.style.display;

        pfLayer.style.display = "none";

        const svg = this.renderer.getSvgElement();
        const svgData = serializeSvg(svg);
        const title = this.doc.metadata?.title ?? "Diagram";
        const html = buildPdfHtml(title, svgData);

        pfLayer.style.display = wasVisible;

        logInfo("PDF HTML exported for:", title);
        return new Blob([html], { type: "text/html;charset=utf-8" });
    }

    // ========================================================================
    // PUBLIC API — FIND AND REPLACE
    // ========================================================================

    /**
     * Searches all objects for text content matching a query string.
     *
     * @param query - Search string.
     * @param options - Search options: caseSensitive (default false).
     * @returns Array of match results with objectId and text.
     */
    findText(
        query: string,
        options?: { caseSensitive?: boolean }
    ): { objectId: string; text: string }[]
    {
        const caseSensitive = options?.caseSensitive ?? false;
        const results: { objectId: string; text: string }[] = [];
        const objects = this.getObjects();

        for (const obj of objects)
        {
            findInObject(obj, query, caseSensitive, results);
        }

        logInfo("Find:", results.length, "matches for", JSON.stringify(query));
        return results;
    }

    /**
     * Replaces all occurrences of a query string in all objects' text
     * content. Returns the total number of replacements made.
     *
     * @param query - String to find.
     * @param replacement - Replacement string.
     * @param options - Search options: caseSensitive (default false).
     * @returns Total number of replacements made.
     */
    replaceText(
        query: string,
        replacement: string,
        options?: { caseSensitive?: boolean }
    ): number
    {
        const caseSensitive = options?.caseSensitive ?? false;
        const objects = this.getObjects();
        let count = 0;

        for (const obj of objects)
        {
            count += replaceInObject(obj, query, replacement, caseSensitive);
        }

        if (count > 0)
        {
            this.reRenderAll();
            this.markDirty();
        }

        logInfo("Replace:", count, "substitutions");
        return count;
    }

    // ========================================================================
    // PUBLIC API — FORMAT PAINTER
    // ========================================================================

    /**
     * Copies the style of the specified object to the format clipboard.
     *
     * @param objectId - ID of the object whose style to copy.
     */
    pickFormat(objectId: string): void
    {
        const obj = this.getObject(objectId);

        if (!obj)
        {
            logWarn("pickFormat: object not found:", objectId);
            return;
        }

        const style = obj.presentation.style;

        this.formatClipboard = {
            fill: style.fill ? JSON.parse(JSON.stringify(style.fill)) : undefined,
            stroke: style.stroke ? JSON.parse(JSON.stringify(style.stroke)) : undefined,
            shadow: style.shadow ? JSON.parse(JSON.stringify(style.shadow)) : undefined,
            opacity: style.opacity,
        };

        logInfo("Format picked from:", objectId);
    }

    /**
     * Applies the captured format to each target object's style.
     *
     * @param targetIds - IDs of objects to apply the format to.
     */
    applyFormat(targetIds: string[]): void
    {
        if (!this.formatClipboard)
        {
            logWarn("applyFormat: no format captured");
            return;
        }

        for (const id of targetIds)
        {
            this.applyFormatToSingle(id);
        }

        this.reRenderAll();
        this.markDirty();
        logInfo("Format applied to", targetIds.length, "objects");
    }

    /**
     * Applies the format clipboard to a single object's style.
     *
     * @param objectId - Object ID to update.
     */
    private applyFormatToSingle(objectId: string): void
    {
        const obj = this.getObject(objectId);

        if (!obj || !this.formatClipboard)
        {
            return;
        }

        const style = obj.presentation.style;
        const fmt = this.formatClipboard;

        if (fmt.fill)
        {
            style.fill = JSON.parse(JSON.stringify(fmt.fill));
        }

        if (fmt.stroke)
        {
            style.stroke = JSON.parse(JSON.stringify(fmt.stroke));
        }

        if (fmt.shadow)
        {
            style.shadow = JSON.parse(JSON.stringify(fmt.shadow));
        }

        if (fmt.opacity !== undefined)
        {
            style.opacity = fmt.opacity;
        }
    }

    /**
     * Clears the format painter clipboard.
     */
    clearFormat(): void
    {
        this.formatClipboard = null;
        logInfo("Format clipboard cleared");
    }

    /**
     * Checks whether the format painter clipboard holds a captured style.
     *
     * @returns true if a format is captured.
     */
    hasFormat(): boolean
    {
        return this.formatClipboard !== null;
    }

    // ========================================================================
    // PUBLIC API — SPATIAL QUERIES
    // ========================================================================

    /**
     * Finds all visible objects whose bounds intersect the given rectangle.
     *
     * @param rect - Query rectangle in canvas coordinates.
     * @returns Array of objects overlapping the rectangle.
     */
    findObjectsInRect(rect: Rect): DiagramObject[]
    {
        const objects = this.getObjects();
        const results: DiagramObject[] = [];

        for (const obj of objects)
        {
            if (!obj.presentation.visible)
            {
                continue;
            }

            if (boundsIntersect(obj.presentation.bounds, rect))
            {
                results.push(obj);
            }
        }

        return results;
    }

    /**
     * Finds all visible objects whose bounds contain the given point.
     *
     * @param point - Query point in canvas coordinates.
     * @returns Array of objects containing the point.
     */
    findObjectsAtPoint(point: Point): DiagramObject[]
    {
        const objects = this.getObjects();
        const results: DiagramObject[] = [];

        for (const obj of objects)
        {
            if (!obj.presentation.visible)
            {
                continue;
            }

            if (pointInBounds(point, obj.presentation.bounds))
            {
                results.push(obj);
            }
        }

        return results;
    }

    // ========================================================================
    // PUBLIC API — GRAPH ANALYSIS
    // ========================================================================

    /**
     * Finds the shortest path between two objects using BFS on the
     * connector graph.
     *
     * @param fromId - Starting object ID.
     * @param toId - Destination object ID.
     * @returns Array of object IDs from source to destination (inclusive).
     */
    getShortestPath(fromId: string, toId: string): string[]
    {
        if (fromId === toId)
        {
            return [fromId];
        }

        const connectors = this.getConnectors();
        const adj = buildAdjacencyMap(connectors);

        return bfsPath(adj, fromId, toId);
    }

    /**
     * Finds all connected components in the diagram graph using DFS.
     *
     * @returns Array of connected components (each an array of object IDs).
     */
    getConnectedComponents(): string[][]
    {
        const connectors = this.getConnectors();
        const objects = this.getObjects();
        const adj = buildAdjacencyMap(connectors);
        const visited = new Set<string>();
        const components: string[][] = [];

        for (const obj of objects)
        {
            if (!visited.has(obj.id))
            {
                const component = dfsCollect(adj, obj.id, visited);
                components.push(component);
            }
        }

        return components;
    }

    /**
     * Returns all connectors whose target is the specified object.
     *
     * @param objectId - Object ID to query.
     * @returns Array of incoming connectors.
     */
    getIncomingConnectors(objectId: string): DiagramConnector[]
    {
        return this.getConnectors().filter(
            (c) => c.presentation.targetId === objectId
        );
    }

    /**
     * Returns all connectors whose source is the specified object.
     *
     * @param objectId - Object ID to query.
     * @returns Array of outgoing connectors.
     */
    getOutgoingConnectors(objectId: string): DiagramConnector[]
    {
        return this.getConnectors().filter(
            (c) => c.presentation.sourceId === objectId
        );
    }

    // ========================================================================
    // PUBLIC API — GROUP COLLAPSE / EXPAND
    // ========================================================================

    /**
     * Collapses a group by hiding all its child objects.
     *
     * @param groupId - ID of the group to collapse.
     */
    collapseGroup(groupId: string): void
    {
        const children = this.doc.objects.filter(
            (o) => o.presentation.groupId === groupId
        );

        for (const child of children)
        {
            child.presentation.visible = false;
        }

        this.reRenderAll();
        this.markDirty();
        logInfo("Collapsed group:", groupId, "->", children.length, "children hidden");
    }

    /**
     * Expands a group by showing all its child objects.
     *
     * @param groupId - ID of the group to expand.
     */
    expandGroup(groupId: string): void
    {
        const children = this.doc.objects.filter(
            (o) => o.presentation.groupId === groupId
        );

        for (const child of children)
        {
            child.presentation.visible = true;
        }

        this.reRenderAll();
        this.markDirty();
        logInfo("Expanded group:", groupId, "->", children.length, "children shown");
    }

    // ========================================================================
    // PUBLIC API — COMMENTS
    // ========================================================================

    /**
     * Adds a comment anchored to an object, connector, or canvas position.
     *
     * @param anchor - Anchor specification (type + entityId or position).
     * @param content - Comment text.
     * @param userId - Author user ID.
     * @param userName - Author display name.
     * @returns The newly created DiagramComment.
     */
    addComment(
        anchor: DiagramComment["anchor"],
        content: string,
        userId: string,
        userName: string
    ): DiagramComment
    {
        const now = new Date().toISOString();
        const id = generateId();

        const comment: DiagramComment = {
            id,
            anchor,
            thread: [buildCommentEntry(userId, userName, content, now)],
            status: "open",
            created: now,
            updated: now,
        };

        this.doc.comments.push(comment);
        this.markDirty();
        logInfo("Comment added:", id, "by", userName);
        return comment;
    }

    /**
     * Returns all comments in the document.
     *
     * @returns Array of all DiagramComment objects.
     */
    getComments(): DiagramComment[]
    {
        return [...this.doc.comments];
    }

    /**
     * Returns comments anchored to a specific object.
     *
     * @param objectId - Object ID to filter by.
     * @returns Array of comments anchored to the object.
     */
    getCommentsForObject(objectId: string): DiagramComment[]
    {
        return this.doc.comments.filter(
            (c) => c.anchor.entityId === objectId
        );
    }

    /**
     * Marks a comment as resolved by setting its status and timestamp.
     *
     * @param commentId - ID of the comment to resolve.
     */
    resolveComment(commentId: string): void
    {
        const comment = this.doc.comments.find(
            (c) => c.id === commentId
        );

        if (!comment)
        {
            logWarn("resolveComment: not found:", commentId);
            return;
        }

        comment.status = "resolved";
        comment.updated = new Date().toISOString();
        this.markDirty();
        logInfo("Comment resolved:", commentId);
    }

    // ========================================================================
    // PUBLIC API — DEEP LINKING
    // ========================================================================

    /**
     * Navigates to a diagram entity via a URI. Supported formats:
     * - `object://{id}` — selects the object
     * - `connector://{id}` — selects the connector's source
     * - `comment://{id}` — selects the comment's anchor object
     *
     * @param uri - Deep link URI.
     * @returns true if navigation succeeded.
     */
    navigateToURI(uri: string): boolean
    {
        const parts = uri.split("://");

        if (parts.length !== 2)
        {
            logWarn("navigateToURI: invalid format:", uri);
            return false;
        }

        const scheme = parts[0];
        const id = parts[1];

        return this.dispatchNavigation(scheme, id);
    }

    /**
     * Dispatches navigation based on the URI scheme.
     *
     * @param scheme - URI scheme (object, connector, comment).
     * @param id - Entity ID.
     * @returns true if navigation succeeded.
     */
    private dispatchNavigation(scheme: string, id: string): boolean
    {
        if (scheme === "object")
        {
            return this.navigateToObject(id);
        }

        if (scheme === "connector")
        {
            return this.navigateToConnector(id);
        }

        if (scheme === "comment")
        {
            return this.navigateToComment(id);
        }

        logWarn("navigateToURI: unknown scheme:", scheme);
        return false;
    }

    /**
     * Selects an object by ID for deep link navigation.
     *
     * @param id - Object ID.
     * @returns true if the object was found and selected.
     */
    private navigateToObject(id: string): boolean
    {
        const obj = this.getObject(id);

        if (!obj)
        {
            logWarn("navigateToURI: object not found:", id);
            return false;
        }

        this.select([id]);
        logInfo("Navigated to object:", id);
        return true;
    }

    /**
     * Selects a connector's source object for navigation.
     *
     * @param id - Connector ID.
     * @returns true if the connector was found.
     */
    private navigateToConnector(id: string): boolean
    {
        const conn = this.getConnector(id);

        if (!conn)
        {
            logWarn("navigateToURI: connector not found:", id);
            return false;
        }

        this.select([conn.presentation.sourceId]);
        logInfo("Navigated to connector:", id);
        return true;
    }

    /**
     * Navigates to a comment's anchor object.
     *
     * @param id - Comment ID.
     * @returns true if the comment and its anchor were found.
     */
    private navigateToComment(id: string): boolean
    {
        const comment = this.doc.comments.find(
            (c) => c.id === id
        );

        if (!comment)
        {
            logWarn("navigateToURI: comment not found:", id);
            return false;
        }

        if (comment.anchor.entityId)
        {
            this.select([comment.anchor.entityId]);
        }

        logInfo("Navigated to comment:", id);
        return true;
    }

    // ========================================================================
    // PUBLIC API — EMBEDDABLE COMPONENTS
    // ========================================================================

    /**
     * Registers an embeddable component type in the engine's registry.
     * Once registered, objects with matching embed.component can be
     * instantiated on the canvas.
     *
     * @param name - Unique component name (e.g. "datagrid").
     * @param entry - Component registry entry with factory, label, etc.
     */
    registerEmbeddableComponent(
        name: string,
        entry: EmbeddableComponentEntry): void
    {
        this.embedRegistry.set(name, entry);
        this.renderer.setEmbedRegistry(this.embedRegistry);

        logInfo("Embeddable component registered:", name);
    }

    /**
     * Returns a read-only copy of the embeddable component registry.
     *
     * @returns A new Map of registered component entries.
     */
    getEmbeddableComponents(): Map<string, EmbeddableComponentEntry>
    {
        return new Map(this.embedRegistry);
    }

    /**
     * Loads a named embed pack, bulk-registering all its components.
     * Currently supports "enterprise-theme" which registers the full
     * Enterprise Theme component library.
     *
     * @param name - Pack identifier (e.g. "enterprise-theme").
     * @throws Error if the pack name is not recognised.
     */
    loadEmbedPack(name: string): void
    {
        if (name === "enterprise-theme")
        {
            registerEnterpriseThemeEmbeds(this);
            return;
        }

        throw new Error(
            `${LOG_PREFIX} Unknown embed pack: "${name}"`
        );
    }

    /**
     * Toggles interactive mode on an embed object. When interactive,
     * the embedded component receives pointer events directly.
     *
     * @param objectId - The diagram object ID with an embed definition.
     */
    toggleEmbedInteractive(objectId: string): void
    {
        const obj = this.getObjectById(objectId);

        if (!obj?.presentation.embed)
        {
            return;
        }

        const embed = obj.presentation.embed;
        const wasInteractive = embed.interactive === true;

        if (wasInteractive)
        {
            this.deactivateEmbed(objectId, embed);
        }
        else
        {
            this.activateEmbed(objectId, embed);
        }
    }

    /**
     * Exits interactive mode on the currently active embed object,
     * if any. Called on click-outside and Escape key.
     */
    exitEmbedInteractive(): void
    {
        if (!this.activeEmbedObjectId)
        {
            return;
        }

        const obj = this.getObjectById(this.activeEmbedObjectId);

        if (obj?.presentation.embed)
        {
            this.deactivateEmbed(
                this.activeEmbedObjectId,
                obj.presentation.embed
            );
        }
    }

    // ========================================================================
    // PRIVATE — EMBED INTERACTION HELPERS
    // ========================================================================

    /**
     * Activates interactive mode on an embed object, exiting any
     * previously active embed first.
     *
     * @param objectId - The object ID to activate.
     * @param embed - The embed definition to update.
     */
    private activateEmbed(
        objectId: string,
        embed: EmbedDefinition): void
    {
        if (this.activeEmbedObjectId && this.activeEmbedObjectId !== objectId)
        {
            this.exitEmbedInteractive();
        }

        embed.interactive = true;
        this.activeEmbedObjectId = objectId;
        this.renderer.setEmbedInteractive(objectId, true);

        logDebug("Embed interactive ON:", objectId);
    }

    /**
     * Deactivates interactive mode on an embed object, capturing
     * its state before disabling pointer events.
     *
     * @param objectId - The object ID to deactivate.
     * @param embed - The embed definition to update.
     */
    private deactivateEmbed(
        objectId: string,
        embed: EmbedDefinition): void
    {
        this.renderer.captureEmbedState(objectId, embed);
        embed.interactive = false;
        this.activeEmbedObjectId = null;
        this.renderer.setEmbedInteractive(objectId, false);

        logDebug("Embed interactive OFF:", objectId);
    }

    // ========================================================================
    // PUBLIC API — LIFECYCLE
    // ========================================================================

    /**
     * Destroys the engine, removing all DOM elements and event listeners.
     * The engine cannot be used after calling this method.
     */
    /**
     * Reports the document once the current edit finishes: an edit marks the
     * document dirty several times (a move, then its connectors), and the
     * agent hears one change (B9).
     */
    private scheduleChange(): void
    {
        if (this.loadingSlot || this.changePending || this.channelHandlers.get("change")!.size === 0) { return; }

        this.changePending = true;
        queueMicrotask(() =>
        {
            this.changePending = false;
            if (!this.destroyed) { this.emitChannel("change", () => this.getDocument()); }
        });
    }

    destroy(): void
    {
        if (this.destroyed)
        {
            return;
        }
        for (const handlers of this.channelHandlers.values()) { handlers.clear(); }

        this.destroyed = true;

        if (this.themeObserver)
        {
            this.themeObserver.disconnect();
            this.themeObserver = null;
        }

        this.gestures.destroy();
        this.stopAutoScroll();
        this.finishReturn();

        if (this.hoverCard)
        {
            try { this.hoverCard.destroy(); }
            catch (e) { logWarn("hoverCard destroy failed", e); }

            this.hoverCard = null;
            this.hoverAnchorId = null;
        }

        this.zoomControlsEl?.remove();
        this.zoomControlsEl = null;
        this.renderer.destroy();
        logInfo("Destroyed:", this.instanceId);
    }

    // ========================================================================
    // PRIVATE — HOVER CARD (ADR-126)
    // ========================================================================

    /**
     * ⚓ updateHoverCard — called from pointermove to show/hide the card.
     * Guards: mode !== "off", active tool === "select", no interaction.
     */
    private updateHoverCard(canvasPos: Point): void
    {
        const mode = this.opts.objectHoverCardMode ?? "off";

        if (!this.hoverCardEligible(mode))
        {
            this.hideHoverCard();
            return;
        }

        const hit = this.hoverHitTest(canvasPos);

        if (!hit)
        {
            this.hideHoverCard();
            return;
        }

        this.showHoverForHit(hit, mode);
    }

    /** Whether the hover card should be considered at all right now. */
    private hoverCardEligible(mode: DiagramHoverCardMode): boolean
    {
        if (mode === "off") { return false; }
        if (this.toolManager.getActiveName() !== "select") { return false; }
        if (this.toolManager.isInteracting()) { return false; }

        return true;
    }

    /** Hit-test objects first, then connectors. */
    private hoverHitTest(canvasPos: Point): HoverHit | null
    {
        const obj = this.hitTestObject(canvasPos);

        if (obj) { return { kind: "object", id: obj.id, obj }; }

        const conn = this.hitTestConnector(canvasPos);

        if (conn) { return { kind: "connector", id: conn.id, conn }; }

        return null;
    }

    /** Resolve content + anchor, then call show() on the shared handle. */
    private showHoverForHit(hit: HoverHit, mode: DiagramHoverCardMode): void
    {
        const content = this.resolveHoverContent(hit, mode);

        if (content == null) { this.hideHoverCard(); return; }

        const card = this.ensureHoverCard();

        if (!card) { return; }

        const anchor = this.findHoverAnchor(hit);

        if (!anchor) { return; }

        card.show(anchor, content);
        this.hoverAnchorId = hit.id;
    }

    /** Find the SVG element that backs the hit target. */
    private findHoverAnchor(hit: HoverHit): SVGElement | null
    {
        const svg = this.renderer.getSvgElement();
        const selector = hit.kind === "object"
            ? `[data-id="${hit.id}"]`
            : `[data-connector-id="${hit.id}"]`;

        return svg.querySelector(selector) as SVGElement | null;
    }

    /** Resolve content for a hit target according to mode. */
    private resolveHoverContent(
        hit: HoverHit,
        mode: DiagramHoverCardMode
    ): DiagramHoverRenderResult
    {
        if (hit.kind === "object")
        {
            return this.resolveObjectHoverContent(hit.obj, mode);
        }

        return this.resolveConnectorHoverContent(hit.conn, mode);
    }

    private resolveObjectHoverContent(
        obj: DiagramObject,
        mode: DiagramHoverCardMode
    ): DiagramHoverRenderResult
    {
        if (mode === "custom" && this.opts.renderObjectHoverCard)
        {
            return this.opts.renderObjectHoverCard(obj);
        }

        return buildObjectHoverContent(obj);
    }

    private resolveConnectorHoverContent(
        conn: DiagramConnector,
        mode: DiagramHoverCardMode
    ): DiagramHoverRenderResult
    {
        if (mode === "custom" && this.opts.renderConnectorHoverCard)
        {
            return this.opts.renderConnectorHoverCard(conn);
        }

        return buildConnectorHoverContent(conn);
    }

    /** Hide the card and clear the anchor tracker. */
    private hideHoverCard(): void
    {
        if (this.hoverCard && this.hoverAnchorId)
        {
            this.hoverCard.hide();
        }

        this.hoverAnchorId = null;
    }

    /**
     * Lazily construct the shared HoverCard handle. Resolved via window so
     * the DiagramEngine IIFE stays decoupled. Returns null if the
     * HoverCard component is not loaded.
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private ensureHoverCard(): ReturnType<NonNullable<Window["createHoverCard"]>> | null
    {
        if (this.hoverCard) { return this.hoverCard; }

        const factory = window.createHoverCard;

        if (typeof factory !== "function") { return null; }

        this.hoverCard = factory({
            placement: "auto",
            openDelay: 250,
            closeDelay: 100,
        });

        return this.hoverCard;
    }

    // ========================================================================
    // PRIVATE — INITIALISATION
    // ========================================================================

    /**
     * Registers the default tools with the tool manager.
     */
    private registerDefaultTools(): void
    {
        this.toolManager.register(new SelectTool(this));
        this.toolManager.register(new PanTool(this));
        this.toolManager.register(new DrawTool(this as unknown as EngineForDrawTool));
        this.toolManager.register(new TextTool(this as unknown as EngineForDrawTool));
        this.toolManager.register(new ConnectorTool(this as unknown as EngineForConnectTool));
        this.toolManager.register(new PenTool(this as unknown as EngineForPenTool));
        this.toolManager.register(new BrushTool(this as unknown as EngineForBrushTool));
        this.toolManager.register(new HighlighterTool(this as unknown as EngineForHighlighterTool));
        this.toolManager.register(new MeasureTool(this));
        this.toolManager.register(new PaintbrushTool(this as unknown as EngineForPaintbrushTool));
    }

    /**
     * Binds the canvas's input. The gesture recognizer reads the pointer
     * events and reports a tap, a drag or a pinch, so mouse, touch and pen
     * reach the tools through one path (TOUCH_EXPERIENCE.md, #184). A
     * two-finger gesture never reaches a tool (section 6.2).
     *
     * @param createGestures - The GestureRecognizer factory.
     * @returns The recognizer, which destroy() ends.
     */
    private bindCanvasEvents(createGestures: GestureFactory): Gestures
    {
        const svg = this.renderer.getSvgElement();
        const gestures = createGestures(svg, {
            accept: (e) => this.acceptsPointer(e),
            onPress: (g) => this.onGesturePress(g),
            onTap: (g) => this.onGestureTap(g),
            onDoubleTap: (g) => this.onDoubleClick(g.event),
            onDragStart: (g) => this.onGestureDragStart(g),
            onDragMove: (g) => this.onGestureDragMove(g),
            onDragEnd: (g) => this.onGestureDragEnd(g),
            onDragCancel: () => this.onGestureDragCancel(),
            onLongPress: (g) => this.onGestureLongPress(g),
            onRelease: (g) => this.onGestureRelease(g),
            onTwoFingerStart: (g) => this.onPinchStart(g),
            onTwoFingerMove: (g) => this.onPinchMove(g),
            onTwoFingerEnd: () => this.onPinchEnd(),
            onTwoFingerCancel: () => this.onPinchEnd(),
        });

        svg.addEventListener("pointermove", (e) =>
        {
            logTrace("pointermove handler:", { x: e.clientX, y: e.clientY, type: e.pointerType });
            this.onHoverMove(e);
        });
        svg.addEventListener("contextmenu", (e) => this.onContextMenuEvent(e));
        // Not passive, only so that `Ctrl` + wheel does not zoom the page
        // (TOUCH_EXPERIENCE.md section 9, item 13).
        svg.addEventListener("wheel", (e) =>
        {
            logTrace("wheel handler:", { dx: e.deltaX, dy: e.deltaY, ctrl: e.ctrlKey });
            this.onWheel(e);
        }, { passive: false });
        svg.addEventListener("gesturestart", (e) => this.onSafariPinchStart(e as SafariGestureEvent));
        svg.addEventListener("gesturechange", (e) => this.onSafariPinchChange(e as SafariGestureEvent));
        svg.addEventListener("gestureend", () => { this.safariPinchScale = null; });
        svg.addEventListener("keydown", (e) =>
        {
            // Chrome autofill sends a keydown with no key (#283).
            if (typeof e.key !== "string") { return; }
            logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
            this.onKeyDown(e);
        });
        svg.addEventListener("keyup", (e) =>
        {
            if (e.key === " ")
            {
                this.spaceHeld = false;
            }
        });
        // A keyup that lands elsewhere must not leave the next drag panning.
        svg.addEventListener("blur", () =>
        {
            this.spaceHeld = false;
        });
        // Keyboard focus makes an embedded canvas active. Focus that
        // leaves makes it inactive, so the page scrolls again. Focus that
        // moves within the host, such as into the inline text editor,
        // goes out and comes back in, so the canvas stays active.
        this.host.addEventListener("focusin", () => this.setCanvasActive(true));
        this.host.addEventListener("focusout", () =>
        {
            if (this.opts.embedded)
            {
                this.setCanvasActive(false);
            }
        });

        return gestures;
    }

    /**
     * Renders the initial state of the document: grid, layers, and objects.
     */
    private performInitialRender(): void
    {
        this.renderer.renderGrid(this.doc.grid);
        this.renderAllPageFrames();

        for (const layer of this.doc.layers)
        {
            this.renderer.ensureLayerEl(layer.id, layer.order);
        }

        for (const obj of this.doc.objects)
        {
            this.rerenderObject(obj);
        }

        for (const conn of this.doc.connectors)
        {
            this.rerenderConnector(conn);
        }
    }

    /**
     * Watches for dark/light theme changes and re-renders all objects.
     */
    private observeThemeChanges(): void
    {
        this.themeObserver = new MutationObserver(() =>
        {
            // A theme flip is rare. Traced because reRenderAll() is the
            // most expensive thing the engine does, so knowing it ran
            // unexpectedly is worth a line.
            logTrace("theme observer fired");
            this.reRenderAll();
        });

        this.themeObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ["data-bs-theme"],
        });
    }

    // ========================================================================
    // PRIVATE — EVENT HANDLERS
    // ========================================================================

    /**
     * An interactive embed keeps its own pointer. It handles its own
     * drags, such as a slider, so the canvas leaves a press inside it
     * alone.
     *
     * @param e - The pointerdown event.
     * @returns false for a press inside the interactive embed.
     */
    private acceptsPointer(e: Event): boolean
    {
        if (!this.activeEmbedObjectId)
        {
            return true;
        }

        const embedContainer = this.renderer.getSvgElement().querySelector(
            `[data-embed-id="${this.activeEmbedObjectId}"]`
        );

        return !embedContainer || !embedContainer.contains(e.target as Node);
    }

    /**
     * A pointer went down. A press outside an interactive embed ends it.
     * A mouse or a pen presses the tool at once, as a mouse always has.
     * A finger reaches the tool only when it taps or drags, so a second
     * finger finds nothing selected or moved (rule 1).
     */
    private onGesturePress(g: PointerReport): void
    {
        // Read before ending the text edit, whose removal can move focus.
        const wasActive = this.active;

        this.pointerBusy = true;
        this.pressPointerType = g.pointerType;
        this.finishReturn();
        this.endInlineTextEdit();
        this.hideHoverCard();

        if (this.activeEmbedObjectId)
        {
            this.exitEmbedInteractive();
        }

        if (g.pointerType === "touch")
        {
            this.touchWhileInactive = !wasActive;

            if (wasActive)
            {
                this.showPressed(g.x, g.y);
            }

            return;
        }

        // A mouse or a pen cannot scroll the page by a drag, so its press
        // activates an embedded canvas and acts at once.
        this.setCanvasActive(true);

        // The middle button, or `Space` with the primary button, pans with
        // any tool (section 5). The tool comes back on the release.
        if (g.button === 1 || (g.button === 0 && this.spaceHeld))
        {
            this.panFrom = this.toolManager.getActiveName();
            this.toolManager.setActive("pan");
        }

        this.pressTool(g.event, g.x, g.y);
    }

    /** A tap, or a click. A finger presses the tool here, where it went down. */
    private onGestureTap(g: PointerReport): void
    {
        // A finger's first tap on an inactive canvas only activates it.
        // The finger may have meant to scroll the page.
        if (this.touchWhileInactive)
        {
            this.setCanvasActive(true);
            this.renderer.getSvgElement().focus({ preventScroll: true });
            return;
        }

        if (!this.toolPressed)
        {
            this.pressTool(pressEventAt(g), g.startX, g.startY);
        }

        this.liftTool(g.event, g.x, g.y);
    }

    /**
     * A drag starts. A finger on the background with the select tool pans
     * the view (section 6.2). So does a finger on an object outside edit
     * mode, because the object cannot move (section 3). After a long
     * press the finger draws the selection rectangle instead. Any other
     * drag presses the tool where it went down, unless a mouse or a pen
     * pressed it already.
     */
    private onGestureDragStart(g: DragReport): void
    {
        // The browser takes a finger's drag on an inactive canvas for a
        // scroll, and cancels the pointer. Until it does, nothing acts.
        if (this.toolPressed || this.touchWhileInactive)
        {
            return;
        }

        // A drag after a long press is not a menu (section 6.2).
        this.longPressAt = null;
        this.renderer.renderPressedOutline(null);

        const start = this.renderer.screenToCanvas(g.startX, g.startY);
        const select = this.toolManager.getToolByName("select") as SelectTool;

        if (!g.afterLongPress && this.toolManager.getActive() === select
            && (!this.canEdit() || !select.hitsTarget(start, g.pointerType)))
        {
            this.viewPan = { x: g.startX, y: g.startY };
            return;
        }

        this.pressTool(pressEventAt(g), g.startX, g.startY);
    }

    private onGestureDragMove(g: DragReport): void
    {
        if (this.viewPan)
        {
            this.panCanvas(g.x - this.viewPan.x, g.y - this.viewPan.y);
            this.viewPan = { x: g.x, y: g.y };
            return;
        }

        if (!this.toolPressed)
        {
            return;
        }

        this.toolManager.dispatchMouseMove(g.event, this.renderer.screenToCanvas(g.x, g.y));

        if (this.toolPressed && this.toolManager.getActiveName() !== "pan")
        {
            this.dragAt = { x: g.x, y: g.y, event: g.event };
            this.startAutoScroll();
        }
    }

    private onGestureDragEnd(g: DragReport): void
    {
        if (this.toolPressed)
        {
            this.liftTool(g.event, g.x, g.y);
        }
    }

    /**
     * The drag stopped without a lift: a pointercancel or a second finger.
     * The tool restores what the drag changed (section 9, item 5). A pan
     * of the view stays where it is.
     */
    private onGestureDragCancel(): void
    {
        if (this.toolPressed)
        {
            this.cancelTool();
        }
    }

    /**
     * The press is over. A press the tool still holds neither tapped nor
     * dragged: a middle click, or a press that was abandoned. The tool
     * cancels it.
     */
    private onGestureRelease(g: PointerReport): void
    {
        // Only a lift opens the menu. A cancel or a second finger does not.
        const menuAt = (g.event.type === "pointerup") ? this.longPressAt : null;

        this.longPressAt = null;
        this.pressPointerType = null;
        this.renderer.renderPressedOutline(null);
        this.renderer.setLiftedObject(null);
        this.stopAutoScroll();

        if (this.toolPressed)
        {
            this.cancelTool();
        }

        if (this.panFrom !== null)
        {
            this.toolManager.setActive(this.panFrom);
            this.panFrom = null;
        }

        this.viewPan = null;
        this.touchWhileInactive = false;
        this.pointerBusy = false;
        this.hideHoverCard();

        if (menuAt)
        {
            this.openContextMenu(menuAt.x, menuAt.y);
        }
    }

    /**
     * A finger's press on an object shows the outline that a tap would
     * select, dimmed, at once (section 10). A finger selects only on the
     * lift, so without it the press shows nothing.
     */
    private showPressed(x: number, y: number): void
    {
        const obj = (this.toolManager.getActiveName() === "select")
            ? this.hitTestObject(this.renderer.screenToCanvas(x, y))
            : null;

        this.renderer.renderPressedOutline(obj ? obj.presentation.bounds : null);
    }

    /**
     * A finger held still for the long-press time. The object under it
     * lifts, if a drag could move it. The menu opens on the lift, so a
     * drag can still follow (section 6.2): it draws the selection
     * rectangle on the background, and moves the object.
     */
    private onGestureLongPress(g: PointerReport): void
    {
        if (this.touchWhileInactive)
        {
            return;
        }

        this.renderer.renderPressedOutline(null);
        this.longPressAt = { x: g.x, y: g.y };

        if (this.canEdit() && this.toolManager.getActiveName() === "select")
        {
            const obj = this.hitTestObject(this.renderer.screenToCanvas(g.x, g.y));

            this.renderer.setLiftedObject(obj ? obj.id : null);
        }
    }

    /**
     * A right-click, a pen's barrel button, or the context-menu key. With
     * `onContextMenu` set, it opens the app's menu instead of the
     * browser's. A finger's long press opens the menu on its lift, so the
     * browser's `contextmenu` for a touch is dropped (rule 8).
     */
    private onContextMenuEvent(e: MouseEvent): void
    {
        if (!this.opts.onContextMenu || !this.acceptsPointer(e))
        {
            return;
        }

        e.preventDefault();

        if (this.pressPointerType === "touch")
        {
            return;
        }

        this.setCanvasActive(true);
        this.openContextMenu(e.clientX, e.clientY);
    }

    /**
     * Selects what is under a point, unless it is selected already, and
     * asks the app to open its menu there.
     *
     * @param x - Client x of the point.
     * @param y - Client y of the point.
     */
    private openContextMenu(x: number, y: number): void
    {
        if (!this.opts.onContextMenu)
        {
            return;
        }

        const canvasPoint = this.renderer.screenToCanvas(x, y);
        const object = this.hitTestObject(canvasPoint);
        const connector = object ? null : this.hitTestConnector(canvasPoint);
        const request: DiagramContextMenuRequest = { target: "canvas", clientX: x, clientY: y, canvasPoint };

        if (object)
        {
            if (!this.isSelected(object.id))
            {
                this.selectOnly(object.id, false);
            }

            request.target = "object";
            request.object = object;
        }
        else if (connector)
        {
            if (!this.isConnectorSelected(connector.id))
            {
                this.selectOnly(connector.id, true);
            }

            request.target = "connector";
            request.connector = connector;
        }

        logDebug("Context menu:", request.target);
        safeCallback(this.opts.onContextMenu, request);
    }

    /** Replaces the selection with one object or one connector. */
    private selectOnly(id: string, isConnector: boolean): void
    {
        this.selectedIds.clear();
        this.selectedConnectorIds.clear();

        if (isConnector)
        {
            this.addConnectorToSelection(id);
        }
        else
        {
            this.addToSelection(id);
        }
    }

    /** Presses the active tool at a screen position. */
    private pressTool(e: PointerEvent, x: number, y: number): void
    {
        this.toolPressed = true;
        this.toolManager.dispatchMouseDown(e, this.renderer.screenToCanvas(x, y));
    }

    /** Lifts the active tool's press at a screen position. */
    private liftTool(e: PointerEvent, x: number, y: number): void
    {
        this.toolPressed = false;
        this.toolManager.dispatchMouseUp(e, this.renderer.screenToCanvas(x, y));
    }

    /**
     * Ends the active tool's press without a lift. The tool restores the
     * document at once. Each object that the cancel moved is then drawn
     * where the drag left it, and slides to its restored place, so a
     * person sees where it went (section 10).
     */
    private cancelTool(): void
    {
        logDebug("Tool press cancelled:", this.toolManager.getActiveName());

        const before = new Map(this.doc.objects.map((o) => [o.id, { ...o.presentation.bounds }]));

        this.toolPressed = false;
        this.toolManager.dispatchCancel();
        this.startReturn(before);
    }

    /**
     * Makes the canvas active or inactive. An inactive canvas lets the
     * browser scroll and zoom the page on a touch (`touch-action:
     * manipulation`), and leaves the wheel to the page.
     */
    private setCanvasActive(active: boolean): void
    {
        if (active === this.active)
        {
            return;
        }

        this.active = active;
        this.renderer.getSvgElement().classList.toggle(`${CLS}-canvas-inactive`, !active);
        logDebug("Canvas", active ? "active" : "inactive");
    }

    // ========================================================================
    // PRIVATE — AUTO-SCROLL AND RETURN
    // ========================================================================

    /**
     * Scrolls the view while a tool's drag is near the canvas edge. A
     * still pointer sends no moves, so a frame loop does the scroll. Each
     * frame moves the tool to the same screen position again, so the
     * dragged object stays under the pointer (section 6.2).
     */
    private startAutoScroll(): void
    {
        if (this.autoScroll || !this.dragAt)
        {
            return;
        }

        const step = this.edgeVelocity(this.dragAt.x, this.dragAt.y);

        if (step.x === 0 && step.y === 0)
        {
            return;
        }

        this.autoScroll = { frame: requestAnimationFrame((t) => this.autoScrollFrame(t)), time: null };
    }

    private autoScrollFrame(time: number): void
    {
        const scroll = this.autoScroll!;
        const at = this.dragAt!;
        const v = this.edgeVelocity(at.x, at.y);

        if (v.x === 0 && v.y === 0)
        {
            this.autoScroll = null;
            return;
        }

        const seconds = Math.min(scroll.time === null ? 1000 / 60 : time - scroll.time,
            AUTO_SCROLL_MAX_FRAME_MS) / 1000;

        this.panCanvas(v.x * seconds, v.y * seconds);
        this.toolManager.dispatchMouseMove(at.event, this.renderer.screenToCanvas(at.x, at.y));
        scroll.time = time;
        scroll.frame = requestAnimationFrame((t) => this.autoScrollFrame(t));
    }

    private stopAutoScroll(): void
    {
        if (this.autoScroll)
        {
            cancelAnimationFrame(this.autoScroll.frame);
            this.autoScroll = null;
        }

        this.dragAt = null;
    }

    /**
     * The view's scroll speed for a pointer at a screen position, in
     * pixels a second. It grows from nothing at the inside of the zone to
     * the full speed at the edge, and stays at the full speed past it. A
     * pointer near the right edge moves the content left, to show more
     * on the right.
     */
    private edgeVelocity(x: number, y: number): Point
    {
        const rect = this.renderer.getSvgElement().getBoundingClientRect();
        const speed = (inside: number): number => inside >= AUTO_SCROLL_ZONE
            ? 0
            : AUTO_SCROLL_MAX_SPEED * (1 - (Math.max(inside, 0) / AUTO_SCROLL_ZONE));

        return {
            x: speed(x - rect.left) - speed(rect.right - x),
            y: speed(y - rect.top) - speed(rect.bottom - y),
        };
    }

    /**
     * Slides each object that a cancel moved back from where the drag
     * left it. The document is already restored, so this changes only
     * the drawing. An object whose size changed snaps, because the rule
     * is for a move. With reduced motion, every object snaps.
     *
     * @param before - Each object's bounds before the cancel.
     */
    private startReturn(before: Map<string, Rect>): void
    {
        this.finishReturn();

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        {
            return;
        }

        const svg = this.renderer.getSvgElement();
        const items = [];

        for (const obj of this.doc.objects)
        {
            const was = before.get(obj.id);
            const now = obj.presentation.bounds;
            const el = svg.querySelector(`[data-id="${obj.id}"]`);

            if (!was || !el || (was.x === now.x && was.y === now.y)
                || was.width !== now.width || was.height !== now.height)
            {
                continue;
            }

            items.push({ id: obj.id, el, base: el.getAttribute("transform") ?? "",
                dx: was.x - now.x, dy: was.y - now.y });
        }

        if (items.length === 0)
        {
            return;
        }

        this.returning = { frame: 0, start: null, items };
        this.returnFrame(null);
    }

    /** Draws one frame of the return. It eases out, so it slows at the end. */
    private returnFrame(time: number | null): void
    {
        const ret = this.returning!;

        ret.start ??= time;

        const t = (time === null || ret.start === null) ? 0 : (time - ret.start) / RETURN_DURATION_MS;

        if (t >= 1)
        {
            this.finishReturn();
            return;
        }

        const left = (1 - t) ** 3;

        for (const item of ret.items)
        {
            item.el.setAttribute("transform", `translate(${item.dx * left}, ${item.dy * left}) ${item.base}`);
        }

        ret.frame = requestAnimationFrame((next) => this.returnFrame(next));
    }

    /** Ends a return at once. Each object is drawn from the document again. */
    private finishReturn(): void
    {
        const ret = this.returning;

        if (!ret)
        {
            return;
        }

        this.returning = null;
        cancelAnimationFrame(ret.frame);

        for (const item of ret.items)
        {
            const obj = this.getObjectById(item.id);

            if (obj)
            {
                this.rerenderObject(obj);
            }
        }
    }

    /**
     * Two fingers are down. The pan and the zoom apply at the same time,
     * and neither reaches a tool (section 6.2).
     */
    private onPinchStart(g: TwoFingerReport): void
    {
        // On an inactive canvas, two fingers zoom the page. The browser does that.
        if (!this.active)
        {
            return;
        }

        this.pointerBusy = true;
        this.hideHoverCard();
        this.pinch = { scale: g.scale, x: g.centerX, y: g.centerY };
    }

    /** Pans by the center's move, then zooms about the new center. */
    private onPinchMove(g: TwoFingerReport): void
    {
        const last = this.pinch;

        if (!last)
        {
            return;
        }

        const rect = this.renderer.getSvgElement().getBoundingClientRect();

        this.renderer.pan(g.centerX - last.x, g.centerY - last.y);
        this.renderer.zoomAt(g.scale / last.scale, g.centerX - rect.left, g.centerY - rect.top);
        this.pinch = { scale: g.scale, x: g.centerX, y: g.centerY };
        this.emitViewportChange();
    }

    /** The two-finger gesture ended or was cancelled. The view stays where it is. */
    private onPinchEnd(): void
    {
        this.pinch = null;
        this.pointerBusy = false;
    }

    /**
     * A mouse or a pen moves with no press: the tool's hover feedback,
     * such as the pen tool's next segment, and the hover card. A finger
     * has no hover. A press reaches the tool through the recognizer.
     */
    private onHoverMove(e: PointerEvent): void
    {
        if (e.pointerType === "touch" || this.pointerBusy)
        {
            return;
        }

        const pos = this.renderer.screenToCanvas(e.clientX, e.clientY);

        this.toolManager.dispatchMouseMove(e, pos);
        this.updateHoverCard(pos);
    }

    /**
     * The wheel pans the view, and `Shift` + wheel pans it sideways. A
     * trackpad's two-finger scroll pans both ways. `Ctrl` + wheel, or
     * `Cmd` + wheel, zooms around the pointer, and so does a trackpad
     * pinch in Chrome, Edge and Firefox (TOUCH_EXPERIENCE.md sections 5
     * and 6.2).
     */
    private onWheel(e: WheelEvent): void
    {
        // On an inactive canvas, the wheel scrolls the page.
        if (!this.active)
        {
            return;
        }

        e.preventDefault();

        const unit = this.wheelUnitPx(e.deltaMode);
        let dx = e.deltaX * unit;
        let dy = e.deltaY * unit;

        if (e.ctrlKey || e.metaKey)
        {
            // Safari's own pinch is zooming already.
            if (this.safariPinchScale === null)
            {
                this.zoomByWheel(dy, e.clientX, e.clientY);
            }

            return;
        }

        // Most browsers swap the axes for `Shift` + wheel. Some do not.
        if (e.shiftKey && dx === 0)
        {
            dx = dy;
            dy = 0;
        }

        if (dx === 0 && dy === 0)
        {
            return;
        }

        this.renderer.pan(-dx, -dy);
        this.emitViewportChange();
    }

    /** The pixels of one unit of a wheel delta. */
    private wheelUnitPx(deltaMode: number): number
    {
        if (deltaMode === WheelEvent.DOM_DELTA_LINE)
        {
            return WHEEL_LINE_PX;
        }

        if (deltaMode === WheelEvent.DOM_DELTA_PAGE)
        {
            return this.renderer.getSvgElement().getBoundingClientRect().height;
        }

        return 1;
    }

    /**
     * Zooms around a screen point by a wheel delta. A notch zooms one
     * step. A trackpad pinch sends small deltas, which zoom by a part of
     * a step, so the zoom follows the fingers.
     */
    private zoomByWheel(deltaY: number, clientX: number, clientY: number): void
    {
        const notches = Math.max(-1, Math.min(1, deltaY / WHEEL_NOTCH_PX));

        this.zoomAtClient(Math.pow(1 + ZOOM_STEP, -notches), clientX, clientY);
    }

    /** Zooms by a factor around a point given in client coordinates. */
    private zoomAtClient(factor: number, clientX: number, clientY: number): void
    {
        const rect = this.renderer.getSvgElement().getBoundingClientRect();

        this.renderer.zoomAt(factor, clientX - rect.left, clientY - rect.top);
        this.emitViewportChange();
    }

    /**
     * A trackpad pinch starts in Safari on macOS. Safari on iOS sends
     * the same events for two fingers, which the pointer events already
     * pinch, so a pinch during a press is left to them.
     */
    private onSafariPinchStart(e: SafariGestureEvent): void
    {
        if (!this.active || this.pointerBusy)
        {
            return;
        }

        e.preventDefault();
        this.safariPinchScale = e.scale;
    }

    /** Zooms by the change in the pinch's scale, around the pointer. */
    private onSafariPinchChange(e: SafariGestureEvent): void
    {
        const last = this.safariPinchScale;

        if (last === null)
        {
            return;
        }

        e.preventDefault();
        this.safariPinchScale = e.scale;
        this.zoomAtClient(e.scale / last, e.clientX, e.clientY);
    }

    /**
     * Draws the zoom in, zoom out and fit-to-view buttons in a corner of
     * the canvas. They are the tap alternative to a pinch and to
     * `Ctrl` + wheel (TOUCH_EXPERIENCE.md section 8). They sit beside the
     * svg, not in it, so an export leaves them out and a press on them
     * reaches no tool.
     */
    private buildZoomControls(container: HTMLElement): HTMLElement
    {
        const group = document.createElement("div");

        group.className = "de-zoom-controls";
        group.setAttribute("role", "group");
        group.setAttribute("aria-label", "Zoom");

        const buttons: [string, string, () => void][] = [
            ["+", "Zoom in", () => this.zoomIn()],
            ["\u2212", "Zoom out", () => this.zoomOut()],
            ["\u2922", "Fit to view", () => this.zoomToFit()],
        ];

        for (const [text, label, action] of buttons)
        {
            const button = document.createElement("button");

            button.type = "button";
            button.className = "de-zoom-button";
            button.textContent = text;
            button.setAttribute("aria-label", label);
            button.title = label;
            button.addEventListener("click", action);
            group.appendChild(button);
        }

        container.appendChild(group);
        return group;
    }

    /**
     * Handles keyboard shortcuts: undo/redo, zoom, and delegates to tools.
     */
    private onKeyDown(e: KeyboardEvent): void
    {
        // `Space` held on the canvas makes the next primary drag pan
        // (section 5). A key in an embed inside the canvas is its own.
        if (e.key === " " && e.target === this.renderer.getSvgElement())
        {
            this.spaceHeld = true;
            e.preventDefault();
            return;
        }

        if (this.handleGlobalShortcut(e))
        {
            return;
        }

        // Escape also gives an embedded canvas back to the page. The tool
        // still gets it, to cancel what it was doing.
        if (e.key === "Escape" && this.opts.embedded)
        {
            this.setCanvasActive(false);
        }

        this.toolManager.dispatchKeyDown(e);
    }

    /**
     * Processes global keyboard shortcuts before tool dispatch.
     * Escape exits embed interactive mode if active.
     *
     * @param e - The keyboard event.
     * @returns true if a global shortcut was handled.
     */
    private handleGlobalShortcut(e: KeyboardEvent): boolean
    {
        if (e.key === "Escape" && this.activeEmbedObjectId)
        {
            this.exitEmbedInteractive();
            e.preventDefault();
            return true;
        }

        const ctrl = e.ctrlKey || e.metaKey;
        const edit = this.canEdit();

        if (edit && ctrl && e.key === "z" && !e.shiftKey)
        {
            this.undo();
            e.preventDefault();
            return true;
        }

        if (edit && ((ctrl && e.key === "y") || (ctrl && e.key === "z" && e.shiftKey)))
        {
            this.redo();
            e.preventDefault();
            return true;
        }

        if (ctrl && e.key === "0")
        {
            this.zoomToFit();
            e.preventDefault();
            return true;
        }

        if (e.key === "=" || e.key === "+")
        {
            this.zoomIn();
            e.preventDefault();
            return true;
        }

        if (e.key === "-")
        {
            this.zoomOut();
            e.preventDefault();
            return true;
        }

        return false;
    }

    /**
     * Handles a double tap or a double click, which the gesture
     * recognizer reports. Activates embed interactive mode if the
     * object has an embed definition, otherwise opens inline text
     * editing or delegates to the consumer callback.
     */
    private onDoubleClick(e: MouseEvent): void
    {
        const pos = this.renderer.screenToCanvas(e.clientX, e.clientY);
        const obj = this.hitTestObject(pos);

        if (!obj)
        {
            return;
        }

        if (this.handleEmbedDoubleClick(obj))
        {
            return;
        }

        if (this.opts.onObjectDoubleClick)
        {
            safeCallback(this.opts.onObjectDoubleClick, obj);
        }
        else if (this.opts.textEditable !== false && this.canEdit())
        {
            this.startInlineTextEdit(obj.id);
        }

        this.emitChannel("objectDoubleClick", () => JSON.parse(JSON.stringify(obj)));
    }

    /**
     * Checks whether a double-clicked object has an embed definition
     * and toggles its interactive mode if so.
     *
     * @param obj - The double-clicked diagram object.
     * @returns true if the object had an embed and was handled.
     */
    private handleEmbedDoubleClick(obj: DiagramObject): boolean
    {
        const embed = obj.presentation.embed;

        if (!embed)
        {
            return false;
        }

        if (embed.interactiveOnDoubleClick === false)
        {
            return false;
        }

        this.toggleEmbedInteractive(obj.id);
        return true;
    }

    // ========================================================================
    // PRIVATE — RENDERING
    // ========================================================================

    /**
     * Re-renders a single object on the canvas.
     *
     * @param obj - The object to re-render.
     */
    private rerenderObject(obj: DiagramObject): void
    {
        const shapeDef = this.shapeRegistry.get(obj.presentation.shape);

        if (!shapeDef)
        {
            logWarn("Unknown shape type:",
                obj.presentation.shape
            );
            return;
        }

        this.renderer.renderObject(obj, shapeDef);
    }

    /**
     * Re-renders a connector between objects. Can be called publicly
     * to refresh a connector after property changes.
     *
     * @param conn - The connector to re-render.
     */
    rerenderConnector(conn: DiagramConnector): void
    {
        this.renderer.renderConnector(conn, this.doc.objects);
    }

    /**
     * Re-renders all connectors attached to an object.
     * Called after an object is moved, resized, or deleted.
     *
     * @param objectId - The object whose connectors need updating.
     */
    rerenderAttachedConnectors(objectId: string): void
    {
        for (const conn of this.doc.connectors)
        {
            const isSource = conn.presentation.sourceId === objectId;
            const isTarget = conn.presentation.targetId === objectId;

            if (isSource || isTarget)
            {
                this.rerenderConnector(conn);
            }
        }
    }

    /**
     * Re-renders all objects and connectors. Used after theme changes.
     */
    private reRenderAll(): void
    {
        for (const obj of this.doc.objects)
        {
            this.rerenderObject(obj);
        }

        for (const conn of this.doc.connectors)
        {
            this.rerenderConnector(conn);
        }

        this.refreshSelectionVisuals();
    }

    /**
     * Updates selection overlay and fires the selection change event.
     * Also renders highlights for selected connectors.
     */
    private refreshSelectionVisuals(): void
    {
        const selected = this.getSelectedObjects();

        this.renderer.renderSelectionHandles(selected, this.canEdit());
        this.renderSelectedConnectorHighlights();

        safeCallback(this.opts.onSelectionChange, selected, []);
        this.events.emit("selection:change", selected);
        if (!this.loadingSlot)
        {
            this.emitChannel("selection", () => ({ objectIds: [...this.selectedIds],
                connectorIds: [...this.selectedConnectorIds] }));
        }
    }

    /**
     * Renders highlight paths for all selected connectors in the
     * overlay layer.
     */
    private renderSelectedConnectorHighlights(): void
    {
        for (const connId of this.selectedConnectorIds)
        {
            const conn = this.getConnector(connId);

            if (conn)
            {
                this.renderer.renderConnectorHighlight(
                    conn, this.doc.objects
                );
            }
        }
    }

    // ========================================================================
    // SPATIAL CONTAINMENT
    // ========================================================================

    /**
     * Returns all objects whose groupId matches the given container ID.
     *
     * @param containerId - The container object's ID.
     * @returns Array of contained DiagramObject instances.
     */
    getContainedObjects(containerId: string): DiagramObject[]
    {
        return this.doc.objects.filter(
            (o) => o.presentation.groupId === containerId
        );
    }

    /**
     * Updates containment for a set of moved objects. For each object,
     * checks whether it landed inside a container's content area and
     * sets or clears the groupId accordingly.
     *
     * @param objectIds - IDs of objects that were moved.
     */
    updateContainment(objectIds: string[]): void
    {
        for (const id of objectIds)
        {
            const obj = this.getObjectById(id);

            if (!obj)
            {
                continue;
            }

            this.assignContainment(obj);
        }
    }

    /**
     * Assigns or clears containment for a single object based on
     * whether its centre falls inside a container's content area.
     *
     * @param obj - The object to evaluate for containment.
     */
    private assignContainment(obj: DiagramObject): void
    {
        const centre = this.objectCentre(obj);
        const container = this.findContainerAtPosition(
            centre, obj.id
        );

        if (container)
        {
            obj.presentation.groupId = container.id;
        }
        else if (obj.presentation.groupId)
        {
            obj.presentation.groupId = undefined;
        }
    }

    /**
     * Returns the centre point of an object's bounds.
     *
     * @param obj - The diagram object.
     * @returns The centre point.
     */
    private objectCentre(obj: DiagramObject): Point
    {
        const b = obj.presentation.bounds;

        return {
            x: b.x + (b.width / 2),
            y: b.y + (b.height / 2)
        };
    }

    /**
     * Finds the topmost container shape whose content area contains
     * the given position. Excludes the object being tested (so a
     * container cannot contain itself).
     *
     * @param pos - Canvas-space position to test.
     * @param excludeId - Object ID to exclude from the search.
     * @returns The container DiagramObject, or null if none found.
     */
    private findContainerAtPosition(
        pos: Point,
        excludeId: string): DiagramObject | null
    {
        const visible = this.getVisibleObjectsSorted();

        for (let i = visible.length - 1; i >= 0; i--)
        {
            const candidate = visible[i];

            if (candidate.id === excludeId)
            {
                continue;
            }

            if (this.isContainerHit(candidate, pos))
            {
                return candidate;
            }
        }

        return null;
    }

    /**
     * Tests whether a position falls inside a container object's
     * content area. Returns false for non-container shapes.
     *
     * @param obj - Candidate container object.
     * @param pos - Canvas-space position to test.
     * @returns true if the position is inside the content area.
     */
    private isContainerHit(obj: DiagramObject, pos: Point): boolean
    {
        const shapeDef = this.shapeRegistry.get(obj.presentation.shape);

        if (!shapeDef || !shapeDef.isContainer)
        {
            return false;
        }

        const contentRect = this.resolveContentArea(
            obj.presentation.bounds, shapeDef
        );

        return rectHitTest(pos, contentRect);
    }

    /**
     * Resolves the absolute content area rectangle from a container's
     * bounds and its shape definition's normalised content area.
     * Falls back to the full bounds when no contentArea is defined.
     *
     * @param bounds - The container's bounding rectangle.
     * @param shapeDef - The container's shape definition.
     * @returns The absolute content area rectangle.
     */
    private resolveContentArea(
        bounds: Rect,
        shapeDef: ShapeDefinition): Rect
    {
        const area = shapeDef.contentArea
            ?? { x: 0, y: 0, w: 1, h: 1 };

        return {
            x: bounds.x + (area.x * bounds.width),
            y: bounds.y + (area.y * bounds.height),
            width: area.w * bounds.width,
            height: area.h * bounds.height
        };
    }

    /**
     * Moves all objects contained by a container by a given delta.
     * Skips the operation when the delta is zero or the object is
     * not a container shape.
     *
     * @param containerId - The container object's ID.
     * @param dx - Horizontal displacement.
     * @param dy - Vertical displacement.
     */
    private moveContainedChildren(
        containerId: string,
        dx: number,
        dy: number): void
    {
        if (dx === 0 && dy === 0)
        {
            return;
        }

        if (!this.isContainerObject(containerId))
        {
            return;
        }

        const children = this.getContainedObjects(containerId);

        for (const child of children)
        {
            this.moveChildByDelta(child, dx, dy);
        }
    }

    /**
     * Checks whether an object is a spatial container based on its
     * shape definition.
     *
     * @param objectId - The object ID to check.
     * @returns true if the object's shape has isContainer set.
     */
    private isContainerObject(objectId: string): boolean
    {
        const obj = this.getObjectById(objectId);

        if (!obj)
        {
            return false;
        }

        const shapeDef = this.shapeRegistry.get(obj.presentation.shape);

        return shapeDef?.isContainer === true;
    }

    /**
     * Moves a child object by a delta and re-renders it.
     *
     * @param child - The child object to move.
     * @param dx - Horizontal displacement.
     * @param dy - Vertical displacement.
     */
    private moveChildByDelta(
        child: DiagramObject,
        dx: number,
        dy: number): void
    {
        child.presentation.bounds.x += dx;
        child.presentation.bounds.y += dy;
        this.rerenderObject(child);
        this.rerenderAttachedConnectors(child.id);
    }

    // ========================================================================
    // PRIVATE — DOCUMENT HELPERS
    // ========================================================================

    /**
     * Returns all visible objects, sorted by z-index.
     * Used internally for hit testing.
     *
     * @returns Array of visible objects in z-order.
     */
    private getVisibleObjectsSorted(): DiagramObject[]
    {
        return this.doc.objects
            .filter((o) => o.presentation.visible)
            .sort((a, b) => a.presentation.zIndex - b.presentation.zIndex);
    }

    /**
     * Removes an object from the document and its SVG element.
     *
     * @param id - Object ID to remove.
     */
    private removeObjectInternal(id: string): void
    {
        const idx = this.doc.objects.findIndex((o) => o.id === id);

        if (idx < 0)
        {
            return;
        }

        this.doc.objects.splice(idx, 1);
        this.renderer.removeObjectEl(id);
        this.markDirty();
        this.events.emit("object:remove", id);
    }

    /**
     * Removes all connectors attached to an object.
     *
     * @param objectId - The object whose connectors should be removed.
     */
    private removeAttachedConnectors(objectId: string): void
    {
        const toRemove = this.doc.connectors.filter(
            (c) =>
                c.presentation.sourceId === objectId
                || c.presentation.targetId === objectId
        );

        for (const conn of toRemove)
        {
            const idx = this.doc.connectors.indexOf(conn);

            if (idx >= 0)
            {
                this.doc.connectors.splice(idx, 1);
                this.renderer.removeConnectorEl(conn.id);
            }
        }
    }

    /**
     * Deletes all connectors that are in the selected connectors set.
     */
    private deleteSelectedConnectors(): void
    {
        for (const connId of this.selectedConnectorIds)
        {
            this.removeConnector(connId);
        }
    }

    /**
     * Updates an object's text content after inline editing.
     *
     * @param obj - The object to update.
     * @param text - The new text content.
     */
    private updateObjectText(obj: DiagramObject, text: string): void
    {
        obj.presentation.textContent = {
            runs: [{ text }],
            overflow: "visible",
            verticalAlign: "middle",
            horizontalAlign: "center",
            padding: 8,
        };

        this.rerenderObject(obj);
        this.markDirty();
    }

    /**
     * Restores object bounds from a saved map. Used by undo/redo.
     *
     * @param boundsMap - Map of object IDs to bounds to restore.
     */
    private restoreBounds(boundsMap: Map<string, Rect>): void
    {
        for (const [id, b] of boundsMap)
        {
            this.moveObjectTo(id, { x: b.x, y: b.y });

            const obj = this.getObjectById(id);

            if (obj)
            {
                obj.presentation.bounds.width = b.width;
                obj.presentation.bounds.height = b.height;
                this.rerenderObject(obj);
            }
        }
    }

    // ========================================================================
    // PRIVATE — PAGE FRAME HELPERS
    // ========================================================================

    /**
     * Finds a page frame by its ID.
     *
     * @param id - Page frame ID.
     * @returns The matching PageFrame, or null if not found.
     */
    private findPageFrame(id: string): PageFrame | null
    {
        return this.doc.pageFrames.find((f) => f.id === id) ?? null;
    }

    /**
     * Builds a PageFrame from a size preset and position.
     *
     * @param size - The predefined size to use.
     * @param pos - Canvas position for the frame.
     * @returns A fully constructed PageFrame.
     */
    private buildPageFrame(size: PageFrameSize, pos: Point): PageFrame
    {
        const number = this.doc.pageFrames.length + 1;

        return {
            id: generateId(),
            number,
            x: pos.x,
            y: pos.y,
            width: size.width,
            height: size.height,
            sizeName: size.name,
            locked: false,
            borderColor: PF_DEFAULT_BORDER_COLOR,
            borderWidth: PF_DEFAULT_BORDER_WIDTH,
            margins: { ...PAGE_FRAME_MARGIN_PRESETS.normal },
            backgroundColor: PF_DEFAULT_BG_COLOR,
            numberPosition: "above",
        };
    }

    /**
     * Computes a viewport-centred position for a frame of the
     * given size.
     *
     * @param size - The frame size to centre.
     * @returns A Point at the top-left of the centred frame.
     */
    private computeViewportCenter(size: PageFrameSize): Point
    {
        const vp = this.renderer.getViewport();
        const svg = this.renderer.getSvgElement();
        const rect = svg.getBoundingClientRect();

        const canvasCx = ((rect.width / 2) - vp.x) / vp.zoom;
        const canvasCy = ((rect.height / 2) - vp.y) / vp.zoom;

        return {
            x: canvasCx - size.width / 2,
            y: canvasCy - size.height / 2,
        };
    }

    /**
     * Re-numbers all page frames sequentially starting from 1.
     * Called after a frame is removed.
     */
    private renumberPageFrames(): void
    {
        for (let i = 0; i < this.doc.pageFrames.length; i++)
        {
            this.doc.pageFrames[i].number = i + 1;
        }

        this.renderer.renderAllPageFrames(this.doc.pageFrames);
    }

    /**
     * Renders all page frames in the document.
     */
    private renderAllPageFrames(): void
    {
        if (this.doc.pageFrames.length > 0)
        {
            this.renderer.renderAllPageFrames(this.doc.pageFrames);
        }
    }

    /**
     * Wraps a page frame as a fake DiagramObject for zoomToFit.
     *
     * @param frame - The page frame.
     * @returns A minimal DiagramObject with matching bounds.
     */
    private frameToFakeObject(frame: PageFrame): DiagramObject
    {
        return {
            id: frame.id,
            semantic: { type: "page-frame", data: {} },
            presentation: {
                shape: "rectangle",
                bounds: {
                    x: frame.x,
                    y: frame.y,
                    width: frame.width,
                    height: frame.height,
                },
                rotation: 0,
                flipX: false,
                flipY: false,
                style: {},
                layer: DEFAULT_LAYER_ID,
                zIndex: 0,
                locked: false,
                visible: true,
            },
        };
    }

    /** Marks the document as having unsaved changes. */
    private markDirty(): void
    {
        this.dirty = true;
        this.changeCount++;
        this.events.emit("dirty:change", true);
        this.scheduleChange();
    }

    /** Emits a viewport change event with the current state. */
    private emitViewportChange(): void
    {
        const vp = this.renderer.getViewport();
        safeCallback(this.opts.onViewportChange, vp);
        this.events.emit("viewport:change", vp);
    }

    /**
     * Zooms by a factor, centred on the canvas midpoint.
     *
     * @param factor - Zoom multiplier.
     */
    private zoomCentred(factor: number): void
    {
        const svg = this.renderer.getSvgElement();
        const rect = svg.getBoundingClientRect();
        this.renderer.zoomAt(factor, rect.width / 2, rect.height / 2);
        this.emitViewportChange();
    }

    /**
     * Creates an empty document with default layer and grid.
     *
     * @returns A new empty DiagramDocument.
     */
    private createEmptyDoc(): DiagramDocument
    {
        const now = new Date().toISOString();

        return {
            version: VERSION,
            metadata: {
                title: "Untitled Diagram",
                created: now,
                modified: now,
            },
            layers: [{
                id: DEFAULT_LAYER_ID,
                name: DEFAULT_LAYER_NAME,
                visible: true,
                locked: false,
                printable: true,
                opacity: 1,
                order: 0,
            }],
            objects: [],
            connectors: [],
            comments: [],
            pageFrames: [],
            guides: [],
            grid: {
                size: this.opts.grid?.size ?? DEFAULT_GRID_SIZE,
                style: this.opts.grid?.style ?? "dots",
                visible: this.opts.grid?.visible ?? true,
            },
        };
    }

    /**
     * Deep-clones a document via JSON serialisation.
     *
     * @param doc - Document to clone.
     * @returns An independent copy.
     */
    private cloneDoc(doc: DiagramDocument): DiagramDocument
    {
        return JSON.parse(JSON.stringify(doc));
    }

    /**
     * Constructs a full DiagramConnector from a partial input,
     * filling in defaults for all missing fields.
     *
     * @param partial - Partial connector definition.
     * @returns A complete DiagramConnector.
     */
    private buildConnector(partial: Partial<DiagramConnector>): DiagramConnector
    {
        const id = partial.id ?? generateId();

        return {
            id,
            semantic: {
                type: partial.semantic?.type ?? "connector",
                data: partial.semantic?.data ?? {},
                references: partial.semantic?.references,
                tags: partial.semantic?.tags,
                relationships: partial.semantic?.relationships,
            },
            presentation: this.buildConnectorPresentation(partial.presentation),
        };
    }

    /**
     * Builds the presentation block for a connector with defaults.
     *
     * @param pres - Partial presentation data, or undefined.
     * @returns A complete connector presentation object.
     */
    private buildConnectorPresentation(
        pres: DiagramConnector["presentation"] | undefined
    ): DiagramConnector["presentation"]
    {
        return {
            sourceId: pres?.sourceId ?? "",
            targetId: pres?.targetId ?? "",
            sourcePort: pres?.sourcePort,
            targetPort: pres?.targetPort,
            sourcePoint: pres?.sourcePoint,
            targetPoint: pres?.targetPoint,
            waypoints: pres?.waypoints ?? [],
            routing: pres?.routing ?? "straight",
            style: pres?.style ?? { color: "var(--theme-text-color)", width: 1.5, endArrow: "classic" },
            labels: pres?.labels ?? [],
        };
    }

    /**
     * Constructs a full DiagramObject from a partial input,
     * filling in defaults for all missing fields.
     *
     * @param partial - Partial object definition.
     * @returns A complete DiagramObject.
     */
    private buildObject(partial: DiagramObjectInput): DiagramObject
    {
        const id = partial.id ?? generateId();
        const pres = partial.presentation ?? {};

        return {
            id,
            semantic: {
                type: partial.semantic?.type ?? "generic",
                data: partial.semantic?.data ?? {},
                references: partial.semantic?.references,
                tags: partial.semantic?.tags,
                relationships: partial.semantic?.relationships,
            },
            presentation: {
                shape: pres.shape ?? "rectangle",
                bounds: pres.bounds ?? { x: 100, y: 100, width: 160, height: 100 },
                rotation: pres.rotation ?? 0,
                flipX: pres.flipX ?? false,
                flipY: pres.flipY ?? false,
                style: pres.style ?? {
                    fill: { type: "solid", color: "var(--theme-surface-raised-bg)" },
                    stroke: { color: "var(--theme-border-color)", width: 1.5 },
                },
                textContent: pres.textContent,
                layer: pres.layer ?? DEFAULT_LAYER_ID,
                zIndex: pres.zIndex ?? this.doc.objects.length,
                locked: pres.locked ?? false,
                visible: pres.visible ?? true,
                groupId: pres.groupId,
                parameters: pres.parameters,
                renderStyle: pres.renderStyle ?? this.defaultRenderStyle,
                image: pres.image,
                paintable: pres.paintable,
                embed: pres.embed,
                dataBindings: pres.dataBindings,
                anchor: pres.anchor,
            },
        };
    }
}

// ============================================================================
// UTILITY — GEOMETRY
// ============================================================================

/**
 * Tests whether two axis-aligned rectangles overlap.
 *
 * @param a - First rectangle.
 * @param b - Second rectangle.
 * @returns true if the rectangles intersect.
 */
function rectsIntersect(a: Rect, b: Rect): boolean
{
    return (
        a.x < b.x + b.width
        && a.x + a.width > b.x
        && a.y < b.y + b.height
        && a.y + a.height > b.y
    );
}

// ============================================================================
// INTERACTION MODE
// ============================================================================

/** The tools that change nothing in the diagram, so they run in every mode. */
const VIEW_TOOLS: ReadonlySet<string> = new Set(["select", "pan", "measure"]);

/**
 * Throws for a mode that is not one of the three. A misspelled mode
 * would otherwise make the canvas read-only with no word why.
 *
 * @param mode - The mode the caller passed.
 * @returns The same mode.
 */
function checkInteractionMode(mode: DiagramInteractionMode): DiagramInteractionMode
{
    if (mode !== "view" && mode !== "comment" && mode !== "edit")
    {
        throw new Error(`${LOG_PREFIX} interactionMode must be "view", "comment" or "edit", not "${String(mode)}".`);
    }

    return mode;
}

// ============================================================================
// POINTER — CONSTANTS
// ============================================================================

/** How near the canvas edge a drag scrolls the view, in CSS pixels (TOUCH_EXPERIENCE.md section 7). */
const AUTO_SCROLL_ZONE = 48;

/** How fast the view scrolls with the pointer at the edge or past it, in CSS pixels a second. */
const AUTO_SCROLL_MAX_SPEED = 960;

/** The longest frame that auto-scroll counts, so a slow frame does not jump the view. */
const AUTO_SCROLL_MAX_FRAME_MS = 50;

/** How long a cancelled move takes to go back to its start (section 10). */
const RETURN_DURATION_MS = 150;

/** The pixels of one line, for a wheel that reports its delta in lines. */
const WHEEL_LINE_PX = 16;

/** The delta of one mouse wheel notch. A notch zooms one `ZOOM_STEP`, and a larger delta no more. */
const WHEEL_NOTCH_PX = 100;

// ============================================================================
// LAYOUT — CONSTANTS
// ============================================================================

/** Default number of columns for the grid layout. */
const GRID_DEFAULT_COLUMNS = 4;

/** Default gap between cells in the grid layout (pixels). */
const GRID_DEFAULT_GAP = 40;

/** Default angular step for circular (force) layout (radians). */
const FORCE_DEFAULT_RADIUS = 300;

/** Default scale factor for PNG export. */
const PNG_DEFAULT_SCALE = 2;

/** Default background colour for PNG export. */
const PNG_DEFAULT_BG = "#ffffff";

// ============================================================================
// LAYOUT — BUILT-IN: FORCE (CIRCULAR)
// ============================================================================

/**
 * Places objects in a circular arrangement around a centre point.
 *
 * @param objects - Objects to lay out.
 * @param opts - Options: `radius` (number) overrides default.
 * @returns A map of object ID to circular position.
 */
function layoutForce(
    objects: DiagramObject[],
    opts: Record<string, unknown>
): Map<string, Point>
{
    const radius = typeof opts.radius === "number"
        ? opts.radius
        : FORCE_DEFAULT_RADIUS;

    const cx = radius + 100;
    const cy = radius + 100;
    const positions = new Map<string, Point>();
    const step = (2 * Math.PI) / Math.max(objects.length, 1);

    for (let i = 0; i < objects.length; i++)
    {
        const angle = step * i;
        const x = cx + radius * Math.cos(angle);
        const y = cy + radius * Math.sin(angle);
        positions.set(objects[i].id, { x, y });
    }

    return positions;
}

// ============================================================================
// LAYOUT — BUILT-IN: GRID
// ============================================================================

/**
 * Arranges objects in a grid pattern with configurable columns and gap.
 *
 * @param objects - Objects to lay out.
 * @param opts - Options: `columns` (number), `gap` (number).
 * @returns A map of object ID to grid position.
 */
function layoutGrid(
    objects: DiagramObject[],
    opts: Record<string, unknown>
): Map<string, Point>
{
    const columns = typeof opts.columns === "number"
        ? opts.columns
        : GRID_DEFAULT_COLUMNS;

    const gap = typeof opts.gap === "number"
        ? opts.gap
        : GRID_DEFAULT_GAP;

    const positions = new Map<string, Point>();
    const cellW = computeMaxDimension(objects, "width") + gap;
    const cellH = computeMaxDimension(objects, "height") + gap;

    for (let i = 0; i < objects.length; i++)
    {
        const col = i % columns;
        const row = Math.floor(i / columns);
        positions.set(objects[i].id, { x: col * cellW + gap, y: row * cellH + gap });
    }

    return positions;
}

/**
 * Computes the maximum width or height across all objects.
 *
 * @param objects - Objects to measure.
 * @param dim - Dimension to measure ("width" or "height").
 * @returns The maximum value found, or 100 if no objects.
 */
function computeMaxDimension(
    objects: DiagramObject[],
    dim: "width" | "height"
): number
{
    if (objects.length === 0)
    {
        return 100;
    }

    let max = 0;

    for (const obj of objects)
    {
        const val = obj.presentation.bounds[dim];

        if (val > max)
        {
            max = val;
        }
    }

    return max || 100;
}

// ============================================================================
// EXPORT HELPERS — SVG / CANVAS PIPELINE
// ============================================================================

/**
 * Serialises an SVG element to an XML string.
 *
 * @param svg - The SVG element.
 * @returns Serialised SVG XML.
 */
function serializeSvg(svg: SVGElement): string
{
    const serializer = new XMLSerializer();
    return serializer.serializeToString(svg);
}

/**
 * Loads serialised SVG data into an Image element for canvas drawing.
 *
 * @param svgData - Serialised SVG XML.
 * @param svg - The original SVG element (for dimensions).
 * @param scale - Scale multiplier.
 * @returns A Promise resolving to the loaded Image.
 */
function loadSvgAsImage(
    svgData: string,
    svg: SVGElement,
    scale: number
): Promise<HTMLImageElement>
{
    return new Promise((resolve, reject) =>
    {
        const img = new Image();
        const blob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
        const url = URL.createObjectURL(blob);

        img.onload = () =>
        {
            URL.revokeObjectURL(url);
            resolve(img);
        };

        img.onerror = () =>
        {
            URL.revokeObjectURL(url);
            reject(new Error(`${LOG_PREFIX} Failed to load SVG as image`));
        };

        img.width = svg.clientWidth * scale;
        img.height = svg.clientHeight * scale;
        img.src = url;
    });
}

/**
 * Draws a loaded Image onto a Canvas and converts to a PNG Blob.
 *
 * @param img - The loaded Image element.
 * @param svg - The original SVG element (for dimensions).
 * @param scale - Scale multiplier.
 * @param bg - Background colour.
 * @returns A Promise resolving to the PNG Blob.
 */
function renderImageToBlob(
    img: HTMLImageElement,
    svg: SVGElement,
    scale: number,
    bg: string
): Promise<Blob>
{
    const canvas = createExportCanvas(svg, scale);
    const ctx = canvas.getContext("2d");

    if (!ctx)
    {
        return Promise.reject(new Error(`${LOG_PREFIX} Canvas 2D context unavailable`));
    }

    drawToCanvas(ctx, img, canvas.width, canvas.height, bg);
    return canvasToBlob(canvas);
}

/**
 * Creates a canvas element sized for SVG export.
 *
 * @param svg - The SVG element for dimensions.
 * @param scale - Scale multiplier.
 * @returns A canvas element.
 */
function createExportCanvas(svg: SVGElement, scale: number): HTMLCanvasElement
{
    const canvas = document.createElement("canvas");
    canvas.width = svg.clientWidth * scale;
    canvas.height = svg.clientHeight * scale;
    return canvas;
}

/**
 * Draws a background and image onto a canvas context.
 *
 * @param ctx - Canvas 2D rendering context.
 * @param img - The image to draw.
 * @param w - Canvas width.
 * @param h - Canvas height.
 * @param bg - Background colour.
 */
function drawToCanvas(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    w: number,
    h: number,
    bg: string
): void
{
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
}

/**
 * Converts a canvas to a PNG Blob via the toBlob API.
 *
 * @param canvas - The canvas to convert.
 * @returns A Promise resolving to the PNG Blob.
 */
function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob>
{
    return new Promise((resolve, reject) =>
    {
        canvas.toBlob((blob) =>
        {
            if (blob)
            {
                resolve(blob);
            }
            else
            {
                reject(new Error(`${LOG_PREFIX} Canvas toBlob returned null`));
            }
        }, "image/png");
    });
}

// ============================================================================
// PDF EXPORT HELPERS
// ============================================================================

/**
 * Builds a print-ready HTML document embedding the SVG content.
 *
 * @param title - Document title.
 * @param svgContent - Serialised SVG XML.
 * @returns Complete HTML string.
 */
function buildPdfHtml(title: string, svgContent: string): string
{
    return [
        "<!DOCTYPE html>",
        "<html><head>",
        `<title>${escapeHtmlText(title)}</title>`,
        "<style>",
        "@media print { body { margin: 0; } }",
        "body { display: flex; justify-content: center; align-items: center; min-height: 100vh; }",
        "svg { max-width: 100%; height: auto; }",
        "</style>",
        "</head><body>",
        svgContent,
        "</body></html>",
    ].join("\n");
}

/**
 * Escapes HTML special characters in text for safe embedding.
 *
 * @param text - Raw text.
 * @returns HTML-escaped text.
 */
function escapeHtmlText(text: string): string
{
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

// ============================================================================
// FIND / REPLACE HELPERS
// ============================================================================

/**
 * Checks a single object's text content for query matches.
 *
 * @param obj - Object to search.
 * @param query - Search string.
 * @param caseSensitive - Whether search is case-sensitive.
 * @param results - Accumulator array for results.
 */
function findInObject(
    obj: DiagramObject,
    query: string,
    caseSensitive: boolean,
    results: { objectId: string; text: string }[]
): void
{
    const tc = obj.presentation.textContent;

    if (!tc)
    {
        return;
    }

    const runs = collectAllRuns(tc);

    for (const run of runs)
    {
        if (!("text" in run))
        {
            continue;
        }

        const text = (run as TextRun).text;

        if (textMatches(text, query, caseSensitive))
        {
            results.push({ objectId: obj.id, text });
        }
    }
}

/**
 * Collects all content runs from a TextContent, including both flat
 * runs and runs within blocks.
 *
 * @param tc - The text content to traverse.
 * @returns Flat array of all ContentRun instances.
 */
function collectAllRuns(tc: TextContent): ContentRun[]
{
    const all: ContentRun[] = [];

    if (tc.runs)
    {
        all.push(...tc.runs);
    }

    if (tc.blocks)
    {
        for (const block of tc.blocks)
        {
            all.push(...block.runs);
        }
    }

    return all;
}

/**
 * Tests whether a text string contains a query, respecting case.
 *
 * @param text - Text to search.
 * @param query - Query string.
 * @param caseSensitive - Whether to respect case.
 * @returns true if the text contains the query.
 */
function textMatches(
    text: string,
    query: string,
    caseSensitive: boolean
): boolean
{
    if (caseSensitive)
    {
        return text.includes(query);
    }

    return text.toLowerCase().includes(query.toLowerCase());
}

/**
 * Replaces matching text in a single object's content runs.
 *
 * @param obj - Object to process.
 * @param query - String to find.
 * @param replacement - Replacement string.
 * @param caseSensitive - Whether search is case-sensitive.
 * @returns Number of replacements made in this object.
 */
function replaceInObject(
    obj: DiagramObject,
    query: string,
    replacement: string,
    caseSensitive: boolean
): number
{
    const tc = obj.presentation.textContent;

    if (!tc)
    {
        return 0;
    }

    const runs = collectAllRuns(tc);
    let count = 0;

    for (const run of runs)
    {
        if ("text" in run)
        {
            const result = replaceInRun(run as TextRun, query, replacement, caseSensitive);
            count += result;
        }
    }

    return count;
}

/**
 * Replaces matching text within a single text run.
 *
 * @param run - The text run to modify.
 * @param query - String to find.
 * @param replacement - Replacement string.
 * @param caseSensitive - Whether search is case-sensitive.
 * @returns Number of replacements made in this run.
 */
function replaceInRun(
    run: TextRun,
    query: string,
    replacement: string,
    caseSensitive: boolean
): number
{
    const flags = caseSensitive ? "g" : "gi";
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, flags);
    const matches = run.text.match(regex);
    const count = matches ? matches.length : 0;

    if (count > 0)
    {
        run.text = run.text.replace(regex, replacement);
    }

    return count;
}

// ============================================================================
// SPATIAL QUERY HELPERS
// ============================================================================

/**
 * Tests whether two rectangles overlap (axis-aligned).
 *
 * @param a - First rectangle.
 * @param b - Second rectangle.
 * @returns true if they intersect.
 */
function boundsIntersect(a: Rect, b: Rect): boolean
{
    return (
        a.x < (b.x + b.width)
        && (a.x + a.width) > b.x
        && a.y < (b.y + b.height)
        && (a.y + a.height) > b.y
    );
}

/**
 * Tests whether a point lies within a rectangle.
 *
 * @param p - Point to test.
 * @param b - Bounding rectangle.
 * @returns true if the point is inside the bounds.
 */
function pointInBounds(p: Point, b: Rect): boolean
{
    return (
        p.x >= b.x
        && p.x <= (b.x + b.width)
        && p.y >= b.y
        && p.y <= (b.y + b.height)
    );
}

// ============================================================================
// GRAPH ANALYSIS HELPERS
// ============================================================================

/**
 * Builds an adjacency list from connectors.
 *
 * @param connectors - All connectors in the document.
 * @returns Adjacency map.
 */
function buildAdjacencyMap(
    connectors: DiagramConnector[]
): Map<string, Set<string>>
{
    const adj = new Map<string, Set<string>>();

    for (const conn of connectors)
    {
        const src = conn.presentation.sourceId;
        const tgt = conn.presentation.targetId;

        if (!adj.has(src)) { adj.set(src, new Set()); }
        if (!adj.has(tgt)) { adj.set(tgt, new Set()); }

        adj.get(src)!.add(tgt);
        adj.get(tgt)!.add(src);
    }

    return adj;
}

/**
 * Performs BFS on an adjacency map to find the shortest path.
 *
 * @param adj - Adjacency map.
 * @param fromId - Start node.
 * @param toId - End node.
 * @returns Path as array of node IDs, or empty if unreachable.
 */
function bfsPath(
    adj: Map<string, Set<string>>,
    fromId: string,
    toId: string
): string[]
{
    const visited = new Set<string>([fromId]);
    const parent = new Map<string, string>();
    const queue: string[] = [fromId];

    while (queue.length > 0)
    {
        const current = queue.shift()!;

        if (current === toId)
        {
            return reconstructPath(parent, fromId, toId);
        }

        bfsEnqueueNeighbours(adj, current, visited, parent, queue);
    }

    return [];
}

/**
 * Enqueues unvisited neighbours of a node during BFS traversal.
 *
 * @param adj - Adjacency map.
 * @param current - Current node being processed.
 * @param visited - Set of already-visited nodes.
 * @param parent - Parent map for path reconstruction.
 * @param queue - BFS queue.
 */
function bfsEnqueueNeighbours(
    adj: Map<string, Set<string>>,
    current: string,
    visited: Set<string>,
    parent: Map<string, string>,
    queue: string[]
): void
{
    const neighbours = adj.get(current);

    if (!neighbours)
    {
        return;
    }

    for (const n of neighbours)
    {
        if (!visited.has(n))
        {
            visited.add(n);
            parent.set(n, current);
            queue.push(n);
        }
    }
}

/**
 * Reconstructs the path from BFS parent pointers.
 *
 * @param parent - Map of child to parent node.
 * @param fromId - Start node.
 * @param toId - End node.
 * @returns Ordered path from start to end.
 */
function reconstructPath(
    parent: Map<string, string>,
    fromId: string,
    toId: string
): string[]
{
    const path: string[] = [toId];
    let current = toId;

    while (current !== fromId)
    {
        current = parent.get(current)!;
        path.push(current);
    }

    return path.reverse();
}

/**
 * Collects all nodes reachable from a start node via DFS.
 *
 * @param adj - Adjacency map.
 * @param startId - Starting node ID.
 * @param visited - Global visited set (updated in place).
 * @returns Array of IDs in this component.
 */
function dfsCollect(
    adj: Map<string, Set<string>>,
    startId: string,
    visited: Set<string>
): string[]
{
    const component: string[] = [];
    const stack: string[] = [startId];

    while (stack.length > 0)
    {
        const current = stack.pop()!;

        if (visited.has(current))
        {
            continue;
        }

        visited.add(current);
        component.push(current);
        dfsStackNeighbours(adj, current, visited, stack);
    }

    return component;
}

/**
 * Pushes unvisited neighbours of a node onto the DFS stack.
 *
 * @param adj - Adjacency map.
 * @param current - Current node being processed.
 * @param visited - Set of already-visited nodes.
 * @param stack - DFS stack.
 */
function dfsStackNeighbours(
    adj: Map<string, Set<string>>,
    current: string,
    visited: Set<string>,
    stack: string[]
): void
{
    const neighbours = adj.get(current);

    if (!neighbours)
    {
        return;
    }

    for (const n of neighbours)
    {
        if (!visited.has(n))
        {
            stack.push(n);
        }
    }
}

// ============================================================================
// COMMENT HELPERS
// ============================================================================

/**
 * Builds a single comment thread entry.
 *
 * @param userId - Author user ID.
 * @param userName - Author display name.
 * @param content - Comment text.
 * @param timestamp - ISO timestamp.
 * @returns A CommentEntry object.
 */
function buildCommentEntry(
    userId: string,
    userName: string,
    content: string,
    timestamp: string
): CommentEntry
{
    return {
        id: generateId(),
        userId,
        userName,
        content,
        timestamp,
        edited: false,
    };
}

// ============================================================================
// HOVER CARD — MODULE HELPERS (ADR-126)
// ============================================================================

/** Result of a hover hit-test — either an object or a connector. */
type HoverHit =
    | { kind: "object"; id: string; obj: DiagramObject }
    | { kind: "connector"; id: string; conn: DiagramConnector };

/**
 * Build the default hover card content for a DiagramObject.
 * Extracts from `presentation.textContent`, `presentation.shape`,
 * `semantic.type`, `semantic.tags`, and `semantic.data`.
 */
function buildObjectHoverContent(
    obj: DiagramObject
): DiagramHoverCardContent
{
    const label = firstTextRun(obj);

    return {
        title: label || obj.semantic.type || obj.presentation.shape,
        subtitle: obj.presentation.shape,
        badge: firstTagAsBadge(obj.semantic.tags),
        properties: propertiesFromData(obj.semantic.data),
        description: stringDescription(obj.semantic.data),
    };
}

/**
 * Build the default hover card content for a DiagramConnector.
 */
function buildConnectorHoverContent(
    conn: DiagramConnector
): DiagramHoverCardContent
{
    const firstLabel = conn.presentation.labels[0];
    const labelText = firstLabel ? firstTextRunFromContent(firstLabel.textContent) : "";

    const props: Array<{ key: string; value: string }> = [
        { key: "source", value: conn.presentation.sourceId },
        { key: "target", value: conn.presentation.targetId },
    ];

    for (const p of propertiesFromData(conn.semantic.data))
    {
        props.push(p);
    }

    return {
        title: labelText || conn.semantic.type || "Connector",
        subtitle: conn.presentation.routing,
        badge: firstTagAsBadge(conn.semantic.tags),
        properties: props,
        description: stringDescription(conn.semantic.data),
    };
}

/** Return the first non-empty text run joined across runs. */
function firstTextRun(obj: DiagramObject): string
{
    const tc = obj.presentation.textContent;

    if (!tc) { return ""; }

    return firstTextRunFromContent(tc);
}

/** Shared impl — joins non-empty TextRun text (IconRuns are skipped). */
function firstTextRunFromContent(tc: TextContent): string
{
    if (!tc.runs || tc.runs.length === 0) { return ""; }

    const parts: string[] = [];

    for (const run of tc.runs)
    {
        if ("text" in run && run.text && run.text.length > 0)
        {
            parts.push(run.text);
        }
    }

    return parts.join(" ").trim();
}

/** First tag becomes a primary badge. */
function firstTagAsBadge(
    tags: string[] | undefined
): DiagramHoverCardContent["badge"]
{
    if (!tags || tags.length === 0) { return undefined; }

    return { text: tags[0], variant: "info" };
}

/** Flatten semantic.data into key/value rows, dropping non-scalars except short objects. */
function propertiesFromData(
    data: Record<string, unknown>
): Array<{ key: string; value: string }>
{
    const props: Array<{ key: string; value: string }> = [];

    for (const [k, v] of Object.entries(data))
    {
        if (k === "description") { continue; }

        props.push({ key: k, value: stringifyValue(v) });
    }

    return props;
}

/** Turn an unknown value into a short display string. */
function stringifyValue(v: unknown): string
{
    if (v == null) { return ""; }
    if (typeof v === "string") { return v; }
    if (typeof v === "number" || typeof v === "boolean") { return String(v); }
    if (Array.isArray(v)) { return v.map(stringifyValue).join(", "); }

    // FALLBACK-8. `String(v)` here rendered a circular or otherwise
    // unstringifiable value as "[object Object]", which reads as data
    // rather than as a failure to read it. Same shape as spinemap's
    // stringifyForView, fixed under FALLBACK-4.
    try { return JSON.stringify(v); }
    catch (e)
    {
        const err = new Error(
            "DiagramEngine cannot stringify a value. A circular structure "
            + "is the usual cause.");
        (err as Error & { cause?: unknown }).cause = e;
        throw err;
    }
}

/** Pull a description string out of semantic.data if present. */
function stringDescription(data: Record<string, unknown>): string | undefined
{
    const d = data["description"];

    return typeof d === "string" ? d : undefined;
}

// ============================================================================
// FACTORY FUNCTION
// ============================================================================

/**
 * Creates a new DiagramEngine and mounts it into the given container.
 *
 * @param container - Container element or its ID string.
 * @param options - Engine configuration options.
 * @returns A DiagramEngineImpl instance with the full public API.
 * @throws Error if the container element is not found.
 */
export function createDiagramEngine(
    container: string | HTMLElement,
    options: DiagramEngineOptions = {}
): DiagramEngineHandle
{
    let el: HTMLElement;

    if (typeof container === "string")
    {
        const found = document.getElementById(container);

        if (!found)
        {
            throw new Error(
                `${LOG_PREFIX} Container "${container}" was not found. `
                + "Insert the element before creating the diagram."
            );
        }

        el = found;
    }
    else
    {
        el = container;
    }

    return new DiagramEngineImpl(el, options);
}

// ============================================================================
// WINDOW GLOBALS
// ============================================================================

window["DiagramEngine"] =
    DiagramEngineImpl;
window["createDiagramEngine"] =
    createDiagramEngine;
