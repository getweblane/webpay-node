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
  items: [
    {
      name: "Course seat",
      unitPrice: 10000,
      taxBehavior: "inclusive",
    },
  ],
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

Answer `2xx` only once the verified event is stored for good: insert it into an inbox table, unique on the event `id`, and commit, then answer. A worker processes the stored events afterwards, each once, and marks each one processed in the same transaction as its effect. webpay stops retrying a delivery once it is answered `2xx`, so an answer sent before the event is stored can drop the event, if your server stops in between.

With Express, take the raw body for the webhook route only:

```ts
import { WebhookSignatureError, Webpay } from "@weblane/webpay-node";
import express from "express";

const app = express();
const webpay = new Webpay(process.env.WEBPAY_SECRET_KEY!);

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
        { expectedEnvironment: webpay.environment },
      );
    } catch (error) {
      if (error instanceof WebhookSignatureError) {
        return res.status(400).send("invalid signature");
      }
      throw error;
    }
    // Commit it to your inbox (unique on its id; an event already stored
    // is a success too), then answer. Your worker processes it afterwards.
    await inbox.insert(event.id, req.body.toString("utf8"));
    res.sendStatus(204);
  },
);
```

In a fetch-style handler (Next.js route handlers, Bun, Deno, Workers, Hono), with `node:sqlite` standing for your database, and the worker that processes the inbox:

<!-- snippet: webhook-handler -->

```ts
/** The inbox: one row per event id, written before the answer. A row that
 *  failed keeps its count of failures and the last one. The version moves
 *  with every event the worker applies. */
export const INBOX_TABLE = `CREATE TABLE IF NOT EXISTS webpay_inbox (
  event_id TEXT PRIMARY KEY,
  body TEXT NOT NULL,
  processed_at TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT
);
CREATE TABLE IF NOT EXISTS webpay_inbox_version (n INTEGER NOT NULL);
INSERT INTO webpay_inbox_version SELECT 0
  WHERE NOT EXISTS (SELECT 1 FROM webpay_inbox_version)`;

export async function handleWebhook(
  request: Request,
  secret: string, // the endpoint's signing secret, whsec_…
  webpay: Webpay,
  db: DatabaseSync,
): Promise<Response> {
  // The raw bytes: a signature covers them exactly, never `request.json()`.
  const body = new Uint8Array(await request.arrayBuffer());
  let event;
  try {
    event = await Webpay.webhooks.constructEvent(
      body,
      request.headers.get("X-Webhook-Signature"),
      secret,
      // An event of the other environment is refused, and the local
      // development secret (whsec_local_…) works only in the sandbox.
      { expectedEnvironment: webpay.environment },
    );
  } catch (error) {
    if (error instanceof WebhookSignatureError) {
      return new Response("invalid signature", { status: 400 });
    }
    throw error;
  }
  // Store it, committed, before you answer. An event already stored (a
  // second delivery) is a success too. Nothing else runs before the 2xx.
  db.prepare(
    "INSERT INTO webpay_inbox (event_id, body) VALUES (?, ?) ON CONFLICT (event_id) DO NOTHING",
  ).run(event.id, new TextDecoder().decode(body));
  return new Response(null, { status: 204 });
}

/**
 * The worker: each stored event once, oldest first. `decide` reads what it
 * needs from the API first; the writes it returns and the row's mark commit
 * in one transaction, so a crash leaves the event to process again, never
 * done twice. Two workers may overlap: an older read is never applied
 * over a newer one. A row that fails is recorded and left for the next run,
 * and the next row goes on: it answers the rows that failed this run.
 */
export async function processInbox(
  db: DatabaseSync,
  decide: (event: WebpayEvent) => Promise<(db: DatabaseSync) => void>,
): Promise<{ eventId: string; attempts: number; error: string }[]> {
  const rows = db
    .prepare(
      "SELECT event_id, body FROM webpay_inbox WHERE processed_at IS NULL ORDER BY rowid",
    )
    .all() as { event_id: string; body: string }[];
  const version = () =>
    (db.prepare("SELECT n FROM webpay_inbox_version").get() as { n: number }).n;
  const failed = [];
  for (const row of rows) {
    try {
      for (;;) {
        const seen = version();
        const apply = await decide(JSON.parse(row.body) as WebpayEvent);
        db.exec("BEGIN IMMEDIATE");
        try {
          // Another event was applied since this one's read, and may be
          // newer than what it read: read again, never apply the older.
          if (version() !== seen) {
            db.exec("ROLLBACK");
            continue;
          }
          const claimed = db
            .prepare(
              "UPDATE webpay_inbox SET processed_at = ? WHERE event_id = ? AND processed_at IS NULL",
            )
            .run(new Date().toISOString(), row.event_id);
          // Another worker processed it meanwhile: nothing to do.
          if (claimed.changes === 1) {
            apply(db);
            db.exec("UPDATE webpay_inbox_version SET n = n + 1");
          }
          db.exec("COMMIT");
          break;
        } catch (error) {
          db.exec("ROLLBACK");
          throw error;
        }
      }
    } catch (caught) {
      const error = caught instanceof Error ? caught.message : String(caught);
      const { attempts } = db
        .prepare(
          "UPDATE webpay_inbox SET attempts = attempts + 1, last_error = ? WHERE event_id = ? RETURNING attempts",
        )
        .get(error, row.event_id) as { attempts: number };
      failed.push({ eventId: row.event_id, attempts, error });
    }
  }
  return failed;
}
```

What the worker does with a stored event: it fulfils only a processed `payment.completed`, decides what was paid by its invoice's `billingReason`, never makes a renewal a new order, gives access by the subscription as read, and never charges again a payment whose capture was reconciled. The [integration guide](https://payments-docs.weblane.co.il/docs/integration-guide) has the order of the work and every rule: read it before you write payment code.

<!-- snippet: fulfil-payment -->

```ts
/** The app's own records, written in the worker's transaction. */
export interface Orders {
  /** A one-off order or a paid signup: fulfil the order the payment names,
   *  by its `checkoutSessionId` or its `metadata`. */
  markPaid(payment: Payment): void;
  /** The customer's access, as `accessOf` decides it. */
  setAccess(subscriptionId: string, access: Access): void;
  /** A bill of the app's own, paid. */
  markBillPaid(invoiceId: string): void;
  /** Money may have moved: nothing fulfilled, nothing charged again. */
  flagForSupport(paymentId: string): void;
  /** Unknown: nothing done; the developer is told. */
  report(what: string): void;
}

/** Until when the customer has access (`null`: no end set), or none. */
export type Access = { until: string | null } | "none";

/** Access by the subscription's `status`: the developer's policy, written
 *  down (R8). `undefined`: a status added after this code, unknown. */
export function accessOf(subscription: Subscription): Access | undefined {
  switch (subscription.status) {
    case "trialing":
    case "active":
    case "past_due": // the developer's choice: kept here
      return { until: null };
    case "suspended":
      // What was paid stays paid: access until `paidThrough`. A signup paid
      // without a saved card starts here; the customer adds a card in the
      // billing portal.
      return subscription.paidThrough === null
        ? "none"
        : { until: subscription.paidThrough };
    case "paused":
    case "cancelled":
      return "none";
    default:
      return undefined;
  }
}

function setAccess(orders: Orders, subscription: Subscription): void {
  const access = accessOf(subscription);
  // Unknown: the last known access stays, and the developer is told.
  if (access === undefined) {
    orders.report(`${subscription.id}: status ${subscription.status}`);
  } else orders.setAccess(subscription.id, access);
}

export async function fulfilPayment(
  event: WebpayEvent,
  webpay: Webpay,
): Promise<(orders: Orders) => void> {
  // A type added after your SDK version: stored, acknowledged, nothing done.
  if (!Webpay.webhooks.isKnownEvent(event)) return () => undefined;
  if (event.type === "payment.completed") {
    // Read it first: events come late, twice and out of order.
    const payment = await webpay.payments.retrieve(event.data.paymentId);
    // What it paid is its invoice's, never its `kind`.
    if (payment.invoiceId === null) {
      return (orders) => orders.markPaid(payment);
    }
    const invoice = await webpay.invoices.retrieve(payment.invoiceId);
    const reason = invoice.billingReason;
    switch (reason) {
      case "subscription_create": // a paid signup: an order, and access
      case "subscription_cycle": // a renewal: access, never a new order
        break;
      case "manual": // a bill of your own, paid
        return (orders) => orders.markBillPaid(invoice.id);
      case "subscription_trial": // a trial's invoice of nothing
        return () => undefined;
      default: // unknown: fulfil nothing, never a new order
        return (orders) =>
          orders.report(`${invoice.id}: billingReason ${reason}`);
    }
    if (invoice.subscriptionId === null) {
      return (orders) =>
        orders.report(`${invoice.id}: ${reason}, no subscription`);
    }
    // Its subscription can start `suspended`: read it.
    const subscription = await webpay.subscriptions.retrieve(
      invoice.subscriptionId,
    );
    return (orders) => {
      if (reason === "subscription_create") orders.markPaid(payment);
      setAccess(orders, subscription);
    };
  }
  if (event.type === "payment.failed") {
    const payment = await webpay.payments.retrieve(event.data.paymentId);
    if (payment.lastPaymentError?.code === "capture_reconciled") {
      // The card may have been charged: never charge again.
      return (orders) => orders.flagForSupport(payment.id);
    }
    return () => undefined; // a decline: the order stays unpaid
  }
  if (
    event.type === "subscription.created" ||
    event.type === "subscription.updated" ||
    event.type === "subscription.cancelled"
  ) {
    // A trial, a failed renewal, a pause, an end: access follows the
    // subscription as it is now, never the order events arrive in.
    const subscription = await webpay.subscriptions.retrieve(
      event.data.subscriptionId,
    );
    return (orders) => setAccess(orders, subscription);
  }
  return () => undefined;
}

/**
 * The glue: the inbox's worker, deciding with `fulfilPayment` and writing
 * your orders in its transaction. Run it after each delivery, at start-up
 * and on a timer (`setInterval(run, 60_000)`): a row that failed is tried
 * again on the next run, and one that keeps failing is reported, once.
 */
export function inboxWorker(
  db: DatabaseSync,
  webpay: Webpay,
  ordersIn: (db: DatabaseSync) => Orders,
): () => Promise<void> {
  return async () => {
    const failed = await processInbox(db, async (event) => {
      const apply = await fulfilPayment(event, webpay);
      return (tx) => apply(ordersIn(tx));
    });
    for (const { eventId, attempts, error } of failed) {
      if (attempts === 5) {
        ordersIn(db).report(`inbox ${eventId}: failed 5 times: ${error}`);
      }
    }
  };
}
```

A signature more than 300 seconds old (or ahead) is refused (`tolerance` changes it). During a secret rotation a delivery carries two signatures; either verifies. To test your handler, sign a body yourself with `Webpay.webhooks.generateTestHeader({ payload, secret })`.

Pass `expectedEnvironment`, the environment the handler serves (`webpay.environment`, from your API key): a verified event of the other environment is refused as `WebhookSignatureError` with `reason: "environment_mismatch"`. The local development secret (`whsec_local_…`), which signs sandbox events forwarded to your own machine, is refused (a `TypeError`) unless `expectedEnvironment` is `"sandbox"`: a production server set up with it by mistake refuses every delivery instead of accepting events signed on a developer's machine.

## Idempotency and retries

Every `POST` is sent with an `Idempotency-Key`, and the SDK retries a call that got no answer (a timeout, a reset) or an answer that says `webpay-should-retry: true`, twice by default, with the same key and the same body: the API replays the outcome and never runs a request twice. A `500` is not retried: read the object before you decide. Four calls are never retried, because the API does not deduplicate them: `invoices.send` sends one email on each call, `merchants.createOnboardingLink` mints a new link and voids the earlier one on each call and, in the sandbox, `webhookEndpoints.sendTestEvent` sends a new test event on each call and `subscriptions.renew` renews on each call.

The SDK makes a random key per call. Give your own when the same business intent must be recognised after a crash or a restart: a key derived from your order, say. Three calls **require** your own key, because the API refuses them without one: `payments.create`, which charges a saved card with the customer away, `refunds.create`, and `invoices.pay`, which records money received outside webpay on an invoice and issues its receipt (a new key for each payment received). A refund:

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

Every method takes request options last: `{ idempotencyKey, timeout, maxNetworkRetries, apiVersion, signal }`. The client takes the same defaults: `new Webpay(key, { timeout: 80_000, maxNetworkRetries: 2 })`. A `retry-after` of up to 60 seconds is waited out; a longer one fails the call at once. A `429` carries its wait in `retryAfterSeconds` and the limit that refused it in `rateLimitedReason`; one whose `rateLimitedReason` is `card_velocity` (one card's caps, on `payments.create`) is never retried: the next try needs the payer, another card or a later time.

Every answer has a non-enumerable `lastResponse`: `requestId` (quote it to support), `statusCode`, `apiVersion`, `idempotentReplayed` and the rate-limit headers.

## Calls without a method, and hooks

`webpay.rawRequest(method, path, params?, options?)` calls an operation added to the API after your SDK version: `"GET"` sends `params` as the query, `"POST"` as the JSON body, with the same key, errors and `lastResponse` as a generated method.

```ts
const payment = await webpay.rawRequest("GET", `/v1/payments/${paymentId}`);
```

The path is from `/v1` (an absolute URL is taken only on the client's own API); the query goes in `params`. Anything else is refused before it is sent: another origin, `..` or `.` segments (also percent-encoded), encoded slashes, a query string in the path, a path not under `/v1/`. A `POST` is repeated only when it is a `POST` this SDK version knows the API deduplicates by its key; any other `POST`, an operation added later among them, is sent once, whatever `maxNetworkRetries` says. A `POST` whose generated method needs your own key (`/v1/refunds`, say) needs it here too. On a `POST` this SDK version does not know, pass your own `idempotencyKey`: if its outcome is unknown, read the object before you repeat it with that key.

`webpay.on("request" | "response", hook)` calls `hook` before and after each attempt of every call, retries included: `{ method, path, attempt }`, and after it `statusCode` (none when no answer came), `requestId` and `elapsedMs`. `path` has no query string; a hook is never told a body, a header, the key or an idempotency key. An error a hook throws or rejects is ignored: it never changes the call. `webpay.off` removes a hook.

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
