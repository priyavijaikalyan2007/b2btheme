/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * TESTS: ReasoningAccordion
 * Vitest unit tests for the ReasoningAccordion component.
 * Covers: factory, options, DOM structure, ARIA, step management,
 * expand/collapse, status indicators, callbacks, and edge cases.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import
{
    ReasoningAccordion,
    createReasoningAccordion,
} from "./reasoningaccordion";
import type
{
    ReasoningAccordionOptions,
    ReasoningStep,
} from "./reasoningaccordion";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLElement;

function makeStep(overrides?: Partial<ReasoningStep>): ReasoningStep
{
    return {
        id: "step-" + Math.random().toString(36).slice(2, 6),
        title: "Analyze context",
        status: "complete",
        content: "Analyzed the user query for intent.",
        duration: 1500,
        confidence: 0.85,
        ...overrides,
    };
}

function makeOptions(
    overrides?: Partial<ReasoningAccordionOptions>
): ReasoningAccordionOptions
{
    return {
        steps: [
            makeStep({ id: "s1", title: "Parse Query", status: "complete" }),
            makeStep({ id: "s2", title: "Generate Plan", status: "thinking" }),
            makeStep({ id: "s3", title: "Execute", status: "pending" }),
        ],
        showTimings: true,
        showConfidence: true,
        ...overrides,
    };
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "test-reasoning";
    document.body.appendChild(container);
});

afterEach(() =>
{
    document.body.innerHTML = "";
});

// ============================================================================
// FACTORY — createReasoningAccordion
// ============================================================================

describe("createReasoningAccordion", () =>
{
    test("mountsInContainer", () =>
    {
        const acc = createReasoningAccordion("test-reasoning", makeOptions());
        expect(container.querySelector(".reasoning")).not.toBeNull();
        acc.destroy();
    });

    test("returnsReasoningAccordionInstance", () =>
    {
        const acc = createReasoningAccordion("test-reasoning", makeOptions());
        expect(acc).toBeInstanceOf(ReasoningAccordion);
        acc.destroy();
    });
});

// ============================================================================
// DOM STRUCTURE
// ============================================================================

describe("DOM structure", () =>
{
    test("rootElement_HasReasoningClass", () =>
    {
        const acc = createReasoningAccordion("test-reasoning", makeOptions());
        expect(container.querySelector(".reasoning")).not.toBeNull();
        acc.destroy();
    });

    test("rendersStepItems", () =>
    {
        const acc = createReasoningAccordion("test-reasoning", makeOptions());
        const steps = container.querySelectorAll("[role='listitem']");
        expect(steps.length).toBe(3);
        acc.destroy();
    });

    test("rendersStepTitles", () =>
    {
        const acc = createReasoningAccordion("test-reasoning", makeOptions());
        expect(container.textContent).toContain("Parse Query");
        expect(container.textContent).toContain("Generate Plan");
        acc.destroy();
    });

    test("showTimings_DisplaysDuration", () =>
    {
        const acc = createReasoningAccordion("test-reasoning", makeOptions({
            showTimings: true,
            steps: [
                makeStep({ id: "s1", duration: 2500, status: "complete" }),
            ],
        }));
        // 2500ms = "2.5s"
        expect(container.textContent).toContain("2.5s");
        acc.destroy();
    });
});

// ============================================================================
// ARIA / ACCESSIBILITY
// ============================================================================

describe("accessibility", () =>
{
    test("rootHasRegionRole", () =>
    {
        const acc = createReasoningAccordion("test-reasoning", makeOptions());
        const root = container.querySelector("[role='region']");
        expect(root).not.toBeNull();
        acc.destroy();
    });

    test("stepsContainerHasListRole", () =>
    {
        const acc = createReasoningAccordion("test-reasoning", makeOptions());
        const list = container.querySelector("[role='list']");
        expect(list).not.toBeNull();
        acc.destroy();
    });
});

// ============================================================================
// OPTIONS
// ============================================================================

describe("options", () =>
{
    test("sizeVariant_AppliesSizeClass", () =>
    {
        const acc = createReasoningAccordion("test-reasoning", makeOptions({
            size: "sm",
        }));
        const root = container.querySelector(".reasoning");
        expect(root?.classList.contains("reasoning-sm")).toBe(true);
        acc.destroy();
    });

    test("cssClass_AppliedToRoot", () =>
    {
        const acc = createReasoningAccordion("test-reasoning", makeOptions({
            cssClass: "my-accordion",
        }));
        const root = container.querySelector(".reasoning");
        expect(root?.classList.contains("my-accordion")).toBe(true);
        acc.destroy();
    });
});

// ============================================================================
// PUBLIC API — STEP MANAGEMENT
// ============================================================================

describe("step management", () =>
{
    test("addStep_AddsNewStep", () =>
    {
        const acc = createReasoningAccordion("test-reasoning", makeOptions({
            steps: [],
        }));
        acc.addStep(makeStep({ id: "added-1", title: "New Step" }));
        expect(container.textContent).toContain("New Step");
        acc.destroy();
    });

    test("updateStep_ChangesStepStatus", () =>
    {
        const acc = createReasoningAccordion("test-reasoning", makeOptions());
        const root = acc.getElement()!;
        const statusOf = (i: number): string | null =>
            root.querySelectorAll(".reasoning-step-status")[i]
                .getAttribute("aria-label");

        // s3 starts "pending". The name claims the status changes, and
        // nothing checked that it did.
        expect(statusOf(2)).toBe("Pending");

        acc.updateStep("s3", { status: "complete" });

        expect(statusOf(2)).toBe("Complete");

        acc.destroy();
    });

    test("clear_RemovesAllSteps", () =>
    {
        const acc = createReasoningAccordion("test-reasoning", makeOptions());
        acc.clear();
        const steps = container.querySelectorAll("[role='listitem']");
        expect(steps.length).toBe(0);
        acc.destroy();
    });
});

// ============================================================================
// PUBLIC API — EXPAND / COLLAPSE
// ============================================================================

describe("expand and collapse", () =>
{
    test("expandAll_ExpandsAllSteps", () =>
    {
        const acc = createReasoningAccordion("test-reasoning", makeOptions());
        const root = acc.getElement()!;
        const headers = (): HTMLElement[] =>
            [...root.querySelectorAll<HTMLElement>(".reasoning-step-header")];

        acc.collapseAll();
        expect(headers().every((h) => h.getAttribute("aria-expanded") === "false")).toBe(true);

        acc.expandAll();

        // The comment this replaces already said it: "After expanding,
        // content panels should be visible."
        expect(headers()).toHaveLength(3);
        expect(headers().every((h) => h.getAttribute("aria-expanded") === "true")).toBe(true);

        acc.destroy();
    });

    test("collapseAll_CollapsesAllSteps", () =>
    {
        const acc = createReasoningAccordion("test-reasoning", makeOptions({
            expandAll: true,
        }));
        const root = acc.getElement()!;
        const headers = (): HTMLElement[] =>
            [...root.querySelectorAll<HTMLElement>(".reasoning-step-header")];

        expect(headers().every((h) => h.getAttribute("aria-expanded") === "true")).toBe(true);

        acc.collapseAll();

        expect(headers()).toHaveLength(3);
        expect(headers().every((h) => h.getAttribute("aria-expanded") === "false")).toBe(true);

        acc.destroy();
    });
});

// ============================================================================
// CALLBACKS
// ============================================================================

describe("callbacks", () =>
{
    test("onStepClick_FiresOnStepHeaderClick", () =>
    {
        const onStepClick = vi.fn();
        const acc = createReasoningAccordion("test-reasoning", makeOptions({
            onStepClick,
        }));
        const stepHeader = container.querySelector(
            ".reasoning-step-header, [role='button']"
        ) as HTMLElement;
        stepHeader?.click();
        expect(onStepClick).toHaveBeenCalled();
        acc.destroy();
    });
});

// ============================================================================
// LIFECYCLE
// ============================================================================

describe("lifecycle", () =>
{
    test("show_AppendsToContainer", () =>
    {
        const acc = new ReasoningAccordion(makeOptions());
        acc.show("test-reasoning");
        expect(container.querySelector(".reasoning")).not.toBeNull();
        acc.destroy();
    });

    test("hide_RemovesFromDOM", () =>
    {
        const acc = createReasoningAccordion("test-reasoning", makeOptions());
        acc.hide();
        expect(container.querySelector(".reasoning")).toBeNull();
        acc.destroy();
    });

    test("destroy_NullifiesElement", () =>
    {
        const acc = createReasoningAccordion("test-reasoning", makeOptions());
        acc.destroy();
        expect(acc.getElement()).toBeNull();
    });
});

// ============================================================================
// EDGE CASES
// ============================================================================

describe("edge cases", () =>
{
    test("showInMissingContainer_Throws", () =>
    {
        // ERR-1. This case asserted the defect: a container that is
        // not there used to be logged and walked past. AGENTS.md
        // calls that returning a null object.
        const acc = new ReasoningAccordion(makeOptions());
        expect(() => acc.show("nonexistent")).toThrow(/was not found/);
        acc.destroy();
    });

    test("emptySteps_RendersWithoutCrash", () =>
    {
        const acc = createReasoningAccordion("test-reasoning", makeOptions({
            steps: [],
        }));
        expect(container.querySelector(".reasoning")).not.toBeNull();
        acc.destroy();
    });

    test("updateNonexistentStep_LogsWarning", () =>
    {
        const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
        const acc = createReasoningAccordion("test-reasoning", makeOptions());
        acc.updateStep("nonexistent", { status: "error" });
        expect(warnSpy).toHaveBeenCalled();
        warnSpy.mockRestore();
        acc.destroy();
    });
});

// #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
describe("a keydown with no key", () =>
{
    test("throws nothing on a step header, and Enter still toggles the step", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const onStepClick = vi.fn();
        const acc = createReasoningAccordion("test-reasoning", makeOptions({ onStepClick }));
        const header = container.querySelector<HTMLElement>(".reasoning-step-header")!;

        header.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);

        expect(keyless).toEqual([]);
        expect(onStepClick).not.toHaveBeenCalled();
        header.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
        expect(onStepClick).toHaveBeenCalledTimes(1);
        acc.destroy();
    });
});

// ============================================================================
// VDITOR PREVIEW OPTIONS (#329, #330)
// ============================================================================

describe("Vditor preview options", () =>
{
    afterEach(() => { delete (window as unknown as Record<string, unknown>).Vditor; });

    /** Stubs Vditor.preview and returns the options of its last call. */
    function capturePreview(): () => Record<string, unknown> | undefined
    {
        const preview = vi.fn();

        (window as unknown as Record<string, unknown>).Vditor = { preview };
        return () => preview.mock.calls.at(-1)?.[2] as Record<string, unknown> | undefined;
    }

    test("stepBody_PreviewSetsCdnToThisLibrarysMirror_NotUnpkg", () =>
    {
        // #330: left at its default, preview() fetches lute and its renderers from unpkg.com as script tags.
        const lastOptions = capturePreview();
        const acc = createReasoningAccordion("test-reasoning", makeOptions());

        acc.setStepContent("s1", "Some **markdown**");
        expect(String(lastOptions()?.cdn ?? "")).toMatch(/\/lib\/vditor-\d+\.\d+\.\d+$/);
        acc.destroy();
    });

    test("stepBody_PreviewFollowsThePagesVditorScript", () =>
    {
        const lastOptions = capturePreview();
        const tag = document.createElement("script");
        tag.src = "https://static.example.test/lib/vditor-integrity-3.11.2.js";
        document.head.appendChild(tag);

        try
        {
            const acc = createReasoningAccordion("test-reasoning", makeOptions());
            acc.setStepContent("s1", "Some **markdown**");
            expect(lastOptions()?.cdn).toBe("https://static.example.test/lib/vditor-3.11.2");
            acc.destroy();
        }
        finally
        {
            tag.remove();
        }
    });

    test("stepBody_PreviewAsksForEnglish", () =>
    {
        // #329: preview() defaults to zh_CN, fetches that language pack and makes the page's Vditor strings Chinese.
        const lastOptions = capturePreview();
        const acc = createReasoningAccordion("test-reasoning", makeOptions());

        acc.setStepContent("s1", "Some **markdown**");
        expect(lastOptions()?.lang).toBe("en_US");
        acc.destroy();
    });
});
