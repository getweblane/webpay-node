import { Webpay } from "./client.ts";

export { Webpay, DEFAULT_BASE_URL } from "./client.ts";
export type { AppInfo, WebpayOptions } from "./client.ts";
export {
  ApiError,
  AuthenticationError,
  CardError,
  ConnectionError,
  IdempotencyError,
  InvalidRequestError,
  isWebpayError,
  PermissionError,
  ProviderError,
  RateLimitError,
  WebhookSignatureError,
  WebpayError,
} from "./errors.ts";
export type {
  ApiErrorObject,
  IdempotencyDifference,
  WebhookSignatureReason,
  WebpayErrorInit,
} from "./errors.ts";
export { CatchUpCursorError } from "./catch-up.ts";
export type { CatchUpFrom } from "./catch-up.ts";
export { PagePromise } from "./pagination.ts";
export type {
  CursorParams,
  ListObject,
  Page,
  ToArrayOptions,
} from "./pagination.ts";
export type {
  Fetch,
  Hook,
  HookEvents,
  LastResponse,
  RequestEvent,
  RequestOptions,
  ResponseEvent,
  WithLastResponse,
} from "./transport.ts";
export {
  constructEvent,
  generateTestHeader,
  isKnownEvent,
  SIGNATURE_HEADER,
} from "./webhooks.ts";
export type {
  ConstructEventOptions,
  GenerateTestHeaderOptions,
} from "./webhooks.ts";
export { API_VERSION, EVENT_TYPES } from "./generated/types.ts";
export type * from "./generated/types.ts";
export * from "./generated/resources.ts";
export { VERSION } from "./version.ts";

export default Webpay;
