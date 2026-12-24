import { expect, jest, test } from "@jest/globals";

const loadWs = jest.fn(() => ({ default: class {} }));
jest.unstable_mockModule("ws", loadWs);

// Bundlers resolve every import the main client reaches, so reaching the
// optional `ws` package fails the build of an app that did not install it.
test("only the deprecated SandboxClient loads ws", async () => {
  const { Client } = await import("../client.js");
  void new Client({ apiKey: "test-key", autoBatchTracing: false }).sandboxes;
  await new Promise((resolve) => setImmediate(resolve));
  expect(loadWs).not.toHaveBeenCalled();

  await import("../sandbox/legacy_client.js");
  const { isWsAvailable } = await import("../sandbox/ws_execute.js");
  expect(await isWsAvailable()).toBe(true);
  expect(loadWs).toHaveBeenCalledTimes(1);
});
