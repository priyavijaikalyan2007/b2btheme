/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 * File GUID: c7d8e9f0-a1b2-4c3d-4e5f-6a7b8c9d0e1f
 *
 * ⚓ TESTS: MarkdownEditor
 * Vitest unit tests for the MarkdownEditor component.
 * Covers: factory, value, destroy. Mocks Vditor since it requires a
 * real browser DOM.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import { MarkdownEditor } from "./markdowneditor";
import type { MarkdownEditorOptions } from "./markdowneditor";

// ============================================================================
// MOCK: Vditor
// ============================================================================

class MockVditor
{
    private el: HTMLElement;
    private value: string;

    constructor(el: HTMLElement | string, options: Record<string, unknown>)
    {
        this.el = typeof el === "string"
            ? document.getElementById(el)! : el;
        this.value = (options?.value as string) || "";

        const editorDiv = document.createElement("div");
        editorDiv.className = "vditor";
        this.el.appendChild(editorDiv);

        if (options?.after && typeof options.after === "function")
        {
            setTimeout(() => (options.after as () => void)(), 0);
        }
    }

    getValue(): string { return this.value; }
    setValue(v: string): void { this.value = v; }
    destroy(): void { /* no-op */ }
    focus(): void { /* no-op */ }
    blur(): void { /* no-op */ }
    disabled(): void { /* no-op */ }
    enable(): void { /* no-op */ }
    getHTML(): string { return `<p>${this.value}</p>`; }
}

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLElement;

function makeOptions(
    overrides?: Partial<MarkdownEditorOptions>
): MarkdownEditorOptions
{
    return {
        value: "# Hello World",
        mode: "tabs",
        ...overrides,
    };
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "mde-test-container";
    document.body.appendChild(container);

    const w = window as unknown as Record<string, unknown>;
    w["Vditor"] = MockVditor;
});

afterEach(() =>
{
    container.remove();
    delete (window as unknown as Record<string, unknown>)["Vditor"];
});

// ============================================================================
// FACTORY
// ============================================================================

describe("MarkdownEditor factory", () =>
{
    // `new MarkdownEditor(...)` cannot return undefined, so this
    // held for every options object the class accepts. The block
    // below already covers the render, so the claim left is that
    // the editor was handed its STARTING VALUE -- the one option
    // that has to survive construction to be of any use.
    test("Constructor_ValidOptions_CreatesInstance", () =>
    {
        const editor = new MarkdownEditor(container, makeOptions({
            value: "# Starting content",
        }));

        expect(editor.getValue()).toBe("# Starting content");
        editor.destroy();
    });

    test("Constructor_RendersIntoContainer", () =>
    {
        const editor = new MarkdownEditor(container, makeOptions());
        expect(container.children.length).toBeGreaterThan(0);
        editor.destroy();
    });
});

// ============================================================================
// VALUE
// ============================================================================

describe("MarkdownEditor value", () =>
{
    test("GetValue_ReturnsString", () =>
    {
        const editor = new MarkdownEditor(
            container, makeOptions({ value: "# Test" })
        );

        // "" is a string too, and "" is what a broken editor returns.
        // The value the caller passed in is the thing being claimed.
        expect(editor.getValue()).toBe("# Test");

        editor.destroy();
    });

    // "Value roundtrip depends on Vditor mock" was offered as the
    // reason not to assert the roundtrip, and MockVditor above does
    // exactly the roundtrip -- `setValue` stores and `getValue`
    // returns. The dependency is the test's own, so there is
    // nothing to be cautious about.
    test("SetValue_UpdatesContent", () =>
    {
        const editor = new MarkdownEditor(container, makeOptions({
            value: "# Before",
        }));

        editor.setValue("## Updated");

        expect(editor.getValue()).toBe("## Updated");
        editor.destroy();
    });
});

// ============================================================================
// DESTROY
// ============================================================================

describe("MarkdownEditor destroy", () =>
{
    test("Destroy_TearsDownVditorAndTheThemeObserver", () =>
    {
        const editor = new MarkdownEditor(container, makeOptions());
        const observer = vi.spyOn(MutationObserver.prototype, "disconnect");
        const vditor = (editor as unknown as
            { vditor: { destroy: () => void } | null }).vditor;
        const inner = vi.spyOn(vditor!, "destroy");

        editor.destroy();

        // `destroy()` disconnects the theme observer and tears down
        // the Vditor instance before nulling it. Both are held by the
        // editor and neither was ever looked at, so a `destroy()`
        // that leaked the observer and the editor underneath it would
        // have passed.
        expect(inner).toHaveBeenCalled();
        expect(observer).toHaveBeenCalled();
        observer.mockRestore();
    });

    test("Destroy_CalledTwice_IsIdempotent", () =>
    {
        const editor = new MarkdownEditor(container, makeOptions());
        const probe = destroyProbe();

        editor.destroy();
        const first = probe.total();
        editor.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        probe.restore();
    });
});

// ===========================================================================
// ADR-149: Vditor must not fetch its engine from a public CDN
// ===========================================================================

describe("vditorCdn", () =>
{
    test("InitVditor_SetsCdnToThisOrigin_NotUnpkg", () =>
    {
        // Vditor lazily fetches lute (its markdown engine), the icon set,
        // the language pack and every optional renderer as script tags it
        // injects itself. Left at its default that is executable code from
        // unpkg.com, arriving on a page that may be showing an admin
        // session. The `cdn` option is the only thing that redirects it.
        let captured: Record<string, unknown> | null = null;

        (window as unknown as Record<string, unknown>).Vditor =
            function (this: unknown, _id: string, opts: Record<string, unknown>)
            {
                captured = opts;
                return {
                    getValue: () => "",
                    getHTML: () => "",
                    destroy: () => {},
                    disabled: () => {},
                };
            };

        const editor = new MarkdownEditor(container, makeOptions({ mode: "wysiwyg" }));

        expect(captured).not.toBeNull();

        const cdn = String((captured as unknown as Record<string, unknown>).cdn ?? "");

        expect(cdn).toContain("/lib/vditor-");
        expect(cdn).not.toContain("unpkg.com");
        expect(cdn).not.toContain("jsdelivr");

        editor.destroy();
        delete (window as unknown as Record<string, unknown>).Vditor;
    });

    /** Stubs Vditor.preview and returns the options of its last call. */
    function capturePreview(): () => Record<string, unknown> | undefined
    {
        const preview = vi.fn();

        (MockVditor as unknown as Record<string, unknown>).preview = preview;
        return () => preview.mock.calls.at(-1)?.[2] as Record<string, unknown> | undefined;
    }

    afterEach(() => { delete (MockVditor as unknown as Record<string, unknown>).preview; });

    test("DisplayMode_PreviewSetsCdnToThisOrigin_NotUnpkg", () =>
    {
        const lastOptions = capturePreview();
        const editor = new MarkdownEditor(container, makeOptions({ mode: "display" }));

        expect(String(lastOptions()?.cdn ?? "")).toContain("/lib/vditor-");
        editor.destroy();
    });

    test("PageVditorScript_SetsCdnToThatTree_SoEngineChunksAndHashesStayOnOneVersion", () =>
    {
        // A page pins its vditor script by URL and hash, and this component's script changes on deploy. Through an
        // upgrade's 60 days a page on vditor-integrity-3.11.2.js must keep getting 3.11.2's chunks, or each one
        // misses the hash table its entry carries.
        const lastOptions = capturePreview();
        const tag = document.createElement("script");
        tag.src = "https://static.example.test/lib/vditor-integrity-3.11.2.js";
        document.head.appendChild(tag);

        try
        {
            const editor = new MarkdownEditor(container, makeOptions({ mode: "display" }));
            expect(lastOptions()?.cdn).toBe("https://static.example.test/lib/vditor-3.11.2");
            editor.destroy();

            tag.src = "https://static.example.test/dist/lib/vditor-3.11.3/dist/index.min.js";
            const next = new MarkdownEditor(container, makeOptions({ mode: "display" }));
            expect(lastOptions()?.cdn).toBe("https://static.example.test/dist/lib/vditor-3.11.3");
            next.destroy();
        }
        finally
        {
            tag.remove();
        }
    });

    test("PreviewTab_PreviewSetsCdnToThisOrigin_NotUnpkg", () =>
    {
        const lastOptions = capturePreview();
        const editor = new MarkdownEditor(container, makeOptions({ mode: "tabs" }));
        const previewTab = Array.from(container.querySelectorAll<HTMLElement>('[role="tab"]'))
            .find((t) => t.textContent?.includes("Preview"));

        previewTab?.click();
        expect(previewTab).toBeDefined();
        expect(String(lastOptions()?.cdn ?? "")).toContain("/lib/vditor-");
        editor.destroy();
    });

    // #329: preview() defaults to zh_CN, fetches that language pack and makes the page's Vditor strings Chinese.
    test("DisplayMode_PreviewAsksForEnglish", () =>
    {
        const lastOptions = capturePreview();
        const editor = new MarkdownEditor(container, makeOptions({ mode: "display" }));

        expect(lastOptions()?.lang).toBe("en_US");
        editor.destroy();
    });

    test("PreviewTab_PreviewAsksForEnglish", () =>
    {
        const lastOptions = capturePreview();
        const editor = new MarkdownEditor(container, makeOptions({ mode: "tabs" }));
        const previewTab = Array.from(container.querySelectorAll<HTMLElement>('[role="tab"]'))
            .find((t) => t.textContent?.includes("Preview"));

        previewTab?.click();
        expect(previewTab).toBeDefined();
        expect(lastOptions()?.lang).toBe("en_US");
        editor.destroy();
    });
});

// ============================================================================
// SURFACE CONTRACT (readiness step 2 B5): additive on("save"), getState/setState
// and setData. onSave keeps firing first, exactly once.
// ============================================================================

describe("surface contract (B5)", () =>
{
    // Vditor raises Ctrl+Enter itself, so a test reaches the gesture through
    // the `ctrlEnter` option the editor handed to Vditor.
    let lastVditorOptions: Record<string, unknown> | null = null;

    class CapturingVditor extends MockVditor
    {
        constructor(el: HTMLElement | string, options: Record<string, unknown>)
        {
            super(el, options);
            lastVditorOptions = options;
        }
    }

    function pressCtrlEnter(value: string): void
    {
        (lastVditorOptions!.ctrlEnter as (v: string) => void)(value);
    }

    beforeEach(() =>
    {
        lastVditorOptions = null;
        (window as unknown as Record<string, unknown>)["Vditor"] = CapturingVditor;
    });

    test("on_Save_HearsTheMarkdown_AfterOnSave_AndUnsubscribeStopsIt", () =>
    {
        const order: string[] = [];
        const editor = new MarkdownEditor(container, makeOptions({
            onSave: (v) => order.push(`option:${v}`),
        }));
        const off = editor.on("save", (p) => order.push(`channel:${String(p)}`));

        pressCtrlEnter("# one");
        off();
        pressCtrlEnter("# two");

        expect(order).toEqual(["option:# one", "channel:# one", "option:# two"]);
        editor.destroy();
    });

    test("on_Save_EmitsWithNoOnSave", () =>
    {
        const heard = vi.fn();
        const editor = new MarkdownEditor(container, makeOptions());
        editor.on("save", heard);

        pressCtrlEnter("# saved");

        expect(heard).toHaveBeenCalledTimes(1);
        expect(heard).toHaveBeenCalledWith("# saved");
        expect(JSON.parse(JSON.stringify(heard.mock.calls[0][0]))).toEqual("# saved");
        editor.destroy();
    });

    test("on_Save_ThrowingHandler_DoesNotStopTheNextHandler", () =>
    {
        const err = vi.spyOn(console, "error").mockImplementation(() => undefined);
        const heard = vi.fn();
        const editor = new MarkdownEditor(container, makeOptions());
        editor.on("save", () => { throw new Error("boom"); });
        editor.on("save", heard);

        pressCtrlEnter("x");

        expect(heard).toHaveBeenCalledWith("x");
        err.mockRestore();
        editor.destroy();
    });

    test("on_UnknownChannel_Throws_NamingSave", () =>
    {
        const editor = new MarkdownEditor(container, makeOptions());

        expect(() => editor.on("bogus", () => undefined)).toThrow("save");
        editor.destroy();
    });

    test("setData_Throws_NamingTheSetters", () =>
    {
        const editor = new MarkdownEditor(container, makeOptions());

        expect(() => editor.setData("value", "x")).toThrow("no data slots");
        expect(() => editor.setData("value", "x")).toThrow("MarkdownEditor");
        expect(() => editor.setData("value", "x")).toThrow("setValue()");
        editor.destroy();
    });

    test("getState_SetState_RoundTripValue", () =>
    {
        const editor = new MarkdownEditor(container, makeOptions({ value: "# first" }));
        const captured = editor.getState();

        expect(captured).toEqual({ value: "# first" });

        editor.setValue("# second");
        expect(editor.getState()).toEqual({ value: "# second" });

        editor.setState(captured);
        expect(editor.getValue()).toBe("# first");
        expect(JSON.parse(JSON.stringify(captured))).toEqual(captured);
        editor.destroy();
    });

    test("destroy_ClearsSaveHandlers", () =>
    {
        const editor = new MarkdownEditor(container, makeOptions());
        const heard = vi.fn();
        editor.on("save", heard);

        editor.destroy();
        pressCtrlEnter("after");

        expect(heard).not.toHaveBeenCalled();
    });
});

// ============================================================================
// #181. A finger and the on-screen keyboard (TOUCH_EXPERIENCE.md sections 6.3 and 9)
// ============================================================================

describe("MarkdownEditor under a finger and the on-screen keyboard (#181)", () =>
{
    const visible = window.visualViewport as unknown as { height: number; offsetTop: number };
    const fullHeight = visible.height;
    let vditorOptions: Record<string, unknown> | null = null;
    let updated: string[] = [];

    /** A Vditor with a toolbar, a selection and updateValue, as the real one has. */
    class ToolbarVditor extends MockVditor
    {
        constructor(el: HTMLElement | string, options: Record<string, unknown>)
        {
            super(el, options);
            vditorOptions = options;
            const host = typeof el === "string" ? document.getElementById(el)! : el;
            const toolbar = document.createElement("div");
            toolbar.className = "vditor-toolbar";
            host.querySelector(".vditor")!.appendChild(toolbar);
            const text = document.createElement("div");
            text.className = "vditor-reset";
            text.tabIndex = 0;
            text.textContent = "some words";
            host.querySelector(".vditor")!.appendChild(text);
        }

        getSelection(): string { return "words"; }
        updateValue(v: string): void { updated.push(v); }
    }

    beforeEach(() =>
    {
        vditorOptions = null;
        updated = [];
        (window as unknown as Record<string, unknown>)["Vditor"] = ToolbarVditor;
        Object.defineProperty(Range.prototype, "getBoundingClientRect", {
            configurable: true,
            value: () => ({ top: 360, bottom: 380, left: 100, right: 160, width: 60, height: 20 }),
        });
    });

    afterEach(() =>
    {
        visible.height = fullHeight;
        visible.offsetTop = 0;
        delete (Range.prototype as unknown as Record<string, unknown>).getBoundingClientRect;
    });

    /** Selects the editor's text and raises Vditor's select, as a person's selection does. */
    function selectText(): HTMLElement
    {
        const text = container.querySelector<HTMLElement>(".vditor-reset")!;
        const range = document.createRange();
        range.selectNodeContents(text);
        window.getSelection()!.removeAllRanges();
        window.getSelection()!.addRange(range);
        (vditorOptions!.select as (v: string) => void)("words");

        return container.querySelector<HTMLElement>(".mde-inline-toolbar")!;
    }

    /** Opens the on-screen keyboard: the visible area loses 368 of the window's 768 pixels. */
    function openKeyboard(): void
    {
        visible.height = 400;
        window.visualViewport!.dispatchEvent(new Event("resize"));
    }

    test("the inline toolbar shows just above the selection", () =>
    {
        const editor = new MarkdownEditor(container, makeOptions());

        const toolbar = selectText();

        // jsdom gives the wrapper no position and the toolbar no height, so above is the selection's top less the gap.
        expect(toolbar.style.top).toBe("356px");
        expect(toolbar.classList.contains("mde-inline-toolbar-below")).toBe(false);
        editor.destroy();
    });

    test("the shown inline toolbar moves below the selection when the visible area leaves no room above", () =>
    {
        const editor = new MarkdownEditor(container, makeOptions());
        const toolbar = selectText();

        visible.offsetTop = 358;
        window.visualViewport!.dispatchEvent(new Event("scroll"));

        expect(toolbar.style.top).toBe("384px");
        expect(toolbar.classList.contains("mde-inline-toolbar-below")).toBe(true);
        editor.destroy();
    });

    test("an inline toolbar button acts on the click, and a press alone keeps the selection and does nothing", () =>
    {
        const editor = new MarkdownEditor(container, makeOptions());
        const btn = selectText().querySelector<HTMLElement>(".mde-inline-btn")!;
        const press = new PointerEvent("pointerdown", { bubbles: true, cancelable: true });

        btn.dispatchEvent(press);

        expect(press.defaultPrevented).toBe(true);
        expect(updated).toEqual([]);

        btn.click();

        expect(updated).toEqual(["**words**"]);
        editor.destroy();
    });

    test("the Vditor toolbar pins above an open keyboard while the editor has focus, and goes back after", () =>
    {
        const editor = new MarkdownEditor(container, makeOptions());
        const toolbar = container.querySelector<HTMLElement>(".vditor-toolbar")!;
        const text = container.querySelector<HTMLElement>(".vditor-reset")!;

        text.focus();
        expect(toolbar.classList.contains("mde-toolbar-pinned")).toBe(false);

        openKeyboard();

        expect(toolbar.classList.contains("mde-toolbar-pinned")).toBe(true);
        expect(toolbar.style.top).toBe("400px");
        expect(toolbar.previousElementSibling!.getAttribute("aria-hidden")).toBe("true");

        text.blur();

        expect(toolbar.classList.contains("mde-toolbar-pinned")).toBe(false);
        expect(toolbar.style.top).toBe("");
        expect(toolbar.previousElementSibling).toBeNull();

        // The keyboard moves again, with focus elsewhere.
        window.visualViewport!.dispatchEvent(new Event("scroll"));

        expect(toolbar.classList.contains("mde-toolbar-pinned")).toBe(false);
        editor.destroy();
    });

    test("a cancelled resize puts the height back", () =>
    {
        const editor = new MarkdownEditor(container, makeOptions({ height: "400px" }));
        const handle = container.querySelector<HTMLElement>(".mde-resize-handle")!;
        const wrapper = container.querySelector<HTMLElement>(".mde-wrapper")!;
        const before = wrapper.style.height;
        handle.setPointerCapture = vi.fn();
        handle.hasPointerCapture = vi.fn(() => true);
        handle.releasePointerCapture = vi.fn();

        handle.dispatchEvent(new PointerEvent("pointerdown", { clientY: 100, pointerId: 1, cancelable: true }));
        // jsdom gives the wrapper no height, so the drag of 600 sets it to 600px.
        handle.dispatchEvent(new PointerEvent("pointermove", { clientY: 700, pointerId: 1 }));
        expect(wrapper.style.height).toBe("600px");

        handle.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 1 }));
        handle.dispatchEvent(new PointerEvent("pointermove", { clientY: 900, pointerId: 1 }));

        expect(wrapper.style.height).toBe(before);
        editor.destroy();
    });
});
