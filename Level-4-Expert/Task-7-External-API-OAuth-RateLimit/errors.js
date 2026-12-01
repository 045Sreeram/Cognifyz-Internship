class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

class ValidationError extends AppError {
  constructor(message, details = null) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

class RateLimitError extends AppError {
  constructor(retryAfterSeconds) {
    super('Too many requests. Please slow down.', 429, 'RATE_LIMIT_EXCEEDED', {
      retryAfterSeconds
    });
  }
}

class ExternalApiError extends AppError {
  constructor(message, details = null) {
    super(message, 502, 'EXTERNAL_API_ERROR', details);
  }
}

function notFoundHandler(req, res, next) {
  next(new AppError(`Route ${req.method} ${req.originalUrl} not found`, 404, 'NOT_FOUND'));
}

function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_ERROR';
  res.status(statusCode).json({
    error: {
      code,
      message: err.message || 'Unexpected server error',
      statusCode,
      details: err.details || undefined
    }
  });
}

module.exports = {
  AppError,
  ValidationError,
  UnauthorizedError,
  RateLimitError,
  ExternalApiError,
  notFoundHandler,
  errorHandler
};
