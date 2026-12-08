import { createServer, type Server } from "node:http";
import {
  NoxtDevServer,
  type RouteHandlers,
  type ServerImplementation,
} from "noxt";

const port = Number(process.env.PORT ?? 3000);

async function createNodeServer({
  routes,
}: {
  routes: RouteHandlers<any>;
}): Promise<ServerImplementation> {
  let server: Server;

  async function start(nextRoutes: RouteHandlers<any>) {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }

    server = createServer(async (request, response) => {
      const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
      const handlers = nextRoutes[url.pathname];
      const handler = handlers?.[request.method ?? "GET"];

      if (!handler) {
        response.writeHead(404, { "Content-Type": "text/plain" });
        response.end("Not found");
        return;
      }

      const webRequest = new Request(url, {
        method: request.method,
        headers: request.headers as HeadersInit,
      });
      const webResponse = await handler(webRequest);
      response.statusCode = webResponse.status;
      webResponse.headers.forEach((value, key) => response.setHeader(key, value));

      if (webResponse.body) {
        const reader = webResponse.body.getReader();
        while (true) {
          const chunk = await reader.read();
          if (chunk.done) break;
          response.write(chunk.value);
        }
      }
      response.end();
    });

    await new Promise<void>((resolve) => server.listen(port, resolve));
    console.log(`Muninn is running at http://localhost:${port}`);
  }

  await start(routes);

  return {
    async reload({ routes: nextRoutes }) {
      await start(nextRoutes);
      return this;
    },
  };
}

const server = new NoxtDevServer(
  ["node", "--import", "tsx", "build.ts"],
  createNodeServer,
);

await server.start();
