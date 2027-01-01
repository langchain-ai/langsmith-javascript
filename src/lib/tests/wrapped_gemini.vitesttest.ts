import { describe, it, expect } from "vitest";
import { createGeminiUsageMetadata } from "../wrappers/gemini.utils.js";
import { wrapGemini } from "../wrappers/gemini.js";
import { mockClient } from "./utils/vitest_mock_client.js";
import { getAssumedTreeFromCalls } from "./utils/tree.js";
import type {
  GenerateContentParameters,
  GenerateContentResponseUsageMetadata,
  UsageMetadata,
} from "@google/genai";

describe("wrapGemini inputs", () => {
  it("logs model turns with the assistant role", async () => {
    const { client, callSpy } = mockClient();
    const gemini = wrapGemini(
      {
        models: {
          generateContent: async (_params: GenerateContentParameters) => ({
            candidates: [
              {
                content: { role: "model", parts: [{ text: "Lyon." }] },
                finishReason: "STOP",
              },
            ],
          }),
          generateContentStream: async () => undefined,
        },
      },
      { client, tracingEnabled: true },
    );

    await gemini.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        { role: "user", parts: [{ text: "Capital of France?" }] },
        { role: "model", parts: [{ text: "Paris." }] },
        { role: "user", parts: [{ text: "And its second city?" }] },
      ],
    });

    const tree = await getAssumedTreeFromCalls(callSpy.mock.calls, client);
    expect(tree.data["ChatGoogleGenerativeAI:0"].inputs.messages).toEqual([
      { role: "user", content: "Capital of France?" },
      { role: "assistant", content: "Paris." },
      { role: "user", content: "And its second city?" },
    ]);
  });

  it("preserves provider IDs and adds positional IDs only to output calls", async () => {
    const { client, callSpy } = mockClient();
    const identified = {
      name: "weather",
      id: "tokyo",
      args: { city: "Tokyo" },
    };
    const idless = { name: "weather", args: { city: "Lyon" } };
    const parts = [{ functionCall: identified }, { functionCall: idless }];
    const result = { name: "weather", id: "tokyo", response: { ok: true } };
    const response = { candidates: [{ content: { role: "model", parts } }] };
    const gemini = wrapGemini(
      {
        models: {
          generateContent: async (_params: GenerateContentParameters) =>
            response,
          generateContentStream: async function* (
            _params: GenerateContentParameters,
          ) {
            yield response;
          },
        },
      },
      { client, tracingEnabled: true },
    );

    const request = {
      model: "gemini-2.5-flash",
      contents: [
        { role: "model", parts },
        { role: "user", parts: [{ functionResponse: result }] },
      ],
    };
    await gemini.models.generateContent(request);
    const stream = await gemini.models.generateContentStream(request);
    for await (const chunk of stream) expect(chunk).toEqual(response);

    const { data } = await getAssumedTreeFromCalls(callSpy.mock.calls, client);
    const [generated, streamed] = Object.values(data);
    expect(generated.inputs.messages).toEqual([
      {
        role: "assistant",
        content: [identified, idless].map(({ args, ...call }) => ({
          type: "function_call",
          function_call: { ...call, arguments: args },
        })),
      },
      {
        role: "user",
        content: [{ type: "function_response", function_response: result }],
      },
    ]);
    const expectedCalls = [identified, { ...idless, id: "call_1" }].map(
      ({ args, name, id }) => ({
        type: "function",
        id,
        function: { name, arguments: JSON.stringify(args) },
      }),
    );
    expect(generated.outputs?.tool_calls).toEqual(expectedCalls);
    expect(streamed.outputs?.tool_calls).toEqual(expectedCalls);
  });
});

describe("create usage metadata", () => {
  it("basic usage", () => {
    const usage: UsageMetadata = {
      promptTokenCount: 10,
      responseTokenCount: 20,
      totalTokenCount: 30,
    };

    const result = createGeminiUsageMetadata(usage);

    expect(result).toEqual({
      input_tokens: 10,
      output_tokens: 20,
      total_tokens: 30,
      input_token_details: {
        cache_read: undefined,
        cache_read_over_200k: undefined,
        over_200k: 0,
      },
      output_token_details: {
        reasoning: undefined,
        over_200k: undefined,
      },
    });
  });

  it("includes cached tokens", () => {
    const usage: UsageMetadata = {
      promptTokenCount: 10,
      responseTokenCount: 20,
      cachedContentTokenCount: 5,
      totalTokenCount: 30,
    };

    const result = createGeminiUsageMetadata(usage);
    expect(result).toEqual({
      input_tokens: 10,
      output_tokens: 20,
      total_tokens: 30,
      input_token_details: {
        cache_read: 5,
        cache_read_over_200k: 0,
        over_200k: 0,
      },
      output_token_details: {
        reasoning: undefined,
        over_200k: undefined,
      },
    });
  });

  it("includes cached tokens over 200k", () => {
    const usage: UsageMetadata = {
      promptTokenCount: 1_000_000,
      responseTokenCount: 500_000,
      cachedContentTokenCount: 250_000,
      totalTokenCount: 1_500_000,
    };

    const result = createGeminiUsageMetadata(usage);
    expect(result).toEqual({
      input_tokens: 1_000_000,
      output_tokens: 500_000,
      total_tokens: 1_500_000,
      input_token_details: {
        cache_read: 200_000,
        cache_read_over_200k: 50_000,
        over_200k: 550_000,
      },
      output_token_details: {
        reasoning: undefined,
        over_200k: undefined,
      },
    });
  });

  it("includes reasoning tokens", () => {
    const usage: UsageMetadata = {
      promptTokenCount: 10,
      responseTokenCount: 20,
      thoughtsTokenCount: 15,
      totalTokenCount: 30,
    };

    const result = createGeminiUsageMetadata(usage);

    expect(result).toEqual({
      input_tokens: 10,
      output_tokens: 20,
      total_tokens: 30,
      input_token_details: {
        cache_read: undefined,
        cache_read_over_200k: undefined,
        over_200k: 0,
      },
      output_token_details: {
        reasoning: 15,
        over_200k: undefined,
      },
    });
  });

  it("includes thinking tokens in output_tokens for GenerateContent responses", () => {
    const usage: GenerateContentResponseUsageMetadata = {
      promptTokenCount: 5,
      candidatesTokenCount: 1,
      thoughtsTokenCount: 16,
      totalTokenCount: 22,
    };

    const result = createGeminiUsageMetadata(usage);

    expect(result).toEqual({
      input_tokens: 5,
      output_tokens: 17,
      total_tokens: 22,
      input_token_details: {
        cache_read: undefined,
        cache_read_over_200k: undefined,
        over_200k: 0,
      },
      output_token_details: {
        reasoning: 16,
        over_200k: 0,
      },
    });
  });

  it("includes thinking tokens in over_200k output detail and fallback total_tokens", () => {
    const usage: GenerateContentResponseUsageMetadata = {
      promptTokenCount: 100,
      candidatesTokenCount: 150_000,
      thoughtsTokenCount: 80_000,
      toolUsePromptTokenCount: 25,
    };

    const result = createGeminiUsageMetadata(usage);

    expect(result).toEqual({
      input_tokens: 100,
      output_tokens: 230_000,
      total_tokens: 230_125,
      input_token_details: {
        cache_read: undefined,
        cache_read_over_200k: undefined,
        over_200k: 0,
      },
      output_token_details: {
        reasoning: 80_000,
        over_200k: 30_000,
      },
    });
  });

  it("handles thoughtsTokenCount when candidatesTokenCount is absent", () => {
    const usage: GenerateContentResponseUsageMetadata = {
      promptTokenCount: 5,
      thoughtsTokenCount: 16,
      totalTokenCount: 21,
    };

    const result = createGeminiUsageMetadata(usage);

    expect(result).toEqual({
      input_tokens: 5,
      output_tokens: 16,
      total_tokens: 21,
      input_token_details: {
        cache_read: undefined,
        cache_read_over_200k: undefined,
        over_200k: 0,
      },
      output_token_details: {
        reasoning: 16,
        over_200k: 0,
      },
    });
  });
});

describe("wrapGemini usage_metadata", () => {
  it("records thinking tokens in output_tokens for generateContent and generateContentStream", async () => {
    const { client, callSpy } = mockClient();
    const usageMetadata: GenerateContentResponseUsageMetadata = {
      promptTokenCount: 5,
      candidatesTokenCount: 1,
      thoughtsTokenCount: 16,
      totalTokenCount: 22,
    };
    const response = {
      candidates: [
        {
          content: { role: "model", parts: [{ text: "Paris" }] },
          finishReason: "STOP",
        },
      ],
      usageMetadata,
    };

    const gemini = wrapGemini(
      {
        models: {
          generateContent: async (_params: GenerateContentParameters) =>
            response,
          generateContentStream: async (_params: GenerateContentParameters) =>
            (async function* () {
              yield response;
            })(),
        },
      },
      { client, tracingEnabled: true },
    );

    await gemini.models.generateContent({
      model: "gemini-2.5-flash",
      contents: "hi",
    });

    const stream = await gemini.models.generateContentStream({
      model: "gemini-2.5-flash",
      contents: "hi",
    });
    for await (const _chunk of stream) {
      // drain stream
    }

    const tree = await getAssumedTreeFromCalls(callSpy.mock.calls, client);
    const expectedUsage = {
      input_tokens: 5,
      output_tokens: 17,
      total_tokens: 22,
      input_token_details: {
        over_200k: 0,
      },
      output_token_details: {
        reasoning: 16,
        over_200k: 0,
      },
    };
    expect(
      tree.data["ChatGoogleGenerativeAI:0"].outputs?.usage_metadata,
    ).toEqual(expectedUsage);
    expect(
      tree.data["ChatGoogleGenerativeAI:1"].outputs?.usage_metadata,
    ).toEqual(expectedUsage);
  });
});
