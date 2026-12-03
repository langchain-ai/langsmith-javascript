import { EventEmitter } from "node:events";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
  LangSmithSandboxConnectionError,
  LangSmithSandboxRetryableConnectionError,
} from "../sandbox/errors.js";

const response = {
  statusCode: 503,
  headers: {} as Record<string, string>,
  resume: jest.fn(),
};
const request = { destroy: jest.fn() };

let nextSocketMode: "reject" | "open" = "reject";
let lastMockSocket: MockWebSocket | null = null;

class MockWebSocket extends EventEmitter {
  readyState = 0;
  sent: string[] = [];
  closeCalls = 0;

  constructor() {
    super();
    lastMockSocket = this;
    const mode = nextSocketMode;
    queueMicrotask(() => {
      if (mode === "open") {
        this.readyState = 1;
        this.emit("open");
      } else {
        this.emit("unexpected-response", request, response);
      }
    });
  }

  send(data: string) {
    this.sent.push(data);
  }

  close() {
    this.closeCalls += 1;
    this.readyState = 3;
    this.emit("close", 1005, Buffer.from(""));
  }
}

jest.unstable_mockModule("ws", () => ({ default: MockWebSocket }));

const { runWsStream, reconnectWsStream } = await import(
  "../sandbox/ws_execute.js"
);
const { CommandHandle } = await import("../sandbox/command_handle.js");

async function rejectedUpgrade(statusCode: number): Promise<unknown> {
  response.statusCode = statusCode;
  const [stream] = await runWsStream(
    "https://dp.example.com/sb-123",
    undefined,
    "echo hi",
  );
  return stream.next();
}

describe("WebSocket upgrade rejection", () => {
  beforeEach(() => {
    nextSocketMode = "reject";
    lastMockSocket = null;
    response.headers = {};
    response.resume.mockClear();
    request.destroy.mockClear();
  });

  it.each([429, 500, 502, 503, 504])(
    "treats HTTP %i as retryable",
    async (statusCode) => {
      await expect(rejectedUpgrade(statusCode)).rejects.toBeInstanceOf(
        LangSmithSandboxRetryableConnectionError,
      );
      expect(response.resume).toHaveBeenCalledTimes(1);
      expect(request.destroy).toHaveBeenCalledTimes(1);
    },
  );

  it("treats HTTP 429 as retryable and preserves Retry-After", async () => {
    response.headers = { "retry-after": "10" };

    const error = await rejectedUpgrade(429).catch(
      (rejection: unknown) => rejection,
    );

    expect(error).toBeInstanceOf(LangSmithSandboxRetryableConnectionError);
    expect(error).toHaveProperty("retryAfterSeconds", 10);
  });

  it.each(["", "-1", "nan", "Infinity"])(
    "ignores unusable Retry-After %p",
    async (retryAfter) => {
      response.headers = { "retry-after": retryAfter };

      const error = await rejectedUpgrade(429).catch(
        (rejection: unknown) => rejection,
      );

      expect(error).toHaveProperty("retryAfterSeconds", undefined);
    },
  );

  it.each([400, 401, 403, 404, 505])(
    "keeps HTTP %i permanent",
    async (statusCode) => {
      const error = await rejectedUpgrade(statusCode).catch(
        (rejection: unknown) => rejection,
      );
      expect(error).toBeInstanceOf(LangSmithSandboxConnectionError);
      expect(error).not.toBeInstanceOf(
        LangSmithSandboxRetryableConnectionError,
      );
    },
  );
});

describe("reconnectWsStream eager connect", () => {
  beforeEach(() => {
    nextSocketMode = "open";
    lastMockSocket = null;
  });

  it("binds the socket eagerly so kill() works before iteration and early frames are buffered", async () => {
    const [stream, control] = await reconnectWsStream(
      "https://dp.example.com/sb-123",
      "test-key",
      "cmd-123",
    );
    const ws = lastMockSocket!;
    const handle = new CommandHandle(stream, control, {} as any, {
      commandId: "cmd-123",
    });

    handle.kill();
    expect(ws.sent.map((raw) => JSON.parse(raw).type)).toEqual([
      "reconnect",
      "kill",
    ]);

    // Frames emitted before awaiting handle.result must be buffered, not dropped.
    ws.emit(
      "message",
      JSON.stringify({ type: "started", command_id: "cmd-123", pid: 7 }),
    );
    ws.emit("message", JSON.stringify({ type: "exit", exit_code: 137 }));

    const result = await handle.result;
    expect(result.exit_code).toBe(137);
    expect(ws.closeCalls).toBe(1);
  });

  it.each([
    [
      "run",
      () => runWsStream("https://dp.example.com/sb-123", undefined, "sleep 60"),
    ],
    [
      "reconnect",
      () =>
        reconnectWsStream(
          "https://dp.example.com/sb-123",
          undefined,
          "cmd-123",
        ),
    ],
  ])(
    "closes a quiet %s socket while waiting for command output",
    async (_, open) => {
      const [stream, control] = await open();
      const reconnect = jest.fn();
      const handle = new CommandHandle(stream, control, { reconnect } as any, {
        commandId: "cmd-123",
      });
      const pending = handle[Symbol.asyncIterator]().next();
      await new Promise<void>((resolve) => setImmediate(resolve));
      const ws = lastMockSocket!;

      await handle.close();
      await handle.close();

      await expect(pending).resolves.toMatchObject({ done: true });
      expect(ws.closeCalls).toBe(1);
      expect(reconnect).not.toHaveBeenCalled();
    },
  );

  it("closes a replacement socket when close() wins during reconnect", async () => {
    const [stream, control] = await reconnectWsStream(
      "https://dp.example.com/sb-123",
      undefined,
      "cmd-123",
    );
    const ws = lastMockSocket!;
    let finishReconnect!: (handle: InstanceType<typeof CommandHandle>) => void;
    const reconnect = jest.fn(
      () =>
        new Promise<InstanceType<typeof CommandHandle>>((resolve) => {
          finishReconnect = resolve;
        }),
    );
    const sandbox = { reconnect } as any;
    const handle = new CommandHandle(stream, control, sandbox, {
      commandId: "cmd-123",
    });
    const pending = handle[Symbol.asyncIterator]().next();
    ws.readyState = 3;
    ws.emit("close", 1001, Buffer.from(""));
    await new Promise<void>((resolve) => setImmediate(resolve));
    expect(reconnect).toHaveBeenCalledTimes(1);

    await handle.close();
    const [replacement, replacementControl] = await reconnectWsStream(
      "https://dp.example.com/sb-123",
      undefined,
      "cmd-123",
    );
    const replacementSocket = lastMockSocket!;
    finishReconnect(
      new CommandHandle(replacement, replacementControl, sandbox, {
        commandId: "cmd-123",
      }),
    );

    await expect(pending).resolves.toMatchObject({ done: true });
    expect(replacementSocket.closeCalls).toBe(1);
  });
});
