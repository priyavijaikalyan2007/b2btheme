/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: PricingTable
 * 📜 PURPOSE: Two to four plan cards on a public page, each with a name, a
 *             description, a price, one action and what it includes, with an
 *             optional monthly and yearly switch made of native radio
 *             buttons. The switch works with no script; this script adds a
 *             polite announcement of the change.
 * 🔗 RELATES: [[ComparisonTable]], [[SiteSection]], [[PageLayout]]
 * ⚡ FLOW: [Static page] -> [pricingtable.css] -> [Plans, no script]
 *         [Static page] -> [createPricingTable(c, { adopt: true })] -> [Announced switch]
 *         [Consumer App] -> [createPricingTable(c, options)] -> [Plans]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[PricingTable]";

const _lu = (typeof window.createLogUtility === "function")
    ? window.createLogUtility().getLogger(LOG_PREFIX.slice(1, -1))
    : null;
const LOCAL_HOSTS = /^(localhost|127\.0\.0\.1|\[::1\]|.+\.localhost)$/;
// LOG-6. Read per call, never captured. A const freezes the flag at script
// evaluation, so a console toggle on a live page did nothing. The semantics
// match isGlobalFlagSet in logutility.ts: unset means "decide from the host"
// for debug and "off" for trace. See FRONTEND_LOGGING.md section 1.3.
function _dbg(): boolean
{
    const f = window.__ebt_debug_logging;
    return f === undefined ? LOCAL_HOSTS.test(location.hostname) : !!f;
}
function logInfo(...a: unknown[]): void
{
    _lu ? _lu.info(...a) : console.log(new Date().toISOString(), "[INFO]", LOG_PREFIX, ...a);
}
function logWarn(...a: unknown[]): void
{
    _lu ? _lu.warn(...a) : console.warn(new Date().toISOString(), "[WARN]", LOG_PREFIX, ...a);
}
function logError(...a: unknown[]): void
{
    _lu ? _lu.error(...a) : console.error(new Date().toISOString(), "[ERROR]", LOG_PREFIX, ...a);
}
function logDebug(...a: unknown[]): void
{
    _lu ? _lu.debug(...a) : _dbg() && console.debug(new Date().toISOString(), "[DEBUG]", LOG_PREFIX, ...a);
}

// LOG-4a DECLARES THE SHIM PREAMBLE IN EVERY COMPONENT, whether it calls
// every level or not, so a developer adding a log line never has to wire
// one up. `noUnusedLocals` is on (UNUSED-1), and this reference is what
// says that uniformity is deliberate rather than an oversight. Deleting a
// shim to silence the compiler is the wrong repair: `dynamicVerboseShims`
// holds the logDebug and logTrace population as a floor, and the preamble
// is the contract FRONTEND_LOGGING.md section 1.1 states.
void [logInfo, logWarn, logError, logDebug];

/** The most plans a table holds (P1). */
const MAX_PLANS = 4;

/** The heading levels a plan's name may take. The page chooses. */
const LEVELS = [2, 3, 4] as const;

/** The strings the table shows or speaks, in English. */
const DEFAULT_LABELS: Required<PricingTableLabels> =
{
    billing: "Billing period",
    monthly: "Monthly",
    yearly: "Yearly",
    nowMonthly: "Prices are now shown per month.",
    nowYearly: "Prices are now shown per year.",
};

/** Instance counter for unique ids. */
let instanceCounter = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** A price: a figure with its period, or text such as "Contact us". */
export interface PricingTablePrice
{
    /** The figure with its currency, such as "$12". Give an amount or text. */
    amount?: string;
    /** The period, in words, such as "per user per month". Needs an amount. */
    period?: string;
    /** Text in place of a figure, such as "Contact us". Give an amount or text. */
    text?: string;
}

/** A plan's one action. */
export interface PricingTableAction
{
    /** Visible label. Rendered as text. */
    text: string;
    /** Destination. Without it, the action is a button that sends "action". */
    href?: string;
    /** True for an action styled as the primary button. */
    primary?: boolean;
}

/** One plan. */
export interface PricingTablePlan
{
    /** The plan's name. */
    name: string;
    /** One line about the plan. */
    description?: string;
    /** The price, or the monthly price when the table has a billing switch. */
    price: PricingTablePrice;
    /** The yearly price, shown when the switch is on yearly. Without it, the one price shows for both. */
    yearly?: PricingTablePrice;
    /** A label such as "Most popular", which carries the highlight in text. */
    badge?: string;
    /** The plan a page points to. At most one. */
    highlight?: boolean;
    /** The plan's one action. */
    action: PricingTableAction;
    /** What the plan includes, each with a check mark. */
    includes?: string[];
}

/** The strings the table shows or speaks. */
export interface PricingTableLabels
{
    /** The switch's legend. Default: "Billing period". */
    billing?: string;
    /** Default: "Monthly". */
    monthly?: string;
    /** Default: "Yearly". */
    yearly?: string;
    /** Announced on a switch to monthly. Default: "Prices are now shown per month." */
    nowMonthly?: string;
    /** Announced on a switch to yearly. Default: "Prices are now shown per year." */
    nowYearly?: string;
}

/** Configuration options for the PricingTable component. */
export interface PricingTableOptions
{
    /** The region's name, such as "Plans". Required unless adopting. */
    label?: string;
    /** Up to four plans. Required unless adopting. */
    plans?: PricingTablePlan[];
    /** Shows a monthly and yearly switch. Default: false. */
    billing?: boolean;
    /** The heading level of each plan's name. Default: 3. */
    level?: 2 | 3 | 4;
    /** The start of the switch's ids and name. Default: a generated prefix. */
    idPrefix?: string;
    /** The strings the table shows or speaks. English by default. */
    labels?: PricingTableLabels;
    /**
     * Adopts the pricing table markup already in the container, as a static
     * page writes it, in place of rendering it, and announces each switch of
     * the billing period. The content options are then ignored. Default: false.
     */
    adopt?: boolean;
    /** Additional CSS class(es) on the root. */
    cssClass?: string;
}

/**
 * The PricingTable surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here.
 */
export interface PricingTableHandle
{
    /** Removes the table, or for adopted markup removes only the listeners. Idempotent. */
    destroy(): void;
    getElement(): HTMLElement | null;

    /** The surface contract: PricingTable has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "action": { plan, text } for a click on a plan's action. Returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** Nothing to report: the billing period is passing view state. Always {}. */
    getState(): Record<string, unknown>;
    /** Nothing to restore. */
    setState(state: Record<string, unknown>): void;
}

// ============================================================================
// DOM HELPERS
// ============================================================================

/** Create an element with an optional class name. */
function createElement(tag: string, className?: string): HTMLElement
{
    const el = document.createElement(tag);
    if (className)
    {
        el.className = className;
    }
    return el;
}

/** An anchor, or a button for a link with no address, as an agent writes it. */
function createLink(href: string | undefined, text: string, className?: string): HTMLElement
{
    const el = createElement(href === undefined ? "button" : "a", className);
    if (href === undefined)
    {
        el.setAttribute("type", "button");
    }
    else
    {
        el.setAttribute("href", href);
    }
    el.textContent = text;
    return el;
}

/** Find the container from its id, or take the element given. */
function resolveContainer(container: string | HTMLElement): HTMLElement
{
    if (typeof container !== "string")
    {
        return container;
    }
    const found = document.getElementById(container);
    if (!found)
    {
        throw new Error(`${LOG_PREFIX} Container "${container}" was not found. `
            + "Insert the element before creating the pricing table.");
    }
    return found;
}

/** An element with its text set safely. */
function textElement(tag: string, text: string, className?: string): HTMLElement
{
    const el = createElement(tag, className);
    el.textContent = text;
    return el;
}

// ============================================================================
// CHECKS
// ============================================================================

function checkOptions(options: PricingTableOptions): void
{
    if (options.adopt) { return; }
    if (typeof options.label !== "string" || options.label.length === 0)
    {
        throw new Error(`${LOG_PREFIX} label is required: it names the region, such as "Plans".`);
    }
    if (!Array.isArray(options.plans))
    {
        throw new Error(`${LOG_PREFIX} plans is required: give the plans as a list.`);
    }
    if (options.plans.length > MAX_PLANS)
    {
        throw new Error(`${LOG_PREFIX} A table holds at most ${MAX_PLANS} plans.`);
    }
    if (options.plans.filter(p => p.highlight).length > 1)
    {
        throw new Error(`${LOG_PREFIX} At most one plan may be highlighted.`);
    }
    if (options.level !== undefined && !(LEVELS as readonly number[]).includes(options.level))
    {
        throw new Error(`${LOG_PREFIX} level ${options.level}: the levels are ${LEVELS.join(", ")}.`);
    }
    for (const plan of options.plans) { checkPlan(plan); }
}

function checkPlan(plan: PricingTablePlan): void
{
    if (typeof plan.name !== "string" || plan.name.length === 0)
    {
        throw new Error(`${LOG_PREFIX} Each plan needs a name.`);
    }
    if (plan.action === undefined || typeof plan.action.text !== "string" || plan.action.text.length === 0)
    {
        throw new Error(`${LOG_PREFIX} "${plan.name}" needs an action with its text.`);
    }
    for (const price of plan.yearly ? [plan.price, plan.yearly] : [plan.price])
    {
        if (price === undefined || (price.amount === undefined) === (price.text === undefined))
        {
            throw new Error(`${LOG_PREFIX} "${plan.name}": a price needs an amount or text, and not both.`);
        }
        if (price.amount !== undefined && price.period === undefined)
        {
            throw new Error(`${LOG_PREFIX} "${plan.name}": an amount needs its period in words, such as `
                + "\"per user per month\".");
        }
    }
}

// ============================================================================
// COMPONENT CLASS
// ============================================================================

/**
 * ⚓ COMPONENT: PricingTable
 *
 * The stylesheet is the contract: a static page that writes the README's
 * markup gets the same plans, and a working switch, with no script.
 * `pricingtable.test.ts` compares each README block with this factory's
 * markup.
 *
 * @example
 * createPricingTable("plans-host", {
 *     label: "Plans", billing: true,
 *     plans: [{ name: "Team", price: { amount: "$12", period: "per user per month" },
 *               yearly: { amount: "$120", period: "per user per year" },
 *               action: { text: "Start", href: "/signup/", primary: true } }],
 * });
 */
export class PricingTable implements PricingTableHandle
{
    private readonly options: PricingTableOptions;
    private readonly labels: Required<PricingTableLabels>;
    private readonly prefix: string;
    private rootEl: HTMLElement | null = null;
    private adopted = false;
    private readonly actionHandlers = new Set<(payload: unknown) => void>();
    private readonly onClick = (e: MouseEvent): void => { this.handleClick(e); };
    private readonly onChange = (e: Event): void => { this.handleChange(e); };

    constructor(container: HTMLElement, options: PricingTableOptions)
    {
        checkOptions(options);
        this.options = options;
        this.labels = { ...DEFAULT_LABELS, ...options.labels };
        this.prefix = options.idPrefix ?? `pricingtable-${++instanceCounter}`;
        if (options.adopt)
        {
            this.adoptMarkup(container);
        }
        else
        {
            this.rootEl = this.buildRoot();
            container.appendChild(this.rootEl);
        }
        const root = this.rootEl as HTMLElement;
        root.addEventListener("click", this.onClick);
        root.addEventListener("change", this.onChange);
        logInfo(options.adopt ? "Adopted" : "Created", root.querySelectorAll(".pricingtable-plan").length, "plans");
    }

    /** Removes the table, or for adopted markup removes only the listeners. Idempotent. */
    destroy(): void
    {
        if (!this.rootEl) { return; }
        this.rootEl.removeEventListener("click", this.onClick);
        this.rootEl.removeEventListener("change", this.onChange);
        this.actionHandlers.clear();
        if (!this.adopted) { this.rootEl.remove(); }
        this.rootEl = null;
        logDebug("Destroyed");
    }

    getElement(): HTMLElement | null
    {
        return this.rootEl;
    }

    // ========================================================================
    // SURFACE CONTRACT
    // ========================================================================

    /** PricingTable has no data slots: its plans are options. */
    setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): PricingTable has no data slots. Its plans are options.`);
    }

    /** Subscribes to "action"; returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "action")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the only channel is "action".`);
        }
        this.actionHandlers.add(handler);
        return () => { this.actionHandlers.delete(handler); };
    }

    /** Nothing to report. */
    getState(): Record<string, unknown>
    {
        return {};
    }

    /** Nothing to restore. */
    setState(_state: Record<string, unknown>): void
    {
    }

    // ========================================================================
    // BEHAVIOR
    // ========================================================================

    /** A click on a plan's action reports the plan's name and the action's text. */
    private handleClick(e: MouseEvent): void
    {
        const action = (e.target as Element | null)?.closest(".pricingtable-action > .btn");
        const plan = action?.closest(".pricingtable-plan")?.querySelector(".pricingtable-name")?.textContent;
        if (!action || !plan) { return; }
        for (const handler of this.actionHandlers)
        {
            try
            {
                handler({ plan, text: action.textContent ?? "" });
            }
            catch (err)
            {
                logError("Channel \"action\" handler threw:", err);
            }
        }
    }

    /** A switch of the billing period is announced politely. The stylesheet has already swapped the prices. */
    private handleChange(e: Event): void
    {
        const input = e.target as HTMLInputElement | null;
        if (!input?.matches(".pricingtable-billing > input[type=radio]") || !input.checked) { return; }
        const status = this.rootEl?.querySelector(".pricingtable-status");
        if (!status) { return; }
        status.textContent = input.value === "yearly" ? this.labels.nowYearly : this.labels.nowMonthly;
        logDebug("Billing period", input.value);
    }

    // ========================================================================
    // ADOPTION
    // ========================================================================

    /** Takes the markup a static page wrote, and refuses markup the announcement cannot work with. */
    private adoptMarkup(container: HTMLElement): void
    {
        const root = container.querySelector<HTMLElement>(".pricingtable");
        if (!root || !root.querySelector(".pricingtable-billing") || !root.querySelector(".pricingtable-status"))
        {
            throw new Error(`${LOG_PREFIX} adopt: the container holds no pricing table with a switch to adopt. It `
                + "needs a .pricingtable with a .pricingtable-billing switch and a .pricingtable-status, as the "
                + "README's markup does.");
        }
        this.rootEl = root;
        this.adopted = true;
        if (this.options.cssClass) { root.classList.add(...this.options.cssClass.split(" ").filter(Boolean)); }
    }

    // ========================================================================
    // DOM CONSTRUCTION
    // ========================================================================

    private buildRoot(): HTMLElement
    {
        const o = this.options;
        const root = createElement("section", o.cssClass ? `pricingtable ${o.cssClass}` : "pricingtable");
        root.setAttribute("aria-label", o.label as string);
        if (o.billing) { root.appendChild(this.buildSwitch()); }
        const plans = createElement("ul", "pricingtable-plans");
        for (const plan of o.plans as PricingTablePlan[]) { plans.appendChild(this.buildPlan(plan)); }
        root.appendChild(plans);
        if (o.billing)
        {
            const status = createElement("p", "pricingtable-status");
            status.setAttribute("aria-live", "polite");
            root.appendChild(status);
        }
        return root;
    }

    /** The switch: a fieldset of two native radio buttons, monthly first and checked. */
    private buildSwitch(): HTMLElement
    {
        const fieldset = createElement("fieldset", "pricingtable-billing");
        fieldset.appendChild(textElement("legend", this.labels.billing));
        for (const period of ["monthly", "yearly"] as const)
        {
            const id = `${this.prefix}-${period}`;
            const input = createElement("input");
            input.setAttribute("type", "radio");
            input.setAttribute("name", `${this.prefix}-billing`);
            input.setAttribute("id", id);
            input.setAttribute("value", period);
            if (period === "monthly") { input.setAttribute("checked", ""); }
            fieldset.appendChild(input);
            const label = textElement("label", this.labels[period]);
            label.setAttribute("for", id);
            fieldset.appendChild(label);
        }
        return fieldset;
    }

    /** One plan: the name, the badge, the description, the price, the action and the inclusions. */
    private buildPlan(plan: PricingTablePlan): HTMLElement
    {
        const li = createElement("li",
            plan.highlight ? "pricingtable-plan pricingtable-highlight" : "pricingtable-plan");
        li.appendChild(textElement(`h${this.options.level ?? 3}`, plan.name, "pricingtable-name"));
        if (plan.badge !== undefined) { li.appendChild(textElement("p", plan.badge, "pricingtable-badge")); }
        if (plan.description !== undefined)
        {
            li.appendChild(textElement("p", plan.description, "pricingtable-description"));
        }
        if (this.options.billing && plan.yearly !== undefined)
        {
            li.appendChild(this.buildPrice(plan.price, "pricingtable-monthly"));
            li.appendChild(this.buildPrice(plan.yearly, "pricingtable-yearly"));
        }
        else
        {
            li.appendChild(this.buildPrice(plan.price));
        }
        const action = createElement("p", "pricingtable-action");
        action.appendChild(createLink(plan.action.href, plan.action.text,
            plan.action.primary ? "btn btn-primary" : "btn btn-outline-secondary"));
        li.appendChild(action);
        if (plan.includes !== undefined && plan.includes.length > 0)
        {
            const list = createElement("ul", "pricingtable-includes");
            for (const item of plan.includes) { list.appendChild(textElement("li", item)); }
            li.appendChild(list);
        }
        return li;
    }

    /** A price: the amount and its period in words, or text such as "Contact us". */
    private buildPrice(price: PricingTablePrice, period?: string): HTMLElement
    {
        const p = createElement("p", period ? `pricingtable-price ${period}` : "pricingtable-price");
        if (price.amount === undefined)
        {
            p.textContent = price.text as string;
            return p;
        }
        p.appendChild(textElement("span", price.amount, "pricingtable-amount"));
        p.appendChild(document.createTextNode(" "));
        p.appendChild(textElement("span", price.period as string, "pricingtable-period"));
        return p;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * ⚓ FUNCTION: createPricingTable
 * Renders a PricingTable into the container, or adopts the pricing table
 * markup already in it with `adopt: true`, and returns its handle.
 */
export function createPricingTable(container: string | HTMLElement, options: PricingTableOptions): PricingTableHandle
{
    return new PricingTable(resolveContainer(container), options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createPricingTable = createPricingTable;
