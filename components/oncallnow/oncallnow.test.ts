/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-18
 */

/**
 * Tests: OnCallNow (specs/oncallschedule.prd.md C13 and C14). The chips are
 * PersonChip's. Now is 14:00 UTC on 10 March 2026.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import "../personchip/personchip";
import { createOnCallNow } from "./oncallnow";
import type { OnCallNowHandle, OnCallNowOptions, OnCallNowShift } from "./oncallnow";

// ============================================================================
// HELPERS
// ============================================================================

const MIN = 60_000;
const HOUR = 3_600_000;

function at(hour: number): Date
{
    return new Date(Date.UTC(2026, 2, 10, hour));
}

const ANA = { id: "u1", name: "Ana Diaz" };
const SAM = { id: "u2", name: "Sam Lee", email: "sam@example.com" };
const KIM = { id: "u3", name: "Kim Park" };

const SHIFTS: OnCallNowShift[] = [
    { person: SAM, start: at(17), end: at(23) },
    { person: ANA, start: at(9), end: at(17) },
];

let container: HTMLDivElement;

beforeEach(() =>
{
    vi.useFakeTimers({ now: at(14) });
    container = document.createElement("div");
    container.id = "now-host";
    document.body.appendChild(container);
});

afterEach(() =>
{
    vi.useRealTimers();
    container.remove();
});

function mount(options: Partial<OnCallNowOptions> = {}): OnCallNowHandle
{
    return createOnCallNow("now-host", { shifts: SHIFTS, timezone: "UTC", locale: "en-US", ...options });
}

function slot(name: "now" | "next"): HTMLElement | null
{
    return container.querySelector<HTMLElement>(`[data-slot="${name}"]`);
}

function live(): string
{
    return container.querySelector("[aria-live='polite']")!.textContent ?? "";
}

// ============================================================================
// CHECKS
// ============================================================================

describe("option checks", () =>
{
    test("a missing container throws", () =>
    {
        expect(() => createOnCallNow("nowhere", { shifts: [] })).toThrow('container "nowhere" was not found');
    });

    test.each([
        ["no shifts", { shifts: undefined }, "shifts must be a list"],
        ["shifts that are not a list", { shifts: "x" }, "shifts must be a list"],
        ["a person with no name", { shifts: [{ person: { id: "u1", name: "" }, start: at(1), end: at(2) }] },
            "shifts[0].person needs an id and a name"],
        ["a date that is not valid", { shifts: [{ person: ANA, start: new Date("x"), end: at(2) }] },
            "shifts[0] needs a valid start and end Date"],
        ["a shift that ends at its start", { shifts: [{ person: ANA, start: at(2), end: at(2) }] },
            "shifts[0] ends at or before its start"],
        ["an unknown zone", { timezone: "Mars/Base" }, 'timezone "Mars/Base" is not a known IANA zone'],
    ])("%s throws", (_name, options, message) =>
    {
        expect(() => mount(options as Partial<OnCallNowOptions>)).toThrow(message);
    });

    test("a page without PersonChip throws and names it", () =>
    {
        const chip = window.createPersonChip;

        window.createPersonChip = undefined;

        try
        {
            expect(() => mount()).toThrow("the panel needs createPersonChip");
        }
        finally
        {
            window.createPersonChip = chip;
        }
    });
});

// ============================================================================
// NOW AND NEXT (C13)
// ============================================================================

describe("now and next", () =>
{
    test("it shows the person on call now until the end, and the next person from the start", () =>
    {
        mount();

        expect(slot("now")!.dataset.person).toBe("u1");
        expect(slot("now")!.textContent).toContain("Ana Diaz");
        expect(slot("now")!.textContent).toContain("until Tue, Mar 10, 5:00 PM (in 3 hours)");
        expect(slot("next")!.dataset.person).toBe("u2");
        expect(slot("next")!.textContent).toContain("from Tue, Mar 10, 5:00 PM (in 3 hours)");
        expect(container.querySelector(".oncallnow-term")!.textContent).toBe("On call now");
    });

    test("the chip has no tooltip and takes no focus", () =>
    {
        mount();

        const chip = slot("next")!.querySelector<HTMLElement>(".personchip")!;

        expect(chip.hasAttribute("title")).toBe(false);
        expect(chip.hasAttribute("tabindex")).toBe(false);
    });

    test("with no shift now it says no one is on call until the next shift", () =>
    {
        mount({ shifts: [{ person: SAM, start: at(17), end: at(23) }] });

        expect(slot("now")!.classList.contains("oncallnow-gap")).toBe(true);
        expect(slot("now")!.textContent).toBe("No one on calluntil Tue, Mar 10, 5:00 PM (in 3 hours)");
        expect(slot("next")!.dataset.person).toBe("u2");
    });

    test("with no shift after now it leaves out Next", () =>
    {
        mount({ shifts: [{ person: ANA, start: at(9), end: at(17) }] });

        expect(slot("now")!.dataset.person).toBe("u1");
        expect(slot("next")).toBeNull();
    });

    test("with no shifts at all it says no one is on call, with no time", () =>
    {
        mount({ shifts: [] });

        expect(slot("now")!.textContent).toBe("No one on call");
        expect(slot("next")).toBeNull();
    });

    test("the time to the end counts in minutes under an hour and in days past two", () =>
    {
        mount({ shifts: [{ person: ANA, start: at(9), end: new Date(at(14).getTime() + 20 * MIN) },
            { person: SAM, start: new Date(at(14).getTime() + 3 * 24 * HOUR), end: at(23 + 72) }] });

        expect(slot("now")!.textContent).toContain("(in 20 minutes)");
        expect(slot("next")!.textContent).toContain("(in 3 days)");
    });

    test("each minute it picks again, and a change of person is announced", () =>
    {
        mount();
        expect(live()).toBe("");

        vi.advanceTimersByTime(3 * HOUR);

        expect(slot("now")!.dataset.person).toBe("u2");
        expect(slot("next")).toBeNull();
        expect(live()).toBe("On call now: Sam Lee");

        vi.advanceTimersByTime(6 * HOUR);

        expect(slot("now")!.textContent).toBe("No one on call");
        expect(live()).toBe("No one is on call now");
    });

    test("setShifts replaces the shifts, and a new person now is announced", () =>
    {
        const h = mount();

        h.setShifts([{ person: KIM, start: at(12), end: at(20) }]);

        expect(slot("now")!.dataset.person).toBe("u3");
        expect(live()).toBe("On call now: Kim Park");
        expect(() => h.setShifts([{ person: KIM, start: at(20), end: at(12) }])).toThrow("ends at or before");
    });

    test("the times are in the given zone and the words in the given labels", () =>
    {
        mount({ timezone: "America/New_York", labels: { now: "Now", until: "to {time}" } });

        expect(container.querySelector(".oncallnow-term")!.textContent).toBe("Now");
        expect(slot("now")!.textContent).toContain("to Tue, Mar 10, 1:00 PM");
    });
});

// ============================================================================
// SURFACE (C14)
// ============================================================================

describe("surface", () =>
{
    test("the label names the region and shows as its heading; without it the region has a name", () =>
    {
        mount({ label: "Payments primary" });

        const title = container.querySelector<HTMLElement>(".oncallnow-title")!;

        expect(title.textContent).toBe("Payments primary");
        expect(container.querySelector(".oncallnow")!.getAttribute("aria-labelledby")).toBe(title.id);

        container.replaceChildren();
        mount();

        expect(container.querySelector(".oncallnow")!.getAttribute("aria-label")).toBe("On call");
        expect(container.querySelector(".oncallnow-title")).toBeNull();
    });

    test("setData takes the shifts, any other slot throws, on warns, and the state is empty", () =>
    {
        const h = mount();

        h.setData("shifts", [{ person: KIM, start: at(12), end: at(20) }]);

        expect(slot("now")!.dataset.person).toBe("u3");
        expect(() => h.setData("people", [])).toThrow('the one slot is "shifts"');
        const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
        const off = h.on("change", () => undefined);

        expect(typeof off).toBe("function");
        expect(warn.mock.calls[0].join(" ")).toContain("OnCallNow sends no events");
        warn.mockRestore();
        expect(h.getState()).toEqual({});
    });

    test("destroy removes the panel, stops the refresh, and a second destroy does nothing", () =>
    {
        const h = mount();
        const probe = destroyProbe();

        h.destroy();
        const first = probe.total();
        h.destroy();
        vi.advanceTimersByTime(5 * MIN);

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        expect(container.children.length).toBe(0);
        probe.restore();
    });
});
