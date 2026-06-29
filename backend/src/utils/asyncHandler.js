/**
 * Wraps an async route handler so rejected promises are forwarded to
 * Express's error middleware instead of crashing the process. Removes the
 * need for a try/catch in every controller while keeping stack traces intact.
 *
 * @param {(req, res, next) => Promise<any>} fn
 * @returns {(req, res, next) => void}
 */
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
