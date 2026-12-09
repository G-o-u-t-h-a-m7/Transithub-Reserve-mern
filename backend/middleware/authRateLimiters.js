import { rateLimit } from "express-rate-limit";

const createLimiter = (limit, message) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message },
});

export const loginRateLimiter = createLimiter(10, "Too many sign-in attempts. Try again later.");
export const registerRateLimiter = createLimiter(10, "Too many registration attempts. Try again later.");
