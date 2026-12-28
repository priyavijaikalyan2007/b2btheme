// AGENT: ESLint runs one rule here, the browser floor check for component scripts (#347).
// @config: typescript-eslint parser with types, eslint-plugin-baseline-js
//
// The floor is Baseline Widely available: a JavaScript feature may be used once it has
// been in Chrome, Edge, Firefox and Safari for 30 months. The plugin carries its own
// copy of the Baseline data, so the floor moves when the plugin is updated.
//
// A use outside the floor stays only when every browser in scope supports it. Each such
// use carries an eslint-disable-next-line comment that says why. There is no ignore list
// here, so a new use is always reported.
import tseslint from "typescript-eslint";
import baselineJs from "eslint-plugin-baseline-js";

const floor = ["error", {
    available: "widely",
    includeWebApis: { preset: "type-aware" },
    includeJsBuiltins: { preset: "type-aware" }
}];

export default [
    {
        // Old comments name typescript-eslint rules. The plugin is registered so that
        // those names resolve. None of its rules is turned on.
        linterOptions: { reportUnusedDisableDirectives: "off" },
        plugins: { "baseline-js": baselineJs, "@typescript-eslint": tseslint.plugin }
    },
    {
        // The shipped component scripts, with the types from the configs that build them.
        files: ["components/**/*.ts", "runtime/src/**/*.ts"],
        ignores: [
            "**/*.test.ts",
            "components/**/*.manifest.ts",
            "components/**/*.conformance.ts",
            "components/diagramengine/src/**"
        ],
        languageOptions: {
            parser: tseslint.parser,
            parserOptions: {
                project: ["./tsconfig.json", "./tsconfig.querylanguage.json", "./tsconfig.runtime.json"]
            }
        },
        rules: { "baseline-js/use-baseline": floor }
    },
    {
        // A use above the floor, which the structure check expects this rule to report.
        files: ["tests/fixtures/baseline/**/*.ts"],
        languageOptions: {
            parser: tseslint.parser,
            parserOptions: { projectService: { allowDefaultProject: ["tests/fixtures/baseline/*.ts"] } }
        },
        rules: { "baseline-js/use-baseline": floor }
    }
];
