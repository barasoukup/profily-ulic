// What the admin pages (worker.js) and the door of the sources' check (check.js) share: the headers of an answer and the table of results.
export const SAFE = {
  "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "Strict-Transport-Security": "max-age=31536000",
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src data:; connect-src 'self' https:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
};
export const answer = (body, status = 200, headers = {}) => new Response(body, { status, headers: { ...SAFE, ...headers } });
export const json = (body) => answer(body, 200, { "Content-Type": "application/json; charset=utf-8" });
export const stored = (env, k) => env.DB.prepare("SELECT v, ts FROM admin_store WHERE k = ?").bind(k).first();
export const store = (env, k, v, ts) => env.DB.prepare("INSERT INTO admin_store (k, v, ts) VALUES (?, ?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v, ts = excluded.ts").bind(k, v, ts).run();
