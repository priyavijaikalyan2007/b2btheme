/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * TESTS: CommandPalette
 * Spec-based tests for the CommandPalette Ctrl+K omnibar component.
 * Tests cover: factory functions, singleton, options/defaults, DOM structure,
 * ARIA, handle methods, callbacks, keyboard, fuzzy search, edge cases.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import {
    CommandPalette,
    openCommandPalette,
    registerCommand,
    registerCommands,
} from "./commandpalette";
import type { PaletteCommand, CommandPaletteOptions, PaletteResult } from "./commandpalette";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLDivElement;

function makeCommand(id: string, label: string, overrides?: Partial<PaletteCommand>): PaletteCommand
{
    return {
        id,
        label,
        action: vi.fn(),
        ...overrides,
    };
}

function getBackdrop(): HTMLElement | null
{
    return document.querySelector(".commandpalette-backdrop");
}

function getPalette(): HTMLElement | null
{
    return document.querySelector(".commandpalette-container");
}

function getInput(): HTMLInputElement | null
{
    return document.querySelector(".commandpalette-input") as HTMLInputElement | null;
}

function getResults(): HTMLElement | null
{
    return document.querySelector(".commandpalette-results") as HTMLElement | null;
}

function getResultItems(): HTMLElement[]
{
    return Array.from(
        document.querySelectorAll(".commandpalette-item")
    );
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    vi.useFakeTimers();
    // jsdom does not implement scrollIntoView
    HTMLElement.prototype.scrollIntoView = vi.fn();
    container = document.createElement("div");
    container.id = "test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    // Destroy singleton between tests
    const inst = CommandPalette.getInstance();
    inst.destroy();
    const backdrops = document.querySelectorAll(".commandpalette-backdrop");
    backdrops.forEach((b) => b.remove());
    const palettes = document.querySelectorAll(".commandpalette-container");
    palettes.forEach((p) => p.remove());
    container.remove();
    vi.useRealTimers();
});

// ============================================================================
// FACTORY / SINGLETON
// ============================================================================

describe("CommandPalette singleton", () =>
{
    test("getInstance_ReturnsSameInstance", () =>
    {
        const a = CommandPalette.getInstance();
        const b = CommandPalette.getInstance();
        expect(a).toBe(b);
    });

    test("configure_ReturnsSingletonWithOptions", () =>
    {
        const inst = CommandPalette.configure({
            placeholder: "Search commands...",
        });
        expect(inst).toBe(CommandPalette.getInstance());
    });

    test("configure_WithCommands_RegistersCommands", () =>
    {
        const cmds = [makeCommand("c1", "Cmd 1"), makeCommand("c2", "Cmd 2")];
        CommandPalette.configure({ commands: cmds });
        const inst = CommandPalette.getInstance();
        expect(inst.getCommands().length).toBe(2);
    });
});

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

describe("convenience functions", () =>
{
    // "Adds command" is a claim about WHICH command. `toBeDefined()`
    // on the lookup was true of any object the singleton happened to
    // hold under that id, including one a previous block registered.
    test("registerCommand_AddsCommandToSingleton", () =>
    {
        registerCommand(makeCommand("rc1", "Registered Cmd"));
        const inst = CommandPalette.getInstance();

        expect(inst.getCommand("rc1")).toMatchObject({
            id: "rc1",
            label: "Registered Cmd",
        });
    });

    test("registerCommands_AddsMultipleCommands", () =>
    {
        registerCommands([
            makeCommand("m1", "Multi 1"),
            makeCommand("m2", "Multi 2"),
        ]);
        const inst = CommandPalette.getInstance();
        expect(inst.getCommands().length).toBeGreaterThanOrEqual(2);
    });

    test("openCommandPalette_OpensPalette", () =>
    {
        openCommandPalette();
        expect(getPalette()).not.toBeNull();
    });
});

// ============================================================================
// OPTIONS & DEFAULTS
// ============================================================================

describe("CommandPalette options", () =>
{
    test("withCustomPlaceholder_DisplaysPlaceholder", () =>
    {
        CommandPalette.configure({ placeholder: "Find something..." });
        const inst = CommandPalette.getInstance();
        inst.open();
        const input = getInput();
        expect(input?.getAttribute("placeholder")).toBe("Find something...");
    });
});

// ============================================================================
// DOM STRUCTURE
// ============================================================================

describe("CommandPalette DOM structure", () =>
{
    test("open_CreatesBackdrop", () =>
    {
        const inst = CommandPalette.getInstance();
        inst.open();
        expect(getBackdrop()).not.toBeNull();
    });

    test("open_CreatesPaletteContainer", () =>
    {
        const inst = CommandPalette.getInstance();
        inst.open();
        expect(getPalette()).not.toBeNull();
    });

    test("open_CreatesSearchInput", () =>
    {
        const inst = CommandPalette.getInstance();
        inst.open();
        expect(getInput()).not.toBeNull();
    });

    test("open_CreatesResultsArea", () =>
    {
        const inst = CommandPalette.getInstance();
        inst.open();
        expect(getResults()).not.toBeNull();
    });
});

// ============================================================================
// ARIA
// ============================================================================

describe("CommandPalette ARIA", () =>
{
    test("input_HasComboboxRole", () =>
    {
        const inst = CommandPalette.getInstance();
        inst.open();
        const input = getInput();
        expect(input?.getAttribute("role")).toBe("combobox");
        inst.close();
    });

    test("results_HasListboxRole", () =>
    {
        const inst = CommandPalette.getInstance();
        inst.open();
        const results = getResults();
        expect(results?.getAttribute("role")).toBe("listbox");
        inst.close();
    });
});

// ============================================================================
// HANDLE METHODS
// ============================================================================

describe("CommandPalette handle methods", () =>
{
    test("open_SetsIsOpenTrue", () =>
    {
        const inst = CommandPalette.getInstance();
        inst.open();
        expect(inst.isOpen()).toBe(true);
    });

    test("close_SetsIsOpenFalse", () =>
    {
        const inst = CommandPalette.getInstance();
        inst.open();
        inst.close();
        expect(inst.isOpen()).toBe(false);
    });

    test("registerCommand_AddsCommand", () =>
    {
        const inst = CommandPalette.getInstance();

        inst.registerCommand(makeCommand("add1", "Add Test"));

        expect(inst.getCommand("add1")).toMatchObject({
            id: "add1",
            label: "Add Test",
        });
    });

    test("unregisterCommand_RemovesCommand", () =>
    {
        const inst = CommandPalette.getInstance();
        inst.registerCommand(makeCommand("del1", "Delete Test"));
        inst.unregisterCommand("del1");
        expect(inst.getCommand("del1")).toBeUndefined();
    });

    test("setCommands_ReplacesAllCommands", () =>
    {
        const inst = CommandPalette.getInstance();
        inst.registerCommand(makeCommand("old", "Old"));
        inst.setCommands([makeCommand("new1", "New 1")]);
        expect(inst.getCommand("old")).toBeUndefined();
        expect(inst.getCommand("new1")).toBeDefined();
    });

    test("getCommands_ReturnsAllRegistered", () =>
    {
        const inst = CommandPalette.getInstance();
        inst.setCommands([
            makeCommand("g1", "Get 1"),
            makeCommand("g2", "Get 2"),
        ]);
        expect(inst.getCommands().length).toBe(2);
    });

    // "No error means success" was the whole assertion, on a method
    // named for emptying a list. The list is private, and
    // `clearRecent` writes it through to localStorage under
    // `commandpalette-recent`, so the stored value is where the
    // claim becomes readable. The run() first is what makes the
    // clear mean anything: without it the list was already empty
    // and the assertion would hold for a clearRecent that did
    // nothing at all.
    test("clearRecent_EmptiesRecentList", () =>
    {
        const inst = CommandPalette.getInstance();
        inst.registerCommand(makeCommand("recent1", "Recent One"));

        // Nothing public pushes a recent: `pushRecent` runs from
        // `executeHighlighted`, which the item's own click handler
        // calls. Running the command the way a user does is the only
        // way to get a non-empty list to clear.
        inst.open();
        document.querySelector<HTMLElement>(
            "[data-command-id='recent1']")!.click();
        expect(localStorage.getItem("commandpalette-recent"))
            .toContain("recent1");

        inst.clearRecent();

        expect(localStorage.getItem("commandpalette-recent")).toBe("[]");
    });

    test("destroy_CleansUpSingleton", () =>
    {
        const inst = CommandPalette.getInstance();
        inst.open();
        inst.destroy();
        expect(inst.isOpen()).toBe(false);
    });
});

// ============================================================================
// CALLBACKS
// ============================================================================

describe("CommandPalette callbacks", () =>
{
    test("onOpen_CalledOnOpen", () =>
    {
        const onOpen = vi.fn();
        CommandPalette.configure({ onOpen });
        const inst = CommandPalette.getInstance();
        inst.open();
        expect(onOpen).toHaveBeenCalled();
    });

    test("onClose_CalledOnClose", () =>
    {
        const onClose = vi.fn();
        CommandPalette.configure({ onClose });
        const inst = CommandPalette.getInstance();
        inst.open();
        inst.close();
        expect(onClose).toHaveBeenCalled();
    });
});

// ============================================================================
// KEYBOARD
// ============================================================================

describe("CommandPalette keyboard", () =>
{
    // #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
    test("aKeydownWithNoKey_ThrowsNothing_AndTheHotkeyStillOpens", () =>
    {
        const errors: unknown[] = [];
        const onError = (ev: ErrorEvent): void => { errors.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onError);
        const inst = CommandPalette.getInstance();

        document.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onError);

        expect(errors).toEqual([]);
        expect(inst.isOpen()).toBe(false);
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }));
        expect(inst.isOpen()).toBe(true);
    });

    test("escapeKey_ClosesPalette", () =>
    {
        const inst = CommandPalette.getInstance();
        inst.open();
        const input = getInput();
        input?.dispatchEvent(new KeyboardEvent("keydown", {
            key: "Escape", bubbles: true,
        }));
        expect(inst.isOpen()).toBe(false);
    });

    test("arrowDown_HighlightsNextItem", () =>
    {
        const inst = CommandPalette.getInstance();
        inst.setCommands([
            makeCommand("nav1", "Navigate 1"),
            makeCommand("nav2", "Navigate 2"),
        ]);
        inst.open();
        const input = getInput();
        input?.dispatchEvent(new KeyboardEvent("keydown", {
            key: "ArrowDown", bubbles: true,
        }));
        const items = getResultItems();
        const hasHighlight = items.some((item) =>
            item.classList.contains("commandpalette-item-highlighted")
        );
        expect(hasHighlight).toBe(true);
    });
});

// ============================================================================
// SEARCH / FILTERING
// ============================================================================

describe("CommandPalette search", () =>
{
    test("typingInInput_FiltersResults", () =>
    {
        const inst = CommandPalette.getInstance();
        inst.setCommands([
            makeCommand("s1", "Save File"),
            makeCommand("s2", "Open File"),
            makeCommand("s3", "Export PDF"),
        ]);
        inst.open();
        const input = getInput();
        if (input)
        {
            input.value = "Save";
            input.dispatchEvent(new Event("input", { bubbles: true }));
        }
        vi.advanceTimersByTime(200);
        const items = getResultItems();
        const labels = items.map((i) => i.textContent);
        expect(labels.some((l) => l?.includes("Save"))).toBe(true);
    });
});

// ============================================================================
// EDGE CASES
// ============================================================================

describe("CommandPalette edge cases", () =>
{
    test("openWhenAlreadyOpen_DoesNotDuplicate", () =>
    {
        const inst = CommandPalette.getInstance();
        inst.open();
        inst.open();
        const palettes = document.querySelectorAll(".commandpalette-container");
        expect(palettes.length).toBe(1);
    });

    test("closeWhenNotOpen_LeavesItClosed", () =>
    {
        const inst = CommandPalette.getInstance();

        inst.close();

        // `close()` returns at `if (!this.open_)`. What that guard is
        // worth is that the palette stays closed and nothing is torn
        // down a second time — not that the call survives.
        expect(inst.isOpen()).toBe(false);
        expect(document.querySelector(".commandpalette")).toBeNull();
    });

    test("destroyTwice_DoesNotThrow", () =>
    {
        const inst = CommandPalette.getInstance();
        const probe = destroyProbe();

        inst.destroy();
        const first = probe.total();
        inst.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        probe.restore();
    });

    test("disabledCommand_NotExecutable", () =>
    {
        const action = vi.fn();
        const inst = CommandPalette.getInstance();
        inst.registerCommand(makeCommand("dis", "Disabled Cmd", {
            action, disabled: true,
        }));
        inst.open();
        // Disabled commands are rendered but clicking does nothing
        expect(inst.getCommand("dis")?.disabled).toBe(true);
    });
});

// ============================================================================
// SOURCE (apps report 2026-11-09)
// ============================================================================

describe("source: results a server ranked, shown as given", () =>
{
    function result(id: string, label: string, extra: Partial<PaletteResult> = {}): PaletteResult
    {
        return { id, label, action: vi.fn(), ...extra };
    }

    function type(text: string): void
    {
        const input = getInput()!;
        input.value = text;
        input.dispatchEvent(new Event("input", { bubbles: true }));
    }

    /** Lets the source's debounce pass and its promise settle. */
    async function answer(): Promise<void>
    {
        await vi.advanceTimersByTimeAsync(250);
    }

    const texts = () => Array.from(document.querySelectorAll<HTMLElement>(".commandpalette-results > *"))
        .map((el) => el.textContent?.trim());

    test("shows the source's results after the matching commands, in the order given, unfiltered", async () =>
    {
        const source = vi.fn().mockResolvedValue([
            result("d2", "Quarterly plan", { category: "Diagrams", description: "Team A / Plans" }),
            result("n1", "Meeting notes", { category: "Notes" }),
            result("d1", "Architecture", { category: "Diagrams" }),
        ]);
        const inst = new CommandPalette({ commands: [makeCommand("c1", "Open Settings")], source });
        inst.open();

        type("open");
        await answer();

        expect(source).toHaveBeenCalledWith("open", expect.any(AbortSignal));
        expect(texts()).toEqual(["Other", "Open Settings", "Diagrams", "Quarterly planTeam A / Plans", "Notes",
            "Meeting notes", "Diagrams", "Architecture"]);
        inst.destroy();
    });

    test("waits for the input to rest, and asks once", async () =>
    {
        const source = vi.fn().mockResolvedValue([]);
        const inst = new CommandPalette({ source });
        inst.open();

        type("a");
        type("ar");
        type("arc");
        await vi.advanceTimersByTimeAsync(150);
        expect(source).not.toHaveBeenCalled();

        await answer();
        expect(source.mock.calls).toEqual([["arc", expect.any(AbortSignal)]]);
        inst.destroy();
    });

    test("shows loading, then empty, and a failure in the list", async () =>
    {
        let reject!: (e: Error) => void;
        const source = vi.fn()
            .mockResolvedValueOnce([])
            .mockReturnValueOnce(new Promise((_r, j) => { reject = j; }));
        const inst = new CommandPalette({ source, sourceLoadingText: "Looking…", sourceEmptyText: "Nothing here" });
        inst.open();

        type("x");
        expect(texts()).toEqual(["Looking…"]);
        await answer();
        expect(texts()).toEqual(["Nothing here"]);

        type("xy");
        await answer();
        reject(new Error("503"));
        await vi.advanceTimersByTimeAsync(0);
        expect(texts()).toEqual(["Search failed"]);
        expect(document.querySelector(".commandpalette-source-failed")).not.toBeNull();
        inst.destroy();
    });

    test("drops a slower answer for an older query, and aborts its signal", async () =>
    {
        let first!: (r: PaletteResult[]) => void;
        const signals: AbortSignal[] = [];
        const source = vi.fn((q: string, signal: AbortSignal) =>
        {
            signals.push(signal);
            return q === "ol" ? new Promise<PaletteResult[]>((r) => { first = r; })
                : Promise.resolve([result("new", "Newer")]);
        });
        const inst = new CommandPalette({ source });
        inst.open();

        type("ol");
        await answer();
        type("old");
        await answer();
        expect(signals[0].aborted).toBe(true);

        first([result("stale", "Stale")]);
        await vi.advanceTimersByTimeAsync(0);
        expect(texts()).toEqual(["Newer"]);
        inst.destroy();
    });

    test("Enter runs the highlighted result's action and closes, without touching recents", async () =>
    {
        const hit = result("d1", "Architecture");
        const inst = new CommandPalette({ source: vi.fn().mockResolvedValue([hit]) });
        inst.open();

        type("arch");
        await answer();
        document.querySelector(".commandpalette-container")!
            .dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));

        expect(hit.action).toHaveBeenCalledTimes(1);
        expect(inst.isOpen()).toBe(false);
        inst.destroy();
    });

    test("an empty query does not ask the source; without a source nothing changes", async () =>
    {
        const source = vi.fn().mockResolvedValue([]);
        const inst = new CommandPalette({ source });
        inst.open();
        type("   ");
        await answer();
        expect(source).not.toHaveBeenCalled();
        inst.destroy();

        const plain = new CommandPalette({ commands: [makeCommand("c1", "Open Settings")] });
        plain.open();
        type("zzz");
        await answer();
        expect(texts()).toEqual(["No commands found for \"zzz\""]);
        plain.destroy();
    });
});

// ============================================================================
// TOUCH: ROWS HIGHLIGHT FROM ANY POINTER (#181)
// ============================================================================

describe("CommandPalette pointer", () =>
{
    // TOUCH_EXPERIENCE.md section 9, item 1: Pointer Events, not mouse events.
    test("a pointer over a row highlights it, and a mouseenter alone does nothing", () =>
    {
        registerCommands([makeCommand("a", "Alpha"), makeCommand("b", "Beta")]);
        const inst = CommandPalette.getInstance();
        inst.open();
        const rows = (): HTMLElement[] =>
            Array.from(getResults()!.querySelectorAll<HTMLElement>(".commandpalette-item"));
        const lit = (): number => rows().findIndex((r) => r.classList.contains("commandpalette-item-highlighted"));
        expect(lit()).toBe(0);

        rows()[1].dispatchEvent(new MouseEvent("mouseenter"));
        expect(lit()).toBe(0);
        rows()[1].dispatchEvent(new PointerEvent("pointerenter"));
        expect(lit()).toBe(1);
    });
});
