// One way to ask a service for JSON: a timeout, an error for a bad status or for an error the service puts in its body.
const TIMEOUT = 10000;
export const qs = (o) => new URLSearchParams({ ...o, f: "json" }).toString();
export async function getJSON(url, signal) {
  const timeout = AbortSignal.timeout(TIMEOUT);
  const r = await fetch(url, { signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { status: r.status });
  const json = await r.json();
  if (json?.error) throw Object.assign(new Error(`${json.error.code} ${json.error.message}`), { status: +json.error.code || 0 });
  return json;
}
// An error the query caused (400, 404, 422…: the service answered, it did not understand), not one of the service being down
// (5xx, no answer, timeout, 408, 429): the search then has nothing to show, not a failure to report (user testing 1. 12. 2026).
export const isQueryError = (err) => err?.status >= 400 && err.status < 500 && ![408, 429].includes(err.status);
