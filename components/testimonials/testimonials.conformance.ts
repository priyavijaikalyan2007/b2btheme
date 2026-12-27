/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: Testimonials / ConformanceGlue
 * 📜 PURPOSE: Mount fixtures for the conformance gate and A2UI G3.
 *    Testimonials has no channels, so it needs no trigger.
 * 🔗 RELATES: [[Testimonials]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker testimonials-conformance-glue

/** One quote, unlike the manifest's defaults so the fixture shows. */
const ITEMS = [{ quote: "Nothing is lost between people and agents.", name: "Sample Person", role: "Lead" }];

export const CONFORMANCE_GLUE =
{
    options: { label: "What teams say", items: ITEMS },

    // A grid holds at most three quotes, and each needs its text and a name, which generic samples are not.
    heldProps: { items: ITEMS, layout: undefined },
};
