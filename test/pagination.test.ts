import { describe, expect, test } from "vitest";

import type { Call } from "./helpers.ts";
import { CatchUpCursorError, InvalidRequestError } from "../src/index.ts";
import {
  BASE_URL,
  errorAnswer,
  fakeFetch,
  json,
  testClient,
} from "./helpers.ts";

/** A list page of objects with these ids. */
const page = (ids: string[], hasMore: boolean, url = "/v1/payments") =>
  json(200, {
    object: "list",
    data: ids.map((id) => ({ id, object: "payment" })),
    hasMore,
    url,
  });

/** The query of a request, decoded. */
const queryOf = (call: Call | undefined) =>
  Object.fromEntries(new URL(call?.url ?? BASE_URL).searchParams);

describe("lists (R-S19)", () => {
  test("a list call answers its first page", async () => {
    const { fetch, calls } = fakeFetch([page(["pay_3", "pay_2"], true)]);
    const first = await testClient(fetch).payments.list({ limit: 2 });
    expect(first.data.map((payment) => payment.id)).toEqual(["pay_3", "pay_2"]);
    expect(first.hasMore).toBe(true);
    expect(first.lastResponse.requestId).toBe("req_test");
    expect(calls).toHaveLength(1);
    expect(queryOf(calls[0])).toEqual({ limit: "2" });
  });

  test("for await walks every page, with startingAfter = the last id", async () => {
    const { fetch, calls } = fakeFetch([
      page(["pay_5", "pay_4"], true),
      page(["pay_3", "pay_2"], true),
      page(["pay_1"], false),
    ]);
    const seen: string[] = [];
    for await (const payment of testClient(fetch).payments.list({
      limit: 2,
      status: "completed",
    })) {
      seen.push(payment.id);
    }
    expect(seen).toEqual(["pay_5", "pay_4", "pay_3", "pay_2", "pay_1"]);
    expect(calls.map(queryOf)).toEqual([
      { limit: "2", status: "completed" },
      { limit: "2", status: "completed", startingAfter: "pay_4" },
      { limit: "2", status: "completed", startingAfter: "pay_2" },
    ]);
  });

  test("a page is iterable too, from that page on", async () => {
    const { fetch } = fakeFetch([
      page(["pay_2"], true),
      page(["pay_1"], false),
    ]);
    const first = await testClient(fetch).payments.list({ limit: 1 });
    const seen: string[] = [];
    for await (const payment of first) seen.push(payment.id);
    expect(seen).toEqual(["pay_2", "pay_1"]);
    expect(Object.keys(first)).toEqual(["object", "data", "hasMore", "url"]);
  });

  test("read with endingBefore, the walk goes on with endingBefore = the first id", async () => {
    const { fetch, calls } = fakeFetch([
      page(["pay_7", "pay_6"], true),
      page(["pay_9", "pay_8"], false),
    ]);
    const seen: string[] = [];
    for await (const payment of testClient(fetch).payments.list({
      endingBefore: "pay_5",
      limit: 2,
    })) {
      seen.push(payment.id);
    }
    expect(seen).toEqual(["pay_7", "pay_6", "pay_9", "pay_8"]);
    expect(queryOf(calls[1])).toEqual({ endingBefore: "pay_7", limit: "2" });
  });

  test("toArray needs a cap, and stops at it", async () => {
    const { fetch, calls } = fakeFetch([
      page(["pay_5", "pay_4"], true),
      page(["pay_3", "pay_2"], true),
      page(["pay_1"], false),
    ]);
    const webpay = testClient(fetch);
    const three = await webpay.payments.list({ limit: 2 }).toArray({ max: 3 });
    expect(three.map((payment) => payment.id)).toEqual([
      "pay_5",
      "pay_4",
      "pay_3",
    ]);
    expect(calls).toHaveLength(2);
    await expect(
      webpay.payments.list().toArray({} as { max: number }),
    ).rejects.toThrow(/max/);
  });

  test("filters in bracket syntax: created[gte], types[]", async () => {
    const { fetch, calls } = fakeFetch([page([], false, "/v1/events")]);
    await testClient(fetch).events.list({
      created: { gte: "2026-10-01T00:00:00Z", lt: "2026-10-02T00:00:00Z" },
      types: ["payment.completed", "refund.failed"],
    });
    const url = new URL(calls[0]?.url ?? "");
    expect(url.searchParams.get("created[gte]")).toBe("2026-10-01T00:00:00Z");
    expect(url.searchParams.get("created[lt]")).toBe("2026-10-02T00:00:00Z");
    expect(url.searchParams.getAll("types[]")).toEqual([
      "payment.completed",
      "refund.failed",
    ]);
  });
});

/** An events page, newest first. */
const events = (ids: string[], hasMore = false) =>
  json(200, {
    object: "list",
    data: ids.map((id) => ({ id, object: "event", type: "payment.completed" })),
    hasMore,
    url: "/v1/events",
  });

describe("events.catchUp (R-S20)", () => {
  test("from a last id: endingBefore, oldest first, until an empty page (M8, M9)", async () => {
    const { fetch, calls } = fakeFetch([
      events(["evt_4", "evt_3", "evt_2"]),
      events(["evt_6", "evt_5"]),
      events([]),
    ]);
    const seen: string[] = [];
    for await (const event of testClient(fetch).events.catchUp({
      after: "evt_1",
    })) {
      seen.push(event.id);
    }
    expect(seen).toEqual(["evt_2", "evt_3", "evt_4", "evt_5", "evt_6"]);
    expect(calls.map(queryOf)).toEqual([
      { limit: "100", endingBefore: "evt_1" },
      { limit: "100", endingBefore: "evt_4" },
      { limit: "100", endingBefore: "evt_6" },
    ]);
  });

  test("an empty first page: up to date, nothing yielded", async () => {
    const { fetch, calls } = fakeFetch([events([])]);
    const seen: string[] = [];
    for await (const event of testClient(fetch).events.catchUp({
      after: "evt_9",
    })) {
      seen.push(event.id);
    }
    expect(seen).toEqual([]);
    expect(calls).toHaveLength(1);
  });

  test("from an instant: created[gte] with startingAfter, oldest first, then the loop", async () => {
    const since = new Date("2026-10-20T00:00:00Z");
    const { fetch, calls } = fakeFetch([
      events(["evt_5", "evt_4"], true),
      events(["evt_3"], false),
      events(["evt_6"]),
      events([]),
    ]);
    const seen: string[] = [];
    for await (const event of testClient(fetch).events.catchUp({ since })) {
      seen.push(event.id);
    }
    expect(seen).toEqual(["evt_3", "evt_4", "evt_5", "evt_6"]);
    expect(calls.map(queryOf)).toEqual([
      { limit: "100", "created[gte]": since.toISOString() },
      {
        limit: "100",
        "created[gte]": since.toISOString(),
        startingAfter: "evt_4",
      },
      { limit: "100", endingBefore: "evt_5" },
      { limit: "100", endingBefore: "evt_6" },
    ]);
  });

  test("cursor_invalid is a CatchUpCursorError that says to restart from since", async () => {
    const { fetch } = fakeFetch([
      errorAnswer(400, "invalid_request_error", "cursor_invalid"),
    ]);
    const iterator = testClient(fetch).events.catchUp({ after: "evt_old" });
    const error = await iterator.next().catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(CatchUpCursorError);
    expect(error).toBeInstanceOf(InvalidRequestError);
    expect(error).toMatchObject({ code: "cursor_invalid", statusCode: 400 });
    expect((error as Error).message).toContain("since");
  });

  test("anything else is thrown as it is", async () => {
    const { fetch } = fakeFetch([
      errorAnswer(403, "permission_error", "permission_denied"),
    ]);
    const error = await testClient(fetch)
      .events.catchUp({ after: "evt_1" })
      .next()
      .catch((caught: unknown) => caught);
    expect(error).not.toBeInstanceOf(CatchUpCursorError);
    expect(error).toMatchObject({ code: "permission_denied" });
  });
});
