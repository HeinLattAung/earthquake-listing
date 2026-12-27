// Shows the three new screens at http://localhost:5203. Run: node serve.mjs
// The browser uses the site's own code and data from /src. Node only removes the types.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { extname, join, normalize } from "node:path";

const root = join(import.meta.dirname, "../../..");
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript; charset=utf-8",
  ".ts": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".woff2": "font/woff2",
};
const open = ["/src/core/", "/src/words/", "/src/data/", "/public/fonts/", "/docs/design/"];

createServer(async (request, response) => {
  const { pathname } = new URL(request.url, "http://x");
  if (pathname === "/") return response.writeHead(302, { location: "/docs/design/features/index.html" }).end();
  const path = normalize(decodeURIComponent(pathname));
  const type = types[extname(path)];
  try {
    if (!type || !open.some((folder) => path.startsWith(folder))) throw new Error("not served");
    let body = await readFile(join(root, path));
    if (path.endsWith(".ts")) body = stripTypeScriptTypes(body.toString());
    response.writeHead(200, { "content-type": type, "cache-control": "no-store" }).end(body);
  } catch {
    response.writeHead(404).end("Not found");
  }
}).listen(5203, "127.0.0.1", () => console.log("http://localhost:5203"));
