/**
 * Centralized Error Handling Middleware
 * Sanitizes errors and returns consistent responses.
 */
function errorHandler(err, req, res, next) {
  // Prevent double sending headers
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.statusCode || (err.status >= 400 && err.status < 600 ? err.status : 500);

  // PostgreSQL unique constraint violation
  if (err.code === '23505') {
    return res.status(409).json({
      success: false,
      message: 'A duplicate record already exists with the provided information.',
      detail: process.env.NODE_ENV === 'development' ? err.detail : undefined,
    });
  }

  // PostgreSQL foreign key violation
  if (err.code === '23503') {
    return res.status(400).json({
      success: false,
      message: 'Referenced entity does not exist.',
      detail: process.env.NODE_ENV === 'development' ? err.detail : undefined,
    });
  }

  // Log server errors securely without leaking sensitive information
  console.error(`[Error] ${req.method} ${req.originalUrl}:`, err.message);

  return res.status(statusCode).json({
    success: false,
    message: err.userMessage || err.message || 'An unexpected internal error occurred.',
  });
}

module.exports = { errorHandler };
