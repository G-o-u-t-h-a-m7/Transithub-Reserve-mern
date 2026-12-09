import { Router } from "express";
import { z } from "zod";
import {
  createRoute,
  deleteRoute,
  getRouteById,
  getRoutes,
  updateRoute,
} from "../controller/routeController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";
import validateRequest from "../middleware/validateRequest.js";

const createRouteSchema = z.object({
  source: z.string().trim().min(1, "Source is required").max(100),
  destination: z.string().trim().min(1, "Destination is required").max(100),
  intermediateStops: z.array(z.string().trim().min(1).max(100)).max(100).optional().default([]),
  distanceKm: z.coerce.number().min(1, "Distance must be at least 1 km"),
  estimatedDurationMinutes: z.coerce
    .number()
    .int()
    .min(1, "Estimated duration must be at least 1 minute").max(10080),
  status: z.enum(["active", "inactive"]).optional().default("active"),
});

const updateRouteSchema = createRouteSchema.partial();

const router = Router();

router.get(
  "/",
  authMiddleware,
  roleMiddleware("admin", "passenger"),
  getRoutes
);
router.get(
  "/:id",
  authMiddleware,
  roleMiddleware("admin", "passenger"),
  getRouteById
);
router.post(
  "/",
  authMiddleware,
  roleMiddleware("admin"),
  validateRequest(createRouteSchema),
  createRoute
);
router.put(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  validateRequest(updateRouteSchema),
  updateRoute
);
router.delete("/:id", authMiddleware, roleMiddleware("admin"), deleteRoute);

export default router;
