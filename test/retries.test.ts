import { inspect } from "node:util";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import {
  ApiError,
  AuthenticationError,
  CardError,
  ConnectionError,
  IdempotencyError,
  InvalidRequestError,
  PermissionError,
  ProviderError,
  RateLimitError,
  WebpayError,
} from "../src/index.ts";
import {
  carriesShouldRetry,
  cutOff,
  errorAnswer,
  fakeFetch,
  json,
  spec,
  TEST_KEY,
  testClient,
  UUID_V4,
} from "./helpers.ts";

// Retries and error classes (contract R-S16, R-S18): every code of the
// published catalogue (`x-webpay-error-codes`) is retried exactly when its
// answer says `webpay-should-retry: true`, and surfaces as the class of its
// `type`.

beforeEach(() => {
  // Full jitter at 0: no waiting between attempts.
  vi.spyOn(Math, "random").mockReturnValue(0);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const CLASS_OF_TYPE = {
  invalid_request_error: InvalidRequestError,
  authentication_error: AuthenticationError,
  permission_error: PermissionError,
  idempotency_error: IdempotencyError,
  rate_limit_error: RateLimitError,
  card_error: CardError,
  provider_error: ProviderError,
  api_error: ApiError,
} as const;

const PAYMENT = { id: "pay_1", object: "payment" };
const SESSION = { id: "cs_1", object: "checkout_session" };

const catalogue = Object.entries(spec.components["x-webpay-error-codes"]);

describe("the retry matrix of the error catalogue", () => {
  test("the catalogue is published", () => {
    expect(catalogue.length).toBeGreaterThan(50);
  });

  test.each(catalogue)("%s", async (code, entry) => {
    const status = entry.statuses[0] ?? 0;
    const headers: Record<string, string> = carriesShouldRetry(status)
      ? { "webpay-should-retry": String(entry.shouldRetry) }
      : {};
    const { fetch, calls } = fakeFetch([
      errorAnswer(status, entry.type, code, headers),
    ]);
    const webpay = testClient(fetch);

    const error = await webpay.checkout.sessions
      .create({ name: "n", description: "d", currency: "ILS", items: [] })
      .catch((caught: unknown) => caught);

    // Retried twice (the default) when the answer says so, never otherwise.
    expect(calls).toHaveLength(entry.shouldRetry ? 3 : 1);
    expect(error).toBeInstanceOf(
      CLASS_OF_TYPE[entry.type as keyof typeof CLASS_OF_TYPE],
    );
    expect(error).toMatchObject({
      type: entry.type,
      code,
      statusCode: status,
      requestId: "req_test",
      docUrl: `https://docs.example.com/docs/errors#${code}`,
      shouldRetry: carriesShouldRetry(status) ? entry.shouldRetry : undefined,
      idempotencyKey: calls[0]?.headers["idempotency-key"],
    });
  });
});

describe("retries", () => {
  test("webpay-should-retry: false is never retried, even on a 5xx", async () => {
    const { fetch, calls } = fakeFetch([
      errorAnswer(500, "api_error", "internal_error", {
        "webpay-should-retry": "false",
      }),
    ]);
    await expect(testClient(fetch).payments.retrieve("pay_1")).rejects.toThrow(
      ApiError,
    );
    expect(calls).toHaveLength(1);
  });

  test("a 5xx without the header (a proxy's) is retried", async () => {
    const { fetch, calls } = fakeFetch([
      { status: 502, body: "<html>Bad gateway</html>" },
      json(200, PAYMENT),
    ]);
    const payment = await testClient(fetch).payments.retrieve("pay_1");
    expect(payment.id).toBe("pay_1");
    expect(calls).toHaveLength(2);
  });

  test("a 4xx without the header is never retried", async () => {
    const { fetch, calls } = fakeFetch([
      errorAnswer(404, "invalid_request_error", "resource_missing"),
    ]);
    await expect(
      testClient(fetch).payments.retrieve("pay_1"),
    ).rejects.toMatchObject({ code: "resource_missing" });
    expect(calls).toHaveLength(1);
  });

  test("a 4xx with webpay-should-retry: true is retried", async () => {
    const { fetch, calls } = fakeFetch([
      errorAnswer(409, "invalid_request_error", "capture_in_progress", {
        "webpay-should-retry": "true",
      }),
      json(200, PAYMENT),
    ]);
    await testClient(fetch).payments.capture("pay_1");
    expect(calls).toHaveLength(2);
  });

  test("no answer is retried; after the last retry it is a ConnectionError", async () => {
    const { fetch, calls } = fakeFetch([new TypeError("fetch failed")]);
    const error = await testClient(fetch)
      .payments.retrieve("pay_1")
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ConnectionError);
    expect(calls).toHaveLength(3);
    expect((error as ConnectionError).idempotencyKey).toBeUndefined();
  });

  test("maxNetworkRetries on the client and on the call", async () => {
    const first = fakeFetch([new TypeError("fetch failed")]);
    await expect(
      testClient(first.fetch, { maxNetworkRetries: 0 }).payments.retrieve(
        "pay_1",
      ),
    ).rejects.toThrow(ConnectionError);
    expect(first.calls).toHaveLength(1);

    const second = fakeFetch([new TypeError("fetch failed")]);
    await expect(
      testClient(second.fetch).payments.retrieve("pay_1", {
        maxNetworkRetries: 4,
      }),
    ).rejects.toThrow(ConnectionError);
    expect(second.calls).toHaveLength(5);
  });

  test("an unknown error type is a WebpayError, never a crash", async () => {
    const { fetch } = fakeFetch([
      errorAnswer(400, "brand_new_error", "brand_new_code"),
    ]);
    const error = await testClient(fetch)
      .payments.retrieve("pay_1")
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(WebpayError);
    expect(error).not.toBeInstanceOf(InvalidRequestError);
    expect(error).toMatchObject({
      type: "brand_new_error",
      code: "brand_new_code",
    });
  });

  test("an error answer without an error object is a WebpayError with its status", async () => {
    const { fetch } = fakeFetch([
      {
        status: 503,
        body: "upstream down",
        headers: { "webpay-should-retry": "false" },
      },
    ]);
    const error = await testClient(fetch)
      .payments.retrieve("pay_1")
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(WebpayError);
    expect(error).toMatchObject({ statusCode: 503, code: undefined });
  });
});

describe("idempotency keys (R-S15)", () => {
  const BODY = {
    name: "Order 1001",
    description: "One course seat",
    currency: "ILS",
    items: [{ name: "Seat", unitPrice: 10000 }],
  };

  test("every retry of a POST sends the same key and the same bytes", async () => {
    const { fetch, calls } = fakeFetch([
      new TypeError("socket hang up"),
      { status: 502, body: "" },
      errorAnswer(429, "rate_limit_error", "rate_limited", {
        "webpay-should-retry": "true",
      }),
      json(201, SESSION),
    ]);
    await testClient(fetch).checkout.sessions.create(BODY, {
      maxNetworkRetries: 3,
    });
    expect(calls).toHaveLength(4);
    const [first, ...rest] = calls;
    expect(first?.headers["idempotency-key"]).toMatch(UUID_V4);
    expect(first?.body).toBe(JSON.stringify(BODY));
    for (const call of rest) {
      expect(call.headers["idempotency-key"]).toBe(
        first?.headers["idempotency-key"],
      );
      expect(call.body).toBe(first?.body);
    }
  });

  test("the body is serialized once: a change to the params during the call is not sent", async () => {
    const params = { ...BODY, metadata: { order: "1" } };
    const { fetch, calls } = fakeFetch([
      () => {
        params.metadata.order = "2";
        return new TypeError("reset");
      },
      json(201, SESSION),
    ]);
    await testClient(fetch).checkout.sessions.create(params);
    expect(calls[1]?.body).toBe(calls[0]?.body);
    expect(calls[1]?.body).toContain('"order":"1"');
  });

  test("two calls get two keys", async () => {
    const { fetch, calls } = fakeFetch([json(201, SESSION)]);
    const webpay = testClient(fetch);
    await webpay.checkout.sessions.create(BODY);
    await webpay.checkout.sessions.create(BODY);
    expect(calls[0]?.headers["idempotency-key"]).not.toBe(
      calls[1]?.headers["idempotency-key"],
    );
  });

  test("the caller's key is sent as it is, on every attempt", async () => {
    const { fetch, calls } = fakeFetch([
      new TypeError("reset"),
      json(201, SESSION),
    ]);
    await testClient(fetch).checkout.sessions.create(BODY, {
      idempotencyKey: "order-1001",
    });
    expect(calls.map((call) => call.headers["idempotency-key"])).toEqual([
      "order-1001",
      "order-1001",
    ]);
  });

  test.each([[""], ["has space"], ["x".repeat(256)], ["שלום"]])(
    "an invalid key %j is refused before anything is sent",
    async (key) => {
      const { fetch, calls } = fakeFetch([json(201, SESSION)]);
      await expect(
        testClient(fetch).checkout.sessions.create(BODY, {
          idempotencyKey: key,
        }),
      ).rejects.toThrow(TypeError);
      expect(calls).toHaveLength(0);
    },
  );

  test("a GET carries no key", async () => {
    const { fetch, calls } = fakeFetch([json(200, PAYMENT)]);
    await testClient(fetch).payments.retrieve("pay_1");
    expect(calls[0]?.headers["idempotency-key"]).toBeUndefined();
  });

  test("a ConnectionError of a POST carries its key and says the outcome is unknown", async () => {
    const { fetch, calls } = fakeFetch([new TypeError("reset")]);
    const error = (await testClient(fetch)
      .checkout.sessions.create(BODY)
      .catch((caught: unknown) => caught)) as ConnectionError;
    expect(error).toBeInstanceOf(ConnectionError);
    const key = calls[0]?.headers["idempotency-key"];
    expect(error.idempotencyKey).toBe(key);
    expect(error.message).toContain("outcome is unknown");
    expect(error.message).toContain(String(key));
  });

  test("a replay is lastResponse.idempotentReplayed", async () => {
    const { fetch } = fakeFetch([
      json(200, SESSION, { "idempotent-replayed": "true" }),
    ]);
    const session = await testClient(fetch).checkout.sessions.create(BODY);
    expect(session.lastResponse.idempotentReplayed).toBe(true);
  });
});

describe("refunds.create needs the caller's key (R-S15, M15)", () => {
  test("without one nothing is sent", async () => {
    const { fetch, calls } = fakeFetch([json(201, { id: "re_1" })]);
    const { refunds } = testClient(fetch);
    // As an untyped (JavaScript) caller calls it.
    const untyped = refunds.create.bind(refunds) as unknown as (
      params: unknown,
      options?: unknown,
    ) => Promise<unknown>;
    await expect(untyped({ paymentId: "pay_1" })).rejects.toThrow(
      /idempotencyKey/,
    );
    await expect(untyped({ paymentId: "pay_1" }, {})).rejects.toThrow(
      /idempotencyKey/,
    );
    expect(calls).toHaveLength(0);
  });

  test("with one, it is sent", async () => {
    const { fetch, calls } = fakeFetch([json(201, { id: "re_1" })]);
    await testClient(fetch).refunds.create(
      { paymentId: "pay_1" },
      { idempotencyKey: "refund-order-1001" },
    );
    expect(calls[0]?.headers["idempotency-key"]).toBe("refund-order-1001");
  });
});

describe("payments.create's decline carries the failed payment", () => {
  const DECLINED = {
    ...PAYMENT,
    kind: "saved_card",
    status: "failed",
    lastPaymentError: {
      code: "card_declined",
      declineCode: "005",
      message: "The card was declined.",
    },
  };
  const charge = (fetch: ReturnType<typeof fakeFetch>["fetch"]) =>
    testClient(fetch)
      .payments.create(
        {
          customerId: "cus_1",
          paymentMethodId: "pm_1",
          items: [{ name: "Lesson", unitPrice: 11800 }],
          currency: "ILS",
          name: "Lesson",
          offSession: true,
          confirm: true,
        },
        { idempotencyKey: "lesson-12" },
      )
      .catch((caught: unknown) => caught);

  test("as error.payment, beside paymentId and declineCode", async () => {
    const { fetch, calls } = fakeFetch([
      json(402, {
        error: {
          type: "card_error",
          code: "card_declined",
          message: "The card was declined.",
          declineCode: "005",
          paymentId: "pay_1",
          payment: DECLINED,
          requestId: "req_test",
        },
      }),
    ]);
    const error = await charge(fetch);
    expect(error).toBeInstanceOf(CardError);
    expect(error).toMatchObject({
      code: "card_declined",
      declineCode: "005",
      paymentId: "pay_1",
      payment: DECLINED,
    });
    expect(calls).toHaveLength(1);
  });

  test("nothing else is taken for a payment", async () => {
    const { fetch } = fakeFetch([
      json(402, {
        error: {
          type: "card_error",
          code: "card_declined",
          message: "The card was declined.",
          payment: "pay_1",
        },
      }),
    ]);
    const error = await charge(fetch);
    expect(error).toBeInstanceOf(CardError);
    expect((error as CardError).payment).toBeUndefined();
  });
});

describe("retry-after (R-S16)", () => {
  const limited = (retryAfter: string) =>
    errorAnswer(429, "rate_limit_error", "rate_limited", {
      "webpay-should-retry": "true",
      "retry-after": retryAfter,
    });

  test("in seconds: waited out exactly", async () => {
    vi.useFakeTimers();
    const { fetch, calls } = fakeFetch([limited("7"), json(200, PAYMENT)]);
    const done = testClient(fetch).payments.retrieve("pay_1");
    await vi.advanceTimersByTimeAsync(6_999);
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toHaveLength(2);
    await done;
  });

  test("as an HTTP date", async () => {
    vi.useFakeTimers({ now: new Date("2026-10-29T10:00:00Z") });
    const { fetch, calls } = fakeFetch([
      limited("Thu, 29 Oct 2026 10:00:05 GMT"),
      json(200, PAYMENT),
    ]);
    const done = testClient(fetch).payments.retrieve("pay_1");
    await vi.advanceTimersByTimeAsync(4_999);
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toHaveLength(2);
    await done;
  });

  test("the error carries the wait and the limit's reason (G3-R2)", async () => {
    const { fetch } = fakeFetch([
      errorAnswer(429, "rate_limit_error", "rate_limited", {
        "webpay-should-retry": "true",
        "retry-after": "3600",
        "webpay-rate-limited-reason": "key",
      }),
    ]);
    const error = await testClient(fetch)
      .payments.retrieve("pay_1")
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(RateLimitError);
    expect(error).toMatchObject({
      retryAfterSeconds: 3600,
      rateLimitedReason: "key",
    });
  });

  test("a retry-after date is counted in whole seconds from now", async () => {
    vi.useFakeTimers({ now: new Date("2026-10-29T10:00:00.500Z") });
    const { fetch } = fakeFetch([limited("Thu, 29 Oct 2026 10:02:00 GMT")]);
    const error = await testClient(fetch, { maxNetworkRetries: 0 })
      .payments.retrieve("pay_1")
      .catch((caught: unknown) => caught);
    expect(error).toMatchObject({
      retryAfterSeconds: 120,
      rateLimitedReason: undefined,
    });
  });

  test("a card_velocity 429 is never retried, however short its wait (G3-R2)", async () => {
    const { fetch, calls } = fakeFetch([
      errorAnswer(429, "rate_limit_error", "rate_limited", {
        "webpay-should-retry": "true",
        "retry-after": "1",
        "webpay-rate-limited-reason": "card_velocity",
      }),
      json(200, PAYMENT),
    ]);
    const error = await testClient(fetch)
      .payments.retrieve("pay_1")
      .catch((caught: unknown) => caught);
    expect(calls).toHaveLength(1);
    expect(error).toBeInstanceOf(RateLimitError);
    expect(error).toMatchObject({
      retryAfterSeconds: 1,
      rateLimitedReason: "card_velocity",
    });
  });

  test("above 60 s the call fails at once with RateLimitError", async () => {
    const { fetch, calls } = fakeFetch([limited("61"), json(200, PAYMENT)]);
    await expect(testClient(fetch).payments.retrieve("pay_1")).rejects.toThrow(
      RateLimitError,
    );
    expect(calls).toHaveLength(1);
  });

  test("exactly 60 s is waited", async () => {
    vi.useFakeTimers();
    const { fetch, calls } = fakeFetch([limited("60"), json(200, PAYMENT)]);
    const done = testClient(fetch).payments.retrieve("pay_1");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(calls).toHaveLength(2);
    await done;
  });

  test("without it: min(8 s, 0.5 s × 2^n), full jitter", async () => {
    vi.mocked(Math.random).mockReturnValue(0.5);
    vi.useFakeTimers();
    const failing = errorAnswer(503, "api_error", "event_not_renderable", {
      "webpay-should-retry": "true",
    });
    const { fetch, calls } = fakeFetch([failing]);
    const done = testClient(fetch, { maxNetworkRetries: 6 })
      .payments.retrieve("pay_1")
      .catch(() => undefined);
    // Half of 0.5, 1, 2, 4, 8, 8 seconds.
    const waits = [250, 500, 1000, 2000, 4000, 4000];
    for (const [index, wait] of waits.entries()) {
      await vi.advanceTimersByTimeAsync(wait - 1);
      expect(calls).toHaveLength(index + 1);
      await vi.advanceTimersByTimeAsync(1);
      expect(calls).toHaveLength(index + 2);
    }
    await done;
  });
});

describe("timeouts and the caller's abort (R-S17)", () => {
  /** A fetch that answers only when its signal aborts it. */
  const hanging = () =>
    fakeFetch([
      (call) =>
        new Promise<never>((_resolve, reject) => {
          call.signal?.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError")),
          );
        }),
    ]);

  test("an attempt is aborted after `timeout` and retried", async () => {
    const { fetch, calls } = hanging();
    const error = await testClient(fetch, { timeout: 20, maxNetworkRetries: 1 })
      .payments.retrieve("pay_1")
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ConnectionError);
    expect((error as Error).message).toContain("no answer within 20 ms");
    expect(calls).toHaveLength(2);
  });

  test("the caller's abort ends the call and its retries", async () => {
    const { fetch, calls } = hanging();
    const controller = new AbortController();
    const done = testClient(fetch)
      .payments.retrieve("pay_1", { signal: controller.signal })
      .catch((caught: unknown) => caught);
    await vi.waitFor(() => expect(calls).toHaveLength(1));
    controller.abort();
    const error = await done;
    expect(error).toBeInstanceOf(ConnectionError);
    expect((error as Error).message).toContain("aborted");
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(calls).toHaveLength(1);
  });

  test("an abort while waiting to retry stops the retries", async () => {
    vi.useFakeTimers();
    const controller = new AbortController();
    const { fetch, calls } = fakeFetch([
      errorAnswer(429, "rate_limit_error", "rate_limited", {
        "webpay-should-retry": "true",
        "retry-after": "30",
      }),
    ]);
    const done = testClient(fetch)
      .checkout.sessions.create(
        { name: "n", description: "d", currency: "ILS", items: [] },
        { signal: controller.signal },
      )
      .catch((caught: unknown) => caught);
    await vi.advanceTimersByTimeAsync(1_000);
    controller.abort();
    const error = (await done) as ConnectionError;
    expect(error).toBeInstanceOf(ConnectionError);
    expect(error.idempotencyKey).toBe(calls[0]?.headers["idempotency-key"]);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(calls).toHaveLength(1);
  });

  test("an already aborted signal sends nothing", async () => {
    const { fetch, calls } = fakeFetch([json(200, PAYMENT)]);
    await expect(
      testClient(fetch).payments.retrieve("pay_1", {
        signal: AbortSignal.abort(),
      }),
    ).rejects.toThrow(ConnectionError);
    expect(calls).toHaveLength(0);
  });
});

describe("an answer whose body breaks off: its status and headers decide", () => {
  test("500 with webpay-should-retry: false: one attempt, the answer's error", async () => {
    const { fetch, calls } = fakeFetch([
      cutOff(500, { "webpay-should-retry": "false" }),
      json(200, PAYMENT),
    ]);
    const error = await testClient(fetch)
      .checkout.sessions.create({
        name: "n",
        description: "d",
        currency: "ILS",
        items: [],
      })
      .catch((caught: unknown) => caught);
    expect(calls).toHaveLength(1);
    expect(error).not.toBeInstanceOf(ConnectionError);
    expect(error).toBeInstanceOf(WebpayError);
    expect(error).toMatchObject({ statusCode: 500, shouldRetry: false });
  });

  test("429 with retry-after 61: fails at once, never retried fast", async () => {
    const { fetch, calls } = fakeFetch([
      cutOff(429, { "webpay-should-retry": "true", "retry-after": "61" }),
      json(200, PAYMENT),
    ]);
    const error = await testClient(fetch)
      .payments.retrieve("pay_1")
      .catch((caught: unknown) => caught);
    expect(calls).toHaveLength(1);
    expect(error).not.toBeInstanceOf(ConnectionError);
    expect(error).toMatchObject({ statusCode: 429, shouldRetry: true });
  });

  test("429 with retry-after 7: waited out, as with a whole body", async () => {
    vi.useFakeTimers();
    const { fetch, calls } = fakeFetch([
      cutOff(429, { "webpay-should-retry": "true", "retry-after": "7" }),
      json(200, PAYMENT),
    ]);
    const done = testClient(fetch).payments.retrieve("pay_1");
    await vi.advanceTimersByTimeAsync(6_999);
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toHaveLength(2);
    expect((await done).id).toBe("pay_1");
  });

  test("a 4xx without the header: never retried", async () => {
    const { fetch, calls } = fakeFetch([cutOff(404), json(200, PAYMENT)]);
    await expect(
      testClient(fetch).payments.retrieve("pay_1"),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(calls).toHaveLength(1);
  });

  test("a success cut off: repeated with the same key, which replays it", async () => {
    const { fetch, calls } = fakeFetch([
      cutOff(201),
      json(200, SESSION, { "idempotent-replayed": "true" }),
    ]);
    const session = await testClient(fetch).checkout.sessions.create({
      name: "n",
      description: "d",
      currency: "ILS",
      items: [],
    });
    expect(session.lastResponse.idempotentReplayed).toBe(true);
    expect(calls).toHaveLength(2);
    expect(calls[1]?.headers["idempotency-key"]).toBe(
      calls[0]?.headers["idempotency-key"],
    );
  });

  test("a success cut off every time: a ConnectionError that says so", async () => {
    const { fetch, calls } = fakeFetch([cutOff(201)]);
    const error = await testClient(fetch)
      .checkout.sessions.create({
        name: "n",
        description: "d",
        currency: "ILS",
        items: [],
      })
      .catch((caught: unknown) => caught);
    expect(calls).toHaveLength(3);
    expect(error).toBeInstanceOf(ConnectionError);
    expect((error as Error).message).toContain("201 answer was cut off");
  });
});

describe("an operation the API does not deduplicate is never retried", () => {
  const sendTestEvent = (fetch: Parameters<typeof testClient>[0]) =>
    testClient(fetch).sandbox.webhookEndpoints.sendTestEvent(
      "we_1",
      { type: "payment.completed" },
      { maxNetworkRetries: 5 },
    );

  test("no answer: one attempt, then a ConnectionError", async () => {
    const { fetch, calls } = fakeFetch([new TypeError("reset")]);
    await expect(sendTestEvent(fetch)).rejects.toThrow(ConnectionError);
    expect(calls).toHaveLength(1);
  });

  test("an answer that says retry: one attempt, its error", async () => {
    const { fetch, calls } = fakeFetch([
      errorAnswer(500, "api_error", "event_not_renderable", {
        "webpay-should-retry": "true",
      }),
    ]);
    const error = await sendTestEvent(fetch).catch((caught: unknown) => caught);
    expect(error).toMatchObject({
      code: "event_not_renderable",
      idempotencyKey: undefined,
    });
    expect(calls).toHaveLength(1);
  });

  /** What the error offers: never the key, never a repeat. */
  const expectNoRepeatOffered = (error: unknown, key: string | undefined) => {
    expect(error).toBeInstanceOf(ConnectionError);
    const { message, idempotencyKey } = error as ConnectionError;
    expect(idempotencyKey).toBeUndefined();
    expect(message).toContain("outcome is unknown");
    expect(message).toContain("not safe");
    expect(message).not.toContain("Repeat it with");
    expect(message).not.toContain(String(key));
  };

  test.each([
    ["no answer", () => new TypeError("reset")],
    ["a success cut off", () => cutOff(200)()],
  ])(
    "%s: the error does not offer the key to repeat it",
    async (_name, step) => {
      const { fetch, calls } = fakeFetch([step]);
      const error = await sendTestEvent(fetch).catch(
        (caught: unknown) => caught,
      );
      expectNoRepeatOffered(error, calls[0]?.headers["idempotency-key"]);
    },
  );

  test("an abort: the error does not offer the key either", async () => {
    const controller = new AbortController();
    const { fetch, calls } = fakeFetch([
      () => {
        controller.abort();
        return new TypeError("aborted");
      },
    ]);
    const error = await testClient(fetch)
      .sandbox.webhookEndpoints.sendTestEvent(
        "we_1",
        { type: "payment.completed" },
        { signal: controller.signal },
      )
      .catch((caught: unknown) => caught);
    expect((error as Error).message).toContain("aborted");
    expectNoRepeatOffered(error, calls[0]?.headers["idempotency-key"]);
  });

  describe("sandbox.subscriptions.renew", () => {
    const renew = (fetch: Parameters<typeof testClient>[0]) =>
      testClient(fetch).sandbox.subscriptions.renew("sub_1", undefined, {
        maxNetworkRetries: 5,
      });

    test.each([
      ["no answer", () => new TypeError("reset")],
      ["a success cut off", () => cutOff(200)()],
    ])("%s: one call, one send, and no repeat offered", async (_name, step) => {
      const { fetch, calls } = fakeFetch([step]);
      const error = await renew(fetch).catch((caught: unknown) => caught);
      expect(calls).toHaveLength(1);
      expectNoRepeatOffered(error, calls[0]?.headers["idempotency-key"]);
    });

    test("an answer that says retry: one send, its error", async () => {
      const { fetch, calls } = fakeFetch([
        errorAnswer(503, "api_error", "api_error", {
          "webpay-should-retry": "true",
        }),
      ]);
      const error = await renew(fetch).catch((caught: unknown) => caught);
      expect(error).toMatchObject({ idempotencyKey: undefined });
      expect(calls).toHaveLength(1);
    });
  });

  describe("merchants.createOnboardingLink", () => {
    const mint = (fetch: Parameters<typeof testClient>[0]) =>
      testClient(fetch).merchants.createOnboardingLink(
        "mer_1",
        { returnUrl: "https://app.example.test/back" },
        { maxNetworkRetries: 5 },
      );

    test.each([
      ["no answer", () => new TypeError("reset")],
      ["a success cut off", () => cutOff(201)()],
    ])("%s: one send, and no repeat offered", async (_name, step) => {
      const { fetch, calls } = fakeFetch([step]);
      const error = await mint(fetch).catch((caught: unknown) => caught);
      expect(calls).toHaveLength(1);
      expectNoRepeatOffered(error, calls[0]?.headers["idempotency-key"]);
    });

    test("an answer that says retry: one send, its error", async () => {
      const { fetch, calls } = fakeFetch([
        errorAnswer(503, "api_error", "api_error", {
          "webpay-should-retry": "true",
        }),
      ]);
      const error = await mint(fetch).catch((caught: unknown) => caught);
      expect(error).toMatchObject({ idempotencyKey: undefined });
      expect(calls).toHaveLength(1);
    });
  });

  test("every other POST still offers its key", async () => {
    const { fetch, calls } = fakeFetch([new TypeError("reset")]);
    const error = (await testClient(fetch, { maxNetworkRetries: 0 })
      .payments.capture("pay_1")
      .catch((caught: unknown) => caught)) as ConnectionError;
    const key = calls[0]?.headers["idempotency-key"];
    expect(error.idempotencyKey).toBe(key);
    expect(error.message).toContain(`Repeat it with Idempotency-Key ${key}`);
  });
});

describe("a ConnectionError keeps nothing of the failure but its name and code (R-S23)", () => {
  /** A proxy's fetch that fails quoting the request it was given. */
  const leakyFetch = (_input: string, init: RequestInit) => {
    const headers = Object.fromEntries(new Headers(init.headers));
    const error = Object.assign(
      new TypeError(`proxy refused: ${JSON.stringify(headers)}`),
      {
        code: "ECONNRESET",
        request: { headers },
        cause: Object.assign(new Error(`upstream ${headers.authorization}`), {
          code: "UND_ERR_SOCKET",
        }),
      },
    );
    return Promise.reject(error);
  };

  test.each([
    [
      "a GET",
      (webpay: ReturnType<typeof testClient>) =>
        webpay.payments.retrieve("pay_1"),
    ],
    [
      "a POST",
      (webpay: ReturnType<typeof testClient>) =>
        webpay.checkout.sessions.create({
          name: "n",
          description: "d",
          currency: "ILS",
          items: [],
        }),
    ],
  ])("%s", async (_name, call) => {
    const error = (await call(
      testClient(leakyFetch, { maxNetworkRetries: 1 }),
    ).catch((caught: unknown) => caught)) as ConnectionError;
    expect(error).toBeInstanceOf(ConnectionError);
    expect(error.cause).toEqual({ name: "TypeError", code: "ECONNRESET" });
    for (const shown of [
      inspect(error, { depth: Infinity, showHidden: true }),
      inspect(error),
      JSON.stringify(error),
      String(error),
      error.stack ?? "",
    ]) {
      expect(shown).not.toContain(TEST_KEY);
      expect(shown).not.toContain("unit_test_key");
    }
  });

  test("the caller's abort reason is not kept either", async () => {
    const { fetch } = fakeFetch([json(200, PAYMENT)]);
    const reason = new Error(`aborted with ${TEST_KEY}`);
    const error = (await testClient(fetch)
      .payments.retrieve("pay_1", { signal: AbortSignal.abort(reason) })
      .catch((caught: unknown) => caught)) as ConnectionError;
    expect(error.cause).toEqual({ name: "Error" });
    expect(inspect(error, { depth: Infinity, showHidden: true })).not.toContain(
      TEST_KEY,
    );
  });
});
