import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, test } from "vitest";

// The built package (R-S3, R-S4): ESM and CommonJS from one source, each
// with its types, runnable on Node, Bun and Deno with no dependency and no
// `node:` import. CI runs the same smoke files on Node 22, 24 and 26, Bun
// and Deno.

const PACKAGE_DIR = fileURLToPath(new URL("..", import.meta.url));
const run = (command: string, args: string[]) =>
  execFileSync(command, args, { cwd: PACKAGE_DIR, encoding: "utf8" });

/** A runtime on the PATH, or `undefined`. */
function onPath(command: string): string | undefined {
  try {
    execFileSync(command, ["--version"], { stdio: "ignore" });
    return command;
  } catch {
    return undefined;
  }
}

beforeAll(() => {
  const tsc = createRequire(import.meta.url).resolve("typescript/bin/tsc");
  run(process.execPath, [tsc, "-p", "tsconfig.esm.json"]);
  run(process.execPath, [tsc, "-p", "tsconfig.cjs.json"]);
  run(process.execPath, ["scripts/mark-cjs.mjs"]);
}, 120_000);

describe("the package", () => {
  test("has no runtime dependency", () => {
    const manifest = JSON.parse(
      readFileSync(`${PACKAGE_DIR}package.json`, "utf8"),
    ) as Record<string, unknown>;
    expect(manifest.dependencies).toBeUndefined();
    expect(manifest.peerDependencies).toBeUndefined();
    expect(manifest.name).toBe("@weblane/webpay-node");
    expect(manifest.license).toBe("MIT");
  });

  test("its sources import nothing from node: and no package", () => {
    const sources = (dir: string): string[] =>
      readdirSync(dir).flatMap((name) => {
        const path = `${dir}/${name}`;
        return statSync(path).isDirectory() ? sources(path) : [path];
      });
    for (const file of sources(`${PACKAGE_DIR}src`)) {
      const text = readFileSync(file, "utf8");
      // Import and export statements (not the examples in comments), and
      // dynamic imports.
      const specifiers = [
        ...text.matchAll(/^(?:import|export|\}).*\sfrom\s+"([^"]+)";$/gm),
        ...text.matchAll(/^import\s+"([^"]+)";$/gm),
        ...text.matchAll(/\bimport\(\s*"([^"]+)"/g),
      ].map((match) => match[1]);
      for (const specifier of specifiers) {
        expect(specifier, file).toMatch(/^\.\.?\//);
      }
      // Node's globals (`process`, `Buffer`) do not compile: the build has
      // no Node types (tsconfig.esm.json), which beforeAll just ran.
    }
  });

  test("ESM on Node, through its exports", () => {
    expect(run(process.execPath, ["test/smoke/smoke.mjs"])).toContain(
      "smoke ok",
    );
  });

  test("CommonJS on Node, through its exports", () => {
    expect(run(process.execPath, ["test/smoke/smoke.cjs"])).toContain(
      "smoke ok (cjs",
    );
  });

  test("both builds in one process share the error brand", () => {
    expect(run(process.execPath, ["test/smoke/dual.mjs"])).toContain(
      "smoke ok",
    );
  });

  test.skipIf(onPath("bun") === undefined)("on Bun", () => {
    expect(run("bun", ["test/smoke/smoke.mjs"])).toContain("smoke ok (bun)");
  });

  test.skipIf(onPath("deno") === undefined)("on Deno", () => {
    expect(
      run("deno", ["run", "--allow-read", "test/smoke/smoke.mjs"]),
    ).toContain("smoke ok (deno)");
  });
});
