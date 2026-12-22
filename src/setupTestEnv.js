/*
 * Runs before the test framework and before any module is loaded (`setupFiles` in `jest.config.js`).
 *
 * jsdom has no `setImmediate`. frontend-build's Jest setup loaded `babel-polyfill`, whose `setImmediate` runs its
 * callback on `process.nextTick`. React's scheduler uses `setImmediate` when there is one at load time, so a render
 * scheduled outside `act()` (a state update from a timer, for example) flushed on the next tick, and within
 * `jest.advanceTimersByTime()` under fake timers. Without it, React falls back to a real `setTimeout` and such renders
 * land after the test's next assertion. This puts back the same behavior.
 */
if (typeof global.setImmediate !== 'function') {
  let nextId = 1;
  const cleared = new Set();
  global.setImmediate = (callback, ...args) => {
    const id = nextId;
    nextId += 1;
    process.nextTick(() => {
      if (!cleared.delete(id)) {
        callback(...args);
      }
    });
    return id;
  };
  global.clearImmediate = (id) => {
    cleared.add(id);
  };
}
