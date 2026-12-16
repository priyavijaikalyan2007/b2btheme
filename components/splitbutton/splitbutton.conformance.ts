/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: SplitButton / ConformanceGlue
 * 📜 PURPOSE: The mount fixture and the channel trigger for the conformance
 *    gate and A2UI G3: a press on the main part sends "action".
 * 🔗 RELATES: [[SplitButton]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker splitbutton-conformance-glue

/** Minimal view of the handle, limited to what the trigger needs. */
interface SplitButtonLike
{
    getElement(): HTMLElement;
}

/** Two actions and an option, so the menu has something in it. */
const ACTIONS = [{ id: "a", label: "Save" }, { id: "b", label: "Save as" }];

export const CONFORMANCE_GLUE =
{
    options: { actions: ACTIONS, options: [{ id: "c", label: "With comments" }] },

    // The primary must name an action, so the sampler holds the actions fixed.
    heldProps: { actions: ACTIONS },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        if (channel !== "action") { return false; }

        const root = (handle as unknown as SplitButtonLike).getElement();
        const main = root.querySelector<HTMLElement>(".splitbutton-main");
        main?.click();

        return main !== null;
    },
};
