import { jest } from "@jest/globals";
import { FakeChatModel } from "@langchain/core/utils/testing";
import { RunnableLambda } from "@langchain/core/runnables";
import { awaitAllCallbacks } from "@langchain/core/callbacks/promises";
import { traceable } from "../traceable.js";
import type { Run as V2Run } from "../../resources/runs/runs.js";
import type { Client } from "../client.js";
import {
  _collectEvaluatorKeys,
  _extractEvaluatorFeedbackKeys,
  _mapWithConcurrency,
  _reorderResultRowsByExampleIndex,
  evaluate,
} from "../evaluation/_runner.js";
import {
  evaluateComparative,
  loadTracesForExperiment,
} from "../evaluation/evaluate_comparative.js";
import { getCurrentRunTree } from "../singletons/traceable.js";
import { PQueue } from "../utils/p-queue.js";
import { Example, Run, TracerSession } from "../schemas.js";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function* fromArray<T>(items: T[]): AsyncGenerator<T> {
  for (const item of items) {
    yield item;
  }
}

async function collect<T>(iterable: AsyncIterable<T>): Promise<T[]> {
  const results: T[] = [];
  for await (const item of iterable) {
    results.push(item);
  }
  return results;
}

test("concurrent comparative evaluators keep their own run order", async () => {
  const projectIds = ["a", "b"];
  const example = {
    id: "example",
    inputs: { question: "answer" },
    outputs: { answer: "correct" },
  } as unknown as Example;
  const projects = projectIds.map((id) => ({
    id,
    name: id,
    reference_dataset_id: "dataset",
  })) as TracerSession[];
  const runs = projectIds.map((id, index) => ({
    id,
    session_id: id,
    reference_example_id: example.id,
    outputs: { answer: index === 0 ? "correct" : "wrong" },
  })) as unknown as Run[];
  const feedback: { runId: string; key: string; score: number }[] = [];
  const client = {
    debug: false,
    readProject: async ({ projectName }: { projectName: string }) =>
      projects.find((project) => project.name === projectName),
    createComparativeExperiment: async (args: { id: string }) => ({
      id: args.id,
      reference_dataset_id: "dataset",
    }),
    getProjectUrl: async () => "https://example.com/projects/p/a",
    _supportsSDBQuery: async () => false,
    _listRuns: async ({ projectId }: { projectId: string }) =>
      fromArray(runs.filter((run) => run.session_id === projectId)),
    listExamples: () => fromArray([example]),
    createFeedback: async (
      runId: string,
      key: string,
      args: { score: number },
    ) => {
      feedback.push({ runId, key, score: args.score });
    },
    awaitPendingTraceBatches: async () => {},
  } as unknown as Client;
  let releaseFirst!: () => void;
  const firstStarted = new Promise<void>((resolve) => (releaseFirst = resolve));
  let releaseSecond!: () => void;
  const secondFinished = new Promise<void>(
    (resolve) => (releaseSecond = resolve),
  );
  const random = jest.spyOn(Math, "random").mockReturnValue(0);

  try {
    await evaluateComparative(projectIds, {
      client,
      randomizeOrder: true,
      evaluators: [
        async ({ runs }: { runs: Run[] }) => {
          const firstRun = runs[0];
          releaseFirst();
          await secondFinished;
          return {
            key: "first",
            scores: { [firstRun.id]: 1, [runs[1].id]: 0 },
          };
        },
        async ({ runs }: { runs: Run[] }) => {
          await firstStarted;
          releaseSecond();
          return { key: "second", scores: { [runs[0].id]: 1 } };
        },
      ],
    });
  } finally {
    random.mockRestore();
  }

  expect(feedback.filter(({ key }) => key === "first")).toEqual([
    { runId: "b", key: "first", score: 1 },
    { runId: "a", key: "first", score: 0 },
  ]);
});

describe("evaluation runner internals", () => {
  test("mapWithConcurrency with concurrency Infinity runs all tasks at once", async () => {
    let active = 0;
    let maxActive = 0;
    const queue = new PQueue({ concurrency: Infinity });

    const output = await collect(
      _mapWithConcurrency(fromArray([1, 2, 3, 4, 5]), queue, async (value) => {
        active += 1;
        maxActive = Math.max(maxActive, active);
        await sleep(10);
        active -= 1;
        return value;
      }),
    );

    expect(output).toHaveLength(5);
    expect(maxActive).toBe(5); // All 5 should run concurrently
  });

  test("mapWithConcurrency with concurrency 1 runs tasks one at a time", async () => {
    let active = 0;
    let maxActive = 0;
    const queue = new PQueue({ concurrency: 1 });

    const output = await collect(
      _mapWithConcurrency(fromArray([1, 2, 3]), queue, async (value) => {
        active += 1;
        maxActive = Math.max(maxActive, active);
        await sleep(10);
        active -= 1;
        return value;
      }),
    );

    expect(output).toEqual([1, 2, 3]);
    expect(maxActive).toBe(1);
  });

  test("mapWithConcurrency yields by completion order and honors concurrency", async () => {
    let active = 0;
    let maxActive = 0;
    const delays: Record<number, number> = {
      1: 30,
      2: 5,
      3: 10,
    };

    const queue = new PQueue({ concurrency: 2 });
    const output = await collect(
      _mapWithConcurrency(fromArray([1, 2, 3]), queue, async (value) => {
        active += 1;
        maxActive = Math.max(maxActive, active);
        await sleep(delays[value]);
        active -= 1;
        return value;
      }),
    );

    expect(output).toEqual([2, 3, 1]);
    expect(maxActive).toBeLessThanOrEqual(2);
    expect(maxActive).toBe(2);
  });

  test("mapWithConcurrency propagates mapper errors", async () => {
    const queue = new PQueue({ concurrency: 2 });
    await expect(
      collect(
        _mapWithConcurrency(fromArray([1, 2, 3]), queue, async (value) => {
          if (value === 2) {
            throw new Error("mapper boom");
          }
          await sleep(1);
          return value;
        }),
      ),
    ).rejects.toThrow("mapper boom");
  });

  test("mapWithConcurrency propagates source iterable errors", async () => {
    async function* source(): AsyncGenerator<number> {
      yield 1;
      throw new Error("source boom");
    }

    const queue = new PQueue({ concurrency: 2 });
    await expect(
      collect(_mapWithConcurrency(source(), queue, async (value) => value)),
    ).rejects.toThrow("source boom");
  });

  test.each([0, 3])(
    "uploadRuns selects each repetition once with concurrency %s",
    async (maxConcurrency) => {
      const now = new Date().toISOString();
      const examples = [1, 2].map((index) => ({
        id: `00000000-0000-0000-0000-${String(index).padStart(12, "0")}`,
        inputs: { index },
        outputs: {},
        dataset_id: "00000000-0000-0000-0000-000000000000",
        created_at: now,
        modified_at: now,
        runs: [],
      }));
      const uploadedRuns: any[] = [];
      const uploadedFeedback: any[] = [];
      const summaryFeedback: any[] = [];
      const client = {
        createProject: async () => ({
          id: "00000000-0000-0000-0000-000000000004",
          name: "sampled",
        }),
        updateProject: async () => ({}),
        createRun: async (run: any) => {
          uploadedRuns.push(run);
        },
        updateRun: async () => ({}),
        logEvaluationFeedback: async (args: any) => {
          uploadedFeedback.push(args);
          return [args.evaluatorResponse];
        },
        _selectEvalResults: (value: any) =>
          "results" in value ? value.results : [value],
        createFeedback: async (...args: any[]) => {
          summaryFeedback.push(args);
        },
        awaitPendingTraceBatches: async () => undefined,
        getDatasetUrl: async () => "http://test.com",
      } as any;
      let decisions = 0;
      let invocations = 0;
      let releaseFirst!: () => void;
      const thirdStarted = new Promise<void>((resolve) => {
        releaseFirst = resolve;
      });
      const completionOrder: number[] = [];
      const results = await evaluate(
        async function sampledTarget() {
          const occurrence = invocations++;
          if (maxConcurrency > 0 && occurrence === 0) await thirdStarted;
          if (occurrence === 2) releaseFirst();
          completionOrder.push(occurrence);
          return { occurrence };
        },
        {
          data: examples,
          numRepetitions: 2,
          maxConcurrency,
          uploadRuns: () => decisions++ % 2 === 0,
          evaluators: [
            ({ outputs }: { outputs: Record<string, any> }) => ({
              key: "occurrence",
              score: outputs.occurrence,
            }),
          ],
          summaryEvaluators: [
            ({
              runs,
              examples: allExamples,
            }: {
              runs: Run[];
              examples: Example[];
            }) => {
              expect(allExamples).toHaveLength(4);
              return { key: "count", score: runs.length };
            },
          ],
          client,
        },
      );
      const rows = results.results;
      expect(decisions).toBe(4);
      expect(rows).toHaveLength(4);
      expect(rows.map((row) => row.run.outputs?.occurrence).sort()).toEqual([
        0, 1, 2, 3,
      ]);
      expect(
        rows.every((row) => row.evaluationResults.results.length === 1),
      ).toBe(true);
      expect(
        uploadedFeedback.map((args) => args.run.outputs.occurrence).sort(),
      ).toEqual([0, 2]);
      const targetUploads = uploadedRuns.filter(
        (run) => run.name === "sampledTarget",
      );
      expect(targetUploads).toHaveLength(2);
      expect(new Set(targetUploads.map((run) => run.id))).toEqual(
        new Set(uploadedFeedback.map((args) => args.run.id)),
      );
      expect(results.summaryResults.results).toEqual([
        { key: "count", score: 4 },
      ]);
      expect(summaryFeedback).toHaveLength(1);
      if (maxConcurrency > 0) expect(completionOrder[0]).not.toBe(0);
    },
  );

  test.each([
    { name: "string", output: "ok", expected: { outputs: "ok" } },
    { name: "array", output: ["ok"], expected: { outputs: ["ok"] } },
    { name: "null", output: null, expected: { outputs: null } },
    { name: "map", output: { value: "ok" }, expected: { value: "ok" } },
    {
      name: "class",
      output: new (class {
        value = "ok";
      })(),
      expected: { outputs: { value: "ok" } },
    },
    {
      name: "processed",
      output: { value: "ok" },
      expected: { processed: "ok" },
    },
    { name: "date", output: new Date(0), expected: { outputs: new Date(0) } },
  ])(
    "upload selection preserves $name outputs for rows and summaries",
    async ({ name, output, expected }) => {
      const now = new Date().toISOString();
      const client = {
        createProject: jest.fn(async () => ({
          id: "project",
          name: "sampled",
        })),
        updateProject: async () => ({}),
        createRun: jest.fn(async () => undefined),
        updateRun: jest.fn(async () => undefined),
        logEvaluationFeedback: async (args: any) => [args.evaluatorResponse],
        _selectEvalResults: (value: any) =>
          "results" in value ? value.results : [value],
        createFeedback: async () => undefined,
        awaitPendingTraceBatches: async () => undefined,
        getDatasetUrl: async () => "http://test.com",
      } as any;
      const observed: unknown[] = [];
      const target =
        name === "processed"
          ? traceable(async () => output, {
              client,
              processOutputs: (outputs: Record<string, any>) => ({
                processed: outputs.value,
              }),
            })
          : async () => output;
      const results = await evaluate(target, {
        data: [true, false].map((upload, index) => ({
          id: `example-${index}`,
          dataset_id: "dataset",
          inputs: { upload },
          outputs: {},
          created_at: now,
          modified_at: now,
          runs: [],
        })),
        uploadRuns: (example: Example) => example.inputs.upload,
        evaluators: [
          ({ outputs }: { outputs: Record<string, any> }) => {
            observed.push(outputs);
            return { key: "shape", score: 1 };
          },
        ],
        summaryEvaluators: [
          ({ runs }: { runs: Run[] }) => {
            expect(runs.map((run) => run.outputs)).toEqual([
              expected,
              expected,
            ]);
            return { key: "count", score: runs.length };
          },
        ],
        client,
      });
      expect(observed).toEqual([expected, expected]);
      expect(results.results.map((row) => row.run.outputs)).toEqual([
        expected,
        expected,
      ]);
      expect(client.createRun).toHaveBeenCalledTimes(2);
      // No expected run count, so the experiment doesn't wait for skipped runs.
      expect(client.createProject).toHaveBeenCalledWith(
        expect.objectContaining({ numExamples: null, numRepetitions: null }),
      );
    },
  );

  describe("upload selection failure and completion boundaries", () => {
    const makeClient = () => ({
      createProject: async () => ({ id: "project", name: "selected" }),
      updateProject: async () => ({}),
      createRun: jest.fn(async (_run: any) => undefined),
      updateRun: jest.fn(async (_id: string, _run: any) => undefined),
      logEvaluationFeedback: jest.fn(async (args: any) => [
        args.evaluatorResponse,
      ]),
      _selectEvalResults: (value: any) =>
        "results" in value ? value.results : [value],
      createFeedback: async () => undefined,
      awaitPendingTraceBatches: async () => undefined,
      getDatasetUrl: async () => "http://test.com",
    });
    const examples = (count = 1) =>
      Array.from({ length: count }, (_, index) => ({
        id: `example-${index}`,
        dataset_id: "dataset",
        inputs: { index },
        outputs: {},
        created_at: new Date().toISOString(),
        modified_at: new Date().toISOString(),
        runs: [],
      }));
    async function bounded<T>(promise: Promise<T>): Promise<T> {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        return await Promise.race([
          promise,
          new Promise<never>((_, reject) => {
            timer = setTimeout(
              () => reject(new Error("evaluation did not complete")),
              1000,
            );
          }),
        ]);
      } finally {
        clearTimeout(timer);
      }
    }

    test.each(
      ["callable", "runnable"].flatMap((targetKind) =>
        ["local", "unselected", "mixed"].map((selection) => ({
          targetKind,
          selection,
        })),
      ),
    )(
      "$targetKind LangChain calls respect $selection upload selection",
      async ({ targetKind, selection }) => {
        const client = makeClient();
        const model = new FakeChatModel({});
        const chain = RunnableLambda.from(
          async ({ index }: { index: number }) => {
            const message = await model.invoke(String(index));
            return { index: Number(message.content) };
          },
        ).withConfig({ runName: "nestedChain" });
        const target =
          targetKind === "runnable"
            ? chain
            : async function target(inputs: { index: number }) {
                return chain.invoke(inputs);
              };
        const results = await bounded(
          evaluate(target, {
            data: examples(2),
            numRepetitions: 2,
            maxConcurrency: 2,
            disableEvaluatorTracing: true,
            uploadRuns:
              selection === "local"
                ? false
                : (example) =>
                    selection === "mixed" && example.inputs.index === 0,
            evaluators: [
              ({ outputs }: { outputs: Record<string, any> }) => ({
                key: "index",
                score: outputs.index,
              }),
            ],
            summaryEvaluators: [
              ({ runs }: { runs: Run[] }) => ({
                key: "count",
                score: runs.length,
              }),
            ],
            client: client as any,
          }),
        );
        // LangChain callbacks can finish after invoke returns. Include those writes.
        await bounded(awaitAllCallbacks());
        expect(
          results.results.map(({ run }) => run.outputs?.index).sort(),
        ).toEqual([0, 0, 1, 1]);
        expect(
          results.results.every(
            (row) => row.evaluationResults.results.length === 1,
          ),
        ).toBe(true);
        expect(results.summaryResults.results).toEqual([
          { key: "count", score: 4 },
        ]);
        const selectedIds = new Set(
          results.results
            .filter(
              ({ run }) => selection === "mixed" && run.inputs.index === 0,
            )
            .map(({ run }) => run.id),
        );
        const uploads = client.createRun.mock.calls.map(([run]) => run);
        if (selection === "mixed") {
          expect(
            uploads.filter((run) => run.name === "FakeChatModel"),
          ).toHaveLength(2);
          expect(new Set(uploads.map((run) => run.trace_id))).toEqual(
            selectedIds,
          );
          const uploadedIds = new Set(uploads.map((run) => run.id));
          expect(client.updateRun.mock.calls.length).toBeGreaterThan(0);
          for (const [id] of client.updateRun.mock.calls)
            expect(uploadedIds.has(id)).toBe(true);
          expect(client.logEvaluationFeedback).toHaveBeenCalledTimes(2);
        } else {
          expect(uploads).toEqual([]);
          expect(client.updateRun).not.toHaveBeenCalled();
          expect(client.logEvaluationFeedback).not.toHaveBeenCalled();
        }
      },
    );

    test.each([0, 2])(
      "predicate failure keeps every occurrence local with concurrency %s",
      async (maxConcurrency) => {
        const client = makeClient();
        const warning = jest
          .spyOn(console, "warn")
          .mockImplementation(() => undefined);
        const decisions = jest.fn((example: Example) => {
          if (example.inputs.index === 1) throw new Error("selection failed");
          return true;
        });
        const evaluated: number[] = [];
        try {
          const results = await bounded(
            evaluate(
              async function target({ index }: { index: number }) {
                return { index };
              },
              {
                data: examples(3),
                numRepetitions: 2,
                maxConcurrency,
                uploadRuns: decisions,
                evaluators: [
                  ({ outputs }: { outputs: Record<string, any> }) => {
                    evaluated.push(outputs.index);
                    return { key: "index", score: outputs.index };
                  },
                ],
                summaryEvaluators: [
                  ({ runs }: { runs: Run[] }) => ({
                    key: "count",
                    score: runs.length,
                  }),
                ],
                client: client as any,
              },
            ),
          );
          expect(decisions).toHaveBeenCalledTimes(6);
          expect(
            warning.mock.calls.filter(([message]) =>
              String(message).startsWith("Upload selection failed"),
            ),
          ).toHaveLength(2);
          expect(evaluated.sort()).toEqual([0, 0, 1, 1, 2, 2]);
          expect(
            results.results.map((row) => row.run.outputs?.index).sort(),
          ).toEqual([0, 0, 1, 1, 2, 2]);
          expect(results.summaryResults.results).toEqual([
            { key: "count", score: 6 },
          ]);
          const uploaded = client.createRun.mock.calls
            .map(([run]) => run)
            .filter((run) => run.name === "target");
          expect(uploaded.map((run) => run.inputs.index).sort()).toEqual([
            0, 0, 2, 2,
          ]);
          expect(
            client.logEvaluationFeedback.mock.calls
              .map(([args]) => args.run.outputs.index)
              .sort(),
          ).toEqual([0, 0, 2, 2]);
        } finally {
          warning.mockRestore();
        }
      },
    );

    test.each([true, false, () => false])(
      "uploadRuns=%s does not wait for unfinished background children",
      async (uploadRuns) => {
        const client = makeClient();
        let release!: () => void;
        const gate = new Promise<void>((resolve) => {
          release = resolve;
        });
        const child = traceable(
          async () => {
            await gate;
            return { child: "done" };
          },
          { client: client as any },
        );
        const target = traceable(
          async () => {
            void child();
            return { target: "done" };
          },
          { client: client as any },
        );
        try {
          const results = await bounded(
            evaluate(target, {
              data: examples(),
              uploadRuns,
              evaluators: [
                ({ outputs }: { outputs: Record<string, any> }) => ({
                  key: "done",
                  score: outputs.target === "done" ? 1 : 0,
                }),
              ],
              summaryEvaluators: [
                ({ runs }: { runs: Run[] }) => ({
                  key: "count",
                  score: runs.length,
                }),
              ],
              client: client as any,
            }),
          );
          expect(results.results[0].run.outputs).toEqual({ target: "done" });
          expect(results.results[0].evaluationResults.results[0].score).toBe(1);
          expect(results.summaryResults.results).toEqual([
            { key: "count", score: 1 },
          ]);
          if (uploadRuns !== true)
            expect(client.createRun).not.toHaveBeenCalled();
        } finally {
          release();
        }
      },
    );

    test.each([
      { name: "default", uploadRuns: undefined, targetFails: false },
      { name: "uploaded", uploadRuns: true, targetFails: false },
      { name: "local", uploadRuns: false, targetFails: false },
      { name: "unselected", uploadRuns: () => false, targetFails: false },
      { name: "uploaded error", uploadRuns: true, targetFails: true },
      { name: "local error", uploadRuns: false, targetFails: true },
    ])(
      "$name waits for a returned child's slow output processing",
      async ({ uploadRuns, targetFails }) => {
        const client = makeClient();
        const lateInitialPost = uploadRuns === true && !targetFails;
        let releasePost!: () => void;
        let releaseBody!: () => void;
        const postGate = new Promise<void>((resolve) => {
          releasePost = resolve;
        });
        const bodyGate = new Promise<void>((resolve) => {
          releaseBody = resolve;
        });
        if (lateInitialPost)
          client.createRun.mockImplementationOnce(async () => {
            await postGate;
          });
        let targetRun: ReturnType<typeof getCurrentRunTree> | undefined;
        let releaseOutputs!: () => void;
        let processingStarted!: () => void;
        let targetReturned!: () => void;
        const outputGate = new Promise<void>((resolve) => {
          releaseOutputs = resolve;
        });
        const processing = new Promise<void>((resolve) => {
          processingStarted = resolve;
        });
        const returned = new Promise<void>((resolve) => {
          targetReturned = resolve;
        });
        const child = traceable(async () => ({ child: "raw" }), {
          client: client as any,
          processOutputs: async () => {
            processingStarted();
            await outputGate;
            return { child: "processed" };
          },
        });
        const target = traceable(
          async () => {
            targetRun = getCurrentRunTree();
            await child();
            targetReturned();
            if (lateInitialPost) await bodyGate;
            if (targetFails) throw new Error("target failed after child");
            return { target: "done" };
          },
          { client: client as any },
        );
        const observed: unknown[] = [];
        const evaluator = jest.fn(({ run }: { run: Run }) => {
          observed.push(
            (run as unknown as { child_runs: Run[] }).child_runs.map(
              (childRun) => childRun.outputs,
            ),
          );
          return { key: "trajectory", score: 1 };
        });
        const evaluation = evaluate(target, {
          data: examples(),
          uploadRuns,
          evaluators: [evaluator],
          client: client as any,
        });
        try {
          await bounded(processing);
          await bounded(returned);
          // Queue target completion alongside the initial upload's cleanup.
          releaseBody();
          releasePost();
          // Give an incorrectly early evaluation a full turn to run.
          await new Promise<void>((resolve) => setImmediate(resolve));
          expect(evaluator).not.toHaveBeenCalled();
          if (!targetFails) expect(targetRun?.end_time).toBeUndefined();
          releaseOutputs();
          const results = await bounded(evaluation);
          expect(observed).toEqual([[{ child: "processed" }]]);
          const root = results.results[0].run as unknown as {
            end_time: number;
            child_runs: Run[];
          };
          if (targetFails)
            expect(results.results[0].run.error).toContain(
              "target failed after child",
            );
          else
            expect(root.end_time).toBeGreaterThanOrEqual(
              root.child_runs[0].end_time as number,
            );
        } finally {
          releaseBody();
          releasePost();
          releaseOutputs();
          await bounded(evaluation);
          await new Promise<void>((resolve) => setImmediate(resolve));
        }
      },
    );

    test("stream errors await async redaction even when the initial upload finishes late", async () => {
      const client = makeClient();
      let releasePost!: () => void;
      let releaseOutputs!: () => void;
      let startedOutputs!: () => void;
      const postGate = new Promise<void>((resolve) => {
        releasePost = resolve;
      });
      const outputGate = new Promise<void>((resolve) => {
        releaseOutputs = resolve;
      });
      const processing = new Promise<void>((resolve) => {
        startedOutputs = resolve;
      });
      client.createRun.mockImplementation(async () => {
        await postGate;
      });
      const target = traceable(
        async function* () {
          yield 1;
          throw new Error("stream failed");
        },
        {
          client: client as any,
          processOutputs: async () => {
            startedOutputs();
            await outputGate;
            return { processed: true };
          },
        },
      );
      const evaluated = jest.fn(() => ({ key: "done", score: 1 }));
      const evaluation = evaluate(target, {
        data: examples(),
        uploadRuns: true,
        evaluators: [evaluated],
        client: client as any,
      });
      try {
        await bounded(processing);
        releasePost();
        await Promise.resolve();
        await Promise.resolve();
        expect(evaluated).not.toHaveBeenCalled();
        releaseOutputs();
        const results = await bounded(evaluation);
        expect(results.results[0].run.outputs).toEqual({ processed: true });
        expect(results.results[0].run.error).toContain("stream failed");
      } finally {
        releasePost();
        releaseOutputs();
      }
    });

    test.each([true, false])(
      "uploadRuns=%s drains target streams and applies aggregation and async output processing",
      async (uploadRuns) => {
        const client = makeClient();
        const generator = async function* ({ index }: { index: number }) {
          yield index + 1;
          if (index === 1) throw new Error("stream failed");
          yield index + 2;
        };
        const target = traceable(generator, {
          client: client as any,
          aggregator: (chunks: number[]) => ({
            total: chunks.reduce((total, value) => total + value, 0),
          }),
          processOutputs: async (outputs) => {
            await Promise.resolve();
            return {
              processed: (outputs as unknown as { total: number }).total,
            };
          },
        });
        const results = await bounded(
          evaluate(target, {
            data: examples(3),
            uploadRuns,
            maxConcurrency: 2,
            evaluators: [
              ({ outputs }: { outputs: Record<string, any> }) => ({
                key: "processed",
                score: outputs.processed,
              }),
            ],
            summaryEvaluators: [
              ({ runs }: { runs: Run[] }) => ({
                key: "count",
                score: runs.length,
              }),
            ],
            client: client as any,
          }),
        );
        expect(results.results.map((row) => row.run.outputs)).toEqual([
          { processed: 3 },
          { processed: 2 },
          { processed: 7 },
        ]);
        expect(results.results[1].run.error).toContain("stream failed");
        expect(
          results.results.map((row) => row.evaluationResults.results[0].score),
        ).toEqual([3, 2, 7]);
        expect(results.summaryResults.results).toEqual([
          { key: "count", score: 3 },
        ]);
        if (!uploadRuns) expect(client.createRun).not.toHaveBeenCalled();
        const plain = await bounded(
          evaluate(generator, {
            data: examples(),
            uploadRuns,
            client: client as any,
          }),
        );
        expect(plain.results[0].run.outputs).toEqual({ outputs: [1, 2] });
      },
    );
  });

  test.each([false, () => false])(
    "uploadRuns=%s retains local rows and summaries when no runs upload",
    async (uploadRuns) => {
      const calls: string[] = [];
      const tracer = { startActiveSpan: jest.fn() };
      const client = {
        tracingMode: "otel",
        createProject: async () => {
          calls.push("project");
          return { id: "project", name: "local" };
        },
        updateProject: async () => {
          calls.push("updateProject");
        },
        createRun: async () => {
          calls.push("run");
        },
        updateRun: async () => undefined,
        logEvaluationFeedback: async () => {
          calls.push("rowFeedback");
          return [];
        },
        _selectEvalResults: (value: any) =>
          "results" in value ? value.results : [value],
        createFeedback: async () => {
          calls.push("summaryFeedback");
        },
        awaitPendingTraceBatches: async () => undefined,
        getDatasetUrl: async () => "http://test.com",
      } as any;
      const child = traceable(
        async (input: { value: string }) => ({ output: input.value }),
        {
          client,
          processOutputs: async (outputs) => ({ child: outputs.output }),
        },
      );
      const target = traceable(
        async (input: { value: string }) => child(input),
        {
          client,
          tracingEnabled: true,
          tracer: tracer as any,
          processOutputs: async (outputs) => {
            await new Promise<void>((resolve) => setTimeout(resolve, 5));
            return { processed: outputs.output };
          },
        },
      );
      const results = await evaluate(target, {
        data: [
          {
            id: "example",
            dataset_id: "dataset",
            inputs: { value: "ok" },
            outputs: {},
            created_at: new Date().toISOString(),
            modified_at: new Date().toISOString(),
            runs: [],
          },
        ],
        uploadRuns,
        evaluators: [() => ({ key: "quality", score: 1 })],
        summaryEvaluators: [
          ({ runs }: { runs: Run[] }) => ({ key: "count", score: runs.length }),
        ],
        client,
      });
      expect(tracer.startActiveSpan).not.toHaveBeenCalled();
      const rows = results.results;
      expect(rows[0].run.outputs).toEqual({ processed: "ok" });
      const targetRun = rows[0].run as unknown as { child_runs: Run[] };
      expect(targetRun.child_runs).toHaveLength(1);
      expect(targetRun.child_runs[0].outputs).toEqual({ child: "ok" });
      expect(targetRun.child_runs[0].end_time).toBeDefined();
      expect(rows[0].evaluationResults.results[0]).toMatchObject({
        key: "quality",
        score: 1,
      });
      expect(results.summaryResults.results).toEqual([
        { key: "count", score: 1 },
      ]);
      const failed = await evaluate(
        traceable(
          async (input: { value: string }) => {
            await child(input);
            throw new Error("target failed");
          },
          { client },
        ),
        {
          data: [
            {
              id: "failure",
              dataset_id: "dataset",
              inputs: { value: "failed-child" },
              outputs: {},
              created_at: new Date().toISOString(),
              modified_at: new Date().toISOString(),
              runs: [],
            },
          ],
          uploadRuns,
          client,
        },
      );
      expect(failed.results[0].run.error).toContain("target failed");
      const failedRun = failed.results[0].run as unknown as {
        child_runs: Run[];
      };
      expect(failedRun.child_runs[0].outputs).toEqual({
        child: "failed-child",
      });
      expect(failedRun.child_runs[0].end_time).toBeDefined();
      if (uploadRuns === false) expect(calls).toEqual([]);
      else {
        expect(calls).toContain("project");
        expect(calls).toContain("summaryFeedback");
        expect(calls).not.toContain("rowFeedback");
        expect(calls).not.toContain("run");
      }
    },
  );

  test("uploadRuns rejects selection for existing and comparative targets before API calls", async () => {
    const client = {} as any;
    await expect(
      evaluate(fromArray<Run>([]) as any, {
        data: [],
        uploadRuns: () => true,
        client,
      }),
    ).rejects.toThrow("new target");
    await expect(
      evaluate(["one", "two"], {
        data: [],
        uploadRuns: false,
        client,
      } as any),
    ).rejects.toThrow("new target");
  });

  test("evaluate supplies the experiment ID when logging run feedback", async () => {
    const experimentId = "00000000-0000-0000-0000-000000000004";
    const datasetId = "00000000-0000-0000-0000-000000000000";
    const now = new Date().toISOString();
    const feedbackCalls: any[][] = [];
    const mockClient = {
      createProject: async () => ({
        id: experimentId,
        name: "test-project",
        reference_dataset_id: datasetId,
      }),
      updateProject: async () => ({}),
      logEvaluationFeedback: async (...args: any[]) => {
        feedbackCalls.push(args);
        return [];
      },
      awaitPendingTraceBatches: async () => undefined,
      getDatasetUrl: async () => "http://test.com",
    } as any;

    const results = await evaluate(async () => ({ output: "ok" }), {
      data: [
        {
          id: "00000000-0000-0000-0000-000000000001",
          inputs: { input: "hello" },
          outputs: {},
          dataset_id: datasetId,
          created_at: now,
          modified_at: now,
          runs: [],
        },
      ],
      evaluators: [async () => ({ key: "quality", score: 1 })],
      client: mockClient,
    });
    for await (const _ of results) {
      // Drain the result stream.
    }

    expect(feedbackCalls).toHaveLength(1);
    expect(feedbackCalls[0]).toEqual([
      expect.objectContaining({
        run: expect.objectContaining({ start_time: expect.anything() }),
        projectId: experimentId,
      }),
    ]);
  });

  test.each([false, true])(
    "evaluate sets end_time once after summary evaluators (update fails: %s)",
    async (endTimeUpdateFails) => {
      const experimentId = "00000000-0000-0000-0000-000000000004";
      const datasetId = "00000000-0000-0000-0000-000000000000";
      const now = new Date().toISOString();
      const events: string[] = [];
      const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
      const mockClient = {
        createProject: async () => ({
          id: experimentId,
          name: "test-project",
          reference_dataset_id: datasetId,
        }),
        updateProject: async (_id: string, update: { endTime?: string }) => {
          if (!update.endTime) return {};
          events.push("endTime");
          if (endTimeUpdateFails) throw new Error("end_time rejected");
          return {};
        },
        logEvaluationFeedback: async () => [],
        _selectEvalResults: (results: any) =>
          "results" in results ? results.results : [results],
        createFeedback: async () => ({}),
        awaitPendingTraceBatches: async () => undefined,
        getDatasetUrl: async () => "http://test.com",
      } as any;

      try {
        const results = await evaluate(async () => ({ output: "ok" }), {
          data: [
            {
              id: "00000000-0000-0000-0000-000000000001",
              inputs: { input: "hello" },
              outputs: {},
              dataset_id: datasetId,
              created_at: now,
              modified_at: now,
              runs: [],
            },
          ],
          evaluators: [
            async () => {
              events.push("evaluator");
              return { key: "quality", score: 1 };
            },
          ],
          summaryEvaluators: [
            async () => {
              events.push("summary");
              return { key: "count", score: 1 };
            },
          ],
          client: mockClient,
        });

        expect(results.summaryResults.results).toEqual([
          { key: "count", score: 1 },
        ]);
        expect(events).toEqual(["evaluator", "summary", "endTime"]);
        if (endTimeUpdateFails) {
          expect(warn).toHaveBeenCalledWith(
            expect.stringContaining("end_time rejected"),
          );
        }
      } finally {
        warn.mockRestore();
      }
    },
  );

  test.each([
    {
      name: "a created experiment gets end_time",
      callerExperiment: false,
      read: "open",
      want: ["flush", "readProject", "updateProject"],
    },
    {
      name: "a stored end_time skips the update",
      callerExperiment: false,
      read: "closed",
      want: ["flush", "readProject"],
    },
    {
      name: "a failed read still sets end_time",
      callerExperiment: false,
      read: "fails",
      want: ["flush", "readProject", "updateProject"],
    },
    {
      name: "a caller's experiment is left open",
      callerExperiment: true,
      read: "open",
      want: ["flush"],
    },
  ])("evaluate end_time: $name", async ({ callerExperiment, read, want }) => {
    const experimentId = "00000000-0000-0000-0000-000000000004";
    const datasetId = "00000000-0000-0000-0000-000000000000";
    const now = new Date().toISOString();
    const calls: string[] = [];
    const endTimes: unknown[] = [];
    const mockClient = {
      createProject: async () => ({
        id: experimentId,
        name: "test-project",
        reference_dataset_id: datasetId,
      }),
      readProject: async ({ projectId }: { projectId: string }) => {
        calls.push("readProject");
        expect(projectId).toBe(experimentId);
        if (read === "fails") throw new Error("read failed");
        return {
          id: experimentId,
          name: "test-project",
          end_time: read === "closed" ? now : null,
        };
      },
      updateProject: async (_id: string, update: { endTime?: string }) => {
        if (!update.endTime) return {};
        calls.push("updateProject");
        endTimes.push(update.endTime);
        return {};
      },
      logEvaluationFeedback: async () => [],
      _selectEvalResults: (results: any) =>
        "results" in results ? results.results : [results],
      createFeedback: async () => ({}),
      awaitPendingTraceBatches: async () => {
        calls.push("flush");
      },
      getDatasetUrl: async () => "http://test.com",
    } as any;
    const experiment: TracerSession | undefined = callerExperiment
      ? ({
          id: experimentId,
          name: "callers-experiment",
          reference_dataset_id: datasetId,
          tenant_id: "00000000-0000-0000-0000-000000000009",
          start_time: Date.now(),
        } as TracerSession)
      : undefined;

    await evaluate(async () => ({ output: "ok" }), {
      data: [
        {
          id: "00000000-0000-0000-0000-000000000001",
          inputs: { input: "hello" },
          outputs: {},
          dataset_id: datasetId,
          created_at: now,
          modified_at: now,
          runs: [],
        },
      ],
      evaluators: [async () => ({ key: "quality", score: 1 })],
      client: mockClient,
      ...(experiment ? { experiment } : {}),
    } as any);

    expect(calls).toEqual(want);
    expect(endTimes).toHaveLength(want.includes("updateProject") ? 1 : 0);
    if (endTimes.length) {
      expect(Number.isNaN(Date.parse(endTimes[0] as string))).toBe(false);
    }
  });

  test.each([true, false])(
    "evaluate with disableEvaluatorTracing=%s controls evaluator tracing and feedback links",
    async (disableEvaluatorTracing) => {
      const experimentId = "00000000-0000-0000-0000-000000000004";
      const datasetId = "00000000-0000-0000-0000-000000000000";
      const now = new Date().toISOString();
      const feedbackCalls: any[] = [];
      const summaryFeedbackCalls: any[] = [];
      const mockClient = {
        createProject: async () => ({
          id: experimentId,
          name: "test-project",
          reference_dataset_id: datasetId,
        }),
        updateProject: async () => ({}),
        logEvaluationFeedback: async (args: any) => {
          feedbackCalls.push(args);
          return [];
        },
        _selectEvalResults: (results: any) =>
          "results" in results ? results.results : [results],
        createFeedback: async (...args: any[]) => {
          summaryFeedbackCalls.push(args);
          return {};
        },
        awaitPendingTraceBatches: async () => undefined,
        getDatasetUrl: async () => "http://test.com",
      } as any;

      const results = await evaluate(async () => ({ output: "ok" }), {
        data: [
          {
            id: "00000000-0000-0000-0000-000000000001",
            inputs: { input: "hello" },
            outputs: {},
            dataset_id: datasetId,
            created_at: now,
            modified_at: now,
            runs: [],
          },
        ],
        evaluators: [async () => ({ key: "quality", score: 1 })],
        summaryEvaluators: [async () => ({ key: "count", score: 1 })],
        client: mockClient,
        disableEvaluatorTracing,
      });
      for await (const _ of results) {
        // Drain the result stream.
      }

      // Feedback is created either way.
      expect(feedbackCalls).toHaveLength(1);
      expect(summaryFeedbackCalls).toHaveLength(1);

      // The evaluator-run link is present only when evaluators are traced.
      const response = feedbackCalls[0].evaluatorResponse;
      const sourceRunId =
        "results" in response
          ? response.results[0].sourceRunId
          : response.sourceRunId;
      if (disableEvaluatorTracing) {
        expect(sourceRunId).toBeUndefined();
      } else {
        expect(sourceRunId).toEqual(expect.any(String));
      }
    },
  );

  test("evaluate leaves evaluator tracing on by default", async () => {
    const experimentId = "00000000-0000-0000-0000-000000000004";
    const datasetId = "00000000-0000-0000-0000-000000000000";
    const now = new Date().toISOString();
    const feedbackCalls: any[] = [];
    const mockClient = {
      createProject: async () => ({
        id: experimentId,
        name: "test-project",
        reference_dataset_id: datasetId,
      }),
      updateProject: async () => ({}),
      logEvaluationFeedback: async (args: any) => {
        feedbackCalls.push(args);
        return [];
      },
      awaitPendingTraceBatches: async () => undefined,
      getDatasetUrl: async () => "http://test.com",
    } as any;

    const results = await evaluate(async () => ({ output: "ok" }), {
      data: [
        {
          id: "00000000-0000-0000-0000-000000000001",
          inputs: { input: "hello" },
          outputs: {},
          dataset_id: datasetId,
          created_at: now,
          modified_at: now,
          runs: [],
        },
      ],
      evaluators: [async () => ({ key: "quality", score: 1 })],
      client: mockClient,
    });
    for await (const _ of results) {
      // Drain the result stream.
    }

    const response = feedbackCalls[0].evaluatorResponse;
    const sourceRunId =
      "results" in response
        ? response.results[0].sourceRunId
        : response.sourceRunId;
    expect(sourceRunId).toEqual(expect.any(String));
  });

  test.each([
    // [option value, expected tracingEnabled override on the summary evaluator]
    [undefined, undefined],
    [true, false],
  ])(
    "evaluate with disableEvaluatorTracing=%s sets the summary evaluator tracing override to %s",
    async (disableEvaluatorTracing, expectedOverride) => {
      const experimentId = "00000000-0000-0000-0000-000000000004";
      const datasetId = "00000000-0000-0000-0000-000000000000";
      const now = new Date().toISOString();
      let override: boolean | undefined;
      const mockClient = {
        createProject: async () => ({
          id: experimentId,
          name: "test-project",
          reference_dataset_id: datasetId,
        }),
        updateProject: async () => ({}),
        createRun: async () => undefined,
        updateRun: async () => undefined,
        _selectEvalResults: (results: any) =>
          "results" in results ? results.results : [results],
        createFeedback: async () => ({}),
        awaitPendingTraceBatches: async () => undefined,
        getDatasetUrl: async () => "http://test.com",
      } as any;

      const results = await evaluate(async () => ({ output: "ok" }), {
        data: [
          {
            id: "00000000-0000-0000-0000-000000000001",
            inputs: { input: "hello" },
            outputs: {},
            dataset_id: datasetId,
            created_at: now,
            modified_at: now,
            runs: [],
          },
        ],
        summaryEvaluators: [
          async () => {
            override = getCurrentRunTree(true)?.tracingEnabled;
            return { key: "count", score: 1 };
          },
        ],
        client: mockClient,
        disableEvaluatorTracing,
      });
      for await (const _ of results) {
        // Drain the result stream.
      }

      // Omitting the option must leave the override unset so the environment
      // still decides. Forcing `true` here would switch tracing on for callers
      // who have it turned off.
      expect(override).toBe(expectedOverride);
    },
  );

  test("evaluate resolves existing runs by session_id and logs routing fields", async () => {
    const experimentId = "00000000-0000-0000-0000-000000000004";
    const datasetId = "00000000-0000-0000-0000-000000000000";
    const exampleId = "00000000-0000-0000-0000-000000000001";
    const runId = "00000000-0000-0000-0000-000000000002";
    const startTime = "2026-07-21T12:34:56.789Z";
    const readProject = jest.fn(async () => ({
      id: experimentId,
      name: "existing-project",
      reference_dataset_id: datasetId,
    }));
    const logEvaluationFeedback = jest.fn(async () => []);
    const mockClient = {
      readProject,
      logEvaluationFeedback,
      getDatasetUrl: async () => "http://test.com",
      createRun: async () => undefined,
      updateRun: async () => undefined,
      awaitPendingTraceBatches: async () => undefined,
    } as any;
    const run = {
      id: runId,
      name: "existing-run",
      run_type: "chain",
      start_time: startTime,
      trace_id: runId,
      dotted_order: "",
      session_id: experimentId,
      reference_example_id: exampleId,
      inputs: { input: "hello" },
      outputs: { output: "ok" },
    } as Run;
    const now = new Date().toISOString();

    const results = await evaluate(fromArray([run]) as never, {
      data: [
        {
          id: exampleId,
          inputs: { input: "hello" },
          outputs: {},
          dataset_id: datasetId,
          created_at: now,
          modified_at: now,
          runs: [],
        },
      ],
      evaluators: [async () => ({ key: "quality", score: 1 })],
      client: mockClient,
    });
    for await (const _ of results) {
      // Drain the result stream.
    }

    expect(readProject).toHaveBeenCalledWith({ projectId: experimentId });
    expect(logEvaluationFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        run: expect.objectContaining({
          session_id: experimentId,
          start_time: startTime,
        }),
        projectId: experimentId,
      }),
    );
  });

  test("reorderResultRowsByExampleIndex restores original example order", () => {
    const inputRows = [
      {
        exampleIndex: 2,
        run: { id: "run-2" },
        example: { id: "example-2" },
        evaluationResults: { results: [{ key: "key-2" }] },
      },
      {
        exampleIndex: 0,
        run: { id: "run-0" },
        example: { id: "example-0" },
        evaluationResults: { results: [{ key: "key-0" }] },
      },
      {
        exampleIndex: 1,
        run: { id: "run-1" },
        example: { id: "example-1" },
        evaluationResults: { results: [{ key: "key-1" }] },
      },
    ] as unknown as Parameters<typeof _reorderResultRowsByExampleIndex>[0];

    const { orderedRows, orderedRuns } =
      _reorderResultRowsByExampleIndex(inputRows);

    expect(orderedRows.map((row) => row.example.id)).toEqual([
      "example-0",
      "example-1",
      "example-2",
    ]);
    expect(
      orderedRows.map((row) => row.evaluationResults.results[0].key),
    ).toEqual(["key-0", "key-1", "key-2"]);
    expect(orderedRuns.map((run) => run.id)).toEqual([
      "run-0",
      "run-1",
      "run-2",
    ]);
    expect(inputRows.map((row) => row.exampleIndex)).toEqual([2, 0, 1]);
  });

  test("reorderResultRowsByExampleIndex keeps stable order for ties", () => {
    const inputRows = [
      {
        exampleIndex: 1,
        run: { id: "run-a" },
        example: { id: "example-a" },
        evaluationResults: { results: [] },
      },
      {
        exampleIndex: 1,
        run: { id: "run-b" },
        example: { id: "example-b" },
        evaluationResults: { results: [] },
      },
      {
        exampleIndex: 0,
        run: { id: "run-c" },
        example: { id: "example-c" },
        evaluationResults: { results: [] },
      },
    ] as unknown as Parameters<typeof _reorderResultRowsByExampleIndex>[0];

    const { orderedRuns } = _reorderResultRowsByExampleIndex(inputRows);
    expect(orderedRuns.map((run) => run.id)).toEqual([
      "run-c",
      "run-a",
      "run-b",
    ]);
  });

  test("fast results can be processed while slow tasks are still running", async () => {
    const queue = new PQueue({ concurrency: 3 });
    const delays: Record<number, number> = {
      1: 100, // slow
      2: 10, // fast
      3: 10, // fast
      4: 10, // fast
    };

    const resultsOrder: number[] = [];
    const startTime = Date.now();

    for await (const value of _mapWithConcurrency(
      fromArray([1, 2, 3, 4]),
      queue,
      async (value) => {
        await sleep(delays[value]);
        return value;
      },
    )) {
      resultsOrder.push(value);
      const elapsed = Date.now() - startTime;

      // If we got value 2, 3, or 4, task 1 (100ms) should still be running
      if ([2, 3, 4].includes(value)) {
        expect(elapsed).toBeLessThan(100);
      }
    }

    // Fast tasks (2, 3, 4) should complete before slow task (1)
    expect(resultsOrder.slice(0, 3)).toContain(2);
    expect(resultsOrder.slice(0, 3)).toContain(3);
    expect(resultsOrder.slice(0, 3)).toContain(4);
    expect(resultsOrder[3]).toBe(1); // Slow task completes last
  });

  test("separate queues allow independent concurrency control", async () => {
    let maxTargetActive = 0;
    let currentTargetActive = 0;
    let maxEvalActive = 0;
    let currentEvalActive = 0;

    const now = new Date().toISOString();
    const examples: Example[] = [
      {
        id: "1",
        inputs: { value: 1 },
        outputs: {},
        dataset_id: "test",
        created_at: now,
        modified_at: now,
        runs: [],
      },
      {
        id: "2",
        inputs: { value: 2 },
        outputs: {},
        dataset_id: "test",
        created_at: now,
        modified_at: now,
        runs: [],
      },
      {
        id: "3",
        inputs: { value: 3 },
        outputs: {},
        dataset_id: "test",
        created_at: now,
        modified_at: now,
        runs: [],
      },
    ];

    const target = async (input: { value: number }) => {
      currentTargetActive++;
      maxTargetActive = Math.max(maxTargetActive, currentTargetActive);
      await sleep(10);
      currentTargetActive--;
      return { result: input.value };
    };

    const evaluator = async () => {
      currentEvalActive++;
      maxEvalActive = Math.max(maxEvalActive, currentEvalActive);
      await sleep(10);
      currentEvalActive--;
      return { key: "test", score: 1 };
    };

    const mockClient = {
      createProject: async () => ({
        id: "test",
        name: "test",
        reference_dataset_id: "test",
      }),
      updateProject: async () => ({}),
      createFeedback: async () => ({}),
      logEvaluationFeedback: async () => [],
      awaitPendingTraceBatches: async () => undefined,
      getDatasetUrl: async () => "http://test.com",
    } as any;

    const results = await evaluate(target, {
      data: examples,
      evaluators: [evaluator],
      targetConcurrency: 1,
      evaluationConcurrency: 2,
      client: mockClient,
    });

    const allResults = [];
    for await (const result of results) {
      allResults.push(result);
    }

    // Target should have max concurrency of 1
    expect(maxTargetActive).toBe(1);
    // Evaluator should have max concurrency of 2
    expect(maxEvalActive).toBe(2);
  }, 10000);

  test("end-to-end: evaluations run on fast predictions before slow predictions finish", async () => {
    const delays: Record<number, number> = {
      0: 100, // slow prediction
      1: 10, // fast prediction
      2: 10, // fast prediction
    };

    const datasetId = "00000000-0000-0000-0000-000000000000";
    const now = new Date().toISOString();
    const examples: Example[] = [
      {
        id: "00000000-0000-0000-0000-000000000001",
        inputs: { value: 0 },
        outputs: {},
        dataset_id: datasetId,
        created_at: now,
        modified_at: now,
        runs: [],
      },
      {
        id: "00000000-0000-0000-0000-000000000002",
        inputs: { value: 1 },
        outputs: {},
        dataset_id: datasetId,
        created_at: now,
        modified_at: now,
        runs: [],
      },
      {
        id: "00000000-0000-0000-0000-000000000003",
        inputs: { value: 2 },
        outputs: {},
        dataset_id: datasetId,
        created_at: now,
        modified_at: now,
        runs: [],
      },
    ];

    const predictionTimes: Record<number, number> = {};
    const evaluationTimes: Record<number, number> = {};
    const startTime = Date.now();

    // Target function with varying delays
    const target = async (input: { value: number }) => {
      await sleep(delays[input.value]);
      predictionTimes[input.value] = Date.now() - startTime;
      return { result: input.value };
    };

    // Evaluator that records when it runs
    const evaluator = async ({ example }: any) => {
      evaluationTimes[example.inputs.value] = Date.now() - startTime;
      return { key: "test", score: 1 };
    };

    // Mock client to avoid real API calls
    const mockClient = {
      createProject: async () => ({
        id: "00000000-0000-0000-0000-000000000004",
        name: "test-project",
        reference_dataset_id: datasetId,
      }),
      updateProject: async () => ({}),
      createFeedback: async () => ({}),
      logEvaluationFeedback: async () => [],
      awaitPendingTraceBatches: async () => undefined,
      getDatasetUrl: async () => "http://test.com",
    } as any;

    const results = await evaluate(target, {
      data: examples,
      evaluators: [evaluator],
      targetConcurrency: 3,
      evaluationConcurrency: 3,
      client: mockClient,
    });

    // Wait for all results to be processed
    const allResults = [];
    for await (const result of results) {
      allResults.push(result);
    }

    // Fast predictions (1, 2) should complete and be evaluated before slow prediction (0) finishes
    expect(predictionTimes[1]).toBeLessThan(predictionTimes[0]);
    expect(predictionTimes[2]).toBeLessThan(predictionTimes[0]);

    // Fast predictions should be evaluated before slow prediction finishes
    expect(evaluationTimes[1]).toBeLessThan(predictionTimes[0]);
    expect(evaluationTimes[2]).toBeLessThan(predictionTimes[0]);

    // All evaluations should have run
    expect(Object.keys(evaluationTimes)).toHaveLength(3);
  }, 10000);

  test("maxConcurrency=0 runs tasks sequentially (matching Python behavior)", async () => {
    const executionOrder: number[] = [];
    let currentlyExecuting: number | null = null;

    const now = new Date().toISOString();
    const examples: Example[] = [
      {
        id: "1",
        inputs: { value: 1 },
        outputs: {},
        dataset_id: "test",
        created_at: now,
        modified_at: now,
        runs: [],
      },
      {
        id: "2",
        inputs: { value: 2 },
        outputs: {},
        dataset_id: "test",
        created_at: now,
        modified_at: now,
        runs: [],
      },
      {
        id: "3",
        inputs: { value: 3 },
        outputs: {},
        dataset_id: "test",
        created_at: now,
        modified_at: now,
        runs: [],
      },
    ];

    const target = async (input: { value: number }) => {
      // Verify no other task is executing
      expect(currentlyExecuting).toBeNull();
      currentlyExecuting = input.value;
      executionOrder.push(input.value);
      await sleep(10);
      currentlyExecuting = null;
      return { result: input.value };
    };

    const mockClient = {
      createProject: async () => ({
        id: "test",
        name: "test",
        reference_dataset_id: "test",
      }),
      updateProject: async () => ({}),
      createFeedback: async () => ({}),
      logEvaluationFeedback: async () => [],
      awaitPendingTraceBatches: async () => undefined,
      getDatasetUrl: async () => "http://test.com",
    } as any;

    const results = await evaluate(target, {
      data: examples,
      evaluators: [],
      maxConcurrency: 0, // Sequential execution
      client: mockClient,
    });

    const allResults = [];
    for await (const result of results) {
      allResults.push(result);
    }

    // Verify sequential execution - order should match input order
    expect(executionOrder).toEqual([1, 2, 3]);
  }, 10000);

  test("evaluate infers numExamples from list data", async () => {
    const now = new Date().toISOString();
    const examples: Example[] = [1, 2, 3].map((v) => ({
      id: `e${v}`,
      inputs: { value: v },
      outputs: {},
      dataset_id: "test",
      created_at: now,
      modified_at: now,
      runs: [],
    }));

    const createProjectCalls: any[] = [];
    const mockClient = {
      createProject: async (params: any) => {
        createProjectCalls.push(params);
        return { id: "test", name: "test", reference_dataset_id: "test" };
      },
      updateProject: async () => ({}),
      createFeedback: async () => ({}),
      logEvaluationFeedback: async () => [],
      awaitPendingTraceBatches: async () => undefined,
      getDatasetUrl: async () => "http://test.com",
    } as any;

    const results = await evaluate(
      async (input: any) => ({ result: input.value }),
      {
        data: examples,
        evaluators: [],
        numRepetitions: 4,
        client: mockClient,
      },
    );
    const collected = [];
    for await (const r of results) {
      collected.push(r);
    }

    expect(createProjectCalls).toHaveLength(1);
    expect(createProjectCalls[0].numExamples).toBe(3);
    expect(createProjectCalls[0].numRepetitions).toBe(4);
  });

  test("evaluate omits numExamples for async-iterable data", async () => {
    const now = new Date().toISOString();
    const examples: Example[] = [1, 2, 3].map((v) => ({
      id: `e${v}`,
      inputs: { value: v },
      outputs: {},
      dataset_id: "test",
      created_at: now,
      modified_at: now,
      runs: [],
    }));

    async function* exampleGen() {
      for (const e of examples) yield e;
    }

    const createProjectCalls: any[] = [];
    const mockClient = {
      createProject: async (params: any) => {
        createProjectCalls.push(params);
        return { id: "test", name: "test", reference_dataset_id: "test" };
      },
      updateProject: async () => ({}),
      createFeedback: async () => ({}),
      logEvaluationFeedback: async () => [],
      awaitPendingTraceBatches: async () => undefined,
      getDatasetUrl: async () => "http://test.com",
    } as any;

    const results = await evaluate(
      async (input: any) => ({ result: input.value }),
      {
        data: exampleGen(),
        evaluators: [],
        client: mockClient,
      },
    );
    for await (const _ of results) {
      // drain
    }

    expect(createProjectCalls).toHaveLength(1);
    expect(createProjectCalls[0].numExamples).toBeNull();
    expect(createProjectCalls[0].numRepetitions).toBe(1);
  });
});

describe("evaluator feedback-key extraction", () => {
  test("prefers the returned key over the function name", () => {
    // The bug: function name (binding) != returned feedback key.
    const completenessEvaluator = async ({
      outputs,
    }: {
      outputs?: Record<string, any>;
    }) => ({
      key: "field_completeness",
      score: Object.keys(outputs ?? {}).length,
    });
    expect(_extractEvaluatorFeedbackKeys(completenessEvaluator as any)).toEqual(
      ["field_completeness"],
    );
  });

  test("named function literal key", () => {
    function relevance({ outputs }: { outputs?: Record<string, any> }) {
      return { key: "answer_relevance", score: outputs ? 1 : 0 };
    }
    expect(_extractEvaluatorFeedbackKeys(relevance as any)).toEqual([
      "answer_relevance",
    ]);
  });

  test("multi-result evaluator returns all keys", () => {
    const multi = ({ outputs }: { outputs?: Record<string, any> }) => ({
      results: [
        { key: "k1", score: outputs ? 1 : 0 },
        { key: "k2", score: 0 },
      ],
    });
    expect(_extractEvaluatorFeedbackKeys(multi as any)).toEqual(["k1", "k2"]);
  });

  test("falls back to the function name when the key is dynamic", () => {
    const dynamicKey = "computed_at_runtime";
    function dynamicEval({ outputs }: { outputs?: Record<string, any> }) {
      return { key: dynamicKey, score: outputs ? 1 : 0 };
    }
    expect(_extractEvaluatorFeedbackKeys(dynamicEval as any)).toEqual([
      "dynamicEval",
    ]);
  });

  test("returns empty when neither a literal key nor a name is available", () => {
    const runtimeKey = "x";
    expect(
      _extractEvaluatorFeedbackKeys(((_args: any) => ({
        key: runtimeKey,
        score: 1,
      })) as any),
    ).toEqual([]);
  });

  test("_collectEvaluatorKeys aggregates across evaluators", () => {
    const completenessEvaluator = async ({
      outputs,
    }: {
      outputs?: Record<string, any>;
    }) => ({ key: "field_completeness", score: outputs ? 1 : 0 });
    const qualityEvaluator = async ({
      outputs,
    }: {
      outputs?: Record<string, any>;
    }) => ({ key: "analysis_quality", score: outputs ? 1 : 0 });
    expect(
      _collectEvaluatorKeys([
        completenessEvaluator as any,
        qualityEvaluator as any,
      ]),
    ).toEqual(["field_completeness", "analysis_quality"]);
  });

  test("createProject receives the returned feedback keys, not function names", async () => {
    const now = new Date().toISOString();
    const examples: Example[] = [1, 2, 3].map((v) => ({
      id: `e${v}`,
      inputs: { value: v },
      outputs: {},
      dataset_id: "test",
      created_at: now,
      modified_at: now,
      runs: [],
    }));

    const completenessEvaluator = async ({
      outputs,
    }: {
      outputs?: Record<string, any>;
    }) => ({ key: "field_completeness", score: outputs ? 1 : 0 });
    const qualityEvaluator = async ({
      outputs,
    }: {
      outputs?: Record<string, any>;
    }) => ({ key: "analysis_quality", score: outputs ? 1 : 0 });

    const createProjectCalls: any[] = [];
    const mockClient = {
      createProject: async (params: any) => {
        createProjectCalls.push(params);
        return { id: "test", name: "test", reference_dataset_id: "test" };
      },
      updateProject: async () => ({}),
      createFeedback: async () => ({}),
      logEvaluationFeedback: async () => [],
      awaitPendingTraceBatches: async () => undefined,
      getDatasetUrl: async () => "http://test.com",
    } as any;

    const results = await evaluate(
      async (input: any) => ({ result: input.value }),
      {
        data: examples,
        evaluators: [completenessEvaluator, qualityEvaluator],
        client: mockClient,
      },
    );
    for await (const _ of results) {
      // drain
    }

    expect(createProjectCalls).toHaveLength(1);
    expect(createProjectCalls[0].evaluatorKeys).toEqual([
      "field_completeness",
      "analysis_quality",
    ]);
  });
});

describe("loadTracesForExperiment", () => {
  const project: TracerSession = {
    id: "00000000-0000-0000-0000-000000000001",
    tenant_id: "00000000-0000-0000-0000-000000000002",
    start_time: 0,
    end_time: 1_000,
  };

  const v2Run: V2Run = {
    id: "00000000-0000-0000-0000-000000000003",
    name: "root",
    run_type: "CHAIN",
    start_time: "1970-01-01T00:00:00.000Z",
    trace_id: "00000000-0000-0000-0000-000000000003",
    project_id: project.id,
    parent_run_ids: [],
    reference_example_id: "00000000-0000-0000-0000-000000000004",
    inputs: { question: "test" },
    outputs: { answer: "test" },
    status: "SUCCESS",
  };

  test("loads runs from v2 when SDB querying is enabled", async () => {
    const queryV2 = jest.fn(() => fromArray([v2Run]));
    const listRuns = jest.fn();
    const client = {
      _supportsSDBQuery: async () => true,
      runs: { queryV2 },
      _listRuns: listRuns,
    } as unknown as Client;

    const runs = await loadTracesForExperiment(client, project, {
      loadNested: false,
    });

    expect(runs).toHaveLength(1);
    expect(runs[0].session_id).toBe(project.id);
    expect(queryV2).toHaveBeenCalledWith(
      expect.objectContaining({
        project_ids: [project.id],
        min_start_time: "1970-01-01T00:00:00.000Z",
        max_start_time: "1970-01-01T00:00:01.000Z",
        is_root: true,
      }),
    );
    expect(listRuns).not.toHaveBeenCalled();
  });

  test("loads and nests runs from v1 when SDB querying is disabled", async () => {
    const root: Run = {
      id: "00000000-0000-0000-0000-000000000005",
      name: "root",
      run_type: "chain",
      inputs: {},
    };
    const child: Run = {
      id: "00000000-0000-0000-0000-000000000006",
      name: "child",
      run_type: "tool",
      inputs: {},
      parent_run_id: root.id,
      dotted_order: "2",
    };
    const listRuns = jest.fn(() => fromArray([child, root]));
    const queryV2 = jest.fn();
    const client = {
      _supportsSDBQuery: async () => false,
      runs: { queryV2 },
      _listRuns: listRuns,
    } as unknown as Client;

    const runs = await loadTracesForExperiment(client, project, {
      loadNested: true,
    });

    expect(runs).toEqual([root]);
    expect(root.child_runs).toEqual([child]);
    expect(listRuns).toHaveBeenCalledWith({
      projectId: project.id,
      executionOrder: undefined,
    });
    expect(queryV2).not.toHaveBeenCalled();
  });
});
