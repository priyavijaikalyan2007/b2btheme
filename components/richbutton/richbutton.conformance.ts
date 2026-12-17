/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: RichButton / ConformanceGlue
 * 📜 PURPOSE: The mount fixture and the channel trigger for the conformance
 *    gate and A2UI G3: a press sends "press".
 * 🔗 RELATES: [[RichButton]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker richbutton-conformance-glue

/** Minimal view of the handle, limited to what the trigger needs. */
interface RichButtonLike
{
    getElement(): HTMLElement;
}

export const CONFORMANCE_GLUE =
{
    // Differs from the manifest's defaultOptions, so the fixture visibly reaches the DOM.
    options: { label: "Start from a blank project", description: "An empty project with the default settings.",
        icon: "file-earmark-plus" },

    // A disabled button sends nothing, so the sampler holds it enabled.
    heldProps: { disabled: false },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        if (channel !== "press") { return false; }

        const root = (handle as unknown as RichButtonLike).getElement();
        const control = root.querySelector<HTMLElement>(".richbutton-control");
        control?.click();

        return control !== null;
    },
};
