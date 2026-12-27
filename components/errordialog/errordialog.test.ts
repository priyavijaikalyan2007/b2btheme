/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * TESTS: ErrorDialog
 * Comprehensive unit tests for the ErrorDialog literate error modal component.
 * Tests cover: factory function, class API, options, DOM structure, ARIA
 * accessibility, action buttons, callbacks, keyboard, and edge cases.
 *
 * Copyright (c) 2026 PVK2007. All rights reserved.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import { createErrorDialog, ErrorDialog, showErrorDialog, LiterateError } from "./errordialog";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLDivElement;

/** Stub Bootstrap Modal to avoid dependency on Bootstrap JS. */
function stubBootstrapModal(): void
{
    class FakeModal
    {
        show = vi.fn();
        hide = vi.fn();
        dispose = vi.fn();
    }

    (window as unknown as Record<string, unknown>)["bootstrap"] = {
        Modal: FakeModal,
    };
}

function getModalEl(): HTMLElement | null
{
    return container.querySelector(".modal");
}

function getTitleText(): string
{
    const titleSpan = container.querySelector(".modal-title span");
    return titleSpan?.textContent ?? "";
}

function getMessageText(): string
{
    const msg = container.querySelector(".errordialog-message");
    return msg?.textContent ?? "";
}

function getSuggestionBox(): HTMLElement | null
{
    return container.querySelector(".errordialog-suggestion");
}

function getCloseButton(): HTMLElement | null
{
    return container.querySelector(".btn-close");
}

function getFooterCloseButton(): HTMLElement | null
{
    const buttons = container.querySelectorAll(".modal-footer button");
    for (const btn of buttons)
    {
        if (btn.textContent === "Close")
        {
            return btn as HTMLElement;
        }
    }
    return null;
}

function getRetryButton(): HTMLElement | null
{
    const buttons = container.querySelectorAll(".modal-footer button");
    for (const btn of buttons)
    {
        if (btn.textContent === "Retry")
        {
            return btn as HTMLElement;
        }
    }
    return null;
}

function getTechnicalPre(): HTMLElement | null
{
    return container.querySelector(".errordialog-technical");
}

function getCopyButton(): HTMLElement | null
{
    return container.querySelector(".errordialog-copy-btn");
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    vi.useFakeTimers();
    container = document.createElement("div");
    container.id = "test-error-container";
    document.body.appendChild(container);
    stubBootstrapModal();
});

afterEach(() =>
{
    container.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

// ============================================================================
// FACTORY — ErrorDialog class
// ============================================================================

describe("ErrorDialog constructor", () =>
{
    test("constructor_WithValidContainerId_CreatesInstance", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        expect(dialog).toBeDefined();
        expect(dialog).toBeInstanceOf(ErrorDialog);
    });

    test("show_WithTitleAndMessage_InjectsModalIntoDom", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "Oops", message: "Something broke." });
        expect(getModalEl()).not.toBeNull();
    });

    test("show_WithoutTitleOrMessage_DoesNotInjectModal", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "", message: "" });
        expect(getModalEl()).toBeNull();
    });

    test("show_WithMissingContainer_LogsError", () =>
    {
        const spy = vi.spyOn(console, "error").mockImplementation(() => {});
        const dialog = new ErrorDialog("nonexistent-id");
        dialog.show({ title: "Error", message: "Msg" });
        expect(spy).toHaveBeenCalled();
    });
});

// ============================================================================
// CONVENIENCE FUNCTION — showErrorDialog
// ============================================================================

describe("showErrorDialog", () =>
{
    test("showErrorDialog_WithValidArgs_CreatesModal", () =>
    {
        showErrorDialog("test-error-container", {
            title: "Save Failed",
            message: "Could not save the document.",
        });
        expect(getModalEl()).not.toBeNull();
    });
});

// ============================================================================
// DOM STRUCTURE
// ============================================================================

describe("DOM structure", () =>
{
    test("show_CreatesModalWithDialogAndContent", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "Err", message: "Msg" });

        const modal = getModalEl()!;
        expect(modal.querySelector(".modal-dialog")).not.toBeNull();
        expect(modal.querySelector(".modal-content")).not.toBeNull();
    });

    test("show_RendersHeaderBodyFooter", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "Err", message: "Msg" });

        expect(container.querySelector(".modal-header")).not.toBeNull();
        expect(container.querySelector(".modal-body")).not.toBeNull();
        expect(container.querySelector(".modal-footer")).not.toBeNull();
    });

    test("show_RendersHeaderIcon", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "Error", message: "Msg" });

        const icon = container.querySelector(
            ".modal-title .bi-exclamation-octagon-fill"
        );
        expect(icon).not.toBeNull();
    });

    test("show_DialogHasCenteredClass", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "Err", message: "Msg" });

        const dialogDiv = container.querySelector(".modal-dialog");
        expect(
            dialogDiv?.classList.contains("modal-dialog-centered")
        ).toBe(true);
    });
});

// ============================================================================
// OPTIONS — TITLE AND MESSAGE
// ============================================================================

describe("title and message", () =>
{
    test("show_WithTitle_RendersTitleText", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "Network Error", message: "Failed to fetch." });
        expect(getTitleText()).toBe("Network Error");
    });

    test("show_WithMessage_RendersMessageText", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "Error", message: "Something went wrong." });
        expect(getMessageText()).toBe("Something went wrong.");
    });

    test("show_WithoutTitle_DefaultsToError", () =>
    {
        const dialog = new ErrorDialog("test-error-container");

        // The three comments this replaces are the author reasoning
        // aloud and stopping at "Let's use undefined title", with no
        // assertion written. They also got the guard backwards: it is
        // `!title && !message`, so a message alone is shown.
        dialog.show({ title: "", message: "Msg goes here" });

        expect(getTitleText()).toBe("Error");
        expect(getMessageText()).toBe("Msg goes here");

        dialog.destroy();
    });

    test("show_WithNeitherTitleNorMessage_IsNotShown", () =>
    {
        // The other half of the guard, which the abandoned comment was
        // reaching for and never reached.
        const dialog = new ErrorDialog("test-error-container");

        dialog.show({ title: "", message: "" });

        expect(container.querySelector(".modal")).toBeNull();

        dialog.destroy();
    });

    test("show_WithOnlyMessage_StillShowsDialog", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "E", message: "Has content" });
        expect(getModalEl()).not.toBeNull();
    });
});

// ============================================================================
// OPTIONS — SUGGESTION
// ============================================================================

describe("suggestion", () =>
{
    test("show_WithSuggestion_RendersSuggestionBox", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({
            title: "Error",
            message: "Msg",
            suggestion: "Try again later.",
        });
        const box = getSuggestionBox();
        expect(box).not.toBeNull();
    });

    test("show_WithSuggestion_DisplaysSuggestionText", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({
            title: "Error",
            message: "Msg",
            suggestion: "Check your connection.",
        });
        const box = getSuggestionBox()!;
        expect(box.textContent).toContain("Check your connection.");
    });

    test("show_WithSuggestion_HasAlertRole", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({
            title: "Error",
            message: "Msg",
            suggestion: "Retry.",
        });
        const box = getSuggestionBox()!;
        expect(box.getAttribute("role")).toBe("alert");
    });

    test("show_WithoutSuggestion_NoSuggestionBox", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "Error", message: "Msg" });
        expect(getSuggestionBox()).toBeNull();
    });
});

// ============================================================================
// OPTIONS — TECHNICAL DETAILS
// ============================================================================

describe("technical details", () =>
{
    test("show_WithErrorCode_RendersTechnicalAccordion", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({
            title: "Error",
            message: "Msg",
            errorCode: "ERR_001",
        });
        expect(container.querySelector(".accordion")).not.toBeNull();
    });

    test("show_WithTechnicalDetail_DisplaysInPre", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({
            title: "Error",
            message: "Msg",
            technicalDetail: "Stack trace here",
        });
        const pre = getTechnicalPre()!;
        expect(pre.textContent).toContain("Stack trace here");
    });

    test("show_WithCorrelationId_DisplaysInTechnicalBlock", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({
            title: "Error",
            message: "Msg",
            correlationId: "abc-123",
        });
        const pre = getTechnicalPre()!;
        expect(pre.textContent).toContain("Correlation ID: abc-123");
    });

    test("show_WithTimestamp_DisplaysInTechnicalBlock", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({
            title: "Error",
            message: "Msg",
            timestamp: "2026-03-19T12:00:00Z",
        });
        const pre = getTechnicalPre()!;
        expect(pre.textContent).toContain("2026-03-19T12:00:00Z");
    });

    test("show_WithContext_DisplaysKeyValuePairs", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({
            title: "Error",
            message: "Msg",
            context: { browser: "Chrome", os: "Linux" },
        });
        const pre = getTechnicalPre()!;
        expect(pre.textContent).toContain("browser: Chrome");
        expect(pre.textContent).toContain("os: Linux");
    });

    test("show_WithNoTechnicalInfo_NoAccordion", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "Error", message: "Simple msg" });
        expect(container.querySelector(".accordion")).toBeNull();
    });

    test("show_WithTechnicalDetail_HasCopyButton", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({
            title: "Error",
            message: "Msg",
            technicalDetail: "trace",
        });
        expect(getCopyButton()).not.toBeNull();
    });
});

// ============================================================================
// OPTIONS — RETRY BUTTON
// ============================================================================

describe("retry button", () =>
{
    test("show_WithOnRetry_RendersRetryButton", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({
            title: "Error",
            message: "Msg",
            onRetry: vi.fn(),
        });
        expect(getRetryButton()).not.toBeNull();
    });

    test("show_WithOnRetry_RetryButtonCallsCallback", () =>
    {
        const onRetry = vi.fn();
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({
            title: "Error",
            message: "Msg",
            onRetry,
        });
        const btn = getRetryButton()!;
        btn.click();
        expect(onRetry).toHaveBeenCalledOnce();
    });

    test("show_WithoutOnRetry_NoRetryButton", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "Error", message: "Msg" });
        expect(getRetryButton()).toBeNull();
    });
});

// ============================================================================
// CLOSE BUTTON
// ============================================================================

describe("close button", () =>
{
    test("show_AlwaysRendersHeaderCloseButton", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "Error", message: "Msg" });
        expect(getCloseButton()).not.toBeNull();
    });

    test("show_CloseButtonHasAriaLabel", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "Error", message: "Msg" });
        const btn = getCloseButton()!;
        expect(btn.getAttribute("aria-label")).toBe("Close");
    });

    test("show_AlwaysRendersFooterCloseButton", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "Error", message: "Msg" });
        expect(getFooterCloseButton()).not.toBeNull();
    });
});

// ============================================================================
// ARIA ACCESSIBILITY
// ============================================================================

describe("ARIA attributes", () =>
{
    test("show_ModalHasAriaLabelledby", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "Error", message: "Msg" });
        const modal = getModalEl()!;
        const labelledBy = modal.getAttribute("aria-labelledby");
        expect(labelledBy).toBeTruthy();
        // The referenced element should exist
        const titleEl = container.querySelector(`#${labelledBy}`);
        expect(titleEl).not.toBeNull();
    });

    test("show_ModalHasTabindexMinusOne", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "Error", message: "Msg" });
        const modal = getModalEl()!;
        expect(modal.getAttribute("tabindex")).toBe("-1");
    });

    test("show_ModalHasAriaHidden", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "Error", message: "Msg" });
        const modal = getModalEl()!;
        expect(modal.getAttribute("aria-hidden")).toBe("true");
    });
});

// ============================================================================
// INSTANCE METHODS — hide, destroy
// ============================================================================

describe("instance methods", () =>
{
    test("destroy_RemovesModalFromDom", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "Error", message: "Msg" });
        expect(getModalEl()).not.toBeNull();

        dialog.destroy();
        expect(getModalEl()).toBeNull();
    });

    test("destroy_CalledTwice_IsIdempotent", () =>
    {
        const dialog = new ErrorDialog("test-error-container");
        dialog.show({ title: "Error", message: "Msg" });
        const probe = destroyProbe();

        dialog.destroy();
        const first = probe.total();
        dialog.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        probe.restore();
    });

    test("hide_WhenNoModal_DoesNotThrow", () =>
    {
        // DEBT-TEST-1b. Hiding what was never shown must leave the
        // document with no dialog in it, which is the claim the name
        // makes once "does not throw" is taken as read (ADR-215).
        const dialog = new ErrorDialog("test-error-container");

        dialog.hide();

        expect(document.querySelector(".modal.show")).toBeNull();
    });
});

// ============================================================================
// CONTAINED MODE AND HANDLE (ADR-246)
// ============================================================================

describe("createErrorDialog, contained (ADR-246)", () =>
{
    const ERROR = { title: "Sync failed", message: "The document could not sync.", technicalDetail: "HTTP 503" };

    test("shows in place in its container with no Bootstrap Modal and no dismiss attribute", () =>
    {
        const modalSpy = vi.fn();
        (window as unknown as Record<string, unknown>)["bootstrap"] = { Modal: modalSpy };

        const dialog = createErrorDialog("test-error-container", { ...ERROR, contained: true });

        expect(getModalEl()).toBe(dialog.getElement());
        expect(getModalEl()?.classList.contains("errordialog-contained")).toBe(true);
        expect(getModalEl()?.classList.contains("fade")).toBe(false);
        expect(getModalEl()?.getAttribute("aria-modal")).toBe("false");
        expect(container.querySelectorAll("[data-bs-dismiss]").length).toBe(0);
        expect(modalSpy).not.toHaveBeenCalled();
        dialog.destroy();
    });

    test("a page dialog from createErrorDialog is a Bootstrap Modal, as before", () =>
    {
        const dialog = createErrorDialog("test-error-container", ERROR);

        expect(getModalEl()?.classList.contains("fade")).toBe(true);
        expect(container.querySelectorAll("[data-bs-dismiss='modal']").length).toBe(2);
        dialog.destroy();
    });

    test("Close fires the close channel and removes the dialog", () =>
    {
        const onClose = vi.fn();
        const dialog = createErrorDialog("test-error-container", { ...ERROR, contained: true });
        dialog.on("close", onClose);

        getCloseButton()!.click();

        expect(onClose).toHaveBeenCalledWith({});
        expect(getModalEl()).toBeNull();
    });

    test("Escape inside closes it; an Escape on the page does not", () =>
    {
        const onClose = vi.fn();
        const dialog = createErrorDialog("test-error-container", { ...ERROR, contained: true });
        dialog.on("close", onClose);

        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(onClose).not.toHaveBeenCalled();

        dialog.getElement()!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    // #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
    test("a keydown with no key inside the dialog throws nothing, and Escape inside still closes it", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const onClose = vi.fn();
        const dialog = createErrorDialog("test-error-container", { ...ERROR, contained: true });
        dialog.on("close", onClose);

        dialog.getElement()!.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);

        expect(keyless).toEqual([]);
        expect(onClose).not.toHaveBeenCalled();
        dialog.getElement()!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    test("showRetry puts up Retry without onRetry; onRetry fires before the retry channel", () =>
    {
        const order: string[] = [];
        const dialog = createErrorDialog("test-error-container", { ...ERROR, contained: true,
            onRetry: () => order.push("callback") });
        dialog.on("retry", () => order.push("channel"));

        container.querySelector<HTMLElement>(".errordialog-retry")!.click();
        expect(order).toEqual(["callback", "channel"]);
        expect(getModalEl()).not.toBeNull();
        dialog.destroy();

        createErrorDialog("test-error-container", { ...ERROR, contained: true, showRetry: true });
        expect(container.querySelector(".errordialog-retry")).not.toBeNull();
    });

    test("without onRetry or showRetry there is no Retry button, as before", () =>
    {
        createErrorDialog("test-error-container", { ...ERROR, contained: true });

        expect(container.querySelector(".errordialog-retry")).toBeNull();
    });

    test("the handle has no state or slots, and destroy is idempotent without a close event", () =>
    {
        const onClose = vi.fn();
        const dialog = createErrorDialog("test-error-container", { ...ERROR, contained: true });
        dialog.on("close", onClose);

        dialog.setState(dialog.getState());
        expect(dialog.getState()).toEqual({});
        expect(() => dialog.setData("rows", [])).toThrow(/no data slots/);
        expect(() => dialog.on("submit" as "close", () => undefined)).toThrow(/unknown channel "submit"/);

        dialog.destroy();
        dialog.destroy();
        expect(getModalEl()).toBeNull();
        expect(onClose).not.toHaveBeenCalled();
    });
});

describe("createErrorDialog refuses a missing required option (ERR-2)", () =>
{
    test("title and message are each required", () =>
    {
        expect(() => createErrorDialog("test-error-container", { message: "m" } as never))
            .toThrow(/options.title is required/);
        expect(() => createErrorDialog("test-error-container", { title: "t" } as never))
            .toThrow(/options.message is required/);
    });
});
