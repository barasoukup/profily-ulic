// The lines of a stream, told apart by "\n" only: node:readline also ends a line at U+2028 and U+2029, which some values in
// OSM hold (Lublin, Poznań, Mielec 26. 12. 2026: the build of the tiles fell on half a feature).
export async function* linesOf(stream) {
  let rest = "";
  for await (const chunk of stream.setEncoding("utf8")) {
    const lines = (rest + chunk).split("\n");
    rest = lines.pop();
    yield* lines;
  }
  if (rest) yield rest;
}
