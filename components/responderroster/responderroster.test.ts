/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-17
 */

/**
 * Tests: ResponderRoster (specs/incidentheader.prd.md H9 to H11). The locks
 * and chips are the real ControlLock and PersonChip; the clock is Vitest's.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import "../personchip/personchip";
import "../controllock/controllock";
import { createResponderRoster } from "./responderroster";
import type { IncidentResponder, ResponderRosterHandle, ResponderRosterOptions } from "./responderroster";

// ============================================================================
// HELPERS
// ============================================================================

const MIN = 60_000;
const NOW = Date.UTC(2026, 2, 10, 14, 0, 0);

const ME = { id: "ana", name: "Ana Diaz" };
const SAM = { id: "sam", name: "Sam Lee" };
const KIM = { id: "kim", name: "Kim Park" };

function ago(ms: number): Date
{
    return new Date(NOW - ms);
}

const RESPONDERS: IncidentResponder[] = [
    { id: "r1", person: SAM, status: "accepted", requestedAt: ago(4 * MIN) },
    { id: "r2", person: KIM, status: "noAnswer", requestedAt: ago(90 * MIN) },
    { id: "r3", person: { id: "lee", name: "Lee Wong" }, status: "requested", requestedAt: ago(20_000) },
];

let container: HTMLDivElement;

beforeEach(() =>
{
    vi.useFakeTimers({ now: NOW });
    container = document.createElement("div");
    container.id = "rr-host";
    document.body.appendChild(container);
});

afterEach(() =>
{
    vi.useRealTimers();
    vi.restoreAllMocks();
    container.remove();
});

function mount(options: Partial<ResponderRosterOptions> = {}): ResponderRosterHandle
{
    return createResponderRoster("rr-host", {
        me: ME, locale: "en-US",
        roles: [
            { id: "ic", label: "Incident commander", holder: SAM },
            { id: "comms", label: "Communications lead", holder: null },
        ],
        responders: RESPONDERS.map((r) => ({ ...r })),
        ...options,
    });
}

function row(id: string): HTMLElement
{
    return container.querySelector<HTMLElement>(`[data-responder="${id}"]`)!;
}

function role(id: string): HTMLElement
{
    return container.querySelector<HTMLElement>(`[data-role="${id}"] .controllock`)!;
}

function live(): string
{
    return container.querySelector(".responderroster > [aria-live='polite']")!.textContent ?? "";
}

// ============================================================================
// CHECKS
// ============================================================================

describe("option checks", () =>
{
    test("a missing container throws", () =>
    {
        expect(() => createResponderRoster("nowhere", { me: ME })).toThrow('container "nowhere" was not found');
    });

    test.each([
        ["no me", { me: undefined }, "me needs an id and a name"],
        ["a role without a label", { roles: [{ id: "ic", label: "" }] }, "roles[0] needs an id and a label"],
        ["two roles with one id", { roles: [{ id: "ic", label: "A" }, { id: "ic", label: "B" }] },
            'two roles have the id "ic"'],
        ["a role holder without a name", { roles: [{ id: "ic", label: "A", holder: { id: "x", name: "" } }] },
            "roles[0].holder needs an id and a name"],
        ["a responder without a person", { responders: [{ id: "r1", status: "accepted", requestedAt: ago(0) }] },
            "responders[0].person needs an id and a name"],
        ["an unknown status", { responders: [{ ...RESPONDERS[0], status: "maybe" }] }, 'status is "maybe"'],
        ["a bad requestedAt", { responders: [{ ...RESPONDERS[0], requestedAt: "now" }] }, "requestedAt is now"],
        ["two responders with one id", { responders: [RESPONDERS[0], { ...RESPONDERS[1], id: "r1" }] },
            'two responders have the id "r1"'],
    ])("%s throws", (_name, options, message) =>
    {
        expect(() => mount(options as Partial<ResponderRosterOptions>)).toThrow(message);
    });

    test("without its parts the factory names them", () =>
    {
        const saved = window.createControlLock;
        window.createControlLock = undefined;

        try
        {
            expect(() => mount()).toThrow("the roster needs createControlLock");
        }
        finally
        {
            window.createControlLock = saved;
        }
    });
});

// ============================================================================
// ROLES
// ============================================================================

describe("roles", () =>
{
    test("each role is a ControlLock for me, in a named list", () =>
    {
        mount();

        expect(container.querySelector(".responderroster-roles")!.getAttribute("aria-label")).toBe("Roles");
        expect(role("ic").getAttribute("aria-label")).toBe("Incident commander");
        expect(role("ic").dataset.status).toBe("other");
        expect(role("comms").dataset.status).toBe("free");
    });

    test("a role press asks the host with the role and sends the event", () =>
    {
        const onRoleAction = vi.fn();
        const h = mount({ onRoleAction });
        const heard = vi.fn();
        h.on("roleAction", heard);

        role("comms").querySelector<HTMLElement>("button")!.click();

        expect(onRoleAction).toHaveBeenCalledWith({ role: "comms", action: "take" });
        expect(heard).toHaveBeenCalledWith({ role: "comms", action: "take" });
        expect(role("comms").dataset.status).toBe("free");
    });

    test("the host promise keeps the role busy", () =>
    {
        mount({ onRoleAction: () => new Promise(() => undefined) });

        role("comms").querySelector<HTMLElement>("button")!.click();

        expect(role("comms").querySelector("button")!.getAttribute("aria-disabled")).toBe("true");
    });

    test("updateRole applies the host outcome, and an unknown role throws", () =>
    {
        const h = mount();

        h.updateRole("comms", { holder: ME });

        expect(role("comms").dataset.status).toBe("mine");
        expect(() => h.updateRole("scribe", { holder: ME })).toThrow('updateRole("scribe"): no role has that id');
    });

    test("with no roles the roles list is hidden", () =>
    {
        mount({ roles: [] });

        expect((container.querySelector(".responderroster-roles") as HTMLElement).hidden).toBe(true);
    });
});

// ============================================================================
// RESPONDERS
// ============================================================================

describe("responders", () =>
{
    test("each responder has a chip, an icon, a word and the time since the request", () =>
    {
        mount();

        expect(row("r1").querySelector(".personchip-name")!.textContent).toBe("Sam Lee");
        expect(row("r1").querySelector(".responderroster-status")!.textContent).toBe("Accepted");
        expect(row("r1").querySelector(".responderroster-icon")!.classList.contains("bi-check-circle-fill")).toBe(true);
        expect(row("r1").querySelector(".responderroster-time")!.textContent).toBe("asked 4 minutes ago");
        expect(row("r2").querySelector(".responderroster-status")!.textContent).toBe("No answer");
        expect(row("r2").querySelector(".responderroster-time")!.textContent).toBe("asked 1 hour ago");
        expect(row("r3").querySelector(".responderroster-time")!.textContent).toBe("asked just now");
    });

    test("the times refresh once a minute", () =>
    {
        mount();

        vi.advanceTimersByTime(MIN);

        expect(row("r1").querySelector(".responderroster-time")!.textContent).toBe("asked 5 minutes ago");
        expect(row("r3").querySelector(".responderroster-time")!.textContent).toBe("asked 1 minute ago");
    });

    test("only a declined or unanswered responder can be asked again", () =>
    {
        mount({ responders: [...RESPONDERS, { id: "r4", person: { id: "jo", name: "Jo Kay" }, status: "declined",
            requestedAt: ago(MIN) }] });

        expect(row("r1").querySelector("button")).toBeNull();
        expect(row("r3").querySelector("button")).toBeNull();
        expect(row("r2").querySelector("button")!.getAttribute("aria-label")).toBe("Request again: Kim Park");
        expect(row("r4").querySelector("button")!.textContent).toBe("Request again");
    });

    test("Request again asks the host and sends the event", () =>
    {
        const onRequestAgain = vi.fn();
        const h = mount({ onRequestAgain });
        const heard = vi.fn();
        h.on("requestAgain", heard);

        row("r2").querySelector<HTMLElement>("button")!.click();

        expect(onRequestAgain).toHaveBeenCalledWith("r2");
        expect(heard).toHaveBeenCalledWith({ id: "r2" });
        expect(row("r2").dataset.status).toBe("noAnswer");
    });

    test("a new answer is announced, and nothing is announced at creation", () =>
    {
        const h = mount();

        expect(live()).toBe("");
        h.updateResponder("r3", { status: "accepted" });

        expect(row("r3").dataset.status).toBe("accepted");
        expect(live()).toBe("Lee Wong: Accepted");
    });

    test("when Request again goes away, the focus moves to its row", () =>
    {
        const h = mount();

        row("r2").querySelector<HTMLElement>("button")!.focus();
        h.updateResponder("r2", { status: "requested", requestedAt: new Date(NOW) });

        expect(document.activeElement).toBe(row("r2"));
    });

    test("setResponders replaces the rows with no announcement, and updates check what they are given", () =>
    {
        const h = mount();

        h.setResponders([RESPONDERS[0]]);

        expect(container.querySelectorAll(".responderroster-responder").length).toBe(1);
        expect(live()).toBe("");
        expect(() => h.updateResponder("r9", { status: "accepted" })).toThrow('updateResponder("r9"): no responder');
        expect(() => h.updateResponder("r1", { status: "gone" as "accepted" })).toThrow('status is "gone"');
    });

    test("the labels translate the words", () =>
    {
        mount({ labels: { accepted: "Angenommen", asked: "gefragt {time}" }, locale: "de-DE" });

        expect(row("r1").querySelector(".responderroster-status")!.textContent).toBe("Angenommen");
        expect(row("r1").querySelector(".responderroster-time")!.textContent).toBe("gefragt vor 4 Minuten");
    });
});

// ============================================================================
// SURFACE
// ============================================================================

describe("surface", () =>
{
    test("the region is named, the state is empty, setData throws, and an unknown channel throws", () =>
    {
        const h = mount();

        expect(h.getElement().getAttribute("role")).toBe("region");
        expect(h.getElement().getAttribute("aria-label")).toBe("Roles and responders");
        expect(h.getState()).toEqual({});
        expect(() => h.setData("roles", [])).toThrow("ResponderRoster has no data slots");
        expect(() => h.on("change", () => undefined)).toThrow('the channels are "roleAction" and "requestAgain"');
    });

    test("on returns an unsubscribe", () =>
    {
        const h = mount();
        const heard = vi.fn();
        const off = h.on("requestAgain", heard);

        off();
        row("r2").querySelector<HTMLElement>("button")!.click();

        expect(heard).not.toHaveBeenCalled();
    });

    test("destroy removes the roster, stops the refresh, and a second destroy does nothing", () =>
    {
        const h = mount();
        const probe = destroyProbe();

        h.destroy();
        const first = probe.total();
        h.destroy();
        vi.advanceTimersByTime(5 * MIN);

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        expect(container.children.length).toBe(0);
        probe.restore();
    });
});
