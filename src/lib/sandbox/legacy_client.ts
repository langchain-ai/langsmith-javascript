/**
 * The deprecated SandboxClient, the only user of the exec WebSocket.
 */

import { warnOnce } from "../utils/warn.js";
import { Sandboxes } from "./client.js";
import type { DeprecatedSandboxClientConfig } from "./types.js";
import * as wsExecute from "./ws_execute.js";

/**
 * Deprecated client for the sandbox API. Use `new Client().sandboxes`.
 *
 * `SandboxClient` is `new Client().sandboxes` with a constructor of its own,
 * kept so existing code keeps working: every option and method behaves as
 * before. It gets no new features and warns once per process.
 *
 * It runs commands over the exec WebSocket unless constructed with
 * `execTransport: "sse"`; `client.sandboxes` always streams them over SSE.
 *
 * @deprecated Use `client.sandboxes` on the main LangSmith `Client`. See
 * https://docs.langchain.com/langsmith/sandbox-sdk#migrate-from-sandboxclient
 *
 * @example
 * ```typescript
 * // Before
 * import { SandboxClient } from "langsmith/sandbox";
 * const sandbox = await new SandboxClient().createSandbox();
 *
 * // After
 * import { Client } from "langsmith";
 * const sandbox = await new Client().sandboxes.createSandbox();
 * ```
 */
export class SandboxClient extends Sandboxes {
  constructor(config: DeprecatedSandboxClientConfig = {}) {
    warnOnce(
      "SandboxClient is deprecated and will be removed in a future major release. " +
        "Use client.sandboxes on the main LangSmith Client instead: it has the same " +
        "methods and works through the main client. See " +
        "https://docs.langchain.com/langsmith/sandbox-sdk#migrate-from-sandboxclient",
      {
        type: "DeprecationWarning",
        code: "LANGSMITH_DEPRECATED_SANDBOX_CLIENT",
      },
    );
    const { execTransport = "websocket", ...rest } = config;
    if (execTransport !== "websocket" && execTransport !== "sse") {
      throw new Error(
        `execTransport must be "websocket" or "sse", got ${JSON.stringify(
          execTransport,
        )}`,
      );
    }
    super(rest);
    this._execTransport = execTransport;
    this._ws = wsExecute;
  }

  protected get _label(): string {
    return "LangSmithSandboxClient";
  }
}
