/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */

/**
 * Tests: UptimeBar (specs/uptimebar.prd.md). The hover card is the real
 * HoverCard.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import "../hovercard/hovercard";
import { createUptimeBar } from "./uptimebar";
import type { UptimeBarHandle, UptimeBarOptions, UptimeSegment } from "./uptimebar";

// ============================================================================
// HELPERS
// ============================================================================

function day(n: number): Date
{
    return new Date(Date.UTC(2026, 2, 10 + n));
}

const WEEK: UptimeSegment[] = [
    { start: day(0), status: "operational", availability: 100 },
    { start: day(1), status: "operational", availability: 100 },
    { start: day(2), status: "degraded", availability: 98, incidents: ["Slow logins"] },
    { start: day(3), status: "down", availability: 90, incidents: ["Database failover", "DNS"] },
    { start: day(4), status: "maintenance", availability: 100 },
    { start: day(5), status: "unknown" },
    { start: day(6), status: "operational", availability: 100 },
];

let container: HTMLDivElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "ub-host";
    document.body.appendChild(container);
});

afterEach(() =>
{
    vi.restoreAllMocks();
    container.remove();
    document.querySelectorAll(".hovercard").forEach((el) => el.remove());
});

function mount(options: Partial<UptimeBarOptions> = {}): UptimeBarHandle
{
    return createUptimeBar("ub-host", { label: "API", segments: WEEK, locale: "en-US", ...options });
}

function segs(): HTMLElement[]
{
    return [...container.querySelectorAll<HTMLElement>(".uptimebar-seg")];
}

function key(name: string): void
{
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true,
        cancelable: true }));
}

// ============================================================================
// FACTORY
// ============================================================================

describe("factory", () =>
{
    test("throws on a missing container, an empty label and a bad segment", () =>
    {
        expect(() => createUptimeBar("nowhere", { label: "API", segments: [] })).toThrow('container "nowhere"');
        expect(() => mount({ label: "" })).toThrow("options.label is required");
        expect(() => createUptimeBar("ub-host", { label: "API" } as never)).toThrow("segments is required");
        expect(() => mount({ segments: [{ start: "2026-03-10" as never, status: "operational" }] }))
            .toThrow("segments[0].start is 2026-03-10");
        expect(() => mount({ segments: [{ start: day(0), status: "up" as never }] }))
            .toThrow('segments[0].status is "up"');
        expect(() => mount({ segments: [{ start: day(0), status: "down", availability: 101 }] }))
            .toThrow("segments[0].availability is 101");
    });

    test("throws on a bad overall, period or decimals", () =>
    {
        expect(() => mount({ overall: -1 })).toThrow("overall is -1");
        expect(() => mount({ period: "week" as never })).toThrow('period is "week"');
        expect(() => mount({ decimals: 9 })).toThrow("decimals is 9");
    });

    test("throws when HoverCard is not loaded", () =>
    {
        const create = window.createHoverCard;
        window.createHoverCard = undefined;

        try
        {
            expect(() => mount()).toThrow("Load components/hovercard/hovercard.js");
        }
        finally
        {
            window.createHoverCard = create;
        }
    });
});

// ============================================================================
// CONTENT (U2 to U6, U10)
// ============================================================================

describe("content", () =>
{
    test("the overall is the mean of the known availabilities, and names the group", () =>
    {
        const h = mount();

        expect(h.getOverall()).toBeCloseTo((100 + 100 + 98 + 90 + 100 + 100) / 6);
        expect(container.querySelector(".uptimebar-overall")!.textContent).toBe("98.00% uptime");
        expect(h.getElement().getAttribute("role")).toBe("group");
        expect(h.getElement().getAttribute("aria-label")).toBe("API, 98.00% uptime");
    });

    test("a given overall wins, with its decimals", () =>
    {
        mount({ overall: 99.951, decimals: 1 });

        expect(container.querySelector(".uptimebar-overall")!.textContent).toBe("100.0% uptime");
    });

    test("each segment has its status class and is named by date, status, availability and incidents", () =>
    {
        mount();

        expect(segs().map((s) => s.className.replace("uptimebar-seg uptimebar-", ""))).toEqual(
            ["operational", "operational", "degraded", "down", "maintenance", "unknown", "operational"]);
        expect(segs()[2].getAttribute("aria-label")).toBe("Mar 12, 2026, Degraded, 98.00%, 1 incident");
        expect(segs()[3].getAttribute("aria-label")).toBe("Mar 13, 2026, Down, 90.00%, 2 incidents");
        expect(segs()[5].getAttribute("aria-label")).toBe("Mar 15, 2026, No data");
        expect(segs()[0].getAttribute("role")).toBe("button");
    });

    test("the ends show the first and last dates, or days ago and Today when the last is today", () =>
    {
        const h = mount();

        expect(container.querySelector(".uptimebar-foot")!.textContent).toBe("Mar 10, 2026Mar 16, 2026");

        const today = new Date();
        h.setSegments([{ start: new Date(today.getTime() - 89 * 86_400_000), status: "operational" },
            { start: today, status: "operational" }]);

        expect(container.querySelector(".uptimebar-foot")!.textContent).toBe("90 days agoToday");
    });

    test("labels translate the words", () =>
    {
        mount({ labels: { degraded: "Beeinträchtigt", uptime: "Verfügbarkeit", incident: "Vorfall" } });

        expect(segs()[2].getAttribute("aria-label")).toBe("Mar 12, 2026, Beeinträchtigt, 98.00%, 1 Vorfall");
        expect(container.querySelector(".uptimebar-overall")!.textContent).toBe("98.00% Verfügbarkeit");
    });
});

// ============================================================================
// KEYS AND SELECTION (U6, U8)
// ============================================================================

describe("keys and selection", () =>
{
    test("the bar is one tab stop, and the arrows, Home and End move it", () =>
    {
        const h = mount();

        expect(segs().filter((s) => s.tabIndex === 0)).toEqual([segs()[0]]);

        h.focus();
        key("ArrowRight");
        key("ArrowRight");
        expect(document.activeElement).toBe(segs()[2]);
        expect(segs().filter((s) => s.tabIndex === 0)).toEqual([segs()[2]]);

        key("End");
        expect(document.activeElement).toBe(segs()[6]);
        key("ArrowRight");
        expect(document.activeElement).toBe(segs()[6]);
        key("Home");
        expect(document.activeElement).toBe(segs()[0]);
    });

    test("Enter and a click select a segment, through onSelect and the select event", () =>
    {
        const onSelect = vi.fn();
        const h = mount({ onSelect });
        const events = vi.fn();
        h.on("select", events);

        h.focus();
        key("ArrowRight");
        key("Enter");
        segs()[3].click();

        expect(onSelect.mock.calls.map(([s]) => s.status)).toEqual(["operational", "down"]);
        expect(events.mock.calls[1][0]).toEqual(WEEK[3]);
        expect(document.activeElement).toBe(segs()[3]);
    });

    test("a keydown with no key is ignored", () =>
    {
        const h = mount();
        h.focus();
        const e = new KeyboardEvent("keydown", { bubbles: true });
        Object.defineProperty(e, "key", { value: undefined });

        document.activeElement!.dispatchEvent(e);
        key("ArrowRight");

        expect(document.activeElement).toBe(segs()[1]);
    });
});

// ============================================================================
// HOVER CARD (U7)
// ============================================================================

describe("hover card", () =>
{
    test("a pointer over a segment opens one shared card with its date, status, availability and incidents", () =>
    {
        vi.useFakeTimers();
        mount();

        segs()[3].dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
        vi.advanceTimersByTime(1000);

        const card = document.querySelector<HTMLElement>(".hovercard")!;
        expect(card.textContent).toContain("Mar 13, 2026");
        expect(card.textContent).toContain("Down");
        expect(card.textContent).toContain("90.00%");
        expect(card.textContent).toContain("Database failover");
        expect(document.querySelectorAll(".hovercard").length).toBe(1);
        vi.useRealTimers();
    });
});

// ============================================================================
// NARROW (U9)
// ============================================================================

describe("narrow", () =>
{
    test("a bar too narrow for every segment joins neighbors: worst status, mean availability, all incidents", () =>
    {
        vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(18);
        const onSelect = vi.fn();
        const h = mount({ onSelect });

        h.setSegments(WEEK);

        // 18 px fits 4 segments of 3 px with 2 px gaps, so the 7 days join in pairs.
        expect(segs().length).toBe(4);
        expect(segs()[1].className).toBe("uptimebar-seg uptimebar-down");
        expect(segs()[1].getAttribute("aria-label")).toBe("Mar 12, 2026 – Mar 13, 2026, Down, 94.00%, 3 incidents");
        expect(segs()[2].className).toBe("uptimebar-seg uptimebar-maintenance");

        segs()[1].click();
        expect(onSelect.mock.calls[0][0]).toEqual({ start: WEEK[2].start, status: "down", availability: 94,
            incidents: ["Slow logins", "Database failover", "DNS"] });
    });
});

// ============================================================================
// SURFACE CONTRACT (U11)
// ============================================================================

describe("surface", () =>
{
    test("setSegments replaces the segments and the overall", () =>
    {
        const h = mount();

        h.setSegments(WEEK.slice(0, 2), 99.5);

        expect(segs().length).toBe(2);
        expect(h.getOverall()).toBe(99.5);
        expect(() => h.setSegments([{ start: day(0), status: "nope" as never }])).toThrow('status is "nope"');
    });

    test("the state is empty, setData throws, and an unknown channel throws", () =>
    {
        const h = mount();

        h.setState({ x: 1 });
        expect(h.getState()).toEqual({});
        expect(() => h.setData("segments", [])).toThrow("UptimeBar has no data slots");
        expect(() => h.on("click", () => undefined)).toThrow('the only channel is "select"');
    });

    test("destroy removes the bar and its card, and a second destroy does nothing", () =>
    {
        const h = mount();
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
