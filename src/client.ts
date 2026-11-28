import type {
  Fetch,
  Hook,
  HookEvents,
  RequestOptions,
  WithLastResponse,
} from "./transport.ts";
import { isWebpayError } from "./errors.ts";
import { WebpayResources } from "./generated/resources.ts";
import { API_VERSION } from "./generated/types.ts";
import { Transport } from "./transport.ts";
import { VERSION } from "./version.ts";
import { webhooks } from "./webhooks.ts";

/** Who calls the API, appended to the `User-Agent` (`MyApp/1.2.0 (url)`). */
export interface AppInfo {
  name: string;
  version?: string;
  url?: string;
}

export interface WebpayOptions {
  /**
   * The API's base URL. There is one host for sandbox and live (the key
   * decides): set this for a local stack only.
   */
  baseUrl?: string;
  /** The `webpay-version` of every call (default: `Webpay.API_VERSION`,
   *  the version this SDK's types describe). */
  apiVersion?: string;
  /** Milliseconds per attempt (default 80 000: a capture waits for the
   *  card processor). */
  timeout?: number;
  /** Retries after no answer or a retryable answer (default 2). */
  maxNetworkRetries?: number;
  /** A `fetch` of your own: a proxy's, or a test's. Default: the global one. */
  fetch?: Fetch;
  appInfo?: AppInfo;
  /**
   * The SDK refuses to run in a browser: your secret key would be shown to
   * everyone who opens the page. Set this only if you know why.
   */
  dangerouslyAllowBrowser?: boolean;
}

/** The API's one host, for sandbox and live alike (the key decides). */
export const DEFAULT_BASE_URL = "https://payments-api.weblane.co.il";
const DEFAULT_TIMEOUT_MS = 80_000;
const DEFAULT_MAX_NETWORK_RETRIES = 2;

const KEY_PREFIXES = {
  wlp_test_: "sandbox",
  wlp_live_: "live",
  wlr_test_: "sandbox",
  wlr_live_: "live",
} as const;

/** Visible ASCII only: a key with a space, a line break or a control
 *  character would make the `Authorization` header invalid, and the
 *  platform's error about it would quote the key. */
const KEY_CHARACTERS = /^[\x21-\x7E]+$/;

/** The environment of `key` (`wlp_` secret or `wlr_` restricted, `test_`
 *  for the sandbox): the constructor refuses anything else, without ever
 *  quoting it. */
function environmentOf(key: unknown): "sandbox" | "live" {
  if (typeof key === "string") {
    for (const [prefix, environment] of Object.entries(KEY_PREFIXES)) {
      if (key.startsWith(prefix) && key.length > prefix.length) {
        if (!KEY_CHARACTERS.test(key)) {
          throw new TypeError(
            "The API key has a space, a line break or another character no key has: pass it exactly as the dashboard showed it.",
          );
        }
        return environment;
      }
    }
    if (key.startsWith("whsec_")) {
      throw new TypeError(
        "This is a webhook signing secret (whsec_…), not an API key. Pass it to Webpay.webhooks.constructEvent, and give the client an API key (wlp_test_…, wlp_live_…, wlr_test_… or wlr_live_…).",
      );
    }
  }
  throw new TypeError(
    "An API key starts with wlp_test_, wlp_live_, wlr_test_ or wlr_live_. Create one in the webpay dashboard.",
  );
}

function checkedNumber(
  name: string,
  value: number | undefined,
  fallback: number,
  min: number,
): number {
  if (value === undefined) return fallback;
  if (!Number.isInteger(value) || value < min) {
    throw new TypeError(`${name} must be a whole number of at least ${min}.`);
  }
  return value;
}

interface RuntimeGlobals {
  Bun?: { version?: string };
  Deno?: { version?: { deno?: string } };
  process?: { versions?: { node?: string } };
  navigator?: { userAgent?: string };
  window?: unknown;
  document?: unknown;
}

/** `node/24.1.0`, `bun/1.2.0`, `deno/2.1.0`, `workerd`, or `unknown`. */
function runtime(): string {
  const globals = globalThis as RuntimeGlobals;
  if (globals.Bun?.version) return `bun/${globals.Bun.version}`;
  if (globals.Deno?.version?.deno) return `deno/${globals.Deno.version.deno}`;
  if (globals.process?.versions?.node) {
    return `node/${globals.process.versions.node}`;
  }
  if (globals.navigator?.userAgent === "Cloudflare-Workers") return "workerd";
  return "unknown";
}

function userAgent(appInfo: AppInfo | undefined): string {
  const base = `webpay-node/${VERSION} ${runtime()}`;
  if (appInfo === undefined) return base;
  const app = `${appInfo.name}${appInfo.version ? `/${appInfo.version}` : ""}${appInfo.url ? ` (${appInfo.url})` : ""}`;
  return `${base} ${app}`;
}

const isBrowser = () => {
  const globals = globalThis as RuntimeGlobals;
  return globals.window !== undefined && globals.document !== undefined;
};

/**
 * The webpay API client.
 *
 *     import { Webpay } from "@weblane/webpay-node";
 *     const webpay = new Webpay(process.env.WEBPAY_SECRET_KEY);
 *     const session = await webpay.checkout.sessions.create({ … });
 *
 * For your server only: never put a secret key in a browser.
 */
export class Webpay extends WebpayResources {
  /** The API version this SDK's types describe, sent by default. */
  static readonly API_VERSION = API_VERSION;
  /** The SDK's version. */
  static readonly VERSION = VERSION;
  /** Webhook signatures: no API key needed. */
  static readonly webhooks = webhooks;
  /** Whether `value` is an error of the SDK (of any copy of it). */
  static readonly isWebpayError = isWebpayError;

  /** `sandbox` for a test key, `live` for a live one. */
  readonly environment: "sandbox" | "live";
  readonly #transport: Transport;

  constructor(key: string, options: WebpayOptions = {}) {
    const environment = environmentOf(key);
    if (isBrowser() && options.dangerouslyAllowBrowser !== true) {
      throw new Error(
        "The webpay Node SDK runs on your server: in a browser your secret key would be readable by anyone. (dangerouslyAllowBrowser overrides this.)",
      );
    }
    // The global `fetch` as it is at each call, not as it was here.
    const fetch: Fetch =
      options.fetch ?? ((input, init) => globalThis.fetch(input, init));
    const transport = new Transport({
      key,
      baseUrl: (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, ""),
      apiVersion: options.apiVersion ?? API_VERSION,
      timeout: checkedNumber("timeout", options.timeout, DEFAULT_TIMEOUT_MS, 1),
      maxNetworkRetries: checkedNumber(
        "maxNetworkRetries",
        options.maxNetworkRetries,
        DEFAULT_MAX_NETWORK_RETRIES,
        0,
      ),
      fetch,
      userAgent: userAgent(options.appInfo),
    });
    super(transport);
    this.#transport = transport;
    this.environment = environment;
    // What Node's `inspect` (and `console.log`) shows: never the key.
    Object.defineProperty(this, Symbol.for("nodejs.util.inspect.custom"), {
      value: () => `Webpay { environment: '${environment}' }`,
    });
  }

  /**
   * A call of the API that this SDK version has no method for (an
   * operation added after it): `params` is a GET's query or a POST's JSON
   * body, sent as a generated method sends it, with the same errors,
   * idempotency keys and `lastResponse`.
   *
   *     const payment = await webpay.rawRequest("GET", `/v1/payments/${id}`);
   *
   * `path` is from `/v1` (or an absolute URL on the client's own API); the
   * query goes in `params`. A POST is repeated only when it is a POST of
   * this version that the API deduplicates by its key; any other POST is
   * sent once, whatever `maxNetworkRetries` says.
   */
  rawRequest<T extends object = Record<string, unknown>>(
    method: "GET" | "POST",
    path: string,
    params?: Record<string, unknown>,
    options?: RequestOptions,
  ): Promise<WithLastResponse<T>> {
    return this.#transport.rawRequest<T>(method, path, params, options);
  }

  /**
   * Calls `hook` before (`request`) or after (`response`) each attempt of
   * every call, retries included: its method, path (no query string),
   * attempt and, after it, its status, request id and time. Never a body,
   * a header, the key or an idempotency key. A hook's error is ignored: it
   * never changes the call.
   */
  on<E extends keyof HookEvents>(event: E, hook: Hook<E>): this {
    this.#transport.on(event, hook);
    return this;
  }

  /** Removes a hook `on` added. */
  off<E extends keyof HookEvents>(event: E, hook: Hook<E>): this {
    this.#transport.off(event, hook);
    return this;
  }

  /** What `JSON.stringify` shows of the client: never its key. */
  toJSON(): { environment: "sandbox" | "live" } {
    return { environment: this.environment };
  }
}
