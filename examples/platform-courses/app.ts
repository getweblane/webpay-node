import type { Webpay } from "@weblane/webpay-node";
import type {
  IncomingMessage,
  RequestListener,
  ServerResponse,
} from "node:http";
import {
  WebhookSignatureError,
  Webpay as WebpayClient,
  WebpayError,
} from "@weblane/webpay-node";

import type { Order, Store } from "./store.ts";
import { OrderEvents } from "./orders.ts";

export interface AppOptions {
  webpay: Webpay;
  store: Store;
  /** The webhook endpoint's signing secret (`whsec_…`), when webpay can
   *  reach this app; without one, events are caught up instead. */
  webhookSecret?: string;
  /** Where payers come back to: this app's public address. Without one,
   *  the address the browser used (fine on your own machine only). */
  publicUrl?: string;
}

const escape = (value: unknown) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
const shekels = (agorot: number) => `₪${(agorot / 100).toFixed(2)}`;

async function rawBody(request: IncomingMessage): Promise<Uint8Array> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return new Uint8Array(Buffer.concat(chunks));
}
async function form(request: IncomingMessage): Promise<URLSearchParams> {
  return new URLSearchParams(new TextDecoder().decode(await rawBody(request)));
}

function redirect(response: ServerResponse, location: string): void {
  response.writeHead(303, { Location: location }).end();
}
function html(response: ServerResponse, status: number, body: string): void {
  response
    .writeHead(status, { "Content-Type": "text/html; charset=utf-8" })
    .end(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Courses platform</title><style>body{font:15px/1.5 system-ui,sans-serif;max-width:60rem;margin:2rem auto;padding:0 1rem}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ddd;padding:.4rem;text-align:left}form{display:inline}.note{background:#f4f4f4;padding:.6rem 1rem}</style></head><body>${body}</body></html>`,
    );
}

/** The platform: its pages, its calls to webpay and its webhook; and its
 *  events' handler, for the catch-up loop. */
export function createApp(options: AppOptions): {
  listener: RequestListener;
  events: OrderEvents;
} {
  const { webpay, store } = options;
  const events = new OrderEvents(store, webpay);
  const sandbox = webpay.environment === "sandbox";
  const origin = (request: IncomingMessage) =>
    options.publicUrl ?? `http://${request.headers.host ?? ""}`;
  const back = (message: string) => `/?message=${encodeURIComponent(message)}`;

  /** The businesses of the project: the platform's instructors. */
  const instructors = async () =>
    (await webpay.merchants.list({ limit: 100 })).data;

  /** The membership's business and its monthly price, made once: the
   *  project's default business if it has one (a platform has none unless
   *  you chose it), else the first listed. */
  async function membership(): Promise<{
    merchantId: string;
    priceId: string;
  }> {
    const { membershipMerchantId, membershipPriceId } = store.data;
    if (membershipMerchantId && membershipPriceId) {
      return { merchantId: membershipMerchantId, priceId: membershipPriceId };
    }
    const merchants = await instructors();
    const merchant = merchants.find((each) => each.isDefault) ?? merchants[0];
    if (!merchant) throw new Error("The project has no business yet.");
    const key = `membership-${store.data.installId}`;
    const product = await webpay.products.create(
      { name: "Monthly membership", merchantId: merchant.id },
      { idempotencyKey: `${key}-product` },
    );
    const price = await webpay.prices.create(
      {
        productId: product.id,
        merchantId: merchant.id,
        currency: "ILS",
        unitAmount: 4900,
        type: "recurring",
        interval: "month",
        intervalCount: 1,
        taxBehavior: "inclusive",
      },
      { idempotencyKey: `${key}-price` },
    );
    store.data.membershipMerchantId = merchant.id;
    store.data.membershipPriceId = price.id;
    store.save();
    return { merchantId: merchant.id, priceId: price.id };
  }

  async function home(url: URL, response: ServerResponse) {
    const merchants = await instructors();
    // The first run: every course goes to the first business listed until
    // you choose. `merchantId` is always sent, even with one business.
    for (const course of store.data.courses) {
      course.merchantId ??= merchants[0]?.id ?? null;
    }
    store.save();
    const name = (id: string | null) => {
      const merchant = merchants.find((each) => each.id === id);
      return merchant?.displayName ?? merchant?.legalName ?? id ?? "none";
    };
    const message = url.searchParams.get("message");
    const rows = store.data.orders
      .toReversed()
      .map(
        (order) =>
          `<tr><td>${escape(order.kind === "course" ? store.data.courses.find((c) => c.id === order.courseId)?.title : "Membership")}</td><td>${escape(name(order.merchantId))}</td><td>${shekels(order.amount)}</td><td><a href="/orders/${escape(order.id)}">${escape(order.status)}</a></td><td>${actions(order)}</td></tr>`,
      )
      .join("");
    html(
      response,
      200,
      `<h1>Courses platform</h1>
<p>A sample platform on webpay, with a ${sandbox ? "test" : "live"} key.${sandbox ? " Nothing here moves real money." : ""}</p>
${message ? `<p class="note">${escape(message)}</p>` : ""}
<h2>Instructors</h2>
<table><tr><th>Business</th><th>Id</th><th>Can be paid</th><th>Still to do</th></tr>
${merchants.map((merchant) => `<tr><td>${escape(name(merchant.id))}${merchant.isDefault ? " (default)" : ""}</td><td>${escape(merchant.id)}</td><td>${merchant.readiness.ready ? "yes" : "no"}</td><td>${escape(merchant.readiness.currentlyDue.join(", "))}</td></tr>`).join("")}
</table>
<form method="post" action="/instructors"><input name="email" type="email" required placeholder="instructor@example.com"> <button>Add instructor</button></form>
<h2>Courses</h2>
<table>${store.data.courses
        .map(
          (course) =>
            `<tr><td>${escape(course.title)}</td><td>${shekels(course.price)}</td><td><form method="post" action="/courses/${escape(course.id)}/instructor"><select name="merchantId">${merchants.map((merchant) => `<option value="${escape(merchant.id)}"${merchant.id === course.merchantId ? " selected" : ""}>${escape(name(merchant.id))}</option>`).join("")}</select> <button>Set instructor</button></form></td><td><form method="post" action="/courses/${escape(course.id)}/buy"><button>Buy</button></form></td></tr>`,
        )
        .join("")}</table>
<h2>Membership</h2>
<form method="post" action="/membership"><input name="name" required placeholder="Your name"> <input name="email" type="email" required placeholder="you@example.com"> <button>Join for ₪49.00 a month</button></form>
<h2>Orders</h2>
${options.webhookSecret ? "" : `<p><form method="post" action="/sync"><button>Check for new events</button></form> No webhook secret is set, so this app reads its events with <code>events.catchUp</code>, every few seconds and on this button.</p>`}
<table><tr><th>What</th><th>Paid to</th><th>Amount</th><th>Status</th><th></th></tr>${rows}</table>`,
    );
  }

  function actions(order: Order): string {
    const button = (path: string, label: string) =>
      `<form method="post" action="/orders/${escape(order.id)}/${path}"><button>${label}</button></form> `;
    let out = "";
    if (sandbox && order.status === "pending" && order.checkoutSessionId) {
      out += button("simulate", "Simulate payment");
    }
    if (order.kind === "course" && order.status === "paid") {
      out += button("refund", "Refund");
    }
    if (order.paymentId) {
      out += `<a href="/orders/${escape(order.id)}/document">Tax document</a> `;
    }
    if (order.customerId && order.status !== "pending") {
      out += button("portal", "Billing portal");
    }
    return out;
  }

  async function checkout(
    request: IncomingMessage,
    response: ServerResponse,
    order: Order,
    session: Parameters<Webpay["checkout"]["sessions"]["create"]>[0],
  ) {
    const created = await webpay.checkout.sessions.create(
      {
        ...session,
        // Always name the business: once a second one is enrolled, a
        // request without it is refused (400 merchant_required).
        merchantId: order.merchantId,
        currency: "ILS",
        metadata: { orderId: order.id },
        successUrl: `${origin(request)}/orders/${order.id}`,
        cancelUrl: `${origin(request)}/`,
      },
      // One key per order: a retry of this call is the same session.
      { idempotencyKey: `order-${order.id}` },
    );
    order.checkoutSessionId = created.id;
    store.save();
    if (created.url) redirect(response, created.url);
    else redirect(response, back("The session has no page."));
  }

  async function route(request: IncomingMessage, response: ServerResponse) {
    const url = new URL(request.url ?? "/", "http://app.invalid");
    const parts = url.pathname.split("/").filter(Boolean);
    const post = request.method === "POST";

    if (!post && url.pathname === "/") return home(url, response);

    if (post && url.pathname === "/webhooks") {
      if (!options.webhookSecret)
        return html(response, 404, "No webhook here.");
      try {
        const event = await WebpayClient.webhooks.constructEvent(
          await rawBody(request),
          request.headers["x-webhook-signature"] as string | undefined,
          options.webhookSecret,
          // The key's environment: an event of the other one is refused,
          // and the local development secret works only in the sandbox.
          { expectedEnvironment: webpay.environment },
        );
        await events.handle(event);
        return response.writeHead(204).end();
      } catch (error) {
        if (error instanceof WebhookSignatureError) {
          return response.writeHead(400).end("invalid signature");
        }
        throw error;
      }
    }

    if (post && url.pathname === "/sync") {
      const count = await events.catchUp();
      return redirect(response, back(`${count} new event(s) handled.`));
    }

    if (post && url.pathname === "/instructors") {
      const email = (await form(request)).get("email") ?? "";
      try {
        const merchant = await webpay.merchants.create({ email });
        const link = await webpay.merchants.createOnboardingLink(merchant.id, {
          returnUrl: `${origin(request)}/`,
        });
        return redirect(response, link.url);
      } catch (error) {
        if (error instanceof WebpayError && error.code === "live_only") {
          return redirect(
            response,
            back(
              "A test key cannot create a business (403 live_only): that takes a live key. In the sandbox, invite the instructor from the dashboard (Businesses, Invite a business). Once they accept, they are listed here.",
            ),
          );
        }
        throw error;
      }
    }

    if (post && parts[0] === "courses" && parts[1]) {
      const course = store.data.courses.find((each) => each.id === parts[1]);
      if (!course) return html(response, 404, "No such course.");
      if (parts[2] === "instructor") {
        course.merchantId = (await form(request)).get("merchantId");
        store.save();
        return redirect(response, back(`${course.title}: instructor set.`));
      }
      if (parts[2] === "buy") {
        if (!course.merchantId) {
          return redirect(
            response,
            back("Choose the course's instructor first."),
          );
        }
        const order = store.newOrder({
          kind: "course",
          courseId: course.id,
          merchantId: course.merchantId,
          amount: course.price,
        });
        return checkout(request, response, order, {
          name: course.title,
          description: "A course seat",
          currency: "ILS",
          items: [
            {
              name: course.title,
              unitPrice: course.price,
              taxBehavior: "inclusive",
            },
          ],
        });
      }
    }

    if (post && url.pathname === "/membership") {
      const fields = await form(request);
      const { merchantId, priceId } = await membership();
      const order = store.newOrder({
        kind: "membership",
        courseId: null,
        merchantId,
        amount: 4900,
      });
      const customer = await webpay.customers.create(
        { name: fields.get("name") ?? "", email: fields.get("email") ?? "" },
        { idempotencyKey: `customer-${order.id}` },
      );
      order.customerId = customer.id;
      store.save();
      // A subscription is a session in `subscription` mode, for a customer,
      // with a recurring price.
      return checkout(request, response, order, {
        mode: "subscription",
        customerId: customer.id,
        name: "Monthly membership",
        description: "Every course, every month",
        currency: "ILS",
        items: [{ priceId }],
      });
    }

    if (parts[0] === "orders" && parts[1]) {
      const order = store.order(parts[1]);
      if (!order) return html(response, 404, "No such order.");

      // The payer's redirect after checkout: it shows the order, and never
      // changes it. Only a verified event does.
      if (!post && parts.length === 2) {
        const waiting = order.status === "pending";
        return html(
          response,
          200,
          `${waiting ? '<meta http-equiv="refresh" content="3">' : ""}<h1>${waiting ? "Confirming your payment…" : escape(order.status)}</h1><p><a href="/">Back</a></p><ul>${order.log.map((entry) => `<li>${escape(entry.at)}: ${escape(entry.note)}</li>`).join("")}</ul>`,
        );
      }

      if (!post && parts[2] === "document" && order.paymentId) {
        const documents = await webpay.taxDocuments.list({
          paymentId: order.paymentId,
        });
        const document = documents.data[0];
        if (!document)
          return redirect(response, back("The document is not issued yet."));
        const pdf = await webpay.taxDocuments.retrievePdf(document.id);
        response.writeHead(200, { "Content-Type": "application/pdf" });
        return response.end(new Uint8Array(await pdf.arrayBuffer()));
      }

      if (
        post &&
        parts[2] === "simulate" &&
        sandbox &&
        order.checkoutSessionId
      ) {
        await webpay.sandbox.checkoutSessions.simulate(
          order.checkoutSessionId,
          {
            outcome: "succeeded",
          },
        );
        return redirect(
          response,
          back(
            "Paid in the sandbox. The order turns paid when its event arrives.",
          ),
        );
      }

      if (post && parts[2] === "refund" && order.paymentId) {
        // The key is the order's: a second click, a retry or a restart asks
        // for the same refund, never another.
        const refund = await webpay.refunds.create(
          { paymentId: order.paymentId, reason: "requested_by_customer" },
          { idempotencyKey: `refund-${order.id}` },
        );
        order.refundId = refund.id;
        if (refund.status === "succeeded") order.status = "refunded";
        store.save();
        return redirect(
          response,
          back(`Refund ${refund.id}: ${refund.status}.`),
        );
      }

      if (post && parts[2] === "portal" && order.customerId) {
        const portal = await webpay.billingPortal.sessions.create({
          customerId: order.customerId,
          returnUrl: `${origin(request)}/`,
        });
        return redirect(response, portal.url);
      }
    }

    html(response, 404, "Not found.");
  }

  const listener: RequestListener = (request, response) => {
    route(request, response).catch((error: unknown) => {
      console.error(error);
      const message =
        error instanceof WebpayError
          ? `webpay answered ${error.code}: ${error.message}`
          : "Something went wrong.";
      if (!response.headersSent)
        html(
          response,
          500,
          `<p>${escape(message)}</p><p><a href="/">Back</a></p>`,
        );
    });
  };
  return { listener, events };
}
