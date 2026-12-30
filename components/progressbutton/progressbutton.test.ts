/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */

/**
 * Tests: ProgressButton (specs/progressbutton.prd.md).
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import { createProgressButton } from "./progressbutton";
import type { ProgressButtonHandle, ProgressButtonOptions, ProgressButtonRun } from "./progressbutton";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLDivElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "pb-host";
    document.body.appendChild(container);
});

afterEach(() =>
{
    vi.useRealTimers();
    container.remove();
});

function mount(options: Partial<ProgressButtonOptions> = {}): ProgressButtonHandle
{
    return createProgressButton("pb-host", { label: "Export", ...options });
}

function button(): HTMLButtonElement
{
    return container.querySelector<HTMLButtonElement>(".progressbutton-btn")!;
}

function cancelButton(): HTMLButtonElement
{
    return container.querySelector<HTMLButtonElement>(".progressbutton-cancel")!;
}

function meter(): Element
{
    return container.querySelector(".progressbutton-frame > :not(.progressbutton-btn)")!;
}

function live(): string
{
    return container.querySelector("[aria-live]")!.textContent ?? "";
}

function message(): HTMLElement
{
    return container.querySelector<HTMLElement>(".progressbutton-message")!;
}

/** A promise the test settles by hand. */
function deferred(): { promise: Promise<void>; resolve(): void; reject(err: unknown): void }
{
    let resolve!: () => void;
    let reject!: (err: unknown) => void;
    const promise = new Promise<void>((res, rej) => { resolve = res; reject = rej; });

    return { promise, resolve, reject };
}

/** Lets settled promises run their handlers. */
async function flush(): Promise<void>
{
    await Promise.resolve();
    await Promise.resolve();
}

// ============================================================================
// FACTORY
// ============================================================================

describe("factory", () =>
{
    test("throws on a missing container", () =>
    {
        expect(() => createProgressButton("nowhere", { label: "Export" })).toThrow('container "nowhere"');
    });

    test("throws on an empty label", () =>
    {
        expect(() => mount({ label: "  " })).toThrow("options.label is required");
    });

    test("throws on a circular button with no icon", () =>
    {
        expect(() => mount({ type: "circular" })).toThrow("the circular type needs an icon");
    });

    test("throws on an unknown variant, a negative resetAfter, a bad status and a bad progress", () =>
    {
        expect(() => mount({ variant: "purple" as never })).toThrow('variant is "purple"');
        expect(() => mount({ resetAfter: -1 })).toThrow("resetAfter is -1");
        expect(() => mount({ status: "paused" as never })).toThrow('status is "paused"');
        expect(() => mount({ progress: 101 })).toThrow("progress is 101");
    });

    test("renders an idle linear button with its label, variant and size", () =>
    {
        const h = mount({ variant: "outline-secondary", size: "sm", icon: "download" });

        expect(h.getStatus()).toBe("idle");
        expect(button().textContent).toBe("Export");
        expect(button().classList.contains("btn-outline-secondary")).toBe(true);
        expect(button().classList.contains("btn-sm")).toBe(true);
        expect(button().querySelector(".bi-download")).not.toBeNull();
        expect(h.getElement().classList.contains("progressbutton-linear")).toBe(true);
    });

    test("a circular button takes its name from the label, which shows below it", () =>
    {
        const h = mount({ type: "circular", icon: "download" });

        expect(h.getElement().classList.contains("progressbutton-circular")).toBe(true);
        expect(button().getAttribute("aria-label")).toBe("Export");
        expect(h.getElement().querySelector(":scope > .progressbutton-label")!.textContent).toBe("Export");
        expect(meter().tagName.toLowerCase()).toBe("svg");
    });
});

// ============================================================================
// THE PROMISE PATH (P3)
// ============================================================================

describe("the promise path", () =>
{
    test("a press runs until the promise resolves, then shows done", async () =>
    {
        const d = deferred();
        const onStatusChange = vi.fn();
        const h = mount({ labels: { running: "Exporting", done: "Exported" }, onRun: () => d.promise,
            onStatusChange });

        button().click();
        expect(h.getStatus()).toBe("running");
        expect(button().textContent).toBe("Exporting");
        expect(live()).toBe("Exporting");

        d.resolve();
        await flush();

        expect(h.getStatus()).toBe("done");
        expect(button().textContent).toBe("Exported");
        expect(live()).toBe("Exported");
        expect(onStatusChange.mock.calls).toEqual([["running"], ["done"]]);
    });

    test("a rejected promise shows failed with the error message below the button", async () =>
    {
        const d = deferred();
        const h = mount({ labels: { failed: "Export failed" }, onRun: () => d.promise });

        button().click();
        d.reject(new Error("The server is busy"));
        await flush();

        expect(h.getStatus()).toBe("failed");
        expect(button().textContent).toBe("Export failed");
        expect(message().textContent).toBe("The server is busy");
        expect(message().hidden).toBe(false);
        expect(live()).toBe("Export failed: The server is busy");
    });

    test("an onRun that throws fails the run with its message", () =>
    {
        const h = mount({ onRun: () => { throw new Error("No file"); } });

        button().click();

        expect(h.getStatus()).toBe("failed");
        expect(message().textContent).toBe("No file");
    });

    test("setProgress from the run fills the bar and sets the progressbar value", () =>
    {
        let run!: ProgressButtonRun;
        const h = mount({ onRun: (r) => { run = r; return deferred().promise; } });

        button().click();
        expect(meter().getAttribute("role")).toBe("progressbar");
        expect(meter().hasAttribute("aria-valuenow")).toBe(false);
        expect(h.getElement().classList.contains("progressbutton-open-ended")).toBe(true);

        run.setProgress(42);

        expect(meter().getAttribute("aria-valuenow")).toBe("42");
        expect(h.getElement().style.getPropertyValue("--progressbutton-progress")).toBe("0.42");
        expect(h.getElement().classList.contains("progressbutton-open-ended")).toBe(false);
        expect(() => run.setProgress(-1)).toThrow("progress is -1");
    });

    test("a second press while running does nothing, and the button keeps the focus", () =>
    {
        const onRun = vi.fn(() => deferred().promise);
        mount({ onRun });

        button().focus();
        button().click();
        button().click();

        expect(onRun).toHaveBeenCalledTimes(1);
        expect(button().disabled).toBe(false);
        expect(button().getAttribute("aria-disabled")).toBe("true");
        expect(document.activeElement).toBe(button());
    });

    test("a press with no onRun still runs, for the host to end", () =>
    {
        const h = mount();

        button().click();

        expect(h.getStatus()).toBe("running");
    });
});

// ============================================================================
// THE HOST PATH (P4)
// ============================================================================

describe("the host path", () =>
{
    test("start, setProgress and succeed drive the states", () =>
    {
        const h = mount();

        h.start();
        h.setProgress(50);
        expect(h.getState()).toEqual({ status: "running", progress: 50, message: "" });

        h.succeed();
        expect(h.getState()).toEqual({ status: "done", progress: 50, message: "" });
        expect(meter().hasAttribute("role")).toBe(false);
    });

    test("fail shows the reason, and a press tries again with the reason cleared", () =>
    {
        const h = mount();

        h.start();
        h.fail("Disk full");
        expect(message().textContent).toBe("Disk full");

        button().click();
        expect(h.getStatus()).toBe("running");
        expect(message().hidden).toBe(true);
        expect(h.getState().message).toBe("");
    });

    test("setProgress, succeed and fail are ignored while not running", () =>
    {
        const h = mount();

        h.setProgress(30);
        h.succeed();
        h.fail("late");

        expect(h.getState()).toEqual({ status: "idle", progress: null, message: "" });
        expect(() => h.setProgress(500)).toThrow("progress is 500");
    });

    test("each run starts open-ended", () =>
    {
        const h = mount({ resetAfter: 0 });

        h.start();
        h.setProgress(90);
        h.succeed();
        h.start();

        expect(h.getState().progress).toBeNull();
    });

    test("reset goes back to idle at once", () =>
    {
        const h = mount();

        h.start();
        h.reset();

        expect(h.getStatus()).toBe("idle");
        expect(button().hasAttribute("aria-disabled")).toBe(false);
    });

    test("a disabled button cannot be pressed, and enable restores it", () =>
    {
        const onRun = vi.fn();
        const h = mount({ disabled: true, onRun });

        button().click();
        expect(button().disabled).toBe(true);
        expect(onRun).not.toHaveBeenCalled();

        h.enable();
        button().click();
        expect(onRun).toHaveBeenCalledTimes(1);
    });
});

// ============================================================================
// CANCEL (P7)
// ============================================================================

describe("cancel", () =>
{
    test("Cancel shows only while running", () =>
    {
        const h = mount({ cancellable: true });

        expect(cancelButton().hidden).toBe(true);

        h.start();
        expect(cancelButton().hidden).toBe(false);
        expect(cancelButton().textContent).toBe("Cancel");
    });

    test("Cancel aborts the signal, goes back to idle, and the rejected promise is not a failure", async () =>
    {
        const d = deferred();
        let signal!: AbortSignal;
        const onCancel = vi.fn();
        const h = mount({ cancellable: true, onCancel, onRun: (r) => { signal = r.signal; return d.promise; } });

        button().click();
        cancelButton().focus();
        cancelButton().click();

        expect(signal.aborted).toBe(true);
        expect(onCancel).toHaveBeenCalledTimes(1);
        expect(h.getStatus()).toBe("idle");
        expect(document.activeElement).toBe(button());

        d.reject(new Error("aborted"));
        await flush();

        expect(h.getStatus()).toBe("idle");
        expect(message().hidden).toBe(true);
    });

    test("the focus leaves Cancel for the button when the run ends", () =>
    {
        const h = mount({ cancellable: true });

        h.start();
        cancelButton().focus();
        h.succeed();

        expect(document.activeElement).toBe(button());
        expect(cancelButton().hidden).toBe(true);
    });

    test("a promise from an earlier run changes nothing", async () =>
    {
        const first = deferred();
        const runs = [first.promise, deferred().promise];
        const h = mount({ onRun: () => runs.shift() });

        button().click();
        h.reset();
        button().click();
        first.resolve();
        await flush();

        expect(h.getStatus()).toBe("running");
    });
});

// ============================================================================
// RESET AFTER (P8)
// ============================================================================

describe("resetAfter", () =>
{
    test("done goes back to idle after 3000 milliseconds by default", () =>
    {
        vi.useFakeTimers();
        const h = mount();

        h.start();
        h.succeed();
        vi.advanceTimersByTime(2999);
        expect(h.getStatus()).toBe("done");

        vi.advanceTimersByTime(1);
        expect(h.getStatus()).toBe("idle");
        expect(button().textContent).toBe("Export");
    });

    test("resetAfter 0 keeps failed until the next press", () =>
    {
        vi.useFakeTimers();
        const h = mount({ resetAfter: 0 });

        h.start();
        h.fail("Timed out");
        vi.advanceTimersByTime(60000);

        expect(h.getStatus()).toBe("failed");
    });

    test("a press during done starts a new run, and the old timer does not end it", () =>
    {
        vi.useFakeTimers();
        const h = mount({ resetAfter: 1000 });

        h.start();
        h.succeed();
        button().click();
        vi.advanceTimersByTime(5000);

        expect(h.getStatus()).toBe("running");
    });
});

// ============================================================================
// ICONS
// ============================================================================

describe("icons", () =>
{
    test("an outcrop icon class is used as given", () =>
    {
        mount({ icon: "outcrop-image-add-16-color" });

        expect(button().querySelector("i")?.className).toBe("outcrop-image-add-16-color progressbutton-icon");
    });

    test("the icon becomes a check when done and a cross when failed, then comes back", () =>
    {
        const h = mount({ icon: "download", resetAfter: 0 });
        const icon = (): Element => button().querySelector("i")!;

        h.start();
        expect(icon().classList.contains("bi-download")).toBe(true);

        h.succeed();
        expect(icon().classList.contains("bi-check-lg")).toBe(true);

        h.start();
        h.fail();
        expect(icon().classList.contains("bi-x-lg")).toBe(true);
        expect(message().hidden).toBe(true);

        h.reset();
        expect(icon().classList.contains("bi-download")).toBe(true);
    });

    test("a circular button names itself by its state", () =>
    {
        const h = mount({ type: "circular", icon: "download", labels: { done: "Exported" } });

        h.start();
        h.succeed();

        expect(button().getAttribute("aria-label")).toBe("Exported");
        expect(button().querySelector(".bi-check-lg")).not.toBeNull();
    });
});

// ============================================================================
// SURFACE CONTRACT (P11)
// ============================================================================

describe("surface", () =>
{
    test("a press sends run, and Cancel sends cancel, each with an empty record", () =>
    {
        const h = mount({ cancellable: true });
        const runs = vi.fn();
        const cancels = vi.fn();
        const off = h.on("run", runs);
        h.on("cancel", cancels);

        button().click();
        cancelButton().click();
        off();
        button().click();

        expect(runs.mock.calls).toEqual([[{}]]);
        expect(cancels.mock.calls).toEqual([[{}]]);
    });

    test("setState applies status first, so a failure carries its message", () =>
    {
        const h = mount();

        h.setState({ message: "Quota reached", status: "running" });
        expect(h.getState()).toEqual({ status: "running", progress: null, message: "Quota reached" });
        expect(message().hidden).toBe(true);

        h.setState({ progress: 25 });
        h.setState({ status: "failed" });
        expect(h.getState()).toEqual({ status: "failed", progress: 25, message: "Quota reached" });
        expect(message().textContent).toBe("Quota reached");

        h.setState({ status: "running" });
        expect(h.getState().message).toBe("");
    });

    test("setState status done ends the run, and idle resets it", () =>
    {
        const h = mount();

        h.setState({ status: "running", progress: 80 });
        h.setState({ status: "done" });
        expect(h.getStatus()).toBe("done");

        h.setState({ status: "idle" });
        expect(h.getStatus()).toBe("idle");
        expect(() => h.setState({ status: "paused" })).toThrow('status is "paused"');
    });

    test("the options can mount a button in the middle of a run, or after a failure", () =>
    {
        const h = mount({ status: "running", progress: 60 });

        expect(h.getState()).toEqual({ status: "running", progress: 60, message: "" });
        expect(meter().getAttribute("aria-valuenow")).toBe("60");

        h.destroy();
        const f = mount({ status: "failed", message: "Offline", resetAfter: 0 });

        expect(f.getStatus()).toBe("failed");
        expect(message().textContent).toBe("Offline");
    });

    test("setData and an unknown channel throw", () =>
    {
        const h = mount();

        expect(() => h.setData("items", [])).toThrow("ProgressButton has no data slots");
        expect(() => h.on("click", () => undefined)).toThrow('the channels are "run" and "cancel"');
    });

    test("destroy removes the button and stops its timer, and a second destroy does nothing", () =>
    {
        vi.useFakeTimers();
        const onStatusChange = vi.fn();
        const h = mount({ onStatusChange });
        h.start();
        h.succeed();
        const probe = destroyProbe();

        h.destroy();
        const first = probe.total();
        h.destroy();
        vi.advanceTimersByTime(5000);

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        expect(container.children.length).toBe(0);
        expect(onStatusChange).toHaveBeenCalledTimes(2);
        probe.restore();
    });
});
