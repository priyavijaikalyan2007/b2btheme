/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * TESTS: Magnifier
 * Vitest unit tests for the Magnifier component.
 * Covers: factory, options, DOM structure, ARIA, enable/disable,
 * zoom, diameter, target resolution, callbacks, and edge cases.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
// Every Magnifier reads a long press through GestureRecognizer, and throws at creation without it (#181).
import "../gesturerecognizer/gesturerecognizer";
import
{
    Magnifier,
    createMagnifier,
} from "./magnifier";
import type
{
    MagnifierOptions,
} from "./magnifier";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLElement;
let targetEl: HTMLElement;

/** The lens this instance appended to the body, by its class. */
function lensEl(): HTMLElement
{
    const el = document.body.querySelector<HTMLElement>(".magnifier-lens");
    if (!el) { throw new Error("no lens in the document"); }
    return el;
}

/** Move the pointer across the target, which is what redraws the clone. */
function movePointer(x: number, y: number): void
{
    targetEl.dispatchEvent(new PointerEvent("pointermove", {
        bubbles: true, clientX: x, clientY: y, pointerType: "mouse",
    }));
}

/** Move the pointer onto the target, which is what shows the lens. */
function hoverTarget(): void
{
    targetEl.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true, pointerType: "mouse" }));
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "test-magnifier";
    document.body.appendChild(container);

    targetEl = document.createElement("div");
    targetEl.id = "magnifier-target";
    targetEl.style.width = "400px";
    targetEl.style.height = "300px";
    targetEl.textContent = "Target content for magnification";
    document.body.appendChild(targetEl);
});

afterEach(() =>
{
    document.body.innerHTML = "";
});

// ============================================================================
// FACTORY — createMagnifier
// ============================================================================

describe("createMagnifier", () =>
{
    test("returnsMagnifierInstance", () =>
    {
        const mag = createMagnifier("test-magnifier");
        expect(mag).toBeInstanceOf(Magnifier);
        mag.destroy();
    });

    test("withOptions_CreatesWithConfig", () =>
    {
        const mag = createMagnifier("test-magnifier", { zoom: 3, diameter: 200 });
        expect(mag.getElement()).not.toBeNull();
        mag.destroy();
    });

    test("defaultTarget_IsDocumentBody", () =>
    {
        const mag = createMagnifier("test-magnifier");
        // Lens should be created and appended to body
        const lens = document.querySelector(".magnifier-lens");
        expect(lens).not.toBeNull();
        mag.destroy();
    });
});

// ============================================================================
// DOM STRUCTURE
// ============================================================================

describe("DOM structure", () =>
{
    test("lensElement_HasMagnifierLensClass", () =>
    {
        const mag = createMagnifier("test-magnifier");
        const lens = document.querySelector(".magnifier-lens");
        expect(lens).not.toBeNull();
        mag.destroy();
    });

    test("lensIsHiddenByDefault", () =>
    {
        const mag = createMagnifier("test-magnifier");
        const lens = document.querySelector(".magnifier-lens") as HTMLElement;
        expect(lens?.style.display).toBe("none");
        mag.destroy();
    });

    test("withCrosshair_RendersCrosshairElement", () =>
    {
        const mag = createMagnifier("test-magnifier", {
            showCrosshair: true,
        });
        const crosshair = document.querySelector(".magnifier-crosshair");
        expect(crosshair).not.toBeNull();
        mag.destroy();
    });

    test("withoutCrosshair_OmitsCrosshair", () =>
    {
        const mag = createMagnifier("test-magnifier", {
            showCrosshair: false,
        });
        const crosshair = document.querySelector(".magnifier-crosshair");
        expect(crosshair).toBeNull();
        mag.destroy();
    });
});

// ============================================================================
// ARIA / ACCESSIBILITY
// ============================================================================

describe("accessibility", () =>
{
    test("lensHasAriaHidden", () =>
    {
        const mag = createMagnifier("test-magnifier");
        const lens = document.querySelector(".magnifier-lens");
        expect(lens?.getAttribute("aria-hidden")).toBe("true");
        mag.destroy();
    });
});

// ============================================================================
// PUBLIC API — ENABLE / DISABLE
// ============================================================================

describe("enable and disable", () =>
{
    test("disable_StopsMagnification", () =>
    {
        const mag = createMagnifier("test-magnifier", {
            target: "magnifier-target",
        });
        mag.disable();
        // Lens should be hidden after disable
        const lens = document.querySelector(".magnifier-lens") as HTMLElement;
        expect(lens?.style.display).toBe("none");
        mag.destroy();
    });

    test("enable_ResumesMagnification", () =>
    {
        const mag = createMagnifier("test-magnifier", {
            target: "magnifier-target",
            disabled: true,
        });

        // Disabled, so hovering does nothing. The name claims enable()
        // RESUMES magnification, and nothing here checked that it did.
        hoverTarget();
        expect(lensEl().style.display).not.toBe("block");

        mag.enable();
        hoverTarget();

        expect(lensEl().style.display).toBe("block");

        mag.destroy();
    });

    test("enableWhenAlreadyEnabled_IsIdempotent", () =>
    {
        const mag = createMagnifier("test-magnifier", {
            target: "magnifier-target",
        });

        // Idempotent means the second call leaves the first alone, not
        // that it fails to throw. enable() early-returns when already
        // enabled, so the listeners must not be attached twice.
        mag.enable();
        mag.enable();
        hoverTarget();

        expect(lensEl().style.display).toBe("block");
        expect(lensEl().querySelectorAll(".magnifier-inner > *")).toHaveLength(1);

        mag.destroy();
    });

    test("disableWhenAlreadyDisabled_IsIdempotent", () =>
    {
        const mag = createMagnifier("test-magnifier", {
            target: "magnifier-target",
            disabled: true,
        });

        mag.disable();
        hoverTarget();

        expect(lensEl().style.display).not.toBe("block");

        // And it is still disabled rather than toggled by the call.
        mag.enable();
        hoverTarget();
        expect(lensEl().style.display).toBe("block");

        mag.destroy();
    });
});

// ============================================================================
// PUBLIC API — ZOOM / DIAMETER
// ============================================================================

describe("zoom and diameter", () =>
{
    test("setZoom_UpdatesZoomFactor", () =>
    {
        // DEBT-TEST-1b. This asserted only that the call did not
        // throw, and the name promises the factor changed. There is
        // no getter: the zoom reaches the user as the scale on the
        // cloned element inside the lens, which is where it is read
        // back from (ADR-215). The move is the missing precondition —
        // the clone is only transformed once the pointer moves.
        const mag = createMagnifier("test-magnifier");

        hoverTarget();
        movePointer(40, 40);

        const clone = lensEl().querySelector<HTMLElement>(".magnifier-inner > *")!;
        const before = clone.style.transform;

        mag.setZoom(4);
        movePointer(41, 41);

        expect(before).not.toBe("scale(4)");
        expect(clone.style.transform).toBe("scale(4)");

        mag.destroy();
    });

    test("setZoom_WithZero_LogsWarning", () =>
    {
        const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
        const mag = createMagnifier("test-magnifier");
        mag.setZoom(0);
        expect(warnSpy).toHaveBeenCalled();
        warnSpy.mockRestore();
        mag.destroy();
    });

    test("setZoom_WithNegative_LogsWarning", () =>
    {
        const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
        const mag = createMagnifier("test-magnifier");
        mag.setZoom(-2);
        expect(warnSpy).toHaveBeenCalled();
        warnSpy.mockRestore();
        mag.destroy();
    });

    test("setDiameter_UpdatesLensSize", () =>
    {
        const mag = createMagnifier("test-magnifier");
        mag.setDiameter(250);
        const lens = document.querySelector(".magnifier-lens") as HTMLElement;
        expect(lens?.style.width).toBe("250px");
        mag.destroy();
    });

    test("setDiameter_WithNegative_LogsWarning", () =>
    {
        const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
        const mag = createMagnifier("test-magnifier");
        mag.setDiameter(-10);
        expect(warnSpy).toHaveBeenCalled();
        warnSpy.mockRestore();
        mag.destroy();
    });
});

// ============================================================================
// TARGET RESOLUTION
// ============================================================================

describe("target resolution", () =>
{
    test("stringTarget_ResolvesById", () =>
    {
        const mag = createMagnifier("test-magnifier", {
            target: "magnifier-target",
        });
        expect(mag.getElement()).not.toBeNull();
        mag.destroy();
    });

    test("elementTarget_UsesDirectly", () =>
    {
        const mag = createMagnifier("test-magnifier", {
            target: targetEl,
        });
        expect(mag.getElement()).not.toBeNull();
        mag.destroy();
    });
});

// ============================================================================
// LIFECYCLE
// ============================================================================

describe("lifecycle", () =>
{
    test("destroy_RemovesLensFromDOM", () =>
    {
        const mag = createMagnifier("test-magnifier");
        mag.destroy();
        expect(document.querySelector(".magnifier-lens")).toBeNull();
    });

    test("getElement_ReturnsLens", () =>
    {
        const mag = createMagnifier("test-magnifier");
        expect(mag.getElement()).toBeInstanceOf(HTMLElement);
        mag.destroy();
    });

    test("getElement_ReturnsNullAfterDestroy", () =>
    {
        const mag = createMagnifier("test-magnifier");
        mag.destroy();
        expect(mag.getElement()).toBeNull();
    });
});

// ============================================================================
// EDGE CASES
// ============================================================================

describe("edge cases", () =>
{
    test("invalidStringTarget_LogsError", () =>
    {
        const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
        const mag = createMagnifier("test-magnifier", {
            target: "nonexistent-element",
        });
        expect(errorSpy).toHaveBeenCalled();
        errorSpy.mockRestore();
        mag.destroy();
    });

    test("defaultOptions_UsesDefaults", () =>
    {
        const mag = createMagnifier("test-magnifier");
        // Default zoom=2, diameter=150; lens should reflect these
        const lens = document.querySelector(".magnifier-lens") as HTMLElement;
        expect(lens?.style.width).toBe("150px");
        expect(lens?.style.height).toBe("150px");
        mag.destroy();
    });
});

// ============================================================================
// TOUCH (#181)
// ============================================================================

describe("Magnifier with a finger (#181)", () =>
{
    let mag: ReturnType<typeof createMagnifier> | null = null;

    beforeEach(() =>
    {
        vi.useFakeTimers();
        // jsdom has no pointer capture, which a drag takes.
        Element.prototype.setPointerCapture = vi.fn();
        Element.prototype.releasePointerCapture = vi.fn();
        Element.prototype.hasPointerCapture = vi.fn(() => false);
    });

    afterEach(() =>
    {
        mag?.destroy();
        mag = null;
        vi.useRealTimers();
    });

    function finger(type: string, x: number, y: number): void
    {
        targetEl.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerId: 1,
            pointerType: "touch", isPrimary: true, clientX: x, clientY: y }));
    }

    function touchMove(): TouchEvent
    {
        const e = new TouchEvent("touchmove", { bubbles: true, cancelable: true });

        targetEl.dispatchEvent(e);
        return e;
    }

    test("creation throws without gesturerecognizer.js, and names it", () =>
    {
        const real = window.createGestureRecognizer;
        delete window.createGestureRecognizer;

        try
        {
            expect(() => createMagnifier("test-magnifier", { target: targetEl })).toThrow(new RegExp(
                "\\[Magnifier\\] Magnifier needs GestureRecognizer.*"
                + "components/gesturerecognizer/gesturerecognizer\\.js"));
            expect(document.body.querySelector(".magnifier-lens")).toBeNull();
        }
        finally
        {
            window.createGestureRecognizer = real;
        }
    });

    test("a tap shows no lens, though the browser sends a mouse enter for it", () =>
    {
        mag = createMagnifier("test-magnifier", { target: targetEl });

        targetEl.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "touch" }));
        finger("pointerdown", 300, 300);
        finger("pointerup", 300, 300);
        targetEl.dispatchEvent(new MouseEvent("mouseenter"));
        targetEl.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, clientX: 300, clientY: 300 }));

        expect(lensEl().style.display).toBe("none");
    });

    test("a long press shows the lens above the finger, the finger moves it, and the lift hides it", () =>
    {
        const onMove = vi.fn();
        mag = createMagnifier("test-magnifier", { target: targetEl, diameter: 100, onMove });

        finger("pointerdown", 300, 300);
        vi.advanceTimersByTime(500);

        expect(lensEl().style.display).toBe("block");
        // Centered on the finger, and 24px clear above it.
        expect([lensEl().style.left, lensEl().style.top]).toEqual(["250px", "176px"]);
        expect(touchMove().defaultPrevented).toBe(true);

        finger("pointermove", 340, 300);

        expect(lensEl().style.left).toBe("290px");
        expect(onMove).toHaveBeenLastCalledWith(340, 300);

        finger("pointerup", 340, 300);

        expect(lensEl().style.display).toBe("none");
        expect(touchMove().defaultPrevented).toBe(false);
    });

    test("the touch that showed the lens ends with no click, and a tap still clicks", () =>
    {
        mag = createMagnifier("test-magnifier", { target: targetEl });
        const touchEnd = (): TouchEvent =>
        {
            const e = new TouchEvent("touchend", { bubbles: true, cancelable: true });

            targetEl.dispatchEvent(e);
            return e;
        };

        finger("pointerdown", 300, 300);
        vi.advanceTimersByTime(500);
        finger("pointerup", 300, 300);

        expect(touchEnd().defaultPrevented).toBe(true);

        finger("pointerdown", 300, 300);
        finger("pointerup", 300, 300);

        expect(touchEnd().defaultPrevented).toBe(false);
    });

    test("a finger that moves before the long press shows no lens, and the page scrolls", () =>
    {
        mag = createMagnifier("test-magnifier", { target: targetEl });

        finger("pointerdown", 300, 300);
        finger("pointermove", 300, 340);
        vi.advanceTimersByTime(600);

        expect(lensEl().style.display).toBe("none");
        expect(touchMove().defaultPrevented).toBe(false);
    });

    test("a cancel hides the lens, and a finger press opens no system menu", () =>
    {
        mag = createMagnifier("test-magnifier", { target: targetEl });

        finger("pointerdown", 300, 300);
        const menu = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
        targetEl.dispatchEvent(menu);
        vi.advanceTimersByTime(500);
        finger("pointercancel", 300, 300);

        expect(menu.defaultPrevented).toBe(true);
        expect(lensEl().style.display).toBe("none");
    });
});
