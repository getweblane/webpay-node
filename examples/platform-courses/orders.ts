import type { Event, Webpay, WebpayEvent } from "@weblane/webpay-node";

import type { Order, OrderStatus, Store } from "./store.ts";

/**
 * The one place an order changes because of money: a verified event, read
 * from a signed webhook delivery or from `events.catchUp`, never from the
 * payer's redirect or a query parameter.
 *
 * Events can come twice, late or out of order (a webhook is retried; a
 * subscription's first bill is paid before its checkout completes). So each
 * change is keyed by the object it is about, not by the event: an order is
 * paid once, a bill counted once by its invoice id, and a membership takes
 * its subscription's status as webpay reads it now.
 */

/** A string field of an event's data, or `null`. */
const text = (value: unknown): string | null =>
  typeof value === "string" ? value : null;

/** A membership's status, from its subscription's; `null` for a status
 *  added after this sample (the order is left as it is). */
function membershipStatus(status: string): OrderStatus | null {
  switch (status) {
    case "active":
    case "trialing":
    case "past_due": // a renewal declined and being retried: still a member
      return "active";
    case "paused":
      return "paused";
    case "suspended": // no card to renew on
      return "needs_card";
    case "cancelled":
      return "ended";
    default:
      return null;
  }
}

export class OrderEvents {
  readonly #store: Store;
  readonly #webpay: Webpay;
  /** One event at a time: a webhook and a catch-up can bring the same one
   *  together. */
  #queue: Promise<unknown> = Promise.resolve();

  constructor(store: Store, webpay: Webpay) {
    this.#store = store;
    this.#webpay = webpay;
  }

  /** Applies `event`; `false` when it changed nothing (a repeat, say). */
  handle(event: WebpayEvent | Event): Promise<boolean> {
    const next = this.#queue.then(async () => {
      const changed = await this.#apply(
        event.id,
        event.type,
        event.data as Record<string, unknown>,
      );
      if (changed) this.#store.save();
      return changed;
    });
    this.#queue = next.catch(() => undefined);
    return next;
  }

  /**
   * Every event since the last one read, oldest first: what a platform that
   * cannot receive webhooks (on your own machine) does instead. The first
   * run starts from when the data file was made.
   */
  async catchUp(): Promise<number> {
    const { data } = this.#store;
    const from =
      data.lastEventId === null
        ? { since: new Date(data.createdAt) }
        : { after: data.lastEventId };
    let changed = 0;
    for await (const event of this.#webpay.events.catchUp(from)) {
      if (await this.handle(event)) changed += 1;
      data.lastEventId = event.id;
      this.#store.save();
    }
    return changed;
  }

  async #apply(
    eventId: string,
    type: string,
    body: Record<string, unknown>,
  ): Promise<boolean> {
    const note = (order: Order, what: string) =>
      order.log.push({ at: new Date().toISOString(), eventId, note: what });
    const ofSubscription = (id: string | null) =>
      this.#store.data.orders.find(
        (order) => order.subscriptionId !== null && order.subscriptionId === id,
      );

    if (type === "checkout.session.completed") {
      const metadata = body.metadata as Record<string, unknown> | undefined;
      const order = this.#store.order(text(metadata?.orderId) ?? "");
      if (!order || order.status !== "pending") return false;
      const paymentStatus = text(body.paymentStatus);
      if (paymentStatus === "no_payment_required") {
        // This sample sells no trial, so no session should end this way.
        console.warn(`order ${order.id}: completed with no payment`);
        return false;
      }
      if (paymentStatus !== "paid") return false;
      order.paymentId = text(body.paymentId);
      if (order.kind === "course") {
        order.status = "paid";
        note(order, "paid");
        return true;
      }
      // A membership, now linked to its subscription. Its first bill may
      // have been paid, or the subscription cancelled, before this event:
      // read both as they are now.
      order.subscriptionId = text(body.subscriptionId);
      const paid = await this.#webpay.invoices
        .list({ subscriptionId: order.subscriptionId ?? "", status: "paid" })
        .toArray({ max: 100 });
      order.paidInvoiceIds = paid.map((invoice) => invoice.id);
      await this.#refresh(order, note);
      return true;
    }

    if (type === "invoice.paid") {
      // A bill of a membership not linked yet is read when it links.
      const order = ofSubscription(text(body.subscriptionId));
      const invoiceId = text(body.invoiceId);
      if (!order || !invoiceId || order.paidInvoiceIds.includes(invoiceId)) {
        return false;
      }
      order.paidInvoiceIds.push(invoiceId);
      note(order, `bill paid, through ${text(body.periodEnd) ?? "?"}`);
      return true;
    }

    if (type.startsWith("subscription.")) {
      const order = ofSubscription(text(body.subscriptionId));
      return order ? this.#refresh(order, note) : false;
    }

    if (type === "payment.refunded") {
      const order = this.#store.data.orders.find(
        (each) =>
          each.paymentId !== null && each.paymentId === text(body.paymentId),
      );
      if (!order || order.status === "refunded") return false;
      order.status = "refunded";
      note(order, "refunded");
      return true;
    }
    return false;
  }

  /** A membership's status from its subscription as webpay reads it now:
   *  events can come in any order, the read cannot. An ended one stays
   *  ended. */
  async #refresh(
    order: Order,
    note: (order: Order, what: string) => void,
  ): Promise<boolean> {
    if (order.status === "ended") return false;
    const subscription = await this.#webpay.subscriptions.retrieve(
      order.subscriptionId ?? "",
    );
    const status = membershipStatus(subscription.status);
    if (status === null || status === order.status) return false;
    order.status = status;
    note(order, `membership ${status} (subscription ${subscription.status})`);
    return true;
  }
}
