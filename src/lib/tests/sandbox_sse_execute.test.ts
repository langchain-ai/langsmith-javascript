/**
 * Commands streamed over the exec SSE stream: output decoding, resumes,
 * and the stdin and kill requests.
 */
import { describe, it, expect } from "@jest/globals";
import {
  ChunkDecoder,
  resumeSseStream,
  runSseStream,
  startPayload,
  type SSEFetch,
} from "../sandbox/sse_execute.js";
import {
  LangSmithCommandTimeoutError,
  LangSmithSandboxOperationError,
} from "../sandbox/errors.js";
import type { WsMessage } from "../sandbox/types.js";

const DATAPLANE = "https://box-1.dataplane.example.net";

type Call = {
  url: string;
  body: unknown;
  headers: Headers;
  retry: boolean;
};

function event(name: string, data: unknown): string {
  return `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
}

function sse(...events: string[]): Response {
  return new Response(events.join(""), {
    headers: { "Content-Type": "text/event-stream" },
  });
}

function b64(text: string | Uint8Array): string {
  return Buffer.from(text).toString("base64");
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** A data plane answering each request with the next response in turn. */
function dataplane(
  ...responses: (Response | (() => Response) | Error)[]
): [SSEFetch, Call[]] {
  const calls: Call[] = [];
  const fetchFn: SSEFetch = async (url, init, options) => {
    const body = init.body;
    calls.push({
      url,
      body:
        typeof body === "string"
          ? JSON.parse(body)
          : body instanceof Uint8Array
            ? new TextDecoder().decode(body)
            : body,
      headers: new Headers(init.headers),
      retry: options?.retry ?? true,
    });
    const next = responses.shift();
    if (next === undefined) throw new Error(`unexpected request to ${url}`);
    if (next instanceof Error) throw next;
    return typeof next === "function" ? next() : next;
  };
  return [fetchFn, calls];
}

async function drain(
  stream: AsyncIterableIterator<WsMessage>,
): Promise<WsMessage[]> {
  const messages: WsMessage[] = [];
  for await (const message of stream) messages.push(message);
  return messages;
}

const payload = startPayload("cat", {
  commandId: "cmd-1",
  timeout: 60,
  shell: "/bin/bash",
  idleTimeout: 300,
  ttlSeconds: 600,
  stdinOpen: true,
});

describe("ChunkDecoder", () => {
  it("holds back a character split across chunks, keeping byte offsets", () => {
    const bytes = new TextEncoder().encode("a€b");
    const decoder = new ChunkDecoder();

    expect(decoder.feed(0, bytes.subarray(0, 2))).toEqual([0, "a", 1]);
    expect(decoder.feed(2, bytes.subarray(2, 3))).toBeNull();
    expect(decoder.feed(3, bytes.subarray(3))).toEqual([1, "€b", 5]);
    expect(decoder.flush()).toBeNull();
  });

  it("emits a character the stream cut off as U+FFFD, once", () => {
    const decoder = new ChunkDecoder();

    decoder.feed(0, new TextEncoder().encode("€").subarray(0, 2));

    expect(decoder.flush()).toEqual([0, "�", 2]);
    expect(decoder.flush()).toBeNull();
  });

  it("ends at the raw bytes where invalid ones decode to U+FFFD", () => {
    const decoder = new ChunkDecoder();

    expect(decoder.feed(0, Uint8Array.of(0xff, 0x61))).toEqual([0, "�a", 2]);
  });

  it("keeps a byte-order mark the command wrote", () => {
    const decoder = new ChunkDecoder();

    expect(decoder.feed(0, Uint8Array.of(0xef, 0xbb, 0xbf, 0x61))).toEqual([
      0,
      "﻿a",
      4,
    ]);
  });
});

describe("runSseStream", () => {
  it("starts the command and yields its output and exit", async () => {
    const [fetchFn, calls] = dataplane(
      sse(
        ": heartbeat\n\n",
        event("started", { command_id: "cmd-1", pid: 7 }),
        event("stdout", { offset: 0, data: b64("hi\n") }),
        event("stderr", { offset: 0, data: b64("oops") }),
        event("exit", { exit_code: 3 }),
      ),
    );

    const [stream] = runSseStream(fetchFn, DATAPLANE, payload);

    expect(await drain(stream)).toEqual([
      { type: "started", command_id: "cmd-1", pid: 7 },
      { type: "stdout", data: "hi\n", offset: 0, end_offset: 3 },
      { type: "stderr", data: "oops", offset: 0, end_offset: 4 },
      { type: "exit", exit_code: 3 },
    ]);
    expect(calls.map((c) => c.url)).toEqual([
      `${DATAPLANE}/execute/stream/start`,
    ]);
    expect(calls[0].body).toMatchObject({
      command: "cat",
      command_id: "cmd-1",
      stdin_open: true,
    });
    expect(calls[0].headers.get("accept")).toBe("text/event-stream");
  });

  it("acks with a resume at the offsets the server asks for", async () => {
    const [fetchFn, calls] = dataplane(
      sse(
        event("started", { command_id: "cmd-1" }),
        event("stdout", { offset: 0, data: b64("one ") }),
        event("ack_required", { stdout_offset: 4, stderr_offset: 0 }),
      ),
      sse(
        event("started", { command_id: "cmd-1" }),
        event("stdout", { offset: 4, data: b64("two") }),
        event("exit", { exit_code: 0 }),
      ),
    );

    const [stream] = runSseStream(fetchFn, DATAPLANE, payload);
    const out = (await drain(stream))
      .filter((m) => m.type === "stdout")
      .map((m) => m.data)
      .join("");

    expect(out).toBe("one two");
    expect(calls[1].url).toBe(`${DATAPLANE}/execute/stream/resume`);
    expect(calls[1].body).toEqual({
      command_id: "cmd-1",
      stdout_offset: 4,
      stderr_offset: 0,
    });
  });

  it("acks only the bytes it has emitted", async () => {
    const euro = new TextEncoder().encode("€");
    const [fetchFn, calls] = dataplane(
      sse(
        event("started", { command_id: "cmd-1" }),
        event("stdout", { offset: 0, data: b64(Uint8Array.of(0x61, euro[0])) }),
        event("ack_required", { stdout_offset: 2, stderr_offset: 0 }),
      ),
      sse(
        event("started", { command_id: "cmd-1" }),
        event("stdout", {
          offset: 1,
          data: b64(Uint8Array.of(...euro, 0x62)),
        }),
        event("exit", { exit_code: 0 }),
      ),
    );

    const [stream] = runSseStream(fetchFn, DATAPLANE, payload);
    const out = (await drain(stream))
      .filter((m) => m.type === "stdout")
      .map((m) => m.data)
      .join("");

    expect(out).toBe("a€b");
    expect(calls[1].body).toMatchObject({ stdout_offset: 1 });
  });

  it("resumes from its cursors after the connection breaks", async () => {
    const [fetchFn, calls] = dataplane(
      sse(
        event("started", { command_id: "cmd-1" }),
        event("stdout", { offset: 0, data: b64("abc") }),
      ),
      new TypeError("fetch failed"),
      sse(
        event("started", { command_id: "cmd-1" }),
        event("exit", { exit_code: 0 }),
      ),
    );

    const [stream] = runSseStream(fetchFn, DATAPLANE, payload);
    const messages = await drain(stream);

    expect(messages.at(-1)).toEqual({ type: "exit", exit_code: 0 });
    expect(calls.slice(1).map((c) => c.body)).toEqual([
      { command_id: "cmd-1", stdout_offset: 3, stderr_offset: 0 },
      { command_id: "cmd-1", stdout_offset: 3, stderr_offset: 0 },
    ]);
  }, 30_000);

  it("re-sends the start while the command has not started", async () => {
    const [fetchFn, calls] = dataplane(
      json({ detail: { error: "Unavailable" } }, 503),
      sse(
        event("started", { command_id: "cmd-1" }),
        event("exit", { exit_code: 0 }),
      ),
    );

    const [stream] = runSseStream(fetchFn, DATAPLANE, payload);
    await drain(stream);

    expect(calls.map((c) => c.url)).toEqual([
      `${DATAPLANE}/execute/stream/start`,
      `${DATAPLANE}/execute/stream/start`,
    ]);
  }, 30_000);

  it("resumes, never starts again, once a start is answered", async () => {
    const [fetchFn, calls] = dataplane(
      sse(),
      json({ detail: { error: "CommandNotFound" } }, 404),
    );

    const [stream] = runSseStream(fetchFn, DATAPLANE, payload);

    await expect(drain(stream)).rejects.toMatchObject({
      errorType: "CommandNotFound",
    });
    expect(calls.map((c) => c.url)).toEqual([
      `${DATAPLANE}/execute/stream/start`,
      `${DATAPLANE}/execute/stream/resume`,
    ]);
  }, 30_000);

  it("raises the command's own error", async () => {
    const [fetchFn] = dataplane(
      sse(
        event("started", { command_id: "cmd-1" }),
        event("error", { error_type: "CommandTimeout", error: "timed out" }),
      ),
    );

    const [stream] = runSseStream(fetchFn, DATAPLANE, payload);

    await expect(drain(stream)).rejects.toBeInstanceOf(
      LangSmithCommandTimeoutError,
    );
  });
});

describe("resumeSseStream", () => {
  it("reports a command the sandbox no longer has", async () => {
    const [fetchFn] = dataplane(
      json({ detail: { error: "CommandNotFound" } }, 404),
    );

    const [stream] = resumeSseStream(fetchFn, DATAPLANE, "cmd-1");

    await expect(drain(stream)).rejects.toMatchObject({
      name: "LangSmithSandboxOperationError",
      errorType: "CommandNotFound",
      operation: "reconnect",
    });
  });
});

describe("SSEStreamControl", () => {
  it("writes stdin once per call, in order, without retries", async () => {
    const [fetchFn, calls] = dataplane(
      new Response(null, { status: 204 }),
      new Response(null, { status: 204 }),
    );
    const [, control] = runSseStream(fetchFn, DATAPLANE, payload);

    await Promise.all([control.sendInput("hello\n"), control.sendCloseStdin()]);

    expect(calls.map((c) => c.url)).toEqual([
      `${DATAPLANE}/execute/stream/stdin?command_id=cmd-1`,
      `${DATAPLANE}/execute/stream/stdin?command_id=cmd-1&close=true`,
    ]);
    expect(calls.map((c) => c.body)).toEqual(["hello\n", ""]);
    expect(calls.every((c) => !c.retry)).toBe(true);
    expect(calls[0].headers.get("content-type")).toBe(
      "application/octet-stream",
    );
  });

  it("names a write the command did not read", async () => {
    const [fetchFn] = dataplane(
      json(
        { detail: { error: "StdinNotRead", message: "not read in 30s" } },
        409,
      ),
    );
    const [, control] = runSseStream(fetchFn, DATAPLANE, payload);

    const write = control.sendInput("x");

    await expect(write).rejects.toBeInstanceOf(LangSmithSandboxOperationError);
    await expect(write).rejects.toMatchObject({
      errorType: "StdinNotRead",
      operation: "sendInput",
    });
  });

  it("kills the command, and treats one already gone as killed", async () => {
    const [fetchFn, calls] = dataplane(
      new Response(null, { status: 204 }),
      json({ detail: { error: "CommandNotFound" } }, 404),
    );
    const [, control] = runSseStream(fetchFn, DATAPLANE, payload);

    await control.sendKill();
    await control.sendKill();

    expect(control.killed).toBe(true);
    expect(calls.map((c) => [c.url, c.body])).toEqual([
      [`${DATAPLANE}/execute/stream/kill`, { command_id: "cmd-1" }],
      [`${DATAPLANE}/execute/stream/kill`, { command_id: "cmd-1" }],
    ]);
  });
});
