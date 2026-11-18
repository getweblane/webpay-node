// The BUILT SDK required as CommonJS, through the package's `exports`.
// `node test/smoke/smoke.cjs` from the package's folder.
const assert = require("node:assert/strict");

const sdk = require("@weblane/webpay-node");

assert.equal(typeof sdk.Webpay, "function");
assert.equal(sdk.default, sdk.Webpay);
const webpay = new sdk.Webpay("wlr_live_smoke", {
  fetch: () => Promise.reject(new Error("not called")),
});
assert.equal(webpay.environment, "live");
assert.equal(sdk.Webpay.API_VERSION, sdk.API_VERSION);
console.log(`smoke ok (cjs, node ${process.versions.node})`);
