import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const port = Number(process.env.PORT ?? 3000);
const root = path.resolve("dist");

const contentTypes: Record<string, string> = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
};

async function findFile(urlPath: string): Promise<string | undefined> {
  const cleanPath = decodeURIComponent(urlPath.split("?")[0]).replace(/^\/+/, "");
  const candidates = [
    path.resolve(root, cleanPath),
    path.resolve(root, cleanPath, "index.html"),
  ];

  for (const candidate of candidates) {
    if (!candidate.startsWith(root)) continue;
    try {
      if ((await stat(candidate)).isFile()) return candidate;
    } catch {}
  }
  return undefined;
}

async function handle(request: IncomingMessage, response: ServerResponse) {
  const urlPath = request.url ?? "/";
  const file = await findFile(urlPath);

  if (!file) {
    response.writeHead(404, { "Content-Type": "text/plain" });
    response.end("Not found");
    return;
  }

  const body = await readFile(file);
  response.writeHead(200, {
    "Content-Type": contentTypes[path.extname(file)] ?? "application/octet-stream",
  });
  response.end(body);
}

createServer(handle).listen(port, () => {
  console.log(`Muninn is running at http://localhost:${port}`);
});
