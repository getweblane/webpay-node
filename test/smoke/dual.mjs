// Both builds in one process (an app that imports the SDK while a
// dependency requires it): two copies of every class, and the error brand
// still recognises an error of the other copy (R-S4).
// `node test/smoke/dual.mjs` from the package's folder.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import * as esm from "@weblane/webpay-node";

const cjs = createRequire(import.meta.url)("@weblane/webpay-node");

assert.notEqual(esm.Webpay, cjs.Webpay, "two copies");
const webpay = new cjs.Webpay("wlp_test_dual", {
  baseUrl: "https://api.webpay.test",
  maxNetworkRetries: 0,
  fetch: () =>
    Promise.resolve(
      new Response(
        JSON.stringify({
          error: {
            type: "authentication_error",
            code: "api_key_invalid",
            message: "Invalid key.",
            requestId: "req_dual",
            docUrl: "https://docs.example.com/docs/errors#api_key_invalid",
          },
        }),
        { status: 401 },
      ),
    ),
});
const error = await webpay.payments.retrieve("pay_1").catch((e) => e);
assert.ok(error instanceof cjs.AuthenticationError);
assert.ok(!(error instanceof esm.AuthenticationError), "classes differ");
assert.ok(esm.Webpay.isWebpayError(error), "the brand is shared");
console.log("smoke ok (esm + cjs in one process)");
