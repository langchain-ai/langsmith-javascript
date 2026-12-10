// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import Langsmith from 'langsmith';

const client = new Langsmith({
  apiKey: 'My API Key',
  tenantID: 'My Tenant ID',
  baseURL: process.env['TEST_API_BASE_URL'] ?? 'http://127.0.0.1:4010',
});

describe('resource modelPrices', () => {
  // Mock server tests are disabled
  test.skip('create: only required params', async () => {
    const responsePromise = client.modelPrices.create({
      completion_cost: '0.000008',
      name: 'gpt-4o (negotiated rate)',
      prompt_cost: '0.000002',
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
  test.skip('create: required and optional params', async () => {
    const response = await client.modelPrices.create({
      completion_cost: '0.000008',
      name: 'gpt-4o (negotiated rate)',
      prompt_cost: '0.000002',
      completion_cost_details: { foo: 0 },
      match_path: ['string'],
      match_pattern: '^gpt-4o$',
      model_config_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
      prompt_cost_details: { cache_read: '0.000001' },
      prompt_tokens_above: 0,
      provider: 'openai',
      start_time: '2019-12-27T18:11:19.117Z',
    });
  });

  // Mock server tests are disabled
  test.skip('retrieve', async () => {
    const responsePromise = client.modelPrices.retrieve('182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e');
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('update: only required params', async () => {
    const responsePromise = client.modelPrices.update('182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e', {
      completion_cost: '0.000008',
      name: 'gpt-4o (negotiated rate)',
      prompt_cost: '0.000002',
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
  test.skip('update: required and optional params', async () => {
    const response = await client.modelPrices.update('182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e', {
      completion_cost: '0.000008',
      name: 'gpt-4o (negotiated rate)',
      prompt_cost: '0.000002',
      completion_cost_details: { foo: 0 },
      match_path: ['string'],
      match_pattern: '^gpt-4o$',
      model_config_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
      prompt_cost_details: { cache_read: '0.000001' },
      prompt_tokens_above: 0,
      provider: 'openai',
      start_time: '2019-12-27T18:11:19.117Z',
    });
  });

  // Mock server tests are disabled
  test.skip('list', async () => {
    const responsePromise = client.modelPrices.list();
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
      client.modelPrices.list(
        {
          cursor: 'cursor',
          model_config_id: ['182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e'],
          page_size: 1,
        },
        { path: '/_stainless_unknown_path' },
      ),
    ).rejects.toThrow(Langsmith.NotFoundError);
  });

  // Mock server tests are disabled
  test.skip('delete', async () => {
    const responsePromise = client.modelPrices.delete('182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e');
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });
});
