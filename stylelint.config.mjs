// AGENT: Stylelint runs one rule here, the browser floor check for the theme and component styles (#347).
// @config: postcss-scss, stylelint-plugin-use-baseline
//
// The floor is Baseline Widely available: a CSS feature may be used once it has been in
// Chrome, Edge, Firefox and Safari for 30 months. The plugin carries its own copy of the
// Baseline data, so the floor moves when the plugin is updated.
//
// A feature outside the floor stays in one of two ways:
//   - Allowed everywhere, below, when a browser without it shows its own default and
//     nothing breaks.
//   - Allowed at one line, with a stylelint-disable-next-line comment that says why,
//     when every browser in scope supports it but Baseline does not list it, such as a
//     deprecated feature. A new use is then still reported.

// Every value of the property, as well as its name.
const ANY = ["/^.+$/"];

/** @type {import("stylelint").Config} */
export default {
    customSyntax: "postcss-scss",
    plugins: ["stylelint-plugin-use-baseline"],
    rules: {
        "plugin/use-baseline": [true, {
            available: "widely",
            // A Sass rule, which the build compiles away. It is not the CSS @mixin.
            ignoreAtRules: ["mixin"],
            ignoreProperties: {
                // Safari needs -webkit-user-select, and autoprefixer adds it.
                "user-select": ANY,
                // Without it, a scroll at the end of a list scrolls the page.
                "overscroll-behavior": ANY,
                "overscroll-behavior-x": ANY,
                // Without it, the box keeps its size. Safari on iOS has no resize handle.
                "resize": ANY,
                // Without it, a check box or radio button keeps the browser's color.
                "accent-color": ANY,
                // Without it, the scroll bar keeps the browser's width.
                "scrollbar-width": ANY,
                // No browser supports the plain name yet. Put it beside -webkit-line-clamp,
                // which every browser supports.
                "line-clamp": ANY
            },
            ignoreSelectors: [
                // Without it, the list item or summary keeps the browser's marker.
                "marker"
            ]
        }]
    }
};
