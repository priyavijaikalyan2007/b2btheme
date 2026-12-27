/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ResponderRoster / ConformanceGlue
 * 📜 PURPOSE: The mount fixture and the channel triggers for the conformance
 *    gate and A2UI G3: a press on a role's first button sends "roleAction",
 *    and Request again on the first responder, once it has no answer, sends
 *    "requestAgain".
 * 🔗 RELATES: [[ResponderRoster]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker responderroster-conformance-glue

/** Minimal view of the handle, limited to what the triggers need. */
interface ResponderRosterLike
{
    getElement(): HTMLElement;
    updateResponder(id: string, partial: { status: "noAnswer" }): void;
}

const ROLES = [{ id: "ic", label: "Incident commander", holder: null }];
const RESPONDER = { id: "r1", person: { id: "u2", name: "Sam Lee" }, status: "noAnswer" };

export const CONFORMANCE_GLUE =
{
    options: {
        label: "Incident 7", me: { id: "u1", name: "Ana Diaz" }, roles: ROLES,
        responders: [{ ...RESPONDER, requestedAt: new Date(Date.now() - 600_000) }],
    },

    // Both lists are optional, and a roster with no role or no responder has no button to press. Held props
    // travel as JSON, so the date is a date-time string, as an agent sends it.
    heldProps: { roles: ROLES, responders: [{ ...RESPONDER, requestedAt: "2026-03-10T12:00:00.000Z" }] },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        const roster = handle as unknown as ResponderRosterLike;
        const root = roster.getElement();

        if (channel === "roleAction")
        {
            const button = root.querySelector<HTMLElement>(".controllock-actions button");
            button?.click();

            return button !== null;
        }

        if (channel !== "requestAgain") { return false; }

        // A sampled responder may have accepted, so the trigger first makes it unanswered.
        const id = root.querySelector<HTMLElement>(".responderroster-responder")?.dataset.responder;

        if (id === undefined) { return false; }

        roster.updateResponder(id, { status: "noAnswer" });
        const again = root.querySelector<HTMLElement>(".responderroster-again");
        again?.click();

        return again !== null;
    },
};
