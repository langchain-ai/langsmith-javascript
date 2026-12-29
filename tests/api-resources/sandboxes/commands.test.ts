// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import Langsmith from 'langsmith';

const client = new Langsmith({
  apiKey: 'My API Key',
  tenantID: 'My Tenant ID',
  baseURL: process.env['TEST_API_BASE_URL'] ?? 'http://127.0.0.1:4010',
});

describe('resource commands', () => {
  // Mock server tests are disabled
  test.skip('create: only required params', async () => {
    const responsePromise = client.sandboxes.commands.create('sandbox_id', { command: 'string' });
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
    const response = await client.sandboxes.commands.create('sandbox_id', {
      command: 'string',
      command_id: 'command_id',
      keep_alive: true,
      on_exit: {
        url: 'url',
        headers: { foo: 'string' },
        metadata: { foo: 'bar' },
      },
      run_config: {
        env_vars: { foo: 'string' },
        user: 'user',
        work_dir: 'work_dir',
      },
      shell: 'shell',
      stdin: 'U3RhaW5sZXNzIHJvY2tz',
      timeout_seconds: 0,
    });
  });
});
