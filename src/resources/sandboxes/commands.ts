// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import { APIResource } from '../../core/resource';
import { APIPromise } from '../../core/api-promise';
import { RequestOptions } from '../../internal/request-options';
import { path } from '../../internal/utils/path';

export class Commands extends APIResource {
  /**
   * Start a non-blocking detached command inside a sandbox and return immediately
   * with its command ID and PID. Output is captured to command history without
   * pausing when no stream client is attached. Set keep_alive=true (with
   * timeout_seconds between 1 and 86400) to hold the sandbox's idle timeout while
   * the command runs; keep_alive defaults to false. When on_exit is provided,
   * LangSmith POSTs a signed command.exited webhook (with X-LangSmith-Signature-JWT,
   * verifiable via SandboxTokenVerifier) when the command finishes or if the sandbox
   * stops before completion. Inspect status and output with GET
   * /commands/{command_id} and GET /commands/{command_id}/output, or terminate with
   * POST /execute/stream/kill.
   */
  create(
    sandboxID: string,
    body: CommandCreateParams,
    options?: RequestOptions,
  ): APIPromise<CommandCreateResponse> {
    return this._client.post(path`/api/v2/sandboxes/${sandboxID}/commands`, {
      body,
      maxRetries: 0,
      ...options,
    });
  }
}

export interface CommandCreateResponse {
  /**
   * CommandID uniquely identifies the command within the sandbox.
   */
  command_id: string;

  /**
   * Created is true when a new process was started and false when an existing
   * command_id was matched.
   */
  created: boolean;

  /**
   * PID is the process ID inside the sandbox.
   */
  pid: number;

  /**
   * StartedAt is when the command started.
   */
  started_at: string;

  /**
   * Status is RUNNING, SUCCEEDED, or FAILED.
   */
  status: 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'UNKNOWN';

  /**
   * ExitCode is set when the command has already exited.
   */
  exit_code?: number;
}

export interface CommandCreateParams {
  /**
   * Command accepts either a shell command string or an argv string array.
   */
  command: string | Array<string>;

  /**
   * CommandID optionally sets a client-chosen command identifier. Passing an
   * already-running or recently finished command_id returns that command without
   * starting a second process. A UUIDv7 is generated when omitted.
   */
  command_id?: string;

  /**
   * KeepAlive prevents the sandbox from idle-stopping while this command is running.
   * Defaults to false (opt-in) and requires timeout_seconds between 1 and 86400 (24
   * hours) so a hung command cannot keep a sandbox awake indefinitely.
   */
  keep_alive?: boolean;

  /**
   * OnExit configures an HTTPS webhook notified when this command exits or when the
   * sandbox stops before an exit code is observed.
   */
  on_exit?: CommandCreateParams.OnExit;

  /**
   * RunConfig overrides user, working directory, and environment variables for this
   * command only.
   */
  run_config?: CommandCreateParams.RunConfig;

  /**
   * Shell overrides the default shell when command is a shell string.
   */
  shell?: string;

  /**
   * Stdin is written to the process as it spawns (base64-encoded on the wire), after
   * which stdin is closed.
   */
  stdin?: string;

  /**
   * TimeoutSeconds bounds wall-clock execution time in seconds (0 means no timeout).
   * Required (1-86400 seconds) when keep_alive is true.
   */
  timeout_seconds?: number;
}

export namespace CommandCreateParams {
  /**
   * OnExit configures an HTTPS webhook notified when this command exits or when the
   * sandbox stops before an exit code is observed.
   */
  export interface OnExit {
    /**
     * URL is the HTTPS endpoint receiving the signed exit notification POST.
     */
    url: string;

    /**
     * Headers are optional static HTTP headers sent on the webhook request. Reserved
     * headers (Content-Type, Host, Content-Length, Transfer-Encoding, and
     * X-LangSmith-Signature-JWT) are rejected.
     */
    headers?: { [key: string]: string };

    /**
     * Metadata is an optional JSON object echoed back in the webhook payload for
     * caller correlation (at most 4 KiB JSON-encoded).
     */
    metadata?: { [key: string]: unknown };
  }

  /**
   * RunConfig overrides user, working directory, and environment variables for this
   * command only.
   */
  export interface RunConfig {
    env_vars?: { [key: string]: string };

    user?: string;

    work_dir?: string;
  }
}

export declare namespace Commands {
  export {
    type CommandCreateResponse as CommandCreateResponse,
    type CommandCreateParams as CommandCreateParams,
  };
}
