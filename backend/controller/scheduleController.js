import Bus from "../model/Bus.js";
import Route from "../model/Route.js";
import Schedule from "../model/Schedule.js";
import logger from "../utils/logger.js";
import { sanitizeText } from "../utils/sanitizeText.js";

const validateScheduleReferences = async ({
  busId,
  routeId,
  departureTime,
  arrivalTime,
  requireActive = true,
}) => {
  const [busDoc, routeDoc] = await Promise.all([
    Bus.findById(busId),
    Route.findById(routeId),
  ]);

  if (!busDoc || (requireActive && busDoc.status !== "active")) {
    const err = new Error(
      requireActive ? "Referenced bus must exist and have status 'active'" : "Referenced bus must exist"
    );
    err.statusCode = 400;
    throw err;
  }

  if (!routeDoc || (requireActive && routeDoc.status !== "active")) {
    const err = new Error(
      requireActive ? "Referenced route must exist and have status 'active'" : "Referenced route must exist"
    );
    err.statusCode = 400;
    throw err;
  }

  const dep = new Date(departureTime);
  const arr = new Date(arrivalTime);
  if (
    Number.isNaN(dep.getTime()) ||
    Number.isNaN(arr.getTime()) ||
    arr <= dep
  ) {
    const err = new Error(
      "Arrival time must be strictly after departure time"
    );
    err.statusCode = 400;
    throw err;
  }
};

export const getSchedules = async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 100));
    const [schedules, total] = await Promise.all([
      Schedule.find()
        .populate("bus", "busName registrationNumber operatorName busType seatCapacity seatLayout status imageUrl amenities")
        .populate("route", "source destination intermediateStops distanceKm estimatedDurationMinutes status")
        .sort({ departureTime: 1 }).skip((page - 1) * limit).limit(limit),
      Schedule.countDocuments(),
    ]);
    return res.status(200).json({ schedules, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
  } catch (error) {
    return next(error);
  }
};

export const getScheduleById = async (req, res, next) => {
  try {
    const schedule = await Schedule.findById(req.params.id)
      .populate("bus", "busName registrationNumber operatorName busType seatCapacity seatLayout status imageUrl amenities")
      .populate("route", "source destination intermediateStops distanceKm estimatedDurationMinutes status");
    if (!schedule) {
      return res.status(404).json({ message: "Schedule not found" });
    }
    return res.status(200).json({ schedule });
  } catch (error) {
    return next(error);
  }
};

export const createSchedule = async (req, res, next) => {
  try {
    const {
      bus,
      route,
      departureTime,
      arrivalTime,
      price,
      boardingPoint,
      droppingPoint,
      status,
    } = req.body;

    await validateScheduleReferences({
      busId: bus,
      routeId: route,
      departureTime,
      arrivalTime,
    });

    const sanitizedBoarding = sanitizeText(boardingPoint);
    const sanitizedDropping = sanitizeText(droppingPoint);
    if (!sanitizedBoarding || !sanitizedDropping) {
      return res
        .status(400)
        .json({ message: "Boarding point and dropping point are required" });
    }

    const created = await Schedule.create({
      bus,
      route,
      departureTime,
      arrivalTime,
      price,
      boardingPoint: sanitizedBoarding,
      droppingPoint: sanitizedDropping,
      status: status || "scheduled",
    });

    const populated = await Schedule.findById(created._id)
      .populate("bus", "busName registrationNumber operatorName busType seatCapacity seatLayout status imageUrl amenities")
      .populate("route", "source destination intermediateStops distanceKm estimatedDurationMinutes status");

    req.app
      .get("io")
      ?.emit("schedules:updated", { action: "created", schedule: populated });
    logger.info("Schedule created", { scheduleId: created.id });

    return res.status(201).json({
      message: "Schedule created successfully",
      schedule: populated,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateSchedule = async (req, res, next) => {
  try {
    const existing = await Schedule.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: "Schedule not found" });
    }

    const nextBusId = req.body.bus ?? existing.bus;
    const nextRouteId = req.body.route ?? existing.route;
    const nextDeparture = req.body.departureTime ?? existing.departureTime;
    const nextArrival = req.body.arrivalTime ?? existing.arrivalTime;
    const nextStatus = req.body.status ?? existing.status;

    await validateScheduleReferences({
      busId: nextBusId,
      routeId: nextRouteId,
      departureTime: nextDeparture,
      arrivalTime: nextArrival,
      requireActive: nextStatus === "scheduled",
    });

    const updates = {};
    if (req.body.bus !== undefined) updates.bus = req.body.bus;
    if (req.body.route !== undefined) updates.route = req.body.route;
    if (req.body.departureTime !== undefined)
      updates.departureTime = req.body.departureTime;
    if (req.body.arrivalTime !== undefined)
      updates.arrivalTime = req.body.arrivalTime;
    if (req.body.price !== undefined) updates.price = req.body.price;
    if (req.body.boardingPoint !== undefined) {
      const bp = sanitizeText(req.body.boardingPoint);
      if (!bp) {
        return res
          .status(400)
          .json({ message: "Boarding point cannot be empty" });
      }
      updates.boardingPoint = bp;
    }
    if (req.body.droppingPoint !== undefined) {
      const dp = sanitizeText(req.body.droppingPoint);
      if (!dp) {
        return res
          .status(400)
          .json({ message: "Dropping point cannot be empty" });
      }
      updates.droppingPoint = dp;
    }
    if (req.body.status !== undefined) updates.status = req.body.status;

    const updated = await Schedule.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: "after",
      runValidators: true,
    })
      .populate("bus", "busName registrationNumber operatorName busType seatCapacity seatLayout status imageUrl amenities")
      .populate("route", "source destination intermediateStops distanceKm estimatedDurationMinutes status");

    req.app
      .get("io")
      ?.emit("schedules:updated", { action: "updated", schedule: updated });
    logger.info("Schedule updated", { scheduleId: updated.id });

    return res.status(200).json({
      message: "Schedule updated successfully",
      schedule: updated,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteSchedule = async (req, res, next) => {
  try {
    const schedule = await Schedule.findByIdAndDelete(req.params.id);
    if (!schedule) {
      return res.status(404).json({ message: "Schedule not found" });
    }

    req.app
      .get("io")
      ?.emit("schedules:updated", {
        action: "deleted",
        scheduleId: schedule._id,
      });
    logger.info("Schedule deleted", { scheduleId: schedule.id });

    return res.status(200).json({ message: "Schedule deleted successfully" });
  } catch (error) {
    return next(error);
  }
};
