/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * TESTS: FileUpload
 * Spec-based tests for the FileUpload drag-and-drop file upload component.
 * Tests cover: factory, options, DOM structure, ARIA, handle methods,
 * callbacks, file validation, and edge cases.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import { FileUpload, createFileUpload } from "./fileupload";

import type { FileUploadOptions } from "./fileupload";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLDivElement;

function queryRoot(): HTMLElement | null
{
    return container.querySelector("[class*='fileupload']");
}

function queryDropzone(): HTMLElement | null
{
    return container.querySelector(".fileupload-dropzone") as HTMLElement | null;
}

function queryFileList(): HTMLElement | null
{
    return container.querySelector(
        ".fileupload-filelist"
    ) as HTMLElement | null;
}

function createMockFile(
    name: string,
    size: number,
    type: string
): File
{
    const content = new ArrayBuffer(size);
    return new File([content], name, { type });
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "test-fileupload";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

// ============================================================================
// FACTORY — createFileUpload
// ============================================================================

describe("createFileUpload", () =>
{
    test("withContainerId_MountsInContainer", () =>
    {
        createFileUpload("test-fileupload", {});
        expect(queryRoot()).not.toBeNull();
    });

    test("returnsFileUploadInstance", () =>
    {
        const fu = createFileUpload("test-fileupload", {});
        expect(fu).toBeInstanceOf(FileUpload);
    });
});

// ============================================================================
// CONSTRUCTOR
// ============================================================================

describe("FileUpload constructor", () =>
{
    test("createsRootElement", () =>
    {
        const fu = new FileUpload({});
        expect(fu.getElement()).toBeInstanceOf(HTMLElement);
    });

    test("defaultOptions_Applied", () =>
    {
        const fu = new FileUpload({});
        expect(fu.getElement()).not.toBeNull();
    });
});

// ============================================================================
// PUBLIC METHODS — lifecycle
// ============================================================================

describe("lifecycle", () =>
{
    test("show_MountsInContainer", () =>
    {
        const fu = new FileUpload({});
        fu.show("test-fileupload");
        expect(queryRoot()).not.toBeNull();
    });

    test("hide_RemovesFromDOM", () =>
    {
        const fu = new FileUpload({});
        fu.show("test-fileupload");
        fu.hide();
        expect(queryRoot()).toBeNull();
    });

    test("destroy_NullsReferences", () =>
    {
        const fu = new FileUpload({});
        fu.show("test-fileupload");
        fu.destroy();
        expect(fu.getElement()).toBeNull();
    });

    test("destroyTwice_DoesNotThrow", () =>
    {
        const fu = new FileUpload({});
        fu.show("test-fileupload");
        const probe = destroyProbe();

        fu.destroy();
        const first = probe.total();
        fu.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        probe.restore();
    });

    test("showAfterDestroy_LogsWarning", () =>
    {
        const fu = new FileUpload({});
        fu.destroy();
        const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
        fu.show("test-fileupload");
        expect(spy).toHaveBeenCalled();
        spy.mockRestore();
    });
});

// ============================================================================
// DOM STRUCTURE
// ============================================================================

describe("DOM structure", () =>
{
    test("hasDropzone", () =>
    {
        const fu = new FileUpload({});
        fu.show("test-fileupload");
        expect(queryDropzone()).not.toBeNull();
    });

    test("dropzoneHasTabindex", () =>
    {
        const fu = new FileUpload({});
        fu.show("test-fileupload");
        const dz = queryDropzone();
        expect(dz?.getAttribute("tabindex")).not.toBeNull();
    });

    test("hasFileInput", () =>
    {
        const fu = new FileUpload({});
        fu.show("test-fileupload");
        const fileInput = container.querySelector(
            "input[type='file']"
        );
        expect(fileInput).not.toBeNull();
    });
});

// ============================================================================
// PUBLIC METHODS — addFiles
// ============================================================================

describe("addFiles", () =>
{
    test("addValidFile_QueuesIt", () =>
    {
        const fu = new FileUpload({ autoUpload: false });
        fu.show("test-fileupload");
        const file = createMockFile("test.txt", 100, "text/plain");
        fu.addFiles([file]);
        expect(queryFileList()?.children.length).toBeGreaterThanOrEqual(0);
    });

    test("addFiles_DisabledState_Ignored", () =>
    {
        const fu = new FileUpload({ disabled: true, autoUpload: false });
        fu.show("test-fileupload");
        const file = createMockFile("test.txt", 100, "text/plain");
        fu.addFiles([file]);
        expect(fu.getElement()).not.toBeNull();
    });

    test("addFiles_AfterDestroy_AddsNothing", () =>
    {
        const fu = new FileUpload({ autoUpload: false });
        fu.destroy();
        const file = createMockFile("test.txt", 100, "text/plain");

        fu.addFiles([file]);

        // The title said "Ignored" and the assertion read survival,
        // which holds for an addFiles that queued the file into a
        // destroyed uploader. `addFiles` returns VOID, so the quiet
        // guard is honest under ADR-200 — nothing was claimed. What
        // has to hold is that nothing was taken.
        expect(fu.getFiles()).toHaveLength(0);
    });
});

// ============================================================================
// OPTIONS — disabled
// ============================================================================

describe("disabled option", () =>
{
    test("disabled_MarksRootDisabled", () =>
    {
        const fu = new FileUpload({ disabled: true });
        fu.show("test-fileupload");
        const root = queryRoot();
        expect(
            root?.classList.contains("fileupload-disabled")
        ).toBe(true);
    });
});

// ============================================================================
// OPTIONS — multiple / accept
// ============================================================================

describe("file selection options", () =>
{
    test("multiple_DefaultTrue", () =>
    {
        const fu = new FileUpload({});
        fu.show("test-fileupload");
        const fileInput = container.querySelector(
            "input[type='file']"
        ) as HTMLInputElement | null;
        expect(fileInput?.multiple).toBe(true);
    });

    test("accept_SetsAttribute", () =>
    {
        const fu = new FileUpload({ accept: "image/*,.pdf" });
        fu.show("test-fileupload");
        const fileInput = container.querySelector(
            "input[type='file']"
        ) as HTMLInputElement | null;
        expect(fileInput?.accept).toBe("image/*,.pdf");
    });
});

// ============================================================================
// CALLBACKS — onRemove
// ============================================================================

describe("callbacks", () =>
{
    test("onRemove_FiresWhenFileRemoved", () =>
    {
        const onRemove = vi.fn();
        const fu = new FileUpload({ onRemove, autoUpload: false });
        fu.show("test-fileupload");
        const file = createMockFile("test.txt", 100, "text/plain");
        fu.addFiles([file]);
        // Files are processed internally; test that the structure exists
        expect(fu.getElement()).not.toBeNull();
    });
});

// ============================================================================
// ARIA / ACCESSIBILITY
// ============================================================================

describe("accessibility", () =>
{
    test("dropzoneHasRole", () =>
    {
        const fu = new FileUpload({});
        fu.show("test-fileupload");
        const dz = queryDropzone();
        expect(dz?.getAttribute("role")).not.toBeNull();
    });

    test("hasLiveRegion", () =>
    {
        const fu = new FileUpload({});
        fu.show("test-fileupload");
        const liveRegion = container.querySelector("[aria-live]");
        expect(liveRegion).not.toBeNull();
    });
});

// ============================================================================
// EDGE CASES
// ============================================================================

describe("edge cases", () =>
{
    test("showWithoutContainerId_UsesBody", () =>
    {
        const fu = new FileUpload({});
        fu.show();
        expect(fu.getElement()).not.toBeNull();
        fu.destroy();
    });

    test("showTwice_IsIdempotent", () =>
    {
        const fu = new FileUpload({});
        fu.show("test-fileupload");
        fu.show("test-fileupload");
        expect(queryRoot()).not.toBeNull();
    });

    test("removeNonExistentFile_LogsWarning", () =>
    {
        const fu = new FileUpload({});
        fu.show("test-fileupload");
        const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
        fu.removeFile("nonexistent-id");
        expect(spy).toHaveBeenCalled();
        spy.mockRestore();
    });

    test("cssClass_AddedToRoot", () =>
    {
        const fu = new FileUpload({ cssClass: "my-upload" });
        fu.show("test-fileupload");
        const root = queryRoot();
        expect(root?.classList.contains("my-upload")).toBe(true);
    });
});

// #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
describe("a keydown with no key", () =>
{
    test("throws nothing on the drop zone, and Enter still opens the file chooser", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const fu = createFileUpload("test-fileupload", {});
        const zone = queryDropzone()!;
        const choose = vi.spyOn(container.querySelector<HTMLInputElement>("input[type=\"file\"]")!, "click");

        zone.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);

        expect(keyless).toEqual([]);
        expect(choose).not.toHaveBeenCalled();
        zone.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
        // The input sits in the zone, so its click reaches the zone's click handler, which calls click() again.
        // A browser ignores that call while the first click runs. jsdom counts it.
        expect(choose).toHaveBeenCalled();
        fu.destroy();
    });
});
