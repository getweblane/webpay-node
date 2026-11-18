import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

/** A course, and the business (instructor) its payments go to. */
export interface Course {
  id: string;
  title: string;
  /** VAT-inclusive, in agorot. */
  price: number;
  /** The instructor's business, `mer_…`: chosen on the page. */
  merchantId: string | null;
}

export type OrderStatus =
  | "pending"
  | "paid"
  | "refunded"
  | "active"
  | "paused"
  | "needs_card"
  | "ended";

/** A course bought, or a membership joined. */
export interface Order {
  id: string;
  kind: "course" | "membership";
  courseId: string | null;
  merchantId: string;
  amount: number;
  status: OrderStatus;
  createdAt: string;
  checkoutSessionId: string | null;
  paymentId: string | null;
  customerId: string | null;
  subscriptionId: string | null;
  refundId: string | null;
  /** A membership's bills paid (`inv_…`), its first included: each once. */
  paidInvoiceIds: string[];
  /** What happened to the order, and which event said so. */
  log: { at: string; eventId: string | null; note: string }[];
}

export interface Data {
  /** When this data file was made: the first catch-up starts here. */
  createdAt: string;
  /** A stable id of this install, for the keys of its one-time setup. */
  installId: string;
  /** The last event the catch-up read: where the next one starts. */
  lastEventId: string | null;
  /** The membership's business and its recurring price, once created. */
  membershipMerchantId: string | null;
  membershipPriceId: string | null;
  courses: Course[];
  orders: Order[];
}

const COURSES: Course[] = [
  {
    id: "guitar",
    title: "Guitar for beginners",
    price: 24900,
    merchantId: null,
  },
  { id: "pottery", title: "Wheel pottery", price: 39000, merchantId: null },
  { id: "hebrew", title: "Spoken Hebrew", price: 18000, merchantId: null },
];

/** The platform's data, in one JSON file: enough for a sample. */
export class Store {
  readonly data: Data;
  readonly path: string;

  constructor(path: string) {
    this.path = path;
    this.data = existsSync(path)
      ? (JSON.parse(readFileSync(path, "utf8")) as Data)
      : {
          createdAt: new Date().toISOString(),
          installId: randomUUID(),
          lastEventId: null,
          membershipMerchantId: null,
          membershipPriceId: null,
          courses: COURSES.map((course) => ({ ...course })),
          orders: [],
        };
    this.save();
  }

  save(): void {
    writeFileSync(this.path, `${JSON.stringify(this.data, null, 2)}\n`);
  }

  order(id: string): Order | undefined {
    return this.data.orders.find((order) => order.id === id);
  }

  /** A new order, pending until a verified event says otherwise. Its id is
   *  random, so its idempotency keys never meet another order's. */
  newOrder(
    fields: Pick<Order, "kind" | "courseId" | "merchantId" | "amount">,
  ): Order {
    const order: Order = {
      id: randomUUID(),
      ...fields,
      status: "pending",
      createdAt: new Date().toISOString(),
      checkoutSessionId: null,
      paymentId: null,
      customerId: null,
      subscriptionId: null,
      refundId: null,
      paidInvoiceIds: [],
      log: [],
    };
    this.data.orders.push(order);
    this.save();
    return order;
  }
}
