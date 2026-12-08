import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

// The same production entry can also travel as one file in the downloadable edition.
const dist = resolve("dist");
let page = await readFile(resolve(dist, "index.html"), "utf8");
const script = page.match(/<script\b[^>]*src="([^"]+)"[^>]*><\/script>/);
const sheet = page.match(
  /<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/,
);
if (!script || !sheet)
  throw new Error("The built reading must contain its script and stylesheet.");
const asset = (path) =>
  readFile(resolve(dist, path.replace(/^\.?\//, "")), "utf8");
const [js, css, license, notices] = await Promise.all([
  asset(script[1]),
  asset(sheet[1]),
  asset("COPYING.txt"),
  asset("THIRD-PARTY-NOTICES.txt"),
]);
page = page.replace(
  script[0],
  () =>
    '<script type="module">' +
    js.replace(/<\/script/gi, "<\\/script") +
    "</script>",
);
page = page.replace(sheet[0], () => "<style>" + css + "</style>");
page = page.replace(
  "</body>",
  () =>
    '<script type="text/plain" id="licenses">' +
    notices +
    "\n" +
    license +
    "</script></body>",
);
await writeFile(resolve(dist, "hexagram.html"), page);
