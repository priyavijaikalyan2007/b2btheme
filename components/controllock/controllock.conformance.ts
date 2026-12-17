/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ControlLock / ConformanceGlue
 * 📜 PURPOSE: The mount fixture and the channel trigger for the conformance
 *    gate and A2UI G3: a press on the first button sends "action".
 * 🔗 RELATES: [[ControlLock]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker controllock-conformance-glue

/** Minimal view of the handle, limited to what the trigger needs. */
interface ControlLockLike
{
    getElement(): HTMLElement;
}

export const CONFORMANCE_GLUE =
{
    options: {
        label: "Incident commander",
        me: { id: "u1", name: "Ana Diaz" },
        holder: { id: "u2", name: "Sam Lee" },
    },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        if (channel !== "action") { return false; }

        const root = (handle as unknown as ControlLockLike).getElement();
        const button = root.querySelector<HTMLElement>(".controllock-actions button");
        button?.click();

        return button !== null;
    },
};
