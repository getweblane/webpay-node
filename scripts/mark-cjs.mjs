// The CommonJS build lives in a package of type "module": its folder is
// marked CommonJS, so Node and TypeScript read `dist/cjs/*.js` and `*.d.ts`
// as such.
import { writeFileSync } from "node:fs";

writeFileSync(
  new URL("../dist/cjs/package.json", import.meta.url),
  `${JSON.stringify({ type: "commonjs" })}\n`,
);
