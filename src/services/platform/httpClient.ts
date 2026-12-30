import { invoke } from "@tauri-apps/api/core";

import { isNative } from "./platform";
import { readMemorySecret } from "./secureStorage";

export interface AuthRef {
  secretKey: string;
  header: string;
  scheme?: string;
}

export interface HttpRequestOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  auth?: AuthRef;
}

export interface HttpResponse {
  status: number;
  headers: Record<string, string>;
  body: string;
}

export async function httpRequest(
  url: string,
  options: HttpRequestOptions = {},
): Promise<HttpResponse> {
  if (isNative()) {
    return invoke<HttpResponse>("http_request", {
      request: {
        url,
        method: options.method ?? "GET",
        headers: options.headers ?? {},
        body: options.body ?? null,
        auth: options.auth
          ? {
              secretKey: options.auth.secretKey,
              header: options.auth.header,
              scheme: options.auth.scheme ?? "",
            }
          : null,
      },
    });
  }
  return webRequest(url, options);
}

async function webRequest(url: string, options: HttpRequestOptions): Promise<HttpResponse> {
  const headers = new Headers(options.headers);
  if (options.auth) {
    headers.set(options.auth.header, webAuthValue(options.auth));
  }
  const response = await fetch(url, {
    method: options.method ?? "GET",
    headers,
    body: options.body,
  });
  const responseHeaders: Record<string, string> = {};
  response.headers.forEach((value, key) => {
    responseHeaders[key] = value;
  });
  return {
    status: response.status,
    headers: responseHeaders,
    body: await response.text(),
  };
}

function webAuthValue(auth: AuthRef): string {
  const secret = readMemorySecret(auth.secretKey);
  if (secret === undefined) {
    throw new Error(`No secret stored for key "${auth.secretKey}"`);
  }
  return auth.scheme ? `${auth.scheme} ${secret}` : secret;
}

export function httpGet(url: string, options: HttpRequestOptions = {}): Promise<HttpResponse> {
  return httpRequest(url, { ...options, method: "GET" });
}

export function httpPost(url: string, options: HttpRequestOptions = {}): Promise<HttpResponse> {
  return httpRequest(url, { ...options, method: "POST" });
}

export function httpPut(url: string, options: HttpRequestOptions = {}): Promise<HttpResponse> {
  return httpRequest(url, { ...options, method: "PUT" });
}

export function httpPatch(url: string, options: HttpRequestOptions = {}): Promise<HttpResponse> {
  return httpRequest(url, { ...options, method: "PATCH" });
}

export function httpDelete(url: string, options: HttpRequestOptions = {}): Promise<HttpResponse> {
  return httpRequest(url, { ...options, method: "DELETE" });
}
