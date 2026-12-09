import { Router } from "express";
import { z } from "zod";
import {
  getProfile,
  login,
  logout,
  register,
  updateProfile,
} from "../controller/authController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import upload from "../middleware/upload.js";
import validateRequest from "../middleware/validateRequest.js";
import { loginRateLimiter, registerRateLimiter } from "../middleware/authRateLimiters.js";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Valid email address is required"),
  phone: z.string().trim().max(20).optional().default(""),
  password: z
    .string()
    .min(12, "Password must be at least 12 characters")
    .max(100),
});

const loginSchema = z.object({
  email: z.string().trim().email("Valid email address is required"),
  password: z.string().min(1, "Password is required"),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(20).optional(),
});

const router = Router();

router.post("/register", registerRateLimiter, validateRequest(registerSchema), register);
router.post("/login", loginRateLimiter, validateRequest(loginSchema), login);
router.post("/logout", logout);
router.get("/profile", authMiddleware, getProfile);
router.put(
  "/profile",
  authMiddleware,
  upload.single("file"),
  validateRequest(profileUpdateSchema),
  updateProfile
);

export default router;
