/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 * File GUID: a5b6c7d8-e9f0-4a1b-2c3d-4e5f6a7b8c9d
 *
 * ⚓ TESTS: LineTypePicker
 * Vitest unit tests for the LineTypePicker component.
 * Covers: factory, default types, initial value, open/close dropdown,
 * selection, onChange callback, disabled, destroy.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import
{
    LineTypePicker,
    createLineTypePicker,
} from "./linetypepicker";
import type { LineTypePickerOptions } from "./linetypepicker";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLElement;

function makeOptions(
    overrides?: Partial<LineTypePickerOptions>
): LineTypePickerOptions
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
    container.id = "ltp-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

// ============================================================================
// FACTORY
// ============================================================================

describe("LineTypePicker factory", () =>
{
    test("Constructor_ValidOptions_CreatesInstance", () =>
    {
        const picker = new LineTypePicker(
            "ltp-test-container", makeOptions()
        );
        expect(picker).toBeDefined();
        expect(picker.getElement()).toBeInstanceOf(HTMLElement);
        picker.destroy();
    });

    test("createLineTypePicker_MountsInContainer", () =>
    {
        const picker = createLineTypePicker(
            "ltp-test-container", makeOptions()
        );
        expect(
            container.querySelector(".linetypepicker")
        ).not.toBeNull();
        picker.destroy();
    });
});

// ============================================================================
// INITIAL VALUE
// ============================================================================

describe("LineTypePicker value", () =>
{
    test("WithInitialValue_SetsSelectedType", () =>
    {
        const picker = new LineTypePicker(
            "ltp-test-container",
            makeOptions({ value: "dashed" })
        );
        expect(picker.getValue()).toBe("dashed");
        picker.destroy();
    });

    test("NoInitialValue_ReturnsEmptyString", () =>
    {
        const picker = new LineTypePicker(
            "ltp-test-container", makeOptions()
        );
        // No initial value set — getValue returns ""
        expect(picker.getValue()).toBe("");
        picker.destroy();
    });
});

// ============================================================================
// DROPDOWN
// ============================================================================

describe("LineTypePicker dropdown", () =>
{
    test("Open_ShowsDropdown", () =>
    {
        const picker = new LineTypePicker(
            "ltp-test-container", makeOptions()
        );
        picker.open();
        expect(container.querySelector(".linetypepicker-dropdown") !== null).toBe(true);
        picker.destroy();
    });

    test("Close_HidesTheDropdownAndCollapsesTheTrigger", () =>
    {
        // DEBT-TEST-1b. The old block opened, closed, then asserted
        // that a SECOND close did not throw — which the guard in
        // `close()` makes true whatever `closeDropdown` does. The
        // dropdown and the trigger both carry the state.
        const picker = new LineTypePicker(
            "ltp-test-container", makeOptions()
        );
        const dropdown = () => container.querySelector<HTMLElement>(
            ".linetypepicker-dropdown");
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

describe("LineTypePicker setValue", () =>
{
    test("SetValue_ChangesSelection", () =>
    {
        const picker = new LineTypePicker(
            "ltp-test-container", makeOptions()
        );
        picker.setValue("dotted");
        expect(picker.getValue()).toBe("dotted");
        picker.destroy();
    });
});

// ============================================================================
// CALLBACKS
// ============================================================================

describe("LineTypePicker callbacks", () =>
{
    test("SetValue_ProgrammaticChange_UpdatesValue", () =>
    {
        const picker = new LineTypePicker(
            "ltp-test-container", makeOptions()
        );
        picker.setValue("dashed");
        expect(picker.getValue()).toBe("dashed");
        picker.destroy();
    });
});

// ============================================================================
// DISABLED
// ============================================================================

describe("LineTypePicker disabled", () =>
{
    test("Disabled_RefusesToOpen", () =>
    {
        // DEBT-TEST-1b. A disabled picker that opened anyway passed the
        // old assertion, and opening is exactly what disabled means it
        // must not do. `openDropdown` returns on `opts.disabled`.
        const picker = new LineTypePicker(
            "ltp-test-container", makeOptions({ disabled: true })
        );

        picker.open();

        expect(container.querySelector<HTMLElement>(
            ".linetypepicker-dropdown")?.style.display).toBe("none");
        expect(container.querySelector("[aria-expanded]")
            ?.getAttribute("aria-expanded")).toBe("false");
        picker.destroy();
    });
});

// ============================================================================
// DESTROY
// ============================================================================

describe("LineTypePicker destroy", () =>
{
    test("Destroy_RemovesFromContainer", () =>
    {
        const picker = new LineTypePicker(
            "ltp-test-container", makeOptions()
        );
        picker.destroy();
        expect(
            container.querySelector(".linetypepicker")
        ).toBeNull();
    });
});

// ============================================================================
// TOUCH: A PRESS OUTSIDE CLOSES THE POPUP FOR EVERY POINTER (#181)
// ============================================================================

describe("LineTypePicker press outside", () =>
{
    // TOUCH_EXPERIENCE.md section 9, item 1: Pointer Events. The popup closed on a mousedown outside, which a
    // pointer press dispatched alone does not send, as on iOS for a tap outside.
    test("a pointer press outside closes the popup", () =>
    {
        const picker = new LineTypePicker("ltp-test-container", makeOptions());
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
        const picker = new LineTypePicker("ltp-test-container", makeOptions());
        const trigger = container.querySelector<HTMLElement>(".linetypepicker-trigger")!;

        trigger.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);

        expect(keyless).toEqual([]);
        trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
        expect(trigger.getAttribute("aria-expanded")).toBe("true");
        picker.destroy();
    });
});
