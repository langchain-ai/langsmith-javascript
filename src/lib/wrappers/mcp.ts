import { isRunTree, RunTree, type RunTreeConfig } from "../run_trees.js";
import { traceable, ROOT } from "../traceable.js";
import { getCurrentRunTree } from "../singletons/traceable.js";

/**
 * Tracing for the official MCP TypeScript SDK (`@modelcontextprotocol/sdk`).
 *
 * Mirrors `langsmith.integrations.mcp` in the Python SDK.
 */

const WRAPPED = Symbol.for("langsmith:mcp:wrapped");
const AUTO_WRAPPED = Symbol.for("langsmith:mcp:auto_wrapped");
const ORIGINAL = Symbol.for("langsmith:mcp:original");
const SERVER_STATE = Symbol.for("langsmith:mcp:server_state");
const TOOL_ERROR = "MCP tool returned an error";
const METADATA = { ls_integration: "mcp" };
// The only _meta keys read from a client, as RunTree.toHeaders() writes them.
const TRACE_HEADER = "langsmith-trace";
// One dotted-order segment as ingestion accepts it: a UTC timestamp, with or
// without microseconds, then a run id in either case. T and Z stay uppercase.
const DOTTED_ORDER_SEGMENT =
  /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(?:\d{6})?Z[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

let autoDistributedTracing = false;
let autoConfig: WrapMcpOptions = {};

export type WrapMcpOptions = Partial<
  Omit<RunTreeConfig, "name" | "run_type" | "inputs" | "outputs">
> & {
  /**
   * Client: send the run's trace context to the server in `params._meta`, so a
   * server wrapped with `distributedTracing: true` continues the same trace.
   * The context includes the project, tags and metadata, so only turn it on
   * for servers you own.
   *
   * Server: continue the caller's trace when `_meta` carries LangSmith trace
   * context. Off by default, so a client can't place the server's runs in
   * another trace or project.
   */
  distributedTracing?: boolean;
};

type CallToolParams = {
  name: string;
  arguments?: Record<string, unknown>;
  _meta?: Record<string, unknown>;
  [key: string]: unknown;
};

type McpClientLike = {
  callTool(params: CallToolParams, ...rest: any[]): Promise<any>;
};

type RequestHandler = (
  request: { method: string; params?: any },
  extra: any,
) => Promise<any>;

type ServerState = {
  // undefined: installed by configureMcp, so its setting applies.
  distributedTracing: boolean | undefined;
  config: WrapMcpOptions;
};

function splitOptions(options: WrapMcpOptions) {
  const { distributedTracing, ...config } = options;
  return { distributedTracing, config };
}

function markToolError(result: any) {
  if (result?.isError !== true) return;
  const runTree = getCurrentRunTree(true);
  if (isRunTree(runTree)) runTree.error = TOOL_ERROR;
}

function tracedCallTool(
  send: (params: CallToolParams) => Promise<any>,
  params: CallToolParams,
  distributedTracing: boolean,
  config: WrapMcpOptions,
): Promise<any> {
  const name = typeof params?.name === "string" ? params.name : "tools/call";
  const call = traceable(
    async (_inputs: Record<string, unknown>) => {
      let sent = params;
      const runTree = getCurrentRunTree(true);
      if (distributedTracing && isRunTree(runTree)) {
        sent = {
          ...params,
          _meta: { ...params._meta, ...runTree.toHeaders() },
        };
      }
      const result = await send(sent);
      markToolError(result);
      return result;
    },
    {
      ...config,
      name,
      run_type: "tool",
      metadata: { ...config.metadata, ...METADATA },
    },
  );
  return call({ name, arguments: params?.arguments ?? {} });
}

/**
 * Trace each tool call an MCP client makes.
 *
 * Each `callTool` becomes a `tool` run, nested under the current trace when
 * there is one. The client is changed in place and returned.
 *
 * @example
 * ```ts
 * import { Client } from "@modelcontextprotocol/sdk/client/index.js";
 * import { wrapMcpClient } from "langsmith/wrappers/mcp";
 *
 * const client = wrapMcpClient(new Client({ name: "app", version: "1.0.0" }), {
 *   distributedTracing: true,
 * });
 * await client.callTool({ name: "get_weather", arguments: { city: "Paris" } });
 * ```
 */
export function wrapMcpClient<T extends McpClientLike>(
  client: T,
  options: WrapMcpOptions = {},
): T {
  const own = Object.prototype.hasOwnProperty.call(client, "callTool")
    ? (client as any).callTool
    : undefined;
  if (own?.[WRAPPED]) return client;
  // Skip configureMcp's patch, so the call is traced once with these options.
  const current = (client as any).callTool;
  const original: McpClientLike["callTool"] = current[ORIGINAL] ?? current;
  const { distributedTracing, config } = splitOptions(options);
  const callTool = function (params: CallToolParams, ...rest: any[]) {
    return tracedCallTool(
      (sent) => original.call(client, sent, ...rest),
      params,
      distributedTracing ?? false,
      config,
    );
  };
  (callTool as any)[WRAPPED] = true;
  (client as any).callTool = callTool;
  return client;
}

/**
 * Trace each tool an MCP server runs.
 *
 * Accepts an `McpServer` or a low-level `Server`. Each `tools/call` becomes a
 * `tool` run with the tool's arguments as inputs and its result as outputs.
 * Tools registered before or after this call are traced. On a stateful
 * transport, a run that starts its own trace gets a `thread_id` derived from
 * the session, so a session's calls group into one thread. The server is
 * changed in place and returned.
 *
 * @example
 * ```ts
 * import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
 * import { wrapMcpServer } from "langsmith/wrappers/mcp";
 *
 * const server = wrapMcpServer(new McpServer({ name: "weather", version: "1.0.0" }));
 * ```
 */
export function wrapMcpServer<T extends object>(
  server: T,
  options: WrapMcpOptions = {},
): T {
  const protocol = (server as any)?.server ?? server;
  if (!requestHandlers(protocol)) {
    throw new TypeError(
      "wrapMcpServer expects an McpServer or Server from @modelcontextprotocol/sdk",
    );
  }
  const { distributedTracing, config } = splitOptions(options);
  installServerTracing(protocol, distributedTracing ?? false, config);
  return server;
}

function requestHandlers(
  protocol: any,
): Map<string, RequestHandler> | undefined {
  const handlers = protocol?._requestHandlers;
  return handlers instanceof Map ? handlers : undefined;
}

function installServerTracing(
  protocol: any,
  distributedTracing: boolean | undefined,
  config: WrapMcpOptions,
) {
  const handlers = requestHandlers(protocol);
  if (!handlers) return;
  const existing: ServerState | undefined = (handlers as any)[SERVER_STATE];
  if (existing) {
    // An explicit wrapMcpServer setting outranks configureMcp's.
    if (
      existing.distributedTracing === undefined &&
      distributedTracing !== undefined
    ) {
      existing.distributedTracing = distributedTracing;
      existing.config = config;
    }
    return;
  }
  const state: ServerState = { distributedTracing, config };
  (handlers as any)[SERVER_STATE] = state;
  const set = handlers.set;
  handlers.set = function (method: string, handler: RequestHandler) {
    return set.call(
      this,
      method,
      method === "tools/call" ? traceServerHandler(handler, state) : handler,
    );
  };
  const toolsCall = handlers.get("tools/call");
  if (toolsCall) handlers.set("tools/call", toolsCall);

  // A low-level server can answer tools/call from its fallback handler.
  const traceFallback = (fallback: RequestHandler | undefined) => {
    if (typeof fallback !== "function") return fallback;
    const traced = traceServerHandler(fallback, state);
    return (request: any, extra: any) =>
      request?.method === "tools/call"
        ? traced(request, extra)
        : fallback(request, extra);
  };
  let fallback = traceFallback(protocol.fallbackRequestHandler);
  Object.defineProperty(protocol, "fallbackRequestHandler", {
    configurable: true,
    enumerable: true,
    get: () => fallback,
    set: (handler: RequestHandler | undefined) => {
      fallback = traceFallback(handler);
    },
  });
}

function traceServerHandler(
  handler: RequestHandler,
  state: ServerState,
): RequestHandler {
  return async (request, extra) => {
    const params = request?.params ?? {};
    const name = typeof params.name === "string" ? params.name : "tools/call";
    const args =
      params.arguments &&
      typeof params.arguments === "object" &&
      !Array.isArray(params.arguments)
        ? params.arguments
        : {};
    const distributedTracing =
      state.distributedTracing ?? autoDistributedTracing;
    const config =
      state.distributedTracing === undefined ? autoConfig : state.config;
    const parent = distributedTracing
      ? traceParent(params._meta, config)
      : undefined;
    const threadId = parent
      ? undefined
      : await sessionThreadId(extra?.sessionId);
    const run = traceable(
      async (_runTree: unknown, _inputs: Record<string, unknown>) => {
        const result = await handler(request, extra);
        markToolError(result);
        return result;
      },
      {
        ...config,
        name,
        run_type: "tool",
        metadata: {
          ...config.metadata,
          ...METADATA,
          ...(threadId ? { thread_id: threadId } : {}),
        },
        // In OpenTelemetry mode, don't nest under the ambient span either.
        extra: { ...config.extra, ls_otel_root: true },
      },
    );
    // The parent comes only from the request, never the ambient context: an
    // in-process transport can leak the client's context into the handler.
    return (run as any)(parent ?? ROOT, { name, arguments: args });
  };
}

/** Whether a dotted order is one ingestion accepts: real timestamps and run ids. */
function validDottedOrder(value: string): boolean {
  return value.split(".").every((segment) => {
    const m = DOTTED_ORDER_SEGMENT.exec(segment);
    if (!m) return false;
    const [year, month, day, hour, minute, second] = m.slice(1, 7).map(Number);
    const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day &&
      date.getUTCHours() === hour &&
      date.getUTCMinutes() === minute &&
      date.getUTCSeconds() === second
    );
  });
}

/**
 * The parent run a client sent in `_meta`, if any. It is client input, so
 * context that doesn't parse is ignored and the call starts a new trace.
 */
function traceParent(
  meta: unknown,
  config: WrapMcpOptions,
): RunTree | undefined {
  if (!meta || typeof meta !== "object") return undefined;
  const trace = (meta as Record<string, unknown>)[TRACE_HEADER];
  if (typeof trace !== "string" || !validDottedOrder(trace.trim()))
    return undefined;
  const baggage = (meta as Record<string, unknown>).baggage;
  const headers: Record<string, string> = { [TRACE_HEADER]: trace };
  if (typeof baggage === "string") headers.baggage = baggage;
  try {
    // The child run inherits the client and tracing setting from its parent.
    const inherit: Partial<RunTreeConfig> = {};
    if (config.client) inherit.client = config.client;
    if (config.tracingEnabled !== undefined)
      inherit.tracingEnabled = config.tracingEnabled;
    const parent = RunTree.fromHeaders(headers, inherit);
    // Replicas can rewrite a run's outputs, so a caller must not set them.
    if (parent) parent.replicas = undefined;
    return parent;
  } catch {
    return undefined;
  }
}

/**
 * A thread id for the server-issued session. It is hashed because a live
 * session id can be enough to act within that session.
 */
async function sessionThreadId(
  sessionId: unknown,
): Promise<string | undefined> {
  const subtle = globalThis.crypto?.subtle;
  if (typeof sessionId !== "string" || !sessionId || !subtle) return undefined;
  const digest = await subtle.digest(
    "SHA-256",
    new TextEncoder().encode(sessionId),
  );
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  )
    .join("")
    .slice(0, 32);
}

/**
 * Trace every MCP client and server in this process, with no wrapping.
 *
 * Patches `@modelcontextprotocol/sdk` in place: each `Client.callTool`, and each
 * `tools/call` a `Server` or `McpServer` runs, becomes a `tool` run, as with
 * `wrapMcpClient` and `wrapMcpServer`. Call it before registering tools.
 *
 * @param options As for `wrapMcpClient` and `wrapMcpServer`, applied to every
 *   client and server. Only turn on `distributedTracing` when you own both.
 * @returns `true` if the SDK was patched, `false` if it isn't installed.
 *
 * @example
 * ```ts
 * import { configureMcp } from "langsmith/wrappers/mcp";
 *
 * await configureMcp();
 * ```
 */
export async function configureMcp(
  options: WrapMcpOptions = {},
): Promise<boolean> {
  const builds = await loadMcpBuilds();
  if (builds.length === 0) {
    console.warn("configureMcp needs @modelcontextprotocol/sdk installed.");
    return false;
  }
  const { distributedTracing, config } = splitOptions(options);
  autoDistributedTracing = distributedTracing ?? false;
  autoConfig = config;
  for (const { Client, Server } of builds) {
    patchClient(Client);
    patchServer(Server);
  }
  return true;
}

/**
 * The SDK's ESM and CommonJS builds export different classes, and an app can
 * load both, so both are patched when present.
 */
async function loadMcpBuilds(): Promise<Array<{ Client: any; Server: any }>> {
  const clientModule = "@modelcontextprotocol/sdk/client/index.js";
  const serverModule = "@modelcontextprotocol/sdk/server/index.js";
  const builds: Array<{ Client: any; Server: any }> = [];
  const add = (client: any, server: any) => {
    if (
      typeof client?.Client === "function" &&
      typeof server?.Server === "function" &&
      !builds.some((b) => b.Client === client.Client)
    ) {
      builds.push({ Client: client.Client, Server: server.Server });
    }
  };
  try {
    add(
      await import(/* webpackIgnore: true */ clientModule),
      await import(/* webpackIgnore: true */ serverModule),
    );
  } catch {
    // Not installed, or not loadable as ESM here.
  }
  try {
    const nodeModule = "node:module";
    const { createRequire } = await import(
      /* webpackIgnore: true */ nodeModule
    );
    const require = createRequire(`${process.cwd()}/noop.js`);
    add(require(clientModule), require(serverModule));
  } catch {
    // Not Node, or no CommonJS build reachable from the app.
  }
  return builds;
}

function patchClient(Client: any) {
  const callTool = Client.prototype.callTool;
  if (callTool[AUTO_WRAPPED]) return;
  const patched = function (this: any, params: CallToolParams, ...rest: any[]) {
    return tracedCallTool(
      (sent) => callTool.call(this, sent, ...rest),
      params,
      autoDistributedTracing,
      autoConfig,
    );
  };
  Object.assign(patched, { [AUTO_WRAPPED]: true, [ORIGINAL]: callTool });
  Client.prototype.callTool = patched;
}

function patchServer(Server: any) {
  // The constructor registers handlers too, so every new server is covered.
  const setRequestHandler = Server.prototype.setRequestHandler;
  if (setRequestHandler[AUTO_WRAPPED]) return;
  const patched = function (this: any, ...args: any[]) {
    installServerTracing(this, undefined, {});
    return setRequestHandler.apply(this, args);
  };
  Object.assign(patched, { [AUTO_WRAPPED]: true });
  Server.prototype.setRequestHandler = patched;
}
