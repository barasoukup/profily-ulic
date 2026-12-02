## What and why

<!-- What changes for the user, and why. Link the issue if there is one. -->

## How it was checked

- [ ] `npm test` passes
- [ ] A change to the page: clicked through in the browser (which streets)
- [ ] A change to how profiles are derived: behind a switch in `app/public/flags.js`, measured with
      `node tools/measure_change.mjs --old='off=<switch>'` (changed cuts, which version is right, control set unchanged)
- [ ] New texts added with `tools/i18n_add.mjs`

See [CONTRIBUTING.md](../CONTRIBUTING.md).
