import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { RequestEvent, ResponseEvent, Webpay } from "../src/index.ts";
import { ConnectionError } from "../src/index.ts";
import { PUBLIC_ID } from "../src/transport.ts";
import {
  BASE_URL,
  errorAnswer,
  fakeFetch,
  json,
  methodOf,
  operations,
  TEST_KEY,
  testClient,
} from "./helpers.ts";

// `webpay.rawRequest` (contract INTEGRATIONS S3) and the request/response
// hooks (S4). A raw call is sent as the generated method of its path would
// send it; a POST no generated method of this version deduplicates is sent
// once, whatever the retry settings say.

beforeEach(() => {
  // Full jitter at 0: no waiting between attempts.
  vi.spyOn(Math, "random").mockReturnValue(0);
});
afterEach(() => {
  vi.restoreAllMocks();
});

const PAYMENT = { id: "pay_1", object: "payment" };
const retryable = () =>
  errorAnswer(503, "api_error", "service_unavailable", {
    "webpay-should-retry": "true",
  });

/** A public id (a prefix, `_`, 22 base62 characters): what a `{param}`
 *  of a generated path matches. */
const id = (prefix: string) => `${prefix}_0Aa1Bb2Cc3Dd4Ee5Ff6Gg7`;

/** An OpenAPI path with every `{param}` filled. */
const filled = (path: string) => path.replace(/\{[^}]+\}/g, id("x"));

/** What an error says of a POST this SDK version does not know. */
const UNKNOWN_POST =
  "This SDK version does not know whether the API deduplicates this operation; pass your own idempotencyKey and read the object before repeating";

describe("rawRequest: the path (S3)", () => {
  test.each([
    ["another origin", "https://evil.example/v1/payments"],
    ["a look-alike host", "https://api.webpay.test.evil.example/v1/payments"],
    ["userinfo", "https://user@api.webpay.test/v1/payments"],
    ["another port", "https://api.webpay.test:8443/v1/payments"],
    ["another scheme", "http://api.webpay.test/v1/payments"],
    ["a protocol-relative URL", "//api.webpay.test/v1/payments"],
    ["..", "/v1/../admin"],
    ["a .. that climbs out of /v1", "/v1/payments/../../admin"],
    ["an encoded ..", "/v1/%2e%2e/admin"],
    ["a half-encoded ..", "/v1/%2E./admin"],
    [".", "/v1/./payments"],
    ["an encoded slash", "/v1/payments%2Fpay_1"],
    ["an encoded backslash", "/v1/payments%5cpay_1"],
    ["a backslash", "/v1\\payments"],
    ["a path not under /v1", "/v2/payments"],
    ["the root", "/payments"],
    ["/v1 alone", "/v1"],
    ["/v1/ alone", "/v1/"],
    ["no leading slash", "v1/payments"],
    ["an empty segment", "/v1//payments"],
    ["a trailing slash", "/v1/payments/"],
    ["a query string", "/v1/payments?limit=1"],
    ["a fragment", "/v1/payments#top"],
    ["a space", "/v1/pay ments"],
    ["a non-ASCII character", "/v1/payments/é"],
    ["a malformed escape", "/v1/payments/%zz"],
    ["an escape that is not UTF-8", "/v1/payments/%ff"],
    ["an absolute URL off /v1", `${BASE_URL}/admin`],
    ["an absolute URL with a ..", `${BASE_URL}/v1/../admin`],
  ])("refused, nothing sent: %s", async (_name, path) => {
    const { fetch, calls } = fakeFetch([json(200, PAYMENT)]);
    for (const method of ["GET", "POST"] as const) {
      await expect(
        testClient(fetch).rawRequest(method, path),
      ).rejects.toBeInstanceOf(TypeError);
    }
    expect(calls).toHaveLength(0);
  });

  test("a path that is not a string, and a method other than GET or POST, are refused", async () => {
    const { fetch, calls } = fakeFetch([json(200, PAYMENT)]);
    const webpay = testClient(fetch);
    await expect(
      webpay.rawRequest("GET", 7 as unknown as string),
    ).rejects.toBeInstanceOf(TypeError);
    for (const method of ["DELETE", "PUT", "get", "post"]) {
      await expect(
        webpay.rawRequest(method as "GET", "/v1/payments"),
      ).rejects.toBeInstanceOf(TypeError);
    }
    expect(calls).toHaveLength(0);
  });

  test("a path from /v1 is sent exactly, on the client's base URL", async () => {
    const { fetch, calls } = fakeFetch([json(200, PAYMENT)]);
    await testClient(fetch).rawRequest("GET", "/v1/payments/pay_1%3Ax");
    expect(calls[0]?.url).toBe(`${BASE_URL}/v1/payments/pay_1%3Ax`);
  });

  test("an absolute URL on the client's own API is cut down to its path", async () => {
    const { fetch, calls } = fakeFetch([json(200, PAYMENT)]);
    await testClient(fetch).rawRequest("GET", `${BASE_URL}/v1/payments/pay_1`);
    expect(calls[0]?.url).toBe(`${BASE_URL}/v1/payments/pay_1`);
  });

  test("a base URL with a path: an absolute URL must start with all of it", async () => {
    const { fetch, calls } = fakeFetch([json(200, PAYMENT)]);
    const webpay = testClient(fetch, { baseUrl: `${BASE_URL}/base/` });
    await webpay.rawRequest("GET", `${BASE_URL}/base/v1/payments`);
    expect(calls[0]?.url).toBe(`${BASE_URL}/base/v1/payments`);
    await expect(
      webpay.rawRequest("GET", `${BASE_URL}/v1/payments`),
    ).rejects.toBeInstanceOf(TypeError);
    expect(calls).toHaveLength(1);
  });
});

describe("rawRequest: what is sent", () => {
  test("a GET: params are the query; no key; lastResponse", async () => {
    const { fetch, calls } = fakeFetch([json(200, PAYMENT)]);
    const answer = await testClient(fetch).rawRequest("GET", "/v1/payments", {
      limit: 2,
      customerId: "cus_1",
    });
    expect(calls[0]?.url).toBe(
      `${BASE_URL}/v1/payments?limit=2&customerId=cus_1`,
    );
    expect(calls[0]?.method).toBe("GET");
    expect(calls[0]?.body).toBeUndefined();
    expect(calls[0]?.headers["idempotency-key"]).toBeUndefined();
    expect(calls[0]?.headers.authorization).toBe(`Bearer ${TEST_KEY}`);
    expect(answer).toEqual(PAYMENT);
    expect(answer.lastResponse.requestId).toBe("req_test");
  });

  test("a POST: params are the JSON body, with a key made for the call", async () => {
    const { fetch, calls } = fakeFetch([json(200, PAYMENT)]);
    await testClient(fetch).rawRequest("POST", `/v1/payments/${id("pay")}`, {
      metadata: { order: "1001" },
    });
    expect(calls[0]?.method).toBe("POST");
    expect(calls[0]?.body).toBe('{"metadata":{"order":"1001"}}');
    expect(calls[0]?.headers["content-type"]).toBe("application/json");
    expect(calls[0]?.headers["idempotency-key"]).toMatch(/^[0-9a-f-]{36}$/);
  });

  test("a GET is retried as every read is", async () => {
    const { fetch, calls } = fakeFetch([retryable()]);
    await expect(
      testClient(fetch).rawRequest("GET", "/v1/anything-new"),
    ).rejects.toMatchObject({ code: "service_unavailable" });
    expect(calls).toHaveLength(3);
  });
});

describe("rawRequest: which POST may be repeated (S3)", () => {
  const posts = operations.filter((operation) => operation.method === "POST");

  test("the document has POSTs of both kinds", () => {
    expect(posts.length).toBeGreaterThan(30);
  });

  // The generated method is the reference: a raw POST to its path is sent
  // as many times as the method sends it, on an answer that says retry.
  test.each(posts)(
    "$sdkMethod: as many attempts as its generated method",
    async ({ path, sdkMethod, pathParams, hasBody }) => {
      const options = { idempotencyKey: "intent-1", maxNetworkRetries: 2 };
      const args: unknown[] = Array.from({ length: pathParams }, () => id("x"));
      if (hasBody) args.push({});
      args.push(options);
      const generated = fakeFetch([retryable()]);
      await Promise.resolve(
        methodOf(testClient(generated.fetch), sdkMethod)(...args),
      ).catch(() => undefined);
      const raw = fakeFetch([retryable()]);
      await testClient(raw.fetch)
        .rawRequest("POST", filled(path), {}, options)
        .catch(() => undefined);

      expect(raw.calls.map((call) => call.url)).toEqual(
        generated.calls.map((call) => call.url),
      );
      expect(raw.calls.length).toBeGreaterThan(0);
    },
  );

  test.each([
    [
      "sandbox.subscriptions.renew",
      `/v1/sandbox/subscriptions/${id("sub")}/renew`,
    ],
    [
      "sandbox.webhookEndpoints.sendTestEvent",
      `/v1/sandbox/webhook-endpoints/${id("we")}/test-event`,
    ],
    ["invoices.send", `/v1/invoices/${id("inv")}/send`],
    [
      "merchants.createOnboardingLink",
      `/v1/merchants/${id("mer")}/onboarding-links`,
    ],
    [
      "the same, its last letter percent-encoded",
      `/v1/invoices/${id("inv")}/sen%64`,
    ],
  ])(
    "%s, not deduplicated by its key: sent once, the key not offered",
    async (_name, path) => {
      for (const step of [retryable(), new TypeError("reset")]) {
        const { fetch, calls } = fakeFetch([step]);
        const error = await testClient(fetch)
          .rawRequest("POST", path, {}, { maxNetworkRetries: 5 })
          .catch((caught: unknown) => caught);
        expect(calls).toHaveLength(1);
        expect(error).toMatchObject({ idempotencyKey: undefined });
        // A generated operation: what is known of it is said, not the
        // unknown-POST text.
        expect((error as Error).message).not.toContain(UNKNOWN_POST);
      }
    },
  );

  test.each([
    [
      "an operation added after this version",
      `/v1/payments/${id("pay")}/dispute`,
    ],
    ["a path no POST of the API has", `/v1/checkout/sessions/${id("cs")}`],
    ["a list path", "/v1/events"],
  ])(
    "%s: an unknown mutation, sent once whatever the retry settings",
    async (_name, path) => {
      const answered = fakeFetch([retryable()]);
      await testClient(answered.fetch, { maxNetworkRetries: 5 })
        .rawRequest("POST", path, {}, { maxNetworkRetries: 5 })
        .catch(() => undefined);
      expect(answered.calls).toHaveLength(1);

      const unanswered = fakeFetch([new TypeError("reset")]);
      const error = await testClient(unanswered.fetch)
        .rawRequest("POST", path, {}, { idempotencyKey: "intent-2" })
        .catch((caught: unknown) => caught);
      expect(unanswered.calls).toHaveLength(1);
      expect(error).toBeInstanceOf(ConnectionError);
      expect((error as ConnectionError).message).toContain(UNKNOWN_POST);
      expect((error as ConnectionError).message).not.toMatch(/Repeat it with/);
      // The caller's own key is still the one sent.
      expect(unanswered.calls[0]?.headers["idempotency-key"]).toBe("intent-2");
    },
  );

  test("a POST deduplicated by its key is repeated with the same key and bytes", async () => {
    const { fetch, calls } = fakeFetch([retryable()]);
    await testClient(fetch)
      .rawRequest("POST", `/v1/payments/${id("pay")}/capture`, {
        amount: 1000,
      })
      .catch(() => undefined);
    expect(calls).toHaveLength(3);
    expect(
      new Set(calls.map((call) => call.headers["idempotency-key"])).size,
    ).toBe(1);
    expect(new Set(calls.map((call) => call.body)).size).toBe(1);
  });

  test.each([
    ["refunds.create", "/v1/refunds"],
    ["payments.create", "/v1/payments"],
    ["invoices.pay", `/v1/invoices/${id("inv")}/pay`],
    ["refunds.create, percent-encoded", "/v1/refund%73"],
  ])(
    "%s needs the caller's key, as its method does: nothing sent without one",
    async (_name, path) => {
      const { fetch, calls } = fakeFetch([json(200, PAYMENT)]);
      const webpay = testClient(fetch);
      await expect(
        webpay.rawRequest("POST", path, { paymentId: "pay_1" }),
      ).rejects.toThrow(/needs your own idempotencyKey/);
      expect(calls).toHaveLength(0);

      await webpay.rawRequest(
        "POST",
        path,
        { paymentId: "pay_1" },
        { idempotencyKey: "order-1001-refund" },
      );
      expect(calls[0]?.headers["idempotency-key"]).toBe("order-1001-refund");
    },
  );
});

describe("rawRequest: a {param} matches only a public id (S3)", () => {
  test.each([
    // Each would match a generated, repeated POST if a {param} matched any
    // segment: /v1/invoices/{id}, /v1/customers/{id},
    // /v1/payments/{id}/capture.
    ["/v1/invoices/send-reminders"],
    ["/v1/customers/import"],
    ["/v1/payments/bulk/capture"],
  ])("%s is not a generated operation: sent once on a reset", async (path) => {
    const { fetch, calls } = fakeFetch([new TypeError("reset")]);
    const error = await testClient(fetch)
      .rawRequest("POST", path, {}, { maxNetworkRetries: 2 })
      .catch((caught: unknown) => caught);
    expect(calls).toHaveLength(1);
    expect(error).toBeInstanceOf(ConnectionError);
    expect(error).toMatchObject({ idempotencyKey: undefined });
    const { message } = error as ConnectionError;
    expect(message).toContain(UNKNOWN_POST);
    expect(message).not.toMatch(/Repeat it with/);
  });

  test.each([
    ["a public id", id("inv"), true],
    ["another prefix", id("doc"), true],
    ["a short body", "inv_0Aa1Bb2Cc3Dd4Ee5Ff6Gg", false],
    ["a long body", `${id("inv")}8`, false],
    ["an uppercase prefix", "INV_0Aa1Bb2Cc3Dd4Ee5Ff6Gg7", false],
    ["no prefix", "0Aa1Bb2Cc3Dd4Ee5Ff6Gg7", false],
    ["a character outside base62", "inv_0Aa1Bb2Cc3Dd4Ee5Ff6G-7", false],
    ["a word", "send-reminders", false],
  ])("%s: %s", (_name, value, matches) => {
    expect(PUBLIC_ID.test(value)).toBe(matches);
  });
});

describe("hooks (S4)", () => {
  const record = (webpay: Webpay) => {
    const events: { name: string; event: RequestEvent | ResponseEvent }[] = [];
    webpay.on("request", (event) => events.push({ name: "request", event }));
    webpay.on("response", (event) => events.push({ name: "response", event }));
    return events;
  };

  test("each attempt: request, then response, with its number", async () => {
    const { fetch } = fakeFetch([retryable(), json(200, PAYMENT)]);
    const webpay = testClient(fetch);
    const events = record(webpay);
    await webpay.payments.capture("pay_1", {});

    expect(events.map(({ name, event }) => [name, event.attempt])).toEqual([
      ["request", 1],
      ["response", 1],
      ["request", 2],
      ["response", 2],
    ]);
    expect(events[0]?.event).toEqual({
      method: "POST",
      path: "/v1/payments/pay_1/capture",
      attempt: 1,
    });
    const response = events[3]?.event as ResponseEvent;
    expect(Object.keys(response).sort()).toEqual([
      "attempt",
      "elapsedMs",
      "method",
      "path",
      "requestId",
      "statusCode",
    ]);
    expect(response).toMatchObject({ statusCode: 200, requestId: "req_test" });
    expect(response.elapsedMs).toBeGreaterThanOrEqual(0);
    expect((events[1]?.event as ResponseEvent).statusCode).toBe(503);
  });

  test("the path has no query string", async () => {
    const { fetch } = fakeFetch([json(200, { object: "list", data: [] })]);
    const webpay = testClient(fetch);
    const events = record(webpay);
    await webpay.rawRequest("GET", "/v1/payments", {
      customerId: "cus_secretive",
    });
    expect(events.map(({ event }) => event.path)).toEqual([
      "/v1/payments",
      "/v1/payments",
    ]);
  });

  test("never a body, a header, the key or an idempotency key", async () => {
    const { fetch } = fakeFetch([
      retryable(),
      json(200, { ...PAYMENT, note: "answer-body-marker" }),
    ]);
    const webpay = testClient(fetch);
    const events = record(webpay);
    await webpay.rawRequest(
      "POST",
      `/v1/payments/${id("pay")}`,
      { metadata: { note: "request-body-marker" } },
      { idempotencyKey: "intent-key-marker" },
    );

    const told = JSON.stringify(events);
    for (const secret of [
      TEST_KEY,
      "Bearer",
      "intent-key-marker",
      "request-body-marker",
      "answer-body-marker",
      "authorization",
      "idempotency",
      "webpay-version",
      "content-type",
    ]) {
      expect(told.toLowerCase()).not.toContain(secret.toLowerCase());
    }
  });

  test("no answer: the response has no status", async () => {
    const { fetch } = fakeFetch([new TypeError("reset")]);
    const webpay = testClient(fetch, { maxNetworkRetries: 0 });
    const events = record(webpay);
    await expect(webpay.payments.retrieve("pay_1")).rejects.toThrow(
      ConnectionError,
    );
    expect(events[1]?.event).toMatchObject({
      statusCode: undefined,
      requestId: undefined,
    });
  });

  test("a hook that throws or rejects never changes the call", async () => {
    const { fetch, calls } = fakeFetch([json(200, PAYMENT)]);
    const webpay = testClient(fetch);
    webpay.on("request", () => {
      throw new Error("hook broke");
    });
    webpay.on("response", () => {
      throw new Error("hook broke");
    });
    // eslint-disable-next-line @typescript-eslint/no-misused-promises -- a hook that rejects is what this tests
    webpay.on("response", () => Promise.reject(new Error("hook broke")));
    await expect(webpay.payments.capture("pay_1", {})).resolves.toEqual(
      PAYMENT,
    );
    expect(calls).toHaveLength(1);
  });

  test("what a hook is told cannot be changed for the next one", async () => {
    const { fetch } = fakeFetch([json(200, PAYMENT)]);
    const webpay = testClient(fetch);
    const paths: string[] = [];
    webpay.on("request", (event) => {
      try {
        (event as { path: string }).path = "/v1/changed";
      } catch {
        // Frozen.
      }
    });
    webpay.on("request", (event) => paths.push(event.path));
    await webpay.payments.retrieve("pay_1");
    expect(paths).toEqual(["/v1/payments/pay_1"]);
  });

  test("a request hook that aborts the call: nothing is sent", async () => {
    const { fetch, calls } = fakeFetch([json(200, PAYMENT)]);
    const webpay = testClient(fetch);
    const controller = new AbortController();
    webpay.on("request", () => controller.abort(new Error("cancelled")));
    const error = await webpay.payments
      .capture(id("pay"), {}, { signal: controller.signal })
      .catch((caught: unknown) => caught);
    expect(calls).toHaveLength(0);
    expect(error).toBeInstanceOf(ConnectionError);
    expect((error as ConnectionError).message).toMatch(
      /^The request was aborted/,
    );
  });

  test("off removes a hook; an unknown event is refused", async () => {
    const { fetch } = fakeFetch([json(200, PAYMENT)]);
    const webpay = testClient(fetch);
    const told: RequestEvent[] = [];
    const hook = (event: RequestEvent) => told.push(event);
    webpay.on("request", hook).off("request", hook);
    await webpay.payments.retrieve("pay_1");
    expect(told).toEqual([]);
    expect(() => webpay.on("toString" as "request", () => undefined)).toThrow(
      TypeError,
    );
  });
});
