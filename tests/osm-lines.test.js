// The lines of an export of OSM (tools/lines.mjs): U+2028 in a value does not end one.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { linesOf } from "../tools/lines.mjs";

test("only a line feed ends a line, also when a chunk cuts a letter", async () => {
  const bytes = Buffer.from('{"name":"Mo\u2028Pn"}\n{"name":"Mielec\u2029ż"}\nlast');
  const out = [];
  for await (const line of linesOf(Readable.from([...bytes].map((b) => Buffer.from([b]))))) out.push(line);
  assert.deepEqual(out, ['{"name":"Mo\u2028Pn"}', '{"name":"Mielec\u2029ż"}', "last"]);
});
