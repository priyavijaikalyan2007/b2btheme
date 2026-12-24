/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: StatBand / ConformanceGlue
 * 📜 PURPOSE: Mount fixtures for the conformance gate and A2UI G3. StatBand
 *    has no channels, so it needs no trigger.
 * 🔗 RELATES: [[StatBand]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker statband-conformance-glue

/** One figure, unlike the manifest's defaults so the fixture shows. */
const ITEMS = [{ value: "12", label: "apps on one platform" }];

export const CONFORMANCE_GLUE =
{
    options: { label: "In numbers", items: ITEMS },

    // A band holds at most four figures, and each needs a value and a label, which generic samples are not.
    heldProps: { items: ITEMS, sources: undefined },
};
