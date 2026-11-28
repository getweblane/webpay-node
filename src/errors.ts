import type { ErrorCode, ErrorType, Payment } from "./generated/types.ts";

/**
 * Marks every error of the SDK, whichever copy of it built the error: two
 * copies of the package (an ESM and a CommonJS load, say) do not share
 * classes, so `instanceof` across them fails; `Webpay.isWebpayError` reads
 * this brand instead.
 */
const ERROR_BRAND = Symbol.for("webpay.error");

/** One path in which a request differs from the first one sent with its
 *  `Idempotency-Key` (`idempotency_key_reused`). Never a value. */
export interface IdempotencyDifference {
  /** In the request's own notation: `items[0].quantity`, `metadata`. */
  path: string;
  /** `changed`, `added` or `removed`; new values may be added. */
  change: "changed" | "added" | "removed" | (string & {});
}

/** The API's error object (`{ error: { … } }`), as the server sent it. */
export interface ApiErrorObject {
  type: string;
  code: string;
  message: string;
  param?: string;
  declineCode?: string;
  requirements?: string[];
  paymentId?: string;
  payment?: unknown;
  requiredPermission?: string;
  differences?: IdempotencyDifference[] | null;
  requestId?: string;
  docUrl?: string;
  [field: string]: unknown;
}

export interface WebpayErrorInit {
  message: string;
  type?: ErrorType | (string & {});
  code?: ErrorCode | (string & {});
  param?: string;
  statusCode?: number;
  requestId?: string;
  docUrl?: string;
  shouldRetry?: boolean;
  declineCode?: string;
  paymentId?: string;
  payment?: Payment;
  requiredPermission?: string;
  requirements?: string[];
  differences?: IdempotencyDifference[] | null;
  idempotencyKey?: string;
  retryAfterSeconds?: number;
  rateLimitedReason?: string;
  raw?: ApiErrorObject;
  cause?: unknown;
}

/**
 * Every error the SDK throws. An answer's error is one of the subclasses,
 * by the error object's `type`; a `type` this version does not know is a
 * plain `WebpayError`. Branch on `code`, not on `message`.
 */
export class WebpayError extends Error {
  /** The error object's `type`, e.g. `invalid_request_error`. */
  readonly type: ErrorType | (string & {}) | undefined;
  /** The error object's `code`, e.g. `parameter_missing`. */
  readonly code: ErrorCode | (string & {}) | undefined;
  /** The parameter at fault, in the request's notation (`items[0].quantity`). */
  readonly param: string | undefined;
  /** The HTTP status of the answer; `undefined` when there was none. */
  readonly statusCode: number | undefined;
  /** The answer's `request-id`: quote it to support. */
  readonly requestId: string | undefined;
  /** The code's entry in the error reference. */
  readonly docUrl: string | undefined;
  /** `webpay-should-retry`: whether the same request may succeed later. */
  readonly shouldRetry: boolean | undefined;
  readonly declineCode: string | undefined;
  readonly paymentId: string | undefined;
  /**
   * On a `card_error` of `payments.create` (`POST /v1/payments`): the failed
   * payment, as `payments.retrieve` reads it, its `lastPaymentError`
   * included.
   */
  readonly payment: Payment | undefined;
  readonly requiredPermission: string | undefined;
  /** On `merchant_not_ready`: the readiness keys still due. */
  readonly requirements: string[] | undefined;
  /**
   * On `idempotency_key_reused`: the paths in which this request differs
   * from the first one sent with its key (`param` is the first), never a
   * value; `null` when the API cannot tell, or the key may not read them.
   * Send the first request again, or a new key for a new intent.
   */
  readonly differences: IdempotencyDifference[] | null | undefined;
  /**
   * The `Idempotency-Key` a POST was sent with. Repeating the call with it
   * is safe: the API replays the outcome, never runs the request twice.
   */
  readonly idempotencyKey: string | undefined;
  /**
   * The answer's `retry-after`, in whole seconds (a date is counted from
   * now): how long to wait before the same request, on a 429.
   */
  readonly retryAfterSeconds: number | undefined;
  /**
   * The answer's `webpay-rate-limited-reason`: which limit refused it, on a
   * 429. `card_velocity` (one card's caps on `payments.create`) is never
   * retried: the next try needs the payer, another card or a later time.
   */
  readonly rateLimitedReason: string | undefined;
  /** The server's error object, as it was sent. */
  readonly raw: ApiErrorObject | undefined;

  constructor(init: WebpayErrorInit) {
    super(
      init.message,
      init.cause === undefined ? undefined : { cause: init.cause },
    );
    this.name = new.target.name;
    this.type = init.type;
    this.code = init.code;
    this.param = init.param;
    this.statusCode = init.statusCode;
    this.requestId = init.requestId;
    this.docUrl = init.docUrl;
    this.shouldRetry = init.shouldRetry;
    this.declineCode = init.declineCode;
    this.paymentId = init.paymentId;
    this.payment = init.payment;
    this.requiredPermission = init.requiredPermission;
    this.requirements = init.requirements;
    this.differences = init.differences;
    this.idempotencyKey = init.idempotencyKey;
    this.retryAfterSeconds = init.retryAfterSeconds;
    this.rateLimitedReason = init.rateLimitedReason;
    this.raw = init.raw;
    Object.defineProperty(this, ERROR_BRAND, { value: true });
  }
}

/** A request the API refused as invalid (400, 404, 409, 412, 413, 415, 422). */
export class InvalidRequestError extends WebpayError {}
/** No key, an unknown key or an expired one (401). */
export class AuthenticationError extends WebpayError {}
/** The key may not do this (403): `requiredPermission` names what is missing. */
export class PermissionError extends WebpayError {}
/** The `Idempotency-Key` is invalid, or was used with another request. */
export class IdempotencyError extends WebpayError {}
/** Too many requests (429). */
export class RateLimitError extends WebpayError {}
/** The card was declined, or could not be processed (402). */
export class CardError extends WebpayError {}
/** The payment provider failed or did not answer. */
export class ProviderError extends WebpayError {}
/** The API failed (5xx). Read the object before deciding; a 500 is not a
 *  blind retry. */
export class ApiError extends WebpayError {}

/**
 * No answer came, after the last retry: a DNS or connection failure, a
 * reset, a timeout, or the caller's abort. For a POST the outcome is
 * UNKNOWN: repeat it with the same `idempotencyKey` (the API replays the
 * outcome), or read the object.
 */
export class ConnectionError extends WebpayError {}

/** Why `Webpay.webhooks.constructEvent` refused a delivery. */
export type WebhookSignatureReason =
  | "body_not_raw"
  | "header_missing"
  | "header_malformed"
  | "timestamp_outside_tolerance"
  | "no_signature_match"
  /** Verified, but of the other environment than `expectedEnvironment`. */
  | "environment_mismatch";

/** A webhook delivery whose signature does not verify: answer it 400 and
 *  do not act on it. The message never holds the secret or the body. */
export class WebhookSignatureError extends WebpayError {
  readonly reason: WebhookSignatureReason;

  constructor(reason: WebhookSignatureReason, message: string) {
    super({ message });
    this.reason = reason;
  }
}

const CLASS_BY_TYPE: Record<
  ErrorType,
  new (init: WebpayErrorInit) => WebpayError
> = {
  invalid_request_error: InvalidRequestError,
  authentication_error: AuthenticationError,
  permission_error: PermissionError,
  idempotency_error: IdempotencyError,
  rate_limit_error: RateLimitError,
  card_error: CardError,
  provider_error: ProviderError,
  api_error: ApiError,
};

/** Whether `value` is an error of the SDK, from any copy of it. */
export function isWebpayError(value: unknown): value is WebpayError {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as Record<symbol, unknown>)[ERROR_BRAND] === true
  );
}

const optionalString = (value: unknown) =>
  typeof value === "string" ? value : undefined;

/** The error object's `payment`, when it is one (`object: "payment"`). */
const optionalPayment = (value: unknown): Payment | undefined =>
  typeof value === "object" &&
  value !== null &&
  (value as { object?: unknown }).object === "payment"
    ? (value as Payment)
    : undefined;

/** The error object's `differences`: `null` as sent, a list of its
 *  well-formed entries, or `undefined` when it has none. */
function optionalDifferences(
  value: unknown,
): IdempotencyDifference[] | null | undefined {
  if (value === null) return null;
  if (!Array.isArray(value)) return undefined;
  return value.filter(
    (entry): entry is IdempotencyDifference =>
      typeof entry === "object" &&
      entry !== null &&
      typeof (entry as { path?: unknown }).path === "string" &&
      typeof (entry as { change?: unknown }).change === "string",
  );
}

/** The error object of an answer's body, when it has one. */
export function errorObjectOf(body: unknown): ApiErrorObject | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const error = (body as { error?: unknown }).error;
  if (typeof error !== "object" || error === null) return undefined;
  const { type, code, message } = error as Record<string, unknown>;
  if (
    typeof type !== "string" ||
    typeof code !== "string" ||
    typeof message !== "string"
  ) {
    return undefined;
  }
  return error as ApiErrorObject;
}

/**
 * The error of an answer with an error status: the class of its `type`
 * (`WebpayError` for one this version does not know, or for an answer
 * without an error object, a proxy's say).
 */
export function errorFromAnswer(answer: {
  statusCode: number;
  body: unknown;
  requestId: string | undefined;
  shouldRetry: boolean | undefined;
  idempotencyKey: string | undefined;
  retryAfterSeconds?: number;
  rateLimitedReason?: string;
}): WebpayError {
  const raw = errorObjectOf(answer.body);
  const common = {
    statusCode: answer.statusCode,
    shouldRetry: answer.shouldRetry,
    idempotencyKey: answer.idempotencyKey,
    retryAfterSeconds: answer.retryAfterSeconds,
    rateLimitedReason: answer.rateLimitedReason,
  };
  if (raw === undefined) {
    return new WebpayError({
      ...common,
      message: `The API answered ${answer.statusCode} without an error object.`,
      requestId: answer.requestId,
    });
  }
  const ErrorClass = Object.hasOwn(CLASS_BY_TYPE, raw.type)
    ? CLASS_BY_TYPE[raw.type as ErrorType]
    : WebpayError;
  return new ErrorClass({
    ...common,
    message: raw.message,
    type: raw.type,
    code: raw.code,
    param: optionalString(raw.param),
    requestId: optionalString(raw.requestId) ?? answer.requestId,
    docUrl: optionalString(raw.docUrl),
    declineCode: optionalString(raw.declineCode),
    paymentId: optionalString(raw.paymentId),
    payment: optionalPayment(raw.payment),
    requiredPermission: optionalString(raw.requiredPermission),
    requirements: Array.isArray(raw.requirements)
      ? raw.requirements.filter((item) => typeof item === "string")
      : undefined,
    differences: optionalDifferences(raw.differences),
    raw,
  });
}
