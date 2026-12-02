# Contributing to Street Profiles

Thank you for wanting to help. This page is the short version of how the project works; the details are in
[docs/](docs/) (mostly in Czech; English is welcome in new documents).

## Getting started

```bash
node app/server.mjs        # the app on http://localhost:5173 (Node.js 22+)
npm install && npm test    # checks, lint and tests (no network, about a minute)
```

Nothing has to be built first: OSM comes from the packed tiles the website uses. See [README.md](README.md).

A good first look at the code:

- `app/public/app.js` – the entry point; the parts of the page are in `app/public/app/` (`cut.js`: from a click to a
  profile, `view.js`: drawing it, `editor.js`: the proposal editor).
- `app/public/derive/` – how the profile is put together from the data
  ([docs/profile-derivation.md](docs/profile-derivation.md)).
- `app/public/countries/<ISO>.js` – the rules of each state (norms, traffic law, signs, sources); `default.js` the
  shared defaults.
- `app/public/towns/` – the data sources of cities and regions (surface maps, parking, buildings).
- `app/public/flags.js` – every switch of the app (`?off=…`, data sources, trials); overview in
  [docs/switches.md](docs/switches.md).
- [docs/repo-structure.md](docs/repo-structure.md) – the whole repository.

## Rules every change follows

Most of them are checked by `npm test`; the rest by the reviewer.

**Code**

- Plain ES modules that run in the browser and in Node as they are: no bundler, no TypeScript, no runtime
  dependencies.
- Names, files and folders in English. Comments say *why*, not what the code does.
- A function does one thing: aim for under 50 lines, at most 100. A file at most 1,000 lines, one topic.
- No unused exports, no import cycles (`tests/architecture.test.js`, `tools/check_imports.mjs`). The list of
  today's exceptions in `tests/architecture-allowed.js` may only get shorter.
- Formatting by `.editorconfig` (UTF-8, LF, two spaces). Don't reformat code you don't change.

**Shared code, few exceptions**

- A fix is general: it applies in every state. A condition on a state goes only in `app/public/countries/<ISO>.js`,
  never elsewhere (checked by a test). An exception for one state needs a measurement showing that the general
  rule does harm there, or a real difference of law, norms or data.
- Language and country are different things: languages are lower-case ISO codes (`cs`, `sk`, `en`), states
  upper-case (`CZ`, `SK`, `AT`).

**Texts**

- Every text the user sees goes through `t("area.name")` and exists in all `app/public/locales/<lang>.json`. Add one with
  `node tools/i18n_add.mjs <key> "<Czech>" "<English>"`; the other languages get English for now and are listed in
  `locales/_todo.json`. `tests/i18n.test.js` checks it.

**Switches**

- A change of how profiles are derived goes behind a switch, so its effect can be measured and turned off:
  `fix(...)` in `app/public/flags.js` (on by default, `?off=<id>`) or a trial (off by default). Then regenerate the
  overview with `node tools/build_switches_doc.mjs`.

**Data sources**

- Ask public map services politely: download what can be downloaded once at deploy time, and at a click ask only
  what is needed. Tests and measurements use recorded answers, not live services.
- OSM comes only from the project's own tiles (`tools/`, [docs/osm.md](docs/osm.md)); don't add Overpass queries.
- Check a source's licence before using it and record it in [LICENSES-AND-SOURCES.md](LICENSES-AND-SOURCES.md).

**Secrets**

- API keys go only into the git-ignored `app/public/config.local.js` locally and into repository secrets for the
  website. Never put them in code, commits or logs.

## Measuring a change to the profile

A change that alters profiles is measured before it is merged:

1. Put it behind a switch (above).
2. Run `node tools/measure_change.mjs --old='off=<switch>'`. It replays recorded samples of cuts with the switch on
   and off, prints which cuts changed, and checks a control set that must not change.
3. Look at the changed cuts on the orthophoto (or street photos) and say in the pull request which version is
   right, and how often.
4. A change to the orthophoto estimate (`ortho-osm.js`) also runs the regression against measured streets of
   Prague and Brno: `node evaluation/ortho-osm/regression.mjs`.

The recordings are third-party data and are not in the repository. Record your own sample first with
`evaluation/replay/` ([its README](evaluation/replay/README.md); `REPLAY_DATA=<folder>` keeps it anywhere).
[docs/measuring.md](docs/measuring.md) has the details.

## Adding a state

The steps are in [.claude/skills/add-state/SKILL.md](.claude/skills/add-state/SKILL.md): borders and OSM packs,
orthophoto, surface maps and city sources (each with an A/B test), norms, traffic signs, illustrations, checks and
documentation. Each state has its page in [docs/countries/](docs/countries/README.md).

## Pull requests

- Work on a branch and open a pull request against `main`. A push to `main` deploys the website, so only the
  maintainer merges.
- One logical change per commit. Commit messages in English: what changed and why.
- Before you push: `npm test` passes. A change to the page: click it through in the browser too.
- A bug fix starts with a test that shows the bug.
- Found something you won't fix now? Open an issue, or add it to [docs/backlog.md](docs/backlog.md).

## Licence

Code you contribute is under the MIT licence of the project ([LICENSE](LICENSE)). Illustrations derived from
Streetmix stay CC BY-SA 4.0; your own illustrations are MIT like the code unless you say otherwise.
