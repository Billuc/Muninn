/**
 * HTTP client abstraction that works on both web (PWA) and native (Capacitor).
 *
 * On web, this uses the standard `fetch()` API.
 * On native (Android/iOS), this uses the official `CapacitorHttp` plugin
 * from `@capacitor/core` which makes requests from the native layer
 * (OkHttp on Android), bypassing browser CORS restrictions entirely.
 *
 * The `auth` option references a credential stored in secure storage by key.
 * The header value is resolved at request time, so callers never handle raw
 * secrets — they only reference the storage key, header name, and auth scheme.
 */

import { CapacitorHttp, type HttpOptions, type HttpResponse } from "@capacitor/core";
import { isNative } from "./platform";
import { getSecureItem } from "./secureStorage";

/**
 * Reference to a credential stored in secure storage. The HTTP layer reads the
 * secret at request time and injects it as `{ header }: { scheme } { secret }`.
 * Callers never see the raw credential value.
 */
export interface HttpAuthRef {
  /** Key in secure storage where the credential value is stored. */
  secretKey: string;
  /** Header to inject, e.g. "Authorization". */
  header: string;
  /** Auth scheme prefix, e.g. "Basic" or "Bearer". */
  scheme: string;
}

export interface HttpRequestOptions {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS" | "REPORT";
  url: string;
  headers?: Record<string, string>;
  body?: string | object;
  params?: Record<string, string>;
  responseType?: "json" | "text" | "blob" | "arraybuffer";
  connectTimeout?: number;
  readTimeout?: number;
  auth?: HttpAuthRef;
}

export interface HttpClientResponse<T = unknown> {
  status: number;
  data: T;
  headers: Record<string, string>;
  url: string;
}

/**
 * Resolves the auth header from secure storage. Returns the headers record
 * with the auth header injected, or the original headers when no auth is
 * configured or the secret is absent.
 */
async function resolveHeaders(
  headers: Record<string, string> | undefined,
  auth: HttpAuthRef | undefined,
): Promise<Record<string, string> | undefined> {
  if (!auth) return headers;
  const secret = await getSecureItem(auth.secretKey);
  if (!secret) return headers;
  return { ...headers, [auth.header]: `${auth.scheme} ${secret}` };
}

/**
 * Makes an HTTP request using the appropriate backend for the current platform.
 * Native platforms use the Capacitor HTTP plugin (no CORS), web uses fetch().
 */
export async function httpRequest<T = unknown>(
  options: HttpRequestOptions,
): Promise<HttpClientResponse<T>> {
  const headers = await resolveHeaders(options.headers, options.auth);
  const resolved = { ...options, headers };
  if (isNative()) {
    return nativeRequest<T>(resolved);
  }
  return webRequest<T>(resolved);
}

async function nativeRequest<T>(options: HttpRequestOptions): Promise<HttpClientResponse<T>> {
  const httpOptions: HttpOptions = {
    method: options.method,
    url: options.url,
    headers: options.headers,
    params: options.params,
    responseType: options.responseType ?? "json",
    connectTimeout: options.connectTimeout,
    readTimeout: options.readTimeout,
  };

  if (options.body !== undefined) {
    httpOptions.data =
      typeof options.body === "string" ? options.body : JSON.stringify(options.body);
  }

  const response: HttpResponse = await CapacitorHttp.request(httpOptions);

  return {
    status: response.status,
    data: response.data as T,
    headers: response.headers,
    url: response.url,
  };
}

async function webRequest<T>(options: HttpRequestOptions): Promise<HttpClientResponse<T>> {
  const url = new URL(options.url);
  if (options.params) {
    for (const [key, value] of Object.entries(options.params)) {
      url.searchParams.set(key, value);
    }
  }

  const headers = new Headers(options.headers);
  let body: BodyInit | undefined;

  if (options.body !== undefined) {
    if (typeof options.body === "string") {
      body = options.body;
    } else {
      body = JSON.stringify(options.body);
      if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
    }
  }

  const response = await fetch(url.toString(), {
    method: options.method,
    headers,
    body,
  });

  const responseHeaders: Record<string, string> = {};
  response.headers.forEach((value, key) => {
    responseHeaders[key] = value;
  });

  let data: T;
  const responseType = options.responseType ?? "json";
  if (responseType === "json") {
    data = (await response.json()) as T;
  } else if (responseType === "text") {
    data = (await response.text()) as T;
  } else if (responseType === "blob") {
    data = (await response.blob()) as T;
  } else {
    data = (await response.arrayBuffer()) as T;
  }

  return {
    status: response.status,
    data,
    headers: responseHeaders,
    url: response.url,
  };
}

/** Convenience wrapper for GET requests. */
export function httpGet<T = unknown>(
  url: string,
  options?: Omit<HttpRequestOptions, "method" | "url">,
): Promise<HttpClientResponse<T>> {
  return httpRequest<T>({ ...options, method: "GET", url });
}

/** Convenience wrapper for POST requests. */
export function httpPost<T = unknown>(
  url: string,
  body?: string | object,
  options?: Omit<HttpRequestOptions, "method" | "url" | "body">,
): Promise<HttpClientResponse<T>> {
  return httpRequest<T>({ ...options, method: "POST", url, body });
}

/** Convenience wrapper for PUT requests. */
export function httpPut<T = unknown>(
  url: string,
  body?: string | object,
  options?: Omit<HttpRequestOptions, "method" | "url" | "body">,
): Promise<HttpClientResponse<T>> {
  return httpRequest<T>({ ...options, method: "PUT", url, body });
}

/** Convenience wrapper for PATCH requests. */
export function httpPatch<T = unknown>(
  url: string,
  body?: string | object,
  options?: Omit<HttpRequestOptions, "method" | "url" | "body">,
): Promise<HttpClientResponse<T>> {
  return httpRequest<T>({ ...options, method: "PATCH", url, body });
}

/** Convenience wrapper for DELETE requests. */
export function httpDelete<T = unknown>(
  url: string,
  options?: Omit<HttpRequestOptions, "method" | "url">,
): Promise<HttpClientResponse<T>> {
  return httpRequest<T>({ ...options, method: "DELETE", url });
}
