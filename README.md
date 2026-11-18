# The webpay Node SDK

`@weblane/webpay-node` calls the [webpay API](https://payments-docs.weblane.co.il/docs/api) from your server: Node 22 or later, Bun, Deno and Cloudflare Workers. It has no dependencies, ships ESM and CommonJS with their types, and pins the API version it was generated for (`Webpay.API_VERSION`).

> **On your server only.** The SDK uses your secret API key, which anyone could read in a browser. It refuses to run in one.

## Install

```sh
npm install @weblane/webpay-node@beta
```

## Quickstart

Create a key in the webpay dashboard (`wlp_test_…` for the sandbox), then create a checkout session and send the payer to its checkout page. The payment is born in the session when the payer's card is answered:

<!-- snippet: create-checkout-session -->

```ts
import { Webpay } from "@weblane/webpay-node";

const webpay = new Webpay(process.env.WEBPAY_SECRET_KEY!);

const session = await webpay.checkout.sessions.create({
  name: "Order 1001",
  description: "One course seat",
  currency: "ILS",
  items: [{ name: "Course seat", unitPrice: 10000 }],
});

// Send the payer to the hosted checkout page. Its URL carries the
// session's client secret (after the #): give it to the payer only, and
// keep it out of your logs.
if (session.url) redirect(session.url);
```

The key decides the environment: a `test` key works in the sandbox, a `live` key with real money (`webpay.environment` says which). A platform that routes payments to its businesses names one with `merchantId`; without it, the project's default merchant is paid.

In the sandbox, play the payer from your backend:

<!-- snippet: simulate-checkout-session -->

```ts
const session = await webpay.sandbox.checkoutSessions.simulate(sessionId, {
  outcome: "succeeded",
  payer: { email: "dana@example.com", name: "Dana Levi" },
});
console.log(session.status, session.paymentId); // "complete" "pay_…"
```

## Webhooks

Verify every delivery with the endpoint's signing secret (`whsec_…`) before you act on it. Pass the body **exactly as received**: a signature covers its bytes, so a parsed and re-serialized body never verifies. `Webpay.webhooks` needs no API key.

With Express, take the raw body for the webhook route only:

```ts
import { WebhookSignatureError, Webpay } from "@weblane/webpay-node";
import express from "express";

const app = express();

app.post(
  "/webhooks/webpay",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    let event;
    try {
      event = await Webpay.webhooks.constructEvent(
        req.body, // a Buffer, thanks to express.raw()
        req.header("X-Webhook-Signature"),
        process.env.WEBPAY_WEBHOOK_SECRET!,
      );
    } catch (error) {
      if (error instanceof WebhookSignatureError) {
        return res.status(400).send("invalid signature");
      }
      throw error;
    }
    // Handle the event, then answer 2xx quickly.
    res.sendStatus(204);
  },
);
```

In a fetch-style handler (Next.js route handlers, Bun, Deno, Workers, Hono):

<!-- snippet: webhook-handler -->

```ts
// The raw bytes: a signature covers them exactly, never `request.json()`.
const body = new Uint8Array(await request.arrayBuffer());
let event;
try {
  event = await Webpay.webhooks.constructEvent(
    body,
    request.headers.get("X-Webhook-Signature"),
    secret, // the endpoint's signing secret, whsec_…
  );
} catch (error) {
  if (error instanceof WebhookSignatureError) {
    return new Response("invalid signature", { status: 400 });
  }
  throw error;
}
// An event of a type added after your SDK version: acknowledge it.
if (!Webpay.webhooks.isKnownEvent(event)) {
  return new Response(null, { status: 204 });
}
if (event.type === "payment.completed") {
  await fulfilOrder(event.data.paymentId);
}
return new Response(null, { status: 204 });
```

A signature more than 300 seconds old (or ahead) is refused (`tolerance` changes it). During a secret rotation a delivery carries two signatures; either verifies. To test your handler, sign a body yourself with `Webpay.webhooks.generateTestHeader({ payload, secret })`.

## Idempotency and retries

Every `POST` is sent with an `Idempotency-Key`, and the SDK retries a call that got no answer (a timeout, a reset) or an answer that says `webpay-should-retry: true`, twice by default, with the same key and the same body: the API replays the outcome and never runs a request twice. A `500` is not retried: read the object before you decide. Four calls are never retried, because the API does not deduplicate them: `invoices.send` sends one email on each call, `merchants.createOnboardingLink` mints a new link and voids the earlier one on each call and, in the sandbox, `webhookEndpoints.sendTestEvent` sends a new test event on each call and `subscriptions.renew` renews on each call.

The SDK makes a random key per call. Give your own when the same business intent must be recognised after a crash or a restart: a key derived from your order, say. Two calls **require** your own key, because the API refuses them without one: `refunds.create`, and `invoices.pay`, which records money received outside webpay on an invoice and issues its receipt (a new key for each payment received). A refund:

<!-- snippet: refund-payment -->

```ts
// A refund needs your own idempotency key: one per refund you mean, the
// same one when you retry it (after a crash or a restart too).
const refund = await webpay.refunds.create(
  { paymentId, reason: "requested_by_customer" },
  { idempotencyKey: `refund-${orderId}` },
);
console.log(refund.status); // "pending", "succeeded", "failed" or "requires_action"
```

Every method takes request options last: `{ idempotencyKey, timeout, maxNetworkRetries, apiVersion, signal }`. The client takes the same defaults: `new Webpay(key, { timeout: 80_000, maxNetworkRetries: 2 })`. A `retry-after` of up to 60 seconds is waited out; a longer one fails the call at once.

Every answer has a non-enumerable `lastResponse`: `requestId` (quote it to support), `statusCode`, `apiVersion`, `idempotentReplayed` and the rate-limit headers.

## Subscriptions, invoices and payment methods

A subscription starts at checkout: a session with `mode: "subscription"`, a customer and a recurring price. Its renewals are charged on the saved card and billed as invoices. `subscriptions.list`, `retrieve`, `cancel` (now, or `atPeriodEnd`) and `keep` (undo a cancellation the business scheduled) manage it; `billingPortal.sessions.create` sends your customer to their billing portal (their subscriptions, cards and documents). In the sandbox, `sandbox.subscriptions.renew` charges the next renewal now.

`invoices` bills a customer without a checkout: `create` and `update` a draft, `finalize` it, `send` it by email, and `pay` records money received outside webpay (cash, a transfer, a check, Bit), or `void` and `markUncollectible` close it. `paymentMethods.list`, `retrieve` and `detach` read and remove a customer's saved cards.

webpay does not send the payer a notice of a trial ending, an upcoming or failed renewal, an expiring card, or a cancellation: your platform, or the business itself, owes any notice the law or its terms require. The events mark each moment: see [payer notices](https://payments-docs.weblane.co.il/docs/api/events#notices-to-the-payer).

## Platforms and their businesses

A platform routes each payment to one of its businesses with `merchantId`, from `merchants.list`. Once a second business is enrolled in your project, a request that names none is refused (`400 merchant_required`) unless you chose the project's default business yourself, so name it from the start. `merchants.create` and `merchants.update` take a live key (a test key is `403 live_only`), and `merchants.createOnboardingLink` mints the link a new business claims itself with.

## Errors

A refusal is thrown as the class of its `type`, all under `WebpayError`: `InvalidRequestError`, `AuthenticationError`, `PermissionError`, `IdempotencyError`, `RateLimitError`, `CardError`, `ProviderError` and `ApiError`. A call that got no answer after its retries is a `ConnectionError`; for a `POST` its outcome is unknown, and it carries the `idempotencyKey` to repeat it with.

<!-- snippet: handle-errors -->

```ts
try {
  await webpay.payments.capture(paymentId);
} catch (error) {
  if (error instanceof ConnectionError) {
    // No answer: the outcome is unknown. Read the payment, or repeat the
    // call with the same key: the API never runs it twice.
    console.log(error.idempotencyKey);
  } else if (error instanceof WebpayError) {
    // Branch on the code, not the message.
    console.log(error.code, error.statusCode, error.requestId);
  } else {
    throw error;
  }
}
```

A declined `payments.create` (a saved card charged with the customer away) is a `CardError` whose `payment` is the failed payment, as `payments.retrieve` reads it, beside `paymentId` and `declineCode`.

`Webpay.isWebpayError(error)` recognises an error of any copy of the SDK (an ESM and a CommonJS load in one app, say), where `instanceof` cannot.

## Pagination and events

A list call answers one page, and is also async-iterable over every page:

<!-- snippet: list-payments -->

```ts
// One page:
const page = await webpay.payments.list({ status: "completed", limit: 10 });
console.log(page.data.length, page.hasMore);

// Every page, newest first:
for await (const payment of webpay.payments.list({ limit: 100 })) {
  ids.push(payment.id);
}
```

`.toArray({ max })` collects up to `max` objects.

To process every event, also after your endpoint was down, keep the id of the last one you processed and catch up from it. `catchUp` follows the API's catching-up loop exactly and yields the events oldest first; it ends when you are up to date (start it again later). Without a last id yet, start with `{ since: new Date(…) }`.

<!-- snippet: catch-up-events -->

```ts
// Every event after the last one you processed, oldest first.
for await (const event of webpay.events.catchUp({ after: lastEventId })) {
  await handle(event);
  await saveLastEventId(event.id);
}
```

A cursor the API no longer accepts (older than 30 days, say) throws `CatchUpCursorError`: restart with `{ since }`.

## Versions

The SDK sends `webpay-version: <Webpay.API_VERSION>` on every request, so an upgrade of your project's default version never changes what your code receives. `apiVersion` on the client or a call sends another; the types still describe the pinned one. A new pinned API version is a new major version of the SDK.

Answers are the API's JSON as it is: camelCase, dates as ISO 8601 strings, amounts in integer minor units. Enums that can grow (`Payment["cancellationReason"]`, event types) are typed open: handle a value you do not know.

## Edge runtimes and proxies

The SDK uses the web platform only (`fetch`, `AbortSignal`, Web Crypto): the same code runs on Node, Bun, Deno and Cloudflare Workers. Pass `fetch` to route its requests through a proxy, and `appInfo: { name, version, url }` to name your platform in its `User-Agent`. It logs nothing and sends no telemetry.

## License

MIT
