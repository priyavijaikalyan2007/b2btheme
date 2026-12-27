/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: ConsentPrompt
 * The prompt's requirements P1 to P5 of specs/consent.prd.md: the equal
 * choices, Withdraw, a new purpose version, the spinner while the loader
 * runs, the recorder's failure, and teardown.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
// The real ConsentCore, which the prompt keeps its decision in (ADR-203).
import { createConsentCore } from "../consentcore/consentcore";
import type { ConsentCoreHandle, ConsentCoreOptions } from "../consentcore/consentcore";
import { createConsentPrompt } from "./consentprompt";
import type { ConsentPromptHandle, ConsentPromptOptions } from "./consentprompt";

let container: HTMLElement;
const made: Array<{ destroy(): void }> = [];

function core(options: ConsentCoreOptions = {}): ConsentCoreHandle
{
    const c = createConsentCore(options);
    made.push(c);
    return c;
}

function prompt(c: ConsentCoreHandle, extra: Partial<ConsentPromptOptions> = {}): ConsentPromptHandle
{
    const p = createConsentPrompt(container, { core: c, purposeId: "ai-content", purposeVersion: "2",
        title: "Use my content to improve AI features", text: "We use what you write to train our models.",
        detailsHref: "/privacy/ai/", ...extra });
    made.unshift(p);
    return p;
}

function labels(): string[]
{
    return Array.from(container.querySelectorAll(".consentprompt-actions button"), b => b.textContent ?? "");
}

beforeEach(() =>
{
    localStorage.clear();
    container = document.createElement("div");
    document.body.appendChild(container);
});

afterEach(() =>
{
    made.splice(0).forEach(m => m.destroy());
    container.remove();
    localStorage.clear();
});

describe("ConsentPrompt", () =>
{
    test("an unknown purpose shows Allow and Do not allow in one style, with its title, text and link", () =>
    {
        prompt(core());
        const buttons = Array.from(container.querySelectorAll<HTMLElement>(".consentprompt-actions button"));

        expect(labels()).toEqual(["Allow", "Do not allow"]);
        expect(buttons[0].className.replace("consentprompt-allow", "")).toBe(buttons[1].className
            .replace("consentprompt-deny", ""));
        expect(container.querySelector(".consentprompt-title")?.tagName).toBe("H3");
        expect(container.querySelector(".consentprompt-details")?.getAttribute("href")).toBe("/privacy/ai/");
    });

    test("Allow grants the purpose, then Withdraw shows, and Withdraw withdraws it", async () =>
    {
        const heard: string[] = [];
        const p = prompt(core(), { onChange: (d) => heard.push(d) });

        (container.querySelector(".consentprompt-allow") as HTMLButtonElement).click();
        await vi.waitFor(() => { expect(labels()).toEqual(["Withdraw"]); });
        (container.querySelector(".consentprompt-withdraw") as HTMLButtonElement).click();
        await vi.waitFor(() => { expect(p.getDecision()).toBe("withdrawn"); });

        expect(heard).toEqual(["granted", "withdrawn"]);
        expect(labels()).toEqual(["Allow", "Do not allow"]);
        expect(container.querySelector(".consentprompt-state")?.textContent).toBe("You withdrew this.");
    });

    test("a new purpose version asks again", async () =>
    {
        const c = core();
        await c.decide({ purposeId: "ai-content", purposeVersion: "1", decision: "granted", method: "prompt-button",
            notice: "old", locale: "en" });

        expect([prompt(c).getDecision(), labels()]).toEqual([null, ["Allow", "Do not allow"]]);
    });

    test("while the loader runs, a spinner shows in place of the buttons, and they appear when it answers",
        async () =>
    {
        let answer: (v: never[]) => void = () => undefined;
        const c = core({ loader: () => new Promise((r) => { answer = r; }) });
        prompt(c);
        const spinning = [container.querySelector(".consentprompt-spinner")?.getAttribute("role"),
            container.querySelector(".consentprompt-spinner")?.textContent, labels()];

        answer([]);
        await c.ready();
        await vi.waitFor(() => { expect(labels()).toEqual(["Allow", "Do not allow"]); });

        expect(spinning).toEqual(["status", "Checking your choice", []]);
    });

    test("a grant the recorder rejects shows Try again, and the retry sends the same record", async () =>
    {
        let fail = true;
        const sent: string[] = [];
        const p = prompt(core({ recorder: async (r) => { sent.push(r.recordId);
            if (fail) { throw new Error("offline"); } } }));
        const error = container.querySelector(".consentprompt-error") as HTMLElement;

        (container.querySelector(".consentprompt-allow") as HTMLButtonElement).click();
        await vi.waitFor(() => { expect(error.hidden).toBe(false); });
        expect(p.getDecision()).toBeNull();

        fail = false;
        (container.querySelector(".consentprompt-retry") as HTMLButtonElement).click();
        await vi.waitFor(() => { expect(p.getDecision()).toBe("granted"); });

        expect([error.hidden, sent.length, sent[0] === sent[1]]).toEqual([true, 2, true]);
    });

    test("missing options throw, and destroy removes the prompt and leaves the core", () =>
    {
        const c = core();
        expect(() => createConsentPrompt(container, { core: c, purposeId: "", purposeVersion: "1", title: "T",
            text: "X" })).toThrow(/purposeId is required/);
        const p = prompt(c);

        p.destroy();
        p.destroy();

        expect([container.querySelector(".consentprompt"), p.getElement(), typeof c.getDecision]).toEqual([null,
            null, "function"]);
    });
});
