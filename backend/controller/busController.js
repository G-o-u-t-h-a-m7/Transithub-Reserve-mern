import { z } from "zod";
import Bus from "../model/Bus.js";
import logger from "../utils/logger.js";
import { sanitizeStringArray, sanitizeText } from "../utils/sanitizeText.js";
import Schedule from "../model/Schedule.js";
import {
  deleteFromCloudinary,
  uploadToCloudinary,
} from "../utils/uploadToCloudinary.js";

const seatLayoutSchema = z.object({
  rows: z.coerce.number().int().min(1, "Rows must be at least 1"),
  cols: z.coerce.number().int().min(1, "Cols must be at least 1"),
  layoutType: z.enum(["2+2", "2+1", "1+1"]).default("2+2"),
});

const busCreateSchema = z.object({
  busName: z.string().trim().min(1, "Bus name is required"),
  registrationNumber: z
    .string()
    .trim()
    .min(1, "Registration number is required"),
  operatorName: z.string().trim().min(1, "Operator name is required"),
  busType: z.enum(["AC", "Non-AC", "Sleeper", "Semi-Sleeper"]),
  seatCapacity: z.coerce
    .number()
    .int()
    .min(1, "Seat capacity must be at least 1")
    .max(100, "Seat capacity cannot exceed 100"),
  seatLayout: seatLayoutSchema.optional(),
  amenities: z.array(z.string()).optional(),
  status: z.enum(["active", "inactive", "maintenance"]).optional(),
});

const busUpdateSchema = busCreateSchema.partial();

const parseJsonIfString = (value) => {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  try {
    return JSON.parse(trimmed);
  } catch {
    return value;
  }
};

const normalizeBusPayload = (body) => {
  const payload = { ...body };

  if (payload.seatLayout !== undefined) {
    const parsedLayout = parseJsonIfString(payload.seatLayout);
    if (typeof parsedLayout === "object" && parsedLayout !== null) {
      payload.seatLayout = parsedLayout;
    }
  }

  if (payload.amenities !== undefined) {
    const parsedAmenities = parseJsonIfString(payload.amenities);
    if (Array.isArray(parsedAmenities)) {
      payload.amenities = sanitizeStringArray(parsedAmenities);
    } else if (typeof payload.amenities === "string") {
      payload.amenities = sanitizeStringArray(
        payload.amenities.split(",").map((item) => item.trim())
      );
    }
  }

  if (typeof payload.busName === "string") {
    payload.busName = sanitizeText(payload.busName);
  }
  if (typeof payload.registrationNumber === "string") {
    payload.registrationNumber = sanitizeText(
      payload.registrationNumber
    ).toUpperCase();
  }
  if (typeof payload.operatorName === "string") {
    payload.operatorName = sanitizeText(payload.operatorName);
  }

  return payload;
};

export const getBuses = async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 100));
    const [buses, total] = await Promise.all([
      Bus.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Bus.countDocuments(),
    ]);
    return res.status(200).json({ buses, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
  } catch (error) {
    return next(error);
  }
};

export const getBusById = async (req, res, next) => {
  try {
    const bus = await Bus.findById(req.params.id);
    if (!bus) {
      return res.status(404).json({ message: "Bus not found" });
    }
    return res.status(200).json({ bus });
  } catch (error) {
    return next(error);
  }
};

export const createBus = async (req, res, next) => {
  let uploadedImage = null;
  try {
    const normalized = normalizeBusPayload(req.body);
    const parsed = busCreateSchema.safeParse(normalized);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.issues[0]?.message || "Invalid bus data",
        errors: parsed.error.issues,
      });
    }

    const data = parsed.data;
    const layout = data.seatLayout || { rows: 10, cols: 4, layoutType: "2+2" };
    if (data.seatCapacity > layout.rows * layout.cols) {
      return res.status(400).json({ message: "Seat capacity cannot exceed rows multiplied by columns" });
    }
    if (req.file) {
      uploadedImage = await uploadToCloudinary(
        req.file.buffer,
        "bus-reservation/buses"
      );
    }

    const bus = await Bus.create({
      busName: data.busName,
      registrationNumber: data.registrationNumber,
      operatorName: data.operatorName,
      busType: data.busType,
      seatCapacity: data.seatCapacity,
      seatLayout: layout,
      amenities: data.amenities || [],
      status: data.status || "active",
      imageUrl: uploadedImage?.imageUrl || "",
      imagePublicId: uploadedImage?.imagePublicId || "",
    });

    req.app.get("io")?.emit("buses:updated", { action: "created", bus });
    logger.info("Bus created", { busId: bus.id });

    return res.status(201).json({
      message: "Bus created successfully",
      bus,
    });
  } catch (error) {
    if (uploadedImage?.imagePublicId) {
      await deleteFromCloudinary(uploadedImage.imagePublicId);
    }
    return next(error);
  }
};

export const updateBus = async (req, res, next) => {
  let uploadedImage = null;
  try {
    const existingBus = await Bus.findById(req.params.id);
    if (!existingBus) {
      return res.status(404).json({ message: "Bus not found" });
    }

    const normalized = normalizeBusPayload(req.body);
    const parsed = busUpdateSchema.safeParse(normalized);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.issues[0]?.message || "Invalid bus data",
        errors: parsed.error.issues,
      });
    }

    const allowedFields = [
      "busName",
      "registrationNumber",
      "operatorName",
      "busType",
      "seatCapacity",
      "seatLayout",
      "amenities",
      "status",
    ];
    const updates = {};
    for (const field of allowedFields) {
      if (parsed.data[field] !== undefined) {
        updates[field] = parsed.data[field];
      }
    }
    const nextLayout = updates.seatLayout || existingBus.seatLayout;
    const nextCapacity = updates.seatCapacity ?? existingBus.seatCapacity;
    if (nextCapacity > nextLayout.rows * nextLayout.cols) {
      return res.status(400).json({ message: "Seat capacity cannot exceed rows multiplied by columns" });
    }

    if (req.file) {
      uploadedImage = await uploadToCloudinary(
        req.file.buffer,
        "bus-reservation/buses"
      );
      updates.imageUrl = uploadedImage.imageUrl;
      updates.imagePublicId = uploadedImage.imagePublicId;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "Provide at least one field or image to update" });
    }

    const updatedBus = await Bus.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: "after",
      runValidators: true,
    });

    if (uploadedImage && existingBus.imagePublicId) {
      await deleteFromCloudinary(existingBus.imagePublicId);
    }

    req.app
      .get("io")
      ?.emit("buses:updated", { action: "updated", bus: updatedBus });
    logger.info("Bus updated", { busId: updatedBus.id });

    return res.status(200).json({
      message: "Bus updated successfully",
      bus: updatedBus,
    });
  } catch (error) {
    if (uploadedImage?.imagePublicId) {
      await deleteFromCloudinary(uploadedImage.imagePublicId);
    }
    return next(error);
  }
};

export const deleteBus = async (req, res, next) => {
  try {
    if (await Schedule.exists({ bus: req.params.id })) {
      return res.status(409).json({ message: "This bus is assigned to one or more schedules. Remove or reassign those schedules first." });
    }
    const bus = await Bus.findByIdAndDelete(req.params.id);
    if (!bus) {
      return res.status(404).json({ message: "Bus not found" });
    }

    if (bus.imagePublicId) {
      await deleteFromCloudinary(bus.imagePublicId);
    }

    req.app
      .get("io")
      ?.emit("buses:updated", { action: "deleted", busId: bus._id });
    logger.info("Bus deleted", { busId: bus.id });

    return res.status(200).json({ message: "Bus deleted successfully" });
  } catch (error) {
    return next(error);
  }
};
