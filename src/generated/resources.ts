// GENERATED from the webpay API's OpenAPI document (spec/openapi.json).
// Do not edit.

import type { CatchUpFrom } from "../catch-up.ts";
import type { ListObject } from "../pagination.ts";
import type {
  RequestOptions,
  Transport,
  WithLastResponse,
} from "../transport.ts";
import type {
  ApiKey,
  BillingPortalSession,
  BillingPortalSessionsCreateParams,
  CheckoutSession,
  CheckoutSessionsCreateParams,
  CheckoutSessionsExpireParams,
  CheckoutSessionsListParams,
  Customer,
  CustomersCreateParams,
  CustomersListParams,
  CustomersUpdateParams,
  Event,
  EventsListParams,
  Invoice,
  InvoicesCreateParams,
  InvoicesFinalizeParams,
  InvoicesListParams,
  InvoicesMarkUncollectibleParams,
  InvoicesPayParams,
  InvoicesSendParams,
  InvoicesUpdateParams,
  InvoicesVoidParams,
  Merchant,
  MerchantOnboardingLink,
  MerchantsCreateOnboardingLinkParams,
  MerchantsCreateParams,
  MerchantsListParams,
  MerchantsUpdateParams,
  Payment,
  PaymentLink,
  PaymentLinksCreateParams,
  PaymentLinksListParams,
  PaymentLinksUpdateParams,
  PaymentMethod,
  PaymentMethodsDetachParams,
  PaymentMethodsListParams,
  PaymentMethodsUpdateParams,
  PaymentsCancelParams,
  PaymentsCaptureParams,
  PaymentsCreateParams,
  PaymentsListParams,
  PaymentsModifyItemsParams,
  PaymentsUpdateParams,
  Price,
  PricesCreateParams,
  PricesListParams,
  PricesUpdateParams,
  Product,
  ProductsCreateParams,
  ProductsListParams,
  ProductsUpdateParams,
  Refund,
  RefundsCreateParams,
  RefundsListParams,
  SandboxCheckoutSessionsSimulateParams,
  SandboxNextCharge,
  SandboxPaymentMethodsClearNextChargeParams,
  SandboxPaymentMethodsSetNextChargeParams,
  SandboxRenewal,
  SandboxSubscriptionsRenewParams,
  SandboxWebhookEndpointsSendTestEventParams,
  SandboxWebhookEndpointsSendTestEventResponse,
  SetupRetrieveResponse,
  Subscription,
  SubscriptionsCancelParams,
  SubscriptionsKeepParams,
  SubscriptionsListParams,
  TaxDocument,
  TaxDocumentsListParams,
  WebhookEndpoint,
  WebhookEndpointsListParams,
} from "./types.ts";
import { catchUpEvents } from "../catch-up.ts";
import { PagePromise } from "../pagination.ts";
import { pathParam } from "../query.ts";

/**
 * `checkout.sessions`
 */
export class CheckoutSessionsResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * Create a checkout session
   *
   * Creates a checkout session: what the payer is asked to pay, and its hosted checkout page (`url`, the client secret in its fragment). Routed to `merchantId`, or to the project's default merchant. `amount` is VAT-inclusive. The payment is born in the session when the processor answers the payer's card. With an `Idempotency-Key`, the same request again answers the same session as it is now (`200`, `idempotent-replayed: true`; `url` and `clientSecret` while it is still open); the same key with another request is `409 idempotency_key_reused`. A refused request stores nothing.
   *
   * `POST /v1/checkout/sessions` (permission `checkout_sessions:write`)
   */
  create(
    params: CheckoutSessionsCreateParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<CheckoutSession>> {
    return this.#transport.request(
      {
        method: "POST",
        path: "/v1/checkout/sessions",
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }

  /**
   * List checkout sessions
   *
   * Newest first. Filters: `status` (the status now), `paymentLinkId`, `customerId`, `idempotencyKey` (the session a `POST /v1/checkout/sessions` with that key created), `created`. Each session carries `url` and `clientSecret` as a retrieve does. An id of a filter that names nothing in this project and environment is `404 resource_missing`.
   *
   * `GET /v1/checkout/sessions` (permission `checkout_sessions:read`)
   */
  list(
    params: CheckoutSessionsListParams = {},
    options?: RequestOptions,
  ): PagePromise<CheckoutSession> {
    return new PagePromise(
      (page) =>
        this.#transport.request<ListObject<CheckoutSession>>(
          { method: "GET", path: "/v1/checkout/sessions", query: page },
          options,
        ),
      { ...params },
    );
  }

  /**
   * Retrieve a checkout session
   *
   * The session as it is now; `url` and `clientSecret` while it is open (shown again), `null` after. A restricted key without `checkout_sessions:write` gets both as `null`.
   *
   * `GET /v1/checkout/sessions/{id}` (permission `checkout_sessions:read`)
   */
  retrieve(
    id: string,
    options?: RequestOptions,
  ): Promise<WithLastResponse<CheckoutSession>> {
    return this.#transport.request(
      { method: "GET", path: `/v1/checkout/sessions/${pathParam(id)}` },
      options,
    );
  }

  /**
   * Expire a checkout session
   *
   * Ends an open session now, unpaid: the payer can no longer pay on it, and `checkout.session.expired` is sent. Refused while a payment of it holds or took money (`409 session_has_money`), and while a charge on it is being decided or cannot be ruled out yet (`409 session_expiry_pending`: the session stays open; ask again later). A session that is no longer open is `409 session_not_open`. With an `Idempotency-Key`, the same request again answers the session as it is now (`idempotent-replayed: true`).
   *
   * `POST /v1/checkout/sessions/{id}/expire` (permission `checkout_sessions:write`)
   */
  expire(
    id: string,
    params?: CheckoutSessionsExpireParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<CheckoutSession>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/checkout/sessions/${pathParam(id)}/expire`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }
}

/**
 * `checkout`
 */
export class CheckoutResource {
  readonly sessions: CheckoutSessionsResource;

  constructor(transport: Transport) {
    this.sessions = new CheckoutSessionsResource(transport);
  }
}

/**
 * `payments`
 */
export class PaymentsResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * Retrieve a payment
   *
   * The payment as it is now: the source of truth (webhook events can be delayed, repeated or reordered).
   *
   * `GET /v1/payments/{id}` (permission `payments:read`)
   */
  retrieve(
    id: string,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Payment>> {
    return this.#transport.request(
      { method: "GET", path: `/v1/payments/${pathParam(id)}` },
      options,
    );
  }

  /**
   * Update a payment
   *
   * Updates `description`, `note` and `metadata`, in any status; a member left out is unchanged. `metadata` is merged into the stored keys: a key set to `""` is removed, `null` clears every key, and the merged map holds at most 50 keys. A tax document already issued never changes: one issued later shows the note as it is then. With an `Idempotency-Key`, the same request again answers the payment (`idempotent-replayed: true`).
   *
   * `POST /v1/payments/{id}` (permission `payments:write`)
   */
  update(
    id: string,
    params?: PaymentsUpdateParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Payment>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/payments/${pathParam(id)}`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }

  /**
   * List payments
   *
   * Newest first. Filters: `status` (the public status now), `customerId`, `merchantId`, `subscriptionId`, `invoiceId`, `idempotencyKey` (the payment a `POST /v1/payments` with that key made), `created`. The payments of a payment link are those of its checkout sessions (`GET /v1/checkout/sessions?paymentLinkId=…`). An id of a filter that names nothing in this project and environment is `404 resource_missing`.
   *
   * `GET /v1/payments` (permission `payments:read`)
   */
  list(
    params: PaymentsListParams = {},
    options?: RequestOptions,
  ): PagePromise<Payment> {
    return new PagePromise(
      (page) =>
        this.#transport.request<ListObject<Payment>>(
          { method: "GET", path: "/v1/payments", query: page },
          options,
        ),
      { ...params },
    );
  }

  /**
   * Charge a saved card
   *
   * Charges a customer's saved card now, with the customer away (`offSession: true`, `confirm: true`: the only values). The card must be the customer's, saved on the terminal the routed business selects for your project now (else `400 payment_method_merchant_mismatch`: save it again), and saved with the customer's consent to off-session charges (else `400 payment_method_not_authorized_off_session`). Routed and priced as a checkout session is (`merchantId`, `items`, `currency`). An `Idempotency-Key` is **required**. The answer is the payment: `200` `completed`, or `200` `processing` while its outcome is being decided (the card may have been charged: never charge it again; webpay sends `payment.processing`, reconciles it, then sends `payment.completed` or `payment.failed`); a decline is `402 card_declined`, with `declineCode` and the failed payment in `error.payment`. The same request again under the key answers the payment as it is now (`idempotent-replayed: true`) and never charges again; the key with another request is `409 idempotency_key_reused`. A key is kept 30 days, and never while its charge is unresolved; after that, the same key is a new request, which charges again. While another charge of the same card is being sent or is unresolved, `409 payment_method_in_flight`; too many charges or declines of one card in a day, `429 rate_limited`. Any other error means nothing was charged, and the request may be sent again with the same key.
   *
   * `POST /v1/payments` (permission `payments:write`)
   *
   * `options.idempotencyKey` is required: one key per request you mean (a refund, a payment received), the same key when you retry it.
   */
  create(
    params: PaymentsCreateParams,
    options: RequestOptions & { idempotencyKey: string },
  ): Promise<WithLastResponse<Payment>> {
    return this.#transport.request(
      {
        method: "POST",
        path: "/v1/payments",
        body: params,
        idempotency: "caller",
      },
      options,
    );
  }

  /**
   * Capture a payment
   *
   * Captures a `captureMethod: "manual"` payment that is `authorized`, for its items as they are now (change them first with `modify-items`; never above `amountAuthorized`). A capture below `amountAuthorized` takes only that amount. The rest of the hold cannot be captured afterwards, and webpay does not release it: the card issuer frees it, and nothing reports when. Do not release it in the processor's console: a release after a capture can return the captured money. Answers the payment: `completed`, or `processing` when the capture settled and its completion is still being recorded. **Safe to repeat**: a capture is never sent twice. A completed payment answers `200` again; a failed one answers `402` again (`card_declined`, `processing_error`) unless a capture was found afterwards and is not yet reconciled (`409 capture_outcome_unknown`; the payment reads `processing`) — a `402` means the card was not charged unless the `lastPaymentError.code` of the payment is `capture_reconciled`: then a capture was reconciled outside this payment, so check with webpay support before charging the payer again; while a capture is in flight, `409 capture_in_progress`; when its outcome is unknown, `409 capture_outcome_unknown`: poll the payment, never capture blindly. `payment_not_capturable`, `exceeds_authorized_amount`, `merchant_configuration_invalid` and `invalid_amount` were decided before anything was sent: the hold is unchanged. `capture_conflict`: this request sent nothing, but the payment changed: read it before deciding. With an `Idempotency-Key`, the same request again answers the payment as it is now (`idempotent-replayed: true`) and never sends anything: a declined capture is then `200` with `status: failed` and `lastPaymentError`.
   *
   * `POST /v1/payments/{id}/capture` (permission `payments:write`)
   */
  capture(
    id: string,
    params?: PaymentsCaptureParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Payment>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/payments/${pathParam(id)}/capture`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }

  /**
   * Cancel a payment
   *
   * Cancels a payment that is `authorized` with `captureMethod: "manual"` (an unpaid checkout is a checkout session: end it with `POST /v1/checkout/sessions/{id}/expire`). Answers the cancelled payment (`cancellationReason: "requested"`). A held authorization is released by webpay afterwards; this request sends nothing to the card processor. **Safe to repeat**: a cancelled payment answers `200` again and nothing is written. `payment_not_cancellable` (it is `processing`, or already `completed`, `failed`, `refunding` or `refunded`) and `cancel_conflict` (it changed while this request was cancelling it: read it before deciding) wrote nothing. With an `Idempotency-Key`, the same request again answers the payment (`idempotent-replayed: true`); the same key for another payment is `409 idempotency_key_reused`.
   *
   * `POST /v1/payments/{id}/cancel` (permission `payments:write`)
   */
  cancel(
    id: string,
    params?: PaymentsCancelParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Payment>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/payments/${pathParam(id)}/cancel`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }

  /**
   * Modify an authorized payment's items
   *
   * Before capture, on an `authorized` payment with `captureMethod: "manual"` only: lower or change quantities and unit prices (`modifications`), and split units off a line into a new one (`splits`). The edited items' total, VAT included, must stay above zero and within `amountAuthorized`. All of an edit is applied, or none of it. Answers the payment, whose `amount` is the new VAT-inclusive total. `amountAuthorized` does not change, and nothing is sent to the card processor. An edit emits no event: read the answer or retrieve the payment. With an `Idempotency-Key`, the same request again answers the payment (`idempotent-replayed: true`) without editing it again.
   *
   * `POST /v1/payments/{id}/modify-items` (permission `payments:write`)
   */
  modifyItems(
    id: string,
    params: PaymentsModifyItemsParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Payment>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/payments/${pathParam(id)}/modify-items`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }
}

/**
 * `paymentLinks`
 */
export class PaymentLinksResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * Create a payment link
   *
   * Creates a reusable payment link selling catalog prices of a business of the project (`merchantId`, else the project's default merchant, fixed now for the link's life). A link no payment could be made from is refused with what would refuse its payment (`412 merchant_not_ready` with `requirements`, say). With an `Idempotency-Key`, a retry answers the link it created (200, `idempotent-replayed: true`) as it is now. A refused request stores nothing.
   *
   * `POST /v1/payment-links` (permission `payment_links:write`)
   */
  create(
    params: PaymentLinksCreateParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<PaymentLink>> {
    return this.#transport.request(
      {
        method: "POST",
        path: "/v1/payment-links",
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }

  /**
   * List payment links
   *
   * The key's payment links, newest first, inactive ones included. `active` lists only the active (`true`) or inactive (`false`) ones; `merchantId` only one business's. A `merchantId` that names no business of the project is `404 resource_missing`.
   *
   * `GET /v1/payment-links` (permission `payment_links:read`)
   */
  list(
    params: PaymentLinksListParams = {},
    options?: RequestOptions,
  ): PagePromise<PaymentLink> {
    return new PagePromise(
      (page) =>
        this.#transport.request<ListObject<PaymentLink>>(
          { method: "GET", path: "/v1/payment-links", query: page },
          options,
        ),
      { ...params },
    );
  }

  /**
   * Retrieve a payment link
   *
   * `GET /v1/payment-links/{id}` (permission `payment_links:read`)
   */
  retrieve(
    id: string,
    options?: RequestOptions,
  ): Promise<WithLastResponse<PaymentLink>> {
    return this.#transport.request(
      { method: "GET", path: `/v1/payment-links/${pathParam(id)}` },
      options,
    );
  }

  /**
   * Update a payment link
   *
   * Changes the fields sent; a field left out is unchanged, `null` clears it. The business, the items and the currency never change (sending one is `400 parameter_unknown`). `active: false` stops new payments; checkout sessions already opened can still be paid until they expire. `completionLimit` is never set below `completedCount` (`400 link_limit_below_count`). The changes apply to checkout sessions opened after them; a session already opened keeps its own `successUrl`, `cancelUrl`, `name` and `note`. `metadata` is merged: a key set to `""` is removed, `metadata: null` removes every key. With an `Idempotency-Key`, a retry answers the link as it is now (`idempotent-replayed: true`) and applies nothing again.
   *
   * `POST /v1/payment-links/{id}` (permission `payment_links:write`)
   */
  update(
    id: string,
    params?: PaymentLinksUpdateParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<PaymentLink>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/payment-links/${pathParam(id)}`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }
}

/**
 * `refunds`
 */
export class RefundsResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * Refund a payment
   *
   * Refunds a `completed` payment, in full (`amount` omitted: all of it) or in part, **once**: a payment is refunded once only, so a partial amount must be final. The business that refunds is the one the payment went to: name only the payment. An `Idempotency-Key` is **required**. The answer is `201` with the refund whenever one was created, whatever its `status`: `pending` (on its way), `succeeded`, `failed` (a definite decline, or refused before it was sent: see `failureCode`) or `requires_action` (the provider's answer proved nothing; it is never sent again). An error means no refund was created and nothing was sent; it may be retried with the same key. The same request again under the key answers the refund as it is now (`200`, `idempotent-replayed: true`) and never sends anything; the key with another request is `409 idempotency_key_reused`. While a refund of the payment is open, another is `409 refund_in_progress`; once a partial refund of it succeeded, or a refund of it ended in a way that rules out another, a new one is `409 refund_limit_reached`; a payment refunded in full answers `409 nothing_to_refund`. A failed refund's `failureCode` (`provider_declined` in particular) does not say whether the payment can be refunded again: the next request's answer does.
   *
   * `POST /v1/refunds` (permission `refunds:write`)
   *
   * `options.idempotencyKey` is required: one key per request you mean (a refund, a payment received), the same key when you retry it.
   */
  create(
    params: RefundsCreateParams,
    options: RequestOptions & { idempotencyKey: string },
  ): Promise<WithLastResponse<Refund>> {
    return this.#transport.request(
      {
        method: "POST",
        path: "/v1/refunds",
        body: params,
        idempotency: "caller",
      },
      options,
    );
  }

  /**
   * List refunds
   *
   * Newest first. Filters: `paymentId`, `merchantId` (the business that refunds), `idempotencyKey` (the refund a `POST /v1/refunds` with that key created), `created`. An id of a filter that names nothing in this project and environment is `404 resource_missing`.
   *
   * `GET /v1/refunds` (permission `refunds:read`)
   */
  list(
    params: RefundsListParams = {},
    options?: RequestOptions,
  ): PagePromise<Refund> {
    return new PagePromise(
      (page) =>
        this.#transport.request<ListObject<Refund>>(
          { method: "GET", path: "/v1/refunds", query: page },
          options,
        ),
      { ...params },
    );
  }

  /**
   * Retrieve a refund
   *
   * `GET /v1/refunds/{id}` (permission `refunds:read`)
   */
  retrieve(
    id: string,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Refund>> {
    return this.#transport.request(
      { method: "GET", path: `/v1/refunds/${pathParam(id)}` },
      options,
    );
  }
}

/**
 * `customers`
 */
export class CustomersResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * Create a customer
   *
   * Creates a customer of the key's project and environment. With an `Idempotency-Key`, a retry answers the customer it created (200, `idempotent-replayed: true`) as it is now.
   *
   * `POST /v1/customers` (permission `customers:write`)
   */
  create(
    params: CustomersCreateParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Customer>> {
    return this.#transport.request(
      {
        method: "POST",
        path: "/v1/customers",
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }

  /**
   * List customers
   *
   * The key's customers, newest first. `email` and `externalCustomerId` filter by exact, case-sensitive match.
   *
   * `GET /v1/customers` (permission `customers:read`)
   */
  list(
    params: CustomersListParams = {},
    options?: RequestOptions,
  ): PagePromise<Customer> {
    return new PagePromise(
      (page) =>
        this.#transport.request<ListObject<Customer>>(
          { method: "GET", path: "/v1/customers", query: page },
          options,
        ),
      { ...params },
    );
  }

  /**
   * Retrieve a customer
   *
   * `GET /v1/customers/{id}` (permission `customers:read`)
   */
  retrieve(
    id: string,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Customer>> {
    return this.#transport.request(
      { method: "GET", path: `/v1/customers/${pathParam(id)}` },
      options,
    );
  }

  /**
   * Update a customer
   *
   * Changes the fields sent; a field left out is unchanged, `null` clears one that may be empty. `metadata` is merged: a key set to `""` is removed, `metadata: null` removes every key. With an `Idempotency-Key`, a retry answers the customer as it is now (`idempotent-replayed: true`) and applies nothing again.
   *
   * `POST /v1/customers/{id}` (permission `customers:write`)
   */
  update(
    id: string,
    params?: CustomersUpdateParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Customer>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/customers/${pathParam(id)}`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }
}

/**
 * `paymentMethods`
 */
export class PaymentMethodsResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * List a customer's payment methods
   *
   * A customer's saved cards, newest first: `customerId` is required. Cards that were detached are not listed; an expired card is, with `status: expired`. Only cards of businesses enrolled in the project are listed: a removed business's card is still retrievable by its id. A `customerId` that names nothing in this project and environment is `404 resource_missing`.
   *
   * `GET /v1/payment-methods` (permission `payment_methods:read`)
   */
  list(
    params: PaymentMethodsListParams,
    options?: RequestOptions,
  ): PagePromise<PaymentMethod> {
    return new PagePromise(
      (page) =>
        this.#transport.request<ListObject<PaymentMethod>>(
          { method: "GET", path: "/v1/payment-methods", query: page },
          options,
        ),
      { ...params },
    );
  }

  /**
   * Retrieve a payment method
   *
   * The card as it is now, a detached one included (`status: detached`).
   *
   * `GET /v1/payment-methods/{id}` (permission `payment_methods:read`)
   */
  retrieve(
    id: string,
    options?: RequestOptions,
  ): Promise<WithLastResponse<PaymentMethod>> {
    return this.#transport.request(
      { method: "GET", path: `/v1/payment-methods/${pathParam(id)}` },
      options,
    );
  }

  /**
   * Update a payment method
   *
   * Changes the card's `allowRedisplay`, its only writable field: which checkout pages may list it. What the card may be charged for (`grants`) is the customer's consent and never changes here. A field left out is unchanged; a detached card takes the change, and no page lists it. No event is sent. With an `Idempotency-Key`, the same request again answers the card as it is now (`idempotent-replayed: true`) and changes nothing again; the key with another request is `409 idempotency_key_reused`.
   *
   * `POST /v1/payment-methods/{id}` (permission `payment_methods:write`)
   */
  update(
    id: string,
    params?: PaymentMethodsUpdateParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<PaymentMethod>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/payment-methods/${pathParam(id)}`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }

  /**
   * Detach a payment method
   *
   * Removes the card: no new charge is started on it (one already sent may still resolve), and `payment_method.detached` is sent. Refused while a subscription that is `active`, `trialing`, `past_due` or `paused` uses it (`409 payment_method_in_use`): give that subscription another card first. A `suspended` or `cancelled` subscription that uses it loses it. Detaching a card that is already detached answers it as it is, and sends nothing. With an `Idempotency-Key`, the same request again answers the card as it is now (`idempotent-replayed: true`), or `404 resource_missing` once the customer's erasure deleted it; a request that removed nothing stores no key. The key is checked first: a used key with another id is `409 idempotency_key_reused`, even when that id names no card.
   *
   * `POST /v1/payment-methods/{id}/detach` (permission `payment_methods:write`)
   */
  detach(
    id: string,
    params?: PaymentMethodsDetachParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<PaymentMethod>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/payment-methods/${pathParam(id)}/detach`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }
}

/**
 * `products`
 */
export class ProductsResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * Create a product
   *
   * Creates a product of a business of the project (`merchantId`, else the project's default merchant), in the key's environment. With an `Idempotency-Key`, a retry answers the product it created (200, `idempotent-replayed: true`) as it is now.
   *
   * `POST /v1/products` (permission `catalog:write`)
   */
  create(
    params: ProductsCreateParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Product>> {
    return this.#transport.request(
      {
        method: "POST",
        path: "/v1/products",
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }

  /**
   * List products
   *
   * The key's products, newest first, archived ones included; a hidden product webpay wrote for an ad hoc recurring item is left out. `active` lists only the active (`true`) or archived (`false`) ones; `merchantId` only one business's.
   *
   * `GET /v1/products` (permission `catalog:read`)
   */
  list(
    params: ProductsListParams = {},
    options?: RequestOptions,
  ): PagePromise<Product> {
    return new PagePromise(
      (page) =>
        this.#transport.request<ListObject<Product>>(
          { method: "GET", path: "/v1/products", query: page },
          options,
        ),
      { ...params },
    );
  }

  /**
   * Retrieve a product
   *
   * `GET /v1/products/{id}` (permission `catalog:read`)
   */
  retrieve(
    id: string,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Product>> {
    return this.#transport.request(
      { method: "GET", path: `/v1/products/${pathParam(id)}` },
      options,
    );
  }

  /**
   * Update a product
   *
   * Changes the fields sent; a field left out is unchanged, `null` clears `description` or `imageUrl`. `active: false` archives the product, `true` restores it; its prices are not changed. `metadata` is merged: a key set to `""` is removed, `metadata: null` removes every key. With an `Idempotency-Key`, a retry answers the product as it is now (`idempotent-replayed: true`) and applies nothing again.
   *
   * `POST /v1/products/{id}` (permission `catalog:write`)
   */
  update(
    id: string,
    params?: ProductsUpdateParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Product>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/products/${pathParam(id)}`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }
}

/**
 * `prices`
 */
export class PricesResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * Create a price
   *
   * Creates a price of a product of the key's project and environment, for the product's business. The business must be enrolled in the project with a terminal selected, and the terminal must take the currency. A price's amount, currency, type and interval never change: create another price. With an `Idempotency-Key`, a retry answers the price it created (200, `idempotent-replayed: true`) as it is now.
   *
   * `POST /v1/prices` (permission `catalog:write`)
   */
  create(
    params: PricesCreateParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Price>> {
    return this.#transport.request(
      { method: "POST", path: "/v1/prices", body: params, idempotency: "auto" },
      options,
    );
  }

  /**
   * List prices
   *
   * The key's prices, newest first, inactive ones included; the price of a hidden product webpay wrote for an ad hoc recurring item is left out. Filters: `productId` (one product's), `active`, `type`.
   *
   * `GET /v1/prices` (permission `catalog:read`)
   */
  list(
    params: PricesListParams = {},
    options?: RequestOptions,
  ): PagePromise<Price> {
    return new PagePromise(
      (page) =>
        this.#transport.request<ListObject<Price>>(
          { method: "GET", path: "/v1/prices", query: page },
          options,
        ),
      { ...params },
    );
  }

  /**
   * Retrieve a price
   *
   * `GET /v1/prices/{id}` (permission `catalog:read`)
   */
  retrieve(
    id: string,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Price>> {
    return this.#transport.request(
      { method: "GET", path: `/v1/prices/${pathParam(id)}` },
      options,
    );
  }

  /**
   * Update a price
   *
   * Changes `nickname` (`null` clears it), `active`, `taxBehavior` (set once) and `metadata` (merged: a key set to `""` is removed, `metadata: null` removes every key). A field left out is unchanged. With an `Idempotency-Key`, a retry answers the price as it is now (`idempotent-replayed: true`) and applies nothing again.
   *
   * `POST /v1/prices/{id}` (permission `catalog:write`)
   */
  update(
    id: string,
    params?: PricesUpdateParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Price>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/prices/${pathParam(id)}`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }
}

/**
 * `subscriptions`
 */
export class SubscriptionsResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * List subscriptions
   *
   * Newest first. Filters: `status`, `customerId`, `merchantId`, `created`. A business removed from the project keeps its subscriptions listed under its `merchantId`. An id of a filter that names nothing in this project and environment is `404 resource_missing`.
   *
   * `GET /v1/subscriptions` (permission `subscriptions:read`)
   */
  list(
    params: SubscriptionsListParams = {},
    options?: RequestOptions,
  ): PagePromise<Subscription> {
    return new PagePromise(
      (page) =>
        this.#transport.request<ListObject<Subscription>>(
          { method: "GET", path: "/v1/subscriptions", query: page },
          options,
        ),
      { ...params },
    );
  }

  /**
   * Retrieve a subscription
   *
   * The subscription as it is now: the source of truth (webhook events can be delayed, repeated or reordered).
   *
   * `GET /v1/subscriptions/{id}` (permission `subscriptions:read`)
   */
  retrieve(
    id: string,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Subscription>> {
    return this.#transport.request(
      { method: "GET", path: `/v1/subscriptions/${pathParam(id)}` },
      options,
    );
  }

  /**
   * Cancel a subscription
   *
   * `atPeriodEnd: true` schedules the end at the close of the period already paid for: it is not renewed, and it ends then (`cancelAt`); undo it with `POST /v1/subscriptions/{id}/keep`. `atPeriodEnd: false` ends it now, and its due renewal is voided. Nothing is refunded or prorated. Asked of a subscription the payer scheduled to cancel in the billing portal, `atPeriodEnd: true` records that the business asked as well, and then neither side can undo it alone. A subscription already cancelled, or already scheduled by the business, is answered as it is. Refused while a renewal is being charged (`409 subscription_billing_in_progress`, safe to retry), and for `atPeriodEnd: true` with no period ahead (`409 period_end_unavailable`) or with a pause scheduled (`409 pause_scheduled`). With an `Idempotency-Key`, the same request again answers the subscription as it is now (`idempotent-replayed: true`); a request that changed nothing stores no key.
   *
   * `POST /v1/subscriptions/{id}/cancel` (permission `subscriptions:write`)
   */
  cancel(
    id: string,
    params: SubscriptionsCancelParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Subscription>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/subscriptions/${pathParam(id)}/cancel`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }

  /**
   * Undo a scheduled cancellation
   *
   * The subscription renews as before. Only a cancellation the business scheduled, from the API or the dashboard, can be undone here. One the customer asked for is `409 cancelled_by_customer`: when the customer asked alone, only the customer can undo it; when the business asked as well, nobody can, and the subscription ends with its period. With no cancellation scheduled: `409 subscription_not_scheduled`. With an `Idempotency-Key`, the same request again answers the subscription as it is now (`idempotent-replayed: true`); a request that changed nothing stores no key.
   *
   * `POST /v1/subscriptions/{id}/keep` (permission `subscriptions:write`)
   */
  keep(
    id: string,
    params?: SubscriptionsKeepParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Subscription>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/subscriptions/${pathParam(id)}/keep`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }
}

/**
 * `invoices`
 */
export class InvoicesResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * List invoices
   *
   * Newest first. Filters: `status`, `customerId`, `merchantId`, `subscriptionId`, `created`. A business removed from the project keeps its invoices listed under its `merchantId`. An id of a filter that names nothing in this project and environment is `404 resource_missing`.
   *
   * `GET /v1/invoices` (permission `invoices:read`)
   */
  list(
    params: InvoicesListParams = {},
    options?: RequestOptions,
  ): PagePromise<Invoice> {
    return new PagePromise(
      (page) =>
        this.#transport.request<ListObject<Invoice>>(
          { method: "GET", path: "/v1/invoices", query: page },
          options,
        ),
      { ...params },
    );
  }

  /**
   * Create an invoice
   *
   * A `draft` bill of a business of the project (`merchantId`, else the project's default merchant, as `POST /v1/checkout/sessions` routes) to a customer on record, with its lines. Nothing is priced, issued or sent until `POST /v1/invoices/{id}/finalize`. A customer that was erased is `404 resource_missing`. With an `Idempotency-Key`, the same request again answers the invoice it created as it is now (`idempotent-replayed: true`).
   *
   * `POST /v1/invoices` (permission `invoices:write`)
   */
  create(
    params: InvoicesCreateParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Invoice>> {
    return this.#transport.request(
      {
        method: "POST",
        path: "/v1/invoices",
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }

  /**
   * Retrieve an invoice
   *
   * The invoice as it is now: the source of truth (webhook events can be delayed, repeated or reordered). Its payments: `GET /v1/payments?invoiceId=`.
   *
   * `GET /v1/invoices/{id}` (permission `invoices:read`)
   */
  retrieve(
    id: string,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Invoice>> {
    return this.#transport.request(
      { method: "GET", path: `/v1/invoices/${pathParam(id)}` },
      options,
    );
  }

  /**
   * Update a draft invoice
   *
   * A draft bill's lines (all of them, replaced), due day and metadata, each only when given (`metadata` is merged; a key set to `""` is removed, `null` clears it). Only a draft: `409 invoice_not_editable` once it is finalized. A subscription's invoice is `409 invoice_managed_by_subscription`. With an `Idempotency-Key`, the same request again answers the invoice as it is now (`idempotent-replayed: true`).
   *
   * `POST /v1/invoices/{id}` (permission `invoices:write`)
   */
  update(
    id: string,
    params: InvoicesUpdateParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Invoice>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/invoices/${pathParam(id)}`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }

  /**
   * Finalize an invoice
   *
   * A draft bill becomes `open`, owed: priced now, from its lines, and its bill issued as the business's setting says (a 300 or a 305 tax invoice, or none), in the business's name. It is not sent: `POST /v1/invoices/{id}/send` sends it, or give its customer `hostedInvoiceUrl`. Refused, with nothing written, when it is no draft (`409 invoice_not_editable`), its total is zero (`400 nonpositive_total`) or too large to keep, in its currency or in shekels on its bill (`400 amount_too_large`), the business has no tax profile (`412 tax_profile_missing`) or, live, is not approved (`412 merchant_not_ready`), the business is exempt from VAT and the customer has no street or city for its 300 bill (`400 customer_address_required`), or no exchange rate of its currency could be had (`500 exchange_rate_unavailable`, safe to retry). With an `Idempotency-Key`, the same request again answers the invoice as it is now (`idempotent-replayed: true`).
   *
   * `POST /v1/invoices/{id}/finalize` (permission `invoices:write`)
   */
  finalize(
    id: string,
    params?: InvoicesFinalizeParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Invoice>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/invoices/${pathParam(id)}/finalize`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }

  /**
   * Send an invoice
   *
   * Emails an open bill to its customer, at the address on record: its bill (the business's document, through its consent rules: with no consent on record, a link to it) or, when it owes none, a link to its page. Each call sends one email: it takes no `Idempotency-Key`. At most 10 a minute and 60 an hour per business in each project and environment, and 30 a minute and 300 an hour per business in all, besides the route's own limit (`429 rate_limited`, `webpay-rate-limited-reason: sends`); a refused send is not counted (a bill's `409 document_pdf_unavailable`, and its `409 document_not_deliverable` when only signing it decides that, which only the send itself learns, are). Refused, with nothing sent, when it is not open (`409 invoice_status_invalid`), its bill is being issued (`409 document_pending`, safe to retry) or has no allocation number yet (`409 allocation_pending`), or its customer has no email (`409 no_recipient_email`) or may not be emailed it (`409 document_not_deliverable`). In the sandbox, the email goes only to the people of the project and of the business and to reserved test domains (`example.com`, `example.net`, `example.org`, `*.example`, `*.test`, `*.invalid`): to any other address nothing is sent, and the call answers as if it were.
   *
   * `POST /v1/invoices/{id}/send` (permission `invoices:write`)
   *
   * Never retried by the SDK: each call has an effect of its own (the API does not deduplicate it by key).
   */
  send(
    id: string,
    params?: InvoicesSendParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Invoice>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/invoices/${pathParam(id)}/send`,
        body: params,
        idempotency: "auto",
        retries: false,
      },
      options,
    );
  }

  /**
   * Void an invoice
   *
   * A bill nothing was paid on, `draft`, `open` or `uncollectible`, is `void` and owes nothing. Its tax invoice (305) is cancelled with its credit note (330); its 300 stays issued, and can then be cancelled on its own. Refused, with nothing written, when payments were recorded on it (`409 invoice_has_payments`: cancel their receipts first), a payment on its page holds it (`409 payment_in_progress`), or its bill is not settled with the tax authority yet (`409 document_pending`, `409 allocation_pending`, `409 allocation_unresolved`). With an `Idempotency-Key`, the same request again answers the invoice as it is now (`idempotent-replayed: true`).
   *
   * `POST /v1/invoices/{id}/void` (permission `invoices:write`)
   */
  void(
    id: string,
    params?: InvoicesVoidParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Invoice>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/invoices/${pathParam(id)}/void`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }

  /**
   * Mark an invoice uncollectible
   *
   * An open bill nothing was paid on is `uncollectible`: its collection stopped. A payment can still be recorded on it, and it can be voided. Refused, with nothing written, when it is not open (`409 invoice_status_invalid`), payments were recorded on it (`409 invoice_has_payments`) or a payment on its page holds it (`409 payment_in_progress`). With an `Idempotency-Key`, the same request again answers the invoice as it is now (`idempotent-replayed: true`).
   *
   * `POST /v1/invoices/{id}/mark-uncollectible` (permission `invoices:write`)
   */
  markUncollectible(
    id: string,
    params?: InvoicesMarkUncollectibleParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Invoice>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/invoices/${pathParam(id)}/mark-uncollectible`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }

  /**
   * Record a payment received outside webpay
   *
   * Money the customer paid the business outside webpay (cash, a transfer, a check, Bit), recorded on an `open` or `uncollectible` bill: its receipt is issued in the business's name, dated `paidAt`. All that is left, or, on a bill that is a tax invoice (305), part of it (`amount`, with `expectedAmountRemaining`). An `Idempotency-Key` is **required**, and on this route a key is never reusable: after 30 days it still answers the receipt it issued, or `409 idempotency_key_reused` on another invoice of the same business. Use a new key for a new payment. The same request again answers the invoice as it is now (`idempotent-replayed: true`); the key with another request is `409 idempotency_key_reused`. Refused, with nothing written, when the invoice has another amount left than `expectedAmountRemaining` (`409 balance_changed`), a payment on its page holds it (`409 payment_in_progress`), its 305 is not payable yet (`409 document_pending`), the business's VAT treatment changed since it was billed (`409 invoice_repriced`), its bill was issued under a VAT number or business type the business no longer has, or on `paidAt`'s day (Israel time, up to now) its VAT number, business type or company number was not its current one or changed (`409 issuer_changed`), the business issues its tax documents in its own system and the invoice has no bill (`409 documents_issued_outside_webpay`: record the payment there and void the invoice), or `amount` is above 2147483647 minor units, in its currency or in shekels on the receipt (`400 amount_too_large`, `param: amount`).
   *
   * `POST /v1/invoices/{id}/pay` (permission `invoices:write`)
   *
   * `options.idempotencyKey` is required: one key per request you mean (a refund, a payment received), the same key when you retry it.
   */
  pay(
    id: string,
    params: InvoicesPayParams,
    options: RequestOptions & { idempotencyKey: string },
  ): Promise<WithLastResponse<Invoice>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/invoices/${pathParam(id)}/pay`,
        body: params,
        idempotency: "caller",
      },
      options,
    );
  }
}

/**
 * `taxDocuments`
 */
export class TaxDocumentsResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * Retrieve a tax document
   *
   * `GET /v1/tax-documents/{id}` (permission `tax_documents:read`)
   */
  retrieve(
    id: string,
    options?: RequestOptions,
  ): Promise<WithLastResponse<TaxDocument>> {
    return this.#transport.request(
      { method: "GET", path: `/v1/tax-documents/${pathParam(id)}` },
      options,
    );
  }

  /**
   * Download a tax document's signed PDF
   *
   * Answers the document's signed copy (`application/pdf`), marked "העתק" (copy), as stored when it was signed, in any status. The original, marked "מקור", goes to the customer once, by webpay's own email, document link or billing portal. When the document has no PDF that can be served — none signed yet, or the stored one predates the tax authority's answer and is being re-rendered — the answer is `409 document_pdf_unavailable` (`webpay-should-retry: true`): retry a few times, a little later; if it persists, contact support. An id of no document of yours is `404 resource_missing`.
   *
   * `GET /v1/tax-documents/{id}/pdf` (permission `tax_documents:read`)
   */
  retrievePdf(
    id: string,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Blob>> {
    return this.#transport.request(
      {
        method: "GET",
        path: `/v1/tax-documents/${pathParam(id)}/pdf`,
        answer: "blob",
      },
      options,
    );
  }

  /**
   * List tax documents
   *
   * Newest first. Filters: `type`, `status` (`issued` includes a document being cancelled), `paymentId`, `customerId`, `merchantId` (the business that issued them), `number` (exact; numbers run per business and type, so several documents can match), `created`. An id of a filter that names nothing in this project and environment is `404 resource_missing`.
   *
   * `GET /v1/tax-documents` (permission `tax_documents:read`)
   */
  list(
    params: TaxDocumentsListParams = {},
    options?: RequestOptions,
  ): PagePromise<TaxDocument> {
    return new PagePromise(
      (page) =>
        this.#transport.request<ListObject<TaxDocument>>(
          { method: "GET", path: "/v1/tax-documents", query: page },
          options,
        ),
      { ...params },
    );
  }
}

/**
 * `merchants`
 */
export class MerchantsResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * Create a merchant
   *
   * Creates a business for a person who has no webpay account, and enrolls it in the project. **The first creation makes the project a platform for good: an automatic default stops applying, so a checkout session with no `merchantId` is then `400 merchant_required`.** The business is unclaimed: it takes sandbox payments at once, and live is refused until its person signs in with this address and saves their business's details (`account_claimed`). It takes a live key, with the `merchant_onboarding: write` permission; a test key is `403 live_only`. An address with an account, or with a pending invitation into the project, is `409 email_in_use`: invite that business in the dashboard, which asks the person. Past 10 such refusals in 24 hours, every create is `429 rate_limited`. With an `Idempotency-Key`, a retry answers the business as it is now (200, `idempotent-replayed: true`) and creates nothing.
   *
   * `POST /v1/merchants` (permission `merchant_onboarding:write`)
   */
  create(
    params: MerchantsCreateParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Merchant>> {
    return this.#transport.request(
      {
        method: "POST",
        path: "/v1/merchants",
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }

  /**
   * List merchants
   *
   * The businesses enrolled in the project, the most recently enrolled first (`created` filters by `enrolledAt`). `externalMerchantId` finds the business with your reference (exact, case-sensitive): it is a lookup, payments are still routed by `merchantId`.
   *
   * `GET /v1/merchants` (permission `merchants:read`)
   */
  list(
    params: MerchantsListParams = {},
    options?: RequestOptions,
  ): PagePromise<Merchant> {
    return new PagePromise(
      (page) =>
        this.#transport.request<ListObject<Merchant>>(
          { method: "GET", path: "/v1/merchants", query: page },
          options,
        ),
      { ...params },
    );
  }

  /**
   * Create a one-time onboarding link
   *
   * Mints a link for an unclaimed business, for its person to start from inside your app. It works for 5 minutes and once. It is a bearer, so hand it over in your own signed-in app, never by email, and open it top-level: it refuses to be framed. It opens a restricted page, not an account: the business's label, your project's name and a masked address, from which the person can email a sign-in link to the address on the account, and go back. Nothing else: only that mailbox gets a session, and only a session can claim the business. A new link ends the business's previous one, including one minted by another project. The claim and the business's removal end it too; a revoked key does not, so a link it minted can still open for its few minutes, with this reach only. Either key mints, with the `merchant_onboarding: write` permission. `returnUrl` and `refreshUrl` must be on the project's registered return origins (the dashboard's developer settings; no key can change them), else `400 return_url_not_registered`. A retry mints a new link and voids the old one, so this takes no `Idempotency-Key`.
   *
   * `POST /v1/merchants/{id}/onboarding-links` (permission `merchant_onboarding:write`)
   *
   * Never retried by the SDK: each call has an effect of its own (the API does not deduplicate it by key).
   */
  createOnboardingLink(
    id: string,
    params: MerchantsCreateOnboardingLinkParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<MerchantOnboardingLink>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/merchants/${pathParam(id)}/onboarding-links`,
        body: params,
        idempotency: "auto",
        retries: false,
      },
      options,
    );
  }

  /**
   * Retrieve a merchant
   *
   * `GET /v1/merchants/{id}` (permission `merchants:read`)
   */
  retrieve(
    id: string,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Merchant>> {
    return this.#transport.request(
      { method: "GET", path: `/v1/merchants/${pathParam(id)}` },
      options,
    );
  }

  /**
   * Update a merchant
   *
   * Changes your reference (`externalMerchantId`) and your label (`displayName`) of the business: a field left out is unchanged, `null` removes it. A business belongs to neither environment, so the change is the same for both: it takes a live key, and a test key is `403 live_only`. A reference another business of the project (or a pending invitation into it) already has is `409 external_merchant_id_in_use`. An update that changes nothing answers the business and changes nothing. With an `Idempotency-Key`, a retry answers the business as it is now (`idempotent-replayed: true`) and applies nothing again.
   *
   * `POST /v1/merchants/{id}` (permission `merchants:write`)
   */
  update(
    id: string,
    params?: MerchantsUpdateParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Merchant>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/merchants/${pathParam(id)}`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }
}

/**
 * `setup`
 */
export class SetupResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * Retrieve the setup status
   *
   * What is left to do before the project can take payments in the key's environment: the project, and every business enrolled in it with each readiness item (what it blocks, and where in the dashboard it is done). Poll it: no event announces a change of readiness.
   *
   * `GET /v1/setup` (permission `setup:read`)
   */
  retrieve(
    options?: RequestOptions,
  ): Promise<WithLastResponse<SetupRetrieveResponse>> {
    return this.#transport.request(
      { method: "GET", path: "/v1/setup" },
      options,
    );
  }
}

/**
 * `billingPortal.sessions`
 */
export class BillingPortalSessionsResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * Create a billing-portal session
   *
   * A link to send one customer to their billing portal (their subscriptions, payment methods and documents). It opens the portal for five minutes, and opening it again in that time moves the portal to the new browser: create a session when the customer asks for it, and redirect them at once. With an `Idempotency-Key`, a retry answers the session the first request created, as it is now (`idempotent-replayed: true`): its link may have expired. A customer that was erased is `404 resource_missing`, and so is a retry once its session no longer exists.
   *
   * `POST /v1/billing-portal/sessions` (permission `billing_portal:write`)
   */
  create(
    params: BillingPortalSessionsCreateParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<BillingPortalSession>> {
    return this.#transport.request(
      {
        method: "POST",
        path: "/v1/billing-portal/sessions",
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }
}

/**
 * `billingPortal`
 */
export class BillingPortalResource {
  readonly sessions: BillingPortalSessionsResource;

  constructor(transport: Transport) {
    this.sessions = new BillingPortalSessionsResource(transport);
  }
}

/**
 * `apiKeys`
 */
export class ApiKeysResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * Retrieve the current API key
   *
   * The key that made this request: its kind, environment, permissions and expiry. Any valid key may read itself; no permission is needed. It never shows a key's secret, and no other key.
   *
   * `GET /v1/api-keys/current` (permission `authenticated`)
   */
  retrieveCurrent(options?: RequestOptions): Promise<WithLastResponse<ApiKey>> {
    return this.#transport.request(
      { method: "GET", path: "/v1/api-keys/current" },
      options,
    );
  }
}

/**
 * `events`
 */
export class EventsResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * Retrieve an event
   *
   * Events of the last 30 days, including one not listed yet.
   *
   * `GET /v1/events/{id}` (permission `events:read`)
   */
  retrieve(
    id: string,
    options?: RequestOptions,
  ): Promise<WithLastResponse<Event>> {
    return this.#transport.request(
      { method: "GET", path: `/v1/events/${pathParam(id)}` },
      options,
    );
  }

  /**
   * List events
   *
   * Events of the last 30 days, newest first, once their deliveries exist (normally within seconds). A cursor older than that is `cursor_invalid`: restart from `created[gte]`.
   *
   * `GET /v1/events` (permission `events:read`)
   */
  list(
    params: EventsListParams = {},
    options?: RequestOptions,
  ): PagePromise<Event> {
    return new PagePromise(
      (page) =>
        this.#transport.request<ListObject<Event>>(
          { method: "GET", path: "/v1/events", query: page },
          options,
        ),
      { ...params },
    );
  }

  /**
   * Every event after the last one you processed (`{ after: "evt_…" }`), or
   * since an instant (`{ since: new Date(…) }`), oldest first; it ends when
   * you are up to date. The catch-up loop of the events reference. A
   * `cursor_invalid` is a `CatchUpCursorError`: restart with `{ since }`.
   */
  catchUp(from: CatchUpFrom, options?: RequestOptions): AsyncGenerator<Event> {
    return catchUpEvents(
      (params, opts) => this.list(params, opts),
      from,
      options,
    );
  }
}

/**
 * `webhookEndpoints`
 */
export class WebhookEndpointsResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * Retrieve a webhook endpoint
   *
   * `GET /v1/webhook-endpoints/{id}` (permission `webhook_endpoints:read`)
   */
  retrieve(
    id: string,
    options?: RequestOptions,
  ): Promise<WithLastResponse<WebhookEndpoint>> {
    return this.#transport.request(
      { method: "GET", path: `/v1/webhook-endpoints/${pathParam(id)}` },
      options,
    );
  }

  /**
   * List webhook endpoints
   *
   * `GET /v1/webhook-endpoints` (permission `webhook_endpoints:read`)
   */
  list(
    params: WebhookEndpointsListParams = {},
    options?: RequestOptions,
  ): PagePromise<WebhookEndpoint> {
    return new PagePromise(
      (page) =>
        this.#transport.request<ListObject<WebhookEndpoint>>(
          { method: "GET", path: "/v1/webhook-endpoints", query: page },
          options,
        ),
      { ...params },
    );
  }
}

/**
 * `sandbox.checkoutSessions`
 */
export class SandboxCheckoutSessionsResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * Simulate a payer's outcome on a sandbox checkout session
   *
   * Test keys only. Plays the payer's checkout of an `open` sandbox checkout session, through the same code as the sandbox checkout page, without a browser. `succeeded`: the session is `complete` and `paid`, and its payment (`paymentId`) is `completed` with its charge, its tax document (a sandbox document) and its events (`payment.completed`, `checkout.session.completed`, `tax_document.issued`, and `subscription.created` for a recurring line); under `captureMethod: "manual"` the session is `complete` and `unpaid`, and its payment `authorized` with `payment.authorized` (capture it with `POST /v1/payments/{id}/capture`). A session created while its business had no tax details (no tax profile yet) gets no tax document and no `tax_document.issued`, ever, also once captured or once the details are completed. `card_declined` (with a `declineCode`) and `three_d_secure_failed`: a `failed` payment of the session is recorded (`lastPaymentError.code` `card_declined`, and `payment.failed`), as for a live checkout's decline, and the session stays `open` and payable. On `succeeded`, the payer defaults to the session's customer's email and name, else `payer@example.com` and `Sandbox Payer`; on a decline, the `failed` payment records only the `payer` you sent. Answers the session. **Safe to repeat**: `succeeded` on a session it already paid (or whose payment it authorized) answers it as it is and does nothing again; any outcome on a session that is no longer `open` is `409 session_not_open`. A live session is `404 session_not_found`. With an `Idempotency-Key`, the same request again answers the session as it is now (`idempotent-replayed: true`) and simulates nothing again; the same key with another request is `409 idempotency_key_reused`. A request that changed nothing keeps nothing under its key.
   *
   * `POST /v1/sandbox/checkout/sessions/{id}/simulate` (permission `sandbox:write`)
   */
  simulate(
    id: string,
    params: SandboxCheckoutSessionsSimulateParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<CheckoutSession>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/sandbox/checkout/sessions/${pathParam(id)}/simulate`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }
}

/**
 * `sandbox.webhookEndpoints`
 */
export class SandboxWebhookEndpointsResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * Send a test event to a sandbox webhook endpoint
   *
   * Sends one signed delivery of the sample event of `type`. It is not stored and not retried; the answer says what the endpoint did.
   *
   * `POST /v1/sandbox/webhook-endpoints/{id}/test-event` (permission `sandbox:write`)
   *
   * Never retried by the SDK: each call has an effect of its own (the API does not deduplicate it by key).
   */
  sendTestEvent(
    id: string,
    params: SandboxWebhookEndpointsSendTestEventParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<SandboxWebhookEndpointsSendTestEventResponse>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/sandbox/webhook-endpoints/${pathParam(id)}/test-event`,
        body: params,
        idempotency: "auto",
        retries: false,
      },
      options,
    );
  }
}

/**
 * `sandbox.paymentMethods`
 */
export class SandboxPaymentMethodsResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * Decline a sandbox saved card's next charge
   *
   * Test keys only. Arms the sandbox saved card so that its next charge declines with `declineCode`, whatever starts it: a subscription's renewal (on its billing date, `POST /v1/sandbox/subscriptions/{id}/renew`, or a retry), `POST /v1/payments`, or a payer paying with the saved card on the sandbox checkout page. To decline a renewal, arm the subscription's `defaultPaymentMethodId`. It is used once: the charge after it succeeds. Arming an armed card again replaces its `declineCode`. The decline is a live decline of the same processor code: `payment.failed` (`card_declined`), and for a renewal also `subscription.updated` and `invoice.payment_failed` (a `lost_card` or `stolen_card` ends the bill `uncollectible` and suspends the subscription); `POST /v1/payments` answers `402 card_declined` with the processor's code in `declineCode` (`004` for `generic`). **`expired_card` also stops that card's later renewals**, as a live expired-card decline does. The card-testing limits count these declines as they count live ones. Nothing happens now: no event is sent and no charge is made. At most 25 usable cards of a project are armed at once (`409 sandbox_next_charge_limit`, naming them in `armedPaymentMethodIds`). A detached card is `409 payment_method_detached`; one whose expiry month is over, `409 payment_method_expired`. With an `Idempotency-Key`, the same request again answers the card as it is now (`idempotent-replayed: true`) and arms nothing again; the key with another request is `409 idempotency_key_reused`.
   *
   * `POST /v1/sandbox/payment-methods/{id}/next-charge` (permission `sandbox:write`)
   */
  setNextCharge(
    id: string,
    params: SandboxPaymentMethodsSetNextChargeParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<SandboxNextCharge>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/sandbox/payment-methods/${pathParam(id)}/next-charge`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }

  /**
   * Clear a sandbox saved card's next charge
   *
   * Test keys only. Removes what is armed on the sandbox saved card's next charge: its next charge succeeds. With nothing armed it answers the same (`armed: null`) and changes nothing, so it is safe to repeat. A detached card, or one whose expiry month is over, can be cleared. With an `Idempotency-Key`, the same request again answers the card as it is now (`idempotent-replayed: true`); the key with another request is `409 idempotency_key_reused`.
   *
   * `POST /v1/sandbox/payment-methods/{id}/next-charge/clear` (permission `sandbox:write`)
   */
  clearNextCharge(
    id: string,
    params?: SandboxPaymentMethodsClearNextChargeParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<SandboxNextCharge>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/sandbox/payment-methods/${pathParam(id)}/next-charge/clear`,
        body: params,
        idempotency: "auto",
      },
      options,
    );
  }

  /**
   * List the armed sandbox saved cards
   *
   * Test keys only. The project's sandbox saved cards whose next charge is armed, oldest first: at most 25, the cards the limit counts. A detached card, or one whose expiry month is over, is not listed: no charge is sent on it. Writes nothing.
   *
   * `GET /v1/sandbox/payment-methods/next-charges` (permission `sandbox:write`)
   */
  listNextCharges(
    options?: RequestOptions,
  ): Promise<WithLastResponse<ListObject<SandboxNextCharge>>> {
    return this.#transport.request(
      { method: "GET", path: "/v1/sandbox/payment-methods/next-charges" },
      options,
    );
  }
}

/**
 * `sandbox.subscriptions`
 */
export class SandboxSubscriptionsResource {
  readonly #transport: Transport;

  constructor(transport: Transport) {
    this.#transport = transport;
  }

  /**
   * Renew a sandbox subscription now
   *
   * Test keys only. Charges the subscription's next renewal now, through the same renewal engine as a real one, without waiting for its billing date. An `active` subscription's next period starts now (and its billing day becomes today's); a `past_due` one's unpaid bill is tried again now. The answer says what the engine did: `paid` and `free` renewed it (`renewed: true`), with its charge, its tax document and its events as for any renewal; `declined`, `card_expired` and `rechecked` did not, as a real renewal would not; `skipped`: another worker took the renewal at the same moment, or it changed — read the subscription; `unresolved`: a charge started and its outcome is not known yet (`attemptId` names the attempt) — read the subscription later. **Each call renews**: there is no `Idempotency-Key`, and a call sent twice renews twice. A subscription that is not `active` or `past_due`, is scheduled to end or pause, or whose renewal is being charged is `409 subscription_not_renewing`. A live subscription is `404 resource_missing`.
   *
   * `POST /v1/sandbox/subscriptions/{id}/renew` (permission `sandbox:write`)
   *
   * Never retried by the SDK: each call has an effect of its own (the API does not deduplicate it by key).
   */
  renew(
    id: string,
    params?: SandboxSubscriptionsRenewParams,
    options?: RequestOptions,
  ): Promise<WithLastResponse<SandboxRenewal>> {
    return this.#transport.request(
      {
        method: "POST",
        path: `/v1/sandbox/subscriptions/${pathParam(id)}/renew`,
        body: params,
        idempotency: "auto",
        retries: false,
      },
      options,
    );
  }
}

/**
 * `sandbox`
 */
export class SandboxResource {
  readonly checkoutSessions: SandboxCheckoutSessionsResource;
  readonly webhookEndpoints: SandboxWebhookEndpointsResource;
  readonly paymentMethods: SandboxPaymentMethodsResource;
  readonly subscriptions: SandboxSubscriptionsResource;

  constructor(transport: Transport) {
    this.checkoutSessions = new SandboxCheckoutSessionsResource(transport);
    this.webhookEndpoints = new SandboxWebhookEndpointsResource(transport);
    this.paymentMethods = new SandboxPaymentMethodsResource(transport);
    this.subscriptions = new SandboxSubscriptionsResource(transport);
  }
}

/**
 * The API's resources, as the client exposes them.
 */
export class WebpayResources {
  readonly checkout: CheckoutResource;
  readonly payments: PaymentsResource;
  readonly paymentLinks: PaymentLinksResource;
  readonly refunds: RefundsResource;
  readonly customers: CustomersResource;
  readonly paymentMethods: PaymentMethodsResource;
  readonly products: ProductsResource;
  readonly prices: PricesResource;
  readonly subscriptions: SubscriptionsResource;
  readonly invoices: InvoicesResource;
  readonly taxDocuments: TaxDocumentsResource;
  readonly merchants: MerchantsResource;
  readonly setup: SetupResource;
  readonly billingPortal: BillingPortalResource;
  readonly apiKeys: ApiKeysResource;
  readonly events: EventsResource;
  readonly webhookEndpoints: WebhookEndpointsResource;
  readonly sandbox: SandboxResource;

  constructor(transport: Transport) {
    this.checkout = new CheckoutResource(transport);
    this.payments = new PaymentsResource(transport);
    this.paymentLinks = new PaymentLinksResource(transport);
    this.refunds = new RefundsResource(transport);
    this.customers = new CustomersResource(transport);
    this.paymentMethods = new PaymentMethodsResource(transport);
    this.products = new ProductsResource(transport);
    this.prices = new PricesResource(transport);
    this.subscriptions = new SubscriptionsResource(transport);
    this.invoices = new InvoicesResource(transport);
    this.taxDocuments = new TaxDocumentsResource(transport);
    this.merchants = new MerchantsResource(transport);
    this.setup = new SetupResource(transport);
    this.billingPortal = new BillingPortalResource(transport);
    this.apiKeys = new ApiKeysResource(transport);
    this.events = new EventsResource(transport);
    this.webhookEndpoints = new WebhookEndpointsResource(transport);
    this.sandbox = new SandboxResource(transport);
  }
}
