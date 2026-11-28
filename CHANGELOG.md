# Changelog

The webpay Node SDK follows semver. Each release pins one API version (`Webpay.API_VERSION`): an additive API change is a minor release, a new pinned API version a major one.

## 1.0.0-beta.2 (2026-11-28)

Pinned API version: `2026-10-15`.

### Added

- `webpay.rawRequest(method, path, params?, options?)`, for an operation added after this version. The path must be under `/v1/` on the client's own API (another origin, `..`, encoded slashes and a query string in the path are refused). A `POST` is repeated only when it is one this version knows the API deduplicates by its key; any other is sent once.
- `webpay.on("request" | "response", hook)` and `webpay.off`: each attempt's method, path (no query string), attempt number and, after it, status, request id and time. Never a body, a header, the key or an idempotency key; a hook's error never changes the call.
- `constructEvent`'s `expectedEnvironment`: a verified event of the other environment is refused (`WebhookSignatureError`, `reason: "environment_mismatch"`), and the local development secret (`whsec_local_…`) is refused unless it is `"sandbox"`.
- `WebpayError.differences`, on `idempotency_key_reused`: the paths in which the request differs from the first one sent with its key (`{ path, change }`, `param` the first), never a value; `null` when the API cannot tell or the key may not read them. The type `IdempotencyDifference`.
- `CheckoutSession.paymentInProgress`: `true` while a card charge of the session was sent and its answer is not known yet (the payer cannot pay again until it is answered), `false` once it is.

### Changed

- `Invoice.hostedInvoiceUrl`'s documentation says the link expires, as the API does since 2026-11-22: each read gives a fresh link that works through the end of the 30th day (Israel time) after the read, or after the invoice's due date when that is later, and never past the 180th day after the read. Read the invoice again for a fresh one. It is also `null` on an invoice voided before it was finalized. The type does not change.
- A `429` whose `webpay-rate-limited-reason` is `card_velocity` (one card's caps on `payments.create`) is never retried automatically: the next try needs the payer, another card or a later time. `WebpayError` gains `retryAfterSeconds` (the answer's `retry-after`, in whole seconds) and `rateLimitedReason` (that header), set on a 429.

## 1.0.0-beta.1 (2026-11-18)

Pinned API version: `2026-10-15`.

The first published release. Identical in content to 1.0.0-beta.0, which was tagged on the mirror but never published: GitHub ran no workflow for the push that created the mirror's first commit together with its release workflow.

## 1.0.0-beta.0 (2026-11-17)

Tagged on the mirror, never published (see 1.0.0-beta.1).

Pinned API version: `2026-10-15`.

### Added

- Every API v1 operation, generated from the API's OpenAPI document, with typed objects, parameters, events and error codes: checkout sessions, payments, payment links, refunds, customers, payment methods, products, prices, subscriptions, invoices, tax documents, merchants, the billing portal, events, webhook endpoints and the sandbox tools.
- No transaction ids (`txn_`) and no billing cycles (`cyc_`) under `2026-10-15`: payments, refunds and events name the payment (`pay_`), and a subscription's renewals are invoices.
- Idempotency keys on every `POST`, reused by the SDK's own retries; `refunds.create` and `invoices.pay` require the caller's key, as the API's document says.
- Retries as the API says (`webpay-should-retry`, `retry-after` up to 60 seconds), timeouts and `AbortSignal`.
- One error class per error type, and `ConnectionError` for a call with no answer. A `CardError` of `payments.create` carries the failed payment in `payment`.
- Async-iterable list pages and `events.catchUp`.
- `Webpay.webhooks.constructEvent` and `generateTestHeader`, on Web Crypto.
