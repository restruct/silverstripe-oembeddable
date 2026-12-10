# Changelog

## 0.1.1 (2026-12-10)

### Changed

- **The field's CSS and JS are built with Vite 8 instead of laravel-mix 6** (`build-assets.mjs`,
  `yarn build`; see README "Building the front-end assets"). Build tooling only: the output keeps
  its names and paths (`client/dist/styles/oembeddable.css`, `client/dist/js/oembeddable.js`), and
  its rules and script logic are the same. The committed files were a mix development build; they
  are now minified, and `oembeddable.js` is a plain IIFE without the webpack runtime or the Babel
  ES5 transpilation (the admin's supported browsers run ES2020). Leaving mix clears the build-time
  advisories in `yarn.lock` (218 OSV advisories before, 0 after); none of those packages shipped.
- Removed with mix: `webpack.mix.js`, `.babelrc` and `client/dist/mix-manifest.json` (nothing reads
  it).

## 0.1 (2021-06-16)

First release.
