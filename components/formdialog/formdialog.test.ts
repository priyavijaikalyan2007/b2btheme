/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * TESTS: FormDialog
 * Spec-based tests for the FormDialog modal form builder component.
 * Tests cover: factory function, options/defaults, DOM structure, ARIA,
 * handle methods (getValue/setValue/destroy), callbacks, keyboard, edge cases.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import { createFormDialog } from "./formdialog";
// warnOnDirty asks through ConfirmDialog, which publishes window.showConfirmDialog.
import "../confirmdialog/confirmdialog";
import type { FormDialogOptions, FormFieldDef, FormDialog } from "./formdialog";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLDivElement;

function defaultOptions(overrides?: Partial<FormDialogOptions>): FormDialogOptions
{
    return {
        title: "Test Form",
        fields: [
            { name: "username", label: "Username", type: "text" },
        ],
        onSubmit: vi.fn(),
        ...overrides,
    };
}

function getDialog(): HTMLElement | null
{
    return document.querySelector(".formdialog");
}

function getBackdrop(): HTMLElement | null
{
    return document.querySelector(".formdialog-backdrop");
}

function getTitle(el: HTMLElement): string
{
    const t = el.querySelector(".formdialog-title");
    return t?.textContent ?? "";
}

function getInput(el: HTMLElement, name: string): HTMLInputElement | null
{
    return el.querySelector(`[name="${name}"]`) as HTMLInputElement | null;
}

function getSubmitBtn(el: HTMLElement): HTMLElement | null
{
    return el.querySelector(".formdialog-btn-submit") as HTMLElement | null;
}

function getCancelBtn(el: HTMLElement): HTMLElement | null
{
    return el.querySelector(".formdialog-btn-cancel") as HTMLElement | null;
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    vi.useFakeTimers();
    container = document.createElement("div");
    container.id = "test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    const dialogs = document.querySelectorAll(".formdialog-overlay");
    dialogs.forEach((d) => d.remove());
    container.remove();
    vi.useRealTimers();
});

// ============================================================================
// FACTORY FUNCTION
// ============================================================================

describe("createFormDialog", () =>
{
    test("withValidOptions_ReturnsHandleObject", () =>
    {
        const handle = createFormDialog(defaultOptions());
        expect(handle).toBeDefined();
        expect(typeof handle.show).toBe("function");
        expect(typeof handle.close).toBe("function");
        expect(typeof handle.destroy).toBe("function");
        handle.destroy();
    });

    test("withValidOptions_ReturnsGetElementMethod", () =>
    {
        const handle = createFormDialog(defaultOptions());
        handle.show();
        vi.advanceTimersByTime(300);
        const el = handle.getElement();
        expect(el).toBeInstanceOf(HTMLElement);
        handle.destroy();
    });

    test("withValidOptions_ProvidesGetValueSetValue", () =>
    {
        const handle = createFormDialog(defaultOptions());
        expect(typeof handle.getValue).toBe("function");
        expect(typeof handle.setValue).toBe("function");
        handle.destroy();
    });
});

// ============================================================================
// OPTIONS & DEFAULTS
// ============================================================================

describe("FormDialog options and defaults", () =>
{
    // THE BLOCK THE CEILING GAINED WHEN THE EXEMPTION NARROWED
    // (ADR-216). `querySelector` returns null when the selector
    // misses and `expect(null).toBeDefined()` passes, so the old
    // assertion could not fail -- and `md` was named in the title
    // and read nowhere. The size shows up twice, as a class and as
    // a max-width, and both come from DEFAULT_SIZE.
    test("withDefaultSize_UsesMdSize", () =>
    {
        const handle = createFormDialog(defaultOptions());
        handle.show();
        vi.advanceTimersByTime(300);

        const dialog = handle.getElement()
            .querySelector<HTMLElement>(".formdialog-dialog")!;

        expect(dialog.classList.contains("formdialog-dialog-md")).toBe(true);
        expect(dialog.style.maxWidth).toBe("550px");
        handle.destroy();
    });

    // Apps request of 9 December 2026: ExpressionBuilder's row needs about 1,150 px, and xl stops at 960.
    test("wide is 70% of the viewport and never under 960 px", () =>
    {
        const handle = createFormDialog({ ...defaultOptions(), size: "wide" });
        handle.show();
        vi.advanceTimersByTime(300);

        const dialog = handle.getElement().querySelector<HTMLElement>(".formdialog-dialog")!;

        expect(dialog.classList.contains("formdialog-dialog-wide")).toBe(true);
        expect(dialog.style.maxWidth).toBe("max(960px, 70vw)");
        handle.destroy();
    });

    test("withCustomTitle_DisplaysTitle", () =>
    {
        const handle = createFormDialog(defaultOptions({ title: "My Custom Form" }));
        handle.show();
        vi.advanceTimersByTime(300);
        const el = handle.getElement();
        expect(getTitle(el)).toBe("My Custom Form");
        handle.destroy();
    });

    test("withSubmitLabel_DisplaysCustomLabel", () =>
    {
        const handle = createFormDialog(defaultOptions({ submitLabel: "Save" }));
        handle.show();
        vi.advanceTimersByTime(300);
        const submitBtn = getSubmitBtn(handle.getElement());
        expect(submitBtn?.textContent).toContain("Save");
        handle.destroy();
    });

    test("withCancelLabel_DisplaysCustomLabel", () =>
    {
        const handle = createFormDialog(defaultOptions({ cancelLabel: "Discard" }));
        handle.show();
        vi.advanceTimersByTime(300);
        const cancelBtn = getCancelBtn(handle.getElement());
        expect(cancelBtn?.textContent).toContain("Discard");
        handle.destroy();
    });

    test("withCssClass_AppliesCustomClass", () =>
    {
        const handle = createFormDialog(defaultOptions({ cssClass: "my-custom" }));
        handle.show();
        vi.advanceTimersByTime(300);
        const el = handle.getElement();
        expect(el.classList.contains("my-custom")).toBe(true);
        handle.destroy();
    });
});

// ============================================================================
// DOM STRUCTURE
// ============================================================================

describe("FormDialog DOM structure", () =>
{
    test("show_CreatesOverlayWithBackdrop", () =>
    {
        const handle = createFormDialog(defaultOptions());
        handle.show();
        vi.advanceTimersByTime(300);
        const el = handle.getElement();
        expect(el.querySelector(".formdialog-backdrop")).not.toBeNull();
        handle.destroy();
    });

    test("show_RendersFieldInputs", () =>
    {
        const fields: FormFieldDef[] = [
            { name: "email", label: "Email", type: "email" },
            { name: "name", label: "Name", type: "text" },
        ];
        const handle = createFormDialog(defaultOptions({ fields }));
        handle.show();
        vi.advanceTimersByTime(300);
        const el = handle.getElement();
        expect(getInput(el, "email")).not.toBeNull();
        expect(getInput(el, "name")).not.toBeNull();
        handle.destroy();
    });

    test("withTextareaField_RendersTextareaElement", () =>
    {
        const fields: FormFieldDef[] = [
            { name: "desc", label: "Description", type: "textarea" },
        ];
        const handle = createFormDialog(defaultOptions({ fields }));
        handle.show();
        vi.advanceTimersByTime(300);
        const el = handle.getElement();
        const textarea = el.querySelector("textarea[name='desc']");
        expect(textarea).not.toBeNull();
        handle.destroy();
    });

    test("withSelectField_RendersSelectElement", () =>
    {
        const fields: FormFieldDef[] = [
            {
                name: "role", label: "Role", type: "select",
                options: [
                    { value: "admin", label: "Admin" },
                    { value: "user", label: "User" },
                ],
            },
        ];
        const handle = createFormDialog(defaultOptions({ fields }));
        handle.show();
        vi.advanceTimersByTime(300);
        const el = handle.getElement();
        const select = el.querySelector("select[name='role']");
        expect(select).not.toBeNull();
        handle.destroy();
    });
});

// ============================================================================
// ARIA ATTRIBUTES
// ============================================================================

describe("FormDialog ARIA", () =>
{
    test("dialog_HasRoleDialog", () =>
    {
        const handle = createFormDialog(defaultOptions());
        handle.show();
        vi.advanceTimersByTime(300);
        const el = handle.getElement();
        const dialog = el.querySelector("[role='dialog']");
        expect(dialog).not.toBeNull();
        handle.destroy();
    });

    test("dialog_HasAriaModal", () =>
    {
        const handle = createFormDialog(defaultOptions());
        handle.show();
        vi.advanceTimersByTime(300);
        const el = handle.getElement();
        const dialog = el.querySelector("[role='dialog']");
        expect(dialog?.getAttribute("aria-modal")).toBe("true");
        handle.destroy();
    });
});

// ============================================================================
// HANDLE METHODS
// ============================================================================

describe("FormDialog handle methods", () =>
{
    test("getValue_ReturnsFieldValue", () =>
    {
        const handle = createFormDialog(defaultOptions({
            fields: [
                { name: "test", label: "Test", type: "text", value: "hello" },
            ],
        }));
        handle.show();
        vi.advanceTimersByTime(300);
        expect(handle.getValue("test")).toBe("hello");
        handle.destroy();
    });

    test("setValue_UpdatesFieldValue", () =>
    {
        const handle = createFormDialog(defaultOptions());
        handle.show();
        vi.advanceTimersByTime(300);
        handle.setValue("username", "newvalue");
        expect(handle.getValue("username")).toBe("newvalue");
        handle.destroy();
    });

    test("getValues_ReturnsAllFieldValues", () =>
    {
        const fields: FormFieldDef[] = [
            { name: "a", label: "A", type: "text", value: "1" },
            { name: "b", label: "B", type: "text", value: "2" },
        ];
        const handle = createFormDialog(defaultOptions({ fields }));
        handle.show();
        vi.advanceTimersByTime(300);
        const values = handle.getValues();
        expect(values.a).toBe("1");
        expect(values.b).toBe("2");
        handle.destroy();
    });

    test("setTitle_UpdatesTitleText", () =>
    {
        const handle = createFormDialog(defaultOptions());
        handle.show();
        vi.advanceTimersByTime(300);
        handle.setTitle("Updated Title");
        const el = handle.getElement();
        expect(getTitle(el)).toBe("Updated Title");
        handle.destroy();
    });

    test("setLoading_DisablesSubmitButton", () =>
    {
        const handle = createFormDialog(defaultOptions());
        handle.show();
        vi.advanceTimersByTime(300);
        handle.setLoading(true);
        const submitBtn = getSubmitBtn(handle.getElement());
        expect(submitBtn?.hasAttribute("disabled")).toBe(true);
        handle.destroy();
    });

    test("isDirty_ReturnsFalseInitially", () =>
    {
        const handle = createFormDialog(defaultOptions());
        handle.show();
        vi.advanceTimersByTime(300);
        expect(handle.isDirty()).toBe(false);
        handle.destroy();
    });

    test("destroy_RemovesDialogFromDOM", () =>
    {
        const handle = createFormDialog(defaultOptions());
        handle.show();
        vi.advanceTimersByTime(300);
        handle.destroy();
        vi.advanceTimersByTime(300);
        expect(getDialog()).toBeNull();
    });
});

// ============================================================================
// CALLBACKS
// ============================================================================

describe("FormDialog callbacks", () =>
{
    test("onCancel_CalledOnCancelClick", () =>
    {
        const onCancel = vi.fn();
        const handle = createFormDialog(defaultOptions({ onCancel }));
        handle.show();
        vi.advanceTimersByTime(300);
        const cancelBtn = getCancelBtn(handle.getElement());
        cancelBtn?.click();
        vi.advanceTimersByTime(300);
        expect(onCancel).toHaveBeenCalled();
        handle.destroy();
    });

    test("onFieldChange_CalledOnInput", () =>
    {
        const onFieldChange = vi.fn();
        const handle = createFormDialog(defaultOptions({ onFieldChange }));
        handle.show();
        vi.advanceTimersByTime(300);
        const input = getInput(handle.getElement(), "username");
        if (input)
        {
            input.value = "typed";
            input.dispatchEvent(new Event("input", { bubbles: true }));
        }
        expect(onFieldChange).toHaveBeenCalledWith("username", "typed");
        handle.destroy();
    });
});

// ============================================================================
// KEYBOARD
// ============================================================================

describe("FormDialog keyboard", () =>
{
    test("escapeKey_ClosesDialogByDefault", () =>
    {
        const onCancel = vi.fn();
        const handle = createFormDialog(defaultOptions({ onCancel }));
        handle.show();
        vi.advanceTimersByTime(300);
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        vi.advanceTimersByTime(300);
        expect(onCancel).toHaveBeenCalled();
        handle.destroy();
    });

    // Chrome sends a keydown with no key when a person picks a browser autofill entry (apps report 2026-12-10).
    test("aKeydownWithNoKey_ThrowsNothing_AndLeavesTheDialogOpen", () =>
    {
        const onCancel = vi.fn();
        const errors: unknown[] = [];
        const onError = (ev: ErrorEvent): void => { errors.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onError);
        const handle = createFormDialog(defaultOptions({ onCancel }));
        handle.show();
        vi.advanceTimersByTime(300);

        document.dispatchEvent(new Event("keydown"));
        vi.advanceTimersByTime(300);

        window.removeEventListener("error", onError);
        expect(errors).toEqual([]);
        expect(onCancel).not.toHaveBeenCalled();
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        vi.advanceTimersByTime(300);
        expect(onCancel).toHaveBeenCalled();
        handle.destroy();
    });

    test("escapeKey_WithCloseOnEscapeFalse_DoesNotClose", () =>
    {
        const onCancel = vi.fn();
        const handle = createFormDialog(defaultOptions({
            onCancel, closeOnEscape: false,
        }));
        handle.show();
        vi.advanceTimersByTime(300);
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        vi.advanceTimersByTime(300);
        expect(onCancel).not.toHaveBeenCalled();
        handle.destroy();
    });
});

// ============================================================================
// WIZARD / STEP MODE
// ============================================================================

describe("FormDialog wizard mode", () =>
{
    test("withSteps_StartsAtFirstStep", () =>
    {
        const handle = createFormDialog(defaultOptions({
            fields: undefined,
            steps: [
                { id: "s1", label: "Step 1", fields: [{ name: "a", label: "A", type: "text" }] },
                { id: "s2", label: "Step 2", fields: [{ name: "b", label: "B", type: "text" }] },
            ],
        }));
        handle.show();
        vi.advanceTimersByTime(300);
        expect(handle.getCurrentStep()).toBe(0);
        handle.destroy();
    });

    test("nextStep_AdvancesToSecondStep", () =>
    {
        const handle = createFormDialog(defaultOptions({
            fields: undefined,
            steps: [
                { id: "s1", label: "Step 1", fields: [{ name: "a", label: "A", type: "text" }] },
                { id: "s2", label: "Step 2", fields: [{ name: "b", label: "B", type: "text" }] },
            ],
        }));
        handle.show();
        vi.advanceTimersByTime(300);
        handle.nextStep();
        vi.advanceTimersByTime(300);
        expect(handle.getCurrentStep()).toBe(1);
        handle.destroy();
    });

    test("prevStep_GoesBackToPreviousStep", () =>
    {
        const handle = createFormDialog(defaultOptions({
            fields: undefined,
            steps: [
                { id: "s1", label: "Step 1", fields: [{ name: "a", label: "A", type: "text" }] },
                { id: "s2", label: "Step 2", fields: [{ name: "b", label: "B", type: "text" }] },
            ],
        }));
        handle.show();
        vi.advanceTimersByTime(300);
        handle.nextStep();
        vi.advanceTimersByTime(300);
        handle.prevStep();
        vi.advanceTimersByTime(300);
        expect(handle.getCurrentStep()).toBe(0);
        handle.destroy();
    });
});

// ============================================================================
// WIZARD STATE PERSISTENCE — guards against the apps-team-reported bug where
// toggle (and in general any field-type) state was lost across step navigation
// because the live DOM is destroyed on every step change. The cache MUST seed
// rebuilds and MUST be readable from getValues() from any step.
// ============================================================================

describe("FormDialog wizard state persistence", () =>
{
    function threeStepWizard(extra: FormFieldDef[] = []): FormDialog
    {
        return createFormDialog({
            title: "Wizard",
            stepTransition: "none",
            steps: [
                { id: "a", label: "A", fields: [
                    { name: "text_a", label: "Text A", type: "text" },
                ]},
                { id: "b", label: "B", fields: [
                    { name: "flag", label: "Flag", type: "toggle", checked: false },
                    { name: "pick", label: "Pick", type: "radio", options: [
                        { value: "x", label: "X" }, { value: "y", label: "Y" },
                    ]},
                    { name: "agree", label: "Agree", type: "checkbox" },
                    { name: "note", label: "Note", type: "textarea" },
                    ...extra,
                ]},
                { id: "c", label: "C", fields: [
                    { name: "review", label: "Review", type: "text" },
                ]},
            ],
            onSubmit: vi.fn(),
        });
    }

    test("toggle_PreservedAcrossStepNavigation", () =>
    {
        const handle = threeStepWizard();
        handle.show();
        vi.advanceTimersByTime(300);
        handle.nextStep();
        vi.advanceTimersByTime(300);
        const toggle = getInput(handle.getElement(), "flag")!;
        toggle.checked = true;
        toggle.dispatchEvent(new Event("change"));
        handle.nextStep();
        vi.advanceTimersByTime(300);
        expect(handle.getValues().flag).toBe("true");
        handle.prevStep();
        vi.advanceTimersByTime(300);
        const toggleAgain = getInput(handle.getElement(), "flag")!;
        expect(toggleAgain.checked).toBe(true);
        handle.destroy();
    });

    test("checkbox_PreservedAcrossStepNavigation", () =>
    {
        const handle = threeStepWizard();
        handle.show();
        vi.advanceTimersByTime(300);
        handle.nextStep();
        vi.advanceTimersByTime(300);
        const cb = getInput(handle.getElement(), "agree")!;
        cb.checked = true;
        cb.dispatchEvent(new Event("change"));
        handle.nextStep();
        vi.advanceTimersByTime(300);
        expect(handle.getValues().agree).toBe("true");
        handle.prevStep();
        vi.advanceTimersByTime(300);
        expect(getInput(handle.getElement(), "agree")!.checked).toBe(true);
        handle.destroy();
    });

    test("radio_PreservedAcrossStepNavigation", () =>
    {
        const handle = threeStepWizard();
        handle.show();
        vi.advanceTimersByTime(300);
        handle.nextStep();
        vi.advanceTimersByTime(300);
        const radio = handle.getElement().querySelector<HTMLInputElement>(
            'input[type="radio"][value="y"]')!;
        radio.checked = true;
        radio.dispatchEvent(new Event("change"));
        handle.nextStep();
        vi.advanceTimersByTime(300);
        expect(handle.getValues().pick).toBe("y");
        handle.prevStep();
        vi.advanceTimersByTime(300);
        const reread = handle.getElement().querySelector<HTMLInputElement>(
            'input[type="radio"][value="y"]')!;
        expect(reread.checked).toBe(true);
        handle.destroy();
    });

    test("text_PreservedAcrossStepNavigation", () =>
    {
        const handle = threeStepWizard();
        handle.show();
        vi.advanceTimersByTime(300);
        const textA = getInput(handle.getElement(), "text_a")!;
        textA.value = "hello";
        textA.dispatchEvent(new Event("input"));
        handle.nextStep();
        vi.advanceTimersByTime(300);
        expect(handle.getValues().text_a).toBe("hello");
        handle.nextStep();
        vi.advanceTimersByTime(300);
        expect(handle.getValues().text_a).toBe("hello");
        handle.prevStep();
        vi.advanceTimersByTime(300);
        handle.prevStep();
        vi.advanceTimersByTime(300);
        expect(getInput(handle.getElement(), "text_a")!.value).toBe("hello");
        handle.destroy();
    });

    test("textarea_PreservedAcrossStepNavigation", () =>
    {
        const handle = threeStepWizard();
        handle.show();
        vi.advanceTimersByTime(300);
        handle.nextStep();
        vi.advanceTimersByTime(300);
        const ta = handle.getElement().querySelector<HTMLTextAreaElement>(
            'textarea[name="note"]')!;
        ta.value = "scribble";
        ta.dispatchEvent(new Event("input"));
        handle.nextStep();
        vi.advanceTimersByTime(300);
        expect(handle.getValues().note).toBe("scribble");
        handle.prevStep();
        vi.advanceTimersByTime(300);
        const reread = handle.getElement().querySelector<HTMLTextAreaElement>(
            'textarea[name="note"]')!;
        expect(reread.value).toBe("scribble");
        handle.destroy();
    });

    test("setValue_FromInactiveStepIsAppliedOnReturn", () =>
    {
        const handle = threeStepWizard();
        handle.show();
        vi.advanceTimersByTime(300);
        // Step 0; set a field that lives on step 1.
        handle.setValue("flag", "true");
        handle.nextStep();
        vi.advanceTimersByTime(300);
        expect(getInput(handle.getElement(), "flag")!.checked).toBe(true);
        expect(handle.getValues().flag).toBe("true");
        handle.destroy();
    });

    test("getValues_ReturnsDeclaredDefaultsFromUnvisitedSteps", () =>
    {
        const handle = threeStepWizard();
        handle.show();
        vi.advanceTimersByTime(300);
        // Step 0 active; step 1 declares flag:false.
        expect(handle.getValues().flag).toBe("false");
        handle.destroy();
    });
});

// ============================================================================
// EDGE CASES
// ============================================================================

describe("FormDialog edge cases", () =>
{
    // "WorksNormally" after a reopen means the dialog is back in
    // the document with its fields rebuilt -- `show()` returns
    // early when `mounted` is still set, so a close that failed to
    // unmount would leave the second show doing nothing at all.
    // `getElement()` returning something was true throughout.
    test("close_ThenShow_WorksNormally", () =>
    {
        const handle = createFormDialog(defaultOptions());
        handle.show();
        vi.advanceTimersByTime(300);

        handle.close();
        vi.advanceTimersByTime(300);
        expect(document.querySelector(".formdialog-dialog")).toBeNull();

        handle.show();
        vi.advanceTimersByTime(300);

        expect(document.querySelectorAll(".formdialog-dialog")).toHaveLength(1);
        handle.destroy();
    });

    test("destroyTwice_DoesNotThrow", () =>
    {
        const handle = createFormDialog(defaultOptions());
        handle.show();
        vi.advanceTimersByTime(300);
        const probe = destroyProbe();

        handle.destroy();
        const first = probe.total();
        handle.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        probe.restore();
    });

    test("getValueForMissingField_ReturnsEmptyString", () =>
    {
        const handle = createFormDialog(defaultOptions());
        handle.show();
        vi.advanceTimersByTime(300);
        const val = handle.getValue("nonexistent");
        expect(val).toBe("");
        handle.destroy();
    });
});

// ============================================================================
// FIELD-TYPE EXPANSION (ADR-133)
// ============================================================================

describe("expandedFieldTypes", () =>
{
    function showWithFields(fields: FormFieldDef[]): FormDialog
    {
        const handle = createFormDialog({
            title: "Expanded",
            fields,
            onSubmit: vi.fn(),
        });
        handle.show();
        vi.advanceTimersByTime(300);
        return handle;
    }

    test("urlFieldRendersInputTypeUrl", () =>
    {
        const handle = showWithFields(
            [{ name: "u", label: "U", type: "url" }]);
        const dialog = handle.getElement();
        expect(getInput(dialog, "u")?.type).toBe("url");
        handle.destroy();
    });

    test("datetimeAndTimeFieldsRender", () =>
    {
        const handle = showWithFields([
            { name: "d", label: "D", type: "datetime" },
            { name: "t", label: "T", type: "time" },
        ]);
        const dialog = handle.getElement();
        expect(["datetime-local", "datetime"].includes(getInput(dialog, "d")!.type)).toBe(true);
        expect(getInput(dialog, "t")?.type).toBe("time");
        handle.destroy();
    });

    test("colorFieldRendersInputTypeColor", () =>
    {
        const handle = showWithFields(
            [{ name: "c", label: "C", type: "color", value: "#336699" }]);
        const dialog = handle.getElement();
        const input = getInput(dialog, "c");
        expect(input?.type).toBe("color");
        expect(handle.getValue("c")).toBe("#336699");
        handle.destroy();
    });

    test("radioFieldGetsSelectedValue", () =>
    {
        const handle = showWithFields([
            {
                name: "r", label: "R", type: "radio",
                options: [
                    { value: "a", label: "A" },
                    { value: "b", label: "B" },
                ],
                value: "a",
            },
        ]);
        const dialog = handle.getElement();
        expect(handle.getValue("r")).toBe("a");
        const bRadio = dialog.querySelector<HTMLInputElement>(
            'input[type="radio"][name="r"][value="b"]')!;
        bRadio.checked = true;
        bRadio.dispatchEvent(new Event("change", { bubbles: true }));
        expect(handle.getValue("r")).toBe("b");
        handle.destroy();
    });

    test("codeFieldRendersMonospaceTextarea", () =>
    {
        const handle = showWithFields(
            [{ name: "k", label: "K", type: "code", value: "{ a: 1 }" }]);
        const dialog = handle.getElement();
        const ta = dialog.querySelector<HTMLTextAreaElement>('textarea[name="k"]')!;
        expect(ta).not.toBeNull();
        expect(ta.classList.contains("formdialog-code")).toBe(true);
        expect(handle.getValue("k")).toBe("{ a: 1 }");
        handle.destroy();
    });

    test("richtextFieldRoundTripsViaMirror", () =>
    {
        const handle = showWithFields(
            [{ name: "x", label: "X", type: "richtext", value: "<b>hi</b>" }]);
        const dialog = handle.getElement();
        const editor = dialog.querySelector<HTMLElement>(".formdialog-richtext")!;
        expect(editor).not.toBeNull();
        expect(editor.innerHTML).toBe("<b>hi</b>");
        expect(handle.getValue("x")).toBe("<b>hi</b>");
        handle.destroy();
    });

    test("urlValidationRejectsBadUrl", () =>
    {
        const onSubmit = vi.fn();
        const handle = createFormDialog({
            title: "U",
            fields: [{ name: "u", label: "U", type: "url", required: true }],
            onSubmit,
        });
        handle.show();
        vi.advanceTimersByTime(300);
        handle.setValue("u", "not-a-url");
        const submit = getSubmitBtn(handle.getElement())!;
        submit.click();
        expect(onSubmit).not.toHaveBeenCalled();
        handle.destroy();
    });
});

// ============================================================================
// CONTAINED MODE AND HANDLE (ADR-246)
// ============================================================================

describe("createFormDialog, contained (ADR-246)", () =>
{
    test("shows at once inside its container, with no backdrop, and is not modal", () =>
    {
        const dialog = createFormDialog(defaultOptions({ contained: true, container }));

        expect(container.querySelector(".formdialog-overlay.formdialog-contained")).toBe(dialog.getElement());
        expect(getBackdrop()).toBeNull();
        expect(container.querySelector("[role='dialog']")?.getAttribute("aria-modal")).toBe("false");
        dialog.destroy();
    });

    test("a page modal from createFormDialog waits for show() and mounts on the body, as before", () =>
    {
        const dialog = createFormDialog(defaultOptions());

        expect(document.querySelector(".formdialog-overlay")).toBeNull();
        dialog.show();
        expect(dialog.getElement().parentElement).toBe(document.body);
        expect(getBackdrop()).not.toBeNull();
        dialog.destroy();
    });

    test("throws when contained has no container element", () =>
    {
        expect(() => createFormDialog(defaultOptions({ contained: true })))
            .toThrow(/options.container must be an element/);
    });

    test("takes no focus on open", () =>
    {
        const outside = document.createElement("input");
        document.body.appendChild(outside);
        outside.focus();

        const dialog = createFormDialog(defaultOptions({ contained: true, container }));
        vi.runAllTimers();

        expect(document.activeElement).toBe(outside);
        dialog.destroy();
        outside.remove();
    });

    test("an Escape on the page does not cancel it; inside it does, then the cancel channel fires", () =>
    {
        const order: string[] = [];
        const dialog = createFormDialog(defaultOptions({ contained: true, container,
            onCancel: () => order.push("callback") }));
        dialog.on("cancel", (payload) => order.push(`channel ${JSON.stringify(payload)}`));

        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(order).toEqual([]);

        getInput(dialog.getElement(), "username")!
            .dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(order).toEqual(["callback", "channel {}"]);
        expect(container.children.length).toBe(0);
    });

    test("Submit without onSubmit fires the submit channel with every value", () =>
    {
        const onSubmitChannel = vi.fn();
        const dialog = createFormDialog({ title: "Invite", contained: true, container,
            fields: [{ name: "email", label: "Email", type: "email", value: "a@example.com" }] });
        dialog.on("submit", onSubmitChannel);

        getSubmitBtn(dialog.getElement())!.click();

        expect(onSubmitChannel).toHaveBeenCalledWith({ values: { email: "a@example.com" } });
        expect(container.children.length).toBe(0);
    });

    test("an async onSubmit settles before the submit channel fires; a rejection fires nothing", async () =>
    {
        const order: string[] = [];
        let settle!: () => void;
        const dialog = createFormDialog(defaultOptions({ contained: true, container,
            onSubmit: () => { order.push("callback"); return new Promise<void>((r) => { settle = r; }); } }));
        dialog.on("submit", () => order.push("channel"));

        getSubmitBtn(dialog.getElement())!.click();
        expect(order).toEqual(["callback"]);
        settle();
        await vi.runAllTimersAsync();
        expect(order).toEqual(["callback", "channel"]);

        const failing = createFormDialog(defaultOptions({ contained: true, container,
            onSubmit: () => Promise.reject(new Error("no")) }));
        const heard = vi.fn();
        failing.on("submit", heard);
        getSubmitBtn(failing.getElement())!.click();
        await vi.runAllTimersAsync();
        expect(heard).not.toHaveBeenCalled();
        failing.destroy();
    });

    test("an invalid required field blocks submit and fires nothing", () =>
    {
        const heard = vi.fn();
        const dialog = createFormDialog({ title: "Invite", contained: true, container,
            fields: [{ name: "email", label: "Email", type: "email", required: true }] });
        dialog.on("submit", heard);

        getSubmitBtn(dialog.getElement())!.click();

        expect(heard).not.toHaveBeenCalled();
        dialog.destroy();
    });

    test("the handle has no state or slots; an unknown channel throws; destroy is idempotent and silent", () =>
    {
        const onCancel = vi.fn();
        const dialog = createFormDialog(defaultOptions({ contained: true, container }));
        dialog.on("cancel", onCancel);

        dialog.setState(dialog.getState());
        expect(dialog.getState()).toEqual({});
        expect(() => dialog.setData("fields", [])).toThrow(/no data slots/);
        expect(() => dialog.on("close" as "submit", () => undefined)).toThrow(/unknown channel "close"/);

        dialog.destroy();
        dialog.destroy();
        expect(container.children.length).toBe(0);
        expect(onCancel).not.toHaveBeenCalled();
    });
});

// ============================================================================
// LABELS NAME THEIR CONTROLS
// ============================================================================

describe("each field's label names its control", () =>
{
    function nameOf(el: Element | null): string
    {
        const by = el?.getAttribute("aria-labelledby");
        if (by) { return document.getElementById(by)?.textContent ?? ""; }
        return el?.id ? document.querySelector(`label[for="${el.id}"]`)?.textContent ?? "" : "";
    }

    test("native controls by for/id; radio groups, rich text and toggles by aria-labelledby", () =>
    {
        const dialog = createFormDialog(defaultOptions({ fields: [
            { name: "email", label: "Email", type: "email", required: true },
            { name: "role", label: "Role", type: "select", options: [{ value: "a", label: "A" }] },
            { name: "notes", label: "Notes", type: "textarea" },
            { name: "size", label: "Size", type: "radio", options: [{ value: "s", label: "Small" }] },
            { name: "bio", label: "Bio", type: "richtext" },
            { name: "on", label: "Enabled", type: "toggle" },
        ] }));
        dialog.show();
        const el = dialog.getElement();

        expect(nameOf(el.querySelector("[name='email']"))).toBe("Email *");
        expect(nameOf(el.querySelector("select[name='role']"))).toBe("Role");
        expect(nameOf(el.querySelector("textarea[name='notes']"))).toBe("Notes");
        expect(nameOf(el.querySelector("[role='radiogroup']"))).toBe("Size");
        expect(nameOf(el.querySelector("[role='textbox']"))).toBe("Bio");
        expect(nameOf(el.querySelector("[role='switch']"))).toBe("Enabled");
        dialog.destroy();
    });
});

// ============================================================================
// TOUCH: A TAP OUTSIDE CLOSES ONLY A FORM WITH NO UNSAVED CHANGES (#181)
// ============================================================================

describe("FormDialog tap outside (TOUCH_EXPERIENCE.md 6.1)", () =>
{
    const tapBackdrop = (): void => { getBackdrop()!.click(); };

    test("a clean form closes on a tap on the backdrop, as before", () =>
    {
        const onCancel = vi.fn();
        const handle = createFormDialog(defaultOptions({ onCancel }));
        handle.show();
        vi.advanceTimersByTime(300);

        tapBackdrop();
        expect(onCancel).toHaveBeenCalledTimes(1);
        handle.destroy();
    });

    test("a form with unsaved changes stays open on the tap, and Cancel still closes it", () =>
    {
        const onCancel = vi.fn();
        const handle = createFormDialog(defaultOptions({ onCancel }));
        handle.show();
        vi.advanceTimersByTime(300);
        getInput(handle.getElement(), "username")!.value = "ada";

        tapBackdrop();
        expect(onCancel).not.toHaveBeenCalled();
        expect(handle.getElement().isConnected).toBe(true);

        getCancelBtn(handle.getElement())!.click();
        expect(onCancel).toHaveBeenCalledTimes(1);
        handle.destroy();
    });

    test("with warnOnDirty, the tap on a form with unsaved changes asks before it discards them", async () =>
    {
        const onCancel = vi.fn();
        const handle = createFormDialog(defaultOptions({ onCancel, warnOnDirty: true }));
        handle.show();
        vi.advanceTimersByTime(300);
        getInput(handle.getElement(), "username")!.value = "ada";

        tapBackdrop();
        vi.advanceTimersByTime(300);
        const discard = document.querySelector<HTMLButtonElement>(".confirmdialog-confirm")!;
        expect(discard.textContent).toBe("Discard");
        expect(onCancel).not.toHaveBeenCalled();
        discard.click();
        await vi.runAllTimersAsync();
        expect(onCancel).toHaveBeenCalledTimes(1);
        handle.destroy();
    });

    test("closeOnBackdrop false keeps even a clean form open", () =>
    {
        const onCancel = vi.fn();
        const handle = createFormDialog(defaultOptions({ onCancel, closeOnBackdrop: false }));
        handle.show();
        vi.advanceTimersByTime(300);

        tapBackdrop();
        expect(onCancel).not.toHaveBeenCalled();
        handle.destroy();
    });
});

// ============================================================================
// TOUCH: A CANCELED DIVIDER DRAG PUTS THE PANEL'S WIDTH BACK (#181)
// ============================================================================

describe("FormDialog divider on touch", () =>
{
    // TOUCH_EXPERIENCE.md section 9, item 5: pointercancel is an abort.
    test("a canceled drag puts the panel's width back", () =>
    {
        let captured = false;
        HTMLElement.prototype.setPointerCapture = vi.fn(() => { captured = true; });
        HTMLElement.prototype.releasePointerCapture = vi.fn(() => { captured = false; });
        HTMLElement.prototype.hasPointerCapture = vi.fn(() => captured);
        const panelContent = document.createElement("div");
        const handle = createFormDialog(defaultOptions({ panel: { content: panelContent, width: 300 } }));
        handle.show();
        vi.advanceTimersByTime(300);
        const el = handle.getElement();
        const divider = el.querySelector<HTMLElement>(".formdialog-divider")!;
        const panel = el.querySelector<HTMLElement>(".formdialog-panel")!;
        const fire = (type: string, x: number): boolean => divider.dispatchEvent(new PointerEvent(type,
            { bubbles: true, cancelable: true, pointerId: 1, pointerType: "touch", clientX: x }));

        fire("pointerdown", 500);
        fire("pointermove", 450);
        expect(panel.style.width).toBe("350px");
        fire("pointercancel", 450);
        expect(panel.style.width).toBe("300px");
        expect(divider.classList.contains("formdialog-divider-active")).toBe(false);
        handle.destroy();
    });
});
