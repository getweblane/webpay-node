import { ConnectionError, errorFromAnswer, WebpayError } from "./errors.ts";
import { toQueryString } from "./query.ts";

/** The `fetch` the SDK calls: the platform's, or one given for a proxy or
 *  a test. */
export type Fetch = (input: string, init: RequestInit) => Promise<Response>;

/** The last argument of every method. */
export interface RequestOptions {
  /**
   * The `Idempotency-Key` of a POST: 1 to 255 visible ASCII characters.
   * Without one, every POST but `refunds.create` gets a new random key,
   * reused by the SDK's own retries of the call. Give your own to make a
   * retry after a crash or a restart safe: the API replays the outcome.
   */
  idempotencyKey?: string;
  /** Milliseconds per attempt (default 80 000). */
  timeout?: number;
  /** Retries after no answer or a retryable answer (default 2). */
  maxNetworkRetries?: number;
  /** The API version of this call (`webpay-version`); the types still
   *  describe the version the SDK pins. */
  apiVersion?: string;
  /** Aborts the call, its retries included. */
  signal?: AbortSignal;
}

/** What the answer said besides its body: on every object the SDK returns,
 *  as the non-enumerable `lastResponse`. */
export interface LastResponse {
  statusCode: number;
  /** `request-id`: quote it to support. */
  requestId: string | undefined;
  /** `webpay-version`: the version that served the request. */
  apiVersion: string | undefined;
  /** `idempotent-replayed: true`: a POST answered from its key's first
   *  outcome; nothing ran again. */
  idempotentReplayed: boolean;
  /** The `x-ratelimit-*` headers, when sent. */
  rateLimit:
    | {
        limit: number | undefined;
        remaining: number | undefined;
        reset: number | undefined;
      }
    | undefined;
}

export type WithLastResponse<T> = T & { readonly lastResponse: LastResponse };

/** One API call, as a generated method describes it. */
export interface RequestSpec {
  method: "GET" | "POST";
  /** From `/v1`, its path parameters in place (`/v1/payments/pay_…`). */
  path: string;
  query?: Record<string, unknown>;
  body?: unknown;
  /**
   * A POST's key: `auto` takes the caller's or makes one; `caller` takes
   * only the caller's (a refund: a random key cannot recognise the same
   * business intent after a restart).
   */
  idempotency?: "auto" | "caller";
  /** `blob` for a binary answer (a PDF). */
  answer?: "json" | "blob";
  /**
   * `false` for an operation the API does not deduplicate by key: each
   * call has an effect of its own, so the SDK never repeats it.
   */
  retries?: false;
}

export interface TransportConfig {
  key: string;
  baseUrl: string;
  apiVersion: string;
  timeout: number;
  maxNetworkRetries: number;
  fetch: Fetch;
  userAgent: string;
}

/** The longest `retry-after` the SDK waits; a longer one fails the call. */
export const MAX_RETRY_AFTER_MS = 60_000;
const BACKOFF_BASE_MS = 500;
const BACKOFF_CAP_MS = 8_000;

/** 1 to 255 visible ASCII characters (0x21 to 0x7E), as the API checks. */
const IDEMPOTENCY_KEY = /^[\x21-\x7E]{1,255}$/;

function checkedIdempotencyKey(key: unknown): string {
  if (typeof key !== "string" || !IDEMPOTENCY_KEY.test(key)) {
    throw new TypeError(
      "idempotencyKey must be 1 to 255 visible ASCII characters (no spaces).",
    );
  }
  return key;
}

const header = (headers: Headers, name: string) =>
  headers.get(name) ?? undefined;

const headerInt = (headers: Headers, name: string) => {
  const value = headers.get(name);
  if (value === null || !/^\d+$/.test(value.trim())) return undefined;
  return Number(value);
};

function lastResponseOf(response: Response): LastResponse {
  const limit = headerInt(response.headers, "x-ratelimit-limit");
  const remaining = headerInt(response.headers, "x-ratelimit-remaining");
  const reset = headerInt(response.headers, "x-ratelimit-reset");
  return {
    statusCode: response.status,
    requestId: header(response.headers, "request-id"),
    apiVersion: header(response.headers, "webpay-version"),
    idempotentReplayed:
      response.headers.get("idempotent-replayed")?.trim().toLowerCase() ===
      "true",
    rateLimit:
      limit === undefined && remaining === undefined && reset === undefined
        ? undefined
        : { limit, remaining, reset },
  };
}

/** Attaches `lastResponse` to an answer, non-enumerable: it is not part of
 *  the object, and `JSON.stringify` leaves it out. */
export function withLastResponse<T extends object>(
  value: T,
  lastResponse: LastResponse,
): WithLastResponse<T> {
  Object.defineProperty(value, "lastResponse", {
    value: lastResponse,
    enumerable: false,
    configurable: true,
  });
  return value as WithLastResponse<T>;
}

/**
 * `retry-after` in milliseconds: seconds or an HTTP date; `undefined` when
 * absent or unreadable.
 */
export function retryAfterMs(
  value: string | null,
  now: number,
): number | undefined {
  if (value === null) return undefined;
  const text = value.trim();
  if (/^\d+$/.test(text)) return Number(text) * 1000;
  const at = Date.parse(text);
  if (Number.isNaN(at)) return undefined;
  return Math.max(0, at - now);
}

/** The wait before retry `n` (0 for the first): `min(8 s, 0.5 s × 2^n)`,
 *  with full jitter. */
export function backoffMs(retry: number): number {
  return Math.random() * Math.min(BACKOFF_CAP_MS, BACKOFF_BASE_MS * 2 ** retry);
}

/**
 * Whether an answer with an error status may be repeated: as its
 * `webpay-should-retry` says when it carries one; otherwise only a 5xx
 * (a proxy's answer, not the API's). Any other 4xx never.
 */
export function shouldRetryAnswer(
  statusCode: number,
  shouldRetryHeader: string | undefined,
): boolean {
  if (shouldRetryHeader !== undefined) {
    return shouldRetryHeader.trim().toLowerCase() === "true";
  }
  return statusCode >= 500;
}

class AttemptTimeout extends Error {}

const SAFE_NAME = /^[A-Za-z][A-Za-z0-9_]{0,63}$/;
const SAFE_CODE = /^[A-Z][A-Z0-9_]{0,63}$/;

/**
 * What a `ConnectionError` keeps of the failure under it: its `name` and
 * its `code` (`ECONNRESET`, `UND_ERR_CONNECT_TIMEOUT`, …, also from its own
 * `cause`), when they have the form of such names. Never the failure
 * itself: a custom `fetch` (a proxy's) may put the request's headers, the
 * key among them, in its message or its properties (R-S23).
 */
export function safeCause(
  failure: unknown,
): { name?: string; code?: string } | undefined {
  if (typeof failure !== "object" || failure === null) return undefined;
  const pick = (value: unknown, form: RegExp) =>
    typeof value === "string" && form.test(value) ? value : undefined;
  const { name, code, cause } = failure as Record<string, unknown>;
  const nested =
    typeof cause === "object" && cause !== null
      ? (cause as Record<string, unknown>).code
      : undefined;
  const safe = {
    name: pick(name, SAFE_NAME),
    code: pick(code, SAFE_CODE) ?? pick(nested, SAFE_CODE),
  };
  return Object.fromEntries(
    Object.entries(safe).filter(([, value]) => value !== undefined),
  );
}

/** Waits `ms`; the caller's abort ends the wait. */
function sleep(ms: number, signal: AbortSignal | undefined): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason as Error);
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason as Error);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * The SDK's HTTP layer: authentication, the version pin, idempotency keys
 * and retries (contract R-S12 to R-S17). It holds the API key in a private
 * field, which no `inspect`, `JSON.stringify` or error shows.
 */
export class Transport {
  readonly #key: string;
  readonly #config: Omit<TransportConfig, "key">;

  constructor(config: TransportConfig) {
    const { key, ...rest } = config;
    this.#key = key;
    this.#config = rest;
  }

  toJSON(): Record<string, never> {
    return {};
  }

  async request<T>(
    spec: RequestSpec,
    options: RequestOptions = {},
  ): Promise<WithLastResponse<T>> {
    const config = this.#config;
    const maxRetries =
      spec.retries === false
        ? 0
        : (options.maxNetworkRetries ?? config.maxNetworkRetries);
    const timeout = options.timeout ?? config.timeout;
    const { signal } = options;

    let idempotencyKey: string | undefined;
    if (spec.method === "POST") {
      if (options.idempotencyKey !== undefined) {
        idempotencyKey = checkedIdempotencyKey(options.idempotencyKey);
      } else if (spec.idempotency === "caller") {
        throw new TypeError(
          "This request needs your own idempotencyKey (request options): a key made up here could not recognise the same request after a restart.",
        );
      } else {
        idempotencyKey = crypto.randomUUID();
      }
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.#key}`,
      "webpay-version": options.apiVersion ?? config.apiVersion,
      "User-Agent": config.userAgent,
      Accept: spec.answer === "blob" ? "*/*" : "application/json",
    };
    // Serialized once: every attempt sends the very same bytes.
    let body: string | undefined;
    if (spec.body !== undefined) {
      body = JSON.stringify(spec.body);
      headers["Content-Type"] = "application/json";
    }
    if (idempotencyKey !== undefined) {
      headers["Idempotency-Key"] = idempotencyKey;
    }
    const url = `${config.baseUrl}${spec.path}${toQueryString(spec.query)}`;

    // What an error says about repeating the call. A POST's key makes a
    // repeat safe, except on an operation the API does not deduplicate by
    // key: there the key is not offered, and a repeat acts again.
    const errorKey = spec.retries === false ? undefined : idempotencyKey;
    const unknownOutcome =
      idempotencyKey === undefined
        ? ""
        : errorKey === undefined
          ? "; its outcome is unknown. Repeating it is not safe: this operation is not deduplicated by its key, and a repeat acts again"
          : `; its outcome is unknown. Repeat it with Idempotency-Key ${errorKey}, or read the object`;
    const aborted = (cause: unknown) =>
      new ConnectionError({
        message: `The request was aborted${unknownOutcome}.`,
        idempotencyKey: errorKey,
        cause: safeCause(cause),
      });
    const wait = async (ms: number) => {
      try {
        await sleep(ms, signal);
      } catch (reason) {
        throw aborted(reason);
      }
    };

    for (let attempt = 0; ; attempt += 1) {
      if (signal?.aborted) throw aborted(signal.reason);
      const controller = new AbortController();
      const onAbort = () => controller.abort(signal?.reason);
      signal?.addEventListener("abort", onAbort, { once: true });
      const timer = setTimeout(
        () => controller.abort(new AttemptTimeout()),
        timeout,
      );
      let response: Response | undefined;
      let failure: unknown;
      let text: string | undefined;
      let blob: Blob | undefined;
      try {
        response = await config.fetch(url, {
          method: spec.method,
          headers,
          ...(body === undefined ? {} : { body }),
          signal: controller.signal,
        });
        if (response.ok && spec.answer === "blob") blob = await response.blob();
        else text = await response.text();
      } catch (error) {
        if (signal?.aborted) throw aborted(signal.reason);
        failure = error;
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener("abort", onAbort);
      }
      const timedOut = controller.signal.reason instanceof AttemptTimeout;

      // No answer at all (a connection failure, a reset, a timeout), or a
      // success whose body was cut off: safe to repeat where the operation
      // allows it, since a GET reads and a POST carries its key, which
      // replays the outcome.
      if (response === undefined || (response.ok && failure !== undefined)) {
        if (attempt < maxRetries) {
          await wait(backoffMs(attempt));
          continue;
        }
        const what =
          response !== undefined
            ? `its ${response.status} answer was cut off`
            : timedOut
              ? `no answer within ${timeout} ms`
              : "the connection failed";
        throw new ConnectionError({
          message: `No answer from the webpay API (${what})${unknownOutcome}.`,
          idempotencyKey: errorKey,
          cause: safeCause(failure),
        });
      }

      const lastResponse = lastResponseOf(response);
      if (response.ok) {
        if (blob !== undefined) {
          return withLastResponse(
            blob,
            lastResponse,
          ) as unknown as WithLastResponse<T>;
        }
        let parsed: unknown;
        try {
          parsed = JSON.parse(text ?? "");
        } catch {
          throw new WebpayError({
            message: `The API answered ${response.status} with a body that is not JSON.`,
            statusCode: response.status,
            requestId: lastResponse.requestId,
            idempotencyKey: errorKey,
          });
        }
        return withLastResponse(parsed as T & object, lastResponse);
      }

      // An error answer: its status and headers decide, even when its body
      // could not be read (the error is then one without an error object).
      let parsed: unknown;
      try {
        parsed = JSON.parse(text ?? "");
      } catch {
        parsed = undefined;
      }
      const shouldRetryHeader = header(response.headers, "webpay-should-retry");
      const error = errorFromAnswer({
        statusCode: response.status,
        body: parsed,
        requestId: lastResponse.requestId,
        shouldRetry:
          shouldRetryHeader === undefined
            ? undefined
            : shouldRetryHeader.trim().toLowerCase() === "true",
        idempotencyKey: errorKey,
      });
      if (
        attempt >= maxRetries ||
        !shouldRetryAnswer(response.status, shouldRetryHeader)
      ) {
        throw error;
      }
      const retryAfter = retryAfterMs(
        response.headers.get("retry-after"),
        Date.now(),
      );
      // A wait longer than a minute is not waited out: the caller decides.
      if (retryAfter !== undefined && retryAfter > MAX_RETRY_AFTER_MS) {
        throw error;
      }
      await wait(retryAfter ?? backoffMs(attempt));
    }
  }
}
