/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: MediaFrame
 * Unit tests for the MediaFrame component. Covers the markup contract (each
 * README block equals the factory's markup), what the factory refuses, the
 * ratios, loading, and teardown.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { destroyProbe } from "../../tests/destroy-probe";
import { createMediaFrame } from "./mediaframe";
import type { MediaFrameOptions } from "./mediaframe";

let container: HTMLElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "mediaframe-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

const SHOT: MediaFrameOptions = {
    image: { src: "/shots/board-light.png", dark: "/shots/board-dark.png",
        alt: "The board, with three agents at work", width: 1600, height: 900 },
    caption: "The board shows each agent's work.",
};

const TOUR: MediaFrameOptions = {
    video: { poster: "/video/tour.jpg", width: 1280, height: 720, src: "/video/tour.mp4", type: "video/mp4",
        captions: { src: "/video/tour.en.vtt", srclang: "en", label: "English" },
        transcript: { href: "/video/tour.html" } },
    caption: "A tour of the board.",
};

const SOON: MediaFrameOptions = { video: { poster: "/video/tour.jpg", width: 1280, height: 720 } };
const SOON_MODES: MediaFrameOptions = { video: { poster: "/video/tour-light.jpg",
    posterDark: "/video/tour-dark.jpg", width: 1280, height: 720 } };

/** The markup block under a README heading. */
function readmeBlock(heading: string): string
{
    const readme = readFileSync(join(process.cwd(), "components", "mediaframe", "README.md"), "utf8");
    const block = new RegExp(`### ${heading}\\s+\`\`\`html\\n([\\s\\S]*?)\`\`\``).exec(readme);
    if (!block) { throw new Error(`The README has no markup block under "${heading}".`); }
    return block[1];
}

/** The element tree as tags, sorted attributes and trimmed text. */
function shape(el: Element): unknown
{
    const attrs = Array.from(el.attributes).map(a => [a.name, a.value]).sort();
    const kids = Array.from(el.childNodes)
        .filter(n => n.nodeType === Node.ELEMENT_NODE || (n.textContent ?? "").trim() !== "")
        .map(n => n.nodeType === Node.ELEMENT_NODE ? shape(n as Element) : (n.textContent ?? "").trim());
    return [el.tagName.toLowerCase(), attrs, kids];
}

/** The README block parsed, next to the factory's markup for the same media. */
function compare(heading: string, options: MediaFrameOptions): [unknown, unknown]
{
    const parsed = document.createElement("div");
    parsed.innerHTML = readmeBlock(heading);
    const frame = createMediaFrame(container, options);
    const pair: [unknown, unknown] = [shape(frame.getElement() as Element), shape(parsed.firstElementChild as Element)];
    frame.destroy();
    return pair;
}

// ============================================================================
// THE MARKUP CONTRACT
// ============================================================================

describe("MediaFrame markup contract", () =>
{
    test("Readme_Screenshot_EqualsTheFactoryMarkup", () =>
    {
        const [made, written] = compare("A screenshot", SHOT);

        expect(made).toEqual(written);
    });

    test("Readme_Illustration_EqualsTheFactoryMarkup", () =>
    {
        const [made, written] = compare("An illustration", {
            ratio: "4:3", plain: true,
            image: { src: "/art/panel-light.webp", dark: "/art/panel-dark.webp",
                alt: "A control panel of knobs and dials", width: 1200, height: 900 },
        });

        expect(made).toEqual(written);
    });

    test("Readme_Video_EqualsTheFactoryMarkup", () =>
    {
        const [made, written] = compare("A video", TOUR);

        expect(made).toEqual(written);
    });

    test("Readme_Placeholder_EqualsTheFactoryMarkup", () =>
    {
        const [made, written] = compare("A placeholder", SOON);

        expect(made).toEqual(written);
    });

    test("Readme_PlaceholderForEachMode_EqualsTheFactoryMarkup", () =>
    {
        const [made, written] = compare("A placeholder for each mode", SOON_MODES);

        expect(made).toEqual(written);
    });

    test("Image_WithoutDark_IsOneImageWithNoClass", () =>
    {
        const frame = createMediaFrame(container, { image: { src: "/a.png", alt: "", width: 10, height: 10 } });
        const images = container.querySelectorAll("img");

        expect([images.length, images[0].className, images[0].getAttribute("alt")]).toEqual([1, "", ""]);
        frame.destroy();
    });

    test("Image_Eager_LoadsAtOnceWithHighPriority", () =>
    {
        const frame = createMediaFrame(container, { image: { ...SHOT.image!, eager: true } });

        const loading = Array.from(container.querySelectorAll("img")).map(img =>
            [img.getAttribute("loading"), img.getAttribute("fetchpriority"), img.hasAttribute("decoding")]);

        expect(loading).toEqual([["eager", "high", false], ["eager", "high", false]]);
        frame.destroy();
    });

    test("Ratio_EachRatio_WritesItsClass", () =>
    {
        const classes = (["16:9", "4:3", "3:2", "1:1"] as const).map(ratio =>
        {
            const frame = createMediaFrame(container, { ...SHOT, ratio });
            const name = (frame.getElement() as HTMLElement).className;
            frame.destroy();
            return name;
        });

        expect(classes).toEqual(["mediaframe mediaframe-ratio-16x9", "mediaframe mediaframe-ratio-4x3",
            "mediaframe mediaframe-ratio-3x2", "mediaframe mediaframe-ratio-1x1"]);
    });

    test("Labels_Soon_ReplacesThePlaceholderLabel", () =>
    {
        const frame = createMediaFrame(container, { ...SOON, labels: { soon: "Bientôt" } });

        expect(container.querySelector(".mediaframe-soon")?.textContent).toBe("Bientôt");
        expect(container.querySelector("video")?.hasAttribute("controls")).toBe(false);
        frame.destroy();
    });

    test("Video_PosterDark_FollowsTheThemeWithOnePlayer", async () =>
    {
        document.documentElement.setAttribute("data-bs-theme", "dark");
        const frame = createMediaFrame(container, { video: { poster: "/light.jpg", posterDark: "/dark.jpg",
            width: 10, height: 10, src: "/v.mp4", speech: false } });
        const video = container.querySelector("video") as HTMLVideoElement;
        const first = video.getAttribute("poster");

        document.documentElement.setAttribute("data-bs-theme", "light");
        await vi.waitFor(() => expect(video.getAttribute("poster")).toBe("/light.jpg"));
        expect(first).toBe("/dark.jpg");
        expect(container.querySelectorAll("video")).toHaveLength(1);
        frame.destroy();
        document.documentElement.setAttribute("data-bs-theme", "dark");
        await Promise.resolve();
        expect(video.getAttribute("poster")).toBe("/light.jpg");
        document.documentElement.removeAttribute("data-bs-theme");
    });

    test("Video_NoSpeech_NeedsNoCaptions", () =>
    {
        const frame = createMediaFrame(container,
            { video: { poster: "/p.jpg", width: 10, height: 10, src: "/v.mp4", speech: false } });

        expect(container.querySelector("video track")).toBeNull();
        expect(container.querySelector("video")?.hasAttribute("autoplay")).toBe(false);
        frame.destroy();
    });
});

// ============================================================================
// WHAT THE FACTORY REFUSES
// ============================================================================

describe("MediaFrame refusals", () =>
{
    test("Options_NeitherOrBoth_Throws", () =>
    {
        expect(() => createMediaFrame(container, {})).toThrow(/Give image or video, and not both/);
        expect(() => createMediaFrame(container, { ...SHOT, ...SOON })).toThrow(/Give image or video/);
    });

    test("Sizes_Missing_Throws", () =>
    {
        expect(() => createMediaFrame(container, { image: { src: "/a.png", alt: "a" } as never }))
            .toThrow(/width and height are required/);
        expect(() => createMediaFrame(container, { video: { poster: "/p.jpg", width: 0, height: 10 } }))
            .toThrow(/width and height are required/);
    });

    test("Alt_Missing_Throws", () =>
    {
        expect(() => createMediaFrame(container, { image: { src: "/a.png", width: 1, height: 1 } as never }))
            .toThrow(/image\.alt is required/);
    });

    test("Poster_Missing_Throws", () =>
    {
        expect(() => createMediaFrame(container, { video: { width: 1, height: 1 } as never }))
            .toThrow(/video\.poster is required/);
    });

    test("Captions_MissingForSpeech_Throws", () =>
    {
        expect(() => createMediaFrame(container, { video: { poster: "/p.jpg", width: 1, height: 1, src: "/v.mp4" } }))
            .toThrow(/video\.captions is required/);
    });

    test("Ratio_Unknown_Throws", () =>
    {
        expect(() => createMediaFrame(container, { ...SHOT, ratio: "2:1" as never })).toThrow(/the ratios are/);
    });

    test("Create_MissingContainer_Throws", () =>
    {
        expect(() => createMediaFrame("no-such-container", SHOT)).toThrow(/was not found/);
    });
});

// ============================================================================
// TEARDOWN
// ============================================================================

describe("MediaFrame teardown", () =>
{
    test("Destroy_CalledTwice_RemovesTheFrameOnce", () =>
    {
        const frame = createMediaFrame(container, SHOT);
        const probe = destroyProbe();

        frame.destroy();
        const first = probe.total();
        frame.destroy();
        const second = probe.total();
        probe.restore();

        expect(first).toBeGreaterThan(0);
        expect(second).toBe(first);
        expect(container.querySelector(".mediaframe")).toBeNull();
        expect(frame.getElement()).toBeNull();
    });
});
