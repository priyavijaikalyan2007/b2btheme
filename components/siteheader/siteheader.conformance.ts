/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: SiteHeader / ConformanceGlue
 * 📜 PURPOSE: Channel trigger for the conformance gate and A2UI G3: clicks
 *    the first main link.
 * 🔗 RELATES: [[SiteHeader]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker siteheader-conformance-glue

/** Minimal view of the handle, limited to what the trigger needs. */
interface SiteHeaderLike
{
    getElement(): HTMLElement | null;
}

/** One main link, written as an agent writes it: no href. */
const LINKS = [{ text: "Platform" }];

export const CONFORMANCE_GLUE =
{
    options: { brand: { name: "Outcrop" }, links: LINKS },

    // The link a click comes from; an agent sets it too.
    eventProps: { links: LINKS },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        const link = channel === "linkClick" ? (handle as unknown as SiteHeaderLike).getElement()
            ?.querySelector<HTMLElement>(".siteheader-links button") : null;

        link?.click();

        return link != null;
    },
};
