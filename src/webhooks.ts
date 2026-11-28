import type { KnownWebpayEvent, WebpayEvent } from "./generated/types.ts";
import { WebhookSignatureError } from "./errors.ts";
import { EVENT_TYPES } from "./generated/types.ts";

/**
 * Webhook signatures (contract R-S21), the receiver's side of the wire
 * format the server signs with:
 *
 *     X-Webhook-Signature: t=<Unix seconds>,v1=<hex>[,v1=<hex>]
 *     v1 = lowercase hex of HMAC-SHA256(key = UTF-8 of the whole `whsec_…`
 *          secret, message = ASCII "<t>." followed by the raw body bytes)
 *
 * Exactly one `t`; any matching `v1` passes (during a secret rotation the
 * header carries one per secret); fields of other schemes are ignored; a
 * `t` more than `tolerance` seconds from now, either way, is refused
 * (exactly `tolerance` is accepted). The same algorithm as the server's
 * reference verifier, held to it by shared test vectors.
 */

/** The header the signature is sent in. */
export const SIGNATURE_HEADER = "X-Webhook-Signature";

/** Seconds a signature's `t` may be from now, either way. */
export const DEFAULT_TOLERANCE_SECONDS = 300;

export interface ConstructEventOptions {
  /** Seconds a signature's `t` may be from now, either way (default 300). */
  tolerance?: number;
  /**
   * The environment this handler serves, as the client's `environment`:
   * an event of the other one is refused (`environment_mismatch`). The
   * local development secret (`whsec_local_…`, which signs sandbox events
   * forwarded to your machine) is accepted only with `"sandbox"`.
   */
  expectedEnvironment?: "sandbox" | "live";
}

/** The prefix of the local development secret: it signs only sandbox
 *  events forwarded to a developer's machine, never a real delivery. */
const LOCAL_SECRET_PREFIX = "whsec_local_";

export interface GenerateTestHeaderOptions {
  /** The body, exactly as it will be sent. */
  payload: string | Uint8Array | ArrayBuffer;
  /** The endpoint's signing secret (`whsec_…`). */
  secret: string;
  /** Unix seconds (default: now). */
  timestamp?: number;
}

const encoder = new TextEncoder();

/** The raw bytes of a body, or `undefined` when it is not raw. */
function bytesOf(body: unknown): Uint8Array | undefined {
  if (body instanceof Uint8Array) return body;
  if (body instanceof ArrayBuffer) return new Uint8Array(body);
  // A string is accepted, but only the exact text received verifies:
  // decoding and re-encoding the body can change its bytes.
  if (typeof body === "string") return encoder.encode(body);
  return undefined;
}

function checkedSecret(secret: unknown): string {
  if (typeof secret !== "string" || secret.length === 0) {
    throw new TypeError(
      "The webhook endpoint's signing secret (whsec_…) is required.",
    );
  }
  return secret;
}

function hmacKey(secret: string, usage: "sign" | "verify") {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    [usage],
  );
}

/** `<t>.` followed by the body. */
function signedBytes(
  timestamp: string,
  body: Uint8Array,
): Uint8Array<ArrayBuffer> {
  const prefix = encoder.encode(`${timestamp}.`);
  const signed = new Uint8Array(prefix.length + body.length);
  signed.set(prefix, 0);
  signed.set(body, prefix.length);
  return signed;
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

const malformed = () =>
  new WebhookSignatureError(
    "header_malformed",
    `The ${SIGNATURE_HEADER} header is not of the form t=<seconds>,v1=<hex>.`,
  );

/**
 * Verifies a webhook delivery and returns its event. Pass the body exactly
 * as received (`express.raw()`, or `new Uint8Array(await
 * request.arrayBuffer())` in a fetch-style handler; never the parsed JSON),
 * the `X-Webhook-Signature` header and the endpoint's signing secret, and
 * `expectedEnvironment` (the client's `environment`).
 * Throws `WebhookSignatureError` when it does not verify, or is of another
 * environment: answer 400 then. Needs no API key.
 */
export async function constructEvent(
  rawBody: Uint8Array | ArrayBuffer | string,
  signatureHeader: string | null | undefined,
  secret: string,
  options: ConstructEventOptions = {},
): Promise<WebpayEvent> {
  const body = bytesOf(rawBody);
  if (body === undefined) {
    throw new WebhookSignatureError(
      "body_not_raw",
      "Pass the raw body (a Uint8Array, a Buffer or an ArrayBuffer), not the parsed JSON: a signature covers the exact bytes.",
    );
  }
  // Checked as it came: a JavaScript caller may pass anything.
  const expectedEnvironment: unknown = options.expectedEnvironment;
  if (
    expectedEnvironment !== undefined &&
    expectedEnvironment !== "sandbox" &&
    expectedEnvironment !== "live"
  ) {
    throw new TypeError('expectedEnvironment is "sandbox" or "live".');
  }
  // Before anything is read: a handler set up this way refuses every
  // delivery, so the mistake shows on the first one.
  if (
    checkedSecret(secret).startsWith(LOCAL_SECRET_PREFIX) &&
    expectedEnvironment !== "sandbox"
  ) {
    throw new TypeError(
      'This is the local development secret (whsec_local_…): it signs only sandbox events forwarded to your machine. Verify with it only with expectedEnvironment: "sandbox"; in production use the signing secret of your endpoint.',
    );
  }
  const key = await hmacKey(secret, "verify");
  const tolerance = options.tolerance ?? DEFAULT_TOLERANCE_SECONDS;
  if (!Number.isFinite(tolerance) || tolerance < 0) {
    throw new TypeError("tolerance must be a non-negative number of seconds.");
  }
  if (signatureHeader === undefined || signatureHeader === null) {
    throw new WebhookSignatureError(
      "header_missing",
      `The ${SIGNATURE_HEADER} header is missing.`,
    );
  }
  if (typeof signatureHeader !== "string") throw malformed();
  if (signatureHeader === "") {
    throw new WebhookSignatureError(
      "header_missing",
      `The ${SIGNATURE_HEADER} header is empty.`,
    );
  }

  let timestamp: string | undefined;
  const signatures: Uint8Array<ArrayBuffer>[] = [];
  for (const part of signatureHeader.split(",")) {
    const field = /^([a-z][a-z0-9]*)=([^,\s=]+)$/.exec(part.trim());
    const name = field?.[1];
    const value = field?.[2];
    if (name === undefined || value === undefined) throw malformed();
    if (name === "t") {
      if (timestamp !== undefined || !/^(0|[1-9][0-9]*)$/.test(value)) {
        throw malformed();
      }
      timestamp = value;
    } else if (name === "v1") {
      if (!/^[0-9a-f]{64}$/.test(value)) throw malformed();
      signatures.push(hexToBytes(value));
    }
  }
  if (timestamp === undefined || signatures.length === 0) throw malformed();

  const seconds = Number(timestamp);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(seconds) || Math.abs(now - seconds) > tolerance) {
    throw new WebhookSignatureError(
      "timestamp_outside_tolerance",
      `The signature's timestamp is more than ${tolerance} seconds from now: a replay, or a clock that is off.`,
    );
  }

  // Signed over the header's own `t` text. Every `v1` is checked, in
  // constant time, by Web Crypto.
  const signed = signedBytes(timestamp, body);
  let matched = false;
  for (const signature of signatures) {
    const equal = await crypto.subtle.verify("HMAC", key, signature, signed);
    matched = equal || matched;
  }
  if (!matched) {
    throw new WebhookSignatureError(
      "no_signature_match",
      "No signature matches this body and secret.",
    );
  }
  const event = JSON.parse(new TextDecoder().decode(body)) as WebpayEvent;
  if (
    expectedEnvironment !== undefined &&
    // A verified `null` body has no environment either: refused the same.
    (event as { environment?: unknown } | null)?.environment !==
      expectedEnvironment
  ) {
    throw new WebhookSignatureError(
      "environment_mismatch",
      `The event is not of the ${expectedEnvironment} environment this handler expects.`,
    );
  }
  return event;
}

/**
 * The `X-Webhook-Signature` value the server would send for `payload`:
 * for tests of a webhook handler, and to re-sign an event for a local one.
 */
export async function generateTestHeader(
  options: GenerateTestHeaderOptions,
): Promise<string> {
  const body = bytesOf(options.payload);
  if (body === undefined) {
    throw new TypeError(
      "payload must be a string, a Uint8Array or an ArrayBuffer.",
    );
  }
  const timestamp = options.timestamp ?? Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(timestamp) || timestamp < 0) {
    throw new TypeError("timestamp must be whole Unix seconds.");
  }
  const key = await hmacKey(checkedSecret(options.secret), "sign");
  const signature = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, signedBytes(String(timestamp), body)),
  );
  const hex = Array.from(signature, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return `t=${timestamp},v1=${hex}`;
}

/**
 * Whether `event` is of a type this version knows: then a `switch` on its
 * `type` narrows it. An event of a type added later is an `UnknownEvent`.
 */
export function isKnownEvent(event: WebpayEvent): event is KnownWebpayEvent {
  return (EVENT_TYPES as readonly string[]).includes(event.type);
}

/** `Webpay.webhooks`. */
export const webhooks = { constructEvent, generateTestHeader, isKnownEvent };
