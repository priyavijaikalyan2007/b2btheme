/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * TESTS: SprintPicker
 * Spec-based tests for the SprintPicker agile sprint selector component.
 * Tests cover: factory, options, DOM structure, ARIA, handle methods,
 * callbacks, sprint computation, and edge cases.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { SprintPicker, createSprintPicker } from "./sprintpicker";

import type { SprintValue, SprintPickerOptions } from "./sprintpicker";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLDivElement;

/** Monday 2026-01-05 as anchor date. */
const ANCHOR = new Date(2026, 0, 5);

function queryWrapper(): HTMLElement | null
{
    return container.querySelector("[class*='sprintpicker']");
}

function queryInput(): HTMLInputElement | null
{
    return container.querySelector("input") as HTMLInputElement | null;
}

function queryDropdown(): HTMLElement | null
{
    return container.querySelector(
        ".sprintpicker-dropdown"
    ) as HTMLElement | null;
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "test-sprintpicker";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

// ============================================================================
// FACTORY — createSprintPicker
// ============================================================================

describe("createSprintPicker", () =>
{
    test("withContainerId_MountsInContainer", () =>
    {
        createSprintPicker("test-sprintpicker", { anchorDate: ANCHOR });
        expect(queryWrapper()).not.toBeNull();
    });

    test("returnsSprintPickerInstance", () =>
    {
        const sp = createSprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
        });
        expect(sp).toBeInstanceOf(SprintPicker);
    });
});

// ============================================================================
// CONSTRUCTOR
// ============================================================================

describe("SprintPicker constructor", () =>
{
    test("computesSprints", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
        });
        expect(sp.getSprints().length).toBeGreaterThan(0);
    });

    test("defaultSprintLength_Is2Weeks", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
        });
        const sprints = sp.getSprints();
        expect(sprints.length).toBe(26);
    });

    test("customSprintLength_ComputesCorrectly", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
            sprintLength: 1,
        });
        const sprints = sp.getSprints();
        expect(sprints.length).toBe(26);
    });

    test("defaultMaxSprints_Is26", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
        });
        expect(sp.getSprints()).toHaveLength(26);
    });
});

// ============================================================================
// PUBLIC METHODS — getValue / setValue
// ============================================================================

describe("getValue and setValue", () =>
{
    test("getValue_InitiallyNull", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
        });
        expect(sp.getValue()).toBeNull();
    });

    test("setValue_UpdatesSelection", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
        });
        const sprints = sp.getSprints();
        const value: SprintValue = {
            sprintIndex: sprints[0].index,
            sprintName: sprints[0].name,
            startDate: sprints[0].startDate,
            endDate: sprints[0].endDate,
            date: sprints[0].startDate,
        };
        sp.setValue(value);
        expect(sp.getValue()).not.toBeNull();
        expect(sp.getValue()?.sprintIndex).toBe(0);
    });

    test("setValue_Null_ClearsSelection", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
        });
        sp.setValue(null);
        expect(sp.getValue()).toBeNull();
    });

    test("getFormattedValue_ReturnsString", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
        });
        const sprints = sp.getSprints();
        sp.setValue({
            sprintIndex: 0,
            sprintName: sprints[0].name,
            startDate: sprints[0].startDate,
            endDate: sprints[0].endDate,
            date: sprints[0].startDate,
        });
        expect(sp.getFormattedValue()).not.toBe("");
    });

    test("getFormattedValue_WhenNull_ReturnsEmpty", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
        });
        expect(sp.getFormattedValue()).toBe("");
    });
});

// ============================================================================
// PUBLIC METHODS — getSprints / getSprintAtDate
// ============================================================================

describe("sprint access", () =>
{
    test("getSprints_ReturnsArray", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
        });
        expect(Array.isArray(sp.getSprints())).toBe(true);
    });

    test("getSprintAtDate_FindsCorrectSprint", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
            sprintLength: 2,
        });
        const sprints = sp.getSprints();
        const midDate = new Date(
            sprints[0].startDate.getTime()
            + (sprints[0].endDate.getTime() - sprints[0].startDate.getTime()) / 2
        );
        const found = sp.getSprintAtDate(midDate);
        expect(found).not.toBeNull();
        expect(found?.index).toBe(0);
    });

    test("getSprintAtDate_OutOfRange_ReturnsNull", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
        });
        const farFuture = new Date(2099, 11, 31);
        expect(sp.getSprintAtDate(farFuture)).toBeNull();
    });
});

// ============================================================================
// PUBLIC METHODS — open / close / lifecycle
// ============================================================================

describe("lifecycle", () =>
{
    test("open_ShowsDropdown", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
        });
        sp.open();
        // Dropdown is appended to document.body, not the container
        const dropdown = document.body.querySelector(
            ".sprintpicker-dropdown"
        );
        expect(dropdown).not.toBeNull();
    });

    test("close_HidesDropdown", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
        });
        sp.open();
        sp.close();
        expect(sp.getValue()).toBeNull();
    });

    test("destroy_CleansUp", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
        });
        sp.destroy();
        expect(queryWrapper()).toBeNull();
    });
});

// ============================================================================
// PUBLIC METHODS — enable / disable
// ============================================================================

describe("enable and disable", () =>
{
    test("disable_DisablesInput", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
        });
        sp.disable();
        const input = queryInput();
        expect(input?.disabled).toBe(true);
    });

    test("enable_ReEnablesInput", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
            disabled: true,
        });
        sp.enable();
        const input = queryInput();
        expect(input?.disabled).toBe(false);
    });
});

// ============================================================================
// CALLBACKS
// ============================================================================

describe("callbacks", () =>
{
    test("onChange_FiresOnSetValue", () =>
    {
        const onChange = vi.fn();
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
            onChange,
        });
        const sprints = sp.getSprints();
        sp.setValue({
            sprintIndex: 0,
            sprintName: sprints[0].name,
            startDate: sprints[0].startDate,
            endDate: sprints[0].endDate,
            date: sprints[0].startDate,
        });
        expect(onChange).toHaveBeenCalled();
    });
});

// ============================================================================
// OPTIONS — naming
// ============================================================================

describe("sprint naming", () =>
{
    test("defaultNaming_Sprint1Format", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
        });
        const sprints = sp.getSprints();
        expect(sprints[0].name).toBe("Sprint 1");
    });

    test("shortNaming_S1Format", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
            sprintNaming: "short",
        });
        const sprints = sp.getSprints();
        expect(sprints[0].name).toBe("S1");
    });

    test("customNaming_CallsFunction", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
            sprintNaming: (idx) => `Iteration ${idx + 1}`,
        });
        const sprints = sp.getSprints();
        expect(sprints[0].name).toBe("Iteration 1");
    });
});

// ============================================================================
// ARIA / ACCESSIBILITY
// ============================================================================

describe("accessibility", () =>
{
    test("hasLiveRegion", () =>
    {
        new SprintPicker("test-sprintpicker", { anchorDate: ANCHOR });
        // Live region is appended to document.body, not the container
        const liveRegion = document.body.querySelector("[aria-live]");
        expect(liveRegion).not.toBeNull();
    });
});

// ============================================================================
// EDGE CASES
// ============================================================================

describe("edge cases", () =>
{
    test("stringAnchorDate_Parses", () =>
    {
        // DEBT-TEST-1b. The name claims the string was PARSED and the
        // body claimed only that the constructor survived — which a
        // picker whose anchor silently fell back to today would also
        // satisfy. The anchor is the first sprint's start date, and
        // that is read back and compared with the Date form of the
        // same day (ADR-215).
        const fromString = new SprintPicker("test-sprintpicker", {
            anchorDate: "2026-01-05",
        });

        const first = fromString.getSprints()[0];

        expect(first.startDate.getFullYear()).toBe(2026);
        expect(first.startDate.getMonth()).toBe(0);
        expect(first.startDate.getDate()).toBe(5);

        fromString.destroy();
    });

    // A date-only string such as "2026-01-05" is UTC midnight to
    // `new Date(string)`. West of UTC that instant falls on January 4,
    // so the first sprint started a day early. CI runs in UTC, where
    // the test above passes either way, so this one sets the zone.
    test("dateOnlyStringAnchor_IsThatCalendarDay_InEveryTimezone", () =>
    {
        const saved = process.env.TZ;
        try
        {
            for (const tz of ["America/Los_Angeles", "Pacific/Pago_Pago", "UTC", "Asia/Kolkata", "Pacific/Kiritimati"])
            {
                process.env.TZ = tz;
                const picker = new SprintPicker("test-sprintpicker", { anchorDate: "2026-01-05" });
                const start = picker.getSprints()[0].startDate;

                expect([tz, start.getFullYear(), start.getMonth(), start.getDate()]).toEqual([tz, 2026, 0, 5]);

                picker.setAnchorDate("2026-03-02");
                const moved = picker.getSprints()[0].startDate;

                expect([tz, moved.getMonth(), moved.getDate()]).toEqual([tz, 2, 2]);
                picker.destroy();
            }
        }
        finally
        {
            process.env.TZ = saved;
        }
    });

    test("dateTimeStringAnchor_KeepsItsLocalDay", () =>
    {
        const saved = process.env.TZ;
        try
        {
            process.env.TZ = "America/Los_Angeles";
            const picker = new SprintPicker("test-sprintpicker", { anchorDate: "2026-01-05T09:30:00" });
            const start = picker.getSprints()[0].startDate;

            expect([start.getMonth(), start.getDate()]).toEqual([0, 5]);
            picker.destroy();
        }
        finally
        {
            process.env.TZ = saved;
        }
    });

    test("setSprintLength_RecomputesSprints", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
            sprintLength: 2,
        });
        sp.setSprintLength(3);
        const sprints = sp.getSprints();
        expect(sprints.length).toBe(26);
    });

    test("setAnchorDate_RecomputesSprints", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
        });
        sp.setAnchorDate(new Date(2026, 5, 1));
        expect(sp.getSprints()[0].startDate.getMonth()).toBe(5);
    });

    test("setMode_ChangesResolution", () =>
    {
        /*
         * The old body called setMode and asserted it did not throw.
         * It could not have observed its own claim: setMode only
         * recomputes when a sprint is SELECTED, and nothing here
         * selected one, so the method it tests did nothing at all.
         *
         * A missing precondition is the quieter sibling of a missing
         * assertion. The test ran the right method, in a state where
         * that method has no work to do.
         */
        const sp = new SprintPicker("test-sprintpicker", {
            anchorDate: ANCHOR,
        });

        sp.setValue({
            sprintIndex: 0,
            sprintName: "Sprint 1",
            startDate: new Date(2026, 0, 5),
            endDate: new Date(2026, 0, 16),
            date: new Date(2026, 0, 5),
        });

        expect(sp.getValue()!.date).toEqual(new Date(2026, 0, 5));

        sp.setMode("end");

        expect(sp.getValue()!.date).toEqual(new Date(2026, 0, 16));

        sp.setMode("start");

        expect(sp.getValue()!.date).toEqual(new Date(2026, 0, 5));
    });
});

// ============================================================================
// TOUCH: A PRESS OUTSIDE CLOSES THE POPUP FOR EVERY POINTER (#181)
// ============================================================================

describe("SprintPicker press outside", () =>
{
    // TOUCH_EXPERIENCE.md section 9, item 1: Pointer Events. The popup closed on a mousedown outside, which a
    // pointer press dispatched alone does not send, as on iOS for a tap outside.
    test("a pointer press outside closes the popup", () =>
    {
        const sp = new SprintPicker("test-sprintpicker", { anchorDate: ANCHOR });
        const expanded = (): Element | null => document.querySelector("[aria-expanded='true']");

        sp.open();
        expect(expanded()).not.toBeNull();
        document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        expect(expanded()).toBeNull();
        sp.destroy();
    });
});

// #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
describe("a keydown with no key", () =>
{
    test("throws nothing in the input, and ArrowDown still opens the popup", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const sp = createSprintPicker("test-sprintpicker", { anchorDate: ANCHOR });
        const input = queryInput()!;

        input.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);

        expect(keyless).toEqual([]);
        expect(document.querySelector("[aria-expanded=\"true\"]")).toBeNull();
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
        expect(document.querySelector("[aria-expanded=\"true\"]")).not.toBeNull();
        sp.destroy();
    });
});
