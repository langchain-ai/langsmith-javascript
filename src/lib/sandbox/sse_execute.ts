/**
 * Command execution over the exec SSE stream: Server-Sent Events for output,
 * plain HTTP requests for stdin and kill.
 *
 * The messages it yields have the WebSocket transport's shape, so a
 * CommandHandle reads either.
 */

import {
  LangSmithSandboxConnectionError,
  LangSmithSandboxOperationError,
  raiseForExecError,
} from "./errors.js";
import { handleSandboxHttpError, parseErrorResponse } from "./helpers.js";
import type { WsMessage } from "./types.js";
import { getLangSmithEnvironmentVariable } from "../utils/env.js";

const START_PATH = "/execute/stream/start";
const RESUME_PATH = "/execute/stream/resume";
const STDIN_PATH = "/execute/stream/stdin";
const KILL_PATH = "/execute/stream/kill";

const STDOUT = "stdout";
const STDERR = "stderr";
type StreamName = typeof STDOUT | typeof STDERR;

/** Read an SSE timeout override, in seconds. `<= 0` disables it. */
function envTimeout(name: string, defaultSeconds: number): number | undefined {
  const raw = getLangSmithEnvironmentVariable(name);
  if (raw === undefined || raw.trim() === "") return defaultSeconds;
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    console.warn(
      `Ignoring invalid LANGSMITH_${name}=${raw}, using ${defaultSeconds}`,
    );
    return defaultSeconds;
  }
  return value > 0 ? value : undefined;
}

// Bounds the wait for the next event. The server heartbeats every 15s, so this
// is several missed beats rather than a guess at how long a command runs.
export const SSE_READ_TIMEOUT = envTimeout("SANDBOX_SSE_TIMEOUT_READ", 60);
// Bounds each start or resume request until the response headers arrive. A
// request never answered is retried on the resume budget.
export const SSE_CONNECT_TIMEOUT = envTimeout(
  "SANDBOX_SSE_TIMEOUT_CONNECT",
  30,
);

// A resume that follows a broken connection is retried on this budget. An
// ack_required resume is the protocol working as designed and does not spend it.
const MAX_RESUME_ATTEMPTS = 5;
const BACKOFF_BASE = 0.5;
const BACKOFF_MAX = 8.0;
// Answers a start or resume can be retried after, as for a broken connection.
const RETRYABLE_STATUS_CODES = new Set([429, 502, 503, 504]);

// One stdin request carries at most this much raw data, within the server's
// 6 MiB raw body limit.
const STDIN_CHUNK_BYTES = 4 << 20;
// The server fails a write the process has not read in 30 seconds, and waits
// up to 10 seconds for a killed command to exit; these add room for the trip.
const STDIN_TIMEOUT = 40;
const KILL_TIMEOUT = 20;

// Errors the stdin and kill endpoints answer about the command itself.
const CONTROL_ERRORS = new Set([
  "StdinUnavailable",
  "StdinNotRead",
  "KillTimeout",
  "Unsupported",
  "CommandNotFound",
]);

/**
 * Sends a request to the sandbox's data plane with the client's credentials.
 * `retry: false` sends it once: a stdin write must never be repeated, since
 * the server does not deduplicate stdin.
 * @internal
 */
export type SSEFetch = (
  url: string,
  init: RequestInit,
  options?: { retry?: boolean },
) => Promise<Response>;

/** Options for {@link startPayload}. */
export interface SSEStartOptions {
  commandId: string;
  timeout: number;
  shell: string;
  idleTimeout: number;
  ttlSeconds: number;
  env?: Record<string, string>;
  cwd?: string;
  runConfig?: unknown;
  stdinOpen?: boolean;
  killOnDisconnect?: boolean;
}

/** Build the body for `/execute/stream/start`. */
export function startPayload(
  command: string,
  options: SSEStartOptions,
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    command,
    command_id: options.commandId,
    shell: options.shell,
    timeout_seconds: options.timeout,
    idle_timeout_seconds: options.idleTimeout,
    ttl_seconds: options.ttlSeconds,
  };
  if (options.env && Object.keys(options.env).length > 0) {
    payload.env = options.env;
  }
  if (options.cwd) payload.cwd = options.cwd;
  if (options.runConfig !== undefined) payload.run_config = options.runConfig;
  if (options.stdinOpen) payload.stdin_open = true;
  if (options.killOnDisconnect) payload.kill_on_disconnect = true;
  return payload;
}

// =============================================================================
// Output decoding
// =============================================================================

function decodeBase64(data: string): Uint8Array {
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** How many trailing bytes of `buf` start a character the buffer cuts off. */
function incompleteTail(buf: Uint8Array): number {
  for (let back = 1; back <= Math.min(3, buf.length); back++) {
    const byte = buf[buf.length - back];
    if ((byte & 0xc0) === 0x80) continue; // a continuation byte
    let width = 0;
    if ((byte & 0xe0) === 0xc0) width = 2;
    else if ((byte & 0xf0) === 0xe0) width = 3;
    else if ((byte & 0xf8) === 0xf0) width = 4;
    return width > back ? back : 0;
  }
  return 0;
}

/**
 * Decodes one stream's chunks, carrying a split character across them.
 *
 * Output arrives as raw bytes, so a chunk boundary can fall inside a
 * multi-byte character. Holding the remainder back until its continuation
 * bytes arrive keeps both the text and the byte offsets exact.
 * @internal
 */
export class ChunkDecoder {
  private _pending = new Uint8Array(0);
  private _pendingOffset = 0;

  /**
   * The start offset, text and end offset to emit, or null while nothing
   * decodes. The offsets count the raw bytes, which the text's own UTF-8
   * length does not where invalid bytes decoded to U+FFFD.
   */
  feed(offset: number, data: Uint8Array): [number, string, number] | null {
    let start = offset;
    let buf = data;
    if (this._pending.length > 0) {
      start = this._pendingOffset;
      buf = new Uint8Array(this._pending.length + data.length);
      buf.set(this._pending);
      buf.set(data, this._pending.length);
    }
    const keep = incompleteTail(buf);
    const head = buf.subarray(0, buf.length - keep);
    this._pending = buf.slice(buf.length - keep);
    this._pendingOffset = start + head.length;
    const text = decodeOutput(head);
    return text ? [start, text, this._pendingOffset] : null;
  }

  /**
   * Drop held-back bytes and return the offset they start at, if any.
   *
   * A resume acks everything below its offsets, and the sandbox then frees
   * it. Resuming from here instead has the sandbox send these bytes again,
   * so nothing is acked before it has been emitted.
   */
  rewind(): number | null {
    if (this._pending.length === 0) return null;
    this._pending = new Uint8Array(0);
    return this._pendingOffset;
  }

  /**
   * Emit a character left incomplete by the stream ending, as U+FFFD.
   *
   * Idempotent, which matters because the server repeats `stream_end` to a
   * client that resumes at the stream's final offset.
   */
  flush(): [number, string, number] | null {
    if (this._pending.length === 0) return null;
    const pending = this._pending;
    const start = this._pendingOffset;
    this._pending = new Uint8Array(0);
    this._pendingOffset = start + pending.length;
    return [start, decodeOutput(pending), this._pendingOffset];
  }
}

/** Decode output as written: a byte-order mark is a character of it. */
function decodeOutput(bytes: Uint8Array): string {
  return new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes);
}

/** An output message, with the raw byte offset its data ends at. */
function outputMessage(
  stream: StreamName,
  [offset, data, end]: [number, string, number],
): WsMessage {
  return { type: stream, data, offset, end_offset: end };
}

/**
 * Asks to continue the command on a new request. A zero `delay` is the
 * protocol's own ack round trip; null means the stream broke and the retry
 * budget applies.
 */
class Resume extends Error {
  constructor(
    readonly stdoutOffset: number,
    readonly stderrOffset: number,
    readonly delay: number | null,
    reason = "ack required",
  ) {
    super(reason);
  }
}

/**
 * Turns SSE events into the messages CommandHandle consumes, and holds the
 * cursors the next resume sends back to ack.
 * @internal
 */
export class EventPump {
  commandId: string;
  offsets: Record<StreamName, number>;
  started = false;
  exited = false;
  private _decoders: Record<StreamName, ChunkDecoder> = {
    stdout: new ChunkDecoder(),
    stderr: new ChunkDecoder(),
  };

  constructor(commandId: string, stdoutOffset = 0, stderrOffset = 0) {
    this.commandId = commandId;
    this.offsets = { stdout: stdoutOffset, stderr: stderrOffset };
  }

  /** The messages for one event; throws to resume or fail. */
  feed(event: string, raw: string): WsMessage[] {
    let payload: Record<string, unknown>;
    try {
      payload = raw ? JSON.parse(raw) : {};
    } catch {
      return [];
    }
    switch (event) {
      case "started":
        this.started = true;
        this.commandId = (payload.command_id as string) || this.commandId;
        return [
          {
            type: "started",
            command_id: this.commandId,
            pid: payload.pid,
          },
        ];
      case STDOUT:
      case STDERR: {
        const offset = Number(payload.offset ?? 0);
        const data = decodeBase64((payload.data as string) ?? "");
        this.offsets[event] = offset + data.length;
        const decoded = this._decoders[event].feed(offset, data);
        return decoded ? [outputMessage(event, decoded)] : [];
      }
      case "stream_end": {
        const stream = payload.stream;
        if (stream !== STDOUT && stream !== STDERR) return [];
        const end = Number(payload.offset ?? 0);
        this.offsets[stream] = Math.max(this.offsets[stream], end);
        return this._flush(stream);
      }
      case "exit":
        // Also flushed here because exit is what ends the command; a stream
        // whose end marker never arrived must not swallow its last bytes.
        this.exited = true;
        return [
          ...this._flush(STDOUT),
          ...this._flush(STDERR),
          { type: "exit", exit_code: Number(payload.exit_code ?? -1) },
        ];
      case "ack_required":
        throw new Resume(
          Number(payload.stdout_offset ?? 0),
          Number(payload.stderr_offset ?? 0),
          0,
        );
      case "error":
        if (payload.error_type === "ServerShuttingDown") {
          throw new Resume(
            this.offsets.stdout,
            this.offsets.stderr,
            null,
            (payload.error as string) ?? "the sandbox daemon is shutting down",
          );
        }
        return raiseForExecError(payload, this.commandId);
      default:
        return [];
    }
  }

  private _flush(stream: StreamName): WsMessage[] {
    const flushed = this._decoders[stream].flush();
    return flushed ? [outputMessage(stream, flushed)] : [];
  }

  /**
   * The body for `/execute/stream/resume` at the current cursors. They stop
   * at the last emitted byte, so a reader that leaves after this resume can
   * come back from what it has seen.
   */
  resumePayload(): Record<string, unknown> {
    for (const stream of [STDOUT, STDERR] as const) {
      const held = this._decoders[stream].rewind();
      if (held !== null) this.offsets[stream] = held;
    }
    return {
      command_id: this.commandId,
      stdout_offset: this.offsets.stdout,
      stderr_offset: this.offsets.stderr,
    };
  }
}

// =============================================================================
// SSE framing
// =============================================================================

class ReadTimeoutError extends LangSmithSandboxConnectionError {
  constructor(seconds: number) {
    super(`No exec stream event in ${seconds}s`);
  }
}

async function readWithin(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  seconds: number | undefined,
): Promise<ReadableStreamReadResult<Uint8Array>> {
  if (seconds === undefined) return reader.read();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      reader.read(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new ReadTimeoutError(seconds)),
          seconds * 1000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Yield `[event, data]` pairs from an SSE body, skipping heartbeat comments.
 * @internal
 */
export async function* iterSse(
  body: ReadableStream<Uint8Array>,
  readTimeout: number | undefined = SSE_READ_TIMEOUT,
): AsyncGenerator<[string, string]> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffered = "";
  let event = "";
  let data: string[] = [];
  const takeLine = (line: string): [string, string] | null => {
    if (line.endsWith("\r")) line = line.slice(0, -1);
    if (line === "") {
      const done: [string, string] | null = event
        ? [event, data.join("\n")]
        : null;
      event = "";
      data = [];
      return done;
    }
    if (line.startsWith(":")) return null;
    const colon = line.indexOf(":");
    const field = colon === -1 ? line : line.slice(0, colon);
    let value = colon === -1 ? "" : line.slice(colon + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "event") event = value;
    else if (field === "data") data.push(value);
    return null;
  };
  try {
    while (true) {
      const { value, done } = await readWithin(reader, readTimeout);
      if (done) break;
      buffered += decoder.decode(value, { stream: true });
      let newline = buffered.indexOf("\n");
      while (newline !== -1) {
        const complete = takeLine(buffered.slice(0, newline));
        buffered = buffered.slice(newline + 1);
        if (complete) yield complete;
        newline = buffered.indexOf("\n");
      }
    }
    buffered += decoder.decode();
    if (buffered) {
      const complete = takeLine(buffered);
      if (complete) yield complete;
    }
    if (event) yield [event, data.join("\n")];
  } finally {
    reader.cancel().catch(() => undefined);
  }
}

// =============================================================================
// Stream control
// =============================================================================

async function raiseForControl(
  response: Response,
  operation: string,
): Promise<never> {
  const parsed = await parseErrorResponse(response.clone());
  if (parsed.errorType && CONTROL_ERRORS.has(parsed.errorType)) {
    throw new LangSmithSandboxOperationError(
      parsed.message,
      operation,
      parsed.errorType,
    );
  }
  return handleSandboxHttpError(response);
}

/**
 * Steers a command streamed over SSE through the stdin and kill endpoints.
 *
 * Each call is its own request. Writes go out one at a time in call order,
 * and are never retried; a kill does not wait behind them.
 */
export class SSEStreamControl {
  /** The stream resumes itself, so its handle must not reconnect it. */
  readonly resumesItself = true;
  private _killed = false;
  private _closed = false;
  private _request: AbortController | null = null;
  private _writes: Promise<void> = Promise.resolve();

  constructor(
    private readonly _fetch: SSEFetch,
    private readonly _dataplaneUrl: string,
    private readonly _commandId: string,
  ) {}

  /** True once sendKill() has been called. */
  get killed(): boolean {
    return this._killed;
  }

  /** True once close() has been called. */
  get closed(): boolean {
    return this._closed;
  }

  /** A signal for the next start or resume request, aborted by close(). */
  _nextRequest(): AbortController {
    const request = new AbortController();
    this._request = request;
    if (this._closed) request.abort();
    return request;
  }

  /** Stop reading the command without killing it. */
  close(): void {
    this._closed = true;
    this._request?.abort();
  }

  /** SIGKILL the command's process group and wait for it to exit. */
  async sendKill(): Promise<void> {
    this._killed = true;
    const response = await this._fetch(this._dataplaneUrl + KILL_PATH, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ command_id: this._commandId }),
      signal: AbortSignal.timeout(KILL_TIMEOUT * 1000),
    });
    // A command the sandbox no longer has is already gone.
    if (!response.ok && response.status !== 404) {
      await raiseForControl(response, "kill");
    }
  }

  /** Write data to the command's stdin. */
  sendInput(data: string): Promise<void> {
    return this._queue(new TextEncoder().encode(data), false);
  }

  /** Close the command's stdin so it reads EOF. */
  sendCloseStdin(): Promise<void> {
    return this._queue(new Uint8Array(0), true);
  }

  private _queue(data: Uint8Array, close: boolean): Promise<void> {
    const write = this._writes.then(() => this._write(data, close));
    this._writes = write.catch(() => undefined);
    return write;
  }

  private async _write(data: Uint8Array, close: boolean): Promise<void> {
    const chunks: Uint8Array[] = [];
    for (let i = 0; i < data.length; i += STDIN_CHUNK_BYTES) {
      chunks.push(data.subarray(i, i + STDIN_CHUNK_BYTES));
    }
    if (chunks.length === 0) chunks.push(data);
    for (let i = 0; i < chunks.length; i++) {
      const params = new URLSearchParams({ command_id: this._commandId });
      if (close && i === chunks.length - 1) params.set("close", "true");
      const response = await this._fetch(
        `${this._dataplaneUrl}${STDIN_PATH}?${params}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/octet-stream" },
          body: chunks[i] as BodyInit,
          signal: AbortSignal.timeout(STDIN_TIMEOUT * 1000),
        },
        { retry: false },
      );
      if (!response.ok) await raiseForControl(response, "sendInput");
    }
  }
}

// =============================================================================
// Streams
// =============================================================================

function resumeDelay(attempt: number): number {
  const backoff = Math.min(BACKOFF_BASE * 2 ** (attempt - 1), BACKOFF_MAX);
  return backoff * (0.8 + Math.random() * 0.2);
}

function sleep(seconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, seconds * 1000));
}

/** A fault a resume recovers from: the command runs on without this request. */
function isRecoverable(error: unknown): boolean {
  if (error instanceof LangSmithSandboxConnectionError) return true;
  if (!(error instanceof Error)) return false;
  // fetch reports a network failure as a TypeError, and a timed-out or
  // aborted request as an AbortError or TimeoutError.
  return (
    error instanceof TypeError ||
    error.name === "AbortError" ||
    error.name === "TimeoutError"
  );
}

async function openStream(
  fetchFn: SSEFetch,
  url: string,
  body: Record<string, unknown>,
  request: AbortController,
): Promise<Response> {
  const timer =
    SSE_CONNECT_TIMEOUT === undefined
      ? undefined
      : setTimeout(() => request.abort(), SSE_CONNECT_TIMEOUT * 1000);
  try {
    return await fetchFn(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body: JSON.stringify(body),
      signal: request.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function* sseMessages(
  fetchFn: SSEFetch,
  dataplaneUrl: string,
  pump: EventPump,
  startBody: Record<string, unknown> | null,
  control: SSEStreamControl,
): AsyncIterableIterator<WsMessage> {
  let attempt = 0;
  while (!control.closed) {
    // Until a start is answered there may be no command to attach to, so a
    // retry re-sends the start body; its command_id keeps that from running
    // twice while the sandbox has the command. An answered start created it,
    // so from then on a retry resumes, which reports a command the sandbox
    // lost instead of running it again.
    const resuming = pump.started || startBody === null;
    const url = dataplaneUrl + (resuming ? RESUME_PATH : START_PATH);
    const body = resuming ? pump.resumePayload() : startBody!;
    // Only output clears the retry budget. Every resumed response opens with
    // "started", so crediting that would let a stream that delivers nothing
    // else retry forever.
    const cursors = { ...pump.offsets };
    let delay: number | null = null;
    try {
      const response = await openStream(
        fetchFn,
        url,
        body,
        control._nextRequest(),
      );
      if (!response.ok) {
        if (RETRYABLE_STATUS_CODES.has(response.status)) {
          throw new LangSmithSandboxConnectionError(
            `Exec stream request answered HTTP ${response.status}`,
          );
        }
        if (resuming && response.status === 404) {
          throw new LangSmithSandboxOperationError(
            `Command not found: ${pump.commandId}`,
            "reconnect",
            "CommandNotFound",
          );
        }
        await handleSandboxHttpError(response);
      }
      startBody = null;
      if (!response.body) {
        throw new LangSmithSandboxConnectionError(
          "Exec stream response has no body",
        );
      }
      for await (const [event, raw] of iterSse(response.body)) {
        for (const message of pump.feed(event, raw)) {
          if (
            pump.offsets.stdout !== cursors.stdout ||
            pump.offsets.stderr !== cursors.stderr
          ) {
            attempt = 0;
          }
          yield message;
        }
        if (pump.exited) return;
      }
      // The response ended without a terminal event, which a resume from the
      // current cursors recovers from the same way a broken connection does.
      attempt++;
      if (attempt > MAX_RESUME_ATTEMPTS) {
        throw new LangSmithSandboxConnectionError(
          "Command stream ended without an exit or ack_required event",
        );
      }
      delay = resumeDelay(attempt);
    } catch (error) {
      if (control.closed) return;
      if (error instanceof Resume) {
        pump.offsets.stdout = error.stdoutOffset;
        pump.offsets.stderr = error.stderrOffset;
        if (error.delay === null) {
          attempt++;
          if (attempt > MAX_RESUME_ATTEMPTS) {
            throw new LangSmithSandboxConnectionError(
              `Failed to resume the exec stream ${attempt} times in succession, giving up: ${error.message}`,
            );
          }
          delay = resumeDelay(attempt);
        }
      } else if (isRecoverable(error)) {
        attempt++;
        if (attempt > MAX_RESUME_ATTEMPTS) {
          throw new LangSmithSandboxConnectionError(
            `Failed to resume the exec stream ${attempt} times in succession, giving up: ${
              (error as Error).message
            }`,
          );
        }
        delay = resumeDelay(attempt);
      } else {
        throw error;
      }
    }
    if (delay) await sleep(delay);
  }
}

/**
 * Start a command over SSE. The messages transparently re-request the stream
 * whenever the server asks for an ack or the connection breaks, so the caller
 * sees one continuous run ending in an `exit` message.
 * @internal
 */
export function runSseStream(
  fetchFn: SSEFetch,
  dataplaneUrl: string,
  payload: Record<string, unknown>,
): [AsyncIterableIterator<WsMessage>, SSEStreamControl] {
  const commandId = String(payload.command_id ?? "");
  const pump = new EventPump(commandId);
  const control = new SSEStreamControl(fetchFn, dataplaneUrl, commandId);
  return [sseMessages(fetchFn, dataplaneUrl, pump, payload, control), control];
}

/**
 * Reattach to a command started earlier, resuming from the given offsets.
 * @internal
 */
export function resumeSseStream(
  fetchFn: SSEFetch,
  dataplaneUrl: string,
  commandId: string,
  stdoutOffset = 0,
  stderrOffset = 0,
): [AsyncIterableIterator<WsMessage>, SSEStreamControl] {
  const pump = new EventPump(commandId, stdoutOffset, stderrOffset);
  pump.started = true;
  const control = new SSEStreamControl(fetchFn, dataplaneUrl, commandId);
  return [sseMessages(fetchFn, dataplaneUrl, pump, null, control), control];
}
