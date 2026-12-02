# Coding guidelines

These apply to everyone who writes code for Street Profiles (agents included). The rules on length and naming concern
**new and moved code**; existing code is not rewritten because of them (cleanup plan: `docs/code-health-plan.md`). The
"Checked by" column says what enforces a rule: **ESLint** (`npm run lint`, errors only), **test**
(`tests/architecture.test.js`), **reviewer** (judgement when reading the change).

## How to write

| Rule | Checked by |
|---|---|
| Names describe meaning, not type or abbreviation: `camelCase` functions and variables, `PascalCase` classes, `UPPER_SNAKE` module constants (Google/Airbnb). A function is a verb (`deriveProfile`), a boolean is a question (`isHole`). | reviewer |
| A function does one thing and fits on a screen: 50 lines recommended, hard limit 100 (a new longer one is split). More than 4 arguments = an object with named fields. | test (limit 100; today's longer ones may only get shorter) |
| A file has at most 1 000 lines; one file = one topic that can be said in one sentence. | test (limit 1 000; today's longer ones may only get shorter) |
| Small modules with a clear interface (Ousterhout): a module exposes little, useful things and hides the complexity inside; an export nobody uses is not written. | test (no unused export), reviewer |
| One thing in one place: before writing a helper, check whether one exists (`towns/`, `countries/`, `evaluation/lib/`); copies are merged, not multiplied. | reviewer |
| Measurements (`evaluation/`) build on `evaluation/lib/` (sample, collection in Node, A/B, score, report), and every fix passes `node evaluation/lib/control.mjs` with 0 changes before measuring further (`docs/measuring.md`). | reviewer |
| No circular imports, no import of a missing file. | `tools/check_imports.mjs` (part of `npm run check`) |
| No undefined or unused variable, no unreachable code, no duplicate key. Mark an unused argument or destructured value with `_`. | ESLint |
| A comment says **why** (and who decided it, e.g. "decided 27. 11. 2026"), not what the code does. | reviewer |
| No bundler and no TypeScript: ES modules that run in the browser and in Node as they are. A new dependency is development-only and needs a reason. | reviewer |
| Format: `.editorconfig` (UTF-8, LF, 2 spaces). Nothing is reformatted in bulk. | `.editorconfig` |

## Tests

Following the Test Desiderata (Kent Beck) and the Testing Library principles: test **behaviour**, what a user or caller
sees, not the internal shape of the code.

- Fast (the whole suite under 10 s) and independent (no test relies on order or on the network; data from `tests/fixtures`).
- Fails only on a real defect: renaming or moving something inside a module breaks no test. A test that guards only the
  internal shape (source text, function names) is debt; the guard tests in `architecture.test.js` are an exception, guarding
  the shape of the code is their purpose.
- Readable as a description of behaviour: the name says what happens under which conditions; one thing per test.
- A bug fix starts with a test that shows the bug. New user-facing text is guarded by `i18n.test.js`.

## Project rules

| Rule | Checked by |
|---|---|
| Names in code and files are English (new identifiers, ids, files, folders: `austria`, `signs-AT`). Ids in cut data, links, the address, storage and the log are English since 29. 11. 2026; the old Czech ones are only read by the conversion table `app/public/legacy-ids.js` (`docs/english-ids.md`). | test (`tests/legacy-ids.test.js`) |
| User-facing text always goes through `t("area.name")` with an English key and the text in all 24 `app/public/locales/<language>.json` (Czech in `cs.json`); new text with `node tools/i18n_add.mjs <key> "<cs>" "<en>"`. | `tests/i18n.test.js` |
| Language ≠ state: languages in lower case (cs, sk, en), states in upper-case ISO (CZ, SK, AT). A condition on a state only in `app/public/countries/<ISO>.js`, nowhere else. | test (conditions on a state; today's exceptions may only get fewer) |
| Shared code without exceptions for one town or state: a fix is general. An exception only with a measurement showing that the general fix does harm; otherwise the exception is removed. | reviewer |
| Every change to an estimate (orthophoto, OSM, profile derivation) has a `?off=…` switch and a blind A/B on a small sample of affected cuts (found without a browser, about 20–40) plus a control set (30–50) that must not change. | reviewer |
| A change to `ortho-osm.js` passes the Prague/Brno regression: `node evaluation/ortho-osm/regression.mjs`. | reviewer |
| An intentional change of an orthophoto source (`ortho/sources/<state>.js`): `node tools/update_ortho_snapshot.mjs` lists the sources and map layers that now ask differently; if they are only the ones being changed, `--write` rewrites the snapshot `tests/fixtures/ortho-points.json.gz`. | test (`tests/ortho-registry.test.js`) |
| A new switch is added to the registry `app/public/flags.js` with an entry (kind, default value, description, date, measurement); the address is read only by `flags.js` (`flag("…")`, `flagsOf(scope)`, `offOf(scope)`), and the overview `docs/switches.md` is generated (`node tools/build_switches_doc.mjs`). | test (`tests/flags.test.js`) |
| Before a commit: `node tools/check_syntax.mjs && node tools/check_imports.mjs && node node_modules/eslint/bin/eslint.js && node --test tests/*.test.js` (`npm test` is the same; if `npm` or `npx` exits silently with code 194, run node directly). | CI (`pages.yml`, job test) |
| Commit messages in English, descriptive: what changed and why, with the date of the maintainer's decision. One commit per logical step. | reviewer |
| Never push without the maintainer's "deploy"; a push to `main` is a deployment. | reviewer |
| Secrets (keys, tokens) only in git-ignored files (`config.local.js`) or secret repository variables, never in code or in a commit. | reviewer |

## Guard lists

`tests/architecture-allowed.js` holds today's exceptions (conditions on a state, unused exports, long files and
functions). The list **may only get shorter**: when code fixes an exception, the test says "stale" and the line is deleted
or the number lowered. No new line is added; only the maintainer may add one.

- Measuring and A/B on small samples: `docs/measuring.md` (section Small samples).
- Verification levels and one comprehensive verification at the end of a series: `docs/measuring.md` (section Verification levels).
