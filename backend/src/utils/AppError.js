export class AppError extends Error {
  /**
   * Operational error with HTTP status code and optional validation details.
   * @param {string} message
   * @param {number} statusCode
   * @param {Array<{ field: string, message: string }>} [errors]
   */
  constructor(message, statusCode = 500, errors = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
  }
}
