/**
 * Operational error with an attached HTTP status code.
 * Throwing these from anywhere in the request lifecycle lets the central
 * error middleware translate them into clean JSON responses, while any
 * non-ApiError is treated as an unexpected 500.
 */
export class ApiError extends Error {
  /**
   * @param {number} statusCode HTTP status code
   * @param {string} message    Human-readable, client-safe message
   * @param {object} [options]
   * @param {Array}  [options.details] Field-level validation details
   */
  constructor(statusCode, message, { details } = {}) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.isOperational = true;
    if (details) this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(msg = 'Bad request', details) {
    return new ApiError(400, msg, { details });
  }
  static unauthorized(msg = 'Unauthorized') {
    return new ApiError(401, msg);
  }
  static forbidden(msg = 'Forbidden') {
    return new ApiError(403, msg);
  }
  static notFound(msg = 'Resource not found') {
    return new ApiError(404, msg);
  }
  static conflict(msg = 'Resource already exists') {
    return new ApiError(409, msg);
  }
}
