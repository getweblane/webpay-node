# A courses platform on webpay

A small platform that sells courses for its instructors: each course is paid to its own instructor's business, with a test key in the sandbox. It also sells a monthly membership. One file per concern, no framework, one dependency: the webpay Node SDK.

- `server.ts` starts it.
- `app.ts` has the pages and every call to webpay.
- `orders.ts` changes an order, and only when a verified event says so.
- `store.ts` keeps the platform's data in `data.json`.

## Run it

You need Node 22.18 or later (it runs the TypeScript as it is) and a test key, `wlp_test_…`, from the webpay dashboard (Developers, API keys). In this folder, once the SDK release is on npm:

```sh
npm install
WEBPAY_SECRET_KEY=wlp_test_… npm start
```

Then open port 3000 of this machine in your browser. `PORT` changes the port.

## What it shows

- **Instructors are businesses.** The page lists the project's businesses (`merchants.list`) and whether each can be paid now (`readiness`). Each course has an instructor, and its checkout session names that business with `merchantId`.
- **Name the business on every payment.** On the first run your project has one business, yours, and every course is paid to it. The sample still sends `merchantId`. Once a second business is enrolled, the project is a platform, and a session that names no business is refused (`400 merchant_required`) unless you chose the project's default business yourself.
- **Adding an instructor.** With a test key, "Add instructor" answers `403 live_only`: a business is created with a live key only. In the sandbox, invite the instructor in the dashboard (Businesses, Invite a business); once they accept, they are listed here. With a live key, the sample creates the business (`merchants.create`) and sends its person to a one-time onboarding link (`merchants.createOnboardingLink`), whose return address must be on your project's registered return origins (the dashboard's developer settings).
- **Paid means an event said so.** An order turns paid only on `checkout.session.completed` with `paymentStatus: "paid"`, found by the order id the session carries in its `metadata`. The payer's return to the success page shows "Confirming your payment…" and changes nothing.
- **Events twice, late or out of order.** Events come from your webhook endpoint, verified with `Webpay.webhooks.constructEvent` on the raw body, or from `events.catchUp`, and either can bring one again, late, or before an event that happened earlier: a subscription's first bill is paid before its checkout completes. So each change is keyed by the object it is about, not by the event: an order is paid once, a bill counted once by its invoice id, and a membership takes its subscription's status as webpay reads it when an event about it arrives.
- **Refunds under the order's key.** A refund is created with `refund-<order id>` as its idempotency key: a second click, a retry or a restart gets the same refund, never another.
- **A membership is a subscription.** It is a checkout session with `mode: "subscription"`, a customer and a recurring price. Its checkout's event links it to its subscription, and the sample then reads the subscription and its paid bills: a bill paid or a cancellation before the link is not lost. Its status follows the subscription's (`suspended`, no card to renew on, shows as needing a card), and a cancelled membership stays ended. Each later bill paid (`invoice.paid`) is counted once, by its invoice id. Your customer manages it in the billing portal (`billingPortal.sessions.create`).
- **The tax document.** A paid order links to its tax document's PDF (`taxDocuments.list`, `retrievePdf`).
- **The sandbox.** "Simulate payment" plays the payer (`sandbox.checkoutSessions.simulate`), so you can see an order go from pending to paid.

webpay does not send the payer a notice of a trial ending, an upcoming or failed renewal, an expiring card, or a cancellation. Your platform, or the business itself, owes any such notice the law or its terms require. The events mark each moment.

## Events: webhook or catch-up

webpay cannot deliver webhooks to your own machine, so without `WEBPAY_WEBHOOK_SECRET` the sample reads its events with `events.catchUp` every five seconds (and on "Check for new events"), from the last event it read.

Deployed at a public address, add a webhook endpoint in the dashboard for `<your address>/webhooks`, then start the sample with its signing secret:

```sh
WEBPAY_SECRET_KEY=wlp_test_… WEBPAY_WEBHOOK_SECRET=whsec_… PUBLIC_URL=https://courses.example.com npm start
```

`PUBLIC_URL` is where payers come back to after checkout. Without it the sample uses the address your browser used, which is right on your own machine only.
