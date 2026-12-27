/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: MediaFrame / ConformanceGlue
 * 📜 PURPOSE: Mount fixtures for the conformance gate and A2UI G3. MediaFrame
 *    has no channels, so it needs no trigger.
 * 🔗 RELATES: [[MediaFrame]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker mediaframe-conformance-glue

/** A one-pixel image, so a mount fetches nothing. */
const IMAGE = { src: "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==",
    alt: "A sample", width: 16, height: 9 };

export const CONFORMANCE_GLUE =
{
    // The caption is what reaches the DOM as text: an image alone renders none.
    options: { image: IMAGE, caption: "A sample screenshot" },

    // A frame holds an image or a video, never both. So the image is held, and the video is held out, as
    // undefined: a sweep that gave the video beside the image would only test the refusal.
    heldProps: { image: IMAGE, video: undefined },
};
