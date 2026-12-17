// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import Langsmith from 'langsmith';

const client = new Langsmith({
  apiKey: 'My API Key',
  tenantID: 'My Tenant ID',
  baseURL: process.env['TEST_API_BASE_URL'] ?? 'http://127.0.0.1:4010',
});

describe('resource evaluators', () => {
  // Mock server tests are disabled
  test.skip('list', async () => {
    const responsePromise = client.evaluators.list();
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('list: request options and params are passed correctly', async () => {
    // ensure the request options are being passed correctly by passing an invalid HTTP method in order to cause an error
    await expect(
      client.evaluators.list(
        {
          id: ['182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e', '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e'],
          dataset_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
          evaluator_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
          include_backfill_progress: true,
          name_contains: 'name_contains',
          session_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
          tag_value_id: ['182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e', '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e'],
          type: 'session',
        },
        { path: '/_stainless_unknown_path' },
      ),
    ).rejects.toThrow(Langsmith.NotFoundError);
  });

  // Mock server tests are disabled
  test.skip('createDecisionModel: only required params', async () => {
    const responsePromise = client.evaluators.createDecisionModel({
      display_name: 'display_name',
      prompt: [[{}, {}]],
      questions: { foo: { instructions: 'instructions', type: 'noul' } },
    });
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('createDecisionModel: required and optional params', async () => {
    const response = await client.evaluators.createDecisionModel({
      display_name: 'display_name',
      prompt: [[{}, {}]],
      questions: {
        foo: {
          instructions: 'instructions',
          type: 'noul',
          levels: ['string'],
          no: 'no',
          options: ['string'],
          yes: 'yes',
        },
      },
      base_url: 'base_url',
      dataset_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
      filter: 'filter',
      group_by: 'thread_id',
      max_retries: 0,
      model: 'model',
      model_headers: { foo: 'string' },
      playground_settings_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
      provider: 'typesafe',
      sampling_rate: 0,
      session_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
      template_format: 'mustache',
      timeout_seconds: 0,
      variable_mapping: { foo: 'string' },
    });
  });

  // Mock server tests are disabled
  test.skip('createRule: only required params', async () => {
    const responsePromise = client.evaluators.createRule({ display_name: 'display_name', sampling_rate: 0 });
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('createRule: required and optional params', async () => {
    const response = await client.evaluators.createRule({
      display_name: 'display_name',
      sampling_rate: 0,
      add_to_annotation_queue_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
      add_to_dataset_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
      add_to_dataset_prefer_correction: true,
      alerts: [
        {
          routing_key: 'routing_key',
          severity: 'critical',
          summary: 'summary',
          type: 'pagerduty',
        },
      ],
      backfill_from: '2019-12-27T18:11:19.117Z',
      code_evaluators: [
        {
          code: 'code',
          advanced_features_enabled: true,
          code_evaluator_input: 'thread',
          language: 'python',
          require_attachments: true,
        },
      ],
      create_alignment_queue: true,
      dataset_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
      evaluator_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
      evaluator_version: 0,
      evaluators: [
        {
          structured: {
            hub_ref: 'hub_ref',
            model: { foo: 'bar' },
            playground_settings_id: 'playground_settings_id',
            prompt: [[{}, {}]],
            schema: { foo: 'bar' },
            template_format: 'template_format',
            variable_mapping: { foo: 'string' },
          },
        },
      ],
      extend_annotation_queue_trace_retention: true,
      extend_dataset_trace_retention: true,
      extend_evaluator_trace_retention: true,
      extend_only: true,
      extend_webhook_trace_retention: true,
      filter: 'filter',
      group_by: 'thread_id',
      include_extended_stats: true,
      is_enabled: true,
      is_tracing_disabled: true,
      num_few_shot_examples: 0,
      session_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
      spend_limit: { limit_usd: 1, window: 'weekly' },
      thread_filter: 'thread_filter',
      trace_filter: 'trace_filter',
      tracer_session_issue_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
      transient: true,
      tree_filter: 'tree_filter',
      use_corrections_dataset: true,
      webhooks: [
        {
          url: 'url',
          headers: { foo: 'string' },
        },
      ],
    });
  });

  // Mock server tests are disabled
  test.skip('createTrajectoryModel: only required params', async () => {
    const responsePromise = client.evaluators.createTrajectoryModel({
      display_name: 'display_name',
      questions: { foo: { instructions: 'instructions', type: 'noul' } },
      session_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
    });
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('createTrajectoryModel: required and optional params', async () => {
    const response = await client.evaluators.createTrajectoryModel({
      display_name: 'display_name',
      questions: {
        foo: {
          instructions: 'instructions',
          type: 'noul',
          levels: ['string'],
          no: 'no',
          options: ['string'],
          yes: 'yes',
        },
      },
      session_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
      filter: 'filter',
      sampling_rate: 0,
    });
  });

  // Mock server tests are disabled
  test.skip('listV2', async () => {
    const responsePromise = client.evaluators.listV2();
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('listV2: request options and params are passed correctly', async () => {
    // ensure the request options are being passed correctly by passing an invalid HTTP method in order to cause an error
    await expect(
      client.evaluators.listV2(
        {
          id: ['182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e'],
          cursor: 'cursor',
          dataset_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
          evaluator_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
          include_backfill_progress: true,
          name_contains: 'name_contains',
          page_size: 1,
          project_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
          tag_value_id: ['182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e'],
          type: 'PROJECT',
        },
        { path: '/_stainless_unknown_path' },
      ),
    ).rejects.toThrow(Langsmith.NotFoundError);
  });
});
