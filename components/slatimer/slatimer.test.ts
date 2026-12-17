/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-17
 */

/**
 * Tests: SlaTimer (specs/slatimer.prd.md). The clock is Vitest's fake clock.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import { createSlaTimer } from "./slatimer";
import type { SlaBusinessHours, SlaTimerHandle, SlaTimerItem, SlaTimerOptions } from "./slatimer";

// ============================================================================
// HELPERS
// ============================================================================

const MIN = 60_000;
const HOUR = 3_600_000;

/** Tuesday 10 March 2026, 10:00 UTC. */
const NOW = Date.UTC(2026, 2, 10, 10, 0, 0);

function at(ms: number): Date
{
    return new Date(NOW + ms);
}

const LONDON: SlaBusinessHours = { timeZone: "Europe/London" };

let container: HTMLDivElement;

beforeEach(() =>
{
    vi.useFakeTimers({ now: NOW });
    container = document.createElement("div");
    container.id = "sla-host";
    document.body.appendChild(container);
});

afterEach(() =>
{
    vi.useRealTimers();
    vi.restoreAllMocks();
    container.remove();
});

function mount(timers: SlaTimerItem[], options: Partial<SlaTimerOptions> = {}): SlaTimerHandle
{
    return createSlaTimer("sla-host", { timers, locale: "en-US", ...options });
}

function item(id = "a"): HTMLElement
{
    const el = container.querySelector<HTMLElement>(`.slatimer-item:nth-child(${id === "a" ? 1 : 2})`);

    if (!el) { throw new Error(`no timer ${id}`); }

    return el;
}

function shortText(el: HTMLElement): string
{
    return el.querySelector(".slatimer-time")!.textContent ?? "";
}

function longText(el: HTMLElement): string
{
    return el.querySelector(".visually-hidden")!.textContent ?? "";
}

function live(): string
{
    return container.querySelector(".slatimer > .visually-hidden")!.textContent ?? "";
}

// ============================================================================
// CHECKS
// ============================================================================

describe("option checks", () =>
{
    const base: SlaTimerItem = { id: "a", label: "First response", start: at(0), due: at(HOUR) };

    test("a missing container throws", () =>
    {
        expect(() => createSlaTimer("nowhere", { timers: [base] })).toThrow('container "nowhere" was not found');
    });

    test.each([
        ["no timers", undefined, "timers is required"],
        ["no id", [{ ...base, id: "" }], "timers[0].id is required"],
        ["no label", [{ ...base, label: " " }], "timers[0].label is required"],
        ["a shared id", [base, { ...base }], 'two timers have the id "a"'],
        ["a bad start", [{ ...base, start: new Date("nope") }], "timers[0].start is Invalid Date"],
        ["a string due", [{ ...base, due: "2026-03-10" }], "timers[0].due is 2026-03-10"],
        ["a due before its start", [{ ...base, due: at(-MIN) }], "due is before its start"],
        ["an unknown show", [{ ...base, show: "both" }], 'show is "both"'],
        ["remaining without a due", [{ id: "a", label: "Open", start: at(0), show: "remaining" }],
            'show is "remaining" without a due time'],
        ["a negative warnBefore", [{ ...base, warnBefore: -1 }], "warnBefore is -1"],
    ])("%s throws", (_name, timers, message) =>
    {
        expect(() => mount(timers as SlaTimerItem[])).toThrow(message);
    });

    test("an unknown layout throws", () =>
    {
        expect(() => mount([base], { layout: "grid" as "inline" })).toThrow('layout is "grid"');
    });

    test.each([
        ["no time zone", { timeZone: "" }, "timeZone is required"],
        ["an unknown time zone", { timeZone: "Mars/Olympus" }, 'timeZone is "Mars/Olympus"'],
        ["no days", { ...LONDON, days: [] }, "pass at least one day"],
        ["a day of 7", { ...LONDON, days: [1, 7] }, "pass at least one day"],
        ["a bad start time", { ...LONDON, start: "9am" }, 'start is "9am"'],
        ["an end before the start", { ...LONDON, start: "17:00", end: "09:00" }, "the end is not after the start"],
        ["a bad holiday", { ...LONDON, holidays: ["25/12/2026"] }, "holidays must be dates"],
    ])("business hours with %s throw", (_name, hours, message) =>
    {
        expect(() => mount([base], { businessHours: hours as SlaBusinessHours })).toThrow(message);
    });
});

// ============================================================================
// STATES
// ============================================================================

describe("states", () =>
{
    test("a countdown is within, then warning, then breached, each with its word and icon", () =>
    {
        const h = mount([{ id: "a", label: "First response", start: at(0), due: at(HOUR), warnBefore: 10 }]);

        expect(h.getTimerState("a").state).toBe("within");
        expect(item().dataset.state).toBe("within");
        expect(item().querySelector(".slatimer-state")!.textContent).toBe("");

        vi.advanceTimersByTime(50 * MIN);
        expect(item().dataset.state).toBe("warning");
        expect(item().querySelector(".slatimer-state")!.textContent).toBe("Warning");
        expect(item().querySelector(".slatimer-icon")!.classList.contains("bi-exclamation-triangle-fill")).toBe(true);

        vi.advanceTimersByTime(10 * MIN);
        expect(item().dataset.state).toBe("breached");
        expect(item().querySelector(".slatimer-state")!.textContent).toBe("Breached");
    });

    test("without warnBefore, the warning starts with a quarter of the span left", () =>
    {
        const h = mount([{ id: "a", label: "Resolution", start: at(0), due: at(4 * HOUR) }]);

        vi.advanceTimersByTime(3 * HOUR - 1000);
        expect(h.getTimerState("a").state).toBe("within");
        vi.advanceTimersByTime(1000);
        expect(h.getTimerState("a").state).toBe("warning");
    });

    test("a pause holds the clock and the state is paused", () =>
    {
        const h = mount([{ id: "a", label: "Resolution", start: at(0), due: at(4 * HOUR), pausedAt: at(HOUR) }]);

        vi.advanceTimersByTime(2 * HOUR);

        expect(h.getTimerState("a")).toEqual({ state: "paused", ms: 3 * HOUR, outsideHours: false });
        expect(shortText(item())).toBe("3h left");
        expect(item().querySelector(".slatimer-state")!.textContent).toBe("Paused");
    });

    test("a pause after the due time stays breached", () =>
    {
        const h = mount([{ id: "a", label: "Resolution", start: at(-2 * HOUR), due: at(-HOUR), pausedAt: at(-MIN) }]);

        expect(h.getTimerState("a").state).toBe("breached");
    });

    test("a stop before the due time is met, and a stop after it stays breached", () =>
    {
        const h = mount([
            { id: "a", label: "First response", start: at(-HOUR), due: at(HOUR), stoppedAt: at(-30 * MIN) },
            { id: "b", label: "Resolution", start: at(-3 * HOUR), due: at(-HOUR), stoppedAt: at(-30 * MIN) },
        ]);

        expect(h.getTimerState("a")).toEqual({ state: "met", ms: 90 * MIN, outsideHours: false });
        expect(h.getTimerState("b")).toEqual({ state: "breached", ms: -30 * MIN, outsideHours: false });
        expect(item("b").querySelector(".slatimer-state")!.textContent).toBe("Breached");
    });

    test("without a due time a timer is running, and stopped when it ends", () =>
    {
        const h = mount([
            { id: "a", label: "Elapsed", start: at(-HOUR) },
            { id: "b", label: "Call", start: at(-HOUR), stoppedAt: at(-20 * MIN) },
        ]);

        expect(h.getTimerState("a")).toEqual({ state: "running", ms: HOUR, outsideHours: false });
        expect(h.getTimerState("b")).toEqual({ state: "stopped", ms: 40 * MIN, outsideHours: false });
        expect(item("a").querySelector(".slatimer-state")!.textContent).toBe("");
        expect(item("b").querySelector(".slatimer-state")!.textContent).toBe("Stopped");
    });

    test("show elapsed counts up while the state still follows the due time", () =>
    {
        const h = mount([{ id: "a", label: "Since update", start: at(-25 * MIN), due: at(5 * MIN), show: "elapsed" }]);

        expect(h.getTimerState("a")).toEqual({ state: "warning", ms: 25 * MIN, outsideHours: false });
        expect(shortText(item())).toBe("25m");
    });
});

// ============================================================================
// TEXT
// ============================================================================

describe("the time text", () =>
{
    test.each([
        [2 * HOUR + 14 * MIN, "2h 14m left", "2 hours, 14 minutes left"],
        [14 * MIN + 5000, "14m 5s left", "14 minutes, 5 seconds left"],
        [3 * 24 * HOUR + 4 * HOUR, "3d 4h left", "3 days, 4 hours left"],
        [2 * HOUR, "2h left", "2 hours left"],
        [45_000, "45s left", "45 seconds left"],
    ])("%d ms left reads as %s", (left, short, long) =>
    {
        mount([{ id: "a", label: "Target", start: at(0), due: at(left) }]);

        expect(shortText(item())).toBe(short);
        expect(longText(item())).toBe(long);
    });

    test("an overdue countdown reads as overdue", () =>
    {
        mount([{ id: "a", label: "Target", start: at(-2 * HOUR), due: at(-35 * MIN) }]);

        expect(shortText(item())).toBe("35m overdue");
        expect(longText(item())).toBe("35 minutes overdue");
    });

    test("the short time is hidden from a screen reader, and each timer is a named timer", () =>
    {
        mount([{ id: "a", label: "Target", start: at(0), due: at(HOUR) }]);
        const el = item();
        const labelId = el.getAttribute("aria-labelledby")!;

        expect(el.getAttribute("role")).toBe("timer");
        expect(el.dataset.id).toBe("a");
        expect(document.getElementById(labelId)!.textContent).toBe("Target");
        expect(el.querySelector(".slatimer-time")!.getAttribute("aria-hidden")).toBe("true");
    });

    test("the labels translate the words", () =>
    {
        mount([{ id: "a", label: "Ziel", start: at(0), due: at(HOUR), warnBefore: 90 }],
            { labels: { left: "noch {time}", warning: "Warnung" }, locale: "de-DE" });

        expect(longText(item())).toBe("noch 1 Stunde");
        expect(item().querySelector(".slatimer-state")!.textContent).toBe("Warnung");
    });

    test("the tick changes the text once a second", () =>
    {
        mount([{ id: "a", label: "Target", start: at(0), due: at(MIN) }]);

        expect(shortText(item())).toBe("1m left");
        vi.advanceTimersByTime(1000);
        expect(shortText(item())).toBe("59s left");
    });

    test("coming back from the background ticks at once", () =>
    {
        mount([{ id: "a", label: "Target", start: at(0), due: at(HOUR) }]);

        vi.setSystemTime(NOW + 30 * MIN);
        document.dispatchEvent(new Event("visibilitychange"));

        expect(shortText(item())).toBe("30m left");
    });
});

// ============================================================================
// BUSINESS TIME
// ============================================================================

describe("business time", () =>
{
    test("a night is not counted", () =>
    {
        // Tuesday 16:30 to Wednesday 09:30 in London (GMT in March) is 30 minutes and 30 minutes.
        const start = new Date(Date.UTC(2026, 2, 10, 16, 30));
        vi.setSystemTime(Date.UTC(2026, 2, 11, 9, 30));
        const h = mount([{ id: "a", label: "Open", start }], { businessHours: LONDON });

        expect(h.getTimerState("a").ms).toBe(HOUR);
    });

    test("a weekend and the change to summer time are counted correctly", () =>
    {
        // Friday 27 March 16:00 GMT to Monday 30 March 10:00 BST, after the clocks go forward on the Sunday.
        const start = new Date(Date.UTC(2026, 2, 27, 16, 0));
        vi.setSystemTime(Date.UTC(2026, 2, 30, 9, 0));
        const h = mount([{ id: "a", label: "Open", start }], { businessHours: LONDON });

        expect(h.getTimerState("a").ms).toBe(2 * HOUR);
    });

    test("a holiday is not counted", () =>
    {
        const start = new Date(Date.UTC(2026, 2, 27, 16, 0));
        vi.setSystemTime(Date.UTC(2026, 2, 30, 9, 0));
        const h = mount([{ id: "a", label: "Open", start }],
            { businessHours: { ...LONDON, holidays: ["2026-03-30"] } });

        expect(h.getTimerState("a").ms).toBe(HOUR);
    });

    test("other days and hours are counted from their own opening", () =>
    {
        // Saturday 10:00 to 14:00 in New York (EDT, UTC-4, on 28 March).
        const start = new Date(Date.UTC(2026, 2, 28, 13, 0));
        vi.setSystemTime(Date.UTC(2026, 2, 28, 18, 0));
        const h = mount([{ id: "a", label: "Open", start }],
            { businessHours: { timeZone: "America/New_York", days: [6], start: "10:00", end: "14:00" } });

        expect(h.getTimerState("a").ms).toBe(4 * HOUR);
    });

    test("outside the hours the clock waits, says so, and does not change state", () =>
    {
        // Tuesday 16:50 GMT, due Wednesday 09:30: 10 and 30 minutes of business time are left.
        vi.setSystemTime(Date.UTC(2026, 2, 10, 16, 50));
        const onStateChange = vi.fn();
        const h = mount([{ id: "a", label: "Reply", start: at(0), due: new Date(Date.UTC(2026, 2, 11, 9, 30)),
            warnBefore: 15 }], { businessHours: LONDON, onStateChange });

        expect(h.getTimerState("a")).toEqual({ state: "within", ms: 40 * MIN, outsideHours: false });

        vi.advanceTimersByTime(20 * MIN);

        expect(h.getTimerState("a")).toEqual({ state: "within", ms: 30 * MIN, outsideHours: true });
        expect(item().querySelector(".slatimer-note")!.textContent).toBe("Outside hours");
        expect(item().classList.contains("slatimer-outside")).toBe(true);
        expect(onStateChange).not.toHaveBeenCalled();
    });

    test("a due time just after a closed night is not breached early", () =>
    {
        // Friday 18:00 GMT, due Monday 09:00 GMT: no business time is left, and the due time has not come.
        vi.setSystemTime(Date.UTC(2026, 2, 20, 18, 0));
        const h = mount([{ id: "a", label: "Reply", start: new Date(Date.UTC(2026, 2, 20, 12, 0)),
            due: new Date(Date.UTC(2026, 2, 23, 9, 0)) }], { businessHours: LONDON });

        expect(h.getTimerState("a").state).toBe("warning");
        expect(h.getTimerState("a").ms).toBe(0);
    });
});

// ============================================================================
// CHANGES
// ============================================================================

describe("state changes", () =>
{
    test("a change into warning calls back, sends the event and is announced", () =>
    {
        const onStateChange = vi.fn();
        const h = mount([{ id: "a", label: "First response", start: at(0), due: at(HOUR), warnBefore: 30 }],
            { onStateChange });
        const heard = vi.fn();
        h.on("stateChange", heard);

        vi.advanceTimersByTime(30 * MIN);

        expect(onStateChange).toHaveBeenCalledWith({ id: "a", state: "warning", previous: "within" });
        expect(heard).toHaveBeenCalledWith({ id: "a", state: "warning", previous: "within" });
        expect(live()).toBe("First response: Warning, 30 minutes left");
    });

    test("a change of time alone is not announced", () =>
    {
        mount([{ id: "a", label: "Target", start: at(0), due: at(HOUR) }]);

        vi.advanceTimersByTime(5 * MIN);

        expect(live()).toBe("");
    });

    test("the state at creation is not a change", () =>
    {
        const onStateChange = vi.fn();
        mount([{ id: "a", label: "Target", start: at(-2 * HOUR), due: at(-HOUR) }], { onStateChange });

        vi.advanceTimersByTime(5000);

        expect(onStateChange).not.toHaveBeenCalled();
        expect(live()).toBe("");
    });

    test("setTimers sets a new starting point, so nothing is a change", () =>
    {
        const onStateChange = vi.fn();
        const h = mount([{ id: "a", label: "Target", start: at(0), due: at(HOUR) }], { onStateChange });

        h.setTimers([{ id: "a", label: "Target", start: at(-2 * HOUR), due: at(-HOUR) }]);
        vi.advanceTimersByTime(5000);

        expect(h.getTimerState("a").state).toBe("breached");
        expect(onStateChange).not.toHaveBeenCalled();
    });

    test("an update that stops the timer in time is met, and is reported", () =>
    {
        const onStateChange = vi.fn();
        const h = mount([{ id: "a", label: "First response", start: at(0), due: at(HOUR) }], { onStateChange });

        vi.advanceTimersByTime(20 * MIN);
        h.update("a", { stoppedAt: new Date(Date.now()) });

        expect(onStateChange).toHaveBeenCalledWith({ id: "a", state: "met", previous: "within" });
        expect(live()).toBe("First response: Met, 40 minutes left");
    });

    test("an update changes the label, and an unknown id throws", () =>
    {
        const h = mount([{ id: "a", label: "Target", start: at(0), due: at(HOUR) }]);

        h.update("a", { label: "Resolution" });

        expect(item().querySelector(".slatimer-label")!.textContent).toBe("Resolution");
        expect(() => h.update("b", { label: "x" })).toThrow('update("b"): no timer has that id. The ids are a.');
        expect(() => h.getTimerState("b")).toThrow('getTimerState("b"): no timer has that id');
        expect(() => h.update("a", { due: at(-HOUR) })).toThrow("due is before its start");
    });
});

// ============================================================================
// LAYOUT AND SURFACE
// ============================================================================

describe("layout and surface", () =>
{
    test("inline is the default, stacked is a class, and the group is named", () =>
    {
        const h = mount([{ id: "a", label: "Target", start: at(0) }], { layout: "stacked", label: "Service targets" });

        expect(h.getElement().classList.contains("slatimer-stacked")).toBe(true);
        expect(h.getElement().getAttribute("role")).toBe("group");
        expect(h.getElement().getAttribute("aria-label")).toBe("Service targets");
        h.destroy();

        expect(mount([{ id: "a", label: "Target", start: at(0) }]).getElement().classList
            .contains("slatimer-inline")).toBe(true);
    });

    test("the state is empty, setData throws, an unknown channel throws, and on returns an unsubscribe", () =>
    {
        const h = mount([{ id: "a", label: "Target", start: at(0), due: at(HOUR), warnBefore: 59 }]);
        const heard = vi.fn();
        const off = h.on("stateChange", heard);

        off();
        vi.advanceTimersByTime(2 * MIN);

        expect(heard).not.toHaveBeenCalled();
        expect(h.getState()).toEqual({});
        expect(() => h.setData("timers", [])).toThrow("SlaTimer has no data slots");
        expect(() => h.on("tick", () => undefined)).toThrow('the only channel is "stateChange"');
    });

    test("destroy stops the tick and removes the listener, and a second destroy does nothing", () =>
    {
        const onStateChange = vi.fn();
        const h = mount([{ id: "a", label: "Target", start: at(0), due: at(HOUR), warnBefore: 30 }],
            { onStateChange });
        const probe = destroyProbe();

        h.destroy();
        const first = probe.total();
        h.destroy();
        vi.advanceTimersByTime(HOUR);
        document.dispatchEvent(new Event("visibilitychange"));

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        expect(container.children.length).toBe(0);
        expect(onStateChange).not.toHaveBeenCalled();
        probe.restore();
    });
});
