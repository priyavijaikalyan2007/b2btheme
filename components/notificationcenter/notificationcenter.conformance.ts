/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: NotificationCenter / ConformanceGlue
 * 📜 PURPOSE: The mount fixture and channel triggers for the conformance gate
 *    and A2UI G3: clicks a notification, its dismiss button, Mark all read,
 *    an alert's Acknowledge, its Shelve and a length, and advice's Accept, in
 *    the panel open() shows on document.body (readiness step 2 B6).
 * 🔗 RELATES: [[NotificationCenter]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker notificationcenter-conformance-glue

/** Minimal view of the handle, limited to what the trigger needs. */
interface NotificationCenterLike
{
    getElement(): HTMLElement;
    open(): void;
}

/**
 * Two unread notifications, one to click or dismiss and one left for Mark all read, an alert
 * to acknowledge or shelve, and advice to accept.
 */
const NOTIFICATIONS = [
    { id: "n1", title: "Build failed", timestamp: "2026-10-29T10:00:00.000Z", read: false },
    { id: "n2", title: "Review requested", timestamp: "2026-10-29T10:05:00.000Z", read: false },
    { id: "a1", title: "Disk full", timestamp: "2026-10-29T10:10:00.000Z", kind: "alert", severity: "alarm" },
    { id: "v1", title: "Add a node", timestamp: "2026-10-29T10:15:00.000Z", kind: "advice" },
];

/** The elements each channel's clicks come from, in order. */
const TARGETS: Record<string, string[]> = {
    notificationClick: [".notificationcenter-item-content"],
    dismiss: [".notificationcenter-item-dismiss"],
    markAllRead: [".notificationcenter-mark-all"],
    acknowledge: [".notificationcenter-ack"],
    shelve: [".notificationcenter-shelve", ".notificationcenter-shelve-choice"],
    accept: [".notificationcenter-accept"],
};

export const CONFORMANCE_GLUE =
{
    options: { notifications: NOTIFICATIONS },

    eventProps: { notifications: NOTIFICATIONS },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        const selectors = TARGETS[channel];
        const center = handle as unknown as NotificationCenterLike;

        if (!selectors) { return false; }

        // The panel lives on document.body, outside the bell the handle returns.
        center.open();

        // Each click renders the list again, so each target is looked up after the one before.
        for (const selector of selectors)
        {
            const el = center.getElement().ownerDocument
                .querySelector<HTMLElement>(`.notificationcenter-panel ${selector}`);

            if (el == null) { return false; }
            el.click();
        }

        return true;
    },
};
