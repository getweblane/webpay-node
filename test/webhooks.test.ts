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
