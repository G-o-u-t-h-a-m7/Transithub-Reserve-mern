import { rateLimit } from "express-rate-limit";

const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 5, // 5 requests per minute per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many AI requests. Please try again after a minute.",
  },
});

export default aiRateLimiter;
