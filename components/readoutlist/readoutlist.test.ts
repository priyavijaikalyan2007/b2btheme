/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */

/**
 * Tests: ReadoutList (specs/readout.prd.md). Each row is the real Readout.
 */

import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import "../readout/readout";
import { createReadoutList } from "./readoutlist";
import type { ReadoutListHandle, ReadoutListItem, ReadoutListOptions } from "./readoutlist";

const SENSORS: ReadoutListItem[] = [
    { id: "temp", label: "Temperature", value: 21.5, unit: "°C", source: "Sensor 1" },
    { id: "hum", label: "Humidity", value: 48, unit: "%", target: 45 },
    { id: "co2", label: "CO2", value: null, unit: "ppm", quality: "stale" },
];

let container: HTMLDivElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "rl-host";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

function mount(options: Partial<ReadoutListOptions> = {}): ReadoutListHandle
{
    return createReadoutList("rl-host", { label: "Sensors", items: SENSORS, locale: "en-US", ...options });
}

function rows(): HTMLElement[]
{
    return [...container.querySelectorAll<HTMLElement>("[role=listitem]")];
}

function live(): string
{
    return container.querySelector("[aria-live]")!.textContent ?? "";
}

describe("factory", () =>
{
    test("throws on a missing container, an empty label and a repeated id", () =>
    {
        expect(() => createReadoutList("nowhere", { label: "Sensors", items: [] })).toThrow('container "nowhere"');
        expect(() => mount({ label: " " })).toThrow("options.label is required");
        expect(() => mount({ items: [SENSORS[0], SENSORS[0]] })).toThrow('the id "temp" is used twice');
    });

    test("throws when Readout is not loaded", () =>
    {
        const create = window.createReadout;
        window.createReadout = undefined;

        try
        {
            expect(() => mount()).toThrow("Load components/readout/readout.js");
        }
        finally
        {
            window.createReadout = create;
        }
    });
});

describe("rows", () =>
{
    test("a named list with one horizontal Readout per item, in order", () =>
    {
        mount();

        const list = container.querySelector("[role=list]")!;

        expect(list.getAttribute("aria-label")).toBe("Sensors");
        expect(rows().map((r) => r.querySelector(".readout-label")!.textContent))
            .toEqual(["Temperature", "Humidity", "CO2"]);
        expect(rows().every((r) => r.firstElementChild!.classList.contains("readout-horizontal"))).toBe(true);
    });

    test("decimals, locale and labels reach every row", () =>
    {
        mount({ decimals: 1, locale: "de-DE", labels: { target: "Ziel", stale: "Veraltet" } });

        expect(rows()[0].querySelector(".readout-value")!.textContent).toBe("21,5");
        expect(rows()[1].querySelector(".readout-target")!.textContent).toBe("Ziel 45,0 %");
        expect(rows()[2].querySelector(".readout-status")!.textContent).toBe("Veraltet");
    });

    test("there is one live region, for the list, and none in the rows", () =>
    {
        mount();

        expect(container.querySelectorAll("[aria-live]").length).toBe(1);
        expect(container.querySelector(".readoutlist > [aria-live]")).not.toBeNull();
    });
});

describe("update and setItems", () =>
{
    test("update changes one row, and a change into an alert is announced with its label", () =>
    {
        const h = mount();

        h.update("hum", { value: 52 });
        expect(rows()[1].querySelector(".readout-value")!.textContent).toBe("52");
        expect(live()).toBe("");

        h.update("hum", { alert: "warning" });
        expect(live()).toBe("Humidity: Warning");

        h.update("temp", { alert: "critical" });
        expect(live()).toBe("Temperature: Critical");
        expect(() => h.update("wind", { value: 1 })).toThrow('no item has the id "wind"');
    });

    test("the alert words follow labels", () =>
    {
        const h = mount({ labels: { critical: "Kritisch" } });

        h.update("co2", { alert: "critical" });

        expect(live()).toBe("CO2: Kritisch");
    });

    test("setItems replaces the rows", () =>
    {
        const h = mount();

        h.setItems([{ id: "wind", label: "Wind", value: 12, unit: "km/h" }]);

        expect(rows().length).toBe(1);
        expect(rows()[0].querySelector(".readout-label")!.textContent).toBe("Wind");
        expect(() => h.update("temp", { value: 1 })).toThrow('no item has the id "temp"');
    });

    test("destroy removes the list, and a second destroy does nothing", () =>
    {
        const h = mount();
        const probe = destroyProbe();

        h.destroy();
        const first = probe.total();
        h.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        expect(container.children.length).toBe(0);
        probe.restore();
    });
});
