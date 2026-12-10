/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable prefer-const */
/* eslint-disable no-process-env */
/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { jest, describe, expect, afterEach, it } from "@jest/globals";
import { v4 as uuidv4 } from "../utils/uuid/src/index.js";
import { Client, mergeRuntimeEnvIntoRun } from "../client.js";
import { convertToDottedOrderFormat, RunTree } from "../run_trees.js";
import type { KVMap, RunCreate } from "../schemas.js";

const parseMockRequestBody = async (
  body: string | Uint8Array | ReadableStream,
) => {
  if (typeof body === "string") {
    return JSON.parse(body);
  }

  let rawMultipart;
  if (body instanceof ReadableStream) {
    // Clone the stream in case we need to retry without decompression
    const [stream1, stream2] = body.tee();
    try {
      rawMultipart = await new Response(
        stream1.pipeThrough(new DecompressionStream("gzip")),
      ).text();
    } catch {
      // If gzip decompression fails, try reading as plain text
      rawMultipart = await new Response(stream2).text();
    }
  } else {
    rawMultipart = new TextDecoder().decode(body);
  }

  if (rawMultipart.trim().startsWith("{")) {
    return JSON.parse(rawMultipart);
  }
  // Parse the multipart form data boundary from the raw text
  const boundary = rawMultipart.split("\r\n")[0].trim();
  // Split the multipart body into individual parts
  const parts = rawMultipart.split(boundary).slice(1, -1);

  const entries: [string, any][] = parts.map((part) => {
    const [headers, ...contentParts] = part.trim().split("\r\n\r\n");
    const content = contentParts.join("\r\n\r\n");
    // Extract the name from Content-Disposition header
    const nameMatch = headers.match(/name="([^"]+)"/);
    const name = nameMatch ? nameMatch[1] : "";
    return [name, content.trim()];
  });
  const reconstructedBody: any = {
    post: [],
    patch: [],
  };
  for (const [key, value] of entries) {
    let [method, id, type] = key.split(".");
    let parsedValue;
    try {
      parsedValue = JSON.parse(value);
    } catch {
      parsedValue = value;
    }
    if (method === "feedback") {
      (reconstructedBody.feedback ??= []).push(parsedValue);
      continue;
    }
    if (!(method in reconstructedBody)) {
      throw new Error(`${method} must be "post", "patch" or "feedback"`);
    }
    if (!type) {
      reconstructedBody[method as keyof typeof reconstructedBody].push(
        parsedValue,
      );
    } else {
      for (const item of reconstructedBody[method]) {
        if (item.id === id) {
          item[type] = parsedValue;
        }
      }
    }
  }
  return reconstructedBody;
};

it.each([
  ["automatic multipart", false, false],
  ["automatic gzip multipart", false, true],
  ["manual flush", true, false],
] as const)(
  "isolates a feedback config mismatch from traces and other feedback: %s",
  async (_mode, manualFlushMode, gzip) => {
    const runId = uuidv4();
    const sessionId = uuidv4();
    const accepted: string[] = [];
    const errors = jest.spyOn(console, "error").mockImplementation(() => {});
    const mismatch = "feedback config does not match the enforced config";
    const fetchImplementation = jest.fn<typeof fetch>(async (url, init) => {
      if (String(url).endsWith("/info")) {
        return Response.json({
          batch_ingest_config: { use_multipart_endpoint: true },
          instance_flags: { gzip_body_enabled: gzip },
        });
      }
      if (String(url).endsWith("/runs/multipart")) {
        const body = await parseMockRequestBody(new Response(init?.body).body!);
        if (body.feedback?.some((f: any) => f.feedback_config?.max === 10)) {
          return new Response(mismatch, { status: 400 });
        }
        accepted.push(...body.post.map((run: RunCreate) => run.id));
        accepted.push(
          ...(body.feedback ?? []).map((f: any) => `batch:${f.key}`),
        );
        return Response.json({});
      }
      expect(String(url)).toBe("http://localhost:1984/feedback");
      const feedback = await new Response(init?.body).json();
      if (!accepted.includes(feedback.run_id)) {
        return new Response("run has not been submitted", { status: 409 });
      }
      if (feedback.feedback_config?.max === 10) {
        return new Response(mismatch, { status: 400 });
      }
      expect(feedback.feedback_source.metadata.recordId).toBe(
        "9007199254740993",
      );
      accepted.push(`direct:${feedback.key}`);
      return Response.json({});
    });
    const client = new Client({
      apiUrl: "http://localhost:1984",
      apiKey: "test-api-key",
      fetchImplementation,
      callerOptions: { maxRetries: 0 },
      manualFlushMode,
    });
    const { dottedOrder } = convertToDottedOrderFormat(
      Date.now() / 1000,
      runId,
    );
    await client.createRun({
      id: runId,
      project_name: "test_project",
      name: "test_run",
      run_type: "llm",
      inputs: {},
      trace_id: runId,
      dotted_order: dottedOrder,
    });
    const params = { runId, traceId: runId, sessionId, score: 1 };
    await client.createFeedback({ ...params, key: "plain" });
    try {
      const results = await client.logEvaluationFeedback(
        [
          {
            key: "first",
            score: 1,
            feedbackConfig: { type: "continuous", max: 5 },
          },
          {
            key: "invalid",
            score: 1,
            feedbackConfig: { type: "continuous", max: 10 },
          },
          {
            key: "valid",
            score: 1,
            feedbackConfig: { type: "continuous", max: 5 },
          },
        ],
        { id: runId, trace_id: runId, session_id: sessionId } as any,
        { recordId: 9007199254740993n },
      );
      expect(results.map(({ key }) => key)).toEqual([
        "first",
        "invalid",
        "valid",
      ]);
      if (manualFlushMode) {
        expect(accepted).toEqual([]);
        await client.flush();
      } else {
        await client.awaitPendingTraceBatches();
      }
      expect(accepted).toEqual([
        runId,
        "batch:plain",
        "direct:first",
        "direct:valid",
      ]);
      expect(errors).toHaveBeenCalledWith(
        expect.stringContaining("invalid"),
        expect.objectContaining({ message: expect.stringContaining(mismatch) }),
      );
    } finally {
      errors.mockRestore();
    }
  },
);

it.each([false, true])(
  "sends isolated feedback without waiting for an unrelated upload (gzip: %s)",
  async (gzip) => {
    const runId = uuidv4();
    const unrelatedId = uuidv4();
    let finishUnrelated!: () => void;
    const holdUnrelated = new Promise<void>((resolve) => {
      finishUnrelated = resolve;
    });
    let notifyUnrelatedStarted!: () => void;
    const unrelatedStarted = new Promise<void>((resolve) => {
      notifyUnrelatedStarted = resolve;
    });
    let notifyFeedbackSent!: () => void;
    const feedbackSent = new Promise<void>((resolve) => {
      notifyFeedbackSent = resolve;
    });
    let targetUploaded = false;
    let feedbackBeforeTarget = false;
    const client = new Client({
      apiUrl: "http://localhost:1984",
      apiKey: "test-api-key",
      batchSizeLimit: 1,
      fetchImplementation: async (url, init) => {
        if (String(url).endsWith("/info")) {
          return Response.json({
            batch_ingest_config: { use_multipart_endpoint: true },
            instance_flags: { gzip_body_enabled: gzip },
          });
        }
        if (String(url).endsWith("/runs/multipart")) {
          const body = await parseMockRequestBody(
            new Response(init?.body).body!,
          );
          if (body.post.some((run: RunCreate) => run.id === unrelatedId)) {
            notifyUnrelatedStarted();
            await holdUnrelated;
          } else {
            targetUploaded = true;
          }
        } else if (String(url).endsWith("/feedback")) {
          feedbackBeforeTarget = !targetUploaded;
          notifyFeedbackSent();
        }
        return Response.json({});
      },
    });
    const createRun = (id: string) =>
      client.createRun({
        id,
        project_name: "test_project",
        name: "test_run",
        run_type: "llm",
        inputs: {},
        trace_id: id,
        dotted_order: convertToDottedOrderFormat(Date.now() / 1000, id)
          .dottedOrder,
      });
    let deadline: ReturnType<typeof setTimeout> | undefined;
    const beforeDeadline = new Promise<never>((_, reject) => {
      deadline = setTimeout(
        () =>
          reject(
            new Error(
              "Feedback did not progress while an unrelated upload was held",
            ),
          ),
        2500,
      );
    });
    try {
      await createRun(unrelatedId);
      await Promise.race([unrelatedStarted, beforeDeadline]);
      await createRun(runId);
      const queued = client.createFeedback({
        runId,
        traceId: runId,
        sessionId: uuidv4(),
        key: "quality",
        score: 1,
        feedbackConfig: { type: "continuous", max: 5 },
      });
      await Promise.race([Promise.all([queued, feedbackSent]), beforeDeadline]);
      expect(feedbackBeforeTarget).toBe(false);
    } finally {
      clearTimeout(deadline);
      finishUnrelated();
      await client.awaitPendingTraceBatches();
    }
  },
);

it.each([false, true])(
  "flush waits for automatic configured feedback (gzip: %s)",
  async (gzip) => {
    const runId = uuidv4();
    let notifyFeedbackStarted!: () => void;
    const feedbackStarted = new Promise<void>((resolve) => {
      notifyFeedbackStarted = resolve;
    });
    let finishFeedback!: () => void;
    const holdFeedback = new Promise<void>((resolve) => {
      finishFeedback = resolve;
    });
    const client = new Client({
      apiUrl: "http://localhost:1984",
      apiKey: "test-api-key",
      fetchImplementation: async (url) => {
        if (String(url).endsWith("/info")) {
          return Response.json({
            batch_ingest_config: { use_multipart_endpoint: true },
            instance_flags: { gzip_body_enabled: gzip },
          });
        }
        if (String(url).endsWith("/feedback")) {
          notifyFeedbackStarted();
          await holdFeedback;
        }
        return Response.json({});
      },
    });
    await client.createRun({
      id: runId,
      project_name: "test_project",
      name: "test_run",
      run_type: "llm",
      inputs: {},
      trace_id: runId,
      dotted_order: convertToDottedOrderFormat(Date.now() / 1000, runId)
        .dottedOrder,
    });
    await client.createFeedback({
      runId,
      traceId: runId,
      sessionId: uuidv4(),
      key: "quality",
      score: 1,
      feedbackConfig: { type: "continuous", max: 5 },
    });
    let flushed = false;
    const flush = client.flush().then(() => {
      flushed = true;
    });
    try {
      await feedbackStarted;
      await new Promise<void>((resolve) => setImmediate(resolve));
      expect(flushed).toBe(false);
    } finally {
      finishFeedback();
      await flush;
      await client.awaitPendingTraceBatches();
    }
  },
);

// prettier-ignore
const ENDPOINT_TYPES = [
  "batch",
  "multipart",
];

describe.each(ENDPOINT_TYPES)(
  "Batch client tracing with %s endpoint",
  (endpointType) => {
    const extraBatchIngestConfig =
      endpointType === "batch"
        ? {
            use_multipart_endpoint: false,
          }
        : {
            use_multipart_endpoint: true,
          };
    const extraInstanceFlags = {
      gzip_body_enabled: true,
    };
    const expectedTraceURL =
      endpointType === "batch"
        ? "https://api.smith.langchain.com/runs/batch"
        : "https://api.smith.langchain.com/runs/multipart";

    let testClients: any[] = [];

    const createClient = (
      config: any,
      mockFetch?: jest.MockedFunction<typeof fetch>,
    ) => {
      const client = new Client({
        ...config,
        fetchImplementation: mockFetch,
      });
      testClients.push(client);
      return client;
    };

    const createMockFetch = (callsArray: any[]) => {
      return jest.fn((...args: any[]) => {
        // Only count calls to batch/multipart endpoints, not info calls
        if (args[0]?.includes("/runs/")) {
          callsArray.push(args);
        }
        return Promise.resolve({
          ok: true,
          text: () => Promise.resolve(""),
        } as Response);
      });
    };

    afterEach(async () => {
      // Clean up all clients created during the test
      for (const client of testClients) {
        try {
          await client.awaitPendingTraceBatches();
        } catch {
          // Ignore cleanup errors
        }
      }
      testClients = [];

      // Wait for any pending async operations to complete
      await new Promise((resolve) => setTimeout(resolve, 100));
      jest.clearAllMocks();
      jest.clearAllTimers();
      jest.useRealTimers();
    });

    it("should create a batched run with the given input", async () => {
      const calls: any[] = [];
      const mockFetch = createMockFetch(calls);

      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";

      const runId = uuidv4();
      const { dottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        runId,
      );
      await client.createRun({
        id: runId,
        project_name: projectName,
        name: "test_run",
        run_type: "llm",
        inputs: { text: "hello world" },
        trace_id: runId,
        dotted_order: dottedOrder,
      });

      await new Promise((resolve) => setTimeout(resolve, 300));

      const calledRequestParam: any = calls[0][1];
      expect(calls[0][0]).toBe(expectedTraceURL);
      expect(await parseMockRequestBody(calledRequestParam?.body)).toEqual({
        post: [
          expect.objectContaining({
            id: runId,
            run_type: "llm",
            inputs: {
              text: "hello world",
            },
            trace_id: runId,
            dotted_order: dottedOrder,
          }),
        ],
        patch: [],
      });
    });

    it("should send feedback with a trace ID alongside the trace", async () => {
      const calls: [string, RequestInit][] = [];
      const mockFetch = jest.fn((url: any, init: any) => {
        calls.push([String(url), init]);
        return Promise.resolve(
          new Response("{}", {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
        );
      });
      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
        },
        mockFetch as any,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });

      const runId = uuidv4();
      const sessionId = uuidv4();
      const { dottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        runId,
      );
      await client.createRun({
        id: runId,
        project_name: "__test_batch",
        name: "test_run",
        run_type: "llm",
        inputs: { text: "hello world" },
        trace_id: runId,
        dotted_order: dottedOrder,
      });
      const startTime = Date.UTC(2026, 0, 2, 3, 4, 5);
      const feedbacks = await Promise.all(
        ["correctness", "helpfulness", "latency"].map((key) =>
          client.createFeedback({
            runId,
            traceId: runId,
            sessionId,
            key,
            score: 1,
            startTime,
          }),
        ),
      );
      await client.awaitPendingTraceBatches();

      const feedbackIds = feedbacks.map((feedback) => feedback.id);
      if (endpointType === "multipart") {
        expect(calls.map(([url]) => url)).toEqual([expectedTraceURL]);
        const body = await parseMockRequestBody(calls[0][1].body as any);
        expect(body.post).toEqual([expect.objectContaining({ id: runId })]);
        expect(body.feedback).toEqual(
          feedbackIds.map((id) =>
            expect.objectContaining({
              id,
              run_id: runId,
              trace_id: runId,
              session_id: sessionId,
              score: 1,
              start_time: "2026-01-02T03:04:05.000Z",
            }),
          ),
        );
      } else {
        const feedbackCalls = calls.filter(([url]) =>
          url.endsWith("/feedback"),
        );
        expect(
          feedbackCalls.map(([, init]) => JSON.parse(init.body as string).id),
        ).toEqual(feedbackIds);
      }
    });

    it("should send feedback that multipart can't carry directly", async () => {
      const calls: [string, RequestInit][] = [];
      const mockFetch = jest.fn((url: any, init: any) => {
        calls.push([String(url), init]);
        return Promise.resolve(
          new Response("{}", {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
        );
      });
      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
        },
        mockFetch as any,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });

      const runId = uuidv4();
      await client.createFeedback({
        runId,
        traceId: runId,
        sessionId: uuidv4(),
        key: "correctness",
        score: 1,
        extendTraceRetention: false,
      });
      const projectId = uuidv4();
      await client.createFeedback({
        projectId,
        traceId: runId,
        key: "correctness",
        score: 1,
      });

      expect(calls.map(([url]) => url)).toEqual([
        "https://api.smith.langchain.com/feedback",
        "https://api.smith.langchain.com/feedback",
      ]);
      expect(JSON.parse(calls[0][1].body as string)).toEqual(
        expect.objectContaining({ extend_trace_retention: false }),
      );
      expect(JSON.parse(calls[1][1].body as string)).toEqual(
        expect.objectContaining({ run_id: null, session_id: projectId }),
      );
    });

    it("should hide inputs and outputs", async () => {
      const calls: any[] = [];
      const mockFetch = createMockFetch(calls);

      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
          hideInputs: () => ({ hidden: "inputs" }),
          hideOutputs: () => ({ hidden: "outputs" }),
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";

      const runId = uuidv4();
      const { dottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        runId,
      );
      await client.createRun({
        id: runId,
        project_name: projectName,
        name: "test_run",
        run_type: "llm",
        inputs: { text: "hello world" },
        outputs: { text: "hello world" },
        trace_id: runId,
        dotted_order: dottedOrder,
      });

      await new Promise((resolve) => setTimeout(resolve, 300));

      const calledRequestParam: any = calls[0][1];
      expect(calls[0][0]).toBe(expectedTraceURL);
      expect(await parseMockRequestBody(calledRequestParam?.body)).toEqual({
        post: [
          expect.objectContaining({
            id: runId,
            run_type: "llm",
            inputs: {
              hidden: "inputs",
            },
            outputs: {
              hidden: "outputs",
            },
            trace_id: runId,
            dotted_order: dottedOrder,
          }),
        ],
        patch: [],
      });
    });

    it("should hide inputs and outputs with an async function", async () => {
      const calls: any[] = [];
      const mockFetch = createMockFetch(calls);

      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
          hideInputs: async () => ({ hidden: "inputs" }),
          hideOutputs: async () => ({ hidden: "outputs" }),
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";

      const runId = uuidv4();
      const { dottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        runId,
      );
      await client.createRun({
        id: runId,
        project_name: projectName,
        name: "test_run",
        run_type: "llm",
        inputs: { text: "hello world" },
        outputs: { text: "hello world" },
        trace_id: runId,
        dotted_order: dottedOrder,
      });

      await new Promise((resolve) => setTimeout(resolve, 300));

      const calledRequestParam: any = calls[0][1];
      expect(calls[0][0]).toBe(expectedTraceURL);
      expect(await parseMockRequestBody(calledRequestParam?.body)).toEqual({
        post: [
          expect.objectContaining({
            id: runId,
            run_type: "llm",
            inputs: {
              hidden: "inputs",
            },
            outputs: {
              hidden: "outputs",
            },
            trace_id: runId,
            dotted_order: dottedOrder,
          }),
        ],
        patch: [],
      });
    });

    it.each([
      [true, {}], // should hide metadata
      [false, { random: 123 }], // should keep metadata
      [undefined, { random: 123 }], // should keep metadata
      [
        function syncFn(metadata: KVMap) {
          return { ...metadata, hidden: "metadata" };
        },
        { random: 123, hidden: "metadata" },
      ], // should hide metadata
      [
        async function asyncFn(metadata: KVMap) {
          return { ...metadata, hidden: "metadata" };
        },
        { random: 123, hidden: "metadata" },
      ], // should hide metadata
    ])("should hide metadata: %p", async (hideMetadata, expectedMetadata) => {
      const calls: any[] = [];
      const mockFetch = createMockFetch(calls);

      const client = createClient(
        { apiKey: "test-api-key", autoBatchTracing: true, hideMetadata },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";

      const runId = uuidv4();
      const { dottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        runId,
      );
      await client.createRun({
        id: runId,
        project_name: projectName,
        name: "test_run",
        run_type: "llm",
        inputs: { text: "hello world" },
        outputs: { text: "hello world" },
        extra: { metadata: { random: 123 } },
        trace_id: runId,
        dotted_order: dottedOrder,
      });

      await new Promise((resolve) => setTimeout(resolve, 300));

      const calledRequestParam: any = calls[0][1];
      expect(calls[0][0]).toBe(expectedTraceURL);

      const reqBody = await parseMockRequestBody(calledRequestParam?.body);
      expect(reqBody).toEqual({
        post: [
          expect.objectContaining({
            id: runId,
            run_type: "llm",
            inputs: { text: "hello world" },
            trace_id: runId,
            dotted_order: dottedOrder,
            extra: { metadata: expectedMetadata, runtime: expect.any(Object) },
          }),
        ],
        patch: [],
      });
      expect(reqBody.post[0].extra.metadata).toEqual(expectedMetadata);
    });

    it("should not throw an error if fetch fails for batch requests", async () => {
      const calls: any[] = [];
      const mockFetch = jest.fn((...args: any[]) => {
        calls.push(args);
        throw new Error("Totally expected mock error");
      });

      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";

      const runId = uuidv4();
      const { dottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        runId,
      );

      await client.createRun({
        id: runId,
        project_name: projectName,
        name: "test_run",
        run_type: "llm",
        inputs: { text: "hello world" },
        trace_id: runId,
        dotted_order: dottedOrder,
      });

      await new Promise((resolve) => setTimeout(resolve, 300));
    });

    it("Create + update batching should merge into a single call", async () => {
      const calls: any[] = [];
      const mockFetch = createMockFetch(calls);

      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";

      const runId = uuidv4();
      const { dottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        runId,
      );
      await client.createRun({
        id: runId,
        project_name: projectName,
        name: "test_run",
        run_type: "llm",
        inputs: { text: "hello world" },
        trace_id: runId,
        dotted_order: dottedOrder,
      });

      const endTime = Math.floor(new Date().getTime() / 1000);

      await client.updateRun(runId, {
        outputs: { output: ["Hi"] },
        dotted_order: dottedOrder,
        trace_id: runId,
        end_time: endTime,
      });

      await client.awaitPendingTraceBatches();

      const calledRequestParam: any = calls[0][1];
      expect(calls[0][0]).toBe(expectedTraceURL);
      expect(await parseMockRequestBody(calledRequestParam?.body)).toEqual({
        post: [
          expect.objectContaining({
            id: runId,
            run_type: "llm",
            inputs: {
              text: "hello world",
            },
            outputs: {
              output: ["Hi"],
            },
            end_time: endTime,
            trace_id: runId,
            dotted_order: dottedOrder,
          }),
        ],
        patch: [],
      });
    });

    it("should preserve workspace override for auto-batched create and update", async () => {
      const calls: any[] = [];
      const mockFetch = createMockFetch(calls);

      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });

      const projectName = "__test_batch";
      const workspaceId = "override-workspace-id";
      const createRunId = uuidv4();
      const updateRunId = uuidv4();
      const { dottedOrder: createDottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        createRunId,
      );
      const { dottedOrder: updateDottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        updateRunId,
      );

      await client.createRun(
        {
          id: createRunId,
          project_name: projectName,
          name: "test_create_run",
          run_type: "llm",
          inputs: { text: "hello world" },
          trace_id: createRunId,
          dotted_order: createDottedOrder,
        },
        { workspaceId },
      );

      await client.updateRun(
        updateRunId,
        {
          outputs: { output: ["Hi"] },
          dotted_order: updateDottedOrder,
          trace_id: updateRunId,
        },
        { workspaceId },
      );

      await client.awaitPendingTraceBatches();

      const calledRequestParam: any = calls[0][1];
      expect(calls[0][0]).toBe(expectedTraceURL);
      expect(calledRequestParam.headers["x-tenant-id"]).toBe(workspaceId);
      expect(await parseMockRequestBody(calledRequestParam?.body)).toEqual({
        post: [
          expect.objectContaining({
            id: createRunId,
            trace_id: createRunId,
            dotted_order: createDottedOrder,
          }),
        ],
        patch: [
          expect.objectContaining({
            id: updateRunId,
            outputs: {
              output: ["Hi"],
            },
            trace_id: updateRunId,
            dotted_order: updateDottedOrder,
          }),
        ],
      });
    });

    it("should split runs with different workspaces into separate batches", async () => {
      const calls: any[] = [];
      const mockFetch = createMockFetch(calls);

      const client = createClient(
        {
          apiKey: "test-api-key",
          workspaceId: "default-workspace-id",
          autoBatchTracing: true,
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });

      const projectName = "__test_batch";
      const overrideWorkspaceId = "override-workspace-id";
      const defaultRunId = uuidv4();
      const overrideRunId = uuidv4();
      const { dottedOrder: defaultDottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        defaultRunId,
      );
      const { dottedOrder: overrideDottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        overrideRunId,
      );

      // Uses the client's default workspace (no override).
      await client.createRun({
        id: defaultRunId,
        project_name: projectName,
        name: "default_workspace_run",
        run_type: "llm",
        inputs: { text: "default" },
        trace_id: defaultRunId,
        dotted_order: defaultDottedOrder,
      });

      // Overrides the workspace for this run only.
      await client.createRun(
        {
          id: overrideRunId,
          project_name: projectName,
          name: "override_workspace_run",
          run_type: "llm",
          inputs: { text: "override" },
          trace_id: overrideRunId,
          dotted_order: overrideDottedOrder,
        },
        { workspaceId: overrideWorkspaceId },
      );

      await client.awaitPendingTraceBatches();

      // The two runs must land in two separate destination batches keyed by
      // workspace, each carrying the correct x-tenant-id header.
      expect(calls.length).toBe(2);

      const callsByTenant: Record<string, any> = {};
      for (const [url, requestParam] of calls) {
        expect(url).toBe(expectedTraceURL);
        callsByTenant[requestParam.headers["x-tenant-id"]] = requestParam;
      }

      expect(Object.keys(callsByTenant).sort()).toEqual(
        ["default-workspace-id", overrideWorkspaceId].sort(),
      );
      expect(
        await parseMockRequestBody(callsByTenant["default-workspace-id"].body),
      ).toEqual({
        post: [
          expect.objectContaining({
            id: defaultRunId,
            trace_id: defaultRunId,
            dotted_order: defaultDottedOrder,
          }),
        ],
        patch: [],
      });
      expect(
        await parseMockRequestBody(callsByTenant[overrideWorkspaceId].body),
      ).toEqual({
        post: [
          expect.objectContaining({
            id: overrideRunId,
            trace_id: overrideRunId,
            dotted_order: overrideDottedOrder,
          }),
        ],
        patch: [],
      });
    });

    it("server info fetch should retry even if initial call fails", async () => {
      const calls: any[] = [];
      const mockFetch = createMockFetch(calls);

      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
        },
        mockFetch,
      );
      let serverInfoFailedOnce = false;
      jest
        .spyOn(client as any, "_ensureServerInfo")
        .mockImplementationOnce(async () => {
          serverInfoFailedOnce = true;
          throw new Error("[MOCK] Connection error.");
        });
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";

      const runId = uuidv4();
      const { dottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        runId,
      );
      await client.createRun({
        id: runId,
        project_name: projectName,
        name: "test_run",
        run_type: "llm",
        inputs: { text: "hello world" },
        trace_id: runId,
        dotted_order: dottedOrder,
      });

      const endTime = Math.floor(new Date().getTime() / 1000);

      await client.updateRun(runId, {
        outputs: { output: ["Hi"] },
        dotted_order: dottedOrder,
        trace_id: runId,
        end_time: endTime,
      });

      await client.awaitPendingTraceBatches();

      expect(serverInfoFailedOnce).toBe(true);

      const calledRequestParam: any = calls[0][1];
      expect(calls[0][0]).toBe(expectedTraceURL);
      expect(await parseMockRequestBody(calledRequestParam?.body)).toEqual({
        post: [
          expect.objectContaining({
            id: runId,
            run_type: "llm",
            inputs: {
              text: "hello world",
            },
            outputs: {
              output: ["Hi"],
            },
            end_time: endTime,
            trace_id: runId,
            dotted_order: dottedOrder,
          }),
        ],
        patch: [],
      });
    });

    it("should immediately trigger a batch on root run end if blockOnRootRunFinalization is set", async () => {
      const calls: any[] = [];
      const mockFetch = createMockFetch(calls);

      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
          blockOnRootRunFinalization: true,
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";

      const runId = uuidv4();
      const { dottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        runId,
      );
      await client.createRun({
        id: runId,
        project_name: projectName,
        name: "test_run",
        run_type: "llm",
        inputs: { text: "hello world" },
        trace_id: runId,
        dotted_order: dottedOrder,
      });

      // Wait for first batch to send
      await new Promise((resolve) => setTimeout(resolve, 300));

      const endTime = Math.floor(new Date().getTime() / 1000);

      // A root run finishing triggers the second batch
      await client.updateRun(runId, {
        outputs: { output: ["Hi"] },
        dotted_order: dottedOrder,
        trace_id: runId,
        end_time: endTime,
      });

      const runId2 = uuidv4();
      const { dottedOrder: dottedOrder2 } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        runId2,
      );

      // Will send in a third batch, even though it's triggered around the same time as the update
      await client.createRun({
        id: runId2,
        project_name: projectName,
        name: "test_run",
        run_type: "llm",
        inputs: { text: "hello world 2" },
        trace_id: runId2,
        dotted_order: dottedOrder2,
      });

      await new Promise((resolve) => setTimeout(resolve, 300));

      const calledRequestParam: any = calls[0][1];
      const calledRequestParam2: any = calls[1][1];
      const calledRequestParam3: any = calls[2][1];
      expect(calls[0][0]).toBe(expectedTraceURL);
      expect(calls[1][0]).toBe(expectedTraceURL);
      expect(calls[2][0]).toBe(expectedTraceURL);
      expect(await parseMockRequestBody(calledRequestParam?.body)).toEqual({
        post: [
          expect.objectContaining({
            id: runId,
            run_type: "llm",
            inputs: {
              text: "hello world",
            },
            trace_id: runId,
            dotted_order: dottedOrder,
          }),
        ],
        patch: [],
      });

      expect(await parseMockRequestBody(calledRequestParam2?.body)).toEqual({
        post: [],
        patch: [
          expect.objectContaining({
            id: runId,
            dotted_order: dottedOrder,
            trace_id: runId,
            end_time: endTime,
            outputs: {
              output: ["Hi"],
            },
          }),
        ],
      });
      expect(await parseMockRequestBody(calledRequestParam3?.body)).toEqual({
        post: [
          expect.objectContaining({
            id: runId2,
            run_type: "llm",
            inputs: {
              text: "hello world 2",
            },
            trace_id: runId2,
            dotted_order: dottedOrder2,
          }),
        ],
        patch: [],
      });

      // Clean up any pending batches
      await client.awaitPendingTraceBatches();
    });

    it("should not trigger a batch on root run end and instead batch call with previous batch if blockOnRootRunFinalization is false", async () => {
      const calls: any[] = [];
      const mockFetch = createMockFetch(calls);

      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
          blockOnRootRunFinalization: false,
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";

      const runId = uuidv4();
      const { dottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        runId,
      );
      await client.createRun({
        id: runId,
        project_name: projectName,
        name: "test_run",
        run_type: "llm",
        inputs: { text: "hello world" },
        trace_id: runId,
        dotted_order: dottedOrder,
      });

      expect((client as any).autoBatchQueue.items.length).toBe(1);
      // Wait for first batch to send
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect((client as any).autoBatchQueue.items.length).toBe(0);

      const endTime = Math.floor(new Date().getTime() / 1000);

      // Start the the second batch
      await client.updateRun(runId, {
        outputs: { output: ["Hi"] },
        dotted_order: dottedOrder,
        trace_id: runId,
        end_time: endTime,
      });

      const runId2 = uuidv4();
      const { dottedOrder: dottedOrder2 } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        runId2,
      );

      // Should aggregate on the second batch
      await client.createRun({
        id: runId2,
        project_name: projectName,
        name: "test_run",
        run_type: "llm",
        inputs: { text: "hello world 2" },
        trace_id: runId2,
        dotted_order: dottedOrder2,
      });

      // 2 runs in the queue
      expect((client as any).autoBatchQueue.items.length).toBe(2);
      await client.awaitPendingTraceBatches();
      expect((client as any).autoBatchQueue.items.length).toBe(0);

      expect(calls.length).toEqual(2);
      const calledRequestParam: any = calls[0][1];
      const calledRequestParam2: any = calls[1][1];
      expect(calls[0][0]).toBe(expectedTraceURL);
      expect(calls[1][0]).toBe(expectedTraceURL);
      expect(await parseMockRequestBody(calledRequestParam?.body)).toEqual({
        post: [
          expect.objectContaining({
            id: runId,
            run_type: "llm",
            inputs: {
              text: "hello world",
            },
            trace_id: runId,
            dotted_order: dottedOrder,
          }),
        ],
        patch: [],
      });

      expect(await parseMockRequestBody(calledRequestParam2?.body)).toEqual({
        post: [
          expect.objectContaining({
            id: runId2,
            run_type: "llm",
            inputs: {
              text: "hello world 2",
            },
            trace_id: runId2,
            dotted_order: dottedOrder2,
          }),
        ],
        patch: [
          expect.objectContaining({
            id: runId,
            dotted_order: dottedOrder,
            trace_id: runId,
            end_time: endTime,
            outputs: {
              output: ["Hi"],
            },
          }),
        ],
      });

      // Clean up any pending batches
      await client.awaitPendingTraceBatches();
    });

    it("should send traces above the batch size and see even batches", async () => {
      const calls: any[] = [];
      const mockFetch = createMockFetch(calls);

      const client = createClient(
        {
          apiKey: "test-api-key",
          batchSizeBytesLimit: 10000,
          autoBatchTracing: true,
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";

      const runIds = await Promise.all(
        [...Array(15)].map(async (_, i) => {
          const runId = uuidv4();
          const { dottedOrder } = convertToDottedOrderFormat(
            new Date().getTime() / 1000,
            runId,
          );
          const params = mergeRuntimeEnvIntoRun({
            id: runId,
            project_name: projectName,
            name: "test_run " + i,
            run_type: "llm",
            inputs: { text: "hello world " + i },
            trace_id: runId,
            dotted_order: dottedOrder,
          } as RunCreate);
          // Allow some extra space for other request properties
          const mockRunSize = 950;
          const padCount = mockRunSize - JSON.stringify(params).length;
          params.inputs.text = params.inputs.text + "x".repeat(padCount);
          await client.createRun(params);
          return runId;
        }),
      );

      await new Promise((resolve) => setTimeout(resolve, 10));

      const calledRequestParam: any = calls[0][1];
      const calledRequestParam2: any = calls[1][1];
      expect(calls[0][0]).toBe(expectedTraceURL);
      expect(calls[1][0]).toBe(expectedTraceURL);

      const firstBatchBody = await parseMockRequestBody(
        calledRequestParam?.body,
      );
      const secondBatchBody = await parseMockRequestBody(
        calledRequestParam2?.body,
      );

      const initialBatchBody =
        firstBatchBody.post.length === 10 ? firstBatchBody : secondBatchBody;
      const followupBatchBody =
        firstBatchBody.post.length === 10 ? secondBatchBody : firstBatchBody;

      // Queue should drain as soon as size limit is reached,
      // sending both batches
      expect(initialBatchBody).toEqual({
        post: runIds.slice(0, 10).map((runId, i) =>
          expect.objectContaining({
            id: runId,
            run_type: "llm",
            inputs: {
              text: expect.stringContaining("hello world " + i),
            },
            trace_id: runId,
          }),
        ),
        patch: [],
      });

      expect(followupBatchBody).toEqual({
        post: runIds.slice(10).map((runId, i) =>
          expect.objectContaining({
            id: runId,
            run_type: "llm",
            inputs: {
              text: expect.stringContaining("hello world " + (i + 10)),
            },
            trace_id: runId,
          }),
        ),
        patch: [],
      });
    });

    it("should send more traces than the size limit and see even batches", async () => {
      const calls: any[] = [];
      const mockFetch = createMockFetch(calls);

      const client = createClient(
        {
          apiKey: "test-api-key",
          batchSizeBytesLimit: 1000000,
          batchSizeLimit: 5,
          autoBatchTracing: true,
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";

      const runIds = await Promise.all(
        [...Array(9)].map(async (_, i) => {
          const runId = uuidv4();
          const { dottedOrder } = convertToDottedOrderFormat(
            new Date().getTime() / 1000,
            runId,
          );
          const params = mergeRuntimeEnvIntoRun({
            id: runId,
            project_name: projectName,
            name: "test_run " + i,
            run_type: "llm",
            inputs: { text: "hello world " + i },
            trace_id: runId,
            dotted_order: dottedOrder,
          } as RunCreate);
          await client.createRun(params);
          return runId;
        }),
      );

      await client.awaitPendingTraceBatches();

      expect(calls.length).toBe(2);

      const calledRequestParam: any = calls[0][1];
      const calledRequestParam2: any = calls[1][1];
      expect(calls[0][0]).toBe(expectedTraceURL);
      expect(calls[1][0]).toBe(expectedTraceURL);

      const firstBatchBody = await parseMockRequestBody(
        calledRequestParam?.body,
      );
      const secondBatchBody = await parseMockRequestBody(
        calledRequestParam2?.body,
      );

      const initialBatchBody =
        firstBatchBody.post.length === 5 ? firstBatchBody : secondBatchBody;
      const followupBatchBody =
        firstBatchBody.post.length === 5 ? secondBatchBody : firstBatchBody;

      // Queue should drain as soon as size limit is reached,
      // sending both batches
      expect(initialBatchBody).toEqual({
        post: runIds.slice(0, 5).map((runId, i) =>
          expect.objectContaining({
            id: runId,
            run_type: "llm",
            inputs: {
              text: expect.stringContaining("hello world " + i),
            },
            trace_id: runId,
          }),
        ),
        patch: [],
      });

      expect(followupBatchBody).toEqual({
        post: runIds.slice(5).map((runId, i) =>
          expect.objectContaining({
            id: runId,
            run_type: "llm",
            inputs: {
              text: expect.stringContaining("hello world " + (i + 5)),
            },
            trace_id: runId,
          }),
        ),
        patch: [],
      });
    });

    it("should sample and see proper batching", async () => {
      const calls: any[] = [];
      const mockFetch = createMockFetch(calls);

      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
          tracingSamplingRate: 0.5,
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";

      // Two of these are sampled in at rate 0.5 and two are filtered out
      // (XXH3-128 buckets: 10679, 87881, 769129, 982794), so the batch below
      // exercises both paths. Keep the mix if these are ever changed.
      const sampledIds = [
        "00000000-0000-0000-0000-000000000015",
        "00000000-0000-0000-0000-000000000009",
        "00000000-0000-0000-0000-000000000001",
        "00000000-0000-0000-0000-000000000004",
      ];
      const childIds = [
        "00000000-0000-0000-0000-000000000010",
        "00000000-0000-0000-0000-000000000011",
        "00000000-0000-0000-0000-000000000012",
        "00000000-0000-0000-0000-000000000013",
      ];
      const isSampled = (runId?: string) =>
        (client as any)._shouldSample(runId);

      const runParams = await Promise.all(
        sampledIds.map(async (runId, i) => {
          const { dottedOrder } = convertToDottedOrderFormat(
            new Date().getTime() / 1000,
            runId,
          );
          const params = mergeRuntimeEnvIntoRun({
            id: runId,
            project_name: projectName,
            name: "test_run " + i,
            run_type: "llm",
            inputs: { text: "hello world " + i },
            trace_id: runId,
            dotted_order: dottedOrder,
          } as RunCreate);
          await client.createRun(params);
          return params;
        }),
      );

      await client.awaitPendingTraceBatches();

      const calledRequestParam: any = calls[0][1];
      expect(calls[0][0]).toBe(expectedTraceURL);
      const batchBody = await parseMockRequestBody(calledRequestParam?.body);

      const childRunParams = await Promise.all(
        runParams.map(async (runParam, i) => {
          const runId = childIds[i];
          const { dottedOrder } = convertToDottedOrderFormat(
            new Date().getTime() / 1000,
            runId,
          );
          const params = mergeRuntimeEnvIntoRun({
            id: runId,
            project_name: projectName,
            name: "test_child_run " + i,
            run_type: "llm",
            inputs: { text: "child world " + i },
            trace_id: runParam.id,
            dotted_order: [runParam.dotted_order, dottedOrder].join("."),
          } as RunCreate);
          await client.createRun(params);
          await client.updateRun(runParam.id!, {
            outputs: { output: ["Hi"] },
            dotted_order: dottedOrder,
            trace_id: runParam.id,
            end_time: Math.floor(new Date().getTime() / 1000),
          });
          return params;
        }),
      );

      await client.awaitPendingTraceBatches();

      const calledRequestParam2: any = calls[1][1];
      expect(calls[1][0]).toBe(expectedTraceURL);

      const batchBody2 = await parseMockRequestBody(calledRequestParam2?.body);

      expect(batchBody).toEqual({
        post: runParams
          .map((runParam, i) => {
            if (isSampled(runParam.id)) {
              return expect.objectContaining({
                id: runParam.id,
                run_type: "llm",
                inputs: {
                  text: expect.stringContaining("hello world " + i),
                },
                trace_id: runParam.id,
              });
            } else {
              return undefined;
            }
          })
          .filter((item) => item !== undefined),
        patch: [],
      });

      const expectedPosts = childRunParams
        .map((childRunParam, i) => {
          // Sampling keys on trace_id, so a child follows its root's decision.
          if (isSampled(runParams[i].id)) {
            return expect.objectContaining({
              id: childRunParam.id,
              run_type: "llm",
              inputs: {
                text: expect.stringContaining("child world " + i),
              },
              trace_id: runParams[i].id,
            });
          } else {
            return undefined;
          }
        })
        .filter((item) => item !== undefined);
      const expectedPatches = runParams
        .map((runParam) => {
          if (isSampled(runParam.id)) {
            return expect.objectContaining({
              id: runParam.id,
              trace_id: runParam.id,
            });
          } else {
            return undefined;
          }
        })
        .filter((item) => item !== undefined);
      expect(batchBody2.post).toHaveLength(expectedPosts.length);
      expect(batchBody2.post).toEqual(expect.arrayContaining(expectedPosts));
      expect(batchBody2.patch).toHaveLength(expectedPatches.length);
      expect(batchBody2.patch).toEqual(expect.arrayContaining(expectedPatches));
    });

    it("should flush traces in batches with manualFlushMode enabled", async () => {
      const calls: any[] = [];
      const mockFetch = createMockFetch(calls);

      const client = createClient(
        {
          apiKey: "test-api-key",
          batchSizeBytesLimit: 10000,
          autoBatchTracing: true,
          manualFlushMode: true,
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";

      const runIds = await Promise.all(
        [...Array(15)].map(async (_, i) => {
          const runId = uuidv4();
          const { dottedOrder } = convertToDottedOrderFormat(
            new Date().getTime() / 1000,
            runId,
          );
          const params = mergeRuntimeEnvIntoRun({
            id: runId,
            project_name: projectName,
            name: "test_run " + i,
            run_type: "llm",
            inputs: { text: "hello world " + i },
            trace_id: runId,
            dotted_order: dottedOrder,
          } as RunCreate);
          // Allow some extra space for other request properties
          const mockRunSize = 950;
          const padCount = mockRunSize - JSON.stringify(params).length;
          params.inputs.text = params.inputs.text + "x".repeat(padCount);
          await client.createRun(params);
          return runId;
        }),
      );

      await new Promise((resolve) => setTimeout(resolve, 500));

      expect(calls.length).toBe(0);

      await client.flush();

      expect(calls.length).toBe(2);

      const calledRequestParam: any = calls[0][1];
      const calledRequestParam2: any = calls[1][1];
      expect(calls[0][0]).toBe(expectedTraceURL);
      expect(calls[1][0]).toBe(expectedTraceURL);

      const firstBatchBody = await parseMockRequestBody(
        calledRequestParam?.body,
      );
      const secondBatchBody = await parseMockRequestBody(
        calledRequestParam2?.body,
      );

      const initialBatchBody =
        firstBatchBody.post.length === 10 ? firstBatchBody : secondBatchBody;
      const followupBatchBody =
        firstBatchBody.post.length === 10 ? secondBatchBody : firstBatchBody;

      // Queue should drain as soon as size limit is reached,
      // sending both batches
      expect(initialBatchBody).toEqual({
        post: runIds.slice(0, 10).map((runId, i) =>
          expect.objectContaining({
            id: runId,
            run_type: "llm",
            inputs: {
              text: expect.stringContaining("hello world " + i),
            },
            trace_id: runId,
          }),
        ),
        patch: [],
      });

      expect(followupBatchBody).toEqual({
        post: runIds.slice(10).map((runId, i) =>
          expect.objectContaining({
            id: runId,
            run_type: "llm",
            inputs: {
              text: expect.stringContaining("hello world " + (i + 10)),
            },
            trace_id: runId,
          }),
        ),
        patch: [],
      });
    });

    it("a very low batch size limit should be equivalent to single calls", async () => {
      const calls: any[] = [];
      const mockFetch = createMockFetch(calls);

      const client = createClient(
        {
          apiKey: "test-api-key",
          batchSizeBytesLimit: 1,
          autoBatchTracing: true,
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: {
          ...extraBatchIngestConfig,
        },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";

      const runIds = await Promise.all(
        [...Array(4)].map(async (_, i) => {
          const runId = uuidv4();
          const { dottedOrder } = convertToDottedOrderFormat(
            new Date().getTime() / 1000,
            runId,
          );
          await client.createRun({
            id: runId,
            project_name: projectName,
            name: "test_run " + i,
            run_type: "llm",
            inputs: { text: "hello world " + i },
            trace_id: runId,
            dotted_order: dottedOrder,
          });
          return runId;
        }),
      );

      await new Promise((resolve) => setTimeout(resolve, 300));

      expect(calls.length).toEqual(4);

      const calledRequestParam: any = calls[0][1];
      const calledRequestParam2: any = calls[1][1];
      const calledRequestParam3: any = calls[2][1];
      const calledRequestParam4: any = calls[3][1];
      expect(calls[0][0]).toBe(expectedTraceURL);
      expect(calls[1][0]).toBe(expectedTraceURL);
      expect(calls[2][0]).toBe(expectedTraceURL);
      expect(calls[3][0]).toBe(expectedTraceURL);

      // Queue should drain as soon as byte size limit of 1 is reached,
      // sending each call individually
      expect(await parseMockRequestBody(calledRequestParam?.body)).toEqual({
        post: [
          expect.objectContaining({
            id: runIds[0],
            run_type: "llm",
            inputs: {
              text: "hello world 0",
            },
            trace_id: runIds[0],
          }),
        ],
        patch: [],
      });

      expect(await parseMockRequestBody(calledRequestParam2?.body)).toEqual({
        post: [
          expect.objectContaining({
            id: runIds[1],
            run_type: "llm",
            inputs: {
              text: "hello world 1",
            },
            trace_id: runIds[1],
          }),
        ],
        patch: [],
      });

      expect(await parseMockRequestBody(calledRequestParam3?.body)).toEqual({
        post: [
          expect.objectContaining({
            id: runIds[2],
            run_type: "llm",
            inputs: {
              text: "hello world 2",
            },
            trace_id: runIds[2],
          }),
        ],
        patch: [],
      });

      expect(await parseMockRequestBody(calledRequestParam4?.body)).toEqual({
        post: [
          expect.objectContaining({
            id: runIds[3],
            run_type: "llm",
            inputs: {
              text: "hello world 3",
            },
            trace_id: runIds[3],
          }),
        ],
        patch: [],
      });
    });

    it("Use multipart endpoint if info call fails", async () => {
      const calls: any[] = [];
      const mockFetch = createMockFetch(calls);

      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
        },
        mockFetch,
      );
      jest
        .spyOn(client as any, "_ensureServerInfo")
        .mockResolvedValue(undefined);
      const projectName = "__test_batch";

      const runId = uuidv4();
      const { dottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        runId,
      );
      await client.createRun({
        id: runId,
        project_name: projectName,
        name: "test_run",
        run_type: "llm",
        inputs: { text: "hello world" },
        trace_id: runId,
        dotted_order: dottedOrder,
      });

      await client.awaitPendingTraceBatches();

      const calledRequestParam: any = calls[0][1];

      expect(
        await parseMockRequestBody(calledRequestParam?.body),
      ).toMatchObject({
        post: [
          {
            id: runId,
            session_name: projectName,
            extra: expect.anything(),
            start_time: expect.any(Number),
            name: "test_run",
            run_type: "llm",
            inputs: { text: "hello world" },
            trace_id: runId,
            dotted_order: dottedOrder,
          },
        ],
        patch: [],
      });
      // When server info is unavailable, client defaults to multipart endpoint (the new default)
      expect(calls[0][0]).toBe(
        "https://api.smith.langchain.com/runs/multipart",
      );

      expect(calls.length).toBe(1);
    });

    it("Should handle circular values", async () => {
      const calls: any[] = [];
      const mockFetch = createMockFetch(calls);

      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";
      const a: Record<string, any> = {};
      const b: Record<string, any> = {};
      a.b = b;
      b.a = a;

      const runId = uuidv4();
      const { dottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        runId,
      );
      await client.createRun({
        id: runId,
        project_name: projectName,
        name: "test_run",
        run_type: "llm",
        inputs: a,
        trace_id: runId,
        dotted_order: dottedOrder,
      });

      const endTime = Math.floor(new Date().getTime() / 1000);

      await client.updateRun(runId, {
        outputs: b,
        dotted_order: dottedOrder,
        trace_id: runId,
        end_time: endTime,
      });

      await client.awaitPendingTraceBatches();

      const calledRequestParam: any = calls[0][1];
      expect(await parseMockRequestBody(calledRequestParam?.body)).toEqual({
        post: [
          expect.objectContaining({
            id: runId,
            run_type: "llm",
            inputs: {
              b: {
                a: {
                  result: "[Circular]",
                },
              },
            },
            outputs: {
              a:
                // Stringification happens at a different level
                endpointType === "batch"
                  ? {
                      result: "[Circular]",
                    }
                  : {
                      b: {
                        result: "[Circular]",
                      },
                    },
            },
            end_time: endTime,
            trace_id: runId,
            dotted_order: dottedOrder,
          }),
        ],
        patch: [],
      });
      expect(calls[0][0]).toBe(expectedTraceURL);

      expect(calls.length).toBe(1);
    });

    it("should retry multipart requests on 5xx errors", async () => {
      const calls: any[] = [];
      let callCount = 0;

      const mockFetch = jest.fn((...args: any[]) => {
        callCount++;
        // Only count calls to multipart endpoints, not info calls
        if (args[0]?.includes("/runs/")) {
          calls.push(args);

          // Fail first two attempts with 500, succeed on third
          if (callCount <= 2) {
            return Promise.resolve({
              ok: false,
              status: 500,
              statusText: "Internal Server Error",
              text: () => Promise.resolve("Server error"),
            } as Response);
          }
        }

        return Promise.resolve({
          ok: true,
          status: 200,
          text: () => Promise.resolve(""),
        } as Response);
      });

      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
        },
        mockFetch,
      );

      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });

      const projectName = "__test_batch";
      const runId = uuidv4();
      const { dottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        runId,
      );

      await client.createRun({
        id: runId,
        project_name: projectName,
        name: "test_run",
        run_type: "llm",
        inputs: { text: "hello world" },
        trace_id: runId,
        dotted_order: dottedOrder,
      });

      await client.awaitPendingTraceBatches();

      // Should have made 3 calls (2 failures + 1 success)
      expect(calls.length).toBe(3);
      expect(calls[0][0]).toBe(expectedTraceURL);
      expect(calls[1][0]).toBe(expectedTraceURL);
      expect(calls[2][0]).toBe(expectedTraceURL);
    });

    it("should not retry multipart requests on 422 errors", async () => {
      const calls: any[] = [];

      const mockFetch = jest.fn((...args: any[]) => {
        // Only count calls to multipart endpoints, not info calls
        if (args[0]?.includes("/runs/")) {
          calls.push(args);

          // Always return 422 (should not retry)
          return Promise.resolve({
            ok: false,
            status: 422,
            statusText: "Unprocessable Entity",
            text: () => Promise.resolve("Validation error"),
          } as Response);
        }

        return Promise.resolve({
          ok: true,
          status: 200,
          text: () => Promise.resolve(""),
        } as Response);
      });

      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
        },
        mockFetch,
      );

      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });

      const projectName = "__test_batch";
      const runId = uuidv4();
      const { dottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        runId,
      );

      await client.createRun({
        id: runId,
        project_name: projectName,
        name: "test_run",
        run_type: "llm",
        inputs: { text: "hello world" },
        trace_id: runId,
        dotted_order: dottedOrder,
      });

      // Wait for batch processing to complete (and fail)
      await client.awaitPendingTraceBatches();

      // Should have made only 1 call (no retries for 422)
      expect(calls.length).toBe(1);
      expect(calls[0][0]).toBe(expectedTraceURL);
    });

    it("should retry multipart requests on 429 errors", async () => {
      const calls: any[] = [];
      let callCount = 0;

      const mockFetch = jest.fn((...args: any[]) => {
        callCount++;
        // Only count calls to multipart endpoints, not info calls
        if (args[0]?.includes("/runs/")) {
          calls.push(args);

          // Fail first two attempts with 429, succeed on third
          if (callCount <= 2) {
            return Promise.resolve({
              ok: false,
              status: 429,
              statusText: "Too Many Requests",
              text: () => Promise.resolve("Rate limited"),
              headers: {
                get: (name: string) => (name === "retry-after" ? "1" : null),
              },
            } as Response);
          }
        }

        return Promise.resolve({
          ok: true,
          status: 200,
          text: () => Promise.resolve(""),
        } as Response);
      });

      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
        },
        mockFetch,
      );

      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });

      const projectName = "__test_batch";
      const runId = uuidv4();
      const { dottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        runId,
      );

      await client.createRun({
        id: runId,
        project_name: projectName,
        name: "test_run",
        run_type: "llm",
        inputs: { text: "hello world" },
        trace_id: runId,
        dotted_order: dottedOrder,
      });

      await client.awaitPendingTraceBatches();

      // Should have made 3 calls (2 failures + 1 success)
      expect(calls.length).toBe(3);
      expect(calls[0][0]).toBe(expectedTraceURL);
      expect(calls[1][0]).toBe(expectedTraceURL);
      expect(calls[2][0]).toBe(expectedTraceURL);
    });

    it("should drop runs when maxIngestMemoryBytes is exceeded in AutoBatchQueue", async () => {
      const calls: any[] = [];
      const mockFetch = createMockFetch(calls);
      const consoleSpy = jest
        .spyOn(console, "warn")
        .mockImplementation(() => {});

      // Set a very low queue size limit (1000 bytes)
      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
          maxIngestMemoryBytes: 1000,
          manualFlushMode: true, // Prevent auto-flushing so we can test the limit
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";

      // Create runs until we exceed the queue size limit
      const runIds: string[] = [];
      const createPromises: Promise<void>[] = [];
      for (let i = 0; i < 10; i++) {
        const runId = uuidv4();
        const { dottedOrder } = convertToDottedOrderFormat(
          new Date().getTime() / 1000,
          runId,
        );
        const promise = client.createRun({
          id: runId,
          project_name: projectName,
          name: "test_run " + i,
          run_type: "llm",
          inputs: { text: "x".repeat(200) }, // Make each run ~200+ bytes
          trace_id: runId,
          dotted_order: dottedOrder,
        });
        createPromises.push(promise);
        runIds.push(runId);
      }

      // All promises should resolve immediately without blocking, even dropped ones
      await Promise.all(createPromises);

      // Should have warned about dropped runs
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining("AutoBatchQueue size limit"),
      );
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining("Dropping run"),
      );

      // Clean up
      consoleSpy.mockRestore();
      await client.flush();
    });

    it("should allow a single large run that exceeds the queue size limit", async () => {
      const calls: any[] = [];
      const mockFetch = createMockFetch(calls);
      const consoleSpy = jest
        .spyOn(console, "warn")
        .mockImplementation(() => {});

      // Set a low queue size limit (1000 bytes)
      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
          maxIngestMemoryBytes: 1000,
          manualFlushMode: true,
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";

      // Create a single large run that exceeds the limit (queue is empty)
      const runId = uuidv4();
      const { dottedOrder } = convertToDottedOrderFormat(
        new Date().getTime() / 1000,
        runId,
      );
      await client.createRun({
        id: runId,
        project_name: projectName,
        name: "large_run",
        run_type: "llm",
        inputs: { text: "x".repeat(2000) }, // 2000+ bytes, exceeds 1000 byte limit
        trace_id: runId,
        dotted_order: dottedOrder,
      });

      // Should NOT have warned since the queue was empty
      expect(consoleSpy).not.toHaveBeenCalledWith(
        expect.stringContaining("AutoBatchQueue size limit"),
      );

      // The run should be in the queue
      expect((client as any).autoBatchQueue.items.length).toBe(1);
      expect((client as any).autoBatchQueue.sizeBytes).toBeGreaterThan(1000);

      // Clean up
      consoleSpy.mockRestore();
      await client.flush();
    });

    it("should drop batches when maxIngestMemoryBytes is exceeded", async () => {
      const calls: any[] = [];
      let callCount = 0;
      const mockFetch = jest.fn(
        async (url: string | URL | Request, init?: RequestInit) => {
          calls.push([url, init]);
          callCount++;
          // Block first few requests to simulate slow network and cause queue buildup
          if (callCount <= 2) {
            await new Promise((resolve) => setTimeout(resolve, 2000));
          }
          return {
            ok: true,
            status: 200,
            json: async () => ({}),
            text: async () => "{}",
          } as Response;
        },
      );

      const consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});
      const consoleWarnSpy = jest
        .spyOn(console, "warn")
        .mockImplementation(() => {});

      // Set a low maxIngestMemoryBytes limit (2000 bytes)
      // This will allow ~4-5 batches before dropping
      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
          maxIngestMemoryBytes: 2000,
          traceBatchConcurrency: 1, // Low concurrency to cause queue buildup
          batchSizeBytesLimit: 500, // Small batches
          batchSizeLimit: 3, // Few items per batch
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";

      // Create many runs to trigger multiple batches
      const runIds: string[] = [];
      for (let i = 0; i < 20; i++) {
        const runId = uuidv4();
        const { dottedOrder } = convertToDottedOrderFormat(
          new Date().getTime() / 1000,
          runId,
        );
        await client.createRun({
          id: runId,
          project_name: projectName,
          name: "test_run " + i,
          run_type: "llm",
          inputs: { text: "x".repeat(200) }, // Make each run ~200+ bytes
          trace_id: runId,
          dotted_order: dottedOrder,
        });
        runIds.push(runId);
      }

      // Wait a bit for batches to start processing
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Should have rejected some batches due to queue size limit
      // Errors can appear in either console.error (from _processBatch) or console.warn (from _sendMultipartRequest)
      const errorCalled = consoleErrorSpy.mock.calls.some(
        (call) =>
          call[0]?.includes?.("Error exporting batch") &&
          call[1]?.message?.includes?.("Queue size limit"),
      );
      const warnCalled = consoleWarnSpy.mock.calls.some((call) =>
        call[0]?.includes?.("Queue size limit"),
      );

      expect(errorCalled || warnCalled).toBe(true);

      // Clean up
      consoleErrorSpy.mockRestore();
      consoleWarnSpy.mockRestore();
      await client.awaitPendingTraceBatches();
    });

    it("should decrement queue size after batches complete", async () => {
      const calls: any[] = [];
      let completedCalls = 0;
      const mockFetch = jest.fn(
        async (url: string | URL | Request, init?: RequestInit) => {
          calls.push([url, init]);
          await new Promise((resolve) => setTimeout(resolve, 50));
          completedCalls++;
          return {
            ok: true,
            status: 200,
            json: async () => ({}),
            text: async () => "{}",
          } as Response;
        },
      );

      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
          maxIngestMemoryBytes: 10000,
          traceBatchConcurrency: 2,
          batchSizeBytesLimit: 500,
          batchSizeLimit: 3,
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";

      // Create runs to build up queue
      for (let i = 0; i < 10; i++) {
        const runId = uuidv4();
        const { dottedOrder } = convertToDottedOrderFormat(
          new Date().getTime() / 1000,
          runId,
        );
        await client.createRun({
          id: runId,
          project_name: projectName,
          name: "test_run " + i,
          run_type: "llm",
          inputs: { text: "x".repeat(200) },
          trace_id: runId,
          dotted_order: dottedOrder,
        });
      }

      // Wait for some batches to start processing
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Check that queue size is non-zero while processing
      const queueSizeDuringProcessing = (client as any).batchIngestCaller
        .queueSizeBytes;
      expect(queueSizeDuringProcessing).toBeGreaterThan(0);

      // Wait for all batches to complete
      await client.awaitPendingTraceBatches();

      // Queue size should be zero after all complete
      const queueSizeAfterCompletion = (client as any).batchIngestCaller
        .queueSizeBytes;
      expect(queueSizeAfterCompletion).toBe(0);
      expect(completedCalls).toBeGreaterThan(0);
    });

    it("should decrement queue size even when requests timeout", async () => {
      const calls: any[] = [];
      const mockFetch = jest.fn(
        async (
          url: string | URL | Request,
          init?: RequestInit,
        ): Promise<Response> => {
          calls.push([url, init]);
          // Respect the abort signal from timeout
          const signal = init?.signal;
          if (signal) {
            return new Promise((resolve, reject) => {
              const timeoutId = setTimeout(() => {
                resolve({
                  ok: true,
                  status: 200,
                  json: async () => ({}),
                  text: async () => "{}",
                } as Response);
              }, 120000);

              signal.addEventListener("abort", () => {
                clearTimeout(timeoutId);
                reject(new Error("TimeoutError: The operation was aborted"));
              });
            });
          }
          return {
            ok: true,
            status: 200,
            json: async () => ({}),
            text: async () => "{}",
          } as Response;
        },
      );

      const consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});
      const consoleWarnSpy = jest
        .spyOn(console, "warn")
        .mockImplementation(() => {});

      const client = createClient(
        {
          apiKey: "test-api-key",
          autoBatchTracing: true,
          maxIngestMemoryBytes: 10000,
          timeout_ms: 100, // Very short timeout to trigger quickly
          traceBatchConcurrency: 2,
          batchSizeBytesLimit: 500,
          batchSizeLimit: 3,
        },
        mockFetch,
      );
      jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
        version: "foo",
        batch_ingest_config: { ...extraBatchIngestConfig },
        instance_flags: { ...extraInstanceFlags },
      });
      const projectName = "__test_batch";

      // Create runs that will timeout
      for (let i = 0; i < 5; i++) {
        const runId = uuidv4();
        const { dottedOrder } = convertToDottedOrderFormat(
          new Date().getTime() / 1000,
          runId,
        );
        await client.createRun({
          id: runId,
          project_name: projectName,
          name: "test_run " + i,
          run_type: "llm",
          inputs: { text: "x".repeat(200) },
          trace_id: runId,
          dotted_order: dottedOrder,
        });
      }

      // Wait for requests to timeout and batches to complete (with errors)
      await client.awaitPendingTraceBatches();

      // Queue size should be zero even though requests timed out
      const queueSizeAfterTimeout = (client as any).batchIngestCaller
        .queueSizeBytes;
      expect(queueSizeAfterTimeout).toBe(0);

      // Should have logged timeout errors (in either console.error or console.warn)
      const errorCalled = consoleErrorSpy.mock.calls.some(
        (call) =>
          call[0]?.includes?.("Error exporting batch") &&
          call[1]?.message?.includes?.("TimeoutError"),
      );
      const warnCalled = consoleWarnSpy.mock.calls.some((call) =>
        call[0]?.includes?.("TimeoutError"),
      );

      expect(errorCalled || warnCalled).toBe(true);

      consoleErrorSpy.mockRestore();
      consoleWarnSpy.mockRestore();
    });
  },
);

describe("sample rate and caller metadata survive batching and compression", () => {
  let testClients: Client[] = [];

  afterEach(async () => {
    for (const client of testClients) {
      try {
        await client.awaitPendingTraceBatches();
      } catch {
        // Ignore cleanup errors
      }
    }
    testClients = [];
    jest.clearAllMocks();
  });

  interface CapturedRequestInit {
    headers: Record<string, string>;
    body: string | Uint8Array | ReadableStream;
  }

  interface ParsedRun {
    id: string;
    extra: { metadata: Record<string, unknown> };
  }

  interface ParsedBatchBody {
    post: ParsedRun[];
    patch: ParsedRun[];
  }

  const createMockFetch = (
    callsArray: Array<[string, CapturedRequestInit]>,
  ): jest.MockedFunction<typeof fetch> =>
    jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url =
        typeof input === "string"
          ? input
          : "url" in input
            ? input.url
            : input.toString();
      if (url.includes("/runs/") && init) {
        // `_sendMultipartRequest` always passes a plain `Record<string,string>`
        // headers object and a string/Uint8Array/ReadableStream body; narrow the
        // library-supplied `RequestInit` to the shape read below.
        callsArray.push([url, init as unknown as CapturedRequestInit]);
      }
      return { ok: true, text: () => Promise.resolve("") } as Response;
    }) as jest.MockedFunction<typeof fetch>;

  const createSampledClient = (
    mockFetch: jest.MockedFunction<typeof fetch>,
    gzipBodyEnabled: boolean,
  ) => {
    const client = new Client({
      apiKey: "test-api-key",
      autoBatchTracing: true,
      tracingSamplingRate: 1,
      fetchImplementation: mockFetch,
    });
    testClients.push(client);
    // `_ensureServerInfo` is private; the cast below narrows just enough to spy on it.
    jest
      .spyOn(
        client as unknown as { _ensureServerInfo: () => Promise<unknown> },
        "_ensureServerInfo",
      )
      .mockResolvedValue({
        version: "foo",
        batch_ingest_config: { use_multipart_endpoint: true },
        instance_flags: { gzip_body_enabled: gzipBodyEnabled },
      });
    return client;
  };

  const postSampledRun = async (
    client: Client,
    userId: string,
  ): Promise<string> => {
    const runId = uuidv4();
    const { dottedOrder } = convertToDottedOrderFormat(
      new Date().getTime() / 1000,
      runId,
    );
    await client.createRun({
      id: runId,
      name: "test_run",
      run_type: "llm",
      inputs: { text: "hello world" },
      trace_id: runId,
      dotted_order: dottedOrder,
      extra: { metadata: { user_id: userId } },
    });
    return runId;
  };

  const expectSampleRateAndUserId = (
    reqBody: ParsedBatchBody,
    runIdA: string,
    runIdB: string,
  ) => {
    const byId = Object.fromEntries(reqBody.post.map((run) => [run.id, run]));
    expect(byId[runIdA].extra.metadata.ls_tracing_sample_rate).toBe(1);
    expect(byId[runIdA].extra.metadata.user_id).toBe("user-a");
    expect(byId[runIdB].extra.metadata.ls_tracing_sample_rate).toBe(1);
    expect(byId[runIdB].extra.metadata.user_id).toBe("user-b");
  };

  it("should report the sample rate and caller metadata through the uncompressed multipart batch path", async () => {
    const calls: Array<[string, CapturedRequestInit]> = [];
    const mockFetch = createMockFetch(calls);
    const client = createSampledClient(mockFetch, false);

    const runIdA = await postSampledRun(client, "user-a");
    const runIdB = await postSampledRun(client, "user-b");

    await client.awaitPendingTraceBatches();

    expect(calls.length).toBe(1);
    const requestParam = calls[0][1];
    expect(requestParam.headers["Content-Encoding"]).toBeUndefined();

    // `parseMockRequestBody` is untyped; the shape asserted here is what it
    // reconstructs from the multipart body (see helper at the top of this file).
    const reqBody = (await parseMockRequestBody(
      requestParam.body,
    )) as unknown as ParsedBatchBody;
    expectSampleRateAndUserId(reqBody, runIdA, runIdB);
  });

  it("should report the sample rate and caller metadata through the gzip-compressed multipart batch path", async () => {
    const calls: Array<[string, CapturedRequestInit]> = [];
    const mockFetch = createMockFetch(calls);
    const client = createSampledClient(mockFetch, true);

    const runIdA = await postSampledRun(client, "user-a");
    const runIdB = await postSampledRun(client, "user-b");

    await client.awaitPendingTraceBatches();

    expect(calls.length).toBe(1);
    const requestParam = calls[0][1];
    // Proves the request actually went through CompressionStream("gzip"),
    // not just that the parser's decompress-or-fall-back branch happened to work.
    expect(requestParam.headers["Content-Encoding"]).toBe("gzip");

    const reqBody = (await parseMockRequestBody(
      requestParam.body,
    )) as unknown as ParsedBatchBody;
    expectSampleRateAndUserId(reqBody, runIdA, runIdB);
  });
});

describe("Batch client attachments on run updates", () => {
  const partNames = async (body: string | Uint8Array | ReadableStream) => {
    let raw: string;
    if (body instanceof ReadableStream) {
      const [gzipped, plain] = body.tee();
      try {
        raw = await new Response(
          gzipped.pipeThrough(new DecompressionStream("gzip")),
        ).text();
      } catch {
        raw = await new Response(plain).text();
      }
    } else {
      raw = typeof body === "string" ? body : new TextDecoder().decode(body);
    }
    return [...raw.matchAll(/name="([^"]+)"/g)].map((m) => m[1]);
  };

  const createClient = () => {
    const bodies: any[] = [];
    const client = new Client({
      apiKey: "test-api-key",
      autoBatchTracing: true,
      fetchImplementation: jest.fn((url: any, init: any) => {
        if (url.includes("/runs/")) bodies.push(init.body);
        return Promise.resolve({
          ok: true,
          text: () => Promise.resolve(""),
        } as Response);
      }) as any,
    });
    jest.spyOn(client as any, "_ensureServerInfo").mockResolvedValue({
      version: "foo",
      batch_ingest_config: { use_multipart_endpoint: true },
      instance_flags: { gzip_body_enabled: true },
    });
    const attachmentsSent = async () => {
      await client.awaitPendingTraceBatches();
      const names = (await Promise.all(bodies.map(partNames))).map((n) =>
        n.filter((name) => name.startsWith("attachment.")),
      );
      bodies.length = 0;
      return names.flat();
    };
    return { client, attachmentsSent };
  };

  const file = (text: string): [string, Uint8Array] => [
    "text/plain",
    new TextEncoder().encode(text),
  ];

  it("sends attachments passed on updateRun", async () => {
    const { client, attachmentsSent } = createClient();
    const id = uuidv4();
    const { dottedOrder } = convertToDottedOrderFormat(Date.now(), id);
    const run = { trace_id: id, dotted_order: dottedOrder };
    await client.createRun({
      id,
      name: "test_run",
      run_type: "tool",
      inputs: {},
      attachments: { input: file("a") },
      ...run,
    });
    await client.updateRun(id, {
      outputs: {},
      end_time: Date.now(),
      attachments: { report: file("b") },
      ...run,
    });
    expect((await attachmentsSent()).sort()).toEqual([
      `attachment.${id}.input`,
      `attachment.${id}.report`,
    ]);

    // An update whose create was already sent carries its own files.
    await client.updateRun(id, {
      end_time: Date.now(),
      attachments: { late: file("c") },
      ...run,
    });
    expect(await attachmentsSent()).toEqual([`attachment.${id}.late`]);
  });

  it("RunTree.patchRun sends only attachments added after postRun", async () => {
    const { client, attachmentsSent } = createClient();
    const runTree = new RunTree({
      name: "test_run",
      run_type: "tool",
      inputs: {},
      client,
      attachments: { input: file("a") },
    });
    await runTree.postRun();
    expect(await attachmentsSent()).toEqual([`attachment.${runTree.id}.input`]);

    runTree.attachments = { ...runTree.attachments, report: file("b") };
    await runTree.end({});
    await runTree.patchRun();
    expect(await attachmentsSent()).toEqual([
      `attachment.${runTree.id}.report`,
    ]);
  });

  it("RunTree uploads a file added in place during postRun once", async () => {
    const { client, attachmentsSent } = createClient();
    const runTree = new RunTree({
      name: "test_run",
      run_type: "tool",
      inputs: {},
      client,
      attachments: { input: file("a") },
    });
    const posting = runTree.postRun();
    runTree.attachments!.report = file("b");
    await posting;
    const posted = await attachmentsSent();
    await runTree.end({});
    await runTree.patchRun();
    const patched = await attachmentsSent();
    expect([...posted, ...patched].sort()).toEqual([
      `attachment.${runTree.id}.input`,
      `attachment.${runTree.id}.report`,
    ]);
  });

  it("RunTree.patchRun sends attachments added while postRun is pending", async () => {
    const { client, attachmentsSent } = createClient();
    const runTree = new RunTree({
      name: "test_run",
      run_type: "tool",
      inputs: {},
      client,
      attachments: { input: file("a") },
    });
    // traceable starts the function without waiting for postRun.
    const posting = runTree.postRun();
    runTree.attachments = { ...runTree.attachments, report: file("b") };
    await posting;
    await runTree.end({});
    await runTree.patchRun();
    expect((await attachmentsSent()).sort()).toEqual([
      `attachment.${runTree.id}.input`,
      `attachment.${runTree.id}.report`,
    ]);
  });
});
