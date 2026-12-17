jest.retryTimes(3, { logErrorsBeforeRetry: true });

const undiciGlobalDispatcher = Symbol.for('undici.globalDispatcher.1');
if (!globalThis[undiciGlobalDispatcher] && typeof Headers !== 'undefined') {
  const hostGlobal = Headers.constructor('return globalThis')();
  new Headers();
  globalThis[undiciGlobalDispatcher] = hostGlobal[undiciGlobalDispatcher];
}

// Keep the developer's own `langsmith auth login` profile out of the tests.
if (!process.env.LANGSMITH_CONFIG_FILE) {
  process.env.LANGSMITH_CONFIG_FILE = require('node:path').join(
    require('node:os').tmpdir(),
    'langsmith-tests-no-profile.json',
  );
}
