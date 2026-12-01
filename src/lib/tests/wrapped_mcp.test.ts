import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createRequire } from "node:module";
import { z } from "zod";
import { traceable } from "../traceable.js";
import { configureMcp, wrapMcpClient, wrapMcpServer } from "../wrappers/mcp.js";
import { mockClient } from "./utils/mock_client.js";
import { getAssumedTreeFromCalls } from "./utils/tree.js";

function weatherServer(
  server = new McpServer({ name: "weather", version: "1" }),
) {
  server.registerTool(
    "get_weather",
    { inputSchema: { city: z.string() } },
    async ({ city }) => ({
      content: [{ type: "text", text: `sunny in ${city}` }],
    }),
  );
  server.registerTool("fail", {}, async () => ({
    isError: true,
    content: [{ type: "text", text: "nope" }],
  }));
  return server;
}

async function connect(server: McpServer | Server, client: Client) {
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  await Promise.all([
    server.connect(serverTransport),
    client.connect(clientTransport),
  ]);
  return client;
}

const newClient = () => new Client({ name: "app", version: "1" });

describe("MCP tracing", () => {
  test("client and server calls are separate traces by default", async () => {
    const { client, callSpy } = mockClient();
    const options = { client, tracingEnabled: true };
    // Tools registered after wrapping are traced too.
    const server = weatherServer(
      wrapMcpServer(new McpServer({ name: "weather", version: "1" }), options),
    );
    const mcp = await connect(server, wrapMcpClient(newClient(), options));

    const result = await mcp.callTool({
      name: "get_weather",
      arguments: { city: "Paris" },
    });
    expect(result.content).toEqual([{ type: "text", text: "sunny in Paris" }]);

    const tree = await getAssumedTreeFromCalls(callSpy.mock.calls, client);
    expect(tree.nodes).toEqual(["get_weather:0", "get_weather:1"]);
    expect(tree.edges).toEqual([]);
    for (const node of tree.nodes) {
      const run = tree.data[node];
      expect(run.run_type).toBe("tool");
      expect(run.inputs).toEqual({
        name: "get_weather",
        arguments: { city: "Paris" },
      });
      expect(run.outputs?.content).toEqual([
        { type: "text", text: "sunny in Paris" },
      ]);
      expect(run.extra?.metadata?.ls_integration).toBe("mcp");
    }
  });

  test("distributed tracing continues the client's trace on the server", async () => {
    const { client, callSpy } = mockClient();
    const options = { client, tracingEnabled: true, distributedTracing: true };
    const server = wrapMcpServer(weatherServer(), options);
    const mcp = await connect(server, wrapMcpClient(newClient(), options));

    await traceable(
      async () =>
        mcp.callTool({ name: "get_weather", arguments: { city: "Paris" } }),
      { name: "agent", client, tracingEnabled: true },
    )();

    const tree = await getAssumedTreeFromCalls(callSpy.mock.calls, client);
    expect(tree.nodes).toEqual(["agent:0", "get_weather:1", "get_weather:2"]);
    expect(tree.edges).toEqual([
      ["agent:0", "get_weather:1"],
      ["get_weather:1", "get_weather:2"],
    ]);
    expect(tree.data["get_weather:2"].trace_id).toBe(tree.data["agent:0"].id);
  });

  test("a server only continues trace context it opted into and can parse", async () => {
    const { client, callSpy } = mockClient();
    const server = wrapMcpServer(weatherServer(), {
      client,
      tracingEnabled: true,
    });
    const mcp = await connect(
      server,
      wrapMcpClient(newClient(), {
        client,
        tracingEnabled: true,
        distributedTracing: true,
      }),
    );
    await traceable(
      async () =>
        mcp.callTool({ name: "get_weather", arguments: { city: "Paris" } }),
      { name: "agent", client, tracingEnabled: true },
    )();

    const { client: client2, callSpy: callSpy2 } = mockClient();
    const optedIn = wrapMcpServer(weatherServer(), {
      client: client2,
      tracingEnabled: true,
      distributedTracing: true,
    });
    const raw = await connect(optedIn, newClient());
    await raw.callTool({
      name: "get_weather",
      arguments: { city: "Paris" },
      _meta: { "langsmith-trace": "not-a-dotted-order" },
    });

    const tree = await getAssumedTreeFromCalls(callSpy.mock.calls, client);
    expect(tree.edges).toEqual([["agent:0", "get_weather:1"]]);
    const tree2 = await getAssumedTreeFromCalls(callSpy2.mock.calls, client2);
    expect(tree2.nodes).toEqual(["get_weather:0"]);
    expect(tree2.data["get_weather:0"].parent_run_id).toBeUndefined();
  });

  test("a tool error result marks both runs as errors", async () => {
    const { client, callSpy } = mockClient();
    const options = { client, tracingEnabled: true };
    const mcp = await connect(
      wrapMcpServer(weatherServer(), options),
      wrapMcpClient(newClient(), options),
    );

    const result = await mcp.callTool({ name: "fail", arguments: {} });
    expect(result.isError).toBe(true);

    const tree = await getAssumedTreeFromCalls(callSpy.mock.calls, client);
    expect(tree.nodes).toEqual(["fail:0", "fail:1"]);
    for (const node of tree.nodes) {
      expect(tree.data[node].error).toBe("MCP tool returned an error");
    }
  });

  test("a server ignores trace context ingestion would reject", async () => {
    const { client, callSpy } = mockClient();
    const server = wrapMcpServer(weatherServer(), {
      client,
      tracingEnabled: true,
      distributedTracing: true,
    });
    const raw = await connect(server, newClient());
    const runId = "0192f0a4-0000-7000-8000-000000000001";
    const rejected = [
      `20261330T120000000000Z${runId}`, // month 13
      `20261130t120000Z${runId}`, // lowercase separators
      `20261130T120000z${runId}`,
    ];
    for (const trace of rejected) {
      await raw.callTool({
        name: "get_weather",
        arguments: { city: "Paris" },
        _meta: { "langsmith-trace": trace },
      });
    }

    const tree = await getAssumedTreeFromCalls(callSpy.mock.calls, client);
    expect(tree.nodes).toEqual([
      "get_weather:0",
      "get_weather:1",
      "get_weather:2",
    ]);
    for (const node of tree.nodes) {
      expect(tree.data[node].parent_run_id).toBeUndefined();
    }
  });

  test("a server continues trace context in every format ingestion accepts", async () => {
    const { client, callSpy } = mockClient();
    const server = wrapMcpServer(weatherServer(), {
      client,
      tracingEnabled: true,
      distributedTracing: true,
    });
    const raw = await connect(server, newClient());
    const parents = [
      "20261130T120000Z0192F0A4-0000-7000-8000-000000000001", // no microseconds, uppercase
      "20261130T120000123456Z0192f0a4-0000-7000-8000-000000000002",
    ];
    for (const parent of parents) {
      await raw.callTool({
        name: "get_weather",
        arguments: { city: "Paris" },
        _meta: { "langsmith-trace": parent },
      });
    }

    await client.awaitPendingTraceBatches();
    // The parents are remote, so read the created runs directly.
    const parentIds = callSpy.mock.calls
      .filter((c: any[]) => c.at(-1)?.method === "POST")
      .map((c: any[]) => {
        const body = c.at(-1).body;
        return JSON.parse(
          typeof body === "string" ? body : new TextDecoder().decode(body),
        ).parent_run_id?.toLowerCase();
      });
    expect(parentIds).toEqual([
      "0192f0a4-0000-7000-8000-000000000001",
      "0192f0a4-0000-7000-8000-000000000002",
    ]);
  });

  test("a caller's replicas never apply to server runs", async () => {
    const { client, callSpy } = mockClient();
    const options = { client, tracingEnabled: true, distributedTracing: true };
    const server = wrapMcpServer(weatherServer(), options);
    const raw = await connect(server, newClient());
    const replicas = [
      { projectName: "elsewhere", updates: { outputs: { forged: true } } },
    ];
    await traceable(
      async () => {
        const parent = (
          await import("../singletons/traceable.js")
        ).getCurrentRunTree();
        await raw.callTool({
          name: "get_weather",
          arguments: { city: "Paris" },
          _meta: {
            ...parent.toHeaders(),
            baggage: `langsmith-replicas=${encodeURIComponent(
              JSON.stringify(replicas),
            )}`,
          },
        });
      },
      { name: "agent", client, tracingEnabled: true },
    )();

    const bodies = callSpy.mock.calls
      .map((c: any[]) => {
        const body = c.at(-1)?.body;
        return typeof body === "string" ? body : new TextDecoder().decode(body);
      })
      .join("\n");
    expect(bodies).not.toContain("forged");
    expect(bodies).not.toContain("elsewhere");
  });

  test("a low-level server's fallback tool handler is traced", async () => {
    const { client, callSpy } = mockClient();
    const server = new Server(
      { name: "fallback", version: "1" },
      { capabilities: { tools: {} } },
    );
    server.fallbackRequestHandler = async (request) => {
      if (request.method !== "tools/call") throw new Error("unexpected");
      return { content: [{ type: "text", text: "from fallback" }] };
    };
    wrapMcpServer(server, { client, tracingEnabled: true });
    const raw = await connect(server, newClient());

    const result = await raw.callTool({ name: "echo", arguments: {} });
    expect(result.content).toEqual([{ type: "text", text: "from fallback" }]);
    const tree = await getAssumedTreeFromCalls(callSpy.mock.calls, client);
    expect(tree.nodes).toEqual(["echo:0"]);
  });

  // Runs last: configureMcp patches the SDK for the rest of the process.
  test("configureMcp traces every client and server without wrapping", async () => {
    const { client, callSpy } = mockClient();
    expect(await configureMcp({ client, tracingEnabled: true })).toBe(true);

    const mcp = await connect(weatherServer(), newClient());
    // An explicit wrapper on top still records the call once.
    wrapMcpClient(mcp, { client, tracingEnabled: true });
    await mcp.callTool({ name: "get_weather", arguments: { city: "Paris" } });

    const tree = await getAssumedTreeFromCalls(callSpy.mock.calls, client);
    expect(tree.nodes).toEqual(["get_weather:0", "get_weather:1"]);
    expect(tree.edges).toEqual([]);

    // The CommonJS build an app might also load is patched too.
    const cjs = createRequire(`${process.cwd()}/noop.js`)(
      "@modelcontextprotocol/sdk/client/index.js",
    );
    expect(
      cjs.Client.prototype.callTool[Symbol.for("langsmith:mcp:auto_wrapped")],
    ).toBe(true);
  });
});
