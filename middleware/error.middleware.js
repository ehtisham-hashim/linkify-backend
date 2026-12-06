import ApiError from "../utils/ApiError.js";

/**
 * Maps operational, JWT, and Mongoose errors to consistent JSON responses.
 * Unexpected programming errors (e.g. ReferenceError) remain 500 and are logged.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let error = err;

  if (err.name === "JsonWebTokenError") {
    error = new ApiError(401, "Invalid authorization token");
  } else if (err.name === "TokenExpiredError") {
    error = new ApiError(401, "Authorization token expired");
  } else if (err.name === "CastError") {
    error = new ApiError(400, `Invalid ${err.path}: ${err.value}`);
  } else if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    error = new ApiError(409, `${field} already exists`);
  }

  const statusCode = error instanceof ApiError ? error.statusCode : error.statusCode || 500;
  const message = error.message || "Internal server error";

  if (statusCode >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }

  return res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errors: error.errors || [],
    ...(process.env.NODE_ENV === "development" ? { stack: err.stack } : {}),
  });
};

export default errorHandler;
