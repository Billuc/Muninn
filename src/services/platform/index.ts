export { getPlatform, isNative, isWeb } from "./platform";
export type { Platform } from "./platform";

export { httpRequest, httpGet, httpPost, httpPut, httpPatch, httpDelete } from "./httpClient";
export type { HttpRequestOptions, HttpClientResponse, HttpAuthRef } from "./httpClient";

export {
  setSecureItem,
  getSecureItem,
  removeSecureItem,
  clearSecureStorage,
  isSecureStorageAvailable,
} from "./secureStorage";
