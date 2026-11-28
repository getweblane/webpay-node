import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import Webpay, { WebhookSignatureError } from "../src/index.ts";

// Webhook signatures (R-S21) against the golden vectors the server's own
// signer produced: accepted and refused exactly as the server's reference
// verifier does.

interface Vector {
  name: string;
  body: string;
  header: string;
  secret: string;
  expect: string;
}
const { now, vectors } = JSON.parse(
  readFileSync(
    new URL("./fixtures/webhook-vectors.json", import.meta.url),
    "utf8",
  ),
) as { now: number; vectors: Vector[] };

beforeEach(() => {
  vi.useFakeTimers({ now: now * 1000, toFake: ["Date"] });
});
afterEach(() => {
  vi.useRealTimers();
});

const bytes = (text: string) => new TextEncoder().encode(text);

describe("the golden vectors", () => {
  test("cover every outcome", () => {
    expect(new Set(vectors.map((vector) => vector.expect))).toEqual(
      new Set([
        "ok",
        "header_missing",
        "header_malformed",
        "timestamp_outside_tolerance",
        "no_signature_match",
      ]),
    );
  });

  test.each(vectors.map((vector) => [vector.name, vector] as const))(
    "%s",
    async (_name, vector) => {
      const verified = Webpay.webhooks.constructEvent(
        bytes(vector.body),
        vector.header,
        vector.secret,
      );
      if (vector.expect === "ok") {
        const event = await verified;
        expect(event).toEqual(JSON.parse(vector.body));
      } else {
        const error = await verified.catch((caught: unknown) => caught);
        expect(error).toBeInstanceOf(WebhookSignatureError);
        expect((error as WebhookSignatureError).reason).toBe(vector.expect);
        // Nothing of the secret or the body in what it says.
        expect((error as Error).message).not.toContain(vector.secret);
        expect((error as Error).message).not.toContain("evt_");
      }
    },
  );
});

function vectorNamed(name: string): Vector {
  const vector = vectors.find((candidate) => candidate.name === name);
  if (!vector) throw new Error(`no vector ${name}`);
  return vector;
}
const valid = vectorNamed("valid");

describe("constructEvent", () => {
  test("takes a Uint8Array, a Buffer, an ArrayBuffer or the exact string", async () => {
    for (const body of [
      bytes(valid.body),
      Buffer.from(valid.body, "utf8"),
      bytes(valid.body).buffer,
      valid.body,
    ]) {
      await expect(
        Webpay.webhooks.constructEvent(body, valid.header, valid.secret),
      ).resolves.toMatchObject({ type: "payment.completed" });
    }
  });

  test("a parsed body is refused: body_not_raw", async () => {
    const error = await Webpay.webhooks
      .constructEvent(
        JSON.parse(valid.body) as unknown as string,
        valid.header,
        valid.secret,
      )
      .catch((caught: unknown) => caught);
    expect(error).toMatchObject({ reason: "body_not_raw" });
  });

  test("no header: header_missing", async () => {
    for (const header of [undefined, null, ""]) {
      await expect(
        Webpay.webhooks.constructEvent(bytes(valid.body), header, valid.secret),
      ).rejects.toMatchObject({ reason: "header_missing" });
    }
  });

  test("tolerance is checked both ways (M5)", async () => {
    vi.setSystemTime((now + 400) * 1000);
    await expect(
      Webpay.webhooks.constructEvent(
        bytes(valid.body),
        valid.header,
        valid.secret,
      ),
    ).rejects.toMatchObject({ reason: "timestamp_outside_tolerance" });
    vi.setSystemTime((now - 400) * 1000);
    await expect(
      Webpay.webhooks.constructEvent(
        bytes(valid.body),
        valid.header,
        valid.secret,
      ),
    ).rejects.toMatchObject({ reason: "timestamp_outside_tolerance" });
    await expect(
      Webpay.webhooks.constructEvent(
        bytes(valid.body),
        valid.header,
        valid.secret,
        { tolerance: 400 },
      ),
    ).resolves.toBeDefined();
  });

  test("a missing secret is a programming error, not a refusal", async () => {
    await expect(
      Webpay.webhooks.constructEvent(
        bytes(valid.body),
        valid.header,
        undefined as unknown as string,
      ),
    ).rejects.toThrow(TypeError);
  });
});

describe("generateTestHeader", () => {
  test("signs as the server does", async () => {
    const header = await Webpay.webhooks.generateTestHeader({
      payload: valid.body,
      secret: valid.secret,
      timestamp: now,
    });
    expect(header).toBe(valid.header);
  });

  test("defaults to now, and verifies", async () => {
    const payload = JSON.stringify({ id: "evt_1", type: "customer.created" });
    const header = await Webpay.webhooks.generateTestHeader({
      payload,
      secret: "whsec_local",
    });
    expect(header).toMatch(new RegExp(`^t=${now},v1=[0-9a-f]{64}$`));
    await expect(
      Webpay.webhooks.constructEvent(payload, header, "whsec_local"),
    ).resolves.toMatchObject({ id: "evt_1" });
  });
});

describe("the event union", () => {
  test("an unknown type is returned as it is", async () => {
    const payload = JSON.stringify({ id: "evt_2", type: "brand.new_event" });
    const header = await Webpay.webhooks.generateTestHeader({
      payload,
      secret: "whsec_local",
    });
    const event = await Webpay.webhooks.constructEvent(
      payload,
      header,
      "whsec_local",
    );
    expect(event.type).toBe("brand.new_event");
    expect(Webpay.webhooks.isKnownEvent(event)).toBe(false);
  });

  test("a known type is known", async () => {
    const event = await Webpay.webhooks.constructEvent(
      valid.body,
      valid.header,
      valid.secret,
    );
    expect(Webpay.webhooks.isKnownEvent(event)).toBe(true);
  });
});

describe("the environment guard (INTEGRATIONS S4b)", () => {
  const LOCAL = "whsec_local_0123456789abcdefghijklmnopqrstuv";
  const ENDPOINT = "whsec_endpoint_secret_b";
  const event = (environment: string) =>
    JSON.stringify({ id: "evt_3", type: "payment.completed", environment });
  const signed = async (payload: string, secret: string) => ({
    payload,
    header: await Webpay.webhooks.generateTestHeader({ payload, secret }),
  });

  test.each([
    ["no expectedEnvironment", {}],
    ['expectedEnvironment "live"', { expectedEnvironment: "live" as const }],
  ])(
    "the local secret with %s throws, never quoting it",
    async (_name, options) => {
      const { payload, header } = await signed(event("sandbox"), LOCAL);
      const error = await Webpay.webhooks
        .constructEvent(payload, header, LOCAL, options)
        .catch((caught: unknown) => caught);
      expect(error).toBeInstanceOf(TypeError);
      expect(error).not.toBeInstanceOf(WebhookSignatureError);
      expect((error as Error).message).toContain("whsec_local_…");
      expect((error as Error).message).not.toContain(LOCAL);
    },
  );

  test("the local secret is refused before the delivery is read", async () => {
    await expect(
      Webpay.webhooks.constructEvent(event("sandbox"), undefined, LOCAL),
    ).rejects.toBeInstanceOf(TypeError);
  });

  test('the local secret with expectedEnvironment "sandbox" verifies a sandbox event', async () => {
    const { payload, header } = await signed(event("sandbox"), LOCAL);
    await expect(
      Webpay.webhooks.constructEvent(payload, header, LOCAL, {
        expectedEnvironment: "sandbox",
      }),
    ).resolves.toMatchObject({ id: "evt_3", environment: "sandbox" });
  });

  test.each([
    ["sandbox", "live", ENDPOINT],
    ["live", "sandbox", ENDPOINT],
    ["live", "sandbox", LOCAL],
    ["", "sandbox", ENDPOINT],
  ] as const)(
    "a verified %s event, expected %s: environment_mismatch",
    async (environment, expectedEnvironment, secret) => {
      const { payload, header } = await signed(event(environment), secret);
      const error = await Webpay.webhooks
        .constructEvent(payload, header, secret, { expectedEnvironment })
        .catch((caught: unknown) => caught);
      expect(error).toBeInstanceOf(WebhookSignatureError);
      expect(error).toMatchObject({ reason: "environment_mismatch" });
    },
  );

  test("an event with no environment is refused when one is expected", async () => {
    const payload = JSON.stringify({ id: "evt_4", type: "payment.completed" });
    const { header } = await signed(payload, ENDPOINT);
    await expect(
      Webpay.webhooks.constructEvent(payload, header, ENDPOINT, {
        expectedEnvironment: "live",
      }),
    ).rejects.toMatchObject({ reason: "environment_mismatch" });
  });

  test("a verified null body is refused as environment_mismatch, not a TypeError", async () => {
    const { payload, header } = await signed("null", ENDPOINT);
    const error = await Webpay.webhooks
      .constructEvent(payload, header, ENDPOINT, {
        expectedEnvironment: "live",
      })
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(WebhookSignatureError);
    expect(error).toMatchObject({ reason: "environment_mismatch" });
  });

  test("the environment is read only after the signature verifies", async () => {
    const { payload } = await signed(event("live"), ENDPOINT);
    const { header } = await signed(event("live"), "whsec_another_secret");
    await expect(
      Webpay.webhooks.constructEvent(payload, header, ENDPOINT, {
        expectedEnvironment: "sandbox",
      }),
    ).rejects.toMatchObject({ reason: "no_signature_match" });
  });

  test("the expected environment verifies; without one, nothing changes", async () => {
    const { payload, header } = await signed(event("live"), ENDPOINT);
    await expect(
      Webpay.webhooks.constructEvent(payload, header, ENDPOINT, {
        expectedEnvironment: "live",
      }),
    ).resolves.toMatchObject({ environment: "live" });
    await expect(
      Webpay.webhooks.constructEvent(payload, header, ENDPOINT),
    ).resolves.toMatchObject({ environment: "live" });
  });

  test("an expectedEnvironment other than sandbox or live is refused", async () => {
    const { payload, header } = await signed(event("sandbox"), ENDPOINT);
    await expect(
      Webpay.webhooks.constructEvent(payload, header, ENDPOINT, {
        expectedEnvironment: "test" as "sandbox",
      }),
    ).rejects.toBeInstanceOf(TypeError);
  });
});
