/* eslint-disable @typescript-eslint/no-explicit-any, no-process-env */
import { jest } from "@jest/globals";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { inspect } from "node:util";
import {
  Client,
  ClientConfig,
  mergeRuntimeEnvIntoRun,
  _checkBackendVersion,
} from "../client.js";
import { v4 as uuid } from "../utils/uuid/src/index.js";
import type {
  Example,
  ExampleCreate,
  KVMap,
  RunCreate,
  SparseExample,
} from "../schemas.js";
import { mockClient } from "./utils/mock_client.js";
import { getAssumedTreeFromCalls } from "./utils/tree.js";
import {
  getLangSmithEnvironmentVariables,
  getLangSmithEnvVarsMetadata,
} from "../utils/env.js";
import { parseHubIdentifier } from "../utils/prompts.js";
import { _resetWarnedMessages } from "../utils/warn.js";
import { isSampledById } from "../utils/sampling.js";

describe("Client", () => {
  it("rejects an invalid share token before requesting shared examples", async () => {
    const { client, callSpy } = mockClient();

    await expect(client.listSharedExamples("not-a-uuid")).rejects.toThrow(
      "Invalid UUID",
    );
    expect(callSpy).not.toHaveBeenCalled();
  });

  describe("example reference outputs", () => {
    it.each(["reference_outputs", "outputs"] as const)(
      "serializes %s to the existing multipart outputs part",
      async (field) => {
        const exampleId = uuid();
        const referenceOutputs = { answer: 42 };
        let formData: FormData | undefined;
        const mockFetch = jest
          .fn<typeof fetch>()
          .mockImplementation(async (input, init) => {
            const url = String(input);
            if (url.endsWith("/info")) {
              return Response.json({
                instance_flags: {
                  dataset_examples_multipart_enabled: true,
                },
              });
            }
            formData = init?.body as FormData;
            return Response.json({ count: 1, example_ids: [exampleId] });
          });
        const client = new Client({
          apiUrl: "http://localhost:1984",
          apiKey: "test-api-key",
          fetchImplementation: mockFetch,
        });
        const datasetId = uuid();
        const example = {
          id: exampleId,
          dataset_id: datasetId,
          inputs: { question: "meaning" },
          [field]: referenceOutputs,
        } as ExampleCreate;

        await client.uploadExamplesMultipart(datasetId, [example]);

        const part = formData?.get(`${exampleId}.outputs`) as Blob;
        expect(await part.text()).toBe(JSON.stringify(referenceOutputs));
        expect(formData?.has(`${exampleId}.reference_outputs`)).toBe(false);
      },
    );

    it("rejects reference_outputs and outputs together", async () => {
      const mockFetch = jest.fn<typeof fetch>();
      const client = new Client({
        apiUrl: "http://localhost:1984",
        apiKey: "test-api-key",
        fetchImplementation: mockFetch,
      });

      await expect(
        client.uploadExamplesMultipart(uuid(), [
          {
            inputs: { question: "meaning" },
            reference_outputs: { answer: 42 },
            outputs: { answer: 43 },
          },
        ]),
      ).rejects.toThrow("Cannot specify both reference_outputs and outputs");
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it.each(["referenceOutputs", "outputs"] as const)(
      "normalizes createExamples %s to reference_outputs",
      async (field) => {
        const client = new Client({
          apiUrl: "http://localhost:1984",
          apiKey: "test-api-key",
        });
        const upload = jest
          .spyOn(client as any, "_uploadExamplesMultipart")
          .mockResolvedValue({ count: 0, example_ids: [] });
        const referenceOutputs = [{ answer: 42 }];

        await client.createExamples({
          inputs: [{ question: "meaning" }],
          datasetId: uuid(),
          [field]: referenceOutputs,
        });

        const uploadedExamples = upload.mock.calls[0][1] as ExampleCreate[];
        expect(uploadedExamples[0]).toEqual(
          expect.objectContaining({
            reference_outputs: referenceOutputs[0],
          }),
        );
        expect(uploadedExamples[0].outputs).toBeUndefined();
      },
    );

    it("rejects createExamples referenceOutputs and outputs together", async () => {
      const client = new Client({
        apiUrl: "http://localhost:1984",
        apiKey: "test-api-key",
      });

      await expect(
        client.createExamples({
          inputs: [{ question: "meaning" }],
          datasetId: uuid(),
          referenceOutputs: [{ answer: 42 }],
          outputs: [{ answer: 43 }],
        }),
      ).rejects.toThrow("Cannot specify both referenceOutputs and outputs");
    });
  });

  describe.each(["readExample", "listExamples"] as const)(
    "%s attachment URLs",
    (method) => {
      test.each([
        [
          "/api/v1/public/download?jwt=test-token",
          "https://smith.example.test/api/v1/public/download?jwt=test-token",
        ],
        [
          "/langsmith/api/v1/public/download?jwt=test-token",
          "https://smith.example.test/langsmith/api/v1/public/download?jwt=test-token",
        ],
        [
          "https://storage.example.test/file?signature=a%2Fb&expires=123",
          "https://storage.example.test/file?signature=a%2Fb&expires=123",
        ],
      ])("resolves %s", async (presignedUrl, expectedUrl) => {
        const exampleId = "550e8400-e29b-41d4-a716-446655440000";
        const datasetId = "550e8400-e29b-41d4-a716-446655440001";
        const rawExample = {
          id: exampleId,
          dataset_id: datasetId,
          inputs: {},
          attachment_urls: {
            "attachment.file": {
              presigned_url: presignedUrl,
              mime_type: "text/plain",
            },
          },
        };
        const mockFetch = jest
          .fn<typeof fetch>()
          .mockResolvedValue(
            Response.json(method === "readExample" ? rawExample : [rawExample]),
          );
        const client = new Client({
          apiUrl: "https://smith.example.test/api/v1",
          apiKey: "test-api-key",
          fetchImplementation: mockFetch,
        });
        const example =
          method === "readExample"
            ? await client.readExample(exampleId)
            : (
                await client
                  .listExamples({
                    datasetId,
                    includeAttachments: true,
                    limit: 1,
                  })
                  [Symbol.asyncIterator]()
                  .next()
              ).value;

        expect(example.attachments?.file).toEqual({
          presigned_url: expectedUrl,
          mime_type: "text/plain",
        });
      });
    },
  );

  // These check the query string the client builds, not what the server
  // returns. Server behavior is covered by the integration test.
  describe("listExamples select", () => {
    const datasetId = "550e8400-e29b-41d4-a716-446655440001";
    const exampleId = "550e8400-e29b-41d4-a716-446655440000";

    async function requestParams<Sparse extends boolean = false>(options: {
      select?: string[];
      excludeDefaultFields?: Sparse;
      includeAttachments?: boolean;
    }) {
      const mockFetch = jest
        .fn<typeof fetch>()
        .mockResolvedValue(Response.json([{ id: exampleId }]));
      const client = new Client({
        apiUrl: "https://smith.example.test/api/v1",
        apiKey: "test-api-key",
        fetchImplementation: mockFetch,
      });
      const examples: Array<Sparse extends true ? SparseExample : Example> = [];
      for await (const example of client.listExamples({
        datasetId,
        limit: 1,
        ...options,
      })) {
        examples.push(example);
      }
      const [url] = mockFetch.mock.calls[0];
      return { params: new URL(String(url)).searchParams, examples };
    }

    // Flag on: both params go on the wire, and the row comes back as-is.
    it("sends select and exclude_default_fields", async () => {
      const { params, examples } = await requestParams({
        select: ["id"],
        excludeDefaultFields: true,
      });
      expect(params.getAll("select")).toEqual(["id"]);
      expect(params.get("exclude_default_fields")).toBe("true");
      expect(examples).toEqual([{ id: exampleId }]);
    });

    // Flag off or omitted: the request is identical to before this option existed.
    it.each([{}, { excludeDefaultFields: false }])(
      "sends neither for %p",
      async (options) => {
        const { params } = await requestParams(options);
        expect(params.getAll("select")).toEqual([]);
        expect(params.has("exclude_default_fields")).toBe(false);
      },
    );

    // Type-level: flag on narrows rows to SparseExample, flag off keeps Example.
    it("types rows by the flag", async () => {
      const { examples: sparse } = await requestParams({
        select: ["id"],
        excludeDefaultFields: true,
      });
      const sparseRow: SparseExample = sparse[0];
      expect(() => {
        // @ts-expect-error inputs is optional on a sparse row
        return sparseRow.inputs.question;
      }).toThrow(TypeError);
      const { examples: full } = await requestParams({});
      const fullRow: Example = full[0];
      expect(fullRow.id).toBe(exampleId);
    });

    // includeAttachments adds its fields to select rather than replacing it.
    it("merges select with includeAttachments without duplicates", async () => {
      const { params } = await requestParams({
        select: ["id", "outputs"],
        includeAttachments: true,
      });
      expect(params.getAll("select")).toEqual([
        "id",
        "outputs",
        "attachment_urls",
        "metadata",
      ]);
      expect(params.has("exclude_default_fields")).toBe(false);
    });
  });

  describe("resource tags on create", () => {
    const tagValueIds = [
      "550e8400-e29b-41d4-a716-446655440000",
      "550e8400-e29b-41d4-a716-446655440001",
    ];

    it("includes tag value IDs when creating a project", async () => {
      const mockFetch = jest.fn<typeof fetch>().mockResolvedValue(
        new Response("{}", {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );
      const client = new Client({
        apiUrl: "http://localhost:1984",
        apiKey: "test-api-key",
        fetchImplementation: mockFetch,
      });

      await client.createProject({ projectName: "test-project", tagValueIds });

      const [, init] = mockFetch.mock.calls[0];
      expect(JSON.parse(init?.body as string).tag_value_ids).toEqual(
        tagValueIds,
      );
    });

    it("includes tag value IDs when creating a dataset", async () => {
      const mockFetch = jest.fn<typeof fetch>().mockResolvedValue(
        new Response("{}", {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );
      const client = new Client({
        apiUrl: "http://localhost:1984",
        apiKey: "test-api-key",
        fetchImplementation: mockFetch,
      });

      await client.createDataset("test-dataset", { tagValueIds });

      const [, init] = mockFetch.mock.calls[0];
      expect(JSON.parse(init?.body as string).tag_value_ids).toEqual(
        tagValueIds,
      );
    });
  });

  describe("updateDatasetSplits", () => {
    const datasetId = "550e8400-e29b-41d4-a716-446655440000";
    const makeIds = (n: number) => Array.from({ length: n }, () => uuid());
    const multiStatus = () => Response.json({ statuses: [] }, { status: 207 });
    const makeClient = (
      mockFetch: typeof fetch,
      apiUrl = "http://localhost:1984",
    ) =>
      new Client({
        apiUrl,
        apiKey: "test-api-key",
        fetchImplementation: mockFetch,
        callerOptions: { maxRetries: 0 },
      });

    it.each([
      [
        false,
        "array_add",
        "http://localhost:1984",
        "http://localhost:1984/v1/platform",
      ],
      [
        true,
        "array_remove",
        "http://localhost:1984/api/v1",
        "http://localhost:1984/api/v1/platform",
      ],
    ] as const)(
      "sends remove=%s as %s to the bulk metadata endpoint",
      async (remove, operation, apiUrl, platformUrl) => {
        const exampleIds = makeIds(2);
        const mockFetch = jest
          .fn<typeof fetch>()
          .mockResolvedValue(multiStatus());
        await makeClient(mockFetch, apiUrl).updateDatasetSplits({
          datasetId,
          splitName: "test",
          exampleIds,
          remove,
        });

        expect(mockFetch).toHaveBeenCalledTimes(1);
        const [url, init] = mockFetch.mock.calls[0];
        expect(url).toBe(
          `${platformUrl}/datasets/${datasetId}/examples/metadata`,
        );
        expect(init?.method).toBe("PATCH");
        expect(JSON.parse(init?.body as string)).toEqual({
          example_ids: exampleIds,
          operations: [{ key: "dataset_split", operation, values: ["test"] }],
        });
      },
    );

    it("sends at most 10,000 example IDs per request", async () => {
      const exampleIds = makeIds(10_001);
      const mockFetch = jest
        .fn<typeof fetch>()
        .mockImplementation(async () => multiStatus());
      await makeClient(mockFetch).updateDatasetSplits({
        datasetId,
        splitName: "test",
        exampleIds,
      });

      const batches = mockFetch.mock.calls.map(
        ([, init]) => JSON.parse(init?.body as string).example_ids,
      );
      expect(batches.map((b) => b.length)).toEqual([10_000, 1]);
      expect(batches.flat()).toEqual(exampleIds);
    });

    it.each([
      [404, "404 page not found"],
      [
        404,
        JSON.stringify({
          status: 404,
          detail: "The requested path does not exist.",
        }),
      ],
      [405, JSON.stringify({ status: 405, title: "Method Not Allowed" })],
    ])("falls back to the old endpoint on %s %s", async (status, body) => {
      const exampleIds = makeIds(10_001);
      const mockFetch = jest
        .fn<typeof fetch>()
        .mockResolvedValueOnce(multiStatus())
        .mockResolvedValueOnce(new Response(body, { status }))
        .mockResolvedValueOnce(Response.json({}));
      await makeClient(mockFetch).updateDatasetSplits({
        datasetId,
        splitName: "test",
        exampleIds,
        remove: true,
      });

      expect(mockFetch).toHaveBeenCalledTimes(3);
      const [url, init] = mockFetch.mock.calls[2];
      expect(url).toBe(`http://localhost:1984/datasets/${datasetId}/splits`);
      expect(init?.method).toBe("PUT");
      // The old endpoint has no size limit, so it takes the rest in one request.
      expect(JSON.parse(init?.body as string)).toEqual({
        split_name: "test",
        examples: exampleIds.slice(10_000),
        remove: true,
      });
    });

    it.each([
      [404, JSON.stringify({ status: 404, detail: "dataset not found" })],
      [403, JSON.stringify({ status: 403, title: "Forbidden" })],
    ])("does not fall back on %s %s", async (status, body) => {
      const mockFetch = jest
        .fn<typeof fetch>()
        .mockImplementation(async () => new Response(body, { status }));
      await expect(
        makeClient(mockFetch).updateDatasetSplits({
          datasetId,
          splitName: "test",
          exampleIds: makeIds(1),
        }),
      ).rejects.toThrow(`Received status [${status}]`);
      for (const [, init] of mockFetch.mock.calls) {
        expect(init?.method).toBe("PATCH");
      }
    });
  });

  describe("createFeedback", () => {
    it("sends feedback config and trace retention options in snake case", async () => {
      const mockFetch = jest.fn<typeof fetch>().mockResolvedValue(
        new Response("{}", {
          status: 200,
          statusText: "OK",
          headers: { "content-type": "application/json" },
        }),
      );
      const client = new Client({
        apiUrl: "http://localhost:1984",
        apiKey: "test-api-key",
        fetchImplementation: mockFetch,
      });

      await client.createFeedback(
        "550e8400-e29b-41d4-a716-446655440000",
        "Foo",
        {
          score: 1,
          extendTraceRetention: false,
          feedbackConfig: { type: "continuous", min: 0, max: 10 },
          sessionId: "550e8400-e29b-41d4-a716-446655440001",
        },
      );

      const [, init] = mockFetch.mock.calls[0];
      const body = JSON.parse(init?.body as string);
      expect(body).toMatchObject({
        extend_trace_retention: false,
        feedback_config: { type: "continuous", min: 0, max: 10 },
      });
      expect(body).not.toHaveProperty("feedbackConfig");
    });
    it("reports an invalid evaluation score without dropping later valid feedback", async () => {
      const mockFetch = jest.fn<typeof fetch>().mockResolvedValue(
        new Response("{}", {
          headers: { "content-type": "application/json" },
        }),
      );
      const client = new Client({
        apiUrl: "http://localhost:1984",
        apiKey: "test-api-key",
        fetchImplementation: mockFetch,
      });
      const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
      try {
        const results = await client.logEvaluationFeedback(
          [
            {
              key: "quality",
              score: 1.2,
              feedbackConfig: { type: "continuous", max: 1 },
            },
            {
              key: "relevance",
              score: 0.9,
              feedbackConfig: { type: "continuous", max: 1 },
            },
          ],
          { id: "550e8400-e29b-41d4-a716-446655440000" } as any,
          undefined,
          "550e8400-e29b-41d4-a716-446655440001",
        );

        expect(results.map(({ key }) => key)).toEqual(["relevance"]);
        expect(mockFetch).toHaveBeenCalledTimes(1);
        expect(
          JSON.parse(mockFetch.mock.calls[0][1]?.body as string),
        ).toMatchObject({
          key: "relevance",
          score: 0.9,
        });
        expect(warn).toHaveBeenCalledWith(
          expect.stringMatching(/quality.*greater than maximum 1/),
        );
      } finally {
        warn.mockRestore();
      }
    });

    it("uses the supplied experiment session ID for evaluation feedback", async () => {
      const client = new Client({
        apiUrl: "http://localhost:1984",
        apiKey: "test-api-key",
      });
      const createFeedback = jest
        .spyOn(client, "createFeedback")
        .mockResolvedValue({} as any);
      const startTime = "2026-07-21T12:34:56.789Z";

      await client.logEvaluationFeedback(
        { key: "quality", score: 1 },
        {
          id: "550e8400-e29b-41d4-a716-446655440000",
          start_time: startTime,
        } as any,
        undefined,
        "550e8400-e29b-41d4-a716-446655440001",
      );

      expect(createFeedback).toHaveBeenCalledWith(
        "550e8400-e29b-41d4-a716-446655440000",
        "quality",
        expect.objectContaining({
          sessionId: "550e8400-e29b-41d4-a716-446655440001",
          startTime,
        }),
      );
    });

    it("applies run ID sampling before sending feedback", async () => {
      const mockFetch = jest.fn<typeof fetch>().mockResolvedValue(
        new Response("{}", {
          status: 200,
          statusText: "OK",
          headers: { "content-type": "application/json" },
        }),
      );
      const client = new Client({
        apiUrl: "http://localhost:1984",
        apiKey: "test-api-key",
        fetchImplementation: mockFetch,
        tracingSamplingRate: 0.5,
      });

      // sessionId is supplied so the call never consults GET /info, leaving
      // mockFetch to count feedback requests alone.
      const sessionId = "550e8400-e29b-41d4-a716-446655440001";
      const sampledFeedback = await client.createFeedback(
        "00000000-0000-0000-0000-000000000015",
        "Foo",
        { score: 1, sessionId },
      );
      const filteredFeedback = await client.createFeedback(
        "00000000-0000-0000-0000-000000000004",
        "Foo",
        { score: 0, sessionId },
      );

      expect(sampledFeedback.run_id).toBe(
        "00000000-0000-0000-0000-000000000015",
      );
      expect(filteredFeedback.run_id).toBe(
        "00000000-0000-0000-0000-000000000004",
      );
      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [, init] = mockFetch.mock.calls[0];
      expect(JSON.parse(init?.body as string)).toEqual(
        expect.objectContaining({
          run_id: "00000000-0000-0000-0000-000000000015",
        }),
      );
    });

    it("passes the run's trace ID through evaluation feedback", async () => {
      const client = new Client({
        apiUrl: "http://localhost:1984",
        apiKey: "test-api-key",
      });
      const createFeedback = jest
        .spyOn(client, "createFeedback")
        .mockResolvedValue({} as any);
      const run = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        trace_id: "550e8400-e29b-41d4-a716-4466554400ff",
      } as any;

      // Scoring the run itself: its trace is known, so it is forwarded.
      await client.logEvaluationFeedback({ key: "quality", score: 1 }, run);
      expect(createFeedback).toHaveBeenLastCalledWith(
        run.id,
        "quality",
        expect.objectContaining({ traceId: run.trace_id }),
      );

      // targetRunId names a different run, whose trace we cannot know from
      // `run`. Sampling must fall back to the run id rather than guess.
      await client.logEvaluationFeedback(
        {
          key: "quality",
          score: 1,
          targetRunId: "550e8400-e29b-41d4-a716-446655440099",
        },
        run,
      );
      expect(createFeedback).toHaveBeenLastCalledWith(
        "550e8400-e29b-41d4-a716-446655440099",
        "quality",
        expect.objectContaining({ traceId: undefined }),
      );
    });

    it("samples feedback by trace ID, not run ID", async () => {
      const mockFetch = jest.fn<typeof fetch>().mockResolvedValue(
        new Response("{}", {
          status: 200,
          statusText: "OK",
          headers: { "content-type": "application/json" },
        }),
      );
      const client = new Client({
        apiUrl: "http://localhost:1984",
        apiKey: "test-api-key",
        fetchImplementation: mockFetch,
        tracingSamplingRate: 0.5,
        autoBatchTracing: false,
      });
      const sessionId = "550e8400-e29b-41d4-a716-446655440001";
      // A child run whose own id would be filtered out on its own.
      const childId = "00000000-0000-0000-0000-000000000004";

      // Sampled-in trace: the child's feedback goes out with it.
      await client.createFeedback(childId, "Foo", {
        score: 1,
        sessionId,
        traceId: "00000000-0000-0000-0000-000000000015",
      });
      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [, init] = mockFetch.mock.calls[0];
      expect(JSON.parse(init?.body as string)).toEqual(
        expect.objectContaining({
          run_id: childId,
          trace_id: "00000000-0000-0000-0000-000000000015",
        }),
      );

      // Filtered-out trace: nothing further is sent.
      await client.createFeedback(childId, "Foo", {
        score: 0,
        sessionId,
        traceId: "00000000-0000-0000-0000-000000000004",
      });
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    const infoClient = (smithdbOnly: boolean) => {
      const instance_flags = smithdbOnly
        ? { ch_query_enabled: false, sdb_query_enabled: true }
        : { ch_query_enabled: true };
      const mockFetch = jest.fn<typeof fetch>().mockImplementation(
        async () =>
          new Response(JSON.stringify({ instance_flags }), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
      );
      const client = new Client({
        apiUrl: "http://localhost:1984",
        apiKey: "test-api-key",
        fetchImplementation: mockFetch,
      });
      const paths = () =>
        mockFetch.mock.calls.map(([url]) => new URL(String(url)).pathname);
      const bodies = () =>
        mockFetch.mock.calls.map(([, init]) =>
          init?.body ? JSON.parse(init.body as string) : undefined,
        );
      return { client, paths, bodies };
    };

    it("throws without a sessionId on a SmithDB-only deployment", async () => {
      const { client, paths } = infoClient(true);

      await expect(
        client.createFeedback("550e8400-e29b-41d4-a716-446655440000", "Foo", {
          score: 1,
        }),
      ).rejects.toThrow(/sessionId must be provided/);
      // Only GET /info was called: the feedback was never sent.
      expect(paths()).toEqual(["/info"]);

      // startTime stays optional, matching the server.
      await client.createFeedback(
        "550e8400-e29b-41d4-a716-446655440000",
        "Foo",
        {
          score: 1,
          sessionId: "550e8400-e29b-41d4-a716-446655440001",
        },
      );
      expect(paths()).toContain("/feedback");

      // Session-level feedback has no run to locate.
      await client.createFeedback(null, "Foo", {
        score: 1,
        projectId: "550e8400-e29b-41d4-a716-446655440001",
      });
    });

    it("sends the sessionId and startTime of a presigned token", async () => {
      const runId = "550e8400-e29b-41d4-a716-446655440000";
      const sessionId = "550e8400-e29b-41d4-a716-446655440001";
      const { client, paths, bodies } = infoClient(true);

      await client.createPresignedFeedbackToken(runId, "Foo", {
        sessionId,
        startTime: Date.UTC(2026, 11, 1),
      });
      expect(paths()).toEqual(["/feedback/tokens"]);
      expect(bodies()[0]).toEqual(
        expect.objectContaining({
          run_id: runId,
          session_id: sessionId,
          start_time: "2026-12-01T00:00:00.000Z",
        }),
      );

      // The token is still created without one.
      await client.createPresignedFeedbackToken(runId, "Foo");
      expect(paths()).toEqual(["/feedback/tokens", "/feedback/tokens"]);
    });

    it("accepts the params-object overload, which requires sessionId", async () => {
      const { client, paths } = infoClient(true);

      await client.createFeedback({
        runId: "550e8400-e29b-41d4-a716-446655440000",
        key: "Foo",
        score: 1,
        sessionId: "550e8400-e29b-41d4-a716-446655440001",
      });
      // sessionId came from the params, so /info was never consulted.
      expect(paths()).toEqual(["/feedback"]);

      await client.createFeedback({
        key: "Foo",
        score: 1,
        projectId: "550e8400-e29b-41d4-a716-446655440001",
      });

      // @ts-expect-error sessionId is required alongside runId.
      await client.createFeedback({ runId: "x", key: "Foo" }).catch(() => {});
    });

    it("sends thread feedback with its project and no run", async () => {
      const mockFetch = jest.fn<typeof fetch>().mockResolvedValue(
        new Response("{}", {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );
      const client = new Client({
        apiUrl: "http://localhost:1984",
        apiKey: "test-api-key",
        fetchImplementation: mockFetch,
      });
      const projectId = "550e8400-e29b-41d4-a716-446655440001";

      await client.createFeedback({
        key: "resolved",
        score: 1,
        projectId,
        threadId: "thread-1",
      });

      const [url, init] = mockFetch.mock.calls[0];
      expect(new URL(String(url)).pathname).toBe("/feedback");
      const body = JSON.parse(init?.body as string);
      expect(body).toEqual(
        expect.objectContaining({
          feedback_thread_id: "thread-1",
          session_id: projectId,
          run_id: null,
        }),
      );

      await expect(
        client.createFeedback(null, "resolved", {
          projectId,
          traceId: "550e8400-e29b-41d4-a716-446655440000",
          // @ts-expect-error threadId is not a legacy option.
          threadId: "thread-1",
        }),
      ).rejects.toThrow(/threadId cannot be combined/);
    });

    it("warns without a sessionId on other deployments", async () => {
      const { client, paths } = infoClient(false);
      // warnOnce dedupes per process, so this must be the only test that warns.
      const warn = jest.spyOn(console, "warn").mockImplementation(() => {});

      await client.createFeedback(
        "550e8400-e29b-41d4-a716-446655440000",
        "Foo",
        {
          score: 1,
        },
      );

      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining(
          "smithdb-sdk-migration-feedback#feedback-create",
        ),
      );
      expect(paths()).toContain("/feedback");
      warn.mockRestore();
    });
  });

  describe("createFeedback score validation", () => {
    const continuous = { type: "continuous", min: 0, max: 10 } as const;
    const categorical = {
      type: "categorical" as const,
      categories: [{ value: 0 }, { value: 1 }],
    };
    const feedbackParams = {
      runId: "550e8400-e29b-41d4-a716-446655440000",
      sessionId: "550e8400-e29b-41d4-a716-446655440001",
      key: "quality",
      extendTraceRetention: false,
    };

    it.each([
      { score: -1, config: continuous, error: /less than minimum 0/ },
      { score: 50, config: continuous, error: /greater than maximum 10/ },
      { score: 2, config: categorical, error: /not a valid category/ },
    ])(
      "rejects score $score before sending feedback",
      async ({ score, config, error }) => {
        const mockFetch = jest
          .fn<typeof fetch>()
          .mockResolvedValue(new Response("{}"));
        const client = new Client({
          apiUrl: "http://localhost:1984",
          apiKey: "test-api-key",
          fetchImplementation: mockFetch,
        });

        await expect(
          client.createFeedback({
            ...feedbackParams,
            score,
            feedbackConfig: config,
          }),
        ).rejects.toThrow(error);
        expect(mockFetch).not.toHaveBeenCalled();
      },
    );

    it.each([
      { score: 0, config: continuous },
      { score: 10, config: continuous },
      { score: false, config: categorical },
      { score: null, config: categorical },
      { score: 50, config: undefined },
    ])(
      "sends valid or unconstrained score $score",
      async ({ score, config }) => {
        const mockFetch = jest
          .fn<typeof fetch>()
          .mockResolvedValue(new Response("{}"));
        const client = new Client({
          apiUrl: "http://localhost:1984",
          apiKey: "test-api-key",
          fetchImplementation: mockFetch,
        });

        await client.createFeedback({
          ...feedbackParams,
          score,
          feedbackConfig: config,
        });
        const [, init] = mockFetch.mock.calls[0];
        expect(JSON.parse(init?.body as string)).toHaveProperty("score", score);
      },
    );
  });

  describe("evaluators", () => {
    it("creates an evaluator through the platform endpoint", async () => {
      const mockFetch = jest
        .fn<typeof fetch>()
        .mockResolvedValueOnce(
          // first call: _checkStainlessVersion triggers GET /info
          new Response(JSON.stringify({ version: "0.16.14" }), {
            status: 200,
            statusText: "OK",
            headers: { "content-type": "application/json" },
          }),
        )
        .mockResolvedValueOnce(
          // second call: the actual evaluator create
          new Response(
            JSON.stringify({
              evaluator: {
                id: "eval-1",
                name: "SDK smoke test code evaluator",
                type: "code",
              },
            }),
            {
              status: 200,
              statusText: "OK",
              headers: { "content-type": "application/json" },
            },
          ),
        );
      const client = new Client({
        apiUrl: "http://localhost:8080",
        apiKey: "test-api-key",
        workspaceId: "test-workspace-id",
        fetchImplementation: mockFetch,
      });

      const response = await client.evaluators.create({
        name: "SDK smoke test code evaluator",
        type: "code",
        code_evaluator: {
          code: "def perform_eval(run, example):\n    return {'score': 1}",
          language: "python",
        },
      });

      expect(response.evaluator?.id).toBe("eval-1");
      const [url, init] = mockFetch.mock.calls[1]; // call[0] is the /info prefetch
      const headers = new Headers(init?.headers);
      expect(url).toBe("http://localhost:8080/api/v1/platform/evaluators");
      expect(init).toEqual(
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            name: "SDK smoke test code evaluator",
            type: "code",
            code_evaluator: {
              code: "def perform_eval(run, example):\n    return {'score': 1}",
              language: "python",
            },
          }),
        }),
      );
      expect(headers.get("content-type")).toBe("application/json");
      expect(headers.get("x-api-key")).toBe("test-api-key");
      expect(headers.get("x-tenant-id")).toBe("test-workspace-id");
    });
  });

  describe("annotationQueues", () => {
    it("exposes generated annotation queue item endpoints", async () => {
      const mockFetch = jest
        .fn<typeof fetch>()
        .mockResolvedValueOnce(
          // first call: _checkStainlessVersion triggers GET /info
          new Response(JSON.stringify({ version: "0.16.14" }), {
            status: 200,
            statusText: "OK",
            headers: { "content-type": "application/json" },
          }),
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ count: 3 }), {
            status: 200,
            statusText: "OK",
            headers: { "content-type": "application/json" },
          }),
        );
      const client = new Client({
        apiUrl: "http://localhost:8080",
        apiKey: "test-api-key",
        workspaceId: "test-workspace-id",
        fetchImplementation: mockFetch,
      });

      const response = await client.annotationQueues.items.retrieveCount(
        "queue-1",
        { status: "all" },
      );

      expect(response.count).toBe(3);
      const [url, init] = mockFetch.mock.calls[1]; // call[0] is the /info prefetch
      const headers = new Headers(init?.headers);
      expect(url).toBe(
        "http://localhost:8080/api/v1/platform/annotation-queues/queue-1/items/count?status=all",
      );
      expect(init).toEqual(expect.objectContaining({ method: "GET" }));
      expect(headers.get("x-api-key")).toBe("test-api-key");
      expect(headers.get("x-tenant-id")).toBe("test-workspace-id");
    });
  });

  describe("createLLMExample", () => {
    it("should create an example with the given input and generation", async () => {
      const client = new Client({ apiKey: "test-api-key" });
      const createExampleSpy = jest
        .spyOn(client, "createExample")
        .mockResolvedValue({
          id: "test-example-id",
          dataset_id: "test-dataset-id",
          inputs: {},
          outputs: { text: "Bonjour, monde!" },
          created_at: "2022-01-01T00:00:00.000Z",
          modified_at: "2022-01-01T00:00:00.000Z",
          runs: [],
        });

      const input = "Hello, world!";
      const generation = "Bonjour, monde!";
      const options = { datasetName: "test-dataset" };

      await client.createLLMExample(input, generation, options);
      expect(createExampleSpy).toHaveBeenCalledWith(
        { input },
        { output: generation },
        options,
      );
    });
  });

  describe("createChatExample", () => {
    it("should convert LangChainBaseMessage objects to examples", async () => {
      const client = new Client({ apiKey: "test-api-key" });
      const createExampleSpy = jest
        .spyOn(client, "createExample")
        .mockResolvedValue({
          id: "test-example-id",
          dataset_id: "test-dataset-id",
          inputs: {},
          outputs: { text: "Bonjour", sender: "bot" },
          created_at: "2022-01-01T00:00:00.000Z",
          modified_at: "2022-01-01T00:00:00.000Z",
          runs: [],
        });

      const input = [
        { text: "Hello", sender: "user" },
        { text: "Hi there", sender: "bot" },
      ];
      const generations = {
        type: "langchain",
        data: { text: "Bonjour", sender: "bot" },
      };
      const options = { datasetName: "test-dataset" };

      await client.createChatExample(input, generations, options);

      expect(createExampleSpy).toHaveBeenCalledWith(
        {
          input: [
            { text: "Hello", sender: "user" },
            { text: "Hi there", sender: "bot" },
          ],
        },
        {
          output: {
            data: { text: "Bonjour", sender: "bot" },
            type: "langchain",
          },
        },
        options,
      );
    });
  });

  it("should trim trailing slash on a passed apiUrl", () => {
    const client = new Client({ apiUrl: "https://example.com/" });
    const result = (client as any).apiUrl;
    expect(result).toBe("https://example.com");
  });

  describe("profile config", () => {
    const originalEnv = process.env;
    let tempDir: string;

    const writeProfileConfig = (config: unknown) => {
      const configPath = path.join(tempDir, "config.json");
      fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);
      process.env.LANGSMITH_CONFIG_FILE = configPath;
      return configPath;
    };

    beforeEach(() => {
      process.env = { ...originalEnv };
      tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "langsmith-profile-"));
      delete process.env.LANGSMITH_API_KEY;
      delete process.env.LANGCHAIN_API_KEY;
      delete process.env.LANGSMITH_ENDPOINT;
      delete process.env.LANGCHAIN_ENDPOINT;
      delete process.env.LANGSMITH_WORKSPACE_ID;
      delete process.env.LANGCHAIN_WORKSPACE_ID;
      delete process.env.LANGSMITH_PROFILE;
    });

    afterEach(() => {
      fs.rmSync(tempDir, { recursive: true, force: true });
      process.env = originalEnv;
    });

    it("loads api URL, API key header, and workspace from the active profile", () => {
      writeProfileConfig({
        current_profile: "prod",
        profiles: {
          prod: {
            api_key: "profile-key",
            api_url: "https://profile.example.com",
            workspace_id: "workspace-id",
          },
        },
      });

      const client = new Client();

      expect((client as any).apiUrl).toBe("https://profile.example.com");
      expect((client as any).apiKey).toBeUndefined();
      expect((client as any).workspaceId).toBe("workspace-id");
      expect((client as any)._mergedHeaders["x-api-key"]).toBe("profile-key");
      expect((client as any)._mergedHeaders["x-tenant-id"]).toBe(
        "workspace-id",
      );
    });

    it("logs where the API URL came from when debug is enabled", () => {
      const log = jest.spyOn(console, "log").mockImplementation(() => {});
      try {
        process.env.LANGSMITH_CONFIG_FILE = path.join(tempDir, "missing.json");
        new Client({ apiKey: "x", debug: true });
        expect(log).toHaveBeenCalledWith(
          "LangSmith API URL https://api.smith.langchain.com resolved from built-in default",
        );

        process.env.LANGSMITH_ENDPOINT = "https://eu.api.smith.langchain.com";
        new Client({ apiKey: "x", debug: true });
        expect(log).toHaveBeenCalledWith(
          "LangSmith API URL https://eu.api.smith.langchain.com resolved from LANGSMITH_ENDPOINT / LANGCHAIN_ENDPOINT environment variable",
        );

        new Client({
          apiKey: "x",
          debug: true,
          apiUrl: "https://custom.example.com",
        });
        expect(log).toHaveBeenCalledWith(
          "LangSmith API URL https://custom.example.com resolved from apiUrl option",
        );

        log.mockClear();
        new Client({ apiKey: "x" });
        expect(log).not.toHaveBeenCalled();
      } finally {
        log.mockRestore();
      }
    });

    it("uses profile OAuth access tokens before profile API keys", () => {
      writeProfileConfig({
        profiles: {
          default: {
            api_key: "profile-key",
            oauth: {
              access_token: "profile-access-token",
            },
          },
        },
      });

      const client = new Client();

      expect((client as any).apiKey).toBeUndefined();
      expect((client as any)._mergedHeaders.Authorization).toBe(
        "Bearer profile-access-token",
      );
      expect((client as any)._mergedHeaders["x-api-key"]).toBeUndefined();
    });

    it("reads the profile API key from api_key_env", async () => {
      writeProfileConfig({
        current_profile: "prod",
        profiles: {
          prod: { api_key_env: "MY_LANGSMITH_KEY", api_key_cmd: "never-run" },
        },
      });
      process.env.MY_LANGSMITH_KEY = "  env-ref-key\n";
      const mockFetch = jest.fn(
        async () => new Response("{}", { status: 200 }),
      );
      const client = new Client({ fetchImplementation: mockFetch as any });

      expect((client as any)._mergedHeaders["x-api-key"]).toBe("env-ref-key");
      await (client as any)._fetch("https://api.smith.langchain.com/info", {});
      const [[, init]] = mockFetch.mock.calls as unknown as [
        [RequestInfo | URL, RequestInit],
      ];
      expect(new Headers(init.headers).get("x-api-key")).toBe("env-ref-key");
    });

    it.each([
      [
        { api_key_env: "MY_UNSET_LANGSMITH_KEY" },
        'LangSmith profile "prod" reads its API key from $MY_UNSET_LANGSMITH_KEY, which is not set',
      ],
      [
        { api_key_cmd: "op read op://vault/langsmith/key" },
        'LangSmith profile "prod" gets its API key from a command (api_key_cmd), which the JS SDK does not support yet',
      ],
      [
        { secret_store: "keychain" },
        'LangSmith profile "prod" keeps its credentials in the OS keychain (secret_store), which the JS SDK does not support yet',
      ],
    ])(
      "fails requests whose profile API key cannot be resolved (%o)",
      async (profile, message) => {
        writeProfileConfig({
          current_profile: "prod",
          profiles: { prod: profile },
        });
        delete process.env.MY_UNSET_LANGSMITH_KEY;
        const mockFetch = jest.fn(
          async () => new Response("{}", { status: 200 }),
        );

        const client = new Client({ fetchImplementation: mockFetch as any });
        expect((client as any)._mergedHeaders["x-api-key"]).toBeUndefined();
        await expect(
          (client as any)._fetch("https://api.smith.langchain.com/info", {}),
        ).rejects.toThrow(message);
        expect(mockFetch).not.toHaveBeenCalled();

        // Explicit auth headers still take precedence over the reference.
        await (client as any)._fetch("https://api.smith.langchain.com/info", {
          headers: { "x-api-key": "explicit-key" },
        });
        expect(mockFetch).toHaveBeenCalledTimes(1);

        process.env.LANGSMITH_API_KEY = "env-key";
        expect((new Client() as any)._mergedHeaders["x-api-key"]).toBe(
          "env-key",
        );
      },
    );

    it("suppresses profile auth when environment auth is set", () => {
      writeProfileConfig({
        profiles: {
          default: {
            api_key: "profile-key",
            api_url: "https://profile.example.com",
            workspace_id: "workspace-id",
            oauth: {
              access_token: "profile-access-token",
            },
          },
        },
      });
      process.env.LANGSMITH_API_KEY = "env-key";

      const client = new Client();

      expect((client as any).apiUrl).toBe("https://profile.example.com");
      expect((client as any).workspaceId).toBe("workspace-id");
      expect((client as any)._mergedHeaders["x-api-key"]).toBe("env-key");
      expect((client as any)._mergedHeaders.Authorization).toBeUndefined();
    });

    it("uses the profile option over LANGSMITH_PROFILE and the current profile", () => {
      writeProfileConfig({
        current_profile: "prod",
        profiles: {
          prod: { oauth: { access_token: "prod-token" } },
          staging: { oauth: { access_token: "staging-token" } },
          dev: { oauth: { access_token: "dev-token" } },
        },
      });
      process.env.LANGSMITH_PROFILE = "staging";

      expect((new Client() as any)._mergedHeaders.Authorization).toBe(
        "Bearer staging-token",
      );
      expect(
        (new Client({ profile: "dev" }) as any)._mergedHeaders.Authorization,
      ).toBe("Bearer dev-token");
    });

    it("reads profiles from profileConfigPath over LANGSMITH_CONFIG_FILE", () => {
      const chosen = path.join(tempDir, "chosen.json");
      fs.writeFileSync(
        chosen,
        JSON.stringify({ profiles: { default: { api_key: "chosen-key" } } }),
      );
      writeProfileConfig({
        profiles: { default: { api_key: "env-file-key" } },
      });

      const client = new Client({ profileConfigPath: chosen });

      expect((client as any)._mergedHeaders["x-api-key"]).toBe("chosen-key");
    });

    it("prefers the profile login over environment auth with preferProfileAuth", () => {
      writeProfileConfig({
        profiles: {
          default: { oauth: { access_token: "profile-access-token" } },
          keyless: { api_url: "https://profile.example.com" },
        },
      });
      process.env.LANGSMITH_API_KEY = "env-key";

      const preferred = new Client({ preferProfileAuth: true }) as any;
      expect(preferred._mergedHeaders.Authorization).toBe(
        "Bearer profile-access-token",
      );
      expect(preferred._mergedHeaders["x-api-key"]).toBeUndefined();

      const explicit = new Client({
        preferProfileAuth: true,
        apiKey: "own-key",
      }) as any;
      expect(explicit._mergedHeaders["x-api-key"]).toBe("own-key");

      const noLogin = new Client({
        preferProfileAuth: true,
        profile: "keyless",
      }) as any;
      expect(noLogin._mergedHeaders["x-api-key"]).toBe("env-key");
    });

    it("uses the preferred profile's api_url and workspace over the environment's", () => {
      writeProfileConfig({
        profiles: {
          default: {
            api_url: "https://profile.example.com",
            workspace_id: "profile-workspace",
            oauth: { access_token: "profile-access-token" },
          },
        },
      });
      process.env.LANGSMITH_API_KEY = "env-key";
      process.env.LANGSMITH_ENDPOINT = "https://env.example.com";
      process.env.LANGSMITH_WORKSPACE_ID = "env-workspace";

      const preferred = new Client({ preferProfileAuth: true }) as any;
      expect(preferred.apiUrl).toBe("https://profile.example.com");
      expect(preferred.workspaceId).toBe("profile-workspace");

      const keyed = new Client() as any;
      expect(keyed.apiUrl).toBe("https://env.example.com");
      expect(keyed.workspaceId).toBe("env-workspace");

      const explicit = new Client({
        preferProfileAuth: true,
        apiKey: "own-key",
      }) as any;
      expect(explicit.apiUrl).toBe("https://env.example.com");
      expect(explicit.workspaceId).toBe("env-workspace");

      writeProfileConfig({
        profiles: {
          default: { oauth: { access_token: "profile-access-token" } },
        },
      });
      const noUrl = new Client({ preferProfileAuth: true }) as any;
      expect(noUrl.apiUrl).toBe("https://api.smith.langchain.com");
    });

    it("suppresses profile auth when constructor auth is set", async () => {
      writeProfileConfig({
        profiles: {
          default: {
            api_key: "profile-key",
            api_url: "https://profile.example.com",
            oauth: {
              access_token: "old-access-token",
              refresh_token: "old-refresh-token",
              expires_at: new Date(Date.now() - 60_000).toISOString(),
            },
          },
        },
      });
      const mockFetch = jest.fn(
        async () => new Response("{}", { status: 200 }),
      );
      const client = new Client({
        apiKey: "constructor-key",
        fetchImplementation: mockFetch as any,
      });

      await (client as any)._fetch("https://profile.example.com/info", {
        headers: (client as any)._mergedHeaders,
      });

      expect((client as any).apiUrl).toBe("https://profile.example.com");
      expect((client as any)._mergedHeaders["x-api-key"]).toBe(
        "constructor-key",
      );
      expect((client as any)._mergedHeaders.Authorization).toBeUndefined();
      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [[requestUrl]] = mockFetch.mock.calls as unknown as [
        [RequestInfo | URL, RequestInit | undefined],
      ];
      expect(String(requestUrl)).toBe("https://profile.example.com/info");
    });

    it("refreshes expired profile OAuth tokens before requests", async () => {
      const configPath = writeProfileConfig({
        profiles: {
          default: {
            api_url: "https://profile.example.com",
            oauth: {
              access_token: "old-access-token",
              refresh_token: "old-refresh-token",
              expires_at: new Date(Date.now() - 60_000).toISOString(),
            },
          },
        },
      });
      const mockFetch = jest.fn(
        async (input: RequestInfo | URL, init?: RequestInit) => {
          // This deployment serves no discovery document, so refresh falls back
          // to the configured mount point.
          if (
            String(input).includes("/.well-known/oauth-authorization-server")
          ) {
            return new Response("", { status: 404 });
          }
          if (String(input) === "https://profile.example.com/oauth/token") {
            expect(init?.method).toBe("POST");
            expect(String(init?.body)).toContain("grant_type=refresh_token");
            expect(String(init?.body)).toContain("client_id=langsmith-cli");
            expect(String(init?.body)).toContain(
              "refresh_token=old-refresh-token",
            );
            return new Response(
              JSON.stringify({
                access_token: "new-access-token",
                refresh_token: "new-refresh-token",
                expires_in: 300,
              }),
              { status: 200 },
            );
          }
          return new Response("{}", { status: 200 });
        },
      );
      const client = new Client({ fetchImplementation: mockFetch as any });

      await (client as any)._fetch("https://profile.example.com/info", {
        headers: (client as any)._mergedHeaders,
      });

      const tokenCalls = mockFetch.mock.calls.filter(
        ([input]) =>
          String(input) === "https://profile.example.com/oauth/token",
      );
      expect(tokenCalls).toHaveLength(1);
      const infoCall = mockFetch.mock.calls.find(
        ([input]) => String(input) === "https://profile.example.com/info",
      );
      expect(infoCall).toBeDefined();
      const requestInit = infoCall![1] as RequestInit;
      expect(requestInit.headers).toMatchObject({
        Authorization: "Bearer new-access-token",
      });
      const updated = JSON.parse(fs.readFileSync(configPath, "utf8"));
      expect(updated.profiles.default.oauth.access_token).toBe(
        "new-access-token",
      );
      expect(updated.profiles.default.oauth.refresh_token).toBe(
        "new-refresh-token",
      );
      expect(updated.profiles.default.oauth).not.toHaveProperty("token_type");
      expect(updated.profiles.default).not.toHaveProperty("bearer_token");
    });

    it("preserves explicit Authorization headers during profile refresh", async () => {
      writeProfileConfig({
        profiles: {
          default: {
            api_url: "https://profile.example.com",
            oauth: {
              access_token: "old-access-token",
              refresh_token: "old-refresh-token",
              expires_at: new Date(Date.now() - 60_000).toISOString(),
            },
          },
        },
      });
      const mockFetch = jest.fn(
        async () => new Response("{}", { status: 200 }),
      );
      const client = new Client({ fetchImplementation: mockFetch as any });

      await (client as any)._fetch("https://profile.example.com/info", {
        headers: {
          Authorization: "Bearer explicit-token",
        },
      });

      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [[requestUrl, requestInit]] = mockFetch.mock.calls as unknown as [
        [RequestInfo | URL, RequestInit | undefined],
      ];
      expect(String(requestUrl)).toBe("https://profile.example.com/info");
      expect(requestInit?.headers).toMatchObject({
        Authorization: "Bearer explicit-token",
      });
    });

    it("refreshes profile OAuth tokens against profile api_url", async () => {
      writeProfileConfig({
        profiles: {
          default: {
            api_url: "https://profile.example.com",
            oauth: {
              access_token: "old-access-token",
              refresh_token: "old-refresh-token",
              expires_at: new Date(Date.now() - 60_000).toISOString(),
            },
          },
        },
      });
      const mockFetch = jest.fn(
        async (input: RequestInfo | URL, init?: RequestInit) => {
          if (
            String(input).includes("/.well-known/oauth-authorization-server")
          ) {
            return new Response("", { status: 404 });
          }
          if (String(input) === "https://profile.example.com/oauth/token") {
            expect(init?.method).toBe("POST");
            return new Response(
              JSON.stringify({
                access_token: "new-access-token",
                refresh_token: "new-refresh-token",
                expires_in: 300,
              }),
              { status: 200 },
            );
          }
          if (String(input) === "https://override.example.com/oauth/token") {
            return new Response("wrong refresh URL", { status: 418 });
          }
          return new Response("{}", { status: 200 });
        },
      );
      const client = new Client({
        apiUrl: "https://override.example.com",
        fetchImplementation: mockFetch as any,
      });

      await (client as any)._fetch("https://override.example.com/info", {
        headers: (client as any)._mergedHeaders,
      });

      // Discovery probes aside, refresh must target the profile's api_url
      // rather than the client-level override.
      expect(
        mockFetch.mock.calls
          .map(([input]) => String(input))
          .filter(
            (url) => !url.includes("/.well-known/oauth-authorization-server"),
          ),
      ).toEqual([
        "https://profile.example.com/oauth/token",
        "https://override.example.com/info",
      ]);
    });
  });

  describe("getHostUrl", () => {
    it("should return the webUrl if it exists", () => {
      const client = new Client({
        webUrl: "http://example.com",
        apiKey: "test-api-key",
      });
      const result = (client as any).getHostUrl();
      expect(result).toBe("http://example.com");
    });

    it("should return 'http://localhost:3000' if apiUrl is localhost", () => {
      const client = new Client({ apiUrl: "http://localhost/api" });
      const result = (client as any).getHostUrl();
      expect(result).toBe("http://localhost:3000");
    });

    it("should return the webUrl without '/api' if apiUrl contains '/api'", () => {
      const client = new Client({
        webUrl: "https://example.com",
        apiKey: "test-api-key",
      });
      const result = (client as any).getHostUrl();
      expect(result).toBe("https://example.com");
    });

    it("should trim trailing slash on a passed webUrl", () => {
      const client = new Client({ webUrl: "https://example.com/" });
      const result = (client as any).getHostUrl();
      expect(result).toBe("https://example.com");
    });

    it("should trim /api/v1 from the apiUrl", () => {
      const client = new Client({
        apiUrl: "https://my-other-domain.com/api/v1",
      });
      const result = (client as any).getHostUrl();
      expect(result).toBe("https://my-other-domain.com");
    });

    it("should return 'https://dev.smith.langchain.com' if apiUrl contains 'dev'", () => {
      const client = new Client({
        apiUrl: "https://dev.smith.langchain.com/api",
        apiKey: "test-api-key",
      });
      const result = (client as any).getHostUrl();
      expect(result).toBe("https://dev.smith.langchain.com");
    });

    it("should return 'https://beta.smith.langchain.com' if apiUrl contains 'beta'", () => {
      const client = new Client({
        apiUrl: "https://beta.smith.langchain.com/api",
        apiKey: "test-api-key",
      });
      const result = (client as any).getHostUrl();
      expect(result).toBe("https://beta.smith.langchain.com");
    });

    it("should return 'https://eu.smith.langchain.com' if apiUrl contains 'eu'", () => {
      const client = new Client({
        apiUrl: "https://eu.smith.langchain.com/api",
        apiKey: "test-api-key",
      });
      const result = (client as any).getHostUrl();
      expect(result).toBe("https://eu.smith.langchain.com");
    });

    it("should return 'https://apac.smith.langchain.com' if apiUrl contains 'apac'", () => {
      const client = new Client({
        apiUrl: "https://apac.api.smith.langchain.com/v1",
        apiKey: "test-api-key",
      });
      const result = (client as any).getHostUrl();
      expect(result).toBe("https://apac.smith.langchain.com");
    });

    it("should return 'https://smith.langchain.com' for any other apiUrl", () => {
      const client = new Client({
        apiUrl: "https://smith.langchain.com/api",
        apiKey: "test-api-key",
      });
      const result = (client as any).getHostUrl();
      expect(result).toBe("https://smith.langchain.com");
    });
  });

  describe("_getOpenAPIBaseUrl", () => {
    const getOpenAPIBaseUrl = (apiUrl: string) =>
      (
        new Client({ apiUrl, apiKey: "test-api-key" }) as any
      )._getOpenAPIBaseUrl();

    it("should strip a trailing /api/v1", () => {
      expect(getOpenAPIBaseUrl("https://api.smith.langchain.com/api/v1")).toBe(
        "https://api.smith.langchain.com",
      );
    });

    it("should strip a trailing /api/v1 with a trailing slash", () => {
      expect(getOpenAPIBaseUrl("https://api.smith.langchain.com/api/v1/")).toBe(
        "https://api.smith.langchain.com",
      );
    });

    it("should not strip a bare trailing /v1", () => {
      expect(getOpenAPIBaseUrl("https://api.smith.langchain.com/v1")).toBe(
        "https://api.smith.langchain.com/v1",
      );
      expect(
        getOpenAPIBaseUrl("https://self-hosted.example.com/langsmith/v1"),
      ).toBe("https://self-hosted.example.com/langsmith/v1");
    });

    it("should strip a trailing /api", () => {
      expect(getOpenAPIBaseUrl("https://api.smith.langchain.com/api")).toBe(
        "https://api.smith.langchain.com",
      );
      expect(getOpenAPIBaseUrl("https://api.smith.langchain.com/api/")).toBe(
        "https://api.smith.langchain.com",
      );
    });

    it("should preserve a self-hosted path prefix", () => {
      expect(
        getOpenAPIBaseUrl("https://self-hosted.example.com/langsmith/api/v1"),
      ).toBe("https://self-hosted.example.com/langsmith");
      expect(
        getOpenAPIBaseUrl("https://self-hosted.example.com/langsmith/api"),
      ).toBe("https://self-hosted.example.com/langsmith");
    });

    it("should leave a URL without an /api suffix unchanged", () => {
      expect(getOpenAPIBaseUrl("https://api.smith.langchain.com")).toBe(
        "https://api.smith.langchain.com",
      );
      expect(getOpenAPIBaseUrl("http://localhost:1984")).toBe(
        "http://localhost:1984",
      );
    });

    it("should only strip /api when it is the trailing path segment", () => {
      expect(
        getOpenAPIBaseUrl("https://api.smith.langchain.com/api/runs"),
      ).toBe("https://api.smith.langchain.com/api/runs");
      expect(getOpenAPIBaseUrl("https://api.example.com")).toBe(
        "https://api.example.com",
      );
    });
  });

  describe("env functions", () => {
    it.each([
      "LANGSMITH_RUNS_ENDPOINTS",
      "LANGCHAIN_RUNS_ENDPOINTS",
      "LANGSMITH_PI_RUNS_ENDPOINTS",
      "LANGSMITH_SIGNING_JWKS",
      "LANGSMITH_SANDBOX_CALLBACK_SIGNING_JWK",
    ])("excludes %s from runtime metadata", (name) => {
      const env = jest.replaceProperty(process, "env", {
        ...process.env,
        [name]: "test_sensitive_value",
        LANGCHAIN_OTHER_NON_SENSITIVE_METADATA: "test_some_metadata",
      });
      try {
        const metadata = getLangSmithEnvVarsMetadata();
        expect(metadata).not.toHaveProperty(name);
        expect(metadata.LANGCHAIN_OTHER_NON_SENSITIVE_METADATA).toBe(
          "test_some_metadata",
        );
      } finally {
        env.restore();
      }
    });

    it("inspects env metadata values without limiting their size", () => {
      const rejected = {
        LANGCHAIN_CUSTOM_DESTINATIONS: '[{"options":{"api_key":"redacted"}}]',
        LANGCHAIN_CUSTOM_FORMAT: '{"API_KEY":null}',
        LANGCHAIN_TOO_DEEP: "[".repeat(17) + "0" + "]".repeat(17),
        LANGCHAIN_CUSTOM_NOTE: "[not JSON",
      };
      const accepted = {
        LANGCHAIN_CUSTOM_LABEL_TEXT: "plain text",
        LANGCHAIN_CUSTOM_LABEL: JSON.stringify({ label: "x".repeat(25_000) }),
        LANGCHAIN_CUSTOM_SETTINGS: ' {"comment":"api_key"} ',
        LANGCHAIN_DEPTH_BOUNDARY: "[".repeat(16) + "0" + "]".repeat(16),
      };
      const env = jest.replaceProperty(process, "env", {
        ...process.env,
        ...rejected,
        ...accepted,
      });
      try {
        const metadata = getLangSmithEnvVarsMetadata();
        for (const name of Object.keys(rejected)) {
          expect(metadata).not.toHaveProperty(name);
        }
        expect(metadata).toMatchObject(accepted);
      } finally {
        env.restore();
      }
    });

    it("should return the env variables correctly", () => {
      const env = jest.replaceProperty(process, "env", {
        LANGCHAIN_REVISION_ID: "test_revision_id",
        LANGCHAIN_API_KEY: "fake_api_key",
        LANGCHAIN_OTHER_KEY: "test_other_key",
        LANGCHAIN_OTHER_NON_SENSITIVE_METADATA: "test_some_metadata",
        LANGCHAIN_ENDPOINT: "https://example.com",
        SOME_RANDOM_THING: "random",
        LANGSMITH_ADMIN_PASSWORD: "test_password",
      });
      try {
        const envVars = getLangSmithEnvironmentVariables();
        expect(envVars).toMatchObject({
          LANGCHAIN_REVISION_ID: "test_revision_id",
          LANGCHAIN_API_KEY: "fa********ey",
          LANGCHAIN_OTHER_KEY: "te**********ey",
          LANGCHAIN_ENDPOINT: "https://example.com",
          LANGCHAIN_OTHER_NON_SENSITIVE_METADATA: "test_some_metadata",
          LANGSMITH_ADMIN_PASSWORD: "te*********rd",
        });
        expect(envVars).not.toHaveProperty("SOME_RANDOM_THING");
        expect(getLangSmithEnvVarsMetadata()).toEqual({
          revision_id: "test_revision_id",
          LANGCHAIN_OTHER_NON_SENSITIVE_METADATA: "test_some_metadata",
        });
      } finally {
        env.restore();
      }
    });

    it.each([
      [{ LANGSMITH_REVISION_ID: "new" }, "new"],
      [{ LANGCHAIN_REVISION_ID: "legacy" }, "legacy"],
      [
        { LANGSMITH_REVISION_ID: "new", LANGCHAIN_REVISION_ID: "legacy" },
        "new",
      ],
      [
        { LANGSMITH_REVISION_ID: "", LANGCHAIN_REVISION_ID: "legacy" },
        "legacy",
      ],
    ])(
      "should read the revision id from %o",
      (env: Record<string, string>, expected: string) => {
        const names = ["LANGSMITH_REVISION_ID", "LANGCHAIN_REVISION_ID"];
        // eslint-disable-next-line no-process-env

        const previous = names.map((name) => process.env[name]);
        try {
          for (const name of names) {
            // eslint-disable-next-line no-process-env
            delete process.env[name];
          }
          // eslint-disable-next-line no-process-env

          Object.assign(process.env, env);

          const metadata = getLangSmithEnvVarsMetadata();
          expect(metadata.revision_id).toBe(expected);
          expect(metadata).not.toHaveProperty("LANGSMITH_REVISION_ID");
          expect(metadata).not.toHaveProperty("LANGCHAIN_REVISION_ID");
        } finally {
          names.forEach((name, i) => {
            // eslint-disable-next-line no-process-env
            if (previous[i] === undefined) delete process.env[name];
            // eslint-disable-next-line no-process-env
            else process.env[name] = previous[i];
          });
        }
      },
    );
  });

  describe("parseHubIdentifier", () => {
    it("should parse valid identifiers correctly", () => {
      expect(parseHubIdentifier("name")).toEqual(["-", "name", "latest"]);
      expect(parseHubIdentifier("owner/name")).toEqual([
        "owner",
        "name",
        "latest",
      ]);
      expect(parseHubIdentifier("owner/name:commit")).toEqual([
        "owner",
        "name",
        "commit",
      ]);
      expect(parseHubIdentifier("name:commit")).toEqual([
        "-",
        "name",
        "commit",
      ]);
    });

    it("should throw an error for invalid identifiers", () => {
      const invalidIdentifiers = [
        "",
        "/",
        ":",
        "owner/",
        "/name",
        "owner//name",
        "owner/name/",
        "owner/name/extra",
        ":commit",
      ];

      invalidIdentifiers.forEach((identifier) => {
        expect(() => parseHubIdentifier(identifier)).toThrow(
          /Invalid prompt identifier format/,
        );
      });
    });
  });

  describe("pullPromptCommit", () => {
    it("requires dangerouslyPullPublicPrompt for public prompt identifiers", async () => {
      const client = new Client({ apiKey: "test-api-key" });
      const fetchSpy = jest.spyOn(client as any, "_fetchPromptFromApi");

      await expect(
        client.pullPromptCommit("someuser/someprompt"),
      ).rejects.toThrow(/dangerouslyPullPublicPrompt: true/);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("allows public prompt identifiers with dangerouslyPullPublicPrompt", async () => {
      const client = new Client({ apiKey: "test-api-key" });
      const promptCommit = {
        owner: "someuser",
        repo: "someprompt",
        commit_hash: "abc123",
        manifest: {},
        examples: [],
      };
      jest
        .spyOn(client as any, "_fetchPromptFromApi")
        .mockResolvedValue(promptCommit);

      await expect(
        client.pullPromptCommit("someuser/someprompt", {
          dangerouslyPullPublicPrompt: true,
        }),
      ).resolves.toEqual(promptCommit);
    });
  });

  describe("listCommits", () => {
    it("should handle private prompts without explicit owner", async () => {
      const client = new Client({ apiKey: "test-api-key" });

      // Mock the _getPaginated method to capture the URL being called
      let capturedUrl: string | undefined;
      jest
        .spyOn(client as any, "_getPaginated")
        .mockImplementation(async function* (...args: any[]) {
          capturedUrl = args[0];
          yield [];
        });

      // Call listCommits with just the prompt name (no owner)
      const commits = [];
      for await (const commit of client.listCommits("my-prompt")) {
        commits.push(commit);
      }

      // Verify that the URL uses "-" as the owner for private prompts
      expect(capturedUrl).toBe("/commits/-/my-prompt/");
    });

    it("should handle prompts with explicit owner", async () => {
      const client = new Client({ apiKey: "test-api-key" });

      let capturedUrl: string | undefined;
      jest
        .spyOn(client as any, "_getPaginated")
        .mockImplementation(async function* (...args: any[]) {
          capturedUrl = args[0];
          yield [];
        });

      // Call listCommits with owner/name format
      const commits = [];
      for await (const commit of client.listCommits("owner/my-prompt")) {
        commits.push(commit);
      }

      // Verify that the URL uses the provided owner
      expect(capturedUrl).toBe("/commits/owner/my-prompt/");
    });

    it("should handle prompts with commit specifier", async () => {
      const client = new Client({ apiKey: "test-api-key" });

      let capturedUrl: string | undefined;
      jest
        .spyOn(client as any, "_getPaginated")
        .mockImplementation(async function* (...args: any[]) {
          capturedUrl = args[0];
          yield [];
        });

      // Call listCommits with prompt:commit format (commit part should be ignored for listCommits)
      const commits = [];
      for await (const commit of client.listCommits("my-prompt:abc123")) {
        commits.push(commit);
      }

      // The commit identifier is parsed but not used in the URL (listCommits lists all commits)
      expect(capturedUrl).toBe("/commits/-/my-prompt/");
    });
  });

  describe("createCommit", () => {
    it("should include description in request body when provided", async () => {
      const client = new Client({ apiKey: "test-api-key" });

      jest.spyOn(client as any, "promptExists").mockResolvedValue(true);
      jest
        .spyOn(client as any, "_getLatestCommitHash")
        .mockResolvedValue("parent123");
      jest.spyOn(client as any, "_fetch").mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ commit_hash: "new123", id: "1" }),
        text: async () => "",
        headers: new Headers(),
      });
      jest
        .spyOn(client as any, "_getPromptUrl")
        .mockReturnValue("https://smith.langchain.com/prompts/test");

      // Capture the fetch call body
      const fetchSpy = jest.spyOn(client as any, "_fetch");

      await client.createCommit(
        "owner/my-prompt",
        { id: "test" },
        {
          description: "initial prompt version",
        },
      );

      const fetchCall = fetchSpy.mock.calls[0];
      const capturedBody = (fetchCall[1] as Record<string, unknown>)
        ?.body as string;
      const parsed = JSON.parse(capturedBody);
      expect(parsed.description).toBe("initial prompt version");
    });

    it("should omit description from request body when not provided", async () => {
      const client = new Client({ apiKey: "test-api-key" });

      jest.spyOn(client as any, "promptExists").mockResolvedValue(true);
      jest
        .spyOn(client as any, "_getLatestCommitHash")
        .mockResolvedValue("parent123");
      jest.spyOn(client as any, "_fetch").mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ commit_hash: "new123", id: "1" }),
        text: async () => "",
        headers: new Headers(),
      });
      jest
        .spyOn(client as any, "_getPromptUrl")
        .mockReturnValue("https://smith.langchain.com/prompts/test");

      const fetchSpy = jest.spyOn(client as any, "_fetch");

      await client.createCommit("owner/my-prompt", { id: "test" });

      const fetchCall = fetchSpy.mock.calls[0];
      const capturedBody = (fetchCall[1] as Record<string, unknown>)
        ?.body as string;
      const parsed = JSON.parse(capturedBody);
      expect(parsed.description).toBeUndefined();
    });

    it("should create commit tags when provided", async () => {
      const client = new Client({ apiKey: "test-api-key" });

      jest.spyOn(client as any, "promptExists").mockResolvedValue(true);
      jest
        .spyOn(client as any, "_getLatestCommitHash")
        .mockResolvedValue("parent123");
      jest.spyOn(client as any, "_fetch").mockImplementation(async (url) => ({
        ok: true,
        status: 200,
        json: async () =>
          String(url).includes("/commits/")
            ? { commit: { commit_hash: "new123", id: "commit-id" } }
            : {},
        text: async () => "",
        headers: new Headers(),
      }));
      jest
        .spyOn(client as any, "_getPromptUrl")
        .mockReturnValue("https://smith.langchain.com/prompts/test");

      const fetchSpy = jest.spyOn(client as any, "_fetch");

      await client.createCommit(
        "owner/my-prompt",
        { id: "test" },
        {
          tags: ["production", "v1"],
        },
      );

      const tagCalls = fetchSpy.mock.calls.filter(([url]) =>
        String(url).endsWith("/repos/owner/my-prompt/tags"),
      );
      expect(tagCalls).toHaveLength(2);
      expect(
        tagCalls.map(([, init]) =>
          JSON.parse((init as RequestInit).body as string),
        ),
      ).toEqual(
        expect.arrayContaining([
          { tag_name: "production", commit_id: "commit-id" },
          { tag_name: "v1", commit_id: "commit-id" },
        ]),
      );
    });
  });

  describe("deletePrompt", () => {
    it.each([
      [
        "200 with JSON",
        () =>
          new Response("{}", {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
      ],
      ["204 No Content", () => new Response(null, { status: 204 })],
    ])("should succeed on %s", async (_name, makeResponse) => {
      const client = new Client({ apiKey: "test-api-key" });

      jest.spyOn(client, "promptExists").mockResolvedValue(true);
      jest
        .spyOn(client as any, "_currentTenantIsOwner")
        .mockResolvedValue(true);
      const fetchSpy = jest
        .spyOn(client as any, "_fetch")
        .mockResolvedValue(makeResponse());

      await expect(
        client.deletePrompt("owner/my-prompt"),
      ).resolves.toBeUndefined();
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringMatching(/\/repos\/owner\/my-prompt$/),
        expect.objectContaining({ method: "DELETE" }),
      );
    });
  });

  describe("pushPrompt", () => {
    it("should forward commit tags without updating prompt metadata", async () => {
      const client = new Client({ apiKey: "test-api-key" });

      jest.spyOn(client, "promptExists").mockResolvedValue(true);
      const updatePromptSpy = jest.spyOn(client, "updatePrompt");
      const createCommitSpy = jest
        .spyOn(client, "createCommit")
        .mockResolvedValue("https://smith.langchain.com/prompts/test");

      await client.pushPrompt("owner/my-prompt", {
        object: { id: "test" },
        commitTags: ["production"],
      });

      expect(updatePromptSpy).not.toHaveBeenCalled();
      expect(createCommitSpy).toHaveBeenCalledWith(
        "owner/my-prompt",
        { id: "test" },
        {
          parentCommitHash: undefined,
          tags: ["production"],
          description: undefined,
        },
      );
    });
  });

  describe("update sampling", () => {
    // A child whose own id would be filtered out if hashed on its own.
    const childId = "00000000-0000-0000-0000-000000000004";
    const sampledRoot = "00000000-0000-0000-0000-000000000015";
    const filteredRoot = "00000000-0000-0000-0000-000000000004";
    const dotted = (root: string) =>
      `20240101T000000000000Z${root}.20240101T000000000001Z${childId}`;

    const updateWith = (dottedOrder: string) => {
      const client = new Client({
        apiKey: "test-api-key",
        tracingSamplingRate: 0.5,
      });
      const filtered = (client as any)._filterForSampling([
        { id: childId, dotted_order: dottedOrder, outputs: { a: 1 } },
      ]);
      return filtered.length;
    };

    it("recovers the trace from dotted_order when trace_id is absent", () => {
      // Root sampled in -> the child's patch goes out with it.
      expect(updateWith(dotted(sampledRoot))).toBe(1);
      // Root filtered out -> no orphan patch.
      expect(updateWith(dotted(filteredRoot))).toBe(0);
    });

    it("still falls back to the run id with neither trace_id nor dotted order", () => {
      const client = new Client({
        apiKey: "test-api-key",
        tracingSamplingRate: 0.5,
      });
      expect(
        (client as any)._filterForSampling([{ id: sampledRoot }]),
      ).toHaveLength(1);
      expect(
        (client as any)._filterForSampling([{ id: filteredRoot }]),
      ).toHaveLength(0);
    });
  });

  describe("cross-SDK sampling agreement", () => {
    // Golden decisions at rate 0.5. The Python SDK asserts this exact table in
    // python/tests/unit_tests/test_client.py: both must agree, or a trace
    // sampled in by one SDK is dropped by the other. Regenerate both sides
    // together, never one.
    const decisionsAtHalf: [string, boolean][] = [
      ["00000000-0000-0000-0000-000000000001", false],
      ["00000000-0000-0000-0000-000000000004", false],
      ["00000000-0000-0000-0000-000000000015", true],
      ["0198f8a0-1234-7000-8000-000000000042", false],
      ["b3d2c1a0-5f6e-7d8c-9b0a-1e2f3d4c5b6a", false],
      ["abc", true],
      ["", false],
      ["trace-1", true],
      ["trace-2", false],
      // Non-ASCII pins the UTF-8 encoding: a UTF-16 implementation diverges.
      ["\u00fcn\u00efc\u00f8d\u00e9-trace", false],
      ["\u65e5\u672c\u8a9e", false],
      // Case folding happens before hashing.
      ["MiXeD-CaSe-ID", true],
    ];

    it.each(decisionsAtHalf)(
      "matches the Python SDK for %p",
      (identifier, expected) => {
        expect(isSampledById(identifier, 0.5)).toBe(expected);
      },
    );

    it("skips hashing at the rate bounds", () => {
      for (const identifier of ["anything", "", null, undefined]) {
        expect(isSampledById(identifier, undefined)).toBe(true);
        expect(isSampledById(identifier, 1)).toBe(true);
        expect(isSampledById(identifier, 0)).toBe(false);
      }
    });

    it("honours the rate across many ids", () => {
      const ids = Array.from(
        { length: 20_000 },
        (_, i) => `0198f8a0-1234-7000-8000-${String(i).padStart(12, "0")}`,
      );
      for (const rate of [0.1, 0.25, 0.75]) {
        const kept =
          ids.filter((id) => isSampledById(id, rate)).length / ids.length;
        expect(Math.abs(kept - rate)).toBeLessThan(0.02);
      }
    });
  });

  describe("_filterForSampling run ID logic", () => {
    // Buckets under XXH3-128 % 1_000_000: 10679 and 982794, so these stay on
    // opposite sides of the threshold for any rate between 0.02 and 0.98.
    const sampledRunId = "00000000-0000-0000-0000-000000000015";
    const filteredRunId = "00000000-0000-0000-0000-000000000004";

    const run = (id: string, traceId = id) => ({
      id,
      trace_id: traceId,
      name: `run-${id}`,
      run_type: "llm" as const,
      inputs: { text: id },
    });

    it("should filter creates and patches by stable run ID", () => {
      const client = new Client({
        apiKey: "test-api-key",
        tracingSamplingRate: 0.5,
      });

      const sampledCreate = run(sampledRunId);
      const filteredCreate = run(filteredRunId);
      const sampledUpdate = {
        ...sampledCreate,
        outputs: { result: "sampled" },
      };
      const filteredUpdate = {
        ...filteredCreate,
        outputs: { result: "filtered" },
      };

      expect(
        (client as any)._filterForSampling([sampledCreate, filteredCreate]),
      ).toEqual([sampledCreate]);
      expect(
        (client as any)._filterForSampling([sampledUpdate, filteredUpdate]),
      ).toEqual([sampledUpdate]);
      expect((client as any)._shouldSample(sampledRunId)).toBe(true);
      expect((client as any)._shouldSample(filteredRunId)).toBe(false);
    });

    it("should follow trace ID rather than run ID", () => {
      const client = new Client({
        apiKey: "test-api-key",
        tracingSamplingRate: 0.5,
      });

      // Child's own id would be filtered, but its trace is sampled -> kept.
      const childInSampledTrace = run(filteredRunId, sampledRunId);
      // Child's own id would be sampled, but its trace is filtered -> dropped.
      const childInFilteredTrace = run(sampledRunId, filteredRunId);

      expect(
        (client as any)._filterForSampling([
          childInSampledTrace,
          childInFilteredTrace,
        ]),
      ).toEqual([childInSampledTrace]);
    });
  });

  describe("Workspace Support", () => {
    // eslint-disable-next-line no-process-env
    const originalEnv = process.env;

    beforeEach(() => {
      jest.resetModules();
      // eslint-disable-next-line no-process-env

      process.env = { ...originalEnv };
    });

    afterEach(() => {
      // eslint-disable-next-line no-process-env
      process.env = originalEnv;
    });

    it("should read workspaceId from environment variable", () => {
      // eslint-disable-next-line no-process-env
      process.env.LANGSMITH_WORKSPACE_ID = "env-workspace-id";
      const client = new Client();
      expect((client as any).workspaceId).toBe("env-workspace-id");
    });

    it("should prioritize config over environment variable", () => {
      // eslint-disable-next-line no-process-env
      process.env.LANGSMITH_WORKSPACE_ID = "env-workspace-id";
      const client = new Client({ workspaceId: "config-workspace-id" });
      expect((client as any).workspaceId).toBe("config-workspace-id");
    });

    describe("E2E Workspace Tests", () => {
      it("should include workspace ID in headers when making API calls", async () => {
        // set env vars
        // eslint-disable-next-line no-process-env

        process.env.LANGSMITH_API_KEY = "test-api-key";
        // eslint-disable-next-line no-process-env

        process.env.LANGSMITH_WORKSPACE_ID = "test-workspace-id";

        // Create mock fetch function
        const mockFetch = jest.fn().mockImplementation(async () => ({
          ok: true,
          status: 200,
          statusText: "OK",
          json: async () => ({ id: "run-123", name: "test-run" }),
          text: async () => '{"id":"run-123","name":"test-run"}',
        }));

        const client = new Client({
          fetchImplementation: mockFetch as any,
        });

        // API call
        await client.createRun({
          name: "test-run",
          run_type: "llm",
          inputs: { text: "hello" },
        });

        // Verify the call was made with correct headers
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining("/runs"),
          expect.objectContaining({
            method: "POST",
            headers: expect.objectContaining({
              "x-tenant-id": "test-workspace-id",
              "x-api-key": "test-api-key",
            }),
          }),
        );

        // eslint-disable-next-line no-process-env
        delete process.env.LANGSMITH_API_KEY;
        // eslint-disable-next-line no-process-env

        delete process.env.LANGSMITH_WORKSPACE_ID;
      });

      it("should handle org-scoped key error and throw workspace validation error", async () => {
        // Create mock fetch function that returns 403 with org-scoped error
        const mockFetch = jest.fn().mockImplementation(async () => ({
          ok: false,
          status: 403,
          statusText: "Forbidden",
          json: async () => ({ error: "org_scoped_key_requires_workspace" }),
          text: async () => '{"error":"org_scoped_key_requires_workspace"}',
        }));

        const client = new Client({
          apiKey: "org-scoped-key",
          fetchImplementation: mockFetch as any,
        });

        // call API without workspace - should fail with workspace validation error
        await expect(
          client.createRun({
            name: "test-run",
            run_type: "llm",
            inputs: { text: "hello" },
          }),
        ).rejects.toThrow("[403]: Forbidden");

        expect(mockFetch).toHaveBeenCalled();
      });

      it("should handle other 403 errors without throwing workspace validation error", async () => {
        // Create mock fetch function that returns 403 with different error
        const mockFetch = jest.fn().mockImplementation(async () => ({
          ok: false,
          status: 403,
          statusText: "Forbidden",
          json: async () => ({ error: "insufficient_permissions" }),
          text: async () => '{"error":"insufficient_permissions"}',
        }));

        const client = new Client({
          apiKey: "test-key",
          fetchImplementation: mockFetch as any,
        });

        // call API - should fail with regular error
        await expect(
          client.createRun({
            name: "test-run",
            run_type: "llm",
            inputs: { text: "hello" },
          }),
        ).rejects.toThrow("Failed to create run");

        expect(mockFetch).toHaveBeenCalled();
      });

      it("should work correctly when workspace is provided in options", async () => {
        // Create mock fetch function
        const mockFetch = jest.fn().mockImplementation(async () => ({
          ok: true,
          status: 200,
          statusText: "OK",
          json: async () => ({ id: "run-123", name: "test-run" }),
          text: async () => '{"id":"run-123","name":"test-run"}',
        }));

        const client = new Client({
          apiKey: "org-scoped-key",
          fetchImplementation: mockFetch as any,
        });

        // call with workspace ID in options should succeed
        await client.createRun(
          {
            name: "test-run",
            run_type: "llm",
            inputs: { text: "hello" },
          },
          { workspaceId: "test-workspace-id" },
        );

        // check call was made with correct headers
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining("/runs"),
          expect.objectContaining({
            method: "POST",
            headers: expect.objectContaining({
              "x-tenant-id": "test-workspace-id",
            }),
          }),
        );
      });

      it("should handle multiple API calls with different workspace configurations", async () => {
        // Create mock fetch function
        const mockFetch = jest.fn().mockImplementation(async () => ({
          ok: true,
          status: 200,
          statusText: "OK",
          json: async () => ({ id: "run-123", name: "test-run" }),
          text: async () => '{"id":"run-123","name":"test-run"}',
        }));

        const client = new Client({
          apiKey: "test-api-key",
          workspaceId: "default-workspace-id",
          fetchImplementation: mockFetch as any,
        });

        // first call uses default workspace
        await client.createRun({
          name: "test-run",
          run_type: "llm",
          inputs: { text: "hello" },
        });

        // second call overrides workspace
        await client.updateRun(
          "550e8400-e29b-41d4-a716-446655440000",
          {
            outputs: { result: "updated" },
          },
          { workspaceId: "override-workspace-id" },
        );

        expect(mockFetch).toHaveBeenCalledTimes(2);

        const firstCall = mockFetch.mock.calls[0];
        const secondCall = mockFetch.mock.calls[1];

        expect((firstCall[1] as any).headers["x-tenant-id"]).toBe(
          "default-workspace-id",
        );
        expect((secondCall[1] as any).headers["x-tenant-id"]).toBe(
          "override-workspace-id",
        );
      });
    });
  });

  describe("listRuns", () => {
    it("should warn when child_run_ids is in select parameter", async () => {
      const consoleWarnSpy = jest
        .spyOn(console, "warn")
        .mockImplementation(() => {});

      // Create mock fetch function
      const mockFetch = jest.fn().mockImplementation(async () => ({
        ok: true,
        status: 200,
        statusText: "OK",
        json: async () => ({ runs: [] }),
      }));

      const client = new Client({
        apiKey: "org-scoped-key",
        fetchImplementation: mockFetch as any,
      });

      // Test that warning is issued when child_run_ids is in select
      const runs = [];
      for await (const run of client.listRuns({
        projectId: "00000000-0000-0000-0000-000000000000",
        select: ["id", "name", "child_run_ids"],
      })) {
        runs.push(run);
      }

      expect(consoleWarnSpy).toHaveBeenCalledWith(
        expect.stringMatching(
          "Deprecated: 'child_run_ids' in the listRuns select parameter is deprecated and will be removed in a future version.",
        ),
      );
      consoleWarnSpy.mockClear();

      // Test that no warning is issued when child_run_ids is not in select
      for await (const run of client.listRuns({
        projectId: "00000000-0000-0000-0000-000000000000",
        select: ["id", "name"],
      })) {
        runs.push(run);
      }

      expect(consoleWarnSpy).not.toHaveBeenCalled();
      consoleWarnSpy.mockRestore();
    });
  });

  describe("omitTracedRuntimeInfo", () => {
    it("should omit runtime info when flag is true", () => {
      const run: any = {
        id: "test-run-id",
        name: "test-run",
        run_type: "llm" as const,
        inputs: { text: "hello" },
      };

      const result = mergeRuntimeEnvIntoRun(run, undefined, true);

      expect(result.extra).toBeUndefined();
    });

    it("should include runtime info when flag is false", () => {
      const run: any = {
        id: "test-run-id",
        name: "test-run",
        run_type: "llm" as const,
        inputs: { text: "hello" },
      };

      const result = mergeRuntimeEnvIntoRun(run, undefined, false);

      expect(result.extra).toBeDefined();
      expect(result.extra.runtime).toBeDefined();
      expect(result.extra.metadata).toBeDefined();
    });
  });

  describe("tracingSamplingRate is reported on runs", () => {
    const metadataOf = (run: RunCreate, rate?: number) =>
      mergeRuntimeEnvIntoRun(run, undefined, false, rate).extra?.metadata as
        Record<string, unknown> | undefined;

    const run = (): RunCreate => ({
      id: uuid(),
      name: "test-run",
      run_type: "llm",
      inputs: {},
    });

    // Sampled in at rate 0.5 per the cross-SDK golden table above, so the
    // client-level cases below survive `_filterForSampling`.
    const sampledId = "00000000-0000-0000-0000-000000000015";

    // Body of the one request the mock fetch saw with this method.
    const sentBody = (callSpy: any, method: string): KVMap => {
      const calls = callSpy.mock.calls.filter(
        (call: unknown[]) =>
          (call[call.length - 1] as { method?: string })?.method === method,
      );
      expect(calls.length).toBe(1);
      const { body } = calls[0][calls[0].length - 1] as {
        body: string | Uint8Array;
      };
      return JSON.parse(
        typeof body === "string" ? body : new TextDecoder().decode(body),
      );
    };

    it("should report the rate on a created run", () => {
      expect(metadataOf(run(), 0.25)?.ls_tracing_sample_rate).toBe(0.25);
    });

    it("should omit the key when no rate is configured", () => {
      // Absent, not null: a consumer reads absence as "no sampling".
      expect(metadataOf(run(), undefined)).not.toHaveProperty(
        "ls_tracing_sample_rate",
      );
    });

    it("should let the client's own rate beat one already on the run", () => {
      // `RunTree.createChild` copies the parent's metadata onto every child, so
      // a run can arrive carrying the rate of a differently-configured client.
      // Reporting that one would make the extrapolation wrong, not just absent.
      const withOwnRate: RunCreate = {
        ...run(),
        extra: { metadata: { ls_tracing_sample_rate: 0.9, user: "x" } },
      };
      const metadata = metadataOf(withOwnRate, 0.25);

      expect(metadata?.ls_tracing_sample_rate).toBe(0.25);
      expect(metadata?.user).toBe("x");
    });

    it("should wire the client's configured rate into a posted run", async () => {
      // The helper above is pure; this pins the client actually feeding it
      // `this.tracingSampleRate`, which no unit on the helper can catch.
      const { client, callSpy } = mockClient({ tracingSamplingRate: 0.5 });
      await client.createRun({
        id: sampledId,
        name: "traced",
        run_type: "llm",
        inputs: { in: "put" },
      });

      expect(
        sentBody(callSpy, "POST").extra.metadata.ls_tracing_sample_rate,
      ).toBe(0.5);
    });

    it("should re-stamp the rate on a non-batched patch carrying extra", async () => {
      // The server replaces `extra` wholesale on update, so a patch that brings
      // its own would drop what the create stamped.
      const { client, callSpy } = mockClient({ tracingSamplingRate: 0.5 });
      await client.updateRun(sampledId, {
        end_time: Date.now(),
        extra: { metadata: { user: "x" } },
      });

      const metadata = sentBody(callSpy, "PATCH").extra.metadata;
      expect(metadata.ls_tracing_sample_rate).toBe(0.5);
      expect(metadata.user).toBe("x");
    });

    it("should not introduce extra on a patch that omits it", async () => {
      // Sending one here would replace the create's `extra` with a stub and
      // erase every metadata key the caller set at create time.
      const { client, callSpy } = mockClient({ tracingSamplingRate: 0.5 });
      await client.updateRun(sampledId, { end_time: Date.now() });

      expect(sentBody(callSpy, "PATCH")).not.toHaveProperty("extra");
    });
  });

  describe("hideMetadata covers runtime env metadata", () => {
    const postedMetadata = async (
      hideMetadata: ClientConfig["hideMetadata"],
    ) => {
      // Read once at construction, so it has to be set before the client exists.
      process.env.LANGCHAIN_TEST_ENV_METADATA = "env-value";
      try {
        const { client, callSpy } = mockClient({ hideMetadata });
        await client.createRun({
          id: uuid(),
          name: "traced",
          run_type: "llm",
          inputs: { in: "put" },
          extra: { metadata: { random: 123 } },
        });
        const { data } = await getAssumedTreeFromCalls(
          callSpy.mock.calls,
          client,
        );
        return data["traced:0"].extra?.metadata;
      } finally {
        delete process.env.LANGCHAIN_TEST_ENV_METADATA;
      }
    };

    it("should hide metadata merged in after masking", async () => {
      expect(await postedMetadata(true)).toEqual({});
    });

    it("should pass env metadata to a hideMetadata function", async () => {
      const metadata = await postedMetadata((metadata) =>
        Object.fromEntries(
          Object.entries(metadata).filter(
            ([key]) => !key.startsWith("LANGCHAIN_"),
          ),
        ),
      );

      expect(metadata).not.toHaveProperty("LANGCHAIN_TEST_ENV_METADATA");
      expect(metadata?.random).toBe(123);
    });

    // The OTEL exporter consumes queued runs directly, so it needs the same
    // re-masking the ingest endpoints get from prepareRunCreateOrUpdateInputs.
    it("should hide metadata merged in before OTEL export", async () => {
      process.env.LANGCHAIN_TEST_ENV_METADATA = "env-value";
      try {
        const client = new Client({ apiKey: "MOCK", hideMetadata: true });
        const exportBatch = jest.fn();
        (client as any).langSmithToOTELTranslator = { exportBatch };

        // What processRunOperation queues: masked metadata, then env merged in.
        const item = mergeRuntimeEnvIntoRun({
          id: uuid(),
          name: "traced",
          run_type: "llm",
          inputs: { in: "put" },
          extra: { metadata: {} },
        } as any);

        await (client as any)._processBatch([
          { action: "create", item, otelContext: {} },
        ]);

        const [operations] = exportBatch.mock.calls[0] as [any[]];
        expect(operations[0].run.extra.metadata).toEqual({});
      } finally {
        delete process.env.LANGCHAIN_TEST_ENV_METADATA;
      }
    });
  });

  describe("listRuns normalizes naive timestamps", () => {
    it("should append Z to naive timestamps returned by the API", async () => {
      const client = new Client({ apiKey: "test-api-key" });

      const naiveRun = {
        id: "run-1",
        name: "test-run",
        run_type: "chain",
        inputs: {},
        start_time: "2026-03-12T19:38:10.269893",
        end_time: "2026-03-12T19:38:11.000000",
        session_id: "proj-1",
        trace_id: "run-1",
        dotted_order: "20260312T193810269893Zrun-1",
      };

      const mockResponse = {
        runs: [naiveRun],
        cursors: {},
      };

      jest.spyOn(client as any, "_fetch").mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockResponse,
        text: async () => JSON.stringify(mockResponse),
      });

      const runs: any[] = [];
      for await (const run of client.listRuns({ projectId: "proj-1" })) {
        runs.push(run);
      }

      expect(runs).toHaveLength(1);
      expect(runs[0].start_time).toBe("2026-03-12T19:38:10.269893Z");
      expect(runs[0].end_time).toBe("2026-03-12T19:38:11.000000Z");
    });

    it("should not double-append Z to already-aware timestamps", async () => {
      const client = new Client({ apiKey: "test-api-key" });

      const awareRun = {
        id: "run-2",
        name: "test-run",
        run_type: "chain",
        inputs: {},
        start_time: "2026-03-12T19:38:10.269893Z",
        end_time: "2026-03-12T19:38:11.000000+00:00",
        session_id: "proj-1",
        trace_id: "run-2",
        dotted_order: "20260312T193810269893Zrun-2",
      };

      const mockResponse = {
        runs: [awareRun],
        cursors: {},
      };

      jest.spyOn(client as any, "_fetch").mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockResponse,
        text: async () => JSON.stringify(mockResponse),
      });

      const runs: any[] = [];
      for await (const run of client.listRuns({ projectId: "proj-1" })) {
        runs.push(run);
      }

      expect(runs).toHaveLength(1);
      expect(runs[0].start_time).toBe("2026-03-12T19:38:10.269893Z");
      expect(runs[0].end_time).toBe("2026-03-12T19:38:11.000000+00:00");
    });
  });

  describe("custom headers", () => {
    it("should include custom headers in requests", () => {
      const client = new Client({
        apiKey: "test-api-key",
        headers: {
          "X-Custom-Header": "custom-value",
          "X-Another-Header": "another-value",
        },
      });

      const mergedHeaders = (client as any)._mergedHeaders;
      expect(mergedHeaders["X-Custom-Header"]).toBe("custom-value");
      expect(mergedHeaders["X-Another-Header"]).toBe("another-value");
      // Default headers should still be present
      expect(mergedHeaders["User-Agent"]).toBeDefined();
      expect(mergedHeaders["x-api-key"]).toBe("test-api-key");
    });

    it("should not allow custom headers to override required headers", () => {
      const client = new Client({
        apiKey: "correct-api-key",
        headers: {
          "x-api-key": "wrong-key",
          "X-Custom-Header": "custom-value",
        },
      });

      const mergedHeaders = (client as any)._mergedHeaders;
      // API key from config should take precedence
      expect(mergedHeaders["x-api-key"]).toBe("correct-api-key");
      // Custom header should still be present
      expect(mergedHeaders["X-Custom-Header"]).toBe("custom-value");
    });

    it("should allow dynamic update of custom headers", () => {
      const client = new Client({
        apiKey: "test-api-key",
        headers: {
          "X-Initial-Header": "initial-value",
        },
      });

      let mergedHeaders = (client as any)._mergedHeaders;
      expect(mergedHeaders["X-Initial-Header"]).toBe("initial-value");
      expect(mergedHeaders["X-New-Header"]).toBeUndefined();

      // Update custom headers
      client.headers = {
        "X-New-Header": "new-value",
        "X-Another-Header": "another-value",
      };

      mergedHeaders = (client as any)._mergedHeaders;
      expect(mergedHeaders["X-Initial-Header"]).toBeUndefined();
      expect(mergedHeaders["X-New-Header"]).toBe("new-value");
      expect(mergedHeaders["X-Another-Header"]).toBe("another-value");
    });

    it("should return custom headers via getter", () => {
      const customHeaders = { "X-Custom-Header": "custom-value" };
      const client = new Client({
        apiKey: "test-api-key",
        headers: customHeaders,
      });

      expect(client.headers).toEqual(customHeaders);
    });

    it("should work without custom headers", () => {
      const client = new Client({ apiKey: "test-api-key" });

      const mergedHeaders = (client as any)._mergedHeaders;
      expect(mergedHeaders["User-Agent"]).toBeDefined();
      expect(mergedHeaders["x-api-key"]).toBe("test-api-key");
    });
  });

  describe("_filterNewTokenEvents", () => {
    it("should strip kwargs from new_token events", () => {
      const client = new Client({ apiKey: "test-api-key" });
      const events = [
        {
          name: "new_token",
          kwargs: { token: "sensitive streaming data" },
          time: "2024-01-01T00:00:00Z",
        },
        {
          name: "other_event",
          kwargs: { data: "keep this" },
          time: "2024-01-01T00:00:01Z",
        },
      ];

      const filtered = (client as any)._filterNewTokenEvents(events);

      expect(filtered[0].name).toBe("new_token");
      expect(filtered[0].time).toBe("2024-01-01T00:00:00Z");
      expect(filtered[0].kwargs).toBeUndefined();
      expect(filtered[1].kwargs).toEqual({ data: "keep this" });
    });

    it("should handle empty events array", () => {
      const client = new Client({ apiKey: "test-api-key" });
      const filtered = (client as any)._filterNewTokenEvents([]);
      expect(filtered).toEqual([]);
    });

    it("should handle undefined events", () => {
      const client = new Client({ apiKey: "test-api-key" });
      const filtered = (client as any)._filterNewTokenEvents(undefined);
      expect(filtered).toBeUndefined();
    });

    it("should handle events without kwargs", () => {
      const client = new Client({ apiKey: "test-api-key" });
      const events = [
        { name: "new_token", time: "2024-01-01T00:00:00Z" },
        { name: "other_event", time: "2024-01-01T00:00:01Z" },
      ];

      const filtered = (client as any)._filterNewTokenEvents(events);

      expect(filtered[0]).toEqual({
        name: "new_token",
        time: "2024-01-01T00:00:00Z",
      });
      expect(filtered[1]).toEqual({
        name: "other_event",
        time: "2024-01-01T00:00:01Z",
      });
    });

    it("should preserve other event properties", () => {
      const client = new Client({ apiKey: "test-api-key" });
      const events = [
        {
          name: "new_token",
          kwargs: { token: "data" },
          time: "2024-01-01T00:00:00Z",
          message: "token received",
          custom_field: "custom_value",
        },
      ];

      const filtered = (client as any)._filterNewTokenEvents(events);

      expect(filtered[0].name).toBe("new_token");
      expect(filtered[0].time).toBe("2024-01-01T00:00:00Z");
      expect(filtered[0].message).toBe("token received");
      expect(filtered[0].custom_field).toBe("custom_value");
      expect(filtered[0].kwargs).toBeUndefined();
    });

    it("should filter multiple new_token events", () => {
      const client = new Client({ apiKey: "test-api-key" });
      const events = [
        { name: "new_token", kwargs: { token: "chunk1" }, time: "t1" },
        { name: "new_token", kwargs: { token: "chunk2" }, time: "t2" },
        { name: "new_token", kwargs: { token: "chunk3" }, time: "t3" },
      ];

      const filtered = (client as any)._filterNewTokenEvents(events);

      expect(filtered).toHaveLength(3);
      filtered.forEach((event: any) => {
        expect(event.kwargs).toBeUndefined();
        expect(event.name).toBe("new_token");
      });
    });
  });

  describe("toString", () => {
    it("should not expose sensitive information like API keys", () => {
      const client = new Client({
        apiUrl: "https://api.smith.langchain.com",
        apiKey: "super-secret-api-key-12345",
      });

      const str = client.toString();
      // Ensure API key is NOT in the string representation
      expect(str).not.toContain("super-secret-api-key-12345");
      // Ensure the string shows the API URL
      expect(str).toContain("https://api.smith.langchain.com");
      // Ensure it's properly formatted
      expect(str).toBe(
        '[LangSmithClient apiUrl="https://api.smith.langchain.com"]',
      );
    });

    it("should be called when converting to string", () => {
      const client = new Client({
        apiUrl: "https://api.smith.langchain.com",
        apiKey: "secret-key",
      });

      const str = String(client);
      expect(str).not.toContain("secret-key");
      expect(str).toContain("https://api.smith.langchain.com");
    });

    it("should be called by Node.js inspect", () => {
      const client = new Client({
        apiUrl: "https://api.smith.langchain.com",
        apiKey: "secret-key",
      });

      const inspectResult = inspect(client);
      expect(inspectResult).not.toContain("secret-key");
      expect(inspectResult).toContain("https://api.smith.langchain.com");
      expect(inspectResult).toBe(
        '[LangSmithClient apiUrl="https://api.smith.langchain.com"]',
      );
    });

    it("should expose the Node.js custom inspect hook", () => {
      const client = new Client({
        apiUrl: "https://api.smith.langchain.com",
        apiKey: "secret-key",
      });

      const inspectSymbol = Symbol.for("nodejs.util.inspect.custom");
      const inspectFn = (client as any)[inspectSymbol];
      expect(typeof inspectFn).toBe("function");
      expect(inspectFn.call(client)).toBe(
        '[LangSmithClient apiUrl="https://api.smith.langchain.com"]',
      );
    });
  });
});

describe("_checkBackendVersion", () => {
  let warnSpy: ReturnType<typeof jest.spyOn>;

  beforeEach(() => {
    warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    warnSpy.mockRestore();
  });

  it.each([
    ["0.15.9", true],
    ["0.15.4rc1", true],
    ["0.16.0", false],
    ["0.16.1", false],
    ["0.16.4rc1", false],
    ["0.17.0", false],
    ["", false],
    ["not-a-version", true],
  ])("version %s -> warns: %s", (version, expectWarn) => {
    _checkBackendVersion(version as string, "0.16.0");
    if (expectWarn) {
      expect(warnSpy).toHaveBeenCalledTimes(1);
    } else {
      expect(warnSpy).not.toHaveBeenCalled();
    }
  });

  it.each([
    ["0.15.9", true],
    ["0.16.0", false],
  ])(
    "resource getter checks the backend version (%s -> warns: %s)",
    async (version, expectWarn) => {
      // Guards the min version passed by the getters: drop the call, or declare
      // a version below 0.16.0, and this fails.
      const mockFetch = jest.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify({ version }), {
          status: 200,
          statusText: "OK",
          headers: { "content-type": "application/json" },
        }),
      );
      const client = new Client({
        apiUrl: "http://localhost:8080",
        apiKey: "test-api-key",
        fetchImplementation: mockFetch,
      });

      void client.runs;
      // The check is fire-and-forget: await the same /info promise it awaits,
      // then let its callback run.
      await (
        client as unknown as { _ensureServerInfo(): Promise<unknown> }
      )._ensureServerInfo();
      await new Promise((resolve) => setImmediate(resolve));

      if (expectWarn) {
        expect(warnSpy).toHaveBeenCalledWith(
          expect.stringContaining("older than the minimum version"),
        );
      } else {
        expect(warnSpy).not.toHaveBeenCalled();
      }
    },
  );

  it("reports both versions and links to the migration docs", () => {
    _checkBackendVersion("0.15.0", "0.16.0");
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        'Backend version "0.15.0" is older than the minimum version required by this SDK ("0.16.0")',
      ),
    );
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        "https://docs.langchain.com/langsmith/smithdb-sdk-migration",
      ),
    );
  });
});

describe("getRunUrl deprecation", () => {
  beforeEach(() => _resetWarnedMessages());

  it("warns and does not emit a nested readRun warning", async () => {
    const client = new Client({
      apiKey: "test-key",
      apiUrl: "https://api.smith.langchain.com",
    });
    const runId = "00000000-0000-4000-8000-000000000001";
    const traceId = "00000000-0000-4000-8000-000000000002";
    const sessionId = "00000000-0000-4000-8000-000000000003";

    const warnings: string[] = [];
    const emitWarningSpy = jest
      .spyOn(process, "emitWarning")
      .mockImplementation((message) => {
        warnings.push(String(message));
      });
    jest
      .spyOn(client as any, "_getTenantId")
      .mockResolvedValue("00000000-0000-4000-8000-000000000004" as never);

    try {
      const url = await client.getRunUrl({
        run: {
          id: runId,
          trace_id: traceId,
          session_id: sessionId,
        } as any,
      });
      expect(url).toContain(runId);
      expect(
        warnings.filter((w) => w.includes("getRunUrl() is deprecated")),
      ).toHaveLength(1);
      expect(warnings.filter((w) => w.includes("readRun()"))).toHaveLength(0);
    } finally {
      emitWarningSpy.mockRestore();
    }
  });
});

describe("nested deprecation warnings", () => {
  const RUN_ID = "00000000-0000-4000-8000-000000000011";
  const PROJECT_ID = "00000000-0000-4000-8000-000000000012";

  let client: Client;
  let warnings: string[];
  let emitWarningSpy: { mockRestore: () => void };

  beforeEach(() => {
    _resetWarnedMessages();
    client = new Client({
      apiKey: "test-key",
      apiUrl: "https://api.smith.langchain.com",
    });
    warnings = [];
    emitWarningSpy = jest
      .spyOn(process, "emitWarning")
      .mockImplementation((message) => {
        warnings.push(String(message));
      });
  });

  afterEach(() => emitWarningSpy.mockRestore());

  it("readThread() warns for itself but not for listRuns()", async () => {
    // _listRuns is what readThread delegates to; stub it so no HTTP happens.
    jest
      .spyOn(client as any, "_listRuns")
      .mockImplementation(async function* () {} as never);

    for await (const _ of client.readThread({
      threadId: "thread-1",
      projectId: PROJECT_ID,
    })) {
      // drain
    }

    expect(
      warnings.filter((w) => w.includes("readThread() is deprecated")),
    ).toHaveLength(1);
    expect(warnings.filter((w) => w.includes("listRuns()"))).toHaveLength(0);
  });

  it("readRun({ loadChildRuns }) warns for itself but not for listRuns()", async () => {
    jest.spyOn(client as any, "_get").mockResolvedValue({
      id: RUN_ID,
      name: "r",
      run_type: "chain",
      session_id: PROJECT_ID,
      trace_id: RUN_ID,
      dotted_order: "1",
    } as never);
    jest
      .spyOn(client as any, "_listRuns")
      .mockImplementation(async function* () {} as never);

    await client.readRun(RUN_ID, { loadChildRuns: true });

    expect(
      warnings.filter((w) => w.includes("readRun() is deprecated")),
    ).toHaveLength(1);
    expect(warnings.filter((w) => w.includes("listRuns()"))).toHaveLength(0);
  });

  it("_listRuns() does not warn at all", async () => {
    jest
      .spyOn(client as any, "_getCursorPaginatedList")
      .mockImplementation(async function* () {} as never);

    for await (const _ of client._listRuns({ projectId: PROJECT_ID })) {
      // drain
    }

    expect(warnings).toHaveLength(0);
  });
});

describe("run sharing deprecations", () => {
  const RUN_ID = "00000000-0000-4000-8000-000000000021";
  const SHARE_TOKEN = "00000000-0000-4000-8000-000000000022";

  let client: Client;
  let warnings: string[];
  let emitWarningSpy: { mockRestore: () => void };

  beforeEach(() => {
    _resetWarnedMessages();
    client = new Client({
      apiKey: "test-key",
      apiUrl: "https://api.smith.langchain.com",
    });
    warnings = [];
    emitWarningSpy = jest
      .spyOn(process, "emitWarning")
      .mockImplementation((message) => {
        warnings.push(String(message));
      });
  });

  afterEach(() => emitWarningSpy.mockRestore());

  /** Stub only the transport, so each real method body still executes. */
  const stubFetch = (body: unknown) =>
    jest.spyOn(client as any, "_fetch").mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "OK",
      json: async () => body,
      text: async () => "",
    } as never);

  it.each([
    [
      "shareRun",
      { share_token: SHARE_TOKEN },
      () => client.shareRun(RUN_ID),
      "client.runs.share.create()",
    ],
    [
      "unshareRun",
      {},
      () => client.unshareRun(RUN_ID),
      "client.runs.share.delete()",
    ],
    [
      "readRunSharedLink",
      { share_token: SHARE_TOKEN },
      () => client.readRunSharedLink(RUN_ID),
      'client.runs.retrieve({ selects: ["SHARE_URL"] })',
    ],
    [
      "listSharedRuns",
      [],
      () => client.listSharedRuns(SHARE_TOKEN),
      "client.public.runs.query()",
    ],
  ])(
    "%s() warns once and names its replacement",
    async (name, body, call, replacement) => {
      stubFetch(body);
      await call();

      const emitted = warnings.filter((w) =>
        w.includes(`${name}() is deprecated`),
      );
      expect(emitted).toHaveLength(1);
      expect(emitted[0]).toContain(`Use ${replacement} instead.`);
      expect(emitted[0]).toContain("#share-and-read-public-runs");
    },
  );
});

describe("shareRun and unshareRun routing", () => {
  const RUN_ID = "00000000-0000-4000-8000-000000000023";
  const SHARE_TOKEN = "00000000-0000-4000-8000-000000000024";
  const sessionId = "00000000-0000-4000-8000-000000000025";
  const traceId = "00000000-0000-4000-8000-000000000026";

  /** A client whose share calls get `status` / `body`, and the calls it made. */
  const makeClient = (
    status: number,
    body: unknown,
    fetchOptions?: RequestInit,
    instance_flags: Record<string, boolean> = {},
  ) => {
    const calls: { method?: string; path: string; body: unknown }[] = [];
    const client = new Client({
      apiKey: "test-key",
      apiUrl: "http://localhost:1984",
      fetchOptions,
      fetchImplementation: (async (input: RequestInfo | URL, init?: any) => {
        const path = new URL(String(input)).pathname;
        if (path.endsWith("/info"))
          return Response.json({ version: "0.16.0", instance_flags });
        calls.push({
          method: init?.method?.toUpperCase(),
          path,
          body: init?.body ? JSON.parse(init.body) : undefined,
        });
        return status === 204
          ? new Response(null, { status })
          : Response.json(body, { status });
      }) as typeof fetch,
    });
    return { client, calls };
  };

  it("shareRun() posts to v2 with both ids", async () => {
    const { client, calls } = makeClient(200, { share_token: SHARE_TOKEN });
    const url = await client.shareRun(RUN_ID, { sessionId, traceId });
    expect(url).toMatch(new RegExp(`/public/${SHARE_TOKEN}/r$`));
    expect(calls).toEqual([
      {
        method: "POST",
        path: `/api/v2/runs/${RUN_ID}/share`,
        body: { session_id: sessionId, trace_id: traceId },
      },
    ]);
  });

  it("unshareRun() deletes by trace id on v2 with both ids", async () => {
    const { client, calls } = makeClient(204, null);
    await client.unshareRun(RUN_ID, { sessionId, traceId });
    expect(calls).toEqual([
      {
        method: "DELETE",
        path: `/api/v2/runs/${traceId}/share`,
        body: { session_id: sessionId },
      },
    ]);
  });

  it.each(["shareRun", "unshareRun"] as const)(
    "%s() sends nothing to v2 once the caller's signal is aborted",
    async (method) => {
      const { client, calls } = makeClient(
        200,
        { share_token: SHARE_TOKEN },
        { signal: AbortSignal.abort() },
      );
      await expect(
        client[method](RUN_ID, { sessionId, traceId }),
      ).rejects.toThrow(/abort/i);
      expect(calls).toHaveLength(0);
    },
  );

  it.each(["shareRun", "unshareRun"] as const)(
    "%s() without ids sends nothing and throws on SmithDB-only",
    async (method) => {
      const { client, calls } = makeClient(200, {}, undefined, {
        ch_query_enabled: false,
        sdb_query_enabled: true,
      });
      await expect(client[method](RUN_ID)).rejects.toThrow(
        `sessionId and traceId must be provided to ${method}()`,
      );
      expect(calls).toHaveLength(0);
    },
  );

  it.each(["shareRun", "unshareRun"] as const)(
    "%s() without ids warns and stays on v1 when ClickHouse is on",
    async (method) => {
      _resetWarnedMessages();
      const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
      const emit = jest
        .spyOn(process, "emitWarning")
        .mockImplementation(() => {});
      const { client, calls } = makeClient(
        200,
        { share_token: SHARE_TOKEN },
        undefined,
        { ch_query_enabled: true, sdb_query_enabled: true },
      );
      try {
        await client[method](RUN_ID);
        const messages = [...warn.mock.calls, ...emit.mock.calls].map((c) =>
          String(c[0]),
        );
        expect(
          messages.filter((m) =>
            m.includes(`Calling ${method}() without sessionId and traceId`),
          ),
        ).toHaveLength(1);
        expect(calls).toHaveLength(1);
        expect(calls[0]).toMatchObject({
          method: method === "shareRun" ? "PUT" : "DELETE",
          path: `/runs/${RUN_ID}/share`,
        });
      } finally {
        warn.mockRestore();
        emit.mockRestore();
      }
    },
  );

  it.each([
    ["shareRun", { sessionId }],
    ["shareRun", { traceId }],
    ["unshareRun", { sessionId }],
    ["unshareRun", { traceId }],
  ] as const)("%s() rejects a single id %j", async (method, ids) => {
    const { client, calls } = makeClient(200, {});
    await expect(client[method](RUN_ID, ids)).rejects.toThrow(
      "sessionId and traceId must be passed together",
    );
    expect(calls).toHaveLength(0);
  });
});

describe("annotation queue and group runs deprecations", () => {
  const QUEUE_ID = "00000000-0000-4000-8000-000000000031";
  const RUN_ID = "00000000-0000-4000-8000-000000000032";
  const PROJECT_ID = "00000000-0000-4000-8000-000000000033";

  let client: Client;
  let warnings: string[];
  let emitWarningSpy: { mockRestore: () => void };

  beforeEach(() => {
    _resetWarnedMessages();
    client = new Client({
      apiKey: "test-key",
      apiUrl: "https://api.smith.langchain.com",
    });
    warnings = [];
    emitWarningSpy = jest
      .spyOn(process, "emitWarning")
      .mockImplementation((message) => {
        warnings.push(String(message));
      });
  });

  afterEach(() => emitWarningSpy.mockRestore());

  const drain = async (iterable: AsyncIterable<unknown>) => {
    for await (const _ of iterable) {
      // drain
    }
  };

  it.each([
    [
      "addRunsToAnnotationQueue",
      {},
      () => client.addRunsToAnnotationQueue(QUEUE_ID, [RUN_ID]),
      "client.annotationQueues.items.create()",
    ],
    [
      "getRunFromAnnotationQueue",
      { id: RUN_ID, start_time: "2026-01-01T00:00:00Z" },
      () => client.getRunFromAnnotationQueue(QUEUE_ID, 0),
      "client.annotationQueues.items.list()",
    ],
    [
      "listRunsFromAnnotationQueue",
      [],
      () => drain(client.listRunsFromAnnotationQueue(QUEUE_ID)),
      "client.annotationQueues.items.list()",
    ],
    [
      "deleteRunFromAnnotationQueue",
      {},
      () => client.deleteRunFromAnnotationQueue(QUEUE_ID, RUN_ID),
      "client.annotationQueues.items.deleteAll()",
    ],
    [
      "getSizeFromAnnotationQueue",
      { size: 0 },
      () => client.getSizeFromAnnotationQueue(QUEUE_ID),
      "client.annotationQueues.items.retrieveCount()",
    ],
    [
      "listGroupRuns",
      { groups: [], total: 0 },
      () =>
        drain(
          client.listGroupRuns({
            projectId: PROJECT_ID,
            groupBy: "conversation",
          }),
        ),
      "client.threads.query()",
    ],
  ])(
    "%s() warns once and names its replacement",
    async (name, body, call, replacement) => {
      jest.spyOn(client as any, "_fetch").mockResolvedValue({
        ok: true,
        status: 200,
        statusText: "OK",
        json: async () => body,
        text: async () => "",
      } as never);
      await call();

      const emitted = warnings.filter((w) =>
        w.includes(`${name}() is deprecated`),
      );
      expect(emitted).toHaveLength(1);
      expect(emitted[0]).toContain(`Use ${replacement} instead.`);
    },
  );
});

describe("annotation queue legacy methods on the items endpoints", () => {
  const QUEUE_ID = "00000000-0000-4000-8000-000000000041";
  const RUN_ID = "00000000-0000-4000-8000-000000000042";
  const SESSION_ID = "00000000-0000-4000-8000-000000000043";
  const API_URL = "https://api.smith.langchain.com";

  let warnSpy: { mockRestore: () => void };
  beforeEach(() => {
    warnSpy = jest
      .spyOn(process, "emitWarning")
      .mockImplementation(() => undefined);
  });
  afterEach(() => warnSpy.mockRestore());

  const setup = (supported: boolean, body: unknown = {}) => {
    const client = new Client({ apiKey: "test-key", apiUrl: API_URL });
    (client as any)._serverInfo = {
      version: "0.19.10",
      instance_flags: supported
        ? { annotation_queue_run_methods_on_items_supported: true }
        : {},
    };
    const fetchSpy = jest.spyOn(client as any, "_fetch").mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "OK",
      json: async () => body,
      text: async () => "",
    } as never);
    const calls = () =>
      fetchSpy.mock.calls.map(([url, init]: any) => ({
        url,
        method: init.method,
        body: init.body === undefined ? undefined : JSON.parse(init.body),
      }));
    return { client, calls };
  };

  it("adds run IDs through items when the backend reports the flag", async () => {
    const { client, calls } = setup(true);
    await client.addRunsToAnnotationQueue(QUEUE_ID, [RUN_ID]);
    expect(calls()).toEqual([
      {
        url: `${API_URL}/v1/platform/annotation-queues/${QUEUE_ID}/items`,
        method: "POST",
        body: { items: [{ item_type: "RUN", run_id: RUN_ID }] },
      },
    ]);
  });

  it("sends run keys with their lookup fields, 100 per request", async () => {
    const { client, calls } = setup(true);
    const keys = Array.from({ length: 101 }, () => ({
      runId: RUN_ID,
      sessionId: SESSION_ID,
      startTime: "2026-01-02T03:04:05.000Z",
    }));
    await client.addRunsToAnnotationQueue(QUEUE_ID, keys);
    const sent = calls();
    expect(sent.map((c) => c.body.items.length)).toEqual([100, 1]);
    expect(sent[0].body.items[0]).toEqual({
      item_type: "RUN",
      run_id: RUN_ID,
      session_id: SESSION_ID,
      start_time: "2026-01-02T03:04:05.000Z",
    });
  });

  it("keeps the legacy add route without the flag", async () => {
    const { client, calls } = setup(false);
    await client.addRunsToAnnotationQueue(QUEUE_ID, [RUN_ID]);
    expect(calls()).toEqual([
      {
        url: `${API_URL}/annotation-queues/${QUEUE_ID}/runs`,
        method: "POST",
        body: [RUN_ID],
      },
    ]);
  });

  it("deletes a run through items when the backend reports the flag", async () => {
    const { client, calls } = setup(true);
    await client.deleteRunFromAnnotationQueue(QUEUE_ID, RUN_ID);
    expect(calls()).toEqual([
      {
        url: `${API_URL}/v1/platform/annotation-queues/${QUEUE_ID}/items/delete`,
        method: "POST",
        body: { run_ids: [RUN_ID] },
      },
    ]);
  });

  it("deletes a run through the legacy route without the flag", async () => {
    const { client, calls } = setup(false);
    await client.deleteRunFromAnnotationQueue(QUEUE_ID, RUN_ID);
    expect(calls()).toEqual([
      {
        url: `${API_URL}/annotation-queues/${QUEUE_ID}/runs/${RUN_ID}`,
        method: "DELETE",
        body: undefined,
      },
    ]);
  });

  it("reads the size from the needs_my_review item count", async () => {
    const { client, calls } = setup(true, { count: 7 });
    await expect(client.getSizeFromAnnotationQueue(QUEUE_ID)).resolves.toEqual({
      size: 7,
    });
    expect(calls()).toEqual([
      {
        url: `${API_URL}/v1/platform/annotation-queues/${QUEUE_ID}/items/count?status=needs_my_review`,
        method: "GET",
        body: undefined,
      },
    ]);
  });
});
