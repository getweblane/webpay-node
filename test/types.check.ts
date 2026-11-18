// Type-level checks, run by `tsc --noEmit` (the typecheck task), not by
// vitest: an `@ts-expect-error` that stops erroring fails the typecheck.

import type { Payment, WebpayEvent } from "../src/index.ts";
import { Webpay } from "../src/index.ts";

declare const webpay: Webpay;

export async function refundsNeedTheCallersKey(): Promise<void> {
  // R-S15 (M15): no refund without the caller's own idempotency key.
  // @ts-expect-error the options, with idempotencyKey, are required
  await webpay.refunds.create({ paymentId: "pay_1" });
  // @ts-expect-error idempotencyKey is required
  await webpay.refunds.create({ paymentId: "pay_1" }, {});
  await webpay.refunds.create(
    { paymentId: "pay_1" },
    { idempotencyKey: "refund-order-1001" },
  );
  // Every other POST takes an optional key.
  await webpay.checkout.sessions.create({
    name: "Order 1001",
    description: "One course seat",
    currency: "ILS",
    items: [{ name: "Seat", unitPrice: 10000 }],
  });
}

export function eventsNarrowOnType(event: WebpayEvent): string {
  if (!Webpay.webhooks.isKnownEvent(event)) {
    // A type added after this version.
    const type: string = event.type;
    return type;
  }
  switch (event.type) {
    case "payment.completed":
      // Narrowed: the known event's data.
      return event.data.paymentId;
    case "refund.failed":
      return event.data.refundId;
    default:
      return event.type;
  }
}

export function openEnumsTakeNewValues(payment: Payment): void {
  // Open: a value added later is a string, and the known ones autocomplete.
  const reason: Payment["cancellationReason"] = "a_reason_added_later";
  // Closed: the payment's status is never anything else.
  // @ts-expect-error a closed enum
  const status: Payment["status"] = "a_status_added_later";
  void reason;
  void status;
  void payment;
}

export async function listsAreAsyncIterable(): Promise<void> {
  for await (const payment of webpay.payments.list({ limit: 100 })) {
    const id: string = payment.id;
    void id;
  }
  const page = await webpay.payments.list();
  const more: boolean = page.hasMore;
  void more;
}
