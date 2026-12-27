/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: FeatureRow / ConformanceGlue
 * 📜 PURPOSE: Mount fixtures and the action trigger for the conformance gate
 *    and A2UI G3.
 * 🔗 RELATES: [[FeatureRow]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker featurerow-conformance-glue

/** Minimal view of the handle, limited to what the trigger needs. */
interface FeatureRowLike
{
    getElement(): HTMLElement | null;
}

/** A link written as an agent writes it: no href, so it is a button. */
const LINK = { text: "Explore Thinker" };

export const CONFORMANCE_GLUE =
{
    options: { title: "Thinker", eyebrow: "Apps", text: "Capture ideas and work them into plans.", link: LINK },

    // A row holds a link or actions, never both. So the link is held, and the actions are held out, as
    // undefined: a sweep that gave the actions beside the link would only test the refusal.
    heldProps: { link: LINK, actions: undefined },

    // The link a click comes from; an agent sets it too.
    eventProps: { link: LINK },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        const link = channel === "action" ? (handle as unknown as FeatureRowLike).getElement()
            ?.querySelector<HTMLElement>("button.featurerow-link") : null;

        link?.click();

        return link != null;
    },
};
