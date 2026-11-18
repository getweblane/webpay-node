import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

import { WebpayError } from "../src/index.ts";
import { fakeFetch, methodOf, testClient } from "./helpers.ts";

// Answers recorded from the end-to-end stack, which holds them to the API as
// it answers, replayed through an injected fetch: the SDK returns each
// success as the API's own JSON, and turns each refusal into the error of its
// type.

interface Recorded {
  name: string;
  sdkMethod: string;
  request: { method: string; path: string };
  answer: { status: number; headers: Record<string, string>; body: unknown };
}

const recorded = JSON.parse(
  readFileSync(new URL("./fixtures/recorded.json", import.meta.url), "utf8"),
) as Recorded[];

/** Arguments for a method: its path's ids, then an empty body or query. */
function argumentsFor(exchange: Recorded): unknown[] {
  const ids = exchange.request.path
    .split("?")[0]
    ?.split("/")
    .filter((segment) => /^[a-z]+_[0-9A-Za-z]{22}$/.test(segment));
  return [...(ids ?? []), {}, { idempotencyKey: "replayed-key" }];
}

describe("recorded answers", () => {
  test("cover successes, a replay and refusals", () => {
    expect(recorded.map((exchange) => exchange.name)).toEqual(
      expect.arrayContaining([
        "checkout session created",
        "checkout session replayed",
        "payments page",
        "refund created",
        "payment missing",
        "permission denied",
      ]),
    );
  });

  test.each(recorded.map((exchange) => [exchange.name, exchange] as const))(
    "%s",
    async (_name, exchange) => {
      const { fetch, calls } = fakeFetch([
        {
          status: exchange.answer.status,
          headers: exchange.answer.headers,
          body: JSON.stringify(exchange.answer.body),
        },
      ]);
      const call = methodOf(
        testClient(fetch, { maxNetworkRetries: 0 }),
        exchange.sdkMethod,
      );
      const outcome = await Promise.resolve(
        call(...argumentsFor(exchange)),
      ).catch((caught: unknown) => caught);
      expect(calls[0]?.method).toBe(exchange.request.method);

      if (exchange.answer.status < 300) {
        expect({ ...(outcome as object) }).toEqual(exchange.answer.body);
        expect((outcome as { lastResponse: unknown }).lastResponse).toEqual({
          statusCode: exchange.answer.status,
          requestId: "req_recorded",
          apiVersion: exchange.answer.headers["webpay-version"],
          idempotentReplayed:
            exchange.answer.headers["idempotent-replayed"] === "true",
          rateLimit: undefined,
        });
        return;
      }
      const { error } = exchange.answer.body as {
        error: Record<string, unknown>;
      };
      expect(outcome).toBeInstanceOf(WebpayError);
      expect((outcome as Error).name).toBe(
        {
          invalid_request_error: "InvalidRequestError",
          authentication_error: "AuthenticationError",
          permission_error: "PermissionError",
          idempotency_error: "IdempotencyError",
        }[String(error.type)],
      );
      expect(outcome).toMatchObject({
        type: error.type,
        code: error.code,
        message: error.message,
        statusCode: exchange.answer.status,
        requestId: "req_recorded",
        docUrl: error.docUrl,
        raw: error,
      });
    },
  );
});
