// The checks a release passes: the owner's release push runs them before
// anything goes public, and the release workflow runs them again on the
// tarball it publishes.
//
//   node release-checks.mjs scan-tarball <file.tgz>
//   node release-checks.mjs dist-tag <version> <npm dist-tags as JSON>
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  lstatSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** Hosts a released file may name. Everything else is refused. */
const APPROVED_HOSTS = [
  "docs.example.com",
  "docs.npmjs.com",
  "github.com",
  "json.schemastore.org",
  "opencollective.com",
  "payments-api.weblane.co.il",
  "payments-docs.weblane.co.il",
  "registry.npmjs.org",
  "tidelift.com",
  "www.npmjs.com",
];
/** Names reserved for examples (RFC 2606): they reach nobody. */
const RESERVED_HOST =
  /(?:^|\.)example\.(?:com|net|org)$|\.(?:example|test|invalid)$/;

const PRIVATE_NAME =
  /\blocal[h]ost\b|\b[\w-]+\.(?:internal|intranet|lan|corp|svc\.cluster\.local|home\.arpa)\b/i;
const IPV4 = /(?<![\d.])(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?![\d.])/g;
// Unique-local, link-local and loopback addresses. Written so this file does
// not match itself.
const PRIVATE_IPV6 =
  /(?<![0-9a-f:])(?:f[cd][0-9a-f]{2}|fe[89ab][0-9a-f]):[0-9a-f:]+|(?<![0-9a-f:]):{2}1(?![0-9a-f:])/i;

const ABSOLUTE_PATHS = /** @type {const} */ ([
  [
    "Unix absolute path",
    /(?<![\w.:/-])\/(?:bin|builds|etc|home|mnt|opt|private|root|run|srv|tmp|usr|Users|var|workspace)\/[\w.-]/,
  ],
  ["Windows absolute path", /(?<![A-Za-z])[A-Za-z]:[\\/][\w.$ -]/],
  ["Windows network path", /\\\\[\w.-]+\\[\w.$-]/],
]);

const SECRETS = /** @type {const} */ ([
  ["database URL", /(?:postgres(?:ql)?|mysql|mongodb|redis):\/\//],
  ["private key", /-----BEGIN [A-Z ]*PRIVATE KEY/],
  ["live API key", /\bwl[pr]_live_[A-Za-z0-9_-]{16}/],
  [
    "access token",
    /\bgh[oprsu]_[A-Za-z0-9]{20}|\bgithub_pat_[A-Za-z0-9_]{20}|\bnpm_[A-Za-z0-9]{20}|\bAKIA[0-9A-Z]{16}/,
  ],
]);

/** What a published tarball may hold; npm's own `files` list decides the rest. */
const TARBALL_PATHS = [
  /^(?:CHANGELOG\.md|LICENSE|README\.md|package\.json)$/,
  /^dist\/(?:cjs|esm)\/(?:generated\/)?[\w-]+\.(?:js|d\.ts)$/,
  /^dist\/cjs\/package\.json$/,
];
const TARBALL_REQUIRED = [
  "README.md",
  "package.json",
  "dist/cjs/index.js",
  "dist/esm/index.js",
];

/**
 * Why `bytes` cannot be a released file: every one is plain UTF-8 text, which
 * is the only kind the scan can read. A file in another encoding would carry
 * anything past it.
 *
 * @param {Uint8Array} bytes
 * @returns {string | undefined}
 */
export function encodingRefusal(bytes) {
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return "not valid UTF-8";
  }
  if (text.includes("\0")) return "has a NUL byte";
  if (/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(text)) {
    return "has binary control bytes";
  }
  return undefined;
}

/**
 * The hosts `text` names in a URL that are neither approved nor reserved.
 *
 * @param {string} text
 * @returns {string[]}
 */
function unapprovedHosts(text) {
  const hosts = [
    ...text.matchAll(
      /\b[a-z][a-z0-9+.-]*:\/\/(?:[^\s/@"'`]*@)?(\[[^\]\s]+\]|[^\s/:?#"'`()<>[\]\\,;]+)/gi,
    ),
  ].map((match) => (match[1] ?? "").toLowerCase().replace(/\.$/, ""));
  return [...new Set(hosts)].filter(
    (host) =>
      host !== "" &&
      !/[${]/.test(host) &&
      !APPROVED_HOSTS.includes(host) &&
      !RESERVED_HOST.test(host),
  );
}

/**
 * Whether `a.b.c.d` is an address nobody outside a private network can reach.
 *
 * @param {number[]} octets
 */
function isPrivateIpv4([a = 0, b = 0, c = 0, d = 0]) {
  if ([a, b, c, d].some((octet) => octet > 255)) return false;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

/**
 * What in `text` must not be released: private hosts, absolute paths and
 * secrets. Holds no internal name, so it can be public itself.
 *
 * @param {string} text
 * @returns {string[]} the names of what was found
 */
export function contentRefusals(text) {
  const found = [];
  if (PRIVATE_NAME.test(text)) found.push("private host");
  for (const match of text.matchAll(IPV4)) {
    if (isPrivateIpv4(match.slice(1).map(Number))) {
      found.push("private IPv4 address");
      break;
    }
  }
  if (PRIVATE_IPV6.test(text)) found.push("private IPv6 address");
  for (const host of unapprovedHosts(text)) {
    found.push(`host not approved (${host})`);
  }
  for (const [name, pattern] of [...ABSOLUTE_PATHS, ...SECRETS]) {
    if (pattern.test(text)) found.push(name);
  }
  return found;
}

/**
 * Every entry under `dir`, relative to it with forward slashes, by what it
 * is: a symbolic link is listed and never followed.
 *
 * @param {string} dir
 * @returns {{ path: string, isFile: boolean }[]}
 */
export function entriesUnder(dir) {
  /** @type {{ path: string, isFile: boolean }[]} */
  const entries = [];
  /** @param {string} folder relative to `dir`, ending in a slash, or empty */
  const walk = (folder) => {
    for (const name of readdirSync(join(dir, folder))) {
      // The clone's own metadata, at the top only.
      if (folder === "" && name === ".git") continue;
      const path = `${folder}${name}`;
      const stats = lstatSync(join(dir, path));
      if (stats.isDirectory()) walk(`${path}/`);
      else entries.push({ path, isFile: stats.isFile() });
    }
  };
  walk("");
  return entries.sort((a, b) => (a.path < b.path ? -1 : 1));
}

/**
 * Why the tree under `dir` cannot be released: a path it may not hold, a file
 * that is not plain text, or something `refuseText` finds in one.
 *
 * @param {string} dir
 * @param {RegExp[]} allowed the paths the tree may hold
 * @param {(text: string) => string[]} refuseText
 * @returns {string[]} one line per finding
 */
export function treeRefusals(dir, allowed, refuseText) {
  const findings = [];
  for (const { path, isFile } of entriesUnder(dir)) {
    if (!isFile) {
      findings.push(`${path}: not a regular file`);
      continue;
    }
    if (!allowed.some((pattern) => pattern.test(path))) {
      findings.push(`${path}: path not allowed`);
      continue;
    }
    const bytes = readFileSync(join(dir, path));
    const refusal = encodingRefusal(bytes);
    if (refusal !== undefined) {
      findings.push(`${path}: ${refusal}`);
      continue;
    }
    const text = new TextDecoder().decode(bytes);
    for (const name of refuseText(`${path}\n${text}`)) {
      findings.push(`${path}: ${name}`);
    }
  }
  return findings;
}

/**
 * Why an unpacked tarball cannot be published.
 *
 * @param {string} dir the tarball's `package` folder
 * @param {(text: string) => string[]} [refuseText]
 * @returns {string[]} one line per finding
 */
export function packageRefusals(dir, refuseText = contentRefusals) {
  const findings = treeRefusals(dir, TARBALL_PATHS, refuseText);
  const paths = entriesUnder(dir).map((entry) => entry.path);
  for (const path of TARBALL_REQUIRED) {
    if (!paths.includes(path)) findings.push(`${path}: missing`);
  }
  if (
    paths.includes("README.md") &&
    readFileSync(join(dir, "README.md"), "utf8").includes("docs.example.com")
  ) {
    findings.push("README.md: still links to the placeholder docs.example.com");
  }
  return findings;
}

/**
 * Unpacks `tarball` and refuses it as `packageRefusals` does.
 *
 * @param {string} tarball
 * @param {(text: string) => string[]} [refuseText]
 * @returns {string[]} one line per finding
 */
export function tarballRefusals(tarball, refuseText) {
  const dir = mkdtempSync(join(tmpdir(), "webpay-tarball-"));
  try {
    // By a relative name: Git Bash's tar reads `C:` as a remote host.
    copyFileSync(tarball, join(dir, "package.tgz"));
    execFileSync("tar", ["-xzf", "package.tgz"], { cwd: dir, stdio: "ignore" });
    return packageRefusals(join(dir, "package"), refuseText);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Semver order. A release is above its own prereleases; prerelease parts
 * compare as numbers when both are, and a number is below a word.
 *
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function compareVersions(a, b) {
  const split = (/** @type {string} */ version) => {
    const [core = "", ...pre] = version.split("-");
    return {
      core: core.split(".").map(Number),
      pre: pre.join("-").split(".").filter(Boolean),
    };
  };
  const [left, right] = [split(a), split(b)];
  for (const index of [0, 1, 2]) {
    const difference = (left.core[index] ?? 0) - (right.core[index] ?? 0);
    if (difference !== 0) return difference;
  }
  if (left.pre.length === 0 || right.pre.length === 0) {
    return right.pre.length - left.pre.length;
  }
  for (let index = 0; ; index += 1) {
    const [x, y] = [left.pre[index], right.pre[index]];
    if (x === undefined || y === undefined) {
      return left.pre.length - right.pre.length;
    }
    const numeric = /^\d+$/.test(x) && /^\d+$/.test(y);
    if (numeric && Number(x) !== Number(y)) return Number(x) - Number(y);
    if (!numeric && x !== y) {
      if (/^\d+$/.test(x)) return -1;
      if (/^\d+$/.test(y)) return 1;
      return x < y ? -1 : 1;
    }
  }
}

/**
 * The dist-tag `version` publishes to: `beta` for a prerelease, `latest`
 * otherwise. Refused unless it is above what that tag holds, so a late or
 * re-run release can never move a tag backwards.
 *
 * @param {string} version
 * @param {Record<string, string>} tags npm's current dist-tags
 * @returns {string}
 */
export function nextDistTag(version, tags) {
  const tag = version.includes("-") ? "beta" : "latest";
  const current = tags[tag];
  if (current !== undefined && compareVersions(version, current) <= 0) {
    throw new Error(
      `${version} is not above ${current}, which ${tag} holds: release a newer version instead`,
    );
  }
  return tag;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [command, first, second] = process.argv.slice(2);
  if (command === "scan-tarball" && first !== undefined) {
    const findings = tarballRefusals(first);
    if (findings.length > 0) {
      console.error(`Refused:\n${findings.join("\n")}`);
      process.exitCode = 1;
    }
  } else if (
    command === "dist-tag" &&
    first !== undefined &&
    second !== undefined
  ) {
    console.log(nextDistTag(first, JSON.parse(second)));
  } else {
    console.error("usage: scan-tarball <file.tgz> | dist-tag <version> <tags>");
    process.exitCode = 1;
  }
}
