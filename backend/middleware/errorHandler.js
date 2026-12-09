import multer from "multer";
import logger from "../utils/logger.js";

const errorHandler = (err, req, res, _next) => {
  logger.error(err.message || "Unhandled error", {
    method: req.method,
    path: req.originalUrl,
    name: err.name,
    code: err.code,
  });

  // Mongoose validation error
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      message: messages[0] || "Validation error",
      errors: messages,
    });
  }

  // Mongoose invalid ObjectId / cast error
  if (err.name === "CastError") {
    return res.status(400).json({
      message: `Invalid value for ${err.path || "identifier"}`,
    });
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyValue || {})[0] || "field";
    return res.status(409).json({
      message: `Duplicate value for ${duplicateField}`,
    });
  }

  // Multer file upload error
  if (err instanceof multer.MulterError || err.name === "MulterError") {
    return res.status(400).json({
      message: err.message || "File upload error",
    });
  }

  // Explicit HTTP status error
  if (err.message === "Origin is not allowed") {
    return res.status(403).json({ message: "Origin is not allowed" });
  }
  if (err.statusCode) {
    return res.status(err.statusCode).json({
      message: err.message || "Request failed",
    });
  }

  // Unexpected internal error
  const isProduction = process.env.NODE_ENV === "production";
  if (!isProduction) {
    console.error("Unhandled error:", err);
  }

  return res.status(500).json({
    message: isProduction
      ? "Internal server error"
      : err.message || "Internal server error",
  });
};

export default errorHandler;
