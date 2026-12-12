import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from "node:http";
import { Readable } from "node:stream";

import {
  NoxtDevServer,
  type RouteHandlers,
  type ServerImplementation,
} from "noxt";

const port = Number(process.env.PORT ?? 3000);

// Route handlers take and return fetch types, so Node's request and response
// are bridged at the edge of the server.
function toWebRequest(request: IncomingMessage, url: URL): Request {
  const method = request.method ?? "GET";
  const hasBody = method !== "GET" && method !== "HEAD";
  return new Request(url, {
    method,
    headers: request.headers as HeadersInit,
    ...(hasBody
      ? { body: Readable.toWeb(request) as unknown as BodyInit, duplex: "half" as const }
      : {}),
  });
}

async function writeWebResponse(response: ServerResponse, webResponse: Response): Promise<void> {
  response.statusCode = webResponse.status;
  webResponse.headers.forEach((value, key) => response.setHeader(key, value));

  if (webResponse.body) {
    const reader = webResponse.body.getReader();
    // If the client disconnects, the pending read would never resolve and
    // the reader would stay locked; cancel it when the response closes.
    const cancel = () => {
      reader.cancel().catch(() => undefined);
    };
    response.once("close", cancel);
    try {
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        response.write(chunk.value);
      }
    } finally {
      response.off("close", cancel);
      reader.releaseLock();
    }
  }
  response.end();
}

async function createNodeServer({
  routes,
}: {
  routes: RouteHandlers<any>;
}): Promise<ServerImplementation> {
  // The server keeps listening for its whole lifetime; reloads only swap the
  // route table. Closing the server on reload would hang, because the HMR
  // event-stream connections stay open.
  let currentRoutes = routes;

  const server: Server = createServer(async (request, response) => {
    const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
    const handlers = currentRoutes[url.pathname];
    const handler = handlers?.[request.method ?? "GET"];

    if (!handler) {
      response.writeHead(404, { "Content-Type": "text/plain" });
      response.end("Not found");
      return;
    }

    const webResponse = await handler(toWebRequest(request, url));
    await writeWebResponse(response, webResponse);
  });

  await new Promise<void>((resolve) => server.listen(port, resolve));
  console.log(`Muninn is running at http://localhost:${port}`);

  return {
    async reload({ routes: nextRoutes }) {
      currentRoutes = nextRoutes;
      return this;
    },
  };
}

// Run the "build" script's command directly instead of `npm run build`:
// NoxtDevServer spawns the build command without a shell, and `npm` cannot be
// spawned that way on Windows (npm.cmd is rejected without shell: true).
const server = new NoxtDevServer(
  ["node", "--import", "tsx", "build.ts"],
  createNodeServer,
);

await server.start();
