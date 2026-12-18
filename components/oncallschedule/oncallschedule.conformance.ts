/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: OnCallSchedule / ConformanceGlue
 * 📜 PURPOSE: The mount fixture and the channel triggers for the conformance
 *    gate and A2UI G3, in edit mode. Enter on the first bar sends "open",
 *    Add override sends "overrideRequest", a click on the first bar and
 *    Request swap send "swapRequest", and Next sends "rangeChange".
 * 🔗 RELATES: [[OnCallSchedule]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker oncallschedule-conformance-glue

/** Minimal view of the handle, limited to what the triggers need. */
interface OnCallScheduleLike
{
    getElement(): HTMLElement;
}

const ANA = { id: "u1", name: "Ana Diaz" };
const SAM = { id: "u2", name: "Sam Lee" };
const DATE = "2026-03-11T12:00:00.000Z";

const LAYERS = [{
    id: "primary", label: "Primary", shifts: [
        { id: "p1", person: ANA, start: "2026-03-09T00:00:00.000Z", end: "2026-03-12T00:00:00.000Z" },
        { id: "p2", person: SAM, start: "2026-03-12T00:00:00.000Z", end: "2026-03-16T00:00:00.000Z" },
    ],
}];

/** The layers with Date values, as a host passes them. */
function revived(layers: typeof LAYERS): unknown[]
{
    return layers.map((l) => ({ ...l, shifts: l.shifts.map((s) => ({ ...s, start: new Date(s.start),
        end: new Date(s.end) })) }));
}

function click(root: HTMLElement, selector: string): boolean
{
    const target = root.querySelector<HTMLElement>(selector);

    target?.click();

    return target !== null;
}

export const CONFORMANCE_GLUE =
{
    options: {
        label: "Payments", layers: revived(LAYERS), view: "week", date: new Date(DATE), timezone: "UTC",
        // An override and a swap are asked for only in edit mode.
        interactionMode: "edit",
    },

    // A shift's end must follow its start, which the sampler's one date cannot do. Held props travel as JSON,
    // so the dates are date-time strings, as an agent sends them.
    // The sampler knows real zones only for a prop named timezone, so the schedule's own zone is held too.
    heldProps: { layers: LAYERS, overrides: [], date: DATE, timezone: "UTC", scheduleTimezone: "Europe/London" },

    // The same for the A2UI fleet, which mounts the held and required props.
    eventProps: { interactionMode: "edit" },

    // Rewrites that agree with the mounted span, as an agent's do: a second layer, and an override.
    slotSamples: {
        layers: revived([...LAYERS, { id: "weekend", label: "Weekend", shifts: [
            { id: "w1", person: SAM, start: "2026-03-14T00:00:00.000Z", end: "2026-03-16T00:00:00.000Z" },
        ] }]),
        overrides: [{ id: "o1", person: SAM, start: new Date("2026-03-10T09:00:00.000Z"),
            end: new Date("2026-03-10T17:00:00.000Z") }],
    },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        const root = (handle as unknown as OnCallScheduleLike).getElement();
        const bar = root.querySelector<HTMLElement>(".gantt-bar");

        switch (channel)
        {
            case "open":
                bar?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
                return bar !== null;
            case "overrideRequest": return click(root, "[data-action=\"addOverride\"]");
            case "swapRequest":
                bar?.click();
                return bar !== null && click(root, "[data-action=\"requestSwap\"]");
            case "rangeChange": return click(root, "[data-action=\"next\"]");
            default: return false;
        }
    },
};
