import type { Event } from "./generated/types.ts";
import type { ListObject } from "./pagination.ts";
import type { RequestOptions } from "./transport.ts";
import { InvalidRequestError, isWebpayError } from "./errors.ts";

/** Where `events.catchUp` starts. */
export type CatchUpFrom =
  /** After the last event you processed (its `evt_…` id). */
  | { after: string; since?: never }
  /** With the events created at or after this instant, when you have no
   *  last id yet. */
  | { since: Date; after?: never };

/**
 * `cursor_invalid` during a catch-up: the cursor is older than 30 days, of
 * another project or environment, or not in the list. Restart with
 * `{ since }` from the last instant you trust.
 */
export class CatchUpCursorError extends InvalidRequestError {}

type ListEvents = (
  params: Record<string, unknown>,
  options?: RequestOptions,
) => PromiseLike<ListObject<Event>>;

const PAGE_SIZE = 100;

/**
 * The catch-up loop of the events reference (docs/api/events.md, "Catching
 * up"), exactly: from a last id, request `endingBefore=<last id>`, process
 * the page oldest first, take its newest id as the new last id, and stop at
 * an empty page. From an instant, first read `created[gte]=<since>` paging
 * with `startingAfter` until `hasMore` is false, yield those oldest first,
 * then continue the loop from the newest one. The API's order is the only
 * order: nothing is sorted here.
 */
export async function* catchUpEvents(
  listEvents: ListEvents,
  from: CatchUpFrom,
  options?: RequestOptions,
): AsyncGenerator<Event> {
  const list = async (params: Record<string, unknown>) => {
    try {
      return await listEvents({ limit: PAGE_SIZE, ...params }, options);
    } catch (error) {
      if (isWebpayError(error) && error.code === "cursor_invalid") {
        throw new CatchUpCursorError({
          message:
            "The catch-up cursor was refused (cursor_invalid): it is older than 30 days, of another project or environment, or not an event of the list. Restart with events.catchUp({ since }) from the last instant you trust.",
          type: error.type,
          code: error.code,
          param: error.param,
          statusCode: error.statusCode,
          requestId: error.requestId,
          docUrl: error.docUrl,
          shouldRetry: error.shouldRetry,
          raw: error.raw,
          cause: error,
        });
      }
      throw error;
    }
  };

  let last: string;
  if (from.after !== undefined) {
    last = from.after;
  } else {
    if (!(from.since instanceof Date) || Number.isNaN(from.since.getTime())) {
      throw new TypeError(
        "catchUp needs { after: <event id> } or { since: <Date> }.",
      );
    }
    // Newest first, to the oldest event at or after `since`.
    const seen: Event[] = [];
    let page = await list({ created: { gte: from.since.toISOString() } });
    seen.push(...page.data);
    while (page.hasMore && page.data.length > 0) {
      const oldest = page.data[page.data.length - 1];
      if (oldest === undefined) break;
      page = await list({
        created: { gte: from.since.toISOString() },
        startingAfter: oldest.id,
      });
      seen.push(...page.data);
    }
    const newest = seen[0];
    if (newest === undefined) return;
    yield* [...seen].reverse();
    last = newest.id;
  }

  for (;;) {
    // The events immediately newer than `last`, newest first.
    const page = await list({ endingBefore: last });
    const newest = page.data[0];
    if (newest === undefined) return;
    // Processed oldest first.
    yield* [...page.data].reverse();
    last = newest.id;
  }
}
