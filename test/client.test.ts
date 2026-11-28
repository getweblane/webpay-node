import { readFileSync } from "node:fs";
import { inspect } from "node:util";
import { afterEach, describe, expect, test, vi } from "vitest";

import Webpay, {
  API_VERSION,
  ConnectionError,
  isWebpayError,
  VERSION,
} from "../src/index.ts";
import {
  BASE_URL,
  errorAnswer,
  fakeFetch,
  json,
  methodOf,
  operations,
  spec,
  TEST_KEY,
  testClient,
} from "./helpers.ts";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("keys and environment (R-S12)", () => {
  test.each([
    ["wlp_test_abc", "sandbox"],
    ["wlr_test_abc", "sandbox"],
    ["wlp_live_abc", "live"],
    ["wlr_live_abc", "live"],
  ])("%s is %s", (key, environment) => {
    expect(new Webpay(key).environment).toBe(environment);
  });

  test.each([[""], ["wlp_test_"], ["sk_test_abc"], ["wlp_abc"], [undefined]])(
    "%j is refused",
    (key) => {
      expect(() => new Webpay(key as unknown as string)).toThrow(
        /starts with wlp_test_, wlp_live_, wlr_test_ or wlr_live_/,
      );
    },
  );

  test.each([["wlp_test_abc\n"], ["wlp_test_a b"], [" wlp_test_abc"]])(
    "%j is refused, and not quoted",
    (key) => {
      const error = (() => {
        try {
          return new Webpay(key);
        } catch (caught) {
          return caught as Error;
        }
      })();
      expect(error).toBeInstanceOf(TypeError);
      expect((error as Error).message).not.toContain("abc");
    },
  );

  test("a webhook secret is named as the mistake it is", () => {
    expect(() => new Webpay("whsec_abc")).toThrow(/webhook signing secret/);
  });

  test("the key is sent as a Bearer token, and appears nowhere else (M11)", async () => {
    const { fetch, calls } = fakeFetch([
      errorAnswer(401, "authentication_error", "api_key_invalid"),
    ]);
    const webpay = testClient(fetch);
    const refused = await webpay.payments
      .retrieve("pay_1")
      .catch((caught: unknown) => caught);
    expect(calls[0]?.headers.authorization).toBe(`Bearer ${TEST_KEY}`);

    const unreachable = fakeFetch([new TypeError("fetch failed")]);
    const noAnswer = await testClient(unreachable.fetch, {
      maxNetworkRetries: 0,
    })
      .checkout.sessions.create({
        name: "n",
        description: "d",
        currency: "ILS",
        items: [],
      })
      .catch((caught: unknown) => caught);
    expect(noAnswer).toBeInstanceOf(ConnectionError);

    for (const shown of [
      inspect(webpay),
      inspect(webpay, {
        depth: Infinity,
        showHidden: true,
        customInspect: false,
      }),
      inspect(webpay.payments, { depth: Infinity, showHidden: true }),
      JSON.stringify(webpay),
      inspect(refused, { depth: Infinity, showHidden: true }),
      JSON.stringify(refused),
      inspect(noAnswer, { depth: Infinity, showHidden: true }),
      JSON.stringify(noAnswer),
    ]) {
      expect(shown).not.toContain(TEST_KEY);
      expect(shown).not.toContain("unit_test_key");
    }
    expect(inspect(webpay)).toBe("Webpay { environment: 'sandbox' }");
    expect(JSON.stringify(webpay)).toBe('{"environment":"sandbox"}');
  });

  test("in a browser the constructor throws, unless dangerouslyAllowBrowser", () => {
    vi.stubGlobal("window", {});
    vi.stubGlobal("document", {});
    expect(() => new Webpay(TEST_KEY)).toThrow(/in a browser/);
    expect(
      new Webpay(TEST_KEY, { dangerouslyAllowBrowser: true }).environment,
    ).toBe("sandbox");
  });

  test("baseUrl: one trailing slash or none", async () => {
    const { fetch, calls } = fakeFetch([json(200, { id: "pay_1" })]);
    await testClient(fetch, { baseUrl: `${BASE_URL}/` }).payments.retrieve(
      "pay_1",
    );
    expect(calls[0]?.url).toBe(`${BASE_URL}/v1/payments/pay_1`);
  });

  test("without baseUrl: the production API host (an injected fetch answers)", async () => {
    const { fetch, calls } = fakeFetch([json(200, { id: "pay_1" })]);
    await new Webpay(TEST_KEY, { fetch }).payments.retrieve("pay_1");
    expect(calls[0]?.url).toBe(
      "https://payments-api.weblane.co.il/v1/payments/pay_1",
    );
  });
});

describe("the version pin (R-S13)", () => {
  test("API_VERSION is the document's version", () => {
    expect(API_VERSION).toBe(spec.info.version);
    expect(Webpay.API_VERSION).toBe(API_VERSION);
  });

  test("every request sends webpay-version (M12)", async () => {
    const { fetch, calls } = fakeFetch([json(200, { id: "pay_1" })]);
    const webpay = testClient(fetch);
    await webpay.payments.retrieve("pay_1");
    await webpay.checkout.sessions.create({
      name: "n",
      description: "d",
      currency: "ILS",
      items: [],
    });
    await webpay.payments.list();
    expect(calls.map((call) => call.headers["webpay-version"])).toEqual([
      API_VERSION,
      API_VERSION,
      API_VERSION,
    ]);
  });

  test("the client's and the call's apiVersion override it", async () => {
    const { fetch, calls } = fakeFetch([json(200, { id: "pay_1" })]);
    const webpay = testClient(fetch, { apiVersion: "2027-01-01" });
    await webpay.payments.retrieve("pay_1");
    await webpay.payments.retrieve("pay_1", { apiVersion: "2028-01-01" });
    expect(calls.map((call) => call.headers["webpay-version"])).toEqual([
      "2027-01-01",
      "2028-01-01",
    ]);
  });

  test("lastResponse: the answer's headers, not enumerable", async () => {
    const { fetch } = fakeFetch([
      json(
        200,
        { id: "pay_1" },
        {
          "request-id": "req_abc",
          "webpay-version": "2026-10-15",
          "x-ratelimit-limit": "300",
          "x-ratelimit-remaining": "299",
          "x-ratelimit-reset": "42",
        },
      ),
    ]);
    const payment = await testClient(fetch).payments.retrieve("pay_1");
    expect(payment.lastResponse).toEqual({
      statusCode: 200,
      requestId: "req_abc",
      apiVersion: "2026-10-15",
      idempotentReplayed: false,
      rateLimit: { limit: 300, remaining: 299, reset: 42 },
    });
    expect(Object.keys(payment)).toEqual(["id"]);
    expect(JSON.stringify(payment)).toBe('{"id":"pay_1"}');
  });
});

describe("requests", () => {
  test("User-Agent: webpay-node/<version> <runtime>/<version>, plus appInfo", async () => {
    const { fetch, calls } = fakeFetch([json(200, { id: "pay_1" })]);
    await testClient(fetch).payments.retrieve("pay_1");
    await testClient(fetch, {
      appInfo: {
        name: "CoursesPlatform",
        version: "4.2.0",
        url: "https://courses.example",
      },
    }).payments.retrieve("pay_1");
    expect(calls[0]?.headers["user-agent"]).toBe(
      `webpay-node/${VERSION} node/${process.versions.node}`,
    );
    expect(calls[1]?.headers["user-agent"]).toBe(
      `webpay-node/${VERSION} node/${process.versions.node} CoursesPlatform/4.2.0 (https://courses.example)`,
    );
  });

  test("VERSION is the package's version", () => {
    const manifest = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf8"),
    ) as { version: string };
    expect(VERSION).toBe(manifest.version);
    expect(Webpay.VERSION).toBe(VERSION);
  });

  test("every operation of the document is a method, on its path and method", async () => {
    expect(operations.length).toBeGreaterThan(30);
    for (const operation of operations) {
      const { fetch, calls } = fakeFetch([
        json(200, {
          object: "list",
          data: [],
          hasMore: false,
          url: "/v1/x",
        }),
      ]);
      const method = methodOf(testClient(fetch), operation.sdkMethod);
      const args: unknown[] = Array.from(
        { length: operation.pathParams },
        () => "x_1",
      );
      if (operation.hasBody || operation.hasQuery) args.push({});
      args.push({ idempotencyKey: "k-1" });
      await method(...args);
      const expected = `${BASE_URL}${operation.path.replace(/\{[^}]+\}/g, "x_1")}`;
      expect(calls[0]?.url.split("?")[0], operation.sdkMethod).toBe(expected);
      expect(calls[0]?.method, operation.sdkMethod).toBe(operation.method);
      // Every POST carries a key (M3); a GET none.
      expect(calls[0]?.headers["idempotency-key"], operation.sdkMethod).toBe(
        operation.method === "POST" ? "k-1" : undefined,
      );
    }
  });

  test("every POST gets a key when the caller gives none (M3)", async () => {
    const posts = operations.filter(
      (operation) =>
        operation.method === "POST" &&
        // The caller's key only: money goes out, a receipt is issued, or a
        // saved card is charged.
        operation.sdkMethod !== "payments.create" &&
        operation.sdkMethod !== "refunds.create" &&
        operation.sdkMethod !== "invoices.pay",
    );
    expect(posts.length).toBeGreaterThan(15);
    for (const operation of posts) {
      const { fetch, calls } = fakeFetch([json(200, { id: "x_1" })]);
      const args: unknown[] = Array.from(
        { length: operation.pathParams },
        () => "x_1",
      );
      if (operation.hasBody) args.push({});
      await methodOf(testClient(fetch), operation.sdkMethod)(...args);
      expect(calls[0]?.headers["idempotency-key"], operation.sdkMethod).toMatch(
        /^[0-9a-f-]{36}$/,
      );
    }
  });

  test("an id is a path segment, percent-encoded", async () => {
    const { fetch, calls } = fakeFetch([json(200, { id: "x" })]);
    await testClient(fetch).payments.retrieve("../refunds?x=1");
    expect(calls[0]?.url).toBe(`${BASE_URL}/v1/payments/..%2Frefunds%3Fx%3D1`);
  });

  test("a list's `idempotencyKey` filter is a query parameter, encoded; a GET sends no Idempotency-Key header", async () => {
    const key = "order-1001+session 1&x=y";
    for (const list of ["payments", "checkout.sessions", "refunds"] as const) {
      const { fetch, calls } = fakeFetch([
        json(200, { object: "list", data: [], hasMore: false }),
      ]);
      const client = testClient(fetch);
      const resource =
        list === "checkout.sessions" ? client.checkout.sessions : client[list];
      await resource.list({ idempotencyKey: key });
      const url = new URL(calls[0]?.url ?? "");
      expect(url.searchParams.get("idempotencyKey"), list).toBe(key);
      expect(calls[0]?.headers["idempotency-key"], list).toBeUndefined();
    }
  });

  test("a PDF answers a Blob", async () => {
    const { fetch, calls } = fakeFetch([
      {
        status: 200,
        body: "%PDF-1.7 test",
        headers: { "content-type": "application/pdf", "request-id": "req_pdf" },
      },
    ]);
    const pdf = await testClient(fetch).taxDocuments.retrievePdf("doc_1");
    expect(pdf).toBeInstanceOf(Blob);
    expect(await pdf.text()).toBe("%PDF-1.7 test");
    expect(pdf.lastResponse.requestId).toBe("req_pdf");
    expect(calls[0]?.url).toBe(`${BASE_URL}/v1/tax-documents/doc_1/pdf`);
  });
});

describe("errors (R-S18)", () => {
  test("isWebpayError reads the brand, not the class", () => {
    const foreign = new Error("from another copy");
    Object.defineProperty(foreign, Symbol.for("webpay.error"), {
      value: true,
    });
    expect(isWebpayError(foreign)).toBe(true);
    expect(Webpay.isWebpayError(new Error("plain"))).toBe(false);
    expect(Webpay.isWebpayError("text")).toBe(false);
  });

  test("an error carries the fields of the error object", async () => {
    const { fetch } = fakeFetch([
      json(
        412,
        {
          error: {
            type: "invalid_request_error",
            code: "merchant_not_ready",
            message: "Not ready.",
            param: "merchantId",
            requirements: ["tax_profile"],
            requestId: "req_body",
            docUrl: "https://docs.example.com/docs/errors#merchant_not_ready",
          },
        },
        { "request-id": "req_header" },
      ),
    ]);
    const error = await testClient(fetch)
      .checkout.sessions.create({
        name: "n",
        description: "d",
        currency: "ILS",
        items: [],
      })
      .catch((caught: unknown) => caught);
    expect(error).toMatchObject({
      name: "InvalidRequestError",
      message: "Not ready.",
      param: "merchantId",
      requirements: ["tax_profile"],
      requestId: "req_body",
      statusCode: 412,
      raw: { code: "merchant_not_ready" },
    });
  });

  test("idempotency_key_reused's differences (IDEM-DIFF): its entries as sent, null kept as null, none when the answer has none", async () => {
    const reused = (differences: unknown) =>
      json(409, {
        error: {
          type: "idempotency_error",
          code: "idempotency_key_reused",
          message: "Reused.",
          ...(differences === undefined ? {} : { differences }),
          requestId: "req_1",
        },
      });
    const { fetch } = fakeFetch([
      reused([
        { path: "items[0].quantity", change: "changed" },
        { path: "metadata", change: "a_new_kind" },
        { path: 7, change: "added" },
        { change: "removed" },
        "metadata",
      ]),
      reused(null),
      reused(undefined),
    ]);
    const client = testClient(fetch);
    const create = () =>
      client.customers
        .create(
          { name: "Dana", email: "a@example.com" },
          { idempotencyKey: "k-1" },
        )
        .catch((caught: unknown) => caught);
    expect(await create()).toMatchObject({
      name: "IdempotencyError",
      code: "idempotency_key_reused",
      differences: [
        { path: "items[0].quantity", change: "changed" },
        { path: "metadata", change: "a_new_kind" },
      ],
    });
    expect(await create()).toMatchObject({ differences: null });
    expect((await create()) as { differences?: unknown }).toHaveProperty(
      "differences",
      undefined,
    );
  });
});
