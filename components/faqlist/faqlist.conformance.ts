/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: FAQList / ConformanceGlue
 * 📜 PURPOSE: Mount fixtures for the conformance gate and A2UI G3. FAQList has
 *    no channels, so it needs no trigger.
 * 🔗 RELATES: [[FAQList]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker faqlist-conformance-glue

export const CONFORMANCE_GLUE =
{
    // Unlike the manifest's defaults, so the fixture shows.
    options: { items: [{ question: "Can I export my data?", answer: "Yes, at any time, as JSON." }] },
};
