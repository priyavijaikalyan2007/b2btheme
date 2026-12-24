/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: StackDiagram / ConformanceGlue
 * 📜 PURPOSE: Mount fixtures for the conformance gate and A2UI G3.
 *    StackDiagram has no channels, so it needs no trigger.
 * 🔗 RELATES: [[StackDiagram]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker stackdiagram-conformance-glue

/** Two layers, the fewest a diagram draws, unlike the manifest's defaults so the fixture shows. */
const LAYERS = [{ label: "Platform", items: [{ text: "Search" }, { text: "Legal holds" }] },
    { label: "Data", items: [{ text: "Links" }] }];

/** The diagram's name, which a diagram must have. */
const CAPTION = "The platform runs on its data.";

export const CONFORMANCE_GLUE =
{
    options: { layers: LAYERS, caption: CAPTION },

    // A diagram needs two to five layers, which a generic array sample is not, and a caption or a label.
    heldProps: { layers: LAYERS, caption: CAPTION },
};
