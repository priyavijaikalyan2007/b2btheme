/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ProgressButton / ConformanceGlue
 * 📜 PURPOSE: The mount fixture and the channel triggers for the conformance
 *    gate and A2UI G3: a press sends "run", and Cancel during it "cancel".
 * 🔗 RELATES: [[ProgressButton]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker progressbutton-conformance-glue

/** Minimal view of the handle, limited to what the triggers need. */
interface ProgressButtonLike
{
    getElement(): HTMLElement;
    reset(): void;
}

export const CONFORMANCE_GLUE =
{
    options: { label: "Export", cancellable: true },

    // Cancel shows only on a cancellable button, so the sampler holds it on.
    heldProps: { cancellable: true },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        const button = handle as unknown as ProgressButtonLike;
        const root = button.getElement();
        const press = root.querySelector<HTMLElement>(".progressbutton-btn");

        if (channel === "run")
        {
            button.reset();
            press?.click();
            return press !== null;
        }

        if (channel !== "cancel") { return false; }

        // Cancel shows only while running, so a press comes first.
        button.reset();
        press?.click();
        const cancel = root.querySelector<HTMLElement>(".progressbutton-cancel");
        cancel?.click();

        return cancel !== null;
    },
};
