/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */

/**
 * Tests: Readout (specs/readout.prd.md).
 */

import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import { createReadout } from "./readout";
import type { ReadoutHandle, ReadoutOptions } from "./readout";

let container: HTMLDivElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "ro-host";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

function mount(options: Partial<ReadoutOptions> = {}): ReadoutHandle
{
    return createReadout("ro-host", { label: "CPU", value: 72.456, unit: "%", locale: "en-US", ...options });
}

function part(name: string): HTMLElement
{
    return container.querySelector<HTMLElement>(`.readout-${name}`)!;
}

/** What a screen reader reads in the group, with hidden parts left out. */
function spoken(): string
{
    const read = (el: Element): string =>
    {
        if (el.getAttribute("aria-hidden") === "true" || (el as HTMLElement).hidden) { return ""; }
        if (el.getAttribute("role") === "status") { return ""; }

        return [...el.childNodes].map((n) => (n.nodeType === Node.TEXT_NODE ? n.textContent ?? ""
            : read(n as Element))).join(" ");
    };

    return read(container.querySelector(".readout")!).replace(/\s+/g, " ").trim();
}

function live(): string
{
    return container.querySelector("[aria-live]")?.textContent ?? "";
}

// ============================================================================
// FACTORY
// ============================================================================

describe("factory", () =>
{
    test("throws on a missing container and an empty label", () =>
    {
        expect(() => createReadout("nowhere", { label: "CPU" })).toThrow('container "nowhere"');
        expect(() => mount({ label: "" })).toThrow("options.label is required");
    });

    test("throws on an unknown quality, alert or layout, bad decimals and a value that is not finite", () =>
    {
        expect(() => mount({ quality: "old" as never })).toThrow('quality is "old"');
        expect(() => mount({ alert: "high" as never })).toThrow('alert is "high"');
        expect(() => mount({ layout: "grid" as never })).toThrow('layout is "grid"');
        expect(() => mount({ decimals: 1.5 })).toThrow("decimals is 1.5");
        expect(() => mount({ value: Number.NaN })).toThrow("value is NaN");
    });

    test("is a group named by its label, vertical by default", () =>
    {
        const h = mount();
        const root = h.getElement();

        expect(root.getAttribute("role")).toBe("group");
        expect(document.getElementById(root.getAttribute("aria-labelledby")!)!.textContent).toBe("CPU");
        expect(root.classList.contains("readout-vertical")).toBe(true);
    });
});

// ============================================================================
// VALUES (D2)
// ============================================================================

describe("values", () =>
{
    test("a number is formatted for the locale with up to two decimals, and a string is shown as given", () =>
    {
        const h = mount({ value: 12345.678 });
        expect(part("value").textContent).toBe("12,345.68");

        h.update({ value: "OK" });
        expect(part("value").textContent).toBe("OK");
    });

    test("decimals and locale fix the digits and the separators", () =>
    {
        mount({ value: 1234.5, decimals: 2, locale: "de-DE" });

        expect(part("value").textContent).toBe("1.234,50");
    });

    test("null shows a dash read as No value", () =>
    {
        mount({ value: null });

        expect(part("value").textContent).toBe("—No value");
        expect(spoken()).toBe("CPU No value %");
    });

    test("the target, the suggested value and the source are read with their words and the unit", () =>
    {
        mount({ value: 72, target: 80, suggested: 75, source: "node-4" });

        expect(spoken()).toBe("CPU 72 % Target 80 % Suggested 75 % node-4");
    });

    test("parts with no value are hidden", () =>
    {
        mount({ unit: undefined });

        for (const name of ["unit", "target", "suggested", "source", "status"])
        {
            expect(part(name).hidden).toBe(true);
        }
    });
});

// ============================================================================
// QUALITY (D3) AND ALERT (D4)
// ============================================================================

describe("quality and alert", () =>
{
    test("each quality other than good adds a word and a class", () =>
    {
        const h = mount({ value: 72 });

        expect(part("status").hidden).toBe(true);

        for (const [quality, word] of [["stale", "Stale"], ["estimated", "Estimated"], ["invalid", "Invalid"]] as const)
        {
            h.update({ quality });
            expect(part("status").textContent).toBe(word);
            expect(h.getElement().classList.contains(`readout-${quality}`)).toBe(true);
        }
    });

    test("an estimate has a tilde that a screen reader skips", () =>
    {
        mount({ value: 72, quality: "estimated" });

        expect(part("value").textContent).toBe("~72");
        expect(spoken()).toBe("CPU 72 % Estimated");
    });

    test("an alert adds its word beside a quality", () =>
    {
        const h = mount({ value: 99, quality: "stale", alert: "critical" });

        expect(spoken()).toBe("CPU 99 % Stale Critical");
        expect(h.getElement().classList.contains("readout-alert-critical")).toBe(true);
    });

    test("labels translate the words", () =>
    {
        mount({ value: null, target: 80, quality: "stale",
            labels: { target: "Ziel", stale: "Veraltet", noValue: "Kein Wert" } });

        expect(spoken()).toBe("CPU Kein Wert % Ziel 80 % Veraltet");
    });
});

// ============================================================================
// ANNOUNCEMENTS (D5)
// ============================================================================

describe("announcements", () =>
{
    test("a change into an alert is announced, and a change of value is not", () =>
    {
        const h = mount();

        h.update({ value: 80 });
        expect(live()).toBe("");

        h.update({ alert: "warning" });
        expect(live()).toBe("CPU: Warning");

        h.update({ alert: "critical" });
        expect(live()).toBe("CPU: Critical");

        h.update({ alert: "none", value: 50 });
        expect(live()).toBe("CPU: Critical");
    });

    test("announceAlerts false leaves out the live region", () =>
    {
        const h = mount({ announceAlerts: false });

        h.update({ alert: "critical" });

        expect(container.querySelector("[aria-live]")).toBeNull();
    });
});

// ============================================================================
// HANDLE (D8)
// ============================================================================

describe("handle", () =>
{
    test("update changes parts of the reading, and getReading returns all of it", () =>
    {
        const h = mount({ value: 1, source: "a" });

        h.update({ value: 2, target: 5 });

        expect(h.getReading()).toEqual({ value: 2, unit: "%", source: "a", target: 5, suggested: undefined,
            quality: "good", alert: "none" });
        expect(() => h.update({ quality: "bad" as never })).toThrow('quality is "bad"');
    });

    test("a value set to undefined is no value", () =>
    {
        const h = mount();

        h.update({ value: undefined });

        expect(h.getReading().value).toBeNull();
    });

    test("destroy removes the readout, and a second destroy does nothing", () =>
    {
        const h = mount();
        const probe = destroyProbe();

        h.destroy();
        const first = probe.total();
        h.destroy();
        h.update({ value: 3 });

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        expect(container.children.length).toBe(0);
        probe.restore();
    });
});
