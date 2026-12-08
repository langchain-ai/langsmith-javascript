jest.retryTimes(3, { logErrorsBeforeRetry: true });

const undiciGlobalDispatcher = Symbol.for('undici.globalDispatcher.1');
if (!globalThis[undiciGlobalDispatcher] && typeof Headers !== 'undefined') {
  const hostGlobal = Headers.constructor('return globalThis')();
  new Headers();
  globalThis[undiciGlobalDispatcher] = hostGlobal[undiciGlobalDispatcher];
}
