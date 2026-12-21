/**
 * CommandHandle - async handle to a running command with streaming output
 * and auto-reconnect.
 *
 * Port of Python's AsyncCommandHandle to TypeScript.
 */

import type { ExecutionResult, OutputChunk, WsMessage } from "./types.js";
import type { Sandbox } from "./sandbox.js";
import { addSandboxMetadata } from "./tracing.js";
import {
  LangSmithSandboxConnectionError,
  LangSmithSandboxServerReloadError,
  LangSmithSandboxOperationError,
  LangSmithStreamEndedBeforeStartedError,
} from "./errors.js";

/**
 * Whether a 'started' frame proves *this* command was reattached to.
 *
 * A command and its WebSocket are separate things: the command keeps running on
 * the server and the socket is only this client's attachment to it. The server
 * acknowledges every successful reattachment with 'started', which for a command
 * that produces no output is the only evidence it landed. One naming a different
 * command is not evidence, and must not clear the reconnect budget.
 */
function acknowledgesReconnect(
  msg: WsMessage,
  commandId: string | null,
): boolean {
  const acked = msg.command_id;
  if (acked === commandId) return true;
  console.warn(
    `Ignoring reconnect acknowledgement for command ${String(
      acked,
    )} while attached to ${String(commandId)}`,
  );
  return false;
}

/**
 * The handle's stream ended without the command's exit. An SSE stream ends
 * that way only when a consumer that stopped iterating closed it, which a
 * new stream from the same offsets picks up from.
 */
class StreamEndedWithoutExitError extends LangSmithSandboxConnectionError {}

/**
 * Steers the command a handle streams: the exec WebSocket's control, or the
 * SSE stream's, which resumes itself after a broken connection.
 * @internal
 */
export interface StreamControl {
  readonly killed: boolean;
  readonly resumesItself?: boolean;
  close?(): void;
  sendKill(): void | Promise<void>;
  sendInput(data: string): void | Promise<void>;
  sendCloseStdin(): void | Promise<void>;
}

/**
 * Async handle to a running command with streaming output and auto-reconnect.
 *
 * Async iterable, yielding OutputChunk objects (stdout and stderr interleaved
 * in arrival order). Access .result after iteration to get the full
 * ExecutionResult.
 *
 * Auto-reconnect behavior:
 * - Server hot-reload (1001 Going Away): reconnect immediately
 * - Network error / unexpected close:    reconnect with exponential backoff
 * - User called kill():                  do NOT reconnect (propagate error)
 *
 * A command streamed over SSE resumes its own stream, so the handle does not
 * reconnect it again.
 *
 * @example
 * ```typescript
 * const handle = await sandbox.run("make build", { timeout: 600, wait: false });
 *
 * for await (const chunk of handle) {  // auto-reconnects on transient errors
 *   process.stdout.write(chunk.data);
 * }
 *
 * const result = await handle.result;
 * console.log(`Exit code: ${result.exit_code}`);
 * ```
 */
export class CommandHandle {
  static MAX_AUTO_RECONNECTS = 5;
  static BACKOFF_BASE = 0.5; // seconds
  static BACKOFF_MAX = 8.0; // seconds

  private _stream: AsyncIterableIterator<WsMessage>;
  private _control: StreamControl | null;
  private _sandbox: Sandbox;
  private _commandId: string | null = null;
  private _pid: number | null = null;
  private _result: ExecutionResult | null = null;
  private _stdoutParts: string[] = [];
  private _stderrParts: string[] = [];
  private _exhausted = false;
  private _closed = false;
  private _lastStdoutOffset: number;
  private _lastStderrOffset: number;
  private _started: boolean;
  private _reconnectAttempts = 0;
  private _startedAt = performance.now();
  private _onStdout?: (data: string) => void;
  private _onStderr?: (data: string) => void;
  private _stdinClosed: boolean;
  private _pty: boolean;

  /** @internal */
  constructor(
    messageStream: AsyncIterableIterator<WsMessage>,
    control: StreamControl | null,
    sandbox: Sandbox,
    options?: {
      commandId?: string;
      stdoutOffset?: number;
      stderrOffset?: number;
      onStdout?: (data: string) => void;
      onStderr?: (data: string) => void;
      stdinClosed?: boolean;
      pty?: boolean;
    },
  ) {
    this._stream = messageStream;
    this._control = control;
    this._sandbox = sandbox;
    this._lastStdoutOffset = options?.stdoutOffset ?? 0;
    this._lastStderrOffset = options?.stderrOffset ?? 0;
    this._onStdout = options?.onStdout;
    this._onStderr = options?.onStderr;
    this._stdinClosed = options?.stdinClosed ?? false;
    this._pty = options?.pty ?? false;

    // New executions (no commandId): _ensureStarted reads "started".
    // Reconnections (commandId set): skip since reconnect streams
    // don't send a "started" message.
    if (options?.commandId) {
      this._commandId = options.commandId;
      this._started = true;
    } else {
      this._started = false;
    }
  }

  /**
   * Read the 'started' message to populate commandId and pid.
   *
   * Must be called (and awaited) before iterating for new executions.
   */
  async _ensureStarted(): Promise<void> {
    if (this._started) return;

    const firstResult = await this._stream.next();
    if (firstResult.done) {
      throw new LangSmithStreamEndedBeforeStartedError(
        "Command stream ended before 'started' message",
      );
    }
    const firstMsg = firstResult.value;
    if (firstMsg.type !== "started") {
      throw new LangSmithSandboxOperationError(
        `Expected 'started' message, got '${firstMsg.type}'`,
        "command",
      );
    }
    this._commandId = (firstMsg.command_id as string) ?? null;
    this._pid = (firstMsg.pid as number) ?? null;
    this._started = true;
  }

  /** The server-assigned command ID. Available after _ensureStarted(). */
  get commandId(): string | null {
    return this._commandId;
  }

  /** The process ID on the sandbox. Available after _ensureStarted(). */
  get pid(): number | null {
    return this._pid;
  }

  /**
   * The final execution result. Drains the stream if not already exhausted.
   */
  get result(): Promise<ExecutionResult> {
    addSandboxMetadata(this._sandbox.id);
    return this._getResult();
  }

  private async _getResult(): Promise<ExecutionResult> {
    if (this._result === null) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      for await (const _ of this) {
        // drain
      }
    }
    if (this._result === null) {
      throw new LangSmithSandboxOperationError(
        "Command stream ended without exit message",
        "command",
      );
    }
    return this._result;
  }

  /**
   * Iterate over output chunks from the current stream (no reconnect).
   */
  private async *_iterStream(): AsyncIterableIterator<[OutputChunk, number]> {
    await this._ensureStarted();
    if (this._closed || this._exhausted) return;

    for await (const msg of this._stream) {
      if (this._closed) return;
      const msgType = msg.type;
      if (msgType === "started") {
        if (acknowledgesReconnect(msg, this._commandId)) {
          this._reconnectAttempts = 0;
        }
      } else if (msgType === "stdout" || msgType === "stderr") {
        const chunk: OutputChunk = {
          stream: msgType,
          data: msg.data as string,
          offset: (msg.offset as number) ?? 0,
        };
        if (msgType === "stdout") {
          this._stdoutParts.push(msg.data as string);
        } else {
          this._stderrParts.push(msg.data as string);
        }
        // The SSE stream reports the raw byte offset its data ends at; the
        // WebSocket's offsets match the text's own UTF-8 length.
        const end =
          (msg.end_offset as number | undefined) ??
          chunk.offset + new TextEncoder().encode(chunk.data).length;
        yield [chunk, end];
      } else if (msgType === "exit") {
        this._result = {
          stdout: this._stdoutParts.join(""),
          stderr: this._stderrParts.join(""),
          exit_code: (msg.exit_code as number) ?? -1,
        };
        this._exhausted = true;
        return;
      }
    }
    if (!this._closed) {
      throw new StreamEndedWithoutExitError(
        "Command stream ended without exit message",
      );
    }
  }

  /**
   * Async iterate over output chunks with auto-reconnect on transient errors.
   *
   * Reconnect strategy:
   * - 1001 Going Away (hot-reload): immediate reconnect, no delay
   * - Other SandboxConnectionError:  exponential backoff (0.5s, 1s, 2s...)
   * - After kill():                  no reconnect, error propagates
   */
  async *[Symbol.asyncIterator](): AsyncIterableIterator<OutputChunk> {
    addSandboxMetadata(this._sandbox.id);
    this._reconnectAttempts = 0;
    let needsReconnect = false;

    while (!this._closed) {
      try {
        if (needsReconnect) {
          if (this._commandId === null) {
            throw new LangSmithSandboxOperationError(
              "Cannot reconnect: command ID not available",
              "reconnect",
            );
          }
          const newHandle = await this._sandbox.reconnect(this._commandId, {
            stdoutOffset: this._lastStdoutOffset,
            stderrOffset: this._lastStderrOffset,
          });
          if (this._closed) {
            await newHandle.close();
            return;
          }
          this._stream = newHandle._stream;
          this._control = newHandle._control;
          this._exhausted = false;
          needsReconnect = false;
        }
        for await (const [chunk, end] of this._iterStream()) {
          this._reconnectAttempts = 0; // Reset on successful data
          if (chunk.stream === "stdout") {
            this._lastStdoutOffset = end;
            this._onStdout?.(chunk.data);
          } else {
            this._lastStderrOffset = end;
            this._onStderr?.(chunk.data);
          }
          // Each resumption runs in the consumer's current context.
          addSandboxMetadata(this._sandbox.id);
          yield chunk;
        }
        return; // Stream ended normally (exit message received)
      } catch (e) {
        // instanceof, not a name check: subclasses (connect timeout, server
        // reload) must stay retryable here.
        if (!(e instanceof LangSmithSandboxConnectionError)) {
          throw e;
        }

        // A stream that resumes itself has already spent its own retries
        // when it fails; one that only ended was closed by a consumer that
        // stopped iterating, and is picked up again from its offsets.
        const resumesItself = this._control?.resumesItself ?? false;
        const reopen =
          resumesItself && e instanceof StreamEndedWithoutExitError;
        if (
          this._closed ||
          (this._control &&
            (this._control.killed || (resumesItself && !reopen)))
        ) {
          throw e;
        }

        this._reconnectAttempts++;
        if (this._reconnectAttempts > CommandHandle.MAX_AUTO_RECONNECTS) {
          throw new LangSmithSandboxConnectionError(
            `Failed to reattach to the command ${this._reconnectAttempts} times in succession, giving up`,
          );
        }

        const isHotReload = e instanceof LangSmithSandboxServerReloadError;
        const delay =
          isHotReload || reopen
            ? 0
            : Math.min(
                CommandHandle.BACKOFF_BASE * 2 ** (this._reconnectAttempts - 1),
                CommandHandle.BACKOFF_MAX,
              );
        const elapsed = (performance.now() - this._startedAt) / 1000;
        if (!reopen)
          console.warn(
            `Sandbox command ${String(
              this._commandId,
            )} lost its connection ${elapsed.toFixed(
              1,
            )}s in; reattaching (attempt ${this._reconnectAttempts}/${
              CommandHandle.MAX_AUTO_RECONNECTS
            }, delay ${delay.toFixed(1)}s). ${e.name}: ${e.message}`,
          );
        if (delay > 0) {
          await new Promise((r) => setTimeout(r, delay * 1000));
        }

        if (this._commandId === null) {
          throw e;
        }

        needsReconnect = true;
      }
    }
  }

  /**
   * Send a kill signal to the running command (SIGKILL).
   *
   * The server kills the entire process group. The stream will
   * subsequently yield an exit message with a non-zero exit code.
   */
  async kill(): Promise<void> {
    addSandboxMetadata(this._sandbox.id);
    if (this._control) {
      await this._control.sendKill();
    }
  }

  /**
   * Write data to the command's stdin.
   *
   * Over SSE each write is its own request; the promise settles once the
   * process has read the data, and rejects if it could not. The sandbox
   * holds about 1 MiB of output the handle has not read, and a process
   * blocked writing past that stops reading its stdin, so read the output
   * while awaiting input that makes the process write that much.
   */
  sendInput(data: string): Promise<void> {
    addSandboxMetadata(this._sandbox.id);
    if (this._stdinClosed) {
      throw new LangSmithSandboxOperationError(
        "stdin is closed for this command. Non-PTY commands close stdin by " +
          "default so a command that reads it sees EOF instead of hanging; " +
          "pass closeInput: false to run() to stream input into it.",
        "sendInput",
      );
    }
    // The closed-stdin check above throws synchronously; only the write
    // itself is awaited.
    return Promise.resolve(this._control?.sendInput(data));
  }

  /**
   * Half-close stdin so the command reads EOF.
   *
   * Idempotent, and a no-op under a PTY, where input and output share one
   * terminal file descriptor and there is no write end to close -- send an
   * EOT byte (0x04) with {@link sendInput} instead.
   */
  async closeInput(): Promise<void> {
    addSandboxMetadata(this._sandbox.id);
    if (this._pty || this._stdinClosed) return;
    this._stdinClosed = true;
    await this._control?.sendCloseStdin();
  }

  /** Close the command stream connection without killing the command. */
  async close(): Promise<void> {
    this._closed = true;
    this._control?.close?.();
    await this._stream.return?.();
  }

  /** Last known stdout byte offset (for manual reconnection). */
  get lastStdoutOffset(): number {
    return this._lastStdoutOffset;
  }

  /** Last known stderr byte offset (for manual reconnection). */
  get lastStderrOffset(): number {
    return this._lastStderrOffset;
  }

  /**
   * Reconnect to this command from the last known offsets.
   *
   * Returns a new CommandHandle that resumes output from where this one
   * left off.
   */
  async reconnect(): Promise<CommandHandle> {
    if (this._commandId === null) {
      throw new LangSmithSandboxOperationError(
        "Cannot reconnect: command ID not available",
        "reconnect",
      );
    }
    return this._sandbox.reconnect(this._commandId, {
      stdoutOffset: this._lastStdoutOffset,
      stderrOffset: this._lastStderrOffset,
      stdinClosed: this._stdinClosed,
      pty: this._pty,
    });
  }
}
