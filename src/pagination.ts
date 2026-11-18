import type { WithLastResponse } from "./transport.ts";

/** A list answer, as the API sends it: newest first. */
export interface ListObject<T> {
  object: "list";
  data: T[];
  /** Whether more objects exist in the direction read. */
  hasMore: boolean;
  url: string;
}

/** The cursor parameters every list takes. */
export interface CursorParams {
  limit?: number;
  startingAfter?: string;
  endingBefore?: string;
}

export interface ToArrayOptions {
  /** The most objects to collect: required, so a walk always ends. */
  max: number;
}

/**
 * One page of a list. It is also async-iterable: `for await` walks this
 * page and every page after it (older ones; newer ones when the list was
 * read with `endingBefore`).
 */
export type Page<T> = WithLastResponse<ListObject<T>> &
  AsyncIterable<T> & {
    /** The objects of this page and the next ones, at most `max`. */
    toArray(options: ToArrayOptions): Promise<T[]>;
  };

type FetchPage<T> = (
  params: Record<string, unknown>,
) => Promise<WithLastResponse<ListObject<T>>>;

/** The parameters of the page after `page`, or `undefined` at the end. */
function nextParams<T extends { id: string }>(
  params: Record<string, unknown>,
  page: ListObject<T>,
): Record<string, unknown> | undefined {
  if (!page.hasMore || page.data.length === 0) return undefined;
  if (params.endingBefore !== undefined) {
    const first = page.data[0];
    return first && { ...params, endingBefore: first.id };
  }
  const last = page.data[page.data.length - 1];
  return last && { ...params, startingAfter: last.id };
}

async function* walk<T extends { id: string }>(
  fetchPage: FetchPage<T>,
  params: Record<string, unknown>,
  first: ListObject<T>,
): AsyncGenerator<T> {
  let page = first;
  let current = params;
  for (;;) {
    yield* page.data;
    const next = nextParams(current, page);
    if (next === undefined) return;
    current = next;
    page = await fetchPage(current);
  }
}

async function collect<T>(
  items: AsyncIterable<T>,
  options: ToArrayOptions,
): Promise<T[]> {
  const max = (options as Partial<ToArrayOptions> | undefined)?.max;
  if (typeof max !== "number" || !Number.isInteger(max) || max < 1) {
    throw new TypeError("toArray needs { max }: a whole number from 1.");
  }
  const result: T[] = [];
  for await (const item of items) {
    result.push(item);
    if (result.length >= max) break;
  }
  return result;
}

function asPage<T extends { id: string }>(
  fetchPage: FetchPage<T>,
  params: Record<string, unknown>,
  raw: WithLastResponse<ListObject<T>>,
): Page<T> {
  const iterate = () => walk(fetchPage, params, raw);
  Object.defineProperties(raw, {
    [Symbol.asyncIterator]: { value: iterate, configurable: true },
    toArray: {
      value: (options: ToArrayOptions) =>
        collect({ [Symbol.asyncIterator]: iterate }, options),
      configurable: true,
    },
  });
  return raw as Page<T>;
}

/**
 * What a list method returns: a promise of its first page that is also
 * async-iterable, so both work:
 *
 *     const page = await webpay.payments.list({ limit: 10 });
 *     for await (const payment of webpay.payments.list({ limit: 100 })) …
 */
export class PagePromise<T extends { id: string }>
  implements PromiseLike<Page<T>>, AsyncIterable<T>
{
  readonly #first: Promise<Page<T>>;

  constructor(fetchPage: FetchPage<T>, params: Record<string, unknown>) {
    this.#first = fetchPage(params).then((raw) =>
      asPage(fetchPage, params, raw),
    );
    // The first page is fetched at once; a caller who never awaits it must
    // not see an unhandled rejection from here.
    this.#first.catch(() => undefined);
  }

  then<R1 = Page<T>, R2 = never>(
    onFulfilled?: ((page: Page<T>) => R1 | PromiseLike<R1>) | null,
    onRejected?: ((reason: unknown) => R2 | PromiseLike<R2>) | null,
  ): Promise<R1 | R2> {
    return this.#first.then(onFulfilled, onRejected);
  }

  catch<R = never>(
    onRejected?: ((reason: unknown) => R | PromiseLike<R>) | null,
  ): Promise<Page<T> | R> {
    return this.#first.catch(onRejected);
  }

  async *[Symbol.asyncIterator](): AsyncGenerator<T> {
    yield* await this.#first;
  }

  /** The objects of every page, at most `max`. */
  toArray(options: ToArrayOptions): Promise<T[]> {
    return collect(this, options);
  }
}
