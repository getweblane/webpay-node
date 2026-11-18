// A smoke run of the BUILT SDK (dist/esm) on any runtime: Node, Bun, Deno.
// `node test/smoke/smoke.mjs`, `bun test/smoke/smoke.mjs`, `deno run
// test/smoke/smoke.mjs`. Talks to no server: an injected fetch answers.
import Webpay, {
  InvalidRequestError,
  isWebpayError,
} from "../../dist/esm/index.js";

const check = (condition, what) => {
  if (!condition) throw new Error(`smoke: ${what}`);
};

const calls = [];
const fetch = (url, init) => {
  calls.push({ url, init });
  if (url.endsWith("/v1/payments/pay_missing")) {
    return Promise.resolve(
      new Response(
        JSON.stringify({
          error: {
            type: "invalid_request_error",
            code: "resource_missing",
            message: "No such payment.",
            requestId: "req_smoke",
            docUrl: "https://docs.example.com/docs/errors#resource_missing",
          },
        }),
        { status: 404, headers: { "content-type": "application/json" } },
      ),
    );
  }
  return Promise.resolve(
    new Response(JSON.stringify({ id: "pay_smoke", object: "payment" }), {
      status: 200,
      headers: { "content-type": "application/json", "request-id": "req_ok" },
    }),
  );
};

const webpay = new Webpay("wlp_test_smoke", {
  baseUrl: "https://api.webpay.test",
  fetch,
});
check(webpay.environment === "sandbox", "environment");

const payment = await webpay.payments.retrieve("pay_smoke");
check(payment.id === "pay_smoke", "retrieve");
check(payment.lastResponse.requestId === "req_ok", "lastResponse");

await webpay.checkout.sessions.create({
  name: "Smoke",
  description: "Smoke",
  currency: "ILS",
  items: [{ name: "Seat", unitPrice: 100 }],
});
const key = new Headers(calls.at(-1).init.headers).get("idempotency-key");
check(/^[0-9a-f-]{36}$/.test(key ?? ""), "an idempotency key (randomUUID)");

const error = await webpay.payments.retrieve("pay_missing").catch((e) => e);
check(error instanceof InvalidRequestError, "error class");
check(isWebpayError(error) && error.code === "resource_missing", "error code");

const payload = JSON.stringify({ id: "evt_smoke", type: "payment.completed" });
const header = await Webpay.webhooks.generateTestHeader({
  payload,
  secret: "whsec_smoke",
});
const event = await Webpay.webhooks.constructEvent(
  new TextEncoder().encode(payload),
  header,
  "whsec_smoke",
);
check(event.id === "evt_smoke", "webhook signature (Web Crypto)");

const runtime =
  globalThis.Bun !== undefined
    ? "bun"
    : globalThis.Deno !== undefined
      ? "deno"
      : `node ${process.versions.node}`;
console.log(`smoke ok (${runtime})`);
