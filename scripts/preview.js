import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";

const root = resolve("out");
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".woff2": "font/woff2",
};
const prefix = "/mandi-bhav-india/";
createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    );
    if (path === "/") {
      res.writeHead(302, { location: prefix });
      res.end();
      return;
    }
    if (!path.startsWith(prefix)) throw Error();
    const file = resolve(root, path.slice(prefix.length) || "index.html");
    if (!file.startsWith(root + sep)) throw Error();
    const contents = await readFile(file);
    res.writeHead(200, {
      "Content-Type": types[extname(file)] || "application/octet-stream",
    });
    res.end(contents);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(8787, "127.0.0.1", () =>
  console.log("http://127.0.0.1:8787" + prefix),
);
