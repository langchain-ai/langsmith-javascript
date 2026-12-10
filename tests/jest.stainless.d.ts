export {};

declare global {
  namespace jest {
    interface Matchers<R, T = {}> {
      toThrowError: Matchers<R, T>['toThrow'];
    }
  }
}
