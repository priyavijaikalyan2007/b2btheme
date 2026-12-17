<!-- AGENT: Documentation for the Readout component: usage, API, data quality and accessibility. Spec: specs/readout.prd.md. -->

# Readout

A compact display of one live value: its label, its unit, its source, and optionally a target and a suggested value. A value can be marked **stale**, **estimated** or **invalid**. It then looks different and says so in words, on screen and to a screen reader. A value can also be in an alert, which the host decides from its own thresholds.

For many values, use ReadoutList, which lines up their columns. For a headline number with a trend, use MetricCard. For a value on a scale, use Gauge.

## Quick Start

```html
<link rel="stylesheet" href="css/custom.css">
<link rel="stylesheet" href="components/readout/readout.css">

<div id="cpu"></div>
<script src="components/readout/readout.js"></script>
<script>
    const cpu = createReadout("cpu", { label: "CPU", value: 72.4, unit: "%", target: 80, source: "node-4" });

    // Later, as readings arrive:
    cpu.update({ value: 91.2, alert: "warning" });
    cpu.update({ quality: "stale" });
</script>
```

## Quality and alert

| `quality` | Looks like | Word |
|-----------|------------|------|
| `"good"` | Normal | none |
| `"stale"` | Dimmed, with a clock | Stale |
| `"estimated"` | Italic, with a tilde before the value | Estimated |
| `"invalid"` | Struck through | Invalid |

| `alert` | Looks like | Word |
|---------|------------|------|
| `"none"` | Normal | none |
| `"warning"` | An amber edge and a warning icon | Warning |
| `"critical"` | A red edge and a stop icon | Critical |

The host decides the alert. Readout holds no thresholds.

A change into `warning` or `critical` is announced through a polite live region. A change of value is not, because a live value can change every second.

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `label` | `string` | required | What the value is, such as "CPU". |
| `value` | `number \| string \| null` | `null` | A number, formatted for the locale, a string shown as given, or `null`, shown as a dash and read as "No value". |
| `unit` | `string` | none | The unit, such as `"%"` or `"ms"`. |
| `source` | `string` | none | Where the value comes from, such as "Sensor 4". |
| `target` | `number \| string` | none | The value the host aims for. |
| `suggested` | `number \| string` | none | A value the system suggests. |
| `quality` | `string` | `"good"` | `"good"`, `"stale"`, `"estimated"` or `"invalid"`. |
| `alert` | `string` | `"none"` | `"none"`, `"warning"` or `"critical"`. |
| `layout` | `"vertical" \| "horizontal"` | `"vertical"` | The label above a large value, or everything in one row. |
| `decimals` | `number` | up to 2 | Decimals for a number, from 0 to 20. |
| `locale` | `string` | the browser's | The locale for numbers, such as `"de-DE"`. |
| `labels` | `object` | English | The words: `target`, `suggested`, `stale`, `estimated`, `invalid`, `warning`, `critical` and `noValue`. |
| `announceAlerts` | `boolean` | `true` | Announces a change into an alert. ReadoutList turns it off and announces for its rows. |
| `cssClass` | `string` | none | More classes for the root element. |

`createReadout` throws when the container is missing, when `label` is empty, or when `quality`, `alert`, `layout`, `decimals` or a number `value` is not valid.

## Handle

| Method | Returns | Description |
|--------|---------|-------------|
| `update(partial)` | `void` | Changes any part of the reading, without a rebuild. |
| `getReading()` | `ReadoutReading` | The whole reading, as last set. |
| `getElement()` | `HTMLElement` | The root element. |
| `destroy()` | `void` | Removes the readout. A second call does nothing. |

## Agent catalog

It is `Readout` in the A2UI and MCP Apps catalog, at `display` conformance. A changed prop builds it again, which is cheap. `cssClass` is host-only.

## Accessibility

- A Readout is a `role="group"` named by its label.
- The quality and the alert are words with an icon, never color alone.
- The tilde of an estimate and the dash of no value are hidden from a screen reader, which reads "Estimated" and "No value" instead.
- Nothing moves, so nothing changes under `prefers-reduced-motion`.

## Ribbon

No Ribbon version. A Ribbon holds commands and settings, not live values.
