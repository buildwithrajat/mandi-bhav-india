import next from "next";
import { createServer } from "node:http";
import { handle } from "../src/worker.mjs";

const port = Number(process.env.PORT || 3000);
const app = next({ dev: true, hostname: "localhost", port });
const serve = app.getRequestHandler();
await app.prepare();
createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname !== "/api/prices") return serve(req, res);
  const response = await handle(
    new Request(url, { method: req.method }),
    process.env,
  );
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(await response.text());
}).listen(port, "localhost", () =>
  console.log("Ready on http://localhost:" + port),
);
