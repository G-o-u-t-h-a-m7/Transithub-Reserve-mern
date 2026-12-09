import { Router } from "express";
import { askGemini } from "../controller/aiController.js";
import aiRateLimiter from "../middleware/aiRateLimiter.js";
import authMiddleware from "../middleware/authMiddleware.js";
import { z } from "zod";
import validateRequest from "../middleware/validateRequest.js";

const router = Router();

router.post(
  "/ask",
  authMiddleware,
  aiRateLimiter,
  validateRequest(z.object({ question: z.string().trim().min(1).max(2000) })),
  askGemini
);

export default router;
