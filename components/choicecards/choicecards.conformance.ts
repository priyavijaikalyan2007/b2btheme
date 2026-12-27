/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ChoiceCards / ConformanceGlue
 * 📜 PURPOSE: The mount fixture and the channel trigger for the conformance
 *    gate and A2UI G3: a click on a card the person had not chosen sends
 *    "change".
 * 🔗 RELATES: [[ChoiceCards]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker choicecards-conformance-glue

/** Minimal view of the handle, limited to what the trigger needs. */
interface ChoiceCardsLike
{
    getElement(): HTMLElement;
}

/**
 * The ids are the sampler's first two strings, so a sampled value names a
 * choice. The titles differ from the manifest's defaultOptions, so the
 * fixture visibly reaches the DOM.
 */
const CHOICES = [
    { id: "a", title: "Can view", description: "Opens the file, and cannot change it." },
    { id: "b", title: "Can edit", description: "Changes the file, and cannot share it." },
];

export const CONFORMANCE_GLUE =
{
    options: { label: "Sharing", choices: CHOICES },

    // The value must name a choice, so the choices are held fixed.
    heldProps: { choices: CHOICES },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        if (channel !== "change") { return false; }

        const root = (handle as unknown as ChoiceCardsLike).getElement();
        const card = root.querySelector<HTMLElement>(".choicecards-card:not(.choicecards-chosen)");
        card?.click();

        return card !== null;
    },
};
