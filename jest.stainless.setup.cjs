expect.extend({
  toThrowError(received, expected) {
    const subject =
      this.promise === 'rejects' && received instanceof Error ?
        () => {
          throw received;
        }
      : received;

    try {
      expect(subject).toThrow(expected);
      return { pass: true, message: () => 'Expected the error not to match' };
    } catch (error) {
      return { pass: false, message: () => error.message };
    }
  },
});
