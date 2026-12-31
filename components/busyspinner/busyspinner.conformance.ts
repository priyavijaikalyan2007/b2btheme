/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: BusySpinner / ConformanceGlue
 * 📜 PURPOSE: Mount fixtures and the cancel trigger for the conformance gate
 *    and A2UI G3.
 * 🔗 RELATES: [[BusySpinner]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker busyspinner-conformance-glue

/** Minimal view of the handle, limited to what the trigger needs. */
interface BusySpinnerLike
{
    getElement(): HTMLElement | null;
}

export const CONFORMANCE_GLUE =
{
    // A region spinner that is busy at once, so its Cancel button is on show.
    options: { mode: "region", busy: true, label: "Loading", cancelLabel: "Cancel" },

    eventProps: { mode: "region", busy: true, label: "Loading", cancelLabel: "Cancel" },

    // cancelLabel refuses inline and hideLabel refuses the overlays, so the mode and both are held together.
    heldProps: { mode: "region", cancelLabel: "Cancel", hideLabel: false },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        const button = channel === "cancel"
            ? (handle as unknown as BusySpinnerLike).getElement()?.querySelector<HTMLElement>(".busyspinner-cancel")
            : null;
        button?.click();
        return button != null;
    },
};
