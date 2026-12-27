/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */

/**
 * Tests: NumberInput (specs/numberinput.prd.md). The decision each test
 * covers is named in its describe block.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import { createDynamicFormSwitcher } from "../dynamicformswitcher/dynamicformswitcher";
import { createNumberInput } from "./numberinput";
import type { NumberInputHandle, NumberInputOptions } from "./numberinput";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLDivElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "ni-host";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
    vi.useRealTimers();
});

function mount(options: NumberInputOptions = {}): NumberInputHandle
{
    return createNumberInput("ni-host", { locale: "en-US", ...options });
}

function field(): HTMLInputElement
{
    return container.querySelector<HTMLInputElement>("input[role=spinbutton]")!;
}

function key(name: string): KeyboardEvent
{
    const e = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
    field().dispatchEvent(e);
    return e;
}

function typeText(text: string): void
{
    field().value = text;
}

function blur(): void
{
    field().dispatchEvent(new FocusEvent("blur"));
}

function button(which: "increase" | "decrease"): HTMLButtonElement
{
    return container.querySelector<HTMLButtonElement>(`.numberinput-${which}`)!;
}

function error(): HTMLElement
{
    return container.querySelector<HTMLElement>(".numberinput-error")!;
}

// ============================================================================
// FACTORY
// ============================================================================

describe("createNumberInput", () =>
{
    test("throws when the container is missing", () =>
    {
        expect(() => createNumberInput("nowhere", {})).toThrow('container "nowhere" was not found');
    });

    test("throws on a step that is not above 0", () =>
    {
        expect(() => mount({ step: 0 })).toThrow("step and largeStep must be numbers above 0");
        expect(() => mount({ largeStep: -5 })).toThrow("step and largeStep must be numbers above 0");
    });

    test("throws when min is above max", () =>
    {
        expect(() => mount({ min: 10, max: 1 })).toThrow("min 10 is above max 1");
    });

    test("throws on decimals that are not a whole number from 0 to 20", () =>
    {
        expect(() => mount({ decimals: 1.5 })).toThrow("decimals is 1.5");
        expect(() => mount({ decimals: 21 })).toThrow("decimals is 21");
    });

    test("throws on a value that is not a finite number", () =>
    {
        expect(() => mount({ value: Number.NaN })).toThrow("pass a finite number, or null");
    });

    test("an empty field has the value null (N2)", () =>
    {
        const h = mount();

        expect(h.getValue()).toBeNull();
        expect(field().value).toBe("");
        expect(field().hasAttribute("aria-valuenow")).toBe(false);
    });

    test("publishes the factory on window", () =>
    {
        expect(window.createNumberInput).toBe(createNumberInput);
    });
});

// ============================================================================
// FORMAT AND PARSE (N9, N10, N14)
// ============================================================================

describe("locale", () =>
{
    test("shows the number with the separators of the locale and the unit for a screen reader", () =>
    {
        mount({ value: 1234.5, decimals: 1, unit: "GB" });

        expect(field().value).toBe("1,234.5");
        expect(field().getAttribute("aria-valuenow")).toBe("1234.5");
        expect(field().getAttribute("aria-valuetext")).toBe("1,234.5 GB");
        expect(container.querySelector(".numberinput-unit")!.textContent).toBe("GB");
    });

    test("unitLabel is what a screen reader hears", () =>
    {
        mount({ value: 250, unit: "ms", unitLabel: "milliseconds" });

        expect(field().getAttribute("aria-valuetext")).toBe("250 milliseconds");
    });

    test("reads a German number", () =>
    {
        const h = mount({ locale: "de-DE", decimals: 1 });

        typeText("1.234,5");
        key("Enter");

        expect(h.getValue()).toBe(1234.5);
        expect(field().value).toBe("1.234,5");
    });

    test("decimals default to the fraction digits of step", () =>
    {
        mount({ value: 2, step: 0.25 });

        expect(field().value).toBe("2.00");
    });

    test("a typed unit is ignored", () =>
    {
        const h = mount({ unit: "ms" });

        typeText("250 ms");
        key("Enter");

        expect(h.getValue()).toBe(250);
    });

    test("a unit at the start sits before the field", () =>
    {
        mount({ unit: "$", unitPosition: "start", buttons: "none" });

        const group = container.querySelector(".numberinput-group")!;
        expect(group.firstElementChild!.classList.contains("numberinput-unit")).toBe(true);
    });
});

// ============================================================================
// COMMIT RULES (N3, N4, N5)
// ============================================================================

describe("commit", () =>
{
    test("typed text commits on Enter and on blur, not on each key", () =>
    {
        const onChange = vi.fn();
        const h = mount({ onChange });

        typeText("12");
        field().dispatchEvent(new Event("input", { bubbles: true }));
        expect(onChange).not.toHaveBeenCalled();

        key("Enter");
        expect(h.getValue()).toBe(12);

        typeText("13");
        blur();
        expect(h.getValue()).toBe(13);
        expect(onChange.mock.calls).toEqual([[12], [13]]);
    });

    test("text that is not a number goes back to the value", () =>
    {
        const onChange = vi.fn();
        const h = mount({ value: 30, onChange });

        typeText("abc");
        blur();

        expect(h.getValue()).toBe(30);
        expect(field().value).toBe("30");
        expect(onChange).not.toHaveBeenCalled();
    });

    test("a typed number is moved into the limits and rounded", () =>
    {
        const h = mount({ min: 0, max: 100, step: 0.5 });

        typeText("150");
        key("Enter");
        expect(h.getValue()).toBe(100);

        typeText("2.26");
        key("Enter");
        expect(h.getValue()).toBe(2.3);
        expect(field().value).toBe("2.3");
    });

    test("clearing the text gives null", () =>
    {
        const onChange = vi.fn();
        const h = mount({ value: 5, onChange });

        typeText("");
        blur();

        expect(h.getValue()).toBeNull();
        expect(onChange).toHaveBeenCalledWith(null);
    });

    test("committing the same value does not fire onChange", () =>
    {
        const onChange = vi.fn();
        mount({ value: 5, onChange });

        typeText("5.0");
        key("Enter");

        expect(onChange).not.toHaveBeenCalled();
    });
});

// ============================================================================
// KEYS (N7, N8)
// ============================================================================

describe("keys", () =>
{
    test("ArrowUp and ArrowDown step", () =>
    {
        const h = mount({ value: 5 });

        key("ArrowUp");
        key("ArrowUp");
        key("ArrowDown");

        expect(h.getValue()).toBe(6);
    });

    test("steps of 0.1 add up without float error", () =>
    {
        const h = mount({ value: 0.1, step: 0.1 });

        key("ArrowUp");
        key("ArrowUp");

        expect(h.getValue()).toBe(0.3);
    });

    test("PageUp and PageDown move ten steps, or largeStep", () =>
    {
        const h = mount({ value: 0, step: 2 });

        key("PageUp");
        expect(h.getValue()).toBe(20);

        h.destroy();
        const g = mount({ value: 0, largeStep: 7 });
        key("PageDown");
        expect(g.getValue()).toBe(-7);
    });

    test("Home and End go to the limits", () =>
    {
        const h = mount({ value: 5, min: 1, max: 9 });

        expect(key("End").defaultPrevented).toBe(true);
        expect(h.getValue()).toBe(9);

        key("Home");
        expect(h.getValue()).toBe(1);
    });

    test("Home without a minimum is left to the text field", () =>
    {
        mount({ value: 5 });

        expect(key("Home").defaultPrevented).toBe(false);
    });

    test("a step stops at the limit", () =>
    {
        const h = mount({ value: 9, max: 10 });

        key("PageUp");

        expect(h.getValue()).toBe(10);
    });

    test("a step starts from typed text", () =>
    {
        const h = mount({ value: 1 });

        typeText("40");
        key("ArrowUp");

        expect(h.getValue()).toBe(41);
    });

    test("the first step from an empty field gives 0, moved into the limits", () =>
    {
        const h = mount({ min: 5 });

        key("ArrowUp");

        expect(h.getValue()).toBe(5);
    });

    test("Escape puts back typed text and keeps the key from a dialog", () =>
    {
        const h = mount({ value: 3 });

        typeText("99");
        const e = key("Escape");

        expect(field().value).toBe("3");
        expect(h.getValue()).toBe(3);
        expect(e.defaultPrevented).toBe(true);
    });

    test("Escape with nothing typed is left for a dialog", () =>
    {
        mount({ value: 3 });

        expect(key("Escape").defaultPrevented).toBe(false);
    });

    test("the wheel does not change the value", () =>
    {
        const h = mount({ value: 3 });

        field().dispatchEvent(new WheelEvent("wheel", { deltaY: -100, bubbles: true }));

        expect(h.getValue()).toBe(3);
    });
});

// ============================================================================
// BUTTONS (N11, N12)
// ============================================================================

describe("buttons", () =>
{
    test("plus and minus sit at the two ends, out of the tab order, with names", () =>
    {
        mount({ value: 1, unit: "ms" });

        const group = container.querySelector(".numberinput-group")!;
        expect(group.firstElementChild).toBe(button("decrease"));
        expect(group.lastElementChild).toBe(button("increase"));
        expect(button("increase").tabIndex).toBe(-1);
        expect(button("increase").getAttribute("aria-label")).toBe("Increase");
        expect(button("decrease").querySelector(".bi-dash-lg")).not.toBeNull();
    });

    test("up and down are stacked at the end", () =>
    {
        mount({ buttons: "up-down" });

        const spin = container.querySelector(".numberinput-spin")!;
        expect([...spin.children]).toEqual([button("increase"), button("decrease")]);
        expect(spin.parentElement!.lastElementChild).toBe(spin);
    });

    test("none has no buttons", () =>
    {
        mount({ buttons: "none" });

        expect(container.querySelector(".numberinput-btn")).toBeNull();
    });

    test("labels name the buttons", () =>
    {
        mount({ labels: { increase: "More", decrease: "Less" } });

        expect(button("increase").getAttribute("aria-label")).toBe("More");
        expect(button("decrease").getAttribute("aria-label")).toBe("Less");
    });

    test("a button is disabled at its limit", () =>
    {
        const h = mount({ value: 0, min: 0, max: 2 });

        expect(button("decrease").disabled).toBe(true);
        expect(button("increase").disabled).toBe(false);

        h.setValue(2);
        expect(button("increase").disabled).toBe(true);
    });

    test("a press steps once, and holding repeats until the limit", () =>
    {
        vi.useFakeTimers();
        const h = mount({ value: 0, max: 5 });

        button("increase").dispatchEvent(new MouseEvent("pointerdown", { button: 0, bubbles: true }));
        expect(h.getValue()).toBe(1);

        vi.advanceTimersByTime(399);
        expect(h.getValue()).toBe(1);

        vi.advanceTimersByTime(1 + 60 * 10);
        expect(h.getValue()).toBe(5);
    });

    test("releasing the button stops the repeat", () =>
    {
        vi.useFakeTimers();
        const h = mount({ value: 0 });

        button("increase").dispatchEvent(new MouseEvent("pointerdown", { button: 0, bubbles: true }));
        button("increase").dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
        vi.advanceTimersByTime(2000);

        expect(h.getValue()).toBe(1);
    });

    test("a click with no pointer, from a screen reader, steps", () =>
    {
        const h = mount({ value: 0 });

        button("decrease").dispatchEvent(new MouseEvent("click", { detail: 0, bubbles: true }));

        expect(h.getValue()).toBe(-1);
    });
});

// ============================================================================
// MODES (N13)
// ============================================================================

describe("modes", () =>
{
    test("stepper only takes no typing but steps", () =>
    {
        const h = mount({ value: 1, stepperOnly: true });
        const typing = new InputEvent("beforeinput", { data: "9", cancelable: true });

        field().dispatchEvent(typing);
        key("ArrowUp");

        expect(typing.defaultPrevented).toBe(true);
        expect(field().inputMode).toBe("none");
        expect(h.getValue()).toBe(2);
    });

    test("read only takes no step from keys or buttons", () =>
    {
        const h = mount({ value: 1, readonly: true });

        key("ArrowUp");
        button("increase").dispatchEvent(new MouseEvent("pointerdown", { button: 0, bubbles: true }));

        expect(h.getValue()).toBe(1);
        expect(field().readOnly).toBe(true);
        expect(button("increase").disabled).toBe(true);
    });

    test("disable and enable", () =>
    {
        const h = mount({ value: 1 });

        h.disable();
        key("ArrowUp");
        expect(h.getValue()).toBe(1);
        expect(field().disabled).toBe(true);
        expect(button("decrease").disabled).toBe(true);

        h.enable();
        key("ArrowUp");
        expect(h.getValue()).toBe(2);
    });

    test("a whole number from 0 asks for the numeric keyboard", () =>
    {
        mount({ min: 0 });

        expect(field().inputMode).toBe("numeric");
    });
});

// ============================================================================
// VALUE FROM THE HOST, ERRORS AND FORMS (N3, N6, N16, N17)
// ============================================================================

describe("host", () =>
{
    test("setValue fires onChange only when the value changes", () =>
    {
        const onChange = vi.fn();
        const h = mount({ value: 1, onChange });

        h.setValue(1);
        h.setValue(2);
        h.setValue(null);

        expect(onChange.mock.calls).toEqual([[2], [null]]);
    });

    test("setValue throws on a value that is not a finite number", () =>
    {
        const h = mount();

        expect(() => h.setValue(Number.POSITIVE_INFINITY)).toThrow("pass a finite number, or null");
    });

    test("a value from the host outside the limits is kept and shown as invalid", () =>
    {
        const h = mount({ min: 0, max: 100 });

        h.setValue(150);

        expect(h.getValue()).toBe(150);
        expect(field().getAttribute("aria-invalid")).toBe("true");
        expect(error().textContent).toBe("Enter a number from 0 to 100");
        expect(error().hidden).toBe(false);
    });

    test("one limit gives its own message", () =>
    {
        mount({ value: -1, min: 0 });
        expect(error().textContent).toBe("Enter 0 or more");
    });

    test("a host error replaces the range error, and null brings it back", () =>
    {
        const h = mount({ value: 150, max: 100 });

        h.setError("Too many seats");
        expect(error().textContent).toBe("Too many seats");
        expect(error().getAttribute("role")).toBe("alert");
        expect(field().getAttribute("aria-describedby")).toBe(error().id);

        h.setError(null);
        expect(error().textContent).toBe("Enter 100 or less");

        h.setValue(50);
        expect(error().hidden).toBe(true);
        expect(field().hasAttribute("aria-invalid")).toBe(false);
    });

    test("help text describes the field", () =>
    {
        mount({ helpText: "Seconds before a retry", label: "Timeout" });

        const help = container.querySelector(".numberinput-help")!;
        expect(field().getAttribute("aria-describedby")).toBe(help.id);
        expect(container.querySelector("label")!.htmlFor).toBe(field().id);
    });

    test("ariaLabel names a field with no visible label", () =>
    {
        mount({ ariaLabel: "Timeout" });

        expect(field().getAttribute("aria-label")).toBe("Timeout");
    });

    test("name keeps the plain number in a hidden input", () =>
    {
        const h = mount({ value: 1234.5, decimals: 1, name: "quota" });
        const hidden = container.querySelector<HTMLInputElement>("input[type=hidden][name=quota]")!;

        expect(hidden.value).toBe("1234.5");

        h.setValue(null);
        expect(hidden.value).toBe("");
    });

    test("destroy removes the field, and a second destroy does nothing", () =>
    {
        const h = mount({ value: 1 });
        const probe = destroyProbe();

        h.destroy();
        const first = probe.total();
        h.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        expect(container.children.length).toBe(0);
        probe.restore();
    });
});

// ============================================================================
// DYNAMICFORMSWITCHER (ADR-134)
// ============================================================================

describe("dynamicformswitcher", () =>
{
    test("round-trips through auto-discovery", () =>
    {
        const host = document.createElement("div");
        document.body.appendChild(host);

        const switcher = createDynamicFormSwitcher(host, {
            variants: {
                v: { label: "v", fields: [{
                    name: "timeout", label: "Timeout", type: "number-input", value: 30,
                    componentOptions: { unit: "s", min: 0, locale: "en-US" },
                }] },
            },
            initialVariant: "v",
        });

        expect(switcher.getValues().timeout).toBe(30);

        const input = host.querySelector<HTMLInputElement>("input[role=spinbutton]")!;
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }));
        expect(switcher.getValues().timeout).toBe(31);

        // setValues builds the fields again, so the field is a new one.
        switcher.setValues("v", { timeout: 45 });
        expect(host.querySelector<HTMLInputElement>("input[role=spinbutton]")!.value).toBe("45");
        expect(switcher.getValues().timeout).toBe(45);

        switcher.destroy();
        host.remove();
    });
});
