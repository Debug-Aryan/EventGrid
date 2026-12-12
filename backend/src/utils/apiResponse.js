/**
 * Sends a standardized JSON success response.
 * @param {import('express').Response} res
 * @param {{ statusCode?: number, message: string, data?: unknown }} payload
 */
export function sendSuccess(res, { statusCode = 200, message, data = null }) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

/**
 * Sends a standardized JSON error response.
 * @param {import('express').Response} res
 * @param {{ statusCode?: number, message: string, data?: unknown, errors?: Array<{ field: string, message: string }> }} payload
 */
export function sendError(
  res,
  { statusCode = 500, message, data = undefined, errors = undefined }
) {
  const payload = {
    success: false,
    message,
  };

  if (data !== undefined) {
    payload.data = data;
  }

  if (errors) {
    payload.errors = errors;
  }

  return res.status(statusCode).json(payload);
}
