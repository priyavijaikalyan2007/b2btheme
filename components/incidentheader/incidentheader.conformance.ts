/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: IncidentHeader / ConformanceGlue
 * 📜 PURPOSE: The mount fixture and the channel triggers for the conformance
 *    gate and A2UI G3: a new choice from the state's menu sends "change", and
 *    a press on the first button sends "action".
 * 🔗 RELATES: [[IncidentHeader]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker incidentheader-conformance-glue

/** Minimal view of the handle, limited to what the triggers need. */
interface IncidentHeaderLike
{
    getElement(): HTMLElement;
}

/**
 * The values are the sampler's first two strings, so a sampled state,
 * severity or priority names a choice.
 */
const STATES = [
    { value: "a", label: "Investigating", tone: "warning" },
    { value: "b", label: "Resolved", tone: "success" },
];
const SEVERITIES = [{ value: "a", label: "SEV1", tone: "danger" }, { value: "b", label: "SEV2", tone: "warning" }];
const PRIORITIES = [{ value: "a", label: "P1", tone: "danger" }, { value: "b", label: "P2", tone: "info" }];

export const CONFORMANCE_GLUE =
{
    options: {
        reference: "INC-7", title: "Checkout errors", state: "a", severity: "a", priority: "a",
        stateChoices: STATES, severityChoices: SEVERITIES, priorityChoices: PRIORITIES,
        startedAt: new Date(Date.now() - 3_600_000), services: ["Checkout"],
    },

    // A state, severity or priority must name one of its choices, so the choices are held fixed.
    heldProps: { stateChoices: STATES, severityChoices: SEVERITIES, priorityChoices: PRIORITIES },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        const root = (handle as unknown as IncidentHeaderLike).getElement();

        if (channel === "action")
        {
            const button = root.querySelector<HTMLElement>(".incidentheader-actions button");
            button?.click();

            return button !== null;
        }

        if (channel !== "change") { return false; }

        root.querySelector<HTMLElement>("button.incidentheader-field[data-field=\"state\"]")?.click();
        const other = Array.from(document.querySelectorAll<HTMLElement>("[role^=\"menuitem\"]"))
            .find((item) => item.getAttribute("aria-checked") !== "true");
        other?.click();

        return other !== undefined;
    },
};
