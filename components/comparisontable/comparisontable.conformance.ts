/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ComparisonTable / ConformanceGlue
 * 📜 PURPOSE: Mount fixtures for the conformance gate and A2UI G3.
 *    ComparisonTable has no channels, so it needs no trigger.
 * 🔗 RELATES: [[ComparisonTable]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker comparisontable-conformance-glue

/** One product and one row, unlike the manifest's defaults so the fixture shows. */
const COLUMNS = ["Knobby"];
const GROUPS = [{ label: "Security", rows: [{ label: "Audit log", cells: [{ mark: "yes" }] }] }];

export const CONFORMANCE_GLUE =
{
    options: { caption: "Knobby on security", rowHeader: "Capability", columns: COLUMNS, groups: GROUPS },

    // Each row needs one cell for each column, and each cell a mark or text, which generic samples are not.
    heldProps: { columns: COLUMNS, groups: GROUPS, highlight: undefined, notes: undefined },
};
