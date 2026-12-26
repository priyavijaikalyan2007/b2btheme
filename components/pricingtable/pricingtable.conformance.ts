/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: PricingTable / ConformanceGlue
 * 📜 PURPOSE: Mount fixtures and the action trigger for the conformance gate
 *    and A2UI G3.
 * 🔗 RELATES: [[PricingTable]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker pricingtable-conformance-glue

/** Minimal view of the handle, limited to what the trigger needs. */
interface PricingTableLike
{
    getElement(): HTMLElement | null;
}

/** One plan whose action is written as an agent writes it: no href, so it is a button. */
const PLANS = [{ name: "Team", price: { amount: "$12", period: "per user per month" },
    action: { text: "Start", primary: true } }];

export const CONFORMANCE_GLUE =
{
    options: { label: "Plans", plans: PLANS },

    // A price holds an amount or text, never both, and samples fill both. So the plans are held.
    heldProps: { label: "Plans", plans: PLANS },

    // The action a click comes from; an agent sets it too.
    eventProps: { plans: PLANS },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        const button = channel === "action" ? (handle as unknown as PricingTableLike).getElement()
            ?.querySelector<HTMLElement>(".pricingtable-action > button") : null;

        button?.click();

        return button != null;
    },
};
