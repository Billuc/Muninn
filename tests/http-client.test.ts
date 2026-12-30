import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import test from "node:test";

import { httpGet, httpPost, httpRequest } from "../src/services/platform/httpClient";
import { removeSecret, setSecret } from "../src/services/platform/secureStorage";

function listen(server: Server): Promise<void> {
  return new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
}

function close(server: Server): Promise<void> {
  return new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
}

function url(server: Server): string {
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
}

test("web httpRequest returns status, headers and body", async () => {
  const server = createServer((_req, res) => {
    res.writeHead(200, { "content-type": "text/plain", "x-test": "yes" });
    res.end("hello");
  });
  await listen(server);
  try {
    const response = await httpGet(url(server));
    assert.equal(response.status, 200);
    assert.equal(response.body, "hello");
    assert.equal(response.headers["x-test"], "yes");
  } finally {
    await close(server);
  }
});

test("web httpRequest sends method, headers and body", async () => {
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          method: req.method,
          body,
          header: req.headers["x-custom"],
        }),
      );
    });
  });
  await listen(server);
  try {
    const response = await httpPost(url(server), {
      headers: { "x-custom": "value" },
      body: "payload",
    });
    assert.deepEqual(JSON.parse(response.body), {
      method: "POST",
      body: "payload",
      header: "value",
    });
  } finally {
    await close(server);
  }
});

test("web httpRequest injects a stored secret as a header", async () => {
  const server = createServer((req, res) => {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ authorization: req.headers.authorization }));
  });
  await listen(server);
  try {
    await setSecret("mistral", "secret-key");
    const response = await httpRequest(url(server), {
      auth: { secretKey: "mistral", header: "authorization", scheme: "Bearer" },
    });
    assert.equal(JSON.parse(response.body).authorization, "Bearer secret-key");
  } finally {
    await removeSecret("mistral");
    await close(server);
  }
});

test("web httpRequest rejects an unknown secret key", async () => {
  const server = createServer((_req, res) => res.end("ok"));
  await listen(server);
  try {
    await assert.rejects(
      () =>
        httpRequest(url(server), {
          auth: { secretKey: "unknown", header: "authorization" },
        }),
      /No secret stored for key "unknown"/,
    );
  } finally {
    await close(server);
  }
});
