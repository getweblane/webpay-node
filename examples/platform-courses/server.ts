import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { Webpay } from "@weblane/webpay-node";

import { createApp } from "./app.ts";
import { Store } from "./store.ts";

// node server.ts (Node 22.18 or later runs TypeScript as it is).
//
//   WEBPAY_SECRET_KEY      your secret key: wlp_test_… for the sandbox
//   WEBPAY_WEBHOOK_SECRET  your webhook endpoint's signing secret, whsec_…
//                          (optional: without it, events are caught up)
//   PUBLIC_URL             where payers come back to (optional)
//   WEBPAY_BASE_URL        another API host (optional: the SDK's default)
//   PORT                   3000 unless set

const key = process.env.WEBPAY_SECRET_KEY;
if (!key) {
  console.error(
    "Set WEBPAY_SECRET_KEY to your secret key (wlp_test_… for the sandbox).",
  );
  process.exit(1);
}
const webpay = new Webpay(key, {
  appInfo: { name: "platform-courses-sample" },
  ...(process.env.WEBPAY_BASE_URL
    ? { baseUrl: process.env.WEBPAY_BASE_URL }
    : {}),
});
const store = new Store(fileURLToPath(new URL("./data.json", import.meta.url)));
const webhookSecret = process.env.WEBPAY_WEBHOOK_SECRET;
const port = Number(process.env.PORT ?? 3000);

const { listener, events } = createApp({
  webpay,
  store,
  ...(webhookSecret ? { webhookSecret } : {}),
  ...(process.env.PUBLIC_URL ? { publicUrl: process.env.PUBLIC_URL } : {}),
});
createServer(listener).listen(port, () => {
  console.log(
    `The courses platform is on port ${port}: open it in your browser.`,
  );
});

// Without a webhook (webpay cannot reach your own machine), read the events
// every few seconds instead.
if (!webhookSecret) {
  const poll = () =>
    events
      .catchUp()
      .catch((error: unknown) => console.error("catch-up failed:", error))
      .finally(() => setTimeout(poll, 5000));
  poll();
}
