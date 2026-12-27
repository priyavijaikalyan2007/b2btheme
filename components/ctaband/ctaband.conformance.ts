/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: CTABand / ConformanceGlue
 * 📜 PURPOSE: Mount fixtures and the action trigger for the conformance gate
 *    and A2UI G3.
 * 🔗 RELATES: [[CTABand]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker ctaband-conformance-glue

/** Minimal view of the handle, limited to what the trigger needs. */
interface CTABandLike
{
    getElement(): HTMLElement | null;
}

/** Two actions written as an agent writes them: no href, so each is a button. */
const ACTIONS = [{ text: "Sign in", primary: true }, { text: "Contact us" }];

export const CONFORMANCE_GLUE =
{
    options: { title: "Bring your enterprise", lede: "One platform for every app.", actions: ACTIONS },

    // The buttons a click comes from; an agent sets them too.
    eventProps: { actions: ACTIONS },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        const button = channel === "action" ? (handle as unknown as CTABandLike).getElement()
            ?.querySelector<HTMLElement>(".ctaband-actions > button") : null;

        button?.click();

        return button != null;
    },
};
