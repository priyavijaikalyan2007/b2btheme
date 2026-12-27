/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: FeatureGrid / ConformanceGlue
 * 📜 PURPOSE: Mount fixtures and the itemClick trigger for the conformance
 *    gate and A2UI G3.
 * 🔗 RELATES: [[FeatureGrid]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker featuregrid-conformance-glue

/** Minimal view of the handle, limited to what the trigger needs. */
interface FeatureGridLike
{
    getElement(): HTMLElement | null;
}

/** One item with a link, written as an agent writes it: no href, so the link is a button. */
const ITEMS = [{ title: "Diagrams", text: "Draw and connect diagrams.", linkText: "Read more" }];

export const CONFORMANCE_GLUE =
{
    options: { items: ITEMS },

    // The link a click comes from; an agent sets it too.
    eventProps: { items: ITEMS },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        const link = channel === "itemClick" ? (handle as unknown as FeatureGridLike).getElement()
            ?.querySelector<HTMLElement>("button.featuregrid-link") : null;

        link?.click();

        return link != null;
    },
};
