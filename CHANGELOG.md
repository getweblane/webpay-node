# Changelog

The webpay Node SDK follows semver. Each release pins one API version (`Webpay.API_VERSION`): an additive API change is a minor release, a new pinned API version a major one.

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
