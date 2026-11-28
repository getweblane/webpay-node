// GENERATED from the webpay API's OpenAPI document (spec/openapi.json).
// Do not edit.

/**
 * The API version this SDK is generated for: every request sends it as `webpay-version` unless the client or the call names another.
 */
export const API_VERSION = "2026-10-15";

/** The published API versions. */
export type ApiVersion = "2026-10-15";

/** The error object's `type`. */
export type ErrorType =
  | "invalid_request_error"
  | "authentication_error"
  | "permission_error"
  | "idempotency_error"
  | "rate_limit_error"
  | "card_error"
  | "provider_error"
  | "api_error";

/**
 * The error codes this version knows. New codes may be added: type a code as `ErrorCode | (string & {})`.
 */
export type ErrorCode =
  | "parameter_missing"
  | "parameter_invalid"
  | "parameter_unknown"
  | "id_invalid"
  | "cursor_invalid"
  | "api_version_invalid"
  | "resource_missing"
  | "request_too_large"
  | "content_type_unsupported"
  | "merchant_required"
  | "return_url_not_registered"
  | "duplicate_price"
  | "price_type_mismatch"
  | "recurring_price_invalid"
  | "recurring_interval_mismatch"
  | "recurring_manual_capture"
  | "recurring_requires_customer"
  | "currency_mismatch"
  | "unsupported_currency"
  | "nonpositive_total"
  | "amount_too_large"
  | "invalid_metadata"
  | "merchant_not_enrolled"
  | "terminal_not_configured"
  | "price_unavailable"
  | "tax_profile_missing"
  | "merchant_not_ready"
  | "terminal_not_recurring_ready"
  | "customer_changed"
  | "mode_unsupported"
  | "subscription_requires_recurring"
  | "trial_period_invalid"
  | "trial_requires_subscription_mode"
  | "trial_requires_recurring_only"
  | "trial_capture_method"
  | "trial_requires_customer"
  | "source_unsupported"
  | "session_not_found"
  | "session_not_open"
  | "session_has_money"
  | "session_expiry_pending"
  | "recurring_requires_subscription_mode"
  | "save_requires_customer"
  | "feature_not_enabled"
  | "payment_method_in_use"
  | "payment_method_detached"
  | "payment_method_expired"
  | "payment_method_merchant_mismatch"
  | "payment_method_not_authorized_off_session"
  | "payment_method_in_flight"
  | "subscription_billing_in_progress"
  | "period_end_unavailable"
  | "pause_scheduled"
  | "subscription_not_scheduled"
  | "cancelled_by_customer"
  | "invoice_managed_by_subscription"
  | "invoice_not_editable"
  | "invoice_status_invalid"
  | "invoice_has_payments"
  | "payment_in_progress"
  | "document_pending"
  | "allocation_unresolved"
  | "partial_payment_not_allowed"
  | "invoice_repriced"
  | "customer_address_required"
  | "balance_changed"
  | "no_recipient_email"
  | "document_not_deliverable"
  | "payment_not_authorized"
  | "duplicate_modification"
  | "empty_modification"
  | "item_not_found"
  | "split_too_large"
  | "authorization_missing"
  | "payment_not_capturable"
  | "capture_conflict"
  | "capture_in_progress"
  | "exceeds_authorized_amount"
  | "payment_not_cancellable"
  | "cancel_conflict"
  | "status_changed"
  | "merchant_configuration_invalid"
  | "invalid_amount"
  | "partial_unsupported_currency"
  | "not_refundable"
  | "nothing_to_refund"
  | "no_charge"
  | "refund_in_progress"
  | "source_document_held"
  | "source_document_cancelled"
  | "source_document_reverse_charged"
  | "source_document_unmirrorable"
  | "allocation_pending"
  | "held_decision_unresolved"
  | "issuer_changed"
  | "documents_issued_outside_webpay"
  | "capture_context_missing"
  | "refund_reconciliation_needed"
  | "refund_limit_reached"
  | "link_items_invalid"
  | "adjustable_quantity_invalid"
  | "link_limit_below_count"
  | "external_merchant_id_in_use"
  | "email_in_use"
  | "merchant_already_claimed"
  | "merchant_onboarding_unavailable"
  | "customer_has_open_payments"
  | "document_pdf_unavailable"
  | "payment_not_payable"
  | "subscription_not_renewing"
  | "sandbox_next_charge_limit"
  | "api_key_missing"
  | "api_key_invalid"
  | "api_key_expired"
  | "permission_denied"
  | "sandbox_only"
  | "live_only"
  | "idempotency_key_reused"
  | "idempotency_key_invalid"
  | "card_declined"
  | "processing_error"
  | "capture_outcome_unknown"
  | "provider_unavailable"
  | "rate_limited"
  | "internal_error"
  | "event_not_renderable"
  | "exchange_rate_unavailable";

export interface CheckoutSession {
  /**
   * The session's id (`cs_…`).
   */
  id: string;
  /**
   * The object's type: always `checkout_session`.
   */
  object: "checkout_session";
  /**
   * The business the session is routed to (`mer_…`), pinned when it was created: its payment is charged on that business's terminal and its tax document issued in that business's name.
   */
  merchantId: string;
  /**
   * `open`: the payer can pay until `expiresAt`. `complete`: paid (`paymentStatus: paid`), or, under manual capture, the payment's hold was accepted (`paymentStatus: unpaid` until you capture it). `expired`: it ended unpaid; nothing was charged on it.
   */
  status: "open" | "complete" | "expired" | (string & {});
  /**
   * `paid` once its payment took the money; `unpaid` before.
   */
  paymentStatus: "unpaid" | "paid" | "no_payment_required" | (string & {});
  /**
   * `payment`: a one-off payment. `subscription`: it starts a subscription from its recurring lines. `setup`: it saves the customer's card with no payment.
   */
  mode: "payment" | "subscription" | "setup" | (string & {});
  /**
   * What the session charges, VAT included, in minor units.
   */
  amount: number;
  /**
   * The ISO 4217 currency code, such as `ILS`.
   */
  currency: string;
  /**
   * What the session asks the payer to pay, in the order sent, priced at creation. They become the payment's `items`.
   */
  lines: {
    /**
     * The catalog price the line is sold from (`price_…`).
     */
    priceId: string | null;
    /**
     * The line's name, as the payer sees it.
     */
    name: string;
    /**
     * The line's description; `null` when it has none.
     */
    description: string | null;
    /**
     * How many units of the line.
     */
    quantity: number;
    /**
     * The unit amount in minor units, as `taxBehavior` says.
     */
    unitPrice: number;
    /**
     * Resolved at creation: `inclusive` (`unitPrice` contains VAT) or `exclusive` (VAT is added on top).
     */
    taxBehavior: "inclusive" | "exclusive";
    /**
     * The line's image on the checkout page; `null` when it has none.
     */
    imageUrl: string | null;
    /**
     * Your own key-value pairs; `{}` when none are set.
     */
    metadata: Record<string, string>;
  }[];
  /**
   * The customer (`cus_…`): the one it was created for, or the guest the payer became at checkout.
   */
  customerId: string | null;
  /**
   * The payment born in the session when the processor answered the payer's card (`pay_…`); `null` before. A session whose hold was released and paid again names its later payment.
   */
  paymentId: string | null;
  /**
   * The card the session saved (`pm_…`), for a subscription's later charges or the payer's card change; `null` when it saved none. Set in the transaction that saved the card, which also writes `checkout.session.completed`: the event names it as the session does.
   */
  paymentMethodId: string | null;
  /**
   * The subscription the session started (`sub_…`): set in the transaction that created it, which also writes `checkout.session.completed`, so the event names it. `null` for a session that started none.
   */
  subscriptionId: string | null;
  /**
   * The payment link the session was made from (`plink_…`); `null` for any other session.
   */
  paymentLinkId: string | null;
  /**
   * The `client_reference_id` the payment link's URL carried when the payer continued to payment (letters, digits, `_` and `-`, at most 200); `null` when it carried none, or one of another form.
   */
  clientReferenceId: string | null;
  /**
   * What the payer is paying for.
   */
  name: string;
  /**
   * More about what the payer is paying for.
   */
  description: string | null;
  /**
   * Shown to the payer on the checkout page and printed on the payment's tax documents; `null` when there is none.
   */
  note: string | null;
  /**
   * `auto`: captured as soon as the payer authorizes. `manual`: held `authorized` until you capture it.
   */
  captureMethod: "auto" | "manual";
  /**
   * The session saves the payer's card for this usage, under the mandate its page shows; `null` when it was created without one.
   */
  setupFutureUsage: "on_session" | "off_session" | (string & {}) | null;
  /**
   * Whether the payer's page offers a box to save the card, and what it may list and remove of the customer's saved cards, as the session was created with (defaults filled).
   */
  savedPaymentMethodOptions: {
    /**
     * Whether the page offers the payer a box to save the card.
     */
    paymentMethodSave: "enabled" | "disabled" | (string & {});
    /**
     * What a card saved from the box may be charged for.
     */
    paymentMethodSaveUsage: "on_session" | "off_session" | (string & {});
    /**
     * Whether the page lists the customer's saved cards.
     */
    paymentMethodRedisplay: "enabled" | "disabled" | (string & {});
    /**
     * Which saved cards are listed, by their `allowRedisplay`.
     */
    allowRedisplayFilters: (
      "always" | "limited" | "unspecified" | (string & {})
    )[];
    /**
     * At most this many saved cards are listed.
     */
    paymentMethodRedisplayLimit: number;
    /**
     * Whether the payer may remove a listed card.
     */
    paymentMethodRemove: "enabled" | "disabled" | (string & {});
  };
  /**
   * Where the payer goes after paying, as you sent it. `null`: the payer stays on webpay's receipt page.
   */
  successUrl: string | null;
  /**
   * Where the payer goes on cancelling. `null`: the page shows no way back.
   */
  cancelUrl: string | null;
  /**
   * When the session stops being payable.
   */
  expiresAt: string;
  /**
   * The payer's checkout page, its client secret in the fragment: send the payer here. While `open` only; `null` after, and always `null` to a restricted key without `checkout_sessions:write`.
   */
  url: string | null;
  /**
   * What the embedded checkout is mounted with. While `open` only; `null` after, and always `null` to a restricted key without `checkout_sessions:write`. Never log it, never put it in a URL your servers see.
   */
  clientSecret: string | null;
  /**
   * `true` while a card charge of the session was sent and its answer is not known yet: the payer cannot pay again until it is answered. `false` once it is: then `paymentId` names the payment, or the session can be paid again.
   */
  paymentInProgress: boolean;
  /**
   * Your own key-value pairs; `{}` when none are set.
   */
  metadata: Record<string, string>;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * When the object was created.
   */
  createdAt: string;
}

export interface PaymentItem {
  /**
   * The line's id (`li_…`).
   */
  id: string;
  /**
   * The object's type: always `payment_item`.
   */
  object: "payment_item";
  /**
   * The catalog price the line was sold from (`price_…`).
   */
  priceId: string | null;
  /**
   * The line's name, as the payer sees it.
   */
  name: string;
  /**
   * The line's description; `null` when it has none.
   */
  description: string | null;
  /**
   * How many units of the line.
   */
  quantity: number;
  /**
   * The unit amount in minor units, as `taxBehavior` says.
   */
  unitPrice: number;
  /**
   * Resolved at creation: `inclusive` (`unitPrice` contains VAT) or `exclusive` (VAT is added on top).
   */
  taxBehavior: "inclusive" | "exclusive";
  /**
   * The line's image; `null` when it has none.
   */
  imageUrl: string | null;
  /**
   * Your own key-value pairs; `{}` when none are set.
   */
  metadata: Record<string, string>;
}

export interface Payment {
  /**
   * The payment's id (`pay_…`).
   */
  id: string;
  /**
   * The object's type: always `payment`.
   */
  object: "payment";
  /**
   * The business the payment was routed to (`mer_…`): the one whose terminal it is charged on and in whose name its tax document is issued. `null` only if that terminal was deleted.
   */
  merchantId: string | null;
  /**
   * The customer who paid (`cus_…`); `null` for none.
   */
  customerId: string | null;
  /**
   * The subscription this payment started (`sub_…`), once it has, or, for `kind` `token_debit`, the one it renews.
   */
  subscriptionId: string | null;
  /**
   * The invoice this payment pays (`inv_…`); `null` for a payment of no invoice.
   */
  invoiceId: string | null;
  /**
   * The checkout session the payment was born in (`cs_…`): its page, expiry, redirects and payment link are the session's. `null` for a renewal, and for a payment made before checkout sessions.
   */
  checkoutSessionId: string | null;
  /**
   * A renewal's, or a saved-card charge's: the saved card it was charged on (`pm_…`), as it was when the charge began, even if the subscription's card changed since. `null` for a payment made on a checkout page with a new card (the card it saved is its checkout session's `paymentMethodId`), and once the card was erased with its customer.
   */
  paymentMethodId: string | null;
  /**
   * `hosted`: paid by the payer on a checkout page. `token_debit`: a subscription's renewal, charged to the saved card with no payer present. `saved_card`: a customer's saved card charged in a checkout session.
   */
  kind: "hosted" | "token_debit" | "saved_card" | (string & {});
  /**
   * `authorized`: the hold was accepted and waits for your capture (manual capture only). `processing`: money is being moved or verified; with `lastPaymentError.code` `capture_outcome_unknown`, the card may have been charged: do not charge again; webpay is reconciling. `completed`: captured and recorded; `amountCaptured` is the money. `failed`: the processor declined the card at checkout (the checkout session stays open for another try), the capture was declined, or it was verified not charged; see `lastPaymentError`. `cancelled`: cancelled before capture; see `cancellationReason`. `refunding` / `refunded`: a refund is in flight / done.
   */
  status:
    | "authorized"
    | "processing"
    | "completed"
    | "failed"
    | "cancelled"
    | "refunding"
    | "refunded";
  /**
   * Set when `status` is `cancelled`, `null` otherwise. `requested`: you (an API key) or a person in the dashboard cancelled it. `automatic`: webpay cancelled it (for example, an authorization that was never captured). New values may be added; treat an unknown one as unknown.
   */
  cancellationReason: string | null;
  /**
   * What the payment charges, VAT included, in minor units: the captured amount once it is `completed`; until then what a capture would settle for the current line items.
   */
  amount: number;
  /**
   * The accepted authorization's ceiling, the most a capture can settle. `null` before an authorization. It stays after a capture, even one for a reduced cart.
   */
  amountAuthorized: number | null;
  /**
   * The amount captured from the card: set once the payment is `completed`, `0` before.
   */
  amountCaptured: number;
  /**
   * The amount of the refunds that succeeded.
   */
  amountRefunded: number;
  /**
   * The ISO 4217 currency code, such as `ILS`.
   */
  currency: string;
  /**
   * What the payer paid for.
   */
  name: string;
  /**
   * More about what the payer paid for.
   */
  description: string | null;
  /**
   * Shown to the payer and printed on the payment's tax documents; `null` when there is none.
   */
  note: string | null;
  /**
   * `auto`: captured as soon as the payer authorizes. `manual`: held `authorized` until you capture it.
   */
  captureMethod: "auto" | "manual";
  /**
   * What the payment charges for, one entry per line.
   */
  items: PaymentItem[];
  /**
   * Why the last attempt to take money failed. On a payment whose capture was recorded as failed, why it failed — or, while a capture found after the failure is not accounted for, `capture_outcome_unknown` (the payment is then `processing`), and once it is, `capture_reconciled` (the payment is `failed`). A payment born of a card the processor declined at checkout reads `card_declined`. `null` otherwise.
   */
  lastPaymentError: {
    /**
     * `card_declined`, `processing_error`, `verified_not_charged` (the `failure.code` of the `payment.failed` event); `capture_outcome_unknown`: a capture of the authorization is on record after the failure and is not accounted for — the payment is `processing`, the card may have been charged and webpay is reconciling it: never charge again on it; or `capture_reconciled` (the `failure.code` of the `payment.failed` that follows a `payment.processing`): that capture was reconciled by webpay outside this payment — nothing was charged or documented on it, and it does not say that the card was not charged: check with webpay support before charging the payer again. New values may be added; treat an unknown one as unknown.
     */
    code: string;
    /**
     * With `card_declined`: why the card was declined, when known. New values may be added.
     */
    declineCode: string | null;
    /**
     * A sentence for a developer. It may change: never parse it.
     */
    message: string;
  } | null;
  /**
   * The payment's tax documents (`doc_…`), oldest first.
   */
  taxDocumentIds: string[];
  /**
   * For a business whose tax documents are issued outside webpay: what it needs for its own receipt, from what webpay recorded. `null` for every other payment, including a payment webpay documented before the business switched and a sandbox payment made before the business's details were complete.
   */
  receiptData: {
    /**
     * The instant webpay recorded the charge being sent to the card company. When it recorded none (a charge confirmed from the processor's reports, or settled by a webpay operator), the instant webpay recorded the charge as settled; failing both, the instant it booked the charge.
     */
    paidAt: string;
    /**
     * The charge's amount, VAT included, in `currency`.
     */
    amount: number;
    /**
     * `amount` before VAT.
     */
    subtotal: number;
    /**
     * The VAT in `amount`.
     */
    taxAmount: number;
    /**
     * The VAT fraction, e.g. `0.1800`; `0.0000` when no VAT applies (an exempt business, reverse charge).
     */
    taxRate: string;
    /**
     * The card as webpay recorded it. Each field is `null` when webpay holds no value for it: read it in Tranzila's back office.
     */
    card: {
      /**
       * The card's brand, such as `visa`.
       */
      brand: string | null;
      /**
       * The last 4 digits of the card number.
       */
      last4: string | null;
      /**
       * The card company's approval number.
       */
      authorizationNumber: string | null;
      /**
       * How many installments the charge was split into; `1` for a single charge.
       */
      installments: number | null;
      /**
       * The wallet that paid, `null` for a card. New values may be added; treat an unknown one as unknown.
       */
      wallet: "apple_pay" | "google_pay" | (string & {}) | null;
    } | null;
  } | null;
  /**
   * Your own key-value pairs; `{}` when none are set.
   */
  metadata: Record<string, string>;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When the object last changed.
   */
  updatedAt: string;
}

export interface PaymentLinkItem {
  /**
   * The item's id, `pli_…`.
   */
  id: string;
  /**
   * The object's type: always `payment_link_item`.
   */
  object: "payment_link_item";
  /**
   * The price sold, `price_…`.
   */
  priceId: string;
  /**
   * The quantity a payer pays unless they change it.
   */
  quantity: number;
  /**
   * The range the payer may choose the quantity in; `null`: the payer pays `quantity`.
   */
  adjustableQuantity: {
    /**
     * Always `true` when present.
     */
    enabled: boolean;
    /**
     * The least a payer may choose.
     */
    minimum: number;
    /**
     * The most a payer may choose.
     */
    maximum: number;
  } | null;
}

export interface PaymentLink {
  /**
   * The link's id, `plink_…`.
   */
  id: string;
  /**
   * The object's type: always `payment_link`.
   */
  object: "payment_link";
  /**
   * The public page a payer opens. It opens a fresh checkout session only when the payer continues to payment: opening it creates nothing.
   */
  url: string;
  /**
   * `false`: the link takes no new payment. Checkout sessions already opened from it can still be paid until they expire.
   */
  active: boolean;
  /**
   * The business every payment of the link is routed to, `mer_…`. Fixed at creation.
   */
  merchantId: string;
  /**
   * The prices' currency, upper-case ISO 4217.
   */
  currency: string;
  /**
   * What the link sells, one entry per price. They never change.
   */
  items: PaymentLinkItem[];
  /**
   * How many sales the link accepts; `null`: no limit.
   */
  completionLimit: number | null;
  /**
   * The link's sales: its payments that completed, and its checkout sessions that may still be paid (open, authorized or capturing). A refund does not give a sale back.
   */
  completedCount: number;
  /**
   * When the link stops taking payments; `null`: never.
   */
  expiresAt: string | null;
  /**
   * Where the payer goes after paying. `null`: the payer stays on webpay's receipt page.
   */
  successUrl: string | null;
  /**
   * Where the payer goes on cancelling. `null`: the page shows no way back.
   */
  cancelUrl: string | null;
  /**
   * The payments' name; `null`: the first product's name (with `+N` for the other items).
   */
  name: string | null;
  /**
   * Shown to the payer on the checkout page.
   */
  note: string | null;
  /**
   * Shown on the link's page instead of the offer when it takes no payment.
   */
  inactiveMessage: string | null;
  /**
   * Your own key-value pairs; `{}` when none are set.
   */
  metadata: Record<string, string>;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When the object last changed.
   */
  updatedAt: string;
}

export interface Refund {
  /**
   * The refund's id, `re_…`.
   */
  id: string;
  /**
   * The object's type: always `refund`.
   */
  object: "refund";
  /**
   * The payment refunded, `pay_…`.
   */
  paymentId: string;
  /**
   * The business that refunds, `mer_…`: the one whose terminal received the payment.
   */
  merchantId: string;
  /**
   * In the minor units of `currency` (agorot for ILS).
   */
  amount: number;
  /**
   * ISO 4217, the payment's.
   */
  currency: string;
  /**
   * `pending`: accepted, and the money is on its way back (or has moved and webpay is still recording it). `succeeded`: the money went back. `failed`: no money went back through this refund (see `failureCode`); nothing more is done for it. `requires_action`: the provider was asked and no answer proved whether the money went back. Nothing is sent again for it: webpay checks the provider's records for up to 72 hours, and a refund it confirms moves to `pending` and then `succeeded`; otherwise webpay support resolves it. Do not refund the payment again, here or in the provider console, while it is so.
   */
  status: "pending" | "succeeded" | "failed" | "requires_action";
  /**
   * Why the refund was asked for: `requested_by_customer`, `duplicate`, `fraudulent`, `other`; `null` when none was given. New values may be added: treat an unknown value as unknown, never as a final state.
   */
  reason: string | null;
  /**
   * Set when `status` is `failed`: `provider_declined`, `already_credited_at_provider`, `envelope_exceeded`, `credit_numbering_missing`, `capture_context_missing`, `provider_unsupported`, `request_not_buildable`, `abandoned_before_send`, `hold_released_at_provider`, `refund_history_unreadable`, `not_credited_at_provider`, `issuer_changed`. Only for `provider_declined`, `already_credited_at_provider` and `not_credited_at_provider` may a request have reached the provider; for every other code nothing was sent. New values may be added: treat an unknown value as unknown, never as a final state.
   */
  failureCode: string | null;
  /**
   * The tax document recording the refund, `doc_…`: its credit note (or the reversal of a receipt). `null` until the refund is recorded, and for a payment without a tax document.
   */
  creditNoteId: string | null;
  /**
   * For a refund that `succeeded`, of a payment whose `receiptData` is set (a business whose tax documents are issued outside webpay): what it needs for its own credit. A refund of the whole payment repeats the payment's `subtotal` and `taxAmount`. `null` for every other refund, and while a refund has not succeeded.
   */
  receiptData: {
    /**
     * The instant webpay recorded the money as returned.
     */
    refundedAt: string;
    /**
     * The refund's amount, VAT included, in `currency`.
     */
    amount: number;
    /**
     * `amount` before VAT.
     */
    subtotal: number;
    /**
     * The VAT in `amount`.
     */
    taxAmount: number;
    /**
     * The VAT fraction, e.g. `0.1800`; `0.0000` when no VAT applies (an exempt business, reverse charge).
     */
    taxRate: string;
  } | null;
  /**
   * Your own key-value pairs; `{}` when none are set.
   */
  metadata: Record<string, string>;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * When the object was created.
   */
  createdAt: string;
}

export interface Customer {
  /**
   * The customer's id, `cus_…`.
   */
  id: string;
  /**
   * The object's type: always `customer`.
   */
  object: "customer";
  /**
   * The customer's name, as its tax documents show it.
   */
  name: string;
  /**
   * `null` only for a customer the dashboard created without one.
   */
  email: string | null;
  /**
   * The customer's phone number; `null` when none is set.
   */
  phoneNumber: string | null;
  /**
   * `individual`: a private person, with no `vatNumber` and no `businessType`. `business`: a business, which may have both.
   */
  type: "individual" | "business" | (string & {});
  /**
   * A business customer's registration, as you state it; `null` = not stated. A tax invoice above the allocation threshold asks the tax authority for an allocation number only for a VAT-registered dealer: a customer with a `vatNumber` whose `businessType` is `osek_morshe`, `company`, `partnership` or not stated. Never for `osek_patur`.
   */
  businessType:
    | "osek_patur"
    | "osek_morshe"
    | "company"
    | "partnership"
    | (string & {})
    | null;
  /**
   * The customer's VAT / tax number, for B2B invoicing.
   */
  vatNumber: string | null;
  /**
   * ISO 3166-1 alpha-2, upper-case.
   */
  countryCode: string | null;
  /**
   * The customer's billing address, printed on its tax documents. `null` when no part is set. The country is `countryCode`.
   */
  address: {
    /**
     * The street and number.
     */
    line1: string | null;
    /**
     * The apartment, suite or floor.
     */
    line2: string | null;
    /**
     * The city or town.
     */
    city: string | null;
    /**
     * The state, county or region.
     */
    state: string | null;
    /**
     * The postal code.
     */
    postalCode: string | null;
  } | null;
  /**
   * Your own reference for the customer.
   */
  externalCustomerId: string | null;
  /**
   * Your own key-value pairs; `{}` when none are set.
   */
  metadata: Record<string, string>;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When the object last changed.
   */
  updatedAt: string;
  /**
   * `true` once the merchant erased the customer's personal data: `name` and `email` are then placeholders, and an update answers `404 resource_missing`.
   */
  erased: boolean;
}

export interface PaymentMethod {
  /**
   * The card's id, `pm_…`.
   */
  id: string;
  /**
   * The object's type: always `payment_method`.
   */
  object: "payment_method";
  /**
   * The customer the card was saved for (`cus_…`).
   */
  customerId: string;
  /**
   * The business whose terminal the card was saved on (`mer_…`). It serves only that business's subscriptions.
   */
  merchantId: string;
  /**
   * The kind of payment method: `card`. New kinds may be added.
   */
  type: "card" | (string & {});
  /**
   * What the processor told of the card; each field `null` when it gave none.
   */
  card: {
    /**
     * The card's brand, such as `visa`.
     */
    brand: string | null;
    /**
     * The last 4 digits of the card number.
     */
    last4: string | null;
    /**
     * The expiry month, 1 to 12.
     */
    expMonth: number | null;
    /**
     * The expiry year, four digits.
     */
    expYear: number | null;
  };
  /**
   * `active`: it can be charged. `expired`: its expiry month is over (UTC). `detached`: it was removed: no new charge is started on it; one already sent may still resolve.
   */
  status: "active" | "expired" | "detached" | (string & {});
  /**
   * Display only: a checkout page lists the card only when this is one of its session's `allowRedisplayFilters`. It never lets the card be charged.
   */
  allowRedisplay: "always" | "limited" | "unspecified" | (string & {});
  /**
   * What the customer agreed the card may be charged for, oldest first. Read-only: only a consent of the customer adds one.
   */
  grants: {
    /**
     * What the card may be charged for: `on_session`, by the payer on a checkout page; `off_session`, also with the customer away (`POST /v1/payments`); `subscription`, the renewals of `subscriptionId`.
     */
    scope: "on_session" | "off_session" | "subscription" | (string & {});
    /**
     * `scope: subscription` only (`sub_…`); else `null`.
     */
    subscriptionId: string | null;
    /**
     * When the customer gave it.
     */
    grantedAt: string;
    /**
     * The version of the consent text the customer saw; `pre-grants` for a card linked to its subscription before consents were recorded.
     */
    textVersion: string;
    /**
     * Where it was given. New values may be added.
     */
    source:
      | "checkout_box"
      | "checkout_mandate"
      | "subscription_signup"
      | "trial_setup"
      | "portal_card_change"
      | "portal_assign"
      | "api_setup"
      | (string & {});
  }[];
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * When the object was created.
   */
  createdAt: string;
}

export interface Product {
  /**
   * The product's id, `prod_…`.
   */
  id: string;
  /**
   * The object's type: always `product`.
   */
  object: "product";
  /**
   * The business the product belongs to, `mer_…`.
   */
  merchantId: string;
  /**
   * The product's name, as the payer sees it.
   */
  name: string;
  /**
   * The product's description; `null` when it has none.
   */
  description: string | null;
  /**
   * The product's image; `null` when it has none.
   */
  imageUrl: string | null;
  /**
   * `false`: the product is archived.
   */
  active: boolean;
  /**
   * Your own key-value pairs; `{}` when none are set.
   */
  metadata: Record<string, string>;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When the object last changed.
   */
  updatedAt: string;
}

export interface Price {
  /**
   * The price's id, `price_…`.
   */
  id: string;
  /**
   * The object's type: always `price`.
   */
  object: "price";
  /**
   * `prod_…`
   */
  productId: string;
  /**
   * The business the price belongs to (its product's), `mer_…`.
   */
  merchantId: string;
  /**
   * In minor units of `currency`, as `taxBehavior` says.
   */
  unitAmount: number;
  /**
   * ISO 4217, upper-case.
   */
  currency: string;
  /**
   * `one_time` or `recurring`. New values may be added: treat an unknown value as unknown.
   */
  type: string;
  /**
   * Recurring prices only: `day`, `week`, `month` or `year`. New values may be added: treat an unknown value as unknown.
   */
  interval: string | null;
  /**
   * Recurring prices only: how many intervals a period is.
   */
  intervalCount: number | null;
  /**
   * Whether `unitAmount` includes VAT (`inclusive`) or VAT is added on top (`exclusive`). `unspecified`: a payment takes the business's default for the project, else `inclusive`.
   */
  taxBehavior: "unspecified" | "inclusive" | "exclusive";
  /**
   * Your own name for the price. Not shown to the payer.
   */
  nickname: string | null;
  /**
   * `false`: no new payment can use the price.
   */
  active: boolean;
  /**
   * Your own key-value pairs; `{}` when none are set.
   */
  metadata: Record<string, string>;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When the object last changed.
   */
  updatedAt: string;
}

export interface SubscriptionItem {
  /**
   * The item's id (`si_…`).
   */
  id: string;
  /**
   * The object's type: always `subscription_item`.
   */
  object: "subscription_item";
  /**
   * The catalog product the item was sold from (`prod_…`).
   */
  productId: string | null;
  /**
   * The catalog price the item was sold from (`price_…`).
   */
  priceId: string | null;
  /**
   * The item's name, as the payer sees it.
   */
  name: string;
  /**
   * How many units each period bills.
   */
  quantity: number;
  /**
   * The unit amount in minor units, as `taxBehavior` says, frozen at signup: a later change of the price does not reach it.
   */
  unitAmount: number;
  /**
   * Resolved at signup: `inclusive` (`unitAmount` contains VAT) or `exclusive` (VAT is added on top, at the rate of each charge's date).
   */
  taxBehavior: "inclusive" | "exclusive";
  /**
   * Your own key-value pairs; `{}` when none are set.
   */
  metadata: Record<string, string>;
  /**
   * When the object was created.
   */
  createdAt: string;
}

export interface Subscription {
  /**
   * The subscription's id (`sub_…`).
   */
  id: string;
  /**
   * The object's type: always `subscription`.
   */
  object: "subscription";
  /**
   * The customer it charges (`cus_…`).
   */
  customerId: string;
  /**
   * The business it is charged to (`mer_…`): every renewal is charged on that business's terminal and its tax document issued in its name.
   */
  merchantId: string;
  /**
   * `trialing`: in its trial; past `trialEndsAt` its first charge is not settled yet. `active`: renewing. `past_due`: its last renewal was declined and is being retried. `paused`: a pause took effect; nothing is charged until it resumes. `suspended`: its renewal failed for good, or it has no card to charge; the payer can reactivate it in the billing portal. `cancelled`: ended.
   */
  status:
    | "trialing"
    | "active"
    | "past_due"
    | "paused"
    | "suspended"
    | "cancelled"
    | (string & {});
  /**
   * ISO 4217, upper-case: every charge's.
   */
  currency: string;
  /**
   * The length of a period, with `intervalCount`.
   */
  interval: "day" | "week" | "month" | "year" | (string & {});
  /**
   * How many `interval`s a period is: `3` with `month` bills every 3 months.
   */
  intervalCount: number;
  /**
   * What each period bills, in order.
   */
  items: SubscriptionItem[];
  /**
   * The card its renewals are charged on (`pm_…`); `null` when it has none. A detached card is never named.
   */
  defaultPaymentMethodId: string | null;
  /**
   * It is scheduled to end at `cancelAt` instead of renewing. Undo it with `POST /v1/subscriptions/{id}/keep`.
   */
  cancelAtPeriodEnd: boolean;
  /**
   * When a scheduled cancellation takes effect: the end of the period already paid for. `null` while none is scheduled.
   */
  cancelAt: string | null;
  /**
   * When it became `cancelled`.
   */
  cancelledAt: string | null;
  /**
   * The payer's reason, when they cancelled in the billing portal and gave one. It stays when the business then cancels at once, and goes when the cancellation is undone.
   */
  cancellationReason:
    | "too_expensive"
    | "missing_features"
    | "switched_service"
    | "unused"
    | "other"
    | (string & {})
    | null;
  /**
   * It is scheduled to pause at the end of its period.
   */
  pauseAtPeriodEnd: boolean;
  /**
   * While `paused`: when the pause took effect.
   */
  pausedAt: string | null;
  /**
   * While `paused` or scheduled to pause: when it resumes, if a date was set.
   */
  resumesAt: string | null;
  /**
   * When its trial ends, for one that began with a trial.
   */
  trialEndsAt: string | null;
  /**
   * The end of the latest period that was paid. `null` during a first trial, when nothing was paid yet.
   */
  paidThrough: string | null;
  /**
   * When it is charged next. `null` while nothing is due to be charged: it is scheduled to end or to pause, it is paused, suspended or cancelled, or a charge is being made now.
   */
  nextChargeAt: string | null;
  /**
   * Your own key-value pairs; `{}` when none are set.
   */
  metadata: Record<string, string>;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * When the object was created.
   */
  createdAt: string;
}

export interface InvoiceLine {
  /**
   * The line's id (`il_…`).
   */
  id: string;
  /**
   * The object's type: always `invoice_line`.
   */
  object: "invoice_line";
  /**
   * `item`: a subscription's item, for the invoice's period. `manual`: a line of a bill of its own. `proration`: reserved.
   */
  kind: "item" | "proration" | "manual" | (string & {});
  /**
   * The line's name, as the customer sees it.
   */
  name: string;
  /**
   * How many units of the line.
   */
  quantity: number;
  /**
   * The unit amount in minor units, as `taxBehavior` says.
   */
  unitAmount: number;
  /**
   * `quantity` × `unitAmount`, in minor units.
   */
  amount: number;
  /**
   * `inclusive` (`unitAmount` contains VAT) or `exclusive` (VAT is added on top, at the rate of the day the invoice is finalized).
   */
  taxBehavior: "inclusive" | "exclusive";
  /**
   * The catalog price a subscription's line was sold from (`price_…`).
   */
  priceId: string | null;
  /**
   * The catalog product a subscription's line was sold from (`prod_…`).
   */
  productId: string | null;
  /**
   * A subscription's line: the start of the period it bills.
   */
  periodStart: string | null;
  /**
   * A subscription's line: the end of the period it bills.
   */
  periodEnd: string | null;
}

export interface Invoice {
  /**
   * The invoice's id (`inv_…`).
   */
  id: string;
  /**
   * The object's type: always `invoice`.
   */
  object: "invoice";
  /**
   * The customer it bills (`cus_…`).
   */
  customerId: string;
  /**
   * The business it is owed to (`mer_…`): its money goes to that business's terminal, and its documents are issued in that business's name.
   */
  merchantId: string;
  /**
   * The subscription whose period it bills (`sub_…`); `null` on a bill of its own.
   */
  subscriptionId: string | null;
  /**
   * `manual`: a bill of its own, created with `POST /v1/invoices`. `subscription_create`: a subscription's first period, paid by its checkout. `subscription_cycle`: a period its renewal charges. `subscription_trial`: a trial, of nothing.
   */
  billingReason:
    | "subscription_create"
    | "subscription_cycle"
    | "subscription_trial"
    | "subscription_update"
    | "manual"
    | (string & {});
  /**
   * `charge_automatically`: a subscription's renewal charges its card. `send_invoice`: sent to the customer, who pays it on its page (`hostedInvoiceUrl`), or the business records a payment received otherwise (`POST /v1/invoices/{id}/pay`).
   */
  collectionMethod: "charge_automatically" | "send_invoice" | (string & {});
  /**
   * `draft`: being prepared; its lines can change. `open`: finalized and owed. `paid`: nothing is left to pay. `uncollectible`: its collection stopped; a payment can still be recorded. `void`: it owes nothing.
   */
  status: "draft" | "open" | "paid" | "void" | "uncollectible" | (string & {});
  /**
   * ISO 4217, upper-case.
   */
  currency: string;
  /**
   * The VAT-inclusive total, in minor units, fixed when it is finalized; `null` on a draft.
   */
  amountDue: number | null;
  /**
   * What was paid so far, VAT included, in minor units.
   */
  amountPaid: number;
  /**
   * What is left to pay; `null` on a draft.
   */
  amountRemaining: number | null;
  /**
   * A subscription's invoice: the declines of its charge counted so far.
   */
  attemptCount: number;
  /**
   * A subscription's invoice: when its charge is tried next; `null` while a charge is being made, or none is due. It can move with no event when webpay itself reschedules.
   */
  nextPaymentAttempt: string | null;
  /**
   * A bill's due day (Israel), when one was given.
   */
  dueDate: string | null;
  /**
   * A subscription's invoice: the period it bills.
   */
  periodStart: string | null;
  /**
   * A subscription's invoice: the end of the period it bills.
   */
  periodEnd: string | null;
  /**
   * Its lines, in order. A subscription's first invoice lists none: the checkout's payment holds them (`GET /v1/payments?invoiceId=`). A renewal's draft lists none until its charge is prepared.
   */
  lines: InvoiceLine[];
  /**
   * The bill (`doc_…`) the invoice shows: its latest, cancelled or not; its status is on the document.
   */
  billDocumentId: string | null;
  /**
   * A sent invoice, once finalized: the page its customer pays it on. Give it to the customer yourself, or send it with `POST /v1/invoices/{id}/send`. Each read gives a fresh link: it works through the end of the 30th day (Israel time) after you read it, or of the 30th after the due date when that is later, and never past the 180th after you read it. Read the invoice again for a fresh one. `null` on a draft, on a subscription's invoice, and on an invoice voided before it was finalized. Never in a webhook event.
   */
  hostedInvoiceUrl: string | null;
  /**
   * When it was finalized; `null` before.
   */
  finalizedAt: string | null;
  /**
   * When it was paid in full; `null` before.
   */
  paidAt: string | null;
  /**
   * When it was voided; `null` unless it was.
   */
  voidedAt: string | null;
  /**
   * Your own key-value pairs; `{}` when none are set.
   */
  metadata: Record<string, string>;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * When the object was created.
   */
  createdAt: string;
}

export interface TaxDocument {
  /**
   * The document's id, `doc_…`.
   */
  id: string;
  /**
   * The object's type: always `tax_document`.
   */
  object: "tax_document";
  /**
   * The Israel Tax Authority's document code. The list is fixed by the authority: switch on this.
   */
  typeCode: 300 | 305 | 310 | 320 | 330 | 331 | 332 | 345 | 348 | 400;
  /**
   * An English label of `typeCode`: `invoice`, `tax_invoice`, `consolidated_tax_invoice`, `tax_invoice_receipt`, `credit_note`, `credit_note_unallocated`, `proforma`, `agent_tax_invoice`, `journal_entry`, `receipt`. New values may be added: treat an unknown value as unknown, never as a final state.
   */
  type: string;
  /**
   * The document's number. Numbers run per business and per type.
   */
  number: number;
  /**
   * `issued`, `cancelled`, `credited`. `issued` means numbered and issued, not allocated: see `allocation`. A document being cancelled stays `issued` until its reversal documents exist. New values may be added: treat an unknown value as unknown, never as a final state.
   */
  status: string;
  /**
   * The business that issued the document, `mer_…`.
   */
  merchantId: string;
  /**
   * `cus_…`
   */
  customerId: string;
  /**
   * The payment the document was issued for, `pay_…`. A credit note has none: see `refundId` and `sourceDocumentId`.
   */
  paymentId: string | null;
  /**
   * On a credit note: the refund it documents, `re_…`.
   */
  refundId: string | null;
  /**
   * The subscription whose renewal the document bills, `sub_…`.
   */
  subscriptionId: string | null;
  /**
   * On a credit note or a reversal: the document it refers to, `doc_…`.
   */
  sourceDocumentId: string | null;
  /**
   * The credit notes and reversals that refer to this document, oldest first.
   */
  creditNoteIds: string[];
  /**
   * On a receipt of a bill: the bill it pays, `doc_…`. Partial payments of a tax-invoice bill each name it.
   */
  billDocumentId: string | null;
  /**
   * The currency of `subtotal`, `taxAmount` and `total`: always `ILS`, the currency the books are kept in.
   */
  currency: "ILS" | (string & {});
  /**
   * The currency the document is written in. When it is not `ILS`, the amounts were converted to shekels at `fxRate`.
   */
  documentCurrency: string;
  /**
   * Shekels per 1 unit of `documentCurrency` (the Bank of Israel representative rate), a decimal string. `null` for an ILS document.
   */
  fxRate: string | null;
  /**
   * The date of `fxRate`. `null` for an ILS document.
   */
  fxRateDate: string | null;
  /**
   * Before VAT, in agorot. Negative on a credit note or a reversal.
   */
  subtotal: number;
  /**
   * The VAT, in agorot.
   */
  taxAmount: number;
  /**
   * VAT included, in agorot.
   */
  total: number;
  /**
   * The document's allocation number from the tax authority, which a tax invoice above the threshold needs.
   */
  allocation: {
    /**
     * The tax authority's allocation number: `not_required`; `pending` (asked for, no answer yet); `approved` (the number is in `confirmationNumber`); `rejected`; `held_by_authority` (the authority held the document; see `decision`); `retry_abandoned` (no number could be obtained within the authority's window; the business resolves it in the dashboard). New values may be added: treat an unknown value as unknown, never as a final state.
     */
    status: string;
    /**
     * The allocation number, once approved.
     */
    confirmationNumber: string | null;
    /**
     * What the business filed about a held document: `cancel`, `continue`, `reverse_charge` or `further_objection`. `null` when none was filed.
     */
    decision:
      | "cancel"
      | "continue"
      | "reverse_charge"
      | "further_objection"
      | (string & {})
      | null;
  };
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * When the document was issued: its legal date.
   */
  issuedAt: string;
  /**
   * When the object was created.
   */
  createdAt: string;
}

export interface Merchant {
  /**
   * The business's id, `mer_…`.
   */
  id: string;
  /**
   * The object's type: always `merchant`.
   */
  object: "merchant";
  /**
   * Your own reference for the business (your seller's or instructor's id). Unique among the project's businesses.
   */
  externalMerchantId: string | null;
  /**
   * Your label for the business. Shown in the dashboard's lists, never to payers.
   */
  displayName: string | null;
  /**
   * The business's legal name, the one its tax documents are issued under; for a sole proprietor it is a person's name. `null` until the business has entered its details.
   */
  legalName: string | null;
  /**
   * Whether the business's person has taken it on. `false` only for a business you created through this API, until its person signs in and saves their business's details. Live is refused until then (`account_claimed`).
   */
  claimed: boolean;
  /**
   * The project's default business: a payment that names no `merchantId` goes to it.
   */
  isDefault: boolean;
  /**
   * When the business was enrolled in the project.
   */
  enrolledAt: string;
  /**
   * Whether the business can be paid in live now: nothing due or pending stops a live payment or its tax document. Always read in live, whichever key asks.
   */
  readyForLive: boolean;
  /**
   * The key's environment, `sandbox` or `live`: `readiness` is about it. A business itself belongs to neither.
   */
  environment: "sandbox" | "live";
  /**
   * What the business still has to do, in the key's environment. `GET /v1/setup` lists every item.
   */
  readiness: {
    /**
     * The environment this readiness is about: the key's.
     */
    environment: "sandbox" | "live";
    /**
     * Nothing due or pending stops a payment or its tax document in this environment. For live, read `readyForLive`.
     */
    ready: boolean;
    /**
     * What the business must do now, in the dashboard, for what it blocks. One of `account_claimed`, `business_details`, `representative_id`, `signing`, `numbering`, `terminal`, `project_terminal`, `live_approval`, `recurring`, `tax_authority`, `assessor_notice`. New values may be added: treat an unknown value as unknown.
     */
    currentlyDue: string[];
    /**
     * What nothing the business does today needs yet (a tax-authority connection, for an exempt business). One of `account_claimed`, `business_details`, `representative_id`, `signing`, `numbering`, `terminal`, `project_terminal`, `live_approval`, `recurring`, `tax_authority`, `assessor_notice`. New values may be added: treat an unknown value as unknown.
     */
    eventuallyDue: string[];
  };
}

export interface MerchantOnboardingLink {
  /**
   * The object's type: always `merchant_onboarding_link`.
   */
  object: "merchant_onboarding_link";
  /**
   * The one-time link. Shown only in this answer. Hand it over inside your own app, opened top-level, never by email and never in an iframe.
   */
  url: string;
  /**
   * When the link stops opening.
   */
  expiresAt: string;
}

export interface SetupMerchant {
  /**
   * The business's id, `mer_…`.
   */
  id: string;
  /**
   * The object's type: always `merchant`.
   */
  object: "merchant";
  /**
   * Your own reference for the business (your seller's or instructor's id). Unique among the project's businesses.
   */
  externalMerchantId: string | null;
  /**
   * Your label for the business. Shown in the dashboard's lists, never to payers.
   */
  displayName: string | null;
  /**
   * The business's legal name, the one its tax documents are issued under; for a sole proprietor it is a person's name. `null` until the business has entered its details.
   */
  legalName: string | null;
  /**
   * Whether the business's person has taken it on. `false` only for a business you created through this API, until its person signs in and saves their business's details. Live is refused until then (`account_claimed`).
   */
  claimed: boolean;
  /**
   * The project's default business: a payment that names no `merchantId` goes to it.
   */
  isDefault: boolean;
  /**
   * When the business was enrolled in the project.
   */
  enrolledAt: string;
  /**
   * Whether the business can be paid in live now: nothing due or pending stops a live payment or its tax document. Always read in live, whichever key asks.
   */
  readyForLive: boolean;
  /**
   * The key's environment, `sandbox` or `live`: `readiness` is about it. A business itself belongs to neither.
   */
  environment: "sandbox" | "live";
  /**
   * What the business still has to do in the key's environment, item by item.
   */
  readiness: {
    /**
     * The environment this readiness is about: the key's.
     */
    environment: "sandbox" | "live";
    /**
     * Nothing due or pending stops a payment or its tax document in this environment. For live, read `readyForLive`.
     */
    ready: boolean;
    /**
     * What the business must do now, in the dashboard, for what it blocks. One of `account_claimed`, `business_details`, `representative_id`, `signing`, `numbering`, `terminal`, `project_terminal`, `live_approval`, `recurring`, `tax_authority`, `assessor_notice`. New values may be added: treat an unknown value as unknown.
     */
    currentlyDue: string[];
    /**
     * What nothing the business does today needs yet (a tax-authority connection, for an exempt business). One of `account_claimed`, `business_details`, `representative_id`, `signing`, `numbering`, `terminal`, `project_terminal`, `live_approval`, `recurring`, `tax_authority`, `assessor_notice`. New values may be added: treat an unknown value as unknown.
     */
    eventuallyDue: string[];
    /**
     * Every item, in the order the dashboard lists them.
     */
    items: {
      /**
       * `account_claimed`, `business_details`, `representative_id`, `signing`, `numbering`, `terminal`, `project_terminal`, `live_approval`, `recurring`, `tax_authority`, `assessor_notice`. New values may be added: treat an unknown value as unknown.
       */
      key: string;
      /**
       * `done`, `expiring`, `due`, `pending_review`, `eventually_due`, `recommended`: `done`; `expiring` (done, and due again soon: the signing certificate ends within 30 days); `due` (needed now for what `blocks` names); `pending_review` (submitted, waiting for webpay; it blocks as `due` does); `eventually_due` (needed by nothing the business does today); `recommended` (never a requirement). New values may be added: treat an unknown value as unknown.
       */
      status: string;
      /**
       * What the item keeps webpay from doing until it is done: `documents`, `live_documents`, `live_payments`, `live_b2b_payments_above_threshold`, `live_recurring`. Empty unless `due` or `pending_review`. New values may be added: treat an unknown value as unknown.
       */
      blocks: string[];
      /**
       * Where in the dashboard the business does it.
       */
      href: string;
    }[];
  };
}

export interface BillingPortalSession {
  /**
   * The session's id, `bps_…`. Until `expiresAt` it opens the portal as `url` does: keep it as private as the link.
   */
  id: string;
  /**
   * The object's type: always `billing_portal_session`.
   */
  object: "billing_portal_session";
  /**
   * `cus_…`
   */
  customerId: string;
  /**
   * Send the customer here. It opens their billing portal in the browser that opens it, until `expiresAt`. It is not single-use: opened again before then, the portal moves to the new browser and the earlier one's ends.
   */
  url: string;
  /**
   * Where the portal's back link goes.
   */
  returnUrl: string | null;
  /**
   * Five minutes after creation. The link cannot be opened after it; a portal already open stays open for up to an hour of inactivity, 24 hours at most.
   */
  expiresAt: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * When the object was created.
   */
  createdAt: string;
}

export interface ApiKey {
  /**
   * The key's id, `key_…`.
   */
  id: string;
  /**
   * The object's type: always `api_key`.
   */
  object: "api_key";
  /**
   * `secret` (`wlp_…`): everything its environment allows; `restricted` (`wlr_…`): its `permissions` only.
   */
  kind: "secret" | "restricted" | (string & {});
  /**
   * The environment the key reads and writes.
   */
  environment: "sandbox" | "live";
  /**
   * A restricted key's permissions: each resource it may use, `read` or `write` (`write` includes `read`). A resource left out is not granted. `null` on a secret key, which may do everything its environment allows.
   */
  permissions: {
    /**
     * The key's access to `payments`.
     */
    payments?: "read" | "write" | (string & {});
    /**
     * The key's access to `checkout_sessions`.
     */
    checkout_sessions?: "read" | "write" | (string & {});
    /**
     * The key's access to `payment_links`.
     */
    payment_links?: "read" | "write" | (string & {});
    /**
     * The key's access to `refunds`.
     */
    refunds?: "read" | "write" | (string & {});
    /**
     * The key's access to `customers`.
     */
    customers?: "read" | "write" | (string & {});
    /**
     * The key's access to `payment_methods`.
     */
    payment_methods?: "read" | "write" | (string & {});
    /**
     * The key's access to `catalog`.
     */
    catalog?: "read" | "write" | (string & {});
    /**
     * The key's access to `subscriptions`.
     */
    subscriptions?: "read" | "write" | (string & {});
    /**
     * The key's access to `invoices`.
     */
    invoices?: "read" | "write" | (string & {});
    /**
     * The key's access to `tax_documents`.
     */
    tax_documents?: "read" | (string & {});
    /**
     * The key's access to `merchants`.
     */
    merchants?: "read" | "write" | (string & {});
    /**
     * The key's access to `merchant_onboarding`.
     */
    merchant_onboarding?: "write" | (string & {});
    /**
     * The key's access to `events`.
     */
    events?: "read" | (string & {});
    /**
     * The key's access to `webhook_endpoints`.
     */
    webhook_endpoints?: "read" | (string & {});
    /**
     * The key's access to `setup`.
     */
    setup?: "read" | (string & {});
    /**
     * The key's access to `billing_portal`.
     */
    billing_portal?: "write" | (string & {});
    /**
     * The key's access to `sandbox`.
     */
    sandbox?: "write" | (string & {});
  } | null;
  /**
   * When the key stops working (it was rotated with an overlap), ISO 8601 UTC; `null` when it does not expire.
   */
  expiresAt: string | null;
}

export interface Event {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  /**
   * The event type. New types may be added; treat an unknown one as unknown.
   */
  type: string;
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  /**
   * The object of the event, in the shape of its type.
   */
  data: Record<string, unknown>;
  /**
   * When the object was created.
   */
  createdAt: string;
}

export interface WebhookEndpoint {
  /**
   * The endpoint's id, `we_…`.
   */
  id: string;
  /**
   * The object's type: always `webhook_endpoint`.
   */
  object: "webhook_endpoint";
  /**
   * Where the events are sent.
   */
  url: string;
  /**
   * The event types sent to the endpoint; `*` is all.
   */
  enabledEvents: string[];
  /**
   * `enabled` or `disabled`. New values may be added; treat an unknown one as unknown.
   */
  status: string;
  /**
   * The API version the endpoint's events are rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * When the object was created.
   */
  createdAt: string;
}

export interface SandboxNextCharge {
  /**
   * The object's type: always `sandbox_next_charge`.
   */
  object: "sandbox_next_charge";
  /**
   * Always `sandbox`: only a test key arms a card.
   */
  environment: "sandbox";
  /**
   * The sandbox saved card (`pm_…`).
   */
  paymentMethodId: string;
  /**
   * What the card's next charge does: `null` when nothing is armed (its next charge succeeds).
   */
  armed: {
    /**
     * What the card's next charge does: `declined`.
     */
    outcome: "declined" | (string & {});
    /**
     * The reason the card's next charge declines with.
     */
    declineCode:
      | "generic"
      | "insufficient_funds"
      | "expired_card"
      | "lost_card"
      | "stolen_card"
      | (string & {});
    /**
     * When the object was created.
     */
    createdAt: string;
    /**
     * When the object last changed.
     */
    updatedAt: string;
  } | null;
}

export interface SandboxRenewal {
  /**
   * The object's type: always `sandbox_renewal`.
   */
  object: "sandbox_renewal";
  /**
   * The subscription renewed (`sub_…`).
   */
  subscriptionId: string;
  /**
   * The renewal's invoice (`inv_…`).
   */
  invoiceId: string;
  /**
   * What the renewal engine did: `paid` or `free` renewed it; `declined`, `card_expired` and `rechecked` did not; `skipped`: read the subscription; `unresolved`: the charge's outcome is not known yet.
   */
  result:
    | "paid"
    | "free"
    | "declined"
    | "rechecked"
    | "card_expired"
    | "skipped"
    | "unresolved"
    | (string & {});
  /**
   * True for `paid` and `free` only: the period was renewed.
   */
  renewed: boolean;
  /**
   * `declined`: the decline's kind; `rechecked`: why nothing was charged; `skipped`: why the engine did not take it; `unresolved`: what is not known yet.
   */
  reason?: string;
  /**
   * `card_expired`: the subscription is now `suspended`.
   */
  suspended?: boolean;
  /**
   * `unresolved`: the charge attempt whose outcome is not known yet.
   */
  attemptId?: string;
}

export interface PaymentAuthorizedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "payment.authorized";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    paymentId: `pay_${string}`;
    amount: number;
    currency: string;
    customerId: `cus_${string}` | null;
    checkoutSessionId: `cs_${string}` | null;
    kind: "hosted" | "token_debit" | "saved_card" | (string & {});
    invoiceId: `inv_${string}` | null;
    metadata: Record<string, string>;
    items: {
      id: `li_${string}`;
      name: string;
      description: string | null;
      quantity: number;
      unitPrice: number;
      currency: string;
      imageUrl: string | null;
      metadata: Record<string, string>;
      taxBehavior: "inclusive" | "exclusive";
      price: {
        id: `price_${string}`;
        metadata: Record<string, string>;
        product: {
          id: `prod_${string}`;
          metadata: Record<string, string>;
        };
      } | null;
    }[];
    occurredAt: string;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface PaymentCompletedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "payment.completed";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    paymentId: `pay_${string}`;
    amount: number;
    currency: string;
    customerId: `cus_${string}` | null;
    checkoutSessionId: `cs_${string}` | null;
    kind: "hosted" | "token_debit" | "saved_card" | (string & {});
    invoiceId: `inv_${string}` | null;
    metadata: Record<string, string>;
    items: {
      id: `li_${string}`;
      name: string;
      description: string | null;
      quantity: number;
      unitPrice: number;
      currency: string;
      imageUrl: string | null;
      metadata: Record<string, string>;
      taxBehavior: "inclusive" | "exclusive";
      price: {
        id: `price_${string}`;
        metadata: Record<string, string>;
        product: {
          id: `prod_${string}`;
          metadata: Record<string, string>;
        };
      } | null;
    }[];
    occurredAt: string;
    receiptData?: {
      paidAt: string;
      amount: number;
      subtotal: number;
      taxAmount: number;
      taxRate: string;
      card: {
        brand: string | null;
        last4: string | null;
        authorizationNumber: string | null;
        installments: number | null;
        wallet: ("apple_pay" | "google_pay" | (string & {})) | null;
      } | null;
    } | null;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface PaymentFailedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "payment.failed";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    paymentId: `pay_${string}`;
    amount: number;
    currency: string;
    customerId: `cus_${string}` | null;
    checkoutSessionId: `cs_${string}` | null;
    kind: "hosted" | "token_debit" | "saved_card" | (string & {});
    invoiceId: `inv_${string}` | null;
    metadata: Record<string, string>;
    items: {
      id: `li_${string}`;
      name: string;
      description: string | null;
      quantity: number;
      unitPrice: number;
      currency: string;
      imageUrl: string | null;
      metadata: Record<string, string>;
      taxBehavior: "inclusive" | "exclusive";
      price: {
        id: `price_${string}`;
        metadata: Record<string, string>;
        product: {
          id: `prod_${string}`;
          metadata: Record<string, string>;
        };
      } | null;
    }[];
    occurredAt: string;
    failure: {
      code:
        | "card_declined"
        | "processing_error"
        | "verified_not_charged"
        | "capture_reconciled"
        | (string & {});
    };
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface PaymentCancelledEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "payment.cancelled";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    paymentId: `pay_${string}`;
    amount: number;
    currency: string;
    customerId: `cus_${string}` | null;
    checkoutSessionId: `cs_${string}` | null;
    kind: "hosted" | "token_debit" | "saved_card" | (string & {});
    invoiceId: `inv_${string}` | null;
    metadata: Record<string, string>;
    items: {
      id: `li_${string}`;
      name: string;
      description: string | null;
      quantity: number;
      unitPrice: number;
      currency: string;
      imageUrl: string | null;
      metadata: Record<string, string>;
      taxBehavior: "inclusive" | "exclusive";
      price: {
        id: `price_${string}`;
        metadata: Record<string, string>;
        product: {
          id: `prod_${string}`;
          metadata: Record<string, string>;
        };
      } | null;
    }[];
    occurredAt: string;
    wasAuthorized: boolean;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface PaymentProcessingEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "payment.processing";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    paymentId: `pay_${string}`;
    amount: number;
    currency: string;
    customerId: `cus_${string}` | null;
    checkoutSessionId: `cs_${string}` | null;
    kind: "hosted" | "token_debit" | "saved_card" | (string & {});
    invoiceId: `inv_${string}` | null;
    metadata: Record<string, string>;
    items: {
      id: `li_${string}`;
      name: string;
      description: string | null;
      quantity: number;
      unitPrice: number;
      currency: string;
      imageUrl: string | null;
      metadata: Record<string, string>;
      taxBehavior: "inclusive" | "exclusive";
      price: {
        id: `price_${string}`;
        metadata: Record<string, string>;
        product: {
          id: `prod_${string}`;
          metadata: Record<string, string>;
        };
      } | null;
    }[];
    occurredAt: string;
    reason: "capture_possible" | "outcome_unknown" | (string & {});
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface PaymentRefundedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "payment.refunded";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    paymentId: `pay_${string}`;
    amount: number;
    currency: string;
    customerId: `cus_${string}` | null;
    checkoutSessionId: `cs_${string}` | null;
    kind: "hosted" | "token_debit" | "saved_card" | (string & {});
    invoiceId: `inv_${string}` | null;
    metadata: Record<string, string>;
    items: {
      id: `li_${string}`;
      name: string;
      description: string | null;
      quantity: number;
      unitPrice: number;
      currency: string;
      imageUrl: string | null;
      metadata: Record<string, string>;
      taxBehavior: "inclusive" | "exclusive";
      price: {
        id: `price_${string}`;
        metadata: Record<string, string>;
        product: {
          id: `prod_${string}`;
          metadata: Record<string, string>;
        };
      } | null;
    }[];
    occurredAt: string;
    receiptData?: {
      paidAt: string;
      amount: number;
      subtotal: number;
      taxAmount: number;
      taxRate: string;
      card: {
        brand: string | null;
        last4: string | null;
        authorizationNumber: string | null;
        installments: number | null;
        wallet: ("apple_pay" | "google_pay" | (string & {})) | null;
      } | null;
    } | null;
    refund: {
      id: `re_${string}`;
      amount: number;
      cumulativeRefunded: number;
      final: boolean;
      creditDocumentIds: `doc_${string}`[];
      paymentStatus: "refunding" | "completed" | "refunded" | (string & {});
      receiptData?: {
        refundedAt: string;
        amount: number;
        subtotal: number;
        taxAmount: number;
        taxRate: string;
      } | null;
    };
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface CheckoutSessionCompletedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "checkout.session.completed";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    checkoutSessionId: `cs_${string}`;
    merchantId: `mer_${string}`;
    status: "open" | "complete" | "expired" | (string & {});
    paymentStatus: "unpaid" | "paid" | "no_payment_required" | (string & {});
    amount: number;
    currency: string;
    customerId: `cus_${string}` | null;
    paymentId: `pay_${string}` | null;
    subscriptionId: `sub_${string}` | null;
    paymentMethodId: `pm_${string}` | null;
    paymentLinkId: `plink_${string}` | null;
    clientReferenceId: string | null;
    successUrl: string | null;
    cancelUrl: string | null;
    expiresAt: string;
    metadata: Record<string, string>;
    items: {
      priceId: `price_${string}` | null;
      name: string;
      description: string | null;
      quantity: number;
      unitPrice: number;
      taxBehavior: "inclusive" | "exclusive";
      imageUrl: string | null;
      metadata: Record<string, string>;
    }[];
    occurredAt: string;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface CheckoutSessionExpiredEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "checkout.session.expired";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    checkoutSessionId: `cs_${string}`;
    merchantId: `mer_${string}`;
    status: "open" | "complete" | "expired" | (string & {});
    paymentStatus: "unpaid" | "paid" | "no_payment_required" | (string & {});
    amount: number;
    currency: string;
    customerId: `cus_${string}` | null;
    paymentId: `pay_${string}` | null;
    subscriptionId: `sub_${string}` | null;
    paymentMethodId: `pm_${string}` | null;
    paymentLinkId: `plink_${string}` | null;
    clientReferenceId: string | null;
    successUrl: string | null;
    cancelUrl: string | null;
    expiresAt: string;
    metadata: Record<string, string>;
    items: {
      priceId: `price_${string}` | null;
      name: string;
      description: string | null;
      quantity: number;
      unitPrice: number;
      taxBehavior: "inclusive" | "exclusive";
      imageUrl: string | null;
      metadata: Record<string, string>;
    }[];
    occurredAt: string;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface RefundFailedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "refund.failed";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    refundId: `re_${string}`;
    paymentId: `pay_${string}`;
    amount: number;
    currency: string;
    failureCode:
      | "provider_declined"
      | "already_credited_at_provider"
      | "envelope_exceeded"
      | "credit_numbering_missing"
      | "capture_context_missing"
      | "provider_unsupported"
      | "request_not_buildable"
      | "abandoned_before_send"
      | "hold_released_at_provider"
      | "refund_history_unreadable"
      | "not_credited_at_provider"
      | "issuer_changed"
      | (string & {});
    occurredAt: string;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface SubscriptionCreatedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "subscription.created";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    subscriptionId: `sub_${string}`;
    customerId: `cus_${string}`;
    merchantId: `mer_${string}`;
    status:
      | "trialing"
      | "active"
      | "past_due"
      | "paused"
      | "suspended"
      | "cancelled"
      | (string & {});
    currency: string;
    interval: "day" | "week" | "month" | "year" | (string & {});
    intervalCount: number;
    items: {
      id: `si_${string}`;
      object: "subscription_item";
      productId: `prod_${string}` | null;
      priceId: `price_${string}` | null;
      name: string;
      quantity: number;
      unitAmount: number;
      taxBehavior: "inclusive" | "exclusive";
      metadata: Record<string, string>;
      /**
       * When the object was created.
       */
      createdAt: string;
    }[];
    defaultPaymentMethodId: `pm_${string}` | null;
    cancelAtPeriodEnd: boolean;
    cancelAt: string | null;
    cancelledAt: string | null;
    cancellationReason:
      | (
          | "too_expensive"
          | "missing_features"
          | "switched_service"
          | "unused"
          | "other"
          | (string & {})
        )
      | null;
    pauseAtPeriodEnd: boolean;
    pausedAt: string | null;
    resumesAt: string | null;
    trialEndsAt: string | null;
    paidThrough: string | null;
    nextChargeAt: string | null;
    metadata: Record<string, string>;
    /**
     * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
     */
    environment: "sandbox" | "live";
    /**
     * When the object was created.
     */
    createdAt: string;
    occurredAt: string;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface SubscriptionUpdatedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "subscription.updated";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    subscriptionId: `sub_${string}`;
    customerId: `cus_${string}`;
    merchantId: `mer_${string}`;
    status:
      | "trialing"
      | "active"
      | "past_due"
      | "paused"
      | "suspended"
      | "cancelled"
      | (string & {});
    currency: string;
    interval: "day" | "week" | "month" | "year" | (string & {});
    intervalCount: number;
    items: {
      id: `si_${string}`;
      object: "subscription_item";
      productId: `prod_${string}` | null;
      priceId: `price_${string}` | null;
      name: string;
      quantity: number;
      unitAmount: number;
      taxBehavior: "inclusive" | "exclusive";
      metadata: Record<string, string>;
      /**
       * When the object was created.
       */
      createdAt: string;
    }[];
    defaultPaymentMethodId: `pm_${string}` | null;
    cancelAtPeriodEnd: boolean;
    cancelAt: string | null;
    cancelledAt: string | null;
    cancellationReason:
      | (
          | "too_expensive"
          | "missing_features"
          | "switched_service"
          | "unused"
          | "other"
          | (string & {})
        )
      | null;
    pauseAtPeriodEnd: boolean;
    pausedAt: string | null;
    resumesAt: string | null;
    trialEndsAt: string | null;
    paidThrough: string | null;
    nextChargeAt: string | null;
    metadata: Record<string, string>;
    /**
     * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
     */
    environment: "sandbox" | "live";
    /**
     * When the object was created.
     */
    createdAt: string;
    occurredAt: string;
    changedFields: (
      | "status"
      | "defaultPaymentMethodId"
      | "cancelAtPeriodEnd"
      | "cancellationReason"
      | "pauseAtPeriodEnd"
      | "pausedAt"
      | "resumesAt"
      | "trialEndsAt"
      | (string & {})
    )[];
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface SubscriptionCancelledEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "subscription.cancelled";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    subscriptionId: `sub_${string}`;
    customerId: `cus_${string}`;
    merchantId: `mer_${string}`;
    status:
      | "trialing"
      | "active"
      | "past_due"
      | "paused"
      | "suspended"
      | "cancelled"
      | (string & {});
    currency: string;
    interval: "day" | "week" | "month" | "year" | (string & {});
    intervalCount: number;
    items: {
      id: `si_${string}`;
      object: "subscription_item";
      productId: `prod_${string}` | null;
      priceId: `price_${string}` | null;
      name: string;
      quantity: number;
      unitAmount: number;
      taxBehavior: "inclusive" | "exclusive";
      metadata: Record<string, string>;
      /**
       * When the object was created.
       */
      createdAt: string;
    }[];
    defaultPaymentMethodId: `pm_${string}` | null;
    cancelAtPeriodEnd: boolean;
    cancelAt: string | null;
    cancelledAt: string | null;
    cancellationReason:
      | (
          | "too_expensive"
          | "missing_features"
          | "switched_service"
          | "unused"
          | "other"
          | (string & {})
        )
      | null;
    pauseAtPeriodEnd: boolean;
    pausedAt: string | null;
    resumesAt: string | null;
    trialEndsAt: string | null;
    paidThrough: string | null;
    nextChargeAt: string | null;
    metadata: Record<string, string>;
    /**
     * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
     */
    environment: "sandbox" | "live";
    /**
     * When the object was created.
     */
    createdAt: string;
    occurredAt: string;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface SubscriptionTrialWillEndEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "subscription.trial_will_end";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    subscriptionId: `sub_${string}`;
    customerId: `cus_${string}`;
    merchantId: `mer_${string}`;
    status:
      | "trialing"
      | "active"
      | "past_due"
      | "paused"
      | "suspended"
      | "cancelled"
      | (string & {});
    currency: string;
    interval: "day" | "week" | "month" | "year" | (string & {});
    intervalCount: number;
    items: {
      id: `si_${string}`;
      object: "subscription_item";
      productId: `prod_${string}` | null;
      priceId: `price_${string}` | null;
      name: string;
      quantity: number;
      unitAmount: number;
      taxBehavior: "inclusive" | "exclusive";
      metadata: Record<string, string>;
      /**
       * When the object was created.
       */
      createdAt: string;
    }[];
    defaultPaymentMethodId: `pm_${string}` | null;
    cancelAtPeriodEnd: boolean;
    cancelAt: string | null;
    cancelledAt: string | null;
    cancellationReason:
      | (
          | "too_expensive"
          | "missing_features"
          | "switched_service"
          | "unused"
          | "other"
          | (string & {})
        )
      | null;
    pauseAtPeriodEnd: boolean;
    pausedAt: string | null;
    resumesAt: string | null;
    trialEndsAt: string | null;
    paidThrough: string | null;
    nextChargeAt: string | null;
    metadata: Record<string, string>;
    /**
     * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
     */
    environment: "sandbox" | "live";
    /**
     * When the object was created.
     */
    createdAt: string;
    occurredAt: string;
    amount: number;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface InvoiceFinalizedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "invoice.finalized";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    invoiceId: `inv_${string}`;
    customerId: `cus_${string}`;
    merchantId: `mer_${string}`;
    subscriptionId: `sub_${string}` | null;
    billingReason:
      | "subscription_create"
      | "subscription_cycle"
      | "subscription_trial"
      | "subscription_update"
      | "manual"
      | (string & {});
    collectionMethod: "charge_automatically" | "send_invoice" | (string & {});
    status:
      "draft" | "open" | "paid" | "void" | "uncollectible" | (string & {});
    currency: string;
    amountDue: number | null;
    amountPaid: number;
    amountRemaining: number | null;
    attemptCount: number;
    nextPaymentAttempt: string | null;
    dueDate: string | null;
    periodStart: string | null;
    periodEnd: string | null;
    lines: {
      id: `il_${string}`;
      object: "invoice_line";
      kind: "item" | "proration" | "manual" | (string & {});
      name: string;
      quantity: number;
      unitAmount: number;
      amount: number;
      taxBehavior: "inclusive" | "exclusive";
      priceId: `price_${string}` | null;
      productId: `prod_${string}` | null;
      periodStart: string | null;
      periodEnd: string | null;
    }[];
    billDocumentId: `doc_${string}` | null;
    finalizedAt: string | null;
    paidAt: string | null;
    voidedAt: string | null;
    metadata: Record<string, string>;
    /**
     * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
     */
    environment: "sandbox" | "live";
    /**
     * When the object was created.
     */
    createdAt: string;
    occurredAt: string;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface InvoicePaidEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "invoice.paid";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    invoiceId: `inv_${string}`;
    customerId: `cus_${string}`;
    merchantId: `mer_${string}`;
    subscriptionId: `sub_${string}` | null;
    billingReason:
      | "subscription_create"
      | "subscription_cycle"
      | "subscription_trial"
      | "subscription_update"
      | "manual"
      | (string & {});
    collectionMethod: "charge_automatically" | "send_invoice" | (string & {});
    status:
      "draft" | "open" | "paid" | "void" | "uncollectible" | (string & {});
    currency: string;
    amountDue: number | null;
    amountPaid: number;
    amountRemaining: number | null;
    attemptCount: number;
    nextPaymentAttempt: string | null;
    dueDate: string | null;
    periodStart: string | null;
    periodEnd: string | null;
    lines: {
      id: `il_${string}`;
      object: "invoice_line";
      kind: "item" | "proration" | "manual" | (string & {});
      name: string;
      quantity: number;
      unitAmount: number;
      amount: number;
      taxBehavior: "inclusive" | "exclusive";
      priceId: `price_${string}` | null;
      productId: `prod_${string}` | null;
      periodStart: string | null;
      periodEnd: string | null;
    }[];
    billDocumentId: `doc_${string}` | null;
    finalizedAt: string | null;
    paidAt: string | null;
    voidedAt: string | null;
    metadata: Record<string, string>;
    /**
     * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
     */
    environment: "sandbox" | "live";
    /**
     * When the object was created.
     */
    createdAt: string;
    occurredAt: string;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface InvoicePaymentFailedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "invoice.payment_failed";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    invoiceId: `inv_${string}`;
    customerId: `cus_${string}`;
    merchantId: `mer_${string}`;
    subscriptionId: `sub_${string}` | null;
    billingReason:
      | "subscription_create"
      | "subscription_cycle"
      | "subscription_trial"
      | "subscription_update"
      | "manual"
      | (string & {});
    collectionMethod: "charge_automatically" | "send_invoice" | (string & {});
    status:
      "draft" | "open" | "paid" | "void" | "uncollectible" | (string & {});
    currency: string;
    amountDue: number | null;
    amountPaid: number;
    amountRemaining: number | null;
    attemptCount: number;
    nextPaymentAttempt: string | null;
    dueDate: string | null;
    periodStart: string | null;
    periodEnd: string | null;
    lines: {
      id: `il_${string}`;
      object: "invoice_line";
      kind: "item" | "proration" | "manual" | (string & {});
      name: string;
      quantity: number;
      unitAmount: number;
      amount: number;
      taxBehavior: "inclusive" | "exclusive";
      priceId: `price_${string}` | null;
      productId: `prod_${string}` | null;
      periodStart: string | null;
      periodEnd: string | null;
    }[];
    billDocumentId: `doc_${string}` | null;
    finalizedAt: string | null;
    paidAt: string | null;
    voidedAt: string | null;
    metadata: Record<string, string>;
    /**
     * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
     */
    environment: "sandbox" | "live";
    /**
     * When the object was created.
     */
    createdAt: string;
    occurredAt: string;
    paymentId: `pay_${string}`;
    failure: {
      code:
        | "card_declined"
        | "processing_error"
        | "verified_not_charged"
        | "capture_reconciled"
        | (string & {});
    };
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface InvoiceMarkedUncollectibleEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "invoice.marked_uncollectible";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    invoiceId: `inv_${string}`;
    customerId: `cus_${string}`;
    merchantId: `mer_${string}`;
    subscriptionId: `sub_${string}` | null;
    billingReason:
      | "subscription_create"
      | "subscription_cycle"
      | "subscription_trial"
      | "subscription_update"
      | "manual"
      | (string & {});
    collectionMethod: "charge_automatically" | "send_invoice" | (string & {});
    status:
      "draft" | "open" | "paid" | "void" | "uncollectible" | (string & {});
    currency: string;
    amountDue: number | null;
    amountPaid: number;
    amountRemaining: number | null;
    attemptCount: number;
    nextPaymentAttempt: string | null;
    dueDate: string | null;
    periodStart: string | null;
    periodEnd: string | null;
    lines: {
      id: `il_${string}`;
      object: "invoice_line";
      kind: "item" | "proration" | "manual" | (string & {});
      name: string;
      quantity: number;
      unitAmount: number;
      amount: number;
      taxBehavior: "inclusive" | "exclusive";
      priceId: `price_${string}` | null;
      productId: `prod_${string}` | null;
      periodStart: string | null;
      periodEnd: string | null;
    }[];
    billDocumentId: `doc_${string}` | null;
    finalizedAt: string | null;
    paidAt: string | null;
    voidedAt: string | null;
    metadata: Record<string, string>;
    /**
     * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
     */
    environment: "sandbox" | "live";
    /**
     * When the object was created.
     */
    createdAt: string;
    occurredAt: string;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface InvoiceVoidedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "invoice.voided";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    invoiceId: `inv_${string}`;
    customerId: `cus_${string}`;
    merchantId: `mer_${string}`;
    subscriptionId: `sub_${string}` | null;
    billingReason:
      | "subscription_create"
      | "subscription_cycle"
      | "subscription_trial"
      | "subscription_update"
      | "manual"
      | (string & {});
    collectionMethod: "charge_automatically" | "send_invoice" | (string & {});
    status:
      "draft" | "open" | "paid" | "void" | "uncollectible" | (string & {});
    currency: string;
    amountDue: number | null;
    amountPaid: number;
    amountRemaining: number | null;
    attemptCount: number;
    nextPaymentAttempt: string | null;
    dueDate: string | null;
    periodStart: string | null;
    periodEnd: string | null;
    lines: {
      id: `il_${string}`;
      object: "invoice_line";
      kind: "item" | "proration" | "manual" | (string & {});
      name: string;
      quantity: number;
      unitAmount: number;
      amount: number;
      taxBehavior: "inclusive" | "exclusive";
      priceId: `price_${string}` | null;
      productId: `prod_${string}` | null;
      periodStart: string | null;
      periodEnd: string | null;
    }[];
    billDocumentId: `doc_${string}` | null;
    finalizedAt: string | null;
    paidAt: string | null;
    voidedAt: string | null;
    metadata: Record<string, string>;
    /**
     * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
     */
    environment: "sandbox" | "live";
    /**
     * When the object was created.
     */
    createdAt: string;
    occurredAt: string;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface InvoiceUpdatedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "invoice.updated";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    invoiceId: `inv_${string}`;
    customerId: `cus_${string}`;
    merchantId: `mer_${string}`;
    subscriptionId: `sub_${string}` | null;
    billingReason:
      | "subscription_create"
      | "subscription_cycle"
      | "subscription_trial"
      | "subscription_update"
      | "manual"
      | (string & {});
    collectionMethod: "charge_automatically" | "send_invoice" | (string & {});
    status:
      "draft" | "open" | "paid" | "void" | "uncollectible" | (string & {});
    currency: string;
    amountDue: number | null;
    amountPaid: number;
    amountRemaining: number | null;
    attemptCount: number;
    nextPaymentAttempt: string | null;
    dueDate: string | null;
    periodStart: string | null;
    periodEnd: string | null;
    lines: {
      id: `il_${string}`;
      object: "invoice_line";
      kind: "item" | "proration" | "manual" | (string & {});
      name: string;
      quantity: number;
      unitAmount: number;
      amount: number;
      taxBehavior: "inclusive" | "exclusive";
      priceId: `price_${string}` | null;
      productId: `prod_${string}` | null;
      periodStart: string | null;
      periodEnd: string | null;
    }[];
    billDocumentId: `doc_${string}` | null;
    finalizedAt: string | null;
    paidAt: string | null;
    voidedAt: string | null;
    metadata: Record<string, string>;
    /**
     * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
     */
    environment: "sandbox" | "live";
    /**
     * When the object was created.
     */
    createdAt: string;
    occurredAt: string;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface TaxDocumentIssuedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "tax_document.issued";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    documentId: `doc_${string}`;
    documentType:
      | "code_300"
      | "code_305"
      | "code_310"
      | "code_320"
      | "code_330"
      | "code_331"
      | "code_332"
      | "code_345"
      | "code_348"
      | "code_400";
    number: number;
    total: number;
    currency: "ILS" | (string & {});
    documentCurrency: string;
    fxRate: string | null;
    fxRateDate: string | null;
    allocation:
      | {
          status: "pending" | (string & {});
        }
      | {
          status: "skipped" | (string & {});
          reason:
            | "below_threshold"
            | "customer_not_dealer"
            | "no_vat"
            | "osek_patur"
            | (string & {});
        };
    paymentId: `pay_${string}` | null;
    subscriptionId: `sub_${string}` | null;
    relatedDocumentId: `doc_${string}` | null;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface TaxDocumentCancelledEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "tax_document.cancelled";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    documentId: `doc_${string}`;
    documentType:
      | "code_300"
      | "code_305"
      | "code_310"
      | "code_320"
      | "code_330"
      | "code_331"
      | "code_332"
      | "code_345"
      | "code_348"
      | "code_400";
    producedDocumentIds: `doc_${string}`[];
    reason: string | null;
    paymentId: `pay_${string}` | null;
    subscriptionId: `sub_${string}` | null;
    relatedDocumentId: `doc_${string}` | null;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface TaxDocumentCreditedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "tax_document.credited";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    documentId: `doc_${string}`;
    documentType:
      | "code_300"
      | "code_305"
      | "code_310"
      | "code_320"
      | "code_330"
      | "code_331"
      | "code_332"
      | "code_345"
      | "code_348"
      | "code_400";
    producedDocumentIds: `doc_${string}`[];
    reason: string | null;
    paymentId: `pay_${string}` | null;
    subscriptionId: `sub_${string}` | null;
    relatedDocumentId: `doc_${string}` | null;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface TaxDocumentHeldByAuthorityEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "tax_document.held_by_authority";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    documentId: `doc_${string}`;
    errorCodes: number[];
    paymentId: `pay_${string}` | null;
    subscriptionId: `sub_${string}` | null;
    relatedDocumentId: `doc_${string}` | null;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface TaxAuthorityAllocationApprovedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "tax_authority.allocation_approved";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    documentId: `doc_${string}`;
    confirmationNumber: string;
    confirmationNumberShort: string;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface TaxAuthorityAllocationRejectedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "tax_authority.allocation_rejected";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    documentId: `doc_${string}`;
    errorCodes: number[];
    paymentId: `pay_${string}` | null;
    subscriptionId: `sub_${string}` | null;
    relatedDocumentId: `doc_${string}` | null;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface CustomerCreatedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "customer.created";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    customerId: `cus_${string}`;
    occurredAt: string;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface CustomerUpdatedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "customer.updated";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    customerId: `cus_${string}`;
    occurredAt: string;
    changedFields: (
      | "name"
      | "email"
      | "phoneNumber"
      | "type"
      | "businessType"
      | "vatNumber"
      | "countryCode"
      | "address"
      | "externalCustomerId"
      | "metadata"
      | "computerizedDocsConsent"
      | "erased"
      | (string & {})
    )[];
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface MerchantEnrolledEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "merchant.enrolled";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    merchantId: `mer_${string}`;
    externalMerchantId: string | null;
    enrolledAt: string;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface MerchantRemovedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "merchant.removed";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    merchantId: `mer_${string}`;
    externalMerchantId: string | null;
    removedAt: string;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface MerchantUpdatedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "merchant.updated";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    merchantId: `mer_${string}`;
    externalMerchantId: string | null;
    changedFields: (
      | "externalMerchantId"
      | "displayName"
      | "isDefault"
      | "claimed"
      | (string & {})
    )[];
    occurredAt: string;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface PaymentMethodAttachedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "payment_method.attached";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    paymentMethodId: `pm_${string}`;
    customerId: `cus_${string}`;
    merchantId: `mer_${string}`;
    type: "card" | (string & {});
    occurredAt: string;
    checkoutSessionId: `cs_${string}` | null;
    subscriptionId: `sub_${string}` | null;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface PaymentMethodDetachedEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "payment_method.detached";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    paymentMethodId: `pm_${string}`;
    customerId: `cus_${string}`;
    merchantId: `mer_${string}`;
    type: "card" | (string & {});
    occurredAt: string;
    source: "api" | "dashboard" | "portal" | "checkout" | (string & {});
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

export interface PaymentMethodExpiringEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  type: "payment_method.expiring";
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  data: {
    paymentMethodId: `pm_${string}`;
    customerId: `cus_${string}`;
    merchantId: `mer_${string}`;
    type: "card" | (string & {});
    occurredAt: string;
    subscriptionIds: `sub_${string}`[];
    expiresAt: string;
  };
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent. Each attempt has its own; the event's `id` stays the same.
   */
  timestamp: string;
}

/**
 * The event types this version knows. New types may be added: see `UnknownEvent`.
 */
export const EVENT_TYPES = [
  "payment.authorized",
  "payment.completed",
  "payment.failed",
  "payment.cancelled",
  "payment.processing",
  "payment.refunded",
  "checkout.session.completed",
  "checkout.session.expired",
  "refund.failed",
  "subscription.created",
  "subscription.updated",
  "subscription.cancelled",
  "subscription.trial_will_end",
  "invoice.finalized",
  "invoice.paid",
  "invoice.payment_failed",
  "invoice.marked_uncollectible",
  "invoice.voided",
  "invoice.updated",
  "tax_document.issued",
  "tax_document.cancelled",
  "tax_document.credited",
  "tax_document.held_by_authority",
  "tax_authority.allocation_approved",
  "tax_authority.allocation_rejected",
  "customer.created",
  "customer.updated",
  "merchant.enrolled",
  "merchant.removed",
  "merchant.updated",
  "payment_method.attached",
  "payment_method.detached",
  "payment_method.expiring",
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

/**
 * A webhook delivery's event of a type this version knows: a `switch` on `type` narrows it.
 */
export type KnownWebpayEvent =
  | PaymentAuthorizedEvent
  | PaymentCompletedEvent
  | PaymentFailedEvent
  | PaymentCancelledEvent
  | PaymentProcessingEvent
  | PaymentRefundedEvent
  | CheckoutSessionCompletedEvent
  | CheckoutSessionExpiredEvent
  | RefundFailedEvent
  | SubscriptionCreatedEvent
  | SubscriptionUpdatedEvent
  | SubscriptionCancelledEvent
  | SubscriptionTrialWillEndEvent
  | InvoiceFinalizedEvent
  | InvoicePaidEvent
  | InvoicePaymentFailedEvent
  | InvoiceMarkedUncollectibleEvent
  | InvoiceVoidedEvent
  | InvoiceUpdatedEvent
  | TaxDocumentIssuedEvent
  | TaxDocumentCancelledEvent
  | TaxDocumentCreditedEvent
  | TaxDocumentHeldByAuthorityEvent
  | TaxAuthorityAllocationApprovedEvent
  | TaxAuthorityAllocationRejectedEvent
  | CustomerCreatedEvent
  | CustomerUpdatedEvent
  | MerchantEnrolledEvent
  | MerchantRemovedEvent
  | MerchantUpdatedEvent
  | PaymentMethodAttachedEvent
  | PaymentMethodDetachedEvent
  | PaymentMethodExpiringEvent;

/**
 * A webhook delivery's event of a type this version does not know (event types are open): its `type` and `data` as they are.
 */
export interface UnknownEvent {
  /**
   * The event's id, `evt_…`.
   */
  id: string;
  /**
   * The object's type: always `event`.
   */
  object: "event";
  /**
   * The event type. New types may be added; treat an unknown one as unknown.
   */
  type: string;
  /**
   * The API version `data` is rendered in.
   */
  apiVersion: string;
  /**
   * `sandbox` or `live`: the object's environment. A key sees only its own environment's objects.
   */
  environment: "sandbox" | "live";
  /**
   * The merchant the event is about, `mer_…`.
   */
  merchantId: string | null;
  /**
   * The object of the event, in the shape of its type.
   */
  data: Record<string, unknown>;
  /**
   * When the object was created.
   */
  createdAt: string;
  /**
   * When this delivery attempt was sent.
   */
  timestamp: string;
}

/**
 * A webhook delivery's event, as `Webpay.webhooks.constructEvent` returns it. `Webpay.webhooks.isKnownEvent(event)` tells a `KnownWebpayEvent`, whose `type` narrows it, from an `UnknownEvent` of a type added after this version: TypeScript cannot narrow a union with an open member directly.
 */
export type WebpayEvent = KnownWebpayEvent | UnknownEvent;

/**
 * Every POST of the API (its path in OpenAPI form), as its generated method sends it: for `rawRequest`. The SDK's own table, not part of its API.
 *
 * @internal
 */
export const POST_OPERATIONS: readonly {
  path: string;
  idempotency: "auto" | "caller";
  retries: boolean;
}[] = [
  { path: "/v1/checkout/sessions", idempotency: "auto", retries: true },
  {
    path: "/v1/checkout/sessions/{id}/expire",
    idempotency: "auto",
    retries: true,
  },
  { path: "/v1/payments/{id}", idempotency: "auto", retries: true },
  { path: "/v1/payments", idempotency: "caller", retries: true },
  { path: "/v1/payments/{id}/capture", idempotency: "auto", retries: true },
  { path: "/v1/payments/{id}/cancel", idempotency: "auto", retries: true },
  {
    path: "/v1/payments/{id}/modify-items",
    idempotency: "auto",
    retries: true,
  },
  { path: "/v1/payment-links", idempotency: "auto", retries: true },
  { path: "/v1/payment-links/{id}", idempotency: "auto", retries: true },
  { path: "/v1/refunds", idempotency: "caller", retries: true },
  { path: "/v1/customers", idempotency: "auto", retries: true },
  { path: "/v1/customers/{id}", idempotency: "auto", retries: true },
  { path: "/v1/payment-methods/{id}", idempotency: "auto", retries: true },
  {
    path: "/v1/payment-methods/{id}/detach",
    idempotency: "auto",
    retries: true,
  },
  { path: "/v1/products", idempotency: "auto", retries: true },
  { path: "/v1/products/{id}", idempotency: "auto", retries: true },
  { path: "/v1/prices", idempotency: "auto", retries: true },
  { path: "/v1/prices/{id}", idempotency: "auto", retries: true },
  { path: "/v1/subscriptions/{id}/cancel", idempotency: "auto", retries: true },
  { path: "/v1/subscriptions/{id}/keep", idempotency: "auto", retries: true },
  { path: "/v1/invoices", idempotency: "auto", retries: true },
  { path: "/v1/invoices/{id}", idempotency: "auto", retries: true },
  { path: "/v1/invoices/{id}/finalize", idempotency: "auto", retries: true },
  { path: "/v1/invoices/{id}/send", idempotency: "auto", retries: false },
  { path: "/v1/invoices/{id}/void", idempotency: "auto", retries: true },
  {
    path: "/v1/invoices/{id}/mark-uncollectible",
    idempotency: "auto",
    retries: true,
  },
  { path: "/v1/invoices/{id}/pay", idempotency: "caller", retries: true },
  { path: "/v1/merchants", idempotency: "auto", retries: true },
  {
    path: "/v1/merchants/{id}/onboarding-links",
    idempotency: "auto",
    retries: false,
  },
  { path: "/v1/merchants/{id}", idempotency: "auto", retries: true },
  { path: "/v1/billing-portal/sessions", idempotency: "auto", retries: true },
  {
    path: "/v1/sandbox/checkout/sessions/{id}/simulate",
    idempotency: "auto",
    retries: true,
  },
  {
    path: "/v1/sandbox/webhook-endpoints/{id}/test-event",
    idempotency: "auto",
    retries: false,
  },
  {
    path: "/v1/sandbox/payment-methods/{id}/next-charge",
    idempotency: "auto",
    retries: true,
  },
  {
    path: "/v1/sandbox/payment-methods/{id}/next-charge/clear",
    idempotency: "auto",
    retries: true,
  },
  {
    path: "/v1/sandbox/subscriptions/{id}/renew",
    idempotency: "auto",
    retries: false,
  },
];

/**
 * The parameters of `checkout.sessions.create`.
 */
export interface CheckoutSessionsCreateParams {
  /**
   * What the session does. `subscription` starts a subscription from recurring lines, with a trial when `trialPeriodDays` is set; a recurring price in a `payment` session is `400 recurring_requires_subscription_mode`. `setup` saves the customer's card with no payment: the page shows the setup mandate for `setupFutureUsage` (required), the card is checked with a hold of ₪1, released at once, and nothing is charged; it takes `customerId`, and no `items`, `savedPaymentMethodOptions`, `captureMethod: manual`, `customerConsentsToComputerizedDocuments` or `phoneNumberCollection.enabled: true` (`400 parameter_invalid`). Live: needs a terminal webpay verified for saved-card charges (`412 terminal_not_recurring_ready`); at most 5 setup sessions per customer a day (`429 rate_limited`).
   */
  mode?: "payment" | "subscription" | "setup";
  /**
   * A trial, in days: the card is checked with a hold of ₪1, released at once, nothing is charged, and the first charge falls at the trial's end. Needs `mode: subscription`, only recurring lines, and a customer with an email.
   */
  trialPeriodDays?: number;
  /**
   * The business enrolled in your project that receives this payment (`mer_…`). Omit it for the project's default merchant: once the project is a platform (a second business enrolled, or platform features turned on), a default set automatically no longer applies (`400 merchant_required`).
   */
  merchantId?: string;
  /**
   * The customer (`cus_…`). Omit it for a guest checkout.
   */
  customerId?: string;
  /**
   * The lines. Required in modes `payment` and `subscription` (`400 parameter_missing`); refused in mode `setup`, which has none.
   */
  items?: {
    /**
     * A price of the business (`price_…`).
     */
    priceId?: string;
    /**
     * How many units. Default 1.
     */
    quantity?: number;
    /**
     * An inline line's name, as the payer sees it.
     */
    name?: string;
    /**
     * In minor units of the currency, as `taxBehavior` says.
     */
    unitPrice?: number;
    /**
     * An inline line's description.
     */
    description?: string;
    /**
     * An inline line's image, shown on the checkout page.
     */
    imageUrl?: string;
    /**
     * Whether `unitPrice` includes VAT. `unspecified` (the default) takes the business's default for the project, else `inclusive`.
     */
    taxBehavior?: "unspecified" | "inclusive" | "exclusive";
    /**
     * Your own key-value pairs: up to 50 keys of 1 to 40 characters (no `[` or `]`), each value a string of up to 500. Never shown to the payer, never printed on a document.
     */
    metadata?: Record<string, string>;
  }[];
  /**
   * What the payer is paying for, such as an order number.
   */
  name: string;
  /**
   * More about what the payer is paying for.
   */
  description: string;
  /**
   * Shown to the payer on the checkout page, and printed on the payment's tax documents.
   */
  note?: string;
  /**
   * ISO 4217, three letters. Required: there is no default.
   */
  currency: string;
  /**
   * Your own key-value pairs: up to 50 keys of 1 to 40 characters (no `[` or `]`), each value a string of up to 500. Never shown to the payer, never printed on a document.
   */
  metadata?: Record<string, string>;
  /**
   * Where the payer goes after paying, `http` or `https`. `{CHECKOUT_SESSION_ID}` in it (or `%7BCHECKOUT_SESSION_ID%7D`) is replaced with the session's id (`cs_…`) when the payer is sent there; the session keeps the URL as given.
   */
  successUrl?: string;
  /**
   * Where the payer goes on cancelling, `http` or `https`. Without one, the page shows no way back.
   */
  cancelUrl?: string;
  /**
   * `enabled: true`: the session asks the payer for a phone, and requires it (the checkout page's field comes with the new payer page). A guest payer's customer record keeps it. Default: not asked.
   */
  phoneNumberCollection?: {
    /**
     * Whether the session asks the payer for a phone.
     */
    enabled: boolean;
  };
  /**
   * How long the session is payable, 30 to 1440 minutes (the default: 24 hours). `expiresAt` on the session is the truth.
   */
  expirationMinutes?: number;
  /**
   * `auto`: captured as soon as the payer authorizes. `manual`: the payment is held `authorized` until you capture it. Recurring prices take `auto` only.
   */
  captureMethod?: "auto" | "manual";
  /**
   * `true` when your platform obtained the payer's consent to receive the tax document by email as a computerized document (section 18ב).
   */
  customerConsentsToComputerizedDocuments?: boolean;
  /**
   * Save the payer's card for this usage when the payment succeeds: the page shows the mandate, and paying is agreeing to it. Needs `customerId` and `mode: payment`; not with `savedPaymentMethodOptions.paymentMethodSave: enabled` (one way to save per session). In mode `setup` it is required: the card is saved for this usage with no payment, under the setup mandate the page shows. Live: needs a terminal webpay verified for saved-card charges (`412 terminal_not_recurring_ready`).
   */
  setupFutureUsage?: "on_session" | "off_session";
  /**
   * The payer's page and the customer's saved cards: a box to save the card (`paymentMethodSave`, for `paymentMethodSaveUsage`), and which saved cards the page lists and lets the payer remove. Needs `customerId` (`400 save_requires_customer`) and `mode: payment`. The listing and removal keys are refused with `captureMethod: manual`. Every key left out takes its default.
   */
  savedPaymentMethodOptions?: {
    /**
     * Offer the payer a box to save the card. Default `disabled`.
     */
    paymentMethodSave?: "enabled" | "disabled";
    /**
     * What the saved card may be charged for; needs `paymentMethodSave: enabled`. `off_session`: the box is labelled with the off-session mandate. Default `on_session`.
     */
    paymentMethodSaveUsage?: "on_session" | "off_session";
    /**
     * List the customer's saved cards on the page. Default `disabled`.
     */
    paymentMethodRedisplay?: "enabled" | "disabled";
    /**
     * Which saved cards are listed, by their `allowRedisplay`. Default: `always` only.
     */
    allowRedisplayFilters?: ("always" | "limited" | "unspecified")[];
    /**
     * At most this many cards are listed. Default 3.
     */
    paymentMethodRedisplayLimit?: number;
    /**
     * Let the payer remove a listed card. Default `disabled`.
     */
    paymentMethodRemove?: "enabled" | "disabled";
  };
}

/**
 * The parameters of `checkout.sessions.list`.
 */
export interface CheckoutSessionsListParams {
  /**
   * How many objects to return, 1 to 100. Default 10.
   */
  limit?: number;
  /**
   * Returns the page after this object: pass the `id` of the last object of the page you have. Send `startingAfter` or `endingBefore`, not both.
   */
  startingAfter?: string;
  /**
   * Returns the page before this object: pass the `id` of the first object of the page you have.
   */
  endingBefore?: string;
  /**
   * Only the objects created in this window: any of `created[gte]`, `created[gt]`, `created[lte]` and `created[lt]`.
   */
  created?: {
    /**
     * Created at or after this time.
     */
    gte?: string;
    /**
     * Created after this time.
     */
    gt?: string;
    /**
     * Created at or before this time.
     */
    lte?: string;
    /**
     * Created before this time.
     */
    lt?: string;
  };
  /**
   * The sessions whose `status` this is now.
   */
  status?: "open" | "complete" | "expired";
  /**
   * The sessions made from this payment link (`plink_…`).
   */
  paymentLinkId?: string;
  /**
   * The sessions of this customer (`cus_…`).
   */
  customerId?: string;
  /**
   * The session created by the `POST /v1/checkout/sessions` sent with this `Idempotency-Key`. The key of a `POST /v1/payments` finds its payment instead: `GET /v1/payments?idempotencyKey=…`. Found while webpay keeps the key's record: 30 days from the first request, then it is deleted (only the key of a `POST /v1/payments` whose charge is unresolved is kept longer). An empty list proves nothing: the key may never have been used, its request may have been refused before anything was written, or its record may be gone. So never send the request again with a new key because nothing was found. The key travels in the query string: keep it out of your own logs.
   */
  idempotencyKey?: string;
}

/**
 * The parameters of `checkout.sessions.expire`.
 */
export type CheckoutSessionsExpireParams = Record<string, never>;

/**
 * The parameters of `payments.update`.
 */
export interface PaymentsUpdateParams {
  /**
   * More about what the payer paid for; `null` clears it.
   */
  description?: string | null;
  /**
   * Shown at checkout, and on the tax documents issued from now on.
   */
  note?: string | null;
  /**
   * Merged into the stored keys: a key you send is set, a key set to `""` is removed, and `null` removes every key. Up to 50 keys in all.
   */
  metadata?: Record<string, string> | null;
}

/**
 * The parameters of `payments.list`.
 */
export interface PaymentsListParams {
  /**
   * How many objects to return, 1 to 100. Default 10.
   */
  limit?: number;
  /**
   * Returns the page after this object: pass the `id` of the last object of the page you have. Send `startingAfter` or `endingBefore`, not both.
   */
  startingAfter?: string;
  /**
   * Returns the page before this object: pass the `id` of the first object of the page you have.
   */
  endingBefore?: string;
  /**
   * Only the objects created in this window: any of `created[gte]`, `created[gt]`, `created[lte]` and `created[lt]`.
   */
  created?: {
    /**
     * Created at or after this time.
     */
    gte?: string;
    /**
     * Created after this time.
     */
    gt?: string;
    /**
     * Created at or before this time.
     */
    lte?: string;
    /**
     * Created before this time.
     */
    lt?: string;
  };
  /**
   * The payments whose `status` this is now.
   */
  status?:
    | "authorized"
    | "processing"
    | "completed"
    | "failed"
    | "cancelled"
    | "refunding"
    | "refunded";
  /**
   * This customer's payments (`cus_…`).
   */
  customerId?: string;
  /**
   * The payments routed to this business (`mer_…`).
   */
  merchantId?: string;
  /**
   * This subscription's payments (`sub_…`): the one that started it and its renewals.
   */
  subscriptionId?: string;
  /**
   * The payments of this invoice (`inv_…`): a renewal's charges, a payment on its pay page, or a signup's payment.
   */
  invoiceId?: string;
  /**
   * The payment made by the `POST /v1/payments` sent with this `Idempotency-Key` (a saved-card charge). A checkout session's key finds its session: `GET /v1/checkout/sessions?idempotencyKey=…`. Found while webpay keeps the key's record: 30 days from the first request, then it is deleted (only the key of a `POST /v1/payments` whose charge is unresolved is kept longer). An empty list proves nothing: the key may never have been used, its request may have been refused before anything was written, or its record may be gone. So never send the request again with a new key because nothing was found. The key travels in the query string: keep it out of your own logs.
   */
  idempotencyKey?: string;
}

/**
 * The parameters of `payments.create`.
 */
export interface PaymentsCreateParams {
  /**
   * The customer whose card is charged (`cus_…`).
   */
  customerId: string;
  /**
   * The customer's saved card (`pm_…`): saved on the terminal the business selects for your project now, with the customer's consent to charges when they are not paying themselves (a session with `setupFutureUsage: off_session`, the off-session box, or `mode: setup`).
   */
  paymentMethodId: string;
  /**
   * The business enrolled in your project that receives this payment (`mer_…`). Omit it for the project's default merchant, as for a checkout session.
   */
  merchantId?: string;
  /**
   * The lines charged, at least one.
   */
  items: {
    /**
     * A price of the business (`price_…`).
     */
    priceId?: string;
    /**
     * How many units. Default 1.
     */
    quantity?: number;
    /**
     * An inline line's name, as the payer sees it.
     */
    name?: string;
    /**
     * In minor units of the currency, as `taxBehavior` says.
     */
    unitPrice?: number;
    /**
     * An inline line's description.
     */
    description?: string;
    /**
     * An inline line's image, shown on the checkout page.
     */
    imageUrl?: string;
    /**
     * Whether `unitPrice` includes VAT. `unspecified` (the default) takes the business's default for the project, else `inclusive`.
     */
    taxBehavior?: "unspecified" | "inclusive" | "exclusive";
    /**
     * Your own key-value pairs: up to 50 keys of 1 to 40 characters (no `[` or `]`), each value a string of up to 500. Never shown to the payer, never printed on a document.
     */
    metadata?: Record<string, string>;
  }[];
  /**
   * ISO 4217, three letters. Required: there is no default.
   */
  currency: string;
  /**
   * What the customer is paying for, such as an order number.
   */
  name: string;
  /**
   * More about what the customer is paying for.
   */
  description?: string;
  /**
   * Your own key-value pairs: up to 50 keys of 1 to 40 characters (no `[` or `]`), each value a string of up to 500. Never shown to the payer, never printed on a document.
   */
  metadata?: Record<string, string>;
  /**
   * `true`: the customer is not present. The only value: a payer who is present pays on a checkout page.
   */
  offSession: true;
  /**
   * `true`: the card is charged by this request. The only value: there is no payment to confirm later.
   */
  confirm: true;
  /**
   * `true` when your platform obtained the payer's consent to receive the tax document by email as a computerized document (section 18ב).
   */
  customerConsentsToComputerizedDocuments?: boolean;
}

/**
 * The parameters of `payments.capture`.
 */
export type PaymentsCaptureParams = Record<string, never>;

/**
 * The parameters of `payments.cancel`.
 */
export type PaymentsCancelParams = Record<string, never>;

/**
 * The parameters of `payments.modifyItems`.
 */
export interface PaymentsModifyItemsParams {
  /**
   * Changes to the quantity or unit price of existing lines. Each line at most once.
   */
  modifications?: {
    /**
     * The line (`li_…`).
     */
    itemId: string;
    /**
     * The line's new quantity.
     */
    quantity?: number;
    /**
     * The line's new unit price, in minor units, as the line's `taxBehavior` says.
     */
    unitPrice?: number;
  }[];
  /**
   * Units carved off an existing line into a new line, after any modification of that line. At least one unit stays on the source.
   */
  splits?: {
    /**
     * The source line (`li_…`).
     */
    itemId: string;
    /**
     * The units moved to the new line.
     */
    quantity: number;
    /**
     * The new line's unit price, in minor units.
     */
    unitPrice: number;
    /**
     * The new line's name. Default: the source line's.
     */
    name?: string;
    /**
     * The new line's description. Default: the source line's.
     */
    description?: string;
    /**
     * The new line's image. Default: the source line's.
     */
    imageUrl?: string;
    /**
     * The new line's key-value pairs. Default: the source line's.
     */
    metadata?: Record<string, string>;
  }[];
}

/**
 * The parameters of `paymentLinks.create`.
 */
export interface PaymentLinksCreateParams {
  /**
   * The business the link sells for, `mer_…`, fixed for the link's life. Left out: the project's default merchant, decided now.
   */
  merchantId?: string;
  /**
   * 1 to 20 items, each price once. They never change: a new price is a new link.
   */
  items: {
    /**
     * An active one-time price of the link's business, in the key's environment (`price_…`).
     */
    priceId: string;
    /**
     * 1 to 99; default 1.
     */
    quantity?: number;
    /**
     * Lets the payer choose the quantity, from `minimum` (default 1) to `maximum` (default 99); `quantity` must be within them.
     */
    adjustableQuantity?: {
      /**
       * `true` lets the payer choose the quantity.
       */
      enabled: boolean;
      /**
       * The least a payer may choose.
       */
      minimum?: number;
      /**
       * The most a payer may choose.
       */
      maximum?: number;
    };
  }[];
  /**
   * How many sales the link accepts. Left out: no limit. Never below the link's `completedCount`.
   */
  completionLimit?: number;
  /**
   * When the link stops taking payments; in the future.
   */
  expiresAt?: string;
  /**
   * Where the payer goes after paying, `http` or `https`.
   */
  successUrl?: string;
  /**
   * Where the payer goes on cancelling, `http` or `https`.
   */
  cancelUrl?: string;
  /**
   * The payments' name. Left out: the first product's name (with `+N` for the other items).
   */
  name?: string;
  /**
   * Shown to the payer on the checkout page.
   */
  note?: string;
  /**
   * Shown on the link's page instead of the offer when it takes no payment.
   */
  inactiveMessage?: string;
  /**
   * Your own key-value pairs: up to 50 keys of 1 to 40 characters (no `[` or `]`), each value a string of up to 500. Never shown to the payer, never printed on a document.
   */
  metadata?: Record<string, string>;
}

/**
 * The parameters of `paymentLinks.list`.
 */
export interface PaymentLinksListParams {
  /**
   * How many objects to return, 1 to 100. Default 10.
   */
  limit?: number;
  /**
   * Returns the page after this object: pass the `id` of the last object of the page you have. Send `startingAfter` or `endingBefore`, not both.
   */
  startingAfter?: string;
  /**
   * Returns the page before this object: pass the `id` of the first object of the page you have.
   */
  endingBefore?: string;
  /**
   * Only the objects created in this window: any of `created[gte]`, `created[gt]`, `created[lte]` and `created[lt]`.
   */
  created?: {
    /**
     * Created at or after this time.
     */
    gte?: string;
    /**
     * Created after this time.
     */
    gt?: string;
    /**
     * Created at or before this time.
     */
    lte?: string;
    /**
     * Created before this time.
     */
    lt?: string;
  };
  /**
   * `true`: only the active links; `false`: only the inactive.
   */
  active?: boolean;
  /**
   * Only this business's links (`mer_…`).
   */
  merchantId?: string;
}

/**
 * The parameters of `paymentLinks.update`.
 */
export interface PaymentLinksUpdateParams {
  /**
   * `false` stops new payments; `true` resumes them.
   */
  active?: boolean;
  /**
   * How many sales the link accepts. Left out: no limit. Never below the link's `completedCount`.
   */
  completionLimit?: number | null;
  /**
   * When the link stops taking payments; in the future.
   */
  expiresAt?: string | null;
  /**
   * Where the payer goes after paying, `http` or `https`.
   */
  successUrl?: string | null;
  /**
   * Where the payer goes on cancelling, `http` or `https`.
   */
  cancelUrl?: string | null;
  /**
   * The payments' name. Left out: the first product's name (with `+N` for the other items).
   */
  name?: string | null;
  /**
   * Shown to the payer on the checkout page.
   */
  note?: string | null;
  /**
   * Shown on the link's page instead of the offer when it takes no payment.
   */
  inactiveMessage?: string | null;
  /**
   * Merged into the stored keys: a key you send is set, a key set to `""` is removed, and `null` removes every key. Up to 50 keys in all.
   */
  metadata?: Record<string, string> | null;
}

/**
 * The parameters of `refunds.create`.
 */
export interface RefundsCreateParams {
  /**
   * The payment to refund, `pay_…`.
   */
  paymentId: string;
  /**
   * In the payment currency's minor units, at most what remains to be refunded. Omitted: all that remains. A partial refund of a payment not in ILS is credited at the charge's exchange rate, and is not available when that rate is unavailable or 2 or lower.
   */
  amount?: number;
  /**
   * Why the refund is asked for.
   */
  reason?: "requested_by_customer" | "duplicate" | "fraudulent" | "other";
  /**
   * Your own key-value pairs: up to 50 keys of 1 to 40 characters (no `[` or `]`), each value a string of up to 500. Never shown to the payer, never printed on a document.
   */
  metadata?: Record<string, string>;
}

/**
 * The parameters of `refunds.list`.
 */
export interface RefundsListParams {
  /**
   * How many objects to return, 1 to 100. Default 10.
   */
  limit?: number;
  /**
   * Returns the page after this object: pass the `id` of the last object of the page you have. Send `startingAfter` or `endingBefore`, not both.
   */
  startingAfter?: string;
  /**
   * Returns the page before this object: pass the `id` of the first object of the page you have.
   */
  endingBefore?: string;
  /**
   * Only the objects created in this window: any of `created[gte]`, `created[gt]`, `created[lte]` and `created[lt]`.
   */
  created?: {
    /**
     * Created at or after this time.
     */
    gte?: string;
    /**
     * Created after this time.
     */
    gt?: string;
    /**
     * Created at or before this time.
     */
    lte?: string;
    /**
     * Created before this time.
     */
    lt?: string;
  };
  /**
   * Only this payment's refunds (`pay_…`).
   */
  paymentId?: string;
  /**
   * Only the refunds of this business (`mer_…`).
   */
  merchantId?: string;
  /**
   * The refund created by the `POST /v1/refunds` sent with this `Idempotency-Key`. Found while webpay keeps the key's record: 30 days from the first request, then it is deleted (only the key of a `POST /v1/payments` whose charge is unresolved is kept longer). An empty list proves nothing: the key may never have been used, its request may have been refused before anything was written, or its record may be gone. So never send the request again with a new key because nothing was found. The key travels in the query string: keep it out of your own logs.
   */
  idempotencyKey?: string;
}

/**
 * The parameters of `customers.create`.
 */
export interface CustomersCreateParams {
  /**
   * The customer's name, as its tax documents show it.
   */
  name: string;
  /**
   * The customer's email address.
   */
  email: string;
  /**
   * The customer's phone number.
   */
  phoneNumber?: string;
  /**
   * `individual`: a private person, with no `vatNumber` and no `businessType`. `business`: a business, which may have both. Left out on a create: `business` when a `vatNumber` or a `businessType` is sent, else `individual`. Left out on an update: a `business` stays one; an `individual` sent a `vatNumber` or a `businessType` becomes a `business`. `individual` with a VAT number or a business type, sent or kept, is `400 parameter_invalid`: to make a business private, send `type`, `vatNumber: null` and `businessType: null` together.
   */
  type?: "individual" | "business";
  /**
   * A business customer's registration, as you state it; `null` = not stated. A tax invoice above the allocation threshold asks the tax authority for an allocation number only for a VAT-registered dealer: a customer with a `vatNumber` whose `businessType` is `osek_morshe`, `company`, `partnership` or not stated. Never for `osek_patur`.
   */
  businessType?: "osek_patur" | "osek_morshe" | "company" | "partnership";
  /**
   * The customer's VAT / tax number, for B2B invoicing. Its direction marks (Unicode bidirectional controls) and surrounding whitespace are removed, and it is stored as checked: ASCII letters and digits, with a space, `.`, `-`, `/`, `+` or `*` between them. Anything else is `400 parameter_invalid` with `param: vatNumber`. On an update, `null` clears it, and the number already stored is accepted as it is.
   */
  vatNumber?: string;
  /**
   * ISO 3166-1 alpha-2, upper-case.
   */
  countryCode?: string;
  /**
   * Your own reference for the customer. Not unique.
   */
  externalCustomerId?: string;
  /**
   * The customer's billing address. It replaces the whole address: a part left out is none.
   */
  address?: {
    /**
     * The street and number.
     */
    line1?: string | null;
    /**
     * The apartment, suite or floor.
     */
    line2?: string | null;
    /**
     * The city or town.
     */
    city?: string | null;
    /**
     * The state, county or region.
     */
    state?: string | null;
    /**
     * The postal code.
     */
    postalCode?: string | null;
  };
  /**
   * Your own key-value pairs: up to 50 keys of 1 to 40 characters (no `[` or `]`), each value a string of up to 500. Never shown to the payer, never printed on a document.
   */
  metadata?: Record<string, string>;
  /**
   * `true` when your platform obtained the customer's consent to receive tax documents by email, as computerized documents (section 18ב), from the business `computerizedDocsConsentMerchantId` names, at the customer's email (after this request). Only `true` is accepted; leave it out to record nothing. A consent counts only for the address it was given for: after an email change, send it again for the new one.
   */
  computerizedDocsConsent?: true;
  /**
   * The business the consent is to (`mer_…`), enrolled in your project. Only with `computerizedDocsConsent`. Omit it for the project's default merchant: once the project is a platform (a second business enrolled, or platform features turned on), a default set automatically no longer applies (`400 merchant_required`).
   */
  computerizedDocsConsentMerchantId?: string;
}

/**
 * The parameters of `customers.list`.
 */
export interface CustomersListParams {
  /**
   * How many objects to return, 1 to 100. Default 10.
   */
  limit?: number;
  /**
   * Returns the page after this object: pass the `id` of the last object of the page you have. Send `startingAfter` or `endingBefore`, not both.
   */
  startingAfter?: string;
  /**
   * Returns the page before this object: pass the `id` of the first object of the page you have.
   */
  endingBefore?: string;
  /**
   * Only the objects created in this window: any of `created[gte]`, `created[gt]`, `created[lte]` and `created[lt]`.
   */
  created?: {
    /**
     * Created at or after this time.
     */
    gte?: string;
    /**
     * Created after this time.
     */
    gt?: string;
    /**
     * Created at or before this time.
     */
    lte?: string;
    /**
     * Created before this time.
     */
    lt?: string;
  };
  /**
   * Only the customers with exactly this email address.
   */
  email?: string;
  /**
   * Only the customers with exactly this reference of yours.
   */
  externalCustomerId?: string;
}

/**
 * The parameters of `customers.update`.
 */
export interface CustomersUpdateParams {
  /**
   * The customer's name, as its tax documents show it.
   */
  name?: string;
  /**
   * The customer's email address.
   */
  email?: string;
  /**
   * The customer's phone number.
   */
  phoneNumber?: string | null;
  /**
   * `individual`: a private person, with no `vatNumber` and no `businessType`. `business`: a business, which may have both. Left out on a create: `business` when a `vatNumber` or a `businessType` is sent, else `individual`. Left out on an update: a `business` stays one; an `individual` sent a `vatNumber` or a `businessType` becomes a `business`. `individual` with a VAT number or a business type, sent or kept, is `400 parameter_invalid`: to make a business private, send `type`, `vatNumber: null` and `businessType: null` together.
   */
  type?: "individual" | "business";
  /**
   * A business customer's registration, as you state it; `null` = not stated. A tax invoice above the allocation threshold asks the tax authority for an allocation number only for a VAT-registered dealer: a customer with a `vatNumber` whose `businessType` is `osek_morshe`, `company`, `partnership` or not stated. Never for `osek_patur`.
   */
  businessType?:
    "osek_patur" | "osek_morshe" | "company" | "partnership" | null;
  /**
   * The customer's VAT / tax number, for B2B invoicing. Its direction marks (Unicode bidirectional controls) and surrounding whitespace are removed, and it is stored as checked: ASCII letters and digits, with a space, `.`, `-`, `/`, `+` or `*` between them. Anything else is `400 parameter_invalid` with `param: vatNumber`. On an update, `null` clears it, and the number already stored is accepted as it is.
   */
  vatNumber?: string | null;
  /**
   * ISO 3166-1 alpha-2, upper-case.
   */
  countryCode?: string | null;
  /**
   * The customer's billing address. It replaces the whole address: a part left out is none. `null` clears it.
   */
  address?: {
    /**
     * The street and number.
     */
    line1?: string | null;
    /**
     * The apartment, suite or floor.
     */
    line2?: string | null;
    /**
     * The city or town.
     */
    city?: string | null;
    /**
     * The state, county or region.
     */
    state?: string | null;
    /**
     * The postal code.
     */
    postalCode?: string | null;
  } | null;
  /**
   * Your own reference for the customer. Not unique.
   */
  externalCustomerId?: string | null;
  /**
   * Merged into the stored keys: a key you send is set, a key set to `""` is removed, and `null` removes every key. Up to 50 keys in all.
   */
  metadata?: Record<string, string> | null;
  /**
   * `true` when your platform obtained the customer's consent to receive tax documents by email, as computerized documents (section 18ב), from the business `computerizedDocsConsentMerchantId` names, at the customer's email (after this request). Only `true` is accepted; leave it out to record nothing. A consent counts only for the address it was given for: after an email change, send it again for the new one.
   */
  computerizedDocsConsent?: true;
  /**
   * The business the consent is to (`mer_…`), enrolled in your project. Only with `computerizedDocsConsent`. Omit it for the project's default merchant: once the project is a platform (a second business enrolled, or platform features turned on), a default set automatically no longer applies (`400 merchant_required`).
   */
  computerizedDocsConsentMerchantId?: string;
}

/**
 * The parameters of `paymentMethods.list`.
 */
export interface PaymentMethodsListParams {
  /**
   * How many objects to return, 1 to 100. Default 10.
   */
  limit?: number;
  /**
   * Returns the page after this object: pass the `id` of the last object of the page you have. Send `startingAfter` or `endingBefore`, not both.
   */
  startingAfter?: string;
  /**
   * Returns the page before this object: pass the `id` of the first object of the page you have.
   */
  endingBefore?: string;
  /**
   * Only the objects created in this window: any of `created[gte]`, `created[gt]`, `created[lte]` and `created[lt]`.
   */
  created?: {
    /**
     * Created at or after this time.
     */
    gte?: string;
    /**
     * Created after this time.
     */
    gt?: string;
    /**
     * Created at or before this time.
     */
    lte?: string;
    /**
     * Created before this time.
     */
    lt?: string;
  };
  /**
   * The customer whose cards are listed (`cus_…`). Required.
   */
  customerId: string;
}

/**
 * The parameters of `paymentMethods.update`.
 */
export interface PaymentMethodsUpdateParams {
  /**
   * Display only: a checkout page lists the card only when this is one of its session's `allowRedisplayFilters`. It never lets the card be charged.
   */
  allowRedisplay?: "always" | "limited" | "unspecified";
}

/**
 * The parameters of `paymentMethods.detach`.
 */
export type PaymentMethodsDetachParams = Record<string, never>;

/**
 * The parameters of `products.create`.
 */
export interface ProductsCreateParams {
  /**
   * The business the product is for, `mer_…`. Left out: the project's default merchant.
   */
  merchantId?: string;
  /**
   * The product's name, as the payer sees it.
   */
  name: string;
  /**
   * The product's description.
   */
  description?: string;
  /**
   * An http or https URL.
   */
  imageUrl?: string;
  /**
   * `false` archives the product.
   */
  active?: boolean;
  /**
   * Your own key-value pairs: up to 50 keys of 1 to 40 characters (no `[` or `]`), each value a string of up to 500. Never shown to the payer, never printed on a document.
   */
  metadata?: Record<string, string>;
}

/**
 * The parameters of `products.list`.
 */
export interface ProductsListParams {
  /**
   * How many objects to return, 1 to 100. Default 10.
   */
  limit?: number;
  /**
   * Returns the page after this object: pass the `id` of the last object of the page you have. Send `startingAfter` or `endingBefore`, not both.
   */
  startingAfter?: string;
  /**
   * Returns the page before this object: pass the `id` of the first object of the page you have.
   */
  endingBefore?: string;
  /**
   * Only the objects created in this window: any of `created[gte]`, `created[gt]`, `created[lte]` and `created[lt]`.
   */
  created?: {
    /**
     * Created at or after this time.
     */
    gte?: string;
    /**
     * Created after this time.
     */
    gt?: string;
    /**
     * Created at or before this time.
     */
    lte?: string;
    /**
     * Created before this time.
     */
    lt?: string;
  };
  /**
   * `true`: only the active products; `false`: only the archived.
   */
  active?: boolean;
  /**
   * Only this business's products (`mer_…`).
   */
  merchantId?: string;
}

/**
 * The parameters of `products.update`.
 */
export interface ProductsUpdateParams {
  /**
   * The product's name, as the payer sees it.
   */
  name?: string;
  /**
   * The product's description.
   */
  description?: string | null;
  /**
   * An http or https URL.
   */
  imageUrl?: string | null;
  /**
   * `false` archives the product.
   */
  active?: boolean;
  /**
   * Merged into the stored keys: a key you send is set, a key set to `""` is removed, and `null` removes every key. Up to 50 keys in all.
   */
  metadata?: Record<string, string> | null;
}

/**
 * The parameters of `prices.create`.
 */
export interface PricesCreateParams {
  /**
   * `prod_…`
   */
  productId: string;
  /**
   * `mer_…`. Left out: the product's business. When sent, it must be the product's business.
   */
  merchantId?: string;
  /**
   * In minor units of `currency`, as `taxBehavior` says.
   */
  unitAmount: number;
  /**
   * ISO 4217, three letters; one the business's terminal takes.
   */
  currency: string;
  /**
   * `one_time` (the default) or `recurring`, which bills every `intervalCount` `interval`s.
   */
  type?: "one_time" | "recurring";
  /**
   * Required on a recurring price, refused on a one-time one.
   */
  interval?: "day" | "week" | "month" | "year";
  /**
   * Required on a recurring price, refused on a one-time one.
   */
  intervalCount?: number;
  /**
   * Set once: an `unspecified` price may take `inclusive` or `exclusive` later; then it never changes.
   */
  taxBehavior?: "unspecified" | "inclusive" | "exclusive";
  /**
   * Your own name for the price. Not shown to the payer.
   */
  nickname?: string;
  /**
   * `false`: no new payment can use the price. Default `true`.
   */
  active?: boolean;
  /**
   * Your own key-value pairs: up to 50 keys of 1 to 40 characters (no `[` or `]`), each value a string of up to 500. Never shown to the payer, never printed on a document.
   */
  metadata?: Record<string, string>;
}

/**
 * The parameters of `prices.list`.
 */
export interface PricesListParams {
  /**
   * How many objects to return, 1 to 100. Default 10.
   */
  limit?: number;
  /**
   * Returns the page after this object: pass the `id` of the last object of the page you have. Send `startingAfter` or `endingBefore`, not both.
   */
  startingAfter?: string;
  /**
   * Returns the page before this object: pass the `id` of the first object of the page you have.
   */
  endingBefore?: string;
  /**
   * Only the objects created in this window: any of `created[gte]`, `created[gt]`, `created[lte]` and `created[lt]`.
   */
  created?: {
    /**
     * Created at or after this time.
     */
    gte?: string;
    /**
     * Created after this time.
     */
    gt?: string;
    /**
     * Created at or before this time.
     */
    lte?: string;
    /**
     * Created before this time.
     */
    lt?: string;
  };
  /**
   * Only this product's prices (`prod_…`).
   */
  productId?: string;
  /**
   * `true`: only the active prices; `false`: only the inactive.
   */
  active?: boolean;
  /**
   * Only the prices of this type.
   */
  type?: "one_time" | "recurring";
}

/**
 * The parameters of `prices.update`.
 */
export interface PricesUpdateParams {
  /**
   * Your own name for the price. Not shown to the payer. `null` clears it.
   */
  nickname?: string | null;
  /**
   * `false`: no new payment can use the price.
   */
  active?: boolean;
  /**
   * Set once: an `unspecified` price may take `inclusive` or `exclusive` later; then it never changes.
   */
  taxBehavior?: "unspecified" | "inclusive" | "exclusive";
  /**
   * Merged into the stored keys: a key you send is set, a key set to `""` is removed, and `null` removes every key. Up to 50 keys in all.
   */
  metadata?: Record<string, string> | null;
}

/**
 * The parameters of `subscriptions.list`.
 */
export interface SubscriptionsListParams {
  /**
   * How many objects to return, 1 to 100. Default 10.
   */
  limit?: number;
  /**
   * Returns the page after this object: pass the `id` of the last object of the page you have. Send `startingAfter` or `endingBefore`, not both.
   */
  startingAfter?: string;
  /**
   * Returns the page before this object: pass the `id` of the first object of the page you have.
   */
  endingBefore?: string;
  /**
   * Only the objects created in this window: any of `created[gte]`, `created[gt]`, `created[lte]` and `created[lt]`.
   */
  created?: {
    /**
     * Created at or after this time.
     */
    gte?: string;
    /**
     * Created after this time.
     */
    gt?: string;
    /**
     * Created at or before this time.
     */
    lte?: string;
    /**
     * Created before this time.
     */
    lt?: string;
  };
  /**
   * The subscriptions in this `status`.
   */
  status?:
    "trialing" | "active" | "past_due" | "paused" | "suspended" | "cancelled";
  /**
   * This customer's subscriptions (`cus_…`).
   */
  customerId?: string;
  /**
   * The subscriptions charged to this business (`mer_…`).
   */
  merchantId?: string;
}

/**
 * The parameters of `subscriptions.cancel`.
 */
export interface SubscriptionsCancelParams {
  /**
   * `true`: it ends at the end of the period already paid for, and is not renewed. `false`: it ends now. Required.
   */
  atPeriodEnd: boolean;
}

/**
 * The parameters of `subscriptions.keep`.
 */
export type SubscriptionsKeepParams = Record<string, never>;

/**
 * The parameters of `invoices.list`.
 */
export interface InvoicesListParams {
  /**
   * How many objects to return, 1 to 100. Default 10.
   */
  limit?: number;
  /**
   * Returns the page after this object: pass the `id` of the last object of the page you have. Send `startingAfter` or `endingBefore`, not both.
   */
  startingAfter?: string;
  /**
   * Returns the page before this object: pass the `id` of the first object of the page you have.
   */
  endingBefore?: string;
  /**
   * Only the objects created in this window: any of `created[gte]`, `created[gt]`, `created[lte]` and `created[lt]`.
   */
  created?: {
    /**
     * Created at or after this time.
     */
    gte?: string;
    /**
     * Created after this time.
     */
    gt?: string;
    /**
     * Created at or before this time.
     */
    lte?: string;
    /**
     * Created before this time.
     */
    lt?: string;
  };
  /**
   * The invoices in this `status`.
   */
  status?: "draft" | "open" | "paid" | "void" | "uncollectible";
  /**
   * This customer's invoices (`cus_…`).
   */
  customerId?: string;
  /**
   * The invoices owed to this business (`mer_…`).
   */
  merchantId?: string;
  /**
   * This subscription's invoices (`sub_…`).
   */
  subscriptionId?: string;
}

/**
 * The parameters of `invoices.create`.
 */
export interface InvoicesCreateParams {
  /**
   * The customer to bill (`cus_…`): one on record.
   */
  customerId: string;
  /**
   * The business it is owed to (`mer_…`), enrolled in this project. Omitted: the project's default merchant, as `POST /v1/checkout/sessions` routes.
   */
  merchantId?: string;
  /**
   * ISO 4217.
   */
  currency: string;
  /**
   * The bill's lines, in order: at least one, at most 100.
   */
  lines: {
    /**
     * The line's name, as the customer sees it.
     */
    name: string;
    /**
     * How many units of the line.
     */
    quantity: number;
    /**
     * Minor units of the invoice's currency.
     */
    unitAmount: number;
    /**
     * `inclusive`: `unitAmount` contains VAT. `exclusive`: VAT is added on top when the invoice is finalized.
     */
    taxBehavior: "inclusive" | "exclusive";
  }[];
  /**
   * The day it is due (YYYY-MM-DD, Israel).
   */
  dueDate?: string;
  /**
   * Your own key-value pairs: up to 50 keys of 1 to 40 characters (no `[` or `]`), each value a string of up to 500. Never shown to the payer, never printed on a document.
   */
  metadata?: Record<string, string>;
}

/**
 * The parameters of `invoices.update`.
 */
export interface InvoicesUpdateParams {
  /**
   * Replaces every line of the draft.
   */
  lines?: {
    /**
     * The line's name, as the customer sees it.
     */
    name: string;
    /**
     * How many units of the line.
     */
    quantity: number;
    /**
     * Minor units of the invoice's currency.
     */
    unitAmount: number;
    /**
     * `inclusive`: `unitAmount` contains VAT. `exclusive`: VAT is added on top when the invoice is finalized.
     */
    taxBehavior: "inclusive" | "exclusive";
  }[];
  /**
   * The day it is due (YYYY-MM-DD, Israel). `null` clears it.
   */
  dueDate?: string | null;
  /**
   * Merged into the stored keys: a key you send is set, a key set to `""` is removed, and `null` removes every key. Up to 50 keys in all.
   */
  metadata?: Record<string, string> | null;
}

/**
 * The parameters of `invoices.finalize`.
 */
export type InvoicesFinalizeParams = Record<string, never>;

/**
 * The parameters of `invoices.send`.
 */
export type InvoicesSendParams = Record<string, never>;

/**
 * The parameters of `invoices.void`.
 */
export type InvoicesVoidParams = Record<string, never>;

/**
 * The parameters of `invoices.markUncollectible`.
 */
export type InvoicesMarkUncollectibleParams = Record<string, never>;

/**
 * The parameters of `invoices.pay`.
 */
export interface InvoicesPayParams {
  /**
   * `true`: the money was received outside webpay. Required: a card is charged on the invoice's page, never here.
   */
  paidOutOfBand: true;
  /**
   * How the money was received, printed on the receipt: `cash`; `bank_transfer` (its bank details and reference, if known); `bank_check` (its number and bank code, required); `bit` (the payer's phone's last four digits, if known).
   */
  method:
    | {
        /**
         * Paid in cash.
         */
        kind: "cash";
      }
    | {
        /**
         * Paid by bank transfer.
         */
        kind: "bank_transfer";
        /**
         * The paying bank's code, if known.
         */
        bankCode?: string;
        /**
         * The paying branch's code, if known.
         */
        branchCode?: string;
        /**
         * The paying account's number, if known.
         */
        accountNumber?: string;
        /**
         * The transfer's reference, if known.
         */
        reference?: string;
      }
    | {
        /**
         * Paid by check.
         */
        kind: "bank_check";
        /**
         * The check's number.
         */
        checkNumber: string;
        /**
         * The code of the bank the check is drawn on.
         */
        bankCode: string;
        /**
         * The code of the branch the check is drawn on.
         */
        branchCode?: string;
        /**
         * The number of the account the check is drawn on.
         */
        accountNumber?: string;
        /**
         * A forward-dated check's day.
         */
        dueDate?: string;
      }
    | {
        /**
         * Paid with Bit.
         */
        kind: "bit";
        /**
         * The last 4 digits of the payer's phone, if known.
         */
        phoneLast4?: string;
      };
  /**
   * When the money arrived: the receipt's date, within 30 days of today. The receipt is issued under the business's registration on that day (Israel time, up to now); one that was not its current one, or changed during that day, is `409 issuer_changed`.
   */
  paidAt: string;
  /**
   * Minor units. Omitted: all that is left (`amountRemaining`). Less than that only on an invoice whose bill is a tax invoice (305); then `expectedAmountRemaining` is required.
   */
  amount?: number;
  /**
   * What you read as left to pay. If the invoice has another amount left now, nothing is recorded (`409 balance_changed`): a second payment made from a stale read is refused. Omitted with `amount`: refused; omitted without it: the remainder this request reads.
   */
  expectedAmountRemaining?: number;
}

/**
 * The parameters of `taxDocuments.list`.
 */
export interface TaxDocumentsListParams {
  /**
   * How many objects to return, 1 to 100. Default 10.
   */
  limit?: number;
  /**
   * Returns the page after this object: pass the `id` of the last object of the page you have. Send `startingAfter` or `endingBefore`, not both.
   */
  startingAfter?: string;
  /**
   * Returns the page before this object: pass the `id` of the first object of the page you have.
   */
  endingBefore?: string;
  /**
   * Only the objects created in this window: any of `created[gte]`, `created[gt]`, `created[lte]` and `created[lt]`.
   */
  created?: {
    /**
     * Created at or after this time.
     */
    gte?: string;
    /**
     * Created after this time.
     */
    gt?: string;
    /**
     * Created at or before this time.
     */
    lte?: string;
    /**
     * Created before this time.
     */
    lt?: string;
  };
  /**
   * Only the documents of this type.
   */
  type?:
    | "invoice"
    | "tax_invoice"
    | "consolidated_tax_invoice"
    | "tax_invoice_receipt"
    | "credit_note"
    | "credit_note_unallocated"
    | "proforma"
    | "agent_tax_invoice"
    | "journal_entry"
    | "receipt";
  /**
   * Only the documents in this `status`; `issued` includes a document being cancelled.
   */
  status?: "issued" | "cancelled" | "credited";
  /**
   * Only this payment's documents (`pay_…`).
   */
  paymentId?: string;
  /**
   * Only this customer's documents (`cus_…`).
   */
  customerId?: string;
  /**
   * Only the documents this business issued (`mer_…`).
   */
  merchantId?: string;
  /**
   * Only the documents with this number. Numbers run per business and type, so several can match.
   */
  number?: number;
}

/**
 * The parameters of `merchants.create`.
 */
export interface MerchantsCreateParams {
  /**
   * The address of the person who runs the business. They sign in with it, and only they can claim the business. It cannot be changed, and it is never shown on the merchant object.
   */
  email: string;
  /**
   * Your own reference for the business. Unique among the project's businesses and its pending invitations.
   */
  externalMerchantId?: string;
  /**
   * Your label for the business, never shown to payers.
   */
  displayName?: string;
  /**
   * The language of the person's own emails.
   */
  locale?: "he" | "en";
}

/**
 * The parameters of `merchants.list`.
 */
export interface MerchantsListParams {
  /**
   * How many objects to return, 1 to 100. Default 10.
   */
  limit?: number;
  /**
   * Returns the page after this object: pass the `id` of the last object of the page you have. Send `startingAfter` or `endingBefore`, not both.
   */
  startingAfter?: string;
  /**
   * Returns the page before this object: pass the `id` of the first object of the page you have.
   */
  endingBefore?: string;
  /**
   * Only the objects created in this window: any of `created[gte]`, `created[gt]`, `created[lte]` and `created[lt]`.
   */
  created?: {
    /**
     * Created at or after this time.
     */
    gte?: string;
    /**
     * Created after this time.
     */
    gt?: string;
    /**
     * Created at or before this time.
     */
    lte?: string;
    /**
     * Created before this time.
     */
    lt?: string;
  };
  /**
   * Only the business with exactly this reference of yours.
   */
  externalMerchantId?: string;
}

/**
 * The parameters of `merchants.createOnboardingLink`.
 */
export interface MerchantsCreateOnboardingLinkParams {
  /**
   * Where the person goes when they choose to go back: on one of the project's registered return origins, https. A test key may also name `http` on the local machine, any port.
   */
  returnUrl: string;
  /**
   * Where a link that expired or was used offers to get a new one: your own page that mints a new link. The same rule as `returnUrl`. Left out, it is `returnUrl`.
   */
  refreshUrl?: string;
}

/**
 * The parameters of `merchants.update`.
 */
export interface MerchantsUpdateParams {
  /**
   * Your own reference for the business; `null` removes it. Unique among the project's businesses and its pending invitations.
   */
  externalMerchantId?: string | null;
  /**
   * Your label for the business, never shown to payers; `null` removes it.
   */
  displayName?: string | null;
}

/**
 * The answer of `setup.retrieve`.
 */
export interface SetupRetrieveResponse {
  /**
   * The key's environment: the readiness below is for it.
   */
  environment: "sandbox" | "live";
  /**
   * The project the key belongs to.
   */
  project: {
    /**
     * The project's id, `proj_…`.
     */
    id: string;
    /**
     * The project's name.
     */
    name: string;
    /**
     * The API version of a request that sends no `webpay-version`.
     */
    apiVersion: string;
    /**
     * The business a payment that names no `merchantId` goes to, `mer_…`; `null` when every payment must name one.
     */
    defaultMerchantId: string | null;
    /**
     * How many of the project's webhook endpoints of this environment are enabled.
     */
    enabledWebhookEndpoints: number;
  };
  /**
   * Every business enrolled in the project, the earliest enrolled first.
   */
  merchants: SetupMerchant[];
}

/**
 * The parameters of `billingPortal.sessions.create`.
 */
export interface BillingPortalSessionsCreateParams {
  /**
   * `cus_…`
   */
  customerId: string;
  /**
   * An `http` or `https` URL for the portal's back link. Without it the portal has none.
   */
  returnUrl?: string;
}

/**
 * The parameters of `events.list`.
 */
export interface EventsListParams {
  /**
   * How many objects to return, 1 to 100. Default 10.
   */
  limit?: number;
  /**
   * Returns the page after this object: pass the `id` of the last object of the page you have. Send `startingAfter` or `endingBefore`, not both.
   */
  startingAfter?: string;
  /**
   * Returns the page before this object: pass the `id` of the first object of the page you have.
   */
  endingBefore?: string;
  /**
   * Only the objects created in this window: any of `created[gte]`, `created[gt]`, `created[lte]` and `created[lt]`.
   */
  created?: {
    /**
     * Created at or after this time.
     */
    gte?: string;
    /**
     * Created after this time.
     */
    gt?: string;
    /**
     * Created at or before this time.
     */
    lte?: string;
    /**
     * Created before this time.
     */
    lt?: string;
  };
  /**
   * Only the events of this type. Not with `types[]`.
   */
  type?:
    | "payment.authorized"
    | "payment.completed"
    | "payment.failed"
    | "payment.cancelled"
    | "payment.processing"
    | "payment.refunded"
    | "checkout.session.completed"
    | "checkout.session.expired"
    | "refund.failed"
    | "subscription.created"
    | "subscription.updated"
    | "subscription.cancelled"
    | "subscription.trial_will_end"
    | "invoice.finalized"
    | "invoice.paid"
    | "invoice.payment_failed"
    | "invoice.marked_uncollectible"
    | "invoice.voided"
    | "invoice.updated"
    | "tax_document.issued"
    | "tax_document.cancelled"
    | "tax_document.credited"
    | "tax_document.held_by_authority"
    | "tax_authority.allocation_approved"
    | "tax_authority.allocation_rejected"
    | "customer.created"
    | "customer.updated"
    | "merchant.enrolled"
    | "merchant.removed"
    | "merchant.updated"
    | "payment_method.attached"
    | "payment_method.detached"
    | "payment_method.expiring";
  /**
   * Only the events of any of these types, up to 20: `types[]=payment.completed&types[]=payment.refunded`.
   */
  types?: (
    | "payment.authorized"
    | "payment.completed"
    | "payment.failed"
    | "payment.cancelled"
    | "payment.processing"
    | "payment.refunded"
    | "checkout.session.completed"
    | "checkout.session.expired"
    | "refund.failed"
    | "subscription.created"
    | "subscription.updated"
    | "subscription.cancelled"
    | "subscription.trial_will_end"
    | "invoice.finalized"
    | "invoice.paid"
    | "invoice.payment_failed"
    | "invoice.marked_uncollectible"
    | "invoice.voided"
    | "invoice.updated"
    | "tax_document.issued"
    | "tax_document.cancelled"
    | "tax_document.credited"
    | "tax_document.held_by_authority"
    | "tax_authority.allocation_approved"
    | "tax_authority.allocation_rejected"
    | "customer.created"
    | "customer.updated"
    | "merchant.enrolled"
    | "merchant.removed"
    | "merchant.updated"
    | "payment_method.attached"
    | "payment_method.detached"
    | "payment_method.expiring"
  )[];
  /**
   * Only the events of this business (`mer_…`).
   */
  merchantId?: string;
}

/**
 * The parameters of `webhookEndpoints.list`.
 */
export interface WebhookEndpointsListParams {
  /**
   * How many objects to return, 1 to 100. Default 10.
   */
  limit?: number;
  /**
   * Returns the page after this object: pass the `id` of the last object of the page you have. Send `startingAfter` or `endingBefore`, not both.
   */
  startingAfter?: string;
  /**
   * Returns the page before this object: pass the `id` of the first object of the page you have.
   */
  endingBefore?: string;
  /**
   * Only the objects created in this window: any of `created[gte]`, `created[gt]`, `created[lte]` and `created[lt]`.
   */
  created?: {
    /**
     * Created at or after this time.
     */
    gte?: string;
    /**
     * Created after this time.
     */
    gt?: string;
    /**
     * Created at or before this time.
     */
    lte?: string;
    /**
     * Created before this time.
     */
    lt?: string;
  };
}

/**
 * The parameters of `sandbox.checkoutSessions.simulate`.
 */
export interface SandboxCheckoutSessionsSimulateParams {
  /**
   * What the payer's checkout comes to: `succeeded` (the session is paid, or its payment authorized under manual capture), `card_declined` or `three_d_secure_failed`.
   */
  outcome: "succeeded" | "card_declined" | "three_d_secure_failed";
  /**
   * With `card_declined` only: why the card is declined. Default `generic`.
   */
  declineCode?:
    | "generic"
    | "insufficient_funds"
    | "expired_card"
    | "incorrect_cvc"
    | "lost_card"
    | "stolen_card";
  /**
   * What the payer types at checkout. Each field is optional: on `succeeded` it defaults, on a decline it stays empty.
   */
  payer?: {
    /**
     * The email address the payer types.
     */
    email?: string;
    /**
     * The name the payer types.
     */
    name?: string;
  };
  /**
   * With `succeeded` only: what the payer chose about saving the card, as the checkout page sends it at Pay. On a session that saves the card (`setupFutureUsage`, or `savedPaymentMethodOptions.paymentMethodSave: enabled`), `save` saves it when the payment completes (under manual capture, when it is captured); `no_save`, or leaving it out, saves nothing. On a session in mode `setup`, `save` is its mandate agreed to, and is required: without it nothing is saved (`400`). Ignored on any other session.
   */
  cardSave?: {
    /**
     * `save`: the payer ticked the box. `no_save`: they did not.
     */
    choice: "save" | "no_save";
  };
}

/**
 * The parameters of `sandbox.webhookEndpoints.sendTestEvent`.
 */
export interface SandboxWebhookEndpointsSendTestEventParams {
  /**
   * The event type whose sample is sent.
   */
  type:
    | "payment.authorized"
    | "payment.completed"
    | "payment.failed"
    | "payment.cancelled"
    | "payment.processing"
    | "payment.refunded"
    | "checkout.session.completed"
    | "checkout.session.expired"
    | "refund.failed"
    | "subscription.created"
    | "subscription.updated"
    | "subscription.cancelled"
    | "subscription.trial_will_end"
    | "invoice.finalized"
    | "invoice.paid"
    | "invoice.payment_failed"
    | "invoice.marked_uncollectible"
    | "invoice.voided"
    | "invoice.updated"
    | "tax_document.issued"
    | "tax_document.cancelled"
    | "tax_document.credited"
    | "tax_document.held_by_authority"
    | "tax_authority.allocation_approved"
    | "tax_authority.allocation_rejected"
    | "customer.created"
    | "customer.updated"
    | "merchant.enrolled"
    | "merchant.removed"
    | "merchant.updated"
    | "payment_method.attached"
    | "payment_method.detached"
    | "payment_method.expiring";
}

/**
 * The answer of `sandbox.webhookEndpoints.sendTestEvent`.
 */
export interface SandboxWebhookEndpointsSendTestEventResponse {
  /**
   * `true` when the endpoint answered with a 2xx.
   */
  delivered: boolean;
  /**
   * The endpoint's HTTP status; `null` when it gave no answer.
   */
  httpStatus: number | null;
  /**
   * How long the delivery took, in milliseconds.
   */
  durationMs: number;
  /**
   * When it was not delivered: why, such as a timeout or a non-2xx answer.
   */
  error?: string;
}

/**
 * The parameters of `sandbox.paymentMethods.setNextCharge`.
 */
export interface SandboxPaymentMethodsSetNextChargeParams {
  /**
   * What the card's next charge does: `declined`.
   */
  outcome: "declined";
  /**
   * Why it declines: one of `generic`, `insufficient_funds`, `expired_card`, `lost_card`, `stolen_card`. Default `generic`. `incorrect_cvc` and `three_d_secure_failed` are refused: a saved-card charge carries no CVV and runs no 3-D Secure step.
   */
  declineCode?: string;
}

/**
 * The parameters of `sandbox.paymentMethods.clearNextCharge`.
 */
export type SandboxPaymentMethodsClearNextChargeParams = Record<string, never>;

/**
 * The parameters of `sandbox.subscriptions.renew`.
 */
export type SandboxSubscriptionsRenewParams = Record<string, never>;
