/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: SlaTimer / ConformanceGlue
 * 📜 PURPOSE: The mount fixture and the channel trigger for the conformance
 *    gate and A2UI G3: the first timer, given a due time an hour away and
 *    stopped now, is met, which sends "stateChange" whatever its state was.
 * 🔗 RELATES: [[SlaTimer]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker slatimer-conformance-glue

/** Minimal view of the handle, limited to what the trigger needs. */
interface SlaTimerLike
{
    getElement(): HTMLElement;
    update(id: string, partial: { due: Date; stoppedAt: Date }): void;
}

const HOUR = 3_600_000;

export const CONFORMANCE_GLUE =
{
    options: {
        label: "Service targets",
        timers: [
            { id: "first-response", label: "First response", start: new Date(Date.now() - HOUR),
                due: new Date(Date.now() + HOUR) },
        ],
    },

    // The sampler's strings are not a time zone or an "HH:MM" time, so the business hours are held fixed.
    heldProps: { businessHours: { timeZone: "Europe/London" } },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        if (channel !== "stateChange") { return false; }

        const timer = handle as unknown as SlaTimerLike;
        const id = timer.getElement().querySelector<HTMLElement>(".slatimer-item")?.dataset.id;

        if (id === undefined) { return false; }

        timer.update(id, { due: new Date(Date.now() + HOUR), stoppedAt: new Date() });

        return true;
    },
};
