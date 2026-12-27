/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: LogoCloud / ConformanceGlue
 * 📜 PURPOSE: Mount fixtures for the conformance gate and A2UI G3. LogoCloud
 *    has no channels, so it needs no trigger.
 * 🔗 RELATES: [[LogoCloud]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker logocloud-conformance-glue

/** A one-pixel image, so a mount fetches nothing. */
const PIXEL = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

export const CONFORMANCE_GLUE =
{
    // Unlike the manifest's defaults, so the fixture shows. The images render no text, so the line under the
    // row is what reaches the DOM as text.
    options: { title: "Works with", logos: [{ name: "Sample Org", src: PIXEL }], more: "and 3 more" },

    // A logo's src is an image URL, which a generic string sample is not.
    heldProps: { logos: [{ name: "Sample Org", src: PIXEL }] },
};
