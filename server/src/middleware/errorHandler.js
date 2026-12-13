const { ApiError } = require('../validators/issueValidator');

/**
 * Handles unmatched routes with a structured 404 JSON response.
 */
function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Centralized Express error-handling middleware.
 */
function errorHandler(err, req, res, _next) {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      error: {
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: {
        message: 'Invalid JSON payload in request body.',
      },
    });
  }

  if (err && err.name === 'ValidationError') {
    const details = {};
    for (const [field, validationErr] of Object.entries(err.errors || {})) {
      details[field] = validationErr.message;
    }
    return res.status(400).json({
      error: {
        message: 'Validation failed.',
        details,
      },
    });
  }

  if (err && err.code === 11000) {
    return res.status(409).json({
      error: {
        message: 'A record with this unique value already exists.',
      },
    });
  }

  if (err && err.name === 'CastError') {
    return res.status(400).json({
      error: {
        message: `Invalid identifier format for ${err.path || 'parameter'}.`,
      },
    });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('[Unhandled Server Error]', err);
  }

  return res.status(500).json({
    error: {
      message: 'An unexpected internal server error occurred.',
    },
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
