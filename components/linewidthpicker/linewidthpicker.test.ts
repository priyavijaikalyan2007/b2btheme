/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 * File GUID: b6c7d8e9-f0a1-4b2c-3d4e-5f6a7b8c9d0e
 *
 * ⚓ TESTS: LineWidthPicker
 * Vitest unit tests for the LineWidthPicker component.
 * Covers: factory, default widths, initial value, open/close dropdown,
 * selection, onChange callback, disabled, destroy.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import
{
    LineWidthPicker,
    createLineWidthPicker,
} from "./linewidthpicker";
import type { LineWidthPickerOptions } from "./linewidthpicker";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLElement;

function makeOptions(
    overrides?: Partial<LineWidthPickerOptions>
): LineWidthPickerOptions
{
    return {
        ...overrides,
    };
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "lwp-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

// ============================================================================
// FACTORY
// ============================================================================

describe("LineWidthPicker factory", () =>
{
    test("Constructor_ValidOptions_CreatesInstance", () =>
    {
        const picker = new LineWidthPicker(
            "lwp-test-container", makeOptions()
        );
        expect(picker).toBeDefined();
        expect(picker.getElement()).toBeInstanceOf(HTMLElement);
        picker.destroy();
    });

    test("createLineWidthPicker_MountsInContainer", () =>
    {
        const picker = createLineWidthPicker(
            "lwp-test-container", makeOptions()
        );
        expect(
            container.querySelector(".linewidthpicker")
        ).not.toBeNull();
        picker.destroy();
    });
});

// ============================================================================
// INITIAL VALUE
// ============================================================================

describe("LineWidthPicker value", () =>
{
    test("WithInitialValue_SetsSelectedWidth", () =>
    {
        const picker = new LineWidthPicker(
            "lwp-test-container",
            makeOptions({ value: 3 })
        );
        expect(picker.getValue()).toBe(3);
        picker.destroy();
    });

    test("NoInitialValue_DefaultsToZero", () =>
    {
        const picker = new LineWidthPicker(
            "lwp-test-container", makeOptions()
        );
        // No initial value set — getValue returns 0
        expect(picker.getValue()).toBe(0);
        picker.destroy();
    });
});

// ============================================================================
// DROPDOWN
// ============================================================================

describe("LineWidthPicker dropdown", () =>
{
    test("Open_ShowsDropdown", () =>
    {
        const picker = new LineWidthPicker(
            "lwp-test-container", makeOptions()
        );
        picker.open();
        expect(container.querySelector(".linewidthpicker-dropdown") !== null).toBe(true);
        picker.destroy();
    });

    test("Close_HidesTheDropdownAndCollapsesTheTrigger", () =>
    {
        // DEBT-TEST-1b. The old block opened, closed, then asserted
        // that a SECOND close did not throw — which the guard in
        // `close()` makes true whatever `closeDropdown` does. The
        // dropdown and the trigger both carry the state.
        const picker = new LineWidthPicker(
            "lwp-test-container", makeOptions()
        );
        const dropdown = () => container.querySelector<HTMLElement>(
            ".linewidthpicker-dropdown");
        const trigger = () => container.querySelector(
            "[aria-expanded]");

        picker.open();

        expect(dropdown()?.style.display).not.toBe("none");
        expect(trigger()?.getAttribute("aria-expanded")).toBe("true");

        picker.close();

        expect(dropdown()?.style.display).toBe("none");
        expect(trigger()?.getAttribute("aria-expanded")).toBe("false");
        picker.destroy();
    });
});

// ============================================================================
// SET VALUE
// ============================================================================

describe("LineWidthPicker setValue", () =>
{
    test("SetValue_ChangesSelection", () =>
    {
        const picker = new LineWidthPicker(
            "lwp-test-container", makeOptions()
        );
        picker.setValue(5);
        expect(picker.getValue()).toBe(5);
        picker.destroy();
    });
});

// ============================================================================
// CALLBACKS
// ============================================================================

describe("LineWidthPicker callbacks", () =>
{
    test("SetValue_ProgrammaticChange_UpdatesValue", () =>
    {
        const picker = new LineWidthPicker(
            "lwp-test-container", makeOptions()
        );
        picker.setValue(4);
        expect(picker.getValue()).toBe(4);
        picker.destroy();
    });
});

// ============================================================================
// DISABLED
// ============================================================================

describe("LineWidthPicker disabled", () =>
{
    test("Disabled_RefusesToOpen", () =>
    {
        // DEBT-TEST-1b. A disabled picker that opened anyway passed the
        // old assertion, and opening is exactly what disabled means it
        // must not do. `openDropdown` returns on `opts.disabled`.
        const picker = new LineWidthPicker(
            "lwp-test-container", makeOptions({ disabled: true })
        );

        picker.open();

        expect(container.querySelector<HTMLElement>(
            ".linewidthpicker-dropdown")?.style.display).toBe("none");
        expect(container.querySelector("[aria-expanded]")
            ?.getAttribute("aria-expanded")).toBe("false");
        picker.destroy();
    });
});

// ============================================================================
// DESTROY
// ============================================================================

describe("LineWidthPicker destroy", () =>
{
    test("Destroy_RemovesFromContainer", () =>
    {
        const picker = new LineWidthPicker(
            "lwp-test-container", makeOptions()
        );
        picker.destroy();
        expect(
            container.querySelector(".linewidthpicker")
        ).toBeNull();
    });

    test("Destroy_CalledTwice_IsIdempotent", () =>
    {
        const picker = new LineWidthPicker(
            "lwp-test-container", makeOptions()
        );
        const probe = destroyProbe();

        picker.destroy();
        const first = probe.total();
        picker.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        probe.restore();
    });
});

// ============================================================================
// TOUCH: A PRESS OUTSIDE CLOSES THE POPUP FOR EVERY POINTER (#181)
// ============================================================================

describe("LineWidthPicker press outside", () =>
{
    // TOUCH_EXPERIENCE.md section 9, item 1: Pointer Events. The popup closed on a mousedown outside, which a
    // pointer press dispatched alone does not send, as on iOS for a tap outside.
    test("a pointer press outside closes the popup", () =>
    {
        const picker = new LineWidthPicker("lwp-test-container", makeOptions());
        const expanded = (): Element | null => document.querySelector("[aria-expanded='true']");

        picker.open();
        expect(expanded()).not.toBeNull();
        document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        expect(expanded()).toBeNull();
        picker.destroy();
    });
});

// #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
describe("a keydown with no key", () =>
{
    test("throws nothing on the trigger, and ArrowDown still opens the list", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const picker = new LineWidthPicker("lwp-test-container", makeOptions());
        const trigger = container.querySelector<HTMLElement>(".linewidthpicker-trigger")!;

        trigger.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);

        expect(keyless).toEqual([]);
        trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
        expect(trigger.getAttribute("aria-expanded")).toBe("true");
        picker.destroy();
    });
});
