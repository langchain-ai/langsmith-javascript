/**
 * `new Client().sandboxes` is the entry point for sandboxes, and the
 * deprecated `SandboxClient` is the same surface with its own constructor.
 */
import {
  jest,
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
} from "@jest/globals";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

const runWsStream = jest.fn<any>();
const reconnectWsStream = jest.fn<any>();

jest.unstable_mockModule("../sandbox/ws_execute.js", () => ({
  runWsStream,
  reconnectWsStream,
  WSStreamControl: class {},
  isWsAvailable: () => Promise.resolve(true),
  WS_OPEN_TIMEOUT: 30,
  WS_CONNECT_BUDGET: 120,
  connectDeadline: () => undefined,
  remainingBudget: () => undefined,
  openTimeoutFor: () => 30,
}));

const { Sandboxes } = await import("../sandbox/client.js");
const { SandboxClient } = await import("../sandbox/legacy_client.js");
const { Client } = await import("../client.js");
const { Sandbox } = await import("../sandbox/sandbox.js");
const { Boxes } = await import("../../resources/sandboxes/boxes.js");
const { Sandboxes: GeneratedSandboxes } =
  await import("../../resources/sandboxes/sandboxes.js");
type GeneratedSandboxesType = InstanceType<typeof GeneratedSandboxes>;
const { _resetWarnedMessages } = await import("../utils/warn.js");

const API = "https://ls.example.com";
const SANDBOX_API = `${API}/api/v2/sandboxes`;
const BOX = {
  name: "box",
  id: "0190a1b2-0000-7000-8000-000000000001",
  dataplane_url: "https://box-1.dataplane.example.net",
  status: "ready",
};

type Seen = { url: string; headers: Headers };

const RESUME = `${BOX.dataplane_url}/execute/stream/resume`;

const STARTED = 'event: started\ndata: {"command_id":"cmd-1","pid":7}\n\n';
const EXIT = 'event: exit\ndata: {"exit_code":0}\n\n';

/** An exec stream that reattaches to the command and sees it exit. */
function execStream(body = STARTED + EXIT): Response {
  return new Response(body, {
    headers: { "Content-Type": "text/event-stream" },
  });
}

describe("client.sandboxes", () => {
  const originalEnv = process.env;
  const originalFetch = globalThis.fetch;
  let tempDir: string;
  let seen: Seen[];
  // Exec stream bodies to answer with, in turn, before the default.
  let execReplies: string[];
  let renewals: number;

  const keyClient = () =>
    new Client({
      apiUrl: API,
      apiKey: "client-key",
      workspaceId: "workspace-1",
      autoBatchTracing: false,
    });

  function signIn(expiresInSeconds: number) {
    fs.writeFileSync(
      process.env.LANGSMITH_CONFIG_FILE as string,
      JSON.stringify({
        current_profile: "dev",
        profiles: {
          dev: {
            api_url: API,
            workspace_id: "workspace-1",
            oauth: {
              access_token: "token-0",
              refresh_token: "refresh-0",
              expires_at: new Date(
                Date.now() + expiresInSeconds * 1000,
              ).toISOString(),
            },
          },
        },
      }),
    );
  }

  beforeEach(() => {
    process.env = { ...originalEnv };
    for (const name of ["API_KEY", "ENDPOINT", "WORKSPACE_ID", "PROFILE"]) {
      delete process.env[`LANGSMITH_${name}`];
      delete process.env[`LANGCHAIN_${name}`];
    }
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "langsmith-sandboxes-"));
    // Never the developer's own profile.
    process.env.LANGSMITH_CONFIG_FILE = path.join(tempDir, "config.json");
    seen = [];
    execReplies = [];
    renewals = 0;
    runWsStream.mockReset();
    reconnectWsStream.mockReset();
    _resetWarnedMessages();
    globalThis.fetch = jest.fn(async (input: any, init?: any) => {
      const url = typeof input === "string" ? input : (input.url ?? `${input}`);
      const json = (body: unknown, status = 200) =>
        new Response(JSON.stringify(body), {
          status,
          headers: { "Content-Type": "application/json" },
        });
      if (url.includes("/.well-known/")) return json({}, 404);
      if (url.endsWith("/info")) return json({ version: "0.16.99" });
      if (url.endsWith("/oauth/token")) {
        // Each renewed token is already due for the next renewal.
        renewals += 1;
        return json({
          access_token: `token-${renewals}`,
          refresh_token: `refresh-${renewals}`,
          expires_in: 1,
        });
      }
      seen.push({
        url,
        headers: new Headers(init?.headers ?? input.headers),
      });
      if (url.endsWith("/boxes/box")) return json(BOX);
      if (url.includes("/execute/stream/")) {
        return execStream(execReplies.shift());
      }
      return json({ sandboxes: [BOX] });
    }) as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    fs.rmSync(tempDir, { recursive: true, force: true });
    process.env = originalEnv;
    jest.restoreAllMocks();
  });

  it("is the sandbox surface of the client, with its key and workspace", async () => {
    const client = keyClient();

    const listed = await client.sandboxes.listSandboxes();

    expect(client.sandboxes).toBeInstanceOf(Sandboxes);
    expect(client.sandboxes).not.toBeInstanceOf(SandboxClient);
    expect(client.sandboxes).toBe(client.sandboxes);
    expect(listed[0]).toBeInstanceOf(Sandbox);
    expect(seen[0].url).toBe(`${SANDBOX_API}/boxes`);
    expect(seen[0].headers.get("x-api-key")).toBe("client-key");
    expect(seen[0].headers.get("x-tenant-id")).toBe("workspace-1");
  });

  it("keeps the generated sandbox resources", async () => {
    const client = keyClient();

    await client.sandboxes.retrieveUsage();

    expect(client.sandboxes.boxes).toBeInstanceOf(Boxes);
    expect(client.sandboxes.snapshots).toBeDefined();
    expect(client.sandboxes.volumes).toBeDefined();
    expect(client.sandboxes.registries).toBeDefined();
    const usage = seen.find((request) => request.url.endsWith("/usage"));
    expect(usage?.url).toBe(`${SANDBOX_API}/usage`);
    expect(usage?.headers.get("x-api-key")).toBe("client-key");
  });

  it("is the generated sandboxes resource, with the methods added", () => {
    const client = keyClient();

    // Checked by the compiler: the getter stays assignable to the generated type.
    const generated: GeneratedSandboxesType = client.sandboxes;
    const shim: GeneratedSandboxesType = new SandboxClient({ apiKey: "k" });

    expect(generated).toBeInstanceOf(GeneratedSandboxes);
    expect(shim).toBeInstanceOf(GeneratedSandboxes);
    expect(Object.getOwnPropertyNames(Sandboxes.prototype)).not.toContain(
      "boxes",
    );
  });

  it("follows the client when its headers change", async () => {
    const client = keyClient();
    const { sandboxes } = client;

    client.headers = { "X-Extra": "1" };
    await sandboxes.retrieveUsage();

    const usage = seen.find((request) => request.url.endsWith("/usage"));
    expect(usage?.headers.get("x-extra")).toBe("1");
  });

  it("sends credentials the caller put in the client's headers", async () => {
    const client = new Client({
      apiUrl: API,
      autoBatchTracing: false,
      headers: { Authorization: "Bearer caller-token" },
      fetchOptions: { headers: { "X-Tenant-Id": "workspace-2" } },
    });

    const sandbox = await client.sandboxes.getSandbox("box");
    await (
      await sandbox.reconnect("cmd-1")
    ).result;

    for (const url of [`${SANDBOX_API}/boxes/box`, RESUME]) {
      const request = seen.find((r) => r.url === url);
      expect(request?.headers.get("authorization")).toBe("Bearer caller-token");
      expect(request?.headers.get("x-tenant-id")).toBe("workspace-2");
    }
    expect(reconnectWsStream).not.toHaveBeenCalled();
  });

  it("keeps its own key over a caller header when running commands", async () => {
    const client = new Client({
      apiUrl: API,
      apiKey: "client-key",
      workspaceId: "workspace-1",
      autoBatchTracing: false,
      headers: {
        "x-api-key": "caller-key",
        "X-Tenant-Id": "workspace-2",
        "X-Extra": "1",
      },
    });

    const sandbox = await client.sandboxes.getSandbox("box");
    await (
      await sandbox.reconnect("cmd-1")
    ).result;

    const resume = seen.find((r) => r.url === RESUME);
    expect(resume?.headers.get("x-api-key")).toBe("client-key");
    expect(resume?.headers.get("x-tenant-id")).toBe("workspace-1");
  });

  it("reads a profile's token for every request", async () => {
    signIn(-5);
    const client = new Client({ autoBatchTracing: false });

    const sandbox = await client.sandboxes.getSandbox("box");
    await (
      await sandbox.reconnect("cmd-1")
    ).result;
    await (
      await sandbox.reconnect("cmd-1")
    ).result;

    const request = seen.find((r) => r.url.endsWith("/boxes/box"));
    const sent = [
      request?.headers.get("authorization"),
      ...seen
        .filter((r) => r.url === RESUME)
        .map((r) => r.headers.get("authorization")),
    ];
    expect(sent).toHaveLength(3);
    expect(new Set(sent).size).toBe(3);
    for (const value of sent) expect(value).toMatch(/^Bearer token-[1-9]/);
    expect(request?.headers.get("x-tenant-id")).toBe("workspace-1");
    expect(seen.every((r) => !r.headers.has("x-api-key"))).toBe(true);
  });

  it("runs commands over SSE, never the WebSocket", async () => {
    const sandbox = await keyClient().sandboxes.getSandbox("box");

    const result = await sandbox.run("true");

    expect(result.exit_code).toBe(0);
    const start = seen.find((r) => r.url.endsWith("/execute/stream/start"));
    expect(start?.headers.get("x-api-key")).toBe("client-key");
    expect(start?.headers.get("x-tenant-id")).toBe("workspace-1");
    expect(runWsStream).not.toHaveBeenCalled();
  });

  it("keeps the result of a command whose output loop broke early", async () => {
    const stdout = (offset: number, text: string) =>
      `event: stdout\ndata: ${JSON.stringify({
        offset,
        data: Buffer.from(text).toString("base64"),
      })}\n\n`;
    execReplies.push(
      STARTED + stdout(0, "Ready\n") + stdout(6, "more"),
      STARTED + stdout(6, "more") + EXIT,
    );
    const sandbox = await keyClient().sandboxes.getSandbox("box");
    const handle = await sandbox.run("serve", {
      wait: false,
      commandId: "cmd-1",
    });

    for await (const chunk of handle) {
      if (chunk.data.includes("Ready")) break;
    }
    const result = await handle.result;

    expect(result).toEqual({ stdout: "Ready\nmore", stderr: "", exit_code: 0 });
    const resume = seen.find((r) => r.url === RESUME);
    expect(resume).toBeDefined();
  });

  it("refuses a PTY, which only the exec WebSocket has", async () => {
    const sandbox = await keyClient().sandboxes.getSandbox("box");

    await expect(sandbox.run("bash", { pty: true })).rejects.toThrow(
      /SandboxClient/,
    );
  });

  it("takes no exec transport", () => {
    // @ts-expect-error Only the deprecated SandboxClient chooses one.
    new Sandboxes({ client: keyClient(), execTransport: "websocket" });
  });

  describe("the deprecated SandboxClient", () => {
    it("warns once and names the replacement", () => {
      const emitWarning = jest
        .spyOn(process, "emitWarning")
        .mockImplementation(() => {});

      const first = new SandboxClient({ apiKey: "the-key" });
      new SandboxClient({ apiKey: "the-key" });

      expect(emitWarning).toHaveBeenCalledTimes(1);
      expect(String(emitWarning.mock.calls[0][0])).toContain(
        "client.sandboxes",
      );
      expect(emitWarning.mock.calls[0][1]).toEqual({
        type: "DeprecationWarning",
        code: "LANGSMITH_DEPRECATED_SANDBOX_CLIENT",
      });
      expect(first).toBeInstanceOf(Sandboxes);
      expect(String(first)).toContain("LangSmithSandboxClient");
    });

    it("runs commands over the exec WebSocket by default", async () => {
      jest.spyOn(process, "emitWarning").mockImplementation(() => {});
      runWsStream.mockImplementation(() => [
        (async function* () {
          yield { type: "started", command_id: "cmd-1" };
          yield { type: "exit", exit_code: 0 };
        })(),
        null,
      ]);
      const sandbox = await new SandboxClient({
        apiEndpoint: SANDBOX_API,
        apiKey: "the-key",
      }).getSandbox("box");

      await sandbox.run("true");

      expect(runWsStream).toHaveBeenCalledTimes(1);
      expect(seen.some((r) => r.url.includes("/execute/stream/"))).toBe(false);
    });

    it("runs commands over SSE when asked", async () => {
      jest.spyOn(process, "emitWarning").mockImplementation(() => {});
      const sandbox = await new SandboxClient({
        apiEndpoint: SANDBOX_API,
        apiKey: "the-key",
        execTransport: "sse",
      }).getSandbox("box");

      const result = await sandbox.run("true");

      expect(result.exit_code).toBe(0);
      const start = seen.find((r) => r.url.endsWith("/execute/stream/start"));
      expect(start?.headers.get("x-api-key")).toBe("the-key");
      expect(runWsStream).not.toHaveBeenCalled();
    });

    it("rejects an unknown exec transport", () => {
      jest.spyOn(process, "emitWarning").mockImplementation(() => {});
      expect(
        () =>
          new SandboxClient({
            apiKey: "the-key",
            execTransport: "grpc" as "sse",
          }),
      ).toThrow(/execTransport/);
    });

    it("is not what client.sandboxes warns about", async () => {
      const emitWarning = jest
        .spyOn(process, "emitWarning")
        .mockImplementation(() => {});

      await keyClient().sandboxes.listSandboxes();
      new Sandboxes({ client: keyClient(), maxRetries: 0 });

      expect(emitWarning).not.toHaveBeenCalled();
    });
  });
});
