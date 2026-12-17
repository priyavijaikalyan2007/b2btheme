/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * TESTS: ConfirmDialog
 * Comprehensive unit tests for the ConfirmDialog confirmation modal.
 * Tests cover: factory function, class API, options, DOM structure,
 * confirm/cancel callbacks, keyboard (Escape cancels), ARIA accessibility,
 * backdrop click, variants, and edge cases.
 *
 * Copyright (c) 2026 PVK2007. All rights reserved.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import {
    ConfirmDialog,
    createConfirmDialog,
    showConfirmDialog,
    showDangerConfirmDialog,
    ConfirmDialogOptions,
} from "./confirmdialog";

// ============================================================================
// HELPERS
// ============================================================================

function getBackdrop(): HTMLElement | null
{
    return document.querySelector(".confirmdialog-backdrop");
}

function getDialog(): HTMLElement | null
{
    return document.querySelector(".confirmdialog");
}

function getConfirmButton(): HTMLElement | null
{
    return document.querySelector(".confirmdialog-confirm");
}

function getCancelButton(): HTMLElement | null
{
    return document.querySelector(".confirmdialog-cancel");
}

function getCloseButton(): HTMLElement | null
{
    return document.querySelector(".confirmdialog-close");
}

function getTitleEl(): HTMLElement | null
{
    return document.querySelector(".confirmdialog-title");
}

function getMessageEl(): HTMLElement | null
{
    return document.querySelector(".confirmdialog-message");
}

function fireKeydown(
    key: string,
    extra?: Partial<KeyboardEventInit>
): void
{
    const event = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
        ...extra,
    });
    document.dispatchEvent(event);
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    vi.useFakeTimers();
});

afterEach(() =>
{
    // Clean up any lingering dialogs
    const backdrops = document.querySelectorAll(".confirmdialog-backdrop");
    backdrops.forEach((b) => b.remove());
    vi.useRealTimers();
    vi.restoreAllMocks();
});

// ============================================================================
// FACTORY — ConfirmDialog class
// ============================================================================

describe("ConfirmDialog constructor", () =>
{
    test("constructor_WithMessage_CreatesInstance", () =>
    {
        const dialog = new ConfirmDialog({
            message: "Are you sure?",
        });
        expect(dialog).toBeDefined();
        expect(dialog).toBeInstanceOf(ConfirmDialog);
    });

    test("constructor_WithEmptyMessage_LogsError", () =>
    {
        const spy = vi.spyOn(console, "error").mockImplementation(() => {});
        new ConfirmDialog({ message: "" });
        expect(spy).toHaveBeenCalled();
    });
});

// ============================================================================
// CONVENIENCE FUNCTION — showConfirmDialog
// ============================================================================

describe("showConfirmDialog", () =>
{
    test("showConfirmDialog_ReturnsPromise", () =>
    {
        const result = showConfirmDialog({
            message: "Proceed?",
        });
        expect(result).toBeInstanceOf(Promise);
        // Clean up by cancelling
        fireKeydown("Escape");
    });

    test("showConfirmDialog_MountsDialogInBody", () =>
    {
        showConfirmDialog({ message: "Test" });
        expect(getBackdrop()).not.toBeNull();
        // Clean up
        fireKeydown("Escape");
    });
});

// ============================================================================
// CONVENIENCE FUNCTION — showDangerConfirmDialog
// ============================================================================

describe("showDangerConfirmDialog", () =>
{
    test("showDangerConfirmDialog_UsesDangerVariant", () =>
    {
        showDangerConfirmDialog("Delete this?");
        const dialog = getDialog()!;
        expect(
            dialog.classList.contains("confirmdialog-danger")
        ).toBe(true);
        fireKeydown("Escape");
    });

    test("showDangerConfirmDialog_HasDeleteLabel", () =>
    {
        showDangerConfirmDialog("Delete this?");
        const btn = getConfirmButton()!;
        expect(btn.textContent).toBe("Delete");
        fireKeydown("Escape");
    });
});

// ============================================================================
// DOM STRUCTURE
// ============================================================================

describe("DOM structure", () =>
{
    test("show_CreatesBackdropAndDialog", () =>
    {
        showConfirmDialog({ message: "Test" });
        expect(getBackdrop()).not.toBeNull();
        expect(getDialog()).not.toBeNull();
        fireKeydown("Escape");
    });

    test("show_RendersHeaderBodyFooter", () =>
    {
        showConfirmDialog({ message: "Test" });
        expect(
            document.querySelector(".confirmdialog-header")
        ).not.toBeNull();
        expect(
            document.querySelector(".confirmdialog-body")
        ).not.toBeNull();
        expect(
            document.querySelector(".confirmdialog-footer")
        ).not.toBeNull();
        fireKeydown("Escape");
    });

    test("show_WithTitle_DisplaysTitleText", () =>
    {
        showConfirmDialog({
            title: "Confirm Delete",
            message: "Are you sure?",
        });
        const title = getTitleEl()!;
        expect(title.textContent).toBe("Confirm Delete");
        fireKeydown("Escape");
    });

    test("show_DefaultTitle_IsConfirm", () =>
    {
        showConfirmDialog({ message: "Proceed?" });
        const title = getTitleEl()!;
        expect(title.textContent).toBe("Confirm");
        fireKeydown("Escape");
    });

    test("show_DisplaysMessageText", () =>
    {
        showConfirmDialog({ message: "This action is irreversible." });
        const msg = getMessageEl()!;
        expect(msg.textContent).toBe("This action is irreversible.");
        fireKeydown("Escape");
    });

    test("show_WithCloseButton_RendersXButton", () =>
    {
        showConfirmDialog({ message: "Test" });
        expect(getCloseButton()).not.toBeNull();
        fireKeydown("Escape");
    });
});

// ============================================================================
// CONFIRM / CANCEL CALLBACKS
// ============================================================================

describe("confirm/cancel callbacks", () =>
{
    test("clickConfirm_ResolvesTrue", async () =>
    {
        const promise = showConfirmDialog({
            message: "Proceed?",
        });
        const btn = getConfirmButton()!;
        btn.click();
        const result = await promise;
        expect(result).toBe(true);
    });

    test("clickCancel_ResolvesFalse", async () =>
    {
        const promise = showConfirmDialog({
            message: "Proceed?",
        });
        const btn = getCancelButton()!;
        btn.click();
        const result = await promise;
        expect(result).toBe(false);
    });

    test("clickConfirm_FiresOnConfirmCallback", async () =>
    {
        const onConfirm = vi.fn();
        const promise = showConfirmDialog({
            message: "Proceed?",
            onConfirm,
        });
        getConfirmButton()!.click();
        await promise;
        expect(onConfirm).toHaveBeenCalledOnce();
    });

    test("clickCancel_FiresOnCancelCallback", async () =>
    {
        const onCancel = vi.fn();
        const promise = showConfirmDialog({
            message: "Proceed?",
            onCancel,
        });
        getCancelButton()!.click();
        await promise;
        expect(onCancel).toHaveBeenCalledOnce();
    });

    test("clickClose_ResolvesFalse", async () =>
    {
        const promise = showConfirmDialog({
            message: "Proceed?",
        });
        getCloseButton()!.click();
        const result = await promise;
        expect(result).toBe(false);
    });

    test("confirmButton_RemovesDialogFromDom", async () =>
    {
        const promise = showConfirmDialog({
            message: "Proceed?",
        });
        getConfirmButton()!.click();
        await promise;
        expect(getBackdrop()).toBeNull();
    });

    test("cancelButton_RemovesDialogFromDom", async () =>
    {
        const promise = showConfirmDialog({
            message: "Proceed?",
        });
        getCancelButton()!.click();
        await promise;
        expect(getBackdrop()).toBeNull();
    });
});

// ============================================================================
// KEYBOARD — ESCAPE
// ============================================================================

describe("keyboard Escape", () =>
{
    test("escape_ResolvesFalse", async () =>
    {
        const promise = showConfirmDialog({
            message: "Proceed?",
        });
        fireKeydown("Escape");
        const result = await promise;
        expect(result).toBe(false);
    });

    test("escape_RemovesDialog", async () =>
    {
        const promise = showConfirmDialog({
            message: "Proceed?",
        });
        fireKeydown("Escape");
        await promise;
        expect(getBackdrop()).toBeNull();
    });

    test("escape_FiresOnCancelCallback", async () =>
    {
        const onCancel = vi.fn();
        const promise = showConfirmDialog({
            message: "Proceed?",
            onCancel,
        });
        fireKeydown("Escape");
        await promise;
        expect(onCancel).toHaveBeenCalledOnce();
    });
});

// ============================================================================
// ARIA ACCESSIBILITY
// ============================================================================

describe("ARIA attributes", () =>
{
    test("dialog_HasAlertDialogRole", () =>
    {
        showConfirmDialog({ message: "Test" });
        const dialog = getDialog()!;
        expect(dialog.getAttribute("role")).toBe("alertdialog");
        fireKeydown("Escape");
    });

    test("dialog_HasAriaModal", () =>
    {
        showConfirmDialog({ message: "Test" });
        const dialog = getDialog()!;
        expect(dialog.getAttribute("aria-modal")).toBe("true");
        fireKeydown("Escape");
    });

    test("dialog_HasAriaLabelledby", () =>
    {
        showConfirmDialog({ message: "Test" });
        const dialog = getDialog()!;
        const labelledBy = dialog.getAttribute("aria-labelledby");
        expect(labelledBy).toBeTruthy();
        // Referenced element should exist
        const titleEl = document.querySelector(`#${labelledBy}`);
        expect(titleEl).not.toBeNull();
        fireKeydown("Escape");
    });

    test("dialog_HasAriaDescribedby", () =>
    {
        showConfirmDialog({ message: "Test" });
        const dialog = getDialog()!;
        const describedBy = dialog.getAttribute("aria-describedby");
        expect(describedBy).toBeTruthy();
        // Referenced element should exist
        const msgEl = document.querySelector(`#${describedBy}`);
        expect(msgEl).not.toBeNull();
        fireKeydown("Escape");
    });

    test("closeButton_HasAriaLabel", () =>
    {
        showConfirmDialog({ message: "Test" });
        const btn = getCloseButton()!;
        expect(btn.getAttribute("aria-label")).toBe("Close");
        fireKeydown("Escape");
    });
});

// ============================================================================
// VARIANTS
// ============================================================================

describe("variants", () =>
{
    test("dangerVariant_HasDangerClass", () =>
    {
        showConfirmDialog({
            message: "Delete?",
            variant: "danger",
        });
        const dialog = getDialog()!;
        expect(
            dialog.classList.contains("confirmdialog-danger")
        ).toBe(true);
        fireKeydown("Escape");
    });

    test("warningVariant_HasWarningClass", () =>
    {
        showConfirmDialog({
            message: "Caution?",
            variant: "warning",
        });
        const dialog = getDialog()!;
        expect(
            dialog.classList.contains("confirmdialog-warning")
        ).toBe(true);
        fireKeydown("Escape");
    });

    test("infoVariant_HasInfoClass", () =>
    {
        showConfirmDialog({
            message: "Note",
            variant: "info",
        });
        const dialog = getDialog()!;
        expect(
            dialog.classList.contains("confirmdialog-info")
        ).toBe(true);
        fireKeydown("Escape");
    });

    test("dangerVariant_UsesDangerButton", () =>
    {
        showConfirmDialog({
            message: "Delete?",
            variant: "danger",
        });
        const btn = getConfirmButton()!;
        expect(btn.classList.contains("btn-danger")).toBe(true);
        fireKeydown("Escape");
    });

    test("defaultVariant_UsesPrimaryButton", () =>
    {
        showConfirmDialog({ message: "Proceed?" });
        const btn = getConfirmButton()!;
        expect(btn.classList.contains("btn-primary")).toBe(true);
        fireKeydown("Escape");
    });
});

// ============================================================================
// OPTIONS — showCancel, labels
// ============================================================================

describe("options", () =>
{
    test("showCancel_False_HidesCancelButton", () =>
    {
        showConfirmDialog({
            message: "OK only",
            showCancel: false,
        });
        expect(getCancelButton()).toBeNull();
        fireKeydown("Escape");
    });

    test("confirmLabel_CustomText_SetsButtonText", () =>
    {
        showConfirmDialog({
            message: "Proceed?",
            confirmLabel: "Yes, do it",
        });
        const btn = getConfirmButton()!;
        expect(btn.textContent).toBe("Yes, do it");
        fireKeydown("Escape");
    });

    test("cancelLabel_CustomText_SetsButtonText", () =>
    {
        showConfirmDialog({
            message: "Proceed?",
            cancelLabel: "No thanks",
        });
        const btn = getCancelButton()!;
        expect(btn.textContent).toBe("No thanks");
        fireKeydown("Escape");
    });
});

// ============================================================================
// BACKDROP CLICK
// ============================================================================

describe("backdrop click", () =>
{
    test("backdropClick_WhenEnabled_ResolvesFalse", async () =>
    {
        const promise = showConfirmDialog({
            message: "Click outside?",
            closeOnBackdrop: true,
        });
        const backdrop = getBackdrop()!;
        backdrop.click();
        const result = await promise;
        expect(result).toBe(false);
    });
});

// ============================================================================
// CONTAINED MODE AND HANDLE (ADR-246)
// ============================================================================

describe("createConfirmDialog, contained (ADR-246)", () =>
{
    let host: HTMLElement;

    beforeEach(() =>
    {
        host = document.createElement("div");
        document.body.appendChild(host);
    });

    afterEach(() =>
    {
        document.body.innerHTML = "";
    });

    test("shows at once inside its container, not on the body, and is not modal", () =>
    {
        const dialog = createConfirmDialog({ message: "Publish?", contained: true, container: host });

        expect(host.querySelector(".confirmdialog-backdrop.confirmdialog-contained")).toBe(dialog.getElement());
        expect(host.querySelector(".confirmdialog")?.getAttribute("aria-modal")).toBe("false");
        dialog.destroy();
    });

    test("a page modal from createConfirmDialog waits for show(), as before", () =>
    {
        const dialog = createConfirmDialog({ message: "Publish?" });

        expect(getBackdrop()).toBeNull();
        void dialog.show();
        expect(getBackdrop()?.parentElement).toBe(document.body);
        expect(getBackdrop()?.classList.contains("confirmdialog-contained")).toBe(false);
        dialog.destroy();
    });

    test("throws when contained has no container element", () =>
    {
        expect(() => createConfirmDialog({ message: "Publish?", contained: true }))
            .toThrow(/options.container must be an element/);
    });

    test("takes no focus on open", () =>
    {
        const outside = document.createElement("input");
        document.body.appendChild(outside);
        outside.focus();

        const dialog = createConfirmDialog({ message: "Publish?", contained: true, container: host });

        expect(document.activeElement).toBe(outside);
        dialog.destroy();
    });

    test("an Escape outside the dialog does not cancel it; inside it does", () =>
    {
        const onCancel = vi.fn();
        const dialog = createConfirmDialog({ message: "Publish?", contained: true, container: host, onCancel });

        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(onCancel).not.toHaveBeenCalled();

        dialog.getElement()!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(onCancel).toHaveBeenCalledTimes(1);
        expect(host.children.length).toBe(0);
    });

    // #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
    test("a keydown with no key inside the dialog throws nothing, and Escape inside still cancels", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const onCancel = vi.fn();
        const dialog = createConfirmDialog({ message: "Publish?", contained: true, container: host, onCancel });

        dialog.getElement()!.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);

        expect(keyless).toEqual([]);
        expect(onCancel).not.toHaveBeenCalled();
        dialog.getElement()!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(onCancel).toHaveBeenCalledTimes(1);
    });

    test("clicking the contained root does not cancel, whatever closeOnBackdrop says", () =>
    {
        const onCancel = vi.fn();
        const dialog = createConfirmDialog({ message: "Publish?", contained: true, container: host, onCancel,
            closeOnBackdrop: true });

        dialog.getElement()!.click();

        expect(onCancel).not.toHaveBeenCalled();
        dialog.destroy();
    });

    test("confirm fires onConfirm, then the confirm channel, and resolves show()'s promise", async () =>
    {
        const order: string[] = [];
        const dialog = createConfirmDialog({ message: "Publish?", contained: true, container: host,
            onConfirm: () => order.push("callback") });
        dialog.on("confirm", (payload) => order.push(`channel ${JSON.stringify(payload)}`));
        const answer = dialog.show();

        host.querySelector<HTMLElement>(".confirmdialog-confirm")!.click();

        expect(order).toEqual(["callback", "channel {}"]);
        await expect(answer).resolves.toBe(true);
    });

    test("cancel fires the cancel channel; an unsubscribed handler does not fire", () =>
    {
        const kept = vi.fn();
        const dropped = vi.fn();
        const dialog = createConfirmDialog({ message: "Publish?", contained: true, container: host });
        dialog.on("cancel", kept);
        dialog.on("cancel", dropped)();

        host.querySelector<HTMLElement>(".confirmdialog-cancel")!.click();

        expect(kept).toHaveBeenCalledWith({});
        expect(dropped).not.toHaveBeenCalled();
    });

    test("on() rejects an unknown channel, and setData throws", () =>
    {
        const dialog = createConfirmDialog({ message: "Publish?", contained: true, container: host });

        expect(() => dialog.on("submit" as "confirm", () => undefined)).toThrow(/unknown channel "submit"/);
        expect(() => dialog.setData("rows", [])).toThrow(/no data slots/);
        dialog.destroy();
    });

    test("getState is empty and setState(getState()) changes nothing", () =>
    {
        const dialog = createConfirmDialog({ message: "Publish?", contained: true, container: host });

        dialog.setState(dialog.getState());

        expect(dialog.getState()).toEqual({});
        expect(host.querySelector(".confirmdialog")).not.toBeNull();
        dialog.destroy();
    });

    test("destroy removes the dialog without answering, and is idempotent", () =>
    {
        const onCancel = vi.fn();
        const dialog = createConfirmDialog({ message: "Publish?", contained: true, container: host, onCancel });

        dialog.destroy();
        dialog.destroy();

        expect(host.children.length).toBe(0);
        expect(onCancel).not.toHaveBeenCalled();
    });

    test("show() while open returns the same promise; after an answer it opens again", async () =>
    {
        const dialog = new ConfirmDialog({ message: "Publish?" });
        const first = dialog.show();

        expect(dialog.show()).toBe(first);
        getConfirmButton()!.click();
        await expect(first).resolves.toBe(true);

        const second = dialog.show();
        expect(second).not.toBe(first);
        expect(getBackdrop()).not.toBeNull();
        dialog.destroy();
    });
});

describe("createConfirmDialog refuses bad options (ERR-1, ERR-2)", () =>
{
    test("a missing message, or a container that is not an element, throws", () =>
    {
        expect(() => createConfirmDialog({} as never)).toThrow(/options.message is required/);
        expect(() => createConfirmDialog({ message: "m", container: null as never }))
            .toThrow(/options.container must be an element/);
    });
});

// ============================================================================
// SLIDE TO CONFIRM (specs/confirmdialog-slide.prd.md)
// ============================================================================

describe("slide to confirm", () =>
{
    function handle(): HTMLElement
    {
        return document.querySelector<HTMLElement>(".confirmdialog-slide-handle")!;
    }

    function slideLabel(): HTMLElement
    {
        return document.querySelector<HTMLElement>(".confirmdialog-slide-label")!;
    }

    function live(): string
    {
        return document.querySelector(".confirmdialog-slide-live")!.textContent ?? "";
    }

    /** jsdom lays nothing out: a 300 px track with a 36 px handle leaves 264 px of travel. */
    function sizeTrack(): void
    {
        Object.defineProperty(handle().parentElement!, "clientWidth", { configurable: true, value: 300 });
        Object.defineProperty(handle(), "offsetWidth", { configurable: true, value: 36 });
    }

    function pointer(type: string, x: number): void
    {
        handle().dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1,
            pointerType: "touch", clientX: x, clientY: 10 }));
    }

    beforeEach(() =>
    {
        HTMLElement.prototype.setPointerCapture = vi.fn();
    });

    afterEach(() =>
    {
        vi.useRealTimers();
        document.querySelectorAll(".confirmdialog-backdrop").forEach((el) => el.remove());
    });

    test("without slide, the dialog has its confirm button and no track", () =>
    {
        const dialog = createConfirmDialog({ message: "Delete?" });
        void dialog.show();

        expect(getConfirmButton()).not.toBeNull();
        expect(document.querySelector(".confirmdialog-slide")).toBeNull();
        dialog.destroy();
    });

    test("with slide, a track replaces the confirm button, and its handle is named and described", () =>
    {
        const dialog = createConfirmDialog({ message: "Purge?", confirmLabel: "Purge", variant: "danger",
            slide: { label: "Slide to purge 12 records", icon: "trash" } });
        void dialog.show();

        expect(getConfirmButton()).toBeNull();
        expect(handle().tagName).toBe("BUTTON");
        expect(handle().getAttribute("aria-label")).toBe("Purge");
        expect(document.getElementById(handle().getAttribute("aria-describedby")!)!.textContent)
            .toBe("Slide to purge 12 records");
        expect(handle().querySelector(".bi-trash")).not.toBeNull();
        expect(document.activeElement).toBe(handle());
        dialog.destroy();
    });

    test("an empty slide uses the English defaults", () =>
    {
        const dialog = createConfirmDialog({ message: "Purge?", slide: {} });
        void dialog.show();

        expect(slideLabel().textContent).toBe("Slide to confirm");
        expect(handle().querySelector(".bi-arrow-right")).not.toBeNull();
        dialog.destroy();
    });

    test("a first press arms and announces, and a second press confirms", async () =>
    {
        const onConfirm = vi.fn();
        const dialog = createConfirmDialog({ message: "Purge?", onConfirm,
            slide: { pressAgain: "Press again to purge" } });
        const answer = dialog.show();

        handle().click();
        expect(onConfirm).not.toHaveBeenCalled();
        expect(slideLabel().textContent).toBe("Press again to purge");
        expect(live()).toBe("Press again to purge");

        handle().click();
        await expect(answer).resolves.toBe(true);
        expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    test("the arm runs out after 3 seconds, and the next press arms again", () =>
    {
        vi.useFakeTimers();
        const onConfirm = vi.fn();
        const dialog = createConfirmDialog({ message: "Purge?", onConfirm, slide: {} });
        void dialog.show();

        handle().click();
        vi.advanceTimersByTime(3000);
        expect(slideLabel().textContent).toBe("Slide to confirm");
        expect(live()).toBe("");

        handle().click();
        expect(onConfirm).not.toHaveBeenCalled();
        expect(live()).toBe("Press again to confirm");
        dialog.destroy();
    });

    test("a drag past most of the track confirms", async () =>
    {
        const dialog = createConfirmDialog({ message: "Purge?", slide: {} });
        const answer = dialog.show();

        sizeTrack();
        pointer("pointerdown", 0);
        pointer("pointermove", 240);
        pointer("pointerup", 240);

        await expect(answer).resolves.toBe(true);
        expect(getBackdrop()).toBeNull();
    });

    test("a short drag springs back, and its click does not arm the handle", () =>
    {
        const onConfirm = vi.fn();
        const dialog = createConfirmDialog({ message: "Purge?", onConfirm, slide: {} });
        void dialog.show();

        sizeTrack();
        pointer("pointerdown", 0);
        pointer("pointermove", 150);
        expect(handle().style.transform).toBe("translateX(150px)");

        pointer("pointerup", 150);
        handle().click();

        expect(handle().style.transform).toBe("");
        expect(live()).toBe("");
        expect(onConfirm).not.toHaveBeenCalled();
        dialog.destroy();
    });

    test("pointercancel springs back, even past the threshold", () =>
    {
        const onConfirm = vi.fn();
        const dialog = createConfirmDialog({ message: "Purge?", onConfirm, slide: {} });
        void dialog.show();

        sizeTrack();
        pointer("pointerdown", 0);
        pointer("pointermove", 260);
        pointer("pointercancel", 260);

        expect(handle().style.transform).toBe("");
        expect(onConfirm).not.toHaveBeenCalled();
        dialog.destroy();
    });

    test("the handle is in the focus trap, and Ctrl+C copies the track label", () =>
    {
        const writeText = vi.fn(() => Promise.resolve());
        Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
        const dialog = createConfirmDialog({ message: "Purge?", slide: { label: "Slide to purge" } });
        void dialog.show();

        getCloseButton()!.focus();
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true,
            cancelable: true }));
        expect(document.activeElement).toBe(handle());

        document.dispatchEvent(new KeyboardEvent("keydown", { key: "c", ctrlKey: true, bubbles: true }));
        expect(writeText).toHaveBeenCalledWith("[Title] Confirm\n[Message] Purge?\n[Cancel] [Slide to purge]");
        dialog.destroy();
    });
});
