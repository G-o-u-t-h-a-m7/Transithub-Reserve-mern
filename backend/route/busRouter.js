import { Router } from "express";
import {
  createBus,
  deleteBus,
  getBusById,
  getBuses,
  updateBus,
} from "../controller/busController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";
import upload from "../middleware/upload.js";
import { z } from "zod";
import validateRequest from "../middleware/validateRequest.js";
import normalizeBusPayload from "../middleware/normalizeBusPayload.js";

const seatLayoutSchema = z.object({
  rows: z.coerce.number().int().min(1).max(50),
  cols: z.coerce.number().int().min(1).max(10),
  layoutType: z.enum(["2+2", "2+1", "1+1"]).default("2+2"),
});
const createBusSchema = z.object({
  busName: z.string().trim().min(1).max(100),
  registrationNumber: z.string().trim().min(1).max(30),
  operatorName: z.string().trim().min(1).max(100),
  busType: z.enum(["AC", "Non-AC", "Sleeper", "Semi-Sleeper"]),
  seatCapacity: z.coerce.number().int().min(1).max(100),
  seatLayout: seatLayoutSchema.optional(),
  amenities: z.array(z.string().trim().max(60)).max(30).optional(),
  status: z.enum(["active", "inactive", "maintenance"]).optional(),
});
const updateBusSchema = createBusSchema.partial();

const router = Router();

router.get("/", authMiddleware, roleMiddleware("admin", "passenger"), getBuses);
router.get(
  "/:id",
  authMiddleware,
  roleMiddleware("admin", "passenger"),
  getBusById
);
router.post(
  "/",
  authMiddleware,
  roleMiddleware("admin"),
  upload.single("file"),
  normalizeBusPayload,
  validateRequest(createBusSchema),
  createBus
);
router.put(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  upload.single("file"),
  normalizeBusPayload,
  validateRequest(updateBusSchema),
  updateBus
);
router.delete("/:id", authMiddleware, roleMiddleware("admin"), deleteBus);

export default router;
