/**
 * Wraps an async Express route handler so rejected promises are forwarded to next().
 * @param {Function} fn Async controller function.
 */
function asyncHandler(fn) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
