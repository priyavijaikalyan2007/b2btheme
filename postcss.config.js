// AGENT: PostCSS configuration for autoprefixer and CSS minification in the enterprise theme build pipeline.
// @config: autoprefixer, cssnano
module.exports = {
    plugins: {
        autoprefixer: {},
        cssnano: {
            // The first "/*!" comment stays: custom.css's license banner, for the theme and the Bootstrap it
            // includes. Every other comment goes. Structure check [34] fails if a served file loses its banner.
            preset: ["default", { discardComments: { removeAllButFirst: true } }]
        }
    }
};
