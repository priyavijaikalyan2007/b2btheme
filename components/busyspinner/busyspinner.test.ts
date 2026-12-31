/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: BusySpinner
 * Unit tests for the BusySpinner component. Covers each mode's markup, what
 * the factory refuses, the delay and minimum duration with fake timers,
 * track(), the region's inert content and aria-busy, cancel, the surface
 * contract and teardown. jsdom has no dialog, so the modal tests stub
 * showModal and close; the real modal is in tests/busyspinner.spec.ts.
 */

import { describe, test, expect, beforeEach, afterEach, beforeAll, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import { createBusySpinner } from "./busyspinner";
import type { BusySpinnerOptions } from "./busyspinner";

let container: HTMLElement;

beforeAll(() =>
{
    // jsdom has no dialog methods. These do what the browser does to the open attribute.
    HTMLDialogElement.prototype.showModal = function(this: HTMLDialogElement): void { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function(this: HTMLDialogElement): void { this.removeAttribute("open"); };
});

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "busy-test-container";
    document.body.appendChild(container);
    vi.useFakeTimers();
});

afterEach(() =>
{
    vi.useRealTimers();
    container.remove();
    vi.restoreAllMocks();
});

function make(options: BusySpinnerOptions = {}): ReturnType<typeof createBusySpinner>
{
    return createBusySpinner(container, options);
}

function status(): HTMLElement
{
    return container.querySelector("[role=status]") as HTMLElement;
}

/** True when the spinner can be seen: its root or overlay is not hidden, or its dialog is open. */
function shown(): boolean
{
    const dialog = container.querySelector("dialog");
    if (dialog) { return dialog.hasAttribute("open"); }
    const el = container.querySelector(".busyspinner-inline, .busyspinner-overlay") as HTMLElement;
    return !el.hidden;
}

// ============================================================================
// MARKUP
// ============================================================================

describe("BusySpinner markup", () =>
{
    test("an inline spinner has a hidden ring and an empty status until busy", () =>
    {
        make();

        const root = container.querySelector(".busyspinner.busyspinner-inline") as HTMLElement;
        expect(root.classList.contains("busyspinner-md")).toBe(true);
        expect(root.querySelector(".busyspinner-ring")?.getAttribute("aria-hidden")).toBe("true");
        expect([root.hidden, status().textContent]).toEqual([true, ""]);
    });

    test("busy on creation shows at once with the label", () =>
    {
        make({ busy: true, label: "Saving" });

        expect([shown(), status().textContent]).toEqual([true, "Saving"]);
    });

    test("hideLabel keeps the label for screen readers only", () =>
    {
        make({ busy: true, hideLabel: true });

        expect(status().classList.contains("visually-hidden")).toBe(true);
        expect(status().textContent).toBe("Loading");
    });

    test("a region overlay sits inside the container", () =>
    {
        make({ mode: "region" });

        expect(container.querySelector(":scope > .busyspinner-overlay")).not.toBeNull();
    });

    test("a modal is a dialog labelled by its label", () =>
    {
        make({ mode: "modal", busy: true, label: "Importing" });

        const dialog = container.querySelector("dialog.busyspinner-dialog") as HTMLDialogElement;
        const labelId = dialog.getAttribute("aria-labelledby") ?? "";
        expect(document.getElementById(labelId)?.textContent).toBe("Importing");
        expect(dialog.hasAttribute("open")).toBe(true);
    });

    test("a Cancel button appears with cancelLabel", () =>
    {
        make({ mode: "region", busy: true, cancelLabel: "Stop" });

        expect(container.querySelector("button.busyspinner-cancel")?.textContent).toBe("Stop");
    });

    test("size and cssClass go on the root", () =>
    {
        make({ size: "lg", cssClass: "x" });

        expect(container.querySelector(".busyspinner")?.className)
            .toBe("busyspinner busyspinner-inline busyspinner-lg x");
    });
});

// ============================================================================
// CHECKS
// ============================================================================

describe("BusySpinner checks", () =>
{
    test("refuses a container id that is not in the page", () =>
    {
        expect(() => createBusySpinner("missing", {})).toThrow(/not found/);
    });

    test("refuses an unknown mode", () =>
    {
        expect(() => make({ mode: "page" as never })).toThrow(/mode/);
    });

    test("refuses an unknown size", () =>
    {
        expect(() => make({ size: "xl" as never })).toThrow(/size/);
    });

    test("refuses a negative delay", () =>
    {
        expect(() => make({ delay: -1 })).toThrow(/delay/);
    });

    test("refuses a negative minDuration", () =>
    {
        expect(() => make({ minDuration: -5 })).toThrow(/minDuration/);
    });

    test("refuses hideLabel outside inline", () =>
    {
        expect(() => make({ mode: "region", hideLabel: true })).toThrow(/hideLabel/);
    });

    test("refuses cancelLabel with inline", () =>
    {
        expect(() => make({ cancelLabel: "Stop" })).toThrow(/cancelLabel/);
    });
});

// ============================================================================
// TIMING
// ============================================================================

describe("BusySpinner timing", () =>
{
    test("show waits for the delay before the spinner appears", () =>
    {
        const busy = make();
        busy.show();
        const before = shown();
        vi.advanceTimersByTime(150);

        expect([busy.isBusy(), before, shown()]).toEqual([true, false, true]);
    });

    test("a hide before the delay shows nothing at all", () =>
    {
        const busy = make();
        busy.show();
        vi.advanceTimersByTime(100);
        busy.hide();
        vi.advanceTimersByTime(1000);

        expect([busy.isBusy(), shown(), status().textContent]).toEqual([false, false, ""]);
    });

    test("a shown spinner stays up for minDuration", () =>
    {
        const busy = make({ delay: 0 });
        busy.show();
        vi.advanceTimersByTime(0);
        vi.advanceTimersByTime(100);
        busy.hide();
        const early = shown();
        vi.advanceTimersByTime(300);

        expect([early, shown()]).toEqual([true, false]);
    });

    test("show during a pending hide keeps the spinner up", () =>
    {
        const busy = make({ delay: 0 });
        busy.show();
        vi.advanceTimersByTime(0);
        busy.hide();
        busy.show();
        vi.advanceTimersByTime(1000);

        expect([busy.isBusy(), shown()]).toEqual([true, true]);
    });

    test("show with a label changes the label", () =>
    {
        const busy = make({ busy: true });
        busy.show("Uploading");

        expect(status().textContent).toBe("Uploading");
    });

    test("setLabel changes the announced label while busy", () =>
    {
        const busy = make({ busy: true });
        busy.setLabel("Almost done");

        expect(status().textContent).toBe("Almost done");
    });

    test("track shows and then hides when the promise resolves and returns its value", async () =>
    {
        const busy = make({ delay: 0, minDuration: 0 });
        let done!: (v: number) => void;
        const result = busy.track(new Promise<number>((r) => { done = r; }));
        const during = busy.isBusy();
        done(7);

        expect([during, await result, busy.isBusy()]).toEqual([true, 7, false]);
    });

    test("track hides and passes on a rejection", async () =>
    {
        const busy = make({ delay: 0, minDuration: 0 });
        const result = busy.track(Promise.reject(new Error("boom")));

        await expect(result).rejects.toThrow("boom");
        expect(busy.isBusy()).toBe(false);
    });
});

// ============================================================================
// REGION
// ============================================================================

describe("BusySpinner region", () =>
{
    test("makes the content inert and the container busy and gives both back on hide", () =>
    {
        const a = container.appendChild(document.createElement("button"));
        const b = container.appendChild(document.createElement("p"));
        const busy = make({ mode: "region", busy: true, minDuration: 0 });
        const during = [a.hasAttribute("inert"), b.hasAttribute("inert"), container.getAttribute("aria-busy")];
        busy.hide();

        expect(during).toEqual([true, true, "true"]);
        expect([a.hasAttribute("inert"), b.hasAttribute("inert"), container.hasAttribute("aria-busy")])
            .toEqual([false, false, false]);
    });

    test("leaves a child that was already inert as it was", () =>
    {
        const a = container.appendChild(document.createElement("div"));
        a.setAttribute("inert", "");
        const busy = make({ mode: "region", busy: true, minDuration: 0 });
        busy.hide();

        expect(a.hasAttribute("inert")).toBe(true);
    });

    test("never makes its own overlay inert", () =>
    {
        make({ mode: "region", busy: true });

        expect(container.querySelector(".busyspinner-overlay")?.hasAttribute("inert")).toBe(false);
    });

    test("positions a static container", () =>
    {
        make({ mode: "region" });

        expect(container.classList.contains("busyspinner-host")).toBe(true);
    });

    test("leaves a positioned container alone", () =>
    {
        container.style.position = "absolute";
        make({ mode: "region" });

        expect(container.classList.contains("busyspinner-host")).toBe(false);
    });
});

// ============================================================================
// CANCEL AND THE SURFACE CONTRACT
// ============================================================================

describe("BusySpinner cancel and surface", () =>
{
    test("Cancel calls onCancel and then the cancel channel and stays busy", () =>
    {
        const calls: string[] = [];
        const busy = make({ mode: "modal", busy: true, cancelLabel: "Cancel", onCancel: () => calls.push("option") });
        busy.on("cancel", () => calls.push("channel"));
        (container.querySelector(".busyspinner-cancel") as HTMLButtonElement).click();

        expect(calls).toEqual(["option", "channel"]);
        expect(busy.isBusy()).toBe(true);
    });

    test("Escape on a modal with Cancel sends cancel", () =>
    {
        const got: unknown[] = [];
        const busy = make({ mode: "modal", busy: true, cancelLabel: "Cancel" });
        busy.on("cancel", (p) => got.push(p));
        const dialog = container.querySelector("dialog") as HTMLDialogElement;
        const event = new Event("cancel", { cancelable: true });
        dialog.dispatchEvent(event);

        expect([got, event.defaultPrevented]).toEqual([[null], true]);
    });

    test("Escape on a modal without Cancel does nothing", () =>
    {
        const got: unknown[] = [];
        const busy = make({ mode: "modal", busy: true });
        busy.on("cancel", (p) => got.push(p));
        const event = new Event("cancel", { cancelable: true });
        (container.querySelector("dialog") as HTMLDialogElement).dispatchEvent(event);

        expect([got, event.defaultPrevented, shown()]).toEqual([[], true, true]);
    });

    test("on refuses an unknown channel and setData has no slots", () =>
    {
        const busy = make();

        expect(() => busy.on("done", () => {})).toThrow(/done/);
        expect(() => busy.setData("x", 1)).toThrow(/slot/);
    });

    test("getState reports busy and label and setState restores them", () =>
    {
        const first = make({ busy: true, label: "Saving" });
        const other = document.createElement("div");
        document.body.appendChild(other);
        const second = createBusySpinner(other, { delay: 0 });
        second.setState(first.getState());
        vi.advanceTimersByTime(0);

        expect([first.getState(), second.getState()]).toEqual(
            [{ busy: true, label: "Saving" }, { busy: true, label: "Saving" }]);
        expect(other.querySelector("[role=status]")?.textContent).toBe("Saving");
        other.remove();
    });
});

// ============================================================================
// TEARDOWN
// ============================================================================

describe("BusySpinner teardown", () =>
{
    test("destroy removes the spinner once and gives the region back", () =>
    {
        const child = container.appendChild(document.createElement("button"));
        const busy = make({ mode: "region", busy: true });
        const probe = destroyProbe();

        busy.destroy();
        const first = probe.total();
        busy.destroy();
        const second = probe.total();
        probe.restore();

        expect(first).toBeGreaterThan(0);
        expect(second).toBe(first);
        expect(container.querySelector(".busyspinner-overlay")).toBeNull();
        expect([child.hasAttribute("inert"), container.hasAttribute("aria-busy"),
            container.classList.contains("busyspinner-host")]).toEqual([false, false, false]);
        expect(busy.getElement()).toBeNull();
    });

    test("destroy cancels a pending show", () =>
    {
        const busy = make();
        busy.show();
        busy.destroy();
        vi.advanceTimersByTime(1000);

        expect(container.querySelector(".busyspinner")).toBeNull();
    });
});
