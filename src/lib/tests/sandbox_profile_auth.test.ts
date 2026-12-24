/**
 * The sandbox client works through a LangSmith `Client` and, without an API
 * key, signs in as it does.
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
import type { WsMessage } from "../sandbox/types.js";
import { LangSmithSandboxRetryableConnectionError } from "../sandbox/errors.js";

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

const { SandboxClient } = await import("../sandbox/legacy_client.js");
const { Client } = await import("../client.js");
const { Sandbox } = await import("../sandbox/sandbox.js");

const PROFILE_API = "https://profile.example.com";
const SANDBOX_API = `${PROFILE_API}/api/v2/sandboxes`;
const DATAPLANE = "https://box-1.dataplane.example.net";
const BOX = {
  name: "box",
  id: "0190a1b2-0000-7000-8000-000000000001",
  dataplane_url: DATAPLANE,
  status: "ready",
};

type Seen = { url: string; headers: Headers };

function expiry(seconds: number): string {
  return new Date(Date.now() + seconds * 1000).toISOString();
}

function stream(messages: WsMessage[]): AsyncIterableIterator<WsMessage> {
  let i = 0;
  return {
    next: async () =>
      i < messages.length
        ? { value: messages[i++], done: false }
        : { value: undefined as never, done: true },
    [Symbol.asyncIterator]() {
      return this;
    },
  };
}

function failingStream(err: Error): AsyncIterableIterator<WsMessage> {
  return {
    next: async () => {
      throw err;
    },
    [Symbol.asyncIterator]() {
      return this;
    },
  };
}

describe("sandbox client auth", () => {
  const originalEnv = process.env;
  const originalFetch = globalThis.fetch;
  let tempDir: string;
  let configPath: string;
  let seen: Seen[];
  let renewals: string[];

  function writeProfile(profile: Record<string, unknown>) {
    fs.writeFileSync(
      configPath,
      JSON.stringify({
        current_profile: "dev",
        profiles: { dev: { api_url: PROFILE_API, ...profile } },
      }),
    );
  }

  function oauth(accessToken: string, expiresIn: number) {
    return {
      access_token: accessToken,
      refresh_token: "refresh-0",
      expires_at: expiry(expiresIn),
    };
  }

  beforeEach(() => {
    process.env = { ...originalEnv };
    for (const name of ["API_KEY", "ENDPOINT", "WORKSPACE_ID", "PROFILE"]) {
      delete process.env[`LANGSMITH_${name}`];
      delete process.env[`LANGCHAIN_${name}`];
    }
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "langsmith-sandbox-auth-"));
    configPath = path.join(tempDir, "config.json");
    process.env.LANGSMITH_CONFIG_FILE = configPath;
    writeProfile({
      workspace_id: "workspace-1",
      oauth: oauth("token-0", 3600),
    });
    seen = [];
    renewals = [];
    runWsStream.mockReset();
    reconnectWsStream.mockReset();
    globalThis.fetch = jest.fn(async (input: any, init?: any) => {
      const url = String(input);
      const json = (body: unknown, status = 200) =>
        new Response(JSON.stringify(body), {
          status,
          headers: { "Content-Type": "application/json" },
        });
      if (url.includes("/.well-known/")) return json({}, 404);
      if (url.endsWith("/oauth/token")) {
        // Each renewed token is already due for the next renewal.
        renewals.push(
          String(new URLSearchParams(init.body).get("refresh_token")),
        );
        const n = renewals.length;
        return json({
          access_token: `token-${n}`,
          refresh_token: `refresh-${n}`,
          expires_in: 1,
        });
      }
      seen.push({ url, headers: new Headers(init?.headers) });
      if (url.endsWith("/boxes/box")) return json(BOX);
      if (url.includes("/download")) return new Response("a");
      return json({ sandboxes: [BOX], registries: [] });
    }) as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    fs.rmSync(tempDir, { recursive: true, force: true });
    process.env = originalEnv;
    jest.restoreAllMocks();
  });

  const authOf = (request: Seen) => [
    request.headers.get("authorization"),
    request.headers.get("x-api-key"),
  ];

  it.each(["argument", "environment"])(
    "an API key from the %s wins over the profile",
    async (keyFrom) => {
      if (keyFrom === "environment") process.env.LANGSMITH_API_KEY = "the-key";
      const client = new SandboxClient({
        apiEndpoint: SANDBOX_API,
        ...(keyFrom === "argument" ? { apiKey: "the-key" } : {}),
      });
      await client.listSandboxes();

      expect(authOf(seen[0])).toEqual([null, "the-key"]);
      expect(seen[0].headers.has("x-tenant-id")).toBe(false);
    },
  );

  it("uses the profile, and its endpoint, without a key", async () => {
    const client = new SandboxClient();
    await client.listSandboxes();
    await client.registries.list();

    expect(seen.map((r) => r.url)).toEqual([
      `${SANDBOX_API}/boxes`,
      `${SANDBOX_API}/registries`,
    ]);
    for (const request of seen) {
      expect(authOf(request)).toEqual(["Bearer token-0", null]);
      expect(request.headers.get("x-tenant-id")).toBe("workspace-1");
    }
  });

  it("uses a profile API key without a key", async () => {
    writeProfile({ api_key: "profile-key" });
    await new SandboxClient().listSandboxes();

    expect(authOf(seen[0])).toEqual([null, "profile-key"]);
  });

  it("keeps the caller's own auth", async () => {
    await new SandboxClient({
      apiEndpoint: SANDBOX_API,
      headers: { "X-Service-Key": "svc" },
    }).listSandboxes();

    expect(authOf(seen[0])).toEqual([null, null]);
    expect(seen[0].headers.get("x-service-key")).toBe("svc");
  });

  it.each(["argument", "environment"])(
    "refuses the profile for another endpoint set by the %s",
    async (pointedBy) => {
      const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
      if (pointedBy === "environment") {
        process.env.LANGSMITH_ENDPOINT = "https://elsewhere.example.org";
      }
      const client = new SandboxClient(
        pointedBy === "argument"
          ? { apiEndpoint: "https://elsewhere.example.org/api/v2/sandboxes" }
          : {},
      );
      await client.listSandboxes();

      expect(new URL(seen[0].url).host).toBe("elsewhere.example.org");
      expect(authOf(seen[0])).toEqual([null, null]);
      expect(seen[0].headers.has("x-tenant-id")).toBe(false);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0][0])).not.toContain("token-0");
    },
  );

  it("reaches only the data planes its control plane returned", async () => {
    const client = new SandboxClient();
    const sandbox = await client.getSandbox("box");
    await sandbox.read("/tmp/a");
    // A sandbox the control plane did not return, on a host of the caller's choosing.
    const mine = new Sandbox(
      { ...BOX, dataplane_url: "https://other.example.org" } as never,
      client,
    );
    await mine.read("/tmp/a");

    const [, returned, chosen] = seen;
    expect(new URL(returned.url).host).toBe("box-1.dataplane.example.net");
    expect(authOf(returned)).toEqual(["Bearer token-0", null]);
    expect(new URL(chosen.url).host).toBe("other.example.org");
    expect(authOf(chosen)).toEqual([null, null]);
    expect(chosen.headers.has("x-tenant-id")).toBe(false);
  });

  it("reads the token for every request", async () => {
    writeProfile({ oauth: oauth("token-0", -5) });
    const client = new SandboxClient();
    const sandbox = await client.getSandbox("box");
    await sandbox.read("/tmp/a");

    expect(seen.map((r) => r.headers.get("authorization"))).toEqual([
      "Bearer token-1",
      "Bearer token-2",
    ]);
    // Each renewal spent the refresh token the one before it stored.
    expect(renewals).toEqual(["refresh-0", "refresh-1"]);
    const stored = JSON.parse(fs.readFileSync(configPath, "utf8"));
    expect(stored.profiles.dev.oauth.refresh_token).toBe("refresh-2");
  });

  it("reads the token for every WebSocket handshake, retries included", async () => {
    writeProfile({ workspace_id: "workspace-1", oauth: oauth("token-0", -5) });
    const client = new SandboxClient({ headers: { "X-Extra": "1" } });
    const sandbox = await client.getSandbox("box");
    runWsStream
      .mockImplementationOnce(() => [
        failingStream(new LangSmithSandboxRetryableConnectionError("busy", 0)),
        null,
      ])
      .mockImplementationOnce((...args: unknown[]) => {
        const opts = args[3] as { commandId: string };
        return [
          stream([
            { type: "started", command_id: opts.commandId, pid: 1 },
            { type: "exit", exit_code: 0 },
          ] as WsMessage[]),
          null,
        ];
      });

    reconnectWsStream.mockImplementation(() => [stream([]), null]);

    // The first handshake fails before the command starts, so run() connects again.
    await sandbox.run("true");
    await sandbox.reconnect("cmd-1");

    const handshakes = [
      ...runWsStream.mock.calls.map((call) => call[3]),
      ...reconnectWsStream.mock.calls.map((call) => call[3]),
    ] as { headers: Record<string, string> }[];
    // token-1 went to getSandbox.
    expect(handshakes.map((h) => h.headers.Authorization)).toEqual([
      "Bearer token-2",
      "Bearer token-3",
      "Bearer token-4",
    ]);
    expect(runWsStream).toHaveBeenCalledTimes(2);
    expect(runWsStream.mock.calls.every((call) => call[1] === undefined)).toBe(
      true,
    );
    expect(handshakes[0].headers["X-Tenant-Id"]).toBe("workspace-1");
    expect(handshakes[0].headers["X-Extra"]).toBe("1");
  });

  describe("with a passed client", () => {
    const mainClient = (overrides: Record<string, unknown> = {}) =>
      new Client({
        apiUrl: PROFILE_API,
        apiKey: "client-key",
        workspaceId: "workspace-1",
        autoBatchTracing: false,
        ...overrides,
      });

    it("takes the endpoint, workspace and credentials from it", async () => {
      await new SandboxClient({ client: mainClient() }).listSandboxes();

      expect(seen[0].url).toBe(`${SANDBOX_API}/boxes`);
      expect(authOf(seen[0])).toEqual([null, "client-key"]);
      expect(seen[0].headers.get("x-tenant-id")).toBe("workspace-1");
    });

    it("sends requests with its fetch implementation", async () => {
      const calls: string[] = [];
      const fetchImplementation = (async (input: any) => {
        calls.push(String(input));
        return new Response(JSON.stringify({ sandboxes: [] }), {
          headers: { "Content-Type": "application/json" },
        });
      }) as typeof fetch;

      await new SandboxClient({
        client: mainClient({ fetchImplementation }),
      }).listSandboxes();

      expect(calls).toEqual([`${SANDBOX_API}/boxes`]);
      expect(seen).toEqual([]);
    });

    it("an API key wins over it", async () => {
      await new SandboxClient({
        client: mainClient(),
        apiKey: "the-key",
      }).listSandboxes();

      expect(seen[0].url).toBe(`${SANDBOX_API}/boxes`);
      expect(authOf(seen[0])).toEqual([null, "the-key"]);
      expect(seen[0].headers.has("x-tenant-id")).toBe(false);
    });

    it("keeps its credentials on its own deployment", async () => {
      const warn = jest.spyOn(console, "warn").mockImplementation(() => {});

      await new SandboxClient({
        client: mainClient(),
        apiEndpoint: "https://elsewhere.example.org/api/v2/sandboxes",
      }).listSandboxes();

      expect(authOf(seen[0])).toEqual([null, null]);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0][0])).not.toContain("client-key");
    });

    it("signs the WebSocket handshake with its credentials", async () => {
      const sandbox = await new SandboxClient({
        client: mainClient(),
      }).getSandbox("box");
      reconnectWsStream.mockImplementation(() => [stream([]), null]);

      await sandbox.reconnect("cmd-1");

      const { headers } = reconnectWsStream.mock.calls[0][3] as {
        headers: Record<string, string>;
      };
      expect(headers["X-Api-Key"]).toBe("client-key");
      expect(headers["X-Tenant-Id"]).toBe("workspace-1");
    });
  });
});
