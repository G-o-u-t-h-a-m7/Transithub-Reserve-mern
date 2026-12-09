import { Router } from "express";
import { z } from "zod";
import {
  createSchedule,
  deleteSchedule,
  getScheduleById,
  getSchedules,
  updateSchedule,
} from "../controller/scheduleController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";
import validateRequest from "../middleware/validateRequest.js";

const createScheduleSchema = z.object({
  bus: z.string().regex(/^[a-f\d]{24}$/i, "Valid bus ID is required"),
  route: z.string().regex(/^[a-f\d]{24}$/i, "Valid route ID is required"),
  departureTime: z.coerce.date({
    required_error: "Departure time is required",
  }),
  arrivalTime: z.coerce.date({
    required_error: "Arrival time is required",
  }),
  price: z.coerce.number().min(1, "Price must be at least 1"),
  boardingPoint: z.string().trim().min(1, "Boarding point is required"),
  droppingPoint: z.string().trim().min(1, "Dropping point is required"),
  status: z
    .enum(["scheduled", "cancelled", "completed"])
    .optional()
    .default("scheduled"),
});

const updateScheduleSchema = createScheduleSchema.partial();

const router = Router();

router.get(
  "/",
  authMiddleware,
  roleMiddleware("admin", "passenger"),
  getSchedules
);
router.get(
  "/:id",
  authMiddleware,
  roleMiddleware("admin", "passenger"),
  getScheduleById
);
router.post(
  "/",
  authMiddleware,
  roleMiddleware("admin"),
  validateRequest(createScheduleSchema),
  createSchedule
);
router.put(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  validateRequest(updateScheduleSchema),
  updateSchedule
);
router.delete("/:id", authMiddleware, roleMiddleware("admin"), deleteSchedule);

export default router;
