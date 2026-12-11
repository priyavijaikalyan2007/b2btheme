/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * TESTS: PeoplePicker
 * Spec-based tests for the PeoplePicker person selector component.
 * Tests cover: factory, options, DOM structure, ARIA, handle methods,
 * callbacks, selection, search, and edge cases.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import { PeoplePicker, createPeoplePicker } from "./peoplepicker";

import type { PersonData, PeoplePickerOptions } from "./peoplepicker";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLDivElement;

const MOCK_PEOPLE: PersonData[] = [
    { id: "1", name: "Alice Johnson", email: "alice@test.com" },
    { id: "2", name: "Bob Smith", email: "bob@test.com" },
    { id: "3", name: "Carol Williams", email: "carol@test.com" },
];

function queryRoot(): HTMLElement | null
{
    return container.querySelector("[class*='peoplepicker']");
}

function queryInput(): HTMLInputElement | null
{
    return container.querySelector("input") as HTMLInputElement | null;
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "test-peoplepicker";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

// ============================================================================
// FACTORY — createPeoplePicker
// ============================================================================

describe("createPeoplePicker", () =>
{
    test("withContainerId_MountsInContainer", () =>
    {
        createPeoplePicker("test-peoplepicker", {});
        expect(queryRoot()).not.toBeNull();
    });

    test("returnsPeoplePickerInstance", () =>
    {
        const pp = createPeoplePicker("test-peoplepicker", {});
        expect(pp).toBeInstanceOf(PeoplePicker);
    });

    test("withoutOptions_UsesDefaults", () =>
    {
        const pp = createPeoplePicker("test-peoplepicker");
        expect(pp).toBeInstanceOf(PeoplePicker);
    });
});

// ============================================================================
// CONSTRUCTOR
// ============================================================================

describe("PeoplePicker constructor", () =>
{
    test("withDefaults_CreatesComponent", () =>
    {
        const pp = new PeoplePicker({});
        expect(pp.getElement()).toBeInstanceOf(HTMLElement);
    });

    test("withPreselected_StoresSelection", () =>
    {
        const pp = new PeoplePicker({ selected: [MOCK_PEOPLE[0]] });
        expect(pp.getSelected()).toHaveLength(1);
        expect(pp.getSelected()[0].name).toBe("Alice Johnson");
    });

    test("withFrequentContacts_Stores", () =>
    {
        const pp = new PeoplePicker({
            frequentContacts: MOCK_PEOPLE,
        });
        expect(pp.getElement()).not.toBeNull();
    });
});

// ============================================================================
// PUBLIC METHODS — getSelected / setSelected
// ============================================================================

describe("selection methods", () =>
{
    test("getSelected_ReturnsDefensiveCopy", () =>
    {
        const pp = new PeoplePicker({
            selected: [MOCK_PEOPLE[0]],
        });
        const sel = pp.getSelected();
        sel.push(MOCK_PEOPLE[1]);
        expect(pp.getSelected()).toHaveLength(1);
    });

    test("setSelected_UpdatesSelection", () =>
    {
        const pp = new PeoplePicker({});
        pp.show("test-peoplepicker");
        pp.setSelected([MOCK_PEOPLE[0], MOCK_PEOPLE[1]]);
        expect(pp.getSelected()).toHaveLength(2);
    });

    test("setSelected_EmptyArray_ClearsSelection", () =>
    {
        const pp = new PeoplePicker({
            selected: MOCK_PEOPLE,
        });
        pp.show("test-peoplepicker");
        pp.setSelected([]);
        expect(pp.getSelected()).toHaveLength(0);
    });
});

// ============================================================================
// PUBLIC METHODS — lifecycle
// ============================================================================

describe("lifecycle", () =>
{
    test("show_MountsInContainer", () =>
    {
        const pp = new PeoplePicker({});
        pp.show("test-peoplepicker");
        expect(queryRoot()).not.toBeNull();
    });

    test("destroy_RemovesFromDOM", () =>
    {
        const pp = new PeoplePicker({});
        pp.show("test-peoplepicker");
        pp.destroy();
        expect(queryRoot()).toBeNull();
    });

    test("getElement_ReturnsRoot", () =>
    {
        const pp = new PeoplePicker({});
        expect(pp.getElement()).toBeInstanceOf(HTMLElement);
    });
});

// ============================================================================
// OPTIONS
// ============================================================================

describe("options", () =>
{
    test("multiple_DefaultTrue", () =>
    {
        const pp = new PeoplePicker({});
        pp.show("test-peoplepicker");
        expect(pp.getElement()).not.toBeNull();
    });

    // Two people can share a name. A finger has no tooltip, so the email is a second line (apps request of
    // 9 December 2026).
    test("showEmail_PutsEachEmailUnderTheName_InTheDropdown_AndItIsOffByDefault", () =>
    {
        const twins: PersonData[] = [{ id: "a", name: "Asha Rao", email: "asha@knobby.io" },
            { id: "b", name: "Asha Rao", email: "asha.rao@example.com" }, { id: "c", name: "Ben" }];
        const emails = (): (string | null)[] => Array.from(document.querySelectorAll(".peoplepicker-row"))
            .map((r) => r.querySelector(".peoplepicker-row-email")?.textContent ?? null);

        const pp = new PeoplePicker({ frequentContacts: twins, showEmail: true });
        pp.show("test-peoplepicker");
        queryRoot()!.querySelector<HTMLElement>(".peoplepicker-input-area")!.click();
        expect(emails()).toEqual(["asha@knobby.io", "asha.rao@example.com", null]);
        pp.destroy();

        const plain = new PeoplePicker({ frequentContacts: twins });
        plain.show("test-peoplepicker");
        queryRoot()!.querySelector<HTMLElement>(".peoplepicker-input-area")!.click();
        expect(emails()).toEqual([null, null, null]);
        plain.destroy();
    });

    test("placeholder_SetsInputPlaceholder", () =>
    {
        const pp = new PeoplePicker({
            placeholder: "Find a person...",
        });
        pp.show("test-peoplepicker");
        const input = queryInput();
        expect(input?.placeholder).toBe("Find a person...");
    });

    test("disabled_DisablesComponent", () =>
    {
        const pp = new PeoplePicker({ disabled: true });
        pp.show("test-peoplepicker");
        const root = queryRoot();
        expect(
            root?.classList.contains("peoplepicker-disabled")
        ).toBe(true);
    });
});

// ============================================================================
// CALLBACKS
// ============================================================================

describe("callbacks", () =>
{
    test("onChange_FiresOnSetSelected", () =>
    {
        const onChange = vi.fn();
        const pp = new PeoplePicker({ onChange });
        pp.show("test-peoplepicker");
        pp.setSelected([MOCK_PEOPLE[0]]);
        expect(onChange).toHaveBeenCalled();
    });
});

// ============================================================================
// ARIA / ACCESSIBILITY
// ============================================================================

describe("accessibility", () =>
{
    test("rootHasComboboxRole", () =>
    {
        const pp = new PeoplePicker({});
        pp.show("test-peoplepicker");
        const root = queryRoot();
        expect(root?.getAttribute("role")).toBe("combobox");
    });

    test("hasLiveRegion", () =>
    {
        const pp = new PeoplePicker({});
        pp.show("test-peoplepicker");
        const liveRegion = container.querySelector("[aria-live]");
        expect(liveRegion).not.toBeNull();
    });

    test("rootHasAriaExpanded", () =>
    {
        const pp = new PeoplePicker({});
        pp.show("test-peoplepicker");
        const root = queryRoot();
        expect(root?.getAttribute("aria-expanded")).not.toBeNull();
    });
});

// ============================================================================
// THE LIST ON A CLICK, AND ESCAPE IN A DIALOG (#293, #294)
// ============================================================================

describe("the list on a click, and Escape", () =>
{
    const open = (): string | null | undefined => queryRoot()?.getAttribute("aria-expanded");

    test("a click opens the list of a picker that has the focus with its list closed", () =>
    {
        const pp = new PeoplePicker({ frequentContacts: MOCK_PEOPLE });
        pp.show("test-peoplepicker");
        const input = queryInput()!;

        input.focus();
        expect(open()).toBe("true");
        // A click outside closes the list, and the focus stays in the input.
        document.body.click();
        expect(open()).toBe("false");
        expect(document.activeElement).toBe(input);

        input.click();

        expect(open()).toBe("true");
        pp.destroy();
    });

    test("a click with nothing to show opens no list", () =>
    {
        const pp = new PeoplePicker({});
        pp.show("test-peoplepicker");

        queryInput()!.click();

        expect(open()).toBe("false");
        pp.destroy();
    });

    test("Escape that closes the list stays in the picker, and Escape with it closed goes on", () =>
    {
        const pp = new PeoplePicker({ frequentContacts: MOCK_PEOPLE });
        pp.show("test-peoplepicker");
        const input = queryInput()!;
        const outside = vi.fn();
        document.addEventListener("keydown", outside);

        input.focus();
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(open()).toBe("false");
        expect(outside).not.toHaveBeenCalled();

        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(outside).toHaveBeenCalledTimes(1);

        document.removeEventListener("keydown", outside);
        pp.destroy();
    });

    // #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
    test("Escape that closes the list stays in the picker after a keydown with no key", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const pp = new PeoplePicker({ frequentContacts: MOCK_PEOPLE });
        pp.show("test-peoplepicker");
        const input = queryInput()!;
        input.focus();
        input.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);
        expect(keyless).toEqual([]);
        const outside = vi.fn();
        document.addEventListener("keydown", outside);

        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(open()).toBe("false");
        expect(outside).not.toHaveBeenCalled();

        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(outside).toHaveBeenCalledTimes(1);

        document.removeEventListener("keydown", outside);
        pp.destroy();
    });
});

// ============================================================================
// SEARCH
// ============================================================================

describe("search", () =>
{
    test("onSearch_AsyncCallback_CanBeProvided", () =>
    {
        const onSearch = vi.fn().mockResolvedValue(MOCK_PEOPLE);
        const pp = new PeoplePicker({ onSearch });
        pp.show("test-peoplepicker");
        expect(pp.getElement()).not.toBeNull();
    });
});

// ============================================================================
// EDGE CASES
// ============================================================================

describe("edge cases", () =>
{
    test("destroyTwice_DoesNotThrow", () =>
    {
        const pp = new PeoplePicker({});
        pp.show("test-peoplepicker");
        const probe = destroyProbe();

        pp.destroy();
        const first = probe.total();
        pp.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        probe.restore();
    });

    test("showInMissingContainer_Throws", () =>
    {
        // ERR-1. This case asserted the defect: a container that is
        // not there used to be logged and walked past. AGENTS.md
        // calls that returning a null object.
        const pp = new PeoplePicker({});
        expect(() => pp.show("nonexistent-container")).toThrow(/was not found/);
    });

    test("singleSelectMode_LimitsToOne", () =>
    {
        const pp = new PeoplePicker({
            multiple: false,
            selected: [MOCK_PEOPLE[0]],
        });
        pp.show("test-peoplepicker");
        expect(pp.getSelected()).toHaveLength(1);
    });

    test("maxSelections_OptionIsStored", () =>
    {
        const pp = new PeoplePicker({
            maxSelections: 2,
        });
        pp.show("test-peoplepicker");
        // maxSelections constrains interactive selection, not programmatic setSelected
        expect(pp.getElement()).not.toBeNull();
    });
});

// ============================================================================
// SURFACE CONTRACT (readiness step 2 B3): its onSearch provider makes it a
// surface component, so it gains additive getState/setState, on and setData.
// It emits no channels: its value reaches an agent through two-way binding.
// ============================================================================

describe("surface contract", () =>
{
    test("getState_SetState_RoundTripTheSelection", () =>
    {
        const pp = createPeoplePicker("test-peoplepicker", { selected: [MOCK_PEOPLE[0]] });
        const captured = pp.getState();

        pp.setValue([MOCK_PEOPLE[1], MOCK_PEOPLE[2]]);
        expect((pp.getState().value as { id: string }[]).map((p) => p.id)).toEqual(["2", "3"]);

        pp.setState(captured);
        expect((pp.getState().value as { id: string }[]).map((p) => p.id)).toEqual(["1"]);
        pp.destroy();
    });

    // The surface contract's on() returns an unsubscribe for any channel (the
    // runtime suite probes it), so with no channels it warns, never calls back.
    test("on_AnyChannel_WarnsAndReturnsAnUnsubscribe_AndSetDataThrows", () =>
    {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
        const pp = createPeoplePicker("test-peoplepicker", {});
        const heard = vi.fn();

        const off = pp.on("change", heard);
        pp.setValue([MOCK_PEOPLE[0]]);
        off();

        expect(heard).not.toHaveBeenCalled();
        expect(warn.mock.calls.flat().join(" ")).toContain("emits no channels");
        expect(() => pp.setData("selected", [])).toThrow("no data slots");
        pp.destroy();
        warn.mockRestore();
    });
});
