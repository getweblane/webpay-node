import { readFileSync } from "node:fs";

import type { Fetch, WebpayOptions } from "../src/index.ts";
import { Webpay } from "../src/index.ts";

/** A sandbox secret key of the right form: never a real one. */
export const TEST_KEY = "wlp_test_unit_test_key";
export const BASE_URL = "https://api.webpay.test";

/** One request the fake fetch received. */
export interface Call {
  url: string;
  method: string;
  /** Lower-case names. */
  headers: Record<string, string>;
  body: string | undefined;
  signal: AbortSignal | undefined;
}

export interface Answer {
  status: number;
  body?: string;
  headers?: Record<string, string>;
}

type Step =
  | Answer
  | Error
  | Response
  | ((call: Call) => Answer | Error | Response | Promise<Answer | Response>);

/**
 * A `fetch` that answers from `steps`, in order (the last one repeats), and
 * records every request. An `Error` step is a request that got no answer.
 */
export function fakeFetch(steps: Step[]) {
  const calls: Call[] = [];
  const fetch: Fetch = async (input, init) => {
    const headers: Record<string, string> = {};
    new Headers(init.headers).forEach((value, name) => {
      headers[name] = value;
    });
    const call: Call = {
      url: input,
      method: init.method ?? "GET",
      headers,
      body: typeof init.body === "string" ? init.body : undefined,
      signal: init.signal ?? undefined,
    };
    calls.push(call);
    const step = steps[Math.min(calls.length - 1, steps.length - 1)];
    if (step === undefined) throw new Error("no step");
    const answer = typeof step === "function" ? await step(call) : step;
    if (answer instanceof Error) throw answer;
    if (answer instanceof Response) return answer;
    return new Response(answer.body ?? null, {
      status: answer.status,
      headers: answer.headers,
    });
  };
  return { fetch, calls };
}

/** An answer whose status and headers arrive, and whose body breaks off
 *  (a reset mid-body): a new one per request. */
export const cutOff =
  (status: number, headers: Record<string, string> = {}) =>
  () =>
    new Response(
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('{"error":{"ty'));
          controller.error(new TypeError("terminated"));
        },
      }),
      {
        status,
        headers: { "content-type": "application/json", ...headers },
      },
    );

export const json = (
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
): Answer => ({
  status,
  body: JSON.stringify(body),
  headers: {
    "content-type": "application/json",
    "request-id": "req_test",
    "webpay-version": "2026-10-15",
    ...headers,
  },
});

/** An answer in the API's error shape. */
export const errorAnswer = (
  status: number,
  type: string,
  code: string,
  headers: Record<string, string> = {},
): Answer =>
  json(
    status,
    {
      error: {
        type,
        code,
        message: `Refused: ${code}.`,
        requestId: "req_test",
        docUrl: `https://docs.example.com/docs/errors#${code}`,
      },
    },
    headers,
  );

export const testClient = (fetch: Fetch, options: WebpayOptions = {}) =>
  new Webpay(TEST_KEY, { fetch, baseUrl: BASE_URL, ...options });

/** The committed OpenAPI document the SDK is generated from. */
export const spec = JSON.parse(
  readFileSync(new URL("../spec/openapi.json", import.meta.url), "utf8"),
) as {
  info: { version: string };
  paths: Record<
    string,
    Record<
      string,
      {
        "x-webpay-sdk-method"?: string;
        parameters?: { name: string; in: string }[];
        requestBody?: { required?: boolean };
      }
    >
  >;
  components: {
    "x-webpay-error-codes": Record<
      string,
      { type: string; statuses: number[]; shouldRetry: boolean }
    >;
  };
};

/** Every operation of the document with an SDK method. */
export const operations = Object.entries(spec.paths).flatMap(
  ([path, methods]) =>
    Object.entries(methods).flatMap(([method, operation]) => {
      const sdkMethod = operation["x-webpay-sdk-method"];
      return sdkMethod === undefined
        ? []
        : [
            {
              path,
              method: method.toUpperCase(),
              sdkMethod,
              pathParams: (operation.parameters ?? []).filter(
                (parameter) => parameter.in === "path",
              ).length,
              hasBody: operation.requestBody !== undefined,
              hasQuery: (operation.parameters ?? []).some(
                (parameter) => parameter.in === "query",
              ),
            },
          ];
    }),
);

/** The client's function for `sdkMethod` (`sandbox.checkoutSessions.simulate`),
 *  bound to its namespace. */
export function methodOf(
  client: Webpay,
  sdkMethod: string,
): (...args: unknown[]) => unknown {
  const segments = sdkMethod.split(".");
  const verb = segments.pop() ?? "";
  let target: unknown = client;
  for (const segment of segments) {
    target = (target as Record<string, unknown>)[segment];
  }
  const method = (target as Record<string, unknown>)[verb];
  if (typeof method !== "function") {
    throw new Error(`the client has no ${sdkMethod}`);
  }
  return (method as (...args: unknown[]) => unknown).bind(target);
}

/** Whether an answer with this status carries `webpay-should-retry`. */
export const carriesShouldRetry = (status: number) =>
  status === 409 || status === 429 || status >= 500;

export const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
