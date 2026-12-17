import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { nodeFsPromisesModule, nodePathModule } from "../utils/fs.browser.js";

const sandboxDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "sandbox",
);

// The main entry point loads the sandbox module, so a bundler for the browser
// reads every file in it. One `node:` import there, even a dynamic one, fails
// that build (langsmith 0.16.0 did).
test("the sandbox module has no node: imports", () => {
  const offenders = readdirSync(sandboxDir)
    .filter((name) => name.endsWith(".ts"))
    .filter((name) =>
      /(from\s+|import\(\s*|require\(\s*)["']node:/.test(
        readFileSync(path.join(sandboxDir, name), "utf8"),
      ),
    );

  expect(offenders).toEqual([]);
});

test("the browser stubs for Node modules say what is missing", () => {
  expect(() => nodeFsPromisesModule.readFile).toThrow(
    "node:fs/promises.readFile needs Node.js",
  );
  expect(() => nodePathModule.resolve).toThrow(
    "node:path.resolve needs Node.js",
  );
});
