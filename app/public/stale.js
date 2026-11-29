// A module asked for with import() that did not load: after a deploy an old page open in the browser gets a 404 for the
// new files (tools/version_modules.mjs), or the network failed. errors.js (a plain script, before the modules) tells which
// and says it on the page ("the app was updated, reload" or "could not load"); in Node there is no page and nothing is said.
// Review 29. 11. 2026: the catches of the app swallowed it ("Data could not be loaded", a warning in the console).

// Is it a failed import() (the messages of Chrome, Firefox, Safari)? Then the page says so and the caller says nothing more.
export const reportStale = (err) => !!globalThis.profilyModuleFailed?.(err);

// For import(...).catch(staleImport): says it and passes the error on, the caller handles it as before.
export function staleImport(err) {
  reportStale(err);
  throw err;
}
