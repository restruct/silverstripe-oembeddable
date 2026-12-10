// Builds client/dist with Vite (replaces laravel-mix, 2026-12). Run it through package.json:
//   yarn build   minified, no source maps (what gets committed)
//   yarn dev     unminified, with inline source maps
//   yarn watch   as dev, rebuilding on change
//
// Why a script and not a vite.config file: a classic (non-module) script must be built as an IIFE,
// and Rolldown builds an IIFE from ONE entry only ("multiple inputs are not supported when
// output.codeSplitting is false"). So every classic script is its own build, and the styles are
// another. Vite's JS API runs them one after another from one shared config; `vite build` on the
// command line can only run one. Same shape as restruct/silverstripe-admintweaks' build-assets.mjs.
//
// Output names and paths are the ones laravel-mix produced, because OEmbeddableField loads them by
// plain path (Requirements::css/javascript on client/dist/styles/oembeddable.css and
// client/dist/js/oembeddable.js). So: no hashes, explicit file names, no manifest, and client/dist
// is never emptied.
import { build } from 'vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const args = process.argv.slice(2);
const watch = args.includes('--watch');
const dev = watch || args.includes('--dev');

// Admin globals an import resolves to, instead of being bundled. Same list as the webpack externals
// in the old webpack.mix.js (names as in @silverstripe/webpack-config js/externals.js).
// oembeddable.js imports only 'jquery', which becomes the admin's global jQuery.
const globals = {
    'i18n': 'i18n',
    'jquery': 'jQuery',
    'lib/TinyMCEActionRegistrar': 'TinyMCEActionRegistrar',
    'react': 'React',
    'react-dom': 'ReactDom',
    'lib/Injector': 'Injector',
};

// One entry per output file; the key is the output file name (without extension)
const parts = [
    {
        // Styles (Vite drops the empty JS chunk of a CSS-only entry)
        input: { 'oembeddable': 'client/src/styles/oembeddable.scss' },
    },
    {
        // oembeddable.js is loaded with Requirements::javascript(), a classic <script>: an IIFE
        // keeps its top-level code out of the global scope, as the webpack bundle did
        input: { 'oembeddable': 'client/src/js/oembeddable.js' },
        format: 'iife',
    },
];

const config = (part) => ({
    // Everything is configured here; do not pick up a vite.config file
    configFile: false,
    root,
    mode: dev ? 'development' : 'production',
    // Relative URLs in the CSS, as mix's setResourceRoot('../') gave (the CSS has none today)
    base: './',
    // No public/ dir: nothing besides the build output is copied into client/dist
    publicDir: false,
    css: {
        preprocessorOptions: {
            scss: {
                // Nothing fires today; list a deprecation here only once a build prints it
                silenceDeprecations: [],
                quietDeps: true,
            },
        },
    },
    build: {
        outDir: 'client/dist',
        // client/dist holds every part's output; a part must never wipe another's files
        emptyOutDir: false,
        // `build` is minified without source maps; `dev` is not minified and inlines its source
        // maps, so no stray .map files land in client/dist
        minify: !dev,
        cssMinify: !dev,
        sourcemap: dev ? 'inline' : false,
        // Keep one CSS file per entry, never inlined into JS
        cssCodeSplit: true,
        // Browser floor for the JS and (through cssTarget, which follows target) the CSS minifier.
        // Vite 8's default (chrome111/safari16.4) would rewrite media queries to range syntax,
        // which Safari before 16.4 ignores. This list is Vite 6's default ("modules").
        target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
        watch: watch ? {} : null,
        rolldownOptions: {
            input: part.input,
            // Imports of admin globals stay external and are read from window (see globals above)
            external: Object.keys(globals),
            output: {
                format: part.format ?? 'es',
                globals,
                entryFileNames: 'js/[name].js',
                // mix wrote the stylesheet to styles/, not css/
                assetFileNames: 'styles/[name][extname]',
                // Vite drops licence comments when it minifies; keep them where a source has one
                comments: { legal: true },
            },
        },
    },
});

for (const part of parts) {
    await build(config(part));
}
